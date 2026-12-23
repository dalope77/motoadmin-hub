import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { AlertTriangle, Bell, CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useSignedUrl } from "@/hooks/use-signed-url";
import { ESTADO_PAGO_LABELS } from "@/schemas/inscripcion.schema";
import { conciliarPagoAdmin } from "@/services/inscripciones.service";
import type { PagoRow } from "@/integrations/supabase/types";

interface PagoConInscripcion extends PagoRow {
  inscripciones: {
    codigo_unico: string;
    monto_total: number;
    saldo_pendiente: number;
    inscriptos: { nombre: string; apellido: string; dni: string } | null;
  } | null;
}

function ComprobanteLink({ path }: { path: string | null }) {
  const url = useSignedUrl("comprobantes", path);
  if (!path) return <span className="text-xs text-muted-foreground">—</span>;
  if (!url) return <span className="text-xs text-muted-foreground">Cargando...</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary underline">
      Ver comprobante
    </a>
  );
}

export default function AdminPagos() {
  const [pagos, setPagos] = useState<PagoConInscripcion[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [sendingAlerts, setSendingAlerts] = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState<Record<string, string>>({});

  const handleCheckVencimientos = async () => {
    setSendingAlerts(true);
    try {
      const { data, error } = await supabase.functions.invoke("check-vencimientos");
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast.success(`Alertas enviadas: ${data.notificadas} de ${data.encontradas} vencimientos próximos`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error enviando alertas");
    } finally {
      setSendingAlerts(false);
    }
  };

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("pagos")
      .select("*, inscripciones(codigo_unico, monto_total, saldo_pendiente, inscriptos(nombre, apellido, dni))")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setPagos((data ?? []) as PagoConInscripcion[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleConciliar = async (pago: PagoConInscripcion, estado: "aprobado" | "rechazado") => {
    const motivo = motivoRechazo[pago.id]?.trim();
    if (estado === "rechazado" && !motivo) {
      toast.error("Indicá el motivo de rechazo del pago.");
      return;
    }
    setProcessingId(pago.id);
    try {
      await conciliarPagoAdmin(pago.id, estado, motivo);
      toast.success(`Pago ${estado === "aprobado" ? "conciliado" : "rechazado"} correctamente`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error conciliando pago");
    } finally {
      setProcessingId(null);
    }
  };

  const todayIso = new Date().toISOString().split("T")[0];

  if (loading && pagos.length === 0) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Conciliación de pagos totales, parciales y cuotas. Al aprobar, se recalcula automáticamente el saldo pendiente.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleCheckVencimientos} disabled={sendingAlerts}>
            {sendingAlerts ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Bell className="mr-1 h-4 w-4" />}
            Alertar vencimientos
          </Button>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="mr-1 h-4 w-4" /> Actualizar
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary">
            <tr>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Inscripción</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Monto / Cuota</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Método / Ref</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Comprobante</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Estado</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Conciliación</th>
            </tr>
          </thead>
          <tbody>
            {pagos.map((p) => {
              const vencido =
                p.estado !== "aprobado" && p.fecha_vencimiento && p.fecha_vencimiento < todayIso;
              return (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-primary">
                      {p.inscripciones?.codigo_unico ?? "-"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.inscripciones?.inscriptos?.nombre} {p.inscripciones?.inscriptos?.apellido}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">${Number(p.monto).toLocaleString("es-AR")}</div>
                    <div className="text-xs text-muted-foreground">
                      Cuota {p.cuota_numero}/{p.total_cuotas}
                    </div>
                    {vencido && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-destructive">
                        <AlertTriangle className="h-3 w-3" /> Vencido ({p.fecha_vencimiento})
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="capitalize font-medium">{p.metodo}</div>
                    <div className="text-muted-foreground">{p.nro_referencia || p.banco || "Sin ref."}</div>
                  </td>
                  <td className="px-4 py-3">
                    <ComprobanteLink path={p.comprobante_path} />
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={p.estado === "rechazado" ? "destructive" : p.estado === "aprobado" ? "default" : "secondary"}>
                      {ESTADO_PAGO_LABELS[p.estado]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {p.estado !== "aprobado" && (
                      <div className="flex flex-col gap-2">
                        <Input
                          placeholder="Motivo si rechaza..."
                          value={motivoRechazo[p.id] ?? ""}
                          onChange={(e) => setMotivoRechazo({ ...motivoRechazo, [p.id]: e.target.value })}
                          className="h-7 text-xs"
                        />
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            disabled={processingId === p.id}
                            onClick={() => handleConciliar(p, "aprobado")}
                            className="h-7 text-xs"
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Aprobar
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={processingId === p.id}
                            onClick={() => handleConciliar(p, "rechazado")}
                            className="h-7 text-xs"
                          >
                            <XCircle className="mr-1 h-3 w-3" /> Rechazar
                          </Button>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {pagos.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No hay pagos registrados todavía.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
