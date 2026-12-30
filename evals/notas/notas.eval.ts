import { AsyncLocalStorage } from "node:async_hooks";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { expect, it } from "vitest";
import { CASOS, HOY } from "./casos";
import { puntuar, resumir, type Fila } from "./puntuar";

/**
 * Corre las notas por el mismo camino que la app (`extraerNota`) y muestra cuánto acertó.
 *   npm run eval:notas          Claude real: necesita ANTHROPIC_API_KEY en .env.local. Es pago.
 *   npm run eval:notas:reglas   el lector por reglas, gratis.
 * Opciones: VUELTAS=1 (por defecto 3 con Claude), SOLO=niv- (los casos cuyo id contiene eso).
 */
const conClaude = import.meta.env.MODE !== "reglas";
const vueltas = conClaude ? Number(process.env.VUELTAS ?? 3) : 1;
const casos = CASOS.filter((c) => c.id.includes(process.env.SOLO ?? ""));
const EN_PARALELO = 6;
const TOPE_POR_CASO_MS = 150_000;

type Uso = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
type Llamada = { estado: number; modelo?: string; stop?: string; uso?: Uso };
/** USD por millón de tokens (entrada, salida, lectura de caché). Si el modelo no está, se informan solo los tokens. */
const PRECIOS: Record<string, [number, number, number]> = {
  "claude-sonnet-5-5": [2, 10, 0.1],
  "claude-sonnet-5-6": [2, 10, 0.1],
  "claude-opus-5-6": [4, 20, 0.2],
};

/** Anota modelo y tokens de cada llamada sin tocar el código de la app. */
const enCurso = new AsyncLocalStorage<Llamada[]>();
function espiarLlamadas() {
  const original = globalThis.fetch;
  globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
    const r = await original(...args);
    const cuerpo = r.ok ? await r.clone().json().catch(() => null) : null;
    enCurso.getStore()?.push({ estado: r.status, modelo: cuerpo?.model, stop: cuerpo?.stop_reason, uso: cuerpo?.usage });
    return r;
  };
}

function prepararClaude() {
  const local = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};
  // La clave del proyecto manda: una clave de otra cosa que esté en la terminal no se usa si hay .env.local.
  const clave = local.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY;
  if (!clave) throw new Error("Falta ANTHROPIC_API_KEY. Guardala en .env.local (no se sube al repo). Sin clave podés correr: npm run eval:notas:reglas");
  process.env.ANTHROPIC_API_KEY = clave;
  process.env.AI_PROVIDER = "anthropic";
  const modelo = process.env.ANTHROPIC_MODEL || local.ANTHROPIC_MODEL;
  if (modelo) process.env.ANTHROPIC_MODEL = modelo;
  console.log(`Clave tomada de ${local.ANTHROPIC_API_KEY ? ".env.local" : "la terminal"}.`);
  espiarLlamadas();
}

const pct = (n: number, de: number) => (de ? `${Math.round((100 * n) / de)}%` : "-");

it("notas", async () => {
  if (conClaude) prepararClaude();
  else process.env.AI_PROVIDER = "mock";
  // Se importan recién ahora: el modelo se lee del entorno al cargar.
  const { extraerNota } = await import("@/lib/ai/extract");
  const modelo = conClaude ? (await import("@/lib/ai/claude")).MODELO : "reglas";

  const carpeta = `evals/notas/resultados/${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}-${modelo}`;
  mkdirSync(carpeta, { recursive: true });
  const cola = Array.from({ length: vueltas }, (_, vuelta) => casos.map((caso) => ({ caso, vuelta }))).flat();
  const filas: Fila[] = [];
  const llamadas: Llamada[] = [];
  let cortar: string | null = null;

  async function correr({ caso, vuelta }: (typeof cola)[number]) {
    const propias: Llamada[] = [];
    let reloj: NodeJS.Timeout | undefined;
    const r = await Promise.race([
      enCurso.run(propias, () => extraerNota({ transcripcion: caso.nota, fichaActual: caso.ficha ?? null }, HOY)),
      new Promise<{ ok: false; error: string }>((ok) => (reloj = setTimeout(() => ok({ ok: false, error: "Tardó demasiado." }), TOPE_POR_CASO_MS))),
    ]).finally(() => clearTimeout(reloj));
    llamadas.push(...propias);
    const otro = propias.find((l) => l.modelo && !l.modelo.startsWith(modelo))?.modelo;
    let fila: Fila;
    if (!r.ok) fila = { caso, vuelta, error: r.error };
    else if (r.proveedor !== (conClaude ? "anthropic" : "mock")) fila = { caso, vuelta, error: `Respondió ${r.proveedor}.` };
    else if (otro) fila = { caso, vuelta, error: `Respondió otro modelo: ${otro}.` };
    else fila = { caso, vuelta, puntaje: puntuar(caso, r.nota) };
    filas.push(fila);
    appendFileSync(`${carpeta}/filas.jsonl`, JSON.stringify({ id: caso.id, vuelta, nota: caso.nota, obtenido: r.ok ? r.nota : null, puntaje: fila.puntaje, error: fila.error, llamadas: propias }) + "\n");
    // Clave mala o pedido rechazado: no tiene sentido seguir pagando ni insistiendo.
    if (propias.some((l) => [400, 401, 403, 404].includes(l.estado))) cortar = fila.error ?? "La API rechazó el pedido.";
  }

  await correr(cola.shift()!);
  await Promise.all(
    Array.from({ length: EN_PARALELO }, async () => {
      for (let t = cola.shift(); t && !cortar; t = cola.shift()) await correr(t);
    }),
  );

  const total = resumir(filas);
  const linea = (nombre: string, f: Fila[]) => {
    const r = resumir(f);
    return `| ${nombre} | ${r.bien} de ${r.respondidas} (${pct(r.bien, r.respondidas)}) | ${r.mustDeMas} | ${r.inventado} | ${r.falta} | ${r.distinto} | ${r.sinRespuesta} |`;
  };
  const suma = (k: keyof Uso) => llamadas.reduce((s, l) => s + (l.uso?.[k] ?? 0), 0);
  const [entrada, salida, leidos, escritos] = [suma("input_tokens"), suma("output_tokens"), suma("cache_read_input_tokens"), suma("cache_creation_input_tokens")];
  const precio = PRECIOS[modelo];
  const costo = precio && (entrada * precio[0] + salida * precio[1] + leidos * precio[2] + escritos * precio[0] * 1.25) / 1e6;
  const fallidas = casos.flatMap((c) => {
    const suyas = filas.filter((f) => f.caso === c);
    const mal = suyas.filter((f) => !f.puntaje?.bien);
    if (!mal.length) return [];
    const detalle = new Set(mal.flatMap((f) => f.puntaje?.fallas.map((x) => `  - ${x.campo}, ${x.clase}: esperaba ${JSON.stringify(x.esperado)}, vino ${JSON.stringify(x.obtenido)}`) ?? [`  - sin respuesta: ${f.error}`]));
    return [`- **${c.id}** (${mal.length} de ${suyas.length} mal): "${c.nota}"\n${[...detalle].join("\n")}`];
  });
  const informe = [
    `# Lectura de notas: ${modelo}`,
    `${casos.length} notas, ${vueltas} ${vueltas === 1 ? "vuelta" : "vueltas"}.${cortar ? ` CORTADO antes de terminar: ${cortar}` : ""}`,
    "",
    "| Tema | Ficha entera bien | Con must de más | Con algo inventado | Con algo que falta | Con algo distinto | Sin respuesta |",
    "|---|---|---|---|---|---|---|",
    ...[...new Set(casos.map((c) => c.tema))].map((t) => linea(t, filas.filter((f) => f.caso.tema === t))),
    linea("**Total**", filas),
    "",
    `Con ${casos.length} notas, una diferencia de menos de ${Math.round(100 / Math.sqrt(casos.length))} puntos entre dos corridas puede ser casualidad.`,
    conClaude ? `Tokens: ${entrada} de entrada, ${leidos} leídos de caché, ${escritos} escritos en caché, ${salida} de salida, en ${llamadas.length} llamadas.${costo === undefined ? "" : ` Costo estimado: USD ${costo.toFixed(2)}.`}` : "Sin costo.",
    "",
    "## Lo que no salió como esperábamos",
    ...(fallidas.length ? fallidas : ["Nada."]),
    "",
  ].join("\n");
  writeFileSync(`${carpeta}/informe.md`, informe);
  console.log(`\n${informe}\nGuardado en ${carpeta}`);

  // Que se equivoque no rompe el comando: es una medición. Que no haya podido medir, sí.
  expect(cortar).toBeNull();
  expect(total.respondidas).toBeGreaterThan(0);
});
