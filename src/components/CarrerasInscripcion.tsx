import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { MapPin, Loader2, CheckCircle, Clock } from "lucide-react";
import PaymentSection, { type DatosPago, type MedioPago } from "@/components/PaymentSection";

interface Carrera {
  id: string;
  nombre: string;
  fecha: string;
  lugar: string;
  categorias: string[];
  inscripcion_abierta: boolean;
}

interface Category { id: string; name: string; }

interface Inscription { id: string; carrera_id: string; status: string; }

interface Props {
  userId: string;
  profileId: string;
  categories: Category[];
}

export default function CarrerasInscripcion({ userId, profileId, categories }: Props) {
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [inscripciones, setInscripciones] = useState<Inscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // form state
  const [categoryId, setCategoryId] = useState("");
  const [medioPago, setMedioPago] = useState<MedioPago | null>(null);
  const [comprobantePath, setComprobantePath] = useState<string | null>(null);
  const [datosPago, setDatosPago] = useState<DatosPago>({});

  const fetchAll = async () => {
    const today = new Date().toISOString().split("T")[0];
    const [{ data: cs }, { data: insc }] = await Promise.all([
      supabase.from("carreras").select("*").eq("inscripcion_abierta", true).gte("fecha", today).order("fecha"),
      supabase.from("race_inscriptions").select("id, carrera_id, status"),
    ]);
    if (cs) setCarreras(cs as Carrera[]);
    if (insc) setInscripciones(insc as Inscription[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const reset = () => {
    setActiveId(null); setCategoryId(""); setMedioPago(null);
    setComprobantePath(null); setDatosPago({});
  };

  const inscribirse = async (carreraId: string) => {
    if (!categoryId) { toast.error("Seleccioná una categoría"); return; }
    if (!medioPago) { toast.error("Elegí un medio de pago"); return; }
    if (medioPago === "transferencia" && !comprobantePath) { toast.error("Subí el comprobante"); return; }

    setSubmitting(true);
    const { error } = await supabase.from("race_inscriptions").insert({
      user_id: userId,
      profile_id: profileId,
      carrera_id: carreraId,
      category_id: categoryId,
      medio_pago: medioPago,
      comprobante_url: medioPago === "transferencia" ? comprobantePath : null,
      datos_pago: medioPago === "transferencia" ? (datosPago as never) : {},
      pago_status: medioPago === "efectivo" ? "pendiente_efectivo" : "pendiente",
    });
    setSubmitting(false);
    if (error) {
      if (error.code === "23505") toast.error("Ya estás inscripto en esta carrera.");
      else toast.error(error.message);
    } else {
      toast.success("Inscripción enviada. Pendiente de validación.");
      reset();
      fetchAll();
    }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  if (carreras.length === 0) return <p className="text-sm text-muted-foreground">No hay carreras con inscripción abierta por ahora.</p>;

  return (
    <div className="space-y-4">
      {carreras.map((c) => {
        const yaInscripto = inscripciones.find((i) => i.carrera_id === c.id);
        const expanded = activeId === c.id;
        return (
          <div key={c.id} className="rounded-lg border border-border bg-card p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-display text-lg font-semibold text-foreground">{c.nombre}</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin size={12} /> {c.lugar} · {new Date(c.fecha + "T00:00:00").toLocaleDateString("es-AR", { day: "numeric", month: "long" })}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {c.categorias.map((cat) => <Badge key={cat} variant="secondary" className="text-[10px]">{cat}</Badge>)}
                </div>
              </div>
              <div>
                {yaInscripto ? (
                  <Badge className="font-display text-[10px] bg-green-500/10 text-green-500 border-green-500/20">
                    {yaInscripto.status === "approved" ? <><CheckCircle className="mr-1 h-3 w-3" /> Inscripto</> : <><Clock className="mr-1 h-3 w-3" /> Pendiente</>}
                  </Badge>
                ) : expanded ? (
                  <Button variant="ghost" size="sm" onClick={reset} className="font-display">Cancelar</Button>
                ) : (
                  <Button size="sm" onClick={() => setActiveId(c.id)} className="font-display">Inscribirse</Button>
                )}
              </div>
            </div>

            {expanded && !yaInscripto && (
              <div className="mt-4 space-y-4 rounded-md border border-border bg-background p-4">
                <div>
                  <Label>Categoría</Label>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <PaymentSection
                  userId={userId}
                  fileNamePrefix={`comprobante-carrera-${c.id}`}
                  medioPago={medioPago}
                  setMedioPago={setMedioPago}
                  comprobantePath={comprobantePath}
                  setComprobantePath={setComprobantePath}
                  datosPago={datosPago}
                  setDatosPago={setDatosPago}
                />
                <Button onClick={() => inscribirse(c.id)} disabled={submitting} size="sm" className="font-display">
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirmar inscripción
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
