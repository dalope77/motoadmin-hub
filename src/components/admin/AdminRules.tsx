import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Save, Send, CheckCircle2, History, AlertTriangle } from "lucide-react";
import { CategoriaRegla, fetchTodasLasReglas } from "@/lib/rules";

const AdminRules = () => {
  const [rules, setRules] = useState<CategoriaRegla[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<CategoriaRegla>>({});

  useEffect(() => {
    loadRules();
  }, []);

  const initializeRules = async () => {
    setLoading(true);
    const initialRules = [
      { slug: 'superbike', nombre: 'Superbike (Pro/Stock)', edad_minima: 16, descripcion: 'Categoría reina de velocidad.', status: 'published' },
      { slug: '600cc', nombre: '600cc Supersport', edad_minima: 15, descripcion: 'Categoría de alta cilindrada.', status: 'published' },
      { slug: '250cc', nombre: '250cc / GP3', edad_minima: 14, descripcion: 'Categoría de iniciación.', status: 'published' },
      { slug: 'mx1', nombre: 'Motocross MX1', edad_minima: 16, descripcion: 'Cilindrada mayor en Motocross.', status: 'published' }
    ];
    const { error } = await supabase.from('categoria_reglas').upsert(initialRules, { onConflict: 'slug' });
    if (error) toast.error(error.message);
    else {
      toast.success("Reglas inicializadas");
      loadRules();
    }
    setLoading(false);
  };

  const loadRules = async () => {
    setLoading(true);
    const data = await fetchTodasLasReglas();
    setRules(data);
    setLoading(false);
  };

  const startEditing = (rule: CategoriaRegla) => {
    setEditingId(rule.id || null);
    setEditValues(rule);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValues({});
  };

  const handleUpdate = async (id: string, newStatus?: 'draft' | 'pending_approval' | 'published') => {
    setLoading(true);
    const updates = { 
      ...editValues, 
      status: newStatus || 'pending_approval',
      updated_at: new Date().toISOString()
    };
    
    // Cleanup internal values before saving
    delete updates.id;

    const { error } = await supabase
      .from('categoria_reglas')
      .update(updates)
      .eq('id', id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(newStatus === 'published' ? "Regla publicada con éxito" : "Cambios guardados como pendiente de aprobación");
      setEditingId(null);
      loadRules();
    }
    setLoading(false);
  };

  const publishRule = async (id: string) => {
    setLoading(true);
    const { error } = await supabase
      .from('categoria_reglas')
      .update({ status: 'published', updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) toast.error(error.message);
    else {
      toast.success("Regla publicada");
      loadRules();
    }
    setLoading(false);
  };

  if (loading && rules.length === 0) return <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold uppercase tracking-wider">Gestión de Reglas de Categoría</h2>
        <div className="flex gap-2">
          {rules.length === 0 && (
            <Button variant="outline" size="sm" onClick={initializeRules} className="text-accent border-accent hover:bg-accent/10">
              Inicializar Reglas
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={loadRules}><History size={16} className="mr-2" /> Actualizar</Button>
        </div>
      </div>

      <div className="grid gap-4">
        {rules.map((rule) => (
          <div key={rule.id} className={`rounded-lg border p-4 transition-all ${editingId === rule.id ? 'border-primary ring-1 ring-primary' : 'border-border bg-card/50'}`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-foreground uppercase">{rule.nombre}</h3>
                  <Badge variant={rule.status === 'published' ? 'secondary' : rule.status === 'pending_approval' ? 'outline' : 'ghost'} className="text-[10px] uppercase">
                    {rule.status === 'published' ? 'Publicado' : rule.status === 'pending_approval' ? 'Pendiente' : 'Borrador'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{rule.descripcion}</p>
              </div>
              
              {editingId !== rule.id && (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => startEditing(rule)}>Editar</Button>
                  {rule.status !== 'published' && (
                    <Button variant="secondary" size="sm" onClick={() => publishRule(rule.id!)}>
                      <CheckCircle2 size={14} className="mr-1" /> Publicar
                    </Button>
                  )}
                </div>
              )}
            </div>

            {editingId === rule.id ? (
              <div className="grid gap-4 sm:grid-cols-2 mt-4 bg-background/50 p-4 rounded-md border border-border/50">
                <div className="space-y-2">
                  <Label className="text-xs">Edad Mínima</Label>
                  <Input 
                    type="number" 
                    value={editValues.edad_minima || ""} 
                    onChange={e => setEditValues({...editValues, edad_minima: e.target.value ? parseInt(e.target.value) : undefined})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Edad Máxima (Opcional)</Label>
                  <Input 
                    type="number" 
                    value={editValues.edad_maxima || ""} 
                    onChange={e => setEditValues({...editValues, edad_maxima: e.target.value ? parseInt(e.target.value) : undefined})}
                  />
                </div>
                <div className="sm:col-span-2 space-y-2">
                  <Label className="text-xs">Descripción de la Categoría</Label>
                  <Input 
                    value={editValues.descripcion || ""} 
                    onChange={e => setEditValues({...editValues, descripcion: e.target.value})}
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-border">
                  <Button variant="ghost" size="sm" onClick={cancelEditing}>Cancelar</Button>
                  <Button size="sm" variant="outline" onClick={() => handleUpdate(rule.id!, 'pending_approval')}>
                    <Send size={14} className="mr-1" /> Guardar como Pendiente
                  </Button>
                  <Button size="sm" onClick={() => handleUpdate(rule.id!, 'published')}>
                    <Save size={14} className="mr-1" /> Guardar y Publicar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-6 text-xs mt-2 border-t border-border/30 pt-3">
                <div><span className="text-muted-foreground">Mínimo:</span> <span className="font-bold text-primary">{rule.edad_minima || "N/A"} años</span></div>
                <div><span className="text-muted-foreground">Máximo:</span> <span className="font-bold text-primary">{rule.edad_maxima || "S/L"} años</span></div>
                {rule.status === 'pending_approval' && (
                  <div className="flex items-center text-accent ml-auto">
                    <AlertTriangle size={12} className="mr-1" /> Requiere revisión administrativa
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminRules;
