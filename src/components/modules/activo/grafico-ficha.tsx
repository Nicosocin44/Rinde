import { recortarHistoria, redondearVelas } from "@/lib/calculos";
import { GraficoActivo, type SerieGrafico } from "./grafico";

/**
 * El gráfico de una ficha con lo que hace falta para abrir: el último año (y un poco más) de cada serie. Los años
 * anteriores los pide el gráfico cuando alguien elige 5A o Máx.
 */
export function GraficoFicha({ ticker, series }: { ticker: string; series: SerieGrafico[] }) {
  return (
    <GraficoActivo
      series={series.map((s) => {
        const { serie, velas, antesDe } = recortarHistoria(s.serie, s.velas);
        return {
          ...s,
          serie,
          velas,
          intradia: s.intradia && redondearVelas(s.intradia),
          historia: antesDe ? `/api/historia?ticker=${encodeURIComponent(ticker)}&serie=${s.id}&antes=${antesDe}` : undefined,
        };
      })}
    />
  );
}
