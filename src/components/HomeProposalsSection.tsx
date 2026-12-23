import { Link } from "react-router-dom";
import { Trophy, Newspaper, Camera, Landmark, Award, ArrowRight } from "lucide-react";

export interface Propuesta {
  id: "eventos" | "noticias" | "galerias" | "federaciones" | "promotores";
  titulo: string;
  subtitulo: string;
  descripcion: string;
  icono: any;
  colorGradiente: string;
  route: string;
}

export const PROPUESTAS: Propuesta[] = [
  {
    id: "eventos",
    titulo: "EVENTOS ESPECIALES",
    subtitulo: "Grandes Premios y Copas Internacionales",
    descripcion:
      "Listado de todas las carreras mundiales, copas continentales FIMLA y competencias internacionales en Argentina con fecha y locación.",
    icono: Trophy,
    colorGradiente: "from-amber-500/15 via-white to-sky-50",
    route: "/eventos-especiales",
  },
  {
    id: "noticias",
    titulo: "NOTICIAS",
    subtitulo: "Archivo Histórico y Novedades",
    descripcion:
      "Todas las novedades de CAMOD y el almacenamiento histórico completo de las noticias reemplazadas en la página principal.",
    icono: Newspaper,
    colorGradiente: "from-sky-500/15 via-white to-sky-50",
    route: "/noticias",
  },
  {
    id: "galerias",
    titulo: "GALERIAS",
    subtitulo: "Fotos JPG y PNG por Fecha",
    descripcion:
      "Banco fotográfico oficial en formatos JPG y PNG organizado por fecha y especialidad (CAV, MXA y ENDURO).",
    icono: Camera,
    colorGradiente: "from-indigo-500/15 via-white to-sky-50",
    route: "/galerias",
  },
  {
    id: "federaciones",
    titulo: "FEDERACIONES",
    subtitulo: "Entidades Provinciales Afiliadas",
    descripcion:
      "Emblemas, contactos oficiales y redes sociales de cada federación provincial y regional perteneciente a CAMOD.",
    icono: Landmark,
    colorGradiente: "from-blue-600/15 via-white to-sky-50",
    route: "/federaciones",
  },
  {
    id: "promotores",
    titulo: "PROMOTORES",
    subtitulo: "GP3 · MXARG · CONAE",
    descripcion:
      "Acceso directo a las páginas web y redes sociales oficiales de los promotores habilitados: GP3, MXARG y CONAE.",
    icono: Award,
    colorGradiente: "from-cyan-500/15 via-white to-sky-50",
    route: "/promotores",
  },
];

export default function HomeProposalsSection() {
  return (
    <section className="py-16 bg-white border-t border-sky-100">
      <div className="container">
        {/* Encabezado */}
        <div className="mb-12 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-4 py-1 text-xs font-display font-bold uppercase tracking-widest text-sky-800 mb-3">
            Plataforma Institucional y Deportiva
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Propuestas y Canales de Acceso CAMOD
          </h2>
          <p className="mt-2 text-sm md:text-base text-slate-600">
            Conocé las áreas de desarrollo, federaciones asociadas, promotores y eventos que impulsan el motociclismo argentino.
          </p>
        </div>

        {/* 5 Opciones de Acceso */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {PROPUESTAS.map((p) => {
            const Icon = p.icono;
            return (
              <Link key={p.id} to={p.route} className="block">
                <div
                  className={`group cursor-pointer rounded-2xl border-2 border-sky-100 bg-gradient-to-b ${p.colorGradiente} p-5 shadow-sm hover:shadow-xl hover:border-sky-400 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between h-full`}
                >
                  <div>
                    {/* Icono */}
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm border border-sky-100 group-hover:scale-110 group-hover:bg-sky-600 group-hover:text-white transition-all duration-300">
                      <Icon className="h-6 w-6" />
                    </div>

                    {/* Título de la propuesta */}
                    <h3 className="font-display text-base font-bold text-slate-900 tracking-wide group-hover:text-sky-700 transition-colors">
                      {p.titulo}
                    </h3>

                    <p className="mt-1 text-xs font-semibold text-sky-700">
                      {p.subtitulo}
                    </p>

                    <p className="mt-2.5 text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {p.descripcion}
                    </p>
                  </div>

                  {/* Botón ver más */}
                  <div className="mt-5 pt-3 border-t border-sky-100 flex items-center justify-between text-xs font-display font-semibold text-sky-700 group-hover:text-sky-900">
                    <span>Acceder</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
