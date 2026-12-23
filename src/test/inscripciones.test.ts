import { describe, expect, it } from "vitest";
import {
  calcularSaldoPendiente,
  checklistObligatorioAprobado,
  nuevaInscripcionSchema,
  pagoSchema,
  puedeTransicionarEstado,
} from "@/schemas/inscripcion.schema";

import {
  CATEGORIAS_REGLAMENTO,
  validarElegibilidadCategoria,
  verificarNumeroDisponibleEnPista,
} from "@/lib/categorias-reglamento";

describe("Reglas de Reserva de Números: edad y categorías compartidas en pista", () => {
  it("bloquea número repetido entre categorías que giran juntas y permite entre las que giran separadas", () => {
    const existentes = [
      { numero: "45", clase: "MX1 A" },
      { numero: "22", clase: "GP3 Amateur" },
      { numero: "77", clase: "MNX 65cc" },
    ];

    // MX1 A y MX1 B giran juntas -> #45 bloqueado en MX1 B
    expect(verificarNumeroDisponibleEnPista(45, "MX1 B", existentes).disponible).toBe(false);
    // GP3 Amateur, Promocional y Expertos giran juntas -> #22 bloqueado en GP3 Expertos
    expect(verificarNumeroDisponibleEnPista(22, "GP3 Expertos", existentes).disponible).toBe(false);
    // MNX 65cc gira sola -> #77 disponible en 85cc A
    expect(verificarNumeroDisponibleEnPista(77, "85cc A", existentes).disponible).toBe(true);
    // MX3 A y B giran juntas, pero MX3 C y D giran en otro grupo
    expect(
      verificarNumeroDisponibleEnPista(25, "MX3 C", [{ numero: "25", clase: "MX3 A" }]).disponible
    ).toBe(true);
    expect(
      verificarNumeroDisponibleEnPista(25, "MX3 D", [{ numero: "25", clase: "MX3 C" }]).disponible
    ).toBe(false);

    // Números excluidos en MX3 A, B, C y D: 8, 15, 45, 100, 114, 325
    for (const num of [8, 15, 45, 100, 114, 325]) {
      expect(verificarNumeroDisponibleEnPista(num, "MX3 A", []).disponible).toBe(false);
      expect(verificarNumeroDisponibleEnPista(num, "MX3 D", []).disponible).toBe(false);
    }
  });

  it("filtra elegibilidad por edad reglamentaria al jueves anterior a la 1° fecha MXA 2027 (2027-04-01)", () => {
    const refMxa2027 = "2027-04-01";
    const mx3a = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === "MX3 A")!;
    const mx3d = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === "MX3 D")!;
    const mnx50b = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === "MNX 50cc B")!;
    const mx2a = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === "MX2 A")!;
    const cat85b = CATEGORIAS_REGLAMENTO.find((c) => c.nombre === "85cc B")!;

    expect(validarElegibilidadCategoria("1992-04-01", mx3a, refMxa2027).elegible).toBe(true); // 35 cumplidos
    expect(validarElegibilidadCategoria("1992-04-02", mx3a, refMxa2027).elegible).toBe(false); // 34 todavía
    expect(validarElegibilidadCategoria("1970-03-01", mx3d, refMxa2027).elegible).toBe(true); // 57 cumplidos
    expect(validarElegibilidadCategoria("2018-03-01", mnx50b, refMxa2027).elegible).toBe(false); // 9 años (> 8)
    expect(validarElegibilidadCategoria("2019-03-01", mnx50b, refMxa2027).elegible).toBe(true); // 8 años (<= 8)
    expect(validarElegibilidadCategoria("2003-05-01", mx2a, refMxa2027).elegible).toBe(true); // 23 años (<= 23)
    expect(validarElegibilidadCategoria("2003-03-01", mx2a, refMxa2027).elegible).toBe(false); // 24 años (> 23)
    expect(validarElegibilidadCategoria("2014-03-01", cat85b, refMxa2027).elegible).toBe(false); // 13 años (> 12)
  });
});

describe("Máquina de estados y reglas de inscripción", () => {
  it("valida transiciones permitidas y bloquea inválidas", () => {
    expect(puedeTransicionarEstado("borrador", "pendiente_documentacion")).toBe(true);
    expect(puedeTransicionarEstado("pendiente_documentacion", "en_validacion")).toBe(true);
    expect(puedeTransicionarEstado("en_validacion", "pendiente_pago")).toBe(true);
    expect(puedeTransicionarEstado("pendiente_pago", "aprobada")).toBe(true);

    // Transiciones inválidas
    expect(puedeTransicionarEstado("borrador", "aprobada")).toBe(false);
    expect(puedeTransicionarEstado("aprobada", "borrador")).toBe(false);
  });

  it("calcula saldo pendiente sumando solo pagos aprobados", () => {
    const res = calcularSaldoPendiente(100000, [
      { monto: 30000, estado: "aprobado" },
      { monto: 30000, estado: "en_revision" },
      { monto: 40000, estado: "rechazado" },
      { monto: 20000, estado: "aprobado" },
    ]);
    expect(res.montoPagado).toBe(50000);
    expect(res.saldoPendiente).toBe(50000);
  });

  it("evalúa checklist obligatorio ignorando opcionales pendientes", () => {
    expect(
      checklistObligatorioAprobado([
        { obligatorio: true, estado: "aprobado" },
        { obligatorio: false, estado: "pendiente" },
      ]),
    ).toBe(true);

    expect(
      checklistObligatorioAprobado([
        { obligatorio: true, estado: "aprobado" },
        { obligatorio: true, estado: "observado" },
      ]),
    ).toBe(false);
  });

  it("valida formulario de nueva inscripción y pago con Zod", () => {
    const validIns = nuevaInscripcionSchema.safeParse({
      tipo_inscripcion_id: "550e8400-e29b-41d4-a716-446655440000",
      inscripto: {
        dni: "35.123.456",
        nombre: "Ana",
        apellido: "Gómez",
        email: "ana@ejemplo.com",
        canal_preferido: "telegram",
      },
    });
    expect(validIns.success).toBe(true);
    if (validIns.success) {
      expect(validIns.data.inscripto.dni).toBe("35123456");
    }

    const invalidPago = pagoSchema.safeParse({ monto: -100, metodo: "transferencia" });
    expect(invalidPago.success).toBe(false);
  });
});
