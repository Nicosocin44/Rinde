"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

type Que = "informe" | "alertas" | "cartera";

const TEXTOS: Record<Que, { pregunta: string; explica: string; listo: string; detalle: string; seguir: string }> = {
  informe: {
    pregunta: "¿Dejás de recibir el informe semanal?",
    explica: "Es el mail de los domingos a las 10 con el PDF de la semana. Tu Rinde Pro sigue igual, y lo podés volver a activar cuando quieras.",
    listo: "Listo, no te lo mandamos más",
    detalle: "Ya no vas a recibir el informe semanal por mail. Si cambiás de idea, lo activás de nuevo acá.",
    seguir: "Seguir recibiéndolo",
  },
  alertas: {
    pregunta: "¿Dejás de recibir las alertas por mail?",
    explica: "Tus alertas siguen activas y te seguimos avisando dentro de Rinde. Lo podés volver a activar cuando quieras, acá o en Alertas.",
    listo: "Listo, no te mandamos más alertas por mail",
    detalle: "Te seguimos avisando dentro de Rinde mientras tengas una pestaña abierta. Si cambiás de idea, lo activás de nuevo acá.",
    seguir: "Seguir recibiéndolas",
  },
  cartera: {
    pregunta: "¿Dejás de recibir los avisos de tu cartera?",
    explica: "Son los mails sobre lo que vence y la plata que podría rendir más. Los seguís viendo en Mi cartera, y los podés volver a activar cuando quieras, acá o en Alertas.",
    listo: "Listo, no te mandamos más avisos de tu cartera",
    detalle: "Los seguís viendo en Mi cartera. Si cambiás de idea, los activás de nuevo acá.",
    seguir: "Seguir recibiéndolos",
  },
};

const HREF: Record<Que, string> = { informe: "/", alertas: "/alertas", cartera: "/cartera" };

/** Dejar de recibir (o volver a recibir) un tipo de mail de Rinde, con el token del link del mail. */
export function BajaDeMail({ token, que = "informe", inicial }: { token: string; que?: Que; inicial: boolean | null }) {
  const [recibe, setRecibe] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = TEXTOS[que];

  if (recibe === null) {
    return (
      <section className="rounded-(--radius-card) border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold tracking-tight">Este link no sirve</h2>
        <p className="mt-2 text-text-2">Puede que esté incompleto. Usá el link del último mail que te llegó o escribinos a info@donderinde.com.ar y lo hacemos por vos.</p>
      </section>
    );
  }

  async function cambiar(activar: boolean) {
    setEnviando(true);
    setError(null);
    try {
      const r = await fetch(`/api/mail/baja?t=${encodeURIComponent(token)}&que=${que}${activar ? "&activar=1" : ""}`, { method: "POST" });
      const cuerpo = (await r.json()) as Partial<Record<Que, boolean>> & { error?: string };
      if (!r.ok || cuerpo[que] === undefined) throw new Error(cuerpo.error ?? "No pudimos guardar el cambio.");
      setRecibe(cuerpo[que]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos guardar el cambio.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="rounded-(--radius-card) border border-border bg-surface p-6 sm:p-8" aria-live="polite">
      {recibe ? (
        <>
          <h2 className="font-display text-2xl font-bold tracking-tight">{t.pregunta}</h2>
          <p className="mt-2 text-text-2">{t.explica}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variante="primario" onClick={() => cambiar(false)} disabled={enviando} data-testid="confirmar-baja-mail">
              Dejar de recibirlo
            </Button>
            <ButtonLink href={HREF[que]} variante="fantasma">
              {t.seguir}
            </ButtonLink>
          </div>
        </>
      ) : (
        <>
          <h2 className="font-display text-2xl font-bold tracking-tight">{t.listo}</h2>
          <p className="mt-2 text-text-2">{t.detalle}</p>
          <div className="mt-6">
            <Button variante="secundario" onClick={() => cambiar(true)} disabled={enviando}>
              Volver a recibirlo
            </Button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 text-chico text-loss">
          {error}
        </p>
      )}
    </section>
  );
}
