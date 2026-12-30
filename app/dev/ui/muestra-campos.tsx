"use client";

import { useState } from "react";
import { Campo } from "@/components/ui/campo";
import { ChipOpciones } from "@/components/ui/chip";
import { Interruptor } from "@/components/ui/interruptor";

export function MuestraCampos() {
  const [activo, setActivo] = useState(true);
  return (
    <div className="grid max-w-[390px] gap-4">
      <Campo etiqueta="Email" type="email" placeholder="vos@inmobiliaria.com" ayuda="Con tu email alcanza." />
      <Campo etiqueta="Presupuesto" defaultValue="USD 180.000" />
      <Campo etiqueta="Email del cliente" defaultValue="martina.gomez" error="Ese email no parece válido." />
      <Interruptor checked={activo} onChange={setActivo} ayuda="Para ajustes que se aplican al instante.">
        No molestar de noche
      </Interruptor>
      <div>
        <ChipOpciones variante="exito" accion="cambiar cuánto le importa" onClick={() => {}}>
          Balcón
        </ChipOpciones>
      </div>
    </div>
  );
}
