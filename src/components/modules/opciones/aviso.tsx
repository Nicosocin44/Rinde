"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { avisaPorMail, guardarAlerta, limiteDeAlertas, listarAlertas, mensajeLimite } from "@/lib/alertas/almacen";
import { describir } from "@/lib/alertas/evaluar";
import { FormAviso } from "../activo/seguir";

/**
 * "Avisame" de una prima: una alerta de precio como las de cualquier activo (se ve en /alertas y respeta el límite del
 * plan gratuito). El precio que se mira es la prima de referencia: punto medio de las puntas, o el último si operó.
 */
export function AvisarPrima({ simbolo, nombre, prima }: { simbolo: string; nombre: string; prima: number | null }) {
  const toast = useToast();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  if (!prima) return null;
  return (
    <>
      <Button variante="secundario" tamano="sm" onClick={() => setAbierto(true)}>
        <Bell />
        Avisame de esta prima
      </Button>
      <Sheet abierto={abierto} onCambio={setAbierto} titulo={`Avisame de ${nombre}`} descripcion="Te avisamos cuando la prima pase el valor que elijas. Miramos el punto medio entre compra y venta.">
        {abierto && (
          <FormAviso
            ticker={simbolo}
            nombre={nombre}
            precio={prima}
            moneda="ARS"
            onListo={async (a) => {
              const limite = limiteDeAlertas();
              let activas: number;
              try {
                activas = (await listarAlertas({ fresca: true })).filter((x) => x.activa).length;
              } catch {
                toast("No pudimos conectarnos con tu cuenta. Probá de nuevo en un rato.");
                return;
              }
              if (activas >= limite.limite) {
                toast(mensajeLimite(limite), { etiqueta: "Ver alertas", onClick: () => router.push("/alertas") });
                return;
              }
              try {
                await guardarAlerta(a);
              } catch {
                toast("No pudimos guardar la alerta. Probá de nuevo en un rato.");
                return;
              }
              setAbierto(false);
              toast(`Listo: ${describir(a).toLowerCase()}. ${(await avisaPorMail()) ? "Te avisamos por mail y en Rinde." : "Te avisamos mientras tengas Rinde abierto."}`, { etiqueta: "Ver alertas", onClick: () => router.push("/alertas") });
            }}
          />
        )}
      </Sheet>
    </>
  );
}
