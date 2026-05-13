import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY // Warning: this should be the service role key for seeding, but I'll try with this one if RLS allows (it does allow Anyone to read, but not write).
// Wait, I need the SERVICE ROLE KEY to bypass RLS for seeding.
// I'll check if the .env has it.

const supabase = createClient(supabaseUrl!, supabaseKey!)

const races = [
  { nombre: 'Enduro del Verano', fecha: '2026-02-22', lugar: 'Villa Gesell', categorias: ['Enduro', 'Quad'], inscripcion_abierta: true },
  { nombre: '1° Fecha CAV', fecha: '2026-04-05', lugar: 'Termas de Río Hondo', categorias: ['Superbike', '600cc', '250cc'], inscripcion_abierta: true },
  { nombre: '1° Fecha MXA', fecha: '2026-04-12', lugar: 'Neuquén', categorias: ['MX1', 'MX2', 'MX3'], inscripcion_abierta: true },
  { nombre: '2° Fecha CAV', fecha: '2026-05-24', lugar: 'Toay, La Pampa', categorias: ['Superbike', '600cc'], inscripcion_abierta: false },
  { nombre: '3° Fecha Enduro', fecha: '2026-06-14', lugar: 'Metán, Salta', categorias: ['Enduro'], inscripcion_abierta: false },
  { nombre: '3° Fecha CAV', fecha: '2026-06-21', lugar: 'San Nicolás', categorias: ['Superbike', '600cc'], inscripcion_abierta: false },
]

async function seed() {
  console.log('Seeding races...')
  const { data, error } = await supabase.from('carreras').insert(races)
  if (error) console.error('Error seeding:', error)
  else console.log('Successfully seeded races:', data)
}

seed()
