import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar, ArrowRight, Newspaper, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Noticia,
  getHomeNoticias,
  NOTICIAS_UPDATED_EVENT,
} from "@/lib/noticias-store";

export type { Noticia };

export default function HomeNewsSection() {
  const [noticias, setNoticias] = useState<Noticia[]>(() => getHomeNoticias());
  const [selectedNoticia, setSelectedNoticia] = useState<Noticia | null>(null);

  useEffect(() => {
    const syncNoticias = () => setNoticias(getHomeNoticias());
    window.addEventListener(NOTICIAS_UPDATED_EVENT, syncNoticias);
    window.addEventListener("storage", syncNoticias);
    return () => {
      window.removeEventListener(NOTICIAS_UPDATED_EVENT, syncNoticias);
      window.removeEventListener("storage", syncNoticias);
    };
  }, []);

  return (
    <section className="py-14 bg-gradient-to-b from-white to-sky-50/50">
      <div className="container">
        {/* Cabecera de la sección */}
        <div className="mb-10 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-100/70 px-3.5 py-1 text-xs font-display font-bold uppercase tracking-widest text-sky-800 mb-2.5">
            <Newspaper className="h-3.5 w-3.5" />
            Actualidad y Comunicados Oficiales
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Noticias Recientes
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Las últimas novedades del deporte motor en Argentina, campeonatos nacionales y resoluciones de CAMOD.
          </p>
        </div>

        {/* Grilla de 4 Noticias */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {noticias.map((noticia) => (
            <div
              key={noticia.id}
              onClick={() => setSelectedNoticia(noticia)}
              className="group cursor-pointer flex flex-col justify-between overflow-hidden rounded-xl border border-sky-200/80 bg-white shadow-sm hover:shadow-lg hover:border-sky-400 hover:-translate-y-1 transition-all duration-300"
            >
              <div>
                {/* Imagen de la noticia */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={noticia.imagen}
                    alt={noticia.titulo}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <span className="rounded-full bg-sky-600/90 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                      {noticia.categoria}
                    </span>
                  </div>
                </div>

                {/* Contenido de la tarjeta */}
                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-2">
                    <Calendar className="h-3 w-3 text-sky-600" />
                    <span>{noticia.fecha}</span>
                  </div>

                  <h3 className="font-display text-base font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors line-clamp-2">
                    {noticia.titulo}
                  </h3>

                  <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {noticia.resumen}
                  </p>
                </div>
              </div>

              {/* Botón inferior */}
              <div className="p-4 pt-0">
                <span className="inline-flex items-center gap-1 text-xs font-display font-semibold text-sky-700 group-hover:text-sky-900 group-hover:translate-x-1 transition-transform">
                  Leer noticia completa <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Acceso al archivo histórico de novedades reemplazadas */}
        <div className="mt-8 text-center">
          <Button
            asChild
            variant="outline"
            className="border-sky-300 text-sky-800 hover:bg-sky-50 font-display text-xs tracking-wider"
          >
            <Link to="/noticias">
              <Archive className="mr-2 h-4 w-4 text-sky-600" />
              Ver archivo completo de noticias y novedades anteriores
              <ArrowRight className="ml-2 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Modal de lectura completa de noticia */}
      <Dialog open={!!selectedNoticia} onOpenChange={(val) => !val && setSelectedNoticia(null)}>
        <DialogContent className="sm:max-w-2xl bg-white border-sky-200 text-slate-900 p-6 md:p-8">
          {selectedNoticia && (
            <div>
              <DialogHeader className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="rounded-full bg-sky-100 text-sky-800 px-3 py-0.5 text-xs font-bold uppercase tracking-wider">
                    {selectedNoticia.categoria}
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {selectedNoticia.fecha}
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

              <div className="text-sm text-slate-700 leading-relaxed space-y-3 font-sans">
                <p className="font-semibold text-slate-900 text-base">
                  {selectedNoticia.resumen}
                </p>
                <p>{selectedNoticia.contenido}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-center">
                <Link
                  to="/noticias"
                  className="text-xs font-display font-semibold text-sky-700 hover:underline"
                >
                  Ir al Archivo de Noticias →
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedNoticia(null)}
                  className="font-display text-xs"
                >
                  Cerrar Noticia
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
