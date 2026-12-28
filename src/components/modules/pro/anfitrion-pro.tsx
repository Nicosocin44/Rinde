"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PRO_ACTIVO } from "@/config/pro";
import { haySesionGuardada } from "@/lib/cuenta/config";
import { modoGuardado } from "@/lib/preferencias";
import { copiaVieja, EVENTO_ABRIR_PRO, sinProHacePoco, tieneProGuardado, tomarPedidoPro } from "@/lib/pro/cliente";
import { hayQuePreguntarPro } from "@/lib/pro/estado";
import { useShell } from "@/components/shell/shell-context";

// El cartel (y con él Supabase) se descarga recién cuando alguien toca "Pro".
const CartelPro = dynamic(() => import("./cartel-pro").then((m) => m.CartelPro), { ssr: false });

/**
 * Monta el cartel de Rinde Pro cuando se pide: desde el botón Simple/Pro, la paleta, o al volver de Mercado Pago
 * (`?pro=listo`). Si la persona tiene Pro y la copia guardada tiene más de un día, la renueva en segundo plano. Y si
 * está en su cuenta y al navegador le falta la copia, le pregunta a la base: si tiene Pro, pasa a modo Pro sola.
 */
export function AnfitrionPro() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [quiereModo, setQuiereModo] = useState(false);
  const [volviendo, setVolviendo] = useState(false);
  const [preapprovalId, setPreapprovalId] = useState<string | null>(null);
  const { setMasAbierto } = useShell();

  useEffect(() => {
    if (!PRO_ACTIVO) return;
    const abrir = () => {
      const pedido = tomarPedidoPro();
      if (!pedido) return;
      setQuiereModo(pedido.quiereModo);
      setMasAbierto(false); // En el celular, el botón Pro está dentro del menú "Más": se cierra y queda solo el cartel.
      setMontado(true);
      setAbierto(true);
    };
    window.addEventListener(EVENTO_ABRIR_PRO, abrir);
    abrir(); // Por si lo tocaron antes de que esto estuviera listo.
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
    if (!PRO_ACTIVO) return;
    const preguntar = hayQuePreguntarPro({
      modoElegido: modoGuardado(),
      haySesion: haySesionGuardada(),
      copiaVigente: tieneProGuardado(),
      sinProHacePoco: sinProHacePoco(),
    });
    if (!preguntar && !copiaVieja()) return;
    // Preguntar va antes (si tiene Pro, espera verlo); renovar una copia vieja puede esperar a que cargue la página.
    const id = window.setTimeout(() => void import("@/lib/pro/renovar").then((m) => m.renovarCopiaPro()).catch(() => {}), preguntar ? 1500 : 4000);
    return () => window.clearTimeout(id);
  }, []);

  const alCambiar = useCallback((a: boolean) => {
    setAbierto(a);
    if (!a) setVolviendo(false);
  }, []);

  if (!montado) return null;
  return (
    <CartelPro
      abierto={abierto}
      quiereModo={quiereModo}
      volviendo={volviendo}
      preapprovalId={preapprovalId}
      onCambio={alCambiar}
    />
  );
}
