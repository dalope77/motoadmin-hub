import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, Download, FileText, Loader2, Search, Trophy } from "lucide-react";
import cavResultadosSeed from "@/data/camod-cav-resultados.json";
import mxaEnduroResultadosSeed from "@/data/camod-mxa-enduro-resultados.json";

interface ResultadoOficial {
  id?: string;
  especialidad: string;
  anio: string;
  event_id?: string | null;
  evento: string;
  category_id?: string | null;
  categoria: string;
  titulo: string;
  pdf_url: string;
}

const FALLBACK_DATA: ResultadoOficial[] = [
  ...(cavResultadosSeed as ResultadoOficial[]),
  ...(mxaEnduroResultadosSeed as ResultadoOficial[]),
];

export default function Campeonatos() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const catParam = (searchParams.get("cat") || "").toUpperCase();
  const lockedCamp: "CAV" | "MXA" | "ENDURO" | null =
    catParam === "CAV" || catParam === "MXA" || catParam === "ENDURO" ? catParam : null;

  const [rows, setRows] = useState<ResultadoOficial[]>(FALLBACK_DATA);
  const [loading, setLoading] = useState(true);

  const [anio, setAnio] = useState<string>("TODOS");
  const [campeonato, setCampeonato] = useState<string>(lockedCamp ?? "TODOS");
  const [evento, setEvento] = useState<string>("TODOS");
  const [categoria, setCategoria] = useState<string>("TODAS");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("resultados_oficiales")
        .select("*")
        .order("anio", { ascending: false });
      if (mounted) {
        if (!error && data && data.length > 0) {
          setRows(data as ResultadoOficial[]);
        } else {
          setRows(FALLBACK_DATA);
        }
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const effectiveCamp = lockedCamp ?? campeonato;

  const anios = useMemo(() => {
    const base = rows.filter(
      (r) => effectiveCamp === "TODOS" || r.especialidad.toUpperCase() === effectiveCamp
    );
    const list = Array.from(new Set(base.map((r) => r.anio))).sort((a, b) => b.localeCompare(a));
    return ["TODOS", ...list];
  }, [rows, effectiveCamp]);

  const eventos = useMemo(() => {
    const base = rows.filter(
      (r) =>
        (effectiveCamp === "TODOS" || r.especialidad.toUpperCase() === effectiveCamp) &&
        (anio === "TODOS" || r.anio === anio)
    );
    return ["TODOS", ...Array.from(new Set(base.map((r) => r.evento)))];
  }, [rows, effectiveCamp, anio]);

  const categorias = useMemo(() => {
    const base = rows.filter(
      (r) =>
        (effectiveCamp === "TODOS" || r.especialidad.toUpperCase() === effectiveCamp) &&
        (anio === "TODOS" || r.anio === anio) &&
        (evento === "TODOS" || r.evento === evento)
    );
    return ["TODAS", ...Array.from(new Set(base.map((r) => r.categoria)))];
  }, [rows, effectiveCamp, anio, evento]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (effectiveCamp !== "TODOS" && r.especialidad.toUpperCase() !== effectiveCamp) return false;
      if (anio !== "TODOS" && r.anio !== anio) return false;
      if (evento !== "TODOS" && r.evento !== evento) return false;
      if (categoria !== "TODAS" && r.categoria !== categoria) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.evento.toLowerCase().includes(q) ||
          r.categoria.toLowerCase().includes(q) ||
          r.titulo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, effectiveCamp, anio, evento, categoria, query]);

  return (
    <Layout>
      <section className="py-14">
        <div className="container max-w-6xl space-y-6">
          <div>
            <button
              onClick={() => navigate("/")}
              className="mb-3 flex items-center gap-1.5 font-display text-xs text-primary hover:underline"
            >
              <ChevronLeft className="h-4 w-4" /> Volver al inicio
            </button>
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider mb-1">
              <Trophy className="h-4 w-4" />
              <span>Clasificaciones Oficiales · Base de Datos CAMoD</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
              Resultados {lockedCamp ? `— ${lockedCamp}` : ""}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Todos los resultados y PDFs oficiales organizados por año, campeonato, fecha/evento y categoría ({filtered.length} documentos).
            </p>
          </div>

          {/* Filtros completos: Año, Campeonato, Evento/Fecha, Categoría y Buscador */}
          <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground">Año</span>
              <Select
                value={anio}
                onValueChange={(v) => {
                  setAnio(v);
                  setEvento("TODOS");
                  setCategoria("TODAS");
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {anios.map((a) => (
                    <SelectItem key={a} value={a}>{a === "TODOS" ? "Todos los años" : a}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground">Campeonato</span>
              <Select
                value={effectiveCamp}
                onValueChange={(v) => {
                  setCampeonato(v);
                  setAnio("TODOS");
                  setEvento("TODOS");
                  setCategoria("TODAS");
                }}
                disabled={!!lockedCamp}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {!lockedCamp && <SelectItem value="TODOS">Todos</SelectItem>}
                  <SelectItem value="CAV">CAV</SelectItem>
                  <SelectItem value="MXA">MXA</SelectItem>
                  <SelectItem value="ENDURO">ENDURO</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground">Fecha / Evento</span>
              <Select
                value={evento}
                onValueChange={(v) => {
                  setEvento(v);
                  setCategoria("TODAS");
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {eventos.map((e) => (
                    <SelectItem key={e} value={e}>{e === "TODOS" ? "Todas las fechas" : e}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground">Categoría</span>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categorias.map((c) => (
                    <SelectItem key={c} value={c}>{c === "TODAS" ? "Todas las categorías" : c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por fecha, circuito, categoría o nombre de archivo PDF..."
                className="pl-9 h-9 text-xs"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-secondary">
                  <tr>
                    <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Año</th>
                    <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Campeonato</th>
                    <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Fecha / Evento</th>
                    <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Categoría</th>
                    <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Documento / Resultado</th>
                    <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, idx) => (
                    <tr key={`${r.pdf_url}-${idx}`} className="border-b border-border last:border-0 hover:bg-secondary/30">
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{r.anio}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="outline" className="font-display text-[10px]">{r.especialidad}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground">{r.evento}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{r.categoria}</td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span>{r.titulo}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                          <a href={r.pdf_url} target="_blank" rel="noopener noreferrer">
                            <Download className="mr-1 h-3 w-3" /> Ver PDF
                          </a>
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                        No hay resultados cargados para los filtros seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
