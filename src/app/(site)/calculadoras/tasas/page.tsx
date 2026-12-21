import type { Metadata } from "next";
import { ConversorTasas } from "@/components/modules/calculadoras/tasas";

export const metadata: Metadata = { title: "Conversor de tasas: TNA, TEA y TEM", description: "Pasá una TNA a TEA y TEM, y al revés, para comparar en la misma cuenta lo que paga una billetera, un plazo fijo o una LECAP." };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 text-h2">TNA, TEA y TEM: la misma tasa, tres formas de contarla</h1>
      <ConversorTasas />
    </>
  );
}
