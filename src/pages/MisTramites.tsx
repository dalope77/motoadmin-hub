import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRight, CheckCircle, Clock, Loader2, Lock, QrCode, XCircle } from "lucide-react";
import { TRAMITE_CONFIG, type TramiteType } from "@/lib/tramite-types";

interface Reservation {
  id: string;
  number: number;
  status: string;
  created_at: string | null;
  categories: { name: string } | null;
}

interface Submission {
  id: string;
  tramite_type: TramiteType;
  status: string;
  documento_status: string | null;
  pago_status: string | null;
  medio_pago: string | null;
  qr_payload: Record<string, unknown> | null;
  created_at: string | null;
  categories: { name: string } | null;
}

const statusIcon = (status: string) => {
  switch (status) {
    case "approved": return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "rejected": return <XCircle className="h-4 w-4 text-destructive" />;
    default: return <Clock className="h-4 w-4 text-accent" />;
  }
};

const statusLabel = (status: string) => {
  switch (status) {
    case "approved": return "Aprobado";
    case "rejected": return "Rechazado";
    default: return "Pendiente";
  }
};

const subStatusBadge = (value: string | null) => {
  if (!value || value === "pendiente" || value === "pendiente_efectivo") {
    return <Badge variant="secondary" className="font-display text-[10px]">{value === "pendiente_efectivo" ? "Efectivo pendiente" : "Pendiente"}</Badge>;
  }
  if (value === "aprobado" || value === "no_aplica") {
    return <Badge className="bg-green-500/10 text-green-500 border-green-500/20 font-display text-[10px]">{value === "no_aplica" ? "N/A" : "OK"}</Badge>;
  }
  return <Badge variant="destructive" className="font-display text-[10px]">Rechazado</Badge>;
};

const MisTramites = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const [{ data: rs }, { data: ss }] = await Promise.all([
        supabase
          .from("number_reservations")
          .select("id, number, status, created_at, categories(name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("tramite_submissions")
          .select("id, tramite_type, status, documento_status, pago_status, medio_pago, qr_payload, created_at, categories(name)")
          .order("created_at", { ascending: false }),
      ]);
      if (rs) setReservations(rs as unknown as Reservation[]);
      if (ss) setSubmissions(ss as unknown as Submission[]);
      setLoading(false);
    })();
  }, [user]);

  if (authLoading) {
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
            <p className="mb-6 text-muted-foreground">Necesitás iniciar sesión para ver tus trámites.</p>
            <Button onClick={() => navigate("/auth")} className="font-display">
              Iniciar Sesión <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  const reclamos = submissions.filter((s) => s.tramite_type === "reclamo_deportivo");
  const inscripciones = submissions.filter((s) => s.tramite_type !== "reclamo_deportivo");

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Mis Trámites</h1>
          <p className="mb-8 text-muted-foreground">
            Seguí el estado de tus solicitudes, inscripciones, reservas y reclamos.
          </p>

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <Tabs defaultValue="inscripciones" className="w-full">
              <TabsList className="mb-6 grid w-full grid-cols-3 sm:w-auto sm:inline-flex">
                <TabsTrigger value="inscripciones">Inscripciones ({inscripciones.length})</TabsTrigger>
                <TabsTrigger value="reservas">Reservas ({reservations.length})</TabsTrigger>
                <TabsTrigger value="reclamos">Reclamos ({reclamos.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="inscripciones">
                {inscripciones.length === 0 ? (
                  <EmptyState onAction={() => navigate("/tramites")} label="No tenés inscripciones todavía." action="Iniciar trámite" />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="border-b border-border bg-secondary">
                        <tr>
                          <Th>Trámite</Th>
                          <Th>Categoría</Th>
                          <Th>Documento</Th>
                          <Th>Pago</Th>
                          <Th>Estado</Th>
                          <Th>QR</Th>
                          <Th>Fecha</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {inscripciones.map((s) => (
                          <tr key={s.id} className="border-b border-border last:border-0">
                            <Td className="font-medium text-foreground">{TRAMITE_CONFIG[s.tramite_type]?.label}</Td>
                            <Td>{s.categories?.name || "-"}</Td>
                            <Td>{subStatusBadge(s.documento_status)}</Td>
                            <Td>
                              {subStatusBadge(s.pago_status)}
                              {s.medio_pago && <p className="mt-1 text-xs capitalize text-muted-foreground">{s.medio_pago}</p>}
                            </Td>
                            <Td>
                              <span className="inline-flex items-center gap-1.5">
                                {statusIcon(s.status)}<span className="text-foreground">{statusLabel(s.status)}</span>
                              </span>
                            </Td>
                            <Td>
                              {s.qr_payload ? (
                                <Button size="sm" variant="ghost" onClick={() => navigate("/mi-credencial")} className="font-display text-xs text-primary">
                                  <QrCode className="mr-1 h-3 w-3" /> Ver
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </Td>
                            <Td className="text-muted-foreground">{s.created_at ? new Date(s.created_at).toLocaleDateString("es-AR") : "-"}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reservas">
                {reservations.length === 0 ? (
                  <EmptyState onAction={() => navigate("/tramites")} label="No tenés reservas de número." action="Reservar número" />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="border-b border-border bg-secondary">
                        <tr>
                          <Th>Categoría</Th>
                          <Th>Número</Th>
                          <Th>Estado</Th>
                          <Th>Fecha</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {reservations.map((r) => (
                          <tr key={r.id} className="border-b border-border last:border-0">
                            <Td className="font-medium text-foreground">{r.categories?.name || "-"}</Td>
                            <Td className="font-display text-lg font-bold text-primary">#{r.number}</Td>
                            <Td>
                              <span className="inline-flex items-center gap-1.5">
                                {statusIcon(r.status)}<span className="text-foreground">{statusLabel(r.status)}</span>
                              </span>
                            </Td>
                            <Td className="text-muted-foreground">{r.created_at ? new Date(r.created_at).toLocaleDateString("es-AR") : "-"}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reclamos">
                {reclamos.length === 0 ? (
                  <EmptyState onAction={() => navigate("/tramites")} label="No presentaste reclamos." action="Nuevo reclamo" />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="border-b border-border bg-secondary">
                        <tr>
                          <Th>Reclamo</Th>
                          <Th>Estado</Th>
                          <Th>Fecha</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {reclamos.map((s) => (
                          <tr key={s.id} className="border-b border-border last:border-0">
                            <Td className="font-medium text-foreground">{TRAMITE_CONFIG[s.tramite_type]?.label}</Td>
                            <Td>
                              <span className="inline-flex items-center gap-1.5">
                                {statusIcon(s.status)}<span className="text-foreground">{statusLabel(s.status)}</span>
                              </span>
                            </Td>
                            <Td className="text-muted-foreground">{s.created_at ? new Date(s.created_at).toLocaleDateString("es-AR") : "-"}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </section>
    </Layout>
  );
};

const Th = ({ children }: { children: React.ReactNode }) => (
  <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">{children}</th>
);
const Td = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <td className={`px-4 py-3 ${className}`}>{children}</td>
);
const EmptyState = ({ label, action, onAction }: { label: string; action: string; onAction: () => void }) => (
  <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
    <p className="mb-4 text-muted-foreground">{label}</p>
    <Button onClick={onAction} className="font-display" size="sm">
      {action} <ArrowRight className="ml-2 h-4 w-4" />
    </Button>
  </div>
);

export default MisTramites;
