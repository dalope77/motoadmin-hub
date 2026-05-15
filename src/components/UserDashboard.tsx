import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle, 
  Clock, 
  XCircle, 
  FileText, 
  CreditCard, 
  Calendar, 
  AlertCircle,
  QrCode,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TRAMITE_CONFIG } from "@/lib/tramite-types";

interface Submission {
  id: string;
  tramite_type: string;
  status: string;
  documento_status: string | null;
  pago_status: string | null;
  created_at: string;
  qr_payload: any;
  categories?: { name: string };
}

export default function UserDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data } = await supabase
        .from("tramite_submissions")
        .select("id, tramite_type, status, documento_status, pago_status, created_at, qr_payload, categories(name)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (data) setSubmissions(data as any[]);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const license = submissions.find(s => s.tramite_type === "licencia_anual");
  const activeInscriptions = submissions.filter(s => s.tramite_type === "inscripcion_carrera");
  
  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case "approved":
      case "aprobado":
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Aprobado</Badge>;
      case "rejected":
      case "rechazado":
        return <Badge variant="destructive">Rechazado</Badge>;
      default:
        return <Badge variant="secondary" className="bg-accent/10 text-accent border-accent/20">Pendiente</Badge>;
    }
  };

  const getDocStatus = (type: string) => {
    // Logic to determine if a specific document is "Aprobado"
    if (type === "DNI") {
      return (profile as any)?.dni_anverso_url && (profile as any)?.dni_reverso_url ? "aprobado" : "pendiente";
    }
    if (type === "Ficha Médica") {
      return license?.documento_status || "pendiente";
    }
    return "pendiente";
  };

  return (
    <div className="grid gap-6">
      {/* Resumen Superior */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Licencia Card */}
        <Card className="md:col-span-2 overflow-hidden border-primary/20 bg-gradient-to-br from-card to-secondary/10">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-lg uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="text-primary" size={20} /> Licencia Anual 2026
              </CardTitle>
              {license ? getStatusBadge(license.status) : <Badge variant="outline">No Iniciada</Badge>}
            </div>
            <CardDescription>Estado de tu habilitación para competir</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between items-end gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar size={14} /> Vencimiento: <span className="text-foreground font-medium">31 de Diciembre, 2026</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText size={14} /> Categoría: <span className="text-foreground font-medium">{license?.categories?.name || "No asignada"}</span>
                </div>
              </div>
              {license?.status === "approved" && (
                <Button size="sm" onClick={() => navigate("/mi-credencial")} className="font-display text-xs">
                  <QrCode size={14} className="mr-2" /> VER CREDENCIAL
                </Button>
              )}
              {!license && (
                <Button size="sm" onClick={() => navigate("/tramites")} className="font-display text-xs">
                  INICIAR TRÁMITE <ArrowRight size={14} className="ml-2" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Perfil Check */}
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-sm uppercase tracking-widest text-muted-foreground">Documentación</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2"><FileText size={12} /> DNI (Frente/Dorso)</span>
              {getStatusBadge(getDocStatus("DNI"))}
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2"><AlertCircle size={12} /> Ficha Médica</span>
              {getStatusBadge(getDocStatus("Ficha Médica"))}
            </div>
            <div className="pt-2">
              <p className="text-[10px] text-muted-foreground leading-tight italic">
                * La documentación es validada por los oficiales de CAMOD.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inscripciones Vigentes */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="font-display text-lg">Inscripciones a Carreras</CardTitle>
          <CardDescription>Tus próximas fechas confirmadas y estados de pago.</CardDescription>
        </CardHeader>
        <CardContent>
          {activeInscriptions.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-muted-foreground">No tenés inscripciones vigentes.</p>
              <Button variant="link" size="sm" onClick={() => navigate("/calendario")} className="text-primary mt-2">Ver Calendario</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {activeInscriptions.map((ins) => (
                <div key={ins.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-lg border border-border bg-secondary/5 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{ins.categories?.name || "Carrera"}</h4>
                      <p className="text-xs text-muted-foreground">{new Date(ins.created_at).toLocaleDateString("es-AR")}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-tighter text-muted-foreground mb-1">Pago</p>
                      {getStatusBadge(ins.pago_status)}
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-tighter text-muted-foreground mb-1">Estado</p>
                      {getStatusBadge(ins.status)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Historial de Reclamos */}
      {submissions.some(s => s.tramite_type === "reclamo_deportivo") && (
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base">Reclamos y Consultas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {submissions.filter(s => s.tramite_type === "reclamo_deportivo").map(r => (
                <div key={r.id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                  <span className="text-muted-foreground">Reclamo Deportivo - {new Date(r.created_at).toLocaleDateString()}</span>
                  {getStatusBadge(r.status)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
