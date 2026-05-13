import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, Sparkles, Banknote, CreditCard } from "lucide-react";
import { toast } from "sonner";
import DocumentUpload from "@/components/DocumentUpload";

export type MedioPago = "efectivo" | "transferencia";

export interface DatosPago {
  monto?: number | null;
  pagador?: string | null;
  nro_transaccion?: string | null;
  banco?: string | null;
  cuenta?: string | null;
  fecha?: string | null;
}

interface PaymentSectionProps {
  userId: string;
  fileNamePrefix: string;
  medioPago: MedioPago | null;
  setMedioPago: (m: MedioPago) => void;
  comprobantePath: string | null;
  setComprobantePath: (p: string | null) => void;
  datosPago: DatosPago;
  setDatosPago: (d: DatosPago) => void;
}

export default function PaymentSection({
  userId,
  fileNamePrefix,
  medioPago,
  setMedioPago,
  comprobantePath,
  setComprobantePath,
  datosPago,
  setDatosPago,
}: PaymentSectionProps) {
  const [ocrLoading, setOcrLoading] = useState(false);

  const runOcr = async (path: string) => {
    setOcrLoading(true);
    try {
      const { data: signed } = await supabase.storage
        .from("comprobantes")
        .createSignedUrl(path, 600);
      if (!signed?.signedUrl) {
        toast.error("No se pudo leer el comprobante.");
        return;
      }
      const { data, error } = await supabase.functions.invoke("ocr-comprobante", {
        body: { imageUrl: signed.signedUrl },
      });
      if (error) {
        toast.error(error.message || "Error al analizar comprobante.");
        return;
      }
      const datos = (data as { datos?: DatosPago })?.datos;
      if (datos) {
        setDatosPago({ ...datosPago, ...datos });
        toast.success("Datos del comprobante leídos. Revisalos antes de enviar.");
      }
    } finally {
      setOcrLoading(false);
    }
  };

  const updateField = (key: keyof DatosPago, value: string) => {
    setDatosPago({
      ...datosPago,
      [key]: key === "monto" ? (value ? Number(value) : null) : value,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="mb-2 block text-sm font-medium">Medio de pago</Label>
        <RadioGroup
          value={medioPago ?? ""}
          onValueChange={(v) => setMedioPago(v as MedioPago)}
          className="grid grid-cols-2 gap-3"
        >
          <label
            htmlFor="pago-efectivo"
            className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${
              medioPago === "efectivo" ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            <RadioGroupItem value="efectivo" id="pago-efectivo" />
            <Banknote className="h-4 w-4" /> Efectivo
          </label>
          <label
            htmlFor="pago-transferencia"
            className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${
              medioPago === "transferencia" ? "border-primary bg-primary/5" : "border-border"
            }`}
          >
            <RadioGroupItem value="transferencia" id="pago-transferencia" />
            <CreditCard className="h-4 w-4" /> Transferencia
          </label>
        </RadioGroup>
        {medioPago === "efectivo" && (
          <p className="mt-2 text-xs text-muted-foreground">
            Tu pago quedará marcado como <strong>pendiente</strong> para administración hasta confirmar la entrega.
          </p>
        )}
      </div>

      {medioPago === "transferencia" && (
        <div className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
          <DocumentUpload
            bucket="comprobantes"
            userId={userId}
            value={comprobantePath}
            fileNamePrefix={fileNamePrefix}
            label="Foto del comprobante de transferencia"
            helper="JPG/PNG, hasta 10 MB. Los datos se cargan automáticamente."
            onUploaded={async (path) => {
              setComprobantePath(path);
              await runOcr(path);
            }}
            onRemoved={() => {
              setComprobantePath(null);
              setDatosPago({});
            }}
          />

          {comprobantePath && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Datos del pago
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => runOcr(comprobantePath)}
                  disabled={ocrLoading}
                  className="font-display text-xs"
                >
                  {ocrLoading ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="mr-1 h-3 w-3" />
                  )}
                  Releer con IA
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Monto</Label>
                  <Input
                    type="number"
                    value={datosPago.monto ?? ""}
                    onChange={(e) => updateField("monto", e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label className="text-xs">N° de transacción</Label>
                  <Input
                    value={datosPago.nro_transaccion ?? ""}
                    onChange={(e) => updateField("nro_transaccion", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Pagador</Label>
                  <Input
                    value={datosPago.pagador ?? ""}
                    onChange={(e) => updateField("pagador", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Banco</Label>
                  <Input
                    value={datosPago.banco ?? ""}
                    onChange={(e) => updateField("banco", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Cuenta / CBU / Alias</Label>
                  <Input
                    value={datosPago.cuenta ?? ""}
                    onChange={(e) => updateField("cuenta", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Fecha</Label>
                  <Input
                    type="date"
                    value={datosPago.fecha ?? ""}
                    onChange={(e) => updateField("fecha", e.target.value)}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
