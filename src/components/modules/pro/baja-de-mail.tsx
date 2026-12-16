"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

/** Dejar de recibir (o volver a recibir) el informe semanal, con el token del link del mail. */
export function BajaDeMail({ token, inicial }: { token: string; inicial: { informe: boolean } | null }) {
  const [informe, setInforme] = useState(inicial?.informe ?? null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (informe === null) {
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
      const r = await fetch(`/api/mail/baja?t=${encodeURIComponent(token)}&que=informe${activar ? "&activar=1" : ""}`, { method: "POST" });
      const cuerpo = (await r.json()) as { informe?: boolean; error?: string };
      if (!r.ok || cuerpo.informe === undefined) throw new Error(cuerpo.error ?? "No pudimos guardar el cambio.");
      setInforme(cuerpo.informe);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos guardar el cambio.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="rounded-(--radius-card) border border-border bg-surface p-6 sm:p-8" aria-live="polite">
      {informe ? (
        <>
          <h2 className="font-display text-2xl font-bold tracking-tight">¿Dejás de recibir el informe semanal?</h2>
          <p className="mt-2 text-text-2">Es el mail de los domingos a las 10 con el PDF de la semana. Tu Rinde Pro sigue igual, y lo podés volver a activar cuando quieras.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variante="primario" onClick={() => cambiar(false)} disabled={enviando} data-testid="confirmar-baja-mail">
              Dejar de recibirlo
            </Button>
            <ButtonLink href="/" variante="fantasma">
              Seguir recibiéndolo
            </ButtonLink>
          </div>
        </>
      ) : (
        <>
          <h2 className="font-display text-2xl font-bold tracking-tight">Listo, no te lo mandamos más</h2>
          <p className="mt-2 text-text-2">Ya no vas a recibir el informe semanal por mail. Si cambiás de idea, lo activás de nuevo acá.</p>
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
