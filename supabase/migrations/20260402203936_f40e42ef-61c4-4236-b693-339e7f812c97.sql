
-- Add new columns to profiles table
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS doc_tipo text DEFAULT 'DNI',
  ADD COLUMN IF NOT EXISTS fecha_nacimiento date,
  ADD COLUMN IF NOT EXISTS pais text DEFAULT 'Argentina',
  ADD COLUMN IF NOT EXISTS categoria_id uuid REFERENCES public.categories(id),
  ADD COLUMN IF NOT EXISTS numero_moto text DEFAULT '',
  ADD COLUMN IF NOT EXISTS equipo text DEFAULT '',
  ADD COLUMN IF NOT EXISTS profile_confirmed_at timestamp with time zone;
