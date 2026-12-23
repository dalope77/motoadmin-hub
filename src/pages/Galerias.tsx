import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Camera,
  ChevronLeft,
  Calendar,
  Upload,
  Image as ImageIcon,
  ChevronRight,
  Trash2,
  X,
  Download,
  CheckCircle2,
} from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  FotoGaleria,
  EspecialidadGaleria,
  FormatoFoto,
  FECHAS_SUGERIDAS_POR_ESPECIALIDAD,
  GALERIA_UPDATED_EVENT,
  getAllFotosGaleria,
  addFotosGaleria,
  deleteUploadedFoto,
  detectFormatoImagen,
  fileToDataUrl,
} from "@/lib/galerias-store";

const ESPECIALIDADES: ("Todas" | EspecialidadGaleria)[] = [
  "Todas",
  "CAV",
  "MXA",
  "ENDURO",
];
const FORMATOS: ("Todos" | FormatoFoto)[] = ["Todos", "JPG", "PNG"];

interface PendingFile {
  file: File;
  formato: FormatoFoto;
  preview: string;
  titulo: string;
}

export default function Galerias() {
  const [fotos, setFotos] = useState<FotoGaleria[]>([]);
  const [especialidad, setEspecialidad] = useState<"Todas" | EspecialidadGaleria>("Todas");
  const [formatoFiltro, setFormatoFiltro] = useState<"Todos" | FormatoFoto>("Todos");
  const [fechaFiltro, setFechaFiltro] = useState<string>("Todas");
  const [lightboxFoto, setLightboxFoto] = useState<FotoGaleria | null>(null);

  // Estado modal subida
  const [openUpload, setOpenUpload] = useState(false);
  const [uploadEsp, setUploadEsp] = useState<EspecialidadGaleria>("CAV");
  const [uploadFecha, setUploadFecha] = useState("2026-04-05");
  const [uploadNombreFecha, setUploadNombreFecha] = useState(
    "1° Fecha CAV - Termas de Río Hondo"
  );
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [uploading, setUploading] = useState(false);

  const loadFotos = async () => {
    const data = await getAllFotosGaleria();
    setFotos(data);
  };

  useEffect(() => {
    loadFotos();
    const onUpdate = () => loadFotos();
    window.addEventListener(GALERIA_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(GALERIA_UPDATED_EVENT, onUpdate);
  }, []);

  // Lista única de fechas disponibles según especialidad elegida
  const fechasDisponibles = Array.from(
    new Map(
      fotos
        .filter((f) => especialidad === "Todas" || f.especialidad === especialidad)
        .map((f) => [
          `${f.especialidad}__${f.fechaEvento}`,
          {
            key: `${f.especialidad}__${f.fechaEvento}`,
            fechaEvento: f.fechaEvento,
            nombreFecha: f.nombreFecha,
            especialidad: f.especialidad,
          },
        ])
    ).values()
  ).sort((a, b) => b.fechaEvento.localeCompare(a.fechaEvento));

  const fotosFiltradas = fotos.filter((f) => {
    const okEsp = especialidad === "Todas" || f.especialidad === especialidad;
    const okFmt = formatoFiltro === "Todos" || f.formato === formatoFiltro;
    const okFecha =
      fechaFiltro === "Todas" || `${f.especialidad}__${f.fechaEvento}` === fechaFiltro;
    return okEsp && okFmt && okFecha;
  });

  // Agrupar fotos filtradas por (Especialidad + Fecha)
  const gruposPorFecha = Object.values(
    fotosFiltradas.reduce<
      Record<
        string,
        {
          key: string;
          especialidad: EspecialidadGaleria;
          fechaEvento: string;
          nombreFecha: string;
          fotos: FotoGaleria[];
        }
      >
    >((acc, foto) => {
      const key = `${foto.especialidad}__${foto.fechaEvento}`;
      if (!acc[key]) {
        acc[key] = {
          key,
          especialidad: foto.especialidad,
          fechaEvento: foto.fechaEvento,
          nombreFecha: foto.nombreFecha,
          fotos: [],
        };
      }
      acc[key].fotos.push(foto);
      return acc;
    }, {})
  ).sort((a, b) => b.fechaEvento.localeCompare(a.fechaEvento));

  const handleEspecialidadUploadChange = (esp: EspecialidadGaleria) => {
    setUploadEsp(esp);
    const primera = FECHAS_SUGERIDAS_POR_ESPECIALIDAD[esp][0];
    if (primera) {
      setUploadFecha(primera.fecha);
      setUploadNombreFecha(primera.nombre);
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const valid: PendingFile[] = [];
    let rejectedCount = 0;

    for (const file of selected) {
      const fmt = detectFormatoImagen(file);
      if (!fmt) {
        rejectedCount++;
        continue;
      }
      const preview = await fileToDataUrl(file);
      const baseName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
      valid.push({
        file,
        formato: fmt,
        preview,
        titulo: baseName || "Foto Oficial CAMOD",
      });
    }

    if (rejectedCount > 0) {
      toast.error(
        `${rejectedCount} archivo(s) ignorado(s): solo se permiten fotos en formato JPG o PNG.`
      );
    }

    if (valid.length > 0) {
      setPendingFiles((prev) => [...prev, ...valid]);
    }
    e.target.value = "";
  };

  const handleSaveUploads = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingFiles.length === 0) {
      toast.error("Seleccioná al menos una foto JPG o PNG para subir.");
      return;
    }
    if (!uploadFecha || !uploadNombreFecha.trim()) {
      toast.error("Indicá la fecha y el nombre de la competencia.");
      return;
    }

    setUploading(true);
    const nuevas: FotoGaleria[] = pendingFiles.map((pf, idx) => ({
      id: `user-foto-${Date.now()}-${idx}`,
      titulo: pf.titulo.trim() || pf.file.name,
      especialidad: uploadEsp,
      fechaEvento: uploadFecha,
      nombreFecha: uploadNombreFecha.trim(),
      formato: pf.formato,
      archivoNombre: pf.file.name,
      url: pf.preview,
      descripcion: `Foto subida en formato ${pf.formato} — ${uploadNombreFecha.trim()}`,
      createdAt: new Date().toISOString(),
    }));

    await addFotosGaleria(nuevas);
    setUploading(false);
    setPendingFiles([]);
    setOpenUpload(false);
    setEspecialidad(uploadEsp);
    setFechaFiltro("Todas");
    toast.success(
      `Se subieron ${nuevas.length} foto(s) a ${uploadEsp} (${uploadNombreFecha}).`
    );
  };

  const handleDeleteUserFoto = async (foto: FotoGaleria, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteUploadedFoto(foto.id);
    if (lightboxFoto?.id === foto.id) setLightboxFoto(null);
    toast.success("Foto eliminada de la galería.");
  };

  const navigateLightbox = (dir: -1 | 1) => {
    if (!lightboxFoto || fotosFiltradas.length === 0) return;
    const idx = fotosFiltradas.findIndex((f) => f.id === lightboxFoto.id);
    if (idx === -1) return;
    const nextIdx = (idx + dir + fotosFiltradas.length) % fotosFiltradas.length;
    setLightboxFoto(fotosFiltradas[nextIdx]);
  };

  const badgeColorEsp: Record<EspecialidadGaleria, string> = {
    CAV: "bg-sky-600 text-white",
    MXA: "bg-amber-600 text-white",
    ENDURO: "bg-emerald-600 text-white",
  };

  return (
    <Layout>
      <div
        className="min-h-screen"
        style={{
          background:
            "linear-gradient(to right, #bae6fd 0%, #e0f2fe 30%, #f8fafc 100%)",
        }}
      >
        {/* Encabezado */}
        <div className="border-b border-sky-200 bg-white/75 backdrop-blur">
          <div className="container py-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sky-700 hover:text-sky-900 font-display text-xs mb-3 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" /> Volver al inicio
            </Link>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 border border-indigo-300 px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-indigo-800 mb-2">
                  <Camera className="h-3.5 w-3.5" /> Galerías Oficiales JPG & PNG
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight uppercase">
                  Galería Fotográfica por Especialidad y Fecha
                </h1>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                  Explorá y subí fotografías oficiales en formato <strong>.JPG</strong> y <strong>.PNG</strong> organizadas por fecha de competencia en CAV, MXA y ENDURO.
                </p>
              </div>
              <Button
                onClick={() => setOpenUpload(true)}
                className="bg-sky-600 hover:bg-sky-700 text-white font-display tracking-wider text-xs shadow"
              >
                <Upload className="mr-2 h-4 w-4" />
                Subir Fotos (JPG / PNG)
              </Button>
            </div>
          </div>
        </div>

        <div className="container py-8">
          {/* Filtros */}
          <div className="bg-white/85 backdrop-blur rounded-2xl border border-sky-100 p-5 shadow-sm mb-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Especialidad */}
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  Especialidad
                </p>
                <div className="flex flex-wrap gap-2">
                  {ESPECIALIDADES.map((esp) => (
                    <button
                      key={esp}
                      onClick={() => {
                        setEspecialidad(esp);
                        setFechaFiltro("Todas");
                      }}
                      className={`px-4 py-1.5 rounded-full font-display text-xs font-bold border transition-all ${
                        especialidad === esp
                          ? "bg-sky-600 text-white border-sky-600 shadow"
                          : "bg-white text-slate-600 border-slate-200 hover:border-sky-300"
                      }`}
                    >
                      {esp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Formato JPG / PNG */}
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  Formato de archivo
                </p>
                <div className="flex gap-2">
                  {FORMATOS.map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setFormatoFiltro(fmt)}
                      className={`px-3 py-1.5 rounded-full font-display text-xs font-bold border transition-all ${
                        formatoFiltro === fmt
                          ? "bg-slate-800 text-white border-slate-800 shadow"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Filtro por Fecha */}
            <div className="pt-3 border-t border-sky-100">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Filtrar por fecha cargada
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFechaFiltro("Todas")}
                  className={`px-3 py-1 rounded-full font-display text-[11px] font-semibold border transition-all ${
                    fechaFiltro === "Todas"
                      ? "bg-sky-100 text-sky-900 border-sky-400"
                      : "bg-white text-slate-600 border-slate-200 hover:border-sky-300"
                  }`}
                >
                  Todas las fechas ({fotos.filter((f) => especialidad === "Todas" || f.especialidad === especialidad).length})
                </button>
                {fechasDisponibles.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setFechaFiltro(item.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-display text-[11px] font-semibold border transition-all ${
                      fechaFiltro === item.key
                        ? "bg-sky-100 text-sky-900 border-sky-400"
                        : "bg-white text-slate-600 border-slate-200 hover:border-sky-300"
                    }`}
                  >
                    <Calendar className="h-3 w-3 text-sky-600" />
                    <span>{item.fechaEvento}</span>
                    <span className="text-slate-400">·</span>
                    <span>{item.nombreFecha}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Listado agrupado por Fecha */}
          {gruposPorFecha.length === 0 ? (
            <div className="bg-white/80 rounded-2xl border border-sky-100 p-12 text-center text-slate-500 font-display">
              No hay fotos cargadas para los filtros seleccionados.
            </div>
          ) : (
            <div className="space-y-8">
              {gruposPorFecha.map((grupo) => (
                <section
                  key={grupo.key}
                  className="bg-white/85 backdrop-blur rounded-2xl border border-sky-100 shadow-sm p-5 md:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-sky-100">
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 font-display text-xs font-bold uppercase tracking-wider ${badgeColorEsp[grupo.especialidad]}`}
                      >
                        {grupo.especialidad}
                      </span>
                      <div>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {grupo.nombreFecha}
                        </h2>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Calendar className="h-3.5 w-3.5 text-sky-600" />
                          <span>Fecha: {grupo.fechaEvento}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-display font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
                      {grupo.fotos.length} {grupo.fotos.length === 1 ? "foto" : "fotos"}
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {grupo.fotos.map((foto, i) => {
                      const isUserUploaded = foto.id.startsWith("user-foto-");
                      return (
                        <motion.div
                          key={foto.id}
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.03 }}
                          onClick={() => setLightboxFoto(foto)}
                          className="group relative cursor-pointer overflow-hidden rounded-xl border border-sky-100 bg-slate-900 shadow-sm hover:shadow-lg transition-all"
                        >
                          <div className="aspect-[4/3] overflow-hidden">
                            <img
                              src={foto.url}
                              alt={foto.titulo}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>

                          {/* Badges formato JPG / PNG */}
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow ${
                                foto.formato === "PNG"
                                  ? "bg-indigo-600 text-white"
                                  : "bg-amber-500 text-white"
                              }`}
                            >
                              {foto.formato}
                            </span>
                          </div>

                          {isUserUploaded && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteUserFoto(foto, e)}
                              title="Eliminar foto subida"
                              className="absolute top-2.5 right-2.5 rounded-full bg-black/60 hover:bg-red-600 text-white p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}

                          <div className="p-3 bg-white">
                            <p className="font-display text-xs font-bold text-slate-900 truncate">
                              {foto.titulo}
                            </p>
                            {foto.archivoNombre && (
                              <p className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">
                                {foto.archivoNombre}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Lightbox */}
        <Dialog
          open={!!lightboxFoto}
          onOpenChange={(val) => !val && setLightboxFoto(null)}
        >
          <DialogContent className="sm:max-w-4xl bg-slate-950 border-slate-800 text-white p-5">
            {lightboxFoto && (
              <div>
                <DialogHeader className="mb-3">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${badgeColorEsp[lightboxFoto.especialidad]}`}
                    >
                      {lightboxFoto.especialidad}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                      {lightboxFoto.formato}
                    </span>
                    <span className="text-xs text-slate-400">
                      {lightboxFoto.fechaEvento} · {lightboxFoto.nombreFecha}
                    </span>
                  </div>
                  <DialogTitle className="font-display text-xl font-bold text-white">
                    {lightboxFoto.titulo}
                  </DialogTitle>
                </DialogHeader>

                <div className="relative rounded-xl overflow-hidden bg-black border border-slate-800 flex items-center justify-center max-h-[65vh]">
                  <img
                    src={lightboxFoto.url}
                    alt={lightboxFoto.titulo}
                    className="max-h-[65vh] w-auto object-contain"
                  />
                  {fotosFiltradas.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => navigateLightbox(-1)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 hover:bg-white text-slate-900 p-2 shadow"
                        aria-label="Anterior"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateLightbox(1)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 hover:bg-white text-slate-900 p-2 shadow"
                        aria-label="Siguiente"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-300">
                    {lightboxFoto.descripcion || lightboxFoto.archivoNombre}
                  </p>
                  <a
                    href={lightboxFoto.url}
                    download={
                      lightboxFoto.archivoNombre ||
                      `${lightboxFoto.titulo}.${lightboxFoto.formato.toLowerCase()}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 hover:bg-sky-700 px-3 py-1.5 text-xs font-display font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Descargar ({lightboxFoto.formato})
                  </a>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal Subir Fotos JPG / PNG */}
        <Dialog open={openUpload} onOpenChange={setOpenUpload}>
          <DialogContent className="sm:max-w-xl bg-white border-sky-200 text-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-xl font-bold text-slate-900 uppercase">
                Subir Fotos a Galería (.JPG / .PNG)
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Elegí la especialidad y la fecha de la carrera para organizar automáticamente tus imágenes en formato JPG o PNG.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveUploads} className="space-y-4 mt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="font-display text-xs uppercase text-slate-700">
                    Especialidad *
                  </Label>
                  <Select
                    value={uploadEsp}
                    onValueChange={(v) =>
                      handleEspecialidadUploadChange(v as EspecialidadGaleria)
                    }
                  >
                    <SelectTrigger className="border-sky-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CAV">CAV (Velocidad)</SelectItem>
                      <SelectItem value="MXA">MXA (Motocross)</SelectItem>
                      <SelectItem value="ENDURO">ENDURO</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="font-display text-xs uppercase text-slate-700">
                    Fecha del evento *
                  </Label>
                  <Input
                    type="date"
                    value={uploadFecha}
                    onChange={(e) => setUploadFecha(e.target.value)}
                    className="border-sky-200"
                  />
                </div>
              </div>

              {/* Atajos fechas del calendario */}
              <div>
                <p className="text-[11px] text-slate-500 mb-1.5">
                  Fechas oficiales {uploadEsp} (atajo rápido):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FECHAS_SUGERIDAS_POR_ESPECIALIDAD[uploadEsp].map((sug) => (
                    <button
                      key={sug.fecha}
                      type="button"
                      onClick={() => {
                        setUploadFecha(sug.fecha);
                        setUploadNombreFecha(sug.nombre);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${
                        uploadFecha === sug.fecha
                          ? "bg-sky-100 border-sky-400 text-sky-900"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-sky-50"
                      }`}
                    >
                      {sug.nombre}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="font-display text-xs uppercase text-slate-700">
                  Nombre de la fecha / sede *
                </Label>
                <Input
                  value={uploadNombreFecha}
                  onChange={(e) => setUploadNombreFecha(e.target.value)}
                  placeholder="Ej: 1° Fecha CAV - Termas de Río Hondo"
                  className="border-sky-200"
                />
              </div>

              {/* Dropzone JPG / PNG */}
              <div className="space-y-2">
                <Label className="font-display text-xs uppercase text-slate-700">
                  Archivos de imagen (.JPG, .JPEG o .PNG) *
                </Label>
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-sky-300 rounded-xl cursor-pointer bg-sky-50/50 hover:bg-sky-50 transition-colors">
                  <Upload className="h-7 w-7 text-sky-500 mb-1" />
                  <span className="text-xs font-semibold text-sky-800">
                    Seleccioná una o varias fotos (.jpg / .png)
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">
                    Formatos admitidos: JPG, JPEG y PNG
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="hidden"
                    onChange={handleFilesSelected}
                  />
                </label>
              </div>

              {/* Previsualización */}
              {pendingFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    {pendingFiles.length} foto(s) lista(s) para guardar:
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {pendingFiles.map((pf, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-2 rounded-lg border border-sky-100 bg-slate-50"
                      >
                        <img
                          src={pf.preview}
                          alt={pf.titulo}
                          className="h-12 w-16 rounded object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <Input
                            value={pf.titulo}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPendingFiles((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, titulo: val } : item
                                )
                              );
                            }}
                            className="h-7 text-xs bg-white border-sky-200"
                          />
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                            <span className="font-bold text-sky-700">
                              {pf.formato}
                            </span>
                            <span className="truncate">{pf.file.name}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingFiles((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-1 text-slate-400 hover:text-red-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpenUpload(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={uploading || pendingFiles.length === 0}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-display"
                >
                  {uploading ? "Guardando..." : "Guardar en Galería"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
