import { useState } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REGLAS_FALLBACK, validarElegibilidad, CategoriaSlug, calcularEdadAlCierre } from "@/lib/rules";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const TestRules = () => {
  const [birthDate, setBirthDate] = useState("2012-05-15");
  
  const testProfile = {
    fecha_nacimiento: birthDate,
    nombre: "Piloto",
    apellido: "de Prueba"
  };

  const edad = calcularEdadAlCierre(birthDate);

  return (
    <Layout>
      <section className="py-20">
        <div className="container max-w-4xl">
          <h1 className="mb-6 font-display text-4xl font-bold text-foreground">Laboratorio de Reglas CAMOD</h1>
          
          <div className="mb-10 rounded-lg border border-primary/20 bg-card p-6">
            <Label>Simular Fecha de Nacimiento</Label>
            <div className="flex items-center gap-4 mt-2">
              <Input 
                type="date" 
                value={birthDate} 
                onChange={(e) => setBirthDate(e.target.value)}
                className="max-w-xs"
              />
              <Badge variant="outline" className="font-display text-lg px-4 py-1">
                Edad al cierre 2026: <span className="text-primary ml-2">{edad} años</span>
              </Badge>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(Object.keys(REGLAS_FALLBACK) as CategoriaSlug[]).map((slug) => {
              const rule = REGLAS_FALLBACK[slug];
              const { elegible, motivo } = validarElegibilidad(testProfile, rule);
              
              return (
                <div key={slug} className={`rounded-lg border p-4 transition-all ${elegible ? 'border-green-500/30 bg-green-500/5' : 'border-destructive/30 bg-destructive/5'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-display font-bold text-foreground">{rule.nombre}</h3>
                    {elegible ? 
                      <Badge className="bg-green-500 text-white"><CheckCircle2 size={12} className="mr-1"/> Elegible</Badge> : 
                      <Badge variant="destructive"><AlertCircle size={12} className="mr-1"/> Bloqueado</Badge>
                    }
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">{rule.descripcion}</p>
                  {!elegible && (
                    <div className="text-[10px] uppercase tracking-wider font-bold text-destructive flex items-center gap-1">
                      <AlertCircle size={10} /> {motivo}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default TestRules;
