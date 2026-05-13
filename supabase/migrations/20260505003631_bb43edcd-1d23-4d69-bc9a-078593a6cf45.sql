
-- Carreras del calendario
CREATE TABLE public.carreras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  fecha DATE NOT NULL,
  lugar TEXT NOT NULL,
  categorias TEXT[] NOT NULL DEFAULT '{}',
  inscripcion_abierta BOOLEAN NOT NULL DEFAULT false,
  cierre_inscripcion TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.carreras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read carreras" ON public.carreras FOR SELECT USING (true);
CREATE POLICY "Admins can manage carreras" ON public.carreras FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_carreras_updated_at BEFORE UPDATE ON public.carreras
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Inscripciones a carreras
CREATE TABLE public.race_inscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  carrera_id UUID NOT NULL REFERENCES public.carreras(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id),
  medio_pago TEXT,
  comprobante_url TEXT,
  datos_pago JSONB DEFAULT '{}'::jsonb,
  pago_status TEXT DEFAULT 'pendiente',
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, carrera_id)
);

ALTER TABLE public.race_inscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own inscriptions" ON public.race_inscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Users insert own inscriptions" ON public.race_inscriptions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins read all inscriptions" ON public.race_inscriptions FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update all inscriptions" ON public.race_inscriptions FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_race_inscriptions_updated_at BEFORE UPDATE ON public.race_inscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed con las 5 carreras actuales
INSERT INTO public.carreras (nombre, fecha, lugar, categorias, inscripcion_abierta) VALUES
  ('GP Buenos Aires', '2026-03-15', 'Autódromo Oscar y Juan Gálvez', ARRAY['Superbike','600cc'], true),
  ('GP Córdoba', '2026-03-29', 'Autódromo Cabalén', ARRAY['Velocidad','250cc'], true),
  ('GP Rosario', '2026-04-12', 'Circuito Ciudad', ARRAY['Motocross'], false),
  ('GP Mendoza', '2026-04-26', 'Circuito Potrerillos', ARRAY['Enduro','Rally'], false),
  ('GP Tucumán', '2026-05-10', 'Autódromo de Tucumán', ARRAY['Superbike','Velocidad'], false);
