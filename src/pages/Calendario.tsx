import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { getCategoriasPorEspecialidad } from "@/lib/categorias-reglamento";
import type { Piloto } from "@/lib/piloto";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ClipboardEdit,
  Clock,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface CarreraItem {
  id: string;
  nombre: string;
  fecha: string;
  rangoTexto?: string;
  lugar: string;
  especialidad: "CAV" | "MXA" | "ENDURO";
}

const CURRENT_YEAR = new Date().getFullYear();
const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const STORAGE_KEY = `camod_calendario_${CURRENT_YEAR}_v3`;
const RESERVAS_KEY = "camod_reservas_numeros_v1";
const INSCRIPCIONES_CAV_KEY = "camod_inscripciones_cav_2027_v1";
const INSCRIPCIONES_MXA_KEY = "camod_inscripciones_mxa_2027_v1";
const GP3_INSCRIPCION_URL = "https://gp3sports.lat/inscripcion.html";

function getArancelMxaPorCategoria(categoria: string): { efectivo: number; transferencia: number } {
  const c = categoria.toLowerCase();
  if (c.includes("50cc") || c.includes("65cc")) {
    return { efectivo: 120000, transferencia: 125000 };
  }
  if (c.includes("85cc")) {
    return { efectivo: 140000, transferencia: 145000 };
  }
  return { efectivo: 165000, transferencia: 170000 };
}

const DEFAULT_RACES: CarreraItem[] = [
  // ================= CAV 2027 (Oficial: 8 fechas · 3 sedes) =================
  { id: "cav-2027-1", nombre: "1° FECHA CAV 2027 — BUENOS AIRES", fecha: "2027-03-19", rangoTexto: "19–21 MARZO 2027", lugar: "Buenos Aires", especialidad: "CAV" },
  { id: "cav-2027-2", nombre: "2° FECHA CAV 2027 — SAN JUAN", fecha: "2027-05-14", rangoTexto: "14–16 MAYO 2027", lugar: "San Juan", especialidad: "CAV" },
  { id: "cav-2027-3", nombre: "3° FECHA CAV 2027 — TERMAS DE RÍO HONDO", fecha: "2027-06-25", rangoTexto: "25–27 JUNIO 2027", lugar: "Termas de Río Hondo", especialidad: "CAV" },
  { id: "cav-2027-4", nombre: "4° FECHA CAV 2027 — BUENOS AIRES", fecha: "2027-08-20", rangoTexto: "20–22 AGOSTO 2027", lugar: "Buenos Aires", especialidad: "CAV" },
  { id: "cav-2027-5", nombre: "5° FECHA CAV 2027 — TERMAS DE RÍO HONDO", fecha: "2027-09-17", rangoTexto: "17–19 SEPTIEMBRE 2027", lugar: "Termas de Río Hondo", especialidad: "CAV" },
  { id: "cav-2027-6", nombre: "6° FECHA CAV 2027 — SAN JUAN", fecha: "2027-10-22", rangoTexto: "22–24 OCTUBRE 2027", lugar: "San Juan", especialidad: "CAV" },
  { id: "cav-2027-7", nombre: "7° FECHA CAV 2027 — SAN JUAN", fecha: "2027-11-12", rangoTexto: "12–14 NOVIEMBRE 2027", lugar: "San Juan", especialidad: "CAV" },
  { id: "cav-2027-8", nombre: "8° FECHA CAV 2027 — GRAN FINAL BUENOS AIRES", fecha: "2027-12-10", rangoTexto: "10–12 DICIEMBRE 2027", lugar: "Buenos Aires · Gran Final", especialidad: "CAV" },

  // ================= MXA 2027 (Oficial: 8 fechas) =================
  { id: "mxa-2027-1", nombre: "1° FECHA MXA 2027", fecha: "2027-04-03", rangoTexto: "3 Y 4 DE ABRIL 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-2", nombre: "2° FECHA MXA 2027", fecha: "2027-05-08", rangoTexto: "8 Y 9 DE MAYO 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-3", nombre: "3° FECHA MXA 2027", fecha: "2027-06-05", rangoTexto: "5 Y 6 DE JUNIO 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-4", nombre: "4° FECHA MXA 2027", fecha: "2027-07-03", rangoTexto: "3 Y 4 DE JULIO 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-5", nombre: "5° FECHA MXA 2027", fecha: "2027-08-07", rangoTexto: "7 Y 8 DE AGOSTO 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-6", nombre: "6° FECHA MXA 2027", fecha: "2027-09-04", rangoTexto: "4 Y 5 DE SEPTIEMBRE 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-7", nombre: "7° FECHA MXA 2027", fecha: "2027-10-02", rangoTexto: "2 Y 3 DE OCTUBRE 2027", lugar: "Sede a confirmar", especialidad: "MXA" },
  { id: "mxa-2027-8", nombre: "8° FECHA MXA 2027", fecha: "2027-11-06", rangoTexto: "6 Y 9 DE NOVIEMBRE 2027", lugar: "Sede a confirmar", especialidad: "MXA" },

  // ================= ENDURO =================
  { id: "end-1", nombre: "ENDURO DEL VERANO", fecha: `${CURRENT_YEAR}-02-22`, lugar: "Villa Gesell, Buenos Aires", especialidad: "ENDURO" },
  { id: "end-2", nombre: "1° FECHA ENDURO - FECHA DOBLE", fecha: `${CURRENT_YEAR}-03-29`, lugar: "Santa María, Córdoba", especialidad: "ENDURO" },
  { id: "end-3", nombre: "2° FECHA ENDURO - FECHA DOBLE", fecha: `${CURRENT_YEAR}-04-26`, lugar: "Rincón, Neuquén", especialidad: "ENDURO" },
  { id: "end-4", nombre: "3° FECHA ENDURO - FECHA SIMPLE", fecha: `${CURRENT_YEAR}-06-14`, lugar: "Metán, Salta", especialidad: "ENDURO" },
  { id: "end-5", nombre: "4° FECHA ENDURO - FECHA DOBLE", fecha: `${CURRENT_YEAR}-07-19`, lugar: "Aguilares, Tucumán", especialidad: "ENDURO" },
  { id: "end-6", nombre: "5° FECHA ENDURO - FECHA SIMPLE", fecha: `${CURRENT_YEAR}-08-23`, lugar: "San Juan", especialidad: "ENDURO" },
  { id: "end-7", nombre: "6° FECHA ENDURO - FECHA DOBLE", fecha: `${CURRENT_YEAR}-09-27`, lugar: "Tupungato, Mendoza", especialidad: "ENDURO" },
  { id: "end-8", nombre: "7° FECHA ENDURO - FECHA DOBLE", fecha: `${CURRENT_YEAR}-11-15`, lugar: "S.C. Bariloche, Río Negro", especialidad: "ENDURO" },
];

function getVentanaInscripcion(fechaIso: string) {
  const inicioEvento = new Date(fechaIso + "T00:00:00");
  const finEvento = new Date(inicioEvento.getTime() + 2 * 24 * 60 * 60 * 1000);
  const apertura = new Date(inicioEvento.getTime() - 7 * 24 * 60 * 60 * 1000);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  if (hoy > finEvento) {
    return { estado: "finalizada" as const, aperturaTexto: apertura.toLocaleDateString("es-AR") };
  }
  if (hoy >= apertura && hoy <= finEvento) {
    return { estado: "abierta" as const, aperturaTexto: apertura.toLocaleDateString("es-AR") };
  }
  return { estado: "proxima" as const, aperturaTexto: apertura.toLocaleDateString("es-AR") };
}

export default function Calendario() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const catParam = (searchParams.get("cat") || "").toUpperCase();
  const lockedEspecialidad: "CAV" | "MXA" | "ENDURO" | null =
    catParam === "CAV" || catParam === "MXA" || catParam === "ENDURO" ? catParam : null;

  const [races, setRaces] = useState<CarreraItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CarreraItem[];
    } catch {
      // ignore
    }
    return DEFAULT_RACES;
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ nombre: "", fecha: "", lugar: "" });
  const [adding, setAdding] = useState(false);
  const [newRace, setNewRace] = useState({
    nombre: "",
    fecha: lockedEspecialidad === "CAV" ? "2027-03-19" : `${CURRENT_YEAR}-01-01`,
    lugar: "",
  });

  // Modal de Inscripción a Fecha CAV 2027
  const [inscripcionFecha, setInscripcionFecha] = useState<CarreraItem | null>(null);
  const [dniBusqueda, setDniBusqueda] = useState("");
  const [buscandoReserva, setBuscandoReserva] = useState(false);
  const [inscripcionCompletada, setInscripcionCompletada] = useState(false);
  const [mxaPaso, setMxaPaso] = useState<"inicial" | "logo_mxarg" | "planilla_mxarg" | "confirmada">("inicial");
  const [mxargForm, setMxargForm] = useState({
    nombreAcompanante: "",
    celularAcompanante: "",
    poseeLicenciaNacional: "" as "" | "si" | "no",
    licenciaFrente: "",
    licenciaDorso: "",
    categoria: "",
    medioPago: "transferencia" as "efectivo" | "transferencia",
    comprobantePago: "",
  });
  const [mxaEstadoFinal, setMxaEstadoFinal] = useState<"confirmada" | "pendiente_pago">("confirmada");
  const mxaCategorias = getCategoriasPorEspecialidad("MXA");

  const readFileAsDataUrl = (file: File | undefined, cb: (val: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const [insForm, setInsForm] = useState({
    nombre: "",
    apellido: "",
    documento: "",
    categoria: "",
    numeroMoto: "",
    email: "",
    celular: "",
    domicilio: "",
    localidad: "",
    equipo: "",
    marcaMoto: "",
    modeloMoto: "",
    numeroChasis: "",
    anioMoto: "",
    celularAcompanante: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(races));
  }, [races]);

  const filteredRaces = races
    .filter((r) => {
      if (lockedEspecialidad === "CAV" || lockedEspecialidad === "MXA") {
        return r.especialidad === lockedEspecialidad && r.fecha.startsWith("2027");
      }
      const sameYear = r.fecha.startsWith(String(CURRENT_YEAR));
      if (!sameYear) return false;
      if (lockedEspecialidad) return r.especialidad === lockedEspecialidad;
      return true;
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const startEdit = (r: CarreraItem) => {
    setEditingId(r.id);
    setDraft({ nombre: r.nombre, fecha: r.fecha, lugar: r.lugar });
  };

  const saveEdit = (id: string) => {
    if (!draft.nombre.trim() || !draft.fecha || !draft.lugar.trim()) {
      toast.error("Completá nombre, fecha y lugar.");
      return;
    }
    setRaces((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, nombre: draft.nombre.trim(), fecha: draft.fecha, lugar: draft.lugar.trim() } : r
      )
    );
    setEditingId(null);
    toast.success("Fecha actualizada correctamente.");
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRace.nombre.trim() || !newRace.fecha || !newRace.lugar.trim()) {
      toast.error("Completá nombre, fecha y lugar.");
      return;
    }
    const item: CarreraItem = {
      id: `${(lockedEspecialidad || "CAV").toLowerCase()}-${Date.now()}`,
      nombre: newRace.nombre.trim(),
      fecha: newRace.fecha,
      lugar: newRace.lugar.trim(),
      especialidad: lockedEspecialidad || "CAV",
    };
    setRaces((prev) => [...prev, item]);
    setNewRace({
      nombre: "",
      fecha: lockedEspecialidad === "CAV" ? "2027-03-19" : `${CURRENT_YEAR}-01-01`,
      lugar: "",
    });
    setAdding(false);
    toast.success("Nueva fecha agregada al calendario.");
  };

  const abrirInscripcion = (r: CarreraItem) => {
    setInscripcionFecha(r);
    setInscripcionCompletada(false);
    setMxaPaso("inicial");
    setMxargForm({
      nombreAcompanante: "",
      celularAcompanante: "",
      poseeLicenciaNacional: "",
      licenciaFrente: "",
      licenciaDorso: "",
      categoria: "",
      medioPago: "transferencia",
      comprobantePago: "",
    });
    setDniBusqueda("");
  };

  const autocompletarDesdeReserva = async () => {
    const cleanDni = dniBusqueda.trim().replace(/\D/g, "");
    if (!cleanDni) {
      toast.error("Ingresá tu DNI / N° de Identidad para buscar tu reserva.");
      return;
    }
    setBuscandoReserva(true);
    try {
      // 1. Buscar en reservas locales de Reserva de Números
      const raw = localStorage.getItem(RESERVAS_KEY);
      const localList: Piloto[] = raw ? JSON.parse(raw) : [];
      const foundLocal = localList.find((p) => p.dni.replace(/\D/g, "") === cleanDni);

      if (foundLocal) {
        const [marcaPart, modeloPart] = (foundLocal.marca || "").split(" - ");
        setInsForm((prev) => ({
          ...prev,
          nombre: foundLocal.nombre || prev.nombre,
          apellido: foundLocal.apellido || prev.apellido,
          documento: foundLocal.dni || cleanDni,
          categoria: foundLocal.clase || prev.categoria,
          numeroMoto: foundLocal.numero || prev.numeroMoto,
          email: foundLocal.email || prev.email,
          celular: foundLocal.telefono || prev.celular,
          domicilio: foundLocal.direccion || prev.domicilio,
          localidad: foundLocal.ciudad || prev.localidad,
          equipo: foundLocal.equipo || prev.equipo,
          marcaMoto: marcaPart || prev.marcaMoto,
          modeloMoto: modeloPart || prev.modeloMoto,
        }));
        toast.success("Datos autocompletados desde tu Reserva de Número.");
        return;
      }

      // 2. Buscar en Supabase profiles si existe
      const { data: prof } = await supabase
        .from("profiles")
        .select("nombre, apellido, dni, numero_moto, email, telefono, direccion, ciudad, equipo, marca, categories(name)")
        .eq("dni", cleanDni)
        .maybeSingle();

      if (prof) {
        setInsForm((prev) => ({
          ...prev,
          nombre: prof.nombre || prev.nombre,
          apellido: prof.apellido || prev.apellido,
          documento: prof.dni || cleanDni,
          categoria: ((prof.categories as { name?: string } | null)?.name) || prev.categoria,
          numeroMoto: prof.numero_moto || prev.numeroMoto,
          email: prof.email || prev.email,
          celular: prof.telefono || prev.celular,
          domicilio: prof.direccion || prev.domicilio,
          localidad: prof.ciudad || prev.localidad,
          equipo: prof.equipo || prev.equipo,
          marcaMoto: prof.marca || prev.marcaMoto,
        }));
        toast.success("Datos autocompletados desde tu perfil registrado.");
      } else {
        setInsForm((prev) => ({ ...prev, documento: cleanDni }));
        toast.info("No se encontró una reserva previa con ese DNI; podés completar los campos manualmente.");
      }
    } finally {
      setBuscandoReserva(false);
    }
  };

  const handleSubmitInscripcion = (e: React.FormEvent) => {
    e.preventDefault();
    const isCav = inscripcionFecha?.especialidad === "CAV";
    const isMxa = inscripcionFecha?.especialidad === "MXA";
    if (
      !insForm.nombre.trim() ||
      !insForm.apellido.trim() ||
      !insForm.documento.trim() ||
      !insForm.categoria.trim() ||
      !insForm.numeroMoto.trim() ||
      (!isMxa && !insForm.celularAcompanante.trim()) ||
      (isCav && (!insForm.marcaMoto.trim() || !insForm.modeloMoto.trim() || !insForm.numeroChasis.trim() || !insForm.anioMoto.trim()))
    ) {
      toast.error("Completá todos los campos obligatorios de la planilla.");
      return;
    }

    try {
      // Si es MXA y el piloto no tenía reserva previa en localStorage, registrarla automáticamente
      if (isMxa) {
        const resRaw = localStorage.getItem(RESERVAS_KEY);
        const resList: Piloto[] = resRaw ? JSON.parse(resRaw) : [];
        const cleanDni = insForm.documento.replace(/\D/g, "");
        if (!resList.some((p) => p.dni.replace(/\D/g, "") === cleanDni)) {
          resList.unshift({
            numero: insForm.numeroMoto.trim(),
            clase: insForm.categoria.trim(),
            nombre: insForm.nombre.trim(),
            apellido: insForm.apellido.trim(),
            provincia: "",
            direccion: insForm.domicilio.trim(),
            ciudad: insForm.localidad.trim(),
            telefono: insForm.celular.trim(),
            marca: [insForm.marcaMoto.trim(), insForm.modeloMoto.trim()].filter(Boolean).join(" - "),
            email: insForm.email.trim(),
            equipo: insForm.equipo.trim(),
            docTipo: "DNI",
            dni: insForm.documento.trim(),
            fechaNacimiento: "",
            reservaEstado: "pendiente_confirmacion",
          });
          localStorage.setItem(RESERVAS_KEY, JSON.stringify(resList));
        }
      }

      const storageTarget = isCav ? INSCRIPCIONES_CAV_KEY : INSCRIPCIONES_MXA_KEY;
      const prevRaw = localStorage.getItem(storageTarget);
      const prevList = prevRaw ? JSON.parse(prevRaw) : [];
      prevList.unshift({
        id: `${(inscripcionFecha?.especialidad || "CAV").toLowerCase()}-ins-${Date.now()}`,
        fecha_id: inscripcionFecha?.id,
        fecha_nombre: inscripcionFecha?.nombre,
        created_at: new Date().toISOString(),
        ...insForm,
      });
      localStorage.setItem(storageTarget, JSON.stringify(prevList));
    } catch {
      // ignore storage quota errors
    }

    setInscripcionCompletada(true);
    if (isMxa) {
      setMxargForm((prev) => ({ ...prev, categoria: insForm.categoria || prev.categoria }));
      setMxaPaso("logo_mxarg");
      toast.success("Datos cargados. Hacé clic en el logo de MXARG para confirmar tu inscripción.");
    } else {
      toast.success("Planilla de inscripción completada. Continuá en GP3.");
    }
  };

  const handleSubmitMxargPlanilla = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mxargForm.nombreAcompanante.trim() || !mxargForm.celularAcompanante.trim()) {
      toast.error("Completá el nombre y N° de celular del acompañante.");
      return;
    }
    if (!mxargForm.poseeLicenciaNacional) {
      toast.error("Indicá si poseés Licencia Nacional.");
      return;
    }
    if (mxargForm.poseeLicenciaNacional === "no") {
      toast.error("Debés tramitar tu Licencia Nacional antes de confirmar la inscripción.");
      navigate("/tramite-licencia?cat=MXA");
      return;
    }
    if (!mxargForm.licenciaFrente || !mxargForm.licenciaDorso) {
      toast.error("Subí la imagen del frente y del dorso de tu Licencia Nacional.");
      return;
    }
    if (!mxargForm.categoria) {
      toast.error("Seleccioná una categoría.");
      return;
    }
    if (mxargForm.medioPago === "transferencia" && !mxargForm.comprobantePago) {
      toast.error("Cargá la imagen del comprobante de pago por transferencia.");
      return;
    }

    const estadoFinal = mxargForm.medioPago === "efectivo" ? "pendiente_pago" : "confirmada";
    setMxaEstadoFinal(estadoFinal);
    setMxaPaso("confirmada");
    toast.success(
      estadoFinal === "pendiente_pago"
        ? "Inscripción registrada como Pendiente de pago."
        : "Inscripción al evento confirmada."
    );
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso + "T00:00:00");
    return {
      day: isNaN(d.getTime()) ? "--" : d.getDate().toString().padStart(2, "0"),
      month: isNaN(d.getTime()) ? "---" : MESES[d.getMonth()],
      year: isNaN(d.getTime()) ? CURRENT_YEAR : d.getFullYear(),
    };
  };

  return (
    <Layout>
      <section className="py-14">
        <div className="container max-w-5xl space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <button
                onClick={() => navigate("/")}
                className="mb-3 flex items-center gap-1.5 font-display text-xs text-primary hover:underline"
              >
                <ChevronLeft className="h-4 w-4" /> Volver al inicio
              </button>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
                  Calendario {lockedEspecialidad ? `${lockedEspecialidad} ` : ""}
                  {lockedEspecialidad === "CAV" || lockedEspecialidad === "MXA" ? "2027" : CURRENT_YEAR}
                </h1>
                {lockedEspecialidad && <Badge className="font-display">{lockedEspecialidad}</Badge>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {lockedEspecialidad === "CAV"
                  ? "Calendario oficial CAV 2027 (8 fechas). Preinscripción abierta para cada fecha."
                  : lockedEspecialidad === "MXA"
                  ? "Calendario oficial MXA 2027 (8 fechas). Preinscripción abierta para cada fecha (sujeto a modificación)."
                  : "Fechas oficiales del año en curso. Podés editar cualquier fecha o lugar ante cambios de programación."}
              </p>
            </div>

            <Button size="sm" onClick={() => setAdding(!adding)} className="font-display text-xs">
              <Plus className="mr-1.5 h-4 w-4" /> Agregar Fecha
            </Button>
          </div>

          {lockedEspecialidad === "MXA" && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">Calendario Oficial MXA 2027 (PDF)</h2>
                <p className="text-xs text-muted-foreground">
                  Documento oficial CAMoD — 8 fechas puntuables de Abril a Noviembre 2027 (sujeto a modificación).
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="text-xs font-display shrink-0">
                <a href="/calendarios/calendario-mxa-2027.pdf" target="_blank" rel="noopener noreferrer" download="calendario-mxa-2027.pdf">
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Ver / Descargar PDF
                </a>
              </Button>
            </div>
          )}

          {lockedEspecialidad === "CAV" && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">Calendario Oficial CAV 2027 (PDF)</h2>
                <p className="text-xs text-muted-foreground">
                  Documento oficial — 8 fechas puntuables en Buenos Aires, San Juan y Termas de Río Hondo.
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="text-xs font-display shrink-0">
                <a href="/calendarios/calendario-cav-2027.pdf" target="_blank" rel="noopener noreferrer" download="CALENDARIO-CAV-2027.pdf">
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Ver / Descargar PDF
                </a>
              </Button>
            </div>
          )}

          {adding && (
            <form onSubmit={handleAdd} className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-4 items-end">
              <div className="sm:col-span-2">
                <Label className="text-xs">Nombre del evento / fecha</Label>
                <Input
                  value={newRace.nombre}
                  onChange={(e) => setNewRace({ ...newRace, nombre: e.target.value })}
                  placeholder={`Ej: 9° FECHA ${lockedEspecialidad || "CAV"}`}
                />
              </div>
              <div>
                <Label className="text-xs">Fecha</Label>
                <Input
                  type="date"
                  value={newRace.fecha}
                  onChange={(e) => setNewRace({ ...newRace, fecha: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">Lugar / Circuito</Label>
                <Input
                  value={newRace.lugar}
                  onChange={(e) => setNewRace({ ...newRace, lugar: e.target.value })}
                  placeholder="Ciudad, Provincia"
                />
              </div>
              <div className="sm:col-span-4 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancelar</Button>
                <Button type="submit" size="sm">Guardar Fecha</Button>
              </div>
            </form>
          )}

          <div className="grid gap-4">
            {filteredRaces.map((r) => {
              const f = formatDate(r.fecha);
              const isEditing = editingId === r.id;
              const ventana =
                lockedEspecialidad === "CAV" || lockedEspecialidad === "MXA"
                  ? getVentanaInscripcion(r.fecha)
                  : null;

              return (
                <div
                  key={r.id}
                  className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 py-2 text-center">
                      <span className="font-display text-2xl font-bold text-primary leading-none">{f.day}</span>
                      <span className="text-[11px] font-bold uppercase text-primary/80">{f.month}</span>
                      <span className="text-[10px] text-muted-foreground">{f.year}</span>
                    </div>

                    {isEditing ? (
                      <div className="grid flex-1 gap-2 sm:grid-cols-3">
                        <Input
                          value={draft.nombre}
                          onChange={(e) => setDraft({ ...draft, nombre: e.target.value })}
                          className="h-8 text-xs"
                        />
                        <Input
                          type="date"
                          value={draft.fecha}
                          onChange={(e) => setDraft({ ...draft, fecha: e.target.value })}
                          className="h-8 text-xs"
                        />
                        <Input
                          value={draft.lugar}
                          onChange={(e) => setDraft({ ...draft, lugar: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </div>
                    ) : (
                      <div>
                        <h3 className="font-display text-base font-bold text-foreground">{r.nombre}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 text-primary" /> {r.lugar}
                          {r.rangoTexto && <span className="ml-2 font-medium text-foreground">({r.rangoTexto})</span>}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(lockedEspecialidad === "CAV" || lockedEspecialidad === "MXA") && !isEditing && (
                      <Button size="sm" onClick={() => abrirInscripcion(r)} className="h-8 text-xs font-display">
                        <ClipboardEdit className="mr-1.5 h-3.5 w-3.5" /> Inscribirse a esta fecha
                      </Button>
                    )}

                    {isEditing ? (
                      <>
                        <Button size="sm" onClick={() => saveEdit(r.id)} className="h-8 text-xs">
                          <Check className="mr-1 h-3.5 w-3.5" /> Guardar
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="h-8 text-xs">
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => startEdit(r)} className="h-8 text-xs">
                        <Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Modal de Inscripción a Fecha CAV 2027 */}
      <Dialog open={!!inscripcionFecha} onOpenChange={(o) => !o && setInscripcionFecha(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {inscripcionFecha && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-lg">
                  Inscripción — {inscripcionFecha.nombre}
                </DialogTitle>
              </DialogHeader>

              {inscripcionCompletada ? (
                <div className="space-y-5 py-4 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
                  <div>
                    <h3 className="font-display text-xl font-bold text-foreground">
                      ¡Planilla Completada!
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {inscripcionFecha.especialidad === "CAV"
                        ? "Hacé clic en el logo de GP3 para finalizar tu inscripción oficial en la plataforma de GP3 Sports."
                        : `Inscripción registrada para ${insForm.nombre} ${insForm.apellido} (#${insForm.numeroMoto} — ${insForm.categoria}).`}
                    </p>
                  </div>

                  {inscripcionFecha.especialidad === "CAV" ? (
                    <a
                      href={GP3_INSCRIPCION_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mx-auto flex max-w-xs flex-col items-center gap-3 rounded-xl border-2 border-primary bg-white p-6 shadow-md transition hover:scale-105"
                    >
                      <img
                        src="/logos/gp3-cav.jpg"
                        alt="GP3 Sports — Ir a inscripción"
                        className="h-28 w-auto object-contain"
                      />
                      <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-primary">
                        Ir a Inscripción GP3 <ExternalLink className="h-4 w-4" />
                      </span>
                    </a>
                  ) : mxaPaso === "logo_mxarg" ? (
                    <button
                      type="button"
                      onClick={() => setMxaPaso("planilla_mxarg")}
                      className="mx-auto flex max-w-xs flex-col items-center gap-3 rounded-xl border-2 border-primary bg-white p-6 shadow-md transition hover:scale-105"
                    >
                      <img
                        src="/logos/mxarg.png"
                        alt="MXARG — Confirmar Inscripción"
                        className="h-28 w-auto object-contain"
                      />
                      <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-primary">
                        Confirmar Inscripción en MXARG
                      </span>
                    </button>
                  ) : mxaPaso === "planilla_mxarg" ? (
                    <form onSubmit={handleSubmitMxargPlanilla} className="space-y-4 text-left pt-1">
                      <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 p-3">
                        <img src="/logos/mxarg.png" alt="MXARG" className="h-10 w-auto object-contain" />
                        <div>
                          <p className="font-display text-sm font-bold text-foreground">Confirmación de Inscripción — MXARG</p>
                          <p className="text-xs text-muted-foreground">
                            Piloto: {insForm.nombre} {insForm.apellido} (#{insForm.numeroMoto})
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label className="text-xs">Nombre de Acompañante *</Label>
                          <Input
                            value={mxargForm.nombreAcompanante}
                            onChange={(e) => setMxargForm({ ...mxargForm, nombreAcompanante: e.target.value })}
                            placeholder="Nombre y apellido"
                            required
                          />
                        </div>
                        <div>
                          <Label className="text-xs">N° de Celular *</Label>
                          <Input
                            value={mxargForm.celularAcompanante}
                            onChange={(e) => setMxargForm({ ...mxargForm, celularAcompanante: e.target.value })}
                            placeholder="+54 9 ..."
                            required
                          />
                        </div>
                      </div>

                      {/* Licencia Nacional */}
                      <div className="rounded-lg border border-border p-3.5 space-y-3">
                        <div>
                          <Label className="text-xs font-semibold">¿Posee Licencia Nacional? *</Label>
                          <Select
                            value={mxargForm.poseeLicenciaNacional}
                            onValueChange={(v) =>
                              setMxargForm({ ...mxargForm, poseeLicenciaNacional: v as "si" | "no" })
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Seleccionar Sí / No" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="si">Sí — Poseo Licencia Nacional</SelectItem>
                              <SelectItem value="no">No — Necesito tramitar Licencia Nacional</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {mxargForm.poseeLicenciaNacional === "si" && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <Label className="text-xs">Licencia Nacional — Frente *</Label>
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  readFileAsDataUrl(e.target.files?.[0], (val) =>
                                    setMxargForm((p) => ({ ...p, licenciaFrente: val }))
                                  )
                                }
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Licencia Nacional — Dorso *</Label>
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  readFileAsDataUrl(e.target.files?.[0], (val) =>
                                    setMxargForm((p) => ({ ...p, licenciaDorso: val }))
                                  )
                                }
                              />
                            </div>
                          </div>
                        )}

                        {mxargForm.poseeLicenciaNacional === "no" && (
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                            <span className="flex items-center gap-1.5">
                              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                              Para confirmar la inscripción necesitás tramitar tu Licencia Nacional.
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => navigate("/tramite-licencia?cat=MXA")}
                              className="shrink-0 font-display text-xs"
                            >
                              <FileText className="mr-1.5 h-3.5 w-3.5" /> Tramitar Licencia Nacional
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Categoría y Montos */}
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs">Categoría *</Label>
                          <Select
                            value={mxargForm.categoria}
                            onValueChange={(v) => setMxargForm({ ...mxargForm, categoria: v })}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Seleccionar categoría MXA" />
                            </SelectTrigger>
                            <SelectContent>
                              {mxaCategorias.map((c) => (
                                <SelectItem key={c.nombre} value={c.nombre}>
                                  {c.nombre}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {mxargForm.categoria && (() => {
                          const arancel = getArancelMxaPorCategoria(mxargForm.categoria);
                          return (
                            <div className="rounded-lg border border-sky-200 bg-sky-50/80 p-3.5 space-y-2 text-xs text-sky-950">
                              <p className="font-display font-bold text-sm">
                                Arancel — {mxargForm.categoria}
                              </p>
                              <p className="text-sky-900">
                                <strong>Detalle:</strong> Cobertura médica + MXDAY + Administrativa
                              </p>
                              <div className="grid gap-2 sm:grid-cols-2 pt-1">
                                <div className="rounded bg-white/90 border border-sky-200 p-2">
                                  <span className="text-[11px] text-muted-foreground">Efectivo</span>
                                  <p className="font-display text-base font-bold text-foreground">
                                    ${arancel.efectivo.toLocaleString("es-AR")}
                                  </p>
                                </div>
                                <div className="rounded bg-white/90 border border-sky-200 p-2">
                                  <span className="text-[11px] text-muted-foreground">Transferencia</span>
                                  <p className="font-display text-base font-bold text-foreground">
                                    ${arancel.transferencia.toLocaleString("es-AR")}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Forma de Pago */}
                      <div className="rounded-lg border border-border p-3.5 space-y-3">
                        <div>
                          <Label className="text-xs font-semibold">Medio de Pago *</Label>
                          <Select
                            value={mxargForm.medioPago}
                            onValueChange={(v) =>
                              setMxargForm({ ...mxargForm, medioPago: v as "efectivo" | "transferencia" })
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="transferencia">Transferencia Bancaria</SelectItem>
                              <SelectItem value="efectivo">Efectivo (Pendiente de pago)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {mxargForm.medioPago === "transferencia" ? (
                          <div className="space-y-3">
                            <div className="rounded-md border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950 space-y-1">
                              <p className="font-bold flex items-center gap-1.5">
                                <Building2 className="h-4 w-4 text-sky-700" /> Datos Bancarios para Transferencia — MXARG / CAMoD
                              </p>
                              <p><strong>Titular:</strong> Confederación Argentina de Motociclismo Deportivo (CAMoD)</p>
                              <p><strong>Alias:</strong> CAMOD.OFICIAL.ARG · <strong>Cuenta:</strong> Cuenta Corriente en Pesos</p>
                              <p><strong>Contacto / Comprobantes:</strong> info@camod.com.ar</p>
                            </div>
                            <div>
                              <Label className="text-xs">Cargar Comprobante de Pago (Imagen) *</Label>
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  readFileAsDataUrl(e.target.files?.[0], (val) =>
                                    setMxargForm((p) => ({ ...p, comprobantePago: val }))
                                  )
                                }
                              />
                              {mxargForm.comprobantePago && (
                                <img
                                  src={mxargForm.comprobantePago}
                                  alt="Comprobante de pago"
                                  className="mt-2 h-28 w-full rounded border object-contain bg-muted/20"
                                />
                              )}
                            </div>
                          </div>
                        ) : (
                          <p className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                            Al elegir <strong>Efectivo</strong>, el trámite figurará como <strong>Pendiente de pago</strong>.
                          </p>
                        )}
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-border">
                        <Button type="button" variant="outline" onClick={() => setMxaPaso("logo_mxarg")}>
                          Volver
                        </Button>
                        <Button
                          type="submit"
                          className="font-display text-xs"
                          disabled={mxargForm.poseeLicenciaNacional === "no"}
                        >
                          {mxargForm.medioPago === "efectivo" ? "Registrar (Pendiente de Pago)" : "Confirmar Inscripción al Evento"}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4 rounded-xl border border-green-500/40 bg-green-50/40 p-5 text-center">
                      <img src="/logos/mxarg.png" alt="MXARG" className="mx-auto h-16 w-auto object-contain" />
                      <Badge
                        className={
                          mxaEstadoFinal === "pendiente_pago"
                            ? "bg-amber-500/15 text-amber-800 border-amber-500/30"
                            : "bg-green-500/15 text-green-800 border-green-500/30"
                        }
                      >
                        {mxaEstadoFinal === "pendiente_pago" ? "Pendiente de pago (Efectivo)" : "Inscripción Confirmada"}
                      </Badge>
                      <p className="text-sm font-semibold text-foreground">
                        {mxaEstadoFinal === "pendiente_pago"
                          ? "Tu inscripción quedó registrada en estado Pendiente de pago."
                          : "¡Tu inscripción al evento ha sido confirmada!"}
                      </p>
                      <p className="rounded-md border border-sky-200 bg-white p-3 text-xs font-medium text-sky-950">
                        El piloto debe presentarse en la administrativa a firmar la responsabilidad civil y retirar la confirmación de la técnica.
                      </p>
                      <Button onClick={() => setInscripcionFecha(null)} className="font-display text-xs">
                        Cerrar
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmitInscripcion} className="space-y-4 pt-2">
                  {/* Buscador para autocompletar desde Reserva de Número */}
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
                    <Label className="text-xs font-semibold">
                      Autocompletar con tus datos de Reserva de Número (DNI / N° Identidad)
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        value={dniBusqueda}
                        onChange={(e) => setDniBusqueda(e.target.value)}
                        placeholder="Ingresá tu DNI para autocompletar..."
                        className="h-8 text-xs bg-white"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={autocompletarDesdeReserva}
                        disabled={buscandoReserva}
                        className="h-8 text-xs shrink-0"
                      >
                        <Search className="mr-1 h-3.5 w-3.5" /> Autocompletar
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">Nombre *</Label>
                      <Input value={insForm.nombre} onChange={(e) => setInsForm({ ...insForm, nombre: e.target.value })} required />
                    </div>
                    <div>
                      <Label className="text-xs">Apellido *</Label>
                      <Input value={insForm.apellido} onChange={(e) => setInsForm({ ...insForm, apellido: e.target.value })} required />
                    </div>
                    <div>
                      <Label className="text-xs">DNI / Documento *</Label>
                      <Input value={insForm.documento} onChange={(e) => setInsForm({ ...insForm, documento: e.target.value })} required />
                    </div>
                    <div>
                      <Label className="text-xs">Categoría *</Label>
                      <Input value={insForm.categoria} onChange={(e) => setInsForm({ ...insForm, categoria: e.target.value })} required />
                    </div>
                    <div>
                      <Label className="text-xs">Número de Moto *</Label>
                      <Input value={insForm.numeroMoto} onChange={(e) => setInsForm({ ...insForm, numeroMoto: e.target.value })} required />
                    </div>
                    <div>
                      <Label className="text-xs">Email</Label>
                      <Input type="email" value={insForm.email} onChange={(e) => setInsForm({ ...insForm, email: e.target.value })} />
                    </div>

                    {/* Campos específicos de moto y acompañante */}
                    <div>
                      <Label className="text-xs">Marca de Moto *</Label>
                      <Input value={insForm.marcaMoto} onChange={(e) => setInsForm({ ...insForm, marcaMoto: e.target.value })} required />
                    </div>
                    <div>
                      <Label className="text-xs">Modelo *</Label>
                      <Input value={insForm.modeloMoto} onChange={(e) => setInsForm({ ...insForm, modeloMoto: e.target.value })} required />
                    </div>
                    {inscripcionFecha.especialidad !== "MXA" && (
                      <div>
                        <Label className="text-xs">Número de Chasis *</Label>
                        <Input value={insForm.numeroChasis} onChange={(e) => setInsForm({ ...insForm, numeroChasis: e.target.value })} required />
                      </div>
                    )}
                    <div>
                      <Label className="text-xs">
                        Año de la Moto {inscripcionFecha.especialidad === "MXA" ? "(Opcional)" : "*"}
                      </Label>
                      <Input
                        type="number"
                        min={1990}
                        max={2028}
                        value={insForm.anioMoto}
                        onChange={(e) => setInsForm({ ...insForm, anioMoto: e.target.value })}
                        required={inscripcionFecha.especialidad !== "MXA"}
                      />
                    </div>
                    {inscripcionFecha.especialidad !== "MXA" && (
                      <div className="sm:col-span-2">
                        <Label className="text-xs">Número de Celular de un Acompañante *</Label>
                        <Input value={insForm.celularAcompanante} onChange={(e) => setInsForm({ ...insForm, celularAcompanante: e.target.value })} placeholder="+54 9 ..." required />
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setInscripcionFecha(null)}>Cancelar</Button>
                    <Button type="submit" className="font-display">Completar Inscripción</Button>
                  </div>
                </form>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
