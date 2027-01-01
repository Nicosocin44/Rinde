import type { Metadata } from "next";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false } };

/** Un activo que no existe: el marco del sitio ya lo pone el layout (con el de `app/not-found.tsx` salía dos veces). */
export { default } from "@/components/modules/contenido/no-encontrado";
