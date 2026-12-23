import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { CheckCircle2, Eye, Loader2, RefreshCw, Search, Send, XCircle } from "lucide-react";
import { useSignedUrl } from "@/hooks/use-signed-url";
import {
  ESTADO_DOCUMENTO_LABELS,
  ESTADO_INSCRIPCION_LABELS,
  TRANSICIONES_VALIDAS,
} from "@/schemas/inscripcion.schema";
import {
  enviarNotificacionMulticanal,
  fetchAllInscripcionesAdmin,
  revisarDocumentoAdmin,
  transicionarEstadoInscripcion,
  type InscripcionConRelaciones,
} from "@/services/inscripciones.service";
import type { DocumentoRow, InscripcionEstado } from "@/integrations/supabase/types";

function DocPreview({ doc }: { doc: DocumentoRow }) {
  const url = useSignedUrl(doc.storage_bucket || "documentos", doc.storage_path);
  if (!doc.storage_path) return <span className="text-xs text-muted-foreground">Sin archivo cargado</span>;
  if (!url) return <span className="text-xs text-muted-foreground">Cargando vista previa...</span>;
  const isPdf = doc.mime_type === "application/pdf" || doc.storage_path.endsWith(".pdf");
  return isPdf ? (
    <a href={url} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary underline">
      Ver PDF ({doc.nombre_archivo || "archivo.pdf"})
    </a>
  ) : (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt={doc.nombre_documento} className="h-28 w-44 rounded border border-border object-cover" />
    </a>
  );
}

export default function AdminInscripciones() {
  const [rows, setRows] = useState<InscripcionConRelaciones[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [estadoFilter, setEstadoFilter] = useState<string>("todos");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<InscripcionConRelaciones | null>(null);
  const [motivoByDoc, setMotivoByDoc] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAllInscripcionesAdmin();
      setOfflineMode(false);
      setRows(data);
      if (selected) {
        const updated = data.find((r) => r.id === selected.id) ?? null;
        setSelected(updated);
      }
    } catch (err: unknown) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message?: unknown }).message ?? "")
          : String(err ?? "");
      if (rawMsg.toLowerCase().includes("fetch") || rawMsg.toLowerCase().includes("network") || !rawMsg) {
        setOfflineMode(true);
        setRows([]);
      } else {
        toast.error(rawMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = rows.filter((r) => {
    if (estadoFilter !== "todos" && r.estado !== estadoFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.codigo_unico.toLowerCase().includes(q) ||
      (r.inscriptos?.dni ?? "").toLowerCase().includes(q) ||
      `${r.inscriptos?.nombre ?? ""} ${r.inscriptos?.apellido ?? ""}`.toLowerCase().includes(q)
    );
  });

  const handleRevisarDoc = async (doc: DocumentoRow, estado: "aprobado" | "observado" | "rechazado") => {
    const motivo = motivoByDoc[doc.id]?.trim();
    if ((estado === "observado" || estado === "rechazado") && !motivo) {
      toast.error("Ingresá un motivo de observación o rechazo.");
      return;
    }
    setProcessingId(doc.id);
    try {
      await revisarDocumentoAdmin(doc.id, estado, motivo);
      toast.success(`Documento marcado como ${ESTADO_DOCUMENTO_LABELS[estado]}`);

      if ((estado === "observado" || estado === "rechazado") && selected?.inscripto_id) {
        const canales: ("email" | "telegram")[] = ["email"];
        if (selected.inscriptos?.telegram_chat_id) canales.push("telegram");
        await enviarNotificacionMulticanal({
          inscripto_id: selected.inscripto_id,
          inscripcion_id: selected.id,
          canales,
          tipo_evento: "doc_observado",
          asunto: `Acción requerida: ${doc.nombre_documento} (${selected.codigo_unico})`,
          contenido: `Tu documento "${doc.nombre_documento}" fue marcado como ${estado}. Motivo: ${motivo}. Podés subir una nueva versión desde el siguiente enlace.`,
          generar_magic_link: true,
        }).catch(() => {});
      }
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error actualizando documento");
    } finally {
      setProcessingId(null);
    }
  };

  const handleTransition = async (ins: InscripcionConRelaciones, nuevoEstado: InscripcionEstado) => {
    setProcessingId(ins.id);
    try {
      await transicionarEstadoInscripcion(ins.id, nuevoEstado);
      toast.success(`Estado actualizado a ${ESTADO_INSCRIPCION_LABELS[nuevoEstado]}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transición no permitida");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading && rows.length === 0) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código, DNI o nombre..."
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={estadoFilter} onValueChange={setEstadoFilter}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Filtrar por estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los estados</SelectItem>
              {(Object.keys(ESTADO_INSCRIPCION_LABELS) as InscripcionEstado[]).map((st) => (
                <SelectItem key={st} value={st}>
                  {ESTADO_INSCRIPCION_LABELS[st]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={load}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary">
            <tr>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Código</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Inscripto</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Tipo</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Estado</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Saldo</th>
              <th className="px-4 py-3 text-left font-display text-xs uppercase text-muted-foreground">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{r.codigo_unico}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">
                    {r.inscriptos?.nombre} {r.inscriptos?.apellido}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    DNI {r.inscriptos?.dni} · {r.inscriptos?.email}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{r.tipos_inscripcion?.nombre ?? "-"}</td>
                <td className="px-4 py-3">
                  <Badge variant={r.estado === "rechazada" ? "destructive" : r.estado === "aprobada" ? "default" : "secondary"}>
                    {ESTADO_INSCRIPCION_LABELS[r.estado]}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs font-medium">
                  ${Number(r.saldo_pendiente).toLocaleString("es-AR")}
                </td>
                <td className="px-4 py-3">
                  <Button size="sm" variant="outline" onClick={() => setSelected(r)} className="font-display text-xs">
                    <Eye className="mr-1 h-3.5 w-3.5" /> Gestionar
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No hay inscripciones que coincidan con el filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">
                  {selected.codigo_unico} — {selected.inscriptos?.nombre} {selected.inscriptos?.apellido}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {/* Transiciones de máquina de estados */}
                <div className="rounded-lg border border-border bg-secondary/20 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-muted-foreground">Estado actual</span>
                    <Badge>{ESTADO_INSCRIPCION_LABELS[selected.estado]}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {TRANSICIONES_VALIDAS[selected.estado].map((next) => (
                      <Button
                        key={next}
                        size="sm"
                        variant={next === "rechazada" ? "destructive" : next === "aprobada" ? "default" : "outline"}
                        disabled={processingId === selected.id}
                        onClick={() => handleTransition(selected, next)}
                        className="text-xs"
                      >
                        Pasar a {ESTADO_INSCRIPCION_LABELS[next]}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Checklist Documental */}
                <div className="space-y-3">
                  <h4 className="font-display text-sm font-semibold uppercase text-muted-foreground">
                    Checklist Documental ({selected.documentos?.length ?? 0})
                  </h4>
                  {(selected.documentos ?? []).map((doc) => (
                    <div key={doc.id} className="rounded-lg border border-border p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{doc.nombre_documento}</p>
                          <p className="text-xs text-muted-foreground">
                            Canal: {doc.origen_canal} · {doc.obligatorio ? "Obligatorio" : "Opcional"}
                          </p>
                        </div>
                        <Badge variant={doc.estado === "rechazado" || doc.estado === "observado" ? "destructive" : "secondary"}>
                          {ESTADO_DOCUMENTO_LABELS[doc.estado]}
                        </Badge>
                      </div>

                      <DocPreview doc={doc} />

                      <Textarea
                        placeholder="Motivo de observación o rechazo (requerido si se observa/rechaza)..."
                        value={motivoByDoc[doc.id] ?? doc.motivo_observacion ?? ""}
                        onChange={(e) => setMotivoByDoc({ ...motivoByDoc, [doc.id]: e.target.value })}
                        className="text-xs min-h-[56px]"
                      />

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={processingId === doc.id}
                          onClick={() => handleRevisarDoc(doc, "aprobado")}
                          className="text-xs"
                        >
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Aprobar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={processingId === doc.id}
                          onClick={() => handleRevisarDoc(doc, "observado")}
                          className="text-xs"
                        >
                          <Send className="mr-1 h-3.5 w-3.5" /> Observar + Enviar Magic Link
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={processingId === doc.id}
                          onClick={() => handleRevisarDoc(doc, "rechazado")}
                          className="text-xs"
                        >
                          <XCircle className="mr-1 h-3.5 w-3.5" /> Rechazar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
