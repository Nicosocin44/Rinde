import { describe, expect, it } from "vitest";
import { ajustarRatios, aPesos, basesDePeriodo, cierreAnterior, cierresAjustados, conPrecioActual, cortarEnSalto, enDolares, estadoDolarImplicito, inflacionEsperadaHasta, maximaCaida, primaContraMep, rango, rendimientos, resumenBono, sinDiasRotos, variacionContra, variacionDesde, variacionesDePeriodo, volatilidadAnual, type Vela } from "@/lib/calculos";

// Golden tests de la ficha de un activo, calculados a mano.

const p = (fecha: string, cierre: number) => ({ fecha, cierre });
const vela = (fecha: string, minimo: number, maximo: number, cierre: number): Vela => ({ fecha, apertura: cierre, minimo, maximo, cierre, volumen: 0 });

describe("ficha de activo", () => {
  it("corta la serie en un cambio de ratio (salto de más de 55 % en un día)", () => {
    const serie = [100, 101, 250, 255].map((c, i) => p(`2026-01-0${i + 1}`, c));
    expect(cortarEnSalto(serie).map((x) => x.cierre)).toEqual([250, 255]);
    const baja = [100, 40, 41].map((c, i) => p(`2026-01-0${i + 1}`, c));
    expect(cortarEnSalto(baja).map((x) => x.cierre)).toEqual([40, 41]);
    const normal = [100, 120, 90].map((c, i) => p(`2026-01-0${i + 1}`, c));
    expect(cortarEnSalto(normal)).toHaveLength(3);
  });

  it("variación desde una fecha: contra el último cierre en o antes de esa fecha", () => {
    const serie = [p("2026-01-01", 100), p("2026-02-01", 110), p("2026-03-01", 121)];
    expect(variacionDesde(serie, "2026-02-15")).toBeCloseTo(0.1, 12);
    expect(variacionDesde(serie, "2026-01-01")).toBeCloseTo(0.21, 12);
    expect(variacionDesde(serie, "2025-12-01")).toBeNull();
    expect(variacionDesde(serie, "2026-03-05")).toBeNull();
  });

  it("rendimientos: en el año toma el último cierre del año anterior", () => {
    const serie = [p("2025-11-17", 50), p("2025-12-30", 80), p("2026-10-17", 90), p("2026-11-10", 95), p("2026-11-17", 100)];
    const r = rendimientos(serie, "2026-11-17");
    expect(r.enElAnio).toBeCloseTo(0.25, 12);
    expect(r.unAnio).toBeCloseTo(1, 12);
    expect(r.semana).toBeCloseTo(100 / 95 - 1, 12);
    expect(r.mes).toBeCloseTo(100 / 90 - 1, 12);
    expect(r.cincoAnios).toBeNull();
  });

  it("columnas Mes y Año de las tablas: los mismos cierres que la ficha, contra el precio de ahora", () => {
    // Sin el cierre de hoy (la tabla usa el precio del panel): hace 30 días es el 18/10 → el cierre del 17/10 (90).
    const serie = [p("2025-11-17", 50), p("2025-12-30", 80), p("2026-10-17", 90), p("2026-11-10", 95)];
    const bases = basesDePeriodo(serie, "2026-11-17");
    expect(bases).toEqual({ mes: 90, anio: 50, ultimo: 95 });
    const v = variacionesDePeriodo(100, bases);
    expect(v.mes).toBeCloseTo(100 / 90 - 1, 12);
    expect(v.anio).toBeCloseTo(1, 12);
    // Con el precio de hoy agregado a la serie da lo mismo que `rendimientos` (lo que muestra la ficha).
    const r = rendimientos([...serie, p("2026-11-17", 100)], "2026-11-17");
    expect(v.mes).toBeCloseTo(r.mes!, 12);
    expect(v.anio).toBeCloseTo(r.unAnio!, 12);
  });

  it("Mes y Año: sin historia tan larga, sin precio o con cierres en cero, no hay número", () => {
    expect(basesDePeriodo([p("2026-11-01", 90)], "2026-11-17")).toEqual({ mes: null, anio: null, ultimo: 90 });
    expect(basesDePeriodo([p("2026-10-01", 0), p("2026-11-01", 90)], "2026-11-17")).toEqual({ mes: null, anio: null, ultimo: 90 });
    expect(basesDePeriodo([], "2026-11-17")).toEqual({ mes: null, anio: null, ultimo: null });
    expect(variacionContra(null, 90)).toBeNull();
    expect(variacionContra(0, 90)).toBeNull();
    expect(variacionContra(100, null)).toBeNull();
    expect(variacionContra(-5, 90)).toBeNull();
    expect(variacionesDePeriodo(null, { mes: 90, anio: 50, ultimo: 95 })).toEqual({ mes: null, anio: null });
  });

  it("Mes y Año: si el precio de hoy se aleja más de 55 % del último cierre, la serie no es comparable", () => {
    // Cambio de ratio de hoy que la serie todavía no tiene: 3.000 → 1.000 no es una baja de 67 %.
    const bases = { mes: 2900, anio: 2000, ultimo: 3000 };
    expect(variacionesDePeriodo(1000, bases)).toEqual({ mes: null, anio: null });
    expect(variacionesDePeriodo(4800, bases)).toEqual({ mes: null, anio: null });
    // Hasta 55 % se compara (una suba fuerte de un día es posible).
    expect(variacionesDePeriodo(4500, bases).mes).toBeCloseTo(4500 / 2900 - 1, 12);
    expect(variacionesDePeriodo(1400, bases).anio).toBeCloseTo(1400 / 2000 - 1, 12);
  });

  it("cierres ajustados (historia de Yahoo): un cambio de ratio entero se ajusta y un salto raro corta la serie", () => {
    // 3 a 1 el 2/1: los cierres de antes se dividen por 3.
    const ratio = cierresAjustados([p("2026-01-01", 3000), p("2026-01-02", 1010), p("2026-01-03", 1020)]);
    expect(ratio.map((x) => x.cierre)).toEqual([1000, 1010, 1020]);
    // ×2,75 no es un cambio de ratio (como MRNA en BYMA en agosto de 2026): la serie arranca después del salto.
    const raro = cierresAjustados([p("2026-08-18", 5210), p("2026-08-19", 14310), p("2026-08-20", 14400)]);
    expect(raro.map((x) => x.fecha)).toEqual(["2026-08-19", "2026-08-20"]);
  });

  it("rango de 52 semanas con mínimos y máximos del día", () => {
    const serie = [vela("2025-01-01", 1, 500, 2), vela("2026-01-01", 90, 120, 100), vela("2026-06-01", 80, 105, 95)];
    expect(rango(serie, "2025-11-17")).toEqual({ minimo: 80, maximo: 120 });
    expect(rango(serie, "2027-01-01")).toBeNull();
  });

  it("volatilidad anual: desvío muestral de rendimientos logarítmicos × √252", () => {
    // 100, 110, 100, 110…: rendimientos ±ln(1,1); con 20 rendimientos alternados, media 0 y varianza 20·a²/19.
    const serie = Array.from({ length: 21 }, (_, i) => ({ cierre: i % 2 === 0 ? 100 : 110 }));
    const a = Math.log(1.1);
    expect(volatilidadAnual(serie)).toBeCloseTo(a * Math.sqrt(20 / 19) * Math.sqrt(252), 10);
    expect(volatilidadAnual(serie.slice(0, 10))).toBeNull();
  });

  it("máxima caída: del pico al piso siguiente", () => {
    const serie = [p("2026-01-01", 100), p("2026-02-01", 120), p("2026-03-01", 90), p("2026-04-01", 130), p("2026-05-01", 117)];
    expect(maximaCaida(serie, "2026-01-01")).toEqual({ caida: -0.25, pico: "2026-02-01", piso: "2026-03-01" });
    expect(maximaCaida([p("2026-01-01", 1), p("2026-01-02", 2)], "2026-01-01")).toBeNull();
  });

  it("en dólares: divide por el MEP de esa fecha o el último anterior", () => {
    const serie = [p("2025-12-31", 900), p("2026-01-02", 1000), p("2026-01-03", 2500)];
    const mep = [
      { fecha: "2026-01-03", valor: 1250 },
      { fecha: "2026-01-01", valor: 1000 },
    ];
    expect(enDolares(serie, mep)).toEqual([p("2026-01-02", 1), p("2026-01-03", 2)]);
  });

  it("prima del dólar implícito contra el MEP", () => {
    expect(primaContraMep(1650, 1500)).toBeCloseTo(0.1, 12);
    expect(primaContraMep(1350, 1500)).toBeCloseTo(-0.1, 12);
    expect(primaContraMep(1500, 0)).toBeNull();
  });

  it("aviso del dólar implícito: solo si se separa 2 % o más del MEP", () => {
    expect(estadoDolarImplicito(primaContraMep(1619.43, 1629.2))).toBe("normal"); // −0,6 %, el caso del 19/11/2026
    expect(estadoDolarImplicito(0.0199)).toBe("normal");
    expect(estadoDolarImplicito(0.02)).toBe("caro");
    expect(estadoDolarImplicito(0.031)).toBe("caro");
    expect(estadoDolarImplicito(-0.02)).toBe("barato");
    expect(estadoDolarImplicito(null)).toBeNull();
  });
});

describe("cierre anterior", () => {
  // Precio y variación de data912 y cierre del 15/12/2026 de Yahoo, leídos el 16/12/2026.
  it.each([
    ["NVDA", 8905, 0.0148, 8775],
    ["AAPL", 28640, -0.0041, 28760],
    ["MELI", 20810, 0.02, 20400],
    ["KO", 32520, -0.0061, 32720],
  ])("%s: el cierre oficial, sin los decimales que se comió la variación", (_, precio, variacion, cierre) => {
    expect(cierreAnterior(precio, variacion)).toBe(cierre);
  });

  it("siempre coincide con la variación que se muestra", () => {
    for (const precio of [12.35, 683, 5130, 20360, 306475]) {
      for (const variacion of [-0.1234, -0.0237, -0.0005, 0.0004, 0.0151, 0.0842]) {
        const real = precio / cierreAnterior(precio, variacion)! - 1;
        expect(Math.abs(real - variacion)).toBeLessThanOrEqual(0.000101);
      }
    }
  });

  it("sin cambios, es el mismo precio; sin datos, null", () => {
    expect(cierreAnterior(5000, 0)).toBe(5000);
    expect(cierreAnterior(null, 0.01)).toBeNull();
    expect(cierreAnterior(5000, null)).toBeNull();
    expect(cierreAnterior(5000, -1)).toBeNull();
  });
});

describe("ficha de bonos, letras y cripto", () => {
  it("suma el precio en vivo a la historia, con el día de su rueda (AL30D, 15/12/2026)", () => {
    const historia = [
      { fecha: "2026-12-11", cierre: 50.8 },
      { fecha: "2026-12-14", cierre: 50.35 },
    ];
    const conHoy = conPrecioActual(historia, 50.51, "2026-12-15");
    expect(conHoy.at(-1)).toEqual({ fecha: "2026-12-15", cierre: 50.51 });
    // 50,51 / 50,35 − 1 = 0,32 % (data912 informaba +0,31 %).
    expect(variacionDesde(conHoy, "2026-12-14")).toBeCloseTo(0.0032, 4);
    expect(historia).toHaveLength(2);
  });

  it("no repite la rueda si la historia ya la tiene (fin de semana, feriado o después del cierre), ni suma un precio vacío", () => {
    const historia = [{ fecha: "2026-12-11", cierre: 50.8 }];
    expect(conPrecioActual(historia, 50.8, "2026-12-11")).toBe(historia);
    expect(conPrecioActual(historia, null, "2026-12-14")).toBe(historia);
    expect(conPrecioActual(historia, 0, "2026-12-14")).toBe(historia);
    // Con la historia atrasada, el cierre del viernes entra con la fecha del viernes.
    expect(conPrecioActual([{ fecha: "2026-12-10", cierre: 51.31 }], 50.8, "2026-12-11").at(-1)).toEqual({ fecha: "2026-12-11", cierre: 50.8 });
    expect(conPrecioActual([], 50.8, "2026-12-11")).toHaveLength(1);
  });

  it("volatilidad de cripto: anualiza con 365 días", () => {
    const serie = Array.from({ length: 21 }, (_, i) => ({ cierre: i % 2 === 0 ? 100 : 110 }));
    const a = Math.log(1.1);
    expect(volatilidadAnual(serie, 365, 365)).toBeCloseTo(a * Math.sqrt(20 / 19) * Math.sqrt(365), 10);
  });

  it("a pesos: multiplica por el dólar de esa fecha o el último anterior", () => {
    const serie = [p("2025-12-31", 1), p("2026-01-02", 2), p("2026-01-03", 3)];
    const dolar = [
      { fecha: "2026-01-03", valor: 1500 },
      { fecha: "2026-01-01", valor: 1000 },
    ];
    expect(aPesos(serie, dolar)).toEqual([p("2026-01-02", 2000), p("2026-01-03", 4500)]);
  });

  it("inflación esperada hasta el vencimiento, por días de cada mes", () => {
    const rem = [
      { mes: "2026-12", valor: 0.02 },
      { mes: "2027-01", valor: 0.03 },
    ];
    expect(inflacionEsperadaHasta(rem, "2026-12-01", "2027-01-01")).toBeCloseTo(0.02, 12);
    // Medio diciembre y medio enero: 1,02^(16/31) × 1,03^(15/31) − 1.
    expect(inflacionEsperadaHasta(rem, "2026-12-16", "2027-01-16")).toBeCloseTo(1.02 ** (16 / 31) * 1.03 ** (15 / 31) - 1, 12);
    // Después del último dato repite el último mes: febrero al 3 %.
    expect(inflacionEsperadaHasta(rem, "2027-02-01", "2027-03-01")).toBeCloseTo(0.03, 12);
    expect(inflacionEsperadaHasta(rem, "2026-10-01", "2026-11-01")).toBeNull();
    expect(inflacionEsperadaHasta(rem, "2027-01-01", "2026-12-01")).toBeNull();
  });

  it("resumen de un bono step-up que amortiza en cuotas", () => {
    const def = {
      ticker: "X",
      pagos: ["2026-01-09", "2026-07-09", "2027-01-09", "2027-07-09"],
      inicioDevengamiento: "2025-07-09",
      cupones: [
        { desde: "2025-07-09", tasaAnual: 0.01 },
        { desde: "2026-07-09", tasaAnual: 0.04 },
      ],
      amortizaciones: { "2026-07-09": 25, "2027-01-09": 25, "2027-07-09": 50 },
      frecuencia: 2,
    };
    expect(resumenBono(def, "2026-08-01")).toEqual({ pagosPorAnio: 2, tasaHoy: 0.04, tasaMaxima: 0.04, cuotasRestantes: 2, proximaAmortizacion: "2027-01-09", vencimiento: "2027-07-09" });
    expect(resumenBono(def, "2026-02-01").tasaHoy).toBe(0.01);
  });
});

describe("días rotos de la fuente", () => {
  const limpios = (serie: number[]) => sinDiasRotos(serie, (x) => x);
  it("el 3/8/2023 de Galicia: se va a la mitad y vuelve", () => {
    expect(limpios([917.65, 898.8, 497.25, 943.45, 950])).toEqual([917.65, 898.8, 943.45, 950]);
  });
  it("dos días seguidos, para arriba", () => {
    expect(limpios([8400, 8480.33, 24865, 24341, 8182.33, 8200])).toEqual([8400, 8480.33, 8182.33, 8200]);
  });
  it("un cambio de ratio, un split o una devaluación no vuelven: quedan", () => {
    for (const serie of [[56000, 18760, 18900, 18500], [83000, 8105, 8200], [100, 100, 60, 61, 58, 62]]) expect(limpios(serie)).toEqual(serie);
  });
  it("el último día todavía no se sabe si vuelve: queda", () => {
    expect(limpios([100, 101, 50])).toEqual([100, 101, 50]);
  });
  it("un día movido de verdad no se toca", () => {
    expect(limpios([100, 78, 99, 120, 101])).toEqual([100, 78, 99, 120, 101]);
  });
});

describe("cambios de ratio y splits", () => {
  const c = (xs: number[]) => xs.map((cierre) => ({ cierre }));
  const ajustada = (xs: number[]) => {
    const a = ajustarRatios(c(xs));
    return xs.slice(a.desde).map((x, i) => x * a.factores[a.desde + i]!);
  };

  it("un cambio de ratio de 3 (como SPY): los precios de antes se dividen por 3", () => {
    const a = ajustarRatios(c([100, 101, 34, 35]));
    expect(a.desde).toBe(0);
    expect(a.cambios).toEqual([{ indice: 2, veces: 3 }]);
    const s = ajustada([100, 101, 34, 35]);
    expect(s[0]).toBeCloseTo(100 / 3, 10);
    expect(s[1]).toBeCloseTo(101 / 3, 10);
    expect(s.slice(2)).toEqual([34, 35]);
  });

  it("un split de 10 (como YPF, 83.000 → 8.105) y un ratio inverso", () => {
    expect(ajustarRatios(c([83000, 8105])).cambios).toEqual([{ indice: 1, veces: 10 }]);
    expect(ajustada([10, 10.2, 51])).toEqual([50, 51, 51]);
  });

  it("un salto que no da entero corta la serie, y antes se ajusta el ratio posterior", () => {
    expect(ajustada([100, 180, 181])).toEqual([180, 181]);
    const s = ajustada([50, 90, 91, 30.4]);
    expect(s).toHaveLength(3);
    expect(s[0]).toBeCloseTo(30, 10);
    expect(s[2]).toBe(30.4);
  });

  it("sin saltos no cambia nada", () => {
    expect(ajustarRatios(c([100, 110, 99])).factores).toEqual([1, 1, 1]);
  });
});
