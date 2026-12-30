import { describe, expect, it } from "vitest";
import { combinarNota, FICHA_VACIA } from "./combinar";
import { extraerConReglas } from "./reglas";

/** Imprescindible (must), importante (should) y opcional (could): de la nota a la ficha. */

const leer = (t: string) => extraerConReglas(t, new Date("2026-11-12T18:32:00-03:00"));
const dormitorios = (t: string) => {
  const n = leer(t);
  return [n.dormitorios, n.dormitorios_ideal];
};

describe("cantidades: mínimo e ideal", () => {
  it.each([
    ["Lo ideal es tener 3 dormitorios, 2 como mínimo.", [2, 3]],
    ["Lo ideal es tener 3 dormitorios. Mínimo 2.", [2, 3]],
    ["Busca mínimo 2 dormitorios, idealmente 3.", [2, 3]],
    ["Necesita al menos dos dormitorios pero prefiere tres.", [2, 3]],
    ["Quiere 2 dormitorios, si son 3 mejor.", [2, 3]],
    ["Quiere 3 dormitorios.", [3, null]],
    ["Lo ideal serían 3 dormitorios.", [null, 3]],
    ["Busca 2 o 3 dormitorios.", [2, null]],
    ["Busca entre 2 y 3 dormitorios.", [2, null]],
    ["Lo ideal es 3 dormitorios, 2 baños como mínimo.", [null, 3]],
    ["Quiere 3 dormitorios, hasta 180 mil dólares, mudarse en 2 meses como mínimo.", [3, null]],
  ])("%s", (nota, esperado) => {
    expect(dormitorios(nota)).toEqual(esperado);
  });

  it("también con los ambientes", () => {
    expect(leer("Lo ideal son 4 ambientes, 3 como mínimo, en Palermo.")).toMatchObject({ ambientes_min: 3, ambientes_max: 4, ambientes_ideal: 4 });
    expect(leer("Busca 3 ambientes en Palermo.")).toMatchObject({ ambientes_min: 3, ambientes_max: 3, ambientes_ideal: null });
  });
});

describe("características por nivel", () => {
  it("separa los tres niveles en una misma oración", () => {
    const n = leer("Busca un depto con balcón sí o sí, le importa que sea luminoso, y estaría bueno que tenga cochera.");
    expect(n.imprescindible).toEqual(["balcon"]);
    expect(n.le_importa).toEqual(["luminoso"]);
    expect(n.le_gustaria).toEqual(["cochera"]);
  });
  it("necesita es imprescindible; lo ideal es importante; quiere, sin más, es importante", () => {
    expect(leer("Necesita ascensor.").imprescindible).toEqual(["ascensor"]);
    expect(leer("Lo ideal es que tenga patio.").le_importa).toEqual(["patio"]);
    expect(leer("Quiere balcón y cochera.").le_importa).toEqual(["balcon", "cochera"]);
  });
  it("lo que no quiere sigue siendo no quiere", () => {
    const n = leer("No quiere planta baja sí o sí.");
    expect(n.no_quiere).toEqual(["planta_baja"]);
    expect(n.imprescindible).toEqual([]);
  });
});

describe("guardar los niveles en la ficha", () => {
  it("el ejemplo de los dormitorios queda como mínimo 2 e ideal 3", () => {
    const { cambios, frases } = combinarNota(FICHA_VACIA, leer("Lo ideal es tener 3 dormitorios, 2 como mínimo."));
    expect(cambios).toMatchObject({ bedrooms: 2, bedrooms_ideal: 3 });
    expect(frases).toContain("Dormitorios: mínimo 2, ideal 3");
  });
  it("cada nivel va a su lista", () => {
    const { cambios, frases } = combinarNota(FICHA_VACIA, leer("Necesita ascensor. Quiere balcón. Estaría bueno que tenga pileta."));
    expect(cambios).toMatchObject({ must_haves: ["ascensor"], should_haves: ["balcon"], nice_to_haves: ["pileta"] });
    expect(frases).toEqual(expect.arrayContaining(["Imprescindible: ascensor", "Le importa: balcón", "Le gustaría: pileta"]));
  });
  it("una nota nueva sube el nivel, pero repetirlo más suave no lo baja", () => {
    const ficha = { ...FICHA_VACIA, should_haves: ["balcon"] };
    expect(combinarNota(ficha, leer("El balcón es excluyente.")).cambios).toEqual({ must_haves: ["balcon"], should_haves: [] });
    expect(combinarNota({ ...FICHA_VACIA, must_haves: ["balcon"] }, leer("Quiere balcón.")).cambios.should_haves).toBeUndefined();
  });
  it("si lo que era mínimo ahora es lo ideal, deja de ser un mínimo", () => {
    const { cambios } = combinarNota({ ...FICHA_VACIA, bedrooms: 3 }, leer("Lo ideal serían 3 dormitorios."));
    expect(cambios).toEqual({ bedrooms: null, bedrooms_ideal: 3 });
  });
  it("si el mínimo alcanza al ideal, el ideal ya no hace falta", () => {
    const { cambios } = combinarNota({ ...FICHA_VACIA, bedrooms: 2, bedrooms_ideal: 3 }, leer("Quiere 3 dormitorios."));
    expect(cambios).toMatchObject({ bedrooms: 3, bedrooms_ideal: null });
  });
});
