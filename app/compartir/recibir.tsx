"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { guardarCompartido, leerCompartido } from "@/lib/domain/compartir";

export function RecibirAviso() {
  const router = useRouter();
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const aviso = leerCompartido({ title: q.get("title"), text: q.get("text"), url: q.get("url") });
    if (aviso) guardarCompartido(aviso);
    // Si no hay sesión, el alta manda al login y el aviso queda esperando.
    router.replace("/propiedades/nueva");
  }, [router]);
  return null;
}
