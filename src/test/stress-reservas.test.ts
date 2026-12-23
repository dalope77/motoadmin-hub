import { describe, expect, it } from "vitest";
import {
  CATEGORIAS_REGLAMENTO,
  NUMEROS_BLOQUEADOS_MX3,
  calcularEdadAlInicioCampeonato,
  getFechaInicioCampeonato,
  validarElegibilidadCategoria,
  verificarNumeroDisponibleEnPista,
} from "@/lib/categorias-reglamento";
import { nuevaInscripcionSchema } from "@/schemas/inscripcion.schema";

interface SimUsuario {
  id: number;
  rol: "piloto" | "concurrente";
  especialidad: "CAV" | "MXA" | "ENDURO";
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  localidad: string;
  domicilio: string;
  ciudad: string;
  celular: string;
  fechaNacimiento: string;
  categoria: string;
  numeroMoto: number;
}

function esFechaCalendarioValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

describe("Prueba de Stress — 1.000 usuarios (Pilotos CAV/MXA/ENDURO + Concurrentes)", () => {
  it("procesa 1.000 intentos con datos faltantes, fechas erróneas, colisiones en pista y números bloqueados", () => {
    const t0 = performance.now();
    const TOTAL = 1000;
    const aceptados: Array<{ numero: string; clase: string; dni: string; rol: string; especialidad: string }> = [];
    const stats = {
      aceptadosPilotos: 0,
      aceptadosConcurrentes: 0,
      rechazadosFaltaDatos: 0,
      rechazadosFechaInvalidaOFutura: 0,
      rechazadosEdadReglamentaria: 0,
      rechazadosConcurrenteMenor21: 0,
      rechazadosRangoNumero: 0,
      rechazadosBloqueadoMX3: 0,
      rechazadosColisionPista: 0,
      falsosPositivosFechaInexistente: 0,
    };

    const catsByEsp = {
      CAV: CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === "CAV"),
      MXA: CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === "MXA"),
      ENDURO: CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === "ENDURO"),
    };
    const esps: Array<"CAV" | "MXA" | "ENDURO"> = ["CAV", "MXA", "ENDURO"];

    for (let i = 1; i <= TOTAL; i++) {
      const esp = esps[i % 3];
      const isConcurrente = i % 10 === 0; // 100 concurrentes, 900 pilotos
      const catList = catsByEsp[esp];
      const catObj = catList[i % catList.length];

      // Inyectar anomalías controladas
      const faltaDato = i % 13 === 0;
      const fechaInexistente = i % 17 === 0; // ej. 2000-02-30 (JS Date hace rollover a marzo!)
      const fechaFutura = i % 23 === 0; // ej. 2030-05-01
      const edadFueraDeRango = i % 11 === 0;
      const numeroFueraDeRango = i % 19 === 0; // 1..5 o 1005
      const fuerzaColision = i % 7 === 0;
      const fuerzaBloqueadoMX3 = esp === "MXA" && catObj.nombre.startsWith("MX3") && i % 5 === 0;

      let fechaNac = "1990-05-15";
      if (catObj.edadMaxima !== undefined && catObj.edadMaxima <= 15) {
        fechaNac = `${2027 - Math.max(catObj.edadMinima, catObj.edadMaxima - 1)}-01-10`;
      } else if (catObj.edadMinima >= 50) {
        fechaNac = "1968-02-10";
      } else if (catObj.edadMinima >= 35) {
        fechaNac = "1985-02-10";
      } else if (catObj.edadMaxima === 23) {
        fechaNac = "2006-03-10";
      }

      if (edadFueraDeRango) fechaNac = isConcurrente ? "2008-06-01" : "2024-01-01";
      if (fechaInexistente) fechaNac = "2000-02-30";
      if (fechaFutura) fechaNac = "2030-05-01";

      let numeroMoto = 6 + ((i * 3) % 990);
      if (numeroFueraDeRango) numeroMoto = i % 2 === 0 ? 3 : 1050;
      if (fuerzaColision) numeroMoto = 46; // Múltiples usuarios intentan reservar el #46
      if (fuerzaBloqueadoMX3) {
        numeroMoto = NUMEROS_BLOQUEADOS_MX3[i % NUMEROS_BLOQUEADOS_MX3.length];
      }

      const u: SimUsuario = {
        id: i,
        rol: isConcurrente ? "concurrente" : "piloto",
        especialidad: esp,
        nombre: faltaDato ? "" : `Piloto${i}`,
        apellido: `Test${i}`,
        dni: `${30000000 + i}`,
        email: faltaDato ? "mail-invalido" : `piloto${i}@test.com`,
        localidad: "Córdoba",
        domicilio: "Av. Siempre Viva 123",
        ciudad: "Córdoba",
        celular: "+5493511234567",
        fechaNacimiento: fechaNac,
        categoria: catObj.nombre,
        numeroMoto,
      };

      // 1. Validación de campos obligatorios
      if (
        !u.nombre.trim() ||
        !u.apellido.trim() ||
        !u.dni.trim() ||
        !u.email.includes("@") ||
        !u.localidad.trim() ||
        !u.domicilio.trim() ||
        !u.ciudad.trim() ||
        !u.celular.trim()
      ) {
        stats.rechazadosFaltaDatos++;
        continue;
      }

      // 2. Detectar bug potencial de JS Date rollover en fechas inexistentes (ej. 2000-02-30)
      if (!esFechaCalendarioValida(u.fechaNacimiento)) {
        const jsEdad = calcularEdadAlInicioCampeonato(u.fechaNacimiento, "2027-04-01");
        if (jsEdad !== null) {
          stats.falsosPositivosFechaInexistente++;
        }
        stats.rechazadosFechaInvalidaOFutura++;
        continue;
      }

      if (new Date(u.fechaNacimiento + "T00:00:00") > new Date()) {
        stats.rechazadosFechaInvalidaOFutura++;
        continue;
      }

      // 3. Flujo Concurrente (>= 21 años)
      if (u.rol === "concurrente") {
        const edadHoy = calcularEdadAlInicioCampeonato(u.fechaNacimiento, new Date().toISOString().split("T")[0]);
        if (edadHoy === null || edadHoy < 21) {
          stats.rechazadosConcurrenteMenor21++;
          continue;
        }
        aceptados.push({ numero: "-", clase: "Concurrente", dni: u.dni, rol: "concurrente", especialidad: esp });
        stats.aceptadosConcurrentes++;
        continue;
      }

      // 4. Rango de número 6..999
      if (u.numeroMoto < 6 || u.numeroMoto > 999) {
        stats.rechazadosRangoNumero++;
        continue;
      }

      // 5. Edad reglamentaria al inicio del campeonato (o jueves previo en MXA 2027)
      const refFecha = getFechaInicioCampeonato(esp);
      const checkEdad = validarElegibilidadCategoria(u.fechaNacimiento, catObj, refFecha);
      if (!checkEdad.elegible) {
        stats.rechazadosEdadReglamentaria++;
        continue;
      }

      // 6. Disponibilidad en pista + números bloqueados MX3
      const disp = verificarNumeroDisponibleEnPista(u.numeroMoto, u.categoria, aceptados);
      if (!disp.disponible) {
        if (disp.motivo?.includes("reglamento MX3")) {
          stats.rechazadosBloqueadoMX3++;
        } else {
          stats.rechazadosColisionPista++;
        }
        continue;
      }

      aceptados.push({
        numero: String(u.numeroMoto),
        clase: u.categoria,
        dni: u.dni,
        rol: "piloto",
        especialidad: esp,
      });
      stats.aceptadosPilotos++;
    }

    const elapsedMs = performance.now() - t0;
    const payloadBytes = new TextEncoder().encode(JSON.stringify(aceptados)).length;

    // Verificar invariante crítica: CERO números duplicados dentro de un mismo grupo de pista
    const seenTrackNumbers = new Set<string>();
    for (const a of aceptados.filter((x) => x.rol === "piloto")) {
      const rule = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === a.clase);
      const key = `${rule?.grupoPista ?? a.clase}::${a.numero}`;
      expect(seenTrackNumbers.has(key)).toBe(false);
      seenTrackNumbers.add(key);
    }

    // Verificar Zod schema con lote de emails inválidos
    expect(
      nuevaInscripcionSchema.safeParse({
        tipo_inscripcion_id: "no-uuid",
        inscripto: { dni: "123", nombre: "A", apellido: "B", email: "mal" },
      }).success
    ).toBe(false);

    console.log("=== REPORTE STRESS TEST (1.000 USUARIOS) ===");
    console.log(JSON.stringify({ elapsedMs: Number(elapsedMs.toFixed(2)), payloadBytes, ...stats }, null, 2));

    expect(
      stats.aceptadosPilotos +
        stats.aceptadosConcurrentes +
        stats.rechazadosFaltaDatos +
        stats.rechazadosFechaInvalidaOFutura +
        stats.rechazadosEdadReglamentaria +
        stats.rechazadosConcurrenteMenor21 +
        stats.rechazadosRangoNumero +
        stats.rechazadosBloqueadoMX3 +
        stats.rechazadosColisionPista
    ).toBe(TOTAL);
  });
});
