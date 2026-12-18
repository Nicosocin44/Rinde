import type { Metadata } from "next";
import { Jubilacion } from "@/components/modules/calculadoras/jubilacion";

export const metadata: Metadata = { title: "Calculadora de jubilación", description: "Cuánto tenés que ahorrar por mes, en dólares, para jubilarte con lo que querés gastar, según los años que faltan y lo que ya tenés ahorrado." };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 text-h2">¿Cuánto tengo que ahorrar por mes para jubilarme?</h1>
      <Jubilacion />
    </>
  );
}
