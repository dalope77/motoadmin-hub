import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Layout from "@/components/Layout";
import DomicilioFields from "@/components/DomicilioFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, ClipboardCheck, Copy, FileText, Loader2 } from "lucide-react";
import {
  nuevaInscripcionSchema,
  type NuevaInscripcionFormValues,
} from "@/schemas/inscripcion.schema";
import {
  crearInscripcionPublica,
  fetchTiposInscripcion,
} from "@/services/inscripciones.service";
import type { RequisitoDocumentalRow, TipoInscripcionRow } from "@/integrations/supabase/types";

export default function NuevaInscripcion() {
  const navigate = useNavigate();
  const [tipos, setTipos] = useState<
    (TipoInscripcionRow & { requisitos_documentales: RequisitoDocumentalRow[] })[]
  >([]);
  const [loadingTipos, setLoadingTipos] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [creada, setCreada] = useState<{ codigo: string; token: string } | null>(null);

  const form = useForm<NuevaInscripcionFormValues>({
    resolver: zodResolver(nuevaInscripcionSchema),
    defaultValues: {
      tipo_inscripcion_id: "",
      inscripto: {
        dni: "",
        nombre: "",
        apellido: "",
        email: "",
        telefono: "",
        fecha_nacimiento: "",
        domicilio: "",
        ciudad: "",
        provincia: "",
        canal_preferido: "email",
      },
    },
  });

  const selectedTipoId = form.watch("tipo_inscripcion_id");
  const selectedTipo = tipos.find((t) => t.id === selectedTipoId);

  useEffect(() => {
    fetchTiposInscripcion()
      .then((data) => {
        setTipos(data);
        if (data.length > 0 && !form.getValues("tipo_inscripcion_id")) {
          form.setValue("tipo_inscripcion_id", data[0].id);
        }
      })
      .catch((err) => toast.error("No se pudieron cargar los tipos de inscripción: " + err.message))
      .finally(() => setLoadingTipos(false));
  }, [form]);

  const onSubmit = async (values: NuevaInscripcionFormValues) => {
    setSubmitting(true);
    try {
      const res = await crearInscripcionPublica(values);
      setCreada({ codigo: res.codigo_unico, token: res.token });
      toast.success(`Inscripción ${res.codigo_unico} creada correctamente`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error creando la inscripción");
    } finally {
      setSubmitting(false);
    }
  };

  if (creada) {
    const trackingUrl = `${window.location.origin}/seguimiento/${creada.codigo}?token=${creada.token}`;
    return (
      <Layout>
        <section className="py-20">
          <div className="container max-w-xl">
            <Card className="border-primary/30">
              <CardHeader className="text-center">
                <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-green-500" />
                <CardTitle className="font-display text-2xl">¡Inscripción Iniciada!</CardTitle>
                <CardDescription>
                  Guardá tu código único para subir documentación, registrar pagos o consultar el estado.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-lg border border-border bg-secondary/40 p-4 text-center">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Código de seguimiento</p>
                  <p className="mt-1 font-display text-3xl font-bold text-primary">{creada.codigo}</p>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Enlace directo de acceso seguro</Label>
                  <div className="flex gap-2">
                    <Input readOnly value={trackingUrl} className="text-xs" />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        navigator.clipboard.writeText(trackingUrl);
                        toast.success("Enlace copiado");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    className="flex-1 font-display"
                    onClick={() => navigate(`/seguimiento/${creada.codigo}?token=${creada.token}`)}
                  >
                    Subir documentación y pagos <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-20">
        <div className="container max-w-3xl">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
              Nueva Inscripción
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Completá tus datos para iniciar el trámite, recibir tu código único y habilitar el checklist documental.
            </p>
          </div>

          {loadingTipos ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-lg flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5 text-primary" /> 1. Tipo de Inscripción
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select
                    value={selectedTipoId}
                    onValueChange={(v) => form.setValue("tipo_inscripcion_id", v, { shouldValidate: true })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccioná un tipo de inscripción" />
                    </SelectTrigger>
                    <SelectContent>
                      {tipos.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nombre} {Number(t.arancel_base) > 0 ? `— $${Number(t.arancel_base).toLocaleString("es-AR")}` : "— Sin arancel"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.tipo_inscripcion_id && (
                    <p className="text-xs text-destructive">{form.formState.errors.tipo_inscripcion_id.message}</p>
                  )}

                  {selectedTipo && (
                    <div className="rounded-md border border-border bg-secondary/30 p-4 space-y-2">
                      <p className="text-xs text-muted-foreground">{selectedTipo.descripcion}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Badge variant="outline">
                          Arancel: ${Number(selectedTipo.arancel_base).toLocaleString("es-AR")}
                        </Badge>
                        {selectedTipo.permite_cuotas && (
                          <Badge variant="secondary">Hasta {selectedTipo.max_cuotas} cuotas</Badge>
                        )}
                      </div>
                      {selectedTipo.requisitos_documentales?.length > 0 && (
                        <div className="pt-2">
                          <p className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
                            <FileText className="h-3.5 w-3.5 text-primary" /> Documentación requerida:
                          </p>
                          <ul className="space-y-1 text-xs text-muted-foreground">
                            {selectedTipo.requisitos_documentales
                              .slice()
                              .sort((a, b) => a.orden - b.orden)
                              .map((r) => (
                                <li key={r.id}>
                                  • {r.nombre} {r.obligatorio ? "(Obligatorio)" : "(Opcional)"}
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-lg">2. Datos del Inscripto</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Nombre *</Label>
                    <Input {...form.register("inscripto.nombre")} />
                    {form.formState.errors.inscripto?.nombre && (
                      <p className="mt-1 text-xs text-destructive">{form.formState.errors.inscripto.nombre.message}</p>
                    )}
                  </div>
                  <div>
                    <Label>Apellido *</Label>
                    <Input {...form.register("inscripto.apellido")} />
                    {form.formState.errors.inscripto?.apellido && (
                      <p className="mt-1 text-xs text-destructive">{form.formState.errors.inscripto.apellido.message}</p>
                    )}
                  </div>
                  <div>
                    <Label>DNI *</Label>
                    <Input {...form.register("inscripto.dni")} placeholder="Solo números" />
                    {form.formState.errors.inscripto?.dni && (
                      <p className="mt-1 text-xs text-destructive">{form.formState.errors.inscripto.dni.message}</p>
                    )}
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input type="email" {...form.register("inscripto.email")} />
                    {form.formState.errors.inscripto?.email && (
                      <p className="mt-1 text-xs text-destructive">{form.formState.errors.inscripto.email.message}</p>
                    )}
                  </div>
                  <div>
                    <Label>Teléfono / WhatsApp</Label>
                    <Input {...form.register("inscripto.telefono")} placeholder="+54 9 ..." />
                  </div>
                  <div>
                    <Label>Fecha de nacimiento</Label>
                    <Input type="date" {...form.register("inscripto.fecha_nacimiento")} />
                  </div>
                  <div className="sm:col-span-2">
                    <DomicilioFields
                      idPrefix="inscripcion-domicilio"
                      value={form.watch("inscripto.domicilio") || ""}
                      onChange={(val) => form.setValue("inscripto.domicilio", val, { shouldValidate: true })}
                      required={false}
                    />
                  </div>
                  <div>
                    <Label>Ciudad</Label>
                    <Input {...form.register("inscripto.ciudad")} />
                  </div>
                  <div>
                    <Label>Provincia</Label>
                    <Input {...form.register("inscripto.provincia")} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Canal preferido de notificaciones</Label>
                    <Select
                      value={form.watch("inscripto.canal_preferido")}
                      onValueChange={(v) =>
                        form.setValue("inscripto.canal_preferido", v as "email" | "telegram" | "web")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="email">Correo Electrónico</SelectItem>
                        <SelectItem value="telegram">Telegram (Bot)</SelectItem>
                        <SelectItem value="web">Solo Portal Web</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Button type="submit" size="lg" className="w-full font-display" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generar Inscripción y Código de Seguimiento
              </Button>
            </form>
          )}
        </div>
      </section>
    </Layout>
  );
}
