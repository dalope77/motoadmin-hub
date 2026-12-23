import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  MessageSquare,
  Search,
  Upload,
  XCircle,
} from "lucide-react";
import QRCredencial from "@/components/QRCredencial";
import {
  ESTADO_DOCUMENTO_LABELS,
  ESTADO_INSCRIPCION_LABELS,
  ESTADO_PAGO_LABELS,
} from "@/schemas/inscripcion.schema";
import {
  consultarSeguimiento,
  registrarPagoSeguimiento,
  subirArchivoSeguimiento,
  type TrackingStatusResponse,
} from "@/services/inscripciones.service";
import type { PagoMetodo } from "@/integrations/supabase/types";

export default function Seguimiento() {
  const { codigo: codigoParam } = useParams();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get("token") ?? "";

  const [codigo, setCodigo] = useState(codigoParam ?? "");
  const [dni, setDni] = useState("");
  const [token] = useState(tokenParam);

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TrackingStatusResponse | null>(null);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  // Pago nuevo
  const [pagoMonto, setPagoMonto] = useState("");
  const [pagoMetodo, setPagoMetodo] = useState<PagoMetodo>("transferencia");
  const [pagoReferencia, setPagoReferencia] = useState("");
  const [pagoBanco, setPagoBanco] = useState("");
  const [pagoFile, setPagoFile] = useState<File | null>(null);
  const [submittingPago, setSubmittingPago] = useState(false);

  const cargar = async (override?: { codigo?: string; dni?: string; token?: string }) => {
    const req = override ?? {
      codigo: codigo.trim() || undefined,
      dni: dni.trim() || undefined,
      token: token || undefined,
    };
    if (!req.token && (!req.codigo || !req.dni)) return;

    setLoading(true);
    try {
      const res = await consultarSeguimiento(req);
      setData(res);
      if (res.inscripcion.saldo_pendiente > 0 && !pagoMonto) {
        setPagoMonto(String(res.inscripcion.saldo_pendiente));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se encontró la inscripción");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenParam) {
      cargar({ token: tokenParam, codigo: codigoParam });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenParam, codigoParam]);

  const handleDocUpload = async (documentoId: string, file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("El archivo supera los 10 MB permitidos.");
      return;
    }
    setUploadingDocId(documentoId);
    try {
      await subirArchivoSeguimiento({
        codigo: codigo || data?.inscripcion.codigo_unico,
        dni: dni || undefined,
        token: token || undefined,
        documento_id: documentoId,
        file,
      });
      toast.success("Documento enviado para validación");
      await cargar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error subiendo documento");
    } finally {
      setUploadingDocId(null);
    }
  };

  const handleRegistrarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    const montoNum = Number(pagoMonto);
    if (!montoNum || montoNum <= 0) {
      toast.error("Ingresá un monto válido");
      return;
    }
    setSubmittingPago(true);
    try {
      let comprobantePath: string | null = null;
      if (pagoFile) {
        const up = await subirArchivoSeguimiento({
          codigo: codigo || data?.inscripcion.codigo_unico,
          dni: dni || undefined,
          token: token || undefined,
          file: pagoFile,
        });
        comprobantePath = up.path;
      }

      await registrarPagoSeguimiento({
        codigo: codigo || data?.inscripcion.codigo_unico,
        dni: dni || undefined,
        token: token || undefined,
        pago: {
          monto: montoNum,
          metodo: pagoMetodo,
          comprobante_path: comprobantePath,
          nro_referencia: pagoReferencia || null,
          banco: pagoBanco || null,
          fecha_pago: new Date().toISOString().split("T")[0],
        },
      });
      toast.success("Pago informado. Quedó pendiente de conciliación.");
      setPagoFile(null);
      setPagoReferencia("");
      setPagoBanco("");
      await cargar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error registrando pago");
    } finally {
      setSubmittingPago(false);
    }
  };

  return (
    <Layout>
      <section className="py-20">
        <div className="container max-w-4xl space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground md:text-4xl">
              Seguimiento y Subsanación
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Consultá el estado de tu inscripción, cargá documentación observada o adjuntá comprobantes de pago.
            </p>
          </div>

          {!data && (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg">Ingresar a mi trámite</CardTitle>
                <CardDescription>
                  Ingresá tu código único (ej. INS-2026-XXXXXX) y tu DNI, o accedé mediante el enlace mágico recibido por email/Telegram.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    cargar();
                  }}
                  className="grid gap-4 sm:grid-cols-3 items-end"
                >
                  <div>
                    <Label>Código Único</Label>
                    <Input
                      value={codigo}
                      onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                      placeholder="INS-2026-XXXXXX"
                      required
                    />
                  </div>
                  <div>
                    <Label>DNI</Label>
                    <Input
                      value={dni}
                      onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))}
                      placeholder="Solo números"
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="font-display">
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                    Consultar
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {data && (
            <>
              {/* Resumen de Estado */}
              <Card className="border-primary/30">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      {data.inscripcion.tipos_inscripcion?.nombre ?? "Inscripción"}
                    </p>
                    <CardTitle className="font-display text-2xl">
                      {data.inscripcion.codigo_unico} — {data.inscripcion.inscriptos?.nombre}{" "}
                      {data.inscripcion.inscriptos?.apellido}
                    </CardTitle>
                  </div>
                  <Badge className="font-display text-xs px-3 py-1">
                    {ESTADO_INSCRIPCION_LABELS[data.inscripcion.estado]}
                  </Badge>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-3 text-sm">
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Arancel total</p>
                    <p className="font-display text-lg font-bold">
                      ${Number(data.inscripcion.monto_total).toLocaleString("es-AR")}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Pagado conciliado</p>
                    <p className="font-display text-lg font-bold text-green-600">
                      ${Number(data.inscripcion.monto_pagado).toLocaleString("es-AR")}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs text-muted-foreground">Saldo pendiente</p>
                    <p className="font-display text-lg font-bold text-primary">
                      ${Number(data.inscripcion.saldo_pendiente).toLocaleString("es-AR")}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Credencial QR si está aprobada */}
              {data.inscripcion.estado === "aprobada" && (
                <QRCredencial
                  data={{
                    tramite_id: data.inscripcion.codigo_unico,
                    nombre: `${data.inscripcion.inscriptos?.nombre ?? ""} ${data.inscripcion.inscriptos?.apellido ?? ""}`.trim(),
                    categoria: data.inscripcion.tipos_inscripcion?.nombre ?? null,
                    numero: data.inscripcion.codigo_unico,
                  }}
                />
              )}

              {/* Checklist Documental */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" /> Documentación Requerida
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.documentos.map((doc) => {
                    const needsAction =
                      doc.estado === "pendiente" || doc.estado === "observado" || doc.estado === "rechazado";
                    return (
                      <div
                        key={doc.id}
                        className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">{doc.nombre_documento}</span>
                            {doc.obligatorio && <Badge variant="outline" className="text-[10px]">Obligatorio</Badge>}
                            <Badge
                              variant={
                                doc.estado === "aprobado"
                                  ? "secondary"
                                  : doc.estado === "observado" || doc.estado === "rechazado"
                                  ? "destructive"
                                  : "outline"
                              }
                              className="text-[10px]"
                            >
                              {ESTADO_DOCUMENTO_LABELS[doc.estado]}
                            </Badge>
                          </div>
                          {doc.motivo_observacion && (
                            <p className="flex items-center gap-1 text-xs text-destructive">
                              <AlertTriangle className="h-3.5 w-3.5" /> Motivo: {doc.motivo_observacion}
                            </p>
                          )}
                          {doc.nombre_archivo && (
                            <p className="text-xs text-muted-foreground">Archivo actual: {doc.nombre_archivo}</p>
                          )}
                        </div>

                        {needsAction && (
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-primary bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20">
                            {uploadingDocId === doc.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                            {doc.storage_path ? "Subir corrección" : "Subir archivo"}
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              className="hidden"
                              disabled={uploadingDocId === doc.id}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleDocUpload(doc.id, file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Pagos y Cuotas */}
              {Number(data.inscripcion.monto_total) > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display text-lg flex items-center gap-2">
                      <CreditCard className="h-5 w-5 text-primary" /> Pagos y Comprobantes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {data.pagos.length > 0 && (
                      <div className="space-y-2">
                        {data.pagos.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between rounded-md border border-border p-3 text-sm"
                          >
                            <div>
                              <span className="font-medium">${Number(p.monto).toLocaleString("es-AR")}</span>
                              <span className="ml-2 text-xs text-muted-foreground capitalize">
                                ({p.metodo} · Cuota {p.cuota_numero}/{p.total_cuotas})
                              </span>
                              {p.motivo_rechazo && (
                                <p className="text-xs text-destructive">Rechazado: {p.motivo_rechazo}</p>
                              )}
                            </div>
                            <Badge variant={p.estado === "rechazado" ? "destructive" : "secondary"}>
                              {p.estado === "aprobado" && <CheckCircle2 className="mr-1 h-3 w-3 text-green-500" />}
                              {p.estado === "rechazado" && <XCircle className="mr-1 h-3 w-3" />}
                              {(p.estado === "pendiente" || p.estado === "en_revision") && (
                                <Clock className="mr-1 h-3 w-3" />
                              )}
                              {ESTADO_PAGO_LABELS[p.estado]}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}

                    {Number(data.inscripcion.saldo_pendiente) > 0 && (
                      <form onSubmit={handleRegistrarPago} className="grid gap-3 rounded-lg border border-border bg-secondary/20 p-4 sm:grid-cols-2">
                        <div>
                          <Label className="text-xs">Monto a informar *</Label>
                          <Input
                            type="number"
                            value={pagoMonto}
                            onChange={(e) => setPagoMonto(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Método de pago</Label>
                          <Select value={pagoMetodo} onValueChange={(v) => setPagoMetodo(v as PagoMetodo)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="transferencia">Transferencia</SelectItem>
                              <SelectItem value="mercadopago">Mercado Pago</SelectItem>
                              <SelectItem value="efectivo">Efectivo</SelectItem>
                              <SelectItem value="tarjeta">Tarjeta</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">N° de operación / referencia</Label>
                          <Input value={pagoReferencia} onChange={(e) => setPagoReferencia(e.target.value)} />
                        </div>
                        <div>
                          <Label className="text-xs">Banco / Billetera</Label>
                          <Input value={pagoBanco} onChange={(e) => setPagoBanco(e.target.value)} />
                        </div>
                        <div className="sm:col-span-2">
                          <Label className="text-xs">Comprobante (JPG, PNG o PDF)</Label>
                          <Input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => setPagoFile(e.target.files?.[0] ?? null)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <Button type="submit" disabled={submittingPago} className="font-display">
                            {submittingPago && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Informar pago
                          </Button>
                        </div>
                      </form>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Historial de Comunicaciones */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-lg flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-primary" /> Historial de Eventos y Mensajes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {data.comunicaciones.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sin movimientos registrados todavía.</p>
                  ) : (
                    data.comunicaciones.map((c) => (
                      <div key={c.id} className="rounded-md border border-border p-3 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground mb-1">
                          <span className="uppercase font-semibold">{c.canal} · {c.tipo_evento}</span>
                          <span>{new Date(c.created_at).toLocaleString("es-AR")}</span>
                        </div>
                        {c.asunto && <p className="font-medium text-foreground">{c.asunto}</p>}
                        <p className="text-muted-foreground whitespace-pre-line">{c.contenido}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </section>
    </Layout>
  );
}
