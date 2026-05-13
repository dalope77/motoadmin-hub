-- Profile: documents
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS dni_anverso_url text,
  ADD COLUMN IF NOT EXISTS dni_reverso_url text,
  ADD COLUMN IF NOT EXISTS dni_validation_status text DEFAULT 'pendiente',
  ADD COLUMN IF NOT EXISTS dni_validation_notes text;

-- Tramite submissions: payment + qr
ALTER TABLE public.tramite_submissions
  ADD COLUMN IF NOT EXISTS medio_pago text,
  ADD COLUMN IF NOT EXISTS comprobante_url text,
  ADD COLUMN IF NOT EXISTS datos_pago jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS pago_status text DEFAULT 'pendiente',
  ADD COLUMN IF NOT EXISTS documento_status text DEFAULT 'pendiente',
  ADD COLUMN IF NOT EXISTS qr_payload jsonb,
  ADD COLUMN IF NOT EXISTS qr_generated_at timestamptz;

-- Storage buckets (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documentos', 'documentos', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('comprobantes', 'comprobantes', false)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for documentos bucket
CREATE POLICY "Users can upload own documentos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documentos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view own documentos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documentos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update own documentos"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'documentos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can view all documentos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documentos'
  AND public.has_role(auth.uid(), 'admin')
);

-- RLS policies for comprobantes bucket
CREATE POLICY "Users can upload own comprobantes"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'comprobantes'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view own comprobantes"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'comprobantes'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update own comprobantes"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'comprobantes'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can view all comprobantes"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'comprobantes'
  AND public.has_role(auth.uid(), 'admin')
);