import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Mail, MessageSquare, Send } from "lucide-react";
import { enviarNotificacionMulticanal } from "@/services/inscripciones.service";
import type { HistorialComunicacionRow } from "@/integrations/supabase/types";

interface MensajeConInscripto extends HistorialComunicacionRow {
  inscriptos: {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
    telegram_chat_id: number | null;
  } | null;
  inscripciones: {
    id: string;
    codigo_unico: string;
  } | null;
}

export default function AdminInbox() {
  const [mensajes, setMensajes] = useState<MensajeConInscripto[]>([]);
  const [loading, setLoading] = useState(true);
  const [canalFilter, setCanalFilter] = useState("todos");
  const [selectedInscriptoId, setSelectedInscriptoId] = useState<string | null>(null);

  // Compositor de respuesta
  const [asunto, setAsunto] = useState("");
  const [contenido, setContenido] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [sendTelegram, setSendTelegram] = useState(true);
  const [includeMagicLink, setIncludeMagicLink] = useState(false);
  const [sending, setSending] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("historial_comunicaciones")
      .select("*, inscriptos(id, nombre, apellido, email, telegram_chat_id), inscripciones(id, codigo_unico)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) toast.error(error.message);
    else {
      const list = (data ?? []) as MensajeConInscripto[];
      setMensajes(list);
      if (!selectedInscriptoId && list.length > 0) {
        setSelectedInscriptoId(list[0].inscripto_id);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("inbox-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "historial_comunicaciones" },
        () => {
          load();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Agrupar inscriptos únicos para la lista izquierda
  const inscriptosMap = new Map<string, MensajeConInscripto>();
  for (const m of mensajes) {
    if (!inscriptosMap.has(m.inscripto_id)) {
      inscriptosMap.set(m.inscripto_id, m);
    }
  }
  const conversaciones = Array.from(inscriptosMap.values());

  const hiloActual = mensajes.filter(
    (m) =>
      m.inscripto_id === selectedInscriptoId &&
      (canalFilter === "todos" || m.canal === canalFilter),
  );

  const activeMeta = selectedInscriptoId ? inscriptosMap.get(selectedInscriptoId) : null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInscriptoId || !contenido.trim()) return;
    const canales: ("email" | "telegram")[] = [];
    if (sendEmail) canales.push("email");
    if (sendTelegram) canales.push("telegram");
    if (canales.length === 0) {
      toast.error("Seleccioná al menos un canal (Email o Telegram).");
      return;
    }

    setSending(true);
    try {
      await enviarNotificacionMulticanal({
        inscripto_id: selectedInscriptoId,
        inscripcion_id: activeMeta?.inscripcion_id ?? null,
        canales,
        tipo_evento: "respuesta_admin",
        asunto: asunto.trim() || "Mensaje de Administración",
        contenido: contenido.trim(),
        generar_magic_link: includeMagicLink,
      });
      toast.success("Mensaje despachado");
      setAsunto("");
      setContenido("");
      setIncludeMagicLink(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error enviando mensaje");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Lista de inscriptos */}
      <div className="rounded-lg border border-border bg-card p-3 space-y-2 max-h-[620px] overflow-y-auto">
        <div className="flex items-center justify-between px-1 pb-2 border-b border-border">
          <span className="font-display text-xs uppercase tracking-wider text-muted-foreground">
            Conversaciones ({conversaciones.length})
          </span>
        </div>
        {conversaciones.map((c) => (
          <button
            key={c.inscripto_id}
            onClick={() => setSelectedInscriptoId(c.inscripto_id)}
            className={`w-full rounded-md border p-3 text-left transition ${
              selectedInscriptoId === c.inscripto_id
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-secondary/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm text-foreground">
                {c.inscriptos?.nombre} {c.inscriptos?.apellido}
              </span>
              <Badge variant="outline" className="text-[10px] uppercase">
                {c.canal}
              </Badge>
            </div>
            <p className="mt-1 truncate text-xs text-muted-foreground">{c.contenido}</p>
          </button>
        ))}
        {conversaciones.length === 0 && (
          <p className="py-8 text-center text-xs text-muted-foreground">Sin comunicaciones registradas.</p>
        )}
      </div>

      {/* Hilo unificado + Compositor */}
      <div className="lg:col-span-2 flex flex-col rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-4">
          <div>
            <h3 className="font-display text-base font-semibold">
              {activeMeta?.inscriptos
                ? `${activeMeta.inscriptos.nombre} ${activeMeta.inscriptos.apellido}`
                : "Seleccioná un inscripto"}
            </h3>
            {activeMeta?.inscriptos && (
              <p className="text-xs text-muted-foreground">
                {activeMeta.inscriptos.email} ·{" "}
                {activeMeta.inscriptos.telegram_chat_id ? "Telegram vinculado" : "Sin Telegram"}
              </p>
            )}
          </div>
          <Select value={canalFilter} onValueChange={setCanalFilter}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los canales</SelectItem>
              <SelectItem value="web">Web</SelectItem>
              <SelectItem value="telegram">Telegram</SelectItem>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="sistema">Sistema</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 space-y-3 p-4 max-h-[360px] overflow-y-auto">
          {hiloActual.map((m) => (
            <div
              key={m.id}
              className={`rounded-lg border p-3 text-xs ${
                m.direccion === "entrante"
                  ? "border-primary/30 bg-primary/5"
                  : "border-border bg-secondary/20"
              }`}
            >
              <div className="mb-1 flex items-center justify-between text-muted-foreground">
                <span className="font-semibold uppercase">
                  {m.canal} · {m.direccion} · {m.tipo_evento}
                </span>
                <span>{new Date(m.created_at).toLocaleString("es-AR")}</span>
              </div>
              {m.asunto && <p className="font-medium text-foreground mb-0.5">{m.asunto}</p>}
              <p className="whitespace-pre-line text-foreground/90">{m.contenido}</p>
            </div>
          ))}
        </div>

        {selectedInscriptoId && (
          <form onSubmit={handleSend} className="border-t border-border p-4 space-y-3 bg-secondary/10">
            <Input
              placeholder="Asunto del mensaje..."
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              className="h-8 text-xs"
            />
            <Textarea
              placeholder="Escribí tu respuesta para enviar por Email y/o Telegram..."
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              className="min-h-[70px] text-xs"
              required
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox checked={sendEmail} onCheckedChange={(v) => setSendEmail(!!v)} />
                  <Mail className="h-3.5 w-3.5" /> Email
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox checked={sendTelegram} onCheckedChange={(v) => setSendTelegram(!!v)} />
                  <MessageSquare className="h-3.5 w-3.5" /> Telegram
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox checked={includeMagicLink} onCheckedChange={(v) => setIncludeMagicLink(!!v)} />
                  <Label className="text-xs cursor-pointer">Incluir Magic Link de subsanación</Label>
                </label>
              </div>
              <Button type="submit" size="sm" disabled={sending} className="font-display text-xs">
                {sending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1 h-3.5 w-3.5" />}
                Enviar
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
