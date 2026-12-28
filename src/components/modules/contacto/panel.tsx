"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { PRO_ACTIVO } from "@/config/pro";
import { site } from "@/config/site";
import { consultaSchema, LIMITES, mensajeDeError, MOTIVOS, type MotivoId } from "@/lib/contacto/reglas";
import { useSesion } from "@/lib/cuenta/sesion";
import { numero } from "@/lib/format";

const CAMPO = "w-full rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] text-text outline-none placeholder:text-text-3 focus:border-accent";

/** "Rinde Pro" aparece como motivo solo si el plan está encendido. */
const OPCIONES = MOTIVOS.filter((m) => m.id !== "pro" || PRO_ACTIVO);

type Estado = "escribiendo" | "enviando" | "enviada";

/** El formulario de contacto: nombre, mail, motivo y la consulta. Se manda a Rinde por mail; no se sale de la página. */
export function PanelContacto({ abierto, onCambio }: { abierto: boolean; onCambio: (abierto: boolean) => void }) {
  const sesion = useSesion();
  const [motivo, setMotivo] = useState<MotivoId>("consulta");
  const [nombre, setNombre] = useState("");
  // Hasta que lo escriba, va el mail de la cuenta (si entró con su mail).
  const [email, setEmail] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [trampa, setTrampa] = useState("");
  const [estado, setEstado] = useState<Estado>("escribiendo");
  const [error, setError] = useState<string | null>(null);

  const mail = email ?? (sesion.estado === "con" ? sesion.email : "");
  const ayuda = MOTIVOS.find((m) => m.id === motivo)?.ayuda;

  const cambiar = (a: boolean) => {
    // Después de enviar, la próxima vez arranca de cero. Si se cierra a mitad de camino, lo escrito queda.
    if (!a && estado === "enviada") {
      setMotivo("consulta");
      setMensaje("");
      setEstado("escribiendo");
    }
    onCambio(a);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (estado === "enviando") return;
    const datos = { motivo, nombre, email: mail, mensaje, pagina: window.location.pathname, sitio: trampa || undefined };
    const valida = consultaSchema.safeParse(datos);
    if (!valida.success) return setError(mensajeDeError(valida.error));
    setError(null);
    setEstado("enviando");
    try {
      const r = await fetch("/api/contacto", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos) });
      if (r.ok) return setEstado("enviada");
      const cuerpo = (await r.json().catch(() => null)) as { error?: string } | null;
      setError(cuerpo?.error ?? `No pudimos enviarla. Probá de nuevo en un rato o escribinos a ${site.contacto}.`);
    } catch {
      setError("No pudimos conectarnos. Revisá tu conexión y probá de nuevo.");
    }
    setEstado("escribiendo");
  };

  return (
    <Sheet abierto={abierto} onCambio={cambiar} titulo="Contacto" descripcion="Escribinos y te respondemos por mail.">
      {estado === "enviada" ? (
        <div role="status" className="flex flex-col gap-2 pt-2" data-testid="contacto-enviada">
          <p className="text-h3">Recibimos tu consulta</p>
          <p className="text-chico text-text-2">
            Te respondemos a <span className="text-text">{mail}</span>.
          </p>
          <Button variante="secundario" className="mt-4 self-start" onClick={() => cambiar(false)}>
            Cerrar
          </Button>
        </div>
      ) : (
        // Apenas corrige algo, el aviso de error se va (vuelve a revisar al enviar).
        <form onSubmit={enviar} onChange={() => setError(null)} noValidate className="relative flex flex-col gap-5 pt-1" data-testid="form-contacto">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-label">Motivo</legend>
            <div className="flex flex-wrap gap-2">
              {OPCIONES.map((m) => (
                <label key={m.id} className="relative">
                  <input type="radio" name="motivo" value={m.id} checked={motivo === m.id} onChange={() => setMotivo(m.id)} className="peer sr-only" />
                  <span className="inline-flex h-10 cursor-pointer items-center rounded-(--radius-control) border border-border-strong px-4 text-[14px] text-text-2 transition-colors select-none peer-checked:border-inverse peer-checked:bg-inverse peer-checked:text-on-inverse peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent hover:text-text peer-checked:hover:text-on-inverse">
                    {m.nombre}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1.5">
            <span className="text-label">Tu nombre</span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" maxLength={LIMITES.nombre} className={`${CAMPO} h-12`} />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-label">Tu mail</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={mail}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@mail.com"
              maxLength={LIMITES.email}
              className={`${CAMPO} h-12`}
            />
            <span className="text-micro">Para responderte. No lo usamos para nada más.</span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-label">Tu consulta</span>
            <textarea value={mensaje} onChange={(e) => setMensaje(e.target.value)} rows={6} maxLength={LIMITES.mensajeMax} className={`${CAMPO} min-h-40 resize-y py-3 leading-6`} />
            <span className="flex justify-between gap-3 text-micro">
              <span>{ayuda}</span>
              {mensaje.length > LIMITES.mensajeMax * 0.8 && (
                <span className="tabular shrink-0">
                  {numero(mensaje.length, 0)} / {numero(LIMITES.mensajeMax, 0)}
                </span>
              )}
            </span>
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

          <div className="flex flex-col gap-3">
            <Button type="submit" variante="primario" className="w-full" disabled={estado === "enviando"}>
              {estado === "enviando" ? "Enviando…" : "Enviar"}
            </Button>
            <p className="text-micro">
              Te contestamos a tu mail. Cómo cuidamos tus datos:{" "}
              <Link href="/legal#privacidad" className="underline underline-offset-2 hover:text-text-2" onClick={() => cambiar(false)}>
                Privacidad
              </Link>
              .
            </p>
          </div>
        </form>
      )}
    </Sheet>
  );
}
