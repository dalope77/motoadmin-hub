import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CAMOD_COMISIONES, CAMOD_CONTACTO, CAMOD_FEDERACIONES } from "@/data/camod-official";
import { ChevronLeft, Mail, MapPin, Phone, Shield, Users } from "lucide-react";

export default function Federaciones() {
  const navigate = useNavigate();

  return (
    <Layout>
      <section className="py-14">
        <div className="container max-w-6xl space-y-10">
          <div>
            <button
              onClick={() => navigate("/")}
              className="mb-3 flex items-center gap-1.5 font-display text-xs text-primary hover:underline"
            >
              <ChevronLeft className="h-4 w-4" /> Volver al inicio
            </button>
            <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
              Federaciones y Comisiones Oficiales CAMoD
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Información oficial importada desde camod.com.ar · Contacto general: {CAMOD_CONTACTO.email} · {CAMOD_CONTACTO.telefono}
            </p>
          </div>

          {/* Federaciones */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" /> Federaciones y Regionales ({CAMOD_FEDERACIONES.length})
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {CAMOD_FEDERACIONES.map((fed) => (
                <Card key={fed.nombre} className="flex flex-col">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="font-display text-base">{fed.nombre}</CardTitle>
                    </div>
                    <Badge variant="secondary" className="w-fit text-[10px]">
                      <MapPin className="mr-1 h-3 w-3" /> {fed.region}
                    </Badge>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-2 text-xs text-muted-foreground">
                    <p>{fed.descripcion}</p>
                    {fed.email && (
                      <p className="flex items-center gap-1.5 text-foreground">
                        <Mail className="h-3.5 w-3.5 text-primary shrink-0" /> {fed.email}
                      </p>
                    )}
                    {fed.telefono && (
                      <p className="flex items-center gap-1.5 text-foreground">
                        <Phone className="h-3.5 w-3.5 text-primary shrink-0" /> {fed.telefono}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Comisiones */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Comisiones Oficiales CAMoD
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {CAMOD_COMISIONES.map((com) => (
                <div key={com.area} className="rounded-lg border border-border bg-card p-4 space-y-1">
                  <p className="font-display text-sm font-bold text-primary uppercase">{com.area}</p>
                  <p className="text-sm font-medium text-foreground">{com.entidad}</p>
                  <p className="text-xs text-muted-foreground">{com.contacto}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
