import type { Metadata } from "next";
import { Marco, Pantalla } from "@/components/app/pantalla";
import { RecibirAviso } from "./recibir";

export const metadata: Metadata = { title: "Recibiendo el aviso" };

/** Entrada de "Compartir" del celular (share_target del manifest). Guarda el aviso y pasa al alta. */
export default function Page() {
  return (
    <Marco>
      <Pantalla>
        <p role="status" className="flex min-h-[60dvh] items-center justify-center text-cuerpo text-texto-suave">
          Recibiendo el aviso…
        </p>
        <RecibirAviso />
      </Pantalla>
    </Marco>
  );
}
