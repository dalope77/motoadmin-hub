import { describe, expect, it } from "vitest";
import {
  CATEGORIAS_REGLAMENTO,
  NUMEROS_BLOQUEADOS_MX3,
  calcularEdadAlInicioCampeonato,
  getFechaInicioCampeonato,
  validarElegibilidadCategoria,
  verificarNumeroDisponibleEnPista,
} from "@/lib/categorias-reglamento";
import {
  calcularSaldoPendiente,
  checklistObligatorioAprobado,
  nuevaInscripcionSchema,
  pagoSchema,
  puedeTransicionarEstado,
} from "@/schemas/inscripcion.schema";

function esFechaCalendarioValida(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function normalizeDoc(v: string): string {
  return v.replace(/[^0-9a-zA-Z]/g, "").toLowerCase();
}

describe("Auditoría End-to-End — Simulación de 5.000 usuarios", () => {
  it("simula 5.000 usuarios concurrentes/pilotos (CAV, MXA, ENDURO) validando reglas, colisiones, duplicados y rendimiento", () => {
    const t0 = performance.now();
    const TOTAL = 5000;

    const aceptados: Array<{
      numero: string;
      clase: string;
      dni: string;
      nacionalidad: string;
      rol: string;
      especialidad: string;
    }> = [];

    const stats = {
      totalUsuarios: TOTAL,
      aceptadosPilotos: 0,
      aceptadosConcurrentes: 0,
      rechazadosFaltaDatos: 0,
      rechazadosFechaInvalidaOFutura: 0,
      rechazadosEdadReglamentaria: 0,
      rechazadosConcurrenteMenor21: 0,
      rechazadosRangoNumero: 0,
      rechazadosBloqueadoMX3: 0,
      rechazadosColisionPista: 0,
      rechazadosDuplicadoPilotoCategoria: 0,
      falsosPositivosFechaRolloverJS: 0,
      casos12AniosEn125oMX2Aceptados: 0,
    };

    const catsByEsp = {
      CAV: CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === "CAV"),
      MXA: CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === "MXA"),
      ENDURO: CATEGORIAS_REGLAMENTO.filter((c) => c.especialidad === "ENDURO"),
    };
    const esps: Array<"CAV" | "MXA" | "ENDURO"> = ["CAV", "MXA", "ENDURO"];

    for (let i = 1; i <= TOTAL; i++) {
      const esp = esps[i % 3];
      const isConcurrente = i % 10 === 0; // 500 concurrentes, 4500 pilotos
      const catList = catsByEsp[esp];
      const catObj = catList[i % catList.length];

      // Inyectar anomalías controladas
      const faltaDato = i % 13 === 0;
      const fechaInexistente = i % 29 === 0; // 2000-02-30 (rollover JS)
      const fechaFutura = i % 31 === 0;
      const edadFueraDeRango = i % 11 === 0;
      const numeroFueraDeRango = i % 19 === 0;
      const fuerzaColision = i % 7 === 0;
      const fuerzaBloqueadoMX3 = esp === "MXA" && catObj.nombre.startsWith("MX3") && i % 5 === 0;
      const fuerzaDuplicadoPiloto = i > 50 && i % 23 === 0;
      const piloto12AniosEn125oMX2 =
        !isConcurrente &&
        esp === "MXA" &&
        (catObj.nombre === "125cc" || catObj.nombre === "MX2 A" || catObj.nombre === "MX2 B") &&
        i % 4 === 0;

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

      if (piloto12AniosEn125oMX2) {
        // 12 años al 2027-04-01
        fechaNac = "2015-01-15";
      }
      if (edadFueraDeRango) {
        // Para categorías con edadMaxima, probar edad > edadMaxima; para las de solo edadMinima, edad < edadMinima
        fechaNac = isConcurrente
          ? "2008-06-01"
          : catObj.edadMaxima !== undefined
          ? "1980-01-01"
          : "2024-01-01";
      }
      if (fechaInexistente) fechaNac = "2000-02-30";
      if (fechaFutura) fechaNac = "2030-05-01";

      let numeroMoto = 6 + ((i * 7) % 990);
      if (numeroFueraDeRango) numeroMoto = i % 2 === 0 ? 3 : 1050;
      if (fuerzaColision) numeroMoto = 46;
      if (fuerzaBloqueadoMX3) {
        numeroMoto = NUMEROS_BLOQUEADOS_MX3[i % NUMEROS_BLOQUEADOS_MX3.length];
      }

      // Si fuerzaDuplicadoPiloto, reutilizar DNI y categoría de un piloto ya aceptado
      let dni = `${30000000 + i}`;
      let categoriaNombre = catObj.nombre;
      let activeCatObj = catObj;
      if (fuerzaDuplicadoPiloto && aceptados.length > 0) {
        const prev = aceptados.find((a) => a.rol === "piloto");
        if (prev) {
          dni = prev.dni;
          categoriaNombre = prev.clase;
          activeCatObj = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === prev.clase) ?? catObj;
          fechaNac =
            activeCatObj.edadMaxima !== undefined
              ? `${2027 - Math.max(activeCatObj.edadMinima, activeCatObj.edadMaxima - 1)}-01-15`
              : "1968-02-10";
          numeroMoto = 500 + (i % 400);
        }
      }

      const nombre = faltaDato ? "" : `Piloto${i}`;
      const apellido = `Test${i}`;
      const nacionalidad = faltaDato ? "" : "Argentina";
      const email = faltaDato ? "mail-invalido" : `piloto${i}@test.com`;

      // 1. Validación de campos obligatorios
      if (!nombre.trim() || !apellido.trim() || !nacionalidad.trim() || !dni.trim() || !email.includes("@")) {
        stats.rechazadosFaltaDatos++;
        continue;
      }

      // 2. Fecha inexistente / futura
      if (!esFechaCalendarioValida(fechaNac)) {
        const jsEdad = calcularEdadAlInicioCampeonato(fechaNac, "2027-04-01");
        if (jsEdad !== null) stats.falsosPositivosFechaRolloverJS++;
        stats.rechazadosFechaInvalidaOFutura++;
        continue;
      }
      if (new Date(fechaNac + "T00:00:00") > new Date()) {
        stats.rechazadosFechaInvalidaOFutura++;
        continue;
      }

      // 3. Flujo Concurrente (>= 21 años)
      if (isConcurrente && !fuerzaDuplicadoPiloto) {
        const edadHoy = calcularEdadAlInicioCampeonato(fechaNac, new Date().toISOString().split("T")[0]);
        if (edadHoy === null || edadHoy < 21) {
          stats.rechazadosConcurrenteMenor21++;
          continue;
        }
        aceptados.push({
          numero: "-",
          clase: "Concurrente",
          dni,
          nacionalidad,
          rol: "concurrente",
          especialidad: esp,
        });
        stats.aceptadosConcurrentes++;
        continue;
      }

      // 4. Rango de número 6..999
      if (numeroMoto < 6 || numeroMoto > 999) {
        stats.rechazadosRangoNumero++;
        continue;
      }

      // 5. Edad reglamentaria
      const refFecha = getFechaInicioCampeonato(activeCatObj.especialidad);
      const checkEdad = validarElegibilidadCategoria(fechaNac, activeCatObj, refFecha);
      if (!checkEdad.elegible) {
        stats.rechazadosEdadReglamentaria++;
        continue;
      }

      // 6. Regla: un mismo piloto no puede generar nueva reserva para la misma categoría
      const docNorm = normalizeDoc(dni);
      const dupPiloto = aceptados.find(
        (p) => p.rol === "piloto" && p.clase.toLowerCase() === categoriaNombre.toLowerCase() && normalizeDoc(p.dni) === docNorm
      );
      if (dupPiloto) {
        stats.rechazadosDuplicadoPilotoCategoria++;
        continue;
      }

      // 7. Disponibilidad en pista + números bloqueados MX3
      const disp = verificarNumeroDisponibleEnPista(numeroMoto, categoriaNombre, aceptados);
      if (!disp.disponible) {
        if (disp.motivo?.includes("reglamento MX3")) {
          stats.rechazadosBloqueadoMX3++;
        } else {
          stats.rechazadosColisionPista++;
        }
        continue;
      }

      aceptados.push({
        numero: String(numeroMoto),
        clase: categoriaNombre,
        dni,
        nacionalidad,
        rol: "piloto",
        especialidad: activeCatObj.especialidad,
      });
      stats.aceptadosPilotos++;
      if (piloto12AniosEn125oMX2 && !edadFueraDeRango) {
        stats.casos12AniosEn125oMX2Aceptados++;
      }
    }

    const elapsedMs = performance.now() - t0;
    const payloadBytes = new TextEncoder().encode(JSON.stringify(aceptados)).length;
    const estimatedFullLocalStorageBytes = aceptados.length * 420; // ~420 bytes por Piloto completo en JSON

    // Invariante 1: CERO números duplicados dentro de un mismo grupo de pista
    const seenTrackNumbers = new Set<string>();
    // Invariante 2: CERO pilotos duplicados dentro de una misma categoría
    const seenPilotCategory = new Set<string>();

    for (const a of aceptados.filter((x) => x.rol === "piloto")) {
      const rule = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === a.clase);
      const trackKey = `${rule?.grupoPista ?? a.clase}::${a.numero}`;
      expect(seenTrackNumbers.has(trackKey)).toBe(false);
      seenTrackNumbers.add(trackKey);

      const pilotCatKey = `${normalizeDoc(a.dni)}::${a.clase.toLowerCase()}`;
      expect(seenPilotCategory.has(pilotCatKey)).toBe(false);
      seenPilotCategory.add(pilotCatKey);
    }

    // Invariante 3: Pilotos de 12 años aceptados en 125cc y MX2 A/B
    expect(stats.casos12AniosEn125oMX2Aceptados).toBeGreaterThan(0);

    // Invariante 4: Duplicados piloto+categoría efectivamente bloqueados
    expect(stats.rechazadosDuplicadoPilotoCategoria).toBeGreaterThan(0);

    // Invariante 5: Esquemas Zod + máquina de estados
    expect(
      nuevaInscripcionSchema.safeParse({
        tipo_inscripcion_id: "550e8400-e29b-41d4-a716-446655440000",
        inscripto: { dni: "35123456", nombre: "Juan", apellido: "Pérez", email: "juan@camod.com.ar" },
      }).success
    ).toBe(true);
    expect(pagoSchema.safeParse({ monto: 0, metodo: "transferencia" }).success).toBe(false);
    expect(puedeTransicionarEstado("borrador", "aprobada")).toBe(false);
    expect(calcularSaldoPendiente(50000, [{ monto: 20000, estado: "aprobado" }]).saldoPendiente).toBe(30000);
    expect(checklistObligatorioAprobado([{ obligatorio: true, estado: "aprobado" }])).toBe(true);

    console.log("=== AUDITORÍA 5.000 USUARIOS ===");
    console.log(
      JSON.stringify(
        {
          elapsedMs: Number(elapsedMs.toFixed(2)),
          payloadBytes,
          estimatedFullLocalStorageKB: Number((estimatedFullLocalStorageBytes / 1024).toFixed(1)),
          ...stats,
        },
        null,
        2
      )
    );

    expect(
      stats.aceptadosPilotos +
        stats.aceptadosConcurrentes +
        stats.rechazadosFaltaDatos +
        stats.rechazadosFechaInvalidaOFutura +
        stats.rechazadosEdadReglamentaria +
        stats.rechazadosConcurrenteMenor21 +
        stats.rechazadosRangoNumero +
        stats.rechazadosBloqueadoMX3 +
        stats.rechazadosColisionPista +
        stats.rechazadosDuplicadoPilotoCategoria
    ).toBe(TOTAL);
  });
});
