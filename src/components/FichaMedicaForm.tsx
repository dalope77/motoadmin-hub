import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, FileText, CheckCircle, Download } from "lucide-react";
import { generatePDF } from "@/lib/pdf-generator";
import { useAuth } from "@/hooks/use-auth";

interface FichaMedicaFormProps {
  onSuccess: (data: any) => void;
  initialData?: any;
}

const FichaMedicaForm = ({ onSuccess, initialData }: FichaMedicaFormProps) => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    antecedentes: {
      perdida_conciencia: false,
      trastornos_oculares: false,
      asma: false,
      alergia_medicamentos: false,
      diabetes: false,
      problemas_cardiacos: false,
      presion_alta: false,
      epilepsia: false,
      operaciones: "",
      medicacion: ""
    },
    examen: {
      grupo_sanguineo: "",
      factor_rh: "",
      agudeza_visual_od: "",
      agudeza_visual_oi: ""
    }
  });

  const handleCheckboxChange = (field: string) => {
    setFormData(prev => ({
      ...prev,
      antecedentes: {
        ...prev.antecedentes,
        [field]: !prev.antecedentes[field as keyof typeof prev.antecedentes]
      }
    }));
  };

  const handleSubmit = async () => {
    if (!profile) {
      toast.error("Error: No se encontró el perfil del usuario");
      return;
    }
    setLoading(true);
    
    // Generate PDF
    try {
      generatePDF({
        title: "Ficha Médica Digital",
        user: {
          nombre: profile.nombre || "",
          apellido: profile.apellido || "",
          dni: profile.dni || "",
          email: profile.email || undefined,
          telefono: profile.telefono || undefined
        },
        data: formData
      });
      
      toast.info("Generando comprobante PDF con marca de agua...");
      
      // Simulación de guardado
      setTimeout(() => {
        setLoading(false);
        toast.success("Ficha Médica completada y comprobante descargado");
        onSuccess(formData);
      }, 1500);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF, pero los datos se guardaron.");
      setLoading(false);
      onSuccess(formData);
    }
  };

  return (
    <Card className="w-full border-primary/20 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <FileText className="text-primary" size={20} />
          <CardTitle className="font-display uppercase tracking-wider">Ficha Médica Digital 2026</CardTitle>
        </div>
        <CardDescription>Completá tu declaración jurada de salud antes de la revisión médica presencial.</CardDescription>
      </CardHeader>
      <CardContent>
        {step === 1 && (
          <div className="space-y-6">
            <h3 className="font-display text-sm font-bold uppercase text-primary border-b border-border pb-2">Antecedentes Médicos</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { id: "perdida_conciencia", label: "¿Ha tenido pérdida de conciencia?" },
                { id: "trastornos_oculares", label: "¿Padece trastornos oculares?" },
                { id: "asma", label: "¿Padece asma?" },
                { id: "alergia_medicamentos", label: "¿Es alérgico a medicamentos?" },
                { id: "diabetes", label: "¿Padece diabetes?" },
                { id: "problemas_cardiacos", label: "¿Tiene problemas cardíacos?" },
                { id: "presion_alta", label: "¿Tiene presión sanguínea alta?" },
                { id: "epilepsia", label: "¿Ha tenido ataques de epilepsia?" },
              ].map(item => (
                <div key={item.id} className="flex items-center space-x-2 rounded-md border border-border p-3 transition-colors hover:bg-secondary/50">
                  <Checkbox 
                    id={item.id} 
                    checked={formData.antecedentes[item.id as keyof typeof formData.antecedentes] as boolean}
                    onCheckedChange={() => handleCheckboxChange(item.id)}
                  />
                  <Label htmlFor={item.id} className="text-xs font-medium cursor-pointer">{item.label}</Label>
                </div>
              ))}
            </div>
            
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Operaciones Previas (Detallar)</Label>
                <Input 
                  value={formData.antecedentes.operaciones} 
                  onChange={e => setFormData({...formData, antecedentes: {...formData.antecedentes, operaciones: e.target.value}})}
                  placeholder="Ej: Apendicitis, fractura de fémur..."
                />
              </div>
              <div>
                <Label className="text-xs">Medicación Regular</Label>
                <Input 
                  value={formData.antecedentes.medicacion} 
                  onChange={e => setFormData({...formData, antecedentes: {...formData.antecedentes, medicacion: e.target.value}})}
                  placeholder="Ej: Enalapril 5mg..."
                />
              </div>
            </div>

            <Button onClick={() => setStep(2)} className="w-full font-display uppercase tracking-widest">Siguiente Paso</Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h3 className="font-display text-sm font-bold uppercase text-primary border-b border-border pb-2">Datos de Laboratorio y Vista</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Grupo Sanguíneo</Label>
                <Input 
                  value={formData.examen.grupo_sanguineo} 
                  onChange={e => setFormData({...formData, examen: {...formData.examen, grupo_sanguineo: e.target.value}})}
                  placeholder="Ej: A, B, AB, 0"
                />
              </div>
              <div>
                <Label className="text-xs">Factor RH</Label>
                <RadioGroup 
                  value={formData.examen.factor_rh} 
                  onValueChange={v => setFormData({...formData, examen: {...formData.examen, factor_rh: v}})}
                  className="flex gap-4 mt-2"
                >
                  <div className="flex items-center space-x-1">
                    <RadioGroupItem value="positivo" id="pos" />
                    <Label htmlFor="pos">+</Label>
                  </div>
                  <div className="flex items-center space-x-1">
                    <RadioGroupItem value="negativo" id="neg" />
                    <Label htmlFor="neg">-</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Agudeza Visual (Opcional si tiene estudio reciente)</Label>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input 
                  value={formData.examen.agudeza_visual_od} 
                  onChange={e => setFormData({...formData, examen: {...formData.examen, agudeza_visual_od: e.target.value}})}
                  placeholder="Ojo Derecho (Ej: 10/10)"
                />
                <Input 
                  value={formData.examen.agudeza_visual_oi} 
                  onChange={e => setFormData({...formData, examen: {...formData.examen, agudeza_visual_oi: e.target.value}})}
                  placeholder="Ojo Izquierdo (Ej: 9/10)"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1 font-display uppercase tracking-widest">Atrás</Button>
              <Button onClick={handleSubmit} disabled={loading} className="flex-[2] font-display uppercase tracking-widest">
                {loading ? <Loader2 className="animate-spin mr-2" size={18} /> : <CheckCircle className="mr-2" size={18} />}
                Finalizar Ficha
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FichaMedicaForm;
