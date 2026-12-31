import { BONOS_USD } from "@data/ar/bonos-usd";
import { LECAPS } from "@data/ar/lecaps";
import { ACCIONES_GENERAL, CEDEARS, PANEL_LIDER } from "@data/ar/mercados";
import { PROVEEDORES } from "@data/ar/proveedores";
import type { ItemBusqueda } from "@/components/shell/command-palette";
import { cargarMercados } from "@/lib/data/servicios/mercados";

export const dynamic = "force-dynamic";

/**
 * Índice de la paleta ⌘K y del comparador: instrumentos y proveedores. Los CEDEARs y acciones son todos los que cotizan
 * en BYMA (los de Mercados) más los de nuestras listas, que alcanzan si la fuente no responde. Se guarda una hora (un
 * minuto si faltó la fuente).
 */
export async function GET() {
  const m = await cargarMercados();
  const cedears = new Map(Object.entries(CEDEARS).map(([t, c]) => [t, c.nombre]));
  const acciones = new Map(Object.entries({ ...PANEL_LIDER, ...ACCIONES_GENERAL }));
  if (m.ok) {
    for (const c of m.data.cedears) cedears.set(c.ticker, c.nombre ?? cedears.get(c.ticker) ?? "");
    for (const a of m.data.acciones) acciones.set(a.ticker, a.nombre ?? acciones.get(a.ticker) ?? "");
  }
  const conNombre = (nombre: string, clase: string) => (nombre ? `${nombre} · ${clase}` : clase);
  const items: ItemBusqueda[] = [
    ...LECAPS.map((l) => ({ id: `l-${l.ticker}`, titulo: l.ticker, detalle: `${l.tipo} · vence ${l.vencimiento.split("-").reverse().join("/")}`, grupo: "Instrumentos" as const, href: `/activo/${l.ticker}`, claves: "lecap boncap letra" })),
    ...BONOS_USD.map((b) => ({ id: `b-${b.ticker}`, titulo: b.ticker, detalle: `${b.nombre} · ley ${b.ley === "Argentina" ? "local" : "NY"}`, grupo: "Instrumentos" as const, href: `/activo/${b.ticker}`, claves: "bono soberano dolares" })),
    ...[...cedears].map(([t, n]) => ({ id: `c-${t}`, titulo: t, detalle: conNombre(n, "CEDEAR"), grupo: "Instrumentos" as const, href: `/activo/${encodeURIComponent(t)}`, claves: "cedear" })),
    ...[...acciones].map(([t, n]) => ({ id: `a-${t}`, titulo: t, detalle: conNombre(n, "acción"), grupo: "Instrumentos" as const, href: `/activo/${t}`, claves: "accion" })),
    ...(
      [
        ["BTC", "Bitcoin"],
        ["ETH", "Ether"],
        ["USDT", "Tether"],
        ["USDC", "USD Coin"],
      ] as const
    ).map(([t, n]) => ({ id: `k-${t}`, titulo: t, detalle: `${n} · cripto`, grupo: "Instrumentos" as const, href: `/activo/${t}`, claves: `cripto ${n}` })),
    ...PROVEEDORES.filter((p) => p.tipo !== "p2p" && p.tipo !== "fondo").map((p) => ({
      id: `p-${p.id}`,
      titulo: p.nombre,
      detalle: { banco: "Banco", casa_de_cambio: "Casa de cambio", billetera: "Billetera", exchange: "Exchange cripto", p2p: "P2P", broker: "Broker", fondo: "" }[p.tipo],
      grupo: "Proveedores" as const,
      // Con aclaración (Cocos Bank), lo que mostramos suyo con ese nombre es el dólar.
      href: p.aclaracion ? "/dolar/comprar" : p.tipo === "exchange" ? "/dolar/comprar?activo=USDT" : p.tipo === "broker" ? "/pesos/fci" : p.tipo === "banco" ? "/pesos/plazo-fijo" : "/pesos/billeteras",
      claves: (p.alias ?? []).join(" "),
    })),
  ];
  return Response.json(items, { headers: { "Cache-Control": `public, s-maxage=${m.ok ? 3600 : 60}, stale-while-revalidate=86400` } });
}
