"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DESCRIPCION_INGRESO, Ingreso, TITULO_INGRESO } from "@/components/modules/cartera/cuenta";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { PRO_ACTIVO } from "@/config/pro";
import { cerrarSesion, useSesion } from "@/lib/cuenta/sesion";
import { suscripcionActual } from "@/lib/pro/api";
import { abrirPro, guardarPro } from "@/lib/pro/cliente";
import { esPro, type Suscripcion } from "@/lib/pro/estado";

type Plan = { estado: "cargando" } | { estado: "listo"; suscripcion: Suscripcion | null } | { estado: "error" };

/** Lo que dice la fila de Rinde Pro según el plan. */
function textoPlan(plan: Plan): string {
  if (plan.estado === "cargando") return "Revisando tu plan…";
  if (plan.estado === "error") return "Tu plan, el pago y los códigos promocionales.";
  const s = plan.suscripcion;
  if (!esPro(s)) return "Tenés el plan gratis. Mirá qué suma Pro.";
  return s?.origen === "mercadopago" ? "Tenés Rinde Pro: tu plan, el próximo cobro y cómo cancelarlo." : "Tenés Rinde Pro con un código: hasta cuándo te dura.";
}

const FILA = "presionable flex w-full items-center justify-between gap-4 py-3.5 text-left";

/**
 * El panel de la cuenta, desde "Ingresar" en el menú. Sin sesión: ingresar con Google o con el mail (sin contraseña). Al
 * ingresar se queda abierto (o se vuelve a abrir, si fue con Google) y pasa a "Tu cuenta": con qué mail ingresó, su plan
 * y adónde seguir.
 */
export function PanelCuenta({ abierto, onCambio }: { abierto: boolean; onCambio: (abierto: boolean) => void }) {
  const sesion = useSesion();
  const toast = useToast();
  const con = sesion.estado === "con";
  const userId = con ? sesion.id : null;
  const [plan, setPlan] = useState<Plan>({ estado: "cargando" });

  // Con la sesión, el plan: se muestra en la fila de Pro y deja guardada la copia, así el modo Pro anda apenas se ingresa.
  useEffect(() => {
    if (!PRO_ACTIVO || !userId || !abierto) return;
    let vigente = true;
    void suscripcionActual().then((s) => {
      if (!vigente) return;
      if (s === undefined) return setPlan({ estado: "error" });
      guardarPro(s);
      setPlan({ estado: "listo", suscripcion: s });
    });
    return () => {
      vigente = false;
    };
  }, [userId, abierto]);

  return (
    <Sheet
      abierto={abierto}
      onCambio={onCambio}
      titulo={con ? "Tu cuenta" : TITULO_INGRESO}
      descripcion={con ? undefined : DESCRIPCION_INGRESO}
    >
      {sesion.estado === "cargando" && (
        <div className="flex flex-col gap-5" aria-busy="true">
          <div className="h-12 animate-pulse rounded-(--radius-control) bg-surface-2" />
          <div className="h-12 animate-pulse rounded-full bg-surface-2" />
        </div>
      )}

      {sesion.estado === "no-disponible" && <p className="text-[15px] text-text-2">Las cuentas no están disponibles en este momento.</p>}

      {sesion.estado === "sin" && (
        <Ingreso
          origen="cuenta"
          alEntrar={() => undefined}
          nota="Con tu cuenta ves tu cartera en el celular y en la compu, y podés tener Rinde Pro. Usamos tu mail solo para eso y no lo compartimos con nadie."
        />
      )}

      {con && (
        <div className="flex flex-col gap-6" data-testid="panel-tu-cuenta">
          <p className="text-[15px] text-text-2">
            Ingresaste como <span className="font-medium text-text">{sesion.email}</span>.
          </p>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            <li>
              <Link href="/cartera" onClick={() => onCambio(false)} className={FILA}>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-medium">Mi cartera</span>
                  <span className="text-chico text-text-3">Guardada en tu cuenta: la ves en el celular y en la compu.</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-text-3" />
              </Link>
            </li>
            {PRO_ACTIVO && (
              <li>
                <button
                  type="button"
                  className={FILA}
                  onClick={() => {
                    onCambio(false);
                    abrirPro();
                  }}
                >
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-medium">Rinde Pro</span>
                    <span className="text-chico text-text-3" data-testid="plan-cuenta">
                      {textoPlan(plan)}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-text-3" />
                </button>
              </li>
            )}
          </ul>
          <div className="flex flex-col items-start gap-3">
            <Button
              variante="secundario"
              tamano="sm"
              onClick={async () => {
                await cerrarSesion();
                onCambio(false);
                toast("Cerraste sesión. Tu cartera sigue guardada en tu cuenta.");
              }}
            >
              Cerrar sesión
            </Button>
            <p className="text-micro">Para borrar tu cuenta, andá a Mi cartera.</p>
          </div>
        </div>
      )}
    </Sheet>
  );
}
