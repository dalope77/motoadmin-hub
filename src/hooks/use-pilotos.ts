import { useState, useEffect, useMemo } from "react";
import { Piloto } from "@/lib/piloto";
import { supabase } from "@/integrations/supabase/client";

const PILOTOS_CACHE_KEY = "camod_pilotos_db_cache_v1";

export function usePilotos() {
  const [pilotos, setPilotos] = useState<Piloto[]>(() => {
    try {
      const cached = localStorage.getItem(PILOTOS_CACHE_KEY);
      return cached ? (JSON.parse(cached) as Piloto[]) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const dbRes = await supabase
          .from("profiles")
          .select(
            "doc_tipo, dni, nombre, apellido, fecha_nacimiento, provincia, ciudad, direccion, telefono, marca, equipo, email, numero_moto, categories(name)"
          )
          .order("apellido");

        if (!dbRes.error && Array.isArray(dbRes.data) && dbRes.data.length > 0) {
          const dbParsed: Piloto[] = dbRes.data.map((p: Record<string, unknown>) => ({
            numero: String(p.numero_moto ?? ""),
            clase: ((p.categories as { name?: string } | null)?.name) ?? "",
            nombre: String(p.nombre ?? ""),
            apellido: String(p.apellido ?? ""),
            provincia: String(p.provincia ?? ""),
            direccion: String(p.direccion ?? ""),
            ciudad: String(p.ciudad ?? ""),
            telefono: String(p.telefono ?? ""),
            marca: String(p.marca ?? ""),
            email: String(p.email ?? ""),
            equipo: String(p.equipo ?? ""),
            docTipo: String(p.doc_tipo ?? "DNI"),
            dni: String(p.dni ?? ""),
            fechaNacimiento: String(p.fecha_nacimiento ?? ""),
          }));

          try {
            localStorage.setItem(PILOTOS_CACHE_KEY, JSON.stringify(dbParsed));
          } catch {
            // ignore quota errors
          }

          if (mounted) {
            setPilotos(dbParsed);
          }
        }
      } catch {
        // Sin conexión a Supabase: se mantiene el caché local si existe
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return { pilotos, loading };
}

export function useSearchPilotos(pilotos: Piloto[], query: string) {
  return useMemo(() => {
    if (!query || query.length < 2) return pilotos;
    const q = query.toLowerCase().trim();
    return pilotos.filter(
      (p) =>
        p.dni.toLowerCase().includes(q) ||
        p.nombre.toLowerCase().includes(q) ||
        p.apellido.toLowerCase().includes(q) ||
        p.numero.toLowerCase().includes(q) ||
        p.clase.toLowerCase().includes(q) ||
        `${p.nombre} ${p.apellido}`.toLowerCase().includes(q)
    );
  }, [pilotos, query]);
}
