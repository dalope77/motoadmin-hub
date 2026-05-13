import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, Shield, User, ClipboardList } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const navItems = [
  { label: "Inicio", path: "/" },
  { label: "Reglamentos", path: "/reglamentos" },
  { label: "Calendario", path: "/calendario" },
  { label: "Licencias", path: "/licencias" },
  { label: "Trámites", path: "/tramites" },
  { label: "Pilotos", path: "/pilotos" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    toast.success("Sesión cerrada correctamente");
    navigate("/", { replace: true });
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img 
            src="https://camod.com.ar/img/logo.png" 
            alt="CAMOD Logo" 
            className="h-10 w-auto bg-white rounded p-1"
          />
          <span className="font-display text-xl font-bold tracking-wider text-foreground">
            CAMOD
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`rounded-md px-4 py-2 font-display text-sm tracking-wide transition-colors ${
                location.pathname === item.path
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 rounded-md px-4 py-2 font-display text-sm tracking-wide transition-colors ${
                location.pathname === "/admin"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Shield className="h-4 w-4" />
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link
                to="/mi-perfil"
                className={`flex items-center gap-1.5 rounded-md px-4 py-2 font-display text-sm tracking-wide transition-colors ${
                  location.pathname === "/mi-perfil"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <User className="h-4 w-4" />
                Mi Perfil
              </Link>
              <Link
                to="/mis-tramites"
                className={`flex items-center gap-1.5 rounded-md px-4 py-2 font-display text-sm tracking-wide transition-colors ${
                  location.pathname === "/mis-tramites"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <ClipboardList className="h-4 w-4" />
                Mis Trámites
              </Link>
              <Button variant="ghost" size="sm" onClick={handleSignOut} className="ml-2 font-display text-xs text-muted-foreground">
                <LogOut className="mr-1 h-4 w-4" /> Salir
              </Button>
            </>
          ) : (
            <Link
              to="/auth"
              className="ml-2 rounded-md bg-primary px-4 py-2 font-display text-sm tracking-wide text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Ingresar
            </Link>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="rounded-md p-2 text-foreground md:hidden"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border bg-background md:hidden"
          >
            <div className="container flex flex-col gap-1 py-4">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-4 py-3 font-display text-sm tracking-wide transition-colors ${
                    location.pathname === item.path
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {isAdmin && (
                <Link to="/admin" onClick={() => setOpen(false)} className="rounded-md px-4 py-3 font-display text-sm tracking-wide text-muted-foreground hover:bg-secondary hover:text-foreground">
                  Admin
                </Link>
              )}
              {user ? (
                <>
                  <Link to="/mi-perfil" onClick={() => setOpen(false)} className="rounded-md px-4 py-3 font-display text-sm tracking-wide text-muted-foreground hover:bg-secondary hover:text-foreground">
                    Mi Perfil
                  </Link>
                  <Link to="/mis-tramites" onClick={() => setOpen(false)} className="rounded-md px-4 py-3 font-display text-sm tracking-wide text-muted-foreground hover:bg-secondary hover:text-foreground">
                    Mis Trámites
                  </Link>
                  <button onClick={async () => { await handleSignOut(); setOpen(false); }} className="rounded-md px-4 py-3 text-left font-display text-sm tracking-wide text-muted-foreground hover:bg-secondary hover:text-foreground">
                    Cerrar Sesión
                  </button>
                </>
              ) : (
                <Link to="/auth" onClick={() => setOpen(false)} className="rounded-md bg-primary px-4 py-3 font-display text-sm tracking-wide text-primary-foreground">
                  Ingresar
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
