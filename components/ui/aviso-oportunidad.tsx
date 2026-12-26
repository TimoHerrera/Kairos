import type { ReactNode } from "react";
import { Simbolo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";

/**
 * Aviso de oportunidad (manual, pág. 13 y 15).
 * Es de lo poco que flota, así que lleva la única sombra del sistema.
 * Entra deslizando 8 px con fundido, en 200 ms.
 */
export function AvisoOportunidad({
  cuando,
  titulo,
  resumen,
  acciones,
  etiqueta,
  foto,
  mostrarOrigen = true,
  animar = true,
  className,
}: {
  /** "hace 2 min" */
  cuando: string;
  /** Conclusión primero: "Esta propiedad le sirve a Martina" */
  titulo: string;
  resumen: ReactNode;
  acciones?: ReactNode;
  /** Chip opcional, por ejemplo "Nueva oportunidad" */
  etiqueta?: ReactNode;
  /** Foto de la propiedad, a todo el ancho. La etiqueta va encima (prototipo, pantalla 05). */
  foto?: ReactNode;
  mostrarOrigen?: boolean;
  animar?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "rounded-lg border border-linea bg-superficie p-4 shadow-flotante",
        animar && "animate-aviso",
        className,
      )}
    >
      <div className="flex gap-3">
        <Simbolo tamano={36} />
        <div className="min-w-0 flex-1">
        <p className="text-pie text-texto-suave">
          {mostrarOrigen ? `Kairos · ${cuando}` : cuando}
        </p>
        <h3 className="mt-0.5 text-[16px] leading-[22px] font-semibold text-tinta">{titulo}</h3>
        <p className="mt-1 text-cuerpo-s text-texto">{resumen}</p>
          {etiqueta && !foto ? <div className="mt-2">{etiqueta}</div> : null}
          {acciones && !foto ? <div className="mt-3 flex flex-wrap items-center gap-2">{acciones}</div> : null}
        </div>
      </div>
      {foto ? (
        <div className="relative mt-3 overflow-hidden rounded-md">
          {foto}
          {etiqueta ? <div className="absolute bottom-2 left-2">{etiqueta}</div> : null}
        </div>
      ) : null}
      {acciones && foto ? <div className="mt-3 flex items-center gap-2">{acciones}</div> : null}
    </article>
  );
}
