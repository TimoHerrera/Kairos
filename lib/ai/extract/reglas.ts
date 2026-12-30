import { NOTA_VACIA, type NotaExtraida } from "./schema";

/**
 * Extractor por reglas: el modo `mock` de la IA. Funciona sin claves ni red,
 * entiende las notas de la demo al pie de la letra y notas simples parecidas.
 * No pretende reemplazar a Claude: ante la duda, deja el dato vacío.
 */

const plano = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const NUMEROS: Record<string, number> = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
const num = (t: string) => NUMEROS[t] ?? Number(t);

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const BARRIOS = [
  "Palermo", "Belgrano", "Villa Crespo", "Caballito", "Colegiales", "Núñez", "Almagro", "Recoleta", "Barrio Norte",
  "Villa Urquiza", "Coghlan", "Saavedra", "Flores", "Boedo", "San Telmo", "Puerto Madero", "Retiro", "Chacarita",
  "Villa Devoto", "Villa del Parque", "Villa Ortúzar", "Parque Patricios", "Olivos", "Vicente López", "Martínez",
  "San Isidro", "Tigre", "Ramos Mejía", "Banfield", "Lanús", "Quilmes", "Adrogué",
];

/** Subzona → barrio al que pertenece. */
export const SUBZONAS: Record<string, string> = {
  Soho: "Palermo",
  Hollywood: "Palermo",
  Chico: "Palermo",
  "Botánico": "Palermo",
  "Las Cañitas": "Belgrano",
  "Belgrano R": "Belgrano",
  "Belgrano C": "Belgrano",
};

/** Avenidas conocidas: un descarte "por el ruido" en una de estas es un "no quiere avenida". */
export const AVENIDAS = ["santa fe", "cabildo", "corrientes", "rivadavia", "cordoba", "libertador", "las heras", "pueyrredon", "callao", "medrano", "lacroze", "scalabrini", "juan b. justo", "triunvirato", "alvear"];

export const CARACTERISTICAS_RE: Array<[string, RegExp]> = [
  ["balcon", /balcon/],
  ["luminoso", /luminos|mucha luz|luz natural/],
  ["planta_baja", /planta baja|\bpb\b/],
  ["sobre_avenida", /avenida/],
  ["cochera", /cochera|garage|garaje/],
  ["patio", /patio/],
  ["terraza", /terraza/],
  ["jardin", /jardin/],
  ["ascensor", /ascensor/],
  ["mascotas", /mascota|perro|gato/],
  ["pileta", /pileta/],
  ["silencioso", /silencios|tranquil/],
  ["a_refaccionar", /refaccion|reciclar/],
  ["contrafrente", /contrafrente/],
];

const NEGACION = /\b(no quiere|no le gusta|no acepta|nada de|nada que|odia|ni loco|evitar|no puede ser)\b/;
const DESCARTE = /descart|no le gusto|no le convenci|lo bocho|lo rechaz/;

/** Cómo dice el agente cada nivel. El orden importa: gana el primero que aparece en la lista. */
const NIVELES: Array<["imprescindible" | "le_importa" | "le_gustaria", RegExp]> = [
  ["imprescindible", /\b(si o si|imprescindibles?|excluyentes?|indispensables?|fundamental(es)?|no negociables?|innegociables?|no puede faltar|necesitan?)\b/],
  ["le_gustaria", /\b(estaria bueno|si tiene|le gustaria|les gustaria|seria un plus|suma)\b/],
  ["le_importa", /\b(ideal(mente)?|prefieren?|busca|buscan|buscando|quiere|quieren|tenga|sea|importa)\b/],
];
const nivelDe = (t: string) => NIVELES.find(([, re]) => re.test(t))?.[0] ?? null;

const N = "(\\d|un|una|dos|tres|cuatro|cinco|seis)";
const MINIMO = /\b(minimo|al menos|por lo menos|si o si)\b/;
const IDEAL = /\b(ideal(mente)?|prefieren?|preferentemente|mejor|estaria bueno|les? gustaria)\b/;
/** Lo que puede acompañar a un número suelto: "2 como mínimo", "si son 3, mejor". */
const RELLENO = /\b(pero|aunque|con|al menos|por lo menos|como|de|minimo|lo|ideal(mente)?|es|son|seria|serian|fueran|si|mejor|prefieren?|preferentemente|tener|que|tenga|estaria bueno|les? gustaria)\b/g;

/**
 * "Lo ideal es tener 3 dormitorios, 2 como mínimo" → mínimo 2, ideal 3.
 * Frase por frase: el número va con el sustantivo, o suelto si la frase anterior lo nombró.
 */
function cantidades(t: string, sustantivo: string): { minimo: number | null; ideal: number | null } {
  const con = new RegExp(`\\b${N}(?:\\s+(?:a|o)\\s+${N})?\\s+(?:${sustantivo})\\b`);
  const suelto = new RegExp(`^${N}$`);
  let minimo: number | null = null;
  let ideal: number | null = null;
  let veniaHablando = false;
  const frases = t.replace(new RegExp(`entre\\s+${N}\\s+y\\s+${N}`, "g"), "$1 a $2").split(/[.,;:]\s*|\s+(?:y|pero|aunque)\s+/);
  for (const frase of frases.filter((f) => f.trim())) {
    const esMinimo = MINIMO.test(frase);
    const esIdeal = !esMinimo && IDEAL.test(frase);
    const nombrado = frase.match(con);
    const solo: RegExpMatchArray | null = !nombrado && veniaHablando && (esMinimo || esIdeal) ? frase.replace(RELLENO, " ").trim().match(suelto) : null;
    const n: RegExpMatchArray | null = nombrado ?? solo;
    // Una frase que habla de otra cosa corta el hilo.
    veniaHablando = Boolean(n);
    if (!n) continue;
    if (esIdeal) ideal ??= num(n[1]);
    else if (esMinimo || minimo === null) minimo = num(n[1]);
  }
  return { minimo, ideal: ideal !== null && minimo !== null && ideal <= minimo ? null : ideal };
}

function capitalizar(t: string) {
  const s = t.trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function agregar(lista: string[], valor: string) {
  if (!lista.includes(valor)) lista.push(valor);
}

/**
 * Lo que va justo antes del nombre, sin acentos: el dictado confunde "junté" con "juntó".
 * "Habló con" es ambiguo (pudo hablar otra persona), así que solo vale al empezar la nota.
 */
const ANTES_DEL_NOMBRE = new RegExp(
  "\\b(?:" +
    [
      "(?:me|nos) (?:junt|reun|encontr|cruz)(?:e|o|i|io|amos|imos) con",
      "(?:vi|estuve|estuvimos|charle|corte|hable|hablamos|hablando|charlando) con",
      "(?:vi|llame) a",
      "me (?:escribio|contacto)",
      "se llama",
      "client[ea] nuev[oa],?",
    ].join("|") +
    ")\\s+|^(?:(?:hola|kairos|bueno|recien|hoy|ayer)[\\s,]+)*(?:hablo|charlo|estuvo) con\\s+",
  "g",
);
/** "Me llamó Lucía" es la clienta; "me llamo Loren" es el agente. Acá el acento importa. */
const ME_LLAMO = /\bme llamó\s+/gi;

const NOMBRE_PROPIO = /^\p{Lu}\p{Ll}+(?:\s+(?:y\s+)?\p{Lu}\p{Ll}*){0,2}/u;
/** El dictado pone mayúscula al empezar cada tramo: "con Lucía Busca un…". Estas palabras no son nombres. */
const NO_ES_NOMBRE =
  /^(kairos|un|una|unos|unas|dos|tres|el|la|los|las|lo|mi|mis|su|sus|este|esta|ella|ellos|que|quien|y|e|o|a|al|de|del|en|con|por|para|pero|porque|bueno|si|no|ya|ahora|hoy|ayer|recien|tambien|todavia|es|son|esta|estan|anda|andan|tiene|tienen|dice|dicen|me|se|le|les|busca|buscan|buscando|quiere|quieren|necesita|necesitan|prefiere|prefieren|vive|viven|hasta|presupuesto)$/;

function nombreDelCliente(texto: string): string | null {
  const original = texto.normalize("NFC");
  const finales = [...plano(original).matchAll(ANTES_DEL_NOMBRE), ...original.matchAll(ME_LLAMO)]
    .map((m) => m.index + m[0].length)
    .sort((a, b) => a - b);
  for (const fin of finales) {
    const palabras = original.slice(fin).match(NOMBRE_PROPIO)?.[0].split(/\s+/) ?? [];
    // La "y" de "Sofía y Pablo" va en minúscula; una "Y" empieza otro tramo.
    const corte = palabras.findIndex((p) => p !== "y" && NO_ES_NOMBRE.test(plano(p)));
    const nombre = (corte < 0 ? palabras : palabras.slice(0, corte)).join(" ").replace(/\s+y$/, "");
    if (nombre) return nombre;
  }
  return null;
}

function telefono(texto: string): string | null {
  const m = texto.match(/(?:\+?54\s*)?(?:9\s*)?(?:0?\d{2,4})[\s-]*(?:15[\s-]*)?\d{3,4}[\s-]*\d{4}/);
  return m && m[0].replace(/\D/g, "").length >= 10 ? m[0].trim() : null;
}

/**
 * Sin moneda aclarada, una compra es en dólares y un alquiler en pesos. Un "$" no aclara nada:
 * el dictado lo pone igual. Con "$" y sin saber la operación, la moneda queda vacía y decide la ficha.
 */
function presupuesto(t: string, operacion: NotaExtraida["operacion"]): { valor: number; moneda: NotaExtraida["moneda"] } | null {
  const re =
    /\b(?:hasta|tope(?:\s+(?:de|a|en))?|presupuesto(?:\s+(?:que tiene|maximo|total|es|son|seria|de|hasta|unos))*|puede pagar|pagar)\s+(?:usd\s*|u\$s\s*|us\$\s*|\$\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(mil|k|lucas|millones?|palos?)?\s*(?:de\s+)?(dolares|usd|verdes|pesos)?/;
  const m = t.match(re);
  if (!m) return null;
  let crudo = m[1];
  // "180.000" es miles; "1,2" es decimal.
  crudo = /^\d{1,3}([.,]\d{3})+$/.test(crudo) ? crudo.replace(/[.,]/g, "") : crudo.replace(",", ".");
  let valor = Number(crudo);
  const escala = m[2];
  if (escala === "mil" || escala === "k" || escala === "lucas") valor *= 1_000;
  if (escala?.startsWith("millon") || escala?.startsWith("palo")) valor *= 1_000_000;
  if (!Number.isFinite(valor) || valor <= 0) return null;
  let moneda: NotaExtraida["moneda"];
  if (m[3]) moneda = m[3] === "pesos" ? "ARS" : "USD";
  else if (/usd|u\$s|us\$/.test(m[0])) moneda = "USD";
  else if (operacion) moneda = operacion === "rent" ? "ARS" : "USD";
  else moneda = m[0].includes("$") ? null : "USD";
  return { valor: Math.round(valor), moneda };
}

function mudanza(t: string, ahora: Date): string | null {
  const m = t.match(/antes de (?:fin de |fines de )?([a-z]+)(?: (?:de |del )?(\d{4}))?/);
  if (!m) return null;
  const mes = MESES.indexOf(m[1]);
  if (mes < 0) return null;
  let anio = m[2] ? Number(m[2]) : ahora.getFullYear();
  if (!m[2] && mes <= ahora.getMonth()) anio += 1;
  return `${anio}-${String(mes + 1).padStart(2, "0")}`;
}

/** "el de Thames", "lo de Santa Fe", "el departamento de Gorriti" → "Thames" */
function propiedadMencionada(oracion: string): string | null {
  const m = oracion.match(
    /\b(?:[Ee]l|[Ll]o|[Ll]a)\s+(?:depto\s+|departamento\s+|ph\s+|casa\s+)?(?:de|en|sobre)\s+((?:Av\.?\s+|Avenida\s+)?[A-ZÁÉÍÓÚÑ][\wáéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ\d][\wáéíóúñ]*)?(?:\s+\d{2,5})?)/,
  );
  if (!m) return null;
  const nombre = m[1].trim();
  // Un barrio no es una propiedad ("lo de Palermo").
  return BARRIOS.some((b) => plano(b) === plano(nombre)) ? null : nombre;
}

/** Motivo de un descarte con las palabras del agente: "pero es planta baja, y no quiere" → "Es planta baja". */
function motivo(oracion: string): string {
  const pero = oracion.match(/\bpero\s+(.+?)(?:,?\s+y\s+no\s+(?:quiere|le gusta).*)?$/i);
  if (pero) return capitalizar(pero[1].replace(/[.,;]+$/, ""));
  const por = oracion.match(/\bpor\s+(.+)$/i);
  if (por) return capitalizar(`por ${por[1]}`.replace(/[.,;]+$/, ""));
  return capitalizar(oracion.replace(/[.,;]+$/, ""));
}

export function extraerConReglas(texto: string, ahora: Date = new Date()): NotaExtraida {
  const nota: NotaExtraida = structuredClone(NOTA_VACIA);
  const t = plano(texto);

  nota.cliente.nombre = nombreDelCliente(texto);
  nota.cliente.telefono = telefono(texto);

  const alquiler = /\balquil/.test(t);
  if (alquiler) nota.operacion = "rent";
  else if (/\b(compra|comprar|comprando|busca|buscan|buscando)\b/.test(t)) nota.operacion = "buy";

  if (/\bph\b/.test(t)) nota.tipo = "ph";
  else if (/\bcasa\b/.test(t)) nota.tipo = "house";
  else if (/\bterreno\b/.test(t)) nota.tipo = "land";
  else if (/\blocal\b/.test(t)) nota.tipo = "commercial";
  else if (/\b(depto|departamento|monoambiente)\b/.test(t)) nota.tipo = "apartment";

  const rango = t.match(/\b(?:de\s+)?(\d|un|dos|tres|cuatro|cinco|seis)\s+(?:a|o)\s+(\d|dos|tres|cuatro|cinco|seis)\s+amb/);
  const ambientes = t.match(/\b(\d|un|dos|tres|cuatro|cinco|seis)\s+amb(?:iente)?s?\b/);
  if (/monoambiente/.test(t)) {
    nota.ambientes_min = nota.ambientes_max = 1;
  } else if (rango) {
    nota.ambientes_min = num(rango[1]);
    nota.ambientes_max = num(rango[2]);
  } else if (ambientes) {
    const { minimo, ideal } = cantidades(t, "amb(?:iente)?s?");
    if (ideal) {
      nota.ambientes_min = minimo;
      nota.ambientes_max = minimo && ideal;
      nota.ambientes_ideal = ideal;
    } else {
      nota.ambientes_min = nota.ambientes_max = minimo ?? num(ambientes[1]);
    }
  }
  if ((nota.ambientes_min || nota.ambientes_ideal) && !nota.tipo) nota.tipo = "apartment";

  const dormitorios = cantidades(t, "dormitorios?|cuartos?|habitaciones|habitacion");
  nota.dormitorios = dormitorios.minimo;
  nota.dormitorios_ideal = dormitorios.ideal;

  for (const [sub, barrio] of Object.entries(SUBZONAS)) {
    const p = plano(sub);
    // "Chico" solo cuenta como "Palermo Chico".
    const re = sub === "Chico" ? /palermo chico|\bchico\b(?=[^.]*palermo)|palermo[^.]*\bchico\b/ : new RegExp(`\\b${p}\\b`);
    if (re.test(t)) {
      agregar(nota.subzonas, sub);
      nota.barrio ??= barrio;
    }
  }
  if (!nota.barrio) {
    const enBarrio = BARRIOS.map((b) => ({ b, i: t.search(new RegExp(`\\b${plano(b)}\\b`)) }))
      .filter((x) => x.i >= 0)
      .sort((a, b) => a.i - b.i)[0];
    if (enBarrio) nota.barrio = enBarrio.b;
  }

  const tope = presupuesto(t, nota.operacion);
  if (tope) {
    nota.presupuesto_max = tope.valor;
    nota.moneda = tope.moneda;
  }

  if (/credito/.test(t) && /(pre)?aprobad/.test(t)) nota.financiacion = "preapproved_credit";
  else if (/\b(contado|cash|efectivo|sin credito)\b/.test(t)) nota.financiacion = "cash";

  nota.mudanza_antes_de = mudanza(t, ahora);

  // Oración por oración: lo que quiere, lo que no, y lo que descartó.
  const oraciones = texto.split(/(?<=[.;!?])\s+|\n+/).filter((o) => o.trim());
  let ultimaPropiedad: string | null = null;
  for (const oracion of oraciones) {
    const o = plano(oracion);
    const propiedad = propiedadMencionada(oracion);

    if (DESCARTE.test(o)) {
      const cual = propiedad ?? ultimaPropiedad;
      if (cual) {
        nota.descartes.push({ propiedad: cual, motivo: motivo(oracion) });
        // Descartó una avenida por el ruido: no quiere avenidas.
        if (/ruid/.test(o) && AVENIDAS.some((a) => plano(cual).includes(a))) agregar(nota.no_quiere, "sobre_avenida");
      }
      ultimaPropiedad = null;
      continue;
    }

    const negativa = NEGACION.test(o);
    const caracteristicas = CARACTERISTICAS_RE.filter(([, re]) => re.test(o)).map(([clave]) => clave);

    if (negativa && ultimaPropiedad && !propiedad) {
      // "Recién vi el de Thames. Le gustó la zona pero es planta baja, y no quiere."
      nota.descartes.push({ propiedad: ultimaPropiedad, motivo: motivo(oracion) });
      ultimaPropiedad = null;
    } else if (propiedad) {
      ultimaPropiedad = propiedad;
    }

    if (negativa) {
      for (const clave of caracteristicas) agregar(nota.no_quiere, clave);
      continue;
    }
    // Cada parte de la oración tiene su nivel; si no lo dice, sigue el de la anterior ("quiere balcón y cochera").
    const partes = o.split(/[,;:]\s*|\s+(?:y|pero|aunque)\s+/);
    let nivel = partes.map(nivelDe).find(Boolean) ?? null;
    for (const parte of partes) {
      nivel = nivelDe(parte) ?? nivel;
      if (!nivel) break;
      for (const [clave, re] of CARACTERISTICAS_RE) if (re.test(parte)) agregar(nota[nivel], clave);
    }
  }

  // Lo que no quiere no puede estar también en lo que quiere.
  // Y cada cosa queda en un solo nivel: el más alto.
  nota.imprescindible = nota.imprescindible.filter((c) => !nota.no_quiere.includes(c));
  nota.le_importa = nota.le_importa.filter((c) => ![...nota.no_quiere, ...nota.imprescindible].includes(c));
  nota.le_gustaria = nota.le_gustaria.filter((c) => ![...nota.no_quiere, ...nota.imprescindible, ...nota.le_importa].includes(c));
  return nota;
}
