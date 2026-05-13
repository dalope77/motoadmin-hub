import { useState } from "react";
import Layout from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { usePilotos, useSearchPilotos } from "@/hooks/use-pilotos";
import { Piloto } from "@/lib/piloto";
import { Search, User, Phone, Mail, MapPin, Bike, Hash, ArrowLeft, Loader2 } from "lucide-react";

const PilotoDetail = ({ piloto, onBack }: { piloto: Piloto; onBack: () => void }) => {
  const fields = [
    { icon: Hash, label: "DNI", value: piloto.dni },
    { icon: Hash, label: "Número", value: piloto.numero },
    { icon: User, label: "Nombre completo", value: `${piloto.nombre} ${piloto.apellido}` },
    { icon: Bike, label: "Categoría", value: piloto.clase },
    { icon: Bike, label: "Marca", value: piloto.marca },
    { icon: MapPin, label: "Provincia", value: piloto.provincia },
    { icon: MapPin, label: "Ciudad", value: piloto.ciudad },
    { icon: MapPin, label: "Dirección", value: piloto.direccion },
    { icon: Phone, label: "Teléfono", value: piloto.telefono },
    { icon: Mail, label: "Email", value: piloto.email },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <Button variant="ghost" onClick={onBack} className="mb-6 font-display text-xs tracking-wider text-muted-foreground">
        <ArrowLeft size={14} className="mr-1" /> Volver a buscar
      </Button>

      <div className="rounded-lg border border-border bg-card p-6">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 font-display text-2xl font-bold text-primary">
            {piloto.nombre[0]}{piloto.apellido[0]}
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">
              {piloto.nombre} {piloto.apellido}
            </h2>
            <span className="text-sm text-muted-foreground">#{piloto.numero} · {piloto.clase}</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            f.value ? (
              <div key={f.label} className="flex items-start gap-3 rounded-md border border-border bg-background p-4">
                <f.icon size={16} className="mt-0.5 shrink-0 text-primary" />
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{f.label}</div>
                  <div className="text-sm text-foreground">{f.value}</div>
                </div>
              </div>
            ) : null
          ))}
        </div>
      </div>
    </div>
  );
};

const Pilotos = () => {
  const { pilotos, loading } = usePilotos();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Piloto | null>(null);
  const results = useSearchPilotos(pilotos, query);

  if (selected) {
    return (
      <Layout>
        <section className="py-20">
          <div className="container">
            <PilotoDetail piloto={selected} onBack={() => setSelected(null)} />
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Buscar Piloto</h1>
          <p className="mb-8 text-muted-foreground">
            Buscá por DNI, nombre o apellido. Seleccioná un piloto para verificar sus datos.
          </p>

          <div className="mx-auto max-w-lg">
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="DNI, nombre o apellido..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-12 pl-11 text-base"
                autoFocus
              />
            </div>

            {loading && (
              <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
                <Loader2 size={18} className="animate-spin" /> Cargando base de datos...
              </div>
            )}

            {!loading && query.length >= 2 && results.length === 0 && (
              <div className="py-12 text-center text-muted-foreground">
                No se encontraron pilotos para "{query}"
              </div>
            )}

            {results.length > 0 && (
              <div className="space-y-2">
                {results.map((p, i) => (
                  <button
                    key={`${p.dni}-${i}`}
                    onClick={() => setSelected(p)}
                    className="flex w-full items-center gap-4 rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary/40"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-bold text-primary">
                      {p.nombre[0]}{p.apellido[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-semibold text-foreground">
                        {p.nombre} {p.apellido}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        DNI: {p.dni} · #{p.numero} · {p.marca || "—"}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">{p.provincia}</div>
                  </button>
                ))}
              </div>
            )}

            {!loading && query.length < 2 && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Escribí al menos 2 caracteres para buscar entre {pilotos.length.toLocaleString()} pilotos registrados.
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Pilotos;
