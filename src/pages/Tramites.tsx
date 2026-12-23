import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowRight, Loader2, Lock, CheckCircle, Clock, XCircle, CalendarOff, AlertTriangle } from "lucide-react";
import { TRAMITE_CONFIG, type TramitePeriod, type TramiteType, isPeriodOpen } from "@/lib/tramite-types";
import PaymentSection, { type DatosPago, type MedioPago } from "@/components/PaymentSection";
import CarrerasInscripcion from "@/components/CarrerasInscripcion";
import FichaMedicaForm from "@/components/FichaMedicaForm";
import { REGLAS_FALLBACK, fetchReglasActivas, validarElegibilidad, type CategoriaRegla } from "@/lib/rules";
import {
  esCategoriaMX3,
  NUMEROS_BLOQUEADOS_MX3,
  verificarNumeroDisponibleEnPista,
} from "@/lib/categorias-reglamento";

interface Category {
  id: string;
  name: string;
}

interface Reservation {
  id: string;
  number: number;
  status: string;
  requires_admin: boolean | null;
  created_at: string | null;
  categories: { name: string } | null;
}

interface Submission {
  id: string;
  tramite_type: TramiteType;
  status: string;
  created_at: string | null;
  categories: { name: string } | null;
  data: Record<string, string>;
}

const Tramites = () => {
  const { user, profile, isApproved, needsProfileConfirmation, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [periods, setPeriods] = useState<TramitePeriod[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  // Form states
  const [activeForm, setActiveForm] = useState<TramiteType | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedNumber, setSelectedNumber] = useState("");
  const [marca, setMarca] = useState("");
  const [motivo, setMotivo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reservaErrors, setReservaErrors] = useState<{ category?: string; number?: string }>({});
  const [showFichaMedica, setShowFichaMedica] = useState(false);
  const [fichaMedicaData, setFichaMedicaData] = useState<any>(null);

  // Payment state (per-form, reset on resetForm)
  const [medioPago, setMedioPago] = useState<MedioPago | null>(null);
  const [comprobantePath, setComprobantePath] = useState<string | null>(null);
  const [datosPago, setDatosPago] = useState<DatosPago>({});
  const [activeRules, setActiveRules] = useState<CategoriaRegla[]>([]);

  useEffect(() => {
    fetchPeriods();
    loadRules();
    if (user && isApproved) {
      fetchCategories();
      fetchReservations();
      fetchSubmissions();
    }
  }, [user, isApproved]);

  const fetchPeriods = async () => {
    const { data } = await supabase.from("tramite_periods").select("*");
    if (data) setPeriods(data as unknown as TramitePeriod[]);
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from("categories").select("*").eq("active", true).order("name");
    if (data) setCategories(data);
  };

  const fetchReservations = async () => {
    const { data } = await supabase
      .from("number_reservations")
      .select("id, number, status, requires_admin, created_at, categories(name)")
      .order("created_at", { ascending: false });
    if (data) setReservations(data as unknown as Reservation[]);
  };

  const fetchSubmissions = async () => {
    const { data } = await supabase
      .from("tramite_submissions")
      .select("id, tramite_type, status, created_at, categories(name), data")
      .order("created_at", { ascending: false });
    if (data) setSubmissions(data as unknown as Submission[]);
  };

  const loadRules = async () => {
    const rules = await fetchReglasActivas();
    setActiveRules(rules);
  };

  const getPeriod = (type: TramiteType) => periods.find((p) => p.tramite_type === type);

  const resetForm = () => {
    setActiveForm(null);
    setSelectedCategory("");
    setSelectedNumber("");
    setReservaErrors({});
    setMarca("");
    setMotivo("");
    setMedioPago(null);
    setComprobantePath(null);
    setDatosPago({});
    setShowFichaMedica(false);
    setFichaMedicaData(null);
  };

  const handleCategoryChange = (catId: string) => {
    const cat = categories.find(c => c.id === catId);
    if (cat && profile) {
      const slug = cat.name.toLowerCase().includes('600') ? '600cc' : 
                   cat.name.toLowerCase().includes('superbike') ? 'superbike' : 
                   cat.name.toLowerCase().includes('250') ? '250cc' : null;
      
      const rule = activeRules.find(r => r.slug === slug);
      if (rule) {
        const { elegible, motivo } = validarElegibilidad(profile, rule);
        if (!elegible) {
          toast.error(motivo);
          return;
        }
      }
    }
    setSelectedCategory(catId);
    setReservaErrors((prev) => {
      if (!prev.category) return prev;
      const next = { ...prev };
      delete next.category;
      return next;
    });
  };

  // Reserva de número
  const handleSubmitReservation = async () => {
    if (!profile) return;
    const errors: { category?: string; number?: string } = {};

    if (!selectedCategory) {
      errors.category = "Seleccioná una categoría.";
    } else {
      const selectedCatName = categories.find((c) => c.id === selectedCategory)?.name;
      const existingInCategory = reservations.find(
        (r) =>
          r.status !== "rejected" &&
          selectedCatName &&
          r.categories?.name?.toLowerCase() === selectedCatName.toLowerCase()
      );
      if (existingInCategory) {
        errors.category = `Ya tenés una reserva registrada en ${selectedCatName} (N° #${existingInCategory.number}). No podés generar una nueva reserva para la misma categoría.`;
      }
    }

    const rawNum = selectedNumber.trim();
    const num = Number(rawNum);
    const selectedCatName = categories.find((c) => c.id === selectedCategory)?.name || "";
    if (!rawNum) {
      errors.number = "Ingresá un número de moto.";
    } else if (!Number.isInteger(num) || num < 6 || num > 999) {
      errors.number = "El número debe ser un entero entre 6 y 999 (1 al 5 reservados).";
    } else if (selectedCatName) {
      const disp = verificarNumeroDisponibleEnPista(
        num,
        selectedCatName,
        reservations
          .filter((r) => r.status !== "rejected" && r.categories?.name)
          .map((r) => ({ numero: String(r.number), clase: r.categories!.name }))
      );
      if (!disp.disponible) {
        errors.number = disp.motivo || `El número #${num} no está disponible en ${selectedCatName}.`;
      }
    }

    if (Object.keys(errors).length > 0) {
      setReservaErrors(errors);
      toast.error("Revisá los campos resaltados antes de enviar la reserva.");
      return;
    }

    setReservaErrors({});
    setSubmitting(true);
    const { error } = await supabase.from("number_reservations").insert({
      user_id: user!.id,
      profile_id: profile.id,
      category_id: selectedCategory,
      number: num,
    });
    setSubmitting(false);

    if (error) {
      if (error.code === "23505") {
        const msg = "Ese número ya está reservado en esa categoría.";
        setReservaErrors({ number: msg });
        toast.error(msg);
      } else {
        toast.error(error.message);
      }
    } else {
      toast.success(num <= 10 ? "Reserva enviada. Pendiente de aprobación del admin." : "Número reservado con éxito.");
      resetForm();
      fetchReservations();
    }
  };

  // Generic submission for licencia, alta_pista, reclamo
  const handleSubmitTramite = async (type: TramiteType) => {
    if (!profile) return;
    const data: Record<string, any> = {};
    if (type === "licencia_anual" || type === "alta_pista") {
      if (!selectedCategory) { toast.error("Seleccioná una categoría"); return; }
      if (type === "alta_pista" && !marca) { toast.error("Ingresá la marca del vehículo"); return; }
      data.marca = marca;
      if (type === "licencia_anual" && fichaMedicaData) {
        data.ficha_medica = fichaMedicaData;
      }
    }
    if (type === "reclamo_deportivo") {
      if (!motivo.trim()) { toast.error("Ingresá el motivo del reclamo"); return; }
      data.motivo = motivo;
    }

    // Payment validation for inscription-type trámites
    const requierePago = type === "licencia_anual" || type === "alta_pista";
    if (requierePago) {
      if (!medioPago) { toast.error("Elegí un medio de pago"); return; }
      if (medioPago === "transferencia" && !comprobantePath) {
        toast.error("Subí el comprobante de transferencia"); return;
      }
    }

    setSubmitting(true);
    const { error } = await supabase.from("tramite_submissions").insert({
      user_id: user!.id,
      profile_id: profile.id,
      tramite_type: type,
      category_id: selectedCategory || null,
      data,
      medio_pago: requierePago ? medioPago : null,
      comprobante_url: requierePago && medioPago === "transferencia" ? comprobantePath : null,
      datos_pago: requierePago && medioPago === "transferencia" ? (datosPago as never) : {},
      pago_status: requierePago
        ? medioPago === "efectivo"
          ? "pendiente_efectivo"
          : "pendiente"
        : "no_aplica",
      documento_status: "pendiente",
    });
    setSubmitting(false);

    if (error) toast.error(error.message);
    else {
      toast.success("Trámite enviado. Pendiente de validación admin.");
      resetForm();
      fetchSubmissions();
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "approved": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "rejected": return <XCircle className="h-4 w-4 text-destructive" />;
      default: return <Clock className="h-4 w-4 text-accent" />;
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "approved": return "Aprobado";
      case "rejected": return "Rechazado";
      default: return "Pendiente";
    }
  };

  const formatCloseDate = (period: TramitePeriod | undefined) => {
    if (!period) return "";
    return new Date(period.close_date).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
  };

  // Loading
  if (authLoading) {
    return (
      <Layout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <Layout>
        <section className="flex min-h-[60vh] items-center justify-center py-20">
          <div className="text-center">
            <Lock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 font-display text-3xl font-bold text-foreground">Acceso Restringido</h1>
            <p className="mb-6 text-muted-foreground">Necesitás iniciar sesión para acceder a los trámites.</p>
            <Button onClick={() => navigate("/auth")} className="font-display">
              Iniciar Sesión <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  // Not approved
  if (user && !isApproved) {
    return (
      <Layout>
        <section className="flex min-h-[60vh] items-center justify-center py-20">
          <div className="text-center">
            <Clock className="mx-auto mb-4 h-12 w-12 text-accent" />
            <h1 className="mb-2 font-display text-3xl font-bold text-foreground">Cuenta Pendiente</h1>
            <p className="mb-2 text-muted-foreground">Tu cuenta está pendiente de aprobación por un administrador de CAMOD.</p>
            <p className="text-sm text-muted-foreground">Una vez aprobada, podrás acceder a todos los trámites.</p>
          </div>
        </section>
      </Layout>
    );
  }
  // Profile confirmation needed
  if (user && isApproved && needsProfileConfirmation) {
    return (
      <Layout>
        <section className="flex min-h-[60vh] items-center justify-center py-20">
          <div className="text-center">
            <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-accent" />
            <h1 className="mb-2 font-display text-3xl font-bold text-foreground">Actualización de Datos Requerida</h1>
            <p className="mb-2 text-muted-foreground">
              Debés actualizar o confirmar tus datos personales (declaración jurada) para poder realizar trámites.
            </p>
            <p className="mb-6 text-sm text-muted-foreground">
              Esta actualización es obligatoria cada 3 meses.
            </p>
            <Button onClick={() => navigate("/mi-perfil")} className="font-display">
              Actualizar Datos <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  const tramiteCards: { type: TramiteType; renderForm: () => React.ReactNode }[] = [
    {
      type: "reserva_numero",
      renderForm: () => (
        <div className="space-y-4 rounded-md border border-border bg-background p-4">
          <div>
            <Label className={reservaErrors.category ? "text-destructive font-semibold" : ""}>Categoría *</Label>
            <Select value={selectedCategory} onValueChange={handleCategoryChange}>
              <SelectTrigger className={reservaErrors.category ? "border-destructive ring-1 ring-destructive focus:ring-destructive bg-destructive/5" : ""}>
                <SelectValue placeholder="Seleccionar categoría" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {reservaErrors.category && (
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{reservaErrors.category}</span>
              </p>
            )}
          </div>
          <div>
            <Label className={reservaErrors.number ? "text-destructive font-semibold" : ""}>
              Número (6 al 999) *
            </Label>
            <Input
              type="number"
              min={6}
              max={999}
              placeholder="Ej: 42"
              value={selectedNumber}
              aria-invalid={!!reservaErrors.number}
              className={reservaErrors.number ? "border-destructive ring-1 ring-destructive focus-visible:ring-destructive bg-destructive/5" : ""}
              onChange={(e) => {
                setSelectedNumber(e.target.value);
                setReservaErrors((prev) => {
                  if (!prev.number) return prev;
                  const next = { ...prev };
                  delete next.number;
                  return next;
                });
              }}
            />
            {reservaErrors.number && (
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{reservaErrors.number}</span>
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSubmitReservation} disabled={submitting} className="font-display" size="sm">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Reservar
            </Button>
            <Button variant="ghost" size="sm" onClick={resetForm} className="font-display">Cancelar</Button>
          </div>
        </div>
      ),
    },
    {
      type: "licencia_anual",
      renderForm: () => (
        <div className="space-y-6 rounded-md border border-border bg-background p-4">
          {!showFichaMedica && !fichaMedicaData ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Para tramitar la licencia anual, primero debés completar tu Ficha Médica Digital.</p>
              <Button onClick={() => setShowFichaMedica(true)} className="w-full font-display">Completar Ficha Médica Online</Button>
            </div>
          ) : showFichaMedica ? (
            <FichaMedicaForm onSuccess={(data) => { setFichaMedicaData(data); setShowFichaMedica(false); }} />
          ) : (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center gap-2 rounded-md bg-green-500/10 p-3 text-green-500 text-xs">
                <CheckCircle size={16} /> Ficha Médica completada digitalmente.
              </div>
              <div>
                <Label>Categoría</Label>
                <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <PaymentSection
                userId={user!.id}
                fileNamePrefix="comprobante-licencia"
                medioPago={medioPago}
                setMedioPago={setMedioPago}
                comprobantePath={comprobantePath}
                setComprobantePath={setComprobantePath}
                datosPago={datosPago}
                setDatosPago={setDatosPago}
              />
              <div className="flex gap-2">
                <Button 
                  onClick={() => handleSubmitTramite("licencia_anual")} 
                  disabled={!selectedCategory || submitting} 
                  className="font-display" 
                  size="sm"
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Enviar Trámite Completo
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setFichaMedicaData(null); resetForm(); }} className="font-display">Reiniciar</Button>
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      type: "alta_pista",
      renderForm: () => (
        <div className="space-y-4 rounded-md border border-border bg-background p-4">
          <div>
            <Label>Categoría</Label>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Marca del vehículo</Label>
            <Input placeholder="Ej: Honda CRF 250" value={marca} onChange={(e) => setMarca(e.target.value)} />
          </div>
          <PaymentSection
            userId={user!.id}
            fileNamePrefix="comprobante-alta"
            medioPago={medioPago}
            setMedioPago={setMedioPago}
            comprobantePath={comprobantePath}
            setComprobantePath={setComprobantePath}
            datosPago={datosPago}
            setDatosPago={setDatosPago}
          />
          <div className="flex gap-2">
            <Button onClick={() => handleSubmitTramite("alta_pista")} disabled={!selectedCategory || !marca || submitting} className="font-display" size="sm">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Solicitar Alta
            </Button>
            <Button variant="ghost" size="sm" onClick={resetForm} className="font-display">Cancelar</Button>
          </div>
        </div>
      ),
    },
    {
      type: "reclamo_deportivo",
      renderForm: () => (
        <div className="space-y-4 rounded-md border border-border bg-background p-4">
          <div>
            <Label>Motivo del reclamo</Label>
            <Textarea placeholder="Describí el motivo del reclamo..." value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={4} />
          </div>
          <div className="flex gap-2">
            <Button onClick={() => handleSubmitTramite("reclamo_deportivo")} disabled={!motivo.trim() || submitting} className="font-display" size="sm">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Enviar Reclamo
            </Button>
            <Button variant="ghost" size="sm" onClick={resetForm} className="font-display">Cancelar</Button>
          </div>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <h1 className="mb-2 font-display text-4xl font-bold text-foreground">Trámites</h1>
          <p className="mb-8 text-muted-foreground">
            Bienvenido, {profile?.nombre} {profile?.apellido}. Gestioná tus trámites desde acá.
          </p>

          <div className="grid gap-6 lg:grid-cols-2">
            {tramiteCards.map(({ type, renderForm }) => {
              const config = TRAMITE_CONFIG[type];
              const period = getPeriod(type);
              const open = isPeriodOpen(period);

              return (
                <div key={type} className="rounded-lg border border-border bg-card p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold text-foreground">{config.label}</h2>
                    {open ? (
                      <Badge className="font-display text-[10px] bg-green-500/10 text-green-500 border-green-500/20">Abierto</Badge>
                    ) : (
                      <Badge variant="secondary" className="font-display text-[10px]">Cerrado</Badge>
                    )}
                  </div>
                  <p className="mb-4 text-sm text-muted-foreground">{config.description}</p>

                  {!open ? (
                    <div className="flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                      <CalendarOff className="h-4 w-4" />
                      <span>
                        Inscripción cerrada.
                        {period?.active && ` Abre el ${new Date(period.open_date).toLocaleDateString("es-AR", { day: "numeric", month: "long" })}.`}
                      </span>
                    </div>
                  ) : activeForm === type ? (
                    renderForm()
                  ) : (
                    <Button
                      onClick={() => setActiveForm(type)}
                      variant="ghost"
                      size="sm"
                      className="font-display text-xs tracking-wider text-primary"
                    >
                      Iniciar trámite <ArrowRight size={14} className="ml-1" />
                    </Button>
                  )}

                  {open && period && (
                    <p className="mt-3 text-[11px] text-muted-foreground">
                      Cierra: {formatCloseDate(period)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inscripción a carreras */}
          {profile && (
            <div className="mt-10">
              <h2 className="mb-2 font-display text-2xl font-bold text-foreground">Carreras del Calendario</h2>
              <p className="mb-4 text-sm text-muted-foreground">Inscribite a las próximas carreras con inscripción abierta.</p>
              <CarrerasInscripcion userId={user!.id} profileId={profile.id} categories={categories} />
            </div>
          )}

          {/* Mis Reservas */}
          {reservations.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-4 font-display text-2xl font-bold text-foreground">Mis Reservas de Número</h2>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-secondary">
                    <tr>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Categoría</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Número</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Estado</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservations.map((r) => (
                      <tr key={r.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3 font-medium text-foreground">{r.categories?.name || "-"}</td>
                        <td className="px-4 py-3 font-display text-lg font-bold text-primary">#{r.number}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5">{statusIcon(r.status)}<span className="text-foreground">{statusLabel(r.status)}</span></span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{r.created_at ? new Date(r.created_at).toLocaleDateString("es-AR") : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Mis Trámites */}
          {submissions.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-4 font-display text-2xl font-bold text-foreground">Mis Trámites</h2>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-secondary">
                    <tr>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Trámite</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Categoría</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Estado</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((s) => (
                      <tr key={s.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3 font-medium text-foreground">{TRAMITE_CONFIG[s.tramite_type]?.label}</td>
                        <td className="px-4 py-3 text-muted-foreground">{s.categories?.name || "-"}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5">{statusIcon(s.status)}<span className="text-foreground">{statusLabel(s.status)}</span></span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{s.created_at ? new Date(s.created_at).toLocaleDateString("es-AR") : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Tramites;
