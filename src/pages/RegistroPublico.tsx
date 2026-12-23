import Layout from "@/components/Layout";
import RegistroPublicoForm from "@/components/RegistroPublicoForm";
import { Link } from "react-router-dom";
import { Users, ArrowLeft, UserCheck, Sparkles } from "lucide-react";

export default function RegistroPublico() {
  return (
    <Layout>
      <section className="relative py-16 md:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(0_85%_50%/0.08),transparent_70%)] pointer-events-none" />

        <div className="container relative z-10">
          <div className="mx-auto max-w-xl">
            <Link
              to="/"
              className="inline-flex items-center text-xs font-display tracking-wider text-muted-foreground hover:text-foreground mb-4 transition-colors"
            >
              <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Volver al Inicio
            </Link>

            <div className="rounded-xl border border-border bg-card p-6 md:p-8 shadow-sm">
              <div className="mb-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
                  <Users className="h-6 w-6" />
                </div>
                <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
                  Ingreso como Público General
                </h1>
                <p className="mt-2 text-xs md:text-sm text-muted-foreground">
                  Completá tus datos personales para acceder libremente al calendario, normativas técnicas y reglamentos oficiales de la CAMOD.
                </p>
              </div>

              <RegistroPublicoForm />

              <div className="mt-6 pt-5 border-t border-border text-center">
                <p className="text-xs text-muted-foreground">
                  ¿Sos corredor y querés tramitar tu licencia o número?
                </p>
                <Link
                  to="/registro-piloto"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline font-display"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Ir al Registro y Acreditación de Piloto con IA <Sparkles className="h-3 w-3 text-amber-400" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
