import { sumarDias, type FechaISO } from "@/lib/calculos";

/** Fechas en palabras para el informe ("viernes 11 de diciembre", "Mar 15", "15/12/2026"). Puro. */

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

const partes = (f: FechaISO) => {
  const [y = 1970, m = 1, d = 1] = f.slice(0, 10).split("-").map(Number);
  return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
};

/** "viernes 11 de diciembre" */
export function diaLargo(f: FechaISO): string {
  const p = partes(f);
  return `${DIAS[p.dow]} ${p.d} de ${MESES[p.m - 1]}`;
}

/** "Mar 15" */
export function diaCorto(f: FechaISO): string {
  const p = partes(f);
  return `${DIAS_CORTOS[p.dow]} ${p.d}`;
}

/** "15/12/2026" */
export function fechaNumerica(f: FechaISO): string {
  const p = partes(f);
  return `${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}/${p.y}`;
}

/** "18/12" */
export function diaMes(f: FechaISO): string {
  const p = partes(f);
  return `${p.d}/${p.m}`;
}

/** "octubre" */
export function nombreMes(f: FechaISO): string {
  return MESES[partes(f).m - 1]!;
}

/** "del 14 al 18 de diciembre de 2026", "del 29 de diciembre de 2026 al 2 de enero de 2027". */
export function rangoSemana(desde: FechaISO, hasta: FechaISO): string {
  const a = partes(desde);
  const b = partes(hasta);
  if (a.y !== b.y) return `del ${a.d} de ${MESES[a.m - 1]} de ${a.y} al ${b.d} de ${MESES[b.m - 1]} de ${b.y}`;
  if (a.m !== b.m) return `del ${a.d} de ${MESES[a.m - 1]} al ${b.d} de ${MESES[b.m - 1]} de ${b.y}`;
  return `del ${a.d} al ${b.d} de ${MESES[b.m - 1]} de ${b.y}`;
}

/** El último día de la semana que se resume: el viernes, o el último día con datos si se prueba a mitad de semana. */
export function finDeSemana(lunes: FechaISO, ultimo: FechaISO | null): FechaISO {
  const viernes = sumarDias(lunes, 4);
  return ultimo && ultimo >= lunes && ultimo < viernes ? ultimo : viernes;
}

/** "16 h", "10:30" */
export function hora(h: string | undefined): string | null {
  if (!h) return null;
  const [hh, mm] = h.split(":");
  if (!hh) return null;
  return mm && mm !== "00" ? `${Number(hh)}:${mm}` : `${Number(hh)} h`;
}
