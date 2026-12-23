import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Trophy,
  MapPin,
  Calendar,
  ChevronLeft,
  Download,
  Globe,
  Star,
  Filter,
} from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */
type Tipo = "Carreras en Argentina" | "Carreras en Latinoamérica" | "Copas Especiales";
type Especialidad = "Speedway" | "Motocross" | "Velocidad" | "Flat Track" | "Rally Raid";

interface Evento {
  id: number;
  nombre: string;
  tipo: Tipo;
  especialidad: Especialidad;
  fecha: string;
  fechaFin?: string;
  locacion: string;
  circuito: string;
  organizador: string;
  descripcion: string;
  destacado?: boolean;
}

/* ------------------------------------------------------------------ */
/* Datos Oficiales FIM – FIMLA – CAMoD 2027                            */
/* ------------------------------------------------------------------ */
const EVENTOS: Evento[] = [
  /* ———— CARRERAS EN ARGENTINA (2027) ———— */
  {
    id: 1,
    nombre: "SPEEDWAY Internacional 2027",
    tipo: "Carreras en Argentina",
    especialidad: "Speedway",
    fecha: "03/01/2027",
    fechaFin: "17/01/2027 (3, 9, 13 y 17 de Enero)",
    locacion: "Bahía Blanca, Buenos Aires",
    circuito: "Bahía Blanca (Buenos Aires)",
    organizador: "FIM / FIMLA / CAMoD",
    descripcion:
      "Temporada internacional de Speedway con 4 fechas oficiales: 3, 9, 13 y 17 de enero de 2027 en Bahía Blanca.",
    destacado: false,
  },
  {
    id: 2,
    nombre: "MXGP Argentina 2027",
    tipo: "Carreras en Argentina",
    especialidad: "Motocross",
    fecha: "12/03/2027",
    fechaFin: "14/03/2027",
    locacion: "San Carlos de Bariloche, Río Negro",
    circuito: "San Carlos de Bariloche (Río Negro)",
    organizador: "FIM / Infront Moto Racing / CAMoD",
    descripcion:
      "Fecha oficial del Campeonato Mundial de Motocross (MXGP) en Argentina los días 12, 13 y 14 de marzo de 2027.",
    destacado: true,
  },
  {
    id: 3,
    nombre: "MotoGP Argentina 2027",
    tipo: "Carreras en Argentina",
    especialidad: "Velocidad",
    fecha: "09/04/2027",
    fechaFin: "11/04/2027",
    locacion: "Ciudad Autónoma de Buenos Aires",
    circuito: "Ciudad Autónoma de Buenos Aires",
    organizador: "FIM / Dorna / CAMoD",
    descripcion:
      "Gran Premio de la República Argentina de MotoGP 2027 los días 9, 10 y 11 de abril en la Ciudad Autónoma de Buenos Aires.",
    destacado: true,
  },
  {
    id: 4,
    nombre: "FLAT TRACK Internacional 2027",
    tipo: "Carreras en Argentina",
    especialidad: "Flat Track",
    fecha: "06/11/2027",
    locacion: "Totoras, Santa Fe",
    circuito: "Totoras (Santa Fe)",
    organizador: "FIM / FIMLA / CAMoD",
    descripcion:
      "Competencia oficial de Flat Track programada para el 6 de noviembre de 2027 en Totoras, provincia de Santa Fe.",
    destacado: false,
  },

  /* ———— CARRERAS EN LATINOAMÉRICA (2027) ———— */
  {
    id: 5,
    nombre: "MotoGP Brasil 2027",
    tipo: "Carreras en Latinoamérica",
    especialidad: "Velocidad",
    fecha: "02/04/2027",
    fechaFin: "04/04/2027",
    locacion: "Goiânia, Brasil",
    circuito: "Goiânia (Brasil)",
    organizador: "FIM / FIMLA",
    descripcion:
      "Fecha latinoamericana del Campeonato Mundial de MotoGP 2027 los días 2, 3 y 4 de abril en Goiânia, Brasil.",
    destacado: true,
  },

  /* ———— COPAS ESPECIALES (2027) ———— */
  {
    id: 6,
    nombre: "DAKAR 2027",
    tipo: "Copas Especiales",
    especialidad: "Rally Raid",
    fecha: "09/01/2027",
    fechaFin: "23/01/2027",
    locacion: "Portugal y Marruecos",
    circuito: "Portimão (Portugal) – Bouarfa – Zagora – Agadir – Smara – Marrakech (Marruecos)",
    organizador: "FIM / ASO",
    descripcion:
      "Rally Dakar 2027 del 9 al 23 de enero con recorrido entre Portimão (Portugal) y Bouarfa, Zagora, Agadir, Smara y Marrakech (Marruecos).",
    destacado: true,
  },
  {
    id: 7,
    nombre: "MONSTER ENERGY FIM MXoN 2027",
    tipo: "Copas Especiales",
    especialidad: "Motocross",
    fecha: "08/10/2027",
    fechaFin: "10/10/2027",
    locacion: "Pärnu, Estonia",
    circuito: "Pärnu (Estonia)",
    organizador: "FIM",
    descripcion:
      "Monster Energy FIM Motocross of Nations 2027 los días 8, 9 y 10 de octubre en Pärnu, Estonia.",
    destacado: true,
  },
];

/* ------------------------------------------------------------------ */
/* Colores por tipo                                                    */
/* ------------------------------------------------------------------ */
const colorPorTipo: Record<Tipo, { badge: string; border: string; header: string }> = {
  "Carreras en Argentina": {
    badge: "bg-sky-100 text-sky-800 border-sky-300",
    border: "border-l-sky-500",
    header: "text-sky-700",
  },
  "Carreras en Latinoamérica": {
    badge: "bg-green-100 text-green-800 border-green-300",
    border: "border-l-green-500",
    header: "text-green-700",
  },
  "Copas Especiales": {
    badge: "bg-amber-100 text-amber-800 border-amber-300",
    border: "border-l-amber-500",
    header: "text-amber-700",
  },
};

const TIPOS: (Tipo | "Todos")[] = ["Todos", "Carreras en Argentina", "Carreras en Latinoamérica", "Copas Especiales"];
const ESPECIALIDADES: (Especialidad | "Todos")[] = ["Todos", "Speedway", "Motocross", "Velocidad", "Flat Track", "Rally Raid"];

/* ------------------------------------------------------------------ */
/* Componente de tarjeta de evento                                     */
/* ------------------------------------------------------------------ */
function EventoCard({ evento, idx }: { evento: Evento; idx: number }) {
  const colores = colorPorTipo[evento.tipo];
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: idx * 0.05 }}
      className={`relative bg-white rounded-2xl border border-slate-100 border-l-4 ${colores.border} shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all p-5 flex flex-col gap-3`}
    >
      {/* Destacado */}
      {evento.destacado && (
        <div className="absolute top-4 right-4 flex items-center gap-1 text-amber-500">
          <Star className="h-3.5 w-3.5 fill-amber-400" />
          <span className="text-[10px] font-bold font-display uppercase tracking-wide">Destacado</span>
        </div>
      )}

      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        <span className={`inline-flex items-center gap-1 text-[10px] font-bold font-display uppercase tracking-wide px-2 py-0.5 rounded-full border ${colores.badge}`}>
          <Globe className="h-2.5 w-2.5" />
          {evento.tipo}
        </span>
        <span className="inline-flex items-center text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
          {evento.especialidad}
        </span>
      </div>

      {/* Nombre */}
      <h3 className="font-display text-base font-bold text-slate-900 leading-tight pr-16">
        {evento.nombre}
      </h3>

      {/* Fecha y Locación */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-sky-500 shrink-0" />
          <span className="font-semibold text-slate-700">
            {evento.fecha}{evento.fechaFin ? ` al ${evento.fechaFin}` : ""}
          </span>
        </div>
        <span className="hidden sm:block text-slate-300">·</span>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-sky-500 shrink-0" />
          <span>
            <strong className="text-slate-800">{evento.locacion}</strong>
            {" — "}
            <span className="text-slate-500">{evento.circuito}</span>
          </span>
        </div>
      </div>

      {/* Descripción */}
      <p className="text-xs text-slate-600 leading-relaxed">{evento.descripcion}</p>

      {/* Organizador */}
      <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
        <span className="font-semibold text-slate-500">Organizador:</span> {evento.organizador}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Página principal                                                    */
/* ------------------------------------------------------------------ */
export default function EventosEspeciales() {
  const [filtroTipo, setFiltroTipo] = useState<Tipo | "Todos">("Todos");
  const [filtroEsp, setFiltroEsp] = useState<Especialidad | "Todos">("Todos");

  const eventosFiltrados = EVENTOS.filter((e) => {
    const okTipo = filtroTipo === "Todos" || e.tipo === filtroTipo;
    const okEsp = filtroEsp === "Todos" || e.especialidad === filtroEsp;
    return okTipo && okEsp;
  });

  /* Separar destacados al principio */
  const destacados = eventosFiltrados.filter((e) => e.destacado);
  const resto = eventosFiltrados.filter((e) => !e.destacado);

  return (
    <Layout>
      <div
        className="min-h-screen"
        style={{ background: "linear-gradient(to right, #bae6fd 0%, #e0f2fe 30%, #f8fafc 100%)" }}
      >
        {/* ——— ENCABEZADO ——— */}
        <div className="border-b border-sky-200 bg-white/70 backdrop-blur sticky top-16 z-10">
          <div className="container py-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sky-700 hover:text-sky-900 font-display text-xs mb-3 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" /> Volver al inicio
            </Link>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-amber-800 mb-2">
                  <Trophy className="h-3.5 w-3.5" /> Calendario Oficial 2027
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight uppercase">
                  Eventos Especiales FIM – FIMLA – CAMoD 2027
                </h1>
                <p className="mt-1 text-sm text-slate-500 max-w-2xl">
                  Calendario oficial 2027 de carreras en Argentina, Latinoamérica y Copas Especiales FIM – FIMLA. * Este calendario queda sujeto a modificación.
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="font-display text-xs shrink-0 bg-white">
                <a
                  href="/calendarios/calendario-eventos-fim-fimla-2027.docx"
                  download="CALENDARIO-eventos-FIM-FIMLA-2027.docx"
                >
                  <Download className="mr-1.5 h-4 w-4" /> Descargar Calendario 2027 (DOCX)
                </a>
              </Button>
              <div className="text-right">
                <div className="font-display text-3xl font-extrabold text-sky-700">{EVENTOS.length}</div>
                <div className="text-xs text-slate-500">eventos en Argentina</div>
              </div>
            </div>
          </div>
        </div>

        <div className="container py-8">

          {/* ——— FILTROS ——— */}
          <div className="mb-8 bg-white/80 backdrop-blur rounded-2xl border border-sky-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="h-4 w-4 text-sky-600" />
              <span className="font-display text-xs font-bold uppercase tracking-widest text-slate-600">Filtrar por</span>
            </div>
            <div className="flex flex-col gap-4">
              {/* Tipo */}
              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-2 uppercase tracking-wide">Tipo de evento</p>
                <div className="flex flex-wrap gap-2">
                  {TIPOS.map((t) => (
                    <button
                      key={t}
                      onClick={() => setFiltroTipo(t)}
                      className={`px-3 py-1.5 rounded-full font-display text-xs font-semibold border transition-all ${
                        filtroTipo === t
                          ? "bg-sky-600 text-white border-sky-600 shadow"
                          : "bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-700"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {/* Especialidad */}
              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-2 uppercase tracking-wide">Especialidad</p>
                <div className="flex flex-wrap gap-2">
                  {ESPECIALIDADES.map((e) => (
                    <button
                      key={e}
                      onClick={() => setFiltroEsp(e)}
                      className={`px-3 py-1.5 rounded-full font-display text-xs font-semibold border transition-all ${
                        filtroEsp === e
                          ? "bg-slate-800 text-white border-slate-800 shadow"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:text-slate-800"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ——— LEYENDA DE TIPOS ——— */}
          <div className="flex flex-wrap gap-3 mb-6">
            {(["Mundial", "Copa Continental", "Copa Internacional", "Evento Nacional"] as Tipo[]).map((t) => (
              <div key={t} className={`inline-flex items-center gap-1.5 text-[10px] font-bold font-display uppercase tracking-wide px-2.5 py-1 rounded-full border ${colorPorTipo[t].badge}`}>
                <Globe className="h-2.5 w-2.5" /> {t}
              </div>
            ))}
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold font-display uppercase tracking-wide px-2.5 py-1 rounded-full border bg-amber-50 border-amber-200 text-amber-700">
              <Star className="h-2.5 w-2.5 fill-amber-400" /> Destacado
            </div>
          </div>

          {eventosFiltrados.length === 0 ? (
            <div className="text-center py-16 text-slate-400 font-display">
              No hay eventos con los filtros seleccionados.
            </div>
          ) : (
            <>
              {/* ——— DESTACADOS ——— */}
              {destacados.length > 0 && (
                <div className="mb-8">
                  <h2 className="font-display text-sm font-bold uppercase tracking-widest text-amber-700 mb-4 flex items-center gap-2">
                    <Star className="h-4 w-4 fill-amber-400" /> Eventos Destacados del Año
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {destacados.map((e, i) => (
                      <EventoCard key={e.id} evento={e} idx={i} />
                    ))}
                  </div>
                </div>
              )}

              {/* ——— RESTO ——— */}
              {resto.length > 0 && (
                <div>
                  <h2 className="font-display text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">
                    Calendario Completo {filtroTipo !== "Todos" ? `— ${filtroTipo}` : ""}
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {resto.map((e, i) => (
                      <EventoCard key={e.id} evento={e} idx={i} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ——— PIE ——— */}
          <div className="mt-12 text-center text-xs text-slate-400 border-t border-sky-100 pt-6">
            <p>Los eventos y fechas son orientativos y sujetos a confirmación oficial por los organismos organizadores.</p>
            <p className="mt-1">Para más información: <strong className="text-sky-700">info@camod.com.ar</strong></p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
