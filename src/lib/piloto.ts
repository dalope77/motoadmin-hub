export interface Piloto {
  numero: string;
  clase: string;
  nombre: string;
  apellido: string;
  nacionalidad?: string;
  provincia: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  marca: string;
  email: string;
  equipo: string;
  docTipo: string;
  dni: string;
  fechaNacimiento: string;
  genero?: string;
  tutorNombre?: string;
  tutorDni?: string;
  reservaEstado?: "pendiente_confirmacion" | "confirmada";
}

export function parsePilotoRow(row: Record<string, string>): Piloto {
  return {
    numero: row["No"] || "",
    clase: row["Class"] || "",
    nombre: row["FirstName"] || "",
    apellido: row["LastName"] || "",
    provincia: row["Additional1"] || "",
    direccion: row["Additional2"] || "",
    ciudad: row["Additional3"] || "",
    telefono: row["Additional4"] || "",
    marca: row["Additional5"] || "",
    email: row["Additional6"] || "",
    equipo: row["Additional7"] || "",
    docTipo: row["DocType"] || "DNI",
    dni: row["Additional8"] || "",
    fechaNacimiento: row["BirthDate"] || "",
  };
}
