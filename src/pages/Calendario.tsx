import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Carrera {
  id: string;
  nombre: string;
  fecha: string;
  lugar: string;
  categorias: string[];
  inscripcion_abierta: boolean;
}

const MESES = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"];

const Calendario = () => {
  const [races, setRaces] = useState<Carrera[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.from("carreras").select("*").order("fecha").then(({ data }) => {
      if (data) setRaces(data as Carrera[]);
      setLoading(false);
    });
  }, []);

  const formatDate = (iso: string) => {
    const d = new Date(iso + "T00:00:00");
    return { day: d.getDate().toString().padStart(2, "0"), rest: `${MESES[d.getMonth()]} ${d.getFullYear()}` };
  };

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Calendario de Carreras 2026</h1>
          <p className="mb-10 text-muted-foreground">Próximas fechas e inscripciones abiertas.</p>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : races.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">Aún no hay carreras cargadas.</p>
          ) : (
            <div className="space-y-4">
              {races.map((r) => {
                const f = formatDate(r.fecha);
                return (
                  <div key={r.id} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center">
                    <div className="w-28 shrink-0">
                      <div className="font-display text-2xl font-bold text-primary">{f.day}</div>
                      <div className="font-display text-xs tracking-wider text-muted-foreground">{f.rest}</div>
                    </div>
                    <div className="flex-1">
                      <div className="mb-1 font-display text-lg font-semibold text-foreground">{r.nombre}</div>
                      <div className="mb-2 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin size={12} /> {r.lugar}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {r.categorias.map((c) => (
                          <Badge key={c} variant="secondary" className="font-display text-[10px] tracking-wider">{c}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      {r.inscripcion_abierta ? (
                        <Button onClick={() => navigate("/tramites")} className="font-display tracking-wider">Inscribirse</Button>
                      ) : (
                        <Button variant="outline" disabled className="font-display tracking-wider">Próximamente</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Calendario;
