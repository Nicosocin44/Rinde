import { TARIFARIOS_BROKERS } from "@data/ar/comisiones-brokers";
import { proveedorPorId } from "@data/ar/proveedores";
import { teaDesdeTna } from "@/lib/calculos";
import { tnaNetaCaucion } from "@/lib/calculos/comisiones";
import type { OpcionPesos } from "@/lib/data/types";
import { GRUPOS_LUGAR, type GrupoLugar, type LugarConTasa } from "./donde";

/**
 * Todos los lugares donde se puede poner la plata de una meta, con lo que rinden hoy. Están todos, también los que
 * menos pagan: no es un ranking, es para que cada uno encuentre el suyo. Por eso van por nombre y no por tasa.
 */

const ORDEN = new Map(GRUPOS_LUGAR.map((g, i) => [g.grupo, i]));
/** De los plazos fijos va el de 30 días: el que se renueva todos los meses, como los aportes de una meta. */
const PLAZO_FIJO_DIAS = 30;

function grupoDe(proveedorId: string): GrupoLugar {
  switch (proveedorPorId(proveedorId)?.tipo) {
    case "billetera":
    case "exchange":
      return "billetera";
    case "broker":
      return "broker";
    case "banco":
      return "banco";
    default:
      return "fondo";
  }
}

/** "Cuenta Max hasta $1.000.000" → "Cuenta Max": el tope ya va aparte. */
const sinMonto = (t: string) => t.replace(/[\s,]*\b(de|desde|hasta) \$.*$/i, "").trim();

export function lugaresDeHoy(opciones: OpcionPesos[]): LugarConTasa[] {
  const lugares: LugarConTasa[] = [];
  const sumar = (o: OpcionPesos, nombre: string, grupo: GrupoLugar, cambios: Partial<LugarConTasa> = {}) =>
    lugares.push({
      id: o.id,
      nombre,
      tipo: o.tipo,
      tea: o.tea,
      // Solo lo que vence lleva plazo: los frascos se renuevan y no hay fecha que avisar.
      plazoDias: o.tipo === "plazo_fijo" || o.tipo === "lecap" || o.tipo === "caucion" ? o.plazoDias : null,
      grupo,
      proveedorId: o.proveedorId,
      tope: o.tope,
      condicion: o.condicionEspecial ? (o.condicion ?? null) : null,
      ...cambios,
    });

  const cuentas = opciones.filter((o) => (o.tipo === "billetera" || o.tipo === "cuenta") && !/personas jur/i.test(o.condicion ?? ""));
  for (const o of cuentas) {
    // Dos cuentas con el mismo nombre (Brubank) se distinguen por su detalle.
    const repetida = cuentas.some((x) => x !== o && x.nombre === o.nombre);
    const detalle = repetida && o.detalle ? sinMonto(o.detalle) : "";
    sumar(o, detalle ? `${o.nombre} · ${detalle}` : o.nombre, grupoDe(o.proveedorId));
  }

  for (const o of opciones) {
    if (o.tipo === "fci") {
      const p = proveedorPorId(o.proveedorId);
      const grupo = grupoDe(o.proveedorId);
      const fondo = p ? o.nombre.replace(` (${p.nombre})`, "") : o.nombre;
      // Se busca por la app o el banco ("Mercado Pago"), no por el nombre del fondo.
      sumar(o, p && grupo !== "fondo" ? `${p.nombre} · ${fondo}` : fondo, grupo);
    } else if (o.tipo === "plazo_fijo" && o.plazoDias === PLAZO_FIJO_DIAS) {
      sumar(o, `${o.nombre} · Plazo fijo a ${o.plazoDias} días`, grupoDe(o.proveedorId));
    } else if (o.tipo === "caucion" && o.plazoDias) {
      // La caución es la misma en todos los brokers; lo que cambia es la comisión. Va lo que te queda.
      for (const t of TARIFARIOS_BROKERS) {
        const p = proveedorPorId(t.proveedorId);
        const comision = t.comisiones.caucion;
        if (!p || !comision) continue;
        const neta = tnaNetaCaucion(o.tna, comision);
        if (neta > 0) sumar(o, `${p.nombre} · Caución a ${o.plazoDias} días`, "broker", { id: `${o.id}@${p.id}`, proveedorId: p.id, tea: teaDesdeTna(neta, o.plazoDias).toNumber() });
      }
    } else if (o.tipo === "lecap") {
      sumar(o, o.nombre, "letra");
    }
  }

  // "Ualá" a secas, si ahí también hay un fondo o un plazo fijo, es la cuenta: que se note cuál es cuál.
  for (const l of lugares) {
    const p = proveedorPorId(l.proveedorId);
    if ((l.tipo === "billetera" || l.tipo === "cuenta") && l.nombre === p?.nombre && lugares.some((x) => x !== l && x.proveedorId === l.proveedorId)) l.nombre = `${l.nombre} · Cuenta remunerada`;
  }

  const porGrupo = (a: LugarConTasa, b: LugarConTasa) => ORDEN.get(a.grupo)! - ORDEN.get(b.grupo)!;
  return lugares.sort((a, b) => porGrupo(a, b) || (a.grupo === "letra" ? (a.plazoDias ?? 0) - (b.plazoDias ?? 0) : 0) || a.nombre.localeCompare(b.nombre, "es", { numeric: true }));
}

const plano = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Palabras que no nombran a nadie: con ellas solas no se busca. */
const GENERICAS = new Set(["banco", "billetera", "broker", "fondo", "caucion", "plazo fijo", "cuenta", "mercado"]);

/** "caución en IOL" pide solo la caución; "IOL" a secas, todo lo que hay ahí. */
const PRODUCTOS: [RegExp, (l: LugarConTasa) => boolean][] = [
  [/\bcaucion/, (l) => l.tipo === "caucion"],
  [/\bplazo fijo\b/, (l) => l.tipo === "plazo_fijo"],
  [/\b(fondo|fci|money market)\b/, (l) => l.tipo === "fci"],
  [/\bfrasco/, (l) => /frasco/i.test(l.nombre)],
];

/** Los lugares que nombra una persona ("la tengo en mercadopago"). Vacío = no lo conocemos o no tenemos su tasa. */
export function buscarLugares(texto: string, lugares: LugarConTasa[]): LugarConTasa[] {
  const t = plano(texto);
  if (!t || GENERICAS.has(t)) return [];
  const buscables = lugares.filter((l) => l.grupo !== "letra");
  const exacto = buscables.filter((l) => plano(l.nombre) === t);
  if (exacto.length) return exacto;

  const junto = t.replaceAll(" ", "");
  const nombrado = (nombre: string) => {
    const n = plano(nombre);
    if (n.length < 3 || GENERICAS.has(n)) return false;
    return ` ${t} `.includes(` ${n} `) || (n.length >= 5 && junto.includes(n.replaceAll(" ", "")));
  };
  /** "naranja" alcanza para Naranja X. Solo con el nombre que se ve: los nombres legales empiezan todos parecido. */
  const aMedias = (nombre: string) => t.length >= 4 && plano(nombre).startsWith(`${t} `);
  const encontrados = buscables.filter((l) => {
    const p = proveedorPorId(l.proveedorId);
    const nombres = p ? [p.nombre, p.nombre.replace(/^Banco (de |del )?/, ""), p.id, ...(p.alias ?? [])] : [];
    const visibles = l.nombre.split(" · ");
    return [...nombres, ...visibles].some(nombrado) || [p?.nombre ?? "", ...visibles].some(aMedias);
  });
  const pedido = PRODUCTOS.find(([patron]) => patron.test(t))?.[1];
  const delProducto = pedido ? encontrados.filter(pedido) : [];
  return delProducto.length ? delProducto : encontrados;
}
