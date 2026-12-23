import { useState, useRef, useEffect } from "react";
import { Search, X, FileText, Download, ExternalLink, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ARCHIVOS_CARGADOS, SearchableFile } from "@/lib/searchable-files";
import { Link } from "react-router-dom";

export default function FileSearchBar() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filtrado de archivos
  const results = query.trim()
    ? ARCHIVOS_CARGADOS.filter(
        (f) =>
          f.nombre.toLowerCase().includes(query.toLowerCase()) ||
          (f.descripcion && f.descripcion.toLowerCase().includes(query.toLowerCase())) ||
          f.categoria.toLowerCase().includes(query.toLowerCase()) ||
          f.tipo.toLowerCase().includes(query.toLowerCase())
      )
    : ARCHIVOS_CARGADOS.slice(0, 5); // Mostrar los más consultados al hacer foco

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getIcon = (tipo: string) => {
    if (tipo === "PDF") return <FileText className="h-4 w-4 text-red-500 shrink-0" />;
    if (tipo === "CSV") return <FileSpreadsheet className="h-4 w-4 text-emerald-500 shrink-0" />;
    return <ShieldCheck className="h-4 w-4 text-primary shrink-0" />;
  };

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md mx-2 lg:mx-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          placeholder="Buscar archivos, reglamentos, normativas..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="h-9 pl-9 pr-8 text-xs bg-secondary/50 border-border focus-visible:ring-1 focus-visible:ring-primary rounded-full transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Resultados desplegables */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl p-2 z-50 max-h-[380px] overflow-y-auto">
          <div className="px-2 py-1 border-b border-border/60 mb-1 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>{query ? `Resultados encontrados (${results.length})` : "Archivos y reglamentos oficiales"}</span>
            <span className="text-[10px] uppercase font-mono tracking-wider">CAMOD Docs</span>
          </div>

          {results.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              No se encontraron archivos con "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((archivo) => {
                const isExternalLink = archivo.url.startsWith("http");
                return (
                  <div
                    key={archivo.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-secondary/70 transition-colors group"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="p-1 rounded bg-background border border-border/60 mt-0.5">
                        {getIcon(archivo.tipo)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {archivo.nombre}
                        </div>
                        {archivo.descripcion && (
                          <p className="text-[10px] text-muted-foreground line-clamp-1">
                            {archivo.descripcion}
                          </p>
                        )}
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-muted-foreground">
                          <span className="rounded bg-primary/10 px-1.5 py-0.2 text-primary font-semibold">
                            {archivo.tipo}
                          </span>
                          <span>{archivo.categoria}</span>
                          {archivo.fecha && <span>· {archivo.fecha}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 pl-2">
                      {isExternalLink ? (
                        <a
                          href={archivo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setIsOpen(false)}
                          className="flex items-center gap-1 text-[11px] font-medium text-primary hover:underline bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded transition-colors"
                        >
                          <Download className="h-3 w-3" />
                          <span>Descargar</span>
                        </a>
                      ) : (
                        <Link
                          to={archivo.url}
                          onClick={() => setIsOpen(false)}
                          className="flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-primary bg-secondary hover:bg-secondary/80 px-2 py-1 rounded transition-colors"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Ver</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
