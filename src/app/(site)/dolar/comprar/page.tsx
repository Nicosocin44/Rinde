import type { Metadata } from "next";
import { RankingDolar } from "@/components/modules/dolar/ranking-dolar";
import { obtenerRanking } from "@/lib/data";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "Dónde conviene comprar dólares hoy: apps y bancos",
  description: "Comparamos el precio final del dólar, USDT y USDC en bancos, casas de cambio, billeteras y exchanges, con comisiones. Cuánto te cuestan USD 1.000.",
};

export default async function Comprar() {
  const [usd, usdt, usdc] = await Promise.all([obtenerRanking("USD"), obtenerRanking("USDT"), obtenerRanking("USDC")]);
  return <RankingDolar rankings={{ USD: usd, USDT: usdt, USDC: usdc }} />;
}
