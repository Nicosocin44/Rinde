import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Activo, Movimiento } from "@/lib/calculos";

/**
 * Los avisos de la cartera de punta a punta, con una base de mentira en memoria: a quién se le manda, que no se repita y
 * que, si el mail falla, se reintente.
 */
type Fila = Record<string, unknown>;
const base = vi.hoisted(() => ({ tablas: {} as Record<string, Record<string, unknown>[]> }));
const enviar = vi.hoisted(() => vi.fn<(e: { para: string; asunto: string; texto: string }) => Promise<string>>());

/** Lo mínimo del cliente de Supabase que usa el proceso: filtros `eq`, rangos, altas sin pisar, cambios y bajas. */
function consulta(tabla: string) {
  const filtros: ((f: Fila) => boolean)[] = [];
  const valor = (f: Fila, campo: string) => {
    const [columna, clave] = campo.split("->>");
    return clave ? (f[columna!] as Fila)[clave] : f[campo];
  };
  let accion: () => Fila[] = () => filas().filter((f) => filtros.every((x) => x(f)));
  const filas = () => (base.tablas[tabla] ??= []);
  const q = {
    select: () => q,
    order: () => q,
    range: (d: number, h: number) => {
      const leer = accion;
      accion = () => leer().slice(d, h + 1);
      return q;
    },
    eq: (campo: string, v: unknown) => (filtros.push((f) => valor(f, campo) === v), q),
    upsert: (fila: Fila) => {
      accion = () => {
        if (filas().some((f) => f.user_id === fila.user_id && f.aviso === fila.aviso)) return [];
        filas().push({ ...fila });
        return [fila];
      };
      return q;
    },
    update: (cambios: Fila) => {
      const leer = accion;
      accion = () => leer().map((f) => Object.assign(f, cambios));
      return q;
    },
    delete: () => {
      const leer = accion;
      accion = () => {
        const fuera = new Set(leer());
        base.tablas[tabla] = filas().filter((f) => !fuera.has(f));
        return [];
      };
      return q;
    },
    then: (ok: (r: { data: Fila[]; error: null }) => unknown) => Promise.resolve({ data: accion(), error: null }).then(ok),
  };
  return q;
}

vi.mock("@/lib/pro/servidor", () => ({
  supabaseAdmin: () => ({ from: consulta, auth: { admin: { getUserById: async (id: string) => ({ data: { user: { email: `${id}@ejemplo.com` } }, error: null }) } } }),
}));
vi.mock("@/lib/informe/envio", () => ({ envioConfigurado: () => true, enviarMail: enviar }));
vi.mock("@/lib/informe/baja", async (original) => ({ ...(await original<typeof import("@/lib/informe/baja")>()), tokenDeBaja: async () => "token" }));
vi.mock("@/lib/data/servicios/cartera", () => ({
  cargarPreciosCartera: async () => ({
    actuales: {},
    historicos: {},
    mep: [["2026-12-18", 1665]],
    ipc: [],
    pf30: [],
    mejores: { liquida: { id: "m", nombre: "Brubank", proveedorId: "brubank", tipo: "billetera", tna: 0.22, tea: 0.246, tope: null }, a30: null, lecaps: [] },
    asOf: "",
  }),
}));

const { avisarCarteras } = await import("@/lib/avisos/proceso");

const LUNES = new Date("2026-12-21T13:00:00Z");
const mas = (dias: number) => new Date(LUNES.getTime() + dias * 86_400_000);
const cuenta: Activo = { id: "billetera:b", tipo: "billetera", nombre: "Broker", moneda: "ARS" };
const deposito: Movimiento = { id: "1", activoId: cuenta.id, fecha: "2026-10-01", tipo: "deposito", cantidad: "800000", precio: "1" };
const pf: Activo = { id: "plazo_fijo:1", tipo: "plazo_fijo", nombre: "PF", moneda: "ARS", tna: 0.2, inicio: "2026-11-24", vencimiento: "2026-12-24" };

function usuario(id: string, { pro = true, activos = [cuenta], movimientos = [deposito] }: { pro?: boolean; activos?: Activo[]; movimientos?: Movimiento[] } = {}) {
  base.tablas.suscripciones!.push({ user_id: id, origen: "codigo", estado: "activa", vence: pro ? null : "2026-01-01T00:00:00Z", mp_preapproval_id: null, codigo: "X" });
  base.tablas.cartera_activos!.push(...activos.map((a) => ({ user_id: id, id: a.id, datos: a })));
  base.tablas.cartera_movimientos!.push(...movimientos.map((m) => ({ user_id: id, id: m.id, datos: m })));
}
const paraQuien = () => enviar.mock.calls.map(([e]) => e.para);

beforeEach(() => {
  base.tablas = { suscripciones: [], avisos_mail: [], cartera_activos: [], cartera_movimientos: [], cartera_avisos: [], alertas: [] };
  enviar.mockReset().mockResolvedValue("id");
});

describe("avisos de la cartera por mail", () => {
  it("solo a quien tiene Pro vigente, cartera en su cuenta y el aviso encendido", async () => {
    usuario("con");
    usuario("sin-pro", { pro: false });
    usuario("apagado");
    base.tablas.avisos_mail!.push({ user_id: "apagado", cartera: false }, { user_id: "con", cartera: true });
    usuario("vacia", { activos: [], movimientos: [] });
    expect(await avisarCarteras(LUNES)).toEqual({ usuarios: 2, conCartera: 1, mails: 1, avisos: 1, fallidos: 0 });
    expect(paraQuien()).toEqual(["con@ejemplo.com"]);
    expect(enviar.mock.calls[0]![0].asunto).toBe("Tenés plata que podría rendir más");
  });

  it("no repite: ni en la misma corrida dos veces, ni al otro día, ni antes de 30 días", async () => {
    usuario("con");
    await Promise.all([avisarCarteras(LUNES), avisarCarteras(LUNES)]);
    expect(enviar).toHaveBeenCalledTimes(1);
    await avisarCarteras(mas(1));
    await avisarCarteras(mas(29));
    expect(enviar).toHaveBeenCalledTimes(1);
    await avisarCarteras(mas(30));
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("si el mail falla, no queda anotado y sale al día siguiente", async () => {
    usuario("con");
    vi.spyOn(console, "error").mockImplementation(() => {});
    enviar.mockRejectedValueOnce(new Error("Resend respondió 500"));
    expect(await avisarCarteras(LUNES)).toMatchObject({ mails: 0, fallidos: 1 });
    expect(base.tablas.cartera_avisos).toEqual([]);
    expect(await avisarCarteras(mas(1))).toMatchObject({ mails: 1, fallidos: 0 });
  });

  it("si falla la segunda vez que se manda, vuelve a la fecha anterior", async () => {
    usuario("con");
    vi.spyOn(console, "error").mockImplementation(() => {});
    await avisarCarteras(LUNES);
    enviar.mockRejectedValueOnce(new Error("x"));
    await avisarCarteras(mas(30));
    expect(base.tablas.cartera_avisos).toEqual([{ user_id: "con", aviso: "liquidez-billetera:b", enviado: LUNES.toISOString() }]);
  });

  it("un vencimiento sale aunque haya habido otro mail en la semana, salvo que ya tenga esa alerta", async () => {
    const conPlazoFijo = { activos: [pf], movimientos: [{ ...deposito, activoId: pf.id, fecha: "2026-11-24" }] };
    usuario("a", conPlazoFijo);
    usuario("b", conPlazoFijo);
    base.tablas.cartera_avisos!.push(...["a", "b"].map((u) => ({ user_id: u, aviso: "liquidez-x", enviado: mas(-2).toISOString() })));
    base.tablas.alertas!.push({ user_id: "b", id: "1", activa: true, datos: { tipo: "vencimiento" } });
    await avisarCarteras(LUNES);
    expect(paraQuien()).toEqual(["a@ejemplo.com"]);
    expect(enviar.mock.calls[0]![0].asunto).toBe("Tu plazo fijo vence el jueves");
  });
});
