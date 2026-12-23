import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  clearLocalAuthUser,
  DEFAULT_ADMIN_EMAIL,
  getLocalAuthUser,
  resolveRoleForEmail,
  saveLocalAuthUser,
} from "@/lib/local-auth";

export type AppRole = "admin" | "piloto" | "concurrente" | "federacion" | null;

interface AuthContext {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  appRole: AppRole;
  isAdmin: boolean;
  canSwitchRole: boolean;
  isPilotoOrConcurrente: boolean;
  isFederacion: boolean;
  isApproved: boolean;
  needsProfileConfirmation: boolean;
  loading: boolean;
  signInLocal: (email: string, requestedRole?: "piloto" | "concurrente", nombre?: string) => AppRole;
  switchRolePreview: (role: "admin" | "piloto" | "concurrente" | "federacion") => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface Profile {
  id: string;
  user_id: string;
  dni: string;
  nombre: string;
  apellido: string;
  provincia: string | null;
  ciudad: string | null;
  direccion: string | null;
  telefono: string | null;
  marca: string | null;
  email: string | null;
  approved: boolean | null;
}

function isProfileExpired(confirmedAt: string | null): boolean {
  if (!confirmedAt) return true;
  const confirmed = new Date(confirmedAt);
  const now = new Date();
  const diffMs = now.getTime() - confirmed.getTime();
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;
  return diffMs > ninetyDays;
}

const AuthContext = createContext<AuthContext>({
  session: null,
  user: null,
  profile: null,
  appRole: null,
  isAdmin: false,
  canSwitchRole: false,
  isPilotoOrConcurrente: false,
  isFederacion: false,
  isApproved: false,
  needsProfileConfirmation: false,
  loading: true,
  signInLocal: () => null,
  switchRolePreview: () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appRole, setAppRole] = useState<AppRole>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isRealAdmin, setIsRealAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserData = async (authUser: User) => {
      const uid = authUser.id;
      try {
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", uid)
          .maybeSingle();

        if (prof) {
          setProfile(prof);
        }

        // 1. Verificar rol admin por correo oficial o vía RPC segura
        const userEmail = (authUser.email || "").trim().toLowerCase();
        if (userEmail === "camod.info@gmail.com") {
          setIsAdmin(true);
          setIsRealAdmin(true);
          setAppRole("admin");
          return;
        }

        const { data: adminCheck } = await supabase.rpc("has_role", {
          _user_id: uid,
          _role: "admin",
        });

        if (adminCheck) {
          setIsAdmin(true);
          setIsRealAdmin(true);
          setAppRole("admin");
          return;
        }

        // 2. Consultar tabla user_roles
        const { data: roleRows } = await (supabase as any)
          .from("user_roles")
          .select("role")
          .eq("user_id", uid);

        const roles: string[] = Array.isArray(roleRows) ? roleRows.map((r: any) => String(r.role)) : [];
        const metaRole = String(authUser.user_metadata?.role || "").toLowerCase();

        if (roles.includes("admin")) {
          setIsAdmin(true);
          setAppRole("admin");
        } else if (roles.includes("federacion") || metaRole === "federacion") {
          setIsAdmin(false);
          setAppRole("federacion");
        } else if (roles.includes("concurrente") || metaRole === "concurrente") {
          setIsAdmin(false);
          setAppRole("concurrente");
        } else {
          setIsAdmin(false);
          setAppRole("piloto");
        }
      } catch (error) {
        console.error("Error loading user data:", error);
      } finally {
        setLoading(false);
      }
    };

    const applyLocalSession = () => {
      const localUser = getLocalAuthUser();
      if (localUser) {
        setUser({ id: localUser.id, email: localUser.email } as User);
        setAppRole(localUser.role);
        setIsAdmin(localUser.role === "admin");
        setIsRealAdmin(localUser.role === "admin");
      } else {
        setUser(null);
        setAppRole(null);
        setIsAdmin(false);
        setIsRealAdmin(false);
      }
      setProfile(null);
      setLoading(false);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        if (session?.user) {
          setUser(session.user);
          await loadUserData(session.user);
        } else {
          applyLocalSession();
        }
      }
    );

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!session) applyLocalSession();
      })
      .catch(() => {
        applyLocalSession();
      });

    return () => subscription.unsubscribe();
  }, []);

  const signInLocal = (
    email: string,
    requestedRole?: "piloto" | "concurrente",
    nombre?: string,
  ): AppRole => {
    const localUser = saveLocalAuthUser(email, requestedRole, nombre);
    setUser({ id: localUser.id, email: localUser.email } as User);
    setAppRole(localUser.role);
    setIsAdmin(localUser.role === "admin");
    setIsRealAdmin(localUser.role === "admin");
    setLoading(false);
    return localUser.role;
  };

  const isRealAdminComputed =
    isRealAdmin || (user?.email || "").trim().toLowerCase() === DEFAULT_ADMIN_EMAIL;

  const switchRolePreview = (role: "admin" | "piloto" | "concurrente" | "federacion") => {
    if (!isRealAdminComputed) return;
    setAppRole(role);
    setIsAdmin(role === "admin");
  };

  const refreshProfile = async () => {
    if (!user) return;
    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();
    setProfile(prof);
  };

  const signOut = async () => {
    try {
      setLoading(true);
      clearLocalAuthUser();
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    } finally {
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setIsRealAdmin(false);
      setAppRole(null);
      setLoading(false);
    }
  };

  const needsConfirmation = profile
    ? isProfileExpired((profile as any).profile_confirmed_at)
    : false;

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        appRole,
        isAdmin,
        canSwitchRole: isRealAdminComputed,
        isPilotoOrConcurrente: appRole === "piloto" || appRole === "concurrente",
        isFederacion: appRole === "federacion",
        isApproved: !!profile?.approved,
        needsProfileConfirmation: needsConfirmation,
        loading,
        signInLocal,
        switchRolePreview,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
