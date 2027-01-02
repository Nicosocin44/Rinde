/** Tapa las direcciones de mail de un texto que va a los registros (lo que contesta un servicio externo puede repetirlas). */
export const sinMails = (texto: string): string => texto.replace(/[^\s"'<>()[\]:;,\\]+@[^\s"'<>()[\]:;,\\]+/g, "[mail]");
