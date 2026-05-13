import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, CalendarIcon } from "lucide-react";
import { TRAMITE_CONFIG, type TramitePeriod, type TramiteType } from "@/lib/tramite-types";

export default function AdminPeriods() {
  const [periods, setPeriods] = useState<TramitePeriod[]>([]);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    fetchPeriods();
  }, []);

  const fetchPeriods = async () => {
    const { data } = await supabase.from("tramite_periods").select("*").order("tramite_type");
    if (data) setPeriods(data as unknown as TramitePeriod[]);
  };

  const updatePeriod = async (id: string, updates: Partial<TramitePeriod>) => {
    setSaving(id);
    const { error } = await supabase.from("tramite_periods").update(updates).eq("id", id);
    setSaving(null);
    if (error) toast.error(error.message);
    else {
      toast.success("Período actualizado");
      fetchPeriods();
    }
  };

  const handleDateChange = (id: string, field: "open_date" | "close_date", value: string) => {
    const parsed = value ? new Date(value) : null;
    if (parsed && isNaN(parsed.getTime())) return;
    setPeriods((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, [field]: parsed ? parsed.toISOString() : "" } : p
      )
    );
  };

  const saveDates = (period: TramitePeriod) => {
    if (!period.open_date || !period.close_date) {
      toast.error("Las fechas no pueden estar vacías");
      return;
    }
    updatePeriod(period.id, {
      open_date: period.open_date,
      close_date: period.close_date,
    });
  };

  const formatDateForInput = (isoDate: string) => {
    if (!isoDate) return "";
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return "";
    // Convert to local YYYY-MM-DDTHH:mm for datetime-local input
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  return (
    <div className="space-y-4">
      {periods.map((period) => {
        const config = TRAMITE_CONFIG[period.tramite_type as TramiteType];
        const isOpen = period.active && new Date() >= new Date(period.open_date) && new Date() <= new Date(period.close_date);

        return (
          <div key={period.id} className="rounded-lg border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  {config?.label || period.tramite_type}
                </h3>
                <p className="text-xs text-muted-foreground">{config?.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium ${isOpen ? "text-green-500" : "text-muted-foreground"}`}>
                  {isOpen ? "● Abierto" : "● Cerrado"}
                </span>
                <Switch
                  checked={period.active}
                  onCheckedChange={(checked) => updatePeriod(period.id, { active: checked })}
                  disabled={saving === period.id}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs text-muted-foreground">Apertura</Label>
                <Input
                  type="datetime-local"
                  value={formatDateForInput(period.open_date)}
                  onChange={(e) => handleDateChange(period.id, "open_date", e.target.value)}
                  className="text-sm"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Cierre</Label>
                <Input
                  type="datetime-local"
                  value={formatDateForInput(period.close_date)}
                  onChange={(e) => handleDateChange(period.id, "close_date", e.target.value)}
                  className="text-sm"
                />
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => saveDates(period)} disabled={saving === period.id} className="font-display text-xs">
                {saving === period.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Guardar fechas"}
              </Button>
            </div>
          </div>
        );
      })}

      {periods.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">No hay períodos configurados.</p>
      )}
    </div>
  );
}
