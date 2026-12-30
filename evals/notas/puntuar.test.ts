import { describe, expect, it } from "vitest";
import { CARACTERISTICAS } from "@/lib/domain/labels";
import { ocultarContacto } from "@/lib/format/contacto";
import { NOTA_VACIA, NotaExtraida } from "@/lib/ai/extract/schema";
import { CASOS, type Caso } from "./casos";
import { ideal, puntuar, resumir } from "./puntuar";

const caso = (espera: Caso["espera"], tolera?: Caso["tolera"]): Caso => ({ id: "x", tema: "niveles", nota: "nota", espera, tolera });
const nota = (n: Partial<NotaExtraida>): NotaExtraida => ({ ...NOTA_VACIA, ...n });

describe("puntuar", () => {
  it("acierta sin mirar el orden ni cómo se escribió la característica", () => {
    const r = puntuar(caso({ le_importa: ["balcon", "luminoso"] }), nota({ le_importa: ["Luminoso", "Balcón"] }));
    expect(r).toEqual({ bien: true, fallas: [] });
  });
  it("marca lo inventado, lo que falta y lo distinto", () => {
    const r = puntuar(caso({ dormitorios: 2, dormitorios_ideal: 3 }), nota({ dormitorios: 3, ambientes_min: 4 }));
    expect(r.bien).toBe(false);
    expect(r.fallas.map((f) => [f.campo, f.clase])).toEqual([["ambientes_min", "inventado"], ["dormitorios", "distinto"], ["dormitorios_ideal", "falta"]]);
  });
  it("un should que pasa a must se marca aparte: escondería propiedades", () => {
    const r = puntuar(caso({ le_importa: ["cochera"] }), nota({ imprescindible: ["cochera"] }));
    expect(r.fallas.map((f) => [f.campo, f.clase])).toEqual([["imprescindible", "must de más"], ["le_importa", "falta"]]);
  });
  it("repetir una característica en dos niveles está mal", () => {
    expect(puntuar(caso({ imprescindible: ["cochera"] }), nota({ imprescindible: ["cochera"], le_importa: ["cochera"] })).bien).toBe(false);
  });
  it("el texto libre vale con otras palabras", () => {
    const c = caso({ imprescindible: [{ ejemplo: "cerca del subte", si: /subte/ }] });
    expect(puntuar(c, nota({ imprescindible: ["Subte cerca"] })).bien).toBe(true);
    expect(puntuar(c, nota({ imprescindible: ["cerca del tren"] })).bien).toBe(false);
  });
  it("acepta las alternativas del caso y no otras", () => {
    const c = caso({ moneda: "USD" }, { moneda: [null] });
    expect(puntuar(c, nota({})).bien).toBe(true);
    expect(puntuar(c, nota({ moneda: "ARS" })).bien).toBe(false);
  });
  it("compara los descartes", () => {
    const c = CASOS.find((x) => x.id === "no-descarte-caro")!;
    expect(puntuar(c, nota({ descartes: [{ propiedad: "El de Honduras", motivo: "Le pareció caro" }] })).bien).toBe(true);
    expect(puntuar(c, nota({ descartes: [{ propiedad: "El de Honduras", motivo: "Es chico" }] })).bien).toBe(false);
  });
});

describe("resumir", () => {
  it("lo que no tuvo respuesta va aparte, no cuenta como error de interpretación", () => {
    const [a, b] = CASOS;
    const r = resumir([
      { caso: a, vuelta: 0, puntaje: { bien: true, fallas: [] } },
      { caso: b, vuelta: 0, puntaje: { bien: false, fallas: [{ campo: "imprescindible", clase: "must de más", esperado: [], obtenido: ["x"] }] } },
      { caso: b, vuelta: 1, error: "corte" },
    ]);
    expect(r).toMatchObject({ respondidas: 2, bien: 1, sinRespuesta: 1, mustDeMas: 1 });
  });
});

describe("el set de notas", () => {
  it("los ids no se repiten", () => {
    expect(new Set(CASOS.map((c) => c.id)).size).toBe(CASOS.length);
  });
  it.each(CASOS.map((c) => [c.id, c] as const))("%s: la respuesta esperada es válida y saca 100%%", (_, c) => {
    const n = ideal(c);
    expect(NotaExtraida.safeParse(n).success).toBe(true);
    expect(puntuar(c, n)).toEqual({ bien: true, fallas: [] });
  });
  it("las características esperadas existen", () => {
    const claves = CASOS.flatMap((c) => [c.espera.imprescindible, c.espera.le_importa, c.espera.le_gustaria, c.espera.no_quiere].flatMap((l) => l ?? [])).filter((x) => typeof x === "string");
    expect(claves.filter((k) => !(k in CARACTERISTICAS))).toEqual([]);
  });
  it("devolver todo vacío no aprueba los casos que piden algo", () => {
    const aprobados = CASOS.filter((c) => puntuar(c, NOTA_VACIA).bien).map((c) => c.id);
    expect(aprobados).toEqual(CASOS.filter((c) => Object.keys(c.espera).length === 0).map((c) => c.id));
  });
  it("no hay teléfonos ni emails", () => {
    for (const c of CASOS) expect(ocultarContacto(c.nota)).toBe(c.nota);
  });
});
