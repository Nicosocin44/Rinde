import { saludDeAhora } from "@/lib/salud";

/**
 * 200 si andan la base y las fuentes principales; 503 si falla alguna, y cuál. La consulta el servicio que nos avisa
 * de las caídas. No dice nada que no se vea entrando al sitio.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET() {
  const salud = await saludDeAhora();
  return Response.json(salud, { status: salud.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
