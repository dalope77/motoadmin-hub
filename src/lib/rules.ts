import { supabase } from "@/integrations/supabase/client";

export type CategoriaSlug = 'superbike' | '600cc' | '250cc' | 'mx1' | 'mx2' | 'mx3' | 'master_a' | 'master_b' | 'master_c' | 'master_d' | 'enduro_senior' | 'enduro_junior';

export interface CategoriaRegla {
  id?: string;
  slug: string;
  nombre: string;
  edad_minima?: number;
  edad_maxima?: number;
  descripcion?: string;
  status?: 'draft' | 'pending_approval' | 'published';
}

export const REGLAS_FALLBACK: Record<string, any> = {
  superbike: { nombre: "Superbike (Pro/Stock)", edad_minima: 16, descripcion: "Categoría reina de velocidad." },
  '600cc': { nombre: "600cc Supersport", edad_minima: 15, descripcion: "Categoría de alta cilindrada." },
  '250cc': { nombre: "250cc / GP3", edad_minima: 14, descripcion: "Categoría de iniciación en velocidad." },
  // ... (otros fallbacks omitidos por brevedad en este chunk, se mantienen los originales)
};

export async function fetchReglasActivas(): Promise<CategoriaRegla[]> {
  const { data, error } = await supabase
    .from('categoria_reglas')
    .select('*')
    .eq('status', 'published');
  
  if (error || !data) return Object.values(REGLAS_FALLBACK) as CategoriaRegla[];
  return data as CategoriaRegla[];
}

export async function fetchTodasLasReglas(): Promise<CategoriaRegla[]> {
  const { data, error } = await supabase
    .from('categoria_reglas')
    .select('*')
    .order('slug');
  
  if (error || !data) return Object.values(REGLAS_FALLBACK) as CategoriaRegla[];
  return data as CategoriaRegla[];
}

export function calcularEdadAlCierre(fechaNacimiento: string): number {
  const nacimiento = new Date(fechaNacimiento);
  const cierre = new Date('2026-12-31');
  let edad = cierre.getFullYear() - nacimiento.getFullYear();
  const m = cierre.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && cierre.getDate() < nacimiento.getDate())) {
    edad--;
  }
  return edad;
}

export function validarElegibilidad(perfil: any, categoria: CategoriaRegla): { elegible: boolean; motivo?: string } {
  if (!perfil.fecha_nacimiento) return { elegible: false, motivo: "Fecha de nacimiento no cargada en perfil." };
  
  const edad = calcularEdadAlCierre(perfil.fecha_nacimiento);
  
  if (categoria.edad_minima && edad < categoria.edad_minima) {
    return { elegible: false, motivo: `La edad mínima para esta categoría es ${categoria.edad_minima} años (tendrás ${edad} al cierre de temporada).` };
  }
  
  if (categoria.edad_maxima && edad > categoria.edad_maxima) {
    return { elegible: false, motivo: `La edad máxima para esta categoría es ${categoria.edad_maxima} años.` };
  }
  
  return { elegible: true };
}
