import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, CreditCard, Mail, ArrowRight, ShieldAlert, CheckCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/use-user-role";

interface RegistroPublicoFormProps {
  onSuccess?: () => void;
  compact?: boolean;
}

export default function RegistroPublicoForm({ onSuccess, compact = false }: RegistroPublicoFormProps) {
  const navigate = useNavigate();
  const { savePublicUser } = useUserRole();

  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [dni, setDni] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!nombre.trim()) {
      toast.error("El Nombre es obligatorio");
      return;
    }
    if (!apellido.trim()) {
      toast.error("El Apellido es obligatorio");
      return;
    }
    if (!dni.trim()) {
      toast.error("El Número de Documento es obligatorio");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      toast.error("Una Dirección de Mail válida es obligatoria");
      return;
    }

    setSubmitting(true);
    savePublicUser({
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      dni: dni.trim().replace(/\D/g, ""),
      email: email.trim().toLowerCase(),
    });

    toast.success(`¡Bienvenido/a ${nombre.trim()}! Has ingresado como Público General.`);
    setSubmitting(false);

    if (onSuccess) {
      onSuccess();
    } else {
      navigate("/");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!compact && (
        <div className="border-b border-border pb-3 mb-4">
          <div className="flex items-center gap-2 text-foreground font-display font-semibold text-lg">
            <Users className="h-5 w-5 text-primary" />
            <span>Registro de Acceso — Público General</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Ingresá tus datos para navegar como público general. Recordá que este perfil no permite realizar trámites ni inscripciones exclusivas para pilotos.
          </p>
        </div>
      )}

      {/* Nombre y Apellido */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="pub-nombre" className="text-xs">
            Nombre <span className="text-destructive">*</span>
          </Label>
          <div className="relative mt-1">
            <Input
              id="pub-nombre"
              placeholder="Ej: Marcos"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              className="h-9 text-sm"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="pub-apellido" className="text-xs">
            Apellido <span className="text-destructive">*</span>
          </Label>
          <div className="relative mt-1">
            <Input
              id="pub-apellido"
              placeholder="Ej: Rossi"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              required
              className="h-9 text-sm"
            />
          </div>
        </div>
      </div>

      {/* DNI y Email */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="pub-dni" className="text-xs">
            Número de Documento (DNI) <span className="text-destructive">*</span>
          </Label>
          <div className="relative mt-1">
            <Input
              id="pub-dni"
              type="text"
              placeholder="Ej: 32987654"
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/[^0-9]/g, ""))}
              required
              className="h-9 text-sm"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="pub-email" className="text-xs">
            Dirección de Mail <span className="text-destructive">*</span>
          </Label>
          <div className="relative mt-1">
            <Input
              id="pub-email"
              type="email"
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-9 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Advertencia de permisos */}
      <div className="rounded-md bg-secondary/50 border border-border p-3 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
        <span>
          <strong>Aviso de acceso:</strong> El registro de público general permite consultar reglamentos, calendario y noticias. Los trámites de licencias, números y fichas de carrera requieren <strong>registro de piloto</strong>.
        </span>
      </div>

      <Button
        type="submit"
        disabled={submitting}
        className="w-full font-display text-xs uppercase tracking-wider bg-primary hover:bg-primary/90 text-primary-foreground h-10"
      >
        Ingresar a la Plataforma <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </form>
  );
}
