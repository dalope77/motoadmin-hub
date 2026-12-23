import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Award,
  ChevronLeft,
  Globe,
  ExternalLink,
  Calendar,
  FileText,
} from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";

function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function YoutubeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3v6Z" />
    </svg>
  );
}

interface Promotor {
  id: string;
  nombre: string;
  subtitulo: string;
  disciplina: string;
  logo: string;
  logoBg: string;
  descripcion: string;
  webUrl: string;
  webLabel: string;
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  catLink: string;
}

const PROMOTORES: Promotor[] = [
  {
    id: "gp3",
    nombre: "GP3 Sports",
    subtitulo: "Promotora Oficial de Velocidad en Pista (CAV)",
    disciplina: "Velocidad · CAV / Formación",
    logo: "/logos/gp3.jpeg",
    logoBg: "bg-slate-950",
    descripcion:
      "Organización, logística comercial, inscripciones y desarrollo deportivo de las categorías de velocidad nacional y divisiones escuela en los principales autódromos del país.",
    webUrl: "https://panel.gp3sports.lat/inscripcion.html",
    webLabel: "Sitio Web GP3",
    instagramUrl: "https://www.instagram.com/",
    facebookUrl: "https://www.facebook.com/",
    youtubeUrl: "https://www.youtube.com/",
    catLink: "CAV",
  },
  {
    id: "mxarg",
    nombre: "MXARG",
    subtitulo: "Campeonato Argentino de Motocross",
    disciplina: "Motocross · MXA",
    logo: "/logos/mxarg-blanco.png",
    logoBg: "bg-slate-900",
    descripcion:
      "Promotora oficial del Campeonato Argentino de Motocross (MX1, MX2, MX3, WMX y Minicross). Montaje de circuitos, cronometraje oficial y transmisión audiovisual federal.",
    webUrl: "https://camod.com.ar",
    webLabel: "Portal Oficial MXARG",
    instagramUrl: "https://www.instagram.com/mxargentino_ok/?hl=es",
    facebookUrl: "https://www.facebook.com/",
    youtubeUrl: "https://www.youtube.com/",
    catLink: "MXA",
  },
  {
    id: "conae",
    nombre: "CONAE",
    subtitulo: "Comisión Nacional de Enduro",
    disciplina: "Enduro Nacional · FIM / Cross Country",
    logo: "/logos/conae.svg",
    logoBg: "bg-emerald-950",
    descripcion:
      "Comisión promotora y fiscalizadora del Campeonato Argentino de Enduro en todas sus modalidades (FIM, Cross Country y fechas especiales en montaña y arena).",
    webUrl: "https://camod.com.ar",
    webLabel: "Sitio Web CONAE / CAMOD",
    instagramUrl: "https://www.instagram.com/",
    facebookUrl: "https://www.facebook.com/",
    youtubeUrl: "https://www.youtube.com/",
    catLink: "ENDURO",
  },
];

export default function Promotores() {
  return (
    <Layout>
      <div
        className="min-h-screen"
        style={{
          background:
            "linear-gradient(to right, #bae6fd 0%, #e0f2fe 30%, #f8fafc 100%)",
        }}
      >
        {/* Encabezado */}
        <div className="border-b border-sky-200 bg-white/75 backdrop-blur">
          <div className="container py-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sky-700 hover:text-sky-900 font-display text-xs mb-3 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" /> Volver al inicio
            </Link>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-cyan-100 border border-cyan-300 px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-cyan-900 mb-2">
                  <Award className="h-3.5 w-3.5" /> Organizadores Oficiales
                </div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight uppercase">
                  Promotores Oficiales CAMOD
                </h1>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                  Accedé directamente a los sitios web y redes sociales oficiales de los promotores habilitados: <strong>GP3</strong>, <strong>MXARG</strong> y <strong>CONAE</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tarjetas de Promotores */}
        <div className="container py-10">
          <div className="grid gap-8 md:grid-cols-3">
            {PROMOTORES.map((promo, idx) => (
              <motion.div
                key={promo.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="bg-white/95 rounded-2xl border-2 border-sky-100 shadow-sm hover:shadow-xl hover:border-sky-300 transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Caja destacada del Logo */}
                  <div
                    className={`h-48 ${promo.logoBg} flex items-center justify-center p-6 border-b border-sky-100`}
                  >
                    <img
                      src={promo.logo}
                      alt={`Logo ${promo.nombre}`}
                      className="max-h-32 w-auto object-contain rounded-lg"
                    />
                  </div>

                  {/* Información */}
                  <div className="p-6">
                    <span className="inline-block rounded-full bg-sky-100 text-sky-800 px-3 py-0.5 text-[10px] font-bold font-display uppercase tracking-wider mb-2">
                      {promo.disciplina}
                    </span>
                    <h2 className="font-display text-2xl font-extrabold text-slate-900">
                      {promo.nombre}
                    </h2>
                    <p className="text-xs font-semibold text-sky-700 mt-0.5">
                      {promo.subtitulo}
                    </p>
                    <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                      {promo.descripcion}
                    </p>
                  </div>
                </div>

                {/* Accesos Web y Redes Sociales */}
                <div className="p-6 pt-0 space-y-3">
                  <Button
                    asChild
                    className="w-full bg-sky-600 hover:bg-sky-700 text-white font-display tracking-wider text-xs"
                  >
                    <a
                      href={promo.webUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Globe className="mr-2 h-4 w-4" />
                      {promo.webLabel}
                      <ExternalLink className="ml-2 h-3.5 w-3.5" />
                    </a>
                  </Button>

                  <div className="grid grid-cols-3 gap-2">
                    {promo.instagramUrl && (
                      <a
                        href={promo.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 py-2 text-xs font-semibold text-pink-700 transition-colors"
                      >
                        <InstagramIcon className="h-3.5 w-3.5" />
                        <span>IG</span>
                      </a>
                    )}
                    {promo.facebookUrl && (
                      <a
                        href={promo.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 py-2 text-xs font-semibold text-blue-700 transition-colors"
                      >
                        <FacebookIcon className="h-3.5 w-3.5" />
                        <span>FB</span>
                      </a>
                    )}
                    {promo.youtubeUrl && (
                      <a
                        href={promo.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 py-2 text-xs font-semibold text-red-700 transition-colors"
                      >
                        <YoutubeIcon className="h-3.5 w-3.5" />
                        <span>YT</span>
                      </a>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <Link
                      to={`/calendario?cat=${promo.catLink}`}
                      className="inline-flex items-center gap-1 font-display font-semibold text-sky-700 hover:underline"
                    >
                      <Calendar className="h-3 w-3" /> Calendario {promo.catLink}
                    </Link>
                    <Link
                      to={`/reglamentos?cat=${promo.catLink}`}
                      className="inline-flex items-center gap-1 font-display font-semibold text-slate-600 hover:text-sky-700 hover:underline"
                    >
                      <FileText className="h-3 w-3" /> Reglamentos
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
