"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { BotonGoogle } from "@/components/modules/cuenta/boton-google";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { PRO_ACTIVO } from "@/config/pro";
import { puedeIngresarConGoogle, type Origen } from "@/lib/cuenta/google";
import { borrarCuenta, cerrarSesion, pedirCodigo, verificarCodigo, type Sesion } from "@/lib/cuenta/sesion";

/** Segundos entre un código y el siguiente: Supabase no manda otro antes, y así el botón no termina en un error. */
const ESPERA_CODIGO = 60;

const CAMPO = "h-12 w-full rounded-(--radius-control) border border-border-strong bg-surface-2 px-3.5 text-[16px] outline-none focus:border-accent";

/**
 * La cuenta, dentro de Mi cartera. Sin sesión: una franja para guardarla en la cuenta (se entra con Google o con un
 * código que llega al mail, sin contraseña). Con sesión: una línea con el mail, "Cerrar sesión" y "Borrar mi cuenta".
 */
export function CuentaCartera({ sesion }: { sesion: Sesion }) {
  const [abierto, setAbierto] = useState(false);
  const toast = useToast();

  if (sesion.estado === "no-disponible" || sesion.estado === "cargando") return null;

  if (sesion.estado === "con") {
    return (
      <>
        <p className="text-chico text-text-2" data-testid="cuenta-con-sesion">
          Guardada en tu cuenta (<span className="text-text">{sesion.email}</span>) ·{" "}
          <button
            type="button"
            className="underline decoration-border-strong underline-offset-4 hover:text-text"
            onClick={async () => {
              await cerrarSesion();
              toast("Cerraste sesión. Tu cartera sigue guardada en tu cuenta.");
            }}
          >
            Cerrar sesión
          </button>{" "}
          ·{" "}
          <button type="button" className="underline decoration-border-strong underline-offset-4 hover:text-text" onClick={() => setAbierto(true)} data-testid="abrir-borrar-cuenta">
            Borrar mi cuenta
          </button>
        </p>
        <Sheet abierto={abierto} onCambio={setAbierto} titulo="Borrar tu cuenta">
          <BorrarCuenta
            email={sesion.email}
            alCancelar={() => setAbierto(false)}
            alBorrar={() => {
              setAbierto(false);
              toast("Borramos tu cuenta y todo lo que tenías guardado en ella.");
            }}
          />
        </Sheet>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-(--radius-card) border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6" data-testid="cuenta-sin-sesion">
        <div className="flex flex-col gap-0.5">
          <p className="font-medium">Guardala en tu cuenta</p>
          <p className="text-chico text-text-2">Mirá tu cartera desde el celular y la compu. Es gratis y sin contraseña.</p>
        </div>
        <Button variante="secundario" tamano="sm" onClick={() => setAbierto(true)} data-testid="abrir-cuenta">
          Ingresar o crear cuenta
        </Button>
      </div>
      <Sheet abierto={abierto} onCambio={setAbierto} titulo={TITULO_INGRESO} descripcion={DESCRIPCION_INGRESO}>
        <Ingreso
          origen="cartera"
          alEntrar={() => {
            setAbierto(false);
            toast("Listo: tu cartera queda guardada en tu cuenta");
          }}
        />
      </Sheet>
    </>
  );
}

/**
 * Confirmación para borrar la cuenta (Ley 25.326). Dice qué se borra y que no se puede deshacer, y sugiere exportar
 * antes. El botón de borrar es rojo y no es el que tiene el foco: cancelar es lo más fácil.
 */
function BorrarCuenta({ email, alCancelar, alBorrar }: { email: string; alCancelar: () => void; alBorrar: () => void }) {
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const borrar = async () => {
    setBorrando(true);
    setError(null);
    const err = await borrarCuenta();
    setBorrando(false);
    if (err) return setError(err);
    alBorrar();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 text-[15px] text-text-2">
        <p>
          Vamos a borrar tu cuenta (<span className="font-medium text-text">{email}</span>) y lo que tenés guardado en ella: tu cartera, con sus activos y movimientos, y tus alertas. <span className="font-medium text-text">No se puede deshacer.</span>
        </p>
        <p>Si querés quedarte con una copia, cerrá esta ventana y bajala desde el menú de los tres puntos de Mi cartera antes de borrar.</p>
        {PRO_ACTIVO && <p>Si tenés Rinde Pro, se corta el cobro mensual y perdés los días que te quedaban.</p>}
        <p className="text-chico text-text-3">Tus metas y los activos que seguís no se tocan: viven en este navegador, no en tu cuenta.</p>
      </div>
      {error && (
        <p role="alert" className="text-chico text-loss">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={borrar}
          disabled={borrando}
          className="inline-flex h-11 items-center rounded-full border border-loss px-5 text-[15px] font-medium text-loss transition-colors hover:bg-loss/10 disabled:opacity-60"
          data-testid="confirmar-borrar-cuenta"
        >
          {borrando ? "Borrando…" : "Borrar mi cuenta"}
        </button>
        <Button variante="secundario" onClick={alCancelar} disabled={borrando} autoFocus>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

export const TITULO_INGRESO = "Ingresá o creá tu cuenta";
export const DESCRIPCION_INGRESO = "Sin contraseña. Si es la primera vez, la cuenta se crea sola.";

/**
 * Ingresar o crear la cuenta: con Google o con el mail (código de un solo uso). Lo usan Mi cartera, el cartel de Rinde Pro
 * y el menú. `alEntrar` es para el mail; con Google se sale de la página, y al volver sigue por `origen`.
 */
export function Ingreso({ alEntrar, nota, origen }: { alEntrar: () => void; nota?: string; origen: Origen }) {
  const [conGoogle] = useState(puedeIngresarConGoogle);
  const [paso, setPaso] = useState<"mail" | "codigo">("mail");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);
  const [reenviado, setReenviado] = useState(false);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const enviarMail = async (e?: FormEvent) => {
    e?.preventDefault();
    setEnviando(true);
    setError(null);
    const err = await pedirCodigo(email.trim());
    setEnviando(false);
    if (err) return setError(err);
    setReenviado(paso === "codigo");
    setEspera(ESPERA_CODIGO);
    setCodigo("");
    setPaso("codigo");
  };

  const enviarCodigo = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    const err = await verificarCodigo(email.trim(), codigo);
    setEnviando(false);
    if (err) return setError(err);
    alEntrar();
  };

  if (paso === "mail") {
    return (
      <form onSubmit={enviarMail} className="flex flex-col gap-5">
        {conGoogle && (
          <>
            <BotonGoogle origen={origen} />
            <p className="flex items-center gap-4 text-chico text-text-3 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">o con tu mail</p>
          </>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Tu mail</span>
          <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@mail.com" className={CAMPO} autoFocus={!conGoogle} />
        </label>
        {error && (
          <p role="alert" className="text-chico text-loss">
            {error}
          </p>
        )}
        <Button type="submit" variante="primario" disabled={enviando || !email.includes("@")}>
          {enviando ? "Mandando…" : "Mandarme el código"}
        </Button>
        <p className="text-micro">
          {nota ?? "Guardamos tu cartera asociada a tu mail para que la veas en cualquier dispositivo. No vendemos tus datos ni los usamos para otra cosa. Sin cuenta, sigue guardada solo en este navegador."}
        </p>
        {/* Abren en otra pestaña: lo escrito no se pierde. */}
        <p className="text-micro">
          Al seguir aceptás los{" "}
          <Link href="/legal#terminos" target="_blank" className="underline underline-offset-2 hover:text-text-2">
            Términos
          </Link>{" "}
          y la{" "}
          <Link href="/legal#privacidad" target="_blank" className="underline underline-offset-2 hover:text-text-2">
            Política de privacidad
          </Link>
          , con tus datos guardados en servidores fuera de la Argentina.
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={enviarCodigo} className="flex flex-col gap-5">
      <p className="text-chico text-text-2">
        Te mandamos {reenviado ? "otro código" : "un código"} a <span className="font-medium text-text">{email.trim()}</span>. Si no lo ves, fijate en spam.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-label">Código</span>
        <input
          required
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6,10}"
          maxLength={10}
          value={codigo}
          onChange={(e) => {
            setCodigo(e.target.value.replace(/\D/g, ""));
            setError(null);
          }}
          className={`${CAMPO} tabular tracking-[0.3em]`}
          autoFocus
          data-testid="codigo"
        />
      </label>
      {error && (
        <p role="alert" className="text-chico text-loss">
          {error}
        </p>
      )}
      <Button type="submit" variante="primario" disabled={enviando || codigo.length < 6}>
        {enviando ? "Ingresando…" : "Ingresar"}
      </Button>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-chico text-text-2">
        <button type="button" className="tabular hover:text-text disabled:text-text-3 disabled:hover:text-text-3" disabled={enviando || espera > 0} onClick={() => void enviarMail()}>
          {espera > 0 ? `Mandarme otro código en ${espera} s` : "Mandarme otro código"}
        </button>
        <button
          type="button"
          className="hover:text-text"
          onClick={() => {
            setPaso("mail");
            setError(null);
            setReenviado(false);
          }}
        >
          Cambiar el mail
        </button>
      </div>
    </form>
  );
}
