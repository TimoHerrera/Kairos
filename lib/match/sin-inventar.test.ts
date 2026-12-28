import { describe, expect, it } from "vitest";
import { pedidoDeMensaje } from "@/components/app/hoja-mensaje";
import { leerAvisoConReglas } from "@/lib/ai/listing/reglas";
import { redactarConPlantilla } from "@/lib/ai/message/plantilla";
import type { BuyerCriteria, MatchWithRefs, Property } from "@/lib/data/types";
import { buildDemoData } from "@/lib/data/seed/build";
import { avisoABorrador, borradorAPropiedad } from "@/lib/domain/propiedad";
import { evaluar, type Coincidencia } from "./motor";

/** Que el matching no ignore los dormitorios ni afirme lo que el aviso no dice. Datos inventados. */

let n = 0;
const demo = buildDemoData("agente", () => `id-${++n}`, new Date("2026-11-12T18:32:00-03:00"));
const comprador = demo.buyers.find((b) => b.name.startsWith("Martina"))!;
const martina: BuyerCriteria = demo.buyer_criteria.find((c) => c.buyer_id === comprador.id)!;
const gorriti: Property = demo.properties.find((p) => p.address === "Gorriti 4800")!;

function encaja(ficha: BuyerCriteria, p: Property): Coincidencia {
  const r = evaluar(ficha, p, []);
  if (!r.encaja) throw new Error(r.motivo);
  return r;
}

/** El recorrido real: aviso pegado → borrador → propiedad. */
function desdeAviso(texto: string): Property {
  const r = borradorAPropiedad(avisoABorrador(leerAvisoConReglas(texto), { texto, url: null }), "pasted");
  if (!r.ok) throw new Error(JSON.stringify(r.errores));
  return { ...r.propiedad, id: "nueva", agent_id: "agente", published_at: "", created_at: "" };
}

const mensaje = (p: Property) => {
  const m = { buyer: comprador, property: p } as MatchWithRefs;
  return redactarConPlantilla(pedidoDeMensaje(m, martina.deal_breakers, "normal", false));
};

describe("dormitorios", () => {
  it("busca 4 y tiene 2: queda afuera", () => {
    expect(evaluar({ ...martina, bedrooms: 4 }, { ...gorriti, bedrooms: 2 }, [])).toEqual({
      encaja: false,
      motivo: "Tiene 2 dormitorios y busca 4 o más",
    });
  });

  it("si le falta uno, baja el puntaje y lo dice", () => {
    const justo = encaja({ ...martina, bedrooms: 2 }, { ...gorriti, bedrooms: 2 });
    const falta = encaja({ ...martina, bedrooms: 3 }, { ...gorriti, bedrooms: 2 });
    expect(falta.score).toBeLessThan(justo.score - 10);
    expect(falta.reasons.unmet).toContain("Tiene 2 dormitorios y busca 3 o más");
    expect([falta.cumple, falta.total]).toEqual([justo.cumple - 1, justo.total]);
  });

  it("si tiene más de los que busca, cumple", () => {
    const justo = encaja({ ...martina, bedrooms: 2 }, { ...gorriti, bedrooms: 2 });
    expect(encaja({ ...martina, bedrooms: 2 }, { ...gorriti, bedrooms: 3 }).score).toBe(justo.score);
  });

  it("si el aviso no los dice, quedan a confirmar", () => {
    const justo = encaja({ ...martina, bedrooms: 2 }, { ...gorriti, bedrooms: 2 });
    const duda = encaja({ ...martina, bedrooms: 2 }, { ...gorriti, bedrooms: null });
    expect(duda.score).toBeLessThan(justo.score);
    expect(duda.reasons.unconfirmed).toContain("Dormitorios: a confirmar (busca 2 o más)");
    expect(duda.reasons.unmet).toEqual([]);
    expect(duda.cumple).toBe(justo.cumple - 1);
  });
});

describe("lo que el aviso no dice", () => {
  const BASE = "Departamento en venta. Gorriti 4800, Palermo Soho. USD 172.000. 3 ambientes, 2 dormitorios. 4º piso.";

  it("si no aclara si da a avenida, no se afirma: ni en la oportunidad ni en el mensaje", () => {
    const p = desdeAviso(BASE);
    const { reasons } = encaja(martina, p);
    expect(reasons.met.join(" | ")).not.toMatch(/avenida/i);
    expect(reasons.unconfirmed).toContain("Sobre avenida: a confirmar");
    expect(mensaje(p)).not.toMatch(/avenida/i);
    expect(mensaje(p)).toContain("No es planta baja.");
  });

  it("si dice que está sobre calle tranquila, sí se afirma", () => {
    const p = desdeAviso(`${BASE} Sobre calle tranquila.`);
    expect(encaja(martina, p).reasons.met).toContain("Calle tranquila, no es avenida");
    expect(mensaje(p)).toContain("No es planta baja ni da a avenida.");
  });

  it("si no nombra el balcón, queda a confirmar; si dice que no tiene, no", () => {
    expect(encaja(martina, desdeAviso(BASE)).reasons.unconfirmed).toContain("Balcón: a confirmar");
    expect(encaja(martina, desdeAviso(`${BASE} Sin balcón.`)).reasons.unmet).toContain("No tiene balcón");
  });

  it("una característica que no figura no es un no", () => {
    const p = { ...gorriti, amenities: [] };
    const r = encaja({ ...martina, must_haves: ["cochera"], deal_breakers: ["a_refaccionar"] }, p);
    expect(r.reasons.unconfirmed).toEqual(expect.arrayContaining(["Cochera: a confirmar", "A refaccionar: a confirmar"]));
    expect(r.reasons.unmet).toEqual([]);
  });
});
