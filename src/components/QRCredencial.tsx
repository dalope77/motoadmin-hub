import { QRCodeCanvas } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useRef } from "react";

export interface QRCredencialData {
  numero?: string | number | null;
  categoria?: string | null;
  nombre: string;
  tramite_id: string;
}

interface QRCredencialProps {
  data: QRCredencialData;
  size?: number;
}

export default function QRCredencial({ data, size = 220 }: QRCredencialProps) {
  const ref = useRef<HTMLDivElement>(null);
  const payload = JSON.stringify(data);

  const downloadPng = () => {
    const canvas = ref.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `credencial-${data.numero ?? "piloto"}.png`;
    a.click();
  };

  return (
    <div className="rounded-lg border border-border bg-card p-6 text-center">
      <div ref={ref} className="mx-auto inline-block rounded-md bg-white p-3">
        <QRCodeCanvas value={payload} size={size} level="M" includeMargin={false} />
      </div>
      <div className="mt-4 space-y-1">
        <p className="font-display text-xl font-bold text-foreground">{data.nombre}</p>
        <p className="text-sm text-muted-foreground">
          {data.categoria ?? "Sin categoría"}
          {data.numero ? ` · #${data.numero}` : ""}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={downloadPng} className="mt-4 font-display text-xs">
        <Download className="mr-1 h-3 w-3" /> Descargar QR
      </Button>
    </div>
  );
}
