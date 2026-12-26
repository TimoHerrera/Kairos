"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, ChevronRight, Download, LogOut, MapPin, Phone, RotateCcw, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { AjustesAvisos } from "@/components/app/ajustes-avisos";
import { Pantalla, SeccionTitulo } from "@/components/app/pantalla";
import { Avatar } from "@/components/ui/avatar";
import { Eyebrow, Titulo } from "@/components/ui/bloque";
import { Button } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { Card } from "@/components/ui/card";
import { Hoja, HojaAcciones } from "@/components/ui/hoja";
import { Interruptor } from "@/components/ui/interruptor";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { Toast } from "@/components/ui/toast";
import { getDataSource } from "@/lib/data";
import { useAgent, useBuyers, useMatches, useUpdateSettings } from "@/lib/data/hooks";
import { formatTelefono } from "@/lib/format/telefono";
import { recalcularYAvisar } from "@/lib/push/avisar";

const MODO_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

function Dato({ icono, etiqueta, valor }: { icono: ReactNode; etiqueta: string; valor: string | null | undefined }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-superficie-tinte text-acento">{icono}</span>
      <div className="min-w-0">
        <dt className="text-[13px] leading-[18px] font-medium text-texto-suave">{etiqueta}</dt>
        <dd className="text-[15px] leading-[21px] font-medium text-tinta">{valor || "Sin cargar"}</dd>
      </div>
    </div>
  );
}

/** Una cifra de la cartera, que lleva a su lista. */
function Cifra({ href, valor, children }: { href: string; valor: number | undefined; children: ReactNode }) {
  return (
    <Link href={href} className="flex flex-1 flex-col items-center px-1 py-3 text-center hover:bg-superficie-tinte">
      <span className="text-titulo-m text-tinta">{valor ?? "–"}</span>
      <span className="text-[13px] leading-[18px] text-texto-suave">{children}</span>
    </Link>
  );
}

const ENLACE_NOCHE =
  "inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-cuerpo-s font-semibold text-sobre-destacado hover:bg-papel/10 focus-visible:outline-lima";
const FILA = "flex min-h-14 w-full items-center gap-3 px-4 text-left text-[15px] leading-5 font-semibold hover:bg-superficie-tinte";

export default function Perfil() {
  const agente = useAgent();
  const clientes = useBuyers();
  const oportunidades = useMatches(["new", "seen", "sent"]);
  const actualizar = useUpdateSettings();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [restablecido, setRestablecido] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const cerrarToast = useCallback(() => setToast(null), []);
  const [borrando, setBorrando] = useState(false);

  const a = agente.data;
  const enviadas = oportunidades.data?.filter((m) => m.status === "sent").length;
  const porMandar = oportunidades.data?.filter((m) => m.status !== "sent").length;

  async function restablecer() {
    await getDataSource().demo.reset();
    await queryClient.invalidateQueries();
    setConfirmando(false);
    setRestablecido(true);
  }

  /** Hace entrar una propiedad de demo y dispara la alerta en vivo, como en la presentación. */
  async function simular() {
    setSimulando(true);
    const ds = getDataSource();
    const propiedad = await ds.demo.simulateProperty();
    if (!propiedad) {
      setToast("Ya entraron todas las propiedades de demo. Restablecé los datos para empezar de nuevo.");
      setSimulando(false);
      return;
    }
    const { nuevas } = await recalcularYAvisar(ds, { propiedadIds: [propiedad.id] });
    await queryClient.invalidateQueries();
    setSimulando(false);
    if (nuevas.length) router.push("/hoy");
    else setToast(`Entró ${propiedad.address}, pero no encaja con ningún cliente activo.`);
  }

  function exportar() {
    void getDataSource()
      .agent.exportAll()
      .then((datos) => {
        const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `kairos-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        setToast("Listo: se descargó un archivo con tus datos.");
      });
  }

  async function cerrarSesion() {
    // La caché se limpia sola cuando cambia la sesión (SessionProvider).
    await getDataSource().auth.signOut();
  }

  return (
    <Pantalla>
      <Eyebrow>Perfil</Eyebrow>
      <div className="mt-2 flex items-center gap-3">
        <Avatar nombre={a?.name ?? ""} tamano="lg" />
        <div className="min-w-0">
          <Titulo as="h1" tamano="s" className="truncate">
            {a?.name ?? " "}
          </Titulo>
          <p className="truncate text-cuerpo-s text-texto-suave">{a?.email}</p>
        </div>
      </div>

      <div className="mt-4 flex divide-x divide-linea overflow-hidden rounded-lg border border-linea bg-superficie">
        <Cifra href="/clientes" valor={clientes.data?.length}>
          {clientes.data?.length === 1 ? "cliente" : "clientes"}
        </Cifra>
        <Cifra href="/hoy" valor={porMandar}>
          por mandar
        </Cifra>
        <Cifra href="/bandeja" valor={enviadas}>
          {enviadas === 1 ? "enviada" : "enviadas"}
        </Cifra>
      </div>

      {/* La demo va arriba: es lo primero que se muestra en una presentación. */}
      {MODO_DEMO ? (
        <Card destacada className="mt-3">
          <p className="text-eyebrow text-lavanda">Demo</p>
          <h2 className="mt-1 text-titulo-s text-sobre-destacado">Mirá cómo llega un aviso</h2>
          <p className="mt-1 text-cuerpo-s">Entra una propiedad de ejemplo que le sirve a un cliente y Kairos te avisa.</p>
          <Button
            className="mt-4"
            variante="sobreNoche"
            ancho="completo"
            icono={<Sparkles size={20} strokeWidth={1.75} aria-hidden="true" />}
            onClick={simular}
            disabled={simulando}
          >
            {simulando ? "Entrando…" : "Simular propiedad nueva"}
          </Button>
          {confirmando ? (
            <div className="mt-3">
              <p className="text-cuerpo-s">Vuelven los clientes y propiedades de ejemplo. Lo que hayas cambiado en esta cuenta se pierde.</p>
              <div className="mt-2 flex gap-2">
                <Button tamano="sm" variante="secundario" onClick={restablecer}>
                  Sí, restablecer
                </Button>
                <button type="button" className={ENLACE_NOCHE} onClick={() => setConfirmando(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-1 flex justify-center">
              <button
                type="button"
                className={ENLACE_NOCHE}
                onClick={() => {
                  setRestablecido(false);
                  setConfirmando(true);
                }}
              >
                {restablecido ? <Check size={18} strokeWidth={2} aria-hidden="true" /> : <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />}
                {restablecido ? "Datos restablecidos" : "Restablecer datos de demo"}
              </button>
            </div>
          )}
          <p role="status" className="sr-only">
            {restablecido ? "Datos restablecidos" : ""}
          </p>
        </Card>
      ) : null}

      <SeccionTitulo>Tus datos</SeccionTitulo>
      <Card className="py-1">
        <dl className="divide-y divide-linea">
          <Dato icono={<Building2 size={18} strokeWidth={1.75} aria-hidden="true" />} etiqueta="Oficina" valor={a?.office} />
          <Dato icono={<MapPin size={18} strokeWidth={1.75} aria-hidden="true" />} etiqueta="Zona de trabajo" valor={a?.work_zone} />
          <Dato icono={<Phone size={18} strokeWidth={1.75} aria-hidden="true" />} etiqueta="Teléfono" valor={a?.phone ? formatTelefono(a.phone) : null} />
        </dl>
      </Card>

      <SeccionTitulo>Avisos</SeccionTitulo>
      {a ? <AjustesAvisos settings={a.settings} /> : null}

      <SeccionTitulo>Tema</SeccionTitulo>
      <ThemeSwitch className="w-full" />

      <SeccionTitulo>Privacidad</SeccionTitulo>
      <div className="divide-y divide-linea overflow-hidden rounded-lg border border-linea bg-superficie">
        {a ? (
          <div className="px-4 py-3">
            <Interruptor
              checked={a.settings.delete_audio_after_transcribe}
              onChange={(v) => actualizar.mutate({ delete_audio_after_transcribe: v })}
              ayuda="El audio se procesa con un servicio de IA para pasarlo a texto. Si lo guardás, queda en tu cuenta y nadie más lo ve."
            >
              Borrar el audio después de transcribir
            </Interruptor>
          </div>
        ) : null}
        <Link href="/privacidad" className={`${FILA} text-tinta`}>
          <ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" className="text-acento" />
          <span className="flex-1">Política de privacidad</span>
          <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" className="text-texto-suave" />
        </Link>
        <button type="button" onClick={exportar} className={`${FILA} text-tinta`}>
          <Download size={20} strokeWidth={1.75} aria-hidden="true" className="text-acento" />
          Exportar mis datos
        </button>
        <button type="button" onClick={() => setBorrando(true)} className={`${FILA} text-error`}>
          <Trash2 size={20} strokeWidth={1.75} aria-hidden="true" />
          Borrar mi cuenta
        </button>
      </div>
      <p className="mt-2 text-pie text-texto-suave">Tus clientes son datos personales: solo los ves vos.</p>

      <div className="mt-6">
        <Button variante="secundario" ancho="completo" icono={<LogOut size={20} strokeWidth={1.75} aria-hidden="true" />} onClick={cerrarSesion}>
          Cerrar sesión
        </Button>
      </div>

      <Hoja abierta={borrando} onCerrar={() => setBorrando(false)} titulo="Borrar tu cuenta" descripcion="Se borran tus clientes, propiedades, notas y oportunidades. No se puede deshacer.">
        <BorrarCuenta onCancelar={() => setBorrando(false)} />
      </Hoja>
      <Toast texto={toast} onCerrar={cerrarToast} duracion={5000} />
    </Pantalla>
  );
}

function BorrarCuenta({ onCancelar }: { onCancelar: () => void }) {
  const [texto, setTexto] = useState("");
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listo = texto.trim().toUpperCase() === "BORRAR";
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!listo) return;
        setBorrando(true);
        setError(null);
        try {
          await getDataSource().agent.deleteAccount();
        } catch {
          setError("No pudimos borrar tu cuenta. Probá de nuevo.");
          setBorrando(false);
        }
      }}
    >
      <p className="text-cuerpo-s text-texto">Si querés guardar algo, exportá tus datos antes. Para confirmar, escribí BORRAR.</p>
      <Campo className="mt-3" etiqueta="Confirmación" value={texto} onChange={(e) => setTexto(e.target.value)} autoCapitalize="characters" autoComplete="off" error={error} />
      <HojaAcciones>
        <Button type="submit" ancho="completo" disabled={!listo || borrando} className="bg-error text-white hover:bg-error active:bg-error">
          {borrando ? "Borrando…" : "Borrar mi cuenta para siempre"}
        </Button>
        <Button variante="terciario" ancho="completo" onClick={onCancelar}>
          Cancelar
        </Button>
      </HojaAcciones>
    </form>
  );
}
