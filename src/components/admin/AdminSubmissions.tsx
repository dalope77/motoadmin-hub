import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, Eye, QrCode } from "lucide-react";
import { TRAMITE_CONFIG, type TramiteType } from "@/lib/tramite-types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSignedUrl } from "@/hooks/use-signed-url";

interface Submission {
  id: string;
  tramite_type: TramiteType;
  status: string;
  data: Record<string, string>;
  created_at: string | null;
  medio_pago: string | null;
  comprobante_url: string | null;
  datos_pago: Record<string, unknown> | null;
  pago_status: string | null;
  documento_status: string | null;
  qr_payload: Record<string, unknown> | null;
  profiles: {
    id: string;
    nombre: string;
    apellido: string;
    dni: string;
    dni_anverso_url: string | null;
    dni_reverso_url: string | null;
  } | null;
  categories: { name: string } | null;
  number_reservation?: { number: number } | null;
}

function StatusBadge({ value, kind }: { value: string | null; kind: "doc" | "pago" }) {
  if (!value || value === "pendiente" || value === "pendiente_efectivo") {
    return (
      <Badge variant="secondary" className="font-display text-[10px]">
        <Clock className="mr-1 h-3 w-3" />
        {kind === "pago" && value === "pendiente_efectivo" ? "Efectivo pendiente" : "Pendiente"}
      </Badge>
    );
  }
  if (value === "aprobado" || value === "no_aplica") {
    return (
      <Badge className="bg-green-500/10 text-green-500 border-green-500/20 font-display text-[10px]">
        <CheckCircle className="mr-1 h-3 w-3" />
        {value === "no_aplica" ? "N/A" : "OK"}
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="font-display text-[10px]">
      <XCircle className="mr-1 h-3 w-3" /> Rechazado
    </Badge>
  );
}

function ImagePreview({ bucket, path, label }: { bucket: string; path: string | null; label: string }) {
  const url = useSignedUrl(bucket, path);
  if (!path) return <p className="text-xs text-muted-foreground">{label}: no cargado</p>;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={label} className="h-40 w-full rounded-md border border-border object-cover" />
        </a>
      ) : (
        <div className="h-40 w-full animate-pulse rounded-md bg-muted" />
      )}
    </div>
  );
}

export default function AdminSubmissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [processing, setProcessing] = useState<string | null>(null);
  const [detail, setDetail] = useState<Submission | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    const { data } = await supabase
      .from("tramite_submissions")
      .select(
        "id, tramite_type, status, data, created_at, medio_pago, comprobante_url, datos_pago, pago_status, documento_status, qr_payload, profiles(id, nombre, apellido, dni, dni_anverso_url, dni_reverso_url), categories(name)"
      )
      .order("created_at", { ascending: false });
    if (data) setSubmissions(data as unknown as Submission[]);
  };

  const updateField = async (s: Submission, patch: Record<string, unknown>) => {
    setProcessing(s.id);
    const { error } = await supabase.from("tramite_submissions").update(patch as never).eq("id", s.id);
    setProcessing(null);
    if (error) {
      toast.error(error.message);
      return false;
    }
    toast.success("Actualizado");
    await fetchSubmissions();
    return true;
  };

  const generateQR = async (s: Submission) => {
    if (s.documento_status !== "aprobado") {
      toast.error("Validá el documento primero");
      return;
    }
    if (s.pago_status !== "aprobado" && s.pago_status !== "no_aplica") {
      toast.error("Confirmá el pago primero");
      return;
    }
    const payload = {
      tramite_id: s.id,
      nombre: `${s.profiles?.nombre ?? ""} ${s.profiles?.apellido ?? ""}`.trim(),
      categoria: s.categories?.name ?? null,
      numero: (s.data as Record<string, string>)?.numero ?? null,
      fecha: new Date().toISOString(),
    };
    const ok = await updateField(s, {
      status: "approved",
      qr_payload: payload,
      qr_generated_at: new Date().toISOString(),
    });
    if (ok) {
      toast.success("Inscripción aprobada y QR generado");
      setDetail(null);
    }
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-secondary">
          <tr>
            <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Piloto</th>
            <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Trámite</th>
            <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Documento</th>
            <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Pago</th>
            <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">QR</th>
            <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((s) => (
            <tr key={s.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium text-foreground">
                {s.profiles?.nombre} {s.profiles?.apellido}
                <span className="ml-2 text-xs text-muted-foreground">DNI: {s.profiles?.dni}</span>
              </td>
              <td className="px-4 py-3">
                <Badge variant="outline" className="font-display text-[10px]">
                  {TRAMITE_CONFIG[s.tramite_type]?.label || s.tramite_type}
                </Badge>
                {s.categories?.name && (
                  <p className="mt-1 text-xs text-muted-foreground">{s.categories.name}</p>
                )}
              </td>
              <td className="px-4 py-3"><StatusBadge value={s.documento_status} kind="doc" /></td>
              <td className="px-4 py-3">
                <StatusBadge value={s.pago_status} kind="pago" />
                {s.medio_pago && (
                  <p className="mt-1 text-xs text-muted-foreground capitalize">{s.medio_pago}</p>
                )}
              </td>
              <td className="px-4 py-3">
                {s.qr_payload ? (
                  <Badge className="bg-primary/10 text-primary border-primary/20 font-display text-[10px]">
                    <QrCode className="mr-1 h-3 w-3" /> Generado
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </td>
              <td className="px-4 py-3">
                <Button size="sm" variant="outline" onClick={() => setDetail(s)} className="font-display text-xs">
                  <Eye className="mr-1 h-3 w-3" /> Revisar
                </Button>
              </td>
            </tr>
          ))}
          {submissions.length === 0 && (
            <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No hay trámites enviados.</td></tr>
          )}
        </tbody>
      </table>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {detail.profiles?.nombre} {detail.profiles?.apellido} —{" "}
                  {TRAMITE_CONFIG[detail.tramite_type]?.label}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {/* Documento */}
                <section>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                      Documento de Identidad
                    </h4>
                    <StatusBadge value={detail.documento_status} kind="doc" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ImagePreview bucket="documentos" path={detail.profiles?.dni_anverso_url ?? null} label="DNI Anverso" />
                    <ImagePreview bucket="documentos" path={detail.profiles?.dni_reverso_url ?? null} label="DNI Reverso" />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" disabled={processing === detail.id} onClick={() => updateField(detail, { documento_status: "aprobado" })} className="font-display text-xs">
                      <CheckCircle className="mr-1 h-3 w-3" /> Aprobar documento
                    </Button>
                    <Button size="sm" variant="destructive" disabled={processing === detail.id} onClick={() => updateField(detail, { documento_status: "rechazado" })} className="font-display text-xs">
                      <XCircle className="mr-1 h-3 w-3" /> Rechazar
                    </Button>
                  </div>
                </section>

                {/* Pago */}
                {detail.medio_pago && (
                  <section>
                    <div className="mb-2 flex items-center justify-between">
                      <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Pago — {detail.medio_pago}
                      </h4>
                      <StatusBadge value={detail.pago_status} kind="pago" />
                    </div>
                    {detail.medio_pago === "transferencia" ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        <ImagePreview bucket="comprobantes" path={detail.comprobante_url} label="Comprobante" />
                        <div className="space-y-1 text-xs">
                          {Object.entries(detail.datos_pago ?? {}).map(([k, v]) => (
                            <p key={k}>
                              <span className="text-muted-foreground">{k}: </span>
                              <span className="text-foreground">{String(v ?? "—")}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Pago en efectivo. Confirmá una vez recibido el dinero.
                      </p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" disabled={processing === detail.id} onClick={() => updateField(detail, { pago_status: "aprobado" })} className="font-display text-xs">
                        <CheckCircle className="mr-1 h-3 w-3" /> Marcar pago recibido
                      </Button>
                      <Button size="sm" variant="destructive" disabled={processing === detail.id} onClick={() => updateField(detail, { pago_status: "rechazado" })} className="font-display text-xs">
                        <XCircle className="mr-1 h-3 w-3" /> Rechazar
                      </Button>
                    </div>
                  </section>
                )}

                {/* Aprobar e generar QR */}
                <section className="rounded-md border border-primary/30 bg-primary/5 p-4">
                  <p className="mb-2 text-sm text-foreground">
                    Cuando el documento y el pago estén aprobados, generá el QR de credencial.
                  </p>
                  <Button onClick={() => generateQR(detail)} disabled={processing === detail.id} className="font-display">
                    <QrCode className="mr-2 h-4 w-4" /> Aprobar inscripción y generar QR
                  </Button>
                </section>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
