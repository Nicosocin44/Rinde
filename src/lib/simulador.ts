import type { OpcionPesos } from "@/lib/data/types";
import { porcentaje } from "@/lib/format";

/**
 * Simulador de Pesos: además de la mejor opción de cada tipo, la persona puede elegir cualquier otra (una billetera,
 * un banco a un plazo, un fondo, una caución o una letra) y ver cuánto gana con esa. Acá se arma la lista para elegir
 * y la nota de cada opción elegida. Puro: se testea aparte.
 */

export const GRUPOS_SIMULADOR: { etiqueta: string; tipos: OpcionPesos["tipo"][] }[] = [
  { etiqueta: "Billeteras y cuentas", tipos: ["billetera", "cuenta"] },
  { etiqueta: "Fondos de dinero", tipos: ["fci"] },
  { etiqueta: "Plazo fijo", tipos: ["plazo_fijo"] },
  { etiqueta: "Caución", tipos: ["caucion"] },
  { etiqueta: "LECAPs y BONCAPs", tipos: ["lecap"] },
];

export type MejorDeTipo = { titulo: string; o: OpcionPesos; nota?: string };

/** La mejor opción de cada tipo para un plazo, sin las que piden condiciones. Los tipos que no tienen ninguna no aparecen. */
export function mejoresPorTipo(opciones: OpcionPesos[], dias: number): MejorDeTipo[] {
  const candidatas = opciones.filter((o) => !o.condicionEspecial);
  const mejorDe = (filtro: (o: OpcionPesos) => boolean) => candidatas.filter(filtro).sort((a, b) => b.tea - a.tea)[0] ?? null;
  const grupos: { titulo: string; o: OpcionPesos | null; nota?: string }[] = [
    { titulo: "Billetera o cuenta", o: mejorDe((o) => (o.tipo === "billetera" || o.tipo === "cuenta") && o.liquidez === "inmediata") },
    { titulo: "Fondo de dinero", o: mejorDe((o) => o.tipo === "fci") },
    { titulo: "Plazo fijo", o: mejorDe((o) => o.tipo === "plazo_fijo" && o.plazoDias !== null && o.plazoDias <= dias), nota: "renovándolo al mismo plazo" },
    { titulo: "Caución", o: mejorDe((o) => o.tipo === "caucion" && o.plazoDias !== null && o.plazoDias <= dias) },
    {
      titulo: "LECAP",
      o:
        candidatas
          .filter((o) => o.tipo === "lecap" && o.plazoDias !== null)
          .sort((a, b) => Math.abs((a.plazoDias ?? 0) - dias) - Math.abs((b.plazoDias ?? 0) - dias))[0] ?? null,
      nota: "la de vencimiento más parecido",
    },
  ];
  return grupos.filter((g): g is MejorDeTipo => g.o !== null);
}

/** Con qué abre el Simulador. */
export const SIMULADOR = { monto: 1_000_000, dias: 90 } as const;

/** Cómo se lee cada opción en la lista: lo que la distingue de las otras del mismo tipo, y su TEA. */
export function etiquetaOpcion(o: OpcionPesos): string {
  const tea = `${porcentaje(o.tea, 1)} TEA`;
  if (o.tipo === "plazo_fijo") return `${o.nombre} · ${o.plazoDias} días · ${tea}`;
  if (o.tipo === "caucion") return `${o.nombre} · ${tea}`;
  // Un mismo fondo puede tener varias clases: la clase es lo que las distingue.
  if (o.tipo === "fci") {
    const clase = o.detalle?.match(/Clase \S+/)?.[0];
    return `${o.nombre}${clase ? ` · ${clase}` : ""} · ${tea}`;
  }
  return `${o.nombre}${o.detalle ? ` · ${o.detalle}` : ""} · ${tea}`;
}

/**
 * Todas las opciones, por grupo: billeteras, fondos y bancos por nombre (para encontrarlos rápido), y la caución y las
 * letras por plazo. Incluye las que tienen condiciones especiales: si alguien quiere ver esa, que la vea (con aviso).
 */
export function opcionesParaElegir(opciones: OpcionPesos[]): { etiqueta: string; opciones: { id: string; etiqueta: string }[] }[] {
  const porNombre = (a: OpcionPesos, b: OpcionPesos) => a.nombre.localeCompare(b.nombre, "es") || (a.plazoDias ?? 0) - (b.plazoDias ?? 0) || etiquetaOpcion(a).localeCompare(etiquetaOpcion(b), "es");
  const porPlazo = (a: OpcionPesos, b: OpcionPesos) => (a.plazoDias ?? 0) - (b.plazoDias ?? 0);
  return GRUPOS_SIMULADOR.map((g) => ({
    etiqueta: g.etiqueta,
    opciones: opciones
      .filter((o) => g.tipos.includes(o.tipo))
      .sort(g.tipos.includes("caucion") || g.tipos.includes("lecap") ? porPlazo : porNombre)
      .map((o) => ({ id: o.id, etiqueta: etiquetaOpcion(o) })),
  })).filter((g) => g.opciones.length > 0);
}

/**
 * La aclaración de una opción elegida para el plazo simulado: si se renueva, si dura más (y no se puede sacar antes),
 * cuándo vence la letra y si la tasa pide condiciones. undefined si no hace falta aclarar nada.
 */
export function notaOpcion(o: OpcionPesos, dias: number): string | undefined {
  const partes: string[] = [];
  const plazo = o.plazoDias;
  if ((o.tipo === "plazo_fijo" || o.tipo === "caucion") && plazo) {
    if (plazo < dias) partes.push("renovándolo al mismo plazo");
    else if (plazo > dias) partes.push(`dura ${plazo} días: no se puede sacar antes`);
  }
  if (o.tipo === "lecap" && plazo) {
    if (plazo < dias) partes.push(`vence en ${plazo} días: después, reinvertida a la misma tasa`);
    else if (plazo > dias) partes.push(`vence en ${plazo} días: antes, la vendés a precio de mercado`);
    else partes.push(`vence en ${plazo} días`);
  }
  if (o.condicionEspecial) partes.push(o.condicion ? `con condiciones: ${o.condicion.charAt(0).toLowerCase()}${o.condicion.slice(1)}` : "con condiciones");
  return partes.length ? partes.join(" · ") : undefined;
}
