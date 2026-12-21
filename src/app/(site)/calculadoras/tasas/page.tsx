import type { Metadata } from "next";
import { ConversorTasas } from "@/components/modules/calculadoras/tasas";

export const metadata: Metadata = {
  title: "Calculadora de TNA, TEA y TEM: pasá una tasa a otra",
  description: "Calculadora de TNA: pasala a TEA y a TEM, o al revés, para comparar en la misma cuenta lo que paga una billetera, un plazo fijo o una LECAP.",
};

export default function Page() {
  return (
    <>
      <h1 className="mb-8 text-h2">TNA, TEA y TEM: la misma tasa, tres formas de contarla</h1>
      <ConversorTasas />
    </>
  );
}
