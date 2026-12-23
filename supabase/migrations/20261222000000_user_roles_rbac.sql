-- Migración RBAC: roles admin, piloto, concurrente y federacion
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'admin';
    ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'piloto';
    ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'concurrente';
    ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'federacion';
  END IF;
END $$;

-- Función helper para obtener el rol principal de un usuario
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY CASE role::text
    WHEN 'admin' THEN 1
    WHEN 'federacion' THEN 2
    WHEN 'concurrente' THEN 3
    WHEN 'piloto' THEN 4
    ELSE 5
  END
  LIMIT 1;
$$;
