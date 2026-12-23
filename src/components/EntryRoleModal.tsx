import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UserCheck, Users, Sparkles, ArrowRight, ArrowLeft } from "lucide-react";
import { useUserRole } from "@/hooks/use-user-role";
import RegistroPublicoForm from "./RegistroPublicoForm";

interface EntryRoleModalProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export default function EntryRoleModal({ forceOpen = false, onClose }: EntryRoleModalProps) {
  const navigate = useNavigate();
  const { publicUser, isPiloto, role } = useUserRole();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"selection" | "public_form">("selection");

  useEffect(() => {
    if (forceOpen) {
      setOpen(true);
      setView("selection");
    } else {
      setOpen(false);
    }
  }, [forceOpen]);

  const handleSelectRole = (selected: "piloto" | "publico") => {
    if (selected === "piloto") {
      sessionStorage.setItem("camod_user_mode", "piloto");
      setOpen(false);
      onClose?.();
      navigate("/registro-piloto");
    } else {
      // Si ya tiene los datos de público general guardados previamente:
      if (publicUser?.dni) {
        sessionStorage.setItem("camod_user_mode", "publico");
        setOpen(false);
        onClose?.();
      } else {
        // Obligatorio: debe completar el formulario de público general
        setView("public_form");
      }
    }
  };

  const handlePublicFormSuccess = () => {
    setOpen(false);
    onClose?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        setOpen(val);
        if (!val) {
          onClose?.();
        }
      }}
    >
      <DialogContent className="sm:max-w-xl border-border bg-card/95 backdrop-blur-xl p-6 md:p-8">
        {view === "selection" ? (
          <>
            <DialogHeader className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
                <img 
                  src="https://camod.com.ar/img/logo.png" 
                  alt="CAMOD Logo" 
                  className="h-8 w-auto bg-white rounded p-0.5"
                />
              </div>
              <DialogTitle className="font-display text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                Bienvenido a CAMOD
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground max-w-md mx-auto">
                Por favor, seleccioná cómo deseás ingresar a la plataforma oficial de la Confederación Argentina de Motociclismo Deportivo:
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 md:grid-cols-2 mt-4">
              {/* Opción 1: Soy Piloto */}
              <div
                onClick={() => handleSelectRole("piloto")}
                className="group relative cursor-pointer overflow-hidden rounded-xl border-2 border-primary/40 bg-gradient-to-b from-primary/10 via-card to-card p-5 hover:border-primary transition-all duration-300 shadow-md hover:shadow-primary/20 flex flex-col justify-between"
              >
                <div className="absolute top-2 right-2 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Verificación IA
                </div>

                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow">
                    <UserCheck className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    Ingresar como Piloto
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Registro obligatorio con DNI, fotos frente y dorso con constatación de identidad mediante IA, y acceso a licencias y números.
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-border/60">
                  <Button
                    size="sm"
                    className="w-full font-display text-xs tracking-wider bg-primary hover:bg-primary/90 text-primary-foreground group-hover:translate-x-0.5 transition-transform"
                  >
                    Soy Piloto <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Opción 2: Público General */}
              <div
                onClick={() => handleSelectRole("publico")}
                className="group relative cursor-pointer overflow-hidden rounded-xl border border-border bg-card p-5 hover:border-muted-foreground/40 transition-all duration-300 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary text-foreground">
                    <Users className="h-6 w-6 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    Público General
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Completá tus datos (Nombre, Apellido, DNI y Email) para consultar calendarios, reglamentos y novedades sin acceso a trámites de piloto.
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-border/60">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full font-display text-xs tracking-wider group-hover:bg-secondary group-hover:text-foreground"
                  >
                    Ingresar como Público General <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="text-center mt-2">
              <p className="text-[11px] text-muted-foreground">
                Podrás cambiar de modo en cualquier momento desde la barra superior de navegación.
              </p>
            </div>
          </>
        ) : (
          <div>
            <div className="mb-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("selection")}
                className="font-display text-xs tracking-wider text-muted-foreground hover:text-foreground -ml-2"
              >
                <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Volver a selección
              </Button>
            </div>

            <DialogHeader className="text-left mb-4">
              <DialogTitle className="font-display text-xl md:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Formulario de Acceso — Público General
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Por favor, ingresá tus 4 datos obligatorios para habilitar el acceso como público general.
              </DialogDescription>
            </DialogHeader>

            <RegistroPublicoForm onSuccess={handlePublicFormSuccess} compact={true} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
