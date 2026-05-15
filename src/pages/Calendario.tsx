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
const CATEGORIES = ["Todas", "CAV", "MX", "Enduro"];

const OFFICIAL_RACES: Carrera[] = [
  // CAV (Velocidad)
  { id: "cav-1", nombre: "1° FECHA CAV - TERMAS DE RIO HONDO", fecha: "2026-04-05", lugar: "Santiago del Estero", categorias: ["CAV", "Velocidad"], inscripcion_abierta: true },
  { id: "cav-2", nombre: "2° FECHA CAV - TOAY", fecha: "2026-05-24", lugar: "La Pampa", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
  { id: "cav-3", nombre: "3° FECHA CAV - SAN NICOLAS", fecha: "2026-06-21", lugar: "Buenos Aires", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
  { id: "cav-4", nombre: "4° FECHA CAV - AUTODROMO DE CONCORDIA", fecha: "2026-08-09", lugar: "Entre Ríos", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
  { id: "cav-5", nombre: "5° FECHA CAV - VILLICUM", fecha: "2026-09-06", lugar: "San Juan", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
  { id: "cav-6", nombre: "6° FECHA CAV - TERMAS DE RIO HONDO", fecha: "2026-10-11", lugar: "Santiago del Estero", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
  { id: "cav-7", nombre: "7° FECHA CAV - VILLICUM", fecha: "2026-11-15", lugar: "San Juan", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
  
  // MX (Motocross)
  { id: "mx-1", nombre: "1° FECHA MXA - WMX/MINI - LAS BARDAS", fecha: "2026-04-12", lugar: "Neuquén", categorias: ["MX", "Motocross"], inscripcion_abierta: true },
  { id: "mx-2", nombre: "2° FECHA MXA - WMX - DOLORES", fecha: "2026-05-10", lugar: "Buenos Aires", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
  { id: "mx-3", nombre: "3° FECHA MXA - MINI - Gral. ALVEAR", fecha: "2026-06-07", lugar: "Mendoza", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
  { id: "mx-4", nombre: "4° FECHA MXA - WMX - SAN JUAN", fecha: "2026-07-12", lugar: "San Juan", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
  { id: "mx-5", nombre: "5° FECHA MXA - MINI - CAMPANAS DE ROSARIO", fecha: "2026-08-09", lugar: "Catamarca", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
  { id: "mx-6", nombre: "6° FECHA MXA - WMX - EL DORADO", fecha: "2026-09-06", lugar: "Misiones", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
  
  // Enduro
  { id: "end-1", nombre: "ENDURO DEL VERANO 2026", fecha: "2026-02-22", lugar: "Villa Gesell, Buenos Aires", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-2", nombre: "1° FECHA ENDURO - FECHA DOBLE", fecha: "2026-03-29", lugar: "Santa María, Córdoba", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-3", nombre: "2° FECHA ENDURO - FECHA DOBLE", fecha: "2026-04-26", lugar: "Rincón, Neuquén", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-4", nombre: "3° FECHA ENDURO - FECHA SIMPLE", fecha: "2026-06-14", lugar: "Metán, Salta", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-5", nombre: "4° FECHA ENDURO - FECHA DOBLE", fecha: "2026-07-19", lugar: "Aguilares, Tucumán", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-6", nombre: "5° FECHA ENDURO - FECHA SIMPLE", fecha: "2026-08-23", lugar: "San Juan", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-7", nombre: "6° FECHA ENDURO - FECHA DOBLE", fecha: "2026-09-27", lugar: "Tupungato, Mendoza", categorias: ["Enduro"], inscripcion_abierta: false },
  { id: "end-8", nombre: "7° FECHA ENDURO - FECHA DOBLE", fecha: "2026-11-15", lugar: "S.C. Bariloche, Río Negro", categorias: ["Enduro"], inscripcion_abierta: false }
];

const Calendario = () => {
  const [races, setRaces] = useState<Carrera[]>(OFFICIAL_RACES);
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Todas");
  const navigate = useNavigate();

  useEffect(() => {
    // We still fetch from supabase to allow future database overrides, 
    // but we default to our official hardcoded list.
    supabase.from("carreras").select("*").order("fecha").then(({ data }) => {
      if (data && data.length > 0) {
        // If there's data in the DB, we can either merge or replace.
        // For now, let's just use the hardcoded ones if the DB has old data.
        // Or we can just stick to hardcoded as requested.
      }
    });
  }, []);

  const formatDate = (iso: string) => {
    const d = new Date(iso + "T00:00:00");
    return { 
      day: d.getDate().toString().padStart(2, "0"), 
      month: MESES[d.getMonth()],
      year: d.getFullYear()
    };
  };

  const filteredRaces = activeCategory === "Todas" 
    ? races 
    : races.filter(r => r.categorias.some(c => c.toUpperCase().includes(activeCategory.toUpperCase())));

  const isRacePast = (dateStr: string) => {
    const raceDate = new Date(dateStr + "T23:59:59");
    const today = new Date();
    return raceDate < today;
  };

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Calendario de Carreras 2026</h1>
              <p className="text-muted-foreground">Próximas fechas e inscripciones abiertas del motociclismo nacional.</p>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Button
                  key={cat}
                  variant={activeCategory === cat ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveCategory(cat)}
                  className="font-display text-xs tracking-wider"
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
          ) : filteredRaces.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-20 text-center">
              <p className="text-muted-foreground">No se encontraron carreras para esta categoría.</p>
              {activeCategory !== "Todas" && (
                <Button variant="link" onClick={() => setActiveCategory("Todas")} className="mt-2 text-primary">Ver todas</Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredRaces.map((r) => {
                const f = formatDate(r.fecha);
                const past = isRacePast(r.fecha);
                const canInscribe = r.inscripcion_abierta && !past;

                return (
                  <div key={r.id} className={`group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all sm:flex-row sm:items-center ${past ? 'opacity-60 grayscale-[0.5]' : 'hover:border-primary/30 hover:shadow-lg'}`}>
                    <div className={`flex items-center gap-4 px-6 py-4 sm:w-32 sm:flex-col sm:justify-center ${past ? 'bg-secondary/10' : 'bg-secondary/30 sm:bg-transparent'}`}>
                      <div className={`font-display text-3xl font-bold ${past ? 'text-muted-foreground' : 'text-primary'}`}>{f.day}</div>
                      <div className="text-center sm:mt-[-4px]">
                        <div className="font-display text-xs font-bold tracking-widest text-foreground">{f.month}</div>
                        <div className="text-[10px] text-muted-foreground">{f.year}</div>
                      </div>
                    </div>
                    
                    <div className="flex-1 border-t border-border px-6 py-6 sm:border-l sm:border-t-0">
                      <div className="mb-1 flex items-center gap-2">
                        {canInscribe && (
                          <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20 text-[10px] uppercase tracking-tighter">Inscripción Abierta</Badge>
                        )}
                        {past && (
                          <Badge variant="outline" className="text-[10px] uppercase tracking-tighter opacity-70">Finalizado</Badge>
                        )}
                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary/70">
                          {r.categorias[0]}
                        </span>
                      </div>
                      
                      <h3 className={`mb-2 font-display text-xl font-bold text-foreground transition-colors ${!past && 'group-hover:text-primary'}`}>
                        {r.nombre}
                      </h3>
                      
                      <div className="flex flex-wrap items-center gap-y-2 gap-x-4">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin size={14} className={past ? "text-muted-foreground" : "text-primary"} />
                          {r.lugar}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {r.categorias.map((c) => (
                            <span key={c} className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-secondary/10 px-6 py-6 sm:bg-transparent sm:px-8">
                      {canInscribe ? (
                        <Button 
                          onClick={() => navigate("/tramites")} 
                          className="w-full font-display font-bold tracking-widest sm:w-auto"
                        >
                          INSCRIBIRSE
                        </Button>
                      ) : (
                        <Button 
                          variant="outline" 
                          disabled 
                          className="w-full font-display text-xs tracking-widest sm:w-auto opacity-60"
                        >
                          {past ? "FINALIZADO" : "PRÓXIMAMENTE"}
                        </Button>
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
