import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FileText, Calendar, CreditCard, MessageSquare, Camera, Send, Loader2 } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const features = [
  {
    icon: FileText,
    title: "Reglamentos",
    desc: "Consultá normativas y reglamentos vigentes del motociclismo deportivo argentino.",
    path: "/reglamentos",
  },
  {
    icon: Calendar,
    title: "Calendario & Inscripciones",
    desc: "Fechas de carreras con inscripción online habilitada por evento.",
    path: "/calendario",
  },
  {
    icon: CreditCard,
    title: "Licencia Anual",
    desc: "Tramitá tu licencia de piloto, seleccioná tu número y seguí el estado del trámite.",
    path: "/licencias",
  },
  {
    icon: MessageSquare,
    title: "Consultas IA",
    desc: "Preguntá sobre reglamentos y normativas. Respuestas inteligentes basadas en documentos oficiales.",
    path: "/",
  },
  {
    icon: Camera,
    title: "Alta en Pista",
    desc: "El día de carrera, dá de alta nuevos corredores con foto de documentación y validación automática.",
    path: "/",
  },
  {
    icon: Send,
    title: "Notificaciones Telegram",
    desc: "Seguimiento de trámites, constancias y notificaciones directamente en tu Telegram.",
    path: "/",
  },
];

const Index = () => {
  const [upcomingRaces, setUpcomingRaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRaces = async () => {
      const { data } = await supabase
        .from("carreras")
        .select("*")
        .gte("fecha", new Date().toISOString())
        .order("fecha", { ascending: true })
        .limit(3);
      if (data) setUpcomingRaces(data);
      setLoading(false);
    };
    fetchRaces();
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getUTCDate();
    const month = date.toLocaleDateString("es-AR", { month: "short", timeZone: "UTC" }).toUpperCase().replace(".", "");
    return { day, month };
  };

  return (
    <Layout>
      {/* Hero */}
      <section className="relative flex min-h-[80vh] items-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(0_85%_50%/0.15),transparent_60%)]" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <div className="container relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-3xl"
          >
            <div className="mb-4 inline-block rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 font-display text-xs tracking-widest text-primary">
              CONFEDERACIÓN ARGENTINA DE MOTOCICLISMO DEPORTIVO
            </div>
            <h1 className="mb-6 font-display text-5xl font-bold leading-tight text-foreground md:text-7xl">
              La gestión del <span className="text-primary">motociclismo</span> argentino
            </h1>
            <p className="mb-8 max-w-xl text-lg text-muted-foreground">
              Plataforma integral para reglamentos, licencias, inscripciones a carreras y seguimiento de trámites del motociclismo deportivo.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button asChild size="lg" className="font-display tracking-wider">
                <Link to="/licencias">Tramitar Licencia</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="font-display tracking-wider">
                <Link to="/calendario">Ver Calendario</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border py-20">
        <div className="container">
          <h2 className="mb-12 text-center font-display text-3xl font-bold text-foreground md:text-4xl">
            Todo en un solo lugar
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              >
                <Link
                  to={f.path}
                  className="group flex h-full flex-col rounded-lg border border-border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-[0_4px_30px_-5px_hsl(0_85%_50%/0.15)]"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <f.icon size={24} />
                  </div>
                  <h3 className="mb-2 font-display text-lg font-semibold text-foreground">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Próximas carreras */}
      <section className="border-t border-border bg-card py-20">
        <div className="container">
          <h2 className="mb-12 text-center font-display text-3xl font-bold text-foreground md:text-4xl">
            Próximas Fechas
          </h2>
          <div className="mx-auto max-w-2xl space-y-4">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : upcomingRaces.length > 0 ? (
              upcomingRaces.map((race, i) => {
                const { day, month } = formatDate(race.fecha);
                return (
                  <motion.div
                    key={race.id}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-center gap-6 rounded-lg border border-border bg-background p-5 transition-colors hover:border-primary/30"
                  >
                    <div className="flex flex-col items-center min-w-[60px]">
                      <span className="font-display text-2xl font-bold text-primary">{day}</span>
                      <span className="font-display text-xs tracking-wider text-muted-foreground">{month}</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-display text-sm font-semibold text-foreground">{race.nombre}</div>
                      <div className="text-xs text-muted-foreground">{race.lugar} · {race.categorias.join(", ")}</div>
                    </div>
                    <Button variant="outline" size="sm" className="font-display text-xs tracking-wider" asChild>
                      <Link to="/calendario">
                        {race.inscripcion_abierta ? "Inscribirse" : "Ver info"}
                      </Link>
                    </Button>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                No hay fechas programadas próximamente.
              </div>
            )}
          </div>
          <div className="mt-8 text-center">
            <Button variant="ghost" asChild className="font-display tracking-wider text-primary">
              <Link to="/calendario">Ver calendario completo →</Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
};


export default Index;
