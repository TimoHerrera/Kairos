"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { FotoPropiedad } from "@/components/app/filas";
import type { Property } from "@/lib/data";

const TAMANO = "(max-width: 430px) 100vw, 430px";
const boton = "flex size-11 items-center justify-center rounded-full bg-superficie text-tinta disabled:opacity-50";

/** Las fotos de una propiedad: se pasan con el dedo o con las flechas. Con una sola (o ninguna), queda quieta. */
export function GaleriaPropiedad({ propiedad }: { propiedad: Property }) {
  const carril = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const total = propiedad.photos.length;
  if (total < 2) return <FotoPropiedad propiedad={propiedad} className="h-52 w-full rounded-lg" sizes={TAMANO} />;

  const ir = (i: number) => carril.current?.scrollTo({ left: i * carril.current.clientWidth, behavior: "smooth" });

  return (
    <div className="relative" role="group" aria-label={`Fotos de ${propiedad.address}`}>
      <div
        ref={carril}
        onScroll={(e) => setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-60 snap-x snap-mandatory overflow-x-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {propiedad.photos.map((foto) => (
          <FotoPropiedad key={foto} propiedad={{ ...propiedad, photos: [foto] }} className="h-full w-full snap-center" sizes={TAMANO} />
        ))}
      </div>
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
        <button type="button" onClick={() => ir(actual - 1)} disabled={actual === 0} aria-label="Foto anterior" className={boton}>
          <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <span className="rounded-full bg-superficie px-3 py-1 text-pie font-semibold text-tinta tabular-nums" aria-live="polite">
          {actual + 1} de {total}
        </span>
        <button type="button" onClick={() => ir(actual + 1)} disabled={actual === total - 1} aria-label="Foto siguiente" className={boton}>
          <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
