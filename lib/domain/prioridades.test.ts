import { describe, expect, it } from "vitest";
import { moverCaracteristica } from "./prioridades";

const ficha = {
  must_haves: ["ascensor"],
  should_haves: ["balcon", "luminoso"],
  nice_to_haves: ["cochera"],
  deal_breakers: ["planta_baja"],
};

describe("moverCaracteristica", () => {
  it("sube una característica de nivel y la saca del anterior", () => {
    expect(moverCaracteristica(ficha, "balcon", "must_haves")).toEqual({
      must_haves: ["ascensor", "balcon"],
      should_haves: ["luminoso"],
    });
  });

  it("también la baja: a mano se puede, aunque una nota no pueda", () => {
    expect(moverCaracteristica(ficha, "ascensor", "nice_to_haves")).toEqual({
      must_haves: [],
      nice_to_haves: ["cochera", "ascensor"],
    });
  });

  it("mueve lo que escribió el agente con sus palabras", () => {
    const conTexto = { ...ficha, nice_to_haves: ["Cerca del subte"] };
    expect(moverCaracteristica(conTexto, "Cerca del subte", "should_haves")).toEqual({
      should_haves: ["balcon", "luminoso", "Cerca del subte"],
      nice_to_haves: [],
    });
  });

  it("no cambia nada si ya está en ese nivel", () => {
    expect(moverCaracteristica(ficha, "balcon", "should_haves")).toEqual({});
  });

  it("si estaba repetida en dos listas, queda en una sola", () => {
    const repetida = { ...ficha, nice_to_haves: ["balcon"], deal_breakers: ["balcon"] };
    expect(moverCaracteristica(repetida, "balcon", "nice_to_haves")).toEqual({
      should_haves: ["luminoso"],
      deal_breakers: [],
    });
  });
});
