import Layout from "@/components/Layout";
import { FileText, Download, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const reglamentos = [
  { 
    title: "Ficha Médica 2026 (Obligatoria)", 
    category: "Administrativo", 
    date: "Ene 2026",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/69a58de2a49396.75886528.pdf"
  },
  { 
    title: "Normativa de Seguridad de Cascos 2026", 
    category: "Seguridad", 
    date: "Dic 2025",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/69bbdb6b87b024.85019450.pdf"
  },
  { 
    title: "Reglamento Técnico de Combustibles y Lubricantes", 
    category: "Técnica", 
    date: "Dic 2025",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/67ab8223e9b1e2.68457023.pdf"
  },
  { 
    title: "Código Deportivo CAMOD", 
    category: "General", 
    date: "Oct 2025",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/67ab8223e9b1e2.68457023.pdf"
  },
  { 
    title: "Reglamento Técnico Motocross (MXA)", 
    category: "Técnica", 
    date: "Ene 2026",
    url: "#"
  },
  { 
    title: "Reglamento Velocidad (CAV) 2026", 
    category: "Técnica", 
    date: "Ene 2026",
    url: "#"
  },
];

const Reglamentos = () => (
  <Layout>
    <section className="py-20">
      <div className="container">
        <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Reglamentos y Normativas</h1>
        <p className="mb-8 text-muted-foreground">Documentación oficial vigente de CAMOD.</p>

        <div className="mb-8 flex max-w-md gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar reglamento..." className="pl-10" />
          </div>
        </div>

        <div className="space-y-3">
          {reglamentos.map((r, i) => (
            <div key={i} className="flex items-center gap-4 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/30">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-primary/10 text-primary">
                <FileText size={20} />
              </div>
              <div className="flex-1">
                <div className="font-display text-sm font-semibold text-foreground">{r.title}</div>
                <div className="text-xs text-muted-foreground">{r.category} · {r.date}</div>
              </div>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary" asChild>
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  <Download size={16} />
                </a>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  </Layout>
);

export default Reglamentos;
