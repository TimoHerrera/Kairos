const PARTICULAS = new Set(["y", "e", "de", "del", "la", "las", "los", "da", "di"]);

/**
 * "martina lopez" → "Martina Lopez". El dictado suele escribir los nombres en minúscula.
 * Si ya tiene alguna mayúscula se respeta como está ("Ana McDonald", "Sofía de la Torre").
 */
export function nombrePropio(nombre: string): string {
  const limpio = nombre.trim().replace(/\s+/g, " ");
  if (limpio !== limpio.toLocaleLowerCase("es")) return limpio;
  return limpio
    .split(" ")
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.replace(/(^|[-'’])(\p{L})/gu, (_, antes: string, l: string) => antes + l.toLocaleUpperCase("es"))))
    .join(" ");
}
