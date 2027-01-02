"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { site } from "@/config/site";
import { LIMITES, pedidoSchema } from "@/lib/contacto/reglas";
import { TRAMITES, type Tramite } from "@/lib/contacto/tramites";
import { useSesion } from "@/lib/cuenta/sesion";
import { abrirPro } from "@/lib/pro/cliente";

const CAMPO = "h-12 w-full rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] text-text outline-none placeholder:text-text-3 focus:border-accent";

/** Arrepentimiento y baja: solo el mail, sin cuenta. Al enviarlo muestra el código del pedido. */
export function PanelTramite({ tramite, abierto, onCambio }: { tramite: Tramite; abierto: boolean; onCambio: (abierto: boolean) => void }) {
  const sesion = useSesion();
  const t = TRAMITES[tramite];
  const [email, setEmail] = useState<string | null>(null);
  const [trampa, setTrampa] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const conSesion = sesion.estado === "con";
  const mail = email ?? (conSesion ? sesion.email : "");

  const cambiar = (a: boolean) => {
    if (!a) setCodigo(null);
    onCambio(a);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const datos = { tramite, email: mail, sitio: trampa || undefined };
    if (!pedidoSchema.safeParse(datos).success) return setError("Revisá el mail: parece que tiene un error.");
    setError(null);
    setEnviando(true);
    try {
      const r = await fetch("/api/contacto/pedido", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos) });
      const cuerpo = (await r.json().catch(() => null)) as { codigo?: string; error?: string } | null;
      if (r.ok && cuerpo?.codigo) setCodigo(cuerpo.codigo);
      else setError(cuerpo?.error ?? `No pudimos recibirlo. Escribinos a ${site.contacto} y lo hacemos igual.`);
    } catch {
      setError("No pudimos conectarnos. Revisá tu conexión y probá de nuevo.");
    }
    setEnviando(false);
  };

  return (
    <Sheet abierto={abierto} onCambio={cambiar} titulo={t.boton} descripcion={codigo ? undefined : t.bajada}>
      {codigo ? (
        <div role="status" className="flex flex-col gap-2 pt-2" data-testid="tramite-recibido">
          <p className="text-h3">Recibimos tu pedido</p>
          <p className="text-chico text-text-2">Tu código. Guardalo por si tenés que reclamar:</p>
          <p className="tabular text-h3 select-all">{codigo}</p>
          <p className="text-chico text-text-2">
            Te lo confirmamos antes de 24 horas a <span className="text-text">{mail.trim()}</span>.
          </p>
          <Button variante="secundario" className="mt-4 self-start" onClick={() => cambiar(false)}>
            Cerrar
          </Button>
        </div>
      ) : (
        <form onSubmit={enviar} onChange={() => setError(null)} noValidate className="relative flex flex-col gap-5 pt-1" data-testid="form-tramite">
          <label className="flex flex-col gap-1.5">
            <span className="text-label">El mail con el que te suscribiste</span>
            <input type="email" inputMode="email" autoComplete="email" value={mail} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@mail.com" maxLength={LIMITES.email} className={CAMPO} />
            <span className="text-micro">El de tu cuenta de Rinde o el de Mercado Pago. No hace falta ingresar.</span>
          </label>

          {/* Campo trampa: las personas no lo ven ni llegan con el teclado; los robots lo llenan. */}
          <div aria-hidden className="absolute -left-[10000px] size-px overflow-hidden">
            <label>
              Dejá este campo vacío
              <input tabIndex={-1} autoComplete="off" name="sitio" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
            </label>
          </div>

          {error && (
            <p role="alert" className="text-chico text-loss">
              {error}
            </p>
          )}

          <Button type="submit" variante="primario" className="w-full" disabled={enviando}>
            {enviando ? "Enviando…" : t.enviar}
          </Button>
          {tramite === "baja" && conSesion && (
            <button
              type="button"
              className="self-start text-chico text-text-2 underline decoration-border-strong underline-offset-4 hover:text-text"
              onClick={() => {
                cambiar(false);
                abrirPro();
              }}
            >
              También podés cancelarla vos, en el momento
            </button>
          )}
          <p className="text-micro">
            Las condiciones de Rinde Pro, en{" "}
            <Link href="/legal#pro" className="underline underline-offset-2 hover:text-text-2" onClick={() => cambiar(false)}>
              Legal
            </Link>
            .
          </p>
        </form>
      )}
    </Sheet>
  );
}
