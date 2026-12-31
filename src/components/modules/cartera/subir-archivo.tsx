"use client";

import { ChevronDown, Download, FileUp, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProviderMark } from "@/components/ui/provider-mark";
import { planillaModelo } from "@/lib/cartera/importar";
import { cn } from "@/lib/cn";

/**
 * Brokers argentinos. Balanz tiene lector propio (probado con archivos reales); el resto se lee con las columnas que
 * indica el usuario la primera vez (y que se recuerdan). Cocos publica cómo exportar; los demás, no: pasos generales.
 */
const BROKERS = [
  { id: "balanz", nombre: "Balanz" },
  { id: "cocos", nombre: "Cocos" },
  { id: "iol", nombre: "IOL" },
  { id: "ppi", nombre: "PPI" },
  { id: "bullmarket", nombre: "Bull Market" },
  { id: "allaria", nombre: "Allaria" },
  { id: "sbs", nombre: "SBS" },
  { id: "adcap", nombre: "Adcap" },
  { id: "otro", nombre: "Otro" },
] as const;

export type Broker = (typeof BROKERS)[number]["id"];

/** Para las notas y los textos: el nombre, o "tu broker" si no lo dijo. */
export const nombreBroker = (b: Broker | null) => (b === null || b === "otro" ? "tu broker" : BROKERS.find((x) => x.id === b)!.nombre);

function bajar(contenido: string, nombre: string, tipo: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** El archivo de movimientos: primero dónde soltarlo; abajo, cómo se baja de cada broker y nuestra planilla. */
export function SubirArchivo({ trabajando, error, broker, onBroker, alElegir, alSoltar }: { trabajando: boolean; error: React.ReactNode; broker: Broker | null; onBroker: (b: Broker) => void; alElegir: () => void; alSoltar: (archivos: File[]) => void }) {
  const [arrastrando, setArrastrando] = useState(false);
  const [planilla, setPlanilla] = useState(false);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={alElegir}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastrando(true);
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastrando(false);
            alSoltar([...e.dataTransfer.files]);
          }}
          disabled={trabajando}
          data-testid="elegir-archivo"
          className={cn(
            "flex flex-col items-center gap-2 rounded-(--radius-card) border-2 border-dashed px-4 py-9 text-center transition-colors",
            arrastrando ? "border-accent bg-accent-soft" : "border-border-strong hover:bg-surface-2",
          )}
        >
          <FileUp aria-hidden strokeWidth={1.5} className="size-7" />
          <span className="font-display text-[18px] font-semibold tracking-[-0.01em]">{trabajando ? "Leyendo…" : "Elegí el archivo"}</span>
          <span className="text-chico text-text-2">
            Excel (.xlsx) o CSV<span className="hidden sm:inline">. También podés arrastrarlo acá</span>. Podés subir varios.
          </span>
        </button>
        {error}
        <p className="flex items-start gap-2 text-chico text-text-2">
          <ShieldCheck aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" />
          Se lee en tu navegador: no lo subimos a ningún lado. Antes de guardar, revisás todo.
        </p>
      </div>

      <section aria-labelledby="titulo-como-bajarlo" className="flex flex-col gap-3">
        <h3 id="titulo-como-bajarlo" className="font-display text-[19px] font-semibold tracking-[-0.01em]">
          ¿Cómo lo bajo de mi broker?
        </h3>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tu broker">
          {BROKERS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={broker === o.id}
              onClick={() => onBroker(o.id)}
              className={cn(
                "presionable flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-(--radius-control) border px-2 py-2 text-[14px] leading-[18px] font-medium transition-colors sm:justify-start sm:px-3 sm:text-[15px]",
                broker === o.id ? "border-text bg-surface-2" : "border-border bg-surface hover:border-border-strong",
              )}
            >
              {o.id !== "otro" && <ProviderMark proveedorId={o.id} tamano={24} className="max-[389px]:hidden" />}
              <span className="min-w-0">{o.nombre}</span>
            </button>
          ))}
        </div>
        {broker && <Pasos broker={broker} />}
      </section>

      <section className="border-t border-border">
        <button type="button" aria-expanded={planilla} onClick={() => setPlanilla(!planilla)} className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left text-[15px] font-medium" data-testid="abrir-planilla">
          ¿Tu broker no te da un archivo? Usá nuestra planilla
          <ChevronDown aria-hidden strokeWidth={1.75} className={cn("size-5 shrink-0 text-text-3 transition-transform duration-(--duration-base)", planilla && "rotate-180")} />
        </button>
        {planilla && <Planilla />}
      </section>
    </div>
  );
}

const Fuerte = ({ children }: { children: React.ReactNode }) => <span className="font-semibold text-text">{children}</span>;

function Pasos({ broker }: { broker: Broker }) {
  const clase = "flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-[22px] text-text-2 marker:text-text-3";
  if (broker === "balanz") {
    return (
      <ol className={clase} data-testid="pasos-balanz">
        <li>
          En la web de Balanz, entrá a <Fuerte>Movimientos</Fuerte> y elegí la fecha <Fuerte>desde tu primera compra</Fuerte>.
        </li>
        <li>
          Tocá exportar a <Fuerte>Excel</Fuerte> y subilo acá.
        </li>
        <li>
          Si no llega hasta tu primera compra, sumá también el Excel de <Fuerte>Mis instrumentos</Fuerte>: de lo que falte alguna compra, usamos el precio promedio.
        </li>
        <li className="list-none text-chico">Leemos CEDEARs y acciones. Los bonos, las letras y los fondos se cargan a mano o con la planilla.</li>
      </ol>
    );
  }
  return (
    <ol className={clase} data-testid="pasos-broker">
      {broker === "cocos" ? (
        <li>
          En la web de Cocos (app.cocos.capital), entrá a <Fuerte>Actividad</Fuerte>, tocá el ícono de descarga (arriba a la derecha) y elegí <Fuerte>CSV</Fuerte>, desde tu primera compra.
        </li>
      ) : (
        <li>
          En la web de {nombreBroker(broker)}, buscá <Fuerte>Movimientos</Fuerte> u <Fuerte>Operaciones</Fuerte> (a veces están en el estado de cuenta) y bajalos en Excel o CSV, desde tu primera compra.
        </li>
      )}
      <li>
        Subilo acá. La primera vez te preguntamos <Fuerte>qué es cada columna</Fuerte>; después lo recordamos.
      </li>
      <li className="list-none text-chico">Leemos CEDEARs, acciones y LECAPs. Los depósitos y retiros no se suman: la cartera cuenta lo que compraste, no el saldo.</li>
    </ol>
  );
}

function Planilla() {
  return (
    <div className="flex flex-col gap-5 pb-2">
      <p className="text-[15px] leading-[22px] text-text-2">Bajala, poné una fila por cada compra o venta y subila acá arriba. Se abre con Excel o Google Sheets.</p>
      <Button variante="secundario" tamano="sm" className="self-start" onClick={() => bajar(planillaModelo(), "planilla-cartera.csv", "text/csv;charset=utf-8")}>
        <Download />
        Bajar la planilla
      </Button>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-chico">
        <dt className="font-medium">fecha</dt>
        <dd className="text-text-2">10/03/2026</dd>
        <dt className="font-medium">tipo_movimiento</dt>
        <dd className="text-text-2">compra, venta, deposito, retiro, cupon, dividendo o interes</dd>
        <dt className="font-medium">tipo_activo</dt>
        <dd className="text-text-2">cedear, accion, bono, lecap, cripto, billetera, plazo_fijo o dolares</dd>
        <dt className="font-medium">ticker o activo</dt>
        <dd className="text-text-2">El ticker (AAPL, AL30, BTC) o, en billeteras y plazos fijos, el nombre (Mercado Pago, Galicia)</dd>
        <dt className="font-medium">cantidad y precio</dt>
        <dd className="text-text-2">En billeteras y plazos fijos, cantidad es el monto. Bonos y LECAPs: precio por cada 100 nominales. CEDEARs y acciones en pesos; bonos y cripto en dólares.</dd>
        <dt className="font-medium">Opcionales</dt>
        <dd className="text-text-2">comision, nota, tna (billeteras y plazos fijos, en %) y vencimiento (plazos fijos)</dd>
      </dl>
      <p className="text-chico text-text-2">¿Tenés una copia que bajaste de Rinde? El CSV se suma igual que la planilla; la copia completa (.json) reemplaza toda tu cartera.</p>
    </div>
  );
}
