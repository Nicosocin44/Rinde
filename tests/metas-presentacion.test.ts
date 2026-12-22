import { describe, expect, it } from "vitest";
import { evaluarMeta, sumarMeses, type Meta } from "@/lib/calculos";
import { avanceEnTexto, comoVenis, mensajeDeAporte } from "@/lib/metas/estado";
import { iconoDeMeta } from "@/lib/metas/iconos";
import { DOLARES_GUARDADOS, SIN_INVERTIR } from "@/lib/metas/instrumentos";
import { ordenarMetas } from "@/lib/metas/orden";
import { planDeMeta } from "@/lib/metas/plan";

const HOY = "2026-12-22";
/** Sin tasas ni inflación: las cuentas se hacen de cabeza. */
const CTX = { teaReferencia: 0, inflacionMensual: 0 };
const nb = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
const meta = (o: Partial<Meta>): Meta => ({
  id: "m", nombre: "Viaje", moneda: "ARS", objetivo: 1_200_000, fechaObjetivo: sumarMeses(HOY, 10), aporteMensual: 100_000, teaManual: null, creada: HOY,
  aportes: [{ id: "a", fecha: HOY, monto: 200_000, instrumento: SIN_INVERTIR }], ajustes: [], ...o,
});
const venis = (m: Meta) => {
  const e = evaluarMeta(m, CTX, HOY);
  const c = comoVenis(m, e, HOY, planDeMeta(m, e, CTX, HOY).hitos);
  return { ...c, titulo: nb(c.titulo), detalle: nb(c.detalle), corto: nb(c.corto) };
};

describe("Metas · cómo venís", () => {
  it("llega a tiempo: vas bien, y el próximo hito con su mes", () => {
    // Faltan 1.000.000 en 10 meses: 100.000 por mes justos. Hoy va por 200.000; el 25 % (300.000) es el mes que viene.
    expect(venis(meta({}))).toMatchObject({ tono: "bien", titulo: "Vas bien.", corto: "Llegás a tiempo", moverFecha: false });
    expect(venis(meta({})).detalle).toBe("Con los $ 100.000 que ponés por mes llegás a tiempo. Lo próximo es el 25 %, en enero de 2027.");
  });

  it("llega tarde: dice cuándo, cuánto más por mes y que puede mover la fecha", () => {
    // Con 50.000 tarda 20 meses (agosto de 2028); hacen falta 100.000.
    expect(venis(meta({ aporteMensual: 50_000 }))).toMatchObject({
      tono: "atencion",
      titulo: "A este ritmo llegás en agosto de 2028.",
      detalle: "Con $ 50.000 más por mes llegás en tu fecha. También podés moverla.",
      corto: "Llegás en ago 2028",
      moverFecha: true,
    });
  });

  it("unos días tarde no es un atraso", () => {
    // US$ 400 en 9 meses y 25 días: entran 9 aportes de 40 (360) y el décimo cae unos días después.
    const m = meta({ moneda: "USD", objetivo: 800, aporteMensual: 40, fechaObjetivo: "2027-10-17", aportes: [{ id: "a", fecha: HOY, monto: 400, instrumento: DOLARES_GUARDADOS }] });
    expect(venis(m)).toMatchObject({ tono: "neutro", titulo: "Estás muy cerca.", detalle: "Llegás unos días después de tu fecha. Con US$ 4 más por mes, llegás justo.", moverFecha: false });
  });

  it("sin decir cuánto puede poner, no opina si va adelantado o atrasado", () => {
    expect(venis(meta({ aporteMensual: 0 }))).toMatchObject({ tono: "neutro", titulo: "Vas sumando.", detalle: "Te faltan $ 100.000 para el 25 %." });
  });

  it("recién creada, cumplida, con la fecha pasada y con un mes sin cargar", () => {
    expect(venis(meta({ aportes: [], aporteMensual: 0 })).corto).toBe("Sin plata todavía");
    expect(venis(meta({ objetivo: 200_000 }))).toMatchObject({ tono: "llegaste", titulo: "Juntaste $ 200.000.", corto: "Llegaste" });
    expect(venis(meta({ creada: "2026-01-10", fechaObjetivo: "2026-11-10" }))).toMatchObject({ tono: "atencion", titulo: "Tu fecha era noviembre de 2026.", moverFecha: true });
    expect(venis(meta({ creada: "2026-10-01", aportes: [{ id: "a", fecha: "2026-10-01", monto: 200_000, instrumento: SIN_INVERTIR }] })).aviso).toBe("Pasaron 82 días desde lo último que cargaste. ¿Cuánto pusiste?");
  });

  it("si nunca alcanza, lo dice sin retar", () => {
    const m = meta({ aporteMensual: 1_000 });
    const e = evaluarMeta(m, { teaReferencia: 0, inflacionMensual: 0.05 }, HOY);
    expect(e.mesesConTuAporte).toBeNull();
    expect(comoVenis(m, e, HOY).corto).toBe("Todavía no alcanza");
  });

  it("el avance nunca dice 100 % si falta, ni 0 % si ya hay algo", () => {
    expect(nb(avanceEnTexto({ avance: 0.998, cumplida: false }))).toBe("99 %");
    expect(nb(avanceEnTexto({ avance: 0.0003, cumplida: false }))).toBe("0,1 %");
    expect(nb(avanceEnTexto({ avance: 0, cumplida: false }))).toBe("0 %");
    expect(nb(avanceEnTexto({ avance: 1, cumplida: true }))).toBe("100 %");
  });
});

describe("Metas · al sumar plata", () => {
  it("nombra el hito más alto que pasó, o solo confirma", () => {
    const dice = (a: number, b: number, monto = 1) => nb(mensajeDeAporte({ avance: a }, { avance: b }, monto));
    expect(dice(0.2, 0.3)).toBe("Sumado. Pasaste el 25 %.");
    expect(dice(0.2, 0.6)).toBe("Sumado. Pasaste la mitad.");
    expect(dice(0.5, 0.6)).toBe("Sumado. El plan ya está al día.");
    expect(dice(0.6, 0.4, -1)).toBe("Anotado. El plan ya está al día.");
  });
});

describe("Metas · el plan que se dibuja", () => {
  const plan = (m: Meta, ctx = CTX) => planDeMeta(m, evaluarMeta(m, ctx, HOY), ctx, HOY);

  it("el gráfico llega hasta el mes en que llegás, aunque sea mucho después de tu fecha", () => {
    const p = plan(meta({ aporteMensual: 50_000 }));
    expect(p.llega).toBe(20);
    expect(p.camino.at(-1)!.mes).toBe(20);
    expect(p.hitos.map((h) => h.mes)).toEqual([2, 8, 14, 20]);
  });

  it("si llegás lejísimos, corta y avisa", () => {
    const p = plan(meta({ aporteMensual: 5_000 }));
    expect(p.llega).toBe(200);
    expect(p.llegaFuera).toBe(true);
    expect(p.camino.at(-1)!.mes).toBe(13);
    expect(p.hitos.at(-1)!.mes).toBe(200);
  });

  it("sin aporte declarado, la meta cae en su fecha", () => {
    const p = plan(meta({ aporteMensual: 0, objetivo: 1_000_003 }), { teaReferencia: 0.247, inflacionMensual: 0.017 });
    expect(p.llega).toBe(10);
    expect(p.hitos.at(-1)).toMatchObject({ proporcion: 1, listo: false, mes: 10 });
  });

  it("los hitos pasados quedan listos, sin mes", () => {
    const p = plan(meta({ aportes: [{ id: "a", fecha: HOY, monto: 700_000, instrumento: SIN_INVERTIR }] }));
    expect(p.hitos.map((h) => [h.listo, h.mes])).toEqual([[true, null], [true, null], [false, 2], [false, 5]]);
  });
});

describe("Metas · la lista", () => {
  const ev = (o: Partial<Meta>) => { const m = meta(o); return { meta: m, estado: evaluarMeta(m, CTX, HOY) }; };
  const lista = [
    ev({ id: "lejos", nombre: "Lejos", fechaObjetivo: "2028-01-10" }),
    ev({ id: "lista", nombre: "Lista", objetivo: 100_000, fechaObjetivo: "2027-01-10" }),
    ev({ id: "usd", nombre: "Usd", moneda: "USD", objetivo: 5_000, fechaObjetivo: "2027-10-22", aportes: [] }),
    ev({ id: "cerca", nombre: "Cerca", fechaObjetivo: "2027-03-10", objetivo: 500_000 }),
  ];
  const ids = (o: Parameters<typeof ordenarMetas>[1], mep: number | null = 1_600) => ordenarMetas(lista, o, mep).map((x) => x.meta.id);

  it("ordena por fecha, avance o lo que pide por mes, con las cumplidas al final", () => {
    expect(ids("fecha")).toEqual(["cerca", "usd", "lejos", "lista"]);
    expect(ids("avance")).toEqual(["cerca", "lejos", "usd", "lista"]);
    // US$ 500 por mes al MEP son $ 800.000; cerca pide $ 150.000 y lejos, $ 83.333.
    expect(ids("porMes")).toEqual(["usd", "cerca", "lejos", "lista"]);
    expect(ids("porMes", null)).toEqual(["cerca", "lejos", "usd", "lista"]);
  });

  it("el ícono sale del nombre; si no se reconoce, una bandera", () => {
    expect(["Viaje a Bariloche", "Anticipo del auto", "Departamento en Villa Crespo", "Fondo de emergencia", "Notebook para la facultad", "Máster en España", "Autoestima", "Algo"].map(iconoDeMeta)).toEqual(["viaje", "auto", "casa", "resguardo", "compu", "estudio", "bandera", "bandera"]);
  });
});
