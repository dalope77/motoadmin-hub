export interface SearchableFile {
  id: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipo: "PDF" | "CSV" | "DOC" | "OFICIAL";
  url: string;
  fecha?: string;
  esExterno?: boolean;
}

export const ARCHIVOS_CARGADOS: SearchableFile[] = [
  {
    id: "ficha-medica-2026",
    nombre: "Ficha Médica 2026 (Obligatoria)",
    descripcion: "Formulario médico oficial requerido para la obtención de licencias deportivas CAMOD.",
    categoria: "Administrativo / Salud",
    tipo: "PDF",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/69a58de2a49396.75886528.pdf",
    fecha: "Enero 2026",
    esExterno: true,
  },
  {
    id: "seguridad-cascos-2026",
    nombre: "Normativa de Seguridad de Cascos 2026",
    descripcion: "Estándares y homologaciones oficiales FIM / CAMOD para cascos de competición.",
    categoria: "Seguridad y Técnica",
    tipo: "PDF",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/69bbdb6b87b024.85019450.pdf",
    fecha: "Diciembre 2025",
    esExterno: true,
  },
  {
    id: "reglamento-combustibles",
    nombre: "Reglamento Técnico de Combustibles y Lubricantes",
    descripcion: "Especificaciones técnicas de naftas, aditivos y lubricantes permitidos en pista.",
    categoria: "Técnica",
    tipo: "PDF",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/67ab8223e9b1e2.68457023.pdf",
    fecha: "Diciembre 2025",
    esExterno: true,
  },
  {
    id: "codigo-deportivo-camod",
    nombre: "Código Deportivo CAMOD",
    descripcion: "Reglamentación general y código de disciplina del motociclismo argentino.",
    categoria: "General / Normativas",
    tipo: "PDF",
    url: "https://camod.com.ar/gestor/uploads/general_regulations/67ab8223e9b1e2.68457023.pdf",
    fecha: "Octubre 2025",
    esExterno: true,
  },
  {
    id: "reglamento-motocross-mxa",
    nombre: "Reglamento Técnico Motocross (MXA) 2026",
    descripcion: "Disposiciones técnicas de cilindradas, pesos y categorías del Campeonato Argentino de Motocross.",
    categoria: "Motocross / Técnica",
    tipo: "PDF",
    url: "/reglamentos",
    fecha: "Enero 2026",
  },
  {
    id: "reglamento-velocidad-cav",
    nombre: "Reglamento Velocidad (CAV) 2026",
    descripcion: "Reglamento técnico y deportivo del Campeonato Argentino de Velocidad.",
    categoria: "Velocidad / Técnica",
    tipo: "PDF",
    url: "/reglamentos",
    fecha: "Enero 2026",
  },
  {
    id: "reglamento-enduro",
    nombre: "Reglamento Oficial Enduro 2026",
    descripcion: "Normativas para competencias de Enduro tradicional y Enduro del Verano.",
    categoria: "Enduro",
    tipo: "PDF",
    url: "/reglamentos",
    fecha: "Febrero 2026",
  },
  {
    id: "seguimiento-inscripcion",
    nombre: "Portal de Seguimiento y Subsanación de Inscripciones",
    descripcion: "Consultá el estado de tu inscripción, descargá tu credencial QR o subsaná documentación.",
    categoria: "Inscripciones",
    tipo: "OFICIAL",
    url: "/seguimiento",
    fecha: "2026",
  },
  {
    id: "declaracion-jurada-piloto",
    nombre: "Formulario de Declaración Jurada y Acreditación de Piloto",
    descripcion: "Plantilla oficial de datos personales, deportivos y constatación biométrica.",
    categoria: "Acreditaciones",
    tipo: "OFICIAL",
    url: "/registro-piloto",
    fecha: "2026",
  },
  {
    id: "calendario-carreras-2026",
    nombre: "Calendario Oficial de Carreras y Competencias 2026",
    descripcion: "Fechas confirmadas de CAV, MXA y Enduro con inscripciones habilitadas.",
    categoria: "Calendario",
    tipo: "OFICIAL",
    url: "/calendario",
    fecha: "Temporada 2026",
  },
];
