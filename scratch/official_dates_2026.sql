
-- Limpiar carreras anteriores para evitar duplicados si es necesario
-- DELETE FROM public.carreras;

-- Insertar fechas exactas 2026 recolectadas de camod.com.ar
INSERT INTO public.carreras (nombre, fecha, lugar, categorias, inscripcion_abierta) VALUES
  ('1° Fecha CAV - Velocidad', '2026-04-05', 'Termas de Río Hondo, Santiago del Estero', ARRAY['Superbike', '600cc', '250cc'], true),
  ('1° Fecha MXA - Motocross', '2026-04-12', 'Neuquén (La Barda)', ARRAY['MX1', 'MX2', 'MX3'], true),
  ('2° Fecha CAV - Velocidad', '2026-05-24', 'Toay, La Pampa', ARRAY['Superbike', '600cc', '250cc'], false),
  ('2° Fecha MXA - Motocross', '2026-05-10', 'Dolores, Buenos Aires', ARRAY['MX1', 'MX2', 'MX3'], false),
  ('3° Fecha CAV - Velocidad', '2026-06-21', 'San Nicolás, Buenos Aires', ARRAY['Superbike', '600cc', '250cc'], false),
  ('1° Fecha Enduro', '2026-03-15', 'Lugar a confirmar', ARRAY['Enduro Senior', 'Junior', 'Master'], true),
  ('2° Fecha Enduro', '2026-04-19', 'Lugar a confirmar', ARRAY['Enduro Senior', 'Junior', 'Master'], false),
  ('4° Fecha CAV - Velocidad', '2026-08-09', 'Autódromo de Concordia, Entre Ríos', ARRAY['Superbike', '600cc'], false),
  ('5° Fecha CAV - Velocidad', '2026-09-06', 'Villicum, San Juan', ARRAY['Superbike', '600cc'], false);

-- Nota: El usuario puede ejecutar esto en el SQL Editor de Supabase.
