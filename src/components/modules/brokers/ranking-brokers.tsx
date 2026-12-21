"use client";

import Link from "next/link";
import { useState } from "react";
import { TARIFARIOS_BROKERS } from "@data/ar/comisiones-brokers";
import { proveedorPorId } from "@data/ar/proveedores";
import { DataTable, EtiquetaMejor, type Columna } from "@/components/ui/data-table";
import { ProviderMark } from "@/components/ui/provider-mark";
import { SegmentedControl } from "@/components/ui/segmented";
import { rankingBrokers, type ClaseOperacion, type Comision, type FilaRanking } from "@/lib/calculos/comisiones";
import { cn } from "@/lib/cn";
import { fechaCorta, porcentaje } from "@/lib/format";

const CLASES: { valor: ClaseOperacion; etiqueta: string }[] = [
  { valor: "acciones", etiqueta: "Acciones y CEDEARs" },
  { valor: "bonos", etiqueta: "Bonos" },
  { valor: "letras", etiqueta: "Letras" },
  { valor: "opciones", etiqueta: "Opciones" },
  { valor: "caucion", etiqueta: "Caución" },
];

/** Los derechos de mercado de BYMA, iguales en todos los brokers (según los tarifarios relevados). */
const DERECHOS: Record<ClaseOperacion, string> = {
  acciones: "alrededor de 0,05 % a 0,07 %",
  bonos: "0,01 %",
  letras: "0,001 %",
  opciones: "0,2 %",
  caucion: "0,045 % cada 90 días",
};

/** Plazos de letra para comparar (Cocos y SBS cobran las letras como tasa anual, prorrateada). */
const PLAZOS = ["30", "90", "180"] as const;

/** "0,45 % + IVA", "hasta 0,50 %", "1,5 % anual", o como lo publica el tarifario ("0,083 % mensual + IVA"). */
export function textoComision(c: Comision): string {
  return c.texto ?? `${c.hasta ? "hasta " : ""}${porcentaje(c.tasa, 2)}${c.anual ? " anual" : ""}${c.iva ? " + IVA" : ""}`;
}

const nombreDe = (id: string) => proveedorPorId(id)?.nombre ?? id;

/** "Cocos", "Cocos y SBS", "Cocos, SBS y PPI" */
const enLista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);

/** Cuándo se leyeron los tarifarios: "el 22 nov 2026" o, si fueron días distintos, "entre el 22 nov y el 23 nov 2026". */
const LEIDOS = (() => {
  const fechas = TARIFARIOS_BROKERS.map((t) => t.verificado).sort();
  const [primera, ultima] = [fechas[0]!, fechas.at(-1)!];
  return primera === ultima ? `el ${fechaCorta(primera, true)}` : `entre el ${fechaCorta(primera, false)} y el ${fechaCorta(ultima, true)}`;
})();

/**
 * Dónde comprar (o vender) y la comisión de cada broker, de la más barata a la más cara. Se ordena solo por la comisión
 * del broker con su IVA: los derechos de mercado son iguales en todos y van como nota. Nadie paga por estar arriba.
 *
 * - En la ficha de un activo: una clase fija (`clase`), y el link al comparador.
 * - En el comparador (`completo`): elegís la clase, el plazo de las letras y se ven la custodia, el plan y las fuentes.
 */
export function RankingBrokers({ clase: claseFija, dias: diasFijos, titulo, completo = false }: { clase?: ClaseOperacion; dias?: number; titulo?: string; completo?: boolean }) {
  const [claseElegida, setClase] = useState<ClaseOperacion>(claseFija ?? "acciones");
  const [plazo, setPlazo] = useState<(typeof PLAZOS)[number]>("90");
  const clase = claseFija ?? claseElegida;
  // La caución es siempre una tasa anual proporcional a los días, en todos los brokers: el orden no depende del plazo,
  // así que se compara a un año.
  const dias = clase === "letras" ? (diasFijos ?? Number(plazo)) : clase === "caucion" ? 365 : undefined;
  // El orden no depende del monto (todas las comisiones son un porcentaje): se calcula sobre $ 1.
  const filas = rankingBrokers(TARIFARIOS_BROKERS, clase, 1, dias);
  const conPlazo = clase === "letras" && diasFijos === undefined;
  const caucion = clase === "caucion";
  const anuales = filas.filter((f) => f.comision.anual).map((f) => nombreDe(f.tarifario.proveedorId));

  const columnas: Columna<FilaRanking>[] = [
    { id: "pos", encabezado: "#", ancho: "40px", celda: (_, i) => <span className={cn("tabular text-chico", i === 0 ? "font-semibold text-accent" : "text-text-3")}>{i + 1}</span> },
    {
      id: "broker",
      encabezado: "Broker",
      celda: (f, i) => (
        <span className="flex items-center gap-3">
          <ProviderMark proveedorId={f.tarifario.proveedorId} />
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-2 font-medium">
              {nombreDe(f.tarifario.proveedorId)}
              {i === 0 && <EtiquetaMejor />}
            </span>
            {completo && <span className="text-micro text-text-3">{f.tarifario.plan}</span>}
          </span>
        </span>
      ),
    },
    { id: "comision", encabezado: "Comisión", alineacion: "derecha", celda: (f) => <span className={cn("tabular", caucion ? "text-text-2" : "font-medium")}>{textoComision(f.comision)}</span> },
    // En caución cada broker la publica en otra unidad (mensual, cada 30 o 90 días, anual): se iguala a un año con IVA.
    ...(caucion
      ? [{ id: "anual", encabezado: "Por año, con IVA", alineacion: "derecha" as const, celda: (f: FilaRanking) => <span className="tabular font-medium">{f.comision.hasta ? "hasta " : ""}{porcentaje(f.efectiva, 2)}</span> }]
      : []),
    ...(completo
      ? [
          { id: "custodia", encabezado: "Custodia", solo: "desktop" as const, celda: (f: FilaRanking) => <span className="text-chico text-text-2">{f.tarifario.custodia}</span> },
          {
            id: "fuente",
            encabezado: "Tarifario",
            alineacion: "derecha" as const,
            solo: "desktop" as const,
            celda: (f: FilaRanking) => (
              <a href={f.tarifario.fuente.url} target="_blank" rel="noopener noreferrer" className="text-chico font-medium text-accent hover:underline">
                Ver
              </a>
            ),
          },
        ]
      : []),
  ];

  const Titulo = completo ? "h1" : "h2";
  return (
    <section aria-labelledby="donde-comprar" className={cn("flex flex-col gap-5", !completo && "mt-12 lg:mt-16")}>
      <div className="flex flex-col gap-1">
        {/* En /mercados/brokers es el título de la página (ahí no se marca ninguna solapa). */}
        <Titulo id="donde-comprar" className={completo ? "text-h2" : "text-h3"}>
          {titulo ?? "Cuánto cobra cada broker"}
        </Titulo>
        <p className={cn("max-w-2xl", completo ? "text-bajada" : "text-bajada-chica")}>
          {caucion ? "La comisión de cada broker por colocar en caución" : "La comisión de cada broker por comprar o vender"}, de la más barata a la más cara, con el IVA en la
          cuenta. Nadie paga por estar arriba.
        </p>
      </div>

      {(!claseFija || conPlazo) && (
        <div className="flex flex-wrap items-end gap-4">
          {!claseFija && (
            // En 375 px las cuatro opciones no entran: la franja se desliza de costado (como las solapas).
            <div className="carril -mx-4 max-w-[calc(100%+2rem)] overflow-x-auto px-4 sm:mx-0 sm:max-w-none sm:overflow-visible sm:px-0 sm:mask-none">
              <SegmentedControl etiqueta="Qué operás" tamano="sm" valor={claseElegida} onChange={setClase} opciones={CLASES} />
            </div>
          )}
          {conPlazo && <SegmentedControl etiqueta="Plazo de la letra" tamano="sm" valor={plazo} onChange={setPlazo} opciones={PLAZOS.map((p) => ({ valor: p, etiqueta: `${p} días` }))} />}
        </div>
      )}

      <DataTable
        etiqueta="Comisiones de los brokers"
        filas={filas}
        columnas={columnas}
        clave={(f) => f.tarifario.proveedorId}
        esMejor={(_, i) => i === 0}
        filaMovil={(f, i) => (
          <span className="flex items-center gap-3">
            <span className={cn("tabular w-4 text-chico", i === 0 ? "font-semibold text-accent" : "text-text-3")}>{i + 1}</span>
            <ProviderMark proveedorId={f.tarifario.proveedorId} />
            <span className="min-w-0 flex-1">
              {/* Si el nombre y "Mejor" no entran en una línea (Bull Market en el celular), "Mejor" baja: el nombre no se corta. */}
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] font-medium">
                <span className="truncate">{nombreDe(f.tarifario.proveedorId)}</span>
                {i === 0 && <EtiquetaMejor />}
              </span>
            </span>
            {caucion ? (
              <span className="text-right">
                <span className="tabular block text-[15px] font-medium">{f.comision.hasta ? "hasta " : ""}{porcentaje(f.efectiva, 2)} por año</span>
                <span className="tabular block text-micro">{textoComision(f.comision)}</span>
              </span>
            ) : (
              <span className="tabular text-right text-[15px] font-medium">{textoComision(f.comision)}</span>
            )}
          </span>
        )}
      />

      <div className="flex max-w-3xl flex-col gap-1 text-micro text-text-3">
        <p>
          Además, BYMA cobra los derechos de mercado ({DERECHOS[clase]} de lo que {caucion ? "colocás" : "operás"}{clase === "acciones" || clase === "opciones" || clase === "caucion" ? ", más IVA" : ""}), iguales en todos los brokers.{" "}
          {clase === "caucion"
            ? "La comisión de caución es anual y se cobra proporcional a los días: en una caución a 7 días, un 2 % anual cuesta 2 % × 7 ÷ 365 de lo que colocás. "
            : ""}
          Son las comisiones de quien opera online y recién empieza; con más volumen, algunos cobran menos.
          {clase === "letras" &&
            dias !== undefined &&
            anuales.length > 0 &&
            ` ${enLista(anuales)} ${anuales.length > 1 ? "cobran" : "cobra"} las letras como tasa anual, prorrateada: el orden es para una letra de ${dias} días.`}
        </p>
        {completo ? (
          <p>
            De los tarifarios oficiales de cada broker, leídos {LEIDOS}.
          </p>
        ) : (
          <p>
            <Link href="/mercados/brokers" className="font-medium text-accent hover:underline">
              Ver todas las comisiones y sus fuentes
            </Link>
          </p>
        )}
      </div>

      {completo && (
        <ul className="flex max-w-3xl flex-col gap-2 text-chico text-text-2">
          {filas
            .filter((f) => f.tarifario.nota)
            .map((f) => (
              <li key={f.tarifario.proveedorId}>
                <span className="font-medium text-text">{nombreDe(f.tarifario.proveedorId)}:</span> {f.tarifario.nota}
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
