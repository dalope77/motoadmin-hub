import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Pencil, Check, X } from "lucide-react";

interface Carrera {
  id: string;
  nombre: string;
  fecha: string;
  lugar: string;
  categorias: string[];
  inscripcion_abierta: boolean;
}

interface EditDraft {
  nombre: string;
  fecha: string;
  lugar: string;
  categorias: string;
}

export default function AdminCarreras() {
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft>({ nombre: "", fecha: "", lugar: "", categorias: "" });
  const [form, setForm] = useState({ nombre: "", fecha: "", lugar: "", categorias: "" });

  const fetchAll = async () => {
    const { data } = await supabase.from("carreras").select("*").order("fecha");
    if (data) setCarreras(data as Carrera[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const addCarrera = async () => {
    if (!form.nombre || !form.fecha || !form.lugar) { toast.error("Completá nombre, fecha y lugar"); return; }
    setAdding(true);
    const { error } = await supabase.from("carreras").insert({
      nombre: form.nombre,
      fecha: form.fecha,
      lugar: form.lugar,
      categorias: form.categorias.split(",").map((c) => c.trim()).filter(Boolean),
    });
    setAdding(false);
    if (error) toast.error(error.message);
    else { toast.success("Carrera creada"); setForm({ nombre: "", fecha: "", lugar: "", categorias: "" }); fetchAll(); }
  };

  const toggleInscripcion = async (c: Carrera) => {
    const { error } = await supabase.from("carreras").update({ inscripcion_abierta: !c.inscripcion_abierta }).eq("id", c.id);
    if (error) toast.error(error.message);
    else fetchAll();
  };

  const deleteCarrera = async (id: string) => {
    if (!confirm("¿Eliminar esta carrera?")) return;
    const { error } = await supabase.from("carreras").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Carrera eliminada"); fetchAll(); }
  };

  const startEdit = (c: Carrera) => {
    setEditingId(c.id);
    setEditDraft({
      nombre: c.nombre,
      fecha: c.fecha,
      lugar: c.lugar,
      categorias: c.categorias.join(", "),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft({ nombre: "", fecha: "", lugar: "", categorias: "" });
  };

  const saveEdit = async (id: string) => {
    if (!editDraft.nombre || !editDraft.fecha || !editDraft.lugar) {
      toast.error("Completá nombre, fecha y lugar");
      return;
    }
    setSavingId(id);
    const { error } = await supabase.from("carreras").update({
      nombre: editDraft.nombre,
      fecha: editDraft.fecha,
      lugar: editDraft.lugar,
      categorias: editDraft.categorias.split(",").map((c) => c.trim()).filter(Boolean),
    }).eq("id", id);
    setSavingId(null);
    if (error) toast.error(error.message);
    else { toast.success("Carrera actualizada"); cancelEdit(); fetchAll(); }
  };

  if (loading) return <Loader2 className="h-6 w-6 animate-spin text-primary" />;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider">Nueva carrera</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label className="text-xs">Nombre</Label><Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></div>
          <div><Label className="text-xs">Fecha</Label><Input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} /></div>
          <div><Label className="text-xs">Lugar</Label><Input value={form.lugar} onChange={(e) => setForm({ ...form, lugar: e.target.value })} /></div>
          <div><Label className="text-xs">Categorías (separadas por coma)</Label><Input value={form.categorias} onChange={(e) => setForm({ ...form, categorias: e.target.value })} placeholder="Superbike, 600cc" /></div>
        </div>
        <Button onClick={addCarrera} disabled={adding} size="sm" className="mt-3 font-display">
          {adding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Agregar
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary">
            <tr>
              <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Fecha</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Carrera</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Lugar</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Categorías</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Inscripción</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {carreras.map((c) => {
              const isEditing = editingId === c.id;
              return (
                <tr key={c.id} className="border-b border-border last:border-0 align-top">
                  <td className="px-4 py-3 text-muted-foreground">
                    {isEditing ? (
                      <Input type="date" value={editDraft.fecha} onChange={(e) => setEditDraft({ ...editDraft, fecha: e.target.value })} className="h-8" />
                    ) : c.fecha}
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {isEditing ? (
                      <Input value={editDraft.nombre} onChange={(e) => setEditDraft({ ...editDraft, nombre: e.target.value })} className="h-8" />
                    ) : c.nombre}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {isEditing ? (
                      <Input value={editDraft.lugar} onChange={(e) => setEditDraft({ ...editDraft, lugar: e.target.value })} className="h-8" />
                    ) : c.lugar}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {isEditing ? (
                      <Input value={editDraft.categorias} onChange={(e) => setEditDraft({ ...editDraft, categorias: e.target.value })} placeholder="Superbike, 600cc" className="h-8" />
                    ) : c.categorias.join(", ")}
                  </td>
                  <td className="px-4 py-3"><Switch checked={c.inscripcion_abierta} onCheckedChange={() => toggleInscripcion(c)} disabled={isEditing} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {isEditing ? (
                        <>
                          <Button size="icon" variant="ghost" onClick={() => saveEdit(c.id)} disabled={savingId === c.id}>
                            {savingId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 text-green-500" />}
                          </Button>
                          <Button size="icon" variant="ghost" onClick={cancelEdit} disabled={savingId === c.id}>
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button size="icon" variant="ghost" onClick={() => startEdit(c)} disabled={editingId !== null}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteCarrera(c.id)} disabled={editingId !== null}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {carreras.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No hay carreras.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
