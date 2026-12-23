import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

const PILOTO_ALLOWED_PREFIXES = [
  "/",
  "/auth",
  "/reglamentos",
  "/calendario",
  "/pilotos",
  "/tramite-licencia",
  "/tramites",
  "/mi-perfil",
  "/mi-credencial",
  "/mis-tramites",
  "/registro-piloto",
];

function isPathAllowedForPiloto(pathname: string): boolean {
  if (pathname === "/") return true;
  return PILOTO_ALLOWED_PREFIXES.some((prefix) => prefix !== "/" && pathname.startsWith(prefix));
}

export default function RoleRouteGuard({ children }: { children: ReactNode }) {
  const { user, appRole, isAdmin, isFederacion, isPilotoOrConcurrente, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  // Admin tiene acceso total
  if (isAdmin || !user || !appRole) {
    return <>{children}</>;
  }

  // Permitir /auth siempre (para cambiar de cuenta o cerrar sesión)
  if (location.pathname.startsWith("/auth")) {
    return <>{children}</>;
  }

  // Rol Federación: SOLO acceso a Licencias Nacionales (/tramite-licencia?modo=nacionales)
  if (isFederacion) {
    const isLicenciasNacionales =
      location.pathname === "/tramite-licencia" &&
      new URLSearchParams(location.search).get("modo") === "nacionales";
    if (!isLicenciasNacionales) {
      return <Navigate to="/tramite-licencia?modo=nacionales" replace />;
    }
    return <>{children}</>;
  }

  // Rol Piloto / Concurrente: solo reglamentos, calendarios, reserva de números y trámite de licencias
  if (isPilotoOrConcurrente && !isPathAllowedForPiloto(location.pathname)) {
    return <Navigate to="/pilotos" replace />;
  }

  return <>{children}</>;
}
