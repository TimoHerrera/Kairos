import { portalDeUrl } from "./propiedad";

/**
 * Un aviso que llega desde "Compartir" del celular (share_target del manifest).
 * Los portales suelen mandar el título y el link, no el texto completo. No se entra al link.
 */
export type AvisoCompartido = { texto: string; url: string | null };

const LINK = /https?:\/\/[^\s<>"']+/i;

/** Sin los parámetros de seguimiento en los portales conocidos: el mismo aviso queda siempre con el mismo link. */
function limpiarLink(crudo: string): string | null {
  try {
    const u = new URL(crudo.trim().replace(/[.,;:)\]]+$/, ""));
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (portalDeUrl(u.toString()) !== "other") {
      u.search = "";
      u.hash = "";
    }
    return u.toString();
  } catch {
    return null;
  }
}

/** Junta lo que manda el celular. Android suele poner el link dentro del texto, no en `url`. */
export function leerCompartido(p: { title?: string | null; text?: string | null; url?: string | null }): AvisoCompartido | null {
  const titulo = p.title?.trim() ?? "";
  const cuerpo = p.text?.trim() ?? "";
  const enTexto = cuerpo.match(LINK)?.[0] ?? titulo.match(LINK)?.[0];
  const url = (p.url && limpiarLink(p.url)) || (enTexto ? limpiarLink(enTexto) : null);

  const sinLink = (t: string) => t.replace(new RegExp(LINK, "gi"), "").replace(/[ \t]+/g, " ").trim();
  const a = sinLink(titulo);
  const b = sinLink(cuerpo);
  const texto = (b.includes(a) ? b : a.includes(b) ? a : `${a}\n${b}`).slice(0, 12000);
  return texto || url ? { texto, url } : null;
}

/** Las palabras que trae el propio link: ".../departamento-en-venta-palermo-3-ambientes-51234567.html" → "departamento en venta palermo 3 ambientes". */
export function palabrasDelLink(url: string | null): string {
  if (!url) return "";
  try {
    const tramo = decodeURIComponent(new URL(url).pathname).split("/").filter(Boolean).pop() ?? "";
    return tramo
      .replace(/\.html?$/i, "")
      .replace(/_JM$/i, "")
      .replace(/^MLA-?\d+/i, "")
      .split(/[-_\s]+/)
      .filter((w) => w && !/^\d{6,}$/.test(w))
      .join(" ");
  } catch {
    return "";
  }
}

// --- Aviso pendiente: espera si primero hay que entrar o pasar por la bienvenida ---

const CLAVE = "kairos:aviso-compartido";
const VENCE_MS = 60 * 60 * 1000;

export function guardarCompartido(aviso: AvisoCompartido): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ...aviso, en: Date.now() }));
  } catch {
    // Sin almacenamiento (modo privado), el agente lo pega a mano.
  }
}

export function compartidoPendiente(): AvisoCompartido | null {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as (AvisoCompartido & { en: number }) | null;
    if (!crudo || typeof crudo.texto !== "string" || !(Date.now() - crudo.en < VENCE_MS)) return null;
    return { texto: crudo.texto, url: crudo.url };
  } catch {
    return null;
  }
}

export function olvidarCompartido(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}

/** A dónde ir después de entrar: al aviso que quedó esperando o a Hoy. */
export const destinoAlEntrar = () => (compartidoPendiente() ? "/propiedades/nueva" : "/hoy");
