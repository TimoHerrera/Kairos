"use client";

import { Bell, Check, Clock, Mic } from "lucide-react";
import Link from "next/link";
import { FilaCliente, FotoPropiedad, direccionPropiedad } from "@/components/app/filas";
import { Cargando, Pantalla, SeccionTitulo, Vacio } from "@/components/app/pantalla";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { AvisoOportunidad } from "@/components/ui/aviso-oportunidad";
import { Acento, Eyebrow, Titulo } from "@/components/ui/bloque";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { useAgent, useBuyers, useMatches, useSetMatchStatus } from "@/lib/data/hooks";
import { ambientesCorto } from "@/lib/domain/labels";
import { formatMonto, formatPorcentaje } from "@/lib/format";
import { DIAS_PARA_REACTIVAR, diasDesde, fechaLarga, haceCuanto, saludo } from "@/lib/format/tiempo";

const primerNombre = (nombre: string) => nombre.split(" ")[0];

export default function Hoy() {
  const agente = useAgent();
  const oportunidades = useMatches(["new", "seen", "sent"]);
  const clientes = useBuyers();
  const cambiarEstado = useSetMatchStatus();

  const lista = oportunidades.data ?? [];
  const nueva = lista.find((m) => m.status === "new");
  // Las que todavía no se mandaron: lo que queda por hacer hoy.
  const pendientes = lista.filter((m) => m.status !== "sent").length;
  // La del aviso no se repite abajo, y las ya enviadas van al final.
  const resto = lista
    .filter((m) => m.id !== nueva?.id)
    .sort((a, b) => Number(a.status === "sent") - Number(b.status === "sent"));
  const sinVer = lista.filter((m) => m.status === "new").length;
  const paraReactivar = (clientes.data ?? []).filter(
    (c) => c.status === "active" && c.last_contact_at && diasDesde(c.last_contact_at) > DIAS_PARA_REACTIVAR,
  );
  const cargando = oportunidades.isPending || clientes.isPending;

  return (
    <Pantalla
      accion={
        <ButtonLink href="/nota" ancho="completo" icono={<Mic size={20} strokeWidth={1.75} aria-hidden="true" />}>
          Grabar audio
        </ButtonLink>
      }
    >
      <header className="flex items-center justify-between">
        <Logo ancho={96} />
        <div className="flex items-center gap-1">
          <Link
            href="/bandeja"
            aria-label={sinVer ? `Bandeja: ${sinVer} ${sinVer === 1 ? "aviso sin ver" : "avisos sin ver"}` : "Bandeja de avisos"}
            className="relative flex size-11 items-center justify-center rounded-full text-texto hover:bg-superficie-tinte"
          >
            <Bell size={24} strokeWidth={1.75} aria-hidden="true" />
            {sinVer ? (
              <span className="absolute top-1.5 right-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-acento px-1 text-[11px] leading-[18px] font-semibold text-sobre-acento" aria-hidden="true">
                {sinVer}
              </span>
            ) : null}
          </Link>
          <Link href="/perfil" aria-label="Tu perfil" className="rounded-full p-0.5">
            <Avatar nombre={agente.data?.name ?? ""} />
          </Link>
        </div>
      </header>

      <div className="mt-5">
        <Eyebrow>Tu cartera · hoy</Eyebrow>
        <Titulo as="h1" className="mt-1">
          {/* La hora se lee recién en el navegador, con los datos ya cargados. */}
          {agente.data ? (
            <>
              {saludo()}, <Acento>{primerNombre(agente.data.name)}</Acento>
            </>
          ) : (
            <>
              Tu <Acento>cartera</Acento>
            </>
          )}
        </Titulo>
        <p className="mt-1 text-cuerpo-s text-texto-suave">
          {agente.data && !cargando
            ? `${
                pendientes === 0
                  ? "Tu cartera está al día"
                  : pendientes === 1
                    ? "1 oportunidad nueva"
                    : `${pendientes} oportunidades nuevas`
              } · ${fechaLarga()}`
            : "\u00a0"}
        </p>
      </div>

      {cargando ? (
        <div className="mt-5">
          <Cargando />
        </div>
      ) : (
        <>
          {nueva ? (
            <AvisoOportunidad
              className="mt-5"
              cuando={haceCuanto(nueva.created_at)}
              titulo={`Esta propiedad le sirve a ${primerNombre(nueva.buyer.name)}`}
              resumen={`${ambientesCorto(nueva.property.property_type, nueva.property.rooms)} en ${direccionPropiedad(
                nueva.property,
              )} · ${formatMonto(nueva.property.price, nueva.property.currency)} · ${formatPorcentaje(
                nueva.score,
              )} de encaje`}
              foto={<FotoPropiedad propiedad={nueva.property} className="h-36 w-full" sizes="(max-width: 430px) 100vw, 430px" />}
              etiqueta={<Chip variante="oportunidad">Nueva oportunidad</Chip>}
              acciones={
                <>
                  <ButtonLink href={`/oportunidad/${nueva.id}`} tamano="sm" className="flex-1">
                    Avisar a {primerNombre(nueva.buyer.name)}
                  </ButtonLink>
                  <Button tamano="sm" variante="terciario" onClick={() => cambiarEstado.mutate({ id: nueva.id, status: "dismissed" })}>
                    Ahora no
                  </Button>
                </>
              }
            />
          ) : null}

          {lista.length === 0 ? (
            <div className="mt-5">
              <Vacio titulo="Todavía no hay oportunidades">Contale a Kairos de tu primer cliente.</Vacio>
            </div>
          ) : resto.length > 0 ? (
            <>
              <SeccionTitulo>{nueva ? "Más oportunidades" : "Oportunidades"}</SeccionTitulo>
              <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                {resto.map((m) => (
                  <li key={m.id} className={resto.length === 1 ? "w-full" : "w-60 shrink-0 snap-start"}>
                    <Link
                      href={`/oportunidad/${m.id}`}
                      className="block h-full overflow-hidden rounded-lg border border-linea bg-superficie hover:bg-superficie-tinte"
                    >
                      <FotoPropiedad propiedad={m.property} className="h-28 w-full" sizes="240px" />
                      <div className="p-3">
                        <p className="flex items-center gap-2 text-[15px] leading-5 font-semibold text-tinta">
                          <Avatar nombre={m.buyer.name} tamano="sm" />
                          <span className="truncate">{m.buyer.name}</span>
                        </p>
                        <p className="mt-2 truncate text-[13px] leading-[18px] text-texto">{direccionPropiedad(m.property)}</p>
                        <p className="text-[13px] leading-[18px] font-semibold text-tinta">
                          {formatMonto(m.property.price, m.property.currency)}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Chip>{formatPorcentaje(m.score)} encaje</Chip>
                          {m.status === "sent" ? (
                            <Chip variante="exito" icono={<Check size={14} strokeWidth={2.25} aria-hidden="true" />}>
                              Enviado
                            </Chip>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {paraReactivar.length > 0 ? (
            <>
              <SeccionTitulo>
                <span className="inline-flex items-center gap-2">
                  <Clock size={20} strokeWidth={1.75} aria-hidden="true" className="text-alerta" />
                  Para reactivar
                </span>
              </SeccionTitulo>
              <Card className="divide-y divide-linea py-0">
                {paraReactivar.map((c) => (
                  <FilaCliente
                    key={c.id}
                    className="py-3.5"
                    nombre={c.name}
                    detalle={`${haceCuanto(c.last_contact_at!).replace("hace", "Hace")} sin hablar${
                      c.summary ? ` · ${c.summary[0].toLowerCase()}${c.summary.slice(1)}` : ""
                    }`}
                    derecha={
                      c.phone ? (
                        <ButtonLink
                          href={`https://wa.me/${c.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          variante="secundario"
                          tamano="sm"
                          aria-label={`Escribirle a ${c.name} por WhatsApp`}
                        >
                          Escribirle
                        </ButtonLink>
                      ) : null
                    }
                  />
                ))}
              </Card>
            </>
          ) : null}
        </>
      )}
    </Pantalla>
  );
}
