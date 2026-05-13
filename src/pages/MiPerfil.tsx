import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import ProfileForm from "@/components/ProfileForm";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2, Lock } from "lucide-react";

const MiPerfil = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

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
        <div className="container max-w-2xl">
          <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Mi Perfil</h1>
          <p className="mb-8 text-muted-foreground">
            Mantené tus datos actualizados. La confirmación de datos tiene carácter de declaración jurada.
          </p>
          <div className="rounded-lg border border-border bg-card p-6">
            <ProfileForm onComplete={() => navigate("/tramites")} />
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default MiPerfil;
