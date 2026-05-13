export interface Piloto {
  numero: string;
  clase: string;
  nombre: string;
  apellido: string;
  provincia: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  marca: string;
  email: string;
  dni: string;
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
    dni: row["Additional8"] || "",
  };
}
