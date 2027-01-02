/**
 * Los dos botones que la Disposición 954/2025 de Defensa del Consumidor les pide a los sitios que cobran un servicio:
 * a la vista desde la primera página, sin pedir registro ni otro trámite. Con esos nombres. Solo con el plan Pro encendido.
 * Acá van solo los textos: el pie los carga en todas las páginas.
 */
export const TRAMITES = {
  arrepentimiento: {
    boton: "Botón de arrepentimiento",
    prefijo: "ARR",
    bajada: "Si te suscribiste a Rinde Pro hace 10 días corridos o menos, podés arrepentirte: cancelamos la suscripción y te devolvemos lo que pagaste.",
    enviar: "Arrepentirme de la compra",
    pasos: ["Cancelá la suscripción.", "Si se suscribió hace 10 días corridos o menos, devolvele el pago entero."],
  },
  baja: {
    boton: "Botón de baja de servicio",
    prefijo: "BAJA",
    bajada: "Cancelamos tu suscripción a Rinde Pro y no se te cobra más. Seguís con Pro hasta el final del mes que pagaste.",
    enviar: "Dar de baja Rinde Pro",
    pasos: ["Cancelá la suscripción."],
  },
} as const satisfies Record<string, { boton: string; prefijo: string; bajada: string; enviar: string; pasos: readonly string[] }>;

export type Tramite = keyof typeof TRAMITES;
