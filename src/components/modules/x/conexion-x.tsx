"use client";

import { useState } from "react";
import { Acceso, AvisoResultado, CAJA, CAMPO, errorDe, irAAutorizar, pedir, SIN_CONEXION, useEstado } from "@/components/modules/admin/panel";
import { Button } from "@/components/ui/button";
import { fechaCorta, numero } from "@/lib/format";
import { LARGO_MAXIMO, largoParaX, tieneLink } from "@/lib/x/texto";

/** Panel interno del equipo: conectar la cuenta de Rinde en X, ver cómo está y publicar un post por la API. */

type Estado = { cuenta: string; configurada: boolean; conexion: { usuario: string | null; conectada: string } | null };

const RESULTADOS: Record<string, { titulo: string; detalle: string }> = {
  conectada: { titulo: "Listo: la cuenta quedó conectada.", detalle: "Ya se puede publicar por la API." },
  "sin-confirmar": { titulo: "La cuenta quedó conectada.", detalle: "X no dejó confirmar cuál es (leerla cuesta US$ 0,01 y la API no tiene crédito). Revisá que hayas autorizado con @donderinde." },
  "otra-cuenta": { titulo: "Autorizaste otra cuenta de X.", detalle: "Entrá a X con @donderinde y conectá de nuevo. No se guardó nada." },
  cancelada: { titulo: "Cancelaste la autorización en X.", detalle: "No se guardó nada." },
  vencida: { titulo: "La autorización no se pudo terminar.", detalle: "Tardó más de 10 minutos o se abrió en otro navegador. Probá de nuevo desde acá." },
  error: { titulo: "X no aceptó la conexión.", detalle: "Probá de nuevo en un rato. Si sigue, revisá en console.x.com que la URL de devolución sea la de Rinde." },
};

export function ConexionX({ resultado }: { resultado: string | null }) {
  const { sesion, carga, recargar } = useEstado<Estado>("/api/x");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function conectar() {
    setOcupado(true);
    setAviso(null);
    const error = await irAAutorizar("/api/x/conectar");
    if (error) {
      setAviso(error);
      setOcupado(false);
    }
  }

  async function desconectarCuenta() {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await pedir("/api/x", { method: "DELETE" });
      if (r.status === 200) await recargar();
      else setAviso(errorDe(r.cuerpo));
    } catch {
      setAviso(SIN_CONEXION);
    } finally {
      setOcupado(false);
    }
  }

  const previo = resultado ? RESULTADOS[resultado] : undefined;
  if (!(sesion.estado === "con" && carga.tipo === "listo")) return <Acceso sesion={sesion} carga={carga} />;

  const { cuenta, configurada, conexion } = carga.estado;
  return (
    <div className="flex flex-col gap-6">
      {previo && <AvisoResultado {...previo} />}
      <section className={CAJA} aria-live="polite">
        {!configurada ? (
          <>
            <h2 className="text-h3">Falta configurar la app de X</h2>
            <p className="mt-2 max-w-xl text-text-2">Cargá X_CLIENT_ID y X_CLIENT_SECRET en Vercel (Settings → Environment Variables) y volvé a publicar el sitio.</p>
          </>
        ) : conexion ? (
          <>
            <h2 className="text-h3">{conexion.usuario ? `Conectada como @${conexion.usuario}` : "Conectada"}</h2>
            <p className="mt-2 text-text-2">
              Desde el {fechaCorta(conexion.conectada)}.{!conexion.usuario && ` Sin confirmar que sea @${cuenta}.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variante="fantasma" onClick={desconectarCuenta} disabled={ocupado}>
                Desconectar
              </Button>
              <Button variante="secundario" onClick={conectar} disabled={ocupado}>
                Conectar de nuevo
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-h3">@{cuenta} no está conectada</h2>
            <p className="mt-2 max-w-xl text-text-2">
              Te lleva a X para que la cuenta le dé permiso a Rinde de publicar. Antes, fijate de estar dentro de X con @{cuenta} y no con tu cuenta personal.
            </p>
            <Button variante="primario" onClick={conectar} disabled={ocupado} className="mt-6" flecha>
              Conectar @{cuenta}
            </Button>
          </>
        )}
        {aviso && <p role="alert" className="mt-4 text-chico text-loss">{aviso}</p>}
      </section>
      {configurada && conexion && <Publicar cuenta={cuenta} />}
    </div>
  );
}

function Publicar({ cuenta }: { cuenta: string }) {
  const [texto, setTexto] = useState("");
  const [paso, setPaso] = useState<"escribir" | "confirmar" | "enviando">("escribir");
  const [clave, setClave] = useState(() => crypto.randomUUID());
  const [hecho, setHecho] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const largo = largoParaX(texto.trim());
  const pasado = largo > LARGO_MAXIMO;

  async function enviar() {
    setPaso("enviando");
    setError(null);
    try {
      const r = await pedir("/api/x/publicar", { method: "POST", body: JSON.stringify({ texto, clave }) });
      if (r.status === 201 && typeof r.cuerpo.url === "string") {
        setHecho(r.cuerpo.url);
        setTexto("");
        setClave(crypto.randomUUID());
      } else setError(errorDe(r.cuerpo));
    } catch {
      setError("No pudimos conectarnos. Revisá tu conexión: puede que el post se haya publicado igual.");
    }
    setPaso("escribir");
  }

  return (
    <section className={CAJA}>
      <h2 className="text-h3">Publicar por la API</h2>
      <p className="mt-2 max-w-xl text-text-2">Sale al momento en @{cuenta}. Cada post cuesta US$ 0,015 del crédito de la API.</p>
      <label className="mt-6 flex flex-col gap-2">
        <span className="sr-only">Texto del post</span>
        <textarea
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setHecho(null);
            if (paso === "confirmar") setPaso("escribir");
          }}
          rows={5}
          className={`${CAMPO} min-h-36 resize-y py-3 leading-6`}
          placeholder="Lo que vas a publicar"
        />
        <span className="flex flex-wrap justify-between gap-3 text-micro">
          <span>{tieneLink(texto) ? "Lleva un link: X lo cobra US$ 0,20 en vez de US$ 0,015." : "Sin links en el texto."}</span>
          <span className={`tabular shrink-0 ${pasado ? "text-loss" : ""}`}>
            {numero(largo, 0)} / {LARGO_MAXIMO}
          </span>
        </span>
      </label>
      {paso === "confirmar" ? (
        <div className="mt-6 flex flex-wrap items-center gap-3" role="group" aria-label="Confirmar publicación">
          <p className="w-full font-medium">¿Lo publicás ahora? Queda público en X.</p>
          <Button variante="primario" onClick={enviar}>
            Sí, publicar
          </Button>
          <Button variante="fantasma" onClick={() => setPaso("escribir")}>
            Volver
          </Button>
        </div>
      ) : (
        <Button variante="primario" className="mt-6" onClick={() => setPaso("confirmar")} disabled={!texto.trim() || pasado || paso === "enviando"}>
          {paso === "enviando" ? "Publicando…" : `Publicar en @${cuenta}`}
        </Button>
      )}
      {hecho && (
        <p className="mt-4 text-chico" role="status">
          Publicado.{" "}
          <a href={hecho} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            Ver el post
          </a>
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-chico text-loss">{error}</p>}
    </section>
  );
}
