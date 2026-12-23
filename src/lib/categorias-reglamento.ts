export type EspecialidadKey = "CAV" | "MXA" | "ENDURO";

export interface CategoriaReglamento {
  especialidad: EspecialidadKey;
  nombre: string;
  grupoPista: string;
  edadMinima: number;
  edadMaxima?: number;
}

// Números excluidos / no disponibles para elegir en MX3 A, B, C y D
export const NUMEROS_BLOQUEADOS_MX3 = [8, 15, 45, 100, 114, 325] as const;

export const CATEGORIAS_REGLAMENTO: CategoriaReglamento[] = [
  // ================= MXA (Reglamento 2027 — edad al jueves anterior a la 1° fecha) =================
  // Las categorías con edad máxima no tienen restricción de edad mínima
  { especialidad: "MXA", nombre: "MNX 50cc A", grupoPista: "mxa_50", edadMinima: 0, edadMaxima: 10 },
  { especialidad: "MXA", nombre: "MNX 50cc B", grupoPista: "mxa_50", edadMinima: 0, edadMaxima: 8 },
  { especialidad: "MXA", nombre: "MNX 65cc", grupoPista: "mxa_65", edadMinima: 0, edadMaxima: 12 },
  { especialidad: "MXA", nombre: "85cc A", grupoPista: "mxa_85", edadMinima: 0, edadMaxima: 15 },
  { especialidad: "MXA", nombre: "85cc B", grupoPista: "mxa_85", edadMinima: 0, edadMaxima: 12 },
  { especialidad: "MXA", nombre: "125cc", grupoPista: "mxa_125", edadMinima: 0, edadMaxima: 23 },
  { especialidad: "MXA", nombre: "WMX A", grupoPista: "mxa_wmx", edadMinima: 14 },
  { especialidad: "MXA", nombre: "WMX B", grupoPista: "mxa_wmx", edadMinima: 14 },
  { especialidad: "MXA", nombre: "MX2 A", grupoPista: "mxa_mx2", edadMinima: 0, edadMaxima: 23 },
  { especialidad: "MXA", nombre: "MX2 B", grupoPista: "mxa_mx2", edadMinima: 0, edadMaxima: 23 },
  { especialidad: "MXA", nombre: "MX1 A", grupoPista: "mxa_mx1", edadMinima: 16 },
  { especialidad: "MXA", nombre: "MX1 B", grupoPista: "mxa_mx1", edadMinima: 16 },
  { especialidad: "MXA", nombre: "MX3 A", grupoPista: "mxa_mx3_ab", edadMinima: 35 },
  { especialidad: "MXA", nombre: "MX3 B", grupoPista: "mxa_mx3_ab", edadMinima: 41 },
  { especialidad: "MXA", nombre: "MX3 C", grupoPista: "mxa_mx3_cd", edadMinima: 50 },
  { especialidad: "MXA", nombre: "MX3 D", grupoPista: "mxa_mx3_cd", edadMinima: 57 },

  // ================= CAV =================
  { especialidad: "CAV", nombre: "GP3 Amateur", grupoPista: "cav_gp3", edadMinima: 14 },
  { especialidad: "CAV", nombre: "GP3 Promocional", grupoPista: "cav_gp3", edadMinima: 14 },
  { especialidad: "CAV", nombre: "GP3 Expertos", grupoPista: "cav_gp3", edadMinima: 14 },
  { especialidad: "CAV", nombre: "600 Super Sport", grupoPista: "cav_600_700", edadMinima: 15 },
  { especialidad: "CAV", nombre: "Sport Bike 700", grupoPista: "cav_600_700", edadMinima: 15 },
  { especialidad: "CAV", nombre: "SBK Senior", grupoPista: "cav_sbk_spa", edadMinima: 40 },
  { especialidad: "CAV", nombre: "SBK Promocional", grupoPista: "cav_sbk_spa", edadMinima: 16 },
  { especialidad: "CAV", nombre: "SBK Amateur", grupoPista: "cav_sbk_spa", edadMinima: 16 },
  { especialidad: "CAV", nombre: "SBK PRO", grupoPista: "cav_sbk_pe", edadMinima: 16 },
  { especialidad: "CAV", nombre: "SBK Expertos", grupoPista: "cav_sbk_pe", edadMinima: 16 },

  // ================= ENDURO =================
  { especialidad: "ENDURO", nombre: "Enduro Senior A", grupoPista: "end_senior", edadMinima: 18 },
  { especialidad: "ENDURO", nombre: "Enduro Senior B", grupoPista: "end_senior", edadMinima: 18 },
  { especialidad: "ENDURO", nombre: "Enduro Junior A", grupoPista: "end_junior", edadMinima: 0, edadMaxima: 23 },
  { especialidad: "ENDURO", nombre: "Enduro Junior B", grupoPista: "end_junior", edadMinima: 0, edadMaxima: 23 },
  { especialidad: "ENDURO", nombre: "Master A", grupoPista: "end_master_a", edadMinima: 38, edadMaxima: 42 },
  { especialidad: "ENDURO", nombre: "Master B", grupoPista: "end_master_b", edadMinima: 43, edadMaxima: 47 },
  { especialidad: "ENDURO", nombre: "Master C", grupoPista: "end_master_c", edadMinima: 48, edadMaxima: 52 },
  { especialidad: "ENDURO", nombre: "Master D", grupoPista: "end_master_d", edadMinima: 53 },
  { especialidad: "ENDURO", nombre: "Principiantes", grupoPista: "end_princ", edadMinima: 14 },
];

export function getJuevesAnterior(fechaIso: string): string {
  const d = new Date(fechaIso + "T00:00:00");
  if (isNaN(d.getTime())) return fechaIso;
  // Día de semana: 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb
  const day = d.getDay();
  const diffToThursday = day >= 4 ? (day === 4 ? 7 : day - 4) : day + 3;
  d.setDate(d.getDate() - diffToThursday);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getFechaInicioCampeonato(especialidad: string, anio = new Date().getFullYear()): string {
  const up = especialidad.toUpperCase();
  const targetYear = up === "MXA" || up === "CAV" ? 2027 : anio;

  // Intentar leer la primera fecha activa del calendario editable
  try {
    const raw =
      typeof localStorage !== "undefined"
        ? localStorage.getItem(`camod_calendario_${anio}_v3`) || localStorage.getItem(`camod_calendario_${anio}_v1`)
        : null;
    if (raw) {
      const races = JSON.parse(raw) as Array<{ fecha: string; especialidad: string }>;
      const fechas = races
        .filter((r) => r.fecha?.startsWith(String(targetYear)) && (!up || r.especialidad === up))
        .map((r) => r.fecha)
        .sort();
      if (fechas.length > 0) {
        return up === "MXA" ? getJuevesAnterior(fechas[0]) : fechas[0];
      }
    }
  } catch {
    // fallback a fechas oficiales de inicio
  }

  if (up === "CAV") return "2027-03-19";
  if (up === "MXA") return getJuevesAnterior("2027-04-03"); // Jueves 2027-04-01
  if (up === "ENDURO") return `${anio}-02-22`;
  return `${anio}-03-01`;
}

export function esFechaCalendarioValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function calcularEdadAlInicioCampeonato(
  fechaNacimiento: string,
  fechaInicioCampeonato: string,
): number | null {
  if (!fechaNacimiento || !fechaInicioCampeonato) return null;
  if (!esFechaCalendarioValida(fechaNacimiento) || !esFechaCalendarioValida(fechaInicioCampeonato)) {
    return null;
  }
  const nac = new Date(fechaNacimiento + "T00:00:00");
  const inicio = new Date(fechaInicioCampeonato + "T00:00:00");
  if (isNaN(nac.getTime()) || isNaN(inicio.getTime())) return null;
  let edad = inicio.getFullYear() - nac.getFullYear();
  const m = inicio.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && inicio.getDate() < nac.getDate())) {
    edad--;
  }
  return edad;
}

export function getCategoriasPorEspecialidad(especialidad: string): CategoriaReglamento[] {
  const up = especialidad.toUpperCase();
  if (up === "CAV" || up === "MXA" || up === "ENDURO") {
    return CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === up);
  }
  return CATEGORIAS_REGLAMENTO;
}

export function validarElegibilidadCategoria(
  fechaNacimiento: string,
  cat: CategoriaReglamento,
  fechaInicioCampeonato?: string,
): { elegible: boolean; motivo?: string } {
  const refFecha = fechaInicioCampeonato ?? getFechaInicioCampeonato(cat.especialidad);
  const edad = calcularEdadAlInicioCampeonato(fechaNacimiento, refFecha);
  if (edad === null) {
    return { elegible: false, motivo: "Ingresá tu fecha de nacimiento para verificar edad reglamentaria." };
  }
  if (cat.edadMinima > 0 && edad < cat.edadMinima) {
    return {
      elegible: false,
      motivo: `Edad mínima ${cat.edadMinima} años al inicio del campeonato (${edad} años al ${refFecha}).`,
    };
  }
  if (cat.edadMaxima !== undefined && edad > cat.edadMaxima) {
    return {
      elegible: false,
      motivo: `Edad máxima ${cat.edadMaxima} años al inicio del campeonato (${edad} años al ${refFecha}).`,
    };
  }
  return { elegible: true };
}

export function esCategoriaMX3(categoriaNombre: string): boolean {
  const up = categoriaNombre.trim().toUpperCase();
  return up === "MX3 A" || up === "MX3 B" || up === "MX3 C" || up === "MX3 D";
}

export function esCategoriaFemenina(categoriaNombre: string): boolean {
  const up = categoriaNombre.trim().toUpperCase();
  return up === "WMX A" || up === "WMX B";
}

export function getGrupoPista(categoriaNombre: string): string {
  const found = CATEGORIAS_REGLAMENTO.find(
    (c) => c.nombre.toLowerCase() === categoriaNombre.toLowerCase(),
  );
  return found ? found.grupoPista : categoriaNombre.toLowerCase();
}

/**
 * Índice O(1) para consultas de disponibilidad de números por grupo de pista.
 * Key: `${grupoPista}::${numero}` -> Value: nombre de la clase ocupante.
 */
export function buildIndiceNumerosEnPista(
  pilotosExistentes: Array<{ numero: string; clase: string }>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of pilotosExistentes) {
    const num = String(p.numero || "").trim();
    if (!num || !p.clase) continue;
    const key = `${getGrupoPista(p.clase)}::${num}`;
    if (!map.has(key)) {
      map.set(key, p.clase);
    }
  }
  return map;
}

export function sugerirNumerosDisponibles(
  categoriaNombre: string,
  indicePista: Map<string, string>,
  cantidad = 5,
): number[] {
  const grupo = getGrupoPista(categoriaNombre);
  const isMx3 = esCategoriaMX3(categoriaNombre);
  const libres: number[] = [];
  for (let n = 6; n <= 999 && libres.length < cantidad; n++) {
    if (isMx3 && (NUMEROS_BLOQUEADOS_MX3 as readonly number[]).includes(n)) continue;
    if (!indicePista.has(`${grupo}::${n}`)) {
      libres.push(n);
    }
  }
  return libres;
}

export function getCategoriasMismoGrupoPista(categoriaNombre: string): string[] {
  const found = CATEGORIAS_REGLAMENTO.find(
    (c) => c.nombre.toLowerCase() === categoriaNombre.toLowerCase(),
  );
  if (!found) return [categoriaNombre];
  return CATEGORIAS_REGLAMENTO.filter((c) => c.grupoPista === found.grupoPista).map((c) => c.nombre);
}

export function verificarNumeroDisponibleEnPista(
  numero: number,
  categoriaNombre: string,
  pilotosExistentes: Array<{ numero: string; clase: string }>,
): { disponible: boolean; motivo?: string; conflictoCon?: string } {
  if (esCategoriaMX3(categoriaNombre) && (NUMEROS_BLOQUEADOS_MX3 as readonly number[]).includes(numero)) {
    return {
      disponible: false,
      conflictoCon: categoriaNombre,
      motivo: `El número #${numero} no está disponible para elegir en ${categoriaNombre} (número reservado por reglamento MX3).`,
    };
  }

  const categoriasEnPista = getCategoriasMismoGrupoPista(categoriaNombre).map((c) => c.toLowerCase());
  const conflicto = pilotosExistentes.find(
    (p) =>
      String(p.numero).trim() === String(numero) &&
      categoriasEnPista.includes(p.clase.toLowerCase()),
  );
  if (conflicto) {
    return {
      disponible: false,
      conflictoCon: conflicto.clase,
      motivo: `El número #${numero} ya está reservado en ${conflicto.clase}${
        conflicto.clase.toLowerCase() !== categoriaNombre.toLowerCase()
          ? ` (gira en pista junto con ${categoriaNombre})`
          : ""
      }.`,
    };
  }
  return { disponible: true };
}
