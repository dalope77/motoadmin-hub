import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/use-auth";
import Index from "./pages/Index";
import Reglamentos from "./pages/Reglamentos";
import Calendario from "./pages/Calendario";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/reglamentos" element={<Reglamentos />} />
            <Route path="/calendario" element={<Calendario />} />
            <Route path="/licencias" element={<Licencias />} />
            <Route path="/tramites" element={<Tramites />} />
            <Route path="/pilotos" element={<Pilotos />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/mi-perfil" element={<MiPerfil />} />
            <Route path="/mis-tramites" element={<MisTramites />} />
            <Route path="/mi-credencial" element={<MiCredencial />} />
            <Route path="/test-rules" element={<TestRules />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
