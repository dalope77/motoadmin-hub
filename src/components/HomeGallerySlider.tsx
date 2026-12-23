import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Play, Camera, Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface GalleryItem {
  id: string;
  titulo: string;
  categoria: string;
  tipo: "foto" | "video";
  url: string;
  videoUrl?: string;
  descripcion: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "cav-termas",
    titulo: "Campeonato Argentino de Velocidad - Termas de Río Hondo",
    categoria: "Velocidad CAV",
    tipo: "foto",
    url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Acción a fondo en el Circuito Internacional de Termas de Río Hondo con las categorías Superbike y 600cc.",
  },
  {
    id: "mxa-neuquen",
    titulo: "Nacional de Motocross MXA - Gran Premio Las Bardas",
    categoria: "Motocross MX",
    tipo: "video",
    url: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200&auto=format&fit=crop",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    descripcion: "Resumen de saltos y maniobras del fin de semana de MX1 y MX2 en Neuquén.",
  },
  {
    id: "enduro-verano",
    titulo: "Enduro del Verano - La Carrera Más Grande del Mundo",
    categoria: "Enduro",
    tipo: "foto",
    url: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Más de 1.300 pilotos desafiando los médanos de Villa Gesell ante más de 100.000 espectadores.",
  },
  {
    id: "gp3-formacion",
    titulo: "Categoría Escuela GP3 - Semillero de Campeones",
    categoria: "Velocidad / Formación",
    tipo: "video",
    url: "https://images.unsplash.com/photo-1558981420-87aa9dad1c89?q=80&w=1200&auto=format&fit=crop",
    descripcion: "La proyección internacional de los nuevos talentos argentinos del motociclismo.",
  },
  {
    id: "podio-fimla",
    titulo: "Copa Latinoamericana FIM Latin America - Podio Argentino",
    categoria: "FIMLA Internacional",
    tipo: "foto",
    url: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=1200&auto=format&fit=crop",
    descripcion: "Celebración y entrega de premios oficiales con autoridades de CAMOD y FIMLA.",
  },
];

export default function HomeGallerySlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % GALLERY_ITEMS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused]);

  const current = GALLERY_ITEMS[currentIndex];

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % GALLERY_ITEMS.length);
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border-4 border-white bg-slate-900 shadow-xl shadow-sky-900/10"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Contenedor de imagen / slide */}
      <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden">
        {GALLERY_ITEMS.map((item, index) => (
          <div
            key={item.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <img
              src={item.url}
              alt={item.titulo}
              className="h-full w-full object-cover object-center transform transition-transform duration-700 hover:scale-105"
            />
            {/* Gradiente celeste y oscuro para contraste de textos */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
          </div>
        ))}

        {/* Badges superiores */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
          <span className="rounded-full bg-sky-500/90 backdrop-blur-md px-3 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-white shadow">
            {current.categoria}
          </span>
          <span className="rounded-full bg-white/90 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1 shadow">
            {current.tipo === "video" ? (
              <>
                <Play className="h-3 w-3 text-sky-600 fill-sky-600" /> Video
              </>
            ) : (
              <>
                <Camera className="h-3 w-3 text-sky-600" /> Foto Oficial
              </>
            )}
          </span>
        </div>

        {/* Botón de ampliar / ver detalle */}
        <button
          type="button"
          onClick={() => setSelectedItem(current)}
          className="absolute top-4 right-4 z-20 rounded-full bg-black/40 hover:bg-sky-600 text-white p-2 backdrop-blur-md transition-colors"
          title="Ver en pantalla completa"
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        {/* Textos inferiores del slide */}
        <div className="absolute bottom-0 left-0 right-0 z-20 p-5 md:p-6 text-white">
          <h3 className="font-display text-lg md:text-xl font-bold leading-tight drop-shadow-md">
            {current.titulo}
          </h3>
          <p className="mt-1 text-xs md:text-sm text-sky-100/90 line-clamp-2 drop-shadow">
            {current.descripcion}
          </p>
        </div>

        {/* Flechas de navegación */}
        <button
          type="button"
          onClick={prevSlide}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 hover:bg-white text-slate-800 shadow-md transition-transform hover:scale-110"
          aria-label="Anterior"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 hover:bg-white text-slate-800 shadow-md transition-transform hover:scale-110"
          aria-label="Siguiente"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Indicadores / Paginadores */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-t border-slate-800 text-xs">
        <span className="font-display text-[11px] font-semibold tracking-wider text-sky-400 uppercase">
          Galería Oficial de Fotos y Videos
        </span>
        <div className="flex gap-1.5">
          {GALLERY_ITEMS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentIndex(i)}
              className={`h-2 rounded-full transition-all ${
                i === currentIndex ? "w-6 bg-sky-400" : "w-2 bg-slate-600 hover:bg-slate-400"
              }`}
              aria-label={`Ir a foto ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Modal de detalle */}
      <Dialog open={!!selectedItem} onOpenChange={(val) => !val && setSelectedItem(null)}>
        <DialogContent className="sm:max-w-3xl bg-slate-950 border-slate-800 text-white p-6">
          {selectedItem && (
            <div>
              <DialogHeader className="mb-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                    {selectedItem.categoria}
                  </span>
                  <span className="text-xs text-sky-300 font-mono">CAMOD MEDIA</span>
                </div>
                <DialogTitle className="font-display text-xl md:text-2xl font-bold text-white">
                  {selectedItem.titulo}
                </DialogTitle>
              </DialogHeader>
              <div className="rounded-xl overflow-hidden mb-4 border border-slate-800 max-h-[460px]">
                <img
                  src={selectedItem.url}
                  alt={selectedItem.titulo}
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {selectedItem.descripcion}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
