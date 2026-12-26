import { describe, expect, it } from "vitest";
import { leerAvisoConReglas } from "@/lib/ai/listing/reglas";
import { leerCompartido, palabrasDelLink } from "./compartir";

const ZP = "https://www.zonaprop.com.ar/propiedades/clasificado/veclapin-departamento-en-venta-palermo-soho-3-ambientes-con-balcon-51234567.html";

describe("leerCompartido", () => {
  it("saca el link del texto y los parámetros de seguimiento", () => {
    expect(leerCompartido({ title: "Departamento en Palermo", text: `Mirá este aviso: ${ZP}?utm_source=share#fotos` })).toEqual({
      texto: "Departamento en Palermo\nMirá este aviso:",
      url: ZP,
    });
  });
  it("usa el campo url y no repite el título", () => {
    expect(leerCompartido({ title: "Depto 2 amb", text: "Depto 2 amb en Belgrano", url: ZP })).toEqual({ texto: "Depto 2 amb en Belgrano", url: ZP });
  });
  it("texto seleccionado, sin link", () => {
    expect(leerCompartido({ text: "Gorriti 4800 · USD 172.000" })).toEqual({ texto: "Gorriti 4800 · USD 172.000", url: null });
  });
  it("conserva los parámetros de otros sitios y saca el punto final", () => {
    expect(leerCompartido({ text: "Ver https://inmo.example.com/ficha?id=12." })?.url).toBe("https://inmo.example.com/ficha?id=12");
  });
  it("vacío o con un link que no es web", () => {
    expect(leerCompartido({})).toBeNull();
    expect(leerCompartido({ url: "javascript:alert(1)" })).toBeNull();
  });
});

describe("palabrasDelLink", () => {
  it("alcanza para leer operación, tipo, zona y ambientes", () => {
    expect(leerAvisoConReglas(palabrasDelLink(ZP), ZP)).toMatchObject({
      operacion: "buy", tipo: "apartment", barrio: "Palermo", subzona: "Soho", ambientes: 3, balcon: true, precio: null, direccion: null,
    });
  });
  it("saca los códigos de MercadoLibre y Argenprop", () => {
    expect(palabrasDelLink("https://departamento.mercadolibre.com.ar/MLA-1423456789-ph-en-venta-villa-crespo-_JM")).toBe("ph en venta villa crespo");
    expect(palabrasDelLink("https://www.argenprop.com/departamento-en-alquiler-en-belgrano-2-ambientes--12345678")).toBe("departamento en alquiler en belgrano 2 ambientes");
  });
});
