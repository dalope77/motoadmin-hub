import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { CreditCard, CheckCircle, Clock, FileText, Check } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const Licencias = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState<{
    documento_status: string | null;
    pago_status: string | null;
    status: string;
    qr_payload: unknown;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("tramite_submissions")
        .select("documento_status, pago_status, status, qr_payload")
        .eq("user_id", user.id)
        .eq("tramite_type", "licencia_anual")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      setSubmission(data);
    })();
  }, [user]);

  // Compute step completion
  const perfilOk = !!(profile?.nombre && profile?.apellido && (profile as any)?.fecha_nacimiento && profile?.direccion);
  const docsOk = !!((profile as any)?.dni_anverso_url && (profile as any)?.dni_reverso_url);
  const enRevision = !!submission && (submission.documento_status === "pendiente" || submission.pago_status === "pendiente" || submission.pago_status === "pendiente_efectivo");
  const aprobada = submission?.status === "approved" || !!submission?.qr_payload;

  const steps = [
    { icon: FileText, title: "Completar Datos", desc: "Completá tu declaración jurada digital con datos personales y deportivos.", done: perfilOk },
    { icon: FileText, title: "Ficha Médica", desc: "Completá la Ficha Médica Digital online. Se generará un PDF de respaldo automáticamente.", done: docsOk },
    { icon: Clock, title: "Revisión", desc: "CAMOD revisa tu documentación digital y pago.", done: aprobada, active: enRevision },
    { icon: CheckCircle, title: "Licencia emitida", desc: "Recibí tu credencial digital y tu número de piloto asignado.", done: aprobada },
  ];

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Licencia Anual de Piloto</h1>
            <p className="mb-12 text-muted-foreground">
              Tramitá tu licencia 2026 y elegí tu número de piloto. Seguimiento completo del trámite.
            </p>

            <div className="mb-12 space-y-6">
              {steps.map((s, i) => {
                const Icon = s.done ? Check : s.icon;
                const colorClasses = s.done
                  ? "border-green-500 bg-green-500/10 text-green-500"
                  : s.active
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border bg-muted text-muted-foreground";
                return (
                  <div key={i} className="flex gap-4">
                    <div className="relative flex flex-col items-center">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${colorClasses}`}>
                        <Icon size={18} />
                      </div>
                      {i < steps.length - 1 && (
                        <div className={`w-px flex-1 ${s.done ? "bg-green-500/40" : "bg-border"}`} />
                      )}
                    </div>
                    <div className="pb-8">
                      <h3 className={`font-display text-base font-semibold ${s.done ? "text-green-500" : "text-foreground"}`}>
                        {s.title}
                        {s.done && <span className="ml-2 text-xs font-normal text-green-500">✓ Completado</span>}
                        {s.active && !s.done && <span className="ml-2 text-xs font-normal text-accent">En curso</span>}
                      </h3>
                      <p className="text-sm text-muted-foreground">{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-6 text-center">
              <h3 className="mb-2 font-display text-xl font-bold text-foreground">
                {aprobada ? "¡Tu licencia está aprobada!" : "¿Listo para tramitar tu licencia?"}
              </h3>
              <p className="mb-4 text-sm text-muted-foreground">
                {aprobada
                  ? "Podés ver y descargar tu credencial digital."
                  : "Necesitás tener tu documentación lista antes de iniciar el trámite."}
              </p>
              <Button size="lg" className="font-display tracking-wider" onClick={() => navigate(aprobada ? "/mi-credencial" : "/tramites")}>
                {aprobada ? "Ver Mi Credencial" : "Iniciar Trámite de Licencia"}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Licencias;
