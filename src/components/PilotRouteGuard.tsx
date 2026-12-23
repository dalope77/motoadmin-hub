import { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, UserCheck, Sparkles, ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Layout from "@/components/Layout";
import { useUserRole } from "@/hooks/use-user-role";
import { useAuth } from "@/hooks/use-auth";

interface PilotRouteGuardProps {
  children: ReactNode;
}

export default function PilotRouteGuard({ children }: PilotRouteGuardProps) {
  const { isPublico, publicUser, isPiloto, role } = useUserRole();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  // Si está autenticado y tiene perfil cargado o marcado como piloto, permitimos el acceso
  const isVerifiedPilot = isPiloto || !!user || (profile && !!profile.dni);

  // Si está registrado como Público General (o explícitamente no es piloto):
  if (isPublico && !isVerifiedPilot) {
    return (
      <Layout>
        <section className="flex min-h-[75vh] items-center justify-center py-20">
          <div className="container max-w-xl">
            <div className="rounded-xl border border-destructive/30 bg-card p-6 md:p-8 shadow-lg text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-destructive" />

              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <Lock className="h-8 w-8" />
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-destructive mb-3">
                <ShieldAlert className="h-3.5 w-3.5" /> Acceso Exclusivo para Pilotos
              </div>

              <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
                Sección Restringida a Pilotos
              </h1>

              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Este apartado (trámites de licencias, números de carrera, panel y credenciales) está reservado exclusivamente para los corredores federados de la CAMOD.
              </p>

              {publicUser && (
                <div className="my-5 rounded-lg border border-border bg-secondary/40 p-4 text-left text-xs space-y-1">
                  <div className="font-semibold text-foreground uppercase tracking-wider text-[11px] text-muted-foreground">
                    Tu Sesión Actual: Público General
                  </div>
                  <div className="text-foreground font-medium">
                    {publicUser.nombre} {publicUser.apellido}
                  </div>
                  <div className="text-muted-foreground">
                    DNI: {publicUser.dni} · Email: {publicUser.email}
                  </div>
                </div>
              )}

              <p className="text-xs text-muted-foreground mb-6">
                Para acceder a los lugares y trámites de pilotos, debés completar el formulario oficial con foto de tu documento (frente y dorso) y la constatación con IA.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => navigate("/registro-piloto")}
                  className="font-display tracking-wider bg-primary hover:bg-primary/90 text-primary-foreground text-xs uppercase"
                >
                  <UserCheck className="mr-2 h-4 w-4" />
                  Acreditarme como Piloto <Sparkles className="ml-1.5 h-3.5 w-3.5 text-amber-400" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/")}
                  className="font-display text-xs uppercase tracking-wider"
                >
                  <ArrowLeft className="mr-1.5 h-4 w-4" /> Volver al Inicio
                </Button>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  // Si no es público general, puede ver la ruta (con sus propios controles de login si correspondiese)
  return <>{children}</>;
}
