import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, Shield, Loader2, Download, LogOut, RefreshCw } from "lucide-react";
import * as XLSX from "xlsx";
import AdminPeriods from "@/components/admin/AdminPeriods";
import AdminSubmissions from "@/components/admin/AdminSubmissions";
import AdminCarreras from "@/components/admin/AdminCarreras";
import AdminRules from "@/components/admin/AdminRules";
import AdminInscripciones from "@/components/admin/AdminInscripciones";
import AdminPagos from "@/components/admin/AdminPagos";
import AdminInbox from "@/components/admin/AdminInbox";
import AdminTiposInscripcion from "@/components/admin/AdminTiposInscripcion";
import AdminRoles from "@/components/admin/AdminRoles";

interface PendingProfile {
  id: string;
  user_id: string;
  dni: string;
  nombre: string;
  apellido: string;
  email: string | null;
  telefono: string | null;
  approved: boolean | null;
  created_at: string | null;
}

interface PendingReservation {
  id: string;
  number: number;
  status: string;
  requires_admin: boolean | null;
  created_at: string | null;
  profiles: { nombre: string; apellido: string; dni: string } | null;
  categories: { name: string } | null;
}

const Admin = () => {
  const { user, isAdmin, appRole, switchRolePreview, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<PendingProfile[]>([]);
  const [reservations, setReservations] = useState<PendingReservation[]>([]);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (isAdmin) { fetchProfiles(); fetchReservations(); }
  }, [isAdmin]);

  const fetchProfiles = async () => {
    try {
      const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (data) setProfiles(data);
    } catch {
      // Modo local / sin conexión a Supabase
    }
  };

  const fetchReservations = async () => {
    try {
      const { data } = await supabase
        .from("number_reservations")
        .select("id, number, status, requires_admin, created_at, profiles(nombre, apellido, dni), categories(name)")
        .order("created_at", { ascending: false });
      if (data) setReservations(data as unknown as PendingReservation[]);
    } catch {
      // Modo local / sin conexión a Supabase
    }
  };

  const approveProfile = async (id: string) => {
    setProcessing(id);
    const { error } = await supabase.from("profiles").update({ approved: true }).eq("id", id);
    setProcessing(null);
    if (error) toast.error(error.message);
    else { toast.success("Piloto aprobado"); fetchProfiles(); }
  };

  const updateReservation = async (id: string, status: "approved" | "rejected") => {
    setProcessing(id);
    const { error } = await supabase.from("number_reservations").update({ status }).eq("id", id);
    setProcessing(null);
    if (error) toast.error(error.message);
    else { toast.success(status === "approved" ? "Reserva aprobada" : "Reserva rechazada"); fetchReservations(); }
  };

  const exportToExcel = () => {
    const rows = reservations
      .filter((r) => r.status === "approved")
      .map((r) => ({
        Piloto: `${r.profiles?.nombre || ""} ${r.profiles?.apellido || ""}`.trim(),
        DNI: r.profiles?.dni || "",
        Categoría: r.categories?.name || "",
        Número: r.number,
        Estado: "Aprobado",
        Fecha: r.created_at ? new Date(r.created_at).toLocaleDateString("es-AR") : "",
      }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pilotos");
    XLSX.writeFile(wb, "pilotos_numeros.xlsx");
    toast.success("Archivo Excel descargado");
  };

  if (authLoading) return <Layout><div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></Layout>;
  if (!user) return null;
  if (!isAdmin) {
    return (
      <Layout>
        <section className="py-20">
          <div className="container max-w-xl">
            <div className="rounded-xl border border-border bg-card p-6 text-center space-y-4">
              <Shield className="mx-auto h-10 w-10 text-destructive" />
              <h1 className="font-display text-2xl font-bold text-foreground">Acceso Restringido — Panel Admin</h1>
              <p className="text-sm text-muted-foreground">
                Tu cuenta (<strong>{user.email}</strong>) no tiene asignado el rol <code>admin</code> en Supabase.
              </p>
              <div className="rounded-md bg-secondary/60 p-3 text-left text-xs font-mono break-all">
                INSERT INTO public.user_roles (user_id, role) VALUES ('{user.id}', 'admin');
              </div>
              <Button onClick={() => navigate("/")} variant="outline" className="font-display text-xs">
                Volver al inicio
              </Button>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  const pendingProfiles = profiles.filter((p) => !p.approved);
  const pendingReservations = reservations.filter((r) => r.status === "pending");

  return (
    <Layout>
      <section className="py-20">
        <div className="container">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">Panel Admin</h1>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1">
                <RefreshCw className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium text-muted-foreground">Cambiar rol:</span>
                <select
                  value={appRole || "admin"}
                  onChange={(e) => {
                    const nextRole = e.target.value as "admin" | "piloto" | "concurrente" | "federacion";
                    switchRolePreview(nextRole);
                    toast.success(`Cambiaste la vista al rol ${nextRole.toUpperCase()}`);
                    if (nextRole === "federacion") navigate("/tramite-licencia?modo=nacionales");
                    else if (nextRole === "piloto" || nextRole === "concurrente") navigate("/pilotos");
                  }}
                  className="bg-transparent text-xs font-display font-semibold text-foreground focus:outline-none cursor-pointer"
                >
                  <option value="admin">Admin</option>
                  <option value="piloto">Piloto</option>
                  <option value="concurrente">Concurrente</option>
                  <option value="federacion">Federación</option>
                </select>
              </div>
              <Button onClick={exportToExcel} variant="outline" size="sm" className="font-display gap-1.5 text-xs">
                <Download className="h-4 w-4" />
                Exportar Excel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="font-display gap-1.5 text-xs"
                onClick={async () => {
                  await signOut();
                  toast.success("Sesión cerrada. Podés ingresar con otro usuario.");
                  navigate("/auth");
                }}
              >
                <LogOut className="h-4 w-4" />
                Cerrar Sesión
              </Button>
            </div>
          </div>

          <Tabs defaultValue="roles">
            <TabsList className="mb-6 flex flex-wrap h-auto gap-1">
              <TabsTrigger value="inscripciones-core" className="font-display">Inscripciones</TabsTrigger>
              <TabsTrigger value="pagos" className="font-display">Pagos y Cuotas</TabsTrigger>
              <TabsTrigger value="bandeja" className="font-display">Bandeja Unificada</TabsTrigger>
              <TabsTrigger value="tipos" className="font-display">Tipos y Checklist</TabsTrigger>
              <TabsTrigger value="pilotos" className="font-display">
                Pilotos {pendingProfiles.length > 0 && <Badge variant="destructive" className="ml-2 text-[10px]">{pendingProfiles.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="reservas" className="font-display">
                Reservas {pendingReservations.length > 0 && <Badge variant="destructive" className="ml-2 text-[10px]">{pendingReservations.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="tramites" className="font-display">Trámites Legacy</TabsTrigger>
              <TabsTrigger value="inscripciones" className="font-display">Períodos</TabsTrigger>
              <TabsTrigger value="carreras" className="font-display">Carreras</TabsTrigger>
              <TabsTrigger value="reglas" className="font-display">Reglas</TabsTrigger>
              <TabsTrigger value="roles" className="font-display">Roles y Usuarios</TabsTrigger>
            </TabsList>

            <TabsContent value="inscripciones-core">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Gestión de Inscripciones y Documentación</h2>
              <AdminInscripciones />
            </TabsContent>

            <TabsContent value="pagos">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Control y Conciliación de Pagos</h2>
              <AdminPagos />
            </TabsContent>

            <TabsContent value="bandeja">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Bandeja Unificada (Web · Telegram · Email)</h2>
              <AdminInbox />
            </TabsContent>

            <TabsContent value="tipos">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Tipos de Inscripción y Checklist Documental</h2>
              <AdminTiposInscripcion />
            </TabsContent>

            <TabsContent value="roles">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Gestión de Roles y Permisos de Usuarios</h2>
              <AdminRoles />
            </TabsContent>

            <TabsContent value="pilotos">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-secondary">
                    <tr>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Nombre</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">DNI</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Email</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Estado</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles.map((p) => (
                      <tr key={p.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3 font-medium text-foreground">{p.nombre} {p.apellido}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p.dni}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p.email || "-"}</td>
                        <td className="px-4 py-3">
                          {p.approved ? (
                            <span className="inline-flex items-center gap-1 text-green-500"><CheckCircle className="h-4 w-4" /> Aprobado</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-accent"><Clock className="h-4 w-4" /> Pendiente</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {!p.approved && (
                            <Button size="sm" onClick={() => approveProfile(p.id)} disabled={processing === p.id} className="font-display text-xs">
                              {processing === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aprobar"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {profiles.length === 0 && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No hay pilotos registrados.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value="reservas">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-secondary">
                    <tr>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Piloto</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Categoría</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Número</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Estado</th>
                      <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservations.map((r) => (
                      <tr key={r.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3 font-medium text-foreground">
                          {r.profiles?.nombre} {r.profiles?.apellido}
                          <span className="ml-2 text-xs text-muted-foreground">DNI: {r.profiles?.dni}</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{r.categories?.name || "-"}</td>
                        <td className="px-4 py-3 font-display text-lg font-bold text-primary">#{r.number}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1">
                            {r.status === "approved" && <CheckCircle className="h-4 w-4 text-green-500" />}
                            {r.status === "rejected" && <XCircle className="h-4 w-4 text-destructive" />}
                            {r.status === "pending" && <Clock className="h-4 w-4 text-accent" />}
                            <span className="text-foreground">
                              {r.status === "approved" ? "Aprobado" : r.status === "rejected" ? "Rechazado" : "Pendiente"}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {r.status === "pending" && (
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => updateReservation(r.id, "approved")} disabled={processing === r.id} className="font-display text-xs">
                                Aprobar
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => updateReservation(r.id, "rejected")} disabled={processing === r.id} className="font-display text-xs">
                                Rechazar
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {reservations.length === 0 && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No hay reservas.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value="inscripciones">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Períodos de Inscripción</h2>
              <p className="mb-6 text-sm text-muted-foreground">
                Activá y configurá las fechas de apertura/cierre para cada trámite. Solo cuando el período esté activo y dentro de las fechas, los pilotos podrán iniciar el trámite.
              </p>
              <AdminPeriods />
            </TabsContent>

            <TabsContent value="tramites">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Trámites Enviados</h2>
              <AdminSubmissions />
            </TabsContent>

            <TabsContent value="carreras">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Carreras del Calendario</h2>
              <p className="mb-6 text-sm text-muted-foreground">Cargá las fechas del calendario y habilitá la inscripción para cada carrera.</p>
              <AdminCarreras />
            </TabsContent>

            <TabsContent value="reglas">
              <AdminRules />
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
};

export default Admin;
