import Layout from "@/components/Layout";
import RegistroPilotoForm from "@/components/RegistroPilotoForm";
import { Link } from "react-router-dom";
import { ShieldCheck, UserCheck, ArrowLeft, LogIn } from "lucide-react";

export default function RegistroPiloto() {
  return (
    <Layout>
      <section className="relative py-16 md:py-24 overflow-hidden">
        {/* Glow de fondo */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(0_85%_50%/0.12),transparent_70%)] pointer-events-none" />

        <div className="container relative z-10">
          <div className="mx-auto max-w-3xl text-center mb-10">
            <Link
              to="/"
              className="inline-flex items-center text-xs font-display tracking-wider text-muted-foreground hover:text-foreground mb-4 transition-colors"
            >
              <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Volver al Inicio
            </Link>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 font-display text-xs tracking-widest text-primary">
              <ShieldCheck className="h-4 w-4" />
              PORTAL DE ACCESO Y REGISTRO DE PILOTOS
            </div>

            <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-foreground">
              Acreditación y Verificación de Piloto
            </h1>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm md:text-base">
              Ingresá tus datos personales completos, subí las imágenes de tu documento de identidad frente y dorso, y completá la constatación automática con IA.
            </p>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>¿Ya tenés cuenta creada?</span>
              <Link to="/auth" className="text-primary hover:underline font-semibold flex items-center gap-1">
                <LogIn className="h-3 w-3" /> Iniciar Sesión como Piloto
              </Link>
            </div>
          </div>

          <RegistroPilotoForm />
        </div>
      </section>
    </Layout>
  );
}
