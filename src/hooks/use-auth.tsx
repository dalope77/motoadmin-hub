import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContext {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  isApproved: boolean;
  needsProfileConfirmation: boolean;
  loading: boolean;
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
  isAdmin: false,
  isApproved: false,
  needsProfileConfirmation: false,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserData = async (uid: string) => {
      try {
        const { data: prof, error: profError } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", uid)
          .maybeSingle();
        
        if (prof) {
          setProfile(prof);
          const { data: adminCheck } = await supabase.rpc("has_role", {
            _user_id: uid,
            _role: "admin",
          });
          setIsAdmin(!!adminCheck);
        }
      } catch (error) {
        console.error("Error loading user data:", error);
      } finally {
        setLoading(false);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await loadUserData(session.user.id);
        } else {
          setProfile(null);
          setIsAdmin(false);
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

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
      await supabase.auth.signOut({ scope: "local" });
    } finally {
      setSession(null);
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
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
        isAdmin,
        isApproved: !!profile?.approved,
        needsProfileConfirmation: needsConfirmation,
        loading,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
