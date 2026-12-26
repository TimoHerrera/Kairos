import { normalizarTelefono } from "./telefono";

/**
 * Teléfonos y emails dentro de un texto libre (una nota dictada, un aviso pegado).
 * Sirve para dos cosas: guardarlos en la ficha sin pasar por la IA, y sacarlos
 * del texto antes de mandárselo. Ante la duda se oculta, salvo que sea un precio o una fecha.
 */

export const TELEFONO_OCULTO = "[teléfono]";
export const EMAIL_OCULTO = "[email]";

const EMAIL = /[\p{L}\d_.+-]+@[\p{L}\d_-]+(?:\.[\p{L}\d_-]+)+/gu;
/** Como lo escribe el dictado: "martina punto gomez arroba gmail punto com". */
const EMAIL_DICTADO = /(?:[\p{L}\d_-]+\s+punto\s+)*[\p{L}\d_.+-]+\s+arroba\s+[\p{L}\d_-]+(?:(?:\.|\s+punto\s+)[\p{L}\d_-]+)*/giu;

/** Grupos de dígitos separados por espacios, guiones, paréntesis o un punto pegado al número. */
const NUMEROS = /\+?\(?\d+(?:(?:\.|[\s()-]{1,3})\d+)*/g;

const UNIDADES =
  "cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|diecis[eé]is|diecisiete|dieciocho|diecinueve|" +
  "veinte|veinti\\p{L}+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa";
/** Un número dictado en palabras: seis o más seguidas. Un precio corta antes, en "mil". */
const NUMEROS_EN_PALABRAS = new RegExp(`(?<!\\p{L})(?:${UNIDADES})(?:[\\s,]+(?:y\\s+)?(?:${UNIDADES})(?!\\p{L})){5,}`, "giu");

function pareceTelefono(texto: string): boolean {
  const digitos = texto.replace(/\D/g, "").length;
  if (digitos < 8) return false;
  // Precios: "150.000.000" o "180.000 200.000".
  if (texto.trim().split(/\s+/).every((t) => /^\d{1,3}(\.\d{3})+$/.test(t))) return false;
  // Fechas y años: "2027-03-01", "01-03-2027", "2026 2027".
  if (/^\s*((19|20)\d\d[-\s]\d{1,2}[-\s]\d{1,2}|\d{1,2}[-\s]\d{1,2}[-\s](19|20)\d\d|(19|20)\d\d[-\s](19|20)\d\d)\s*$/.test(texto)) return false;
  return true;
}

/** El texto sin teléfonos ni emails. Es lo único que se le manda a la IA. */
export function ocultarContacto(texto: string): string {
  return texto
    .replace(EMAIL, EMAIL_OCULTO)
    .replace(EMAIL_DICTADO, EMAIL_OCULTO)
    .replace(NUMEROS, (n) => (pareceTelefono(n) ? TELEFONO_OCULTO : n))
    .replace(NUMEROS_EN_PALABRAS, TELEFONO_OCULTO);
}

/** El primer celular argentino y el primer email que aparecen en el texto. */
export function leerContacto(texto: string): { telefono: string | null; email: string | null } {
  const escrito = texto.match(EMAIL)?.[0];
  const dictado = texto.match(EMAIL_DICTADO)?.[0]?.replace(/\s*\barroba\b\s*/i, "@").replace(/\s*\bpunto\b\s*/gi, ".").replace(/\s+/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let telefono: string | null = null;
  for (const n of texto.replace(EMAIL, " ").match(NUMEROS) ?? []) {
    if (pareceTelefono(n)) telefono ??= normalizarTelefono(n);
  }
  return { telefono, email: (escrito ?? dictado)?.toLowerCase() ?? null };
}
