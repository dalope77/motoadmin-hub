
-- Tramite types enum
CREATE TYPE public.tramite_type AS ENUM ('reserva_numero', 'licencia_anual', 'alta_pista', 'reclamo_deportivo');

-- Periods table for admin to control inscription dates
CREATE TABLE public.tramite_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tramite_type tramite_type NOT NULL UNIQUE,
  open_date TIMESTAMP WITH TIME ZONE NOT NULL,
  close_date TIMESTAMP WITH TIME ZONE NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.tramite_periods ENABLE ROW LEVEL SECURITY;

-- Anyone can read periods (to know if inscriptions are open)
CREATE POLICY "Anyone can read tramite periods" ON public.tramite_periods
  FOR SELECT USING (true);

-- Only admins can manage periods
CREATE POLICY "Admins can manage tramite periods" ON public.tramite_periods
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Updated at trigger
CREATE TRIGGER update_tramite_periods_updated_at
  BEFORE UPDATE ON public.tramite_periods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Submissions table for licencia, alta_pista, reclamo
CREATE TABLE public.tramite_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tramite_type tramite_type NOT NULL,
  category_id UUID REFERENCES public.categories(id),
  data JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.tramite_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own submissions" ON public.tramite_submissions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own submissions" ON public.tramite_submissions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can read all submissions" ON public.tramite_submissions
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all submissions" ON public.tramite_submissions
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_tramite_submissions_updated_at
  BEFORE UPDATE ON public.tramite_submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed default periods (closed by default)
INSERT INTO public.tramite_periods (tramite_type, open_date, close_date, active) VALUES
  ('reserva_numero', now(), now() + interval '30 days', false),
  ('licencia_anual', now(), now() + interval '30 days', false),
  ('alta_pista', now(), now() + interval '30 days', false),
  ('reclamo_deportivo', now(), now() + interval '30 days', false);
