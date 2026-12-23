-- Migración: Persistencia centralizada para Planilla de Reserva de Números
-- Evita condiciones de carrera entre dispositivos y supera el límite de localStorage (5 MB)

CREATE TABLE IF NOT EXISTS public.reservas_numeros_publicas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  especialidad TEXT NOT NULL DEFAULT 'GENERAL',
  categoria TEXT NOT NULL,
  grupo_pista TEXT NOT NULL,
  numero_moto INTEGER NOT NULL CHECK (numero_moto >= 6 AND numero_moto <= 999),
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL,
  nacionalidad TEXT NOT NULL,
  doc_tipo TEXT NOT NULL DEFAULT 'DNI',
  documento TEXT NOT NULL,
  documento_normalizado TEXT NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  genero TEXT,
  tutor_nombre TEXT,
  tutor_dni TEXT,
  localidad TEXT NOT NULL,
  domicilio TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  celular TEXT NOT NULL,
  email TEXT NOT NULL,
  marca TEXT,
  modelo_anio TEXT,
  equipo TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente_confirmacion'
    CHECK (estado IN ('pendiente_confirmacion', 'confirmada', 'rechazada')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Invariante 1: Cero números duplicados dentro de un mismo grupo de pista (activas)
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_pub_grupo_numero_unique
  ON public.reservas_numeros_publicas (grupo_pista, numero_moto)
  WHERE estado <> 'rechazada';

-- Invariante 2: Un mismo piloto (documento normalizado) no puede duplicar reserva en la misma categoría
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_pub_doc_categoria_unique
  ON public.reservas_numeros_publicas (documento_normalizado, lower(categoria))
  WHERE estado <> 'rechazada';

CREATE INDEX IF NOT EXISTS idx_reservas_pub_categoria ON public.reservas_numeros_publicas (categoria);
CREATE INDEX IF NOT EXISTS idx_reservas_pub_created_at ON public.reservas_numeros_publicas (created_at DESC);

ALTER TABLE public.reservas_numeros_publicas ENABLE ROW LEVEL SECURITY;

-- Lectura pública para validar disponibilidad y mostrar listado
CREATE POLICY "Lectura pública de reservas de números"
  ON public.reservas_numeros_publicas
  FOR SELECT
  USING (true);

-- Inserción pública desde la planilla (siempre inicia como pendiente_confirmacion)
CREATE POLICY "Inserción pública de reservas de números"
  ON public.reservas_numeros_publicas
  FOR INSERT
  WITH CHECK (estado = 'pendiente_confirmacion');

-- Solo administradores pueden confirmar o rechazar reservas
CREATE POLICY "Solo admins actualizan reservas de números"
  ON public.reservas_numeros_publicas
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
