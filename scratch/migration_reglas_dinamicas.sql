
-- Tabla para gestionar las reglas de categorías dinámicamente
CREATE TABLE IF NOT EXISTS public.categoria_reglas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    edad_minima INTEGER,
    edad_maxima INTEGER,
    descripcion TEXT,
    status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'pending_approval', 'published')),
    version INTEGER DEFAULT 1,
    last_modified_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Insertar las reglas iniciales basadas en el reglamento oficial
INSERT INTO public.categoria_reglas (slug, nombre, edad_minima, edad_maxima, descripcion, status)
VALUES 
    ('superbike', 'Superbike (Pro/Stock)', 16, NULL, 'Categoría reina de velocidad. Requiere experiencia previa comprobable.', 'published'),
    ('600cc', '600cc Supersport', 15, NULL, 'Categoría de alta cilindrada. Requiere licencia de graduación previa.', 'published'),
    ('250cc', '250cc / GP3', 14, NULL, 'Categoría de iniciación en velocidad.', 'published'),
    ('mx1', 'Motocross MX1', 16, NULL, 'Cilindrada mayor en Motocross.', 'published'),
    ('mx2', 'Motocross MX2', 14, NULL, 'Cilindrada media en Motocross.', 'published'),
    ('mx3', 'Motocross MX3', 30, NULL, 'Categoría para pilotos veteranos de MX.', 'published'),
    ('master_a', 'Enduro Máster A', 38, 42, 'Pilotos de 38 a 42 años.', 'published'),
    ('master_b', 'Enduro Máster B', 43, 47, 'Pilotos de 43 a 47 años.', 'published'),
    ('master_c', 'Enduro Máster C', 48, 52, 'Pilotos de 48 a 52 años.', 'published'),
    ('master_d', 'Enduro Máster D', 53, NULL, 'Pilotos de 53 años en adelante.', 'published'),
    ('enduro_senior', 'Enduro Senior', 18, NULL, 'Categoría competitiva sin límite de edad superior.', 'published'),
    ('enduro_junior', 'Enduro Junior', 14, 23, 'Pilotos jóvenes en ascenso.', 'published')
ON CONFLICT (slug) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    edad_minima = EXCLUDED.edad_minima,
    edad_maxima = EXCLUDED.edad_maxima,
    descripcion = EXCLUDED.descripcion;

-- RLS
ALTER TABLE public.categoria_reglas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active rules" 
ON public.categoria_reglas FOR SELECT 
USING (status = 'published');

CREATE POLICY "Admins can manage rules" 
ON public.categoria_reglas FOR ALL 
TO authenticated 
USING (EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin'));
