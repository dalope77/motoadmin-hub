export type EspecialidadGaleria = "CAV" | "MXA" | "ENDURO";
export type FormatoFoto = "JPG" | "PNG";

export interface FotoGaleria {
  id: string;
  titulo: string;
  especialidad: EspecialidadGaleria;
  fechaEvento: string; // YYYY-MM-DD
  nombreFecha: string; // Ej: "1° Fecha CAV - Termas de Río Hondo"
  formato: FormatoFoto;
  url: string;
  archivoNombre?: string;
  descripcion?: string;
  createdAt: string;
}

export const GALERIA_UPDATED_EVENT = "camod:galeria-updated";

export const FECHAS_SUGERIDAS_POR_ESPECIALIDAD: Record<
  EspecialidadGaleria,
  { fecha: string; nombre: string }[]
> = {
  CAV: [
    { fecha: "2026-04-05", nombre: "1° Fecha CAV - Termas de Río Hondo" },
    { fecha: "2026-05-24", nombre: "2° Fecha CAV - Toay, La Pampa" },
    { fecha: "2026-06-21", nombre: "3° Fecha CAV - San Nicolás" },
    { fecha: "2026-08-09", nombre: "4° Fecha CAV - Concordia" },
    { fecha: "2026-09-06", nombre: "5° Fecha CAV - Villicum, San Juan" },
  ],
  MXA: [
    { fecha: "2026-04-12", nombre: "1° Fecha MXA - Las Bardas, Neuquén" },
    { fecha: "2026-05-10", nombre: "2° Fecha MXA - Dolores, Buenos Aires" },
    { fecha: "2026-06-07", nombre: "3° Fecha MXA - Gral. Alvear, Mendoza" },
    { fecha: "2026-07-12", nombre: "4° Fecha MXA - San Juan" },
    { fecha: "2026-08-09", nombre: "5° Fecha MXA - Catamarca" },
  ],
  ENDURO: [
    { fecha: "2026-02-22", nombre: "Enduro del Verano - Villa Gesell" },
    { fecha: "2026-03-29", nombre: "1° Fecha Enduro - Santa María, Córdoba" },
    { fecha: "2026-04-26", nombre: "2° Fecha Enduro - Rincón, Neuquén" },
    { fecha: "2026-06-14", nombre: "3° Fecha Enduro - Metán, Salta" },
    { fecha: "2026-07-19", nombre: "4° Fecha Enduro - Aguilares, Tucumán" },
  ],
};

export const INITIAL_FOTOS_GALERIA: FotoGaleria[] = [
  {
    id: "gal-cav-1-a",
    titulo: "Largada Superbike 1000cc en Termas",
    especialidad: "CAV",
    fechaEvento: "2026-04-05",
    nombreFecha: "1° Fecha CAV - Termas de Río Hondo",
    formato: "JPG",
    archivoNombre: "termas_largada_sbk.jpg",
    url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Acción en la recta principal del Autódromo Internacional de Termas de Río Hondo.",
    createdAt: "2026-04-05T18:00:00Z",
  },
  {
    id: "gal-cav-1-b",
    titulo: "Control Técnico y Boxes CAV",
    especialidad: "CAV",
    fechaEvento: "2026-04-05",
    nombreFecha: "1° Fecha CAV - Termas de Río Hondo",
    formato: "PNG",
    archivoNombre: "termas_boxes_tecnica.png",
    url: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Preparación de motos en parque cerrado antes de la clasificación oficial.",
    createdAt: "2026-04-05T19:00:00Z",
  },
  {
    id: "gal-cav-2-a",
    titulo: "Curva 1 en Toay — Categoría 600cc",
    especialidad: "CAV",
    fechaEvento: "2026-05-24",
    nombreFecha: "2° Fecha CAV - Toay, La Pampa",
    formato: "JPG",
    archivoNombre: "toay_600cc_curva1.jpg",
    url: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Duelo de punta en la segunda fecha nacional de velocidad.",
    createdAt: "2026-05-24T17:30:00Z",
  },
  {
    id: "gal-mxa-1-a",
    titulo: "Salto triple en Las Bardas — MX1",
    especialidad: "MXA",
    fechaEvento: "2026-04-12",
    nombreFecha: "1° Fecha MXA - Las Bardas, Neuquén",
    formato: "JPG",
    archivoNombre: "las_bardas_mx1.jpg",
    url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Primera manga de MX1 en el clásico trazado patagónico de Neuquén.",
    createdAt: "2026-04-12T16:00:00Z",
  },
  {
    id: "gal-mxa-1-b",
    titulo: "Partidor Oficial MX2 y WMX",
    especialidad: "MXA",
    fechaEvento: "2026-04-12",
    nombreFecha: "1° Fecha MXA - Las Bardas, Neuquén",
    formato: "PNG",
    archivoNombre: "las_bardas_partidor.png",
    url: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Salida limpia en la apertura del Campeonato Argentino de Motocross.",
    createdAt: "2026-04-12T17:00:00Z",
  },
  {
    id: "gal-mxa-2-a",
    titulo: "Manga Nocturna / Tarde en Dolores",
    especialidad: "MXA",
    fechaEvento: "2026-05-10",
    nombreFecha: "2° Fecha MXA - Dolores, Buenos Aires",
    formato: "JPG",
    archivoNombre: "dolores_mxa_manga.jpg",
    url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Gran convocatoria del público bonaerense en la 2° fecha de MXA.",
    createdAt: "2026-05-10T18:10:00Z",
  },
  {
    id: "gal-enduro-1-a",
    titulo: "Médanos de Villa Gesell — Largada EDV",
    especialidad: "ENDURO",
    fechaEvento: "2026-02-22",
    nombreFecha: "Enduro del Verano - Villa Gesell",
    formato: "JPG",
    archivoNombre: "edv_medanos_largada.jpg",
    url: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Más de 1.300 motos en la arena de Villa Gesell.",
    createdAt: "2026-02-22T15:00:00Z",
  },
  {
    id: "gal-enduro-2-a",
    titulo: "Especial Cronometrado en Santa María",
    especialidad: "ENDURO",
    fechaEvento: "2026-03-29",
    nombreFecha: "1° Fecha Enduro - Santa María, Córdoba",
    formato: "PNG",
    archivoNombre: "santa_maria_enduro_test.png",
    url: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Pasada por sector de piedras en la 1° fecha del Argentino de Enduro.",
    createdAt: "2026-03-29T16:30:00Z",
  },
];

// =========================================================================
// Persistencia en IndexedDB (soporta JPG y PNG grandes sin límite de 5MB)
// con respaldo en memoria si IndexedDB no está disponible.
// =========================================================================
const DB_NAME = "camod_galeria_db";
const STORE_NAME = "fotos_subidas";
const DB_VERSION = 1;
let memoryFallback: FotoGaleria[] = [];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no disponible"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getUploadedFotos(): Promise<FotoGaleria[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as FotoGaleria[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return memoryFallback;
  }
}

export async function getAllFotosGaleria(): Promise<FotoGaleria[]> {
  const uploaded = await getUploadedFotos();
  return [...uploaded, ...INITIAL_FOTOS_GALERIA].sort((a, b) =>
    b.fechaEvento.localeCompare(a.fechaEvento) ||
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function addFotosGaleria(nuevas: FotoGaleria[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const foto of nuevas) {
        store.put(foto);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryFallback = [...nuevas, ...memoryFallback];
  }
  window.dispatchEvent(new CustomEvent(GALERIA_UPDATED_EVENT));
}

export async function deleteUploadedFoto(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryFallback = memoryFallback.filter((f) => f.id !== id);
  }
  window.dispatchEvent(new CustomEvent(GALERIA_UPDATED_EVENT));
}

export function detectFormatoImagen(file: File): FormatoFoto | null {
  const name = file.name.toLowerCase();
  if (file.type === "image/jpeg" || name.endsWith(".jpg") || name.endsWith(".jpeg")) {
    return "JPG";
  }
  if (file.type === "image/png" || name.endsWith(".png")) {
    return "PNG";
  }
  return null;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
