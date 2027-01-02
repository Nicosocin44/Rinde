# Publicar el sitio: de Claude Code a una página con dominio propio

> Responde la duda del audio: "no entiendo cómo pasar de Claude a una página". Está escrito para los fundadores, no para programadores. Claude Code puede hacer casi todo esto con ustedes; las partes que requieren cuentas, pagos o claves las hacen ustedes.

---

## La idea en 30 segundos

1. **El código vive en GitHub** (un repositorio, como una carpeta en la nube con historial de cambios).
2. **Vercel** lee ese repositorio y publica el sitio. Cada vez que Claude Code sube un cambio, el sitio se actualiza solo.
3. **El dominio** (`rinde.com.ar`, por ejemplo) se compra aparte y se "apunta" a Vercel.

```
Claude Code ──(git push)──► GitHub ──(automático)──► Vercel ──► rinde.com.ar
```

---

## Paso a paso

### 1. GitHub
- Creen una cuenta en github.com (gratis) si no tienen.
- En la carpeta del proyecto, pídanle a Claude Code: *"Creá un repositorio privado en GitHub llamado rinde y subí el proyecto"*. Les va a pedir instalar o loguear la herramienta `gh`: sigan sus instrucciones.
- Pueden invitarse mutuamente al repositorio para trabajar los dos.

### 2. Vercel
- Creen una cuenta en vercel.com entrando **con GitHub**.
- "Add New → Project" → elijan el repositorio `rinde` → "Deploy". En un par de minutos tienen una URL del tipo `rinde.vercel.app`.
- **Lo mejor para corregir:** cada rama o cambio genera una **URL de vista previa** propia. Pueden revisar una versión nueva en el celular antes de publicarla.
- Las variables de entorno (claves de APIs, Supabase) se cargan en *Settings → Environment Variables*. Nunca en el código.

> **Importante (plan):** el plan gratuito de Vercel (Hobby) es **solo para uso personal y no comercial**. Mientras el sitio esté en prueba, alcanza. **Cuando haya afiliados, publicidad o cobros, hay que pasar al plan Pro** (pago mensual). Revisen las condiciones vigentes en vercel.com/pricing.

### 3. Dominio
**Opción A: `.com.ar` en NIC Argentina** (el registro oficial)
- Se necesita **CUIT/CUIL y Clave Fiscal nivel 2 o superior**. Se tramita en nic.ar (vía Trámites a Distancia) y se paga con tarjeta. Tiene un costo anual: consulten la tarifa vigente.
- El dominio queda a nombre del CUIT de quien lo registra. **Decidan a nombre de quién va** (o de una sociedad, si arman una).

**Opción B: `.com`** en un registrador internacional (Cloudflare Registrar, Namecheap, etc.). Recomendable registrar también el `.com` para proteger la marca.

### 4. Conectar el dominio con Vercel
- En Vercel: *Project → Settings → Domains → Add* → escriban el dominio.
- Vercel les dice qué registros DNS cargar (un registro A y/o un CNAME). Se cargan en NIC Argentina (en la delegación del dominio) o en el registrador que usen. Alternativa simple: delegar el dominio a los servidores de nombres de Vercel.
- El certificado de seguridad (https) lo pone Vercel solo. La propagación puede tardar desde minutos hasta unas horas.

### 5. Base de datos y cuentas (fase 2)
- Creen un proyecto en supabase.com (tiene plan gratuito para empezar).
- Pasen a Claude Code la URL y las claves **por variables de entorno** (`.env.local` en su computadora y Settings en Vercel). Claude Code arma las tablas y la conexión.

### 5 bis. "Continuar con Google"
Lo hace una sola vez quien tenga acceso a la cuenta de Google de Rinde, a Supabase y a Vercel. Mientras falte algo, el botón no aparece y se ingresa con el mail.

1. **Google Cloud** (console.cloud.google.com → *Google Auth Platform*). Crear el proyecto "Rinde" y completar:
   - *Branding:* nombre **Rinde**, mail de soporte, página principal `https://www.donderinde.com.ar`, privacidad y términos `https://www.donderinde.com.ar/legal`, dominio autorizado `donderinde.com.ar`.
   - *Audience:* **External**, y después **Publish app**. Sin publicarla, solo entran los mails cargados como prueba.
   - *Clients → Create client → Web application.* En *Authorized redirect URIs*, estas dos, letra por letra: `https://www.donderinde.com.ar/ingresar/google` y `http://localhost:3000/ingresar/google`.
   - Al crearlo da un **Client ID** (no es secreto) y un **Client Secret** (sí: se muestra una sola vez y va solo en Supabase; nunca en el código ni en un chat).
2. **Supabase** → *Authentication → Sign In / Providers → Google:* prenderlo, pegar el Client ID y el Client Secret, y guardar. "Skip nonce checks" queda **apagado**.
3. **Vercel** → *Settings → Environment Variables:* `NEXT_PUBLIC_GOOGLE_CLIENT_ID` con el Client ID, **solo en Production** (Google no acepta las direcciones de las vistas previas). Volver a publicar. En la compu va en `.env.local`.

Los pasos 1 y 2 están hechos (31/12/2026, proyecto `rinde-519403`). Google ya muestra el nombre, "Ir a Rinde". Para que muestre también el logo hay que subirlo en *Branding* y pasar la verificación de Google.

### 6. Tareas programadas (fase 2)
- Las alertas y los snapshots diarios de tasas corren con **Vercel Cron** (se configura en el repo). Claude Code lo deja armado.

### 7. Avisos si algo se cae
`https://www.donderinde.com.ar/api/salud` contesta **200** si andan la base y las cuatro fuentes principales, y **503** si falla alguna (y dice cuál). Un servicio de afuera la consulta cada 5 minutos y manda un mail cuando falla. Tiene que ser de afuera: si se cae el sitio, el sitio no puede avisar.

1. Crear una cuenta en un servicio de monitoreo. Sirve el plan gratis de UptimeRobot (uptimerobot.com): 50 controles cada 5 minutos.
2. Agregar dos controles HTTP(s): `https://www.donderinde.com.ar/` y `https://www.donderinde.com.ar/api/salud`.
3. Poner como contactos los mails de los dos, y confirmar cada uno.

| El aviso dice | Qué pasa | Qué hacer |
|---|---|---|
| Falla el Inicio | El sitio está caído | "Si algo sale mal", acá abajo |
| `"base": false` | No anda Supabase: nadie puede ingresar ni ver su cartera guardada | Mirar status.supabase.com y el panel del proyecto |
| Una fuente en `false` | Esa fuente no contesta | Nada urgente: la web sigue con el último dato y su hora |

### 8. Si algo sale mal: volver a la versión anterior
Volver atrás no toca la base de datos ni las variables de entorno: vuelve solo el código.

**Desde Vercel (segundos).** *Project → Deployments* → en la última versión que andaba bien, menú **⋯ → Instant Rollback** → confirmar. Con el plan Pro se puede volver a cualquier versión que haya estado publicada. **Ojo:** después de esto, lo que se una a `main` **no se publica solo**. Cuando esté arreglado, hay que entrar a la versión nueva y tocar **Promote to Production**.

**Desde GitHub (unos 2 minutos).** En el Pull Request que trajo el problema, botón **Revert** → se abre un PR nuevo → unirlo. Vercel publica en 30 a 45 segundos. Sirve para quien no tiene acceso a Vercel. Como dice `COMO_TRABAJAMOS.md`, el otro lo aprueba antes, aunque sea rápido: avisarle por WhatsApp en el momento.

Después de volver, abrir el Inicio, Dólar y `/api/salud` para confirmar. Las migraciones de la base no se deshacen: por eso cada una tiene que andar también con la versión anterior del sitio.

### 9. Copias de la base
- **Automáticas:** el plan Pro de Supabase guarda una por día, de los últimos 7 días (*Database → Backups*). El plan gratis no guarda ninguna.
- **A mano:** `pnpm db:respaldar` deja un archivo en la carpeta "Respaldos Rinde" del usuario de la compu. Hacer una antes de cada migración. **Tiene datos personales:** nunca va al repositorio ni a un chat. Borrar las que tengan más de 30 días: es lo que dice Privacidad.
- **Para restaurar una hecha a mano:** en un proyecto **nuevo y vacío** de Supabase, aplicar las migraciones y correr `DESTINO=<dirección de esa base> node scripts/respaldo.mjs restaurar <archivo>`. Si la base de destino tiene algo, no toca nada. `tests/respaldo.test.ts` lo ensaya en cada PR con una base de prueba.

### 10. Pedidos de arrepentimiento y de baja
Los dos botones del pie mandan un mail a info@donderinde.com.ar con un código (`ARR-…` o `BAJA-…`) y los pasos a seguir. **Hay que resolverlos y contestar antes de 24 horas,** también los fines de semana: lo pide la [Disposición 954/2025](https://www.boletinoficial.gob.ar/detalleAviso/primera/330827/20250904). No cancelan solos, porque cualquiera podría escribir el mail de otro.

- **Arrepentimiento:** cancelar la suscripción en Mercado Pago y, si se suscribió hace 10 días corridos o menos, devolver el pago entero.
- **Baja:** cancelar la suscripción. Sigue con Pro hasta el final del mes pagado.

### 11. Antes de anunciarlo
- [ ] Dominio funcionando con https.
- [ ] Páginas legales publicadas (términos, privacidad, aviso de afiliados, "no es asesoramiento").
- [ ] Google Search Console verificado y sitemap enviado.
- [ ] Analytics funcionando.
- [ ] Imágenes para compartir (OG) revisadas en WhatsApp, X e Instagram.
- [ ] Probado en un Android y un iPhone reales, también instalado como app (PWA).
- [ ] Velocidad: Core Web Vitals en verde (Vercel Speed Insights o PageSpeed).
- [ ] Revisión legal (ver `PRODUCTO.md` §12).

---

## Costos para tener en el radar

| Concepto | Cuándo |
|---|---|
| Dominio `.com.ar` y/o `.com` | Desde el día que lo registran (anual) |
| Vercel Pro | Cuando el sitio genere ingresos o lo exija el uso |
| Supabase | Gratis al principio; pago si crece mucho |
| Proveedor de datos globales | Fase 3, si se suma |
| Email transaccional (alertas) | Fase 2; suele haber un plan gratuito al principio |

Los precios cambian: consúltenlos en cada sitio al momento de contratar.
