import { cuentasDisponibles } from "./config";

/**
 * "Continuar con Google", sin cargar Supabase. Google vuelve directo a Rinde con un comprobante de quién es la persona, y
 * Supabase lo revisa y abre la sesión (`ingresarConGoogle`, en sesion.ts). La otra forma, que Google vuelva a Supabase,
 * muestra "continuar a xxxx.supabase.co" al pedir permiso: una dirección que nadie conoce, en un sitio de plata.
 *
 * Solo le pedimos el mail. Supabase une las cuentas por mail: quien ya entraba con un código encuentra lo suyo.
 */
const ID_GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/** Sin el ID de Google cargado, el botón no aparece y se ingresa con el mail, como siempre. */
export const ingresoConGoogle = cuentasDisponibles && Boolean(ID_GOOGLE);

/** Adónde vuelve Google. Tiene que estar cargada igual, letra por letra, en Google Cloud. */
export const RUTA_VUELTA = "/ingresar/google";

/** Desde dónde se tocó el botón: al volver, la persona sigue por ahí. */
export type Origen = "cuenta" | "cartera" | "pro";

/** Lo que se anota antes de ir a Google, para reconocer la vuelta: que sea de este navegador, de recién y una sola vez. */
export type Ida = { estado: string; nonce: string; volver: string; origen: Origen; vence: number };

const CLAVE_IDA = "rinde:google";
const DURA = 15 * 60_000;

/**
 * Las apps que abren los links adentro suyo (Instagram, Facebook, X, TikTok…). Google no deja ingresar desde ahí: el botón
 * terminaría en un error. En el iPhone, Rinde instalado se parece a una de esas apps, pero ahí sí funciona.
 */
export function dentroDeOtraApp(agente: string, instalado = false): boolean {
  if (/Instagram|FBAN|FBAV|FB_IAB|Twitter|TikTok|musical_ly|Bytedance|LinkedInApp|Snapchat|Pinterest|\bLine\//i.test(agente)) return true;
  if (/Android/.test(agente)) return /; wv\)/.test(agente);
  return /iPhone|iPad|iPod/.test(agente) && !/Safari\//.test(agente) && !instalado;
}

/** Si acá se puede ofrecer. Solo en el navegador. */
export function puedeIngresarConGoogle(): boolean {
  if (!ingresoConGoogle) return false;
  const instalado = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
  return !dentroDeOtraApp(navigator.userAgent, instalado);
}

/** A Google va la huella del nonce y a Supabase el original: así comprueba que el comprobante se pidió para este ingreso. */
export async function huella(texto: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function direccionDeGoogle(p: { id: string; origen: string; estado: string; huellaNonce: string }): string {
  const q = new URLSearchParams({
    client_id: p.id,
    redirect_uri: p.origen + RUTA_VUELTA,
    response_type: "id_token",
    scope: "openid email",
    state: p.estado,
    nonce: p.huellaNonce,
    prompt: "select_account",
    hl: "es-419",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

const alAzar = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Se va a Google. Si no se pudo (el navegador no deja guardar nada, por ejemplo), devuelve `false` y no se fue. */
export async function irAGoogle(origen: Origen): Promise<boolean> {
  try {
    const { pathname, search } = window.location;
    // Si falló y prueba de nuevo desde la página de la vuelta, no tiene que volver a esa.
    const volver = pathname === RUTA_VUELTA ? "/" : pathname + search;
    const ida: Ida = { estado: alAzar(), nonce: alAzar(), volver, origen, vence: Date.now() + DURA };
    const direccion = direccionDeGoogle({ id: ID_GOOGLE!, origen: window.location.origin, estado: ida.estado, huellaNonce: await huella(ida.nonce) });
    localStorage.setItem(CLAVE_IDA, JSON.stringify(ida));
    window.location.assign(direccion);
    return true;
  } catch {
    return false;
  }
}

/** La ida anotada. La borra: cada vuelta sirve una sola vez. */
export function tomarIda(): Ida | null {
  try {
    const crudo = localStorage.getItem(CLAVE_IDA);
    localStorage.removeItem(CLAVE_IDA);
    return crudo ? (JSON.parse(crudo) as Ida) : null;
  } catch {
    return null;
  }
}

export type Vuelta = { tipo: "listo"; comprobante: string; ida: Ida } | { tipo: "cancelo"; ida: Ida } | { tipo: "error" };

/** Lee lo que trajo Google después del "#". Si no es la respuesta a una ida de este navegador, no se usa. */
export function leerVuelta(resto: string, ida: Ida | null, ahora = Date.now()): Vuelta {
  const p = new URLSearchParams(resto.replace(/^#/, ""));
  if (!ida || ida.vence < ahora || p.get("state") !== ida.estado) return { tipo: "error" };
  if (p.get("error") === "access_denied") return { tipo: "cancelo", ida };
  const comprobante = p.get("id_token");
  return comprobante ? { tipo: "listo", comprobante, ida } : { tipo: "error" };
}
