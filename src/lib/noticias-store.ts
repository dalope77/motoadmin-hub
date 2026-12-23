export interface Noticia {
  id: string;
  titulo: string;
  categoria: string;
  fecha: string;
  resumen: string;
  contenido: string;
  imagen: string;
  autor: string;
  createdAt: string; // ISO string para ordenar de más nueva a más antigua
}

export const HOME_NEWS_LIMIT = 4;
const STORAGE_KEY = "camod_noticias_archivo_v1";
export const NOTICIAS_UPDATED_EVENT = "camod:noticias-updated";

export const INITIAL_NOTICIAS: Noticia[] = [
  // =========================================================================
  // 4 NOTICIAS ACTUALES EN PÁGINA PRINCIPAL (orden más reciente primero)
  // =========================================================================
  {
    id: "noticia-cav-2026",
    titulo: "Apertura Oficial del Campeonato Argentino de Velocidad 2026 en Termas de Río Hondo",
    categoria: "Velocidad CAV",
    fecha: "24 Noviembre 2026",
    autor: "Prensa CAMOD",
    imagen: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=800&auto=format&fit=crop",
    resumen: "El autódromo internacional santiagueño será escenario de la primera fecha doble de Superbike y 600cc con pilotos de primer nivel.",
    contenido: "La Confederación Argentina de Motociclismo Deportivo (CAMOD) confirmó la fecha inaugural del Campeonato Argentino de Velocidad (CAV) en el prestigioso Circuito Internacional de Termas de Río Hondo. La actividad comprenderá tandas libres, clasificaciones y dos finales puntuables por categoría, congregando a los máximos exponentes del motociclismo de pista de Sudamérica.",
    createdAt: "2026-11-24T12:00:00Z",
  },
  {
    id: "noticia-mxa-calendario",
    titulo: "El Nacional de Motocross MXA confirma su calendario de 8 fechas puntuables",
    categoria: "Motocross MXA",
    fecha: "20 Noviembre 2026",
    autor: "Comisión de Motocross",
    imagen: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=800&auto=format&fit=crop",
    resumen: "Las Bardas de Neuquén abrirán la temporada en abril. Se suman grandes circuitos en Buenos Aires, Mendoza y San Juan.",
    contenido: "Con un cronograma federal que recorrerá las provincias de Neuquén, Buenos Aires, Mendoza, San Juan, Catamarca y Misiones, el Campeonato Argentino de Motocross (MXA) presentó su fixture oficial. Las categorías MX1, MX2, WMX y formativas contarán con transmisión en vivo y fiscalización deportiva de primer nivel.",
    createdAt: "2026-11-20T12:00:00Z",
  },
  {
    id: "noticia-normativas-cascos",
    titulo: "Nuevas normativas de seguridad FIM / CAMOD para cascos y equipamiento 2026",
    categoria: "Técnica y Seguridad",
    fecha: "15 Noviembre 2026",
    autor: "Comisión Técnica",
    imagen: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?q=80&w=800&auto=format&fit=crop",
    resumen: "La Comisión Técnica de CAMOD ratificó los estándares homologados obligatorios para todas las competencias federadas del país.",
    contenido: "A fin de preservar la máxima integridad física de los corredores, CAMOD homologó los requerimientos de la Federación Internacional de Motociclismo (FIM). Se exigirán certificaciones ECE 22.06 y FIM FRHPhe-01 en competencias nacionales, acompañadas del airbag de activación electrónica o mecánica en categorías de velocidad.",
    createdAt: "2026-11-15T12:00:00Z",
  },
  {
    id: "noticia-enduro-verano",
    titulo: "Récord de inscripciones para el Enduro del Verano en Villa Gesell",
    categoria: "Enduro",
    fecha: "10 Noviembre 2026",
    autor: "Prensa EDV / CAMOD",
    imagen: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?q=80&w=800&auto=format&fit=crop",
    resumen: "La máxima fiesta del motociclismo de arena superó las expectativas en la previa con fuerte presencia de delegaciones latinoamericanas.",
    contenido: "Considerada una de las competencias sobre arena más populosas y espectaculares del planeta, la edición 2026 del Enduro del Verano en Villa Gesell ya contabiliza más de 1.300 pilotos registrados. El circuito de 12.5 kilómetros albergará las modalidades Motos Pro, Senior, Master y Quads.",
    createdAt: "2026-11-10T12:00:00Z",
  },

  // =========================================================================
  // ARCHIVO HISTÓRICO (novedades anteriores reemplazadas de la portada)
  // =========================================================================
  {
    id: "archivo-licencias-2026",
    titulo: "Habilitación del sistema digital de Licencias Nacionales y Ficha Médica",
    categoria: "Institucional",
    fecha: "02 Noviembre 2026",
    autor: "Secretaría Deportiva CAMOD",
    imagen: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=800&auto=format&fit=crop",
    resumen: "Los pilotos de CAV, MXA y Enduro ya pueden iniciar el trámite de su licencia deportiva nacional directamente desde el portal.",
    contenido: "La Confederación Argentina de Motociclismo Deportivo puso en marcha la plataforma digital de gestión de licencias nacionales. Los competidores pueden cargar su licencia provincial frente y dorso, o bien adjuntar su ficha médica oficial junto con la autorización correspondiente para menores de 18 años.",
    createdAt: "2026-11-02T12:00:00Z",
  },
  {
    id: "archivo-fimla-congreso",
    titulo: "Argentina presente en el Congreso Anual de FIM Latin America",
    categoria: "Institucional",
    fecha: "24 Octubre 2026",
    autor: "Prensa CAMOD",
    imagen: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=800&auto=format&fit=crop",
    resumen: "Autoridades de CAMOD participaron de la asamblea continental donde se definieron las sedes de las copas sudamericanas.",
    contenido: "Durante el encuentro anual de FIMLA se confirmaron fechas internacionales en autódromos y circuitos argentinos para Velocidad, Motocross, Enduro y Trial, reforzando la cooperación entre federaciones latinoamericanas.",
    createdAt: "2026-10-24T12:00:00Z",
  },
  {
    id: "archivo-conae-bariloche",
    titulo: "CONAE inspeccionó los trazados cordilleranos de Bariloche rumbo al cierre de temporada",
    categoria: "Enduro",
    fecha: "15 Octubre 2026",
    autor: "Prensa CONAE / CAMOD",
    imagen: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?q=80&w=800&auto=format&fit=crop",
    resumen: "La Comisión Nacional de Enduro verificó senderos, especiales cronometradas y planes de seguridad ambiental en Río Negro.",
    contenido: "Con el objetivo de garantizar competencias sustentables y de máxima exigencia técnica, inspectores de CONAE junto a referentes regionales relevaron los especiales de Cross Test y Enduro Test previstos para las jornadas definitorias en la Patagonia.",
    createdAt: "2026-10-15T12:00:00Z",
  },
  {
    id: "archivo-gp3-escuela",
    titulo: "Balance de la temporada formativa GP3 y proyección de jóvenes pilotos argentinos",
    categoria: "Velocidad CAV",
    fecha: "03 Octubre 2026",
    autor: "Prensa GP3 / CAMOD",
    imagen: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?q=80&w=800&auto=format&fit=crop",
    resumen: "Más de 45 pilotos juveniles completaron las clínicas técnicas y fechas puntuables de la división formativa.",
    contenido: "La estructura GP3 junto al Campeonato Argentino de Velocidad cerró un ciclo destacado de detección y formación de talentos, brindando soporte técnico, telemetría y preparación física para el salto a categorías internacionales.",
    createdAt: "2026-10-03T12:00:00Z",
  },
];

function sortByNewest(list: Noticia[]): Noticia[] {
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getAllNoticias(): Noticia[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = sortByNewest(INITIAL_NOTICIAS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Noticia[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return sortByNewest(INITIAL_NOTICIAS);
    }
    return sortByNewest(parsed);
  } catch {
    return sortByNewest(INITIAL_NOTICIAS);
  }
}

export function getHomeNoticias(): Noticia[] {
  return getAllNoticias().slice(0, HOME_NEWS_LIMIT);
}

export function getArchivedNoticias(): Noticia[] {
  return getAllNoticias().slice(HOME_NEWS_LIMIT);
}

export function publishNoticia(
  nueva: Omit<Noticia, "id" | "createdAt" | "fecha"> & { fecha?: string }
): { todas: Noticia[]; reemplazada?: Noticia } {
  const actuales = getAllNoticias();
  const reemplazada = actuales.length >= HOME_NEWS_LIMIT ? actuales[HOME_NEWS_LIMIT - 1] : undefined;

  const ahora = new Date();
  const fechaFormateada =
    nueva.fecha?.trim() ||
    ahora.toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const item: Noticia = {
    ...nueva,
    id: `noticia-${Date.now()}`,
    fecha: fechaFormateada,
    createdAt: ahora.toISOString(),
  };

  const actualizadas = sortByNewest([item, ...actuales]);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizadas));
  window.dispatchEvent(new CustomEvent(NOTICIAS_UPDATED_EVENT));
  return { todas: actualizadas, reemplazada };
}

export function deleteNoticia(id: string): Noticia[] {
  const actualizadas = getAllNoticias().filter((n) => n.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizadas));
  window.dispatchEvent(new CustomEvent(NOTICIAS_UPDATED_EVENT));
  return actualizadas;
}
