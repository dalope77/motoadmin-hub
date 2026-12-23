import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import DomicilioFields from "@/components/DomicilioFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useSignedUrl } from "@/hooks/use-signed-url";
import { CAMOD_CONTACTO, CAMOD_FEDERACIONES, CAMOD_REQUERIMIENTOS_LICENCIA } from "@/data/camod-official";
import { getCategoriasPorEspecialidad } from "@/lib/categorias-reglamento";
import type { Piloto } from "@/lib/piloto";
import { toast } from "sonner";
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  Phone,
  Plus,
  Search,
  Shield,
  Users,
} from "lucide-react";

type Especialidad = "CAV" | "MXA" | "ENDURO";
type MedioPago = "transferencia" | "efectivo";
type PagoEstado = "pendiente_pago" | "en_revision" | "pagado";
type TipoLicenciaRol = "piloto" | "concurrente" | "provincial";

interface LicenciaPilotoRow {
  id: string;
  tipoRol?: TipoLicenciaRol;
  nombre: string;
  apellido: string;
  docTipo: string;
  documento: string;
  numeroMoto: string;
  categoria: string;
  especialidad: Especialidad;
  fechaPago: string;
  medioPago: MedioPago;
  pagoEstado: PagoEstado;
  comprobantePath: string | null;
  comprobanteDataUrl?: string | null;
  valorPagado: number;
}

const LOCAL_TRAMITES_KEY = "camod_tramites_licencias_v1";
const RESERVAS_KEY = "camod_reservas_numeros_v1";

const PROVINCIAS_ARGENTINAS = [
  "Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Ciudad Autónoma de Buenos Aires",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
] as const;

function getFederacionesPorProvincia(provincia: string) {
  const p = provincia.toLowerCase();
  const nea = ["chaco", "corrientes", "formosa", "misiones"];
  const noa = ["catamarca", "jujuy", "salta", "santiago del estero", "tucumán"];

  const matched = CAMOD_FEDERACIONES.filter((f) => {
    const reg = f.region.toLowerCase();
    if (p.includes("buenos aires") && reg.includes("buenos aires")) return true;
    if (reg.includes(p)) return true;
    if (nea.includes(p) && reg.includes("nea")) return true;
    if (noa.includes(p) && reg.includes("noroeste")) return true;
    return false;
  });

  if (matched.length > 0) return matched;
  return [
    {
      nombre: "CAMoD — Sede Central (Delegación Nacional)",
      region: provincia,
      descripcion: `Atención y gestión de licencias provinciales para ${provincia}.`,
      email: CAMOD_CONTACTO.email,
      telefono: CAMOD_CONTACTO.telefono,
    },
  ];
}

function calcularEdadActual(fechaNacimiento: string): number | null {
  if (!fechaNacimiento) return null;
  const hoy = new Date();
  const nac = new Date(fechaNacimiento + "T00:00:00");
  if (isNaN(nac.getTime())) return null;
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

function esMenorDe18(fechaNacimiento: string): boolean {
  const edad = calcularEdadActual(fechaNacimiento);
  return edad !== null && edad < 18;
}

function ComprobanteThumb({
  path,
  dataUrl,
  onOpen,
}: {
  path: string | null;
  dataUrl?: string | null;
  onOpen: (url: string) => void;
}) {
  const signedUrl = useSignedUrl("comprobantes", path);
  const src = dataUrl || signedUrl;

  if (!path && !dataUrl) {
    return (
      <div className="flex h-12 w-16 items-center justify-center rounded border border-dashed border-border bg-muted/40 text-[10px] text-muted-foreground">
        <ImageIcon className="h-4 w-4" />
      </div>
    );
  }
  if (!src) return <div className="h-12 w-16 animate-pulse rounded bg-muted" />;

  return (
    <button
      type="button"
      onClick={() => onOpen(src)}
      className="group relative h-12 w-16 overflow-hidden rounded border border-border bg-white"
      title="Ver comprobante"
    >
      <img src={src} alt="Comprobante" className="h-full w-full object-cover" />
      <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
        <Eye className="h-4 w-4 text-white" />
      </span>
    </button>
  );
}

export default function TramiteLicencia() {
  const { isFederacion } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const modoNacionales = searchParams.get("modo") === "nacionales";
  const catParam = (searchParams.get("cat") || "").toUpperCase();
  const especialidad: Especialidad =
    catParam === "MXA" || catParam === "ENDURO" ? catParam : "CAV";

  const [filtroEspNacional, setFiltroEspNacional] = useState<string>("TODAS");
  const [filtroRolNacional, setFiltroRolNacional] = useState<string>("TODOS");
  const [selectedProvincia, setSelectedProvincia] = useState<string | null>(null);
  const [showConcurrenteModal, setShowConcurrenteModal] = useState(false);

  // Formulario Planilla Licencia Provincial (todos obligatorios)
  const [provForm, setProvForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    fechaNacimiento: "",
    domicilio: "",
    localidad: "",
    provincia: "",
    celular: "",
    email: "",
  });
  const [provFichaHoja1, setProvFichaHoja1] = useState<string | null>(null);
  const [provFichaHoja2, setProvFichaHoja2] = useState<string | null>(null);
  const [provAutorizacionMenor, setProvAutorizacionMenor] = useState<string | null>(null);
  const [provErrors, setProvErrors] = useState<
    Partial<Record<keyof typeof provForm | "fichaHoja1" | "fichaHoja2" | "autorizacionMenor", string>>
  >({});
  const provMenorDeEdad = useMemo(() => esMenorDe18(provForm.fechaNacimiento), [provForm.fechaNacimiento]);

  // Formulario Concurrente / Jefe de Equipo (>= 21 años inclusive)
  const [concForm, setConcForm] = useState({
    nombre: "",
    apellido: "",
    docTipo: "DNI",
    documento: "",
    fechaNacimiento: "",
    medioPago: "transferencia" as MedioPago,
    valorPagado: "",
  });
  const [concComprobante, setConcComprobante] = useState<string | null>(null);
  const edadConcurrente = useMemo(
    () => calcularEdadActual(concForm.fechaNacimiento),
    [concForm.fechaNacimiento]
  );
  const concurrenteHabilitadoEdad = edadConcurrente !== null && edadConcurrente >= 21;

  const [dbRows, setDbRows] = useState<LicenciaPilotoRow[]>([]);
  const [localRows, setLocalRows] = useState<LicenciaPilotoRow[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_TRAMITES_KEY);
      return raw ? (JSON.parse(raw) as LicenciaPilotoRow[]) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [showIniciarModal, setShowIniciarModal] = useState(false);
  const [buscandoDni, setBuscandoDni] = useState(false);

  // Formulario Iniciar Trámite
  const [form, setForm] = useState({
    docTipo: "DNI",
    documento: "",
    nombre: "",
    apellido: "",
    fechaNacimiento: "",
    categoria: "",
    numeroMoto: "",
    tieneLicenciaProvincial: "si" as "si" | "no",
    medioPago: "transferencia" as MedioPago,
    valorPagado: "",
  });

  // Archivos cargados
  const [fichaHoja1, setFichaHoja1] = useState<string | null>(null);
  const [fichaHoja2, setFichaHoja2] = useState<string | null>(null);
  const [licProvFrente, setLicProvFrente] = useState<string | null>(null);
  const [licProvDorso, setLicProvDorso] = useState<string | null>(null);
  const [autorizacionMenor, setAutorizacionMenor] = useState<string | null>(null);
  const [comprobantePreview, setComprobantePreview] = useState<string | null>(null);

  const menorDeEdad = useMemo(() => esMenorDe18(form.fechaNacimiento), [form.fechaNacimiento]);
  const categoriasEspecialidad = useMemo(() => getCategoriasPorEspecialidad(especialidad), [especialidad]);

  useEffect(() => {
    localStorage.setItem(LOCAL_TRAMITES_KEY, JSON.stringify(localRows));
  }, [localRows]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("tramite_submissions")
        .select(
          "id, created_at, data, medio_pago, pago_status, comprobante_url, datos_pago, profiles(nombre, apellido, doc_tipo, dni, numero_moto), categories(name)"
        )
        .eq("tramite_type", "licencia_anual")
        .order("created_at", { ascending: false });

      if (mounted) {
        const mapped: LicenciaPilotoRow[] = (data ?? []).map((item: Record<string, unknown>) => {
          const prof = item.profiles as {
            nombre?: string;
            apellido?: string;
            doc_tipo?: string;
            dni?: string;
            numero_moto?: string;
          } | null;
          const cat = item.categories as { name?: string } | null;
          const datosPago = (item.datos_pago as Record<string, unknown> | null) ?? {};
          const extra = (item.data as Record<string, unknown> | null) ?? {};
          const medio: MedioPago = item.medio_pago === "efectivo" ? "efectivo" : "transferencia";
          const fechaRaw =
            (datosPago.fecha as string) ||
            (item.created_at ? String(item.created_at).split("T")[0] : "");
          const monto = Number(datosPago.monto ?? extra.valor_pagado ?? 0);
          const espRaw = String(extra.especialidad ?? "CAV").toUpperCase();
          const esp: Especialidad = espRaw === "MXA" || espRaw === "ENDURO" ? espRaw : "CAV";
          const pStatus: PagoEstado =
            item.pago_status === "aprobado"
              ? "pagado"
              : medio === "efectivo"
              ? "pendiente_pago"
              : "en_revision";

          return {
            id: String(item.id),
            nombre: prof?.nombre || String(extra.nombre ?? "-"),
            apellido: prof?.apellido || String(extra.apellido ?? "-"),
            docTipo: prof?.doc_tipo || "DNI",
            documento: prof?.dni || String(extra.dni ?? "-"),
            numeroMoto: prof?.numero_moto || String(extra.numero ?? "-"),
            categoria: cat?.name || String(extra.categoria ?? "-"),
            especialidad: esp,
            fechaPago: fechaRaw,
            medioPago: medio,
            pagoEstado: pStatus,
            comprobantePath: (item.comprobante_url as string | null) ?? null,
            valorPagado: Number.isFinite(monto) ? monto : 0,
          };
        });
        setDbRows(mapped);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const readFileAsDataUrl = (file: File | undefined, setter: (v: string | null) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
  };

  const autocompletarPorDocumento = async () => {
    const clean = form.documento.trim().replace(/\D/g, "");
    if (!clean) {
      toast.error("Ingresá tu número de documento / RUT / Pasaporte.");
      return;
    }
    setBuscandoDni(true);
    try {
      const raw = localStorage.getItem(RESERVAS_KEY);
      const localList: Piloto[] = raw ? JSON.parse(raw) : [];
      const foundLocal = localList.find((p) => p.dni.replace(/\D/g, "") === clean);
      if (foundLocal) {
        setForm((prev) => ({
          ...prev,
          docTipo: foundLocal.docTipo || prev.docTipo,
          nombre: foundLocal.nombre || prev.nombre,
          apellido: foundLocal.apellido || prev.apellido,
          categoria: foundLocal.clase || prev.categoria,
          numeroMoto: foundLocal.numero || prev.numeroMoto,
          fechaNacimiento: foundLocal.fechaNacimiento || prev.fechaNacimiento,
        }));
        toast.success("Datos autocompletados desde la base de datos de pilotos.");
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("nombre, apellido, doc_tipo, dni, numero_moto, fecha_nacimiento, categories(name)")
        .eq("dni", clean)
        .maybeSingle();

      if (prof) {
        setForm((prev) => ({
          ...prev,
          docTipo: prof.doc_tipo || prev.docTipo,
          nombre: prof.nombre || prev.nombre,
          apellido: prof.apellido || prev.apellido,
          categoria: ((prof.categories as { name?: string } | null)?.name) || prev.categoria,
          numeroMoto: prof.numero_moto || prev.numeroMoto,
          fechaNacimiento: prof.fecha_nacimiento || prev.fechaNacimiento,
        }));
        toast.success("Datos autocompletados desde tu perfil registrado.");
      } else {
        toast.info("No se encontró en la base de datos. Completá tus datos manualmente.");
      }
    } finally {
      setBuscandoDni(false);
    }
  };

  const handleIniciarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellido.trim() || !form.documento.trim() || !form.categoria) {
      toast.error("Completá nombre, apellido, documento y categoría.");
      return;
    }

    // Validación de documentación obligatoria según especialidad
    if (especialidad === "MXA" && form.tieneLicenciaProvincial === "si") {
      if (!licProvFrente || !licProvDorso) {
        toast.error("Cargá las imágenes del frente y dorso de tu licencia provincial.");
        return;
      }
    } else {
      if (!fichaHoja1 || !fichaHoja2) {
        toast.error("Cargá ambas hojas de la Ficha Médica completada.");
        return;
      }
    }

    if (menorDeEdad && !autorizacionMenor) {
      toast.error("Al ser menor de 18 años debés cargar la Autorización de Menor de Edad.");
      return;
    }

    if (form.medioPago === "transferencia" && !comprobantePreview) {
      toast.error("Subí la imagen del comprobante de transferencia.");
      return;
    }

    const nuevo: LicenciaPilotoRow = {
      id: `lic-${Date.now()}`,
      tipoRol: "piloto",
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      docTipo: form.docTipo,
      documento: form.documento.trim(),
      numeroMoto: form.numeroMoto.trim() || "-",
      categoria: form.categoria,
      especialidad,
      fechaPago: new Date().toISOString().split("T")[0],
      medioPago: form.medioPago,
      pagoEstado: form.medioPago === "efectivo" ? "pendiente_pago" : "en_revision",
      comprobantePath: null,
      comprobanteDataUrl: form.medioPago === "transferencia" ? comprobantePreview : null,
      valorPagado: Number(form.valorPagado) || 0,
    };

    setLocalRows((prev) => [nuevo, ...prev]);
    setShowIniciarModal(false);
    setFichaHoja1(null);
    setFichaHoja2(null);
    setLicProvFrente(null);
    setLicProvDorso(null);
    setAutorizacionMenor(null);
    setComprobantePreview(null);
    setForm({
      docTipo: "DNI",
      documento: "",
      nombre: "",
      apellido: "",
      fechaNacimiento: "",
      categoria: "",
      numeroMoto: "",
      tieneLicenciaProvincial: "si",
      medioPago: "transferencia",
      valorPagado: "",
    });

    toast.success(
      nuevo.medioPago === "efectivo"
        ? "Trámite registrado en estado Pendiente de pago hasta confirmar el efectivo."
        : "Trámite de licencia enviado con comprobante de transferencia."
    );
  };

  const handleConcurrenteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!concForm.nombre.trim() || !concForm.apellido.trim() || !concForm.documento.trim() || !concForm.fechaNacimiento) {
      toast.error("Completá todos los campos obligatorios del concurrente.");
      return;
    }
    if (!concurrenteHabilitadoEdad) {
      toast.error("Para tramitar la licencia de Concurrente debés tener 21 años cumplidos o más.");
      return;
    }
    if (concForm.medioPago === "transferencia" && !concComprobante) {
      toast.error("Adjuntá la imagen del comprobante de transferencia para finalizar el trámite.");
      return;
    }

    const nuevo: LicenciaPilotoRow = {
      id: `lic-conc-${Date.now()}`,
      tipoRol: "concurrente",
      nombre: concForm.nombre.trim(),
      apellido: concForm.apellido.trim(),
      docTipo: concForm.docTipo,
      documento: concForm.documento.trim(),
      numeroMoto: "-",
      categoria: "Concurrente / Jefe de Equipo",
      especialidad,
      fechaPago: new Date().toISOString().split("T")[0],
      medioPago: concForm.medioPago,
      pagoEstado: concForm.medioPago === "efectivo" ? "pendiente_pago" : "pagado",
      comprobantePath: null,
      comprobanteDataUrl: concForm.medioPago === "transferencia" ? concComprobante : null,
      valorPagado: Number(concForm.valorPagado) || 0,
    };

    setLocalRows((prev) => [nuevo, ...prev]);
    setShowConcurrenteModal(false);
    setConcComprobante(null);
    setConcForm({
      nombre: "",
      apellido: "",
      docTipo: "DNI",
      documento: "",
      fechaNacimiento: "",
      medioPago: "transferencia",
      valorPagado: "",
    });
    toast.success(
      nuevo.medioPago === "efectivo"
        ? "Licencia de Concurrente registrada como Pendiente de confirmación (efectivo)."
        : "Trámite de Licencia de Concurrente finalizado correctamente."
    );
  };

  const confirmarPagoEfectivo = (id: string) => {
    setLocalRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, pagoEstado: "pagado" } : r))
    );
    toast.success("Pago en efectivo confirmado.");
  };

  const handleProvincialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const provinciaVal = (provForm.provincia || selectedProvincia || "").trim();
    const errs: Partial<
      Record<keyof typeof provForm | "fichaHoja1" | "fichaHoja2" | "autorizacionMenor", string>
    > = {};

    if (!provForm.nombre.trim() || provForm.nombre.trim().length < 2) errs.nombre = "Ingresá tu nombre.";
    if (!provForm.apellido.trim() || provForm.apellido.trim().length < 2) errs.apellido = "Ingresá tu apellido.";
    const dniDigits = provForm.dni.replace(/\D/g, "");
    if (dniDigits.length < 7 || dniDigits.length > 10) errs.dni = "Ingresá un N° de DNI válido (7 a 10 dígitos).";
    if (!provForm.fechaNacimiento) errs.fechaNacimiento = "Ingresá tu fecha de nacimiento.";
    if (!provForm.domicilio.trim() || provForm.domicilio.trim().length < 3) errs.domicilio = "Ingresá tu domicilio.";
    if (!provForm.localidad.trim() || provForm.localidad.trim().length < 2) errs.localidad = "Ingresá tu localidad.";
    if (!provinciaVal) errs.provincia = "Seleccioná la provincia.";
    if (provForm.celular.replace(/\D/g, "").length < 8) errs.celular = "Ingresá un número celular válido (mínimo 8 dígitos).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(provForm.email.trim())) errs.email = "Ingresá una dirección de mail válida.";
    if (!provFichaHoja1) errs.fichaHoja1 = "Cargá la imagen de la 1° hoja de la Ficha Médica.";
    if (!provFichaHoja2) errs.fichaHoja2 = "Cargá la imagen de la 2° hoja de la Ficha Médica.";
    if (provMenorDeEdad && !provAutorizacionMenor) {
      errs.autorizacionMenor = "Al ser menor de 18 años, debés cargar la Autorización de Menor de Edad.";
    }

    if (Object.keys(errs).length > 0) {
      setProvErrors(errs);
      toast.error("Completá correctamente todos los campos y documentos obligatorios resaltados.");
      return;
    }

    setProvErrors({});
    const nuevo: LicenciaPilotoRow = {
      id: `prov-${Date.now()}`,
      tipoRol: "provincial",
      nombre: provForm.nombre.trim(),
      apellido: provForm.apellido.trim(),
      docTipo: "DNI",
      documento: provForm.dni.trim(),
      numeroMoto: "-",
      categoria: `Provincial — ${provinciaVal}`,
      especialidad: "MXA",
      fechaPago: new Date().toISOString().split("T")[0],
      medioPago: "transferencia",
      pagoEstado: "en_revision",
      comprobantePath: null,
      comprobanteDataUrl: provFichaHoja1,
      valorPagado: 0,
    };
    setLocalRows((prev) => [nuevo, ...prev]);
    setProvForm({
      nombre: "",
      apellido: "",
      dni: "",
      fechaNacimiento: "",
      domicilio: "",
      localidad: "",
      provincia: provinciaVal,
      celular: "",
      email: "",
    });
    setProvFichaHoja1(null);
    setProvFichaHoja2(null);
    setProvAutorizacionMenor(null);
    toast.success(`Planilla de Licencia Provincial (${provinciaVal}) enviada correctamente.`);
  };

  const allRows = useMemo(() => {
    const combined = [...localRows, ...dbRows];
    if (modoNacionales) {
      return combined.filter((r) => {
        if (filtroEspNacional !== "TODAS" && r.especialidad !== filtroEspNacional) return false;
        const rol = r.tipoRol ?? "piloto";
        if (filtroRolNacional !== "TODOS" && rol !== filtroRolNacional) return false;
        if (filtroRolNacional === "provincial" && selectedProvincia) {
          return r.categoria.toLowerCase().includes(selectedProvincia.toLowerCase());
        }
        return true;
      });
    }
    return combined.filter((r) => r.especialidad === especialidad);
  }, [localRows, dbRows, especialidad, modoNacionales, filtroEspNacional, filtroRolNacional, selectedProvincia]);

  const filtered = allRows.filter((r) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      r.nombre.toLowerCase().includes(q) ||
      r.apellido.toLowerCase().includes(q) ||
      r.documento.toLowerCase().includes(q) ||
      r.numeroMoto.toLowerCase().includes(q) ||
      r.categoria.toLowerCase().includes(q)
    );
  });

  const reqDoc = CAMOD_REQUERIMIENTOS_LICENCIA[especialidad];

  return (
    <Layout>
      <section className="py-14">
        <div className="container max-w-7xl space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <button
                onClick={() => navigate("/")}
                className="mb-3 flex items-center gap-1.5 font-display text-xs text-primary hover:underline"
              >
                <ChevronLeft className="h-4 w-4" /> Volver al inicio
              </button>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
                  {modoNacionales
                    ? "Licencias Nacionales — CAMoD"
                    : `Trámite de Licencia — ${especialidad}`}
                </h1>
                {!modoNacionales && <Badge className="font-display">{especialidad}</Badge>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {modoNacionales
                  ? "Listado unificado de todas las licencias tramitadas de CAV, MXA, ENDURO y Concurrentes."
                  : `Descargá los requerimientos oficiales de ${especialidad}, tramitá tu licencia de piloto o concurrente y consultá el listado.`}
              </p>
            </div>

            {!modoNacionales && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setShowIniciarModal(true)} className="font-display text-xs">
                  <Plus className="mr-1.5 h-4 w-4" /> Licencia de Piloto
                </Button>
                <Button variant="secondary" onClick={() => setShowConcurrenteModal(true)} className="font-display text-xs border border-primary/40">
                  <Users className="mr-1.5 h-4 w-4" /> Licencia de Concurrente
                </Button>
              </div>
            )}
          </div>

          {modoNacionales ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {["TODAS", "CAV", "MXA", "ENDURO"].map((esp) => (
                  <Button
                    key={esp}
                    size="sm"
                    variant={filtroEspNacional === esp ? "default" : "outline"}
                    onClick={() => setFiltroEspNacional(esp)}
                    className="font-display text-xs"
                  >
                    {esp}
                  </Button>
                ))}
                <div className="ml-auto flex flex-wrap gap-2">
                  {[
                    { id: "TODOS", label: "Todas" },
                    { id: "piloto", label: "Solo Pilotos" },
                    { id: "concurrente", label: "Solo Concurrentes" },
                    { id: "provincial", label: "Licencias Provinciales" },
                  ].map((opt) => (
                    <Button
                      key={opt.id}
                      size="sm"
                      variant={filtroRolNacional === opt.id ? "secondary" : "outline"}
                      onClick={() => {
                        setFiltroRolNacional(opt.id);
                        if (opt.id !== "provincial") setSelectedProvincia(null);
                      }}
                      className="text-xs"
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              {filtroRolNacional === "provincial" && (
                selectedProvincia ? (
                  <div className="space-y-4">
                    {/* Encabezado + Contacto de Federación representante */}
                    <div className="rounded-lg border border-primary/30 bg-card p-5 space-y-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProvincia(null);
                            setProvErrors({});
                          }}
                          className="mb-1 flex items-center gap-1 font-display text-xs text-primary hover:underline"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" /> Volver a las 24 provincias
                        </button>
                        <h3 className="font-display text-xl font-bold text-foreground">
                          Licencias Provinciales — {selectedProvincia}
                        </h3>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        {getFederacionesPorProvincia(selectedProvincia).map((fed) => (
                          <div
                            key={fed.nombre}
                            className="rounded-md border border-sky-200 bg-sky-50/70 p-3.5 space-y-1.5 text-xs"
                          >
                            <p className="font-display text-sm font-bold text-sky-950 flex items-center gap-1.5">
                              <Shield className="h-4 w-4 text-sky-700 shrink-0" />
                              {fed.nombre}
                            </p>
                            <p className="text-sky-900/80">{fed.descripcion}</p>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sky-950">
                              <span className="flex items-center gap-1">
                                <Mail className="h-3.5 w-3.5 text-sky-700" />
                                {fed.email || CAMOD_CONTACTO.email}
                              </span>
                              <span className="flex items-center gap-1">
                                <Phone className="h-3.5 w-3.5 text-sky-700" />
                                {fed.telefono || CAMOD_CONTACTO.telefono}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Documentación descargable antes de llenar la planilla */}
                      <div className="grid gap-3 md:grid-cols-2 pt-2 border-t border-border">
                        <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/20 p-3.5">
                          <div className="flex items-center gap-2.5">
                            <FileText className="h-5 w-5 text-primary shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-foreground">Ficha Médica CAMoD</p>
                              <p className="text-[11px] text-muted-foreground">Formulario médico oficial obligatorio (1° y 2° hoja)</p>
                            </div>
                          </div>
                          <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
                            <a href="/docs/ficha-medica-camod.pdf" target="_blank" rel="noopener noreferrer" download="FICHA-MEDICA-CAMoD.pdf">
                              <Download className="mr-1 h-3.5 w-3.5" /> PDF
                            </a>
                          </Button>
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/20 p-3.5">
                          <div className="flex items-center gap-2.5">
                            <FileText className="h-5 w-5 text-primary shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-foreground">Autorización de Menor de Edad</p>
                              <p className="text-[11px] text-muted-foreground">Obligatorio para menores de 18 años</p>
                            </div>
                          </div>
                          <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
                            <a href="/docs/autorizacion-de-menores-camod.doc" download="Autorizacion-de-menores-CAMoD.doc">
                              <Download className="mr-1 h-3.5 w-3.5" /> Descargar
                            </a>
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Planilla a completar (oculta para rol Federación: solo lectura) */}
                    {!isFederacion && (
                    <form
                      onSubmit={handleProvincialSubmit}
                      noValidate
                      className="rounded-lg border border-border bg-card p-5 space-y-4"
                    >
                      <div className="border-b border-border pb-2.5">
                        <h4 className="font-display text-base font-bold text-foreground">
                          Planilla de Solicitud — Licencia Provincial ({selectedProvincia})
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Todos los campos son obligatorios.
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <Label className={`text-xs ${provErrors.nombre ? "text-destructive font-semibold" : ""}`}>Nombre *</Label>
                          <Input
                            value={provForm.nombre}
                            onChange={(e) => {
                              setProvForm({ ...provForm, nombre: e.target.value });
                              setProvErrors((p) => ({ ...p, nombre: undefined }));
                            }}
                            className={provErrors.nombre ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.nombre && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.nombre}</p>}
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.apellido ? "text-destructive font-semibold" : ""}`}>Apellido *</Label>
                          <Input
                            value={provForm.apellido}
                            onChange={(e) => {
                              setProvForm({ ...provForm, apellido: e.target.value });
                              setProvErrors((p) => ({ ...p, apellido: undefined }));
                            }}
                            className={provErrors.apellido ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.apellido && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.apellido}</p>}
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.dni ? "text-destructive font-semibold" : ""}`}>N° de DNI *</Label>
                          <Input
                            value={provForm.dni}
                            onChange={(e) => {
                              setProvForm({ ...provForm, dni: e.target.value });
                              setProvErrors((p) => ({ ...p, dni: undefined }));
                            }}
                            placeholder="Ej: 35123456"
                            className={provErrors.dni ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.dni && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.dni}</p>}
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.fechaNacimiento ? "text-destructive font-semibold" : ""}`}>Fecha de Nacimiento *</Label>
                          <Input
                            type="date"
                            value={provForm.fechaNacimiento}
                            onChange={(e) => {
                              setProvForm({ ...provForm, fechaNacimiento: e.target.value });
                              setProvErrors((p) => ({ ...p, fechaNacimiento: undefined }));
                            }}
                            className={provErrors.fechaNacimiento ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.fechaNacimiento && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.fechaNacimiento}</p>}
                        </div>
                        <div className="sm:col-span-2 lg:col-span-3">
                          <DomicilioFields
                            idPrefix="prov-domicilio"
                            value={provForm.domicilio}
                            onChange={(val) => {
                              setProvForm({ ...provForm, domicilio: val });
                              setProvErrors((p) => ({ ...p, domicilio: undefined }));
                            }}
                            error={provErrors.domicilio}
                            required
                          />
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.localidad ? "text-destructive font-semibold" : ""}`}>Localidad *</Label>
                          <Input
                            value={provForm.localidad}
                            onChange={(e) => {
                              setProvForm({ ...provForm, localidad: e.target.value });
                              setProvErrors((p) => ({ ...p, localidad: undefined }));
                            }}
                            className={provErrors.localidad ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.localidad && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.localidad}</p>}
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.provincia ? "text-destructive font-semibold" : ""}`}>Provincia *</Label>
                          <Select
                            value={provForm.provincia || selectedProvincia}
                            onValueChange={(v) => {
                              setProvForm({ ...provForm, provincia: v });
                              setProvErrors((p) => ({ ...p, provincia: undefined }));
                            }}
                          >
                            <SelectTrigger className={provErrors.provincia ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}>
                              <SelectValue placeholder="Seleccionar provincia" />
                            </SelectTrigger>
                            <SelectContent>
                              {PROVINCIAS_ARGENTINAS.map((prov) => (
                                <SelectItem key={prov} value={prov}>{prov}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {provErrors.provincia && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.provincia}</p>}
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.celular ? "text-destructive font-semibold" : ""}`}>Número de Celular *</Label>
                          <Input
                            value={provForm.celular}
                            onChange={(e) => {
                              setProvForm({ ...provForm, celular: e.target.value });
                              setProvErrors((p) => ({ ...p, celular: undefined }));
                            }}
                            placeholder="+54 9 ..."
                            className={provErrors.celular ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.celular && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.celular}</p>}
                        </div>
                        <div>
                          <Label className={`text-xs ${provErrors.email ? "text-destructive font-semibold" : ""}`}>Dirección de Mail *</Label>
                          <Input
                            type="email"
                            value={provForm.email}
                            onChange={(e) => {
                              setProvForm({ ...provForm, email: e.target.value });
                              setProvErrors((p) => ({ ...p, email: undefined }));
                            }}
                            placeholder="nombre@dominio.com"
                            className={provErrors.email ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                          />
                          {provErrors.email && <p className="mt-1 text-xs font-medium text-destructive">{provErrors.email}</p>}
                        </div>
                      </div>

                      {/* Carga de documentación obligatoria */}
                      <div className="rounded-lg border border-border bg-secondary/15 p-4 space-y-3">
                        <h5 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                          Documentación Obligatoria (Imágenes)
                        </h5>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <Label className={`text-xs ${provErrors.fichaHoja1 ? "text-destructive font-semibold" : ""}`}>
                              Ficha Médica — 1° Hoja *
                            </Label>
                            <Input
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={(e) => {
                                readFileAsDataUrl(e.target.files?.[0], setProvFichaHoja1);
                                setProvErrors((p) => ({ ...p, fichaHoja1: undefined }));
                              }}
                              className={provErrors.fichaHoja1 ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                            />
                            {provErrors.fichaHoja1 && (
                              <p className="mt-1 text-xs font-medium text-destructive">{provErrors.fichaHoja1}</p>
                            )}
                          </div>
                          <div>
                            <Label className={`text-xs ${provErrors.fichaHoja2 ? "text-destructive font-semibold" : ""}`}>
                              Ficha Médica — 2° Hoja *
                            </Label>
                            <Input
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={(e) => {
                                readFileAsDataUrl(e.target.files?.[0], setProvFichaHoja2);
                                setProvErrors((p) => ({ ...p, fichaHoja2: undefined }));
                              }}
                              className={provErrors.fichaHoja2 ? "border-destructive ring-1 ring-destructive bg-destructive/5" : ""}
                            />
                            {provErrors.fichaHoja2 && (
                              <p className="mt-1 text-xs font-medium text-destructive">{provErrors.fichaHoja2}</p>
                            )}
                          </div>
                        </div>

                        {provMenorDeEdad && (
                          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 space-y-2">
                            <Label className={`text-xs font-bold ${provErrors.autorizacionMenor ? "text-destructive" : "text-amber-900"}`}>
                              Autorización de Menor de Edad (Obligatorio por ser menor de 18 años) *
                            </Label>
                            <Input
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={(e) => {
                                readFileAsDataUrl(e.target.files?.[0], setProvAutorizacionMenor);
                                setProvErrors((p) => ({ ...p, autorizacionMenor: undefined }));
                              }}
                              className={`bg-white ${provErrors.autorizacionMenor ? "border-destructive ring-1 ring-destructive" : ""}`}
                            />
                            {provErrors.autorizacionMenor && (
                              <p className="mt-1 text-xs font-medium text-destructive">{provErrors.autorizacionMenor}</p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-border">
                        <Button type="submit" className="font-display text-xs">
                          <CheckCircle2 className="mr-1.5 h-4 w-4" /> Enviar Planilla de Licencia Provincial
                        </Button>
                      </div>
                    </form>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-foreground">
                        Licencias Provinciales — 24 Jurisdicciones de Argentina
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Seleccioná una provincia para ver el contacto de su federación y completar la planilla.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                      {PROVINCIAS_ARGENTINAS.map((prov) => (
                        <Button
                          key={prov}
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedProvincia(prov);
                            setProvForm((prev) => ({ ...prev, provincia: prov }));
                            setProvErrors({});
                          }}
                          className="h-auto py-2 px-2.5 text-xs justify-start text-left whitespace-normal hover:border-primary hover:bg-primary/5"
                        >
                          {prov}
                        </Button>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="space-y-4">
            {/* 3 Documentos descargables de la especialidad */}
            <div className="grid gap-3 md:grid-cols-3">
              <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Requerimientos Licencia {especialidad}</p>
                    <p className="text-[11px] text-muted-foreground">Requisitos oficiales {especialidad} 2026</p>
                  </div>
                </div>
                <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
                  <a href={reqDoc.url} target="_blank" rel="noopener noreferrer">
                    <Download className="mr-1 h-3.5 w-3.5" /> PDF
                  </a>
                </Button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Ficha Médica CAMoD</p>
                    <p className="text-[11px] text-muted-foreground">Formulario médico oficial obligatorio (2 hojas)</p>
                  </div>
                </div>
                <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
                  <a href="/docs/ficha-medica-camod.pdf" target="_blank" rel="noopener noreferrer" download="FICHA-MEDICA-CAMoD.pdf">
                    <Download className="mr-1 h-3.5 w-3.5" /> PDF
                  </a>
                </Button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Autorización de Menor de Edad</p>
                    <p className="text-[11px] text-muted-foreground">Obligatorio para menores de 18 años</p>
                  </div>
                </div>
                <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
                  <a href="/docs/autorizacion-de-menores-camod.doc" download="Autorizacion-de-menores-CAMoD.doc">
                    <Download className="mr-1 h-3.5 w-3.5" /> Descargar
                  </a>
                </Button>
              </div>
            </div>

            {/* A continuación: Trámite para solicitar la licencia */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Trámite para Solicitar la Licencia Nacional — {especialidad}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Una vez descargada y completada la documentación requerida, iniciá tu solicitud de licencia de piloto o concurrente.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button onClick={() => setShowIniciarModal(true)} className="font-display text-xs">
                  <Plus className="mr-1.5 h-4 w-4" /> Solicitar Licencia de Piloto
                </Button>
                <Button variant="secondary" onClick={() => setShowConcurrenteModal(true)} className="font-display text-xs border border-primary/40">
                  <Users className="mr-1.5 h-4 w-4" /> Licencia de Concurrente
                </Button>
              </div>
            </div>
            </div>
          )}

          {/* Buscador del listado de pilotos de esta especialidad */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-foreground">
              Pilotos que tramitaron Licencia {especialidad} ({filtered.length})
            </h2>
            <div className="relative max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar piloto, DNI, N° moto..."
                className="pl-9 h-9 text-xs"
              />
            </div>
          </div>

          {/* Tabla */}
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-secondary">
                  <tr>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">N° Moto</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Categoría</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Nombre</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Apellido</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">DNI / RUT / Pasaporte</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Fecha</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Medio Pago</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Comprobante</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Valor</th>
                    <th className="px-3 py-3 text-left font-display text-xs uppercase text-muted-foreground">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                      <td className="px-3 py-3 font-display font-bold text-primary">#{r.numeroMoto}</td>
                      <td className="px-3 py-3 text-muted-foreground">{r.categoria}</td>
                      <td className="px-3 py-3 font-medium text-foreground">{r.nombre}</td>
                      <td className="px-3 py-3 font-medium text-foreground">{r.apellido}</td>
                      <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {r.docTipo} {r.documento}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">
                        {r.fechaPago ? new Date(r.fechaPago + "T00:00:00").toLocaleDateString("es-AR") : "-"}
                      </td>
                      <td className="px-3 py-3">
                        {r.medioPago === "transferencia" ? (
                          <Badge className="bg-sky-500/10 text-sky-700 border-sky-500/30 font-display text-[10px]">
                            <CreditCard className="mr-1 h-3 w-3" /> Transferencia
                          </Badge>
                        ) : (
                          <Badge className="bg-green-500/10 text-green-700 border-green-500/30 font-display text-[10px]">
                            <Banknote className="mr-1 h-3 w-3" /> Efectivo
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {r.medioPago === "transferencia" ? (
                          <ComprobanteThumb path={r.comprobantePath} dataUrl={r.comprobanteDataUrl} onOpen={setPreviewImg} />
                        ) : (
                          <span className="text-xs text-muted-foreground">No aplica</span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-semibold text-foreground whitespace-nowrap">
                        {r.valorPagado > 0 ? `$${r.valorPagado.toLocaleString("es-AR")}` : "-"}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {r.pagoEstado === "pendiente_pago" ? (
                          <div className="flex items-center gap-1.5">
                            <Badge variant="secondary" className="bg-amber-500/15 text-amber-700 border-amber-500/30 text-[10px]">
                              <Clock className="mr-1 h-3 w-3" /> Pendiente de pago
                            </Badge>
                            {r.id.startsWith("lic-") && (
                              <Button
                                size="sm"
                                className="h-6 px-2 text-[10px]"
                                onClick={() => confirmarPagoEfectivo(r.id)}
                              >
                                Confirmar pago
                              </Button>
                            )}
                          </div>
                        ) : r.pagoEstado === "pagado" ? (
                          <Badge className="bg-green-500/10 text-green-700 border-green-500/30 text-[10px]">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Pago concretado
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">En revisión</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">
                        No hay trámites de licencia registrados para {especialidad}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Modal: Iniciar Trámite de Licencia */}
      <Dialog open={showIniciarModal} onOpenChange={setShowIniciarModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              Iniciar Trámite de Licencia — {especialidad}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleIniciarSubmit} className="space-y-5 pt-2">
            {/* Autocompletado por Documento */}
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
              <Label className="text-xs font-semibold">
                Ingresá tu Documento / RUT / Pasaporte para autocompletar desde la Base de Datos
              </Label>
              <div className="grid grid-cols-4 gap-2">
                <Select value={form.docTipo} onValueChange={(v) => setForm({ ...form, docTipo: v })}>
                  <SelectTrigger className="h-8 text-xs bg-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DNI">DNI</SelectItem>
                    <SelectItem value="RUT">RUT</SelectItem>
                    <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={form.documento}
                  onChange={(e) => setForm({ ...form, documento: e.target.value })}
                  placeholder="N° de documento..."
                  className="col-span-2 h-8 text-xs bg-white"
                  required
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={autocompletarPorDocumento}
                  disabled={buscandoDni}
                  className="h-8 text-xs"
                >
                  <Search className="mr-1 h-3.5 w-3.5" /> Buscar
                </Button>
              </div>
            </div>

            {/* Datos del piloto */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Nombre *</Label>
                <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
              </div>
              <div>
                <Label className="text-xs">Apellido *</Label>
                <Input value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} required />
              </div>
              <div>
                <Label className="text-xs">Fecha de Nacimiento *</Label>
                <Input
                  type="date"
                  value={form.fechaNacimiento}
                  onChange={(e) => setForm({ ...form, fechaNacimiento: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Categoría ({especialidad}) *</Label>
                <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
                  <SelectContent>
                    {categoriasEspecialidad.map((c) => (
                      <SelectItem key={c.nombre} value={c.nombre}>{c.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Número de Moto</Label>
                <Input value={form.numeroMoto} onChange={(e) => setForm({ ...form, numeroMoto: e.target.value })} />
              </div>
            </div>

            {/* Documentación requerida */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold uppercase text-foreground">Documentación</h4>
                <div className="flex flex-wrap gap-1.5">
                  <Button asChild type="button" size="sm" variant="outline" className="h-7 text-[11px]">
                    <a href="/docs/ficha-medica-camod.pdf" target="_blank" rel="noopener noreferrer" download="FICHA-MEDICA-CAMoD.pdf">
                      <Download className="mr-1 h-3 w-3" /> Ficha Médica CAMoD
                    </a>
                  </Button>
                  <Button asChild type="button" size="sm" variant="outline" className="h-7 text-[11px]">
                    <a href="/docs/autorizacion-de-menores-camod.doc" download="Autorizacion-de-menores-CAMoD.doc">
                      <Download className="mr-1 h-3 w-3" /> Autorización de Menor
                    </a>
                  </Button>
                </div>
              </div>

              {especialidad === "MXA" && (
                <div>
                  <Label className="text-xs">¿Posee Licencia Provincial?</Label>
                  <Select
                    value={form.tieneLicenciaProvincial}
                    onValueChange={(v) => setForm({ ...form, tieneLicenciaProvincial: v as "si" | "no" })}
                  >
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="si">Sí — Subir Licencia Provincial (Frente y Dorso)</SelectItem>
                      <SelectItem value="no">No poseo — Subir Ficha Médica (Ambas hojas)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {especialidad === "MXA" && form.tieneLicenciaProvincial === "si" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs">Licencia Provincial — Frente *</Label>
                    <Input type="file" accept="image/*,application/pdf" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setLicProvFrente)} />
                  </div>
                  <div>
                    <Label className="text-xs">Licencia Provincial — Dorso *</Label>
                    <Input type="file" accept="image/*,application/pdf" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setLicProvDorso)} />
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs">Ficha Médica Completada — Hoja 1 *</Label>
                    <Input type="file" accept="image/*,application/pdf" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setFichaHoja1)} />
                  </div>
                  <div>
                    <Label className="text-xs">Ficha Médica Completada — Hoja 2 *</Label>
                    <Input type="file" accept="image/*,application/pdf" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setFichaHoja2)} />
                  </div>
                </div>
              )}

              {menorDeEdad && (
                <div className="rounded-md border border-amber-300 bg-amber-50 p-3 space-y-2">
                  <Label className="text-xs font-bold text-amber-900">
                    Autorización de Menor de Edad (Obligatorio por ser menor de 18 años) *
                  </Label>
                  <Input type="file" accept="image/*,application/pdf" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setAutorizacionMenor)} className="bg-white" />
                </div>
              )}
            </div>

            {/* Forma de Pago */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <h4 className="font-display text-sm font-bold uppercase text-foreground">Forma de Pago</h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Medio de Pago *</Label>
                  <Select
                    value={form.medioPago}
                    onValueChange={(v) => setForm({ ...form, medioPago: v as MedioPago })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="transferencia">Transferencia Bancaria</SelectItem>
                      <SelectItem value="efectivo">Efectivo (Pendiente de pago)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Valor Abonado ($)</Label>
                  <Input
                    type="number"
                    value={form.valorPagado}
                    onChange={(e) => setForm({ ...form, valorPagado: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>

              {form.medioPago === "transferencia" ? (
                <div className="space-y-3">
                  <div className="rounded-md border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-sky-700" /> Datos Bancarios para Transferencia — CAMoD
                    </p>
                    <p><strong>Titular:</strong> Confederación Argentina de Motociclismo Deportivo (CAMoD)</p>
                    <p><strong>Alias:</strong> CAMOD.OFICIAL.ARG · <strong>Cuenta:</strong> Cuenta Corriente en Pesos</p>
                    <p><strong>Contacto / Comprobantes:</strong> info@camod.com.ar</p>
                  </div>
                  <div>
                    <Label className="text-xs">Subir Comprobante de Pago (Imagen) *</Label>
                    <Input type="file" accept="image/*" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setComprobantePreview)} />
                    {comprobantePreview && (
                      <img src={comprobantePreview} alt="Comprobante" className="mt-2 h-32 w-full rounded border object-contain bg-muted/20" />
                    )}
                  </div>
                </div>
              ) : (
                <p className="rounded-md bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                  Al elegir <strong>Efectivo</strong>, el trámite finalizará en estado <strong>Pendiente de pago</strong> hasta que se informe el pago concretado.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setShowIniciarModal(false)}>Cancelar</Button>
              <Button type="submit" className="font-display">Enviar Trámite de Licencia</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Licencia de Concurrente / Jefe de Equipo (>= 21 años inclusive) */}
      <Dialog open={showConcurrenteModal} onOpenChange={setShowConcurrenteModal}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              Licencia de Concurrente — {especialidad}
            </DialogTitle>
          </DialogHeader>

          <div className="rounded-lg border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-950 leading-relaxed">
            <strong>1. CONCURRENTE O JEFE DE EQUIPO:</strong> esta licencia es para los representantes de más de un piloto; el mismo tiene los mismos derechos y obligaciones que un piloto.
          </div>

          <form onSubmit={handleConcurrenteSubmit} className="space-y-4 pt-1">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Nombre *</Label>
                <Input value={concForm.nombre} onChange={(e) => setConcForm({ ...concForm, nombre: e.target.value })} required />
              </div>
              <div>
                <Label className="text-xs">Apellido *</Label>
                <Input value={concForm.apellido} onChange={(e) => setConcForm({ ...concForm, apellido: e.target.value })} required />
              </div>
              <div>
                <Label className="text-xs">Tipo Documento *</Label>
                <Select value={concForm.docTipo} onValueChange={(v) => setConcForm({ ...concForm, docTipo: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DNI">DNI</SelectItem>
                    <SelectItem value="RUT">RUT</SelectItem>
                    <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">N° Documento / RUT / Pasaporte *</Label>
                <Input value={concForm.documento} onChange={(e) => setConcForm({ ...concForm, documento: e.target.value })} required />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">
                  Fecha de Nacimiento * {edadConcurrente !== null && <span className="text-primary">({edadConcurrente} años)</span>}
                </Label>
                <Input
                  type="date"
                  value={concForm.fechaNacimiento}
                  onChange={(e) => setConcForm({ ...concForm, fechaNacimiento: e.target.value })}
                  required
                />
                {edadConcurrente !== null && !concurrenteHabilitadoEdad && (
                  <div className="mt-2 flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs font-medium text-destructive">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Debés ser mayor de 21 años inclusive para tramitar la licencia de Concurrente.</span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Forma de Pago *</Label>
                  <Select
                    value={concForm.medioPago}
                    onValueChange={(v) => setConcForm({ ...concForm, medioPago: v as MedioPago })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="transferencia">Transferencia Bancaria</SelectItem>
                      <SelectItem value="efectivo">Efectivo (Pendiente de confirmación)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Valor Abonado ($)</Label>
                  <Input
                    type="number"
                    value={concForm.valorPagado}
                    onChange={(e) => setConcForm({ ...concForm, valorPagado: e.target.value })}
                    placeholder="0"
                  />
                </div>
              </div>

              {concForm.medioPago === "transferencia" ? (
                <div className="space-y-3">
                  <div className="rounded-md border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-sky-700" /> Datos Bancarios para Transferencia — CAMoD
                    </p>
                    <p><strong>Titular:</strong> Confederación Argentina de Motociclismo Deportivo (CAMoD)</p>
                    <p><strong>Alias:</strong> CAMOD.OFICIAL.ARG · <strong>Cuenta:</strong> Cuenta Corriente en Pesos</p>
                    <p><strong>Comprobantes:</strong> info@camod.com.ar</p>
                  </div>
                  <div>
                    <Label className="text-xs">Adjuntar Comprobante de Pago *</Label>
                    <Input type="file" accept="image/*" onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setConcComprobante)} />
                    {concComprobante && (
                      <img src={concComprobante} alt="Comprobante" className="mt-2 h-28 w-full rounded border object-contain bg-muted/20" />
                    )}
                  </div>
                </div>
              ) : (
                <p className="rounded-md bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                  Al abonar en <strong>Efectivo</strong>, la licencia quedará en estado <strong>Pendiente de confirmación</strong>.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setShowConcurrenteModal(false)}>Cancelar</Button>
              <Button type="submit" className="font-display" disabled={edadConcurrente !== null && !concurrenteHabilitadoEdad}>
                Finalizar Trámite de Concurrente
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal visor de comprobante */}
      <Dialog open={!!previewImg} onOpenChange={(o) => !o && setPreviewImg(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display">Comprobante de Transferencia</DialogTitle>
          </DialogHeader>
          {previewImg && (
            <img src={previewImg} alt="Comprobante de transferencia" className="max-h-[70vh] w-full rounded object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
