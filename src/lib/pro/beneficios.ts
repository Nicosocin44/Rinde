import { LIMITE_PRO } from "@/lib/alertas/evaluar";
import { FOTOS } from "@/lib/cartera/fotos/reglas";
import { RINDECITO } from "@/lib/rindecito/reglas";

/**
 * Qué incluye Rinde Pro, para el cartel. Los topes salen de donde se controlan (si un cupo cambia, el cartel también).
 * Cuando se sume algo a Pro, va acá.
 * Textos cortos a propósito: en un celular chico (375 × 667) el botón de pagar tiene que verse sin bajar.
 */
export const BENEFICIOS_PRO: readonly { titulo: string; detalle: string }[] = [
  { titulo: "Modo Pro en todo el sitio", detalle: "TEM, TIR, duration y más en cada tabla." },
  { titulo: "Rindecito, tu asistente", detalle: `${RINDECITO.preguntasPorDia} preguntas por día, con datos de hoy.` },
  { titulo: "Tu cartera con una foto", detalle: `Sacale una foto a tu broker y cargamos lo que tenés. Hasta ${FOTOS.porDia} por día.` },
  { titulo: "Informe semanal en PDF", detalle: "Los domingos: qué movió el mercado, dónde rindió más la plata y cómo le fue a tu cartera." },
  { titulo: "Alertas por mail", detalle: `Hasta ${LIMITE_PRO} alertas, y avisos de tu cartera: lo que vence y la plata quieta.` },
  { titulo: "Sin publicidad", detalle: "Si algún día hay anuncios, vos no los ves." },
];
