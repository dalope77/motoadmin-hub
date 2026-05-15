import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import ProfileForm from "@/components/ProfileForm";
import UserDashboard from "@/components/UserDashboard";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRight, Loader2, Lock, User, LayoutDashboard } from "lucide-react";

const MiPerfil = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");

  if (loading) {
    return (
      <Layout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <section className="flex min-h-[60vh] items-center justify-center py-20">
          <div className="text-center">
            <Lock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 font-display text-3xl font-bold text-foreground">Acceso Restringido</h1>
            <p className="mb-6 text-muted-foreground">Necesitás iniciar sesión para ver tu perfil.</p>
            <Button onClick={() => navigate("/auth")} className="font-display">
              Iniciar Sesión <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-20">
        <div className="container max-w-4xl">
          <div className="mb-10">
            <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Panel de Piloto</h1>
            <p className="text-muted-foreground">
              Gestioná tus datos, verificá tus trámites y descargá tu documentación oficial.
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <TabsList className="bg-secondary/50 p-1">
              <TabsTrigger value="dashboard" className="gap-2 font-display uppercase tracking-widest text-[10px]">
                <LayoutDashboard size={14} /> Mi Estado
              </TabsTrigger>
              <TabsTrigger value="edit" className="gap-2 font-display uppercase tracking-widest text-[10px]">
                <User size={14} /> Mis Datos
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <UserDashboard />
            </TabsContent>

            <TabsContent value="edit" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
                <ProfileForm onComplete={() => setActiveTab("dashboard")} />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

export default MiPerfil;
