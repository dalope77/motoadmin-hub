import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { RequisitoDocumentalRow, TipoInscripcionRow } from "@/integrations/supabase/types";

type TipoConRequisitos = TipoInscripcionRow & {
  requisitos_documentales: RequisitoDocumentalRow[];
};

export default function AdminTiposInscripcion() {
  const [tipos, setTipos] = useState<TipoConRequisitos[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [newTipo, setNewTipo] = useState({
    slug: "",
    nombre: "",
    descripcion: "",
    arancel_base: "0",
    permite_cuotas: false,
    max_cuotas: "1",
  });

  const [newReqByTipo, setNewReqByTipo] = useState<
    Record<string, { codigo: string; nombre: string; obligatorio: boolean }>
  >({});

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tipos_inscripcion")
      .select("*, requisitos_documentales(*)")
      .order("nombre");
    if (error) toast.error(error.message);
    else setTipos((data ?? []) as TipoConRequisitos[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateTipo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTipo.slug.trim() || !newTipo.nombre.trim()) {
      toast.error("Completá slug y nombre");
      return;
    }
    setCreating(true);
    const { error } = await supabase.from("tipos_inscripcion").insert({
      slug: newTipo.slug.trim().toLowerCase().replace(/\s+/g, "_"),
      nombre: newTipo.nombre.trim(),
      descripcion: newTipo.descripcion.trim(),
      arancel_base: Number(newTipo.arancel_base) || 0,
      permite_cuotas: newTipo.permite_cuotas,
      max_cuotas: Math.max(1, Number(newTipo.max_cuotas) || 1),
      activo: true,
    });
    setCreating(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Tipo de inscripción creado");
      setNewTipo({ slug: "", nombre: "", descripcion: "", arancel_base: "0", permite_cuotas: false, max_cuotas: "1" });
      load();
    }
  };

  const toggleActivo = async (t: TipoConRequisitos) => {
    const { error } = await supabase
      .from("tipos_inscripcion")
      .update({ activo: !t.activo })
      .eq("id", t.id);
    if (error) toast.error(error.message);
    else load();
  };

  const handleAddRequisito = async (tipoId: string) => {
    const draft = newReqByTipo[tipoId];
    if (!draft?.codigo?.trim() || !draft?.nombre?.trim()) {
      toast.error("Completá código y nombre del requisito");
      return;
    }
    const { error } = await supabase.from("requisitos_documentales").insert({
      tipo_inscripcion_id: tipoId,
      codigo: draft.codigo.trim().toLowerCase().replace(/\s+/g, "_"),
      nombre: draft.nombre.trim(),
      obligatorio: draft.obligatorio,
      orden: 10,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Requisito agregado al checklist");
      setNewReqByTipo({ ...newReqByTipo, [tipoId]: { codigo: "", nombre: "", obligatorio: true } });
      load();
    }
  };

  const handleDeleteRequisito = async (reqId: string) => {
    const { error } = await supabase.from("requisitos_documentales").delete().eq("id", reqId);
    if (error) toast.error(error.message);
    else load();
  };

  if (loading && tipos.length === 0) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreateTipo} className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wider">Nuevo tipo de inscripción</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label className="text-xs">Nombre *</Label>
            <Input
              value={newTipo.nombre}
              onChange={(e) => setNewTipo({ ...newTipo, nombre: e.target.value })}
              placeholder="Ej: Taller Anual"
            />
          </div>
          <div>
            <Label className="text-xs">Slug único *</Label>
            <Input
              value={newTipo.slug}
              onChange={(e) => setNewTipo({ ...newTipo, slug: e.target.value })}
              placeholder="taller_anual"
            />
          </div>
          <div>
            <Label className="text-xs">Arancel base ($)</Label>
            <Input
              type="number"
              value={newTipo.arancel_base}
              onChange={(e) => setNewTipo({ ...newTipo, arancel_base: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Descripción</Label>
            <Input
              value={newTipo.descripcion}
              onChange={(e) => setNewTipo({ ...newTipo, descripcion: e.target.value })}
            />
          </div>
          <div className="flex items-end gap-3">
            <label className="flex items-center gap-2 text-xs">
              <Switch
                checked={newTipo.permite_cuotas}
                onCheckedChange={(v) => setNewTipo({ ...newTipo, permite_cuotas: v })}
              />
              Cuotas
            </label>
            {newTipo.permite_cuotas && (
              <Input
                type="number"
                min={1}
                max={24}
                value={newTipo.max_cuotas}
                onChange={(e) => setNewTipo({ ...newTipo, max_cuotas: e.target.value })}
                className="w-20 h-8 text-xs"
                placeholder="Máx"
              />
            )}
          </div>
        </div>
        <Button type="submit" size="sm" disabled={creating} className="font-display text-xs">
          {creating ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1 h-3.5 w-3.5" />}
          Crear tipo
        </Button>
      </form>

      <div className="space-y-4">
        {tipos.map((t) => {
          const reqDraft = newReqByTipo[t.id] ?? { codigo: "", nombre: "", obligatorio: true };
          return (
            <div key={t.id} className="rounded-lg border border-border bg-card p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-display font-semibold">{t.nombre}</h4>
                    <Badge variant="outline" className="text-[10px] font-mono">{t.slug}</Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      ${Number(t.arancel_base).toLocaleString("es-AR")}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{t.descripcion}</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span>{t.activo ? "Activo" : "Inactivo"}</span>
                  <Switch checked={t.activo} onCheckedChange={() => toggleActivo(t)} />
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Checklist documental</p>
                {(t.requisitos_documentales ?? []).map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded border border-border px-3 py-1.5 text-xs">
                    <div>
                      <span className="font-medium">{r.nombre}</span>
                      <span className="ml-2 font-mono text-muted-foreground">({r.codigo})</span>
                      {r.obligatorio && <Badge variant="outline" className="ml-2 text-[10px]">Obligatorio</Badge>}
                    </div>
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDeleteRequisito(r.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                ))}

                <div className="flex flex-wrap gap-2 pt-2">
                  <Input
                    placeholder="Código (ej. certificado)"
                    value={reqDraft.codigo}
                    onChange={(e) =>
                      setNewReqByTipo({ ...newReqByTipo, [t.id]: { ...reqDraft, codigo: e.target.value } })
                    }
                    className="h-8 w-44 text-xs"
                  />
                  <Input
                    placeholder="Nombre visible del documento"
                    value={reqDraft.nombre}
                    onChange={(e) =>
                      setNewReqByTipo({ ...newReqByTipo, [t.id]: { ...reqDraft, nombre: e.target.value } })
                    }
                    className="h-8 flex-1 min-w-[180px] text-xs"
                  />
                  <label className="flex items-center gap-1.5 text-xs">
                    <Switch
                      checked={reqDraft.obligatorio}
                      onCheckedChange={(v) =>
                        setNewReqByTipo({ ...newReqByTipo, [t.id]: { ...reqDraft, obligatorio: v } })
                      }
                    />
                    Obligatorio
                  </label>
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => handleAddRequisito(t.id)}>
                    <Plus className="mr-1 h-3 w-3" /> Agregar
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
