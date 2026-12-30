import type { BuyerCriteria } from "@/lib/data/types";

/** Las cuatro listas de la ficha, de lo que más pesa a lo que no quiere. */
export const NIVELES = ["must_haves", "should_haves", "nice_to_haves", "deal_breakers"] as const;
export type Nivel = (typeof NIVELES)[number];

/**
 * Pasa una característica a otro nivel y devuelve solo las listas que cambian.
 * La saca de todas las demás: cada una está en un solo nivel.
 */
export function moverCaracteristica(
  ficha: Pick<BuyerCriteria, Nivel>,
  clave: string,
  destino: Nivel,
): Partial<Pick<BuyerCriteria, Nivel>> {
  const cambios: Partial<Pick<BuyerCriteria, Nivel>> = {};
  for (const nivel of NIVELES) {
    const esta = ficha[nivel].includes(clave);
    if (nivel === destino && !esta) cambios[nivel] = [...ficha[nivel], clave];
    if (nivel !== destino && esta) cambios[nivel] = ficha[nivel].filter((c) => c !== clave);
  }
  return cambios;
}
