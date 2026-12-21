/**
 * Cuándo cambió de verdad cada página, para el mapa del sitio (`lastmod`). Google usa esa fecha solo si es confiable:
 * si la página dice que cambió y no cambió, deja de mirarla en todo el sitio. Por eso sale del dato que muestra la página
 * (la última rueda, el último precio del dólar, el último informe a la SEC) y, donde no hay una fecha así, no se pone.
 */
export type FechasDelMapa = {
  /** Hoy en Argentina: para lo que opera todos los días, también el fin de semana (cripto). */
  hoy: string;
  dolar?: string | null;
  historico?: string | null;
  /** El día de la última rueda de BYMA: CEDEARs, acciones, bonos, letras y opciones. */
  rueda?: string | null;
  cuentas?: string | null;
  fondos?: string | null;
  caucion?: string | null;
  noticias?: string | null;
  /** slug del inversor → cuándo presentó su último informe. */
  inversores?: Record<string, string>;
};

const ZONA = "America/Argentina/Buenos_Aires";

/** El día argentino de una fecha ("2026-12-17") o de un momento ("2026-12-18T01:30:00Z" → "2026-12-17"). */
export function diaDe(fecha: string | null | undefined): string | undefined {
  if (!fecha) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha;
  const d = new Date(fecha);
  return Number.isNaN(d.getTime()) ? undefined : new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d);
}

const masNueva = (...fechas: (string | undefined)[]) => fechas.filter((f): f is string => !!f).sort().at(-1);

export function fechaDeCambio(ruta: string, f: FechasDelMapa, esCripto: (ticker: string) => boolean): string | undefined {
  const dia = masNueva(cruda(ruta, f, esCripto));
  // Una fecha futura (un informe o una rueda mal fechados) no es creíble: mejor ninguna.
  return dia && dia <= f.hoy ? dia : undefined;
}

function cruda(ruta: string, f: FechasDelMapa, esCripto: (ticker: string) => boolean): string | undefined {
  const rueda = diaDe(f.rueda);
  if (ruta.startsWith("/activo/")) return esCripto(ruta.slice("/activo/".length)) ? f.hoy : rueda;
  if (ruta.startsWith("/mercados/inversores/")) return diaDe(f.inversores?.[ruta.slice("/mercados/inversores/".length)]);
  switch (ruta) {
    case "/":
      return masNueva(diaDe(f.dolar), rueda);
    case "/dolar":
    case "/dolar/comprar":
    case "/dolar/conversor":
      return diaDe(f.dolar);
    case "/dolar/historico":
      return diaDe(f.historico);
    case "/pesos/billeteras":
      return diaDe(f.cuentas);
    case "/pesos/fci":
      return diaDe(f.fondos);
    case "/pesos/caucion":
      return diaDe(f.caucion);
    case "/pesos/lecaps":
    case "/mercados":
    case "/mercados/acciones":
    case "/mercados/bonos":
    case "/mercados/opciones":
    case "/mercados/opciones/tasas":
    case "/mercados/opciones/estrategias":
      return rueda;
    case "/mercados/cripto":
      return f.hoy;
    case "/mercados/inversores":
      return masNueva(...Object.values(f.inversores ?? {}).map(diaDe));
    case "/noticias":
      return diaDe(f.noticias);
    default:
      return undefined;
  }
}
