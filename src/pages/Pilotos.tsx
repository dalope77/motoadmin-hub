import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import Layout from "@/components/Layout";
import DomicilioFields from "@/components/DomicilioFields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { usePilotos, useSearchPilotos } from "@/hooks/use-pilotos";
import type { Piloto } from "@/lib/piloto";
import {
  buildIndiceNumerosEnPista,
  calcularEdadAlInicioCampeonato,
  esCategoriaFemenina,
  esCategoriaMX3,
  esFechaCalendarioValida,
  getCategoriasMismoGrupoPista,
  getCategoriasPorEspecialidad,
  getFechaInicioCampeonato,
  getGrupoPista,
  NUMEROS_BLOQUEADOS_MX3,
  sugerirNumerosDisponibles,
  validarElegibilidadCategoria,
  verificarNumeroDisponibleEnPista,
} from "@/lib/categorias-reglamento";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Hash,
  Loader2,
  Mail,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

const LOCAL_RESERVAS_KEY = "camod_reservas_numeros_v1";

function toExportRows(list: Piloto[]) {
  return list.map((p) => ({
    "Número de Moto": p.numero || "-",
    Clase: p.clase || "-",
    Nombre: p.nombre || "-",
    Apellido: p.apellido || "-",
    Nacionalidad: p.nacionalidad || "-",
    Provincia: p.provincia || "-",
    Domicilio: p.direccion || "-",
    Localidad: p.ciudad || "-",
    "Número de Celular": p.telefono || "-",
    "Marca de la Moto": p.marca || "-",
    "Correo Electrónico": p.email || "-",
    Equipo: p.equipo || "-",
    "Documento (DNI/RUT/Pasaporte)": p.dni ? `${p.docTipo || "DNI"} ${p.dni}` : "-",
    "Fecha de Nacimiento": p.fechaNacimiento || "-",
    Reserva: p.reservaEstado === "pendiente_confirmacion" ? "Pendiente de confirmación" : "Confirmada",
  }));
}

function triggerDownload(content: BlobPart, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const Pilotos = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const especialidad = (searchParams.get("cat") || "").toUpperCase();
  const tramiteLicenciaUrl =
    especialidad === "CAV" || especialidad === "MXA" || especialidad === "ENDURO"
      ? `/tramite-licencia?cat=${especialidad}`
      : "/tramite-licencia";

  const { pilotos, loading } = usePilotos();
  const [localReservas, setLocalReservas] = useState<Piloto[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_RESERVAS_KEY);
      return raw ? (JSON.parse(raw) as Piloto[]) : [];
    } catch {
      return [];
    }
  });
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>("Todas");
  const [showReservaForm, setShowReservaForm] = useState(false);
  const [reservaConfirmada, setReservaConfirmada] = useState<Piloto | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 200);
    return () => clearTimeout(t);
  }, [query]);

  type ReservaField =
    | "nombre"
    | "apellido"
    | "nacionalidad"
    | "localidad"
    | "domicilio"
    | "ciudad"
    | "celular"
    | "email"
    | "docTipo"
    | "documento"
    | "fechaNacimiento"
    | "genero"
    | "tutorNombre"
    | "tutorDni"
    | "categoria"
    | "numeroMoto";

  const [reserva, setReserva] = useState({
    nombre: "",
    apellido: "",
    nacionalidad: "",
    localidad: "",
    domicilio: "",
    ciudad: "",
    celular: "",
    marca: "",
    modeloAnio: "",
    email: "",
    equipo: "",
    docTipo: "DNI",
    documento: "",
    fechaNacimiento: "",
    genero: "",
    tutorNombre: "",
    tutorDni: "",
    categoria: "",
    numeroMoto: "",
  });
  const [reservaErrors, setReservaErrors] = useState<Partial<Record<ReservaField, string>>>({});

  const updateReservaField = <K extends keyof typeof reserva>(field: K, value: (typeof reserva)[K]) => {
    setReserva((prev) => ({ ...prev, [field]: value }));
    setReservaErrors((prev) => {
      if (!prev[field as ReservaField]) return prev;
      const next = { ...prev };
      delete next[field as ReservaField];
      return next;
    });
  };

  useEffect(() => {
    localStorage.setItem(LOCAL_RESERVAS_KEY, JSON.stringify(localReservas));
  }, [localReservas]);

  // Sincronización con Supabase (reservas_numeros_publicas) con fallback silencioso a localStorage
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("reservas_numeros_publicas")
          .select("*")
          .neq("estado", "rechazada")
          .order("created_at", { ascending: false });
        if (!active || error || !Array.isArray(data) || data.length === 0) return;

        const remotePilotos: Piloto[] = data.map((r: any) => ({
          numero: String(r.numero_moto ?? ""),
          clase: r.categoria || "",
          nombre: r.nombre || "",
          apellido: r.apellido || "",
          nacionalidad: r.nacionalidad || "",
          provincia: r.ciudad || "",
          direccion: r.domicilio || "",
          ciudad: r.localidad || "",
          telefono: r.celular || "",
          marca: [r.marca, r.modelo_anio].filter(Boolean).join(" - "),
          email: r.email || "",
          equipo: r.equipo || "",
          docTipo: r.doc_tipo || "DNI",
          dni: r.documento || "",
          fechaNacimiento: r.fecha_nacimiento || "",
          genero: r.genero || undefined,
          tutorNombre: r.tutor_nombre || undefined,
          tutorDni: r.tutor_dni || undefined,
          reservaEstado: r.estado === "confirmada" ? "confirmada" : "pendiente_confirmacion",
        }));

        setLocalReservas((prev) => {
          const seen = new Set(remotePilotos.map((p) => `${p.dni}::${p.clase.toLowerCase()}::${p.numero}`));
          const localOnly = prev.filter((p) => !seen.has(`${p.dni}::${p.clase.toLowerCase()}::${p.numero}`));
          return [...remotePilotos, ...localOnly];
        });
      } catch {
        // Fallback silencioso si la tabla aún no fue migrada en el proyecto Supabase
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const allPilotos = useMemo(() => [...localReservas, ...pilotos], [localReservas, pilotos]);

  const categoriasReglamento = useMemo(
    () => getCategoriasPorEspecialidad(especialidad),
    [especialidad]
  );

  const fechaInicioCampeonato = useMemo(
    () => getFechaInicioCampeonato(especialidad),
    [especialidad]
  );

  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    categoriasReglamento.forEach((c) => set.add(c.nombre));
    allPilotos.forEach((p) => {
      if (p.clase) set.add(p.clase);
    });
    return ["Todas", ...Array.from(set)];
  }, [categoriasReglamento, allPilotos]);

  const edadAlInicio = useMemo(
    () => calcularEdadAlInicioCampeonato(reserva.fechaNacimiento, fechaInicioCampeonato),
    [reserva.fechaNacimiento, fechaInicioCampeonato]
  );

  const mostrarGenero = especialidad !== "CAV";

  const categoriasEvaluadas = useMemo(() => {
    return categoriasReglamento
      .filter((cat) => {
        if (!esCategoriaFemenina(cat.nombre)) return true;
        // WMX A y B solo visibles/habilitadas para género Femenino
        return reserva.genero === "Femenino";
      })
      .map((cat) => ({
        cat,
        ...validarElegibilidadCategoria(reserva.fechaNacimiento, cat, fechaInicioCampeonato),
      }));
  }, [categoriasReglamento, reserva.fechaNacimiento, reserva.genero, fechaInicioCampeonato]);

  const grupoPistaActual = useMemo(() => {
    if (!reserva.categoria) return [];
    return getCategoriasMismoGrupoPista(reserva.categoria);
  }, [reserva.categoria]);

  // Índice O(1) para consultas de disponibilidad en pista
  const indicePista = useMemo(() => buildIndiceNumerosEnPista(allPilotos), [allPilotos]);

  // Validación en vivo de disponibilidad del número ingresado (O(1))
  const estadoNumeroVivo = useMemo(() => {
    if (!reserva.numeroMoto || !reserva.categoria) return null;
    const num = Number(reserva.numeroMoto.trim());
    if (!Number.isInteger(num)) return null;
    if (num < 6 || num > 999) {
      return { disponible: false, motivo: "Solo se pueden elegir números del 6 al 999." };
    }
    if (esCategoriaMX3(reserva.categoria) && (NUMEROS_BLOQUEADOS_MX3 as readonly number[]).includes(num)) {
      return {
        disponible: false,
        motivo: `El número #${num} no está disponible para elegir en ${reserva.categoria} (número reservado por reglamento MX3).`,
      };
    }
    const ocupante = indicePista.get(`${getGrupoPista(reserva.categoria)}::${num}`);
    if (ocupante) {
      return {
        disponible: false,
        motivo: `El número #${num} ya está reservado en ${ocupante}${
          ocupante.toLowerCase() !== reserva.categoria.toLowerCase()
            ? ` (gira en pista junto con ${reserva.categoria})`
            : ""
        }.`,
      };
    }
    return { disponible: true };
  }, [reserva.numeroMoto, reserva.categoria, indicePista]);

  const numerosSugeridos = useMemo(() => {
    if (!reserva.categoria) return [];
    return sugerirNumerosDisponibles(reserva.categoria, indicePista, 5);
  }, [reserva.categoria, indicePista]);

  const esMenorDeEdad = edadAlInicio !== null && edadAlInicio < 18;

  const searched = useSearchPilotos(allPilotos, debouncedQuery);

  const filtered = useMemo(() => {
    if (selectedCategory === "Todas") return searched;
    return searched.filter(
      (p) => p.clase.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [searched, selectedCategory]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginatedPilotos = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const validateReserva = (): Partial<Record<ReservaField, string>> => {
    const errors: Partial<Record<ReservaField, string>> = {};

    if (!reserva.nombre.trim()) {
      errors.nombre = "Ingresá tu nombre.";
    } else if (reserva.nombre.trim().length < 2) {
      errors.nombre = "El nombre debe tener al menos 2 caracteres.";
    }

    if (!reserva.apellido.trim()) {
      errors.apellido = "Ingresá tu apellido.";
    } else if (reserva.apellido.trim().length < 2) {
      errors.apellido = "El apellido debe tener al menos 2 caracteres.";
    }

    if (!reserva.nacionalidad.trim()) {
      errors.nacionalidad = "Ingresá tu nacionalidad.";
    } else if (reserva.nacionalidad.trim().length < 2) {
      errors.nacionalidad = "La nacionalidad debe tener al menos 2 caracteres.";
    }

    if (!reserva.localidad.trim()) {
      errors.localidad = "Ingresá tu localidad.";
    } else if (reserva.localidad.trim().length < 2) {
      errors.localidad = "La localidad debe tener al menos 2 caracteres.";
    }

    if (!reserva.domicilio.trim()) {
      errors.domicilio = "Ingresá tu domicilio.";
    } else if (reserva.domicilio.trim().length < 3) {
      errors.domicilio = "El domicilio debe tener al menos 3 caracteres.";
    }

    if (!reserva.ciudad.trim()) {
      errors.ciudad = "Ingresá tu ciudad.";
    } else if (reserva.ciudad.trim().length < 2) {
      errors.ciudad = "La ciudad debe tener al menos 2 caracteres.";
    }

    const celularDigits = reserva.celular.replace(/\D/g, "");
    if (!reserva.celular.trim()) {
      errors.celular = "Ingresá tu número celular.";
    } else if (celularDigits.length < 8) {
      errors.celular = "Ingresá un número celular válido (al menos 8 dígitos).";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!reserva.email.trim()) {
      errors.email = "Ingresá tu dirección de mail.";
    } else if (!emailRegex.test(reserva.email.trim())) {
      errors.email = "Ingresá un mail válido (ej: nombre@dominio.com).";
    }

    if (!reserva.docTipo) {
      errors.docTipo = "Seleccioná un tipo de documento.";
    }

    const docTrim = reserva.documento.trim();
    if (!docTrim) {
      errors.documento = "Ingresá tu número de identidad.";
    } else if (reserva.docTipo === "DNI") {
      const dniDigits = docTrim.replace(/\D/g, "");
      if (dniDigits.length < 7 || dniDigits.length > 10) {
        errors.documento = "El DNI debe tener entre 7 y 10 dígitos.";
      }
    } else if (reserva.docTipo === "RUT") {
      if (docTrim.replace(/[^0-9kK]/g, "").length < 7) {
        errors.documento = "Ingresá un RUT válido.";
      }
    } else if (docTrim.length < 6) {
      errors.documento = "El pasaporte debe tener al menos 6 caracteres.";
    }

    if (!reserva.fechaNacimiento) {
      errors.fechaNacimiento = "Ingresá tu fecha de nacimiento.";
    } else if (!esFechaCalendarioValida(reserva.fechaNacimiento)) {
      errors.fechaNacimiento = "Ingresá una fecha de nacimiento válida.";
    } else {
      const birth = new Date(`${reserva.fechaNacimiento}T00:00:00`);
      const today = new Date();
      if (isNaN(birth.getTime()) || birth > today || birth.getFullYear() < 1920) {
        errors.fechaNacimiento = "Ingresá una fecha de nacimiento válida.";
      }
    }

    if (esMenorDeEdad) {
      if (!reserva.tutorNombre.trim() || reserva.tutorNombre.trim().length < 3) {
        errors.tutorNombre = "Al ser menor de 18 años, ingresá nombre y apellido del padre/madre o tutor legal.";
      }
      const tutorDigits = reserva.tutorDni.replace(/\D/g, "");
      if (tutorDigits.length < 7 || tutorDigits.length > 10) {
        errors.tutorDni = "Ingresá un DNI válido del tutor legal (7 a 10 dígitos).";
      }
    }

    if (mostrarGenero && esCategoriaFemenina(reserva.categoria) && reserva.genero !== "Femenino") {
      errors.genero = "Las categorías WMX A y WMX B son exclusivas para pilotos de género femenino.";
    }

    if (!reserva.categoria) {
      errors.categoria = reserva.fechaNacimiento
        ? "Seleccioná una categoría habilitada."
        : "Primero ingresá tu fecha de nacimiento y luego seleccioná una categoría.";
    } else if (!errors.fechaNacimiento) {
      const catRule = categoriasReglamento.find((c) => c.nombre === reserva.categoria);
      if (catRule) {
        const checkEdad = validarElegibilidadCategoria(reserva.fechaNacimiento, catRule, fechaInicioCampeonato);
        if (!checkEdad.elegible) {
          errors.categoria = checkEdad.motivo || "No cumplís la edad reglamentaria para esta categoría.";
        }
      }
    }

    if (!errors.categoria && !errors.documento) {
      const normalizeDoc = (v: string) => v.replace(/[^0-9a-zA-Z]/g, "").toLowerCase();
      const docNorm = normalizeDoc(reserva.documento);
      const reservaExistente = allPilotos.find(
        (p) =>
          p.clase.toLowerCase() === reserva.categoria.toLowerCase() &&
          docNorm.length > 0 &&
          normalizeDoc(p.dni || "") === docNorm
      );
      if (reservaExistente) {
        const msg = `Ya existe una reserva para este piloto (${reserva.docTipo} ${reserva.documento.trim()}) en ${reserva.categoria} (N° #${reservaExistente.numero}). No se puede generar una nueva reserva en la misma categoría.`;
        errors.categoria = msg;
        errors.documento = "Este piloto ya tiene una reserva registrada en la categoría seleccionada.";
      }
    }

    const rawNum = reserva.numeroMoto.trim();
    const num = Number(rawNum);
    if (!rawNum) {
      errors.numeroMoto = "Ingresá el número de moto deseado.";
    } else if (!Number.isInteger(num) || num < 6 || num > 999) {
      errors.numeroMoto = "El número de moto debe ser un entero entre 6 y 999.";
    } else if (reserva.categoria) {
      const disp = verificarNumeroDisponibleEnPista(num, reserva.categoria, allPilotos);
      if (!disp.disponible) {
        errors.numeroMoto = disp.motivo || `El número #${num} ya está reservado.`;
      }
    }

    return errors;
  };

  const handleSubmitReserva = async (e: React.FormEvent, redirectToLicencia = false) => {
    e.preventDefault();
    const errors = validateReserva();
    if (Object.keys(errors).length > 0) {
      setReservaErrors(errors);
      const count = Object.keys(errors).length;
      toast.error(
        count === 1
          ? "Hay 1 campo con error. Revisá el campo resaltado."
          : `Hay ${count} campos con errores. Revisá los campos resaltados.`
      );
      const firstField = Object.keys(errors)[0];
      const el = document.getElementById(`reserva-${firstField}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
      }
      return;
    }

    setReservaErrors({});
    const num = parseInt(reserva.numeroMoto, 10);
    const docNorm = reserva.documento.replace(/[^0-9a-zA-Z]/g, "").toLowerCase();

    // Intentar persistir en Supabase (protege concurrencia multi-dispositivo vía índices UNIQUE)
    try {
      const { error } = await (supabase as any).from("reservas_numeros_publicas").insert({
        especialidad: especialidad || "GENERAL",
        categoria: reserva.categoria,
        grupo_pista: getGrupoPista(reserva.categoria),
        numero_moto: num,
        nombre: reserva.nombre.trim(),
        apellido: reserva.apellido.trim(),
        nacionalidad: reserva.nacionalidad.trim(),
        doc_tipo: reserva.docTipo,
        documento: reserva.documento.trim(),
        documento_normalizado: docNorm,
        fecha_nacimiento: reserva.fechaNacimiento,
        genero: reserva.genero || null,
        tutor_nombre: esMenorDeEdad ? reserva.tutorNombre.trim() : null,
        tutor_dni: esMenorDeEdad ? reserva.tutorDni.trim() : null,
        localidad: reserva.localidad.trim(),
        domicilio: reserva.domicilio.trim(),
        ciudad: reserva.ciudad.trim(),
        celular: reserva.celular.trim(),
        email: reserva.email.trim(),
        marca: reserva.marca.trim() || null,
        modelo_anio: reserva.modeloAnio.trim() || null,
        equipo: reserva.equipo.trim() || null,
        estado: "pendiente_confirmacion",
      });
      if (error && error.code === "23505") {
        const msg = String(error.message || "").includes("doc_categoria")
          ? `Ya existe una reserva registrada para este piloto en ${reserva.categoria}.`
          : `El número #${num} acaba de ser reservado por otro piloto en este grupo de pista.`;
        setReservaErrors(
          String(error.message || "").includes("doc_categoria")
            ? { categoria: msg, documento: msg }
            : { numeroMoto: msg }
        );
        toast.error(msg);
        return;
      }
    } catch {
      // Fallback local si la migración aún no está aplicada en el servidor
    }

    const nuevoPiloto: Piloto = {
      numero: String(num),
      clase: reserva.categoria,
      nombre: reserva.nombre.trim(),
      apellido: reserva.apellido.trim(),
      nacionalidad: reserva.nacionalidad.trim(),
      provincia: reserva.ciudad.trim(),
      direccion: reserva.domicilio.trim(),
      ciudad: reserva.localidad.trim(),
      telefono: reserva.celular.trim(),
      marca: [reserva.marca.trim(), reserva.modeloAnio.trim()].filter(Boolean).join(" - "),
      email: reserva.email.trim(),
      equipo: reserva.equipo.trim(),
      docTipo: reserva.docTipo,
      dni: reserva.documento.trim(),
      fechaNacimiento: reserva.fechaNacimiento,
      genero: reserva.genero || undefined,
      tutorNombre: esMenorDeEdad ? reserva.tutorNombre.trim() : undefined,
      tutorDni: esMenorDeEdad ? reserva.tutorDni.trim() : undefined,
      reservaEstado: "pendiente_confirmacion",
    };

    setLocalReservas((prev) => [nuevoPiloto, ...prev]);
    toast.success(`Reserva del #${num} en ${reserva.categoria} registrada como Pendiente de confirmación.`);
    setReserva({
      nombre: "",
      apellido: "",
      nacionalidad: "",
      localidad: "",
      domicilio: "",
      ciudad: "",
      celular: "",
      marca: "",
      modeloAnio: "",
      email: "",
      equipo: "",
      docTipo: "DNI",
      documento: "",
      fechaNacimiento: "",
      genero: "",
      tutorNombre: "",
      tutorDni: "",
      categoria: "",
      numeroMoto: "",
    });
    setSelectedCategory(nuevoPiloto.clase);
    if (redirectToLicencia) {
      navigate(tramiteLicenciaUrl);
      return;
    }
    setReservaConfirmada(nuevoPiloto);
  };

  const handleConfirmarReserva = async (piloto: Piloto) => {
    const key = `${piloto.dni}-${piloto.numero}-${piloto.clase}`;
    setConfirmingKey(key);

    // 1. Actualizar estado a confirmada en Supabase (si aplica) y localmente
    try {
      const docNorm = (piloto.dni || "").replace(/[^0-9a-zA-Z]/g, "").toLowerCase();
      await (supabase as any)
        .from("reservas_numeros_publicas")
        .update({ estado: "confirmada" })
        .eq("documento_normalizado", docNorm)
        .eq("categoria", piloto.clase)
        .eq("numero_moto", Number(piloto.numero));
    } catch {
      // Fallback local
    }

    setLocalReservas((prev) =>
      prev.map((p) =>
        p.dni === piloto.dni && p.numero === piloto.numero && p.clase === piloto.clase
          ? { ...p, reservaEstado: "confirmada" }
          : p
      )
    );

    // 2. Enviar mail oficial desde info@camod.com.ar con asunto "reserva campeonato argentino"
    try {
      const { data, error } = await supabase.functions.invoke("confirmar-reserva-email", {
        body: {
          email: piloto.email,
          nombre: piloto.nombre,
          apellido: piloto.apellido,
          categoria: piloto.clase,
          numero: piloto.numero,
        },
      });
      if (error || data?.error) {
        toast.warning(
          `Reserva confirmada. No se pudo enviar el mail automático a ${piloto.email} (verificar RESEND_API_KEY).`
        );
      } else if (data?.simulated) {
        toast.success(
          `Reserva confirmada. Mail preparado desde info@camod.com.ar para ${piloto.email} (configurá RESEND_API_KEY para envío real).`
        );
      } else {
        toast.success(`Reserva confirmada y mail enviado a ${piloto.email} desde info@camod.com.ar.`);
      }
    } catch {
      toast.success("Reserva confirmada.");
    } finally {
      setConfirmingKey(null);
    }
  };

  const baseFileName = `pilotos${especialidad ? `_${especialidad.toLowerCase()}` : ""}${
    selectedCategory !== "Todas" ? `_${selectedCategory.toLowerCase().replace(/\s+/g, "_")}` : ""
  }`;

  const exportExcel = () => {
    const rows = toExportRows(filtered);
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pilotos");
    XLSX.writeFile(wb, `${baseFileName}.xlsx`);
    toast.success("Listado descargado en Excel (.xlsx)");
  };

  const exportCsv = () => {
    const rows = toExportRows(filtered);
    const headers = Object.keys(rows[0] ?? toExportRows([{} as Piloto])[0]);
    const escapeCsv = (val: string) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(escapeCsv).join(","),
      ...rows.map((r) => headers.map((h) => escapeCsv(r[h as keyof typeof r])).join(",")),
    ];
    triggerDownload("\uFEFF" + lines.join("\r\n"), `${baseFileName}.csv`, "text/csv;charset=utf-8;");
    toast.success("Listado descargado en CSV (.csv)");
  };

  const exportTxt = () => {
    const rows = toExportRows(filtered);
    const headers = Object.keys(rows[0] ?? toExportRows([{} as Piloto])[0]);
    const lines = [
      headers.join("\t"),
      ...rows.map((r) => headers.map((h) => String(r[h as keyof typeof r] ?? "-")).join("\t")),
    ];
    triggerDownload(lines.join("\r\n"), `${baseFileName}.txt`, "text/plain;charset=utf-8;");
    toast.success("Listado descargado en TXT (.txt)");
  };

  return (
    <Layout>
      <section className="py-14">
        <div className="container max-w-[1400px] space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
                  Pilotos en Base de Datos
                </h1>
                {especialidad && <Badge className="font-display">{especialidad}</Badge>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Seleccioná una categoría para ver el listado, confirmar reservas pendientes o iniciar una reserva de número (6 al 999).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={exportTxt} className="font-display text-xs">
                <FileText className="mr-1.5 h-4 w-4" /> Descargar TXT
              </Button>
              <Button variant="outline" size="sm" onClick={exportCsv} className="font-display text-xs">
                <Download className="mr-1.5 h-4 w-4" /> Descargar CSV
              </Button>
              <Button size="sm" onClick={exportExcel} className="font-display text-xs">
                <FileSpreadsheet className="mr-1.5 h-4 w-4" /> Descargar Excel
              </Button>
            </div>
          </div>

          {/* Selector de categorías + Opción Reserva de Números */}
          <div className="flex flex-wrap gap-2">
            {categoriesList.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={!showReservaForm && selectedCategory === cat ? "default" : "outline"}
                onClick={() => {
                  setShowReservaForm(false);
                  setSelectedCategory(cat);
                }}
                className="font-display text-xs"
              >
                {cat}
              </Button>
            ))}
            <Button
              size="sm"
              variant={showReservaForm ? "default" : "secondary"}
              onClick={() => setShowReservaForm(true)}
              className="font-display text-xs border border-primary/40"
            >
              <Hash className="mr-1 h-3.5 w-3.5" /> Reserva de Números
            </Button>
          </div>

          {/* Planilla de Reserva de Números */}
          {showReservaForm ? (
            reservaConfirmada ? (
              <div className="rounded-xl border border-green-500/40 bg-card p-6 shadow-sm space-y-5 max-w-2xl mx-auto">
                <div className="text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
                  <h2 className="font-display text-2xl font-bold text-foreground">
                    ¡Reserva de Número Registrada!
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Tu solicitud quedó registrada en estado <strong>Pendiente de confirmación</strong>.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 rounded-lg border border-border bg-secondary/30 p-4 text-xs">
                  <div>
                    <span className="text-muted-foreground">Piloto:</span>
                    <p className="font-semibold text-foreground">{reservaConfirmada.nombre} {reservaConfirmada.apellido}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Documento:</span>
                    <p className="font-semibold text-foreground">{reservaConfirmada.docTipo} {reservaConfirmada.dni}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Categoría:</span>
                    <p className="font-semibold text-foreground">{reservaConfirmada.clase}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Número Reservado:</span>
                    <p className="font-display text-lg font-bold text-primary">#{reservaConfirmada.numero}</p>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const resumen = `Reserva CAMoD — Piloto: ${reservaConfirmada.nombre} ${reservaConfirmada.apellido} (${reservaConfirmada.docTipo} ${reservaConfirmada.dni}) | Categoría: ${reservaConfirmada.clase} | N° #${reservaConfirmada.numero} | Estado: Pendiente de confirmación`;
                      navigator.clipboard.writeText(resumen);
                      toast.success("Comprobante copiado al portapapeles.");
                    }}
                  >
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Copiar comprobante
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setReservaConfirmada(null)}
                  >
                    Nueva reserva
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="font-display"
                    onClick={() => navigate(tramiteLicenciaUrl)}
                  >
                    <FileText className="mr-1.5 h-3.5 w-3.5" /> Tramitar Licencia Nacional {especialidad ? `(${especialidad})` : ""}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="font-display"
                    onClick={() => {
                      setReservaConfirmada(null);
                      setShowReservaForm(false);
                    }}
                  >
                    Ver listado de pilotos
                  </Button>
                </div>
              </div>
            ) : (
            <form
              onSubmit={handleSubmitReserva}
              noValidate
              className="rounded-xl border border-primary/30 bg-card p-6 shadow-sm space-y-6"
            >
              <div className="border-b border-border pb-3">
                <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                  <Hash className="h-5 w-5 text-primary" /> Planilla de Reserva de Números {especialidad ? `— ${especialidad}` : ""}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Todos los campos son obligatorios excepto Marca de moto, Modelo y Equipo. Edad calculada al inicio del campeonato (<strong>{fechaInicioCampeonato}</strong>). Números permitidos: <strong>6 al 999</strong>.
                </p>
              </div>

              {Object.keys(reservaErrors).length > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Corregí los campos resaltados en rojo antes de enviar la reserva.
                  </span>
                </div>
              )}

              {/* Bloque 1: Datos del Piloto */}
              <div className="space-y-3">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-primary border-b border-border/60 pb-1">
                  1. Datos del Piloto
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Label htmlFor="reserva-nombre" className={`text-xs ${reservaErrors.nombre ? "text-destructive font-semibold" : ""}`}>
                    Nombre *
                  </Label>
                  <Input
                    id="reserva-nombre"
                    value={reserva.nombre}
                    onChange={(e) => updateReservaField("nombre", e.target.value)}
                    aria-invalid={!!reservaErrors.nombre}
                    className={reservaErrors.nombre ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.nombre && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.nombre}</span>
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="reserva-apellido" className={`text-xs ${reservaErrors.apellido ? "text-destructive font-semibold" : ""}`}>
                    Apellido *
                  </Label>
                  <Input
                    id="reserva-apellido"
                    value={reserva.apellido}
                    onChange={(e) => updateReservaField("apellido", e.target.value)}
                    aria-invalid={!!reservaErrors.apellido}
                    className={reservaErrors.apellido ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.apellido && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.apellido}</span>
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="reserva-nacionalidad" className={`text-xs ${reservaErrors.nacionalidad ? "text-destructive font-semibold" : ""}`}>
                    Nacionalidad *
                  </Label>
                  <Input
                    id="reserva-nacionalidad"
                    value={reserva.nacionalidad}
                    onChange={(e) => updateReservaField("nacionalidad", e.target.value)}
                    placeholder="Ej: Argentina"
                    aria-invalid={!!reservaErrors.nacionalidad}
                    className={reservaErrors.nacionalidad ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.nacionalidad && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.nacionalidad}</span>
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="reserva-localidad" className={`text-xs ${reservaErrors.localidad ? "text-destructive font-semibold" : ""}`}>
                    Localidad *
                  </Label>
                  <Input
                    id="reserva-localidad"
                    value={reserva.localidad}
                    onChange={(e) => updateReservaField("localidad", e.target.value)}
                    aria-invalid={!!reservaErrors.localidad}
                    className={reservaErrors.localidad ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.localidad && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.localidad}</span>
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <DomicilioFields
                    idPrefix="reserva-domicilio"
                    value={reserva.domicilio}
                    onChange={(val) => updateReservaField("domicilio", val)}
                    error={reservaErrors.domicilio}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="reserva-ciudad" className={`text-xs ${reservaErrors.ciudad ? "text-destructive font-semibold" : ""}`}>
                    Ciudad *
                  </Label>
                  <Input
                    id="reserva-ciudad"
                    value={reserva.ciudad}
                    onChange={(e) => updateReservaField("ciudad", e.target.value)}
                    aria-invalid={!!reservaErrors.ciudad}
                    className={reservaErrors.ciudad ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.ciudad && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.ciudad}</span>
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="reserva-celular" className={`text-xs ${reservaErrors.celular ? "text-destructive font-semibold" : ""}`}>
                    Número Celular *
                  </Label>
                  <Input
                    id="reserva-celular"
                    value={reserva.celular}
                    onChange={(e) => updateReservaField("celular", e.target.value)}
                    placeholder="+54 9 ..."
                    aria-invalid={!!reservaErrors.celular}
                    className={reservaErrors.celular ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.celular && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.celular}</span>
                    </p>
                  )}
                </div>
                <div>
                  <Label className="text-xs">Marca de Moto (Opcional)</Label>
                  <Input value={reserva.marca} onChange={(e) => setReserva({ ...reserva, marca: e.target.value })} placeholder="Ej: Yamaha, Honda, KTM" />
                </div>
                <div>
                  <Label className="text-xs">Moto Modelo y Año (Opcional)</Label>
                  <Input value={reserva.modeloAnio} onChange={(e) => setReserva({ ...reserva, modeloAnio: e.target.value })} placeholder="Ej: YZ250F 2026" />
                </div>
                <div>
                  <Label htmlFor="reserva-email" className={`text-xs ${reservaErrors.email ? "text-destructive font-semibold" : ""}`}>
                    Dirección de Mail *
                  </Label>
                  <Input
                    id="reserva-email"
                    type="email"
                    value={reserva.email}
                    onChange={(e) => updateReservaField("email", e.target.value)}
                    aria-invalid={!!reservaErrors.email}
                    className={reservaErrors.email ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.email && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.email}</span>
                    </p>
                  )}
                </div>
                <div>
                  <Label className="text-xs">Equipo (Opcional)</Label>
                  <Input value={reserva.equipo} onChange={(e) => setReserva({ ...reserva, equipo: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label htmlFor="reserva-docTipo" className={`text-xs ${reservaErrors.docTipo ? "text-destructive font-semibold" : ""}`}>
                      Tipo Doc. *
                    </Label>
                    <Select
                      value={reserva.docTipo}
                      onValueChange={(v) => {
                        updateReservaField("docTipo", v);
                        setReservaErrors((prev) => {
                          if (!prev.documento) return prev;
                          const next = { ...prev };
                          delete next.documento;
                          return next;
                        });
                      }}
                    >
                      <SelectTrigger
                        id="reserva-docTipo"
                        className={reservaErrors.docTipo ? "border-destructive ring-1 ring-destructive focus:ring-destructive bg-destructive/5" : ""}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DNI">DNI</SelectItem>
                        <SelectItem value="RUT">RUT</SelectItem>
                        <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="reserva-documento" className={`text-xs ${reservaErrors.documento ? "text-destructive font-semibold" : ""}`}>
                      N° Identidad *
                    </Label>
                    <Input
                      id="reserva-documento"
                      value={reserva.documento}
                      onChange={(e) => updateReservaField("documento", e.target.value)}
                      aria-invalid={!!reservaErrors.documento}
                      className={reservaErrors.documento ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                    />
                    {reservaErrors.documento && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>{reservaErrors.documento}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="reserva-fechaNacimiento" className={`text-xs ${reservaErrors.fechaNacimiento ? "text-destructive font-semibold" : ""}`}>
                    Fecha de Nacimiento * {edadAlInicio !== null && <span className="text-primary">({edadAlInicio} años al inicio)</span>}
                  </Label>
                  <Input
                    id="reserva-fechaNacimiento"
                    type="date"
                    value={reserva.fechaNacimiento}
                    onChange={(e) => {
                      setReserva({ ...reserva, fechaNacimiento: e.target.value, categoria: "" });
                      setReservaErrors((prev) => {
                        if (!prev.fechaNacimiento && !prev.categoria) return prev;
                        const next = { ...prev };
                        delete next.fechaNacimiento;
                        delete next.categoria;
                        return next;
                      });
                    }}
                    aria-invalid={!!reservaErrors.fechaNacimiento}
                    className={reservaErrors.fechaNacimiento ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                  />
                  {reservaErrors.fechaNacimiento && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.fechaNacimiento}</span>
                    </p>
                  )}
                </div>
                {mostrarGenero && (
                  <div>
                    <Label htmlFor="reserva-genero" className={`text-xs ${reservaErrors.genero ? "text-destructive font-semibold" : ""}`}>
                      Género {esCategoriaFemenina(reserva.categoria) ? "*" : "(filtra categorías WMX)"}
                    </Label>
                    <Select
                      value={reserva.genero}
                      onValueChange={(v) => {
                        setReserva((prev) => ({
                          ...prev,
                          genero: v,
                          categoria: v !== "Femenino" && esCategoriaFemenina(prev.categoria) ? "" : prev.categoria,
                        }));
                        setReservaErrors((prev) => {
                          if (!prev.genero && !prev.categoria) return prev;
                          const next = { ...prev };
                          delete next.genero;
                          delete next.categoria;
                          return next;
                        });
                      }}
                    >
                      <SelectTrigger
                        id="reserva-genero"
                        aria-invalid={!!reservaErrors.genero}
                        className={reservaErrors.genero ? "border-destructive ring-1 ring-destructive focus:ring-destructive bg-destructive/5" : ""}
                      >
                        <SelectValue placeholder="Seleccionar género" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Masculino">Masculino</SelectItem>
                        <SelectItem value="Femenino">Femenino</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                    {reservaErrors.genero && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>{reservaErrors.genero}</span>
                      </p>
                    )}
                  </div>
                )}
                {esMenorDeEdad && (
                  <>
                    <div>
                      <Label htmlFor="reserva-tutorNombre" className={`text-xs ${reservaErrors.tutorNombre ? "text-destructive font-semibold" : ""}`}>
                        Padre / Madre o Tutor Legal (menor de 18) *
                      </Label>
                      <Input
                        id="reserva-tutorNombre"
                        value={reserva.tutorNombre}
                        onChange={(e) => updateReservaField("tutorNombre", e.target.value)}
                        placeholder="Nombre y apellido del tutor"
                        aria-invalid={!!reservaErrors.tutorNombre}
                        className={reservaErrors.tutorNombre ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                      />
                      {reservaErrors.tutorNombre && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{reservaErrors.tutorNombre}</span>
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="reserva-tutorDni" className={`text-xs ${reservaErrors.tutorDni ? "text-destructive font-semibold" : ""}`}>
                        DNI del Tutor Legal *
                      </Label>
                      <Input
                        id="reserva-tutorDni"
                        value={reserva.tutorDni}
                        onChange={(e) => updateReservaField("tutorDni", e.target.value)}
                        placeholder="Ej: 28123456"
                        aria-invalid={!!reservaErrors.tutorDni}
                        className={reservaErrors.tutorDni ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
                      />
                      {reservaErrors.tutorDni && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{reservaErrors.tutorDni}</span>
                        </p>
                      )}
                    </div>
                  </>
                )}
                <div>
                  <Label htmlFor="reserva-categoria" className={`text-xs ${reservaErrors.categoria ? "text-destructive font-semibold" : ""}`}>
                    Categoría (filtrada por edad al inicio) *
                  </Label>
                  <Select
                    value={reserva.categoria}
                    onValueChange={(v) => {
                      updateReservaField("categoria", v);
                      setReservaErrors((prev) => {
                        if (!prev.numeroMoto) return prev;
                        const next = { ...prev };
                        delete next.numeroMoto;
                        return next;
                      });
                    }}
                    disabled={!reserva.fechaNacimiento}
                  >
                    <SelectTrigger
                      id="reserva-categoria"
                      aria-invalid={!!reservaErrors.categoria}
                      className={reservaErrors.categoria ? "border-destructive ring-1 ring-destructive focus:ring-destructive bg-destructive/5" : ""}
                    >
                      <SelectValue placeholder={reserva.fechaNacimiento ? "Seleccionar categoría habilitada" : "Primero ingresá fecha de nacimiento"} />
                    </SelectTrigger>
                    <SelectContent>
                      {categoriasEvaluadas.map(({ cat, elegible, motivo }) => (
                        <SelectItem key={cat.nombre} value={cat.nombre} disabled={!elegible}>
                          {cat.nombre} {!elegible ? `— (${motivo})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {reservaErrors.categoria && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{reservaErrors.categoria}</span>
                    </p>
                  )}
                  {grupoPistaActual.length > 1 && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      Giran juntas en pista: {grupoPistaActual.join(", ")}
                    </p>
                  )}
                  {esCategoriaMX3(reserva.categoria) && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Números no habilitados en MX3: {NUMEROS_BLOQUEADOS_MX3.join(", ")}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="reserva-numeroMoto" className={`text-xs ${reservaErrors.numeroMoto || (estadoNumeroVivo && !estadoNumeroVivo.disponible) ? "text-destructive font-semibold" : ""}`}>
                    Número de Moto (6 al 999) *
                  </Label>
                  <Input
                    id="reserva-numeroMoto"
                    type="number"
                    min={6}
                    max={999}
                    value={reserva.numeroMoto}
                    onChange={(e) => updateReservaField("numeroMoto", e.target.value)}
                    placeholder="Ej: 46"
                    aria-invalid={!!reservaErrors.numeroMoto || (estadoNumeroVivo !== null && !estadoNumeroVivo.disponible)}
                    className={
                      reservaErrors.numeroMoto || (estadoNumeroVivo && !estadoNumeroVivo.disponible)
                        ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5"
                        : ""
                    }
                  />
                  {(reservaErrors.numeroMoto || (estadoNumeroVivo && !estadoNumeroVivo.disponible)) && (
                    <div className="mt-1.5 flex items-start gap-1.5 rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{reservaErrors.numeroMoto || estadoNumeroVivo?.motivo}</span>
                    </div>
                  )}
                  {!reservaErrors.numeroMoto && estadoNumeroVivo?.disponible && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-green-600">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>#{reserva.numeroMoto} disponible en {reserva.categoria}.</span>
                    </p>
                  )}
                  {reserva.categoria && numerosSugeridos.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground mr-1">
                        <Sparkles className="h-3 w-3 text-primary" /> Libres:
                      </span>
                      {numerosSugeridos.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => updateReservaField("numeroMoto", String(n))}
                          className="rounded border border-primary/30 bg-primary/5 px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/15 transition-colors"
                        >
                          #{n}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                </div>
              </div>

              {/* Opción Tramitar Licencia Nacional (habilitada solo al completar la reserva) */}
              {(() => {
                const formularioCompleto = Object.keys(validateReserva()).length === 0;
                return (
                  <div
                    className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border p-4 transition-colors ${
                      formularioCompleto
                        ? "border-sky-300 bg-sky-50/80"
                        : "border-border bg-muted/40 opacity-80"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <p className="font-display text-sm font-bold text-foreground flex items-center gap-1.5">
                        <FileText className={`h-4 w-4 ${formularioCompleto ? "text-sky-700" : "text-muted-foreground"}`} />
                        Tramitar Licencia Nacional {especialidad ? `— ${especialidad}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formularioCompleto
                          ? `Formulario completo. Podés registrar tu reserva y continuar al trámite de Licencia Nacional de ${especialidad || "CAMoD"}.`
                          : "Completá todos los campos obligatorios del formulario de reserva de número para habilitar el acceso al Trámite de Licencia Nacional."}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!formularioCompleto}
                      onClick={(e) => handleSubmitReserva(e, true)}
                      className="shrink-0 font-display text-xs"
                    >
                      <FileText className="mr-1.5 h-3.5 w-3.5" /> Tramitar Licencia Nacional
                    </Button>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setReservaErrors({});
                    setShowReservaForm(false);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="font-display">
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Enviar Reserva (Pendiente de Confirmación)
                </Button>
              </div>
            </form>
            )
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative max-w-md w-full">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por DNI, nombre, apellido o número..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Badge variant="secondary" className="w-fit text-xs font-normal">
                  {filtered.length === 0
                    ? "0 pilotos"
                    : `Mostrando ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} de ${filtered.length} pilotos`}
                </Badge>
              </div>

              {loading ? (
                <div className="space-y-2 rounded-lg border border-border bg-card p-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-9 w-full animate-pulse rounded bg-secondary/70" />
                  ))}
                </div>
              ) : (
                <>
                {/* Vista móvil en tarjetas compactas */}
                <div className="grid gap-3 sm:hidden">
                  {paginatedPilotos.map((p, idx) => {
                    const rowKey = `${p.dni}-${p.numero}-${p.clase}`;
                    const isPending = p.reservaEstado === "pendiente_confirmacion";
                    return (
                      <div key={`card-${rowKey}-${idx}`} className="rounded-lg border border-border bg-card p-3.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-base font-bold text-primary">#{p.numero || "-"}</span>
                            <span className="font-semibold text-foreground">{p.nombre} {p.apellido}</span>
                          </div>
                          <Badge variant="outline" className="text-[10px]">{p.clase || "-"}</Badge>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                          <span>{p.dni ? `${p.docTipo || "DNI"} ${p.dni}` : "-"}</span>
                          <span>{p.ciudad || p.provincia || "-"}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-border/60">
                          {isPending ? (
                            <Badge variant="secondary" className="bg-amber-500/15 text-amber-700 border-amber-500/30 text-[10px]">
                              <Clock className="mr-1 h-3 w-3" /> Pendiente de confirmación
                            </Badge>
                          ) : (
                            <Badge className="bg-green-500/10 text-green-700 border-green-500/30 text-[10px]">
                              <CheckCircle2 className="mr-1 h-3 w-3" /> Confirmada
                            </Badge>
                          )}
                          {isPending && isAdmin && (
                            <Button
                              size="sm"
                              className="h-6 px-2 text-[10px] font-display"
                              disabled={confirmingKey === rowKey}
                              onClick={() => handleConfirmarReserva(p)}
                            >
                              {confirmingKey === rowKey ? <Loader2 className="h-3 w-3 animate-spin" /> : "Confirmar"}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {filtered.length === 0 && (
                    <div className="rounded-lg border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
                      No hay pilotos registrados para la categoría seleccionada.
                    </div>
                  )}
                </div>

                {/* Vista desktop en tabla con encabezado fijo */}
                <div className="hidden sm:block overflow-x-auto max-h-[70vh] rounded-lg border border-border bg-card">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 z-10 border-b border-border bg-secondary">
                      <tr>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">N° Moto</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Clase</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Nombre</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Apellido</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Reserva</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Provincia</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Domicilio</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Localidad</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Celular</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Marca Moto</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Correo Electrónico</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Equipo</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">DNI / RUT / Pasaporte</th>
                        <th className="px-3 py-3 text-left font-display uppercase text-muted-foreground whitespace-nowrap">Fecha Nac.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedPilotos.map((p, idx) => {
                        const rowKey = `${p.dni}-${p.numero}-${p.clase}`;
                        const isPending = p.reservaEstado === "pendiente_confirmacion";
                        return (
                          <tr key={`${rowKey}-${idx}`} className="border-b border-border last:border-0 hover:bg-secondary/30">
                            <td className="px-3 py-2.5 font-bold text-primary whitespace-nowrap">{p.numero || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.clase || "-"}</td>
                            <td className="px-3 py-2.5 font-medium whitespace-nowrap">{p.nombre || "-"}</td>
                            <td className="px-3 py-2.5 font-medium whitespace-nowrap">{p.apellido || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {isPending ? (
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="secondary" className="bg-amber-500/15 text-amber-700 border-amber-500/30 text-[10px]">
                                    <Clock className="mr-1 h-3 w-3" /> Pendiente de confirmación
                                  </Badge>
                                  {isAdmin && (
                                    <Button
                                      size="sm"
                                      className="h-6 px-2 text-[10px] font-display"
                                      disabled={confirmingKey === rowKey}
                                      onClick={() => handleConfirmarReserva(p)}
                                    >
                                      {confirmingKey === rowKey ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <>
                                          <Mail className="mr-1 h-3 w-3" /> Confirmar
                                        </>
                                      )}
                                    </Button>
                                  )}
                                </div>
                              ) : (
                                <Badge className="bg-green-500/10 text-green-700 border-green-500/30 text-[10px]">
                                  <CheckCircle2 className="mr-1 h-3 w-3" /> Confirmada
                                </Badge>
                              )}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.provincia || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.direccion || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.ciudad || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.telefono || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.marca || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.email || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.equipo || "-"}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {p.dni ? `${p.docTipo || "DNI"} ${p.dni}` : "-"}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">{p.fechaNacimiento || "-"}</td>
                          </tr>
                        );
                      })}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={14} className="px-4 py-10 text-center text-muted-foreground">
                            No hay pilotos registrados para la categoría seleccionada.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-muted-foreground">
                      Página {page} de {totalPages}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      >
                        Siguiente <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Pilotos;
