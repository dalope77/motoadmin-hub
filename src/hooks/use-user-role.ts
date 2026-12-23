import { useState, useEffect } from "react";
import { useAuth } from "./use-auth";

export interface PublicUserData {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  fechaRegistro?: string;
}

export type UserRole = "piloto" | "publico" | null;

const STORAGE_ROLE_KEY = "camod_user_mode";
const STORAGE_PUBLIC_USER_KEY = "camod_public_user";

export function useUserRole() {
  const { user, profile } = useAuth();
  const [role, setRoleState] = useState<UserRole>(() => {
    return (localStorage.getItem(STORAGE_ROLE_KEY) as UserRole) ||
      (sessionStorage.getItem(STORAGE_ROLE_KEY) as UserRole) ||
      null;
  });

  const [publicUser, setPublicUserState] = useState<PublicUserData | null>(() => {
    const raw = localStorage.getItem(STORAGE_PUBLIC_USER_KEY) || sessionStorage.getItem(STORAGE_PUBLIC_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    // Si hay un usuario autenticado con perfil de piloto confirmado o validado, su rol es piloto
    if (user && profile) {
      if ((profile as any).dni_validation_status === "constatado_ia" || profile.dni) {
        setRoleState("piloto");
        sessionStorage.setItem(STORAGE_ROLE_KEY, "piloto");
      }
    }
  }, [user, profile]);

  const savePublicUser = (data: PublicUserData) => {
    const payload = {
      ...data,
      fechaRegistro: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_PUBLIC_USER_KEY, JSON.stringify(payload));
    sessionStorage.setItem(STORAGE_PUBLIC_USER_KEY, JSON.stringify(payload));
    localStorage.setItem(STORAGE_ROLE_KEY, "publico");
    sessionStorage.setItem(STORAGE_ROLE_KEY, "publico");
    setPublicUserState(payload);
    setRoleState("publico");
  };

  const setRole = (newRole: UserRole) => {
    if (newRole) {
      localStorage.setItem(STORAGE_ROLE_KEY, newRole);
      sessionStorage.setItem(STORAGE_ROLE_KEY, newRole);
    } else {
      localStorage.removeItem(STORAGE_ROLE_KEY);
      sessionStorage.removeItem(STORAGE_ROLE_KEY);
    }
    setRoleState(newRole);
  };

  const clearRole = () => {
    localStorage.removeItem(STORAGE_ROLE_KEY);
    sessionStorage.removeItem(STORAGE_ROLE_KEY);
    localStorage.removeItem(STORAGE_PUBLIC_USER_KEY);
    sessionStorage.removeItem(STORAGE_PUBLIC_USER_KEY);
    setRoleState(null);
    setPublicUserState(null);
  };

  const isPiloto = role === "piloto";
  const isPublico = role === "publico";

  return {
    role,
    isPiloto,
    isPublico,
    publicUser,
    savePublicUser,
    setRole,
    clearRole,
  };
}
