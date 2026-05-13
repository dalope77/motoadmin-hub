export const TRAMITE_CONFIG = {
  reserva_numero: {
    label: "Reserva de Número",
    description: "Elegí la categoría y reservá tu número de piloto.",
  },
  licencia_anual: {
    label: "Licencia Anual",
    description: "Habilitación para competir en temporada 2026.",
  },
  alta_pista: {
    label: "Alta en Pista",
    description: "Inscripción de nuevo corredor el día de carrera.",
  },
  reclamo_deportivo: {
    label: "Reclamo Deportivo",
    description: "Presentación formal de reclamos sobre resultados o sanciones.",
  },
} as const;

export type TramiteType = keyof typeof TRAMITE_CONFIG;

export interface TramitePeriod {
  id: string;
  tramite_type: TramiteType;
  open_date: string;
  close_date: string;
  active: boolean;
}

export function isPeriodOpen(period: TramitePeriod | undefined): boolean {
  if (!period || !period.active) return false;
  const now = new Date();
  return now >= new Date(period.open_date) && now <= new Date(period.close_date);
}
