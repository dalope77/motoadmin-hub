-- ============================================================================
-- Sistema Personal de Administración de Inscripciones con Validación Multicanal
-- Migración: Core de Inscriptos, Inscripciones, Documentos, Pagos, Tokens y
-- Historial de Comunicaciones + Máquina de Estados y Políticas RLS.
-- ============================================================================

-- 1. ENUMS DEL DOMINIO
DO $$ BEGIN
  CREATE TYPE public.inscripcion_estado AS ENUM (
    'borrador',
    'pendiente_documentacion',
    'en_validacion',
    'pendiente_pago',
    'aprobada',
    'rechazada'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.documento_estado AS ENUM (
    'pendiente',
    'en_revision',
    'aprobado',
    'observado',
    'rechazado'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.pago_estado AS ENUM (
    'pendiente',
    'en_revision',
    'aprobado',
    'rechazado'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.pago_metodo AS ENUM (
    'transferencia',
    'efectivo',
    'mercadopago',
    'tarjeta',
    'otro'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.canal_comunicacion AS ENUM (
    'web',
    'telegram',
    'email',
    'sistema'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.direccion_comunicacion AS ENUM (
    'entrante',
    'saliente',
    'interno'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. TABLA: inscriptos
CREATE TABLE IF NOT EXISTS public.inscriptos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  dni TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL,
  fecha_nacimiento DATE,
  email TEXT NOT NULL,
  telefono TEXT DEFAULT '',
  domicilio TEXT DEFAULT '',
  ciudad TEXT DEFAULT '',
  provincia TEXT DEFAULT '',
  telegram_chat_id BIGINT UNIQUE,
  telegram_username TEXT,
  canal_preferido public.canal_comunicacion NOT NULL DEFAULT 'email',
  datos_extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.inscriptos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own inscripto" ON public.inscriptos
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own inscripto" ON public.inscriptos
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage all inscriptos" ON public.inscriptos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_inscriptos_updated_at
  BEFORE UPDATE ON public.inscriptos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. TABLA: tipos_inscripcion
CREATE TABLE IF NOT EXISTS public.tipos_inscripcion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  descripcion TEXT DEFAULT '',
  arancel_base NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (arancel_base >= 0),
  permite_cuotas BOOLEAN NOT NULL DEFAULT false,
  max_cuotas INTEGER NOT NULL DEFAULT 1 CHECK (max_cuotas >= 1 AND max_cuotas <= 24),
  requiere_aprobacion_manual BOOLEAN NOT NULL DEFAULT true,
  open_at TIMESTAMPTZ,
  close_at TIMESTAMPTZ,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tipos_inscripcion ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active tipos_inscripcion" ON public.tipos_inscripcion
  FOR SELECT USING (activo = true OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage tipos_inscripcion" ON public.tipos_inscripcion
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_tipos_inscripcion_updated_at
  BEFORE UPDATE ON public.tipos_inscripcion
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. TABLA: requisitos_documentales (checklist dinámico por tipo)
CREATE TABLE IF NOT EXISTS public.requisitos_documentales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_inscripcion_id UUID NOT NULL REFERENCES public.tipos_inscripcion(id) ON DELETE CASCADE,
  codigo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  descripcion TEXT DEFAULT '',
  obligatorio BOOLEAN NOT NULL DEFAULT true,
  formatos_permitidos TEXT[] NOT NULL DEFAULT ARRAY['image/jpeg', 'image/png', 'application/pdf'],
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tipo_inscripcion_id, codigo)
);

ALTER TABLE public.requisitos_documentales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read requisitos_documentales" ON public.requisitos_documentales
  FOR SELECT USING (true);
CREATE POLICY "Admins manage requisitos_documentales" ON public.requisitos_documentales
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. TABLA: inscripciones (núcleo con máquina de estados)
CREATE TABLE IF NOT EXISTS public.inscripciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_unico TEXT NOT NULL UNIQUE,
  inscripto_id UUID NOT NULL REFERENCES public.inscriptos(id) ON DELETE CASCADE,
  tipo_inscripcion_id UUID NOT NULL REFERENCES public.tipos_inscripcion(id) ON DELETE RESTRICT,
  estado public.inscripcion_estado NOT NULL DEFAULT 'borrador',
  datos_formulario JSONB NOT NULL DEFAULT '{}'::jsonb,
  monto_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monto_total >= 0),
  monto_pagado NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monto_pagado >= 0),
  saldo_pendiente NUMERIC(12,2) GENERATED ALWAYS AS (GREATEST(monto_total - monto_pagado, 0)) STORED,
  fecha_vencimiento_pago TIMESTAMPTZ,
  motivo_rechazo TEXT,
  notas_admin TEXT DEFAULT '',
  qr_payload JSONB,
  aprobada_at TIMESTAMPTZ,
  aprobada_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inscripciones_inscripto ON public.inscripciones(inscripto_id);
CREATE INDEX IF NOT EXISTS idx_inscripciones_estado ON public.inscripciones(estado);
CREATE INDEX IF NOT EXISTS idx_inscripciones_codigo ON public.inscripciones(codigo_unico);

ALTER TABLE public.inscripciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own inscripciones" ON public.inscripciones
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.inscriptos i
      WHERE i.id = inscripciones.inscripto_id AND i.user_id = auth.uid()
    )
  );
CREATE POLICY "Admins manage all inscripciones" ON public.inscripciones
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_inscripciones_updated_at
  BEFORE UPDATE ON public.inscripciones
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 6. TABLA: documentos (checklist instanciado por inscripción)
CREATE TABLE IF NOT EXISTS public.documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inscripcion_id UUID NOT NULL REFERENCES public.inscripciones(id) ON DELETE CASCADE,
  requisito_id UUID REFERENCES public.requisitos_documentales(id) ON DELETE SET NULL,
  inscripto_id UUID NOT NULL REFERENCES public.inscriptos(id) ON DELETE CASCADE,
  codigo_documento TEXT NOT NULL,
  nombre_documento TEXT NOT NULL,
  obligatorio BOOLEAN NOT NULL DEFAULT true,
  storage_bucket TEXT NOT NULL DEFAULT 'documentos',
  storage_path TEXT,
  nombre_archivo TEXT,
  mime_type TEXT,
  tamano_bytes INTEGER,
  estado public.documento_estado NOT NULL DEFAULT 'pendiente',
  motivo_observacion TEXT,
  origen_canal public.canal_comunicacion NOT NULL DEFAULT 'web',
  version INTEGER NOT NULL DEFAULT 1,
  ia_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  revisado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  revisado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documentos_inscripcion ON public.documentos(inscripcion_id);
CREATE INDEX IF NOT EXISTS idx_documentos_estado ON public.documentos(estado);

ALTER TABLE public.documentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own documentos" ON public.documentos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.inscriptos i
      WHERE i.id = documentos.inscripto_id AND i.user_id = auth.uid()
    )
  );
CREATE POLICY "Admins manage all documentos" ON public.documentos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_documentos_updated_at
  BEFORE UPDATE ON public.documentos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. TABLA: pagos (totales, parciales o en cuotas)
CREATE TABLE IF NOT EXISTS public.pagos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inscripcion_id UUID NOT NULL REFERENCES public.inscripciones(id) ON DELETE CASCADE,
  cuota_numero INTEGER NOT NULL DEFAULT 1 CHECK (cuota_numero >= 1),
  total_cuotas INTEGER NOT NULL DEFAULT 1 CHECK (total_cuotas >= 1),
  monto NUMERIC(12,2) NOT NULL CHECK (monto > 0),
  moneda TEXT NOT NULL DEFAULT 'ARS',
  metodo public.pago_metodo NOT NULL DEFAULT 'transferencia',
  estado public.pago_estado NOT NULL DEFAULT 'pendiente',
  comprobante_path TEXT,
  nro_referencia TEXT,
  banco TEXT,
  pagador TEXT,
  cuenta_destino TEXT,
  fecha_pago DATE,
  fecha_vencimiento DATE,
  ocr_raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  motivo_rechazo TEXT,
  origen_canal public.canal_comunicacion NOT NULL DEFAULT 'web',
  conciliado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  conciliado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pagos_inscripcion ON public.pagos(inscripcion_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON public.pagos(estado);
CREATE INDEX IF NOT EXISTS idx_pagos_vencimiento ON public.pagos(fecha_vencimiento);

ALTER TABLE public.pagos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own pagos" ON public.pagos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.inscripciones ins
      JOIN public.inscriptos i ON i.id = ins.inscripto_id
      WHERE ins.id = pagos.inscripcion_id AND i.user_id = auth.uid()
    )
  );
CREATE POLICY "Admins manage all pagos" ON public.pagos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_pagos_updated_at
  BEFORE UPDATE ON public.pagos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. TABLA: enlace_tokens (magic links / consulta segura sin password)
CREATE TABLE IF NOT EXISTS public.enlace_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inscripcion_id UUID NOT NULL REFERENCES public.inscripciones(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  proposito TEXT NOT NULL CHECK (proposito IN ('consulta', 'subsanacion')),
  expira_at TIMESTAMPTZ NOT NULL,
  usado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enlace_tokens_inscripcion ON public.enlace_tokens(inscripcion_id);
ALTER TABLE public.enlace_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage enlace_tokens" ON public.enlace_tokens
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 9. TABLA: historial_comunicaciones (Bandeja Unificada)
CREATE TABLE IF NOT EXISTS public.historial_comunicaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inscripto_id UUID NOT NULL REFERENCES public.inscriptos(id) ON DELETE CASCADE,
  inscripcion_id UUID REFERENCES public.inscripciones(id) ON DELETE SET NULL,
  canal public.canal_comunicacion NOT NULL,
  direccion public.direccion_comunicacion NOT NULL,
  tipo_evento TEXT NOT NULL DEFAULT 'mensaje',
  asunto TEXT,
  contenido TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  estado_entrega TEXT NOT NULL DEFAULT 'enviado' CHECK (estado_entrega IN ('pendiente', 'enviado', 'fallido', 'leido')),
  autor_admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hist_com_inscripto ON public.historial_comunicaciones(inscripto_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hist_com_inscripcion ON public.historial_comunicaciones(inscripcion_id, created_at DESC);

ALTER TABLE public.historial_comunicaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own non-internal comunicaciones" ON public.historial_comunicaciones
  FOR SELECT TO authenticated
  USING (
    direccion <> 'interno'
    AND EXISTS (
      SELECT 1 FROM public.inscriptos i
      WHERE i.id = historial_comunicaciones.inscripto_id AND i.user_id = auth.uid()
    )
  );
CREATE POLICY "Admins manage all comunicaciones" ON public.historial_comunicaciones
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 10. TRIGGER: Sincronizar monto_pagado en inscripciones desde pagos aprobados
CREATE OR REPLACE FUNCTION public.sync_inscripcion_monto_pagado()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inscripcion_id UUID;
  v_total_pagado NUMERIC(12,2);
BEGIN
  v_inscripcion_id := COALESCE(NEW.inscripcion_id, OLD.inscripcion_id);

  SELECT COALESCE(SUM(monto), 0)
  INTO v_total_pagado
  FROM public.pagos
  WHERE inscripcion_id = v_inscripcion_id AND estado = 'aprobado';

  UPDATE public.inscripciones
  SET monto_pagado = v_total_pagado
  WHERE id = v_inscripcion_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_inscripcion_monto_pagado ON public.pagos;
CREATE TRIGGER trg_sync_inscripcion_monto_pagado
  AFTER INSERT OR UPDATE OR DELETE ON public.pagos
  FOR EACH ROW EXECUTE FUNCTION public.sync_inscripcion_monto_pagado();

-- 11. RPC: Máquina de Estados Estricta (transition_inscripcion_estado)
CREATE OR REPLACE FUNCTION public.transition_inscripcion_estado(
  p_inscripcion_id UUID,
  p_nuevo_estado public.inscripcion_estado,
  p_motivo TEXT DEFAULT NULL,
  p_canal public.canal_comunicacion DEFAULT 'sistema'
)
RETURNS public.inscripciones
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.inscripciones;
  v_docs_pendientes INTEGER;
  v_valido BOOLEAN := false;
BEGIN
  SELECT * INTO v_row FROM public.inscripciones WHERE id = p_inscripcion_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inscripción % no encontrada', p_inscripcion_id;
  END IF;

  IF v_row.estado = p_nuevo_estado THEN
    RETURN v_row;
  END IF;

  -- Validar matriz de transiciones permitidas
  v_valido := CASE v_row.estado
    WHEN 'borrador' THEN p_nuevo_estado IN ('pendiente_documentacion', 'en_validacion', 'rechazada')
    WHEN 'pendiente_documentacion' THEN p_nuevo_estado IN ('en_validacion', 'pendiente_pago', 'rechazada')
    WHEN 'en_validacion' THEN p_nuevo_estado IN ('pendiente_documentacion', 'pendiente_pago', 'aprobada', 'rechazada')
    WHEN 'pendiente_pago' THEN p_nuevo_estado IN ('en_validacion', 'aprobada', 'rechazada')
    WHEN 'aprobada' THEN p_nuevo_estado IN ('rechazada')
    WHEN 'rechazada' THEN p_nuevo_estado IN ('pendiente_documentacion', 'en_validacion')
    ELSE false
  END;

  IF NOT v_valido THEN
    RAISE EXCEPTION 'Transición inválida de % a %', v_row.estado, p_nuevo_estado;
  END IF;

  -- Reglas de integridad para aprobar
  IF p_nuevo_estado = 'aprobada' THEN
    SELECT COUNT(*) INTO v_docs_pendientes
    FROM public.documentos
    WHERE inscripcion_id = p_inscripcion_id AND obligatorio = true AND estado <> 'aprobado';

    IF v_docs_pendientes > 0 THEN
      RAISE EXCEPTION 'No se puede aprobar: quedan % documento(s) obligatorio(s) sin aprobar', v_docs_pendientes;
    END IF;

    IF v_row.saldo_pendiente > 0 THEN
      RAISE EXCEPTION 'No se puede aprobar: existe un saldo pendiente de $%', v_row.saldo_pendiente;
    END IF;
  END IF;

  UPDATE public.inscripciones
  SET
    estado = p_nuevo_estado,
    motivo_rechazo = CASE WHEN p_nuevo_estado = 'rechazada' THEN COALESCE(p_motivo, motivo_rechazo) ELSE motivo_rechazo END,
    aprobada_at = CASE WHEN p_nuevo_estado = 'aprobada' THEN now() ELSE aprobada_at END,
    aprobada_por = CASE WHEN p_nuevo_estado = 'aprobada' THEN auth.uid() ELSE aprobada_por END,
    qr_payload = CASE
      WHEN p_nuevo_estado = 'aprobada' THEN jsonb_build_object(
        'codigo', v_row.codigo_unico,
        'inscripcion_id', v_row.id,
        'aprobada_at', now()
      )
      ELSE qr_payload
    END
  WHERE id = p_inscripcion_id
  RETURNING * INTO v_row;

  INSERT INTO public.historial_comunicaciones (
    inscripto_id, inscripcion_id, canal, direccion, tipo_evento, asunto, contenido, metadata, autor_admin_id
  ) VALUES (
    v_row.inscripto_id,
    v_row.id,
    p_canal,
    'saliente',
    'cambio_estado',
    'Actualización de estado: ' || p_nuevo_estado::text,
    COALESCE(p_motivo, 'La inscripción pasó al estado ' || p_nuevo_estado::text),
    jsonb_build_object('nuevo_estado', p_nuevo_estado),
    auth.uid()
  );

  RETURN v_row;
END;
$$;

-- 12. RPC: Revisar documento (Admin)
CREATE OR REPLACE FUNCTION public.revisar_documento(
  p_documento_id UUID,
  p_estado public.documento_estado,
  p_motivo TEXT DEFAULT NULL
)
RETURNS public.documentos
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_doc public.documentos;
  v_ins public.inscripciones;
  v_faltantes INTEGER;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Solo administradores pueden revisar documentos';
  END IF;

  IF p_estado IN ('observado', 'rechazado') AND COALESCE(TRIM(p_motivo), '') = '' THEN
    RAISE EXCEPTION 'Debe indicar un motivo al observar o rechazar un documento';
  END IF;

  UPDATE public.documentos
  SET
    estado = p_estado,
    motivo_observacion = CASE WHEN p_estado IN ('observado', 'rechazado') THEN p_motivo ELSE NULL END,
    revisado_por = auth.uid(),
    revisado_at = now()
  WHERE id = p_documento_id
  RETURNING * INTO v_doc;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Documento % no encontrado', p_documento_id;
  END IF;

  INSERT INTO public.historial_comunicaciones (
    inscripto_id, inscripcion_id, canal, direccion, tipo_evento, asunto, contenido, metadata, autor_admin_id
  ) VALUES (
    v_doc.inscripto_id,
    v_doc.inscripcion_id,
    'sistema',
    'saliente',
    CASE WHEN p_estado = 'aprobado' THEN 'doc_aprobado' ELSE 'doc_observado' END,
    'Documento ' || v_doc.nombre_documento || ': ' || p_estado::text,
    COALESCE(p_motivo, 'Documento ' || v_doc.nombre_documento || ' marcado como ' || p_estado::text),
    jsonb_build_object('documento_id', v_doc.id, 'codigo_documento', v_doc.codigo_documento, 'estado', p_estado),
    auth.uid()
  );

  SELECT * INTO v_ins FROM public.inscripciones WHERE id = v_doc.inscripcion_id;

  IF p_estado IN ('observado', 'rechazado') AND v_ins.estado <> 'pendiente_documentacion' THEN
    PERFORM public.transition_inscripcion_estado(
      v_ins.id,
      'pendiente_documentacion',
      'Documento observado (' || v_doc.nombre_documento || '): ' || p_motivo,
      'sistema'
    );
  ELSIF p_estado = 'aprobado' THEN
    SELECT COUNT(*) INTO v_faltantes
    FROM public.documentos
    WHERE inscripcion_id = v_ins.id AND obligatorio = true AND estado <> 'aprobado';

    IF v_faltantes = 0 AND v_ins.estado IN ('pendiente_documentacion', 'en_validacion') THEN
      IF v_ins.saldo_pendiente > 0 THEN
        PERFORM public.transition_inscripcion_estado(
          v_ins.id, 'pendiente_pago', 'Documentación aprobada. Pendiente de pago.', 'sistema'
        );
      ELSE
        PERFORM public.transition_inscripcion_estado(
          v_ins.id, 'aprobada', 'Documentación y pagos completos. Inscripción aprobada.', 'sistema'
        );
      END IF;
    END IF;
  END IF;

  RETURN v_doc;
END;
$$;

-- 13. RPC: Conciliar pago (Admin)
CREATE OR REPLACE FUNCTION public.conciliar_pago(
  p_pago_id UUID,
  p_estado public.pago_estado,
  p_motivo TEXT DEFAULT NULL
)
RETURNS public.pagos
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pago public.pagos;
  v_ins public.inscripciones;
  v_docs_faltantes INTEGER;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Solo administradores pueden conciliar pagos';
  END IF;

  IF p_estado = 'rechazado' AND COALESCE(TRIM(p_motivo), '') = '' THEN
    RAISE EXCEPTION 'Debe indicar un motivo al rechazar un pago';
  END IF;

  UPDATE public.pagos
  SET
    estado = p_estado,
    motivo_rechazo = CASE WHEN p_estado = 'rechazado' THEN p_motivo ELSE NULL END,
    conciliado_por = auth.uid(),
    conciliado_at = now()
  WHERE id = p_pago_id
  RETURNING * INTO v_pago;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pago % no encontrado', p_pago_id;
  END IF;

  -- El trigger ya actualizó inscripciones.monto_pagado y saldo_pendiente
  SELECT * INTO v_ins FROM public.inscripciones WHERE id = v_pago.inscripcion_id;

  INSERT INTO public.historial_comunicaciones (
    inscripto_id, inscripcion_id, canal, direccion, tipo_evento, asunto, contenido, metadata, autor_admin_id
  ) VALUES (
    v_ins.inscripto_id,
    v_ins.id,
    'sistema',
    'saliente',
    CASE WHEN p_estado = 'aprobado' THEN 'pago_aprobado' ELSE 'pago_rechazado' END,
    'Pago cuota ' || v_pago.cuota_numero || '/' || v_pago.total_cuotas || ': ' || p_estado::text,
    COALESCE(p_motivo, 'Pago de $' || v_pago.monto || ' marcado como ' || p_estado::text),
    jsonb_build_object('pago_id', v_pago.id, 'monto', v_pago.monto, 'saldo_pendiente', v_ins.saldo_pendiente),
    auth.uid()
  );

  IF p_estado = 'aprobado' AND v_ins.saldo_pendiente = 0 THEN
    SELECT COUNT(*) INTO v_docs_faltantes
    FROM public.documentos
    WHERE inscripcion_id = v_ins.id AND obligatorio = true AND estado <> 'aprobado';

    IF v_docs_faltantes = 0 AND v_ins.estado IN ('en_validacion', 'pendiente_pago') THEN
      PERFORM public.transition_inscripcion_estado(
        v_ins.id, 'aprobada', 'Pago total conciliado y documentación aprobada.', 'sistema'
      );
    END IF;
  END IF;

  RETURN v_pago;
END;
$$;

-- 14. REALTIME (Bandeja Unificada y Panel en vivo)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.historial_comunicaciones;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.inscripciones;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 15. SEED INICIAL: Tipos de Inscripción y Checklist Documental Dinámico
INSERT INTO public.tipos_inscripcion (slug, nombre, descripcion, arancel_base, permite_cuotas, max_cuotas, activo)
VALUES
  ('inscripcion_general', 'Inscripción General / Evento', 'Inscripción estándar con validación de identidad y comprobante de pago.', 45000, true, 3, true),
  ('licencia_anual', 'Licencia / Membresía Anual', 'Habilitación anual completa con ficha médica y documentación de identidad.', 120000, true, 6, true),
  ('curso_capacitacion', 'Curso / Capacitación', 'Inscripción a programa formativo con pago en cuotas y certificado previo.', 60000, true, 3, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.requisitos_documentales (tipo_inscripcion_id, codigo, nombre, descripcion, obligatorio, orden)
SELECT t.id, r.codigo, r.nombre, r.descripcion, r.obligatorio, r.orden
FROM public.tipos_inscripcion t
CROSS JOIN (
  VALUES
    ('dni_frente', 'DNI (Frente)', 'Foto legible del frente del documento de identidad.', true, 1),
    ('dni_dorso', 'DNI (Dorso)', 'Foto legible del dorso del documento de identidad.', true, 2),
    ('certificado_medico', 'Certificado / Apto Médico', 'PDF o imagen del certificado médico vigente.', false, 3)
) AS r(codigo, nombre, descripcion, obligatorio, orden)
WHERE t.slug = 'inscripcion_general'
ON CONFLICT (tipo_inscripcion_id, codigo) DO NOTHING;

INSERT INTO public.requisitos_documentales (tipo_inscripcion_id, codigo, nombre, descripcion, obligatorio, orden)
SELECT t.id, r.codigo, r.nombre, r.descripcion, r.obligatorio, r.orden
FROM public.tipos_inscripcion t
CROSS JOIN (
  VALUES
    ('dni_frente', 'DNI (Frente)', 'Foto legible del frente del documento.', true, 1),
    ('dni_dorso', 'DNI (Dorso)', 'Foto legible del dorso del documento.', true, 2),
    ('ficha_medica', 'Ficha Médica Completa', 'Formulario médico firmado y sellado.', true, 3),
    ('autorizacion_menor', 'Autorización de Menor (si aplica)', 'Requerida solo para menores de 18 años.', false, 4)
) AS r(codigo, nombre, descripcion, obligatorio, orden)
WHERE t.slug = 'licencia_anual'
ON CONFLICT (tipo_inscripcion_id, codigo) DO NOTHING;

INSERT INTO public.requisitos_documentales (tipo_inscripcion_id, codigo, nombre, descripcion, obligatorio, orden)
SELECT t.id, r.codigo, r.nombre, r.descripcion, r.obligatorio, r.orden
FROM public.tipos_inscripcion t
CROSS JOIN (
  VALUES
    ('dni_frente', 'DNI (Frente)', 'Foto legible del frente del documento.', true, 1),
    ('titulo_previo', 'Constancia / Certificado Previo', 'Comprobante de estudios o requisito previo.', false, 2)
) AS r(codigo, nombre, descripcion, obligatorio, orden)
WHERE t.slug = 'curso_capacitacion'
ON CONFLICT (tipo_inscripcion_id, codigo) DO NOTHING;
