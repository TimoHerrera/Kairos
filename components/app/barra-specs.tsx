import { BedDouble, Building2, Fence, Layers, Ruler } from "lucide-react";
import type { Property } from "@/lib/data";
import { ambientesCorto, pisoTexto } from "@/lib/domain/labels";
import { formatNumero } from "@/lib/format";

/** Los datos clave de la propiedad en una sola tarjeta de columnas (prototipo, pantalla 06). */
export function BarraSpecs({ propiedad: p }: { propiedad: Property }) {
  const piso = pisoTexto(p.floor);
  const datos = [
    { Icono: Building2, texto: ambientesCorto(p.property_type, p.rooms) },
    p.covered_m2 ? { Icono: Ruler, texto: `${formatNumero(p.covered_m2)} m²` } : null,
    piso ? { Icono: Layers, texto: piso } : null,
    p.balcony ? { Icono: Fence, texto: "Balcón" } : p.bedrooms ? { Icono: BedDouble, texto: `${p.bedrooms} dorm.` } : null,
  ].filter((d) => d !== null);
  return (
    <ul className="mt-4 flex divide-x divide-linea rounded-lg border border-linea bg-superficie py-3">
      {datos.map(({ Icono, texto }) => (
        <li key={texto} className="flex flex-1 flex-col items-center gap-1.5 px-1 text-center text-[13px] leading-4 font-semibold text-tinta">
          <Icono size={20} strokeWidth={1.75} aria-hidden="true" className="text-acento" />
          {texto}
        </li>
      ))}
    </ul>
  );
}
