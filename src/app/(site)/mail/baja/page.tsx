import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { BajaDeMail } from "@/components/modules/pro/baja-de-mail";
import { tipoDeMail } from "@/lib/informe/baja";
import { supabaseAdmin } from "@/lib/pro/servidor";

export const metadata: Metadata = { title: "Mails de Rinde", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Adónde llevan los "Dejar de recibir…" de los mails: el informe, las alertas (`?que=alertas`) y los avisos de la cartera
 * (`?que=cartera`). El cambio se hace
 * con un botón, no al abrir el link (los antivirus de algunos correos abren los links solos).
 */
export default async function Pagina({ searchParams }: { searchParams: Promise<{ t?: string; que?: string }> }) {
  const { t = "", que: pedido } = await searchParams;
  const que = tipoDeMail(pedido);
  let recibe: boolean | null = null;
  if (/^[0-9a-f-]{36}$/i.test(t)) {
    const { data } = await supabaseAdmin().from("avisos_mail").select(que).eq("token", t).maybeSingle<Record<string, boolean>>();
    recibe = data ? Boolean(data[que]) : null;
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader titulo="Mails de Rinde" />
      <BajaDeMail token={t} que={que} inicial={recibe} />
    </div>
  );
}
