import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Newspaper,
  Archive,
  Calendar,
  ChevronLeft,
  Search,
  PlusCircle,
  Sparkles,
  ArrowRight,
  Upload,
} from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Noticia,
  HOME_NEWS_LIMIT,
  getAllNoticias,
  publishNoticia,
  NOTICIAS_UPDATED_EVENT,
} from "@/lib/noticias-store";
import { fileToDataUrl } from "@/lib/galerias-store";

const CATEGORIAS = [
  "Todas",
  "Velocidad CAV",
  "Motocross MXA",
  "Enduro",
  "Técnica y Seguridad",
  "Institucional",
];

type VistaTab = "todas" | "inicio" | "archivo";

export default function Noticias() {
  const [noticias, setNoticias] = useState<Noticia[]>(() => getAllNoticias());
  const [vista, setVista] = useState<VistaTab>("todas");
  const [categoria, setCategoria] = useState("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [selectedNoticia, setSelectedNoticia] = useState<Noticia | null>(null);
  const [openPublish, setOpenPublish] = useState(false);

  const [form, setForm] = useState({
    titulo: "",
    categoria: "Velocidad CAV",
    autor: "Prensa CAMOD",
    resumen: "",
    contenido: "",
    imagen: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=800&auto=format&fit=crop",
  });

  useEffect(() => {
    const sync = () => setNoticias(getAllNoticias());
    window.addEventListener(NOTICIAS_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NOTICIAS_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const homeIds = new Set(noticias.slice(0, HOME_NEWS_LIMIT).map((n) => n.id));
  const enInicio = noticias.slice(0, HOME_NEWS_LIMIT);
  const archivadas = noticias.slice(HOME_NEWS_LIMIT);

  const baseList =
    vista === "inicio" ? enInicio : vista === "archivo" ? archivadas : noticias;

  const filtradas = baseList.filter((n) => {
    const okCat = categoria === "Todas" || n.categoria === categoria;
    const q = busqueda.trim().toLowerCase();
    const okSearch =
      !q ||
      n.titulo.toLowerCase().includes(q) ||
      n.resumen.toLowerCase().includes(q) ||
      n.contenido.toLowerCase().includes(q) ||
      n.autor.toLowerCase().includes(q);
    return okCat && okSearch;
  });

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Solo se aceptan imágenes JPG o PNG.");
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setForm((prev) => ({ ...prev, imagen: dataUrl }));
    toast.success("Imagen cargada correctamente.");
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titulo.trim() || !form.resumen.trim() || !form.contenido.trim()) {
      toast.error("Completá título, resumen y contenido de la novedad.");
      return;
    }
    const { reemplazada } = publishNoticia({
      titulo: form.titulo.trim(),
      categoria: form.categoria,
      autor: form.autor.trim() || "Prensa CAMOD",
      resumen: form.resumen.trim(),
      contenido: form.contenido.trim(),
      imagen: form.imagen.trim(),
    });

    setOpenPublish(false);
    setForm({
      titulo: "",
      categoria: "Velocidad CAV",
      autor: "Prensa CAMOD",
      resumen: "",
      contenido: "",
      imagen: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=800&auto=format&fit=crop",
    });

    if (reemplazada) {
      toast.success(
        `Noticia publicada en Inicio. "${reemplazada.titulo}" pasó al Archivo Histórico.`
      );
    } else {
      toast.success("Noticia publicada en Inicio.");
    }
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
        {/* Cabecera */}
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
                <div className="inline-flex items-center gap-2 rounded-full bg-sky-100 border border-sky-300 px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-sky-800 mb-2">
                  <Newspaper className="h-3.5 w-3.5" /> Archivo General de Noticias
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight uppercase">
                  Novedades y Archivo Histórico CAMOD
                </h1>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                  Aquí se almacenan todas las novedades de CAMOD, incluyendo aquellas que fueron reemplazadas por nuevas noticias en la página principal.
                </p>
              </div>
              <Button
                onClick={() => setOpenPublish(true)}
                className="bg-sky-600 hover:bg-sky-700 text-white font-display tracking-wider text-xs"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Publicar Novedad en Inicio
              </Button>
            </div>
          </div>
        </div>

        <div className="container py-8">
          {/* Pestañas de vista + Búsqueda */}
          <div className="bg-white/85 backdrop-blur rounded-2xl border border-sky-100 p-5 shadow-sm mb-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setVista("todas")}
                  className={`px-4 py-2 rounded-full font-display text-xs font-bold border transition-all ${
                    vista === "todas"
                      ? "bg-sky-600 text-white border-sky-600 shadow"
                      : "bg-white text-slate-600 border-slate-200 hover:border-sky-300"
                  }`}
                >
                  Todas ({noticias.length})
                </button>
                <button
                  onClick={() => setVista("inicio")}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-display text-xs font-bold border transition-all ${
                    vista === "inicio"
                      ? "bg-sky-600 text-white border-sky-600 shadow"
                      : "bg-white text-slate-600 border-slate-200 hover:border-sky-300"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Actuales en Inicio ({enInicio.length})
                </button>
                <button
                  onClick={() => setVista("archivo")}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-display text-xs font-bold border transition-all ${
                    vista === "archivo"
                      ? "bg-slate-800 text-white border-slate-800 shadow"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <Archive className="h-3.5 w-3.5" />
                  Reemplazadas / Archivo Histórico ({archivadas.length})
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-500" />
                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por título o contenido..."
                  className="pl-9 h-9 text-xs bg-white border-sky-200 rounded-full"
                />
              </div>
            </div>

            {/* Filtro por categoría */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-sky-100">
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoria(cat)}
                  className={`px-3 py-1 rounded-full font-display text-[11px] font-semibold border transition-all ${
                    categoria === cat
                      ? "bg-sky-100 text-sky-900 border-sky-400"
                      : "bg-white text-slate-500 border-slate-200 hover:border-sky-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Grilla de noticias */}
          {filtradas.length === 0 ? (
            <div className="bg-white/80 rounded-2xl border border-sky-100 p-12 text-center text-slate-500 font-display">
              No se encontraron noticias con los filtros seleccionados.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtradas.map((noticia, idx) => {
                const esDeInicio = homeIds.has(noticia.id);
                return (
                  <motion.div
                    key={noticia.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    onClick={() => setSelectedNoticia(noticia)}
                    className="group cursor-pointer flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-200/80 bg-white shadow-sm hover:shadow-xl hover:border-sky-400 hover:-translate-y-1 transition-all"
                  >
                    <div>
                      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                        <img
                          src={noticia.imagen}
                          alt={noticia.titulo}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          <span className="rounded-full bg-sky-600/90 backdrop-blur px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                            {noticia.categoria}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow ${
                              esDeInicio
                                ? "bg-emerald-500/95 text-white"
                                : "bg-slate-800/85 text-slate-100"
                            }`}
                          >
                            {esDeInicio ? "En Portada" : "Archivo Histórico"}
                          </span>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-sky-600" />
                            {noticia.fecha}
                          </span>
                          <span className="text-slate-400 truncate max-w-[140px]">
                            {noticia.autor}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors">
                          {noticia.titulo}
                        </h3>
                        <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {noticia.resumen}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-display font-semibold text-sky-700">
                      <span>Leer completa</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal lectura */}
        <Dialog
          open={!!selectedNoticia}
          onOpenChange={(val) => !val && setSelectedNoticia(null)}
        >
          <DialogContent className="sm:max-w-2xl bg-white border-sky-200 text-slate-900 p-6 md:p-8 max-h-[90vh] overflow-y-auto">
            {selectedNoticia && (
              <div>
                <DialogHeader className="mb-4">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="rounded-full bg-sky-100 text-sky-800 px-3 py-0.5 text-xs font-bold uppercase tracking-wider">
                      {selectedNoticia.categoria}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {selectedNoticia.fecha}
                    </span>
                    <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {homeIds.has(selectedNoticia.id)
                        ? "Activa en Portada"
                        : "Archivo Histórico"}
                    </span>
                  </div>
                  <DialogTitle className="font-display text-2xl font-bold text-slate-900 leading-tight">
                    {selectedNoticia.titulo}
                  </DialogTitle>
                  <div className="text-xs text-slate-500 font-medium pt-1">
                    Por {selectedNoticia.autor} · Confederación Argentina de Motociclismo Deportivo
                  </div>
                </DialogHeader>

                <div className="rounded-xl overflow-hidden mb-5 border border-sky-100 max-h-72">
                  <img
                    src={selectedNoticia.imagen}
                    alt={selectedNoticia.titulo}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="text-sm text-slate-700 leading-relaxed space-y-3">
                  <p className="font-semibold text-slate-900 text-base">
                    {selectedNoticia.resumen}
                  </p>
                  <p className="whitespace-pre-line">{selectedNoticia.contenido}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedNoticia(null)}
                    className="font-display text-xs"
                  >
                    Cerrar
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal Publicar Nueva Novedad (desplaza la más vieja de portada al archivo) */}
        <Dialog open={openPublish} onOpenChange={setOpenPublish}>
          <DialogContent className="sm:max-w-xl bg-white border-sky-200 text-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-xl font-bold text-slate-900 uppercase">
                Publicar Nueva Noticia
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Se mostrará entre las 4 noticias de la página principal; la noticia reemplazada quedará almacenada automáticamente en el Archivo Histórico.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handlePublish} className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <Label className="font-display text-xs uppercase text-slate-700">
                  Título *
                </Label>
                <Input
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Ej: Confirmada la 2° fecha del Campeonato..."
                  className="border-sky-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="font-display text-xs uppercase text-slate-700">
                    Categoría
                  </Label>
                  <Select
                    value={form.categoria}
                    onValueChange={(v) => setForm({ ...form, categoria: v })}
                  >
                    <SelectTrigger className="border-sky-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIAS.filter((c) => c !== "Todas").map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="font-display text-xs uppercase text-slate-700">
                    Autor / Prensa
                  </Label>
                  <Input
                    value={form.autor}
                    onChange={(e) => setForm({ ...form, autor: e.target.value })}
                    className="border-sky-200"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="font-display text-xs uppercase text-slate-700">
                  Resumen breve *
                </Label>
                <Textarea
                  rows={2}
                  value={form.resumen}
                  onChange={(e) => setForm({ ...form, resumen: e.target.value })}
                  placeholder="Síntesis que aparece en la tarjeta de portada..."
                  className="border-sky-200"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-display text-xs uppercase text-slate-700">
                  Contenido completo *
                </Label>
                <Textarea
                  rows={4}
                  value={form.contenido}
                  onChange={(e) => setForm({ ...form, contenido: e.target.value })}
                  placeholder="Desarrollo completo de la noticia..."
                  className="border-sky-200"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-display text-xs uppercase text-slate-700">
                  Imagen (URL o subir JPG/PNG)
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={form.imagen.startsWith("data:") ? "Imagen local cargada" : form.imagen}
                    onChange={(e) => setForm({ ...form, imagen: e.target.value })}
                    placeholder="https://..."
                    className="border-sky-200 flex-1"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-sky-800 cursor-pointer shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    JPG/PNG
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      className="hidden"
                      onChange={handleImageFile}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpenPublish(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="bg-sky-600 hover:bg-sky-700 text-white font-display"
                >
                  Publicar Noticia
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
