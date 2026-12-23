import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle } from "lucide-react";

export interface DomicilioData {
  calle: string;
  numero: string;
  esDepto: boolean;
  piso: string;
  depto: string;
  esBarrioCerrado: boolean;
  nombreBarrio: string;
  nroLote: string;
}

export const EMPTY_DOMICILIO: DomicilioData = {
  calle: "",
  numero: "",
  esDepto: false,
  piso: "",
  depto: "",
  esBarrioCerrado: false,
  nombreBarrio: "",
  nroLote: "",
};

export function formatDomicilio(d: DomicilioData): string {
  const parts: string[] = [];
  const base = [d.calle.trim(), d.numero.trim()].filter(Boolean).join(" ");
  if (base) parts.push(base);
  if (d.esDepto) {
    const deptoPart = [
      d.piso.trim() ? `Piso ${d.piso.trim()}` : "",
      d.depto.trim() ? `Depto ${d.depto.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (deptoPart) parts.push(deptoPart);
  }
  if (d.esBarrioCerrado) {
    const barrioPart = [
      d.nombreBarrio.trim() ? `Barrio ${d.nombreBarrio.trim()}` : "",
      d.nroLote.trim() ? `Lote ${d.nroLote.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (barrioPart) parts.push(barrioPart);
  }
  return parts.join(", ");
}

interface DomicilioFieldsProps {
  idPrefix?: string;
  value: string;
  onChange: (formatted: string) => void;
  error?: string;
  required?: boolean;
  className?: string;
}

export default function DomicilioFields({
  idPrefix = "domicilio",
  value,
  onChange,
  error,
  required = true,
  className = "",
}: DomicilioFieldsProps) {
  const [data, setData] = useState<DomicilioData>(EMPTY_DOMICILIO);

  // Si el padre resetea value a "" limpiamos los subcampos
  useEffect(() => {
    if (!value) {
      setData(EMPTY_DOMICILIO);
    }
  }, [value]);

  const update = (patch: Partial<DomicilioData>) => {
    const next = { ...data, ...patch };
    setData(next);
    onChange(formatDomicilio(next));
  };

  const errInput = error
    ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5"
    : "";

  return (
    <div className={`space-y-2.5 rounded-md border p-3 ${error ? "border-destructive/60 bg-destructive/5" : "border-border/70 bg-secondary/15"} ${className}`}>
      <p className={`text-xs font-semibold ${error ? "text-destructive" : "text-foreground"}`}>
        Domicilio {required ? "*" : "(Opcional)"}
      </p>

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <Label htmlFor={`${idPrefix}-calle`} className="text-[11px]">
            Calle {required ? "*" : ""}
          </Label>
          <Input
            id={`${idPrefix}-calle`}
            value={data.calle}
            onChange={(e) => update({ calle: e.target.value })}
            placeholder="Ej: Av. Libertador"
            aria-invalid={!!error}
            className={`h-9 text-xs ${errInput}`}
          />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-numero`} className="text-[11px]">
            N° {required ? "*" : ""}
          </Label>
          <Input
            id={`${idPrefix}-numero`}
            value={data.numero}
            onChange={(e) => update({ numero: e.target.value })}
            placeholder="Ej: 1234"
            aria-invalid={!!error}
            className={`h-9 text-xs ${errInput}`}
          />
        </div>
      </div>

      {/* Opciones condicionales: Departamento / Barrio Cerrado */}
      <div className="flex flex-wrap gap-4 pt-0.5 text-xs">
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={data.esDepto}
            onChange={(e) => update({ esDepto: e.target.checked, ...(e.target.checked ? {} : { piso: "", depto: "" }) })}
            className="rounded border-border accent-primary"
          />
          <span>Es Departamento</span>
        </label>
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={data.esBarrioCerrado}
            onChange={(e) =>
              update({
                esBarrioCerrado: e.target.checked,
                ...(e.target.checked ? {} : { nombreBarrio: "", nroLote: "" }),
              })
            }
            className="rounded border-border accent-primary"
          />
          <span>Es Barrio Cerrado</span>
        </label>
      </div>

      {data.esDepto && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor={`${idPrefix}-piso`} className="text-[11px]">Piso</Label>
            <Input
              id={`${idPrefix}-piso`}
              value={data.piso}
              onChange={(e) => update({ piso: e.target.value })}
              placeholder="Ej: 3"
              className="h-8 text-xs"
            />
          </div>
          <div>
            <Label htmlFor={`${idPrefix}-depto`} className="text-[11px]">Departamento</Label>
            <Input
              id={`${idPrefix}-depto`}
              value={data.depto}
              onChange={(e) => update({ depto: e.target.value })}
              placeholder="Ej: B"
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}

      {data.esBarrioCerrado && (
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <Label htmlFor={`${idPrefix}-barrio`} className="text-[11px]">Nombre del Barrio</Label>
            <Input
              id={`${idPrefix}-barrio`}
              value={data.nombreBarrio}
              onChange={(e) => update({ nombreBarrio: e.target.value })}
              placeholder="Ej: Las Lomas"
              className="h-8 text-xs"
            />
          </div>
          <div>
            <Label htmlFor={`${idPrefix}-lote`} className="text-[11px]">N° de Lote</Label>
            <Input
              id={`${idPrefix}-lote`}
              value={data.nroLote}
              onChange={(e) => update({ nroLote: e.target.value })}
              placeholder="Ej: 42"
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}

      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
