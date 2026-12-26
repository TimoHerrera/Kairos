import { useId, type ReactNode } from "react";

/**
 * Interruptor para los ajustes que se aplican al instante. Toda la fila es tocable (44 px).
 * Para aceptar algo (la política de privacidad) va la Casilla, no esto.
 */
export function Interruptor({
  checked,
  onChange,
  children,
  ayuda,
}: {
  checked: boolean;
  onChange: (valor: boolean) => void;
  children: ReactNode;
  ayuda?: string;
}) {
  const id = useId();
  return (
    <div className="relative flex min-h-11 items-center gap-4 py-1">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block cursor-pointer text-[15px] leading-5 font-semibold text-tinta after:absolute after:inset-0">
          {children}
        </label>
        {ayuda ? (
          <p id={`${id}-ayuda`} className="mt-0.5 text-[13px] leading-[18px] text-texto-suave">
            {ayuda}
          </p>
        ) : null}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        onChange={(e) => onChange(e.target.checked)}
        className={
          "relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full border border-linea-control bg-superficie-tinte transition-colors duration-150 " +
          "before:absolute before:top-1/2 before:left-1 before:size-4 before:-translate-y-1/2 before:rounded-full before:bg-linea-control before:transition-[left] before:duration-150 " +
          "checked:border-acento checked:bg-acento checked:before:left-[26px] checked:before:bg-sobre-acento"
        }
      />
    </div>
  );
}
