import type { Metadata } from "next";
import { BotonContacto } from "@/components/modules/contacto/boton";
import { Documento, type Seccion } from "@/components/modules/contenido/documento";
import { PageHeader } from "@/components/shell/page-header";
import { PRO_ACTIVO, pro } from "@/config/pro";
import { site } from "@/config/site";
import { ingresoConGoogle } from "@/lib/cuenta/google";
import { pesos } from "@/lib/format";

export const metadata: Metadata = {
  title: "Legal: términos, privacidad y aviso de afiliados",
  description: "Los términos de uso, la política de privacidad y cómo funcionan los enlaces de afiliado. Los rankings nunca dependen de acuerdos comerciales.",
};

const secciones: Seccion[] = [
  {
    id: "borrador",
    titulo: "Antes de leer",
    contenido: <p>Este texto es un borrador de trabajo. Tiene que revisarlo un abogado antes del lanzamiento público (ver PRODUCTO.md §12).</p>,
  },
  {
    id: "asesoramiento",
    titulo: "No es asesoramiento financiero",
    contenido: (
      <>
        <p>
          {site.name} muestra información pública y comparaciones con la cuenta a la vista. <strong>No es un asesor financiero</strong> ni está registrado como tal ante la CNV, y nada de lo que publica es una recomendación de
          compra, venta o inversión.
        </p>
        <p>Las “ideas” de tu cartera son comparaciones genéricas a partir de datos de mercado: cada persona tiene objetivos, plazos y tolerancia al riesgo distintos. Antes de invertir, informate y consultá a un profesional.</p>
      </>
    ),
  },
  {
    id: "datos",
    titulo: "Sobre los datos",
    contenido: (
      <p>
        Los datos vienen de fuentes públicas y de terceros (ver Metodología) y pueden tener demoras, errores u omisiones. Validamos cada dato antes de mostrarlo, pero no garantizamos su exactitud. Verificá las condiciones con cada
        entidad antes de operar. Los rendimientos pasados no garantizan rendimientos futuros.
      </p>
    ),
  },
  {
    id: "afiliados",
    titulo: "Aviso de afiliados",
    contenido: (
      <>
        <p>
          En el futuro, {site.name} puede recibir una comisión cuando abrís una cuenta en un banco, billetera, broker o exchange a través de un enlace. Esos enlaces van siempre rotulados como <strong>“Enlace de afiliado”</strong> y
          solo aparecen en el detalle de cada proveedor.
        </p>
        <p>
          <strong>Los acuerdos comerciales nunca cambian el orden de los rankings</strong>: se ordenan solo por métricas objetivas, y el código que ordena no tiene acceso al registro de acuerdos. Hoy no hay ningún acuerdo activo.
        </p>
      </>
    ),
  },
  {
    id: "privacidad",
    titulo: "Privacidad",
    contenido: (
      <>
        <p>
          <strong>Sin cuenta, tu cartera, tus metas y tus alertas se guardan solo en tu navegador</strong> (IndexedDB). No las enviamos a ningún servidor. Para valuar tu cartera pedimos al servidor solo los precios de los
          instrumentos (por ejemplo, “AAPL”), nunca las cantidades ni los montos. Si borrás los datos del navegador, se borran: exportalas antes.
        </p>
        <p>
          <strong>Si ingresás a tu cuenta (es opcional),</strong> guardamos tu mail y tu cartera para que la veas desde cualquier dispositivo. Se guardan en Supabase, nuestro proveedor de base de datos, en servidores de San Pablo
          (Brasil). Cada cuenta ve solo su cartera: lo controla la base de datos, no solo la web. No la compartimos con nadie, no la vendemos y no la usamos para otra cosa.
        </p>
        {ingresoConGoogle && (
          <p>
            <strong>Si ingresás con Google,</strong> le pedimos solo tu dirección de mail, para reconocer tu cuenta. No vemos tu contraseña, tus correos, tus contactos ni nada más de tu cuenta de Google, y no le mandamos tu
            cartera. Podés sacarle el acceso a {site.name} cuando quieras desde tu cuenta de Google y seguir ingresando con el código que llega a tu mail.
          </p>
        )}
        <p>
          <strong>Contamos las visitas</strong> con Vercel Web Analytics, del mismo proveedor que publica la web: qué páginas se visitan, desde qué sitio se llega, el país y el tipo de dispositivo. No usa cookies ni anota quién
          sos, y solo recibe la página visitada: nunca lo que cargás en la web ni lo que va en la dirección después del “?”.
        </p>
        <p>
          <strong>También contamos cuántas personas</strong> crean su cuenta, arman su primera meta, le suman plata por primera vez y vuelven después de una semana. Es solo el número: no va quién, ni qué meta, ni cuánta plata. Para no contarte
          dos veces, tu navegador anota qué ya se contó y el día de tu primera visita; eso no se envía.
        </p>
        <p>
          <strong>Si nos escribís desde Contacto,</strong> tu nombre, tu mail, el motivo, tu consulta y la página desde la que escribiste nos llegan por mail. Los envía Resend, nuestro proveedor de mails. No
          los guardamos en la base de datos y los usamos solo para responderte.
        </p>
        <p>
          Podés borrar tu cuenta y la cartera guardada en ella vos mismo, cuando quieras: en Mi cartera, &ldquo;Borrar mi cuenta&rdquo;. Se borran en el momento y no se pueden
          recuperar. También podés pedirnos ver, corregir o borrar tus datos, según la Ley 25.326 de Protección de Datos Personales. Escribinos desde{" "}
          <BotonContacto className="underline underline-offset-2">Contacto</BotonContacto> o a{" "}
          <a href={`mailto:${site.contacto}`} className="underline underline-offset-2">
            {site.contacto}
          </a>
          .
        </p>
      </>
    ),
  },
  // Se muestra cuando el plan Pro está encendido (hoy, solo en las vistas previas).
  ...(PRO_ACTIVO
    ? [
        {
          id: "pro",
          titulo: "Rinde Pro",
          contenido: (
            <>
              <p>
                <strong>Rinde Pro cuesta {pesos(pro.precioMensual, 0)} por mes</strong> y se cobra con Mercado Pago, como una suscripción mensual automática. El pago lo procesa Mercado Pago: nosotros no vemos ni guardamos los
                datos de tu tarjeta. Guardamos solo el estado de tu suscripción (activa, pausada o cancelada), hasta cuándo tenés Pro y el número de suscripción de Mercado Pago.
              </p>
              <p>
                <strong>Podés darte de baja cuando quieras</strong>, en el momento y sin pasos extra: tocá &ldquo;Pro&rdquo; arriba y después &ldquo;Cancelar la suscripción&rdquo;, o cancelala desde tu cuenta de Mercado Pago. No
                se te cobra más y seguís con Pro hasta el final del mes que pagaste.
              </p>
              <p>
                Los códigos promocionales dan Pro sin pagar por el tiempo que diga cada código, son personales y no se cambian por dinero. Pro no cambia los datos ni el orden de los rankings: solo muestra más detalle.
              </p>
              <p>
                <strong>Rindecito, el asistente de Rinde Pro,</strong> funciona con Claude, de Anthropic. Lo que le preguntás viaja a Anthropic para que arme la respuesta; Anthropic no lo usa para entrenar sus modelos.
                Nosotros no guardamos tus preguntas ni sus respuestas: la charla queda solo en tu navegador mientras la pestaña está abierta. Guardamos únicamente cuántas preguntas hiciste cada día, para el límite diario. No le
                escribas datos personales (DNI, CBU, claves). Sus respuestas son comparaciones con los datos del sitio, no asesoramiento personalizado.
              </p>
              <p>
                <strong>Subir fotos o capturas de tu tenencia o de tus operaciones, en Rinde Pro,</strong> también funciona con Claude, de Anthropic. Las capturas que subís viajan a nuestro servidor y a Anthropic para leerlas: Anthropic
                las borra dentro de los 30 días y no las usa para entrenar sus modelos. Nosotros no las guardamos: solo te mostramos lo que se leyó, y se suma a tu cartera únicamente lo que confirmes. Guardamos cuántas
                capturas se leyeron cada día, para el límite diario. Si querés, recortá tu nombre o tu número de cuenta antes de subirlas.
              </p>
              <p>
                <strong>Los mails de Rinde Pro usan la cartera guardada en tu cuenta:</strong> el informe de los domingos, para decirte cómo te fue, y los avisos de tu cartera, para contarte qué vence y qué plata podría
                rendir más. Nuestro servidor hace la cuenta y el mail sale por Resend, nuestro proveedor de mails. Guardamos qué aviso te mandamos y cuándo, para no repetirlo. Los apagás cuando quieras: desde el
                link de cada mail y, los avisos de la cartera, también en Alertas.
              </p>
            </>
          ),
        },
      ]
    : []),
  {
    id: "terminos",
    titulo: "Términos de uso",
    contenido: <p>Podés usar el sitio para fines personales. No está permitido extraer datos de forma automatizada ni presentar la información como propia. Las marcas mencionadas pertenecen a sus dueños; usamos monogramas propios.</p>,
  },
];

export default function Legal() {
  return (
    <>
      <PageHeader titulo="Legal" bajada="Lo que tenés que saber antes de usar el sitio, en castellano." />
      <Documento secciones={secciones} />
    </>
  );
}
