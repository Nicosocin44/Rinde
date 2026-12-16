// Crea códigos promocionales de Rinde Pro (para regalar Pro a gente puntual, sin que pague).
// Uso:
//   pnpm pro:codigo --dias 90 --nota "Para Juan, colaborador"     → 90 días de Pro, un solo uso
//   pnpm pro:codigo --sin-vencimiento --nota "Socios"              → Pro para siempre
//   pnpm pro:codigo --dias 30 --usos 50 --nota "Sorteo Instagram"  → un código que sirve para 50 cuentas
//   pnpm pro:codigo --cantidad 5 --dias 60                         → cinco códigos distintos
//   pnpm pro:codigo --listar                                       → los códigos creados y cuántas veces se usaron
//   pnpm pro:codigo --desactivar RINDE-XXXX-XXXX                   → que no se pueda canjear más
// Lee POSTGRES_URL_NON_POOLING de .env.local (lo baja `vercel env pull`).
import { randomInt } from "node:crypto";
import { parseArgs } from "node:util";
import postgres from "postgres";

const { values: o } = parseArgs({
  options: {
    dias: { type: "string" },
    "sin-vencimiento": { type: "boolean", default: false },
    usos: { type: "string", default: "1" },
    cantidad: { type: "string", default: "1" },
    nota: { type: "string" },
    listar: { type: "boolean", default: false },
    desactivar: { type: "string" },
  },
});

const url = process.env.POSTGRES_URL_NON_POOLING;
if (!url) {
  console.error("Falta POSTGRES_URL_NON_POOLING. Corré `vercel env pull .env.local` y usá `pnpm pro:codigo`.");
  process.exit(1);
}

// Sin letras ni números que se confundan al dictarlos o copiarlos (0/O, 1/I/L, 5/S, 2/Z, 8/B).
const ALFABETO = "ACDEFGHJKMNPQRTUVWXY34679";
const nuevoCodigo = () => {
  const c = Array.from({ length: 8 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");
  return `RINDE-${c.slice(0, 4)}-${c.slice(4)}`;
};

const sql = postgres(url.replace(/[?&]sslmode=[^&]*/, ""), { ssl: "require", max: 1, onnotice: () => {} });

try {
  if (o.listar) {
    const filas = await sql`select codigo, coalesce(dias::text, 'para siempre') as dias, usos || '/' || usos_max as usos, activo, nota, to_char(creado, 'DD/MM/YYYY') as creado from public.codigos_promo order by creado desc`;
    console.table(filas);
  } else if (o.desactivar) {
    const r = await sql`update public.codigos_promo set activo = false where codigo = ${o.desactivar.trim().toUpperCase()} returning codigo`;
    console.log(r.length ? `Desactivado: ${r[0].codigo} (quien ya lo canjeó conserva su Pro).` : "No existe ese código.");
  } else {
    const dias = o["sin-vencimiento"] ? null : Number(o.dias);
    if (dias !== null && !(Number.isInteger(dias) && dias > 0)) {
      console.error("Decí cuántos días regala (--dias 90) o --sin-vencimiento.");
      process.exit(1);
    }
    const usos = Number(o.usos);
    const cantidad = Number(o.cantidad);
    if (!(Number.isInteger(usos) && usos > 0) || !(Number.isInteger(cantidad) && cantidad > 0 && cantidad <= 200)) {
      console.error("--usos y --cantidad tienen que ser números enteros positivos (cantidad hasta 200).");
      process.exit(1);
    }
    const creados = [];
    while (creados.length < cantidad) {
      const codigo = nuevoCodigo();
      const r = await sql`insert into public.codigos_promo (codigo, dias, usos_max, nota) values (${codigo}, ${dias}, ${usos}, ${o.nota ?? null}) on conflict do nothing returning codigo`;
      if (r.length) creados.push(codigo);
    }
    const que = dias === null ? "Pro para siempre" : `${dias} días de Pro`;
    console.log(`${que}, ${usos === 1 ? "un solo uso" : `hasta ${usos} cuentas`}${o.nota ? ` · ${o.nota}` : ""}:`);
    for (const c of creados) console.log(`  ${c}`);
  }
} finally {
  await sql.end();
}
