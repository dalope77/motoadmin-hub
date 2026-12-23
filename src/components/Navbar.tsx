import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, LogOut, Menu, Search, Shield, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  piloto: "Piloto",
  concurrente: "Concurrente",
  federacion: "Federación",
};

export default function Navbar() {
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, appRole, isAdmin, canSwitchRole, isFederacion, switchRolePreview, signOut } = useAuth();

  const navLinks = isFederacion
    ? [{ to: "/tramite-licencia?modo=nacionales", label: "Licencias Nacionales y Provinciales" }]
    : [
        { to: "/", label: "Inicio" },
        { to: "/pilotos", label: "Reserva de Números" },
        { to: "/calendario", label: "Calendario" },
        { to: "/reglamentos", label: "Reglamentos" },
        { to: "/tramite-licencia", label: "Trámite de Licencias" },
        ...(isAdmin ? [{ to: "/admin", label: "Admin" }] : []),
      ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/reglamentos?q=${encodeURIComponent(search.trim())}`);
      setSearch("");
      setMobileOpen(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setMobileOpen(false);
    navigate("/auth");
  };

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 border-b border-sky-200/60 shadow-sm"
      style={{ background: "linear-gradient(to right, #bae6fd 0%, #e0f2fe 30%, #ffffff 70%)" }}
    >
      <div className="container flex h-16 items-center gap-3">
        {/* 1. Logo CAMOD */}
        <Link
          to={isFederacion ? "/tramite-licencia?modo=nacionales" : "/"}
          className="flex items-center gap-2 shrink-0 group"
          title="CAMOD"
        >
          <img
            src="/logos/camod-circular.jpg"
            alt="CAMOD"
            className="h-11 w-11 rounded-full object-cover border-2 border-sky-400/50 shadow group-hover:scale-105 transition-transform bg-white"
          />
        </Link>

        {/* 2. Logo FIM */}
        <a
          href="https://www.fim-moto.com/en/"
          target="_blank"
          rel="noopener noreferrer"
          title="FIM"
          className="hidden 2xl:flex items-center justify-center p-1 rounded bg-white shadow-sm border border-sky-200/50 hover:scale-105 transition-all h-9"
        >
          <img src="/logos/fim.jpg" alt="FIM" className="h-6 w-auto object-contain" />
        </a>

        {/* 3. Logo FIMLA */}
        <a
          href="https://fim-latinamerica.com/w/"
          target="_blank"
          rel="noopener noreferrer"
          title="FIMLA"
          className="hidden 2xl:flex items-center justify-center p-1 rounded bg-white shadow-sm border border-sky-200/50 hover:scale-105 transition-all h-9"
        >
          <img src="/logos/fimla.png" alt="FIMLA" className="h-6 w-auto object-contain" />
        </a>

        {/* 4. Logo Comité Olímpico Argentino */}
        <a
          href="https://www.coarg.org.ar/"
          target="_blank"
          rel="noopener noreferrer"
          title="Comité Olímpico Argentino"
          className="hidden 2xl:flex items-center justify-center p-1 rounded bg-white shadow-sm border border-sky-200/50 hover:scale-105 transition-all h-9"
        >
          <img src="/logos/comite-olimpico.png" alt="Comité Olímpico Argentino" className="h-6 w-auto object-contain" />
        </a>

        {/* 5. Navegación global desktop según rol */}
        <div className="hidden lg:flex items-center gap-1 ml-1">
          {navLinks.map((item) => {
            const basePath = item.to.split("?")[0];
            const active = location.pathname === basePath;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-1.5 rounded-md text-xs font-display font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-700 hover:bg-sky-100/80 hover:text-sky-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* 6. Barra de búsqueda (oculta para rol Federación) */}
        {!isFederacion && (
          <form onSubmit={handleSearch} className="flex flex-1 max-w-[200px] ml-auto relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-sky-500 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar documentos..."
              className="pl-8 h-8 text-xs bg-white/80 border-sky-200 focus:border-sky-400 focus:ring-sky-200 rounded-full"
            />
          </form>
        )}

        {/* 7. Login / Usuario autenticado (siempre visible) */}
        <div className={`flex items-center gap-1.5 shrink-0 ${isFederacion ? "ml-auto" : ""}`}>
          {user ? (
            <>
              {canSwitchRole && !isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    switchRolePreview("admin");
                    navigate("/admin");
                  }}
                  className="h-8 px-2.5 text-xs font-display bg-amber-600 hover:bg-amber-700 text-white"
                >
                  <Shield className="mr-1 h-3.5 w-3.5" /> Volver a Admin
                </Button>
              )}
              {isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate("/admin")}
                  className="h-8 px-2.5 text-xs font-display bg-sky-700 hover:bg-sky-800 text-white"
                >
                  <Shield className="mr-1 h-3.5 w-3.5" /> Panel Admin
                </Button>
              )}
              <Badge variant="secondary" className="hidden md:inline-flex h-7 px-2 text-[11px] font-display gap-1 bg-white/90 border border-sky-200 text-sky-900">
                <Shield className="h-3 w-3 text-sky-600" />
                {ROLE_LABELS[appRole || "piloto"] || "Usuario"}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="h-8 px-2.5 text-xs font-display bg-white/90"
              >
                <LogOut className="mr-1 h-3.5 w-3.5" /> Cerrar Sesión
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => navigate("/auth")}
              className="h-8 px-2.5 sm:px-3 text-[11px] sm:text-xs font-display bg-sky-700 hover:bg-sky-800 text-white"
            >
              <LogIn className="mr-1 h-3.5 w-3.5" />
              <span className="hidden sm:inline">INGRESO ADMINISTRATIVO CAMOD</span>
              <span className="sm:hidden">Admin</span>
            </Button>
          )}
        </div>

        {/* 8. Botón menú móvil */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9 text-slate-700"
          aria-label="Abrir menú de navegación"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Menú móvil desplegable */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-sky-200/70 bg-white/95 backdrop-blur px-4 py-3 space-y-1 shadow-md">
          {navLinks.map((item) => {
            const basePath = item.to.split("?")[0];
            const active = location.pathname === basePath;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-md text-sm font-display font-semibold transition-colors ${
                  active
                    ? "bg-sky-600 text-white"
                    : "text-slate-700 hover:bg-sky-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 mt-2 border-t border-sky-100 flex items-center justify-between">
            {user ? (
              <>
                <span className="text-xs font-semibold text-sky-900">
                  Rol: {ROLE_LABELS[appRole || "piloto"]}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleSignOut} className="text-xs">
                  <LogOut className="mr-1 h-3.5 w-3.5" /> Salir
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                className="w-full font-display text-xs"
                onClick={() => {
                  setMobileOpen(false);
                  navigate("/auth");
                }}
              >
                <LogIn className="mr-1.5 h-3.5 w-3.5" /> INGRESO ADMINISTRATIVO CAMOD
              </Button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
