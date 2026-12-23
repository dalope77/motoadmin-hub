import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/use-auth";
import Index from "./pages/Index";
import RegistroPiloto from "./pages/RegistroPiloto";
import RegistroPublico from "./pages/RegistroPublico";
import PilotRouteGuard from "@/components/PilotRouteGuard";
import RoleRouteGuard from "@/components/RoleRouteGuard";
import Reglamentos from "./pages/Reglamentos";
import Calendario from "./pages/Calendario";
import Campeonatos from "./pages/Campeonatos";
import Licencias from "./pages/Licencias";
import Tramites from "./pages/Tramites";
import Pilotos from "./pages/Pilotos";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import MiPerfil from "./pages/MiPerfil";
import MisTramites from "./pages/MisTramites";
import MiCredencial from "./pages/MiCredencial";
import TestRules from "./pages/TestRules";
import NotFound from "./pages/NotFound";
import TramiteLicencia from "./pages/TramiteLicencia";
import EventosEspeciales from "./pages/EventosEspeciales";
import Noticias from "./pages/Noticias";
import Galerias from "./pages/Galerias";
import Federaciones from "./pages/Federaciones";
import Promotores from "./pages/Promotores";
import NuevaInscripcion from "./pages/NuevaInscripcion";
import Seguimiento from "./pages/Seguimiento";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <RoleRouteGuard>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/registro-piloto" element={<RegistroPiloto />} />
            <Route path="/registro-publico" element={<RegistroPublico />} />
            <Route path="/reglamentos" element={<Reglamentos />} />
            <Route path="/calendario" element={<Calendario />} />
            <Route path="/campeonatos" element={<Campeonatos />} />
            <Route path="/licencias" element={<PilotRouteGuard><Licencias /></PilotRouteGuard>} />
            <Route path="/tramites" element={<PilotRouteGuard><Tramites /></PilotRouteGuard>} />
            <Route path="/pilotos" element={<Pilotos />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/mi-perfil" element={<PilotRouteGuard><MiPerfil /></PilotRouteGuard>} />
            <Route path="/mis-tramites" element={<PilotRouteGuard><MisTramites /></PilotRouteGuard>} />
            <Route path="/mi-credencial" element={<PilotRouteGuard><MiCredencial /></PilotRouteGuard>} />
            <Route path="/test-rules" element={<TestRules />} />
            <Route path="/tramite-licencia" element={<TramiteLicencia />} />
            <Route path="/eventos-especiales" element={<EventosEspeciales />} />
            <Route path="/noticias" element={<Noticias />} />
            <Route path="/galerias" element={<Galerias />} />
            <Route path="/federaciones" element={<Federaciones />} />
            <Route path="/promotores" element={<Promotores />} />
            <Route path="/inscribirse" element={<NuevaInscripcion />} />
            <Route path="/seguimiento" element={<Seguimiento />} />
            <Route path="/seguimiento/:codigo" element={<Seguimiento />} />
            <Route path="/subsanar" element={<Seguimiento />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </RoleRouteGuard>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
