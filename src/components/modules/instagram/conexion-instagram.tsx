"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Acceso, AvisoResultado, CAJA, CAMPO, errorDe, irAAutorizar, pedir, SIN_CONEXION, useEstado } from "@/components/modules/admin/panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/estados";
import { fechaCorta, numero } from "@/lib/format";

/** Panel interno del equipo: conectar la cuenta de Rinde en Instagram, ver cómo está y publicar el dólar del día. */

type Estado = { cuenta: string; configurada: boolean; conexion: { usuario: string; conectada: string; vence: string } | null };
type Borrador = { caption: string; alt: string; imagen: string };

const CAPTION_MAXIMO = 2200;

const RESULTADOS: Record<string, { titulo: string; detalle: string }> = {
  conectada: { titulo: "Listo: la cuenta quedó conectada.", detalle: "Ya se puede publicar por la API. El permiso se renueva solo." },
  "otra-cuenta": { titulo: "Autorizaste otra cuenta de Instagram.", detalle: "Entrá a Instagram con @donde.rinde y conectá de nuevo. No se guardó nada." },
  cancelada: { titulo: "Cancelaste la autorización en Instagram.", detalle: "No se guardó nada." },
  vencida: { titulo: "La autorización no se pudo terminar.", detalle: "Tardó más de 10 minutos o se abrió en otro navegador. Probá de nuevo desde acá." },
  error: { titulo: "Instagram no aceptó la conexión.", detalle: "Revisá que @donde.rinde sea una cuenta profesional y esté sumada a la app en developers.facebook.com. Después, probá de nuevo." },
};

export function ConexionInstagram({ resultado }: { resultado: string | null }) {
  const { sesion, carga, recargar } = useEstado<Estado>("/api/instagram");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function conectar() {
    setOcupado(true);
    setAviso(null);
    const error = await irAAutorizar("/api/instagram/conectar");
    if (error) {
      setAviso(error);
      setOcupado(false);
    }
  }

  async function desconectarCuenta() {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await pedir("/api/instagram", { method: "DELETE" });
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
            <h2 className="text-h3">Falta configurar la app de Instagram</h2>
            <p className="mt-2 max-w-xl text-text-2">Cargá INSTAGRAM_APP_ID e INSTAGRAM_APP_SECRET en Vercel (Settings → Environment Variables) y volvé a publicar el sitio.</p>
          </>
        ) : conexion ? (
          <>
            <h2 className="text-h3">Conectada como @{conexion.usuario}</h2>
            <p className="mt-2 text-text-2">
              Desde el {fechaCorta(conexion.conectada)}. El permiso vence el {fechaCorta(conexion.vence)} y se renueva solo los lunes.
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
              Te lleva a Instagram para que la cuenta le dé permiso a Rinde de publicar. Antes, fijate de estar dentro de Instagram con @{cuenta} y no con tu cuenta personal.
            </p>
            <Button variante="primario" onClick={conectar} disabled={ocupado} className="mt-6" flecha>
              Conectar @{cuenta}
            </Button>
          </>
        )}
        {aviso && <p role="alert" className="mt-4 text-chico text-loss">{aviso}</p>}
      </section>
      {configurada && conexion && <PublicarDolar cuenta={conexion.usuario} />}
    </div>
  );
}

function PublicarDolar({ cuenta }: { cuenta: string }) {
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [caption, setCaption] = useState("");
  const [errorBorrador, setErrorBorrador] = useState<string | null>(null);
  const [paso, setPaso] = useState<"escribir" | "confirmar" | "enviando">("escribir");
  const [hecho, setHecho] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vivo = true;
    void pedir("/api/instagram/borrador?plantilla=dolar")
      .then((r) => {
        if (!vivo) return;
        if (r.status === 200) {
          const b = r.cuerpo as unknown as Borrador;
          setBorrador(b);
          setCaption(b.caption);
          setErrorBorrador(null);
        } else setErrorBorrador(errorDe(r.cuerpo));
      })
      .catch(() => vivo && setErrorBorrador(SIN_CONEXION));
    return () => {
      vivo = false;
    };
  }, [version]);

  async function enviar() {
    setPaso("enviando");
    setError(null);
    try {
      const r = await pedir("/api/instagram/publicar", { method: "POST", body: JSON.stringify({ plantilla: "dolar", caption }) });
      if (r.status === 201 && typeof r.cuerpo.url === "string") setHecho(r.cuerpo.url);
      else setError(errorDe(r.cuerpo));
    } catch {
      setError("No pudimos conectarnos. Revisá la cuenta en Instagram antes de reintentar: puede que se haya publicado igual.");
    }
    setPaso("escribir");
  }

  const largo = [...caption.trim()].length;
  const pasado = largo > CAPTION_MAXIMO;

  return (
    <section className={CAJA}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-h3">El dólar de hoy</h2>
        <Button
          variante="fantasma"
          tamano="sm"
          onClick={() => {
            setBorrador(null);
            setHecho(null);
            setVersion((v) => v + 1);
          }}
          disabled={paso === "enviando"}
        >
          Actualizar
        </Button>
      </div>
      <p className="mt-2 max-w-xl text-text-2">Una placa con el MEP, la brecha, el oficial, el blue y el cripto. Al publicar, la imagen se arma de nuevo con el dato de ese momento.</p>
      {errorBorrador ? (
        <p role="alert" className="mt-6 text-chico text-loss">{errorBorrador}</p>
      ) : !borrador ? (
        <div className="mt-6 flex flex-col gap-4 sm:flex-row" aria-busy>
          <Skeleton className="aspect-[4/5] w-full max-w-64 rounded-(--radius-card)" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
          <Image src={borrador.imagen} alt={borrador.alt} width={1080} height={1350} unoptimized className="h-auto w-full max-w-64 rounded-(--radius-card) border border-border" />
          <label className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="sr-only">Texto del post</span>
            <textarea
              value={caption}
              onChange={(e) => {
                setCaption(e.target.value);
                setHecho(null);
                if (paso === "confirmar") setPaso("escribir");
              }}
              rows={12}
              className={`${CAMPO} min-h-64 resize-y py-3 leading-6`}
            />
            <span className="flex flex-wrap justify-between gap-3 text-micro">
              <span>Los links en el texto no se pueden tocar en Instagram: van en la bio.</span>
              <span className={`tabular shrink-0 ${pasado ? "text-loss" : ""}`}>
                {numero(largo, 0)} / {numero(CAPTION_MAXIMO, 0)}
              </span>
            </span>
          </label>
        </div>
      )}
      {borrador &&
        (paso === "confirmar" ? (
          <div className="mt-6 flex flex-wrap items-center gap-3" role="group" aria-label="Confirmar publicación">
            <p className="w-full font-medium">¿Lo publicás ahora? Queda público en Instagram.</p>
            <Button variante="primario" onClick={enviar}>
              Sí, publicar
            </Button>
            <Button variante="fantasma" onClick={() => setPaso("escribir")}>
              Volver
            </Button>
          </div>
        ) : (
          <Button variante="primario" className="mt-6" onClick={() => setPaso("confirmar")} disabled={!caption.trim() || pasado || paso === "enviando"}>
            {paso === "enviando" ? "Publicando…" : `Publicar en @${cuenta}`}
          </Button>
        ))}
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
