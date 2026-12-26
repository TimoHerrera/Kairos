import { describe, expect, it } from "vitest";
import { leerContacto, ocultarContacto } from "./contacto";

describe("ocultarContacto", () => {
  it.each([
    ["Su celular es 11 5555 0110.", "Su celular es [teléfono]."],
    ["Llamala al +54 9 11 5555-0101, a la tarde", "Llamala al [teléfono], a la tarde"],
    ["El (011) 15-5555-0101 es de ella", "El [teléfono] es de ella"],
    ["Cel 1155550110", "Cel [teléfono]"],
    ["Fijo 4555-0101", "Fijo [teléfono]"],
    ["Escribile a Martina.Gomez@example.com.", "Escribile a [email]."],
    ["Su mail es martina punto gomez arroba gmail punto com", "Su mail es [email]"],
    ["Es martina arroba yahoo.com.ar", "Es [email]"],
    ["Es martina punto gómez arroba gmail punto com. Busca 3 ambientes", "Es [email]. Busca 3 ambientes"],
    ["Es martina arroba yahoo.com.ar. Busca 3 ambientes", "Es [email]. Busca 3 ambientes"],
    ["Llega a 180000 11 5555 0110", "Llega a [teléfono]"],
    ["Su número es once cincuenta y cinco cincuenta y cinco cero uno diez", "Su número es [teléfono]"],
  ])("%s", (entrada, esperado) => {
    expect(ocultarContacto(entrada)).toBe(esperado);
  });

  it.each([
    "Busca 3 ambientes en Palermo, hasta USD 180.000, expensas $185.000",
    "Hasta 150.000.000 de pesos",
    "Entre 150000 y 180000 dólares, antes de marzo de 2027",
    "Vio Gorriti 4800 y Av. Santa Fe 3900, 72 m2 en un 4º piso",
    "Se muda el 01-03-2027 o el 2027-03-01",
    "Hasta ciento ochenta y cinco mil dólares, dos o tres ambientes",
    "Quiere tres ambientes, uno o dos baños, treinta y dos años de antigüedad",
  ])("no toca: %s", (texto) => {
    expect(ocultarContacto(texto)).toBe(texto);
  });

  it("no se come el precio que está justo antes", () => {
    expect(ocultarContacto("Tope 180000. 11 5555 0110")).toBe("Tope 180000. [teléfono]");
  });
});

describe("leerContacto", () => {
  it("lee el celular en formato de WhatsApp y el email", () => {
    expect(leerContacto("Su celular es 11 5555 0110 y su mail Juan@Example.com.")).toEqual({ telefono: "5491155550110", email: "juan@example.com" });
  });
  it("entiende el email dictado", () => {
    expect(leerContacto("martina punto gómez arroba gmail punto com").email).toBe("martina.gomez@gmail.com");
  });
  it("sin contacto, null", () => {
    expect(leerContacto("Busca en Palermo hasta USD 180.000")).toEqual({ telefono: null, email: null });
  });
});
