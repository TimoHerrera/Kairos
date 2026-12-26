"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { Cargando, Pantalla, SeccionTitulo, Vacio } from "@/components/app/pantalla";
import { FotoPropiedad, direccionPropiedad } from "@/components/app/filas";
import { Eyebrow, Titulo } from "@/components/ui/bloque";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { getDataSource, type MatchWithRefs } from "@/lib/data";
import { useMatches } from "@/lib/data/hooks";
import { ambientesCorto } from "@/lib/domain/labels";
import { formatMonto, formatPorcentaje } from "@/lib/format";
import { haceCuanto } from "@/lib/format/tiempo";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/lib/session/provider";

const primerNombre = (n: string) => n.split(" ")[0];

/** La bandeja: primero los avisos sin ver, después el resto. En cada grupo, los más nuevos arriba. */
export default function Bandeja() {
  const avisos = useMatches();
  const sesion = useSession();
  const queryClient = useQueryClient();
  const lista = avisos.data ?? [];
  const sinVer = lista.filter((m) => m.status === "new");
  const vistos = lista.filter((m) => m.status !== "new");

  async function marcarVistas() {
    const ds = getDataSource();
    for (const m of sinVer) await ds.matches.setStatus(m.id, "seen");
    await queryClient.invalidateQueries({ queryKey: [sesion?.agentId] });
  }

  return (
    <Pantalla>
      <header className="-mx-2 flex items-center gap-1">
        <Link href="/hoy" aria-label="Volver a Hoy" className="flex size-11 shrink-0 items-center justify-center rounded-full text-tinta hover:bg-superficie-tinte">
          <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </header>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <Eyebrow>Avisos</Eyebrow>
          <Titulo as="h1" className="mt-1">
            Bandeja
          </Titulo>
        </div>
        {sinVer.length ? (
          <Button tamano="sm" variante="terciario" className="-mr-4" icono={<Check size={20} strokeWidth={1.75} aria-hidden="true" />} onClick={marcarVistas}>
            Marcar vistas
          </Button>
        ) : null}
      </div>

      <div className="mt-2">
        {avisos.isPending ? (
          <Cargando filas={3} />
        ) : lista.length === 0 ? (
          <Vacio titulo="No hay avisos todavía">Cuando entre una propiedad que le sirva a un cliente, te aviso acá.</Vacio>
        ) : (
          <>
            {sinVer.length ? (
              <section>
                <SeccionTitulo>Sin ver · {sinVer.length}</SeccionTitulo>
                <ul className="space-y-3">
                  {sinVer.map((m) => (
                    <li key={m.id} className="overflow-hidden rounded-lg border border-linea bg-superficie">
                      <FilaAviso aviso={m} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {vistos.length ? (
              <section>
                <SeccionTitulo>{sinVer.length ? "Anteriores" : "Ya los viste todos"}</SeccionTitulo>
                <ul className="divide-y divide-linea overflow-hidden rounded-lg border border-linea bg-superficie">
                  {vistos.map((m) => (
                    <li key={m.id}>
                      <FilaAviso aviso={m} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        )}
      </div>
    </Pantalla>
  );
}

/** Un aviso: la imagen de la propiedad, a quién le sirve y en qué quedó. */
function FilaAviso({ aviso: m }: { aviso: MatchWithRefs }) {
  return (
    <Link href={`/oportunidad/${m.id}`} className="flex gap-3 p-3 hover:bg-superficie-tinte">
      <FotoPropiedad propiedad={m.property} className="h-24 w-20 rounded-md" sizes="80px" />
      <div className="min-w-0 flex-1">
        <p className="text-pie text-texto-suave">{haceCuanto(m.notified_at ?? m.created_at).replace("hace", "Hace")}</p>
        <p className="mt-0.5 text-[15px] leading-5 font-semibold text-tinta">Le sirve a {primerNombre(m.buyer.name)}</p>
        <p className="mt-0.5 truncate text-[13px] leading-[18px] text-texto">
          {ambientesCorto(m.property.property_type, m.property.rooms)} · {direccionPropiedad(m.property)}
        </p>
        <p className="text-[13px] leading-[18px] font-semibold text-tinta">{formatMonto(m.property.price, m.property.currency)}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip>{formatPorcentaje(m.score)} encaje</Chip>
          {m.status === "new" ? (
            <Chip variante="oportunidad">Nueva</Chip>
          ) : m.status === "sent" ? (
            <Chip variante="exito" icono={<Check size={14} strokeWidth={2.25} aria-hidden="true" />}>
              Enviado
            </Chip>
          ) : m.status === "dismissed" ? (
            <Chip variante="descarte">Ahora no</Chip>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
