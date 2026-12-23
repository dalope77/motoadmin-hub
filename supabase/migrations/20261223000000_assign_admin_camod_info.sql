-- Asignar rol admin al correo oficial camod.info@gmail.com
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE lower(email) = 'camod.info@gmail.com'
ON CONFLICT DO NOTHING;

-- Trigger automático por si camod.info@gmail.com se registra luego de esta migración
CREATE OR REPLACE FUNCTION public.assign_default_admin_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(NEW.email) = 'camod.info@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::public.app_role)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_default_admin_email ON auth.users;
CREATE TRIGGER trg_assign_default_admin_email
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_default_admin_email();
