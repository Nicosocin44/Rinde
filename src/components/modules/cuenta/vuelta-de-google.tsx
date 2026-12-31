"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { abrirCuenta } from "@/lib/cuenta/abrir";
import { leerVuelta, tomarIda } from "@/lib/cuenta/google";
import { ingresarConGoogle } from "@/lib/cuenta/sesion";
import { abrirPro } from "@/lib/pro/cliente";

/** Termina el ingreso con Google y vuelve a la página de donde salió. Si algo falla, lo dice y ofrece el mail. */
export function VueltaDeGoogle() {
  const router = useRouter();
  const toast = useToast();
  const [fallo, setFallo] = useState(false);
  const atendida = useRef(false);
  /** Lo que sigue al volver. Corre al irse de esta página: antes, el panel se abriría arriba de "Ingresando…". */
  const despues = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      despues.current?.();
      despues.current = null;
    },
    [],
  );

  useEffect(() => {
    if (atendida.current) return;
    atendida.current = true;
    const vuelta = leerVuelta(window.location.hash, tomarIda());
    // El comprobante no queda en la barra de direcciones ni en el historial.
    window.history.replaceState(null, "", window.location.pathname);

    const volver = (a: string, seguir: () => void) => {
      despues.current = seguir;
      router.replace(a);
    };

    void (async () => {
      if (vuelta.tipo === "cancelo") return volver(vuelta.ida.volver, () => toast("No terminaste de ingresar con Google"));
      if (vuelta.tipo === "error" || !(await ingresarConGoogle(vuelta.comprobante, vuelta.ida.nonce).catch(() => false))) return setFallo(true);
      // Sigue por donde estaba, igual que al ingresar con el mail.
      const { volver: pagina, origen } = vuelta.ida;
      volver(pagina, origen === "cuenta" ? abrirCuenta : origen === "pro" ? abrirPro : () => toast("Listo: tu cartera queda guardada en tu cuenta"));
    })();
  }, [router, toast]);

  if (!fallo) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status">
        <p className="text-text-2">Ingresando con Google…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center gap-5" data-testid="google-fallo">
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">No pudimos ingresar con Google</h1>
        <p className="text-text-2" role="alert">
          Probá de nuevo o ingresá con tu mail. Si usás la misma dirección, es la misma cuenta.
        </p>
      </div>
      <Button variante="primario" onClick={abrirCuenta}>
        Volver a probar
      </Button>
    </div>
  );
}
