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

  const initializeOfficialCalendar = async () => {
    if (!confirm("Esto eliminará las carreras actuales y cargará el calendario oficial 2026. ¿Continuar?")) return;
    setLoading(true);
    
    // 1. Limpiar carreras actuales
    await supabase.from("carreras").delete().neq("id", "00000000-0000-0000-0000-000000000000");

    const officialRaces = [
      // CAV (Velocidad)
      { nombre: "1° FECHA CAV - TERMAS DE RIO HONDO", fecha: "2026-04-05", lugar: "Santiago del Estero", categorias: ["CAV", "Velocidad"], inscripcion_abierta: true },
      { nombre: "2° FECHA CAV - TOAY", fecha: "2026-05-24", lugar: "La Pampa", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
      { nombre: "3° FECHA CAV - SAN NICOLAS", fecha: "2026-06-21", lugar: "Buenos Aires", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
      { nombre: "4° FECHA CAV - AUTODROMO DE CONCORDIA", fecha: "2026-08-09", lugar: "Entre Ríos", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
      { nombre: "5° FECHA CAV - VILLICUM", fecha: "2026-09-06", lugar: "San Juan", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
      { nombre: "6° FECHA CAV - TERMAS DE RIO HONDO", fecha: "2026-10-11", lugar: "Santiago del Estero", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
      { nombre: "7° FECHA CAV - VILLICUM", fecha: "2026-11-15", lugar: "San Juan", categorias: ["CAV", "Velocidad"], inscripcion_abierta: false },
      
      // MX (Motocross)
      { nombre: "1° FECHA MXA - WMX/MINI - LAS BARDAS", fecha: "2026-04-12", lugar: "Neuquén", categorias: ["MX", "Motocross"], inscripcion_abierta: true },
      { nombre: "2° FECHA MXA - WMX - DOLORES", fecha: "2026-05-10", lugar: "Buenos Aires", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
      { nombre: "3° FECHA MXA - MINI - Gral. ALVEAR", fecha: "2026-06-07", lugar: "Mendoza", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
      { nombre: "4° FECHA MXA - WMX - SAN JUAN", fecha: "2026-07-12", lugar: "San Juan", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
      { nombre: "5° FECHA MXA - MINI - CAMPANAS DE ROSARIO", fecha: "2026-08-09", lugar: "Catamarca", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
      { nombre: "6° FECHA MXA - WMX - EL DORADO", fecha: "2026-09-06", lugar: "Misiones", categorias: ["MX", "Motocross"], inscripcion_abierta: false },
      
      // Enduro
      { nombre: "ENDURO DEL VERANO 2026", fecha: "2026-02-22", lugar: "Villa Gesell, Buenos Aires", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "1° FECHA ENDURO - FECHA DOBLE", fecha: "2026-03-29", lugar: "Santa María, Córdoba", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "2° FECHA ENDURO - FECHA DOBLE", fecha: "2026-04-26", lugar: "Rincón, Neuquén", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "3° FECHA ENDURO - FECHA SIMPLE", fecha: "2026-06-14", lugar: "Metán, Salta", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "4° FECHA ENDURO - FECHA DOBLE", fecha: "2026-07-19", lugar: "Aguilares, Tucumán", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "5° FECHA ENDURO - FECHA SIMPLE", fecha: "2026-08-23", lugar: "San Juan", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "6° FECHA ENDURO - FECHA DOBLE", fecha: "2026-09-27", lugar: "Tupungato, Mendoza", categorias: ["Enduro"], inscripcion_abierta: false },
      { nombre: "7° FECHA ENDURO - FECHA DOBLE", fecha: "2026-11-15", lugar: "S.C. Bariloche, Río Negro", categorias: ["Enduro"], inscripcion_abierta: false }
    ];

    const { error } = await supabase.from("carreras").insert(officialRaces);
    if (error) toast.error(error.message);
    else {
      toast.success("Calendario oficial 2026 cargado con éxito");
      fetchAll();
    }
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
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider">Nueva carrera</h3>
          <Button variant="outline" size="sm" onClick={initializeOfficialCalendar} className="text-[10px] text-accent border-accent hover:bg-accent/10">
            Sincronizar Calendario Oficial 2026
          </Button>
        </div>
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
