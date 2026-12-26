import type { Property } from "@/lib/data";

/** Un número estable por dirección: cada propiedad sin foto tiene siempre la misma ilustración. */
function semilla(texto: string): number {
  let h = 7;
  for (const c of texto) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Ilustración para las propiedades sin foto: un edificio, una casa o un PH con los colores
 * de marca, que siguen al tema. Es a propósito un dibujo plano, para que no se confunda con una foto real.
 */
export function IlustracionPropiedad({ propiedad: p }: { propiedad: Pick<Property, "address" | "property_type"> }) {
  const n = semilla(p.address);
  const encendida = (i: number) => (n >> (i % 24)) % 3 === 0;
  return (
    <svg viewBox="24 0 112 120" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Sin foto" className="block h-full w-full overflow-visible">
      <circle cx={n % 2 ? 124 : 36} cy="24" r="11" fill="var(--chip)" />
      {/* La cuadra, atrás. Sigue a los costados para que en un cuadro ancho no se corte. */}
      <path d="M-120 120V66h26v18h24V56h22v22h26V74h44V62h20v58ZM118 120V58h18v14h30V50h22v30h26V64h24v18h40v38Z" fill="var(--chip)" />
      {p.property_type === "house" ? <Casa /> : p.property_type === "ph" ? <Ph /> : <Edificio encendida={encendida} pisos={4 + (n % 2)} />}
      <rect x="-160" y="112" width="480" height="8" fill="var(--lavanda)" opacity=".45" />
      <circle cx="44" cy="105" r="8" fill="var(--lavanda)" />
      <circle cx="117" cy="107" r="6" fill="var(--lavanda)" />
    </svg>
  );
}

function Edificio({ encendida, pisos }: { encendida: (i: number) => boolean; pisos: number }) {
  const alto = pisos * 15 + 18;
  const y0 = 112 - alto;
  return (
    <g>
      <rect x="54" y={y0} width="52" height={alto} rx="3" fill="var(--violeta)" />
      {Array.from({ length: pisos * 3 }, (_, i) => (
        <rect
          key={i}
          x={60 + (i % 3) * 15}
          y={y0 + 7 + Math.floor(i / 3) * 15}
          width="10"
          height="9"
          rx="1.5"
          fill={encendida(i) ? "var(--lila)" : "var(--lavanda)"}
          opacity={encendida(i) ? 1 : 0.6}
        />
      ))}
      <rect x="74" y="99" width="12" height="13" rx="1.5" fill="var(--noche)" />
    </g>
  );
}

function Casa() {
  return (
    <g>
      <path d="M46 72 80 44l34 28Z" fill="var(--noche)" stroke="var(--lavanda)" strokeWidth="1" strokeLinejoin="round" />
      <rect x="52" y="72" width="56" height="40" fill="var(--violeta)" />
      <rect x="60" y="80" width="14" height="13" rx="1.5" fill="var(--lila)" />
      <rect x="86" y="86" width="13" height="26" rx="1.5" fill="var(--noche)" />
    </g>
  );
}

function Ph() {
  return (
    <g>
      <rect x="48" y="78" width="64" height="34" rx="2" fill="var(--violeta)" />
      <rect x="66" y="54" width="46" height="24" rx="2" fill="var(--violeta)" />
      <path d="M48 78h64" stroke="var(--noche)" strokeWidth="2" />
      {/* La baranda de la terraza */}
      <path d="M49 68h17M50 68v10M56 68v10M62 68v10" stroke="var(--lavanda)" strokeWidth="2" />
      <rect x="74" y="60" width="12" height="11" rx="1.5" fill="var(--lila)" />
      <rect x="92" y="60" width="12" height="11" rx="1.5" fill="var(--lavanda)" />
      <rect x="56" y="87" width="16" height="12" rx="1.5" fill="var(--lavanda)" />
      <rect x="84" y="87" width="13" height="25" rx="1.5" fill="var(--noche)" />
    </g>
  );
}
