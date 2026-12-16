import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { BajaDeMail } from "@/components/modules/pro/baja-de-mail";
import { supabaseAdmin } from "@/lib/pro/servidor";

export const metadata: Metadata = { title: "Mails de Rinde", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Adónde lleva "Dejar de recibir el informe" de los mails. El cambio se hace con un botón, no al abrir el link. */
export default async function Pagina({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  let estado: { informe: boolean } | null = null;
  if (/^[0-9a-f-]{36}$/i.test(t)) {
    const { data } = await supabaseAdmin().from("avisos_mail").select("informe").eq("token", t).maybeSingle();
    estado = data ? { informe: Boolean(data.informe) } : null;
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader titulo="Mails de Rinde" />
      <BajaDeMail token={t} inicial={estado} />
    </div>
  );
}
