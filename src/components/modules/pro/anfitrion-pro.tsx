"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PRO_ACTIVO } from "@/config/pro";
import { copiaVieja, EVENTO_ABRIR_PRO, tomarPedidoPro } from "@/lib/pro/cliente";
import { useShell } from "@/components/shell/shell-context";

// El cartel (y con él Supabase) se descarga recién cuando alguien toca "Pro".
const CartelPro = dynamic(() => import("./cartel-pro").then((m) => m.CartelPro), { ssr: false });

/**
 * Monta el cartel de Rinde Pro cuando se pide: desde el botón Simple/Pro, la paleta, o al volver de Mercado Pago
 * (`?pro=listo`). Si la persona tiene Pro y la copia guardada tiene más de un día, la renueva en segundo plano.
 */
export function AnfitrionPro() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [volviendo, setVolviendo] = useState(false);
  const [preapprovalId, setPreapprovalId] = useState<string | null>(null);
  const { setMasAbierto } = useShell();

  useEffect(() => {
    if (!PRO_ACTIVO) return;
    const abrir = () => {
      tomarPedidoPro();
      setMasAbierto(false); // En el celular, el botón Pro está dentro del menú "Más": se cierra y queda solo el cartel.
      setMontado(true);
      setAbierto(true);
    };
    window.addEventListener(EVENTO_ABRIR_PRO, abrir);
    // Lo tocaron antes de que esto estuviera listo.
    if (tomarPedidoPro()) abrir();
    return () => window.removeEventListener(EVENTO_ABRIR_PRO, abrir);
  }, [setMasAbierto]);

  const vuelta = params.get("pro");
  useEffect(() => {
    if (!PRO_ACTIVO || vuelta !== "listo") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la vuelta de Mercado Pago llega en la URL
    setVolviendo(true);
    setPreapprovalId(params.get("preapproval_id"));
    setMontado(true);
    setAbierto(true);
    // Saca el ?pro=listo de la barra, para que recargar no vuelva a abrir el cartel.
    const resto = new URLSearchParams(params.toString());
    resto.delete("pro");
    resto.delete("preapproval_id");
    router.replace(resto.size ? `${pathname}?${resto}` : pathname, { scroll: false });
  }, [vuelta, params, pathname, router]);

  useEffect(() => {
    if (!PRO_ACTIVO || !copiaVieja()) return;
    const id = window.setTimeout(() => void import("@/lib/pro/renovar").then((m) => m.renovarCopiaPro()), 4000);
    return () => window.clearTimeout(id);
  }, []);

  if (!montado) return null;
  return (
    <CartelPro
      abierto={abierto}
      volviendo={volviendo}
      preapprovalId={preapprovalId}
      onCambio={(a) => {
        setAbierto(a);
        if (!a) setVolviendo(false);
      }}
    />
  );
}
