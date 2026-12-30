import { claveCaracteristica } from "@/lib/ai/extract/combinar";
import { NOTA_VACIA, type NotaExtraida } from "@/lib/ai/extract/schema";
import type { Caso, Esperado, ItemEsperado, Libre } from "./casos";

/** Compara lo que entendió Kairos con lo que esperábamos, campo por campo. Sin IA: siempre da lo mismo. */

export type Falla = {
  campo: keyof Esperado;
  /** "must de más" es la peor: un imprescindible que nadie pidió esconde propiedades. */
  clase: "falta" | "inventado" | "distinto" | "must de más";
  esperado: unknown;
  obtenido: unknown;
};
export type Puntaje = { bien: boolean; fallas: Falla[] };
export type Fila = { caso: Caso; vuelta: number } & ({ puntaje: Puntaje; error?: undefined } | { error: string; puntaje?: undefined });

/**
 * Deducciones razonables que no medimos: sin aclaración "busca" suele ser compra,
 * y quien habla de ambientes o dormitorios suele buscar un departamento.
 */
const TOLERADO_SIEMPRE: Caso["tolera"] = { operacion: ["buy"], tipo: ["apartment"] };

const LISTAS = ["subzonas", "imprescindible", "le_importa", "le_gustaria", "no_quiere"] as const;
const CAMPOS = [
  "nombre", "operacion", "tipo", "ambientes_min", "ambientes_max", "ambientes_ideal", "dormitorios", "dormitorios_ideal",
  "barrio", "moneda", "presupuesto_max", "financiacion", "mudanza_antes_de", ...LISTAS, "descartes",
] as const satisfies readonly (keyof Esperado)[];

const plano = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const coincide = (e: ItemEsperado, o: string) =>
  typeof e === "string" ? plano(claveCaracteristica(o)) === plano(e) : e.si.test(plano(o));

/** Cada esperado con un obtenido distinto, y que no sobre ninguno. */
function mismaLista<E, O>(esperado: E[], obtenido: O[], igual: (e: E, o: O) => boolean): boolean {
  if (esperado.length !== obtenido.length) return false;
  const libres = [...obtenido];
  return esperado.every((e) => {
    const i = libres.findIndex((o) => igual(e, o));
    if (i < 0) return false;
    libres.splice(i, 1);
    return true;
  });
}

const ejemplo = (e: ItemEsperado) => (typeof e === "string" ? e : e.ejemplo);
/** Lo esperado sin las expresiones regulares, para mostrarlo en el informe. */
const legible = (v: unknown): unknown =>
  !Array.isArray(v)
    ? (v ?? null)
    : v.map((x) => (typeof x === "object" && "propiedad" in x ? `${x.propiedad.ejemplo}: ${x.motivo.ejemplo}` : ejemplo(x)));

const vacio = (v: unknown) => v === null || v === undefined || (Array.isArray(v) && v.length === 0);

function igual(esperado: unknown, obtenido: unknown): boolean {
  if (vacio(esperado) || vacio(obtenido)) return vacio(esperado) && vacio(obtenido);
  if (Array.isArray(esperado) && Array.isArray(obtenido)) {
    return mismaLista(esperado as unknown[], obtenido as unknown[], (e, o) =>
      typeof o === "string"
        ? coincide(e as ItemEsperado, o)
        : (["propiedad", "motivo"] as const).every((k) => coincide((e as Record<string, Libre>)[k], (o as Record<string, string>)[k])),
    );
  }
  if (typeof esperado === "string" && typeof obtenido === "string") return plano(esperado) === plano(obtenido);
  return esperado === obtenido;
}

export function puntuar(caso: Caso, nota: NotaExtraida): Puntaje {
  const principal = comparar(caso, nota);
  const otra = caso.oBien?.some((espera) => comparar({ ...caso, espera }, nota).bien);
  return otra ? { bien: true, fallas: [] } : principal;
}

function comparar(caso: Caso, nota: NotaExtraida): Puntaje {
  const obtenidos = { ...nota, nombre: nota.cliente.nombre };
  const fallas: Falla[] = [];
  for (const campo of CAMPOS) {
    const esperado = caso.espera[campo];
    const obtenido = obtenidos[campo];
    const otras = [...(caso.tolera?.[campo] ?? []), ...(campo in caso.espera ? [] : (TOLERADO_SIEMPRE?.[campo] ?? []))];
    if ([esperado, ...otras].some((e) => igual(e, obtenido))) continue;
    const pedidos = (esperado ?? []) as ItemEsperado[];
    const sobraMust = campo === "imprescindible" && nota.imprescindible.some((o) => !pedidos.some((e) => coincide(e, o)));
    fallas.push({
      campo,
      clase: sobraMust ? "must de más" : vacio(obtenido) ? "falta" : vacio(esperado) ? "inventado" : "distinto",
      esperado: legible(esperado),
      obtenido: obtenido ?? null,
    });
  }
  return { bien: fallas.length === 0, fallas };
}

/** La nota perfecta para un caso: sirve para probar que el puntaje funciona. */
export function ideal({ espera }: Caso): NotaExtraida {
  const { nombre = null, descartes = [], ...resto } = espera;
  const listas = Object.fromEntries(LISTAS.map((l) => [l, (espera[l] ?? []).map(ejemplo)]));
  return {
    ...NOTA_VACIA,
    ...resto,
    ...listas,
    cliente: { nombre, telefono: null },
    descartes: descartes.map((d) => ({ propiedad: d.propiedad.ejemplo, motivo: d.motivo.ejemplo })),
  } as NotaExtraida;
}

export function resumir(filas: Fila[]) {
  const respondidas = filas.flatMap((f) => (f.puntaje ? [f.puntaje] : []));
  const con = (clase: Falla["clase"]) => respondidas.filter((p) => p.fallas.some((f) => f.clase === clase)).length;
  return {
    respondidas: respondidas.length,
    bien: respondidas.filter((p) => p.bien).length,
    sinRespuesta: filas.length - respondidas.length,
    mustDeMas: con("must de más"),
    inventado: con("inventado"),
    falta: con("falta"),
    distinto: con("distinto"),
  };
}
