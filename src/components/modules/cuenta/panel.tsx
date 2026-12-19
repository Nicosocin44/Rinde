"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Ingreso } from "@/components/modules/cartera/cuenta";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { PRO_ACTIVO } from "@/config/pro";
import { cerrarSesion, useSesion } from "@/lib/cuenta/sesion";
import { abrirPro } from "@/lib/pro/cliente";

const FILA = "presionable flex w-full items-center justify-between gap-4 py-3.5 text-left";

/**
 * El panel de la cuenta, desde "Entrar" en el menú. Sin sesión: entrar con el mail (código, sin contraseña). Al entrar
 * se queda abierto y pasa a "Tu cuenta": confirma con qué mail entró y adónde seguir.
 */
export function PanelCuenta({ abierto, onCambio }: { abierto: boolean; onCambio: (abierto: boolean) => void }) {
  const sesion = useSesion();
  const toast = useToast();
  const con = sesion.estado === "con";

  return (
    <Sheet
      abierto={abierto}
      onCambio={onCambio}
      titulo={con ? "Tu cuenta" : "Entrar con tu mail"}
      descripcion={con ? undefined : "Sin contraseña: te llega un código. Si es la primera vez, la cuenta se crea sola."}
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
          alEntrar={() => undefined}
          nota="Con tu cuenta ves tu cartera en el celular y en la compu, y podés tener Rinde Pro. Usamos tu mail solo para eso y no lo compartimos con nadie."
        />
      )}

      {con && (
        <div className="flex flex-col gap-6" data-testid="panel-tu-cuenta">
          <p className="text-[15px] text-text-2">
            Entraste como <span className="font-medium text-text">{sesion.email}</span>.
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
                    <span className="text-chico text-text-3">Tu plan, el pago y los códigos promocionales.</span>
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
            <p className="text-micro">Para borrar tu cuenta, entrá a Mi cartera.</p>
          </div>
        </div>
      )}
    </Sheet>
  );
}
