import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { ChevronLeft, Download, FileText, Search, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CAMOD_DOCUMENTOS, type ReglamentoScope } from "@/data/camod-official";

export default function Reglamentos() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tipoParam = (searchParams.get("tipo") || "").toLowerCase();
  const catParam = (searchParams.get("cat") || "").toUpperCase();
  const qParam = searchParams.get("q") || "";

  const [searchQuery, setSearchQuery] = useState(qParam);
  const [subFilter, setSubFilter] = useState("Todas");

  const activeScope: ReglamentoScope =
    tipoParam === "normativas"
      ? "normativa"
      : catParam === "CAV" || catParam === "MXA" || catParam === "ENDURO"
      ? catParam
      : "institucional";

  const scopedDocs = useMemo(
    () => CAMOD_DOCUMENTOS.filter((d) => d.scope === activeScope),
    [activeScope]
  );

  const subcategorias = useMemo(() => {
    const subs = Array.from(new Set(scopedDocs.map((d) => d.subcategoria).filter(Boolean) as string[]));
    return subs.length > 0 ? ["Todas", ...subs] : [];
  }, [scopedDocs]);

  const filtered = scopedDocs.filter((d) => {
    if (subFilter !== "Todas" && d.subcategoria !== subFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q) ||
      (d.subcategoria?.toLowerCase().includes(q) ?? false)
    );
  });

  const heading =
    activeScope === "normativa"
      ? {
          title: "Normativas Comunes — CAMoD",
          subtitle: "Normativas generales vigentes para todas las especialidades (cascos, combustibles, seguridad médica).",
        }
      : activeScope === "institucional"
      ? {
          title: "Reglamentos Institucionales — CAMoD",
          subtitle: "Documentación institucional, estatutos y código deportivo de la Confederación.",
        }
      : {
          title: `Reglamentos Oficiales — ${activeScope}`,
          subtitle: `Reglamento general de ${activeScope} y reglamentos específicos por categoría.`,
        };

  return (
    <Layout>
      <section className="py-14">
        <div className="container max-w-5xl space-y-6">
          <div>
            <button
              onClick={() => navigate("/")}
              className="mb-3 flex items-center gap-1.5 font-display text-xs text-primary hover:underline"
            >
              <ChevronLeft className="h-4 w-4" /> Volver al inicio
            </button>
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider mb-1">
              <ShieldCheck className="h-4 w-4" />
              <span>Documentación Oficial</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
              {heading.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{heading.subtitle}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar reglamento o normativa..."
                className="pl-9"
              />
            </div>

            {subcategorias.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {subcategorias.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={subFilter === s ? "default" : "outline"}
                    onClick={() => setSubFilter(s)}
                    className="font-display text-xs"
                  >
                    {s}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4">
            {filtered.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-foreground">{doc.title}</h3>
                      {doc.subcategoria && (
                        <Badge variant="secondary" className="text-[10px]">
                          {doc.subcategoria}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-[10px]">
                        {doc.date}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{doc.description}</p>
                  </div>
                </div>

                <Button asChild size="sm" variant="outline" className="shrink-0 font-display text-xs">
                  <a href={doc.url} target="_blank" rel="noopener noreferrer">
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Ver / Descargar PDF
                  </a>
                </Button>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
                No se encontraron documentos para este criterio.
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
