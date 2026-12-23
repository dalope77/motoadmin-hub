import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_ADMIN_EMAIL,
  getLocalRolesMap,
  removeLocalRoleForEmail,
  setLocalRoleForEmail,
} from "@/lib/local-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Save, Search, Shield, UserPlus } from "lucide-react";

type RoleValue = "admin" | "piloto" | "concurrente" | "federacion";

interface UserWithRole {
  user_id: string;
  nombre: string;
  apellido: string;
  email: string;
  dni: string;
  role: RoleValue;
}

const ROLE_META: Record<RoleValue, { label: string; desc: string; badgeClass: string }> = {
  admin: {
    label: "Admin",
    desc: "Acceso total y modificación de todo el sistema",
    badgeClass: "bg-red-500/15 text-red-700 border-red-500/30",
  },
  piloto: {
    label: "Piloto",
    desc: "Reglamentos, calendarios, reserva de números y trámite de licencias",
    badgeClass: "bg-sky-500/15 text-sky-700 border-sky-500/30",
  },
  concurrente: {
    label: "Concurrente",
    desc: "Reglamentos, calendarios, reserva de números y trámite de licencias",
    badgeClass: "bg-indigo-500/15 text-indigo-700 border-indigo-500/30",
  },
  federacion: {
    label: "Federación",
    desc: "Solo lectura en Licencias Nacionales y Provinciales",
    badgeClass: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  },
};

export default function AdminRoles() {
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, RoleValue>>({});
  const [loading, setLoading] = useState(true);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleValue | "all">("all");

  // Invitación / Asignación de rol por Email (especialmente Federaciones por invitación)
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<RoleValue>("federacion");
  const [localRolesMap, setLocalRolesMap] = useState<Record<string, RoleValue>>(() => getLocalRolesMap());

  // Asignación manual por UUID (para usuarios nuevos sin fila en profiles)
  const [manualUserId, setManualUserId] = useState("");
  const [manualRole, setManualRole] = useState<RoleValue>("federacion");
  const [savingManual, setSavingManual] = useState(false);

  const handleInviteByEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inviteEmail.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      toast.error("Ingresá un correo electrónico válido para invitar.");
      return;
    }
    setLocalRoleForEmail(clean, inviteRole);
    setLocalRolesMap(getLocalRolesMap());
    setInviteEmail("");
    toast.success(`Rol ${ROLE_META[inviteRole].label} asignado/invitado para ${clean}.`);
  };

  const handleRemoveInvite = (email: string) => {
    removeLocalRoleForEmail(email);
    setLocalRolesMap(getLocalRolesMap());
    toast.success(`Invitación/rol removido para ${email}.`);
  };

  const loadUsersAndRoles = async () => {
    setLoading(true);
    try {
      const [{ data: profilesData }, { data: rolesData }] = await Promise.all([
        supabase
          .from("profiles")
          .select("user_id, nombre, apellido, email, dni")
          .order("created_at", { ascending: false }),
        (supabase as any).from("user_roles").select("user_id, role"),
      ]);

      const roleMap = new Map<string, RoleValue>();
      if (Array.isArray(rolesData)) {
        for (const r of rolesData) {
          const val = String(r.role) as RoleValue;
          const prev = roleMap.get(r.user_id);
          // Prioridad: admin > federacion > concurrente > piloto
          const prio: Record<string, number> = { admin: 1, federacion: 2, concurrente: 3, piloto: 4 };
          if (!prev || (prio[val] ?? 9) < (prio[prev] ?? 9)) {
            roleMap.set(r.user_id, val);
          }
        }
      }

      const list: UserWithRole[] = [];
      const seen = new Set<string>();

      for (const p of profilesData ?? []) {
        if (!p.user_id) continue;
        seen.add(p.user_id);
        list.push({
          user_id: p.user_id,
          nombre: p.nombre || "",
          apellido: p.apellido || "",
          email: p.email || "-",
          dni: p.dni || "-",
          role: roleMap.get(p.user_id) || "piloto",
        });
      }

      // Incluir usuarios que tengan rol en user_roles aunque no tengan perfil
      roleMap.forEach((role, uid) => {
        if (!seen.has(uid)) {
          list.push({
            user_id: uid,
            nombre: "Usuario",
            apellido: "(sin perfil)",
            email: uid,
            dni: "-",
            role,
          });
        }
      });

      setUsers(list);
      const initialDrafts: Record<string, RoleValue> = {};
      list.forEach((u) => {
        initialDrafts[u.user_id] = u.role;
      });
      setDraftRoles(initialDrafts);
    } catch {
      // Si Supabase no responde (Failed to fetch), se opera en modo local sin bloquear la gestión de roles por email
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsersAndRoles();
  }, []);

  const assignRole = async (uid: string, newRole: RoleValue) => {
    setSavingUid(uid);
    try {
      // Limpiar roles previos del usuario y asignar el nuevo
      await (supabase as any).from("user_roles").delete().eq("user_id", uid);
      const { error } = await (supabase as any)
        .from("user_roles")
        .insert({ user_id: uid, role: newRole });

      if (error) {
        toast.error(`Error al asignar rol: ${error.message}`);
      } else {
        toast.success(`Rol actualizado a ${ROLE_META[newRole].label}.`);
        setUsers((prev) => prev.map((u) => (u.user_id === uid ? { ...u, role: newRole } : u)));
      }
    } catch {
      toast.error("Error inesperado al guardar el rol.");
    } finally {
      setSavingUid(null);
    }
  };

  const handleManualAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = manualUserId.trim();
    if (!uid) {
      toast.error("Ingresá el User ID (UUID) del usuario de Supabase Auth.");
      return;
    }
    setSavingManual(true);
    try {
      await assignRole(uid, manualRole);
      setManualUserId("");
      await loadUsersAndRoles();
    } finally {
      setSavingManual(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.nombre.toLowerCase().includes(q) ||
        u.apellido.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.dni.toLowerCase().includes(q) ||
        u.user_id.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  return (
    <div className="space-y-6">
      {/* Invitación / Asignación de Rol por Email (Federaciones por invitación de Admin) */}
      <form
        onSubmit={handleInviteByEmail}
        className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <h3 className="font-display text-sm font-bold text-foreground">
            Invitar Federación o Asignar Rol por Email
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Por defecto <strong>{DEFAULT_ADMIN_EMAIL}</strong> es <strong>Admin</strong> y el resto ingresa como <strong>Piloto / Concurrente</strong>. Desde acá podés invitar correos con rol <strong>Federación</strong> (o asignar otro rol).
        </p>
        <div className="grid gap-3 sm:grid-cols-4 items-end">
          <div className="sm:col-span-2">
            <Label htmlFor="invite-email" className="text-xs">Correo Electrónico *</Label>
            <Input
              id="invite-email"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Ej: fedcormot@yahoo.com.ar"
              className="h-9 text-xs bg-white"
            />
          </div>
          <div>
            <Label className="text-xs">Rol a asignar</Label>
            <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as RoleValue)}>
              <SelectTrigger className="h-9 text-xs bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="federacion">Federación (Solo Licencias Nac./Prov.)</SelectItem>
                <SelectItem value="admin">Admin (Acceso total)</SelectItem>
                <SelectItem value="piloto">Piloto</SelectItem>
                <SelectItem value="concurrente">Concurrente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" size="sm" className="h-9 font-display text-xs">
            <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Invitar / Asignar
          </Button>
        </div>

        {Object.keys(localRolesMap).length > 0 && (
          <div className="pt-2 border-t border-border/60 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Correos invitados / con rol asignado ({Object.keys(localRolesMap).length})
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(localRolesMap).map(([mail, role]) => (
                <div
                  key={mail}
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-white px-2.5 py-1 text-xs"
                >
                  <span className="font-medium text-foreground">{mail}</span>
                  <Badge variant="outline" className={`text-[10px] ${ROLE_META[role].badgeClass}`}>
                    {ROLE_META[role].label}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => handleRemoveInvite(mail)}
                    className="text-muted-foreground hover:text-destructive text-xs font-bold"
                    title="Quitar"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Asignación manual por UUID */}
      <form
        onSubmit={handleManualAssign}
        className="rounded-lg border border-border bg-card p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-primary" />
          <h3 className="font-display text-sm font-bold text-foreground">
            Asignar Rol por ID de Usuario (Supabase Auth)
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-4 items-end">
          <div className="sm:col-span-2">
            <Label htmlFor="manual-uid" className="text-xs">User ID (UUID)</Label>
            <Input
              id="manual-uid"
              value={manualUserId}
              onChange={(e) => setManualUserId(e.target.value)}
              placeholder="Ej: 550e8400-e29b-41d4-a716-446655440000"
              className="h-9 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs">Rol a asignar</Label>
            <Select value={manualRole} onValueChange={(v) => setManualRole(v as RoleValue)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="piloto">Piloto</SelectItem>
                <SelectItem value="concurrente">Concurrente</SelectItem>
                <SelectItem value="federacion">Federación</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" size="sm" disabled={savingManual} className="h-9 font-display text-xs">
            {savingManual ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Shield className="mr-1.5 h-3.5 w-3.5" />}
            Asignar Rol
          </Button>
        </div>
      </form>

      {/* Filtros y buscador */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, email, DNI o UUID..."
            className="pl-9 h-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "admin", "piloto", "concurrente", "federacion"] as const).map((r) => (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={roleFilter === r ? "default" : "outline"}
              onClick={() => setRoleFilter(r)}
              className="h-8 text-xs font-display"
            >
              {r === "all" ? `Todos (${users.length})` : ROLE_META[r].label}
            </Button>
          ))}
        </div>
      </div>

      {/* Tabla de usuarios */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary">
              <tr>
                <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Usuario</th>
                <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Email</th>
                <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">DNI</th>
                <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Rol Actual</th>
                <th className="px-4 py-3 text-left font-display text-xs uppercase tracking-wider text-muted-foreground">Asignar Nuevo Rol</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const draft = draftRoles[u.user_id] ?? u.role;
                const changed = draft !== u.role;
                return (
                  <tr key={u.user_id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {u.nombre} {u.apellido}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{u.dni}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`text-[11px] ${ROLE_META[u.role].badgeClass}`}>
                        {ROLE_META[u.role].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Select
                          value={draft}
                          onValueChange={(v) =>
                            setDraftRoles((prev) => ({ ...prev, [u.user_id]: v as RoleValue }))
                          }
                        >
                          <SelectTrigger className="h-8 w-40 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="piloto">Piloto</SelectItem>
                            <SelectItem value="concurrente">Concurrente</SelectItem>
                            <SelectItem value="federacion">Federación</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          size="sm"
                          disabled={!changed || savingUid === u.user_id}
                          onClick={() => assignRole(u.user_id, draft)}
                          className="h-8 px-2.5 text-xs font-display"
                        >
                          {savingUid === u.user_id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <>
                              <Save className="mr-1 h-3.5 w-3.5" /> Guardar
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted-foreground">
                    No se encontraron usuarios para este criterio.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
