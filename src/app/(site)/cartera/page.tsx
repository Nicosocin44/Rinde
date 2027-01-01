import type { Metadata } from "next";
import { Suspense } from "react";
import { CarteraVista, EsqueletoCartera } from "@/components/modules/cartera/vista";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = {
  title: "Mi cartera",
  description: "Cargá lo que tenés y mirá cuánto rinde todo junto, en pesos, en dólares y contra la inflación. Se guarda en tu navegador o, si querés, en tu cuenta.",
};

export default function Cartera() {
  return (
    <>
      <PageHeader
        titulo="Mi cartera"
        bajada="Todo lo que tenés, junto: en pesos, en dólares y contra la inflación."
        // Con su cartera ya cargada no hace falta explicar qué es: lo primero es su plata.
        className="mb-6 con-cartera:mb-5 con-cartera:pt-4 lg:mb-8 lg:con-cartera:mb-7 lg:con-cartera:pt-9 con-cartera:[&_.text-bajada]:hidden con-cartera:[&_h1]:text-[28px] lg:con-cartera:[&_h1]:text-[40px]"
      />
      <Suspense fallback={<EsqueletoCartera />}>
        <CarteraVista />
      </Suspense>
    </>
  );
}
