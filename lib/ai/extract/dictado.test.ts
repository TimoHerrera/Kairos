import { describe, expect, it } from "vitest";
import { extraerConReglas } from "./reglas";

/** Notas como las deja el dictado: sin puntuación, con mayúsculas sueltas y algún verbo mal transcripto. */

const leer = (t: string) => extraerConReglas(t, new Date("2026-11-12T18:32:00-03:00"));
const nombre = (t: string) => leer(t).cliente.nombre;
const tope = (t: string) => {
  const n = leer(t);
  return [n.presupuesto_max, n.moneda];
};

describe("nota dictada sin puntuación", () => {
  it("arma la ficha completa", () => {
    const n = leer(
      "Qué haces kairos Sabes que me juntó con Lucía que dice que anda buscando un dos ambientes en San Isidro Pero bueno es su presupuesto son $200,000 y lo que quiere es que tenga cochera sí o sí",
    );
    expect(n).toMatchObject({
      cliente: { nombre: "Lucía" },
      operacion: "buy",
      tipo: "apartment",
      ambientes_min: 2,
      ambientes_max: 2,
      barrio: "San Isidro",
      presupuesto_max: 200000,
      moneda: "USD",
      imprescindible: ["cochera"],
    });
  });
});

describe("nombre del cliente", () => {
  it.each([
    ["Me junté con Lucía y busca algo en Palermo", "Lucía"],
    ["hoy me junte con Lucía Gómez", "Lucía Gómez"],
    ["Nos juntamos con Sofía y Pablo", "Sofía y Pablo"],
    ["me reunió con Lucía", "Lucía"],
    ["Me encontré con Lucía Agüero", "Lucía Agüero"],
    ["Recién corté con Dani este quiere algo en Almagro", "Dani"],
    ["Estuve charlando con Lucía", "Lucía"],
    ["Habló con Lucía busca dos ambientes", "Lucía"],
    ["Me escribió Lucía ahora quiere cochera", "Lucía"],
    ["Me llamó Lucía", "Lucía"],
    ["Tengo una clienta que se llama Lucía", "Lucía"],
    // El dictado pone mayúscula al empezar cada tramo: eso no es un apellido.
    ["Me junté con Lucía Busca un dos ambientes", "Lucía"],
    ["Me junté con Lucía Pero todavía no sabe", "Lucía"],
    ["Me junté con Lucía Y quiere balcón", "Lucía"],
  ])("%s", (nota, esperado) => expect(nombre(nota)).toBe(esperado));

  it.each([
    "Me junté con una clienta que busca en Palermo",
    "Me junté con Una pareja que busca en Palermo",
    "Hola Kairos, me llamo Loren",
    "Su hermana habló con Pedro del banco",
    "También quiere cochera en San Isidro",
  ])("no inventa: %s", (nota) => expect(nombre(nota)).toBeNull());
});

describe("presupuesto dictado", () => {
  it.each([
    ["Busca en Palermo, el presupuesto es de 200 mil dólares", [200000, "USD"]],
    ["Busca en Palermo, tiene un presupuesto máximo de unos 200 mil", [200000, "USD"]],
    ["Está buscando, su presupuesto son 200.000 pesos", [200000, "ARS"]],
    ["Busca en Palermo hasta $200,000 dólares", [200000, "USD"]],
    ["Quiere comprar, hasta $150.000", [150000, "USD"]],
    ["Quiere comprar, su presupuesto son 200.000", [200000, "USD"]],
    ["Quiere alquilar, hasta u$s 900", [900, "USD"]],
    // Sin saber si compra o alquila, "$" no dice la moneda: decide la ficha.
    ["Subió el tope a $185,000", [185000, null]],
    ["Busca alquilar, su presupuesto son $900,000", [900000, "ARS"]],
    ["Todavía no definió el presupuesto, son 2 hermanos", [null, null]],
  ])("%s", (nota, esperado) => expect(tope(nota)).toEqual(esperado));
});

it("\"anda buscando con balcón\" pesa igual que \"busca con balcón\"", () => {
  expect(leer("Anda buscando un depto con balcón").le_importa).toEqual(["balcon"]);
});
