import { useState, useEffect, useMemo } from "react";
import Papa from "papaparse";
import { Piloto, parsePilotoRow } from "@/lib/piloto";
import { supabase } from "@/integrations/supabase/client";

export function usePilotos() {
  const [pilotos, setPilotos] = useState<Piloto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [csvRes, dbRes] = await Promise.all([
        fetch("/data/pilotos.csv").then((r) => r.text()).catch(() => ""),
        supabase
          .from("profiles")
          .select("dni, nombre, apellido, provincia, ciudad, direccion, telefono, marca, email, numero_moto, categories(name)")
          .order("apellido"),
      ]);

      const csvParsed = csvRes
        ? ((Papa.parse(csvRes, { header: true, skipEmptyLines: true }).data as Record<string, string>[]).map(parsePilotoRow))
        : [];

      const dbParsed: Piloto[] = (dbRes.data ?? []).map((p) => ({
        numero: p.numero_moto || "",
        clase: (p.categories as { name?: string } | null)?.name || "",
        nombre: p.nombre || "",
        apellido: p.apellido || "",
        provincia: p.provincia || "",
        direccion: p.direccion || "",
        ciudad: p.ciudad || "",
        telefono: p.telefono || "",
        marca: p.marca || "",
        email: p.email || "",
        dni: p.dni || "",
      }));

      // DB takes precedence: dedupe by DNI
      const byDni = new Map<string, Piloto>();
      for (const p of csvParsed) if (p.dni) byDni.set(p.dni, p);
      for (const p of dbParsed) if (p.dni) byDni.set(p.dni, p);

      if (mounted) {
        setPilotos(Array.from(byDni.values()));
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return { pilotos, loading };
}

export function useSearchPilotos(pilotos: Piloto[], query: string) {
  return useMemo(() => {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase().trim();
    return pilotos
      .filter(
        (p) =>
          p.dni.toLowerCase().includes(q) ||
          p.nombre.toLowerCase().includes(q) ||
          p.apellido.toLowerCase().includes(q) ||
          `${p.nombre} ${p.apellido}`.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [pilotos, query]);
}
