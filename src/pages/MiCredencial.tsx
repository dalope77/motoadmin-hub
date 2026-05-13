import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2, Lock, QrCode } from "lucide-react";
import QRCredencial from "@/components/QRCredencial";
import { TRAMITE_CONFIG, type TramiteType } from "@/lib/tramite-types";

interface AprobadoRow {
  id: string;
  tramite_type: TramiteType;
  qr_payload: { numero?: string | number | null; categoria?: string | null; nombre: string; tramite_id: string } | null;
  qr_generated_at: string | null;
  categories: { name: string } | null;
}

const MiCredencial = () => {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<AprobadoRow[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const fetchRows = async () => {
      if (!user) return;
      const { data } = await supabase
        .from("tramite_submissions")
        .select("id, tramite_type, qr_payload, qr_generated_at, categories(name)")
        .eq("status", "approved")
        .not("qr_payload", "is", null)
        .order("qr_generated_at", { ascending: false });
      if (data) setRows(data as unknown as AprobadoRow[]);
      setFetching(false);
    };
    fetchRows();
  }, [user]);

  if (loading) {
    return (
      <Layout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <section className="flex min-h-[60vh] items-center justify-center py-20">
          <div className="text-center">
            <Lock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 font-display text-3xl font-bold text-foreground">Acceso Restringido</h1>
            <Button onClick={() => navigate("/auth")} className="font-display">
              Iniciar Sesión <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-20">
        <div className="container max-w-3xl">
          <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Mi Credencial</h1>
          <p className="mb-8 text-muted-foreground">
            Mostrá el QR el día de la carrera para acreditarte.
          </p>
          {fetching ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : rows.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <QrCode className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">
                Todavía no tenés inscripciones aprobadas. Una vez que el admin valide tu documento y pago, tu QR aparecerá acá.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {rows.map((r) => (
                <div key={r.id}>
                  <p className="mb-2 font-display text-xs uppercase tracking-wider text-muted-foreground">
                    {TRAMITE_CONFIG[r.tramite_type]?.label}
                  </p>
                  {r.qr_payload && (
                    <QRCredencial
                      data={{
                        nombre: r.qr_payload.nombre || `${profile?.nombre ?? ""} ${profile?.apellido ?? ""}`.trim(),
                        numero: r.qr_payload.numero ?? null,
                        categoria: r.qr_payload.categoria ?? r.categories?.name ?? null,
                        tramite_id: r.id,
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default MiCredencial;
