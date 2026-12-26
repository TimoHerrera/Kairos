"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

/** Una foto que, si el link no carga, muestra el respaldo en vez de una imagen rota. */
export function FotoSegura({ src, alt, sizes, respaldo }: { src: string; alt: string; sizes: string; respaldo: ReactNode }) {
  const [rota, setRota] = useState<string | null>(null);
  if (rota === src) return <>{respaldo}</>;
  return <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" unoptimized onError={() => setRota(src)} />;
}
