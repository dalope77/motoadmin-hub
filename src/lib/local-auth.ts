export type LocalAppRole = "admin" | "piloto" | "concurrente" | "federacion";

export interface LocalAuthUser {
  id: string;
  email: string;
  nombre?: string;
  role: LocalAppRole;
}

const LOCAL_AUTH_KEY = "camod_local_auth_user_v1";
const LOCAL_ROLES_MAP_KEY = "camod_local_roles_by_email_v1";
export const DEFAULT_ADMIN_EMAIL = "camod.info@gmail.com";

export function getLocalRolesMap(): Record<string, LocalAppRole> {
  try {
    const raw = localStorage.getItem(LOCAL_ROLES_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalAppRole>) : {};
  } catch {
    return {};
  }
}

export function setLocalRoleForEmail(email: string, role: LocalAppRole): void {
  const norm = email.trim().toLowerCase();
  if (!norm) return;
  const map = getLocalRolesMap();
  map[norm] = role;
  localStorage.setItem(LOCAL_ROLES_MAP_KEY, JSON.stringify(map));
}

export function removeLocalRoleForEmail(email: string): void {
  const norm = email.trim().toLowerCase();
  const map = getLocalRolesMap();
  delete map[norm];
  localStorage.setItem(LOCAL_ROLES_MAP_KEY, JSON.stringify(map));
}

export function resolveRoleForEmail(
  email: string,
  requestedRole?: "piloto" | "concurrente",
): LocalAppRole {
  const norm = email.trim().toLowerCase();
  if (norm === DEFAULT_ADMIN_EMAIL) return "admin";
  const map = getLocalRolesMap();
  if (map[norm]) return map[norm];
  return requestedRole === "concurrente" ? "concurrente" : "piloto";
}

export function getLocalAuthUser(): LocalAuthUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAuthUser;
    if (!parsed?.email) return null;
    // Re-evaluar rol por si el admin lo actualizó o invitó
    const resolved = resolveRoleForEmail(
      parsed.email,
      parsed.role === "concurrente" ? "concurrente" : "piloto",
    );
    return { ...parsed, role: resolved };
  } catch {
    return null;
  }
}

export function saveLocalAuthUser(
  email: string,
  requestedRole?: "piloto" | "concurrente",
  nombre?: string,
): LocalAuthUser {
  const norm = email.trim().toLowerCase();
  const role = resolveRoleForEmail(norm, requestedRole);
  const user: LocalAuthUser = {
    id: `local-${norm}`,
    email: norm,
    nombre: nombre?.trim() || norm.split("@")[0],
    role,
  };
  localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(user));
  return user;
}

export function clearLocalAuthUser(): void {
  localStorage.removeItem(LOCAL_AUTH_KEY);
}
