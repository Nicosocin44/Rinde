import { describe, expect, it } from "vitest";
import { PROVEEDORES, resolverProveedor } from "@data/ar/proveedores";
import { normalizarCuentas, normalizarFondos, normalizarLecaps, normalizarPlazosFijos } from "@/lib/data/servicios/pesos";
import { combinarCotizaciones, condicionesDeLoElegido, normalizarRanking, oficialDeComparaDolar } from "@/lib/data/servicios/dolar";
import { ajusteNelsonSiegel } from "@/lib/data/validacion";
import { mejorDeCadaTipo, mejoresDelDia } from "@/lib/rankings/pesos";

/** 11. Validación: una LECAP vencida y un FCI duplicado quedan excluidos con su motivo. */

const feriados = new Set(["2026-11-23", "2026-12-08"]);

const fila = (symbol: string, c: number, v = 1_000_000) => ({ symbol, px_bid: c, px_ask: c, v, q_op: 10, c, pct_change: 0.1 });

describe("curva Nelson-Siegel", () => {
  it("recupera una curva conocida y nunca devuelve NaN", () => {
    const f1 = (u: number) => (1 - Math.exp(-u)) / u;
    const real = (t: number) => 0.3 - 0.05 * f1(t / 0.4) + 0.08 * (f1(t / 0.4) - Math.exp(-t / 0.4));
    const puntos = [0.03, 0.16, 0.2, 0.27, 0.45, 0.53, 0.61].map((x) => ({ x, y: real(x) }));
    const ajuste = ajusteNelsonSiegel(puntos)!;
    expect(ajuste).not.toBeNull();
    for (const p of puntos) expect(ajuste.f(p.x)).toBeCloseTo(p.y, 3);
    expect(Number.isFinite(ajuste.f(0.001))).toBe(true);
  });
});

describe("11. validación de sanidad", () => {
  it("LECAPs: excluye vencidas, deja fuera de la curva las que vencen en ≤ 5 hábiles y nunca devuelve tasas absurdas", () => {
    const precios = [
      // Vencida: el caso de la competencia (TEM 13.426 %).
      fila("S31O6", 99.9),
      fila("S20N6", 129.6),
      fila("S29E7", 106.5),
      fila("S26F7", 101.3),
      fila("T30A7", 140.0),
      fila("T30J7", 132.5),
      fila("T31Y7", 131.5, 0),
    ];
    const letrasAd = {
      fechaActualizacion: "2026-11-16T00:00:00Z",
      letras: [
        { ticker: "S31O6", precioArs: 99.9, teaPorcentaje: 849e25, tnaPorcentaje: 1e6, fechaVencimiento: "2026-10-31", diasAlVencimiento: 1 },
        { ticker: "S20N6", precioArs: 129.6, teaPorcentaje: 25, tnaPorcentaje: 22.5, fechaVencimiento: "2026-11-20", diasAlVencimiento: 4 },
      ],
    };
    const { curva, excluidas } = normalizarLecaps(precios, letrasAd, "2026-11-16", feriados);

    expect(excluidas).toContainEqual({ id: "S31O6", reason: "Vencida" });
    expect(curva.letras.find((l) => l.ticker === "S31O6")).toBeUndefined();

    const porVencer = curva.letras.find((l) => l.ticker === "S20N6")!;
    expect(porVencer.enCurva).toBe(false);
    expect(porVencer.etiqueta).toMatch(/^Vence en \d/);

    const sinOperar = curva.letras.find((l) => l.ticker === "T31Y7")!;
    expect(sinOperar.enCurva).toBe(false);
    expect(sinOperar.etiqueta).toBe("Sin operaciones hoy");

    for (const l of curva.letras) {
      expect(Number.isFinite(l.tea)).toBe(true);
      expect(l.tea).toBeGreaterThan(0);
      expect(l.tea).toBeLessThan(2);
    }
    expect(curva.liquidacion).toBe("2026-11-17");
  });

  it("FCI: una sola clase por fondo, preferentemente la A; el duplicado queda informado", () => {
    const base = { administradora: "Delta Asset Management S.A.", tipoRenta: "Mercado de Dinero", moneda: "Peso Argentino", fecha: "2026-11-16", plazoLiquidacionDias: 0 };
    const { fondos, excluidas } = normalizarFondos(
      [
        { ...base, nombre: "Delta Pesos - Clase X", patrimonio: 4e11, rendimientos: { valorCuotaparte: 6119.5, ultimos7Dias: 0.2633, diasUltimos7Dias: 5 } },
        { ...base, nombre: "Delta Pesos - Clase A", patrimonio: 7e10, rendimientos: { valorCuotaparte: 50210.9, ultimos7Dias: 0.2352, diasUltimos7Dias: 5 } },
        { ...base, nombre: "Fima Premium - Clase P", patrimonio: 0, rendimientos: { valorCuotaparte: 76123, ultimos7Dias: 0, diasUltimos7Dias: 8 } },
      ],
      "2026-11-17",
    );
    expect(fondos).toHaveLength(1);
    expect(fondos[0]!.clase).toBe("A");
    expect(excluidas).toContainEqual({ id: "Delta Pesos - Clase X", reason: "Duplicado: se muestra una sola clase por fondo o producto" });
    expect(excluidas.find((e) => e.id === "Fima Premium - Clase P")).toBeDefined();
    // TNA desde la cuotaparte: 0,2352 % en 5 días → 17,17 %.
    expect(fondos[0]!.tna).toBeCloseTo((0.002352 * 365) / 5, 10);
  });

  it("FCI: cada fondo lleva el logo de su marca, aunque una misma gestora administre dos", () => {
    const fondo = (nombre: string, administradora: string) => ({
      nombre,
      administradora,
      tipoRenta: "Mercado de Dinero",
      moneda: "Peso Argentino",
      fecha: "2026-11-16",
      plazoLiquidacionDias: 0,
      patrimonio: 1e11,
      rendimientos: { valorCuotaparte: 100, ultimos7Dias: 0.25, diasUltimos7Dias: 5 },
    });
    const { fondos } = normalizarFondos(
      [
        fondo("Vinci Compass Liquidez - Clase A", "Investis Asset Management S.A."),
        fondo("Toronto Trust Ahorro - Clase A", "Investis Asset Management S.A."),
        fondo("Delta Pesos - Clase A", "Delta Asset Management S.A."),
        fondo("MEGAQM Pesos - Clase A", "MEGA QM S.A."),
        fondo("Pellegrini Liquidez Pesos - Clase C", "Pellegrini S.A.S.G.F.C.I."),
      ],
      "2026-11-17",
    );
    expect(Object.fromEntries(fondos.map((f) => [f.fondo, f.proveedorId]))).toEqual({
      "Vinci Compass Liquidez": "vincicompass",
      "Toronto Trust Ahorro": "torontotrust",
      "Delta Pesos": "deltaam",
      "MEGAQM Pesos": "megaqm",
      "Pellegrini Liquidez Pesos": "bna",
    });
  });

  it("plazo fijo: el banco que la fuente manda con dos nombres sale una sola vez, con su marca", () => {
    const fila = (entidad: string, tna: number) => ({ entidad, tnaClientes: tna, tnaNoClientes: tna, enlace: null });
    const { bancos, opciones, excluidas } = normalizarPlazosFijos([
      fila("BANCO MARIVA S.A.", 0.24),
      fila("BANCO COMAFI SOCIEDAD ANONIMA", 0.2),
      fila("BANCO PATAGONIA S.A.", 0.16),
      fila("Banco Mariva", 0.24),
      fila("Banco Comafi", 0.2),
      fila("Banco Patagonia", 0.16),
    ]);
    expect(bancos.map((b) => b.proveedorId)).toEqual(["mariva", "comafi", "patagonia"]);
    expect(opciones).toHaveLength(3);
    expect(excluidas.map((e) => e.reason)).toEqual(["Duplicado", "Duplicado", "Duplicado"]);
  });

  it("cada banco de la tabla se reconoce con y sin la palabra «Banco» adelante", () => {
    for (const p of PROVEEDORES.filter((x) => x.tipo === "banco")) {
      expect(resolverProveedor(p.nombre, "banco").id).toBe(p.id);
      if (!/banco/i.test(p.nombre)) expect(resolverProveedor(`BANCO ${p.nombre} S.A.`, "banco").id).toBe(p.id);
    }
  });

  it("cuentas: excluye tasas viejas y en cero, separa las que tienen condiciones y deja un tramo por producto", () => {
    const { opciones, excluidas } = normalizarCuentas(
      [
        { fondo: "BRUBANK", tna: 0.27, tope: 750000, fecha: "2025-08-06" },
        { fondo: "BICA CUENTA POSITIVA 1", tna: 0, tope: 0, fecha: "2026-11-16", condicionesCorto: "desde $20.000.001" },
        { fondo: "BICA CUENTA POSITIVA 3", tna: 0.19, tope: 2250000, fecha: "2026-11-16", condicionesCorto: "de $750.001 hasta $2.250.000" },
        { fondo: "BICA CUENTA POSITIVA 4", tna: 0.22, tope: 750000, fecha: "2026-11-16", condicionesCorto: "de $1 hasta $750.000" },
        { fondo: "SUPERVIELLE", tna: 0.14, tope: 1000000, fecha: "2026-11-16", condicionesCorto: "Solo Clientes Plan Sueldo." },
        { fondo: "BELO", tna: 0.19, tope: 0, fecha: "2026-11-16", condicionesCorto: "" },
      ],
      "2026-11-17",
    );
    expect(excluidas.find((e) => e.id === "Brubank")?.reason).toMatch(/sin actualizar/i);
    const bica = opciones.filter((o) => o.proveedorId === "bica");
    expect(bica).toHaveLength(1);
    expect(bica[0]!.tna).toBe(0.22);
    expect(opciones.find((o) => o.proveedorId === "supervielle")!.condicionEspecial).toBe(true);
    const belo = opciones.find((o) => o.proveedorId === "belo")!;
    expect(belo.tope).toBeNull();
    expect(belo.tea).toBeCloseTo(0.20917, 4);
  });

  // Salvo donde se aclara, son textos reales de ArgentinaDatos del 22/12/2026. La fuente los reescribe seguido (ese
  // día cambió los de Ualá y Banco Nación en tres horas): por eso hay más de una redacción.
  describe("cuentas: un tramo de saldo no tapa una condición real", () => {
    const cuenta = (fondo: string, condicionesCorto: string) =>
      normalizarCuentas([{ fondo, tna: 0.2, tope: 1_000_000, fecha: "2026-12-22", condicionesCorto }], "2026-12-22").opciones[0]!;

    it.each([
      ["BRUBANK CUENTA MAX SELECCIONADA", "Cuenta Max, solo cartera seleccionada hasta $2.000.000"],
      // Redacciones posibles, no vistas en la fuente.
      ["BRUBANK CUENTA MAX SELECCIONADA", "Cartera seleccionada por el banco, hasta $2.000.000"],
      ["BNA", "Para clientes con sueldo acreditado, hasta $2.000.000"],
    ])("%s, «%s»: es especial y muestra su condición", (fondo, texto) => {
      const o = cuenta(fondo, texto);
      expect(o.condicionEspecial).toBe(true);
      expect(o.condicion).toBe(texto);
    });

    it.each([
      ["BRUBANK CUENTA MAX", "Cuenta Max hasta $1.000.000"],
      ["BICA CUENTA POSITIVA 4", "de $1 hasta $750.000"],
      ["BICA CUENTA POSITIVA 2", "de $2.250.001 hasta $20.000.000"],
    ])("%s, «%s»: es un tramo común, comparable", (fondo, texto) => {
      const o = cuenta(fondo, texto);
      expect(o.condicionEspecial).toBe(false);
      expect(o.condicion).toBeUndefined();
      expect(o.detalle).toBe(texto);
    });

    it.each([
      ["UALA", "Mantener entre $10.000 y $1.000.000."],
      ["UALA", "Rinde 19% TNA por saldo entre $10.000 y $1.000.000."],
      ["CARREFOUR BANCO", "Permite ingresar $ 4.876.800 / mes"],
    ])("%s, «%s»: no es especial y la aclaración se sigue viendo", (fondo, texto) => {
      const o = cuenta(fondo, texto);
      expect(o.condicionEspecial).toBe(false);
      expect(o.condicion).toBe(texto);
    });

    it("la mejor tasa sin plazo no puede ser la de una cartera seleccionada", () => {
      const fila = { fecha: "2026-12-22" };
      const { opciones } = normalizarCuentas(
        [
          { ...fila, fondo: "BRUBANK CUENTA MAX", tna: 0.19, tope: 1_000_000, condicionesCorto: "Cuenta Max hasta $1.000.000" },
          { ...fila, fondo: "BRUBANK CUENTA MAX SELECCIONADA", tna: 0.22, tope: 2_000_000, condicionesCorto: "Cuenta Max, solo cartera seleccionada hasta $2.000.000" },
          { ...fila, fondo: "NARANJA X", tna: 0.2, tope: 1_000_000, condicionesCorto: "" },
        ],
        "2026-12-22",
      );
      expect(opciones).toHaveLength(3);
      expect(mejoresDelDia(opciones).liquida?.id).toBe("cuenta:naranja-x");
      expect(mejorDeCadaTipo(opciones).map((o) => o.id)).not.toContain("cuenta:brubank-cuenta-max-seleccionada");
    });
  });

  it("dólar: excluye cotizaciones viejas, en cero y atípicas; los P2P van aparte", () => {
    const ahora = new Date("2026-11-16T20:00:00Z");
    const t = ahora.getTime() / 1000;
    const { ranking, excluidos } = normalizarRanking(
      "USDT",
      {
        belo: { ask: 1690, totalAsk: 1690, bid: 1671, totalBid: 1671, time: t - 60 },
        ripio: { ask: 1694, totalAsk: 1694, bid: 1655, totalBid: 1647, time: t - 60 },
        huobip2p: { ask: 0, totalAsk: 0, bid: 1082, totalBid: 1082, time: t - 60 },
        viejo: { ask: 1600, totalAsk: 1600, bid: 1590, totalBid: 1590, time: t - 9000 },
        raro: { ask: 2900, totalAsk: 2900, bid: 2800, totalBid: 2800, time: t - 60 },
        binancep2p: { ask: 1677, totalAsk: 1677, bid: 1670, totalBid: 1670, time: t - 60 },
      },
      ahora,
    );
    expect(ranking.proveedores.map((p) => p.id).sort()).toEqual(["belo", "ripio"]);
    expect(ranking.especiales.map((p) => p.id)).toEqual(["binancep2p"]);
    expect(excluidos.map((e) => e.reason).join(" ")).toMatch(/desactualizada/);
    expect(excluidos.map((e) => e.reason).join(" ")).toMatch(/atípico/);
    expect(excluidos.map((e) => e.reason).join(" ")).toMatch(/No publica/);
  });

  it("dólar: Bytelime no aparece, ni en el ranking ni en los excluidos (no tiene web ni app donde comprar)", () => {
    const ahora = new Date("2026-11-24T15:00:00Z");
    const t = ahora.getTime() / 1000;
    const { ranking, excluidos } = normalizarRanking(
      "USD",
      {
        bna: { ask: 1615, totalAsk: 1615, bid: 1565, totalBid: 1565, time: t - 60 },
        bytelime: { ask: 1630, totalAsk: 1630, bid: 1590, totalBid: 1590, time: t - 60 },
        supervielle: { ask: 1575, totalAsk: 1575, bid: 1525, totalBid: 1525, time: t - 60 },
      },
      ahora,
    );
    expect(ranking.proveedores.map((p) => p.id).sort()).toEqual(["bna", "supervielle"]);
    expect(excluidos).toEqual([]);
  });

  it("dólar oficial: ComparaDolar suma entidades y reemplaza las viejas de CriptoYa, sin pisar las que están al día", () => {
    const ahora = new Date("2026-11-24T17:00:00Z");
    const t = ahora.getTime() / 1000;
    const visto = "2026-11-24T16:59:00.000Z";
    const fila = (slug: string, ask: number | null, bid: number | null, extra: Record<string, unknown> = {}) => ({ slug, ask, bid, usdType: "Oficial", conditions: null, lastSeenAt: visto, stale: false, ...extra });
    const { cotizaciones, condiciones } = oficialDeComparaDolar([
      fila("uala", 1632, 1592),
      fila("banco-nacion", 1620, 1570),
      fila("banco-ciudad", 1615, 1555),
      fila("brubank-ultra", 1630, 1590, { conditions: "Solo para clientes Ultra" }),
      fila("banco-supervielle", 1575, 1520, { stale: true }), // ComparaDolar la marca vieja: no entra
      fila("astropay", 1813, 1759, { usdType: "CCL" }), // no es oficial
      fila("desconocida", 1600, 1550), // no la reconocemos
      fila("reba", 1610, null), // sin precio de venta
    ]);
    expect(Object.keys(cotizaciones).sort()).toEqual(["bna", "brubank", "ciudad", "uala"]);
    expect(condiciones).toEqual({ brubank: "Solo para clientes Ultra" });

    const criptoya = {
      bna: { ask: 1615, totalAsk: 1615, bid: 1565, totalBid: 1565, time: t - 60 }, // al día: queda la de CriptoYa
      ciudad: { ask: 1470, totalAsk: 1470, bid: 1410, totalBid: 1410, time: t - 7000 * 3600 }, // vieja: la reemplaza ComparaDolar
      supervielle: { ask: 1575.5, totalAsk: 1575.5, bid: 1520.5, totalBid: 1520.5, time: t - 60 },
    };
    const juntas = combinarCotizaciones(criptoya, cotizaciones, ahora, 30 * 3600);
    expect(juntas.bna!.totalAsk).toBe(1615);
    expect(juntas.ciudad!.totalAsk).toBe(1615);
    expect(juntas.uala!.totalAsk).toBe(1632);

    const { ranking } = normalizarRanking("USD", juntas, ahora, condiciones);
    expect(ranking.proveedores.map((p) => p.id).sort()).toEqual(["bna", "ciudad", "supervielle", "uala"]);
    expect(ranking.especiales).toHaveLength(1);
    expect(ranking.especiales[0]).toMatchObject({ id: "brubank", condicion: "Solo para clientes Ultra" });
  });

  it("dólar oficial: el cartel de Brubank Ultra va solo con el precio de Ultra, no con el de CriptoYa", () => {
    // Los precios de las dos fuentes el 31/12/2026 a las 11:04.
    const ahora = new Date("2026-12-31T14:05:00Z");
    const t = ahora.getTime() / 1000;
    const segunda = oficialDeComparaDolar([
      { slug: "brubank-ultra", ask: 1650, bid: 1615, usdType: "Oficial", conditions: "Solo para clientes Ultra", lastSeenAt: "2026-12-31T14:04:11.503Z", stale: false },
    ]);
    const conBrubankDe = (time: number) => {
      const criptoya = {
        bna: { ask: 1655, totalAsk: 1655, bid: 1605, totalBid: 1605, time: t - 60 },
        brubank: { ask: 1675, totalAsk: 1675, bid: 1620, totalBid: 1620, time },
      };
      const juntas = combinarCotizaciones(criptoya, segunda.cotizaciones, ahora, 30 * 3600);
      return normalizarRanking("USD", juntas, ahora, condicionesDeLoElegido(juntas, segunda)).ranking;
    };
    // CriptoYa al día: es el precio de cualquier cliente y va en el ranking, sin cartel.
    const alDia = conBrubankDe(t - 90);
    expect(alDia.proveedores.find((p) => p.id === "brubank")).toMatchObject({ compras: 1675, vendes: 1620 });
    expect(alDia.especiales).toEqual([]);
    // CriptoYa vieja: queda el de Ultra, aparte y con su cartel.
    const vieja = conBrubankDe(t - 7000 * 3600);
    expect(vieja.proveedores.map((p) => p.id)).toEqual(["bna"]);
    expect(vieja.especiales).toMatchObject([{ id: "brubank", compras: 1650, vendes: 1615, condicion: "Solo para clientes Ultra" }]);
  });

  it("dólar oficial: Cocos Bank sale con su nombre y como banco, y el MEP del broker Cocos no se mezcla", () => {
    const ahora = new Date("2026-12-28T18:40:00Z");
    const comun = { conditions: null, lastSeenAt: "2026-12-28T18:38:14.006Z", stale: false };
    const { cotizaciones } = oficialDeComparaDolar([
      { ...comun, slug: "cocos", ask: 1664.52, bid: 1645.16, usdType: "MEP" },
      { ...comun, slug: "cocos-bank", ask: 1645, bid: 1628, usdType: "Oficial" },
      { ...comun, slug: "banco-nacion", ask: 1655, bid: 1605, usdType: "Oficial" },
    ]);
    const { ranking } = normalizarRanking("USD", cotizaciones, ahora);
    expect(ranking.proveedores.map((p) => p.id).sort()).toEqual(["bna", "cocosbank"]);
    expect(ranking.proveedores.find((p) => p.id === "cocosbank")).toMatchObject({ nombre: "Cocos Bank", tipo: "banco", compras: 1645, vendes: 1628, opera247: true, aclaracion: "Se compra en la app de Cocos" });
    expect(ranking.proveedores.find((p) => p.id === "bna")).not.toHaveProperty("aclaracion");
    // El broker sigue siendo otro proveedor: cartera, fondos y comisiones usan ese.
    expect(resolverProveedor("Cocos").id).toBe("cocos");
    expect(resolverProveedor("Cocos Ahorro").id).toBe("cocos");
  });
});
