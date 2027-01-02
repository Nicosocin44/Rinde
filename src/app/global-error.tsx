"use client";

import "./globals.css";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";

/** Si falla el marco mismo del sitio (la barra, el pie), no queda nada que lo envuelva: esta página se dibuja sola. */
export default function ErrorGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR" data-theme="dark">
      <body className="min-h-dvh">
        <title>{`Algo salió mal · ${site.name}`}</title>
        <main className="contenedor flex min-h-dvh flex-col justify-center gap-4 py-20">
          <p className="text-label">Algo salió mal</p>
          <h1 className="text-h1 max-w-2xl text-balance">No pudimos mostrar el sitio.</h1>
          <p className="max-w-lg text-bajada">Probá de nuevo en un minuto. Lo que guardaste no se pierde.</p>
          <div>
            <Button variante="primario" onClick={reset}>
              Reintentar
            </Button>
          </div>
        </main>
      </body>
    </html>
  );
}
