import { PAGINAS } from "./reglas";

/**
 * Las respuestas de Rindecito llegan como texto con un poco de formato: párrafos, listas con guiones, **negrita** y
 * rutas del sitio (/pesos/lecaps, /activo/GGAL). Esto las parte en bloques para dibujarlas sin usar HTML del modelo.
 * Solo se vuelven link las rutas que existen.
 */

export type Pedazo = { tipo: "texto"; texto: string } | { tipo: "negrita"; texto: string } | { tipo: "ruta"; ruta: string };
export type Bloque = { tipo: "parrafo"; pedazos: Pedazo[] } | { tipo: "lista"; ordenada: boolean; items: Pedazo[][] };

const RUTA = /(?<![\w/.])\/(?:activo\/[A-Za-z0-9.]{1,12}|[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*)/g;

export function rutaValida(ruta: string): boolean {
  return Object.hasOwn(PAGINAS, ruta) || /^\/activo\/[A-Z0-9]+(?:\.[A-Z0-9]+)?$/.test(ruta);
}

function conRutas(texto: string, salida: Pedazo[]) {
  let desde = 0;
  for (const m of texto.matchAll(RUTA)) {
    // Un punto final no es parte de la ruta ("está en /activo/GGAL.").
    const ruta = m[0].replace(/\.+$/, "");
    if (!rutaValida(ruta)) continue;
    if (m.index > desde) salida.push({ tipo: "texto", texto: texto.slice(desde, m.index) });
    salida.push({ tipo: "ruta", ruta });
    desde = m.index + ruta.length;
  }
  if (desde < texto.length) salida.push({ tipo: "texto", texto: texto.slice(desde) });
}

/** "$ 1.000" y "24,5 %" no se cortan entre líneas: el espacio pasa a ser duro (como en el formato del sitio). */
export function espaciosDuros(texto: string): string {
  return texto.replace(/(US\$|\$) (?=[\d−-])/g, "$1\u00a0").replace(/(\d) %/g, "$1\u00a0%");
}

export function pedazos(linea: string): Pedazo[] {
  const salida: Pedazo[] = [];
  linea = espaciosDuros(linea);
  // Negrita cerrada; un "**" suelto (la respuesta todavía se está escribiendo) queda como texto sin los asteriscos.
  const partes = linea.split(/\*\*([^*]+)\*\*/g);
  partes.forEach((p, i) => {
    if (!p) return;
    if (i % 2 === 1) salida.push({ tipo: "negrita", texto: p });
    else conRutas(p.replace(/\*\*/g, ""), salida);
  });
  return salida;
}

const ITEM = /^\s*(?:[-•*]|(\d+)[.)])\s+/;

export function bloques(texto: string): Bloque[] {
  const salida: Bloque[] = [];
  for (const parrafo of texto.replace(/\r/g, "").split(/\n{2,}/)) {
    const lineas = parrafo.split("\n").filter((l) => l.trim() !== "");
    let suelto: string[] = [];
    const cerrarSuelto = () => {
      if (suelto.length) salida.push({ tipo: "parrafo", pedazos: pedazos(suelto.join(" ").trim()) });
      suelto = [];
    };
    for (const l of lineas) {
      const m = l.match(ITEM);
      if (!m) {
        suelto.push(l.replace(/^#+\s*/, ""));
        continue;
      }
      cerrarSuelto();
      const ordenada = m[1] !== undefined;
      const ultimo = salida.at(-1);
      const item = pedazos(l.slice(m[0].length).trim());
      if (ultimo?.tipo === "lista" && ultimo.ordenada === ordenada) ultimo.items.push(item);
      else salida.push({ tipo: "lista", ordenada, items: [item] });
    }
    cerrarSuelto();
  }
  return salida;
}
