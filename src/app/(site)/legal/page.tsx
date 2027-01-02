import type { Metadata } from "next";
import { BotonContacto, BotonTramite } from "@/components/modules/contacto/boton";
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

/** REVISAR CON UN ABOGADO: son borradores nuestros. Al cambiar cualquier texto de esta página, actualizar la fecha. */
const VERSION = "2 de enero de 2027";

const DEFENSA_DEL_CONSUMIDOR = "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario";
const RECLAMO_AAIP = "https://www.argentina.gob.ar/aaip/datospersonales/reclama";
const LINK = "underline underline-offset-2";

const Mail = () => (
  <a href={`mailto:${site.contacto}`} className={LINK}>
    {site.contacto}
  </a>
);

const Externo = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
    {children}
  </a>
);

const PROVEEDORES: { nombre: string; recibe: string; donde: string; soloPro?: boolean }[] = [
  { nombre: "Supabase", recibe: "Guarda tu cuenta: tu mail, tu cartera, tus alertas y el estado de Rinde Pro", donde: "Brasil (San Pablo)" },
  { nombre: "Vercel", recibe: "Publica el sitio: tu dirección IP y las páginas que pedís", donde: "Estados Unidos" },
  { nombre: "Resend", recibe: "Manda los mails: tu dirección y lo que dice cada mail", donde: "Estados Unidos" },
  { nombre: "Mercado Pago", recibe: "Cobra Rinde Pro: el mail de tu cuenta de Mercado Pago y tu medio de pago", donde: "Argentina", soloPro: true },
  { nombre: "Anthropic", recibe: "Hace andar a Rindecito y lee las capturas: lo que le preguntás y las imágenes que subís", donde: "Estados Unidos", soloPro: true },
];

const secciones: Seccion[] = [
  {
    id: "version",
    titulo: "Antes de leer",
    contenido: (
      <>
        <p>
          Estos textos son del {VERSION}. Todavía los tiene que revisar un abogado: si algo cambia, lo vas a ver acá con la fecha nueva.
        </p>
        <p>
          {site.responsable && (
            <>
              Responde por el sitio y por tus datos {site.responsable.nombre}, CUIT {site.responsable.cuit}, con domicilio en {site.responsable.domicilio}.{" "}
            </>
          )}
          Para cualquier consulta o reclamo, escribinos desde <BotonContacto className={LINK}>Contacto</BotonContacto> o a <Mail />.
        </p>
      </>
    ),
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
        <p>
          Las “ideas” de tu cartera{PRO_ACTIVO && ", los mails y las respuestas de Rindecito"} son comparaciones genéricas a partir de datos de mercado: cada persona tiene objetivos, plazos y tolerancia al riesgo distintos. Antes
          de invertir, informate y consultá a un profesional.
        </p>
      </>
    ),
  },
  {
    id: "datos",
    titulo: "Sobre los datos",
    contenido: (
      <p>
        Los datos vienen de fuentes públicas y de terceros, que están en <a href="/metodologia">Metodología</a> y al pie de cada página. Pueden tener demoras, errores u omisiones. Validamos cada dato antes de mostrarlo, pero no
        garantizamos su exactitud. Verificá las condiciones con cada entidad antes de operar. Los rendimientos pasados no garantizan rendimientos futuros.
      </p>
    ),
  },
  {
    id: "terminos",
    titulo: "Términos de uso",
    contenido: (
      <>
        <p>Al usar {site.name} aceptás estos términos. Si no estás de acuerdo con alguno, no lo uses.</p>
        <p>
          <strong>Para qué sirve.</strong> Es un sitio de información: no operamos por vos, no recibimos tu plata y no somos parte de lo que contrates con un banco, una billetera, un broker o un exchange. Las decisiones sobre tu
          plata las tomás vos.
        </p>
        <p>
          <strong>Tu cuenta es opcional y gratis.</strong> Entrás con tu mail{ingresoConGoogle && " o con Google"}, así que cuidá quién tiene acceso a él. Cargá solo datos tuyos.
        </p>
        <p>
          <strong>Qué no se puede hacer.</strong> Podés usar el sitio para fines personales. No está permitido extraer datos de forma automatizada, presentar la información como propia, entrar a cuentas ajenas ni intentar que el
          sitio deje de andar.
        </p>
        <p>
          <strong>Puede fallar.</strong> Trabajamos para que ande siempre, pero puede cortarse, mostrar un dato con demora o cambiar. Si algo depende de una fecha o de un precio, confirmalo con tu entidad.
        </p>
        <p>
          <strong>Marcas.</strong> Las marcas mencionadas pertenecen a sus dueños y aparecen solo para identificar a cada entidad.
        </p>
        <p>
          <strong>Cambios y reclamos.</strong> Si cambiamos estos términos, ponemos la fecha nueva arriba. Se aplican las leyes de la Argentina, y nada de lo que dice acá te quita los derechos que te da la Ley 24.240 de Defensa
          del Consumidor. También podés reclamar en <Externo href={DEFENSA_DEL_CONSUMIDOR}>Defensa del Consumidor</Externo>.
        </p>
      </>
    ),
  },
  // Se muestra cuando el plan Pro está encendido (en producción lo está: cobra de verdad).
  ...(PRO_ACTIVO
    ? [
        {
          id: "pro",
          titulo: "Rinde Pro",
          contenido: (
            <>
              <p>
                <strong>Rinde Pro cuesta {pesos(pro.precioMensual, 0)} por mes</strong> y se cobra con Mercado Pago, como una suscripción mensual que se renueva sola. Para contratarlo tenés que ser mayor de 18 años. Si cambia el
                precio, te avisamos por mail antes de cobrarte el nuevo.
              </p>
              <p>
                <strong>Podés arrepentirte dentro de los 10 días corridos</strong> desde que te suscribiste (artículo 34 de la Ley 24.240): cancelamos la suscripción y te devolvemos lo que pagaste. Se pide con el{" "}
                <BotonTramite tramite="arrepentimiento" className={LINK} />, sin ingresar a ninguna cuenta.
              </p>
              <p>
                <strong>Podés darte de baja cuando quieras.</strong> En el momento, desde tu cuenta: tocá &ldquo;Pro&rdquo; arriba y después &ldquo;Cancelar la suscripción&rdquo;. O desde Mercado Pago, o con el{" "}
                <BotonTramite tramite="baja" className={LINK} />, también sin ingresar. No se te cobra más y seguís con Pro hasta el final del mes que pagaste.
              </p>
              <p>
                Los códigos promocionales dan Pro sin pagar por el tiempo que diga cada código, son personales y no se cambian por dinero. Pro no cambia los datos ni el orden de los rankings: solo muestra más detalle.
              </p>
            </>
          ),
        },
      ]
    : []),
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
    titulo: "Política de privacidad",
    contenido: (
      <>
        <p>
          <strong>Sin cuenta, tu cartera, tus metas y tus alertas se guardan solo en tu navegador.</strong> No las enviamos a ningún servidor. Para valuar tu cartera pedimos al servidor solo los precios de los instrumentos (por
          ejemplo, “AAPL”), nunca las cantidades ni los montos. Si borrás los datos del navegador, se borran: exportalas antes.
        </p>
        <p>
          <strong>Con cuenta (es opcional),</strong> guardamos tu mail, tu cartera y tus alertas para que las veas desde cualquier dispositivo. Tus metas siguen solo en tu navegador. Cada cuenta ve solo lo suyo: lo controla la base
          de datos, no solo la web. No vendemos tus datos ni los usamos para otra cosa. Darnos tu mail es voluntario: sin él, podés usar el resto del sitio igual.
        </p>
        {ingresoConGoogle && (
          <p>
            <strong>Si ingresás con Google,</strong> le pedimos solo tu dirección de mail, para reconocer tu cuenta. No vemos tu contraseña, tus correos, tus contactos ni nada más de tu cuenta de Google, y no le mandamos tu
            cartera. Podés sacarle el acceso a {site.name} cuando quieras desde tu cuenta de Google y seguir ingresando con el código que llega a tu mail.
          </p>
        )}
        {PRO_ACTIVO && (
          <>
            <p>
              <strong>Con Rinde Pro,</strong> el pago lo procesa Mercado Pago: nosotros no vemos ni guardamos los datos de tu tarjeta. Guardamos el estado de tu suscripción, hasta cuándo tenés Pro y el número de suscripción.
            </p>
            <p>
              <strong>Rindecito, el asistente de Rinde Pro,</strong> funciona con Claude, de Anthropic. Lo que le preguntás viaja a Anthropic para que arme la respuesta; Anthropic no lo usa para entrenar sus modelos. Nosotros no
              guardamos tus preguntas ni sus respuestas: la charla queda solo en tu navegador mientras la pestaña está abierta. Guardamos únicamente cuántas preguntas hiciste cada día, para el límite diario. No le escribas datos
              personales (DNI, CBU, claves).
            </p>
            <p>
              <strong>Las fotos o capturas de tu tenencia o de tus operaciones</strong> viajan a nuestro servidor y a Anthropic para leerlas: Anthropic las borra dentro de los 30 días y no las usa para entrenar sus modelos. Nosotros
              no las guardamos: solo te mostramos lo que se leyó, y se suma a tu cartera únicamente lo que confirmes. Guardamos cuántas capturas se leyeron cada día, para el límite diario. Si querés, recortá tu nombre o tu número
              de cuenta antes de subirlas.
            </p>
            <p>
              <strong>Los mails de Rinde Pro usan la cartera guardada en tu cuenta:</strong> el informe de los domingos, para decirte cómo te fue, y los avisos de tu cartera, para contarte qué vence y qué plata podría rendir más.
              Guardamos qué aviso te mandamos y cuándo, para no repetirlo. Los apagás cuando quieras: desde el link de cada mail y, los avisos de la cartera, también en Alertas.
            </p>
          </>
        )}
        <p>
          <strong>Si nos escribís desde Contacto{PRO_ACTIVO && " o pedís una baja"},</strong> lo que completaste y la página desde la que escribiste nos llegan por mail. No los guardamos en la base de datos y los usamos solo para
          responderte.
        </p>
        <p>
          <strong>Contamos las visitas</strong> con Vercel Web Analytics: qué páginas se visitan, desde qué sitio se llega, el país y el tipo de dispositivo. No usa cookies ni anota quién sos, y solo recibe la página visitada: nunca
          lo que cargás en la web ni lo que va en la dirección después del “?”.
        </p>
        <p>
          <strong>También contamos cuántas personas</strong> crean su cuenta, arman su primera meta, le suman plata por primera vez y vuelven después de una semana. Es solo el número: no va quién, ni qué meta, ni cuánta plata. Para
          no contarte dos veces, tu navegador anota qué ya se contó y el día de tu primera visita; eso no se envía.
        </p>
        <p>
          <strong>Quién más recibe datos.</strong> Son los proveedores que hacen andar el sitio. Varios están fuera de la Argentina, en países que la Argentina no incluye en su lista de protección adecuada: al crear tu cuenta aceptás
          que tus datos viajen ahí.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Proveedor</th>
              <th scope="col">Qué hace y qué recibe</th>
              <th scope="col">Dónde</th>
            </tr>
          </thead>
          <tbody>
            {PROVEEDORES.filter((p) => PRO_ACTIVO || !p.soloPro).map((p) => (
              <tr key={p.nombre}>
                <td>{p.nombre}</td>
                <td>{p.recibe}</td>
                <td>{p.donde}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <strong>Cuánto tiempo.</strong> Mientras tengas tu cuenta. Podés borrarla vos, cuando quieras: en Mi cartera, &ldquo;Borrar mi cuenta&rdquo;. Se borra todo en el momento y no se puede recuperar. En las copias de seguridad
          puede quedar hasta 30 días más.
        </p>
        <p>
          <strong>Tus derechos.</strong> Podés pedirnos ver tus datos (te contestamos en 10 días corridos), corregirlos o borrarlos (en 5 días hábiles). Es gratis; ver los datos, una vez cada seis meses. Escribinos desde{" "}
          <BotonContacto className={LINK}>Contacto</BotonContacto> o a <Mail />. Lo dice la Ley 25.326 de Protección de Datos Personales.
        </p>
        {/* Texto obligatorio, palabra por palabra: Resolución AAIP 14/2018, art. 3. */}
        <p>
          La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por
          incumplimiento de las normas vigentes en materia de protección de datos personales. <Externo href={RECLAMO_AAIP}>Reclamar en la Agencia</Externo>.
        </p>
      </>
    ),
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
