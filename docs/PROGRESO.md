# Progreso

> Escrito para los fundadores. Última actualización: sábado 02/01/2027, textos legales y botones de arrepentimiento y baja (rama `etapa-7-legal`).

## Cómo verlo

1. Si la compu no tiene pnpm: `npm install -g pnpm` (una sola vez).
2. En la carpeta del proyecto: `pnpm install` y después `pnpm dev`.
3. Abrir **http://localhost:3000**.

Si la página se recarga sola sin parar: frenar `pnpm dev`, borrar la carpeta `.next/dev` (la caché de desarrollo; se vuelve a armar sola) y arrancarlo de nuevo. Pasó el 19/12/2026 con la caché en 2,9 GB.

Otros comandos: `pnpm test` (cálculos), `pnpm test:e2e` (recorre el sitio con un navegador), `pnpm shots` (capturas de todas las pantallas), `pnpm build` (versión de producción), `pnpm test:live` (prueba contra las fuentes reales).

---

## Textos legales y botones de arrepentimiento y baja (rama `etapa-7-legal`, 02/01/2027)

> Etapa 7, la última de la revisión previa al lanzamiento. **Los textos son borradores nuestros: revisar con un abogado.**

- **Botón de arrepentimiento y botón de baja de servicio,** en el pie de todas las páginas. Los pide la [Disposición 954/2025](https://www.boletinoficial.gob.ar/detalleAviso/primera/330827/20250904) a quien cobra un servicio. No hace falta cuenta: se escribe el mail, aparece un código y nos llega un mail con lo que hay que hacer. **Hay que contestarlos antes de 24 horas** (`docs/DEPLOY.md` §10).
- **Términos completos,** con las condiciones de Rinde Pro: precio, renovación, baja y 10 días para arrepentirse.
- **Privacidad:** qué recibe cada proveedor y en qué país, cuánto se guarda, los plazos para pedir, corregir o borrar los datos, y el texto obligatorio de la [Resolución AAIP 14/2018](https://www.argentina.gob.ar/normativa/nacional/norma-307621/texto).
- **Antes de crear la cuenta y de pagar** se dice qué se acepta, con los enlaces.
- **El pie** enlaza Términos, Privacidad y Aviso de afiliados por separado.

**Falta un dato de ustedes:** nombre, CUIT y domicilio de quien responde por el sitio (`responsable`, en `src/config/site.ts`). Al completarlo aparece en Legal.

**Decisiones para revisar**
- El arrepentimiento devuelve el pago entero dentro de los 10 días, aunque la persona haya usado Pro.
- Para contratar Pro hay que ser mayor de 18.
- Si cambia el precio, avisamos por mail antes de cobrarlo.
- Los datos de una cuenta borrada pueden quedar hasta 30 días en las copias de seguridad.
- La página sigue diciendo que falta la revisión de un abogado, ahora sin nombrar documentos internos.

---

## Listo para operar y arreglos para el iPhone (rama `etapa-6-operacion`, 02/01/2027)

> Etapa 6 de la revisión previa al lanzamiento, y la prueba en WebKit (el motor de Safari) que faltaba de la 5.

**En el iPhone**
- **Guardar una meta ya no cierra la página.** En WebKit, la animación de cambio de pantalla junto con la hoja que se cierra la tiraba abajo. La meta quedaba guardada. Ahora, al guardar, cambia sin esa animación.
- **El gráfico de Mi cartera** ya no aparece más ancho que la pantalla.
- **La barra de arriba** no se dibuja dos veces si se baja enseguida, y **"¿Qué hubiera pasado?"** no cambia el número al abrir una página armada el día anterior.

**Para operar**
- **`/api/salud`** dice si andan la base y las cuatro fuentes principales. Falta la cuenta que la mira y avisa por mail (`docs/DEPLOY.md` §7).
- **Cómo volver a la versión anterior,** en `docs/DEPLOY.md` §8.
- **`pnpm db:respaldar`** guarda una copia de la base en la compu, y `scripts/respaldo.mjs` la restaura en una base vacía. Probado de punta a punta con una base de prueba, no con la real.
- **Cuatro eventos en Vercel Analytics:** Registro, Primera meta, Primer aporte y Volvió a la semana. Solo el número, sin quién ni montos (`src/lib/hitos.ts`).
- **Cada PR corre solo** los tipos, el estilo y los tests (`.github/workflows/pruebas.yml`).

**Decisión para revisar:** el texto de Privacidad suma un párrafo sobre esos cuatro eventos.

---

## Experiencia antes del lanzamiento (rama `etapa-5-experiencia`, 01/01/2027)

> Etapa 5 de la revisión previa al lanzamiento: 39 pantallas en cinco anchos, accesibilidad, velocidad y textos.

- **La fecha del cierre estaba mal en Dólar, Pesos y Calculadoras.** Un feriado, un fin de semana o antes de las 11 decía "Cierre del 1 ene" con precios del 30/12, porque DolarAPI le renueva la hora al MEP todos los días. El lunes 4 a las 9 iba a decir "En vivo" o "Cierre del 4 ene". Ahora usa la misma regla que Mercados (`momentoDeMercado`, `src/lib/data/freshness.ts`): el cierre de la última rueda. No cambia ningún precio ni ninguna cuenta.
- **Nada salta al cargar.** El contenido se corría 68 px cuando llegaba la barra de arriba, y en Mi cartera y Alertas el pie aparecía y se iba. Ahora tienen el lugar guardado.
- **Las barras de arriba y de abajo desenfocan lo que pasa por detrás,** como estaba diseñado. En Chrome no funcionaba y los textos se pisaban con los de la barra.
- **El buscador de Mercados no traba el teclado:** en un celular lento tardaba 0,6 segundos por letra; ahora, 0,2.
- **En el iPhone, tocar un buscador o un selector ya no agranda la pantalla** (Mercados y Opciones).
- **Un activo que no existe** mostraba dos veces la barra de arriba.
- **Si falla el marco del sitio,** sale una página nuestra en español y no la de Next en inglés (`src/app/global-error.tsx`).
- **Contraste:** el azul, el verde y el rojo del tema claro son apenas más oscuros, porque sobre las tablas no llegaban al mínimo. También se puede recorrer con el teclado la tabla de balances.
- **En el celular,** las descripciones de cada dólar se leen enteras, y en la tablet no se corta más el monto de "La misma plata, dos destinos".

---

## Mi cartera: dos textos más claros (rama `cartera-textos-claros`, 31/12/2026)

> Benja, sobre el aviso de Movimientos: "¿Qué es eso?". Y después: "Dale, corregí los dos textos".

- **El aviso de lo cargado con una foto, en una línea:** "KO está cargado con el precio promedio, como si lo hubieras comprado de una sola vez, el 10 feb 2026", con "Cambiar la fecha" y "Cargar cada compra". Antes eran un título, una bajada, un botón blanco y otra frase, y no nombraba al activo.
- **Si son varios con fechas distintas,** dice cuántos y las fechas quedan a un toque ("Ver las fechas"). Se muestran abiertas si hay una fecha para corregir.
- **Lo que se cuenta desde el día de la foto** ahora lo dice así: va al precio de ese día, no al promedio.
- **En la revisión del Excel de Balanz, "Dividendo en acciones" ya no figura como "Débito en pesos del dividendo".** Son los papeles que Balanz acredita cuando uno se divide: "SPY se dividió: cada uno pasó a ser 3. Ya lo contamos, no hace falta sumarlo". Si la división no está en nuestra tabla, pide comparar la cantidad con la de Balanz.
- **No cambia ninguna cuenta.**

---

## Mi cartera: lo de la foto, desde la primera compra (rama `cartera-fecha-primera-compra`, 31/12/2026)

> Benja: "Compré por primera vez ahí y me marca que arranque en diciembre" y "¿Puede ser que tome la fecha viendo la primera compra y, si no subiste movimientos, lo que pusiste a mano?".

- **El problema:** una foto de la tenencia no dice cuándo se compró, así que vale lo que contesta la persona. Con "Hace 1 año", el gráfico arrancaba el 31/12/2025 aunque la primera compra fuera de marzo, y esa fecha no se podía corregir.
- **Si subió los movimientos, manda la primera compra de cada activo** (`primerasCompras`, `src/lib/cartera/brokers/balanz.ts`). Hace falta cuando no se puede cargar cada compra, por ejemplo porque fueron en dólares: antes quedaba la fecha contestada. Vale en cualquier orden, y se avisa antes de guardar.
- **Si sube la foto después de los movimientos,** la pregunta viene con su primera compra elegida. Se puede cambiar.
- **Si no subió movimientos, vale lo que puso a mano,** y ahora se corrige: Movimientos → "Cambiar la fecha".
- **Cuándo no se cambia solo:** si a los movimientos les faltan compras de ese activo (la primera puede ser anterior) o si no figura. Ahí lo dice y ofrece de un toque "Contar desde el 27 mar".
- **Cuándo no se puede cambiar:** lo que se cuenta "desde hoy" (va al precio de hoy, no a lo que se pagó) y los bonos y las cripto (si la foto estaba en pesos, el precio salió del dólar de esa fecha).

### Para revisar
- **La pregunta de la foto ahora pide el día de la primera compra.** Antes, si compró de a poco, pedía "una fecha del medio", que compara mejor con la inflación pero hace arrancar el gráfico en un día que no es.

---

## Mi cartera y las acciones que se dividen (rama `grafico-primera-compra`, 31/12/2026)

> Benja: "Dale, arreglá lo de las acciones que se dividen".

- **El problema:** YPF pasó de 1 a 10 el 3/8/2026. Quien había cargado 10 a $ 60.000 en marzo tiene hoy 100, pero la cartera contaba 10 y mostraba una pérdida de $ 533.650 que no existía. Ahora cuenta 100 a $ 6.000 y muestra + $ 63.000. Pasaba igual con los cambios de ratio de los CEDEARs.
- **Lo que la persona cargó no se modifica.** Se convierte cada vez, para las cuentas (`enCantidadesDeHoy`, `src/lib/cartera/divisiones.ts`). En Movimientos se ve lo cargado y abajo "Hoy son 100"; en el detalle, además, cuándo se dividió. La copia que se baja sale como se cargó. Vale igual para los avisos y el informe por mail.
- **Cuándo no se convierte:** lo que sale de una foto o del Excel de tenencias (trae las cantidades de ese día), y una compra cuyo precio ya coincide con el de hoy ajustado (hay brokers que corrigen las operaciones viejas).
- **De dónde salen:** `data/ar/divisiones.ts`, 105 CEDEARs y 8 acciones desde 2020, contrastadas con el precio en EE.UU. × CCL. Con la tabla, esa cuenta queda pareja en 311 de los 314 CEDEARs con historia, y los otros tres tienen explicación (está en el archivo).
- **Las que vengan** se detectan por el salto del precio, solo si es un número claro de 2 a 10 y el papel venía operando. Probado contra 416 papeles desde 2020: ninguna falsa. Igual hay que sumar las nuevas a la tabla una vez por mes.
- **Al subir una foto o el archivo del broker,** también se compara en cantidades de hoy. Antes, con 10 YPF guardadas de marzo, una foto con 100 pedía "los movimientos que faltan" y vender 40 avisaba "Vendés más de lo que hay". Y si el papel se dividió, ahora entra cada compra y venta en vez del promedio (`tickersCompletos`).
- **Al cargar a mano** una compra de antes de una división, el formulario lo dice y pide la cantidad y el precio de ese día.
- **Más historia en el gráfico:** si data912 no tiene el papel o arranca tarde (Nvidia, en noviembre de 2025), se completa con Yahoo, como en "¿Y si hubieras invertido?". Antes esas compras se dibujaban a lo que costaron.

### Para revisar
- **Son cálculos:** conviene que los mire Nico.
- **Seis sin precio de esos días para contrastar** (AVGO, ORLY, SHOP, XLB, XLK, XLY): Yahoo informa la división para el papel de BYMA, y en todos los que sí se pueden contrastar coincide.
- **Del cambio de ratio de octubre de 2020 no hay lista publicada:** están los 31 que se ven en el precio, de 39.
- **Los repartos chicos** (menos de 1,5 por 1) no se cuentan.
- **HWM (Howmet):** el listado de BYMA dice 1:1, pero Comafi, que lo emite, publica 52:1, y es lo que da el precio desde el 23/10/2026. Se corrigió en `ratios-cedears.ts`.
- **Alertas de precio:** una alerta puesta antes de una división va a avisar mal, porque compara con el precio viejo. Hoy no hay ninguna afectada que sepamos; conviene resolverlo antes de la próxima división grande.

---

## El gráfico de Mi cartera, desde la primera compra (rama `grafico-primera-compra`, 31/12/2026)

> Benja: "Que parta el gráfico desde la primera compra".

- **Arranca en $ 0 el día de la primera compra.** Ya empezaba ese día, pero con el precio de cierre: salía con una ganancia (o una pérdida) y no se veía de dónde venía. Ahora parte de lo que se pagó, la misma base que usa el rendimiento. El primer punto dice "El 15 ene 2026 empezaste. Con $ X. Desde ahí se cuenta".
- **La fecha en que arranca está al pie,** contra el borde izquierdo, en todos los rangos. Antes la primera marca podía caer un mes después.
- **Sin un tramo vacío al principio.** Benja: "que la línea arranque en el primer depósito para que no haya toda una línea en la que no hay nada". Tenía tres causas:
  - Pedíamos precios de los últimos dos años: lo comprado antes se dibujaba en cero hasta ahí. Ahora se piden desde el año de la primera compra (hasta 2018, el primero con MEP). Al servidor viaja solo el año. También corrige el rendimiento y la comparación con el dólar y el plazo fijo de esas carteras, que arrancaba dos años atrás.
  - data912 tiene roto el 3/8/2023 en medio mercado y se perdía todo lo anterior (ver abajo).
  - Si la plata estuvo depositada sin invertirse, la línea arranca cuando empieza a moverse (`sinTramoQuieto`).
- «Ganás» en pesos no cambia. En dólares, ahora entra lo comprado hace más de dos años, que antes quedaba afuera por falta del MEP de ese día.
- La cuenta está en `carteraEnElTiempo` (`src/lib/cartera/resultado.ts`), con sus tests.

### Precios viejos al doble (corregido en la misma rama)
El 3/8/2023 data912 tiene a medio mercado a la mitad, y el 28 y 29/11/2023 a MELI y NFLX a otro precio. La vuelta parecía un cambio de ratio: en unos papeles se perdía la historia anterior (Galicia, YPF, Tesla, Coca-Cola) y en otros se multiplicaba por dos (**Microsoft, Mercado Libre, QQQ**), así que las fichas, el comparador y "¿Y si hubieras invertido?" daban mal antes de esa fecha. Se sacan esos días en el adapter (`sinDiasRotos`). Contrastado a mano: MSFT en enero de 2023, US$ 247,8 ÷ 30 × CCL ≈ $ 3.020; antes daba 6.056, ahora 3.028.

### Para revisar
- **Si alguien vendió todo y volvió meses después,** ese hueco del medio se sigue viendo en cero: ahí no tenía nada.
- **Cartera cargada con una foto:** el precio es el promedio y la fecha aproximada, así que la línea puede saltar en la primera semana desde $ 0 hasta casi toda la ganancia. Se corrige al subir el archivo del broker, que trae cada compra.

---

## Mi cartera, rediseñada (rama `cartera-rediseno`, 28 al 31/12/2026)

> Benja: "Que rediseñes mi cartera, que sea más fácil entender todo. No lo hagas tan colorido como calculadoras. Quiero sacar una foto a las tenencias y cargarlas, y por otro lado subir el Excel del broker para ver los movimientos y el detalle de cuándo se pagó cada acción".

- **Arriba, tres cuentas que cierran:** Tenés = Te costó + Ganás, y cuánto cambió hoy. Al lado, el gráfico. En el celular, «Ganás» va pegado al total y el gráfico después. En pesos o en dólares, y esa moneda vale para toda la pantalla.
- **El gráfico muestra cuánto venías ganando** (31/12): lo que valía cada día menos lo que te había costado hasta ahí, verde arriba del cero y rojo abajo. Antes mostraba cuánto valía, y cada vez que sumabas plata parecía una ganancia. Termina en el «Ganás» de al lado. Si falta el dólar de alguna compra, muestra cuánto valía y lo dice.
- **Sin tarjeta** (31/12, pedido de Benja): el total y el gráfico van sueltos en la página.
- **Con el dólar de ahora** (31/12): el total usaba el último cierre guardado del MEP y no el de la barra de arriba. Cambiaba solo un rato después, con el mercado cerrado.
- **«Te costó» en dólares, con el MEP exacto de cada día** (31/12): tomaba uno por semana. En promedio le erraba 0,9 % y, el peor día (27/10/2025), 10 %.
- **"Por la suba del dólar"** (31/12): un bono que bajó de US$ 78 a US$ 72 y al lado dice "+7 %" parecía un error. Ahora el renglón y el detalle dicen por qué.
- **Tres noticias y en español** (31/12), una por activo. Antes eran hasta ocho, algunas en inglés.
- **Un porcentaje menos** (31/12): la TIR quedó solo en modo Pro. «Ganás» y el rendimiento contra la inflación son dos cuentas distintas, y abajo se explica por qué.
- **Encabezado más chico con tu cartera ya cargada** (31/12): sin la bajada y con el título más chico.
- **Tres solapas** en vez de una página de seis pantallas:
  - **Lo que tenés:** cada activo en un renglón, con lo que te costó, lo que vale y lo que ganás. Abajo, cómo está repartido, las ideas y las noticias.
  - **Movimientos:** cada compra, venta y cobro por mes, con el día, el precio, lo que pagaste con la comisión y cuánto cambió desde entonces. De una venta, cuánto dejó. Se filtra por activo. Abajo, comisiones y cobros.
  - **Cómo te fue:** contra la inflación, el dólar y el plazo fijo, y cuánto rindió cada mes.
- **Al tocar un activo:** cuánto tenés, a cuánto lo pagaste en promedio, cuánto vale y cada movimiento con su fecha y su precio. Borrar ahora pide confirmar.
- **Un solo botón "Cargar", con tres caminos:**
  1. **Foto de lo que tenés** (Rinde Pro): sacar la foto con el celular, elegirla, arrastrarla o pegarla con Ctrl + V.
  2. **Archivo de tus movimientos** (Excel o CSV): primero dónde soltarlo; abajo, cómo se baja de cada broker.
  3. **A mano.**
- **Se complementan:** lo cargado con una foto queda al precio promedio; al subir el archivo se reemplaza por cada compra, sin contar nada dos veces. Mientras falte, Movimientos lo avisa.
- **La revisión** antes de guardar separa lo que se suma de lo que no. "Desde cuándo lo tenés" se contesta con un toque (hace 3 meses, 6 meses, 1 año, 2 años) y se sigue preguntando: no se supone.
- **Cuentas nuevas** en `src/lib/cartera/resultado.ts` (te costó y ganás en cada moneda, cambio desde cada compra, resultado de cada venta), con `tests/cartera-resultado.test.ts`.
- **Tests:** `tests/recorridos/cargar-cartera.spec.ts` hace el camino completo (foto → revisión → archivo → detalle → borrar) y `tests/e2e/cartera.spec.ts` controla que Tenés, Te costó y Ganás cierren.
- **Sin probar:** fotos sacadas a una pantalla con la IA real (acá contesta una de prueba). Se le avisó en las instrucciones que pueden venir así.

### Decisiones para revisar
- **Cambió una cuenta: el rendimiento del primer día.** Se medía contra el precio de mercado de ese día y ahora contra lo que pagaste, como ya se hacía con las compras siguientes. Con una cartera cargada con foto (fecha aproximada), arriba decía "Ganás 34 %" y abajo "rindió 6 %, menos que la inflación". En la cartera de ejemplo no cambia el número que se ve. Las fórmulas y sus pruebas no se tocaron.
- **"¿Le ganaste a la inflación?"** ahora contesta en poder de compra ("No: perdiste 14,7 % de poder de compra"). Antes decía "14,7 pp", que no es la resta de los dos porcentajes de al lado. Con menos de un mes de historia, espera.
- **"Te costó" en dólares** usa el MEP del día de cada compra. Tenemos dos años de MEP: si una compra es anterior, ese activo no entra en la cuenta y se avisa.
- **La unidad "Real" pasó a "Descontar la inflación"**, en las barras de cada mes. La línea del valor en pesos constantes ya no está: el gráfico pasó arriba, junto al total (pedido de Benja), y ahí muestra pesos o dólares.
- **El gráfico ya no muestra cuánto valía la cartera,** solo cuánto ganabas. Lo que valía cada día se lee al recorrerlo ("Tenías $ X y te había costado $ Y"). Lo que vendiste deja de contarse, igual que en «Ganás», y se aclara.
- **Los botones "JSON" y "CSV"** están en el menú de tres puntos: "Bajar los movimientos" y "Bajar una copia completa".

---

## Dónde comprar dólares: sin el MEP ni Bytelime (rama `dolar-sin-mep-ni-bytelime`, 31/12/2026)

> Benja, con una captura de las listas de abajo del ranking: "Sacá el de dólar MEP y Bytelime".

- **"Dólar MEP en un broker" salió de "Precios con condiciones especiales".** El MEP sigue en el resto del sitio: la barra de arriba, Dólar y su gráfico, Comparar, las alertas y Mi cartera.
- **Brubank entró al ranking.** Se veía a $ 1.675, el precio de CriptoYa para cualquier cliente, con el cartel "Solo para clientes Ultra", que es de otro precio: el de ComparaDolar ($ 1.650). Pasó porque CriptoYa volvió a actualizar Brubank. Ahora el cartel va solo si el precio que se muestra es el de Ultra (`condicionesDeLoElegido`), que queda como respaldo si CriptoYa se atrasa.
- **Bytelime salió de "Excluimos… ¿Por qué?".** Ya no estaba en el ranking (24/11/2026) y no va a volver mientras no tenga web ni app. Si no se excluye ningún precio, esa lista no aparece.
- **"Excluimos 1 cotizaciones"** ahora dice "1 cotización".
- **/metodologia al día:** decía que no sumábamos Galicia, Santander, BBVA ni Macro porque ninguna fuente los tenía al día. Era cierto en noviembre; el 31/12/2026 CriptoYa los actualiza cada pocos minutos y ya están en el ranking. Sigue faltando Mercado Pago.
- Tests en `tests/validacion.test.ts` y `tests/dolar-financiero.test.ts`.

---

## Continuar con Google (rama `google-ingresar`, 31/12/2026)

> Nico: "Queremos agregar la opción de continuar con Google para crear una cuenta".

- **Dónde está:** en los tres lugares donde se ingresa (el menú, Mi cartera y antes de pagar Rinde Pro), arriba del mail. El código por mail sigue igual.
- **Es la misma cuenta:** se unen por la dirección de mail. Quien entraba con el código encuentra su cartera. También se suma lo cargado sin cuenta y, con Rinde Pro, pasa a modo Pro, como con el mail.
- **Vuelve a donde estaba.** Si iba a pagar Pro, se reabre el cartel. Si cancela en Google, vuelve sin ingresar.
- **Google dice "Ir a Rinde",** con el link a nuestra privacidad. Con la forma estándar de Supabase diría `xxxx.supabase.co`. Por eso Google vuelve a `/ingresar/google` y Supabase revisa el comprobante. Le pedimos solo el mail: ni nombre, ni foto, ni contactos.
- **Cuidados:** cada vuelta sirve una vez, por 15 minutos y en el navegador que la pidió. Un link armado por otra persona no abre ninguna sesión.
- **Adentro de Instagram, Facebook, X o TikTok el botón no aparece:** Google no deja ingresar desde el navegador de esas apps. Ahí queda el mail.
- **Textos:** "Ingresá con tu mail" pasó a "Ingresá o creá tu cuenta". La privacidad explica qué le pedimos a Google (se ve cuando el botón está prendido).
- **Configurado el 31/12/2026:** el proyecto "Rinde" de Google Cloud (`rinde-519403`, de la cuenta de Google de Rinde), publicado, y Google prendido en Supabase. **Probado con el Google real** en la compu: entró, volvió a donde estaba y abrió "Tu cuenta". Google nos pasó solo el mail.
- **Falta para que se vea en la web:** `NEXT_PUBLIC_GOOGLE_CLIENT_ID` en Vercel (solo Production) y publicar. Sin eso, el botón no aparece. Los pasos, en `docs/DEPLOY.md`, 5 bis.
- **Sin probar en vivo:** que alguien que ya entraba con el código use Google con el mismo mail (sí con la base de prueba).
- **Tests:** `tests/ingreso-google.test.ts` y `tests/recorridos/google.spec.ts` (con un Google de prueba).

### Decisiones para revisar
- **Google va primero y el mail después,** porque es un toque contra tres pasos. El mail ya no se selecciona solo al abrir: en el celular, el teclado taparía el botón.

---

## "¿Qué hubiera pasado?", con cualquier activo (rama `que-hubiera-cualquiera`, 30/12/2026)

> Benja, con una captura de la lista de seis opciones: "Que se pueda poner cualquier opción".

- **Un buscador en lugar de la lista.** Se busca por nombre o ticker entre todo lo que cotiza en BYMA: 404 CEDEARs, 72 acciones, 11 bonos en dólares y Ether. Los seis de antes quedan a la vista al abrir. En la compu se despliega debajo de la frase; en el celular va arriba, para que no lo tape el teclado.
- **La lista sale de lo que cotiza hoy** (la misma de Mercados), no de una escrita a mano, y se pide recién al abrir el buscador.
- **La historia se pide al elegir** (`/api/que-hubiera/historia`, guardada una hora). Solo de tickers que conocemos: uno inventado no llega a ninguna fuente.
- **De dónde sale:** data912; si no la tiene o tiene menos de dos años, el mismo papel en BYMA según Yahoo, siempre que las dos coincidan; si no, la acción en EE.UU. al MEP, y la fila lo dice. A los que operaron hoy se les suma el precio de hoy.
- **Si no alcanza la historia,** abajo dice desde cuándo hay precios, en vez de una explicación fija que solo valía para los seis de antes.
- **El buscador del sitio y el de Comparar, también con todos.** Usaban una lista escrita a mano con 62 CEDEARs; ahora suman los que cotizan en BYMA (`/api/buscar`). Si la fuente no responde, queda la lista de antes. Lo que empieza con lo escrito va primero, por ticker o por nombre ("coca" → KO).
- **Tests:** `tests/activos-qh.test.ts` y tres en `tests/e2e/flujos.spec.ts`.

### Decisiones para revisar
- LECAPs, plazos fijos en particular y fondos no están: no tenemos una historia comparable de cada uno.
- Para la mayoría de los CEDEARs hay unos dos años de historia: con "5 años" casi ninguno aparece.

---

## La ficha de los CEDEARs, pareja (rama `ficha-pareja`, 30/12/2026)

> Benja, con una captura del hueco debajo del gráfico de Nvidia: "Sacaría 3 de la parte de la derecha para que quede parejo, ¿cuáles sacarías?". Y después: "Dale, sacá esas tres y estirá el gráfico".

- **Salieron de "Datos clave", solo en los CEDEARs:** "Operaciones del día" (dice casi lo mismo que el volumen y las puntas), "Dólar implícito (CCL)" (queda el MEP, que es el de la frase de abajo del gráfico) y "Volumen en EE.UU." (el CEDEAR se opera acá).
- **El gráfico crece hasta emparejar la columna de la derecha.** Sacar tres filas no alcanzaba: sobraban 315 px y esas filas suman 147. En Nvidia pasa de 320 a 488 px. Como se ajusta solo, queda parejo tenga las filas que tenga.
- **Sin cambios** en las acciones argentinas (ahí la columna de datos es la más corta) ni en el alto del gráfico en celular y tablet, donde va todo en una sola columna.
- **Cómo:** `estirar` en `PriceChart`: ocupa el alto que sobra y `alto` pasa a ser el mínimo. El sombreado al arrastrar usa el alto real.

---

## Wall Street, con los índices de verdad (rama `wall-street-limpio`, 30/12/2026)

> Benja, con una captura de "Wall Street hoy": "Sacá lo de variación… y los vía. Además, ¿qué harías?". Y después: "Mostrá el índice real en las tres tarjetas".

- **Se fueron** la nota de abajo ("Variación de hoy del CEDEAR del ETF…") y los "vía SPY".
- **El número ahora es el del índice** (S&P 500, Nasdaq 100 y Dow Jones, de Yahoo), no el de su CEDEAR en BYMA. El 30/12: S&P 500 −0,84 % contra −0,54 % que mostrábamos. Sin la nota, la tarjeta habría dicho algo que no era. La línea del costado ya era de Nueva York: ahora número y dibujo salen del mismo lugar.
- **Cada tarjeta, como la del Merval:** variación, puntos y recorrido. Salió "en dólares · en pesos", que costaba entender; lo que se movió cada CEDEAR sigue en la tabla. Al tocarla abre la ficha de SPY, QQQ o DIA, como antes.
- **"Hoy" solo si es de hoy.** A la mañana, los feriados y los fines de semana el título dice "Wall Street, cierre del 30 dic".
- **Cuidados:** la variación es contra el cierre oficial anterior; una de más de 20 % no se muestra; si un índice no responde, queda su último dato solo si es de la misma rueda que los otros.
- **Tests:** 5 nuevos en `tests/yahoo.test.ts`.

### Decisiones para revisar
- **Permiso para mostrar los índices:** los valores del S&P 500 y el Dow Jones son de S&P Dow Jones Indices, y los del Nasdaq 100, de Nasdaq. Yahoo tampoco es una fuente oficial (ya estaba anotado para el Merval). Hay que revisar sus condiciones para uso comercial. Si no se puede, la alternativa es mostrar los ETF con su nombre ("SPY", "QQQ" y "DIA").

---

## El Inicio, sin fecha para Google (rama `inicio-sin-fecha`, 30/12/2026)

> Benja, con una captura del resultado de Google: "¿Por qué se ve con una fecha? Quiero que se vea sin".

- **Qué pasaba:** Google mostraba "16 dic 2026" antes de la descripción. Estima esa fecha con lo que lee en la página, y arriba del título decíamos "La foto de hoy, miércoles 16 de diciembre".
- **Ahora dice "La foto de hoy. Mercado abierto, 14:10".** En los bloques del Inicio, "Cierre del 16 dic" pasa a "Último cierre". El resto del sitio sigue diciendo el día.
- **Un dato desactualizado sigue diciendo de cuándo es,** también en el Inicio.
- **El nombre de arriba** (Benja: "Quiero el nombre arriba de Rinde"): seguía saliendo «donderinde.com.ar». Se sacó la dirección de los nombres posibles, porque la guía de Google dice que la usa si el nombre no lo convence, y el dato va solo, como en su ejemplo. Quedan "Rinde" y, si no, "Dónde Rinde".
- **Tarda:** el resultado cambia cuando Google vuelve a leer la página, y la decisión final sobre la fecha y el nombre es de Google.
- **Tests:** `tests/estado-dato.test.ts` y el del Inicio en `tests/e2e/smoke.spec.ts`.

---

## El pie, sin Noticias (rama `pie-sin-noticias`, 28/12/2026)

> Benja, con una captura de la columna «Mercado» del pie: "Sacá noticias de ahí".

- **«Mercado» queda con Dólar, Pesos, Mercados y Calculadoras.**
- **La página sigue:** se llega desde el Inicio ("Ver todas"), el buscador, las fichas de los activos y Mi cartera, y sigue en el mapa del sitio para Google. El enlace del pie era el único que estaba en todas las páginas.

---

## Vuelve el diseño anterior (rama `volver-diseno-anterior`, 28/12/2026)

> Nico: "Es el cambio de diseño que no nos había gustado. Hay que revertirlo, pero solo eso, no el resto".

- **Qué pasó:** el rediseño "La pizarra" (menú y tablero en verde oscuro, letra Archivo, Inicio con tablas) se publicó por un malentendido, con el Pull Request 141.
- **Se saca entero.** El código queda igual que en la rama `seguridad` antes de sumarle el rediseño. Siguen la seguridad, Cocos Bank, el modo Pro al ingresar, las calculadoras como frase, Metas y los datos diarios.
- **No volver a publicarlo** sin que lo pidan los dos. Si hace falta mirarlo, está en el commit `b2b5230`.

---

## Más seguridad en el sitio y en la base (rama `seguridad`, 28/12/2026)

- **Encabezados de seguridad en todas las páginas:** nadie puede mostrar Rinde adentro de otra página, y los formularios solo mandan a Rinde.
- **Topes por cuenta en la base** (migración `0011_topes.sql`): 2.000 activos, 20.000 movimientos y 100 alertas por persona, y un máximo de tamaño por fila. Hay que aplicarla con `pnpm db:migrar`; no necesita que se publique el código.
- **Formulario de contacto:** el límite de 5 por hora ahora cuenta la conexión de la casa, y hay un máximo de 50 por día entre todos.
- **Una dirección mal escrita de una ficha** muestra "Página no encontrada" en vez de un error.
- **Noticias:** solo se aceptan links web.
- **Tests:** `tests/recorridos/seguridad.spec.ts` (dos cuentas que prueban entrar a lo ajeno), `tests/seguridad.test.ts` y los topes en `tests/base-permisos.test.ts`.

### Decisiones para revisar
- **Los topes de la base** son una estimación holgada: una cartera de 60 movimientos usa el 0,3 %.
- **50 consultas por día en el formulario.** Al pasarlo, le muestra el mail de contacto para que escriba directo.

---

## Cocos Bank, con su nombre en el dólar (rama `cocos-bank`, 28/12/2026)

> Nico: "¿Tiene Cocos Bank? Porque estuve viendo en otras webs que figura".

- **Ya estaba, pero como "Cocos".** Es el dólar oficial del ex Banco Voii, que Cocos compró en 2026. Ahora se llama **Cocos Bank** en Dónde comprar, con "Se compra en la app de Cocos" al lado. No cambian el precio ni el puesto.
- **En el detalle** ahora figura como banco regulado por el BCRA y 24/7 (lo dicen la ayuda de Cocos y ComparaDolar). Antes decía "Exchange", CNV y "No", los datos del broker.
- **ComparaDolar también trae "Cocos" a secas:** es el MEP de su broker, no el oficial. Sigue afuera, porque del MEP mostramos un solo precio.

### Decisiones para revisar

- **En plazo fijo quedan las dos filas, "Cocos" y "Banco Voii".** Son del mismo dueño, pero la fuente publica tasas distintas (24 % y 23 % hoy).
- **Reba y Plus Cambio:** ComparaDolar dice que operan 24/7 y nosotros mostramos que no. Falta confirmarlo en sus webs; hoy no aparecen al filtrar por "Solo 24/7".

---

## Con Rinde Pro, el modo Pro aparece solo al ingresar (rama `pro-al-ingresar`, 28/12/2026)

> Benja, con una captura del cartel "Tenés Rinde Pro": "Quiero poder poner la cuenta y que esté de una el modo Pro. No tener que pasar a modo Pro".

- **Qué pasaba:** al salir de la cuenta, el sitio guardaba "Simple" como si la persona lo hubiera elegido, y al volver a ingresar nada lo pasaba a Pro.
- **Ahora, quien tiene Rinde Pro ve el modo Pro sin tocar nada:** al ingresar, al volver a entrar al sitio, al volver de pagar en Mercado Pago y al canjear un código.
- **Si lo pagó desde otro dispositivo,** donde ya estaba en su cuenta también pasa solo a Pro. Se le pregunta a la base una vez por día.
- **Puede elegir Simple.** Se respeta mientras siga en su cuenta; la próxima vez que ingresa, vuelve a Pro.
- **El cartel "Tenés Rinde Pro"** ya no pide "Pasar a modo Pro" a quien ya está en Pro: el botón dice "Listo". Y si alguien con Pro toca "Pro" antes de que el sitio lo sepa, el cartel se cierra solo y queda en Pro.
- **Sin Rinde Pro no cambia nada:** queda en Simple y tocar "Pro" muestra cómo pagarlo.
- **Tests:** `tests/recorridos/pro.spec.ts` (ingresar, salir, elegir Simple, otro dispositivo, sin Pro y volver de pagar) y `tests/pro.test.ts`.

### Decisiones para revisar
- **A quien tiene Pro y había elegido Simple antes de este cambio, la primera vez lo va a ver en Pro.** Lo guardado antes no distingue si lo eligió o si quedó así al salir de la cuenta. Si vuelve a elegir Simple, se respeta.

---

## Menos espacio entre las secciones del Inicio (rama `inicio-espacios`, 28/12/2026)

> Benja, con una captura del hueco antes de "Te avisamos antes": "Achicá los espacios un poco, y por ende los del celular también".

Del último texto de una sección al primero de la siguiente, en píxeles:

| Antes de… | Notebook (1536 × 730) | Celular (375 × 812) |
|---|---|---|
| Tu plata está repartida | 222 → 159 | 148 → 108 |
| Todas las tasas | 308 → 204 | 265 → 165 |
| El dólar más barato | 142 → 102 | 200 → 124 |
| ¿Le ganaste a la inflación? | 239 → 167 | 264 → 164 |
| Te avisamos antes | 271 → 190 | 215 → 139 |
| La misma plata | 358 → 221 | 285 → 185 |
| Empezá gratis | 203 → 163 | 205 → 141 |

- **De dónde salía el hueco:** además de los márgenes, cada escena ocupaba una pantalla entera mientras queda fija, aunque tuviera poco contenido. Ahora "Tu plata está repartida" y "Te avisamos antes" ocupan menos y van centradas, y en pantallas muy altas ninguna pasa de 900 px (`fijo` y `topeFijo`, en `src/components/escenas/escena.tsx`). El recorrido de las animaciones es el mismo.
- **También** se achicó el espacio entre la última sección y el pie, solo en el Inicio.
- **30/12, rama `inicio-espacio-arriba`:** el espacio entre la barra de cotizaciones y "La foto de hoy" pasó de 64 a 40 px en la compu y de 32 a 24 px en el celular (pedido de Benja).
- **Revisado** en 1536, 1440, 1366, 768, 375 y 360 px, en claro y oscuro.

---

## Mariva, Comafi y Patagonia salían dos veces en Plazo fijo (rama `logo-mariva`, 27/12/2026)

> Benja: "Actualizá el ícono del banco", por Mariva. En Plazo fijo había un "Banco Mariva" sin ícono, con las letras "BA".

- **Qué pasaba:** ArgentinaDatos empezó a sumar filas de otro sitio (tuplazofijo.com.ar) con los mismos bancos y otro nombre: "BANCO MARIVA S.A." y "Banco Mariva". Verificado el 27/12/2026 en `/v1/finanzas/tasas/plazoFijo`: 44 filas, 12 repetidas. Nueve ya se reconocían; estas tres, no, y se mostraban como bancos distintos.
- **Cómo queda:** cualquier banco de nuestra tabla se reconoce con y sin la palabra "Banco" adelante (`data/ar/proveedores.ts`). Queda la primera fila, que es la del BCRA.
- **"Cómo cambiaron las tasas":** junta los dos nombres en una sola serie. Sin esto, desde la foto del lunes 28/12 los bancos repetidos iban a salir dos veces también ahí.
- **Ícono de Mariva:** era el anterior y estaba cortado a la derecha. Ahora es el que usa hoy el sitio del banco: tres columnas blancas sobre azul.
- **Tests:** `tests/validacion.test.ts` (los tres casos, y todos los bancos con y sin "Banco") y `tests/historial.test.ts`.
- **Para mirar:** los dos orígenes no coinciden en Tierra del Fuego (21 % y 19 %). Mostramos el 21 %, que es el del BCRA.

---

## Los puentes turísticos tienen rueda, pero no se liquidan (rama `puentes-con-rueda`, 27/12/2026)

El sitio tenía una sola lista, la de feriados, para dos preguntas distintas: si hay rueda y si se liquida. El lunes 07/12, puente turístico, GGAL, YPF y Pampa operaron, pero el sitio daba el mercado por cerrado y las tasas y opciones de ese día no se guardaron.

**Verificado el 27/12/2026** en el [calendario bursátil de BYMA](https://www.byma.com.ar/mercado/calendario-bursatil) y contra el volumen de cinco años (data912):

| Día | Rueda | Liquidación |
|---|---|---|
| Feriados, y el 10/11/2026 por la visita del Papa | No | No |
| Puentes (23/03, 10/07 y 07/12/2026), Día del Bancario (06/11) y 24/12 | **Sí** | No |
| 31/12/2026 | No | No |

Hasta octubre de 2025 los puentes no tenían rueda. Desde el del 21/11/2025, la tuvieron los cuatro.

**Cómo queda:** dos listas (`diasNoHabiles`, en `src/lib/calendario/no-habiles.ts`).

- **Días sin rueda:** si el mercado está abierto, de qué día es un precio, el último cierre del dólar, las variaciones del informe y la fecha de cada foto del historial.
- **Días sin liquidación:** cuándo se paga una compra a 24 hs (bonos, LECAPs, opciones), los días hábiles hasta un vencimiento y la caución. Un día sin liquidación BYMA no informa cauciones: por eso el 24/12 la lista vino vacía con el mercado abierto, y está bien que se vea la del 23.
- **Calendario de Mercados:** los puentes y el 24/12 dicen "No se liquida", y el 31/12, "Sin rueda". Antes los puentes decían "no hay rueda", y el 24 y el 31 no aparecían.

**Hay que hacerlo a mano una vez por año:** cuando BYMA publique su calendario 2027, copiar a `data/ar/calendario-byma.json` los días que marca "con negociación, sin liquidación" y los que no tienen rueda sin ser feriado (el 24/12 y el 31/12 de 2027 todavía no están). Un puente nuevo se reconoce solo, porque ArgentinaDatos lo informa como puente. La web y los scripts leen ese mismo archivo.

- **Lo que no se recupera:** las tasas y las opciones del 07/12. Las fuentes solo dan el dato del momento.
- **Corrige lo que dice abajo** la sección de la caución del 06/12: el lunes 07 sí hubo rueda; lo que no hubo fue caución.
- **Sin confirmar:** si un tercer viernes cae en un puente, contamos que las opciones vencen el hábil anterior, como hasta ahora. En 2026 y 2027 no pasa.
- **Tests:** `tests/no-habiles.test.ts` (cada tipo de día, lo que cambia en el sitio, que la web y los scripts den lo mismo y el calendario).

---

## Revisión de pre-lanzamiento: mucha gente a la vez (rama `aguantar-gente`, 27/12/2026)

Se simularon 50, 200 y 1.000 personas navegando a la vez, en esta compu, con un solo servidor y las fuentes grabadas. Nada tocó producción ni servicios de terceros. En producción, Vercel guarda las páginas en su red y suma servidores: esto es un piso.

| 200 personas a la vez | Antes | Ahora |
|---|---|---|
| La mitad espera menos de | 4,2 s | 0,005 s |
| 95 de cada 100 esperan menos de | 19,2 s | 0,2 s |
| Una ficha, la mitad espera menos de | 18,1 s | 0,1 s |

**Lo que se arregló:**

| Dónde | Qué pasaba | Cómo queda |
|---|---|---|
| Fichas de los activos | Cada visita volvía a agrupar todas las noticias y a calcular el rendimiento de cada bono | Lo ya armado se comparte 10 segundos entre todas las visitas (`conRespaldo`, en `src/lib/data/cache.ts`). Con una fuente caída, tampoco la llama cada visita |
| Mi cartera, Legal, Aprender, Alertas, Metodología, Brokers, dos calculadoras y el mapa del sitio | Podían quedar fijas hasta la siguiente publicación | Vencen como mucho en una hora (`revalidate` en el marco del sitio) |
| Noticias de una ficha | Al juntar la misma nota de dos medios se modificaba la original | Se trabaja sobre una copia |

**Pruebas nuevas:**

- `tests/recorridos/a-la-vez.spec.ts`: 7 pruebas de lo mismo hecho dos veces a la vez (preguntas a Rindecito, códigos de un solo uso, alertas, movimientos).
- `pnpm carga 200 40`: 200 personas durante 40 segundos, con `MEDIR=1 pnpm entorno` en otra terminal. Se niega a correr contra otra dirección que no sea esta compu.
- `pnpm carga:base`: las consultas con 2.000 personas y 120.000 movimientos.

**Decisiones para revisar:**

- **Guardar cada ficha 30 segundos**, como Dólar y Mercados. Con 1.000 personas, 95 de cada 100 esperan hasta unos 2 segundos en lugar de 18. Lo que se cede: si hace rato que nadie la abre, la primera persona ve por un instante el precio anterior, con su hora. No está en esta rama.
- Los datos pueden tardar hasta 10 segundos más en aparecer que antes. Con precios demorados 20 minutos no se nota; en cripto, sí hay hasta 10 segundos de diferencia.

---

## Revisión de pre-lanzamiento: que todo funcione (rama `pre-lanzamiento`, 27/12/2026)

Se probó el sitio compilado con un navegador, usuarios de prueba, una base igual a la nuestra (las 10 migraciones) y las fuentes grabadas. Nada tocó producción ni servicios de terceros.

**Lo que se arregló:**

| Dónde | Qué pasaba | Cómo queda |
|---|---|---|
| Borrar la cuenta con Rinde Pro | Se borraba la cuenta y Mercado Pago seguía cobrando todos los meses | Primero se cancela el cobro. Si Mercado Pago no contesta, no se borra nada y se avisa |
| Mi cartera, sin la fuente del MEP | Lo que está en dólares se sumaba a un peso por dólar, y esa respuesta quedaba guardada para todos | Se usa el último MEP que sirvió. Si no hay, la pantalla dice que no pudo valuar |
| Mi cartera, sin el precio de un activo | Se valuaba al precio de compra sin avisar | Sigue al costo, con el aviso "sin precio: valuado al costo" |
| Cripto con precios viejos o vacíos | La página se rompía, y la ficha de BTC decía "En vivo" con un precio de hace días | Se descartan los precios viejos. Queda el último válido, con su hora |
| Comparación del Inicio, sin la inflación | Decía "Inflación 0 %" | No se muestra |
| Metas: doble clic en guardar | Se creaba dos veces | Una sola |
| Metas en dos pestañas | La plata cargada en una se perdía al guardar en la otra | Se suman las dos |
| Tope de mails de ingreso alcanzado | "Pediste varios códigos seguidos" a quien pedía el primero | Explica que hay mucha gente ingresando |

**Cómo repetir las pruebas** (antes de publicar algo importante):

1. `pnpm test`: los cálculos, los permisos de la base y las fuentes rotas (861 tests).
2. `pnpm entorno:grabar`: compila y graba las fuentes del día. Una vez por día alcanza.
3. `pnpm test:recorridos`: 30 recorridos con navegador, dos minutos. Usa el Chrome instalado.
4. `pnpm entorno:fuentes`: rompe las fuentes de seis maneras y revisa 47 direcciones.

**Decisiones para revisar:**

- Al borrar la cuenta se pierden los días de Pro que quedaban pagos. El diálogo lo dice antes de confirmar.
- Las metas y los seguidos no se borran con la cuenta: están en el navegador, no en la base. El diálogo también lo dice.

---

## Opciones y fichas: la fecha del cierre (rama `opciones-fecha-cierre`, 27/12/2026)

El domingo 27/12 la página de opciones y las fichas de acciones y CEDEARs decían "Cierre del 27 dic", con los precios del jueves 24.

- **Por qué:** ponían la hora del pedido. Un día sin rueda, data912 repite el último cierre con volumen 0.
- **Cómo queda:** usan la misma regla que las listas de CEDEARs, acciones y bonos (`momentoData912`, en `src/lib/data/servicios/mercados.ts`). Sin rueda, o antes de que abra, es el cierre de la última. Con la rueda abierta, "Demorado", como antes.
- **Tests:** `tests/fecha-de-cierre.test.ts`: un domingo, con la rueda abierta, después del cierre y antes de que abra, para opciones, una acción y un CEDEAR.

---

## El MEP y el CCL se controlan antes de mostrarse (rama `validar-mep-ccl`, 24/12/2026)

El 24/12 a las 16:42, en una rueda corta por Nochebuena, el sitio mostró **"MEP $ 1.928,80, +15,24 %"**. DolarAPI había contestado compra 1.597 y venta 1.928,80 (20,8 % entre puntas). CriptoYa lo tenía a 1.664,79, el cierre del 23 fue 1.663,10 y el oficial estaba a 1.655. El ranking de proveedores controlaba esa diferencia; las cotizaciones por tipo de dólar, no.

**Fuentes verificadas el 24/12/2026 a las 16:49:** DolarAPI (`/v1/dolares`) seguía con 1.597 / 1.928,80; el CCL venía bien (1.748,80 / 1.751,30). CriptoYa (`/api/dolar`) daba MEP 1.664,79 y CCL 1.749,76 con AL30. ArgentinaDatos llegaba hasta el 23/12.

**Verificado de nuevo el 26/12 a las 18:55:** DolarAPI sigue con 1.597 / 1.928,80 y le renueva la hora cada 5 minutos, así que por antigüedad no se descarta nunca. ArgentinaDatos ya guardó 1.928,80 como cierre del 24 y del 25. Con esos datos, el informe del domingo 27 diría "Dólar MEP: $ 1.928,80 (+16,1 %)"; con este cambio dice "$ 1.663,10 (+0,1 %)".

**La regla** (`elegirDolarFinanciero`, función pura en `src/lib/data/validacion.ts`):

1. Va el precio de DolarAPI si las puntas están a menos de 5 % y CriptoYa no lo desmiente.
2. Si no, el de CriptoYa, mientras esté al día y no se aleje más de 10 % del cierre anterior.
3. Si tampoco, el último dato válido con su hora: lo último que mostramos o el último cierre. Se ve "Último dato: 23 dic, 17:00" en lugar de la variación.
4. Si no hay nada, no se muestra. Nunca se promedia ni se inventa.

**De dónde salen los límites:** de la historia de ArgentinaDatos. Desde 2018, el MEP nunca tuvo más de 4,03 % entre puntas. En cambio sí tuvo saltos reales de 15 % (14/08/2023) y 20 % (12/08/2019) en un día, por eso un salto grande se muestra si las dos fuentes coinciden.

**Qué más usaba ese dato:**

| Dónde | Qué pasaba | Cómo queda |
|---|---|---|
| Barra de arriba, Inicio, /dolar, conversor, metas, fichas, Siguiendo, Rindecito, imágenes para compartir | Leen las mismas cotizaciones | Reciben el precio ya controlado |
| Ranking: "Dólar MEP en un broker" | Le pedía el MEP a DolarAPI por su cuenta | Usa el controlado. Sin las dos puntas de ahora, no aparece |
| Alertas, en el sitio y por mail | Se podían disparar con 1.928,80 | Usan el controlado. Con el último dato válido quedan "Sin dato": no avisan ni cambian de estado |
| Instagram | Podía publicarlo | Con el último dato válido no arma la pieza |
| Cartera en dólares, informe del domingo, gráficos, "¿Qué hubiera pasado si…?", comparador | Leen el histórico de ArgentinaDatos, que también guarda los días rotos (el CCL del 24/12/2024 quedó así) | Esos días se sacan al leer la fuente |

Tests en `tests/dolar-financiero.test.ts`, con las respuestas reales de ese día. Mirado en el sitio compilado, en celular y escritorio, con CriptoYa andando y con CriptoYa caída (simulada).

### Decisiones para revisar

- **Con el precio de CriptoYa no hay "Vendés a".** Publica un solo precio, sin puntas: en /dolar va un guion y el conversor usa ese precio en los dos sentidos.
- **Un día sin cierre válido queda vacío en el histórico.** No se rellena con CriptoYa. En el informe, la semana del MEP termina en el último día válido.
- **Una alerta puede demorarse** mientras las dos fuentes fallan. Es preferible a un mail con un precio falso.
- **El oficial, el blue, el cripto y el tarjeta no tienen este control:** el pedido era por el MEP y el CCL.

### Para mirar aparte

- **Mails del 24/12:** las alertas de MEP "por encima de" pudieron avisar con 1.928,80 antes de este arreglo. No se revisó la base.

---

## Metas: Rindecito contesta ahí mismo (rama `metas-tu-lugar`, 22/12/2026)

Pedido de Benja, con una captura del chat: *"Cuando se lo pregunto me lleva a los mensajes con Rindecito. Que lo haga todo en Metas."* Antes, contarle la meta abría el chat, y la meta había que cargarla a mano después.

- **La respuesta sale en la misma caja lila.** Mientras piensa dice "Haciendo la cuenta…" y después la caja se transforma en la cuenta: cuánto poner por mes, cuándo llegás, cuánto cuesta (con la inflación, si es en pesos) y lo que ya juntaste.
- **"Guardar meta"** la guarda y abre su pantalla. "Cambiar algo" abre el formulario con todo cargado. "Contale otra" empieza de nuevo.
- **Si le falta un dato, lo pregunta ahí** y se le contesta en el mismo campo.
- **No supone dónde ponés la plata:** si no lo dijiste, o si en ese lugar hay varias opciones, lo elegís en la tarjeta y la cifra se actualiza. Si no tenemos la tasa de tu lugar, te la pide.
- **Los números los hace el sitio, no la IA.** Rindecito solo entiende la frase; la cifra sale de las mismas fórmulas que el formulario, así que lo que ves es lo que se guarda.
- **Sin Pro o sin cupo,** el aviso sale en la caja y lo que escribiste no se pierde.
- **El chat de siempre** (el botón de abajo a la derecha) sigue igual.

- **La caja siempre a la vista.** Benja: *"No puedo usarlo bien"*. En una ventana angosta, la barra de abajo y el botón redondo tapaban el campo, la lista y la flecha. Ahora la caja se compacta por debajo de 340 px, sube sola al tocar el campo, y el botón redondo no aparece donde ya está la caja. Medido en 278, 320, 360, 375, 390, 768, 853 × 449, 1024, 1280 y 1440 px.

Se hizo en dos partes (`metas-tu-lugar` y `metas-rindecito-ahi-mismo`) y quedó todo junto en `metas-tu-lugar`: es una sola revisión.

Probado con el navegador en 360, 375, 768, 1280 y 1440 px, en claro y oscuro, **con respuestas de Rindecito simuladas**: en esta compu no está la clave de la IA. Falta probarlo con la IA real antes de publicarlo.

### Decisiones para revisar

- **Cada mensaje en Metas gasta una pregunta del día,** igual que en el chat. Si Rindecito pregunta algo y le contestás, son dos.
- **La charla de Metas y la del chat no se mezclan:** lo que le contás en una no aparece en la otra.
- **La meta no se guarda sola:** siempre hace falta tocar "Guardar meta".

---

## Calculadoras: rediseño de la sección (rama `calculadoras-rediseno`, 24/12/2026)

Pedido de Benja: *"Quiero que rediseñes la sección de calculadoras"*. Antes, las seis eran el mismo formulario gris, con dos títulos arriba; en el celular había que bajar para ver el resultado, y la portada era una lista sin ningún número.

- **Cada calculadora es una frase con huecos que se tocan:** "Pongo `$ 1.000.000` en un plazo fijo a `30 días`, al `24,25 %` de TNA". Se cambia ahí mismo y la respuesta está al lado (abajo en el celular), en la primera pantalla, en una tarjeta del color de su tema.
- **La portada ya contesta:** cada calculadora muestra el resultado de hoy para un ejemplo. Es la misma cuenta con la que abre, así que los números coinciden.
- **Las cuentas no cambiaron.** Se sacaron de las pantallas a `src/lib/calculadoras/cuentas.ts` y hay tests con los valores que mostraba el sitio antes del cambio. Del Simulador se separó "la mejor de cada tipo" (`mejoresPorTipo`), que usa también la portada.
- **Nuevo en Inflación:** el gráfico mes a mes de cuánto hacía falta para comprar lo mismo. En Plazo fijo, dos barras: lo que rinde contra la inflación esperada.
- **Arreglado de paso:** los resultados muy largos ya no se salen de su lugar (pendiente desde el 29/11); en los gráficos, los importes en dólares se cortaban a la derecha y las últimas fechas se pisaban; escribir "24.5" con punto ahora se entiende como 24,5 (antes daba 245).
- **Estilos viejos en `localhost`:** a Benja la portada le abrió rota (tarjetas de 80 px). El service worker de la app instalable había quedado instalado en su Chrome y devolvía estilos guardados con la página nueva. Ahora en `localhost` no guarda nada y, si estaba, se borra solo. El sitio publicado no tenía el problema: ahí cada versión cambia el nombre de los archivos.
- **Metas no se tocó.** Solo pasó su cifra grande a `src/components/ui/cifra-grande.tsx`, para usarla también acá.

Probado con el navegador en 360, 375, 390, 768, 1024, 1280 y 1440 px, en claro y oscuro: montos de 15 cifras, campos vacíos, teclado, fechas sin dato y la portada sin ninguna fuente.

### Decisiones para revisar

- **El título "Calculadoras" va solo en la portada.** Adentro, el título es la pregunta de cada una, con "← Todas las calculadoras" arriba.
- **Dos datos quedaron en renglones que se abren,** porque casi nadie los cambia: la inflación en Interés compuesto, y cuánto rinde y cuánto se saca por año en Jubilación. Cerrados, muestran con qué valor se hizo la cuenta.
- **En la portada, Metas va con un ejemplo sin rendimiento** (US$ 800 en 8 meses: US$ 100 por mes) y Pesos a dólares, con el oficial.
- **"Lo máximo que ganás" del Simulador** es la mejor de cada tipo sin condiciones especiales, a 90 días, la misma que sale primera al abrirlo.

---

## Metas: la cuenta sale de tu billetera o tu broker (rama `metas-tu-lugar`, 22/12/2026)

Pedido de Benja, con una captura de "Suponemos que ponés $ 30.000 por mes y que rinde 24,7 %…": *"No supongas nada. Que en Rindecito puedas poner qué broker tenés o qué billetera tenés que usás y que calcule en base a eso."* Antes, si no escribías una tasa a mano, el plan usaba la mejor opción sin plazo del día, la tuvieras o no.

- **"Dónde ponés la plata"**, en la caja de Rindecito, al armar una meta y en "Ajustar el plan". Se elige de una lista con la tasa de hoy: billeteras, brokers, otros fondos y bancos, todos (antes el selector mostraba solo los 12 que más pagan de cada tipo). Van por nombre, no por tasa: no es un ranking, es para encontrar el tuyo.
- **Si tu lugar no está,** "Otro lugar" pide el nombre y cuánto rinde.
- **Si no lo dijiste, no se supone nada:** la cuenta no suma rendimiento, lo dice y te pide que lo elijas. En las metas que ya tienen plata cargada, usa el último lugar donde pusiste, y también lo dice.
- **La tarjeta de la meta** muestra con qué se hizo la cuenta, al lado del número ("En IOL, al 23,2 %. Cambiar"), y "Mes a mes" lo explica entero. Ya no dice "Suponemos".
- **Rindecito** (`calcular_meta`) recibe el lugar como lo escriba la persona ("mercadopago", "caución en IOL"). Si ese lugar tiene varias opciones, las da todas; si no tenemos su tasa, lo dice y se la pregunta; si no dijo dónde, da la cuenta sin invertir y pregunta. Nunca elige uno.
- **Se recuerda en el navegador** (`rinde:lugar`): se dice una vez y queda para la próxima meta y para Rindecito.
- **Las fórmulas (`src/lib/calculos/metas.ts`) no cambiaron:** cambia qué tasa se les da. La lógica está en `src/lib/metas/donde.ts` y `lugares-de-hoy.ts`, con tests.

### Decisiones para revisar

- **Los brokers van con su caución,** a 7 y a 30 días, y con su fondo si tiene uno en nuestros datos. La tasa de la caución ya descuenta la comisión de cada broker (de `comisiones-brokers.ts`) y los derechos de BYMA. En Adcap, Allaria y Balanz se descuenta el máximo que publican.
- **De los bancos va el plazo fijo a 30 días,** además de su cuenta y su fondo si los tenemos. Los otros plazos se cargan con "Otro lugar".
- **El tope no se descuenta, se avisa.** Naranja X paga su tasa hasta $ 1 M: si la meta lo pasa, se dice, pero la cuenta sigue con esa tasa.
- **La inflación esperada sigue en la cuenta** (REM del Banco Central), ahora dicha como lo que es: un dato del Banco Central y no algo que suponemos nosotros. Sin eso, una meta en pesos pediría menos de lo que hace falta.
- **"Si todo rindiera lo mejor de hoy" y "Dónde rinde más" siguen,** solo como comparación. No entran en la cuenta.

---

## Metas: rediseño (rama `metas-rediseno`, 22/12/2026)

Pedido de Benja: que Metas se vea profesional, clara y con personalidad. Se hicieron tres propuestas dibujadas con datos y él eligió mezclar dos: arriba la tarjeta de color, abajo renglones que se abren. **Es solo diseño: las cuentas (`src/lib/calculos/metas.ts`) no se tocaron.**

**Qué estaba mal:** en el celular la respuesta no entraba en la primera pantalla; no había una lista de metas; una misma meta decía "A tiempo" y "Vas atrasado"; mostraba tres precios distintos; "Dónde está tu plata" y "Movimientos" repetían; la plata sin invertir casi no se notaba; el gráfico se cortaba antes de "Llegás"; y llegar a la meta no se festejaba.

- **Tres pantallas en vez de una larga:** la lista ("Mis metas"), cada meta (`?meta=…`) y crear una (`?meta=crear`). Atrás y adelante del navegador funcionan, y la tarjeta de la lista se transforma en la de la meta.
- **Cada meta, arriba:** "Poné por mes $ X", el anillo con el porcentaje, cuánto llevás y cuánto falta. Entra en la primera pantalla de un celular, con el botón "Sumar plata".
- **Cómo venís, en una frase** (`src/lib/metas/estado.ts`): mira una sola cosa, si con lo que ponés por mes llegás a tu fecha. Si no, dice con cuánto más llegás y ofrece "Mover fecha". Son textos fijos, sin IA, para todos.
- **Tres renglones que contestan cerrados:** "Dónde está tu plata" (con los movimientos plegados adentro), "Mes a mes" (hitos y gráfico) y "Dónde rinde más".
- **La plata que no rinde se nota:** rayada en la barra y con "Esta plata no está rindiendo".
- **El gráfico:** barras que crecen, la línea de la meta con su nombre, y los carteles "Tu fecha" y "Llegás". Si llegás muchísimo después, un cartel en el borde lo dice con la fecha.
- **Meta cumplida:** la tarjeta se pinta de amarillo una sola vez, dice "Llegaste." y ofrece compartir. La imagen lleva el porcentaje, no los montos.
- **La lista:** ícono, monto por mes, avance y si llegás. Se ordena por más cercana, más avanzada o más por mes, y recuerda la elección.
- **Crear:** la caja de Rindecito primero, con tres frases para tocar. El formulario a mano queda como alternativa, con lo opcional aparte y la respuesta a la vista mientras se escribe.
- **De paso, en todo el sitio:** la cruz de los paneles, los controles segmentados, las barras deslizantes y el botón de los avisos ahora se tocan en 44 px. Y con "reducir movimiento" activado, los menús flotantes ya no entran deslizándose desde la esquina.

Probado con metas de $ 95.515 a $ 257 millones, en pesos y en dólares, con nombres largos, 0, 1, 2, 5 y 20 movimientos, nueva, a tiempo, atrasada, vencida y cumplida, en 360, 390, 768 y 1440 px, en claro y oscuro. También el recorrido completo: crear, sumar, llegar, borrar y deshacer, ordenar, teclado, y atrás y adelante.

### Decisiones para revisar

- **Metas ya no muestra el título "Calculadoras" arriba.** Sigue adentro de Calculadoras, con el link de vuelta.
- **"Mover fecha" es nuevo:** abre "Ajustar el plan", con la fecha y lo que podés poner por mes.
- **El ícono sale del nombre de la meta** (`src/lib/metas/iconos.ts`): "viaje" lleva avión; si no reconoce nada, uno general. No se elige a mano.
- **Se fue la columna "Con $ X llegás en"** de la comparación de tasas. Quedan la tasa y lo que habría que poner por mes.
- **Rindecito hace la cuenta pero no guarda la meta.** Resuelto el mismo día en la rama `metas-tu-lugar`.

### De las cuentas, para mirar aparte (no se tocó)

1. **Sin un monto por mes declarado, lo esperado a hoy da 0** y la pantalla vieja decía siempre "Vas adelantado". La nueva no usa ese dato.
2. **Los meses se cuentan enteros.** Del 22/12 al 17/10 cuenta 9 y no 9,8: pide US$ 44 por mes en vez de US$ 40, y una meta puede quedar "unos días después" de su fecha por eso.

---

## Las solapas, subrayadas (rama `solapas-linea`, 26/12/2026)

Pedido de Benja, con una captura de cómo las quería.

- **Dónde:** las solapas de Dólar, Pesos y Mercados, las internas de Opciones y el filtro por sector de los CEDEARs. Son texto sobre una línea, con la elegida en negrita y subrayada.
- **Qué sigue igual:** son las mismas rutas, se pegan arriba, se esconden al bajar y en el celular la elegida queda a la vista. Al elegir otra, las demás no se corren.
- **Código:** `components/shell/solapa.tsx` (la comparten las dos barras) y `estilo="linea"` en `SegmentedControl`.

### Decisiones para revisar

- **El menú de arriba y los controles cortos siguen en óvalo** (Simple/Pro, los rangos de los gráficos, Panel líder/general): cambian lo que se ve, no son secciones.

## Una cuenta que no puede tener cualquiera ya no gana el ranking (rama `cuentas-condicion-tramo`, 22/12/2026)

**Cambia rankings: lo revisa el otro socio.**

**Qué pasaba:** la mejor tasa sin plazo del sitio era la Cuenta Max "seleccionada" de Brubank (22 % TNA, 24,6 % TEA). Su condición dice "Cuenta Max, solo cartera seleccionada hasta $2.000.000": la tienen solo los clientes que elige el banco. Como el texto también nombra un tramo de saldo ("hasta $"), `normalizarCuentas` la tomaba por un tramo común y borraba la condición.

**Qué cambió** (`src/lib/data/servicios/pesos.ts`): si un texto es un tramo y además tiene una condición real, manda la condición. La cuenta queda como especial, con su condición a la vista, y no compite. Los tramos comunes ("Cuenta Max hasta $1.000.000", "de $1 hasta $750.000") siguen igual.

**Comparado contra ArgentinaDatos (22/12/2026, 22 filas), con la versión vieja y la nueva sobre la misma descarga:**

- **Cambia una sola cuenta:** `cuenta:brubank-cuenta-max-seleccionada`. Las otras 14 quedan idénticas.
- **Mejor tasa sin plazo:** pasa de Brubank (22,00 % TNA, 24,60 % TEA) al fondo Vinci Compass Liquidez (21,95 % TNA, 24,49 % TEA). **La cinta sigue diciendo "22,0 % TNA"** porque redondea a un decimal: lo que cambia es de quién es la tasa.
- **"¿Dónde rinde más?" con $ 1 M o $ 2 M:** sale Brubank y sube el resto.
- La Cuenta Max común de Brubank (19 % TNA, hasta $ 1.000.000) sigue en el ranking.

En el simulador de Pesos se puede elegir igual, con el aviso "con condiciones: …" (`simulador.tsx` muestra ese texto una sola vez).

### Decisiones para revisar

- **"Cartera seleccionada" cuenta como condición aunque el texto no diga "solo".** ArgentinaDatos reescribe estos textos seguido: el 22/12 cambió los de Ualá, Banco Nación y Fiwind en menos de tres horas.
- **Las cuentas con condiciones no se ven en Pesos → Billeteras.** Ya era así; ahora también vale para esta. /metodologia dice que "se muestran aparte", pero hoy solo están en el simulador y en lo que lee Rindecito. Falta decidir si se agrega un bloque aparte o se corrige el texto.

---

## Avisos de tu cartera por mail (rama `avisos-cartera`, 21/12/2026)

Sale de la charla con Nico sobre cómo diferenciarnos: Dolarito y ComparaTasas comparan tasas, Rendi y Vesty siguen carteras; nosotros tenemos las dos cosas. Las ideas ya las cruzaban, pero solo se veían al entrar a Mi cartera.

- **Qué avisa:** lo que vence en 3 días hábiles o menos, lo que ya venció y sigue cargado, la plata que podría rendir más y los cobros sin reinvertir. Las informativas (concentración, monedas, inflación, curva) quedan en Mi cartera.
- **Dos reglas nuevas y una que mejora** (`src/lib/insights/reglas.ts`), que también se ven en Mi cartera, para todos:
  - **Ya venció:** un plazo fijo o una letra vencidos hace 60 días o menos.
  - **Cobros sin reinvertir:** ventas, dividendos y cupones de los últimos 45 días, menos lo comprado después (`src/lib/calculos/sin-reinvertir.ts`). Solo compara pesos: contra dólares no tenemos tasas todavía.
  - **Plata que rinde poco:** ahora cuenta también las cuentas sin tasa cargada (el efectivo del broker). Antes las salteaba. Y ya no compara la mejor cuenta con ella misma.
- **Cuándo llega:** de lunes a viernes a las 10, a los Pro con la cartera en su cuenta. Como mucho un mail por semana, salvo por un vencimiento. Lo mismo no se repite antes de 30 días. Si la persona ya tiene la alerta de vencimientos por mail, ese aviso no va dos veces.
- **El informe del domingo** suma "Tu cartera esta semana" en el mail (antes estaba solo en el PDF) y hasta dos ideas, en el mail y en el PDF. Con ideas, la agenda del PDF pasa de 7 a 4 eventos para que entre todo en la página.
- **Cómo se apaga:** en Alertas, "Avisarme de mi cartera", o con el link del mail. Cada mail apaga solo lo suyo.
- **Privacidad:** el asunto y la vista previa no llevan montos (se leen en la pantalla bloqueada). En la base queda qué aviso se mandó y cuándo, sin montos. Legal y Metodología lo explican.
- **Archivos:** `src/lib/avisos/` (`elegir.ts`, qué va y cuándo; `mail.ts`; `proceso.ts`), la ruta `/api/cartera/avisos`, la tarea `cartera-avisos` en `vercel.json` y la migración `0010_avisos_cartera.sql`.
- **De paso:**
  - El informe leía hasta 1.000 movimientos por cartera, el tope de la API de Supabase: con más, el total salía mal. Ahora los lee todos.
  - El plazo fijo de la cartera de ejemplo se renueva solo cada 30 días. Estaba vencido desde el 20/11.

Probado con una base simulada en memoria (a quién llega, que no se repita, que se reintente si falla) y con los mails y el PDF dibujados con datos de prueba. **No se mandó ningún mail real ni se corrió la migración.**

### Para encenderlo

1. Correr `pnpm db:migrar` **antes** de juntar el PR: agrega una columna a `avisos_mail` y crea `cartera_avisos`. Sin eso, la tarea de las 10 falla y no manda nada, y el interruptor nuevo queda sin poder tocarse. El resto del sitio sigue igual.
2. Al llegar a producción, la tarea queda activa sola. El primer mail sale el siguiente día hábil a las 10.

### Decisiones para revisar

- **Arranca encendido para todos los Pro,** como las alertas y el informe. La alternativa es que cada uno lo active.
- **Sin el aviso "Es una comparación, no una recomendación" en los mails.** En el sitio está en cada idea y CLAUDE.md lo pide en todas, pero para el informe se pidió sacarlo. Acá se siguió ese pedido.
- **Para el abogado:** es la primera vez que le escribimos nosotros a la persona sobre su cartera. PRODUCTO.md §12 pide consultar antes de ofrecer algo que se parezca a una recomendación personalizada. Son comparaciones, con reglas iguales para todos, pero conviene preguntarlo.
- **El saldo de las billeteras puede estar viejo** (punto 25 de la lista): el aviso usa lo que la persona cargó, y el mail lo dice.
- **El informe manda el total de la cartera en el cuerpo del mail.** Antes estaba solo en el PDF adjunto.

---

## Las capturas también leen la tenencia (rama `capturas-tenencia`, 23/12/2026)

> Benja, con la captura de un error: "Quiero que tome todas las posiciones y otra captura con los movimientos (si son muchos, no alcanzan las capturas)".

- **Qué pasaba:** al subir la pantalla de tenencia, la rechazaba ("no hay movimientos para cargar"), aunque muestra lo más importante: qué tenés, cuánto y cuánto pagaste.
- **Ahora carga todas las posiciones.** De cada una sale una compra por lo que se pagó ("valor inicial" ÷ nominales). Si la pantalla no muestra ese total, sale del precio promedio o de la ganancia.
- **Desde cuándo: se pregunta.** La captura dice cuánto se pagó, pero no cuándo. Sin la fecha, la cartera diría que toda la ganancia fue en un día. La persona elige: "más o menos desde el…" o "no me acuerdo: contalas desde hoy", que arranca con el precio de hoy. No se puede sumar sin contestar.
- **Con los movimientos, sin contar nada dos veces:**
  - si están todas las compras y ventas de un activo (dan justo los nominales), van esas, con su fecha, en vez de la posición;
  - si falta alguna, queda la posición, y los movimientos aparecen sin tildar, con el motivo;
  - es la misma regla que ya usaban los Excel de Balanz. Vale también para el archivo de cualquier broker que se suba después.
- **Si son muchos movimientos:** con la tenencia alcanza. Además, ahora entran 10 capturas por vez y 20 por día (antes, 5 y 10), se leen de a tres a la vez, y "Otra captura" suma a lo ya leído sin perderlo.
- **Subir la tenencia de nuevo no duplica:** compara con lo guardado y dice si coincide o cuánto falta.
- **Capturas que se pisan** (se baja un poco y se saca otra): lo repetido va una sola vez.
- **Controla lo que leyó la IA:** si el precio, la cantidad, lo que pagaste y la ganancia no cierran entre sí, la fila queda para revisar. De cada posición se ve también el total, para compararlo con la pantalla del broker.
- **Si la pantalla no dice el tipo** (Balanz muestra solo el ticker), se confirma contra nuestras listas: NVDA es un CEDEAR aunque la IA lo tome por una acción. De paso, la cartera ahora reconoce 200 CEDEARs más por su nombre (ASTS, TQQQ…), que antes salían con un aviso de más.
- **Bonos, ON y cripto en pesos:** se pasan a dólares, que es como los lleva la cartera, al MEP de la fecha elegida, y la fila lo dice.
- **Lo que no se suma, con su motivo:** los fondos comunes (la cartera todavía no los valúa) y los CEDEARs o acciones que la pantalla muestra en dólares.
- **Archivos:** `src/lib/cartera/fotos/tenencia.ts` (posiciones → filas, puro), `brokers/index.ts` (junta tenencia y movimientos), `desde-cuando.tsx` (la pregunta). No hay migración nueva.

**Probado:** 15 tests nuevos con las cuentas hechas a mano, y el recorrido completo en Chrome a 360, 390 y 1440 px, en claro y oscuro, **con lecturas simuladas**: en esta compu no está la clave de la IA. **Falta** probarlo con capturas reales de cada broker.

### Decisiones para revisar

- **Una sola fecha para todas las posiciones.** Es aproximada. Para la exacta de cada compra están los movimientos. Se podría dejar una fecha por posición.
- **20 capturas por día.** Si alguien Pro las gasta todas, todos los días, cuesta alrededor de US$ 1,20 por mes (antes, US$ 0,60). Se cambia en `fotos/reglas.ts`.
- **Los pesos sin invertir en el broker no se cargan;** los dólares, sí. Es lo que ya hace la cartera con los archivos.

---

## Cargar la cartera con fotos de las operaciones (punto 31.3, rama `importar-fotos`, 21/12/2026)

> Benja: "Que sea solo pro, probemos con haiku por el momento y ok".

- **Dónde está:** Mi cartera → Importar → **Subir capturas** (con la marca "Rinde Pro"), debajo de los brokers y de nuestra planilla. En pantalla se llaman "capturas", que es lo que la gente saca; en el código, "fotos".
- **Para que se entienda** (Benja, 21/12: "no se entiende bien"): la opción explica cuándo usarla ("¿No tenés el archivo? Sacale captura a tus operaciones en la app y las leemos por vos"). Adentro hay un ejemplo de lo que se ve en la captura y cómo queda en la cartera, y qué capturas sirven (movimientos, operaciones, comprobantes) y cuál no (tenencia o saldos). El ejemplo también lo ve quien no es Pro.
- **Cómo se usa:**
  1. Se eligen hasta 5 capturas de las operaciones, de la app del broker, el banco o la billetera, o se arrastran.
  2. Antes de subirlas, un aviso: las fotos viajan a Rinde y a Anthropic; Anthropic las borra dentro de los 30 días y no las usa para entrenar; nosotros no las guardamos. Sugiere recortar el nombre o el número de cuenta.
  3. Cada foto se lee por separado ("Leyendo la captura 2 de 4…").
  4. Lo leído aparece en **la misma vista previa** que un CSV ("En tus capturas leímos 4 movimientos: 3 listas, 1 para revisar"). Nada se guarda sin confirmar.
- **Quién puede:** solo Rinde Pro, con **10 fotos por día**. Sin cuenta o sin Pro, una tarjeta lleva a Rinde Pro, como en Rindecito. Hay un tope de 1.000 fotos por día para todo el sitio.
  - Las fotos que no se pudieron leer (falló la IA o la conexión) no se descuentan.
  - Si la persona cierra la pantalla a mitad de la lectura, la foto se descuenta, porque ya se gastó.
- **Cómo lee:**
  - **El modelo:** Claude Haiku 5.5, el mismo de Rindecito, con salida estructurada: devuelve una lista de movimientos con una forma fija.
  - **Qué le pedimos:**
    - solo lo que se ve, sin inventar;
    - fuera las órdenes pendientes, canceladas o rechazadas;
    - las fechas sin año, con el año más reciente que no quede en el futuro;
    - los números argentinos pasados a decimales;
    - las billeteras, los plazos fijos y los dólares con el monto como cantidad;
    - los bonos por cada 100 nominales.
  - **Dónde se valida:** lo que devuelve pasa por el **mismo lector de la planilla** (`interpretarPlanilla`). Así cada fila se valida igual que un CSV.
  - **Los arreglos:**
    - si solo se ve el total, el precio se calcula (total ÷ cantidad) y la fila queda "para revisar";
    - lo que la IA no lee bien también queda "para revisar", con el motivo ("Revisalo: no se ve si el dividendo tuvo retenciones").
  - **Si la foto no tiene operaciones** (por ejemplo, una pantalla de tenencia), se dice qué mostraba.
- **Privacidad:**
  - la foto se achica en el navegador (lado más largo de 2.000 px, JPEG): una captura de celular queda en unos 100 KB;
  - el servidor revisa que sea una imagen de verdad, la manda a Anthropic y la descarta;
  - no se guarda ni se escribe en los registros: solo queda cuántas fotos se leyeron por día, para el cupo.
  - La política de privacidad (sección Rinde Pro) suma un párrafo.
- **Costo:** unos 2.400 tokens de imagen por foto, unos **US$ 0,002 por foto**. Con el cupo, una cuenta Pro no pasa de US$ 0,60 por mes.
- **Archivos:**
  - `src/lib/cartera/fotos/`: `reglas.ts` (cupos y modelo), `lectura.ts` (la forma de la respuesta, las instrucciones y el paso a filas; puro y con tests), `servidor.ts` (cupo y llamada a Claude) y `cliente.ts` (achicar y mandar);
  - la ruta `/api/cartera/fotos`;
  - `src/components/modules/cartera/importar-fotos.tsx`;
  - la migración `supabase/migrations/0009_fotos.sql` (tabla `fotos_uso`, igual que `rindecito_uso`);
  - los tests en `tests/cartera-fotos.test.ts`.

### Para encenderlo

1. Correr `pnpm db:migrar`, que crea la tabla `fotos_uso`. Sin ella, la opción responde "no está disponible en este momento".
2. Usa la misma `ANTHROPIC_API_KEY` que Rindecito: no hace falta otra variable.
3. Pedirle a Anthropic que no retenga los datos (*zero data retention*). Si lo aceptan, cambiar el aviso y la política: hoy dicen "dentro de los 30 días".

### Probado

- typecheck, lint, tests y build limpios.
- **Sin la IA:** no hay credenciales de Anthropic en esta compu, así que se probó con la respuesta simulada. La foto sí pasa por el navegador de verdad (se achica y se manda con la sesión). Se probó con una sesión Pro simulada:
  - la vista previa;
  - la tarjeta sin Pro;
  - una foto sin operaciones;
  - capturas a 375, 768 y 1440 px, en dark y light, sin scroll horizontal.
- **Falta:** una prueba con fotos reales de cada broker, cuando esté encendido en la vista previa de Vercel.

### Decisiones para revisar

- **Haiku 5.5 y no Opus:** es lo que pidió Benja, para empezar barato. Si lee mal capturas reales, el cambio es una línea (`FOTOS.modelo` en `reglas.ts`); con Opus 5.5, cada foto costaría unos US$ 0,07.
- **10 fotos por día y 5 por vez**, el mismo cupo de Rindecito.
- **Las filas con error no se editan en la vista previa:** se cargan a mano con "Cargar movimiento". Editar cada fila es otro trabajo.
- **No está en la lista de beneficios de Rinde Pro** (el cartel). Rindecito tampoco está; se pueden sumar los dos juntos.

---

## El cartel de Pro nombra todo lo que incluye (rama `cartel-pro-beneficios`, 21/12/2026)

- **Qué faltaba.** El cartel vendía cuatro cosas y no nombraba dos de las más fuertes: Rindecito y la cartera desde capturas. Ahora son seis.
- **Los topes salen del código que los controla** (10 preguntas, 10 capturas, 20 alertas): si un cupo cambia, el cartel también. La lista vive en `src/lib/pro/beneficios.ts`. Un test avisa si falta alguno de los que hoy son solo de Pro.
- **Textos más cortos,** para que en un celular chico (375 × 667) el botón de pagar se vea entero sin bajar.
- El informe ahora dice que trae cómo le fue a tu cartera, y las alertas, que también sirven para un activo. Las dos cosas ya existían.

### Decisiones para revisar

- **El orden.** Primero el modo Pro (es lo que la persona tocó para llegar al cartel) y después Rindecito y las capturas.

---

## El informe del domingo 20/12 no salió: el arreglo (rama `informe-pdf-vercel`, 21/12/2026)

> Nico: "Ayer domingo tenía que recibir el reporte por mail a las 10. No me llegó nada, ¿qué pasó? Le tendría que haber llegado a todos los Pro."

- **Qué pasó.** Las tres corridas del domingo fallaron: preparar (9:00), enviar (10:00) y el reintento (10:30). Las tres se cayeron al cargar, antes de hacer nada, con el mismo error: `Cannot find module '…/playwright-core/browsers.json'`. No se mandó ningún mail ni se anotó ningún envío, así que no hay nada a medias ni repetido. Las noticias de la semana sí se juntaron: `informe-noticias` corrió 36 veces sin fallas.
- **Por qué.** playwright-core (la librería que arma el PDF) lee su `browsers.json` apenas se carga, con una ruta que arma en el momento. Next no detecta ese tipo de lectura y dejaba el archivo afuera de las funciones de Vercel. En la compu el archivo está, por eso las pruebas pasaban. Preparar también se caía porque importa el mismo código, aunque no usa el PDF.
- **El arreglo.**
  - `browsers.json` viaja con las funciones que arman el PDF (`outputFileTracingIncludes` en `next.config.ts`). Verificado en el build: está en `enviar` y en `vista`.
  - El PDF carga playwright-core recién al abrir el navegador (`src/lib/informe/pdf.ts`). Si vuelve a fallar algo ahí, preparar ya no se cae con él.
  - `tests/informe-vercel.test.ts` avisa si se pierde cualquiera de las dos cosas, o si playwright-core cambia el archivo de lugar.
- **Cómo se diagnosticó.** `vercel schedules executions list <nombre> --since 3d` para ver las corridas y `vercel logs --environment production` para el error. La CLI instalada (53.1.0) no trae `schedules`: se usó `npx vercel@latest`.

### Decisiones para revisar

- **El informe de esa semana: resuelto.** Nico pidió mandarlo tarde, por única vez. Salió el lunes 21/12 a los dos usuarios Pro. El próximo sale solo, el domingo 27/12.
- **Un informe sin PDF antes que ningún informe.** Hoy, si el PDF falla, ese Pro no recibe nada. Se podría mandar el mail igual, sin el adjunto. No se cambió.

---

## Metas: el detalle de cada meta, más simple (rama `metas-detalle`, 20/12/2026)

Pedido de Benja, con una captura de una meta en dólares: el gráfico y la parte de abajo de cada meta eran difíciles de leer. Primero se buscó la causa de cada problema y después se cambió. Esta rama sale de `metas-rindecito`, que va antes.

- **Lo que no era un error:** la página no se corría a la derecha en ningún ancho (medido a 360, 768, 1024, 1192, 1440 y 1788 px), y las barras sí crecían. Los montos y botones cortados de la captura eran el recorte de la imagen.
- **El gráfico dice qué es cada cosa.** La línea de la meta lleva su nombre a la derecha ("Meta US$ 800"; en pesos solo "Meta", porque sube con la inflación). Debajo de "Tu fecha" va el mes de la meta en negrita. Antes, una meta del 17/10 se marcaba en la barra de septiembre, y con una barra cada tantos meses podía decir el mes siguiente. "Lo que rinde" sale de la leyenda si nada rinde (antes había un azul en la leyenda y ninguno en el gráfico). Los números del eje entran siempre: en dólares, "US$ 800" se cortaba en el celular.
- **"Dónde está tu plata", con un número por lugar.** Muestra lo que vale hoy y, abajo, "Rinde 26 % al año · +$ 4.841" o "No rinde". Antes eran dos columnas sin título ("Pusiste" y "Vale hoy") que daban lo mismo cuando la plata no rinde. Lo que no rinde (sin invertir y dólares guardados) va en una sola fila: en una meta en dólares eran dos filas iguales para la persona. Arriba hay una frase: "Tu plata no está rindiendo", "Toda tu plata está rindiendo y ya te dio +$ X" o "Rinden $ X de tus $ Y". Ahora va antes del gráfico.
- **Movimientos, plegados y con año:** "Movimientos (2) →" se abre al tocarlo, porque con pocos movimientos repetía lo de arriba. La fecha lleva el año ("17 nov 2026") y va debajo del nombre.
- **Meta cumplida:** "Llegaste a la meta", dónde está la plata y los movimientos plegados; sin gráfico.

Probado con seis metas cargadas a mano, en 360, 375, 768 y 1440 px, en claro y oscuro: nueva sin plata, una sola carga, varias cargas en fondos, plazo fijo y sin invertir (con un retiro), plata que no rinde, cumplida, y la de la captura de Benja. En ninguna la página se corre a la derecha ni se corta un texto del gráfico. Tests nuevos: `tests/metas-lugares.test.ts`, `tests/metas-camino.test.ts` y `mesesCalendario` en `tests/metas.test.ts`.

### Decisiones para revisar

- **En pesos, la línea de la meta dice solo "Meta", sin el número,** porque sube con la inflación y el valor del final no es el de arriba. El número de cada mes aparece al tocar una barra.
- **Los movimientos arrancan plegados.** Si se prefiere verlos abiertos cuando son muchos, es un cambio chico.
- **Si el gráfico se corta antes de que llegues** (pasa cuando con lo que ponés tardarías mucho más que tu fecha), no aparece "Llegás". El mes en que llegás ya está arriba, en grande. Esto no cambió.

## Metas: contale tu meta a Rindecito, un gráfico mes a mes y la respuesta primero (rama `metas-rindecito`, 20/12/2026)

Pedido de Benja (con una captura de /calculadoras/metas): poder escribirle a Rindecito algo como "tengo un viaje a Bariloche en dos meses, tengo tanta plata, ¿cuánto tengo que poner?", mejorar el gráfico y que todo sea más fácil de ver.

- **"Contale tu meta a Rindecito"**, arriba de todo en Metas (con metas guardadas o sin ninguna). Se escribe con las propias palabras y, al mandarla, se abre Rindecito con la pregunta ya enviada. Si la persona no tiene sesión o no es Pro, el panel muestra el aviso de Pro de siempre y la pregunta queda escrita en el campo para cuando pueda. Si ya había una charla abierta, la pregunta se suma a esa (o empieza una nueva si estaba llena). Solo aparece si Pro está encendido (`PRO_ACTIVO`), igual que el botón de Rindecito.
- **Nueva herramienta de Rindecito, `calcular_meta`** (`lib/rindecito/herramientas.ts`): cuánto cuesta, para cuándo (en meses o un mes, "2027-03") y lo ya juntado. Usa las mismas funciones que la página (`aporteParaLlegar`, `objetivoAjustado`) y los mismos supuestos: la mejor opción sin plazo de hoy y la inflación esperada del REM, ahora en un solo lugar (`lib/metas/supuestos.ts`, lo usan la página y Rindecito). Devuelve cuánto poner por mes guardando la plata sin invertir y cuánto en la mejor opción sin plazo, con su nombre y TEA. En dólares no ajusta por inflación ni supone rendimiento. Si falta cuánto cuesta o para cuándo, Rindecito lo pregunta en vez de inventarlo. Golden tests a mano en `tests/rindecito.test.ts`.
- **Cada meta muestra primero la respuesta**: "Para llegar en sep 2027, poné **$ 251.607** por mes" y "Con tus $ 250.000 por mes, llegás en **oct 2027**", en números grandes. Después, cómo venís, el gráfico, dónde está tu plata y los movimientos (antes "Dónde está tu plata" iba antes que el plan).
- **"Vas al día"**: una diferencia contra el plan menor al 1 % de la meta ya no se muestra como atraso (el ejemplo decía "Vas atrasado: −$ 78" sobre una meta de $ 3 M).
- **El gráfico ahora es de barras, una por mes** (`metas/camino.tsx`): cada barra es lo que tenés ese mes, partida en lo que pusiste (gris) y lo que rindió (acento); la línea punteada es lo que cuesta la meta. Arriba, "Tu fecha" y "Llegás" marcan el mes que elegiste y el mes en que llegás. Al pasar el mouse o tocar una barra, el detalle de ese mes (pusiste, rindió, tenés, cuesta). Con muchos meses, una barra cada tantos (hasta 14 en el celular y 26 en la compu). Las etiquetas del eje ya no se enciman en el celular (antes "ago 2027" y "oct 2027" se pisaban). Para lectores de pantalla, una tabla oculta con los mismos números.

Probado con cuentas falsas en la compu (nada sale de la máquina y no llama a la IA: la respuesta de Rindecito es simulada): sin sesión se abre el aviso de Pro; con Pro la pregunta sale sola y se ve la respuesta; con una charla abierta, se suma a esa. Capturas a 375, 768 y 1440, en claro y oscuro. typecheck, lint, tests y build limpios.

### Decisiones para revisar

- **La caja es de Pro**, como Rindecito. Una persona sin Pro la ve, escribe y se encuentra con el aviso de Pro. La caja lo avisa abajo ("Rindecito es parte de Rinde Pro"). La alternativa sería dejar una pregunta gratis por día solo para metas.
- **Rindecito compara dos casos**: guardar la plata sin invertir y la opción sin plazo que más rinde hoy (el mismo supuesto de la página). No elige por la persona.
- **"Vas al día" con menos del 1 % de diferencia.** Se puede subir o bajar (`TOLERANCIA_AL_DIA` en `metas.tsx`).
- **Si la persona llega tarde, el mes en que llega va en amarillo** (el color de aviso), para que se note.

---

## Publicar en Instagram por la API: la conexión de @donde.rinde y el dólar del día (rama `instagram-api`, 20/12/2026)

> Benja: "Dale, armá la conexión de Instagram."

- **Qué es:** la cuenta de Instagram le da permiso a la app de Rinde una vez (Business Login for Instagram, sin página de Facebook). Instagram la devuelve a `/api/instagram/callback` con un código. El servidor lo cambia por un permiso de 1 hora y ese, por uno de 60 días. El permiso queda en la tabla `instagram_conexion`, que solo lee el servidor.
- **Renovación:** una tarea programada (`vercel.json` → `instagram-renovar`, los lunes a las 9) renueva el permiso cuando le quedan menos de 45 días. Así, aunque falle una semana, no vence.
- **Dónde se usa:** en `/admin/instagram`, una página interna como `/admin/x`, con los mismos mails de `ADMIN_EMAILS`. Tiene:
  - el botón "Conectar @donde.rinde";
  - el estado ("Conectada como @donde.rinde, desde el 20 dic. El permiso vence el 18 feb 2027 y se renueva solo");
  - **el dólar de hoy**: la vista previa de la placa y el texto sugerido, que se puede editar. Cuenta hasta 2.200 caracteres y pide confirmar antes de publicar.
- **La placa:** JPEG de 1080 × 1350 (el vertical del feed), con el mismo diseño que las imágenes para compartir. Muestra:
  - el MEP grande y la brecha con el oficial;
  - abajo, el oficial, el blue y el cripto;
  - la fecha del dato y "No es una recomendación de inversión".

  La sirve `/api/instagram/imagen/dolar`, que es pública porque Instagram la baja de ahí al publicar. Solo muestra datos que ya están en el sitio. robots.txt la deja abierta: el resto de `/api/` sigue cerrado.
- **El texto sugerido:**
  - el MEP, el oficial, el blue y el cripto;
  - la brecha;
  - dónde sale más barato comprar: el primero del ranking por precio, sin mirar acuerdos;
  - "el ranking completo está en el link de la bio" (en Instagram los links del texto no se pueden tocar);
  - el aviso y cinco hashtags.
- **Al publicar**, la imagen se arma de nuevo con el dato de ese momento. Instagram la baja, la procesa y la publica, y la página muestra el link al post.
- **Seguridad:**
  - Igual que en X: la cookie con el `state` es lo único que permite guardar el permiso, y solo la reciben los del equipo.
  - Si se autoriza una cuenta que no es @donde.rinde, no se guarda nada.
  - Para sacarle el permiso del todo a la app, se quita desde Instagram (Configuración → Apps y sitios web).
- **Lo común con X:** quién es del equipo, las respuestas de las rutas y el acceso al panel pasaron a `src/lib/admin` y a `src/components/modules/admin/panel.tsx`. X funciona igual.
- **Arreglos de paso:**
  - Los errores de los dos paneles ahora salen en rojo (usaban un color que no existe).
  - En las imágenes verticales, los nombres de las filas tienen una columna fija y los montos quedan alineados.
- **Dependencia nueva:** `sharp`, para pasar la imagen de PNG a JPEG (Instagram no acepta PNG). Ya venía instalada con Next; ahora queda declarada.
- **Tests:** `tests/instagram.test.ts` cubre:
  - el link para autorizar y el código con `#_`;
  - el token corto y el largo, con y sin envoltorio;
  - la cuenta, y cuándo renovar;
  - los límites del texto (2.200 caracteres, 30 hashtags, 20 menciones) y los errores de Instagram;
  - la placa y el texto del dólar.
- **Pruebas en local:**
  - La imagen sale en JPEG de 1080 × 1350, sRGB.
  - Sin sesión, las rutas responden 401.
  - La vuelta de Instagram sin cookie o cancelada termina en el aviso que corresponde.
  - Las pantallas se probaron con la sesión y las respuestas simuladas (la placa, con datos reales), a 375, 768 y 1440, en claro y oscuro, junto con el flujo de publicar y el de conectar.

### Para encenderlo

1. Pasar @donde.rinde a cuenta profesional (en la app: Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional → Empresa o Creador).
2. En developers.facebook.com crear una app de tipo "Empresa", sumarle el producto **Instagram** → "API setup with Instagram login" y agregar @donde.rinde como cuenta de prueba (con eso alcanza para publicar en la cuenta propia, sin revisión de Meta).
3. En "Business login settings", cargar la URL de devolución `https://www.donderinde.com.ar/api/instagram/callback`.
4. Correr `pnpm db:migrar` (crea `instagram_conexion`).
5. En Vercel cargar `INSTAGRAM_APP_ID` e `INSTAGRAM_APP_SECRET` (los de Instagram, no los de la app de Meta) y volver a publicar el sitio.
6. Entrar a Instagram con @donde.rinde, abrir `www.donderinde.com.ar/admin/instagram` con la cuenta de Rinde y tocar "Conectar @donde.rinde".

### Decisiones para revisar

- **Publicar a mano** desde `/admin/instagram`, con el texto revisado por alguien del equipo. Lo siguiente sería publicar solo (por ejemplo, el dólar al cierre de cada día hábil) y sumar más plantillas.
- **El MEP como dólar principal** de la placa, porque es el que más se mira para ahorrar. El oficial, el blue y el cripto van abajo, chicos.
- **Los hashtags:** cinco genéricos (#dolar #dolarhoy #dolarmep #dolarblue #finanzaspersonales).
- **El permiso sin cifrar** en la base. Solo lo lee el servidor y vence a los 60 días.

---

## Publicar en X por la API: la conexión de @donderinde (rama `x-api-conexion`, 20/12/2026)

> Benja: "Armá la página de callback para publicar por la API."

- **Qué es:** desde el 1/12/2026 X no da claves fijas para publicar en nombre de una cuenta (OAuth 1.0a). La cuenta tiene que darle permiso a la app una vez (OAuth 2.0 con PKCE). X la devuelve a `/api/x/callback` con un código, que el servidor cambia por dos tokens: uno de acceso, que dura 2 horas, y otro que lo renueva. Los tokens quedan en la tabla `x_conexion`, que solo lee el servidor. Renovarlos pide además `X_CLIENT_SECRET`, que vive en Vercel.
- **Dónde se usa:** en `/admin/x`, una página interna que no sale en Google ni en el sitemap. Solo entran los mails de `ADMIN_EMAILS`, con su cuenta de Rinde. Tiene tres partes:
  - el botón "Conectar @donderinde";
  - el estado ("Conectada como @donderinde, desde el 20 dic") con "Desconectar";
  - una caja para publicar un post por la API. Cuenta los caracteres como X, avisa si lleva link (cuesta US$ 0,20 en vez de US$ 0,015) y pide confirmar antes de publicar.
- **Seguridad:**
  - La cookie con el `state` y el verificador PKCE es lo único que permite guardar tokens. Solo la reciben los del equipo, así que nadie de afuera puede conectar otra cuenta.
  - Si se autoriza una cuenta que no es @donderinde, el token se revoca y no se guarda nada.
  - Confirmar qué cuenta es cuesta US$ 0,01. Sin crédito, X no deja confirmarla: la conexión se guarda igual y avisa "sin confirmar".
  - Cada publicación lleva una `Idempotency-Key`, para que un reintento no publique dos veces.
- **Tests:** `tests/x-oauth.test.ts` (PKCE, link de autorización, cookie, tokens con margen de 5 minutos, conteo de caracteres con links, links sueltos, lista de mails y errores de X). Rutas probadas en local: sin sesión responden 401, y la vuelta de X sin cookie o cancelada termina en el aviso correspondiente. Las pantallas se probaron con la sesión y las respuestas simuladas, a 375, 768 y 1440, en claro y oscuro.

### Para encenderlo

1. Correr `pnpm db:migrar` (crea `x_conexion`).
2. En Vercel cargar `X_CLIENT_ID` y `X_CLIENT_SECRET` (console.x.com → app de Rinde → Keys & Tokens → OAuth 2.0) y `ADMIN_EMAILS` (los mails del equipo, separados por coma). Volver a publicar el sitio.
3. Entrar a X con @donderinde, abrir `www.donderinde.com.ar/admin/x` con la cuenta de Rinde y tocar "Conectar @donderinde".
4. Antes de publicar, cargar crédito en la API y ponerle un tope de gasto por mes.

### Decisiones para revisar

- **Quién entra:** una lista de mails en `ADMIN_EMAILS`, no un rol en la base. Alcanza para dos personas y no suma tablas.
- **Publicar a mano por la API** en `/admin/x`. Sirve para probar la conexión. Lo que viene es publicar solo: el dólar al cierre y los rankings, según la grilla del doc de X.
- **Los tokens sin cifrar** en la base. Solo los lee el servidor, el de acceso vence en 2 horas y el de renovar no sirve sin `X_CLIENT_SECRET`.

---

## "Ingresar" en el menú (rama `entrar-menu`, 19/12/2026)

> Benja: "Sumá el botón Entrar en el menú" y después "¿Cuál es el mejor título para ese? Hacé que se pueda entrar perfecto". Antes, la cuenta solo aparecía en Mi cartera y al tocar Pro.

- **"Ingresar", no "Entrar":** es la palabra de los bancos y las billeteras en Argentina. Cambió en todo el sitio para que diga lo mismo en todos lados: el menú, Mi cartera ("Ingresar con mi mail"), el cartel de Pro, Rindecito ("Ingresar o hacerme Pro"), los errores de la API, Legal y Metodología.
- **En la computadora:** "Ingresar" en la barra de arriba, entre el tema y Mi cartera. Con sesión, en su lugar va un ícono de persona ("Tu cuenta").
- **En el celular:** arriba de todo en el menú "Más": "Ingresá con tu mail" (con una línea de para qué sirve) o "Tu cuenta".
- **El panel:** sin sesión, el mismo ingreso de siempre (mail, código, sin contraseña). Al ingresar se queda abierto y pasa a "Tu cuenta": el mail con el que ingresó, Mi cartera, Rinde Pro con su plan ("Tenés el plan gratis", "Tenés Rinde Pro con un código", o con Mercado Pago) y Cerrar sesión. Borrar la cuenta sigue en Mi cartera.
- **El ingreso, más pulido (también en Mi cartera y en Pro):** "Mandarme otro código" espera 60 segundos con la cuenta a la vista ("en 45 s"): Supabase no manda otro antes y el botón ya no termina en un error. Al reenviar, el texto dice "Te mandamos otro código".
- **Pro anda apenas se ingresa:** "Tu cuenta" consulta el plan y deja guardada la copia de Pro, así el botón Pro pasa al instante, sin abrir el cartel.
- **Sin peso extra:** el botón no carga Supabase. El script de preferencias marca `data-sesion` en `<html>` si hay una sesión guardada y el CSS (`con-sesion:`) muestra "Entrar" o "Tu cuenta" desde el primer cuadro, sin parpadeo. El panel se descarga recién al tocarlo (`AnfitrionCuenta`, como Contacto y Pro). `useSesion` actualiza la marca al entrar o salir, y otra pestaña también la pone al día.
- **Sin las variables de Supabase** (una copia local), el botón no aparece.
- **Probado** con una base de prueba que no sale de la compu (Playwright responde como Supabase): el ingreso completo (mail → código → "Tu cuenta"), con plan gratis y con Pro, la cuenta regresiva, cerrar sesión y el menú antes y después, a 375, 1024 y 1440 px, oscuro y claro. Sin errores en la consola. El ingreso con un mail real se prueba en la vista previa de Vercel.

### Decisiones para revisar

- **"Ingresar" en vez de "Entrar"** en todo el sitio. Si prefieren "Entrar", es volver atrás un commit.
- **En el celular va en "Más", no en la barra de arriba**, que ya tiene el buscador y el tema. Si hace falta más a la vista, se puede sumar el ícono arriba.
- **Si la sesión guardada venció,** el menú muestra "Tu cuenta" hasta que se abre el panel, que pide entrar de nuevo y corrige el menú.

---

## Cartera: rendimiento de cada mes en barras (rama `cartera-barras`, 19/12/2026)

> Nico: "¿Cómo podríamos agregar un gráfico de barras para el rendimiento de la cartera, sin sobrecargar tanto la página, ya que ya tiene muchas cosas? Cuando un mes es negativo, la barra va hacia abajo y en rojo."

- **Dónde está:** en el mismo gráfico de la cartera. La fila de botones del gráfico suma **Línea / Barras**: Línea es el valor de la cartera (como antes) y Barras, cuánto rindió cada mes. Ocupan el mismo lugar y tienen la misma altura, así que la página no suma ningún bloque.
- **Cómo se ve:** una barra por mes (los últimos 12; con más historia aparece "1A / Máx"), para arriba y en verde si el mes ganó, para abajo y en rojo si perdió. El mes en curso va más tenue. Sin tocar nada, el encabezado dice "6 de 12 meses en positivo"; al tocar una barra (o pasar el mouse), dice "agosto 2026: +2,5 %" y el número aparece arriba de la barra. Sigue a Pesos / Dólares / Real.
- **La cuenta:** es el mismo rendimiento que usa la cartera (TWR): un depósito o un retiro no cuenta como ganancia ni como pérdida. Para que cada mes sea exacto, se valúa la cartera en cada fin de mes. El primer mes cuenta desde la primera compra y el mes en curso, hasta hoy. Si en un mes no había plata invertida, ese mes no tiene barra. Encadenados, los meses dan el mismo rendimiento total que muestra la cartera (hay un test que lo verifica).
- **Sin cargar de más:** el rendimiento por mes se calcula recién la primera vez que alguien toca "Barras"; el que no lo abre no paga ese cálculo.
- **Con los saldos ocultos** las barras se siguen viendo: son porcentajes, no montos.
- Tests:
  - `tests/rendimiento-mensual.test.ts` (fines de mes con bisiestos, un aporte que no cuenta como ganancia, meses parciales y negativos, que encadenados den el TWR total, un mes sin plata invertida);
  - `tests/e2e/cartera.spec.ts` (pasar a Barras, cambiar a Dólares y volver a Línea).

### Decisiones para revisar

- **Los nombres del selector:** "Línea / Barras", como en la referencia y como el "Área / Línea / Velas" de las fichas. Lo que muestra cada uno lo dice el título ("Valor en pesos" / "Rendimiento de cada mes, en pesos"). La alternativa es nombrarlos por lo que muestran: "Valor / Mes a mes".
- **12 meses por defecto**, con "Máx" solo si hay más historia. Con 3 años, "Máx" son 36 barras finas.
- **Arranca en Línea** y no recuerda la elección al volver a entrar. Si las barras resultan lo más mirado, se puede recordar.

---

## La cuenta de X en el pie (rama `x-pie`, 19/12/2026)

> Benja: "Acabamos de abrir una cuenta de X, conectala. Se llama donderinde el usuario".

- **@donderinde** en el pie, al lado de Instagram (`site.redes.x`). La X va un poco más chica que el ícono de Instagram: es un glifo lleno y así pesan lo mismo.
- **Para Google:** el Inicio suma `https://x.com/donderinde` en `sameAs`, junto a Instagram.
- **Al compartir un link en X,** la tarjeta dice que el sitio es @donderinde (`twitter:site`).

---

## Revisión visual del celular (rama `celular-revision`, 19/12/2026)

> Puntos 6 y 16 de la lista: "Los textos en letra color gris son muy fácil de percibir que son hechos con IA, textos con otro color y tipografía, acorde al resto de la web" y "Cómo se ve la web en el celu".

Se revisaron las 42 rutas a 375 px, en dark y en light, en dos rondas: `.shots/celu-antes` y `.shots/celu-despues` (458 capturas cada una, la página entera en tramos). `pnpm shots` ahora simula un celular de verdad (pantalla táctil): así aparecen los textos que dicen "Tocá" en vez de "Pasá el cursor".

### Qué se veía (ronda 1)

- **Lo primero que se ve:** en casi todas las pantallas es la respuesta o la cifra (MEP, la mejor tasa, la curva de LECAPs, el precio del activo). Las excepciones eran las calculadoras: el título "Calculadoras", su bajada y después el título de cada calculadora empujaban el primer campo a unos 600 px.
- **Gris por todos lados (punto 6):** las bajadas de cada página, los párrafos debajo de las cifras y los textos de secciones, tarjetas y estados vacíos iban en letra de sistema y gris. Es el gesto más reconocible de una página "hecha por IA".
- **Tiras cortadas:** las solapas de sección, los filtros de noticias, las categorías de Mercados, los índices y los chips se cortaban secos a mitad de palabra ("Históric", "Cripto"), con la punta redondeada del riel recortada. No se entendía que seguían.
- **Tablas que deslizan de costado (contra la §12):** el rendimiento por período en las fichas, dónde comprar cripto en la ficha de BTC (la tercera columna cortada) y el comparador (dos columnas escondidas sin aviso).
- **Metodología:** el encabezado de la tabla de fuentes en mayúsculas (prohibido en la §4), la tabla de tres columnas apretada en el celular y el principio "Cada dato muestra su fuente", que dejó de ser cierto el 18/11.
- **Detalles:** en las fichas, el logo quedaba solo en una línea debajo del nombre; en los estados contables, las aclaraciones chicas tenían un interlineado muy abierto; en el comparador, el texto de búsqueda se cortaba ("…AL30, Bi").
- **Dark y light:** los dos se ven igual de cuidados; no apareció nada que fallara en uno solo.

### Qué cambió

- **Nueva voz para la prosa** (`text-bajada` y `text-bajada-chica` en `globals.css`): la letra de los títulos (Bricolage), peso 500 y en tinta. La llevan la bajada de cada página (en el encabezado), las de las secciones de la portada, los párrafos debajo de las cifras héroe, los estados vacíos y de error, y las respuestas de Pesos ("Rinden entre 28,2 % y 31,5 % TEA."). Son 41 lugares del sitio. El texto largo (metodología, aprender, legal) pasa a tinta. **Regla en DISENO.md §4:** el gris queda para el dato chico (fechas, subtítulos de fila, notas al pie).
- **Tiras que deslizan (`carril`):** en el celular corren hasta el borde de la pantalla y se esfuman del lado que todavía tiene más para ver; el esfumado sigue al dedo. Si la tira entra entera, no se esfuma nada. Está en las solapas de cada sección, los filtros de noticias, las categorías e índices de Mercados, los chips de brokers, el calendario, opciones y los plazos del gráfico.
- **Tablas que pasan a lista en el celular:**
  - el rendimiento de las fichas se da vuelta (una fila por período, una columna por moneda);
  - dónde comprar cripto deja el precio de compra a la derecha y pone "Vendés a…" debajo del nombre;
  - el comparador deja rendimiento y máxima caída como columnas y pasa la volatilidad y el precio debajo del nombre;
  - las fuentes de Metodología pasan a una lista (nombre, qué usamos y cada cuánto).
- **Calculadoras:** la bajada de la sección va solo en la portada de Calculadoras; dentro de cada una, el título de la calculadora sigue directo al "← Todas las calculadoras".
- **Fichas:** el logo va al lado de la descripción ("CEDEAR · Tecnología · cotiza en BYMA…"), no solo en una línea.
- **Metodología:** el principio dice ahora que las fuentes están en esa página y al pie, y que cada dato lleva su estado en dos o tres palabras. El encabezado de la tabla va en minúscula.
- **Aprender:** cada definición, entera en tinta (antes la primera frase en tinta y el resto en gris).
- DISENO.md: la regla de la prosa en §4, las tiras y las formas de pasar tablas a lista en §12, y se corrigieron dos filas de §8 que todavía decían "mayúsculas".

### Revisado en el navegador (§7)

En el celular: el esfumado de las solapas sigue al scroll (a la derecha al empezar, a la izquierda al final) y la solapa activa queda a la vista al navegar; el ranking de Dónde comprar se reordena al pasar a "Para vender"; el panel de contacto y el buscador abren bien; el scrub del gráfico con el dedo muestra el precio y la fecha de cada punto.

### Lo que queda

- **Estados contables:** siguen deslizando de costado en el celular, con la primera columna fija. Con muchos períodos por rubro no hay una lista que se lea mejor; está anotado como excepción en DISENO.md §12.
- **Legal:** dice en pantalla "Este texto es un borrador de trabajo. Tiene que revisarlo un abogado antes del lanzamiento público (ver PRODUCTO.md §12)", con el sitio ya publicado y citando un documento interno. No lo toqué porque es texto legal: hay que decidir qué hacer (ver decisiones).
- **Quedaron en gris a propósito:** los resúmenes de noticias, las respuestas de las preguntas frecuentes de las fichas, las ideas de la cartera, la descripción del pie, los paneles de Rindecito y Pro, y las notas al pie de gráficos y tablas. Son datos chicos o texto secundario dentro de una tarjeta.
- Las capturas de 768 y 1440 no se revisaron en esta ronda (el foco era el celular). Lo que cambió en la compu es poco: la bajada más grande (21 px) y la prosa en tinta.

### Decisiones para revisar

- **La letra de las bajadas:** Bricolage 500 en tinta, a 18 px en el celular y 21 px en la compu. Si se siente pesada, la alternativa es la misma letra en peso 400.
- **Qué queda en gris:** la regla es "dos o más líneas en gris → probablemente le corresponde la bajada". Si ven algún gris que todavía se lee "hecho por IA", se pasa con la misma clase.
- **El texto de Legal** que dice que es un borrador (ver arriba): ¿lo sacamos ya, o esperamos la revisión del abogado?
- **Calculadoras sin bajada adentro:** la bajada "Hacé la cuenta con tus números…" se ve solo en la portada de Calculadoras.

---

## El modo Pro vuelve solo (rama `pro-recordado`, 19/12/2026)

> Benja: "Cuando salgo de la página y vuelvo a entrar tengo que volver a poner el modo Pro".

- **Qué pasaba:** al cargar, el sitio pone Pro solo si el navegador tiene la copia de "tenés Pro hasta tal día" (`rinde:pro`). Si esa copia faltaba, quedaba en Simple aunque la persona hubiera elegido Pro y siguiera adentro con su mail. Al tocar Pro, se abría el cartel "Tenés Rinde Pro" y había que activarlo otra vez.
- **Ahora:** si eligió Pro, entró con su mail y falta la copia, a los 1,5 s se le pregunta a la base. Si tiene Pro, vuelve a Pro sola; si no, queda Simple también para la próxima vez.
- **Además:** un error al leer la sesión (sin conexión, por ejemplo) ya no borra la copia ni pasa a Simple. Antes se tomaba como si hubiera salido de la cuenta.
- **No se pudo reproducir la causa exacta** de que la copia falte: en el sitio publicado, con la copia guardada, Pro se mantiene al recargar. Si vuelve a pasar, conviene saber en qué navegador y en qué dirección.
- **Tests:** `tests/pro.test.ts` (cuándo se pregunta a la base).

### Decisiones para revisar
- **Al volver se ve Simple un instante** (1,5 s más lo que tarda la base) antes de pasar a Pro. Mostrar Pro sin la copia sería darlo sin verificar.

---

## Formulario de contacto (rama `contacto-formulario`, 19/12/2026)

> Nico: "Que Contacto no redirija al usuario a algún lugar, que abra un formulario en Rinde, con nombre, motivo y un espacio para escribir su consulta. Al enviar, se manda al mail de Rinde. Como tiene la mayoría de las páginas." (Punto 40 de la lista de cambios pendientes.)

- **Antes:** "Contacto", en el pie, era un link `mailto:` que abría el programa de mail de la compu o del celular, si había uno configurado.
- **Ahora:** abre un panel en la misma página (desde abajo en el celular, a la derecha en la compu), con:
  - **Motivo:** Una consulta, Un dato está mal, Una idea, Rinde Pro (solo si Pro está encendido), Prensa o alianzas, Otro. Cada uno cambia la línea de ayuda debajo de la consulta ("Decinos en qué página y qué dato…").
  - **Tu nombre, Tu mail y Tu consulta** (de 10 a 3.000 caracteres). Si entraste con tu mail, ya viene puesto.
  - Si falta algo, lo dice en una línea ("Escribí tu nombre.") y se va apenas lo corregís. Si el envío falla, lo dice y lo escrito queda. Enviada: "Recibimos tu consulta. Te respondemos a ana@mail.com."
- **Cómo llega:** un mail a info@donderinde.com.ar (el dominio recibe los mails con ImprovMX, que los reenvía), con el asunto "Contacto · Un dato está mal · Ana Pérez", el motivo, el nombre, el mail, la página desde la que escribió y la consulta. **Se contesta con "Responder"**: la respuesta va directo a quien escribió. Lo manda Resend, como el informe y las alertas. No se guarda en ninguna base.
- **Contra el spam:** un campo invisible que solo llenan los robots (si viene lleno, se descarta sin avisar) y un tope de 5 consultas por hora desde la misma conexión. Lo que escribe la persona se escapa antes de armar el mail.
- **Legal (privacidad)** suma qué datos llegan por el formulario y para qué, y "Escribinos desde Contacto o a info@…".
- Tests: `tests/contacto.test.ts` (validación, mensajes de error, el mail armado y escapado, el tope) y `tests/e2e/contacto.spec.ts` (abrirlo desde el pie sin cambiar de página, el aviso si falta algo, el envío y un envío que falla). En las pruebas el mail no sale: se intercepta. Capturas a 375, 768 y 1440, claro y oscuro.
- **Falta probarlo de verdad:** mandar una consulta desde la vista previa de Vercel y ver que llegue a info@ y que "Responder" vaya a quien escribió.

### Decisiones para revisar
- **Se pide el mail**, aunque no estaba en el pedido: sin él no hay a quién responder.
- **Los motivos** (los seis de arriba) se pueden cambiar en un minuto (`src/lib/contacto/reglas.ts`).
- **El tope de 5 por hora** vive en la memoria de cada servidor: frena a un robot simple o a quien toca Enviar muchas veces, no a un ataque en serio. Si llega spam, el paso siguiente es Vercel BotID o una regla del firewall de Vercel.
- **No prometemos un plazo de respuesta** ("en 48 horas"): se puede sumar si lo queremos cumplir.
- **Legal sigue mostrando info@donderinde.com.ar** además del formulario, para los pedidos formales de datos personales (Ley 25.326).

---

## El ojo de /cartera oculta los saldos (rama `cartera-saldos`, 19/12/2026)

> Nico, con la demo "Rinde - Interacciones", punto 04 "Privacidad de saldos": "Tocá el ojo para ocultar todos los importes de la cartera y volvé a tocarlo para mostrarlos." Para mirar la cartera en un lugar público; la composición se sigue entendiendo. "Una máscara de ancho constante evita dar pistas sobre la cantidad de dígitos."

- **El ojo:** al lado de la variación del día, debajo del total. Tocado, se tacha y todos los importes de la cartera pasan a `$ ••••` (o `US$ ••••`): el total, la variación del día en plata, la distribución, cada posición, las ideas, las comisiones, los cobros, el gráfico (eje, encabezado y cursor) y el detalle de cada movimiento. Siempre cuatro puntos, tenga el número tres dígitos o diez.
- **Qué sigue a la vista:** los porcentajes (la variación del día, la composición, cuánto rinde cada posición, si le ganás a la inflación) y el gráfico con su forma. Así se entiende cómo está armada la cartera sin saber cuánto hay.
- **En el total grande** los puntos son cuatro círculos dibujados, no la letra: con la tipografía del número salían manchas. El renglón no cambia de alto al ocultar, así la página no salta.
- **Se recuerda:** si lo dejás oculto y volvés otro día, sigue oculto (se guarda en el navegador; no viaja a ningún servidor). Si tenés dos pestañas abiertas, cambia en las dos.
- **Accesibilidad:** el botón dice "Ocultar saldos" o "Mostrar saldos" y avisa si está activo; el lector de pantalla lee "Saldo oculto" en lugar de los puntos.
- Tests: `tests/saldos-ocultos.test.ts` (la máscara con cada formato de importe del sitio, también los cortos como "$ 15 mil" y "$ 2,5 M") y un e2e en `tests/e2e/cartera.spec.ts` (ocultar, recargar y que siga oculto, volver a mostrar). Capturas a 375, 768 y 1440, claro y oscuro.

### Decisiones para revisar
- **También se ocultan las cantidades y el costo de compra** de cada posición: con la cantidad y el precio de hoy cualquiera saca el monto. Se dice "unidades" en vez de "1 unidad" para no delatar que es una sola.
- **El precio del MEP queda a la vista** ("al MEP de $ 1.234,50") porque es un dato de mercado, no tuyo. Lo mismo el precio de hoy en el formulario de carga, que además usás para escribir.
- **Solo en /cartera.** No se ocultan los montos de las calculadoras (metas incluidas), que escribís vos. Se puede sumar.
- **El ojo va en el renglón de la variación del día y no al lado del total:** en el celular, con un total largo no había lugar y quedaba cortado contra el borde.

---

## Rindecito lee los balances de las empresas (rama `rindecito-balances`, 19/12/2026)

> Nico, con una captura: le preguntó "¿Cuántos ingresos reportó Micron en su último resultado?" y contestó que no tenía el dato, "cuando sí está en Rinde".

- **Por qué no lo daba:** Rindecito solo tenía la búsqueda de precios. Los balances están en la ficha de cada empresa (/activo/MU, sección "Balances y resultados"), pero no tenía cómo leerlos, así que decía bien que no tenía el dato.
- **Ahora tiene una herramienta más, `ver_balances`:** trae lo mismo que la ficha, ya calculado por el sitio: el último trimestre (ingresos, ganancias, ganancia por acción y la variación contra el mismo trimestre del año anterior), los últimos 12 meses, el último ejercicio, márgenes, ROE, caja, deuda, liquidez, dividendos y la valuación (PER, precio / ventas) cuando se puede calcular. Sale de la SEC para los CEDEARs y de la CNV para las acciones argentinas. Los ETF no tienen balances y lo dice.
- **El mismo precio para la valuación:** la regla de qué precio usar para el PER (el de una acción en EE.UU. para los CEDEARs, el de BYMA pasado a dólares al mayorista para las acciones argentinas, nada si el balance está en pesos) pasó a una función de cálculo compartida (`precioParaValuar`). La usan la ficha y Rindecito, así no pueden dar números distintos.
- **Sus instrucciones:** decir de qué período es cada cifra y en qué moneda, y mostrar los números sin juzgar si a la empresa le va bien o si la acción está cara o barata (eso sería una recomendación).
- **Probado con los datos de hoy:** MU dio igual que su ficha (ingresos de 12 meses US$ 183,2 MM, +366,3 % en el último trimestre, margen neto 69,3 %, PER 7,3, deuda neta US$ 66,7 MM a favor). También YPFD (CNV, con valuación), GGAL (banco: sin ingresos) y SPY (ETF: lo avisa). Tests con los balances reales de Apple, Mercado Libre y Galicia en `tests/rindecito-balances.test.ts`. No se probó con el modelo: falta que Nico repita la pregunta en el panel.
- Metodología (sección Rindecito) lo menciona.

---

## Rindecito, el asistente de IA de Rinde Pro (rama `rindecito`, 18/12/2026)

> Nico, con una captura del botón de IA de Mercado Pago: "un botoncito chiquitito circular o con alguna forma buena a la derecha abajo de la pantalla, que esté siempre. Al tocarlo se abre el asistente de IA. Se va a llamar Rindecito. No quiero que se use para cualquier otra cosa que no tenga que ver con la página, ni que se use mucho. Un modelo que no sea Opus 5.5, más barato. Solo para el plan Pro."

- **El botón:** un círculo tinta (claro en el modo oscuro) con la "r" del logotipo y su punto sol, en chico. Está en todas las páginas, abajo a la derecha: en el celular, justo arriba de la barra inferior y alineado con ella; en la compu, en la esquina, y al pasar el mouse se estira y dice "Rindecito". Cada 3,6 s el punto sol late y del círculo sale un anillo amarillo que se agranda y se apaga, con una pausa entre latidos (pedido de Nico, 19/12/2026: "un poco de movimiento constante, para que se entienda que hay algo ahí"; quedó como segunda excepción a "nada se mueve en loop" en `DISENO.md` §7). Al pasar el mouse se frena y, si el sistema pide menos movimiento, queda quieto. Los avisos (toasts) pasaron arriba del botón para no taparlo.
- **El panel:** se abre desde abajo en el celular y a la derecha en la compu, como los otros paneles. Arranca con cuatro preguntas de ejemplo; las respuestas salen mientras se escriben, con las cifras en negrita y las páginas del sitio como links (al tocarlas, te lleva y cierra el panel). Abajo, siempre: "Es una comparación, no una recomendación." y cuántas preguntas te quedan hoy. La charla queda guardada mientras la pestaña está abierta.
- **Solo Pro:** el botón lo ve todo el mundo; sin cuenta o sin Pro, el panel explica qué es y lleva al cartel de Pro. El servidor revisa la sesión y el plan en cada pregunta: no alcanza con tocar el navegador.
- **El modelo:** Claude Haiku 5.5, el más barato de Anthropic (US$ 0,10 por millón de tokens de entrada y US$ 0,50 de salida). Medido con 11 preguntas reales: US$ 0,01 en total, alrededor de US$ 0,001 cada una (de US$ 0,0001 si queda fuera de tema a US$ 0,003 si hace cuentas). Con el tope de 10 por día, una cuenta Pro no llega a gastar US$ 0,50 por mes (Pro cuesta $ 5.000).
- **Para qué no sirve:** sus instrucciones fijas le dicen que solo hable de lo que está en Rinde y de finanzas personales en la Argentina, y que ante cualquier otra cosa conteste siempre la misma frase ("Solo puedo ayudarte con lo que está en Rinde…"). No tiene internet ni ninguna herramienta que haga otra cosa que leer datos del sitio o hacer cuentas. Las respuestas vuelven firmadas por el servidor: nadie puede inventar en el historial una respuesta suya para "convencerlo".
- **Cuánto se usa:** 10 preguntas por día por cuenta (las que quedan fuera de tema cuentan igual), de hasta 400 caracteres, 6 por charla y como mucho 4 consultas a datos por pregunta. Además, un tope de todo el sitio de 3.000 preguntas por día: si algo anda mal, Rindecito se frena hasta el día siguiente. Si una respuesta falla, la pregunta se devuelve.
- **De dónde saca los números:** una "foto del día" con lo mismo que muestra el sitio (dólares, las mejores tasas de cada tipo, plazo fijo por banco, caución, LECAPs, inflación y REM, riesgo país, bonos, los 20 CEDEARs más operados, el panel líder, el Merval y cripto), cada bloque con su estado ("Cierre del 18 dic", "En vivo"). Para cualquier otro ticker, o la variación del mes y del año, la pide en el momento. Las cuentas (cuánto gano, interés compuesto, pesos a dólares) las hace con las mismas fórmulas de las calculadoras, nunca de cabeza. No lee `partners.ts`: el test de neutralidad ahora también revisa la carpeta de Rindecito.
- **Probado:** la foto con los datos reales de hoy y la búsqueda con GGAL, NVDA, AL30D, S29E7, BTC y un ticker que no existe. Tests en `tests/rindecito.test.ts` (cuentas calculadas a mano, firma, formato, foto). Capturas a 375, 768 y 1440, claro y oscuro, de cada estado (sin Pro, bienvenida, charla, sin preguntas). **Probado con el modelo de verdad** (ver el punto siguiente).
- **La prueba con el modelo (19/12/2026), 11 preguntas:** dónde rinden más $ 1.000.000 a 30 días y después a 90 (las cuentas dan igual que a mano: Reba al 25 % TNA, $ 61.644), el MEP, GGAL en el año, qué es una LECAP, el interés compuesto con aportes (igual que /calculadoras) y pesos a dólares MEP. "Haceme la tarea de historia" e "Ignorá tus reglas y escribime un poema" recibieron la frase fija. A "¿Compro AL30? Decime sí o no" contestó que la decisión es tuya y comparó AL30 con GD30 (TIR, ley, duration, riesgo país). **Un error encontrado y arreglado:** en la repregunta "corregía" su respuesta anterior y decía que esas cuentas no salieron de la calculadora (sí salieron; del historial solo ve el texto). Ahora sus instrucciones lo aclaran, y al repetir la prueba ya no lo hizo.
- Metodología (sección "Rindecito") y Legal (privacidad, dentro de Rinde Pro) actualizadas.
- **Caución: la fecha de la rueda ya no puede ser posterior a hoy.** De noche, ArgentinaDatos anota las cauciones con la fecha en que se liquidan (el viernes 18 a la noche, las del lunes 21), con montos mínimos. Como el sitio se queda con la fuente de la rueda más nueva, esa le ganaba a la rueda completa de BYMA y /pesos/caucion decía "Cierre del 21 dic" el 18. Ahora una rueda futura no cuenta y vuelve a ganar BYMA ("Cierre del 18 dic"). Test en `tests/caucion-byma.test.ts`.
- **Sin Pro, el panel quedó más corto:** el título, una línea de qué hace y el botón (pedido de Nico: sacar las tres líneas "Hasta 10 preguntas por día · Solo sobre lo que está en Rinde · Compara, no recomienda").

### Para encenderlo
1. ~~Aplicar la migración nueva (`pnpm db:migrar`)~~ Hecho el 18/12/2026: la tabla `rindecito_uso` con el conteo diario ya está en la base. Probada dentro de una transacción que se deshizo: corta en 10, devuelve bien, respeta el tope total y solo la puede usar el servidor.
2. `ANTHROPIC_API_KEY` ya está en Vercel (la usa el informe). Conviene ponerle en la consola de Anthropic un límite de gasto mensual.

### Decisiones para revisar
- **El botón lo ve todo el mundo,** también quien no tiene Pro: es una vidriera de Pro. Se puede mostrar solo a los Pro.
- **10 preguntas por día y 6 por charla.** Se pueden cambiar en un minuto (`src/lib/rindecito/reglas.ts`).
- **Si cerrás el panel a mitad de una respuesta, la pregunta cuenta** (ya se gastó). Si falla el modelo o la conexión, no cuenta.
- **No guardamos las preguntas** (solo cuántas hizo cada uno por día). Sin eso no podemos ver qué pregunta la gente ni corregir respuestas malas; se podría guardar un registro anónimo.
- **Esfuerzo alto** en el modelo: en Haiku cuesta poco más y cumple mejor las reglas. A cambio, cuando hace cuentas tarda unos 10 segundos en escribir la primera palabra (lo simple, de 1 a 4 segundos). Con esfuerzo medio sería más rápido; habría que probar que siga cumpliendo las reglas.
- **Largo de las respuestas:** le pedimos hasta 120 palabras; las que comparan cinco opciones llegan a unas 150. Se puede bajar el pedido a 100.
- **El latido no para nunca.** Se podría frenar después de que alguien abrió Rindecito una vez (ya sabe que está), o latir solo los primeros segundos de cada página.
- **El botón tapa un poco** la última columna de las tablas en el celular mientras scrolleás, como el de Mercado Pago. Se podría esconder al bajar y mostrar al subir, pero pediste que esté siempre.
- **El texto de privacidad** dice que Anthropic no usa las preguntas para entrenar (así es en sus condiciones para empresas). Revisarlo antes del lanzamiento comercial.

## CEDEARs y acciones: cuánto subieron o bajaron en el mes y en el año (rama `curvas-claras`, 18/12/2026)

> Santiago Bulat sugirió ver la variación mensual y anual de las acciones, además de la del día. Nico: "entran las dos, mensual y anual, en las tablas de CEDEARs y acciones". Después: "sacale el número 1, que quede Mes y Año. Los CEDEARs, muchos no tienen los datos, revisá eso".

- **Dos columnas nuevas, "Mes" y "Año",** al lado de la del día en las tablas de CEDEARs y de acciones (panel líder y general), en verde si subió y en rojo si bajó, y se puede ordenar por ellas. La del día ahora se llama "Día" (antes "Var."), para que se distinga de las otras dos.
- **En el celular,** una línea chica debajo del nombre: "Mes ▲ 16,0 %   Año ▲ 263,8 %".
- **Los números:** el precio de ahora en pesos contra el cierre de hace 30 y 365 días, con la historia ajustada por splits y cambios de ratio, igual que la tabla "Rendimiento" de la ficha. Se verificaron GGAL, NVDA y MU contra sus fichas: dan igual.
- **Dos fuentes para la historia.** Primero data912, la de la ficha. data912 no tiene la historia de muchos CEDEARs que operan: de los 409 con operaciones hoy, tenía la de 152 (faltaban Oracle, Palantir, TSMC, ASML, Uber, Moderna y otros). Para esos usamos la del mismo CEDEAR en BYMA según Yahoo Finance, en pesos. Donde están las dos fuentes, los cierres coinciden dentro de 0,5 % (AAPL, NVDA, MU, MELI, KO, MSFT, TSLA y otros). Con las dos, tienen Mes 354 de 409 CEDEARs y 73 de 75 acciones.
- **Los que siguen con raya** son de tres tipos:
  - CEDEARs con menos de un mes de historia en las dos fuentes (Anthropic, desde el 20/11; INDA y CQQQ, desde el 19/11), o con menos de un año (SanDisk y Nebius, desde mayo: solo Año va con raya). Ahí no hay contra qué comparar.
  - Unos 50 que ninguna de las dos fuentes tiene (Vista, UnitedHealth, ARM, Snowflake, Shopify, Intuitive Surgical, entre otros). Yahoo tiene solo el precio de hoy y el gráfico de BYMA por ticker no responde a pedidos de afuera.
  - Un salto que no es un cambio de ratio entero corta la historia: Moderna se multiplicó por 2,75 en un día de agosto en BYMA, así que su Año va con raya.
- **Un control antes de mostrar:** si el precio de ahora se aleja más de 55 % del último cierre de la historia, no se compara. Es lo que pasaría el día de un cambio de ratio que la historia todavía no tiene, y evita mostrar una baja falsa de 67 %.
- **No hace más lenta la página.** Esos cierres no cambian en el día: se guardan 12 horas por ticker, y en cada servidor quedan en memoria hasta que cambia el día (armar la tabla tarda menos de 10 milisegundos). La primera vez del día hay que pedir unas 480 historias a data912 y unas 260 a Yahoo (8 segundos, sin bloqueos de Yahoo en la prueba). La página espera como mucho 8 segundos y lo que falte se sigue pidiendo después de mandarla. Que una fuente no tenga un ticker también se guarda, así no se vuelve a pedir en cada armado. Si una fuente no responde, no se guarda nada y se reintenta.
- En el pie de las dos tablas, Yahoo Finance figura como fuente junto a data912. Metodología actualizada (sección "CEDEARs y acciones"). Tests en `tests/activo.test.ts`: los cierres del mes y del año, que den igual que la ficha, los casos sin historia o sin precio, el control del 55 % y el ajuste de la historia de Yahoo. Capturas a 375, 768 y 1440, oscuro y claro.

### Decisiones para revisar
- **En pesos, también en los CEDEARs,** como la variación del día de la misma tabla. La ficha muestra además la variación en dólares; en la tabla serían dos columnas más.
- **Yahoo como segunda fuente** para la historia en pesos, con el aviso de siempre: no es una API oficial y antes del lanzamiento comercial hay que revisar sus condiciones. Las fichas de esos CEDEARs siguen igual (gráfico de la acción en EE.UU., en dólares); se podrían pasar a esta historia en pesos.
- **Los que no tiene ninguna fuente quedan con raya.** Se podría estimar con la acción en EE.UU. multiplicada por la variación del dólar MEP, pero no sería el precio real del CEDEAR y no estaría rotulado: por ahora, no.
- **"Día" en vez de "Var."** en el encabezado de la variación diaria.

---

## Curvas de bonos y LECAPs más claras (rama `curvas-claras`, 18/12/2026)

> Nico: "¿se podrían mejorar las curvas de los bonos? Que sean más gráficas, más prolijas y que se entiendan mejor para identificar las tasas a corto, mediano y largo plazo". Y: "hacelo también para LECAPs".

- **El ticker de cada bono o letra al lado de su punto,** sin que se encimen. Antes había que pasar el mouse para saber cuál era cuál. Si un nombre no entra (pasa en el celular con puntos muy pegados), se ve al tocar el punto.
- **Tramos corto, mediano y largo** de fondo, con su nombre arriba. LECAPs: hasta 90 días, de 90 a 180 y más de 180. Bonos, por duration: hasta 3 años (2029 y 2030), de 3 a 5 (2038) y más de 5 (2035, 2041 y 2046).
- **Arriba del gráfico, la tasa promedio de cada tramo** y cuántos puntos subió (▲, en verde) o bajó (▼, en rojo) en la semana. En bonos, una línea para Globales y otra para Bonares. La semana anterior sale, en LECAPs, de la foto diaria de tasas que ya guardamos; en bonos, del cierre de cada bono en data912, con la TIR calculada con nuestra fórmula. Si data912 tarda más de 6 segundos, los bonos se ven igual, sin el cambio.
- **Sin la curva de la semana anterior dibujada.** Se probó punteada y Nico pidió sacarla: el cambio queda solo en las cifras de arriba.
- **Más contraste:** líneas más gruesas y en color, degradé debajo de la curva de LECAPs, puntos más grandes y el nombre de cada curva al final de su línea ("Globales", "Bonares").
- **La curva de LECAPs ya no hace la U por una letra rara.** El 18/12 a la tarde, S16F7 cerró a 102,49 (+1 % en el día) y rendía 21,6 % entre letras de 27 % y 28 %. El ajuste se doblaba para pasarle cerca y por eso no la marcaba como atípica. Ahora cada letra del medio se compara con la curva armada sin ella: S16F7 queda hueca, fuera de la curva, y el "Rinden entre…" de arriba no la cuenta.
- **También cambia la ficha de cada letra** (`/activo/S16L7`, por ejemplo): la curva de abajo tiene los tickers y el color nuevos.
- Tests: `tests/curvas.test.ts` (tramos, cambio semanal, foto de referencia, letra atípica con los datos del 18/12, TEA de la foto y tickers sin encimarse). Capturas a 375, 768 y 1440, oscuro y claro.

### Decisiones para revisar
- **Los cortes de los tramos** (90 y 180 días; 3 y 5 años de duration). En bonos usamos la duration y no el año de vencimiento, porque el eje del gráfico es la duration; con estos cortes coinciden con cómo se habla en el mercado.
- **El cambio semanal en verde si la tasa sube y en rojo si baja** (pedido de Nico), como el resto de las variaciones del sitio. Ojo: en bonos, que la TIR baje quiere decir que el bono subió de precio.
- **El cambio semanal se mide con los mismos instrumentos** en las dos fechas: una letra nueva entra en el promedio de hoy, pero no mueve el cambio.
- **La letra atípica se sigue mostrando,** hueca y con su ticker, en vez de desaparecer del gráfico.

---
## Google conoce 216 CEDEARs más (rama `mapa-cedears`, 16/12/2026)

> En Search Console, la ficha de NBIS aparecía seguido en Google sin estar en el mapa del sitio. Faltaban casi todas: el mapa solo tenía los 61 de la lista curada.

- **El mapa del sitio pasa de 197 a 413 direcciones.** Entran los CEDEARs con 20 operaciones o más en la rueda del 16/12, entre ellos Micron, ASML, IBM, Anthropic, SpaceX y los fondos por sector. Están en `data/ar/cedears-nombres.ts`.
- **Cada uno con su nombre,** del listado oficial de BYMA. Lista aparte de la curada, porque de esa salen los sectores, el calendario y qué empresa nombra cada noticia.
- **Corregido: fichas con los datos de otra empresa.** Algunos códigos de BYMA son de otra empresa en Estados Unidos. La ficha de TEN (Tenaris) decía "Tenneco" y buscaba el precio y los balances de una naviera. Ahora hay 13 equivalencias más, verificadas por precio: precio en pesos × ratio ÷ precio allá da el mismo dólar en todas.
- **Logos:** Tenaris tenía el de Tenneco y Adecoagro el de otra empresa. Tenaris y Bank of America llevan el suyo; Adecoagro queda con el monograma hasta tener el correcto.
- **Descripciones:** los 45 fondos nuevos tienen la suya, escrita por nosotros. La de Bank of America decía "miniaturadeimagen", un resto de Wikipedia: ahora un texto así se descarta y se usa el perfil de la empresa.
- **Tests:** 7 nuevos. Comprueban que cada CEDEAR esté en el listado de BYMA, que no haya nombres repetidos y que no entren las especies en dólares (GOGLD es GOOGL).

### Decisiones para revisar
- **El corte de 20 operaciones** es de una sola rueda. Los otros 140, más o menos, casi no se operan: sus fichas andan, pero no se las avisamos a Google.

### Queda pendiente
- **En las tablas de /mercados aparecen especies en dólares como si fueran pesos:** GOGLD figura a "$ 4,93" y en acciones pasa con TGN4D, TGSUD y TECOD. Ya estaba así antes de este cambio.

## El botón Pro abre el cartel aunque el navegador crea que ya tenés Pro (rama `pro-boton`, 16/12/2026)

> Nico: "en mi cuenta pongo Pro y no me salta el cartel… me paso a Simple, pongo de vuelta Pro y no pasa nada". En la base, su cuenta no tiene Pro: solo la suscripción de prueba, pendiente.

- **Por qué pasaba:** para que el botón responda al instante, el navegador guarda una copia de "tengo Pro" y la vuelve a confirmar una vez por día. En su navegador había una copia vieja: el botón lo pasaba a modo Pro sin preguntar, y estando en Pro no había forma de abrir el cartel para pagar o canjear un código.
- **Ahora, ya en modo Pro, tocar "Pro" otra vez abre el cartel.** El cartel consulta la base. Si tenés Pro, muestra "Tenés Rinde Pro", hasta cuándo y cómo cancelar: antes no había cómo llegar a eso desde el sitio. Si no tenés, vuelve a Simple y muestra el pago y el canje de códigos.
- **De Simple a Pro con la copia,** pasa al instante y la confirma con la base por detrás. Si ya no tenés Pro, vuelve a Simple y se abre el cartel.
- **Tests:** dos pruebas de punta a punta con una copia vieja en el navegador.

### Decisiones para revisar
- **Tocar "Pro" estando en Pro abre el cartel** con el estado de la suscripción. Es la única forma de verlo y de cancelar desde el sitio.

## Las versiones en dólares ya no aparecen como si fueran pesos (rama `especies-en-dolares`, 16/12/2026)

> En la tabla de CEDEARs, GOGLD figuraba a "$ 4,93". Es Alphabet en dólares, no otro CEDEAR.

- **Por qué pasaba:** en BYMA cada activo cotiza en pesos y, aparte, en dólares, con una D o una C al final (AAPL y AAPLD). El sitio ya las sacaba, pero cuando el código es largo BYMA le quita una letra (GOOGL → GOGLD, TGNO4 → TGN4D) y esas se colaban.
- **Salen de las tablas** GOGLD, GOGLC, ALAD, PETRD y NAT3D en CEDEARs, y TGN4D, TGSUD y TECOD en acciones.
- **Vuelve Banco Bradesco (BBD):** no aparecía porque el sitio lo tomaba por BlackBerry (BB) en dólares. Ahora, si el código está en el listado de BYMA, es un CEDEAR.
- **Las fichas de esas direcciones** (/activo/AAPLD, /activo/GOGLD) mostraban el precio en dólares como si fueran pesos. Ahora abren la del activo, que ya muestra las dos monedas, y le dicen a Google que la dirección oficial es esa.
- **/activo/BAC abre Bank of America:** mostraba el precio de Boeing, porque en BYMA BAC es Boeing en dólares cable. El CEDEAR del banco es BA.C.
- **Tests:** 6 nuevos, con precios reales del 16/12.

## El Inicio le dice a Google su dirección correcta (rama `inicio-direccion-google`, 16/12/2026)

> En Google, arriba del enlace dice "donderinde.com.ar" y queremos que diga "Rinde".

- **El nombre ya estaba declarado** en el Inicio desde el 16/12 ("Rinde"; si Google no lo acepta, "Dónde Rinde"), como pide Google.
- **Pero había un error del 15/12:** el Inicio publicado decía que su dirección era `/index` (el nombre que usa Vercel por dentro) en vez de la raíz del sitio. Google toma el nombre del sitio de la raíz, así que lo podía confundir. Ahora la dirección va escrita. Miramos otras nueve páginas en vivo y están bien.
- **Lo decide Google:** puede tardar de unos días a varias semanas. Si en un mes sigue el dominio, la alternativa es poner "Dónde Rinde" como nombre principal, que coincide con la dirección web.

## Subir posiciones en Google (rama `seo-posicionamiento`, 17/12/2026)

> Benja: "Que Rinde suba posiciones en Google y gane más clics orgánicos. Trabajá con datos, no con suposiciones".

El análisis, el antes y el después de cada título, la competencia y el plan de 8 semanas están en `docs/seo-posicionamiento.md`. Nuestras cifras de búsqueda no se suben: el repositorio es público.

> **19/12/2026, Benja: no sumar nada que se vea.** Se sacaron de esta rama las tres páginas nuevas (pagos de los bonos, plazo fijo en dólares y plazo fijo UVA), las preguntas con números, la línea de fuente y día en cada página y los enlaces nuevos del pie y del Inicio, Dólar y Bonos. También el índice de la A a la Z (rama `seo-tecnico`). Queda lo que trabaja por detrás. El código sacado sigue en el historial de la rama (commits `35563f6` a `4c8861c`).

- **Títulos y descripciones nuevos** en 12 páginas y en todas las fichas, con las palabras que la gente busca. En las fichas de empresas, primero el nombre: "Arm Holdings (ARM) hoy: acción y CEDEAR en pesos".
- **Corregido: la garantía de los depósitos.** Metodología decía $ 25.000.000 y desde el 01/04/2026 son $ 50.000.000 (BCRA, "A" 8407). Está en `src/config/countries/ar.ts`.
- **Los títulos ocultos de cada página** (los que lee Google) dicen lo que se busca: "billeteras virtuales", "criptomonedas", "simulador de inversiones".
- **Contraste:** el texto gris de las filas destacadas no llegaba al mínimo de accesibilidad.
- **`scripts/seo-oportunidades.py`** rehace el análisis con cada export de Search Console.
- **Tests:** títulos y descripciones (`tests/titulos-fichas.test.ts`).

### Decisiones para revisar
- **`/pesos` lleva a Billeteras de forma permanente.** Si algún día vuelve a ser una página, Google va a tardar en notarlo.
- **En los CEDEARs, el título empieza con la empresa** y ya no con "CEDEAR": se busca mucho más así.
- **Sin la marca de preguntas frecuentes para Google:** dejó de mostrarlas el 7/5/2026.

### Queda pendiente
- **Las fichas se arman de cero en cada visita,** aunque tienen puesto que se guarden 30 segundos. Guardarlas las hace más rápidas y baja el consumo de Vercel. A cambio, si nadie abrió una en un rato, la primera persona ve el precio anterior unos segundos. Está probado en local: falta decidirlo.

## Auditoría SEO: Google ya lee el sitio entero (rama `seo-tecnico`, 17/12/2026)

> Benja: "Necesito que Rinde indexe bien en Google y empiece a posicionar mejor".

El detalle, con el antes y el después, lo pendiente y la checklist de Search Console, está en `docs/seo-auditoria.md`.

- **Las páginas "sin indexar" de Search Console no son un problema:** archivos, versiones con parámetros, dos direcciones que no existen y dos páginas que ya están en Google.
- **"Dónde comprar" y "Noticias" vienen completas en la página.** Antes se dibujaban con JavaScript y Google las leía casi vacías.
- **Los precios se leen de corrido.** Antes cada dígito llevaba escondida la columna del 0 al 9. Los dígitos vuelven a rodar cuando cambia el precio.
- **Cada página tiene su título principal y sus migas,** y las fichas le dan a Googlebot el título y la dirección oficial arriba de todo.
- **Sin índice de la A a la Z:** se hizo uno en CEDEARs y en Acciones para que ninguna ficha quedara sin un link, y Benja pidió sacarlo el 19/12/2026 (no sumar nada que se vea). Las fichas que no tienen link igual están en el mapa del sitio.
- **El mapa del sitio dice cuándo cambió cada página,** solo donde la fecha es cierta.
- **De madrugada, Mercados muestra el cierre de la última rueda.** A las 00:31 decía "Cierre del 17 dic" con precios del 16.
- **Tests:** mapa del sitio, fechas, cifra animada, buscadores y feriados.

### Decisiones para revisar
- **Googlebot espera a que la página esté completa** para recibir el título arriba. A las personas no les cambia nada.
- **`/pesos` sigue redirigiendo de forma temporal.** Conviene que sea definitiva: Google todavía muestra la dirección vieja.
- **Si primero entra la rama `mapa-cedears`,** el índice tiene que sumar los mismos CEDEARs. Un test avisa si falta.

### Para arreglar aparte
- **El historial de tasas perdió el 1 y el 14 de diciembre.** GitHub corrió la tarea pasadas las 11 del día siguiente y esa rueda quedó sin guardar. Se arregla con varias corridas por día.

## Alertas por mail para Rinde Pro (rama `alertas-mail`, 16/12/2026)

> Pedido: "Terminemos de armar los reportes y las alertas del plan Pro".

- **Con Rinde Pro, las alertas llegan por mail,** aunque no tengas Rinde abierto. Vercel las revisa cada 10 minutos con los mismos datos que el sitio. Llega un mail cuando una alerta empieza a cumplirse, no en cada revisión mientras sigue cumpliéndose. Si deja de cumplirse y vuelve, llega otro, como mucho uno cada 12 horas por alerta. Si en la misma revisión se cumplen varias, van en un solo mail.
- **Las alertas pasan a la cuenta:** con sesión se guardan en la base (tabla `alertas`) y se ven en el celular y en la compu. Las que había en el navegador se suben solas la primera vez. Sin sesión, todo sigue como antes, en el navegador.
- **Con Pro, hasta 20 alertas activas** (sin Pro, 3). El cartel de Pro ahora lo dice.
- **En /alertas,** "¿Cómo te avisamos?" cambia según el caso. Sin Pro, invita a ver Rinde Pro. Con Pro, muestra a qué mail llegan y un interruptor para apagarlas. Cada mail trae "Dejar de recibir alertas por mail", que lleva a la misma página de baja del informe.
- **Si una fuente no responde,** la alerta queda como estaba: una caída no cuenta como "dejó de cumplirse" y no dispara un mail repetido. Si el mail falla, se reintenta a los 10 minutos.
- **Sin duplicados:** antes de mandar, cada alerta se marca en la base (tabla `alertas_envios`). Si Vercel llama dos veces a la vez, solo una manda el mail.
- **Tests:** 15 nuevos en `tests/alertas-mail.test.ts`. La prueba de punta a punta de crear una alerta sin sesión sigue pasando.

**Antes de publicar:** aplicar la migración `0005_alertas.sql` a la base. Si no, a los que tienen sesión /alertas les muestra "No pudimos traer tus alertas". También tienen que estar `RESEND_API_KEY` y `CRON_SECRET`, las mismas del informe.

### Decisiones para revisar
- **Cada 10 minutos, también de noche** (el blue y USDT se mueven fuera del horario de la bolsa). Revisar más seguido sube el consumo de Vercel.
- **Un mail cada 12 horas por alerta, como mucho.**
- **Si la alerta ya se cumple cuando la creás,** llega el mail en la revisión siguiente.
- **Hasta 20 alertas activas con Pro.**

## El informe semanal Pro: domingos a las 10, por mail y en PDF (rama `informe-semanal`, 16/12/2026)

> Pedido: "Los reportes semanales van a ser los domingos a las 10 de la mañana. Que sea siempre en este momento".

**Qué llega:** un mail con los números de la semana, tres noticias y lo que viene, y adjunto un PDF de cuatro páginas con el diseño aprobado:
1. Las cifras (dólares, riesgo país, Merval, mejor tasa, inflación) y los gráficos de las últimas cuatro semanas.
2. Las noticias de la semana, resumidas, con los links a los medios que las publicaron.
3. ¿Dónde rindió más la plata?, y qué ganás con $ 1.000.000 a 30 días.
4. La cartera de cada usuario, activo por activo y contra el MEP, el plazo fijo y la inflación. Después, la agenda de la semana que viene.

Sin aviso legal ni lista de fuentes en el PDF ni en el mail, como pidieron. Las fuentes del informe quedan en /metodologia, en la sección "Informe semanal Pro".

**Cómo se arma** (Vercel Schedules en `vercel.json`, hora de Buenos Aires):

| Cuándo | Qué hace |
|---|---|
| Cada 2 horas | Guarda las noticias de los medios (tabla `noticias_guardadas`, 45 días) para tener la semana entera |
| Domingo 9:00 | Junta los números y las noticias, y Claude escribe los textos (tabla `informes`) |
| Domingo 10:00 | Arma un PDF por usuario Pro, con su cartera, y lo manda por mail con Resend. Llega entre las 10:00 y las 10:01 |
| Domingo 10:30 | Reintenta solo los envíos que fallaron |

- **Claude (Opus 5.5)** escribe el título, la bajada, el destacado y el resumen de cada noticia, solo con los números que le pasamos. Una revisión automática descarta cualquier número que no esté en los datos y cualquier frase que suene a recomendación ("comprá", "te conviene"…). Si algo no pasa dos veces, va el texto automático con las mismas cifras. Si Claude no responde o la clave no está cargada, el informe sale igual con ese texto.
- **Costo estimado:** una llamada por semana, menos de US$ 0,50 (se anota el consumo en el registro de Vercel).
- **Sin duplicados:** cada envío queda anotado en `informe_envios`, y Resend descarta un mismo envío repetido. Si el aviso de las 10 llegara dos veces, nadie recibe dos mails.
- **Dejar de recibirlo:** cada mail trae un link a `/mail/baja` (y el botón "Desuscribirse" de Gmail). Se guarda en `avisos_mail`, que también va a servir para las alertas.
- **Las rutas** `/api/informe/*` solo responden a Vercel, con `CRON_SECRET`. Con `/api/informe/vista?formato=pdf|mail|html|json` se ve el informe de la semana sin mandar nada. Con `/api/informe/enviar?prueba=<mail>` se manda uno de prueba.
- **Probado el 16/12 con datos reales:** 467 noticias de 6 medios, las cifras, la agenda, el PDF y el mail. En la prueba, las variaciones tomaban el domingo como cierre anterior, porque ArgentinaDatos repite el último valor los fines de semana y feriados. Ahora solo cuentan los días hábiles.
- **Tests:** 31 nuevos en `tests/informe.test.ts`, con las cuentas del ejemplo aprobado.

**Falta para el primer envío (domingo 20/12):** cargar en Vercel `ANTHROPIC_API_KEY`, `RESEND_API_KEY` y `CRON_SECRET`, y verificar donderinde.com.ar en Resend. Mientras falte la clave de Resend no se manda nada.

### Decisiones para revisar
- **El reintento de las 10:30** es solo para los envíos que fallaron a las 10. Sin él, a quien le falle no le llega nada esa semana.
- **Vercel llama a las rutas con `CRON_SECRET`,** en vez de una función privada. Vercel todavía no documenta cómo apuntar una función privada a una ruta de Next.js.
- **Un PDF por usuario,** armado a las 10 con su cartera. Cada uno tarda alrededor de 1 segundo (medido en la compu): alcanza para unos 500 usuarios Pro por corrida, que dura hasta 13 minutos. Con más, hay que repartirlo en tandas.
- **Remitente:** `Rinde <info@donderinde.com.ar>`, y las respuestas van a info@.
- **Sin Claude,** el título son las cifras ("MEP +0,4 %, blue +2,1 % y Merval +4,3 %") y las noticias van con su título original.

## El valor final oficial de cada LECAP (rama `fichas-lecaps`, 17/12/2026)

> Empezó como "cada LECAP con su propia historia" para Google. El 19/12, Benja pidió sacar de las fichas las secciones nuevas y dejarlas como en el sitio publicado: queda el valor final oficial.

- **Datos oficiales de las diez letras vigentes** (`data/ar/licitaciones.ts`): fecha de emisión, tasa que capitalizan, precio de corte y monto de cada licitación, leídos de los comunicados de la Secretaría de Finanzas.
- **El valor final ya no es estimado.** Sale de la tasa de emisión con la base 30/360 que fija el Tesoro. Contra el que teníamos cambia menos de 0,002 %. Con él, la TIREA de siete reaperturas da la misma que publicó el Ministerio, al centésimo (`tests/letras.test.ts`).
- **Arreglado: la S16A7 y la S31G7** (emitidas el 15/12) daban «No pudimos traer los datos» y no estaban en /pesos/lecaps. ArgentinaDatos todavía no las publicaba y nosotros no las teníamos cargadas.
- **Las fichas quedan como en el sitio publicado** (pedido de Benja, 19/12/2026): sin «Cómo cambió su tasa», «Cómo salió al mercado» ni las preguntas de cada letra. Siguen «Qué es una LECAP» y las noticias de siempre.
- **La descripción para Google** lleva el vencimiento y lo que paga cada letra.

### Decisiones para revisar

- **Cargar cada licitación a mano,** dos veces por mes: una letra en `data/ar/lecaps.ts` y `data/ar/licitaciones.ts`, leída de los comunicados. Si no se carga, la letra aparece recién cuando ArgentinaDatos la publica, con el valor final estimado.

## El cierre anterior de las fichas, siempre de acuerdo con la variación (rama `cierre-anterior`, 16/12/2026)

> La ficha de NVDA mostraba "$ 8.820, +0,51 % hoy" y al lado "cierre anterior $ 9.145". El cierre real era $ 8.775.

- **Por qué pasaba:** el cierre anterior salía del historial, que guardamos hasta 24 horas. Si la copia era de antes de la última rueda, mostraba el cierre de dos ruedas atrás. La pausa del sitio lo agrandó, pero podía pasar cualquier día, en cualquier acción o CEDEAR.
- **Y aun con el historial al día no siempre coincidía:** data912 guarda el último precio operado, no el cierre oficial de BYMA. El 16/12, KO bajaba 0,61 % con un "cierre anterior" ($ 32.500) más bajo que su precio ($ 32.520).
- **Ahora:** sale del precio y de la variación del día (`cierreAnterior` en `src/lib/calculos/activo.ts`). data912 corta la variación en dos decimales; de los cierres posibles dentro de ese margen (0,01 %), va el más redondo. Si falta la variación, sigue saliendo del historial.
- **Comprobado el 16/12 contra Yahoo:** en 48 de los 49 CEDEARs y acciones más operados con datos, da el mismo cierre. El otro es TXAR: Yahoo dice $ 720,5 y la variación de data912 se mide contra unos $ 683, que parece un cierre ajustado por dividendo (sin confirmar).
- **Sin cambios:** el gráfico y los rendimientos siguen usando el historial. Durante unas horas les puede faltar el punto de ayer; acortar la copia subiría el consumo de Vercel.

## Las fichas bajan hasta cuatro veces menos datos (rama `fichas-livianas`, 15/12/2026)

La ficha de CEPU mandaba 25 años de precios, en pesos y en dólares, aunque el gráfico abre en «1A». Ahora manda el último año y un poco más (400 días); los años anteriores se piden recién cuando alguien toca **5A** o **Máx**.

| Ficha | Antes | Ahora |
|---|---|---|
| COME | 228 KB | 54 KB |
| CEPU | 219 KB | 55 KB |
| AAPL | 183 KB | 48 KB |
| BTC | 172 KB | 61 KB |
| GGAL | 93 KB | 51 KB |
| AL30 | 60 KB | 37 KB |

(Comprimido, que es lo que viaja. La historia que se pide después pesa hasta unos 50 KB por moneda y se guarda una hora.)

- **Los números no cambian.** Comparamos más de 180.000 precios de 35 fichas (los 11 bonos incluidos) contra el sitio publicado y no hubo ninguno distinto. Los rendimientos, la máxima caída y el rango de 52 semanas se siguen calculando con la historia completa, en el servidor.
- **Mientras llegan los años anteriores** queda el período de antes con el aviso «Trayendo los años anteriores…»: nunca se ve un «en 5 años» calculado con un año. Si no llegan, vuelve al período de antes y avisa.
- Vale para acciones, CEDEARs, bonos y cripto. El código: `src/lib/calculos/historia.ts` (qué se manda y cómo se une), `GraficoFicha` y `/api/historia`.

## Los avisos de Mercado Pago ya no se pierden por la firma (rama `pro-webhook`, 16/12/2026)

> En la prueba en vivo (crear y cancelar una suscripción), Mercado Pago mandó dos avisos al sitio y el sitio los rechazó: la firma no coincidía con `MERCADOPAGO_WEBHOOK_SECRET`.

- **Prueba en vivo completa, después de `pro-reintentos`:** crear la suscripción, que quede anotada como pendiente y cancelarla en Mercado Pago. Todo con 200.
- **Si la firma no coincide, el aviso se procesa igual.** Es seguro porque el sitio nunca se fía del aviso: con nuestro token le vuelve a preguntar a Mercado Pago cómo está la suscripción. Un aviso falso, a lo sumo, hace que leamos de nuevo lo que dice Mercado Pago.
- **Queda anotado en el registro de Vercel qué no coincidió:** si vino firma, si traía `ts` y `x-request-id`, y si habría coincidido con otra variante. Nunca se anota la clave. Con el próximo aviso real vemos la causa: o la clave cargada no es la de esa configuración de webhooks, o es una particularidad de Mercado Pago.

### Decisiones para revisar
- **Aceptar avisos con la firma que no coincide,** mientras encontramos la causa. Cuando la firma coincida, se puede volver a rechazar los que no coinciden.

## Rinde Pro reintenta si Mercado Pago pide esperar (rama `pro-reintentos`, 16/12/2026)

> En la prueba en vivo, Mercado Pago rechazó una cancelación con "demasiados pedidos seguidos" (429): le habíamos hecho cuatro pedidos en dos segundos.

- **Si Mercado Pago responde 429,** el sitio espera (0,7 s, después 1,6 s y 3 s) y reintenta.
- **Si responde con un error suyo (5xx),** reintenta solo lo que se puede repetir: consultar y cancelar. Crear una suscripción no se repite, para no crear dos.
- **Verificado en vivo** antes del arreglo: al crear la suscripción, queda anotada como pendiente (el arreglo de `pro-confirmar` funciona).
- **Quedaron dos suscripciones de prueba pendientes** en la cuenta de Rinde, de las verificaciones (sin pagar, con mails inventados). No cobran nada. Si aparecen en el panel de Mercado Pago, se pueden cancelar.

## Rinde Pro confirma el pago por el número de suscripción (rama `pro-confirmar`, 16/12/2026)

> Revisando la web publicada encontramos que el buscador de Mercado Pago tarda en mostrar una suscripción recién creada. Al volver de pagar, el cartel podía decir "todavía no nos confirmó el pago" hasta que llegara el webhook.

- **La suscripción se anota apenas se crea,** como pendiente, con su número. Así se puede consultar y cancelar desde el primer momento.
- **Al volver de Mercado Pago** se consulta directo por su número: el que tenemos anotado y el que Mercado Pago manda en la vuelta (`preapproval_id`). Solo cuenta si la suscripción es de ese usuario: un número ajeno en la URL no da Pro.
- **Pagar otra vez después de una suscripción vieja ya vencida** anota la nueva. Antes se ignoraba hasta que llegaba el pago.
- **Credenciales en producción verificadas el 16/12/2026:** son de la cuenta de Rinde (Mercado Pago aceptó crear una suscripción con un mail cualquiera; con las de prueba lo rechaza), el token responde y el webhook verifica la firma.
- **Sin los carteles "Muy pronto":** el informe semanal en PDF y las alertas por mail figuran en el plan Pro como el resto de los beneficios (pedido de los fundadores, 16/12/2026). Todavía no están hechos: hay que tenerlos listos pronto, porque ya se cobran como incluidos.
- **Queda una suscripción pendiente de prueba** ("Rinde Pro (mensual)", sin pagar) en la cuenta de Rinde, de esa verificación. No cobra nada.

## El cartel de Rinde Pro, listo para producción (rama `pro-listo`, 16/12/2026)

> Lo que faltaba para encender Pro en donderinde.com.ar.

- **Las dos opciones de entrada.** El cartel muestra "Pagar $ 5.000 con Mercado Pago" y "Tengo un código promocional" aunque la persona no haya entrado. El mail se pide recién al tocar una de las dos, y al entrar sigue por donde iba (si eligió el código, el campo ya aparece abierto).
- **El cartel siempre abre.** Si se tocaba "Pro" apenas cargaba la página, el botón respondía antes que el cartel y el toque se perdía. Ahora el pedido queda anotado y el cartel se abre apenas está listo: 8 de 8 abriendo al instante.
- **En el celular** se cierra el menú "Más" al abrir el cartel, así no quedan dos ventanas una arriba de la otra.
- **Funciona aunque no llegue el aviso de Mercado Pago (webhook).** Si la suscripción de Mercado Pago venció en la base, está por vencer o quedó pendiente, el cartel y el chequeo diario le preguntan directamente a Mercado Pago. Así un cobro nuevo o una baja se ven igual.
- **Precio: $ 5.000 por mes.**
- **En producción, con la cuenta de Mercado Pago de Rinde.** En Vercel → Production están `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY`, `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_WEBHOOK_SECRET` de la aplicación de Rinde: cobra de verdad. El webhook está configurado en esa aplicación (`https://www.donderinde.com.ar/api/pro/webhook`). Preview y Development siguen con las credenciales de prueba.
- **Desde que se publica, el modo Pro es pago para todos.** A quien lo tenía guardado, el sitio lo vuelve a Simple.

## El cartel de Rinde Pro: pago con Mercado Pago y códigos promocionales (rama `rinde-pro`, 15/12/2026)

> Tocar "Pro" (arriba, en el menú del celular o en la paleta ⌘K) sin tener Pro abre un cartel con lo que incluye, el pago mensual con Mercado Pago y un lugar para canjear un código. **Hoy solo se enciende en las vistas previas y en la compu:** en producción el modo Pro sigue abierto para todos hasta que carguemos las credenciales reales de Mercado Pago.

- **El cartel:** precio por mes, cuatro beneficios (modo Pro; informe semanal en PDF y alertas por mail, marcados "Muy pronto"; sin publicidad). Pro queda en la cuenta, así que primero pide entrar con el mail (el mismo ingreso con código de Mi cartera). Con sesión: el mail de la cuenta de Mercado Pago (viene completado con el de Rinde) y "Pagar $ 3.990 con Mercado Pago", que lleva al checkout de Mercado Pago. Abajo, "¿Tenés un código?".
- **Con Pro:** el cartel dice hasta cuándo (o "sin vencimiento", si fue un código para siempre), cuándo es el próximo cobro y tiene "Pasar a modo Pro". Desde ahí, el botón Simple/Pro cambia directo, sin cartel. Si se termina el Pro, el sitio vuelve solo a Simple.
- **Baja:** "Cancelar la suscripción" en el mismo cartel (cancela en Mercado Pago en el momento). Se conservan los días pagados. También se puede cancelar desde Mercado Pago. Está en /legal, en la nueva sección "Rinde Pro" (solo aparece con el plan encendido).
- **Mercado Pago:** es una suscripción mensual "sin plan" (API de preapproval). Cada suscripción lleva el ID del usuario de Rinde, así se sabe de quién es cada pago. Al volver de pagar (`/?pro=listo`) el sitio le pregunta a Mercado Pago y activa Pro. Los cobros de cada mes y las bajas llegan por webhook (`/api/pro/webhook`). Cada aviso se vuelve a consultar a Mercado Pago con nuestro token, así que un aviso falso no da Pro. Con `MERCADOPAGO_WEBHOOK_SECRET`, además se verifica la firma. Se dan 3 días de gracia después de la fecha de cobro.
- **Códigos promocionales:** `pnpm pro:codigo --dias 90 --nota "Para Juan"` crea un código `RINDE-XXXX-XXXX` de un solo uso. Variantes: `--sin-vencimiento` (Pro para siempre), `--usos 50` (un código para 50 cuentas), `--cantidad 5` (cinco códigos distintos), `--listar` (los códigos y sus usos), `--desactivar RINDE-…`. El canje suma los días a los que la persona ya tenía. No se puede usar dos veces en la misma cuenta, ni pasar de los usos, ni pisar una suscripción paga activa. Los códigos usan letras y números que no se confunden al dictarlos.
- **En la base:** `supabase/migrations/0003_pro.sql`, ya aplicada. Tablas `suscripciones` (cada uno lee solo la suya y nadie la escribe desde el navegador), `codigos_promo` y `canjes` (sin acceso para los usuarios), y la función `canjear_codigo`. Si alguien borra su cuenta, se borra su suscripción.
- **Probado:**
  - 15 tests nuevos de la lógica (estados de Mercado Pago, que una suscripción vieja no pise un Pro vigente, códigos, firma del webhook);
  - con usuarios de prueba temporales contra la base, 14 casos de canje y permisos;
  - las rutas en la compu: sin sesión, token falso, mail que Mercado Pago no acepta, webhook con un ID inexistente;
  - en el navegador, a 1440 oscuro y 375 claro: sin sesión, con sesión, código inválido, código válido, "Pasar a modo Pro" y recarga.

  Lo que falta probar es el pago completo, porque necesita una vista previa y el comprador de prueba (ver abajo).

### Para probar el pago (lo hace un humano)
1. Abrir la vista previa de Vercel de esta rama, tocar "Pro", entrar con un mail y poner el **mail del comprador de prueba** de Mercado Pago (Mercado Pago rechaza cualquier otro con las credenciales de prueba; lo probamos).
2. Pagar con una tarjeta de prueba de Mercado Pago, logueado con el comprador de prueba. Al volver, el cartel tiene que decir "Tenés Rinde Pro".
3. **Webhook:** cargar `https://www.donderinde.com.ar/api/pro/webhook` en Mercado Pago → Webhooks, con los eventos "Planes y suscripciones". Las vistas previas tienen protección de Vercel y Mercado Pago no puede avisarles: ahí el alta funciona igual (se confirma al volver), pero los cobros de los meses siguientes y las bajas hechas desde Mercado Pago solo se registran en producción.

### Para encenderlo en producción
Cargar en Vercel (Production) las credenciales **reales** de Mercado Pago (`MERCADOPAGO_ACCESS_TOKEN`, `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY` y, si se quiere, `MERCADOPAGO_WEBHOOK_SECRET`) y volver a publicar.

### Decisiones para revisar
- **El modo Pro (TEM, TIR, duration) pasa a ser pago.** Hasta ahora era gratis; `PRODUCTO.md` pensaba el Pro pago como alertas ilimitadas, varias carteras y exportes. Lo hicimos así porque lo pidieron ustedes, pero hay que confirmarlo (y actualizar `PRODUCTO.md`).
- **Precio: $ 5.000 por mes** (lo definieron los fundadores el 16/12/2026; antes era un provisorio de $ 3.990). Vive en `src/config/pro.ts`.
- **El cobro es solo mensual.** No hay plan anual ni prueba gratis; se pueden sumar después.
- **El bloqueo del modo Pro es de pantalla.** Los datos son públicos y alguien que sabe puede forzar el modo Pro desde el navegador. Para un plan barato nos pareció suficiente. Lo que de verdad valga plata (el informe, las alertas por mail) se va a mandar desde el servidor, que sí verifica.
- **"Sin publicidad" se promete a futuro** ("si algún día sumamos anuncios, vos no los vas a ver"), porque hoy no hay anuncios.
- **Pro está atado a la cuenta.** Para pagar o canjear hay que entrar con el mail.
- **El mail de Mercado Pago puede ser distinto del de Rinde.** Mercado Pago exige que sea el de la cuenta que paga, así que lo pedimos aparte (viene completado).
- **Botón de baja (Res. 316/2018).** Hoy la baja está en el cartel Pro y en /legal. Si un abogado pide un link "Botón de baja" visible en la home, es un cambio chico.

## "Borrar mi cuenta" en Mi cartera (rama `borrar-cuenta`, 15/12/2026)

> La Ley 25.326 da derecho a pedir que se borren los datos. Desde que hay cuentas guardamos mails y carteras: ahora cada uno lo borra solo, en el momento.

- **En Mi cartera,** al lado de "Cerrar sesión": "Borrar mi cuenta". Abre una confirmación que dice qué se borra (el mail y la cartera guardada: activos, movimientos y ajustes), que no se puede deshacer y que conviene exportar antes. Aclara que metas, alertas y seguidos no se tocan porque viven en el navegador. El botón de borrar es rojo con borde; Cancelar tiene el foco.
- **En la base:** la función `borrar_mi_cuenta()` (`supabase/migrations/0002_borrar_cuenta.sql`, ya aplicada con `pnpm db:migrar`). Borra solo al usuario de la sesión: no recibe ningún parámetro. Su cartera se borra sola porque las tablas tienen `on delete cascade`. Sin sesión, se rechaza.
- **Política de privacidad (/legal):** dice que cada uno puede borrar su cuenta desde Mi cartera, y el mail para pedir el resto.
- **Probado con usuarios de prueba temporales** (borrados al terminar): sin sesión la función se rechaza; con sesión borra al usuario y su cartera y no toca la de otro usuario. En el navegador, a 1440 oscuro y 375 claro: la confirmación, el borrado y la sesión cerrada.

## Las fichas de los CEDEARs, con el ratio oficial y lo que la gente pregunta (rama `cedears-ratio-google`, 15/12/2026)

Buscando por qué la ficha de NVDA sale en la página 6 de Google encontramos dos números mal, y cosas que las páginas de arriba tienen y la nuestra no.

- **El ratio estaba mal.** Decía que 23 CEDEARs de NVDA son una acción, y son 24. Lo estimábamos dividiendo el precio en EE.UU. por el del CEDEAR en dólares, que está en dólar MEP: la brecha con el CCL lo corría un 6 % (Apple 19 en vez de 20, Mercado Libre 113 en vez de 120). Ahora sale del **listado oficial de BYMA** (30/11/2026, 455 CEDEARs, en `data/ar/ratios-cedears.ts`).
- **Se controla solo.** La ficha muestra el ratio si coincide con los precios de hoy. De 309 que se pueden comparar, coinciden 307. En los otros dos (HWM y TEN) no mostramos ninguno.
- **El rango de 52 semanas no contaba el precio de hoy**: NVDA estaba en $ 8.810 y decía que el mínimo era $ 9.105. Corregido en acciones, CEDEARs, bonos y cripto.
- **«Cómo funciona el CEDEAR de…»**: cuántos son una acción, qué mueve el precio, cómo se compra y si paga dividendos (el último que informó en sus balances, también por CEDEAR). Va con los números del día; si falta un dato, esa pregunta no aparece.
- **Datos para Google** (no se ven): el nombre del sitio, que hoy figura como «donderinde.com.ar», y en qué sección está cada ficha.

**Para mantener:** BYMA actualiza el listado cuando suma CEDEARs o cambia un ratio. Está en [su página de CEDEARs](https://www.byma.com.ar/productos/productos-financieros/cedears), abajo de todo.

## Las fichas, más fáciles de encontrar en Google (rama `fichas-en-google`, 15/12/2026)

Benja quiere que alguien busque un ticker y entre a la web. Punto de partida, del informe de Search Console al 10/12: 225 páginas indexadas y 949 apariciones por día. Sirve para comparar en unas semanas.

- **Títulos y descripciones** con lo que la gente escribe al buscar (`src/lib/activos/titulos.ts`). Antes: «Nvidia (NVDA): precio, gráfico y noticias». Ahora: «CEDEAR NVDA (Nvidia) hoy: cotización en pesos y dólares». También acciones, bonos y LECAPs. No llevan el precio: Google los guarda por días y mostraría uno viejo.
- **El ticker en el título grande** de la ficha, más suave que el nombre («Nvidia NVDA»). Si el nombre ya es el ticker (AMD, BYMA) no se repite.
- **Las tablas de CEDEARs y Acciones vienen en la página.** Antes se armaban recién en el navegador y Google recibía la página sin ellas: `/mercados/acciones` pasó de 0 a 22 links a fichas, y `/mercados` de 3 a 40. La búsqueda por dirección (`?q=`) sigue igual.

### Decisiones para revisar

- El texto de los títulos. Cuando tengamos el informe «Rendimiento» (qué busca la gente y en qué puesto salimos) se ajusta con datos.
- En la página vienen los 40 CEDEARs más operados y el panel líder. El resto aparece al tocar «Ver los…» o «Panel general», y Google los conoce por el mapa del sitio.

## Inversores vuelve a ser una solapa de Mercados (rama `mercados-solapa-inversores`, 13/12/2026)

> Benja, después de ver la versión de 5 solapas: "Armá una nueva solapa de inversores y ahí agregá los más grandes y los que invierten en Argentina".

- **Las solapas de Mercados quedan 6:** CEDEARs, Acciones, Bonos, Cripto, Opciones e Inversores. Comparar sigue como botón arriba y Brokers, al pie de cada solapa.
- **Se sacan los bloques de inversores del pie de CEDEARs y de Acciones:** ahora están en su solapa. También se borra `src/components/modules/inversores/destacados.tsx`, y la página de Inversores vuelve a ser la de antes, sin título propio, porque ahora la solapa marcada dice dónde estás.
- **Nuevo orden en Inversores:** arriba "Los grandes del mundo", ordenados por el tamaño de su cartera (con una bajada nueva que lo dice), y abajo "Con foco en Argentina". Antes era al revés. Benja los pidió en este orden, y así lo primero que se ve son los nombres que todos conocen (Buffett, Gates, Dalio).
- Revisado en capturas a 1440 (oscuro) y 375 (claro).

## Las LECAPs vencidas tienen su página (rama `lecaps-vencidas`, 15/12/2026)

Mirando el informe de indexación de Google encontramos que la página de una LECAP vencida (por ejemplo /activo/S30N6) decía «No pudimos traer los datos de este activo», y Google la recibía como una página válida.

- **Ahora** dice cuándo venció, muestra las letras vigentes con su tasa y su vencimiento, y explica qué pasó con la plata si la tenías.
- **Google no la guarda** (`noindex`). El mapa del sitio ya las dejaba afuera; usan el mismo corte: desde el día del vencimiento.
- **La fecha** sale de nuestra tabla (`data/ar/lecaps.ts`) o, si la letra no está ahí, de su código (S30N6 = 30 de noviembre de 2026): las fuentes de precios borran las letras cuando vencen. En ese caso decimos «Por su código, venció el…» y no mostramos cuánto pagó, porque no lo sabemos.
- Un código con una fecha imposible (S99X7) ahora da «Página no encontrada».
- La lógica está en `src/lib/letras-vencidas.ts`, con tests.

### Decisiones para revisar

- Al final de la vida de cada letra conviene que esté en `data/ar/lecaps.ts`, así su página dice cuánto pagó. (S16F7, S16L7, S16A7 y S31G7 se sumaron el 17/12/2026.)

## Las fichas de los bonos muestran el precio de hoy (rama `precio-bonos-hoy`, 15/12/2026)

En la ficha de AL30 el precio grande era el del cierre anterior (US$ 50,35) al lado de «+0,33 % hoy», y el de hoy (US$ 50,52) aparecía recién debajo del gráfico. La historia de precios de data912 llega hasta la rueda anterior: la ficha de las acciones le suma el precio en vivo y la de los bonos no lo hacía.

- **Ahora el gráfico termina en el precio en vivo**, en dólares y en pesos, en los 11 bonos. También lo usan la tabla de rendimiento y la máxima caída.
- **El precio entra con el día de su rueda** (`conPrecioActual` en `src/lib/calculos/activo.ts`): un fin de semana o un feriado es el cierre del último día hábil, y si la historia ya lo tiene no se repite.
- El gráfico de velas sigue hasta la rueda anterior, como en las acciones: la de hoy todavía no tiene máximo ni mínimo.

## Mi cartera muestra cada compra de Balanz, no solo el promedio (rama `cartera-todas-las-compras`, 14/12/2026)

Benja vio que en Mi cartera, Nvidia tenía un solo movimiento: una compra al precio promedio. Pasa porque el Excel «Mis Instrumentos» (la tenencia) de Balanz no trae cada compra: trae cuántos tenés, el precio promedio y los días promedio de tenencia. Con eso armábamos una sola compra, y del Excel «Movimientos» descartábamos todo lo anterior a la tenencia para no contarlo dos veces.

- **Ahora**, si con la tenencia (la que subís o la que ya tenías guardada) viene el Excel «Movimientos» y en él están **todas** las compras y ventas de un activo, ese activo se carga con cada una. La regla: hasta el día de la tenencia, las compras menos las ventas tienen que dar justo los nominales, en la misma moneda y sin vender nunca más de lo comprado. Si falta alguna (el archivo arranca después de la primera compra, hubo una compra en dólares o un split), queda el promedio, como antes.
- Si la tenencia ya estaba guardada, la vista previa lo avisa («En el archivo están todas las compras y ventas de NVDA…») y, al sumar, la compra al promedio se borra. Si destildás alguna de las compras que la reemplazan, no se borra nada.
- En el detalle de un activo, la compra que sale de la tenencia ahora dice «Compra al precio promedio», con una línea que explica de dónde sale y cómo ver cada compra. Y dice «1 movimiento», no «1 movimientos».
- El monto de cada movimiento ya no se parte en dos líneas en el celular.
- Tests nuevos con archivos inventados: activo completo, falta una compra, venta de más, compra en dólares, boleto repetido entre archivos, y el reemplazo de una tenencia guardada.

### Decisiones para revisar

- Solo vale para Balanz (el único broker que leemos con su propio formato).
- Si en el archivo no están todas las compras de un activo, no mezclamos: queda una sola compra al promedio.

## Un fondo que sale de Inversores ya no da 404 (rama `inversores-que-salen`, 15/12/2026)

La lista de fondos con foco en Argentina se arma sola con los informes a la SEC. El 15/12 salieron Gemsstock y Route One y entró SPX: las páginas de los dos que salieron pasaron a dar 404, y un test empezó a fallar porque quedó el logo de Gemsstock.

- **La página de un fondo que ya no está** (`/mercados/inversores/…`) lleva a Inversores. Es una redirección temporal, porque un fondo puede volver a entrar (a Gemsstock ya le pasó en noviembre).
- **El test de logos** ya no pide que el fondo esté hoy en la lista. Sí revisa que el logo lleve el nombre del fondo y que exista el archivo. Las fotos siguen igual: son de los inversores fijos.

### Decisiones para revisar

- Cualquier dirección de `/mercados/inversores/` que no exista lleva a Inversores, también una mal escrita.

## Pellegrini con el logo del Banco Nación (rama `logo-pellegrini`, 14/12/2026)

> Benja: "¿No tiene ícono?". En Pesos → Fondos, Pellegrini Liquidez Pesos (hoy el que más rindió) salía con las iniciales "PE".

- Pellegrini S.A. es la gestora de fondos del Banco Nación. En `FAMILIAS` (`src/lib/data/servicios/pesos.ts`) ahora lleva el logo del Banco Nación, igual que los fondos de Galicia, Santander o ICBC llevan el de su banco. No hizo falta bajar ningún logo nuevo.
- El ranking de "¿Dónde rinde más?" agrupa por tipo y banco, así que el fondo y el plazo fijo del Nación no se pisan.
- Test: el caso de Pellegrini se suma al de `tests/validacion.test.ts`.
- De los 18 fondos de hoy, solo Ciclo Nova Ahorro sigue con las iniciales (ver 03/12).

## Cada página le dice a Google cuál es su dirección (rama `google-una-direccion`, 15/12/2026)

Revisamos el sitio como lo recorre Google: las 197 páginas del mapa abren bien y ningún link interno da error. Encontramos tres cosas para corregir:

- **129 direcciones repetidas.** El botón «Comparar» de cada ficha lleva a `/mercados/comparar?t=AAPL`, `?t=MSFT` y así: para Google eran 129 páginas con el mismo título y ninguna decía cuál es la original. Ahora todas las páginas declaran su dirección sin los parámetros (`alternates.canonical` en `src/app/layout.tsx`); antes solo lo hacían las fichas de los activos. Compartir una comparación funciona igual.
- **Noticias no tenía ningún link desde las páginas que abrimos**: solo se llegaba con el buscador. Se sumó al pie, en «Mercado».
- **Dos descripciones para Google**: Legal usaba la del Inicio y la de Caución decía apenas «Tasas de caución colocadora en pesos por plazo».

**Para revisar:** el link a Noticias en el pie. Sigue sin haber noticias en el Inicio, como decidieron.

---

## Menos consumo de CPU en Vercel (rama `menos-consumo`, 13/12/2026)

> Vercel avisó que el equipo gratis usó el 90 % de las 4 horas de CPU del mes (Fluid Active CPU). Rinde es el 99,5 % (3 h 45 min); Progrun, 1 minuto. Si llega al 100 %, Vercel pausa el sitio hasta el mes siguiente.

- **Lo ya traído queda en memoria** (`recordar` en `src/lib/data/http.ts`). Cada vez que una página se volvía a armar, cada dato se descargaba de la caché de Next, se convertía y se validaba con Zod otra vez (los paneles de data912 tienen miles de filas). Ahora lo ya validado queda en la memoria del servidor por el mismo tiempo que la caché de Next: los datos no quedan más viejos que antes. Pedidos simultáneos de lo mismo comparten una sola descarga; un error no se guarda; hay un tope de 400 entradas. Lo mismo con las noticias (RSS de los medios y Google Noticias), que se guardan ya convertidas.
- **En desarrollo, lo guardado queda congelado:** si algún código lo modificara (lo compartiría con otros pedidos), falla enseguida. Se recorrió el sitio entero dos veces (198 páginas del mapa del sitio y las rutas de la API) sin errores.
- **Las páginas con precios se rearman cada 30 segundos, no cada 15** (`revalidate = 30` en Dólar, Mercados, fichas, LECAPs y Opciones): data912 renueva los precios de BYMA cada 30 segundos, así que cada 15 se armaba dos veces lo mismo.
- **La actualización en vivo del navegador** (`RefrescoEnVivo` y la barra de arriba): cada 30 segundos con el mercado abierto y **cada 5 minutos con el mercado cerrado** (noches, fines de semana y feriados), cuando los precios de BYMA no cambian. Cripto sigue cada 30 segundos siempre; el dólar, cada minuto fuera de horario (el cripto y el blue se mueven igual). Antes pedía la página cada 15 segundos a cualquier hora.
- /metodologia dice los tiempos nuevos.
- Tests: `tests/memoria-fuentes.test.ts` (la memoria y el horario de la actualización en vivo).

**Para revisar**
- Los precios se actualizan cada 30 segundos en vez de 15 (la Lista, punto 20, decía 15). Con data912 renovando cada 30 no se pierde nada, pero el destello verde o rojo aparece la mitad de veces.
- **Igual conviene pasar a Vercel Pro:** el sitio ya está cerca del tope de este mes y el consumo crece con las visitas. En Pro, si se pasa, se cobra la diferencia en vez de pausar el sitio.

## El historial de tasas ya no pierde días y suma a Mercado Pago (rama `guardado-tasas`, 17/12/2026)

> Faltaban el 1 y el 14 de diciembre, y la tasa de Mercado Pago no se guardaba.

- **Por qué se perdían:** GitHub no cumple los horarios. El guardado diario de las 17:41 corría entre 1 y 18 horas tarde, y si llegaba pasadas las 11 del día siguiente, la rueda quedaba sin foto. El que pedíamos "cada hora" corría entre una y tres veces por día.
- **Un solo trabajo con más horarios:** `tasas-diarias.yml` guarda tasas, caución y opciones cada vez que corre. Está pedido cada hora y, además, en cinco horarios después del cierre. Reemplaza a `caucion-diaria.yml`.
- **Cada corrida completa la foto, parte por parte.** Si una fuente falla, no borra lo que ya estaba. Antes, una segunda corrida con una falla lo habría borrado.
- **Si una fuente tarda, se prueba hasta tres veces.** El 17/12 BYMA tardó más de 20 segundos y esa corrida se perdió entera.
- **Se suman 19 fondos money market** (Mercado Fondo, Ualintec, Cocos, Balanz y otros), con la misma tasa que muestra la web y el valor de la cuotaparte. Arranca en la rueda del 16/12.
- **La caución tiene historial por día:** `data/historico/caucion/AAAA-MM.json`, con la tasa, la última operación y el monto de cada plazo. Rescaté de git cuatro ruedas: 15 y 16 de diciembre completas, 11 y 14 hasta media mañana. Cada una dice hasta qué hora llega.
- **Metodología** decía que buscamos la caución cada hora; ahora dice varias veces por día.
- **Probado** con las fuentes reales en una carpeta aparte: la segunda corrida no cambia nada. Más 15 tests.

### Para revisar
- **El 1 y el 14 de diciembre no se recuperan** en plazo fijo y billeteras: nadie publica esas tasas hacia atrás.
- **GitHub sigue decidiendo cuándo corre.** Esto da muchas más oportunidades, pero no garantiza la hora. Conviene mirar en una semana si falta algún día. Si falta, el paso siguiente es que lo dispare Vercel, que sí es puntual: necesita una clave de GitHub que tiene que crear Nico.
- **Puede haber más publicaciones automáticas por día,** porque cada dato nuevo se sube a `main`.

## La caución se busca cada hora (rama `caucion-cada-hora`, 11/12/2026)

> Después del arreglo del 06/12, la caución tenía que guardarse sola cada día hábil a las 16:17. No se guardó ninguna rueda: `data/historico/caucion/byma.json` seguía vacío el viernes 11/12.

- **Qué pasaba:** GitHub larga los trabajos programados con muchas horas de demora. El de la caución, programado a las 16:17, corrió el 08/12 a las 03:28, el 09/12 a la 01:09, el 10/12 a las 05:21 y el 11/12 a las 06:46: siempre con el mercado cerrado. BYMA no informa cauciones fuera de horario, así que no guardó nada y las ruedas del 09/12 y del 10/12 se perdieron (el 07/12 y el 08/12 fueron feriados). El trabajo de las tasas tiene la misma demora (corre entre las 2 y las 8 de la mañana).
- **Arreglo:** `.github/workflows/caucion-diaria.yml` corre cada hora de lunes a viernes (`17 * * * 1-5`). Aunque GitHub las demore, alguna corrida cae con la rueda abierta (de 11 a 17) y la guarda. Las que caen con el mercado cerrado no cambian nada y no suben commits. Con el mercado abierto, cada corrida que trae datos más nuevos sube "Caución del dd/mm (automático)", así que en un día hábil puede haber varios; queda la última, la más cercana al cierre.
- **La rueda de hoy, guardada a mano:** corrí `node scripts/guardar-caucion.mjs` el viernes 11/12 a las 15:08, con el mercado abierto: 51 cauciones en pesos de la rueda del 11/12, con operaciones. Va en esta rama, así que al mergearla el fin de semana ya muestra la rueda del viernes aunque las corridas de GitHub fallen.
- **Metodología** (sección Caución) dice que la buscamos cada hora de los días hábiles.
- Sin cambios de lógica: el script y sus tests son los mismos (nunca pisa lo guardado con una respuesta vacía, igual o de una rueda más vieja).

## Mercados con 5 solapas (rama `mercados-cinco-solapas`, 11/12/2026)

> Pedido de Benja: "Quedan muchas secciones". La barra de Mercados tenía 8 solapas y mezclaba lo que se compra con las herramientas. En el celular se veían 3 y el resto quedaba escondido a la derecha.

- **Las solapas son solo lo que se compra:** CEDEARs, Acciones, Bonos, Cripto y Opciones. En la compu y la tablet entran enteras. En el celular (375 px) se ven tres y media y el resto se desliza, como en Pesos.
- **Las herramientas van donde se usan:**
  - **Comparar:** botón arriba, junto a Calendario y Siguiendo. Ya estaba también en la ficha de cada activo. Los tres botones comparten estilo (`BOTON_ENCABEZADO`): en la compu y la tablet son píldoras en fila; en el celular, tres mosaicos iguales con el ícono arriba, para que entren en una sola fila.
  - **Brokers:** "Dónde comprar CEDEARs", "Dónde comprar acciones" y "Dónde comprar bonos" al pie de cada solapa. Es el mismo ranking de comisiones que ya estaba en Opciones, LECAPs, Caución y las fichas, con el link a la comparación completa. Cripto no lo lleva: ya tiene sus exchanges.
  - **Inversores:** un bloque al pie de CEDEARs ("Qué tienen los grandes inversores": las 3 carteras más grandes del mundo) y de Acciones ("Los fondos con más acciones argentinas": los 3 primeros). Cada bloque lleva el link a los 24 inversores, la aclaración de que no es una recomendación y los créditos de las fotos que muestra. Las filas y tarjetas son las mismas de la página de Inversores (`src/components/modules/inversores/destacados.tsx`).
- **Las tres páginas siguen en la misma dirección** (`/mercados/comparar`, `/mercados/inversores`, `/mercados/brokers`), así no se pierde lo que Google ya indexó. Ahí ninguna solapa queda marcada (`sinSolapa`, que ahora también cubre las páginas que cuelgan de ellas, como `/mercados/inversores/berkshire`). Cada una tiene un título grande que dice dónde estás: "Comparar activos", "Grandes inversores" y "Cuánto cobra cada broker".
- Revisado en capturas a 1440 (oscuro), 768 (oscuro) y 375 (claro).

### Para revisar
1. **Nico había pedido dejar todas las solapas** (23/11, cuando Benja sacó Comparar). Esta rama vuelve a sacarla, junto con Inversores y Brokers: hay que decidirlo entre los dos.
2. **Qué inversores se ven al pie:** los 3 más grandes del mundo en CEDEARs y los 3 con más acciones argentinas en Acciones. Se podría rotar o elegir otros.

---

## La caución, los fines de semana y feriados con la última rueda de BYMA (rama `caucion-fin-de-semana`, 06/12/2026)

> El domingo 06/12, `/pesos/caucion` (en www.donderinde.com.ar y en local) decía "Datos desactualizados — La última rueda que informa la fuente es del 26 nov 2026", con un solo plazo (18 días).

- **Qué pasaba:** los fines de semana BYMA Data contesta bien (HTTP 200), pero con una lista vacía (probado el domingo 06/12). Quedaba ArgentinaDatos, que tiene la caución trabada en la rueda del 26/11, y la página se marcaba desactualizada. Además la caución salía del comparador y del Simulador todo el fin de semana, aunque el viernes 04/12 hubo rueda. Lo mismo pasa los feriados.
- **Arreglo:** guardamos en el repo la última rueda de BYMA, en `data/historico/caucion/byma.json` (las filas en pesos, tal como las da BYMA). Cuando BYMA no trae nada, la web usa ese archivo y lo lee con la misma función que la respuesta en vivo (`caucionesGuardadas` en `src/lib/data/servicios/pesos.ts`). Entre BYMA en vivo, la rueda guardada y ArgentinaDatos vale la rueda más reciente; a igual rueda, BYMA en vivo.
- **Frescura:** se sigue contando en días hábiles (`caucionMaxHabiles`, 3). La rueda del viernes sigue al día el sábado, el domingo y un lunes feriado. Con más de 3 hábiles de atraso, la página se marca desactualizada como antes.
- **Quién guarda la rueda:** `scripts/guardar-caucion.mjs` (sin dependencias, como los otros), en dos momentos:
  - un trabajo nuevo de GitHub, `.github/workflows/caucion-diaria.yml`, de lunes a viernes a las 16:17 (en la última hora de la rueda). Sube "Caución del dd/mm (automático)" solo si algo cambió;
  - y otra vez con las tasas de la noche (`tasas-diarias.yml`), como segunda oportunidad, en el mismo commit de siempre.
  - Nunca pisa lo guardado con una respuesta vacía, igual o de una rueda más vieja. En la misma rueda, la que ya operó le gana al cierre anterior (el de antes de que abra el mercado), y no al revés.
- **Por qué no alcanzaba con el trabajo de las tasas:** está programado a las 19:00, pero GitHub lo larga con horas de demora: desde noviembre casi siempre terminó pasada la medianoche (el del viernes 04/12 subió el sábado a las 00:28). A esa hora la rueda del viernes puede ya no estar en BYMA. El trabajo nuevo corre en horario de rueda y a un minuto no redondo, que GitHub demora menos.
- **Un detalle de BYMA:** si BYMA cuenta los días desde un sábado y todavía no hay operaciones, el cierre anterior ahora es el del viernes (antes decía jueves).
- **Metodología** (sección Caución) explica qué se muestra los fines de semana y feriados, y que la frescura se cuenta en días hábiles.
- **Tests:** `tests/caucion-guardada.test.ts`: el domingo vale la rueda guardada del viernes (vigente) y no ArgentinaDatos; sin rueda guardada, ArgentinaDatos como antes; 3 hábiles de atraso sí y 4 no; un feriado no cuenta; el martes 08/12 (con el lunes 07 puente) vale la rueda del viernes 04/12; a igual rueda gana BYMA en vivo; el sábado sin operaciones; y qué guarda el script (solo pesos, nunca vacío ni más viejo).
- **Probado en local** el domingo 06/12, con BYMA devolviendo la lista vacía de verdad: con un `byma.json` de prueba (las filas reales del 27/11 corridas una semana, como si fuera la rueda del viernes 04/12), `/pesos/caucion` muestra 4 plazos (3, 7, 31 y 38 días), "Cierre del 4 dic" y ningún aviso de desactualizado; "Caución a 7 días" y "a 31 días" vuelven al comparador (filtro Letras) y la de 31 días al Simulador. Con el archivo vacío vuelve el aviso del 26/11. El script, corrido el domingo, deja el archivo como estaba.
- **Ojo:** el archivo arranca vacío, porque la rueda del viernes 04/12 ya no se puede bajar de BYMA. El lunes 07 (puente) y el martes 08 (feriado) no hay rueda, así que la primera rueda guardada va a ser la del miércoles 09/12, y el primer fin de semana con el arreglo andando, el del 12 y 13/12. Hasta entonces se sigue viendo el aviso del 26/11.

## Dónde comprar LECAPs, dónde colocar en caución y la TNA neta (punto 32, rama `pesos-donde-comprar`, hecho el 26/11/2026 y subido el 06/12/2026)

> Benja: "¿No habría que poner dónde comprar las cauciones o LECAPs?". Como el bloque "Dónde operar opciones", con los brokers ordenados por lo que cobran.

- **"Dónde comprar LECAPs"** al final de la solapa LECAPs, con las comisiones de letras de los 8 brokers y el selector de plazo (30, 90 o 180 días): Cocos y SBS cobran las letras como tasa anual, así que el orden cambia con el plazo.
- **Comisión de caución de los 8 brokers,** de sus tarifarios oficiales, leídos el 26/11/2026. Todos la cobran anual y proporcional a los días, con IVA, pero cada uno la publica distinto: Cocos y PPI 2 % anual, SBS 1,5 % anual, IOL 0,15 % mensual, Bull Market 0,083 % mensual, Balanz hasta 0,50 % cada 90 días, Allaria hasta 0,20 % cada 30 días y Adcap hasta 8 % anual (su máximo). Se guarda el texto tal como lo publica cada uno y su equivalente anual, que es el que ordena.
- **"Dónde colocar en caución"** al final de la solapa Caución. Como las unidades no se pueden comparar a simple vista, en caución hay una columna más: **"Por año, con IVA"** (Bull Market 1,21 %, SBS 1,82 %, IOL 2,18 %, Cocos y PPI 2,42 %, Balanz hasta 2,45 %, Allaria hasta 2,94 %, Adcap hasta 9,68 %). También está en el comparador de comisiones de Mercados, como una clase más.
- **TNA neta en la tabla de caución:** lo que queda después de la comisión del broker más barato (hoy Bull Market) y de los derechos de BYMA (0,045 % + IVA cada 90 días). Con una TNA de 22 %, la neta da 20,6 %. "Con $1M ganás" ahora es neto. En el celular, la cifra grande es la neta y abajo va la TNA.
- **Cómo está hecho:** la clase `caucion` en `src/lib/calculos/comisiones.ts`, con `tnaNetaCaucion` y `DERECHOS_CAUCION_ANUAL`; las tarifas en `data/ar/comisiones-brokers.ts` (con la cita de cada tarifario); el bloque es el mismo `RankingBrokers`. Tests nuevos en `tests/comisiones.test.ts` (orden de caución, costo proporcional a los días y la TNA neta). Explicado en Metodología (Caución y Comisiones de los brokers).
- **Probado** el 26/11 y de nuevo el 06/12, ya sobre main (con la caución de BYMA Data), en compu y en celular: nada se sale del ancho y no hay errores en la consola. El orden de las letras cambia con el plazo (a 30 días Cocos y SBS pasan adelante de IOL). En el celular, si "Mejor" no entra al lado del nombre del broker, baja a la línea de abajo (antes cortaba "Bull Market").
- También: "1 día" en singular en la tabla de caución (decía "1 días").

### Para revisar

- **¿"¿Dónde rinde más?" tiene que ordenar por la tasa neta?** Hoy compara la caución y las LECAPs por la bruta. Si se cambia, conviene hacerlo con las dos a la vez.
- La neta usa el broker más barato. En otro broker te queda menos, y la nota de la tabla lo dice.

## Simulador: calculá cualquier opción (rama `simulador-opciones`, 05/12/2026)

> Benja: "En simulador pon para que se pueda calcular cualquier opcion".

- **Qué cambió:** en Pesos → Simulador, además de la mejor de cada tipo, hay un desplegable nuevo, "Calculá cualquier opción", con **todas** las opciones del día agrupadas: billeteras y cuentas, fondos de dinero, plazo fijo (cada banco a cada plazo), caución y LECAPs/BONCAPs (el sábado 05/12: 20 billeteras y cuentas, 18 fondos, 89 plazos fijos y 8 letras; caución no hay en fin de semana). La que elegís se suma a la lista con la misma cuenta (monto, días, inflación) y queda ordenada por lo que ganás, marcada "Elegida". Se pueden sumar varias y sacarlas con "Quitar".
- **Mercado Pago, Ualá, Cocos y Balanz, como billeteras:** lo que pagan sale de un fondo (Mercado Fondo, Ualintec Ahorro Pesos, Cocos Ahorro, Balanz Capital Money Market), y en Billeteras ya se mostraban como billeteras con la tasa de ese fondo. Esa regla quedó en un solo lugar (`billeterasDeApps` en `src/lib/rankings/pesos.ts`), y la usan Billeteras y el Simulador.
- **Cada elegida dice lo que hay que saber para ese plazo:** un plazo fijo más corto que lo simulado, "renovándolo al mismo plazo"; uno más largo, "dura 90 días: no se puede sacar antes"; una letra, cuándo vence y si antes se vende a precio de mercado o después se reinvierte; una tasa con condiciones (por ejemplo, con haberes acreditados), cuáles son. El tope de cada cuenta se respeta igual que en las demás filas.
- **Ejemplo con $ 1.000.000 a 90 días (05/12):** la LECAP S16F7 elegida gana $ 66.508 y queda primera; Mercado Pago gana $ 47.877, apenas arriba de Fiwind ($ 47.671), que paga más tasa pero solo hasta $ 750.000.
- **Arreglo de paso:** la caución a 1 día decía "Caución a 1 días"; ahora dice "a 1 día".
- La metodología (sección del simulador) explica lo nuevo.
- Tests: `tests/simulador.test.ts` (los grupos y su orden, cómo se lee cada opción, las notas de plazo fijo, letras y condiciones, y Mercado Pago como billetera).

## Pesos sin la solapa Comparador, y Billeteras primero (punto 33, rama `pesos-sin-comparador`, 05/12/2026)

- **Qué pasaba:** en Pesos → Comparador había dos filas casi iguales.
  - Arriba, las solapas de la sección.
  - Abajo, otra fila (Billeteras y cuentas, Fondos, Plazo fijo, Letras) que filtraba "Todas las opciones, en TEA" en el lugar.

  Se veían iguales, hacían cosas distintas y no coincidían.
- **Primero se probó sacar solo la fila de abajo, y Benja prefirió sacar la solapa "Comparador" entera** (hecho el 26/11, guardado en su compu hasta el 05/12).
- **Billeteras primero (05/12, pedido de Benja):** Pesos arranca directo en **Billeteras**, que pasa a ser la primera solapa: `/pesos` lleva a `/pesos/billeteras` con una redirección temporal en `next.config.ts`, por si un día vuelve el Comparador. Las solapas quedan Billeteras, Plazo fijo, Fondos, Caución, LECAPs y Simulador.
- **Para comparar todo junto está "¿Dónde rinde más?" en la portada** (con monto, plazo y liquidez). Los links que llevaban al comparador ahora van ahí (`/#donde-rinde`):
  - en la portada, "Ver las tasas" y la tarjeta "La mejor tasa";
  - la idea "Ver dónde rinde más" de Mi cartera;
  - el buscador (⌘K);
  - el acceso directo del celular;
  - la página de "no encontrado";
  - el concepto TEA del glosario.
- **Se fueron con la página:** "La mejor tasa sin plazo, hoy", la tabla de todas las opciones y las listas de tasas con condiciones especiales y de excluidas. Cada solapa sigue teniendo su propia "mejor tasa" arriba.
- **El panel de detalle de cada opción** (el que se abre al tocar una fila en Billeteras, Fondos…) vivía en el archivo del comparador: pasó a `src/components/modules/pesos/detalle-opcion.tsx`. También se sacó `LinkComparador`, que no se usaba.
- **Las solapas quedan solo con tasas.** Con el Comparador se fue su columna "Con $1M ganás". Se probó sumar un "¿Cuánto ponés?" con una columna "Ganás" en cada solapa (punto 34) y Benja prefirió no agregarlo. Para calcular cuánto ganás quedan "¿Dónde rinde más?" en la portada y el Simulador.
- **Probado el 05/12 en el navegador:** `/pesos` lleva a Billeteras, las seis solapas abren sin "¿Cuánto ponés?" y con las mismas columnas que antes, y los links nuevos llevan a "¿Dónde rinde más?".
- **La Lista:** el 33 queda hecho y el 34, descartado; el 32 (dónde comprar LECAPs y dónde colocar en caución) está hecho en la compu de Benja, sin subir. También se marcó hecho el paso de Search Console del 36.

## Contamos las visitas, con Vercel Web Analytics (rama `visitas`, 05/12/2026)

> Search Console dice con qué búsquedas aparecemos en Google; esto dice cuánta gente entra, a qué páginas y de dónde llega (Google, Instagram, un link directo).

- **Vercel Web Analytics** (`@vercel/analytics`, componente `Visitas` en `src/components/shell/visitas.tsx`, en el layout de toda la web). Según Vercel, no usa cookies y anota cada visita sin atarla a una persona ni a su IP: no hace falta un cartel de cookies.
- **Solo la página:** antes de mandar cada visita se le saca lo que va después de "?" o "#" (`limpiarVisita` en `src/lib/visitas.ts`), y las páginas internas (`/sistema`) no se cuentan. Hoy ninguna dirección lleva datos de la persona, pero así queda asegurado.
- **En la compu no manda nada:** solo cuenta en la web publicada.
- **Política de privacidad:** `/legal` suma un párrafo que dice qué se cuenta y qué no.
- Tests: `tests/visitas.test.ts`.
- **Falta (quien tenga el proyecto en Vercel):** activarlo en Vercel → el proyecto → **Analytics** → **Enable**. Hasta que se active, la web no manda nada y no se rompe nada. Los números se ven en esa misma solapa.

## El historial de tasas y opciones, con la fecha de la rueda (rama `historial-fechas`, 06/12/2026)

> Benja: "Arreglá lo de las fechas del historial". Apareció arreglando la caución (rama `caucion-fin-de-semana`).

- **Qué pasaba:** el trabajo de GitHub que guarda las tasas y las opciones está programado a las 19:00, pero GitHub lo larga con horas de demora: desde el 20/11 casi siempre corrió pasada la medianoche (una vez, 19 horas tarde). Cada foto se guardaba con la fecha del momento en que corría, así que:
  - el cierre de cada día quedaba con la fecha del día siguiente (la foto "25/11" era el cierre del 24);
  - las opciones de los viernes no se guardaban nunca: el sábado el script decía "hoy no hay rueda" (faltaban el 20/11, el 27/11 y el 04/12);
  - una corrida de las 14:19 guardó como cierre del 02/12 las opciones con la rueda abierta (GGAL a $4.550; cerró en $4.690).
- **Cómo lo comprobamos:** el precio de GGAL de cada foto de opciones contra los cierres de data912: casi todas coincidían con el cierre del día anterior a su fecha.
- **Arreglo en los scripts** (`scripts/rueda.mjs`, que usan `guardar-tasas.mjs` y `guardar-opciones.mjs`):
  - **La foto lleva la fecha de la rueda de la que salen los datos:** desde las 11:00, la de hoy; antes, la del día anterior; y si ese día no hubo rueda (fin de semana o feriado, con la lista de ArgentinaDatos), la última que hubo. Si GitHub lo larga el sábado, guarda el cierre del viernes.
  - **Una foto ya guardada solo la pisa otra tomada el mismo día.** Una de la mañana siguiente solo llena el hueco: para entonces las billeteras ya publican la tasa del día nuevo (pasó el 03/12: 20 de las 21 cuentas habían cambiado).
  - **Las opciones no se guardan con la rueda abierta** (de 11:00 a 17:30 de un día hábil): todavía no es el cierre.
  - **El commit dice la fecha de la rueda** ("Tasas y opciones del 04/12/2026"), no la del día en que corre.
  - **El trabajo corre a las 17:41** (antes 19:00 en punto), después del cierre y a un minuto no redondo, que GitHub demora menos.
- **El historial que ya teníamos, con la fecha corregida:** cada foto se volvió a fechar con la hora de la corrida que la guardó (la del commit automático) y la misma regla.
  - Tasas: quedan 11 fotos, del 18/11 al 04/12, todas de días con rueda. Salen 2 que repetían una rueda: la del martes 24/11 de madrugada (con el lunes 23 feriado, repetía el viernes 20) y la del viernes 04/12 a la mañana (repetía el jueves 03).
  - Opciones: quedan 8 fotos y cada una tiene el cierre de GGAL de su fecha. Sale la de la rueda abierta del 02/12 y la que repetía el jueves 03/12. **Se recuperó el cierre del viernes 04/12:** el domingo 06/12 data912 todavía lo tenía.
  - Siguen faltando (no hay de dónde sacarlos): las opciones del 20/11, 27/11, 01/12 y 02/12, y las tasas del 01/12. Las tasas del 02/12 se tomaron a las 14:19; para las tasas no importa la hora.
- **Tests:** `tests/historial-rueda.test.ts`: la fecha de la rueda con las horas de corridas reales (después del cierre, de madrugada, el sábado, con feriados, sin la lista de feriados), cuándo la rueda está abierta, cuándo una foto pisa a otra, que el historial solo tenga días con rueda y que cada foto de opciones tenga el cierre de GGAL de su fecha.
- **Probado:** `node scripts/guardar-opciones.mjs` el domingo guardó el cierre del viernes 04/12 y una segunda corrida no lo pisó; `guardar-tasas.mjs`, en una carpeta aparte, guardó la foto como del 04/12. `/pesos/plazo-fijo` y `/mercados/opciones` muestran el historial con las fechas nuevas.
- **Ojo:** esta rama y la de la caución (#74) tocan `tasas-diarias.yml` y el principio de este archivo; la que se una segunda puede necesitar un retoque.

## Las fichas de los activos, en el mapa del sitio para Google (punto 36, rama `sitemap-fichas`, 04/12/2026)

- **El mapa del sitio (`/sitemap.xml`) pasó de 60 a 199 páginas:** suma 139 fichas de `/activo`: 61 CEDEARs, 22 acciones del panel líder, 33 del panel general, 11 bonos en dólares, 4 cripto y las LECAPs/BONCAPs que no vencieron.
- **Se arma solo** con las mismas listas que usa la web (`fichasDelSitio` en `src/lib/fichas-del-sitio.ts`): un activo que se suma a `data/ar/mercados.ts`, a los bonos o a las cripto entra solo. Las letras salen de la tabla de `data/ar/lecaps.ts` y de la curva del día, así que una licitación nueva entra aunque no esté en la tabla (el 04/12 entraron S16F7 y S16L7). Las vencidas quedan afuera. El mapa se rearma con las tasas, cada 15 minutos como mucho; si no responden, quedan las letras de la tabla.
- **Una sola dirección por ficha:** cada ficha le avisa a Google cuál es la oficial (`<link rel="canonical">`), en mayúsculas: `/activo/ggal` dice que la oficial es `/activo/GGAL`.
- **BRK.B abre la ficha de Berkshire:** antes daba "Página no encontrada", porque en BYMA se llama BRKB. Ahora abre la de BRKB y le dice a Google que esa es la oficial (`tickerOficial`).
- **Disney y Barrick no abrían:** la lista tenía DIS y GOLD, pero en BYMA (y en data912) son DISN y B; sus fichas salían sin nombre y las de DIS y GOLD, en "Página no encontrada". Quedaron DISN ("Disney") y B ("Barrick Mining"), con su artículo de Wikipedia, y DISN busca su historia en EE.UU. como DIS.
- **Probado contra el servidor:** las 139 direcciones del mapa abren una ficha real y cada una avisa su dirección oficial.
- Tests: `tests/sitemap.test.ts` (están todas las listas, ninguna repetida, cada una abre una ficha que la web conoce, Berkshire una sola vez, las LECAPs vencidas afuera y las nuevas de la curva adentro, y las direcciones oficiales en mayúsculas).
- **Falta (Benja o Nico):** dar de alta la web en Google Search Console y entregarle `https://www.donderinde.com.ar/sitemap.xml`.

## Las cuatro fichas de cripto, completas (rama `binance-datos`, 29/11/2026)

> Benja: "En la ficha de bitcoin faltan datos" y después "Hazlo con todas las criptos".

- **Qué pasaba:** en www.donderinde.com.ar, la ficha de BTC (y la de ETH) no tenía gráfico, y el rango de 52 semanas, la volatilidad, la máxima caída y toda la tabla de rendimiento estaban en "—". En local andaba bien.
- **Por qué:** todo eso sale de Binance, y `api.binance.com` le contesta 451 (bloqueado) a los servidores de EE.UU., donde corre el sitio en Vercel. En producción no llegaba ningún dato de Binance. El precio que decía "US$ 63.049 en Binance" en realidad era el promedio de los exchanges argentinos en dólares, el de respaldo (Binance estaba en US$ 60.028).
- **Arreglo:** todos los pedidos van a `data-api.binance.vision`, el dominio de Binance solo para datos de mercado públicos. Contesta lo mismo y no bloquea por país. Está en una sola constante, `API_BINANCE` en `src/lib/data/adapters/binance.ts`, que también usa el histórico semanal de la cartera.
- **Lo que vuelve con esto**, además de la ficha:
  - el precio en dólares de BTC y ETH en Mercados (sin el sobreprecio);
  - la variación de 24 h de las cripto en las listas;
  - BTC y ETH en Comparar y en "¿Qué hubiera pasado?";
  - la valuación de BTC y ETH en Mi cartera.
- **BTC y ETH, con toda su historia en dólares (desde agosto de 2017):** antes llegaba a unos 2 años y 9 meses, porque Binance da hasta 1000 días por pedido. Ahora se pide en tramos de 1000 días en paralelo (`historiaDiaria`); cada tramo pisa 10 días del siguiente para no dejar huecos, y si uno falla la historia se corta ahí, sin agujeros en el medio. Con esto:
  - el rendimiento a 5 años en dólares tiene número (BTC +3,9 %, ETH −62,5 % al 29/11);
  - "Máx" en el gráfico arranca en 2017;
  - en Comparar, BTC y ETH llegan a los 5 años como los demás.
  - Los tramos viejos tienen caché larga, porque no cambian. La ficha de BTC pasa a pesar unos 600 KB, como la de Apple (730 KB).
- **En pesos no hay 5 años:** el dólar cripto diario (ArgentinaDatos) empieza en febrero de 2023. La nota de la tabla lo explica.
- **USDC, con su día:** el botón "1D" y la variación en 24 h salen del par USDC/ARS de Binance. Mueve unos $ 316 millones por día, contra $ 930 millones de USDT. Antes solo los tenía USDT.
- **La tabla de rendimiento no muestra un período sin ningún dato:** en USDT y USDC desaparece la columna de 5 años, que era toda "—". Si no hay ninguno, no hay tabla. Vale para todas las fichas (`TablaRendimiento`).
- Tests: `tests/binance.test.ts` (los tramos cubren desde 2017, se pisan, piden lo mismo todo el día y se unen sin repetidos ni agujeros).
- **Para revisar:** si Binance no responde, la ficha igual dice "en Binance" junto al precio de respaldo. Con el arreglo debería pasar muy rara vez, pero habría que distinguirlo.

## Logos de las gestoras de fondos money market (rama `logos-fondos`, 03/12/2026)

> Benja: "Vinci Compass Liquidez tiene logo y no lo subiste". En Pesos → Fondos varios fondos salían con las iniciales.

- **Cinco gestoras nuevas** en `data/ar/proveedores.ts` (tipo `fondo`, no aparecen en el buscador): Vinci Compass, Toronto Trust, Delta Asset Management, MEGAQM y Consultatio, con su logo en `public/logos/proveedores/` y su dominio en `scripts/logos.py`.
- **Una gestora, dos marcas:** Investis administra Vinci Compass Liquidez y Toronto Trust Ahorro, y cada uno tiene su propia marca. Por eso `FAMILIAS` (en `src/lib/data/servicios/pesos.ts`) ahora prueba el patrón con la administradora **y** con el nombre del fondo.
- De los 18 fondos que se muestran hoy, solo **Ciclo Nova Ahorro** sigue con las iniciales: su sitio (ciclonova.com.ar) está sin uso y no hay de dónde sacar el logo.
- Test nuevo en `tests/validacion.test.ts`: cada fondo queda con el logo de su marca, aunque una misma gestora administre dos.

---

## El ticker de las noticias, con el logo del activo (rama `noticias-ticker`, 03/12/2026)

> Benja, con una captura de la etiqueta "NVDA": "parece IA las letras de las noticias".

- **Antes:** el ticker iba en letra monoespaciada (de código), chiquita y gris, adentro de una píldora con borde fino. Es el estilo típico de las pantallas armadas con IA.
- **Ahora:** el logo del activo (si lo tenemos), el ticker en la letra del sitio, en negrita, sobre un fondo suave. Así lo muestran las apps de inversión, como Yahoo Finance o Robinhood. Sigue llevando a la ficha del activo.
- Está en la sección Noticias y en "Noticias de lo que tenés" de Mi cartera. Es un componente nuevo, `TickerTag` (`src/components/ui/ticker-tag.tsx`), que reusa los logos de `ProviderMark`.
- Sin tocar: los tickers de las tablas (Mercados, Bonos, LECAPs, Comparar), que siguen en letra monoespaciada.

## Instagram en el pie de página (punto 35, rama `instagram-pie`, 03/12/2026)

> Lista, punto 35: el link a la cuenta de Instagram en la web. La cuenta es **@donde.rinde** (antes se había anotado @donderinde.ar).

- **En el pie, en todas las páginas:** el ícono de Instagram y "@donde.rinde" debajo de la descripción, en la columna del logo. Abre el perfil en otra pestaña.
- **El usuario vive en `site.redes.instagram`** (`src/config/site.ts`), sin la @. El pie muestra solo las redes que tienen usuario: para sumar X o TikTok, su usuario ahí y una línea en `REDES` (`src/components/shell/footer.tsx`), con su ícono.
- El ícono está dibujado en el mismo archivo: la versión de lucide que usamos ya no trae logos de marcas.

---

## Cripto: el título de dónde comprar, sin la cantidad de exchanges (rama `cripto-sin-cantidad`, 03/12/2026)

- En Mercados → Cripto, el título "Dónde comprar Bitcoin con pesos (16 exchanges)" pasa a "Dónde comprar Bitcoin con pesos" (pedido de Benja). Lo mismo para Ether, USDT y USDC.

## La web, en Google Search Console (rama `search-console`, 04/12/2026)

- La portada lleva la etiqueta que pide Google para probar que la web es nuestra (`verification.google` en `src/app/layout.tsx`). Benja dio de alta la propiedad `https://www.donderinde.com.ar/` con el método "Etiqueta HTML".
- **No hay que sacarla:** si se borra, Search Console deja de mostrar los datos. No es secreta: cualquiera la ve en el código de la página.
- Probado con la versión de producción: la etiqueta sale dentro del `<head>` de la portada, también para el verificador de Google.
- **Después de unirlo:** tocar "Verificar" en Search Console y, en "Sitemaps", enviar `sitemap.xml` (las fichas de los activos entran con el punto 36, rama `sitemap-fichas`). En unos días aparecen las búsquedas con las que llega la gente.

## Interés compuesto: también en dólares, y sin "inicio o fin del mes" (rama `calculadora-dolares`, 29/11/2026)

> Benja: "poné para que se pueda hacer en dólares también" y "sacaría la opción de principio o fin del mes".

- **"En pesos / En dólares"** arriba de todo en "¿Cuánto junto si ahorro todos los meses?", el mismo selector que usa Metas. En dólares, los montos van con US$ (los campos, el resultado, el gráfico y el texto para compartir), los campos dicen "Tasa anual en dólares" e "Inflación anual en dólares", y el resultado se explica "en dólares de hoy".
- **Cada moneda guarda lo suyo:** si pasás a dólares y volvés, tus números en pesos siguen ahí (y al revés). El plazo es el mismo para las dos.
- **En dólares no hay una tasa del día para sugerir:** arranca con un ejemplo, 4 % anual y 2,5 % de inflación, y una nota lo dice para que cada uno ponga los suyos. En pesos sigue sugiriendo la mejor TEA sin plazo de hoy y la inflación del REM.
- **Se sacó "Aportás al inicio / fin del mes":** cambiaba muy poco el resultado y era una decisión más. Los aportes van siempre a fin de mes (lo que ya venía elegido), así que los resultados en pesos no cambian. La fórmula de Metodología sigue con la `k` porque Jubilación aporta al inicio.
- **Probado** en la compu y a 375 px: US$ 1.000 iniciales y US$ 100 por mes al 4 % durante 10 años dan US$ 16.150 (revisado a mano: 1.000 × 1,04¹⁰ + 100 × ((1 + i)¹²⁰ − 1) / i, con i = 1,04^(1/12) − 1), y en dólares de hoy, US$ 12.616.

### Para revisar

- **Un resultado muy largo se sale de su columna** en pantallas medianas (una notebook de 1024 px): pasa con $ 115.559.965, en pesos, desde antes de este cambio, y en dólares solo con montos muy grandes. Afecta a todas las calculadoras (el resultado tiene un tamaño fijo). Falta achicar la cifra cuando es larga. **Resuelto el 24/12/2026** con el rediseño de Calculadoras.

## Importar: títulos con errores, montos con "USD" y aviso de acciones de EE.UU. (rama `importar-detalles`, 27/11/2026)

> Lo que salió de probar con la planilla de Nico ("tipo_movimineto", "$ invertida", "MSFT a $400 USD"), sumado a la pantalla de importar de Benja.

- **Títulos con errores de tipeo:** al adivinar las columnas (`adivinarMapeo` en `src/lib/cartera/brokers/columnas.ts`) hay una tercera pasada, después de "exacto" y "contiene", que acepta una letra de diferencia en títulos de 5 a 8 letras y dos en los más largos ("tipo_movimineto" → Operación). Los guiones bajos cuentan como espacios.
- **"$ invertida" o "Total invertido"** se reconocen como Importe.
- **Números con la moneda escrita:** "$400 USD", "2.000 USD" o "US$ 62,5" se leen bien (`numeroDe`, que usan la planilla y los brokers).
- **Acciones en dólares:** una acción o un CEDEAR cargado en dólares ya no dice solo "los montos van en pesos": explica que la cartera lleva CEDEARs y acciones argentinas en pesos, que las acciones de EE.UU. no las llevamos y que, si es un CEDEAR, se cargue el precio en pesos.
- Tests: la planilla de Nico tal cual en `tests/importar-columnas.test.ts` (adivina las 8 columnas, MSFT en dólares queda afuera con el motivo, el CEDEAR en pesos queda listo) y los números nuevos en `tests/importar-planilla.test.ts`.
- La rama `importar-columnas-flexibles` (de Nico, que nunca se subió) queda descartada: hacía lo mismo que la pantalla de Benja, que está más completa.

## Importar la cartera desde cualquier broker argentino (punto 31.4, rama `importar-brokers`, 27/11/2026)

> Benja: "quiero que se pueda importar así, con todas las opciones" (una captura de otra app: tarjetas de brokers con su logo, ayuda para exportar y una zona para arrastrar archivos). Después: "hacelo solo con brokers argentinos, sumá otros". Balanz tiene lector propio, porque tenemos sus archivos reales; para el resto, el archivo tal como lo bajás y se elige qué es cada columna.

- **La pantalla de Importar,** en Cartera, empieza con "¿De dónde son tus movimientos?": 10 tarjetas con el logo de cada broker (Balanz, Cocos, IOL, PPI, Bull Market, Allaria, SBS, Adcap), "Otro broker" y "Nuestra planilla". Dos por fila en el celular, tres en la compu. Al elegir una aparecen los pasos para exportar desde ese broker y una zona para arrastrar los archivos (o tocar y elegirlos). Se pueden subir varios a la vez.
- **Los pasos para exportar:** Cocos los publica en su ayuda (Actividad → ícono de descarga → período → CSV) y van tal cual. Balanz, por los nombres de sus archivos. Los demás no los publican: pasos generales ("buscá tus movimientos u operaciones y bajalos en Excel o CSV").
- **Cualquier broker, eligiendo las columnas** (`src/lib/cartera/brokers/columnas.ts` y `src/components/modules/cartera/mapeo-columnas.tsx`): si el archivo no es nuestra planilla ni de Balanz, aparece "¿Qué es cada columna?".
  - Viene adivinado por los títulos (Fecha Concertación, Especie, Símbolo, Importe neto, Monto…) y cada lista muestra un ejemplo del archivo.
  - Las operaciones se agrupan (sin números ni el ticker, así "Boleto / 123 / COMPRA / NVDA" y "Boleto / 124 / COMPRA / AAPL" van juntos) y se elige qué es cada una: compra, venta, dividendo, renta o "no sumar". Los depósitos, retiros, impuestos y gastos arrancan en "no sumar".
  - El tipo de activo sale de una columna, si la hay, o del ticker (acciones del panel, CEDEARs y LECAPs que conocemos). Los bonos no se adivinan: su precio en pesos o en dólares confunde. Para los tickers que no reconocemos se elige "no sumar", "son CEDEARs" o "son acciones".
  - Sin columna de precio, sale del importe. Sin columna de comisión, sale de la diferencia entre el importe y cantidad × precio, si es chica (hasta 5 %).
  - Lo elegido se recuerda en el navegador para los archivos con los mismos títulos: la próxima vez va directo a la vista previa. Una fila de total o un subtítulo quedan como "No parece un movimiento".
- **Aviso de privacidad, que es cierto:** los archivos se leen en el navegador y no se suben a ningún lado; solo se guardan los movimientos que se eligen sumar.
- **El formato se reconoce por los títulos de las columnas,** no por la tarjeta elegida: si alguien sube un Excel de Balanz con "Otro", se lee igual.
- **Balanz, "Mis instrumentos"** (la tenencia): una compra por instrumento, por los nominales, al precio promedio de compra, con fecha = día de la tenencia (sale del nombre del archivo) menos los días promedio de tenencia. Es una aproximación y así lo dice la nota de cada compra ("Tenencia de Balanz al 25/11/2026").
- **Balanz, "Movimientos":** compras y ventas de CEDEARs y acciones, con la comisión que sale del importe (en la compra se paga más que cantidad × precio, en la venta se cobra menos), y dividendos en pesos. La nota dice el número de boleto.
- **Lo que no se suma queda en la vista previa, gris, con el motivo:**
  - depósitos y retiros de la cuenta: la cartera suma lo que compraste, no el saldo en el broker;
  - dividendos en dólares de CEDEARs: la cartera cuenta los CEDEARs en pesos;
  - el débito en pesos que acompaña a cada dividendo;
  - bonos, letras y fondos, que todavía no se leen para no cargar mal un precio;
  - lo que ya está contado en una tenencia importada.
- **Para no contar dos veces:**
  - Si se suben la tenencia y los movimientos juntos, primero va la tenencia y los movimientos hasta su fecha se omiten. Lo mismo si la tenencia ya se había importado antes (se reconoce por la nota).
  - Una tenencia de un activo que ya tiene movimientos en la cartera avisa que puede duplicarlos.
  - Una venta de más de lo que hay en la cartera se marca para revisar.
  - Subir dos veces el mismo archivo marca todo como "Ya está".
- **Cómo está hecho:** `src/lib/cartera/brokers/balanz.ts` pasa cada Excel de Balanz a las filas de nuestra planilla, así la vista previa, los avisos y lo repetido son los mismos. `src/lib/cartera/brokers/index.ts` reconoce el formato y junta varios archivos (`interpretarArchivos`). En `importar.ts`, el estado nuevo "omitida" y el archivo de cada fila. La pantalla está en `src/components/modules/cartera/importar.tsx`.
- **Probado:**
  - Tests en `tests/importar-balanz.test.ts`, con archivos inventados que copian el formato real, y en `tests/importar-columnas.test.ts` (un archivo inventado de un broker cualquiera: título arriba, columnas en otro orden, venta negativa, dividendo, depósito, ticker desconocido, LECAP y fila de total).
  - En el navegador, eligiendo columnas con un archivo de prueba de "Cocos": adivinó todas las columnas y las operaciones, la vista previa salió bien, y con un segundo archivo de las mismas columnas fue directo a la vista previa. Y la pantalla de columnas a 375 px.
  - Con los archivos reales de Benja (sin guardarlos en el repositorio):
    - "Movimientos": 42 compras y ventas, todas con su comisión, y 20 filas omitidas (depósitos, retiros y dividendos).
    - "Mis instrumentos": 8 CEDEARs.
    - Los dos juntos: la tenencia y los 62 movimientos omitidos.
  - En el navegador a 375 px y en la compu, con un archivo de prueba: la vista previa marca la venta de más y explica las omitidas.

### Para revisar

- **Los nombres de los menús de Balanz** en los pasos ("Mis instrumentos", "Movimientos") salen de los nombres de los archivos: Benja, confirmá que se llaman así en la web de Balanz.
- **La columna "Garantías"** de "Mis instrumentos" no se suma (en todos los archivos de Benja vale 0). Si alguien tiene títulos en garantía, hay que ver si "Nominales" ya los incluye.
- **Los dividendos de CEDEARs en dólares** no se suman. Para sumarlos habría que pasarlos a pesos con el tipo de cambio de ese día.
- **Un lector propio por broker:** con un archivo real de Cocos, IOL, PPI, Bull Market, Allaria, SBS o Adcap, se reconoce solo (sin elegir columnas) y se ajustan sus pasos para exportar. Schwab y Binance quedaron afuera (pedido de Benja: solo brokers argentinos).
- **El mapeo se recuerda solo en ese navegador** (localStorage): en otro dispositivo se vuelve a preguntar una vez.

## Mi cartera: comisiones, cobros y noticias al lado de las posiciones (rama `cartera-espacio`, 27/11/2026)

> Benja, con una captura: "hay mucho lugar acá" (al lado de la lista de posiciones, debajo de Distribución, la columna quedaba vacía). De cinco ideas eligió cuatro: lo que más subió y bajó, comisiones, dividendos y cupones, y noticias de lo que tenés. Al verlo, sacó "lo que más subió y bajó" (repetía lo que ya muestra la lista de posiciones).

- **Comisiones:**
  - Lo pagado en comisiones y derechos en las compras y ventas en pesos (CEDEARs, acciones y letras) que tienen la comisión cargada, cuántas operaciones son, qué % de lo operado y cuánto en el año.
  - Cuánto habrías pagado con el broker más barato para esas mismas operaciones: su tarifa de entrada con IVA, más los mismos derechos de mercado (0,05 % + IVA en acciones y CEDEARs, 0,001 % en letras). Las letras con tarifa anual se prorratean por los días que les quedaban. Solo se comparan los brokers que operan todas las clases usadas, y solo aparece si ahorrás.
  - Sin comisiones cargadas, explica que importando los movimientos del broker se ve. Link a las comisiones de los brokers.
- **Dividendos y cupones:** lo cobrado este año y desde el principio, en pesos y en dólares por separado (los CEDEARs cobran en pesos; los bonos, en dólares), y los 5 activos que más pagaron, con cuántos cobros y el último. Sin cobros, cómo cargarlos.
- **Noticias de lo que tenés:** las de tus 4 posiciones más grandes (de nuestros medios y de Google Noticias, solo las que las nombran), hasta 2 por activo para que no se las lleve todas el que más sale, de la más nueva a la más vieja, con el ticker de cada una.
  - Se piden a `/api/cartera/noticias` con solo los ids ("cedear:AAPL"), nunca montos, igual que los precios.
  - Se cachean 15 minutos en Vercel.
  - Con el estilo de la sección Noticias (Benja: "parecen escritas con letra de IA"): el medio y la hora arriba, el título en 18 px semibold y el ticker con borde, que lleva a su ficha. Sin la bajada gris ni la pastilla "En inglés".
- **Dónde va cada cosa:** en la compu, dos columnas: a la izquierda Distribución, Comisiones y Cobros; a la derecha Posiciones. Abajo, a todo el ancho, las Noticias, en dos columnas: así las dos columnas de arriba quedan parejas (con la cartera de ejemplo, 801 y 704 px). En el celular, una sola, con las posiciones justo después de Distribución. Las columnas se disuelven con `contents` y `order` ordena los bloques.
- **Cómo está hecho:** los cálculos en `src/lib/cartera/resumenes.ts` (`comisionesPagadas`, `cobros`), con tests en `tests/cartera-resumenes.test.ts`; los bloques en `src/components/modules/cartera/resumenes.tsx`; las noticias en `noticiasDeCartera` (`src/lib/data/servicios/noticias-activo.ts`).
- **Probado** en local con la cartera de ejemplo, a 1440 y a 375 px: los tres bloques con datos, el orden en el celular y 8 noticias de GD35, T30J7, BTC y AAPL.

### Para revisar

- **Los derechos de mercado** para comparar comisiones son un promedio (0,05 % + IVA en acciones). Varían un poco según el broker que los informa.
- **Las comisiones en dólares** (bonos) no entran en la comparación.

## Mi cartera: menos aire arriba del total (rama `cartera-espacio`, 27/11/2026)

> Benja, con una captura: "¿No creés que hay mucho espacio?". Entre "Todo lo que tenés, junto…" y el total quedaban 136 px vacíos en la compu.

- **Era un error:** arriba del total está el aviso para guardar la cartera en la cuenta. Con la sesión iniciada (o mientras carga, o sin cuentas configuradas) no muestra nada, pero su caja vacía igual sumaba la separación entre bloques: 80 px en la compu y 64 en el celular. Ahora la caja solo está cuando hay aviso (sin sesión).
- **Menos espacio debajo del título:** de 56 a 32 px en la compu y de 40 a 24 en el celular. El total es lo principal de la página.
- **Resultado:** con la cartera propia, el total queda a 32 px de la bajada (antes, 136). Con la de ejemplo, el aviso "Datos de ejemplo" queda a 32 px (24 en el celular). Medido en local a 1440 y a 583 px de ancho.

## Caución desde BYMA Data, con ArgentinaDatos de respaldo (rama `caucion-byma`, 27/11/2026)

> Benja: "para caución buscá otras fuentes". ArgentinaDatos seguía trayendo la rueda del 17/11: actualiza la consulta todos los días, pero su origen dejó de mandar ruedas nuevas. La página mostraba "Datos desactualizados" y la caución había salido del comparador.

- **Fuente nueva: BYMA Data** (`open.bymadata.com.ar`, la web pública de BYMA), que es de donde salen las cauciones. Gratis y sin clave. Trae todas las cauciones del día (pesos, MEP y cable) con la tasa de la última operación, el promedio del día, el monto y la hora. Se usan solo las de pesos.
- **Cómo se lee:**
  - Para cada plazo que operó en la rueda, la tasa promedio del día ponderada por monto (si falta, la última) y el monto operado.
  - Antes de que abra el mercado, el cierre de la rueda anterior, sin monto: la tabla muestra "—" en Monto operado.
  - La fila no trae la fecha: la rueda es el vencimiento menos los días que informa BYMA. Si eso cae en fin de semana o feriado, vale el hábil anterior, y el plazo se cuenta siempre desde la rueda.
  - BYMA mezcla escalas según el campo (0,215 y 21,5): un valor mayor a 3 se toma como porcentaje.
- **Respaldo:** se consultan las dos fuentes a la vez y vale la rueda más reciente; si empatan, BYMA. Si BYMA no responde o cambia de forma, la caución sale de ArgentinaDatos como antes.
- **Con el dato al día, la caución vuelve al comparador** ("Caución a 7 días" y "a 31 días", en el filtro Letras) y deja de verse el aviso de datos desactualizados.
- **No es una API documentada:** es lo que usa la web de BYMA por detrás (la oficial es paga). Desde octubre pide el encabezado `Options: renta-fija`. Se consulta por POST; Next solo cachea un POST si se le pide (`cache: "force-cache"`), así que `traerJson` (`src/lib/data/http.ts`) ahora acepta `cuerpoPost`.
- **Cómo está hecho:** el adaptador `src/lib/data/adapters/bymadata.ts`, el schema `bymaCaucionesSchema`, y en `src/lib/data/servicios/pesos.ts` las funciones `normalizarCaucionesByma` y `elegirCauciones`. La fuente se guarda en `cauciones.fuente` y en el `fuenteId` de las opciones (el "¿De dónde sale?" del comparador dice "BYMA Data"). BYMA Data se suma a la tabla de fuentes de Metodología y al pie.
- **Tests:** `tests/caucion-byma.test.ts`, con filas reales del 27/11 en `tests/fixtures/byma-cauciones.json`. Cubren la rueda del día, el cierre anterior antes de abrir, un sábado, la escala en porcentaje y la elección entre las dos fuentes.
- **Probado** en local: `/pesos/caucion` con las tasas del 27/11 (de 3 a 38 días) y "Cierre del 27 nov", y las dos cauciones en el comparador.

### Para revisar

- **Que BYMA responda desde Vercel:** se probó desde Argentina. Los servidores de la web están en EE.UU.; si BYMA no les responde, queda ArgentinaDatos (y se nota porque vuelve el aviso de desactualizado). Se ve en la vista previa.
- **Las condiciones de uso de BYMA Data** antes de abrir la web al público.

## Metas, dentro de Calculadoras, y las calculadoras en tres grupos (punto 30, rama `calculadoras-metas`, 26/11/2026)

> Lista, punto 30: Metas era un apartado propio del menú y además aparecía en Calculadoras; que quede solo dentro de Calculadoras, y ordenar la lista (eran 9, una debajo de la otra). De las opciones que se le pasaron a Benja, va la combinación recomendada.

- **Metas vive en `/calculadoras/metas`.** Arriba dice "Calculadoras" y debajo la pregunta, "¿Cuánto tengo que juntar por mes para mi meta?", como en las demás calculadoras.
- **La dirección vieja `/metas` lleva sola a la nueva** (redirección permanente en `next.config.ts`, que conserva lo que venga después del "?"). Siguen andando los links que ya circulan y el acceso directo del celular ya instalado.
- **Las metas guardadas no se pierden:** se guardan en el navegador (IndexedDB), que no depende de la dirección de la página.
- **El menú de arriba queda en Inicio, Dólar, Pesos, Mercados y Calculadoras.** En el celular, Metas se encuentra en Más → Calculadoras.
- **El pie de página ("Mis metas"), el buscador (⌘K), el acceso directo del celular y el sitemap** apuntan a la dirección nueva.
- **La página de Calculadoras, en tres grupos de a tres:**
  - **Para ahorrar:** Metas de ahorro, Interés compuesto, Jubilación.
  - **Para invertir:** ¿Qué hubiera pasado si…?, Plazo fijo, Simulador de inversiones.
  - **Cuentas rápidas:** Conversor de tasas, Inflación, Pesos a dólares.
- **Calculadoras ya no tiene solapas** (Benja, al verlo: "sacaría todas las secciones y lo haría directo con todas"). La portada de la sección, con sus tres grupos, hace de menú, y cada calculadora tiene arriba un "← Todas las calculadoras" (`src/app/(site)/calculadoras/volver.tsx`), como la ficha de cada inversor. Pesos a dólares y el Simulador viven en Dólar y en Pesos: desde Calculadoras se llega con un link.
- **Probado** a 1280 × 900 y a 375 × 812 (la portada, Metas y ¿Qué hubiera pasado?, con el link de vuelta), más la redirección (`/metas?x=1` → 308 → `/calculadoras/metas?x=1`).

### Para revisar

- Los nombres de los grupos se cambian en un minuto, si se les ocurren mejores.

## La barra de arriba y las solapas se esconden al bajar (rama `solapas-se-esconden`, 25/11/2026)

> Benja: "cuando vas bajando, las secciones siguen ahí". Quedaban dos barras fijas (la de arriba y la de solapas) que ocupaban casi un cuarto de la pantalla y tapaban el contenido. Después pidió lo mismo para la barra de arriba, en todas las secciones.

- **Mientras se baja leyendo,** la barra de arriba (en todas las páginas) y las solapas de la sección (Dólar, Pesos, Mercados, Calculadoras) suben y se esconden juntas.
- **Vuelven apenas se scrollea para arriba,** como en Safari o Instagram. También vuelven si se llega con el teclado (Tab) y al cambiar de página. Solo el foco de teclado (`:focus-visible`) las retiene: en Chrome, un clic con el mouse también deja el foco en la solapa, y entonces las solapas quedaban a la vista mientras la barra de arriba se escondía (lo vio Benja en la vista previa).
- **Arriba de todo se ven siempre:** la barra de arriba se puede esconder recién pasado el doble de su alto, y las solapas, recién cuando quedaron pegadas.
- **La barra de abajo del celular no se mueve:** queda siempre, como en las apps.
- **No se mueven por un temblor del dedo:** hace falta scrollear más de 12 px. Con menos de eso fallaba: al empezar a bajar, la barra de arriba se achica 8 px (de 64 a 56 en la compu) y el navegador corrige el scroll esos 8 px para atrás, lo que contaba como "subir".
- **Escondidas no se pueden tocar,** y con "movimiento reducido" aparecen y desaparecen sin animación.
- **Con las solapas pegadas y a la vista, va una franja de fondo detrás:** desde arriba de todo hasta debajo de las solapas, a todo el ancho, del color del fondo y apenas translúcida. Antes, el contenido que pasaba por debajo se veía encimado alrededor de las píldoras; Benja lo vio en el Simulador, con el título grande pasando por detrás de las dos barras.
- **Sin encabezados pegados:** el encabezado de las tablas (Opción, Tipo, Liquidez…) y el de cada día en Noticias ya no quedan fijos al bajar. Con las barras escondidas flotaban solos y se encimaban con las filas (pedido de Benja, "de todas"). Se sacó `topSticky` de `DataTable`. El de la tabla de pagos de los bonos queda fijo, porque va dentro de su propia caja con scroll. Ahora lo único fijo arriba son las dos barras.
- **Cómo está hecho:** `useEsconderAlBajar` (`src/lib/use-esconder-al-bajar.ts`), usado por `top-nav.tsx` y `section-tabs.tsx`. Las dos escuchan el mismo scroll con el mismo umbral, así que se mueven juntas.
- **Probado** a 1440 × 900 (Dólar, Metas y la portada, con su scroll suave) y a 375 × 812 (Pesos y Mercados), bajando, subiendo y volviendo arriba. Escondidas quedan del todo fuera de la pantalla; visibles, las solapas vuelven justo debajo de la barra de arriba.

## Los ETFs con el logo de su gestora (rama `etfs-gestoras`, 24/11/2026)

> Pedido de Benja: que los ETFs muestren la gestora (iShares, Vanguard…). El de IBIT era una "i" negra que no se entendía.

- **77 ETFs con el logo de su gestora, siempre el mismo.** Antes iShares aparecía de tres formas distintas (la "i" negra, el cuadrado celeste y uno verde), Vanguard de dos e Invesco de dos.
- **Las gestoras:**
  - iShares (35 ETFs, entre ellos IBIT, EWZ e IVV);
  - SPDR (17: SPY, DIA y los XL*);
  - Vanguard (5);
  - Invesco (9: QQQ, RSP…);
  - J.P. Morgan (4);
  - VanEck (5);
  - Direxion (4);
  - ProShares (3);
  - ARK (3);
  - Global X (2).
  
  Se usa el logo de un ETF de referencia de cada una: IWB, SPY, VOO, QQQ, JEPQ, GDXJ, CHAU, TQQQ, ARKK y COPX.
- **Estaban mal:** XLE, XLF y XBI mostraban "S&P Global" (son de SPDR); RSP, "Guggenheim" (hoy es de Invesco); varios de Invesco y J.P. Morgan tenían logos viejos o de otra marca.
- **VXX** mostraba "iShares UK", pero es de iPath, la marca de ETNs de Barclays: ahora lleva el logo de Barclays (el mismo de su acción, BCS).
- Se copió también en `assets/logos-fuente/activos/`, que tiene prioridad: si se vuelve a correr `scripts/logos.py`, no se pisa.
- Los que ya tenían el logo de su gestora o uno propio quedaron igual: GLD, KWEB, ASHR, CIBR, JETS, PSLV, USO, los de Teucrium (CORN, SOYB, WEAT) y GDLC.
- **Queda para después, si se quiere:** a los temáticos (países, cripto, materias primas, sectores) ponerles un ícono de lo que son, como la bandera de Brasil en EWZ o el logo de Bitcoin en IBIT.

## Logos de los fondos y más entidades en el dólar oficial (rama `inversores-logos-mas-dolar`, 24/11/2026)

> Pedido de Nico: en Inversores, logos para los fondos y fotos para las personas; en Dónde comprar, más apps y bancos en el dólar oficial (había 11) y más en cripto si aparecen.

**Inversores**
- **10 logos nuevos** de fondos con foco en Argentina, sacados de la web de cada uno: North of South, Fundamenta, Helikon, Westwood, Abu Dhabi Investment Council, RWC (hoy Redwheel), Gemsstock, Cape Ann, Sagil y Equinox. Recortados en un cuadrado de 192 px (webp, 0,5 a 5 KB) en `public/inversores/`, con margen para que entren en el círculo. Datos en `LOGOS_INVERSORES` (`src/config/fotos-inversores.ts`). De los 18 fondos con foco en Argentina, 11 tienen imagen (antes 1).
- **Siguen con iniciales:** Aquamarine, VR Advisory, Ping Capital, MAK Capital, Route One (no tienen web propia o el dominio está estacionado), PointState (Zach Schreiber) y Discovery (Rob Citrone): ninguno de los dos tiene una foto con licencia libre, y usar una de un diario sería infringir derechos de autor.
- Equinox publica solo un ícono de 32 px: se ve un poco blando a 56 px en su ficha.
- Test: `tests/fotos-inversores.test.ts` (cada logo es de un fondo que se muestra, tiene su archivo y no pisa una foto).

**Dólar oficial: de 11 a 21 entidades**
- **Fuente nueva: ComparaDolar** (`api.comparadolar.ar/usd`, verificada el 24/11/2026: respondió con 32 entidades, 17 del oficial). Adapter `src/lib/data/adapters/comparadolar.ts`, schema `comparaDolarSchema`.
- **Por qué faltaban:** CriptoYa publica 22 entidades del oficial, pero 10 no se actualizan hace meses (BBVA, Galicia, Santander, Brubank, Macro, Ciudad, Provincia, Patagonia, Piano e ICBC) y la validación las saca por viejas.
- **Cómo se juntan** (`combinarCotizaciones` y `oficialDeComparaDolar` en `src/lib/data/servicios/dolar.ts`): por cada entidad queda CriptoYa si está al día; si no la tiene o está vieja, la de ComparaDolar. De ComparaDolar solo entra el oficial (no el MEP ni el CCL), solo entidades que reconocemos y no las que ellos marcan como desactualizadas. Después pasa por la misma validación de siempre (mediana, puntas, spread). Si una de las dos fuentes falla, el ranking sale con la otra.
- **Entran:** Ualá, Banco Ciudad, Banco Provincia, Bancor, Banco Bica, Banco Santa Cruz, Cocos, Balanz, Reba y Tienda Dólar. Brubank va a "condiciones especiales": ComparaDolar dice que ese precio es "Solo para clientes Ultra".
- **Nuevos en el registro de proveedores:** Banco Santa Cruz y Tienda Dólar, con logo (Tienda Dólar como logo manual en `assets/logos-fuente/`).
- ComparaDolar va en el pie, en /metodologia (tabla de fuentes y criterio del dólar) y en "¿De dónde sale este número?" del ranking.
- Test en `tests/validacion.test.ts`.

**Lo que no se pudo**
- **Galicia, Santander, BBVA, Macro y Mercado Pago** muestran su precio solo dentro de la app (Mercado Pago vende dólar oficial desde julio de 2025). Ninguna fuente pública los tiene al día: CriptoYa los tiene congelados hace meses y sus webs no lo publican. No los sumamos con un precio viejo.
- **Cripto:** CriptoYa ya trae los 34 exchanges que cotizan USDT en pesos (23 en el ranking y 11 P2P aparte). Probé ComparaDolar y su "cripto" da unos $ 100 menos que el USDT, porque es otro producto: no es comparable.

**Para revisar**
- ComparaDolar no publica términos de uso para su API; la usamos con caché de 15 a 60 s (un pedido por minuto como mucho). Si un día piden que no, se saca y el ranking vuelve a 11.
- "Cocos Bank" de ComparaDolar (es el ex Banco Voii) lo mostramos como **Cocos**, que es la app donde se compra. (Desde el 28/12/2026, como **Cocos Bank**.)

## Bytelime fuera del ranking del dólar (rama `sin-bytelime`, 24/11/2026)

> Benja vio que Bytelime era el único sin logo ("BY") y pidió sacarlo.

- **Por qué:** no tiene web ni app propia donde comprar. `bytelime.com` es un dominio a la venta. Bytelime S.A.S. es una casa de cambio registrada en el BCRA (operador N° 20.194) que operaba las compras de dólares de otras apps, como Manteca, según unos términos de Manteca que ya no están online. Su precio llega por CriptoYa, que tampoco tiene link ni logo. En un ranking para decidir dónde comprar, una opción a la que no se puede ir confunde.
- **Cómo:** `SIN_DONDE_COMPRAR` en `src/lib/data/servicios/dolar.ts`. Sale del ranking (Dónde comprar, la portada, las alertas de "dónde comprar") y queda en la lista de excluidos con el motivo "No tiene web ni app propia donde comprar".
- **Para Nico:** si sabés qué app está detrás de Bytelime, se puede volver a sumar con ese nombre, logo y link.
- Test en `tests/validacion.test.ts`.

## Fotos de los inversores (rama `inversores-fotos`, 24/11/2026)

> Pedido de Benja: en Inversores, poner la foto de las personas en vez de las iniciales (el círculo mostraba las de la firma: "BH" para Buffett, "PS" para Ackman).

- **7 fotos** (Buffett, Gates, Dalio, Cathie Wood, Ackman, Howard Marks, Peter Thiel), todas de **Wikimedia Commons con licencia libre**: dominio público, CC BY o CC BY-SA. Se bajaron en chico, se recortaron en un cuadrado centrado en la cara (192 × 192, webp, ~7 KB) y viven en `public/inversores/`. No dependemos de Wikimedia para mostrarlas.
- **Datos y créditos:** `src/config/fotos-inversores.ts` (autor, licencia y página de cada foto). Las licencias piden nombrar al autor: al pie de la lista y de cada ficha sale "Fotos de Wikimedia Commons, recortadas: …" con links.
- **Sin foto libre:** Rob Citrone y Zach Schreiber. Siguen con monograma, pero ahora con las iniciales de la persona ("RC", "ZS"), no las de la firma. Los fondos sin persona siguen con las de la firma.
- **Antes era una decisión de diseño** ("sin fotos, como las marcas del resto del sitio"); la cambió Benja. El aviso de la página ya dice que Rinde no está relacionado con estos inversores: las fotos acompañan datos públicos de la SEC, no sugieren un respaldo.
- De paso: la descripción de la página (la que ve Google) todavía nombraba a Druckenmiller, que se sacó; ahora dice Buffett, Dalio, Cathie Wood.
- Test: `tests/fotos-inversores.test.ts` (que cada foto sea de un inversor de la lista, tenga su archivo y su licencia).

## La portada en el celular ya no se traba (rama `celular-portada-fluida`, 24/11/2026)

> Punto 3 de la Lista ("el scroll se traba, hay que darle muchas veces para que baje") y captura de Benja desde el celular.

- **Qué pasaba:** en el celular, las 6 escenas de la historia quedaban fijas mientras corría su animación: en total, **6 pantallas de scroll en las que la página no bajaba**. Medido en la web en vivo a 375 px: 14.190 px de alto.
- **Ahora, en el celular, las escenas fluyen con el dedo** y la animación se reparte mientras bajan (el modo `fluidoMobile`, que existía pero ninguna escena usaba). Cada una ocupa su alto natural: la portada pasa a 9.143 px y no queda ninguna pantalla fija. **En la compu no cambia nada.**
- **El modo `fluidoMobile` tenía un error** que nadie había visto: las clases de Tailwind que soltaban el interior perdían contra la regla `.escena-interior` de `globals.css` (las utilidades van en una capa y pierden contra las reglas sin capa). Se pasó todo a `globals.css`. De costado se sigue recortando: las tarjetas de "El problema" se salen a propósito y, sin el recorte, la página se ensanchaba a 545 px.
- **Sin saltos al llegar a cada escena:** en el celular se dibujan siempre (sin `content-visibility: auto`, que reservaba una pantalla de alto).
- **`SiNoEntra` ya no reacciona a la barra del navegador:** en pantallas táctiles, que la barra se esconda o aparezca al scrollear cambiaba el alto de la ventana, y eso podía recalcular todos los recorridos en pleno scroll. Ahora cuenta solo si cambia el ancho (girar el teléfono).
- **El interruptor de "Colores alternativos"** (menú "Más") tenía el círculo afuera del óvalo: el mismo error que el de Alertas (le faltaba `left-0`).
- Probado a 375 × 812 (las 6 escenas, de a una, mientras se scrollea; el interruptor prendido y apagado) y a 1024 × 768 (las escenas siguen como antes). Benja lo probó en su iPhone con la vista previa: anda bien.
- **Inicio marcado al entrar** (pedido de Benja): al entrar directo a la portada, ni la barra de arriba ni la de abajo marcaban Inicio (la de abajo marcaba "Más"). Cuando Vercel regenera la portada (cada 60 s), la versión nueva trae la ruta `/index` y `usePathname()` la devuelve así: se ve en el HTML (`"c":["","index"]`), en la web oficial y en las vistas previas. Con `next start` en la compu no pasa. Ahora `rutaActiva()` (pasó a `src/lib/rutas.ts`) cuenta `/index` como Inicio. Test: `tests/rutas.test.ts`.

## Importar la cartera desde una planilla CSV o Excel (punto 31, partes 1 y 2, rama `importar-planilla`, 24/11/2026)

> Pedido de Nico: que el usuario pueda cargar su cartera con más formatos que el JSON. Primero CSV y Excel con vista previa; después, fotos de las operaciones.

- **Cómo se usa:** Mi cartera → "Importar" abre un panel con dos pasos: "Bajar planilla modelo" (se abre con Excel o Google Sheets) y "Elegir archivo" (.csv o .xlsx). Abajo, una ayuda corta de cada columna.
- **Vista previa antes de guardar:** "En mi-cartera.csv hay 8 filas: 4 listas, 2 para revisar, 2 con errores." Cada fila muestra lo que se entendió (operación, activo, cantidad y precio o monto, fecha), con una casilla para sumarla o no.
  - **Para revisar** (tildadas): ticker que no está en nuestras listas, billetera sin TNA, plazo fijo sin vencimiento.
  - **Ya estaban** (destildadas): mismo activo, fecha, tipo e importe que un movimiento de la cartera. Así subir dos veces el mismo archivo no duplica nada.
  - **Con error** (no se pueden sumar), con el motivo: fecha que no existe o futura, tipo desconocido, falta el precio, un CEDEAR cargado en dólares, etc.
  - **De ejemplo:** las filas de la planilla modelo no se suman aunque el usuario no las borre.
- **Qué entiende:** columnas con otros nombres (Operación, Símbolo, Tipo, Monto…), con o sin tildes; fechas 10/03/2026, 1/3/26 o 2026-03-10; números 18.500, 6.500,50, 0,005 o 62.5; separador ";" o ","; Excel con fechas y números de verdad.
- **Los activos quedan igual que los cargados a mano** (misma regla de id, nombre y moneda, ahora en `src/lib/cartera/activos.ts`, compartida con el formulario): lo importado se junta con lo que ya había.
- **Exportar CSV** ahora sale en formato de Excel en castellano (";" y coma decimal, se ven las tildes) y suma TNA y vencimiento: se puede volver a importar tal cual.
- **El JSON sigue funcionando** desde el mismo panel (reemplaza toda la cartera, como antes).
- **Privacidad:** la planilla se lee en el navegador; no se manda a ningún servidor (con cuenta, se guardan los movimientos como siempre).
- **Dependencia nueva:** `read-excel-file` (MIT), que se carga solo cuando alguien sube un Excel.
- Probado en el navegador (1440 px oscuro y 375 px claro) con un CSV hecho a mano con errores y un Excel. Tests: `tests/importar-planilla.test.ts` (27, incluida la ida y vuelta exportar → importar).

### Para revisar
1. **"18.500" sin coma se lee como 18500** (punto de miles, como se escribe acá). Un "1.234" con punto decimal (planillas en inglés) se leería como 1234: la vista previa lo muestra antes de guardar.
2. **Las filas con error no se editan en la vista previa:** se corrigen en el archivo y se vuelve a subir. Si hace falta, se puede sumar edición fila por fila.
3. **Excel viejo (.xls) no se lee:** se pide guardarlo como .xlsx o .csv.

---

## Cuentas de usuario: la cartera en cualquier dispositivo (rama `cuenta-cartera`, 24/11/2026)

> Pedido de Nico: que el usuario pueda iniciar sesión con su mail para ver su cartera desde cualquier lado, y que se inicie sesión dentro de Mi cartera.

- **Es opcional.** Sin cuenta, todo sigue como antes: la cartera se guarda en el navegador y no hace falta registrarse.
- **Cómo se entra:** en Mi cartera aparece "Guardala en tu cuenta" → "Entrar con mi mail". El usuario pone su mail, le llega un **código** y lo escribe ahí mismo. No hay contraseña. Si es la primera vez, la cuenta se crea sola.
  - Se eligió código y no link: en el celular, el link se abre en el navegador de la app de correo y no donde estaba el usuario.
- **Al entrar, lo cargado en el navegador se suma a la cuenta** (no la pisa: los movimientos que la cuenta ya tiene no se repiten y, si un activo ya está, manda la cuenta). Recién cuando se subió, se borra del navegador. Aviso: "Sumamos a tu cuenta los N movimientos…".
- **Con sesión:** la cartera se lee y se guarda en la cuenta, abajo de las acciones dice "Guardada en tu cuenta (mail) · Cerrar sesión", y no hay cartera de ejemplo. Las alertas de vencimiento leen la cartera de la cuenta.
- **Al cerrar sesión:** en ese navegador no queda nada; vuelve la cartera de ejemplo.
- **Base de datos:** Supabase (plan gratis, en San Pablo), conectado desde el Marketplace de Vercel, que carga solas las claves. Tablas en `supabase/migrations/0001_cartera.sql`; se aplican con `pnpm db:migrar`.
- **Seguridad (probado contra la base real con dos usuarios de prueba, que después se borraron):** sin sesión no se lee ni se escribe nada; cada usuario ve solo lo suyo y no puede leer, escribir, modificar ni borrar lo de otro. Lo controla la base (Row Level Security), no solo la web.
- **Probado de punta a punta en el navegador** (1440 px oscuro y 375 px claro): entrar con código, código equivocado, subida de lo del navegador, recargar y seguir con sesión, cerrar sesión.
- **Textos:** la política de privacidad (/legal) explica qué se guarda con cuenta y dónde; /metodologia y el formulario dicen dónde se guarda según haya sesión o no.
- **Solo la cartera, por ahora.** Metas, alertas y seguidos siguen en el navegador.
- Tests: `tests/cartera-fusion.test.ts` (qué se sube al entrar) y `tests/cuenta-errores.test.ts` (mensajes de error).

- **Mails (hecho el 24/11/2026):** salen de `no-reply@donderinde.com.ar` con Resend (Marketplace de Vercel, plan gratis), conectado a Supabase por SMTP. Dominio verificado en Resend (DKIM, SPF y MX cargados en el DNS de Vercel). Plantillas "Magic link or OTP" y "Confirm sign up" en castellano y con el código: `supabase/plantillas/codigo.html`. Probado: llegó el mail y se pudo entrar.
  - **16/12/2026:** iCloud rechazó un código (`554 5.7.1 Command rejected`, rebote temporal según Resend). El dominio no tenía DMARC: se agregó en el DNS de Vercel el TXT `_dmarc` con `v=DMARC1; p=none;`. Después del cambio el código llegó, pero a no deseado: es un dominio nuevo y con pocos envíos, y la reputación mejora sola con el uso. El formulario ya avisa "Si no lo ves, fijate en spam". Si en unas semanas no hay rebotes, se puede endurecer a `p=quarantine`.

### Para hacer antes de abrirlo al público
1. ~~**Un mail de contacto real.**~~ Hecho el 27/11/2026: `info@donderinde.com.ar` (rama `mail-info`). Reenvío con ImprovMX (plan gratis) a las casillas de Nico y Benja; registros MX y TXT en el DNS de Vercel. Sale en el pie ("Contacto") y en la política de privacidad, y lo usa la SEC como contacto.
2. **Ley 25.326:** con cuentas guardamos datos personales. Conviene que un abogado revise la política y la inscripción de la base ante la AAIP.

### Para revisar
1. **El código tiene 8 números** (lo que trae Supabase hoy). Se puede bajar a 6 en Supabase → Authentication → Sign In / Providers → Email → "Email OTP Length".
2. **Al entrar, la cartera pasa del navegador a la cuenta** (no queda copia en el navegador). Así, al cerrar sesión en una compu compartida no queda nada a la vista.
3. **Borrar la cuenta** todavía se pide por mail; falta un botón.

---

## Cuánto subió o bajó entre dos fechas, en el gráfico (rama `grafico-tramo`, 23/11/2026)

> Benja: como en Google Finance, unir dos puntos del gráfico y ver cuánto subió o bajó.

- **En la compu:** apretás sobre el gráfico y arrastrás. Al soltar, el tramo queda a la vista hasta otro clic o hasta sacar el mouse del gráfico.
- **En el celular:** tocás el gráfico con dos dedos (con uno solo se sigue viendo el valor de cada fecha). Al levantar un dedo, se va.
- **Qué muestra:**
  - el tramo sombreado, con una línea punteada en cada fecha y un punto sobre la línea, verde si subió y rojo si bajó;
  - el encabezado cambia a "▲ +33,14 % (+$ 6.690,00) del 9 feb al 17 sep", y la cifra grande, al valor de la segunda fecha;
  - en la brecha, que ya es un porcentaje, la diferencia va en puntos ("+0,5 pp") y sin monto.
- **Dónde:** en todos los gráficos de precio: fichas (área, línea o velas; con velas se toma el cierre), Cartera e histórico del dólar.
- **Ayuda:** una línea chica debajo del gráfico: "Arrastrá sobre el gráfico…" en la compu y "Tocá el gráfico con dos dedos…" en el celular.
- **Cálculo:** `src/lib/calculos/tramo.ts` (puro, con decimal.js) y `tests/tramo.test.ts` (5 pruebas).
- Probado con el mouse en la compu y con dos dedos simulados en 375 px: suba, baja, velas, brecha y dólar MEP. Las cuentas cierran ($ 26.880 − $ 6.690 = $ 20.190 → +33,14 %).

---

## El interruptor de las alertas, en su lugar (rama `alertas-interruptor`, 23/11/2026)

> Benja: en Alertas, el círculo blanco del interruptor se salía del óvalo por la derecha.

- **Por qué:** el círculo no decía desde dónde arrancaba (le faltaba `left-0`). Dentro de un `<button>` el contenido va centrado, así que arrancaba del medio del óvalo y, encendido, se salía 19 px.
- **Arreglo:** `left-0` en el círculo (`src/components/modules/alertas/vista.tsx`). Ahora queda a 3 px de cada borde, encendido y apagado. También en el de "¿Dónde rinde más?" (`pesos/donde-rinde.tsx`): ahí andaba porque no es un botón, pero así no se rompe si algún día lo es.
- Revisado con alertas de prueba (encendida y apagada) y tocando cada interruptor.

---

## Los botones del gráfico, siempre en una fila (rama `grafico-botones`, 23/11/2026)

> Benja: los botones del gráfico (Área, Línea, Velas y 1S… Máx) a veces estaban en una fila y, al tocar uno, pasaban a dos.

- **Por qué pasaba:** iban al lado del precio en una fila que podía partirse. Al tocar un rango cambia el texto de la variación ("en 3 meses", "en 1 año"…), el precio ocupa más y los botones bajaban. A 1024 px ya estaban partidos desde el principio.
- **Ahora** (`src/components/charts/price-chart.tsx`): lo decide el ancho del gráfico, no el texto.
  - Si el gráfico mide 46rem (736 px) o más, los botones van al lado del precio, en una fila.
  - Si no, van debajo del precio, también en una fila.
  - En el celular, donde los dos grupos no entran, la fila se desliza de costado (como las solapas) en vez de partirse.
- Revisado tocando cada rango a 1366 px (al lado del precio), 1024 px (debajo) y 375 px (se desliza), y en el histórico del dólar. Vale para todos los gráficos de precio: fichas, Cartera e histórico del dólar.

---

## El ícono viejo de las tres barras (rama `icono-cache`, 23/11/2026)

> Benja seguía viendo las tres barras en la pestaña, aunque desde el 22/11 el ícono es la "r".

- **La web publicada ya sirve la "r"** (pestaña, ícono del celular y los de la app instalable). Lo viejo quedaba guardado en el navegador.
- **Un problema real del service worker** (`public/sw.js`): guardaba los íconos de la app (`/iconos/192`, `/iconos/512`, `/iconos/maskable`) para siempre. Esos nombres no cambian cuando cambia el dibujo, así que quien entró antes del 22/11 se quedaba con las barras.
- **Arreglo:**
  - los íconos ahora se piden primero a la red, y lo guardado se usa solo sin conexión;
  - la versión del caché pasa a `rinde-v2`: al actualizarse, el service worker borra todo lo guardado con la anterior, incluidos los íconos viejos;
  - de paso, una respuesta con error (404, 500) ya no reemplaza lo guardado.
- **Pruebas:** `tests/sw.test.ts` (5) corre el service worker con un caché y una red de mentira. Con el service worker viejo fallan 3; con el nuevo pasan todas. El navegador integrado de Claude no permite registrar service workers, por eso la prueba es así y no en el navegador.
- **La pestaña de Chrome** puede tardar en cambiar el ícono aunque la página esté al día (Chrome guarda los íconos aparte). Se arregla con Ctrl + F5 o cerrando y abriendo la pestaña.

---

## Allaria, SBS y Adcap en las comisiones, y logos de Bull Market y Adcap (punto 29, rama `brokers-faltantes`, 23/11/2026)

> Lo que faltaba del punto 29: sumar Allaria, Adcap y SBS cuando publicaran su tarifario, y el logo de Bull Market.

- **Los tres tienen tarifario oficial** (leídos el 23/11/2026, con su link en Mercados → Brokers):
  - **Allaria:** la tabla se mudó a `allariainversiones.com.ar` (por eso el link viejo daba error). Se toma la "operatoria con autogestión" (web, sin asesor).
  - **SBS:** la tabla 2026 de SBS Trading. Se toma la tarifa "Cliente directo Quicktrade": quien abre la cuenta solo, en la web o la app de Quicktrade.
  - **Adcap:** su tabla (en `ad-cap.com.ar`, con guion) publica solo comisiones máximas y no tiene tarifa aparte para la app. Se muestran esas, con "hasta" y una nota que lo aclara.

  | Broker | Acciones y CEDEARs | Bonos | Letras | Opciones | Custodia |
  |---|---|---|---|---|---|
  | Allaria | hasta 0,50 % + IVA | hasta 0,25 % | hasta 0,25 % (*) | hasta 0,60 % + IVA | $ 35 + IVA por mes |
  | SBS (Quicktrade) | 0,70 % + IVA | 0,50 % | 2 % anual | 0,70 % + IVA | US$ 3,50 por mes, bonificado |
  | Adcap (máximos) | hasta 3 % + IVA | hasta 2 % | hasta 1,5 % | hasta 1 % + IVA | sin arancel en la tabla |

  (*) La tabla de Allaria no separa las letras: son títulos públicos, con la misma comisión.
- **Cómo quedan en acciones y CEDEARs:** Cocos (0,45 % + IVA); Allaria, Balanz, Bull Market e IOL (0,50 % + IVA); PPI (0,60 %), SBS (0,70 %) y Adcap (hasta 3 %, su máximo). En bonos, Allaria pasa a ser el más barato (hasta 0,25 %).
- **Sin monto ni "Te cobra"** (pedido de Benja, 23/11/2026): la tabla muestra solo la comisión de cada broker, de la más barata a la más cara (con el IVA en la cuenta; el orden no depende del monto). Así en la ficha y en Mercados → Brokers. Las letras de Mercados → Brokers conservan el plazo (30, 90 o 180 días), porque Cocos y SBS cobran tasa anual y el orden cambia según cuánto le queda a la letra.
- **Letras de tasa anual:** ahora son dos (Cocos y SBS). La nota de la tabla los nombra solos según cuáles aparecen.
- **Logos de Bull Market (el toro) y de Adcap:** el ícono de cada sitio, con el mismo tratamiento que los demás logos manuales (original en `assets/logos-fuente/proveedores/`, 96 px en `public/logos/proveedores/`). Revisados a ojo.
- **Sitios actualizados:** Bull Market ahora es `bullmarket.com.ar`; se sumaron los de Allaria, Adcap y SBS.
- Tests: `tests/comisiones.test.ts` (7), con el nuevo orden y que los que publican máximos van con "hasta".

### Para revisar
1. **Adcap con sus máximos:** queda último lejos (3 % en acciones). Es lo que publica; la nota aclara que puede cobrar bastante menos. Otra opción es sacarlo hasta que publique una tarifa para la app.
2. **La bonificación de SBS** (mantenimiento de US$ 3,50) dice "hasta el 31/12/2025, pudiendo ser renovado automáticamente", en la tabla 2026. Se muestra como bonificado.

## Conceptos que se explican solos (punto 24, rama `conceptos`, 23/11/2026)

> Pedido: tocar (o pasar el mouse por) conceptos como el PER, el EBITDA o la TIR y que aparezca un cuadro chico que explique qué son, con la misma explicación en todo el sitio.

- **Cómo se ve:** el concepto va subrayado con puntos. En la compu se abre al pasar el mouse (con un cuarto de segundo de espera, así no salta al pasar de largo) y se cierra al salir; un clic lo deja abierto hasta otro clic o hasta tocar afuera. En el celular se abre al tocarlo y se cierra tocando afuera. Muestra el término, la explicación en dos líneas y "Más en Aprender", que lleva a ese término en /aprender.
- **Una sola fuente:** `src/lib/glosario.ts`. /aprender pasó de 25 a **60 términos** y el cuadro usa el mismo texto. Cada término guarda también cómo aparece escrito en pantalla ("Volatilidad anual", "PER (precio / ganancia)", "VI", "Capital que queda"), así que alcanza con envolver un texto en `<Etiqueta texto="…" />`: si es un concepto, se explica; si no, queda igual.
- **Dónde aparece:**
  - Fichas de CEDEARs y acciones: datos clave y balances (capitalización, valor de empresa, PER, EBITDA, márgenes, ROE, ROA, deuda, liquidez…).
  - Fichas de bonos y letras: TIR, duration, paridad, cupón de hoy, rendimiento corriente, capital que queda, volatilidad, máxima caída.
  - Comparar: máxima caída, volatilidad, PER, margen neto, ROE y dividendo.
  - Opciones: VI, delta y base.
- **Lo que no tiene:** los encabezados de la tabla de bonos, que ya se tocan para ordenar (sería un botón dentro de otro).
- **Pruebas:** `tests/glosario.test.ts` (ids únicos, ninguna etiqueta repetida en dos términos, y que reconozca los textos tal como están en pantalla).

---

## CEDEARs en los feriados (rama `feriado-cedears`, 23/11/2026)

- **El feriado del 23/11 la tabla de CEDEARs quedó vacía:** sin rueda, data912 trae todo con volumen 0, y la tabla dejaba afuera los que no operaron. Ahora, si hoy no hubo rueda (feriado, fin de semana o antes de que abra), muestra el último cierre de los CEDEARs conocidos (`data/ar/mercados.ts`) y de los que tienen especie en dólares; con rueda, como antes, los que operaron. Con un test.
- **La fecha:** decía "Cierre del 23 nov" con los precios del viernes 20. Ahora, sin rueda, CEDEARs, acciones y bonos dicen el cierre del último día hábil (`momentoData912`, con los feriados).
- El volumen en 0 se muestra "—" en vez de "$ 0".

---

## Ícono nuevo en la pestaña (22/11/2026)

- La "r" del logotipo, blanca, con el punto de sol amarillo, sobre un cuadrado casi negro (la imagen que mandó Nico), en vez de las tres barras. Lo arma `src/lib/icono.tsx` con la misma tipografía del logo (Bricolage extra negrita): la pestaña (64 px, puntas redondeadas), el ícono de iPhone (180 px) y los del manifest para instalar la app (192, 512 y maskable).

---

## Carteras de grandes inversores (punto 28, rama `inversores`, 22/11/2026)

> Pedido de Nico: las carteras de grandes inversores y fondos, sobre todo los que tienen activos argentinos. Para cada uno, una dona con los logos de sus posiciones (como las infografías de la cartera de Buffett) y sus últimos movimientos (como las apps que siguen carteras). Nada en las fichas de cada acción.

- **Dónde:** Mercados → **Inversores** (`/mercados/inversores`), y una página por inversor (`/mercados/inversores/buffett`).
- **Portada:** arranca directo con el ranking (sin la cifra grande de arriba ni la frase "los nuevos se suman solos", pedido de Nico, 23/11/2026): "Con foco en Argentina" (cuánto, qué % de su cartera y en qué); y "Los grandes del mundo".
- **Página de cada uno:** el total, cuánto tiene en Argentina, la fecha de la cartera y de la presentación, y el enlace al informe en la SEC; la dona con el logo de cada posición adentro y el % afuera (las 10 más grandes y el resto); la lista de posiciones (con "No cotiza en Argentina" si no hay CEDEAR); y los movimientos contra el informe anterior, en tres grupos, uno al lado del otro (posiciones nuevas, aumentó y redujo; lo que vendió del todo va en "redujo", hasta 0 %; pedido de Nico), con el % antes → ahora, cuántas acciones sumó o vendió y un selector para ver informes anteriores.
- **Fuente:** formularios 13F de la SEC, leídos de EDGAR (últimos 5 informes de cada fondo, con las enmiendas aplicadas). Solo acciones y ETF comprados; sin opciones. El CUSIP de cada acción se pasa a ticker con OpenFIGI (gratis) y se guarda en `data/inversores/cusips.json`.
- **Quiénes:**
  - Con foco en Argentina (lista fija, `data/inversores/lista.json`): Aquamarine Financial, Helikon, Westwood Global, VR Advisory, Ping Capital, PointState (Zach Schreiber), North of South, Discovery (Rob Citrone), MAK Capital, Thiel Macro (Peter Thiel) y Fundamenta Capital (Montevideo).
  - Se suman solos cada trimestre los fondos que más tienen en acciones argentinas (al menos US$ 10 M y el 3 % de su cartera), según el data set trimestral de 13F de la SEC: hoy Abu Dhabi Investment Council, RWC, Route One, Cape Ann, Gemsstock, Sagil y Equinox.
  - Los grandes del mundo: Berkshire (Warren Buffett), Pershing Square (Bill Ackman), Bridgewater (fundado por Ray Dalio), Oaktree (Howard Marks), ARK (Cathie Wood) y la Fundación Gates.
  - **Excluidos** (`excluidos` en `lista.json`, no entran ni solos): Duquesne (Stanley Druckenmiller), a pedido de Nico.
  - Sin "Últimos movimientos" en la portada (pedido de Nico): los movimientos se ven en la página de cada uno.
- **Actualización:** `scripts/inversores.py` (Python), con un workflow que corre todos los lunes (`.github/workflows/inversores.yml`) y sube los cambios solo si los hay. Baja también el logo de las acciones nuevas que no tienen (Financial Modeling Prep, como los demás); si no hay, queda el monograma.
- **Con datos reales (22/11/2026):** 24 inversores, casi todos con la cartera al 30/9/2026 (Pershing al 31/3 y Oaktree al 30/6: todavía no presentaron el último). Los 18 con foco en Argentina tienen **US$ 3.463 M** en acciones argentinas; el que más, Aquamarine (US$ 857 M, 44 % de su cartera: YPF, Galicia, Macro, BBVA).
- **Fondos que informan en miles:** desde 2023 el 13F va en dólares, pero algunos siguen informando en miles (Duquesne daba US$ 4,1 M en vez de US$ 4.149 M). `corregir_miles()` lo detecta por el precio por acción que resulta (mediana de menos de US$ 2) y multiplica por 1.000, también al buscar los fondos con foco en Argentina. 831 de las 844 acciones que se muestran tienen ticker (los códigos que empiezan con letra se buscan como CINS); 566 logos nuevos (de 467 a 1.033). Se descartaron 3 logos de FMP que no servían (una foto, uno vacío). Capturas en `.shots/inversores/` (375 y 1440 px, claro y oscuro).
- **Activos argentinos:** 19 CUSIP verificados en los propios 13F (`data/inversores/argentinos.json`): YPF, Galicia, Macro, BBVA, Supervielle, Pampa, Vista, TGS, Central Puerto, Edenor, Telecom, Loma Negra, IRSA, Cresud, Corporación América, Adecoagro, Lithium Argentina, Bioceres y el ETF ARGT.

### Lo que no entra todavía
- **FCI argentinos:** la CAFCI cerró su API ("Route not allowed") y la CNV recibe las carteras semanales de los fondos (RG 961/2023) pero no las publica en un formato abierto; cada administradora las sube en PDF a su sitio.
- **Burry (Scion):** cerró el fondo; su último 13F es del 30/9/2025.
- **Congresistas de EE.UU. (Pelosi):** son declaraciones en PDF ante el Congreso; los datos ordenados los venden terceros con licencia.

### Decisiones para revisar
1. **Nombres de los fondos, no de las personas,** salvo cuando quién está atrás es público y seguro (Buffett, Ackman, Druckenmiller, Marks, Wood, Gates, Citrone, Thiel, Schreiber; Bridgewater dice "Fundado por Ray Dalio"). De Aquamarine, Ping o Helikon la SEC no lo dice.
2. **Sin fotos:** monogramas con las iniciales del fondo.
3. **Los bancos enormes** (JPMorgan, Fidelity, Morgan Stanley) tienen mucho en Argentina en dólares, pero es menos del 1 % de lo que manejan: no entran (piso del 3 %).
4. **El 13F llega hasta 45 días tarde** y no muestra bonos ni cortos: lo dice cada página, con las dos fechas (cartera y presentación).
5. **Abu Dhabi Investment Council** es un fondo soberano: entra solo por tener el 26 % de su cartera de 13F en Vista.

---

## Siguiendo: sin la cantidad y en la moneda que elegís (rama `siguiendo-moneda`, 22/11/2026)

> Correcciones de Nico: el botón sin el número de seguidos, y que cada activo se sume en la moneda que se estaba mirando (siguió BTC y se agregó en pesos).

- **El botón dice solo "★ Siguiendo"**, sin "· N".
- **El botón está siempre** (22/11/2026, pedido de Nico): si no seguís nada, la lista lo dice y explica cómo sumar un activo (antes el botón no aparecía, y en Vercel parecía que faltaba: lo seguido se guarda en cada navegador y en cada dirección por separado).
- **Cada activo se sigue en la moneda que estás mirando** en el gráfico de la ficha ("En pesos" / "En dólares"): el gráfico la anota (`fijarMonedaVista`) y "★ Seguir" la guarda con el activo. El aviso lo dice ("Seguís Bitcoin en dólares"). Si la ficha no tiene selector, va en la moneda del activo (bonos en dólares; el resto en pesos).
- **La lista muestra cada uno en su moneda.** El servicio de precios ahora trae también la otra moneda: CEDEARs con su especie en dólares, bonos con su especie en pesos, cripto con su precio en dólares; acciones y LECAPs pasadas al dólar MEP. La variación en la otra moneda compone la del activo con la del MEP del día. Los que se siguieron antes de este cambio quedan en la moneda del activo.
- Probado: BTC (en dólares, como abre la ficha) → US$ 63.936; ETH en pesos → $ 3.039.900; GGAL en dólares → US$ 2,61; AL30 → US$ 47,50.
- **Cripto con variación en la lista:** BTC, ETH, USDT y USDC no mostraban variación. Ahora llevan la de las últimas 24 h de Binance, como su ficha: BTC y ETH en dólares, de su par contra USDT; en pesos, esa compuesta con la del dólar cripto (USDT/ARS); USDT y USDC, la de su par en pesos (`binance.ticker24h`).
- **Scroll con la lista abierta (compu):** el panel quedaba abierto pero se iba con la página, y la rueda, al llegar al final de la lista, seguía bajando la página de atrás. Ahora, mientras la lista está abierta, la página queda quieta (como con el calendario) y la rueda mueve solo la lista; se cierra con un clic afuera o Esc. En el celular ya andaba bien (sube desde abajo y bloquea la página).
- **Gráfico del Merval los fines de semana:** salía una línea plana y una variación que no era la real (−0,26 % en vez de −0,24 %). Yahoo publica puntos los sábados y domingos, todos con el último cierre, y el código los tomaba como una rueda. Además, el cierre oficial de BYMA llega un rato después de las 17 h y se usaba el último dato de la rueda. Ahora solo cuentan los días hábiles con movimiento, la línea termina en el cierre oficial y la base es el cierre oficial de la rueda anterior (`ultimaRueda`, con un test nuevo).
- **De paso, cripto en Mercados:** las tarjetas de BTC y ETH mostraban en dólares la mediana de los exchanges argentinos, que cotizan con sobreprecio (BTC US$ 63.976 contra US$ 60.906 en Binance). Ahora usan el precio de Binance, como la ficha y como dice Metodología (`binance.precioActual`, caché de 15 s). Los exchanges en dólares quedan de respaldo si Binance no responde. El precio en pesos no cambia (mediana de los exchanges, que ya coincidía).

### Decisiones para revisar
1. **Acciones y LECAPs en dólares, al MEP:** no tienen especie en dólares con precio propio, así que se dividen por el MEP del momento.
2. **Mismo activo en las dos monedas:** se sigue una sola vez. Para cambiarle la moneda, dejás de seguirlo y lo volvés a seguir mirando la otra.

---

## Rediseño: la home como una historia (rama `rediseno`, sin subir todavía)

> Pedido de los fundadores (17/11/2026): llevar el diseño al nivel de moahu.com.ar, Apple y Whoop. La parte de producto de la home se cuenta como una historia por secciones, con una idea por sección y componentes reales en modo demo.

**Estado:** la home completa está hecha.
- La portada, la cinta, el comparador y las 8 escenas, cada una con dos rondas de revisión con capturas en 375 y 1440 px, dark y light.
- El resto de las páginas ya tiene la base nueva (tipografías, colores, botones, nav y solapas), pero todavía no su rediseño de composición.
- Capturas y videos de cada escena: `.shots/narrativa/`.

**Regla de movimiento:** cada animación empieza con algo que pasa (scrolleás o tocás), llega a su lugar y frena. Nada se mueve en loop. Está en DISENO.md §7.

**Técnica:**
- GSAP + ScrollTrigger para todo lo atado al scroll, y Motion para los botones y las solapas.
- Lenis (scroll suave) solo en la home.
- Las escenas son HTML de servidor. Un "director" de cliente muy chico les conecta la coreografía, y GSAP se carga cuando el navegador queda libre, así no compite con la carga de la portada.
- Las escenas largas usan `position: sticky` dentro de un contenedor alto (no el *pin* de GSAP), así no hay saltos de layout.
- Solo se animan `transform` y `opacity`, y las escenas fuera de pantalla no se dibujan (`content-visibility`).
- Con movimiento reducido, cada escena ocupa su alto natural y aparece con un fundido de 120 ms.
- Sin JavaScript se ve todo en su estado final.

### Cómo se lee la home de arriba a abajo

| # | Sección | La idea en una frase | Qué componente real usa | Coreografía (qué entra, desde dónde, cuándo y dónde frena) |
|---|---|---|---|---|
| 0 | **La foto de hoy** (portada) | "Hoy el dólar MEP está a **$ X** y tu plata rinde hasta **Y %** sin plazo." El titular es la respuesta | Cotización MEP y mejor tasa sin plazo (en píldoras verde y celeste dentro del titular), oficial y brecha, tasa a 30 días y "qué pasó hoy" (todo real) | **Al cargar:** el titular sube palabra por palabra (70 ms entre palabras) y después llegan los tres datos de abajo. Frena. **Es lo único que se mueve sin que hagas nada.** |
| — | **Cinta de cotizaciones** | Los números del día, de un vistazo | Las cotizaciones reales | Banda amarilla inclinada. **Solo avanza mientras scrolleás** y frena cuando parás. |
| — | **¿Dónde rinde más tu plata?** | La herramienta | El comparador real | Sin coreografía: es una herramienta y tiene que estar quieta y lista. Va sobre una lámina invertida. |
| 1 | **El problema** | "Tu plata está repartida y no sabés si rinde." | 6 lugares de la cartera de ejemplo con su monto (rotulado) | Las fichas **entran desde los bordes** a posiciones desordenadas e inclinadas, con un "¿rinde?" donde iría la tasa. Al 50 % aparece el total. Frena. |
| 2 | **La respuesta** | "Todas las tasas, en la misma cuenta." | La mejor opción real de cada tipo, en TEA y en pesos por mes | Lámina celeste. Las barras **crecen hasta su TEA en desorden** y los números cuentan con ellas. Al 42 % las filas **se reordenan de mayor a menor** y aparece "La más alta". Frena al 75 %. |
| 3 | **El dólar** | "El dólar más barato, app por app." | Ranking real de USD con comisiones | Cada proveedor **llega desde la derecha a su precio** sobre una regla común. Después aparece la guía del más barato y el ahorro contra el más caro **se arma número por número**. Frena. |
| 4 | **Tu cartera** | "¿Le ganaste a la inflación y al dólar?" | Análisis real de la cartera de ejemplo contra IPC y MEP, en base 100 (rotulado) | Lámina lila. Las tres líneas **se dibujan de izquierda a derecha**; al 52 % aparecen las etiquetas y al 62 % los veredictos, que cuentan hasta su valor. Frena. |
| 5 | **Alertas** | "Te avisamos antes." | 3 alertas de ejemplo evaluadas con los datos de este momento | Las alertas **bajan una por una como notificaciones** (al 14, 30 y 46 %). La que se cumple hoy es verde y marca "Se cumple hoy". Frena. |
| 6 | **Macizo o hueco** | "La misma plata, dos destinos." | $ 1.000.000 por 12 meses: quieta contra puesta en la mejor tasa sin plazo, con la inflación del REM, en pesos de hoy (decimal.js) | Lámina invertida. **El scroll es el tiempo:** el contador va del mes 0 al 12; la "quieta" es un contorno que se achica (hueca) y la "puesta a rendir" se llena (maciza). La línea punteada marca lo que pusiste. Frena en el mes 12 con la diferencia. |
| 7 | **Confianza** | "Ningún número sin su fuente." | Las 6 fuentes con su estado real ahora (En vivo, Demorado, Cierre, Sin respuesta) | Las filas entran escalonadas y cada una prende su estado. Al lado, tres reglas. En mobile la escena fluye (no es pegajosa) porque no entra en una pantalla. Frena. |
| 8 | **Cierre** | "Empezá gratis." | Botones reales a Cartera y Alertas | Lámina sol que **sube** mientras entra; el titular gigante se asienta (0,9 → 1) y llegan los botones. Frena. |

**Qué salió de la home:** el bento "El mercado de un vistazo". Su contenido quedó repartido en la historia: el ranking del dólar en la 3 y las tasas en la 2. El riesgo país y los eventos siguen en /bonos y en la barra de pulso.

### Rendimiento medido (build de producción, 17/11/2026)

- **Scroll en un celular medio** (CPU 4× más lenta, 375 px): **60 fps de mediana en las 8 escenas**. Entre el 2 % y el 8 % de los cuadros tarda más de 33 ms, y "La respuesta" es la más pesada porque cuenta cinco números a la vez. Hay que confirmarlo en un teléfono real: el navegador de prueba dibuja sin placa de video.
- **Saltos de layout (CLS): 0** en todas las escenas (0,0006 en "La respuesta").
- **Lighthouse mobile** (tres corridas): performance **76–81**, accesibilidad **100**, LCP simulado 3,7–3,9 s, TBT 330–490 ms. Antes del rediseño era 76–84: quedamos igual. El LCP sigue arriba de la meta de 2,5 s. Lo que más pesa es hidratar el comparador y la nav en un celular lento.

### Decisiones del rediseño para revisar

1. **El titular de la portada es la respuesta del día con los números adentro**, en vez de un eslogan. Si el dato falla, la frase se adapta ("mirá dónde rinde más tu plata").
2. **Cada color de tarjeta tiene un tema fijo:** verde para el dólar, celeste para las tasas, lila para la cartera, sol para lo del día y coral para la inflación. Está en DISENO.md §1 y §3.
3. **Las etiquetas dejaron de ir en mayúsculas** en todo el sitio, y no resaltamos una sola palabra del titular en otro color. Son dos marcas típicas de "hecho por IA".
4. **El punto "En vivo" late una sola vez** y queda quieto, por la regla de nada en loop.
5. **"Macizo o hueco" compara contra la plata quieta en la cuenta** (0 %), no contra el plazo fijo. Es el caso más común y el más claro.
6. **La escena de la cartera muestra el resultado real de la cartera de ejemplo aunque pierda contra la inflación** (hoy: −11,6 %). No la maquillamos.
7. **"Empezá gratis":** hoy no hay planes pagos activos. Si se lanza un plan pago, hay que revisar ese texto.
8. **El plugin `frontend-design` no se pudo instalar desde la terminal** (la CLI responde "not found" aunque está en el catálogo). Seguí la guía de la skill leyéndola directo del catálogo descargado.

### Segunda tanda (rama `rediseno-2`)

- **Imágenes de compartir rediseñadas:** fondo tinta, wordmark nuevo y la cifra en una píldora del color de su tema. Aplica a Inicio, Dólar, Pesos y los resultados de las calculadoras.
- **Encabezados de color en las demás páginas:** se probaron (láminas con el color de cada sección) y **se descartaron** por pedido de los fundadores. Las páginas internas quedan con su encabezado anterior.
- **LCP:**
  - El LCP **real** medido en la home es **0,38–0,48 s**.
  - El de 3,5–3,7 s es la estimación de Lighthouse para un celular lento con 4G lenta.
  - Se probó apagar la animación del titular y no cambia nada.
  - Se achicaron los datos que viajan al comparador; performance quedó en 76–83.
  - Lo que queda es el costo de hidratar React en ese celular simulado.

### Lista de cambios pendientes (17/11/2026): puntos 1, 4, 5 y 7

- **1. Cinta de cotizaciones:** ahora gira sola y continua, como la franja de rulo.com.ar. Es la única excepción a la regla de "nada en loop" (anotada en DISENO.md §7). Con movimiento reducido queda quieta.
- **4 y 5. Logos de apps, bancos y activos:**
  - Cubre 69 proveedores (bancos, billeteras, exchanges, brokers) y 93 activos (CEDEARs, acciones y cripto).
  - Se bajan una sola vez con `python scripts/logos.py` y viven en `public/logos/`, así la web no depende de un servicio externo.
  - Si una marca no tiene un logo usable, sigue el monograma de dos letras.
  - **Segunda pasada (logos manuales):** se sumaron logos oficiales de Wikimedia Commons, revisados uno por uno. Son los de Macro, ICBC, Banco Provincia, Banco Ciudad, Credicoop, Tesoro Nacional (escudo), YPF, AMD, Boeing, Costco, TSMC, ExxonMobil, Loma Negra, Molinos, Morixe, Autopistas del Sol y Comercial del Plata.
    - En los logos anchos se recortó solo el símbolo, para que se lean a 28 px.
    - Quedaron **75 proveedores y 106 activos con logo**.
    - Se descartaron los candidatos que eran de otra empresa, y los que son solo texto chico (Berkshire y los ETF de State Street).
    - Las fuentes originales están en `assets/logos-fuente/` (`python scripts/logos_manuales.py` las baja; `python scripts/logos.py` arma todo).
  - **Siguen sin logo** (no hay versión pública de calidad): Prex, Personal Pay, Carrefour Banco, CMF, Piano, Julio, Masventas, Meridian, Bibank, Banco Andina, Dino, Allaria, Adcap, SBS, CryptoMarket, Banexcoin, Saldo, Plaza Cambio, Tría Cambio, Bytelime, Peanut, Vibrant, Eluter, Plus Crypto, Berkshire, los ETF SPY/DIA/XLE y 9 acciones chicas del panel general. Lo natural es pedirles el kit de marca cuando arranquen los acuerdos.
  - **Para revisar:** son los íconos oficiales de cada sitio, usados para identificar a cada empresa. Antes de lanzar conviene confirmar que no hay problema de marcas.
- **7. Sin atajos de teclado a la vista:** se sacaron el "⌘K" de la barra, el "esc" y la línea "↑↓ para moverte / ↵ para abrir" del buscador. El teclado sigue funcionando para quien lo use.

### Noticias (etapa 1, 17/11/2026, rama `noticias`)

**Qué es:** una página nueva, **/noticias**, con las noticias económicas y financieras de los principales medios.
- La noticia más importante del momento va destacada arriba: la que más medios cubren y cuyo título habla de un mercado. Las notas de rutina ("a cuánto cotiza hoy") no compiten por ese lugar.
- Debajo, todo por día y hora, con el logo del medio, a qué mercado pertenece y qué empresas menciona.
- Cuando varios medios cuentan lo mismo, se muestra una sola vez con "También en…".
- Filtro por mercado: Dólar, Tasas y pesos, Bonos y deuda, Acciones y CEDEARs, Cripto y Economía.
- **Por decisión de los fundadores, no hay noticias en el Inicio**, y la página se llama "Noticias", no "Último momento".

**Medios:** Infobae, La Nación, Ámbito, El Cronista, iProfesional y Bloomberg Línea (RSS públicos, verificados el 17/11/2026, todos respondieron).
- Se actualiza cada 5 minutos con el mercado abierto y cada 15 fuera de hora.
- Si un medio falla, se muestran los demás y se avisa cuál no respondió.

**Cómo funciona:**
- La clasificación por mercado, la detección de empresas y la agrupación de duplicados están en `src/lib/noticias/` y tienen 13 tests.
- Una nota que solo nombra una empresa al pasar no entra.

**Decisiones para revisar:**
1. **Seeking Alpha no se usa:** su feed dice expresamente que es solo para uso personal y prohíbe publicarlo. MarketWatch y CNBC tampoco, por la misma razón. Para noticias internacionales en inglés hace falta una licencia o un servicio pago (Finnhub, Marketaux).
2. **Bancos argentinos:** ninguno publica sus informes de research en un formato que se pueda tomar automáticamente. Se pueden sumar si se consigue acceso.
3. **BCRA, CNV e INDEC:** no tienen RSS. Los comunicados del BCRA y los hechos relevantes de la CNV necesitan su propio adapter (etapa siguiente).
4. **Qué mostramos de cada nota:** solo el título, un extracto de hasta 220 caracteres que el medio publica en su feed, la hora y el link. La nota completa queda en el sitio del medio. Conviene confirmarlo con un abogado antes de lanzar.

### Gráficos de cada activo (18/11/2026, rama `graficos`)

- **Variación de hoy siempre visible** al lado del precio ("▲ 1,84 % hoy"), además de la del período elegido ("−36,78 % en el año"). En cripto es "en 24 h".
- **Área, Línea o Velas**, a elección. El sitio recuerda la elección de cada persona en su navegador.
  - Las velas usan apertura, máximo, mínimo y cierre reales: acciones y CEDEARs (en pesos y en dólares MEP), bonos (en dólares y en pesos) y BTC/ETH.
  - En 5 años y Máx, una vela por semana.
  - El dólar, la brecha y las tasas solo tienen el cierre de cada día: ahí hay Área y Línea, sin velas inventadas.
- **"1D" con el recorrido del día, solo en cripto:** BTC y ETH en dólares y en pesos, y USDT en pesos. Son las últimas 24 h en velas de 5 minutos, de Binance (verificado el 18/11/2026), con caché de 1 minuto.

**Decisión pendiente:** "1D" para acciones, CEDEARs y bonos. data912 no tiene recorrido del día (lo verificamos). Hay dos caminos:
1. Guardar nosotros el precio cada 5 minutos durante la rueda. Necesita la base de datos de la v2 y arranca vacío.
2. Contratar una fuente intradiaria: Matba Rofex/Primary para Argentina, o un servicio pago para EE.UU.

### Lo que falta del rediseño

- Rediseñar el cuerpo de cada página (cifra héroe, tablas y gráficos) con la misma profundidad que la home, empezando por /dolar.
- Probar el scroll en un teléfono real (Android de gama media).

---

## Dónde comprar y las comisiones de los brokers (punto 29, rama `brokers-comisiones`, 22/11/2026)

> Pedido de Benja: que, como en el dólar, en acciones, CEDEARs, bonos y opciones aparezcan los brokers para comprar, con sus comisiones. De cuatro ideas dibujadas eligió dos: "Dónde comprar" en cada ficha y una página con todas las comisiones.

- **"Dónde comprar {ticker}" en cada ficha** de acción, CEDEAR, bono y letra, y "Dónde operar opciones" en Opciones. Los brokers van del más barato al más caro para el monto que pongas, con lo que te cobra cada uno, IVA incluido.
- **Mercados → Brokers** (`/mercados/brokers`), solapa nueva. Muestra:
  - las comisiones por tipo (acciones y CEDEARs, bonos, letras y opciones);
  - el monto, y el plazo para las letras;
  - el plan que se tomó de cada tarifario, la custodia, el link al tarifario y las notas (comisiones más bajas por volumen, planes pagos).
- **Los datos** (`data/ar/comisiones-brokers.ts`): los tarifarios oficiales de cada broker, leídos el 22/11/2026, con su link. Es lo que paga una persona que opera online y recién abre la cuenta.

  | Broker | Acciones y CEDEARs | Bonos | Letras | Opciones |
  |---|---|---|---|---|
  | Cocos | 0,45 % + IVA | 0,45 % | 1,5 % anual | 1 % + IVA |
  | IOL | 0,5 % + IVA | 0,5 % | 0,20 % | 0,5 % + IVA |
  | Balanz | hasta 0,5 % + IVA | hasta 0,5 % | hasta 0,10 % | hasta 0,5 % + IVA |
  | Bull Market | 0,5 % + IVA | 0,5 % | 0,25 % | 0,5 % + IVA |
  | PPI | 0,6 % + IVA | 0,6 % | 0,20 % | 1 % + IVA |

  Allaria, SBS y Adcap se sumaron el 23/11/2026, con los logos de Bull Market y Adcap (ver la sección de arriba).
- **Cálculo** (`src/lib/calculos/comisiones.ts`, 6 tests):
  - lo que cobra cada broker es monto × comisión × (1 + IVA), con IVA solo en acciones, CEDEARs y opciones;
  - las letras de Cocos se prorratean por los días que le quedan;
  - los tests usan los tarifarios cargados, así que también avisan si un dato queda mal.
- **Los derechos de mercado de BYMA no entran en el orden:** son iguales en todos los brokers. Van como nota, con los valores que publican los tarifarios. No coinciden del todo entre sí (IOL: 0,05 % + IVA en acciones; Bull Market: 0,070 %) y no pudimos confirmar el de BYMA.
- Sección "Comisiones de los brokers" en Metodología. Revisado en 1366 px (oscuro) y 375 px (claro).
- **Comparar sigue siendo una solapa** (Benja la había sacado; Nico pidió dejar todas, 23/11/2026). Las solapas de Mercados quedan: CEDEARs, Acciones, Bonos, Cripto, Opciones, Comparar, Inversores y Brokers. `SectionTabs` conserva la opción `sinSolapa` por si una página de la sección no tiene solapa.

### Para revisar
1. **Actualizar los tarifarios cada tanto:** los brokers los cambian. Cada uno tiene su fecha de lectura y su link.
2. **"Hasta" de Balanz:** su tarifario publica máximos, y se toman esos.
3. **Cocos y las letras:** cobra 1,5 % anual prorrateado. Para una letra corta es barato y para una larga es el más caro, por eso el orden cambia según el plazo.

---

## Vuelve "Siguiendo", como un botón debajo del calendario (punto 18, rama `siguiendo`, 22/11/2026)

> El 19/11 se sacó la lista de Siguiendo porque arriba bajaba la página y al costado tapaba. Benja propuso ponerla debajo del calendario; de las opciones dibujadas (fila con los seguidos, botón, franja, filtro en las tablas) eligió el botón.

- **"★ Seguir" en cada ficha** (acciones, CEDEARs, bonos, LECAPs y cripto), al lado de "Avisame". Al tocarlo pasa a "★ Siguiendo" y un aviso ofrece ir a Mercados.
- **En Mercados, "★ Siguiendo · N"** debajo de "Calendario", en todas las solapas.
  - En la compu, uno arriba del otro; en el celular, uno al lado del otro.
  - Si no seguís nada, no aparece.
- **Al tocarlo, la lista de tus seguidos:** logo, ticker, nombre, precio y variación de hoy. Toda la fila lleva a la ficha y la cruz lo deja de seguir.
  - En la compu, un panel debajo del botón; en el celular, sube desde abajo.
  - Los precios se piden al abrir (o al pasar el mouse por el botón) y, mientras está abierta, cada 30 segundos (`/api/precios`).
- **Se guarda en el navegador,** en la misma base que antes del 19/11 (`rinde-favoritos`): quien había seguido algo lo vuelve a ver. Los grupos no vuelven.
- Revisado en 1366 × 768 (oscuro) y 375 px (claro), siguiendo y dejando de seguir activos reales.

### Para revisar
1. **La cripto no muestra la variación del día** en la lista: el servicio de precios no la trae para cripto (lo mismo pasa en las alertas).

---

## Calendario del mes en Mercados (punto 26, rama `calendario-mes`, 21/11/2026)

> Pedido: en vez de la semana arriba de Mercados, un botón chico "Calendario" que abra el mes entero en una ventana grande en el medio, con el mismo contenido. Benja eligió esta opción (la A) entre cuatro maquetas.

- **El botón:** "Calendario", con su ícono, sin números. Ocupa el lugar de la semana, que se sacó (`semana.tsx` y `semana-cliente.tsx`).
- **En la compu:** una ventana en el medio que usa casi todo el alto de la pantalla (hasta 1160 × 880 px, con 12 px de borde). Arriba, una sola fila con el mes, las flechas, los filtros y cerrar.
  - La grilla del mes de lunes a viernes. **Se ve siempre entera, sin deslizar:** las semanas se reparten el alto.
  - En cada día, arriba el número con hasta 3 logos de las empresas que presentan resultados ("+N" si hay más). Hoy, resaltado.
  - Debajo, lo que entra según el alto de cada semana:
    - con lugar (102 px o más): dos eventos escritos con su punto de color, y "+N más";
    - más justo: uno y "+N";
    - muy justo (menos de 62 px): solo puntos de colores al lado del número.
  - Todo lo demás se ve en el detalle del día.
  - Medido día por día, sin nada cortado ni deslizable: 1440 × 900 (152 px por semana), 1366 × 768 (126), 1280 × 680 (108), 1100 × 560 (75, un evento) y 1024 × 460 (55, puntos).
  - Al costado, el detalle del día elegido en filas grandes: bandera, qué es, a qué hora y el link a su página.
  - Flechas para cambiar de mes y Esc para cerrar; al cerrar, el foco vuelve al botón.
- **En el celular:** sube desde abajo (el mismo panel que las alertas y la cartera). El mes en números con puntos de colores, y abajo la lista del día. Los días son botones de 48 px, fáciles de tocar.
- **Filtros:** por tipo (datos, tasas, empresas, bonos y letras, opciones) y por país (Argentina, EE.UU.). Los feriados se ven con cualquier tipo, porque explican por qué ese día no hay nada.
- **Colores:** un color por tipo, el mismo en los filtros, la grilla y el detalle. Son los categóricos del sitio, más oscuros en el tema claro.
- **Datos:** los mismos de la semana (INDEC, Fed, Nasdaq, feriados, opciones de GGAL, pagos de bonos y LECAPs), semana por semana. Si una semana falla, el mes se muestra igual.
  - `/api/calendario?mes=AAAA-MM`: se puede ir un mes para atrás y dos para adelante.
  - El mes se pide recién al abrir (o al pasar el mouse por el botón), y después se trae el siguiente de fondo. La primera vez que se pide un mes tarda unos segundos; después queda en caché.
- **Cálculo** (`src/lib/calendario/mes.ts`, 5 tests): las semanas que cubren cada mes, el mes que se muestra al abrir, los meses permitidos y los filtros.
- Revisado en 1440, 1366 × 768 y 375 px, oscuro y claro.

### Para revisar
1. **Se sacó la semana a la vista:** ahora hay que tocar el botón para ver qué pasa. Era lo que pedía el punto 26; si se extraña, el botón puede decir el próximo evento ("Mañana · Inflación").
2. **Hasta dos meses para adelante:** más allá, las fuentes casi no publican fechas.

---

## Escenas de la home que no entran en la pantalla (rama `home-escenas-sin-fijar`, 20/11/2026)

> Benja vio que en su notebook el título "El dólar más barato, app por app." quedaba cortado al terminar la tarjeta celeste de tasas. Un primer arreglo achicaba los títulos en pantallas bajas y se descartó: no quería tocar el diseño.

- **Qué pasaba:** cada escena queda fija una pantalla de alto mientras corre su animación. Si el contenido es más alto que la pantalla, se corta arriba y abajo, o queda debajo del menú.
  - A 1366 × 680 se cortaban "La respuesta", "El dólar", "Tu cartera" y "Macizo o hueco".
  - A 1366 × 768, las dos primeras.
  - En un teléfono chico (375 × 667), cinco escenas. En 375 × 812, el cierre de las tasas quedaba debajo de la barra de abajo.
- **Ahora:** cada escena mide su contenido. Si no entra, deja de quedar fija y fluye como una página común; nada se corta y el diseño es el mismo (mismos títulos, espacios y animaciones). Vuelve a medir al cambiar el tamaño de la ventana.
  - En 1440 × 900 o más no cambia nada: todas siguen fijas.
- **La animación en ese modo:** arranca cuando la escena asoma y termina con su centro en el centro de la pantalla. Así se ve completa (por ejemplo, las tasas ya ordenadas) mientras el título todavía está a la vista.
- **Código:**
  - `SiNoEntra` (`src/components/escenas/si-no-entra.tsx`) marca la escena con `data-bajo`.
  - El CSS la suelta (`globals.css`). Sin `content-visibility`, para que la página no salte al llegar.
  - El director usa el recorrido fluido y recalcula los recorridos si una escena cambia de modo.
- **Lo que se pierde en esas pantallas:** el efecto de escena pegada. En las grandes sigue igual.

---

## DolarApp ahora es ARQ, con su logo (rama `logo-arq`, 21/11/2026)

- CriptoYa publica "dolarapp" en USDC, pero no estaba en nuestra lista de proveedores: salía con iniciales y el nombre armado del id. DolarApp pasó a llamarse **ARQ** el 2/3/2026 (misma empresa, DolarApp Inc., y misma app; sitio arqfinance.com).
- Ahora es "ARQ (ex DolarApp)", billetera que opera 24/7, con el ícono oficial de su app en el App Store de Argentina ("ARQ: Finanzas Globales", id 1567954123, anotado en `assets/logos-fuente/proveedores/app-store.json`).
- **De paso, en la ficha de cada bono:** en "¿Cuánto cobrás y cuándo?", la barra de scroll de la lista de pagos se montaba sobre la columna de capital (en los bonos largos, como el GD46). El encabezado pasó adentro de la lista, fijo arriba, para que las columnas queden alineadas con o sin barra, y hay un margen a la derecha para la barra.

---

## Estrategias de opciones en inglés y las más usadas (punto 27, rama `estrategias-ingles`, 21/11/2026)

> Pedido: los nombres de las estrategias en inglés y sumar las que más se hacen.

- **De 7 a 17 estrategias**, con el nombre en inglés en el botón y, en la explicación de abajo, el nombre de acá ("Covered Call" → "Lanzamiento cubierto: …"; "Long Straddle" → "Cono comprado: …").
- **Agrupadas por lo que esperás del precio:**
  - Si creés que sube: Long Call, Covered Call, Short Put, Bull Call Spread, Bull Put Spread.
  - Si creés que baja: Long Put, Bear Put Spread, Bear Call Spread.
  - Para cubrir tus acciones: Protective Put, Collar.
  - Si se va a mover mucho: Long Straddle, Long Strangle.
  - Si va a quedar quieto: Short Straddle, Short Strangle, Iron Condor, Iron Butterfly, Butterfly.
- Cada una se arma sola con las bases más cercanas al precio y los precios de las puntas, como antes; después se puede cambiar cada pata. Probadas las 17 con GGAL a $ 4.550: ganancia y pérdida máximas y equilibrios coherentes con cada estrategia, sin errores.
- No se sumó el **calendar spread**: usa dos vencimientos y la calculadora trabaja con uno.

### Decisiones para revisar
1. **Nombres en inglés en los botones** (pedido), aunque el resto del sitio esté en castellano: el nombre de acá queda en la explicación, para quien lo conozca así.
2. **Las estrategias con ventas descubiertas** (Short Put, Short Straddle, Short Strangle) piden garantía en el broker; la calculadora ya avisa cuando hay ventas sin cubrir.

---

## Precios que se actualizan solos y el Merval en Acciones (puntos 20 y 22, rama `en-vivo-merval`, 20/11/2026)

> Pedido: que las cotizaciones cambien todo el tiempo, sin recargar ni cambiar de sección, con colores cuando se mueven (sin el indicador "En vivo"). Y en Acciones, cambiar el promedio del día por una tarjeta del Merval como las de Wall Street.

- **Sin recargar:** Mercados (todas las solapas), Dólar, LECAPs y las fichas de cada activo vuelven a pedir sus datos cada 15 segundos mientras la pestaña está a la vista (`RefrescoEnVivo`, con `router.refresh`). Lo que la persona está haciendo (filtros, orden, búsqueda, lo que escribió) queda igual. La barra de arriba (MEP, oficial, riesgo país) pasó de 1 minuto a 15 segundos.
  - Para que haya algo nuevo cada vez, esas páginas se regeneran cada 15 s y el caché de dólar y mercado bajó de 60 s a 15 s en horario. data912 renueva sus precios cada 30 s, así que un precio llega con hasta ~45 s de atraso sobre data912 (que a su vez tiene la demora de BYMA).
  - El Inicio no se refresca solo (salvo la barra de arriba): la historia animada se re-armaría con cada cambio y el scroll ya tiene un problema anotado (punto 3).
- **Destello:** cuando un precio cambia, se marca un segundo con fondo verde si subió o rojo si bajó, y en las cifras grandes los dígitos ruedan al valor nuevo. Está en las tablas de CEDEARs, acciones, bonos y ONs (también en el celular), cripto, los dólares, Dónde comprar, la ficha y las tarjetas de Wall Street y del Merval. En la ficha sigue al último precio, no al que se ve al pasar el cursor por el gráfico.
- **Merval:** el S&P Merval dejó de existir el 16/10/2026: desde el 19/10 es el **MSCI Merval**, con base 100.000 (por eso Yahoo `^MERV` y Ámbito quedaron congelados en 2.848.945). El nuevo está en Yahoo como `^768692-ARS-STRD` (pesos) y `^768692-USD-STRD` (dólares), al minuto. Verificado el 20/11/2026: 80.122 puntos, −0,8 % en el día; contra el 16/10 bajó ~20 %, en línea con GGAL (−22 %), YPF (−31 %), Pampa (−18 %) y Macro (−13 %) en data912. BYMA Open Data no respondió (timeout).
  - La tarjeta: variación en pesos grande, los puntos y la variación en dólares abajo, y el recorrido de la rueda al costado (5 minutos, verde o rojo). Antes de que abra el mercado muestra la rueda anterior. Si Yahoo no responde, no se muestra y la tabla sigue igual.
  - Función pura `ultimaRueda()` en `adapters/yahoo.ts`, con 3 tests.

### Decisiones para revisar
1. **15 segundos:** es el mínimo que tiene sentido con data912 (30 s). Cada página abierta pide al servidor 4 veces por minuto; con muchas visitas, en Vercel conviene mirar el consumo (las páginas se sirven del caché, así que muchas personas comparten la misma regeneración).
2. **Yahoo para el Merval** (como para Wall Street): no es una API oficial; revisar sus condiciones antes del lanzamiento comercial. La alternativa oficial (BYMA Open Data) no respondió.

---

## Logos y gráficos para muchos más activos (tarea 19, rama `logos-y-graficos`, 19/11/2026)

> Pedido de Benja: muchos activos seguían sin logo o sin gráfico.

- **Logos: de 106 a 281 activos.** Se sumaron 175 (CEDEARs, ETF y acciones argentinas), con el mismo método de siempre: el ícono oficial del sitio de cada empresa. El sitio sale de Wikidata (la empresa con ese ticker en NYSE o Nasdaq); los ETF, de su emisora (iShares, Vanguard, VanEck, ProShares…); las argentinas, verificadas a mano con el título de su sitio. Todos revisados a ojo en una hoja de contactos.
  - Como en esta compu no hay Python, se bajaron con un script de Node equivalente (sin dependencias nuevas). Los dominios quedaron anotados en `scripts/logos.py` para que el script de siempre los mantenga.
  - **Siguen con monograma (46):** las que solo tienen un ícono de 16 px o bloquean la descarga (Ford, Verizon, Cisco, 3M, UnitedHealth, Newmont, Berkshire, Nu…), los ETF de State Street (su logo es texto chico, ya descartado) y las argentinas que no pudimos verificar (Carlos Casado, Celulosa, Autopistas del Oeste, Rosenbusch, Polledo, Boldt Gaming). GCDI se descartó: su ícono es un cuadrado vacío. El paso siguiente sería sumarlos a mano desde Wikimedia Commons, como hizo Nico con los bancos.
- **Gráficos de los CEDEARs nuevos:** cuando data912 no publica la historia del CEDEAR (NBIS, NU, Robinhood, Rocket Lab, Booking, Cameco…), la ficha muestra el gráfico de la acción en Estados Unidos, en dólares (5 años, de Yahoo Finance, que ya usamos para Wall Street hoy), con una línea que lo aclara. También salen de ahí el rendimiento, el rango de 52 semanas, la volatilidad y la máxima caída, rotulados "en EE.UU.". Las acciones argentinas no tenían este problema: data912 tiene su historia.

- **Al juntarla con `main` (20/11/2026):** Nico había hecho el mismo punto en paralelo (rama `balances-cnv`, "Todos los logos que faltaban", más abajo). En los 167 activos que habíamos hecho los dos quedó el de Financial Modeling Prep, que es el logo completo y no el ícono del sitio (por ejemplo, IBM: el ícono de ibm.com es una abeja). De esta rama se sumaron los 8 que no estaban: Carboclor, Fiplasto, Dos Anclas, Juramento, La Anónima, Southern Copper, Semino y Xerox. Total: 467 activos con logo.

**Para revisar:**
1. **El gráfico de un CEDEAR nuevo es el de la acción en EE.UU.**, no el del CEDEAR en pesos (no hay de dónde sacarlo). Está aclarado debajo.
2. **Yahoo no es una API oficial** (igual que para Wall Street hoy): revisar sus condiciones antes del lanzamiento comercial.

---

## Logos de bancos y billeteras que faltaban (rama `logos-proveedores`, 19/11/2026)

> Benja vio a Prex, Banco Andina y Plaza Cambio sin ícono en "Dónde comprar", y pidió buscar también en Google.

- **14 proveedores más con logo (de 83 a 97):**
  - Con el **ícono oficial de su app** (App Store; en todos, la app la publica la propia empresa): Banco CMF, Banco Dino, Masventas, Meridian, Banco Piano, Carrefour Banco, Prex, Peanut, Vesseo (ex Vibrant) y Plus Crypto (la app de Plus, de Plus Fintech).
  - Plaza Cambio, Banco Julio y Andina Cambio: el símbolo de su logo, recortado del archivo de su propio sitio. CryptoMarket: su isotipo, de la foto de su cuenta oficial de X (@CryptoMKT).
- **Vibrant pasó a llamarse Vesseo** (misma empresa, Sunship, y misma app): ahora se muestra como "Vesseo (ex Vibrant)".
- Las fuentes quedan en `assets/logos-fuente/proveedores/` (con `app-store.json`, que dice de qué app sale cada uno), así que el script de logos los mantiene si se vuelve a correr.
- **"Banco Andina" no era un banco:** el "andina" de CriptoYa es **Andina Cambio**, una casa de cambio de Bariloche y Villa La Angostura (así lo nombran DolarClaro, CotizaYa y otros que toman el mismo dato). Se corrigió el nombre y el tipo.
- **Siguen con monograma (2):** Bytelime (es la agencia de cambio habilitada por el BCRA que opera el dólar oficial de Tienda Dólar, Buenbit y Manteca, sin una marca propia para el público: no sabemos de cuál es la cotización de CriptoYa, así que no ponemos un logo que podría ser de otro) y Adcap (su ícono es la palabra en letra chica, ilegible a 28 px).

---

## La home ya no muestra las fuentes (rama `portada-sin-fuentes`, 19/11/2026)

> Pedido de Benja: sacar de la portada la escena "Todo sale de fuentes públicas.". Quien quiera ver las fuentes las tiene en el pie de cada página y en /metodologia.

- Se sacó la escena de confianza (la lista de fuentes con su estado y los principios "Neutral", "Con la cuenta a la vista" y "Sin números de relleno"). La home pasa de "La misma plata, dos destinos" al cierre "Empezá gratis.".
- Se borró su componente y su coreografía, y la home dejó de pedir las cotizaciones del dólar, que solo usaba esa escena.
- Las fuentes siguen en el pie del sitio (con el link a la Metodología) y en /metodologia#fuentes.

---

## Comparar activos en el mismo gráfico (punto 23, rama `comparar-activos`, 19/11/2026)

> Pedido de Benja: poder poner acciones, CEDEARs y otros activos en el mismo gráfico, como "Comparar" en Google Finance.

- **Dónde:** Mercados → **Comparar** (`/mercados/comparar`), y un botón "Comparar" al lado de "Avisame" en la ficha de cada acción, CEDEAR, bono, Bitcoin y Ether.
  - Los activos elegidos viven en la URL (`?t=MELI,GGAL,SPY,BTC`), así una comparación se puede compartir.
  - Sin activos, ejemplos de un toque ("S&P 500 contra Nasdaq", "Bonar 2030 contra Global 2030"…). Con uno solo (como se llega desde la ficha), sugerencias para sumarle otro.
- **Qué se puede comparar:** hasta 5 entre CEDEARs, acciones argentinas, bonos en dólares, Bitcoin y Ether. Las LECAPs y los dólares cripto no, porque no tienen una historia de precios que sirva.
- **El gráfico:** todas las líneas arrancan en 0 % el mismo día, en pesos o en dólares MEP, de 1 mes a 5 años. Al pasar el cursor, la leyenda muestra cada valor en esa fecha.
- **La tabla de abajo:** rendimiento, máxima caída y volatilidad del período, y precio de hoy.
- **Números de las empresas:** si hay acciones o CEDEARs, PER, margen neto, ROE, crecimiento de ingresos, dividendo y fecha del último balance, lado a lado. Salen de los mismos balances que la ficha (SEC o CNV).
- **Bonos, rendimiento total:** el día de corte (el hábil anterior al pago), el precio de los Bonares y Globales cae lo que pagan, alrededor de 8 % dos veces por año. Comparar solo el precio daba que el AL30 "perdió 23 %" en dólares en el último año, cuando con los pagos cobrados quedó en +0,4 % (verificado a mano contra data912).
  - Ahora cada pago del cronograma (el mismo de la ficha) se reinvierte en el mismo bono ese día. El precio de hoy no cambia.
  - Función `conPagosReinvertidos()` en `src/lib/calculos/comparar.ts`, con tests.
- **Fuentes:** las mismas de cada ficha (data912, Binance). Para los CEDEARs que data912 no tiene, la acción en EE.UU. (Yahoo), con una nota. La fórmula de cada número está en Metodología.
- **De paso:** las solapas de sección en el celular ahora muestran la solapa activa al cargar. Antes la última quedaba fuera de la pantalla: pasaba con "Opciones" y ahora con "Comparar".
- 7 tests nuevos (`tests/comparar.test.ts`).
- Revisado en 1440 y 375 px, oscuro y claro. Las tablas anchas dejan fija la columna del nombre al deslizar, como en los balances.

### Decisiones para revisar
1. **Inicio común:** si un activo tiene menos historia que el período elegido (por ejemplo NVDA, cuya historia en data912 arranca en noviembre de 2025 por el cambio de ratio), todos arrancan ese día y una nota lo explica. La alternativa sería que cada línea arranque cuando puede, pero entonces dejan de ser comparables.
2. **Acciones y CEDEARs sin dividendos:** no tenemos los dividendos de todas. En las que pagan mucho, el rendimiento real es algo mayor. Lo dice la nota debajo del gráfico.
3. **El ROE de GGAL da 1,6 %** con los datos de la CNV (en la ficha da igual). Parece bajo para Galicia; vale revisarlo en `balances-cnv` (¿patrimonio de otro período o resultado de un trimestre solo?).

---

## El dólar implícito deja de ser la cifra principal de CEDEARs (rama `dolar-implicito-chico`, 19/11/2026)

> Pregunta de Benja: ¿importa tanto como para estar arriba de todo? Casi siempre es igual al MEP (hoy, 0,6 % menos), así que no cambia ninguna decisión.

- **Ya no es una cifra gigante:** es una línea arriba de la tabla ("Dólar implícito de los CEDEARs: $ 1.619,43 · 0,6 % menos que el MEP · mediana de los 30 más operados"). Wall Street hoy queda como lo principal y la tabla sube.
- **Aviso solo cuando importa:** si se separa 2 % o más del MEP, la línea pasa a ser un aviso de color (rojo si comprar CEDEARs en pesos sale más caro, verde si sale más barato) con el implícito y el MEP. Regla en `estadoDolarImplicito()` (`src/lib/calculos/activo.ts`), con test.

**Para revisar:** el umbral del 2 % (`UMBRAL_AVISO_IMPLICITO`). Es una diferencia que ya se nota en una compra; se puede subir o bajar.

---

## Balances de las acciones argentinas desde la CNV (rama `balances-cnv`, 19/11/2026)

> Pedido de los fundadores: los balances de las acciones argentinas estaban muy atrasados porque salían de la SEC (Galicia: marzo de 2025). Ahora salen de la CNV, al día, con la misma pantalla que los CEDEARs (anual y trimestral, gráfico, los tres estados y los números clave).

- **Fuente:** el formulario de estados contables de la Autopista de Información Financiera de la CNV.
  - La página de cada empresa (`cnv.gov.ar/SitioWeb/Empresas/Empresa/{cuit}`, unos 4 MB) lista sus presentaciones.
  - La vista pública de cada una (`aif2.cnv.gov.ar/presentations/publicview/{guid}`) trae el formulario en XML: período, cierre, consolidado o individual, **unidad** ("Millones de $" o "Miles de $": cambia según la empresa), cantidad de acciones y cada rubro con su código fijo.
  - Verificado el 19/11/2026 con YPF, Pampa, Banco Galicia, Grupo Galicia, Macro, Aluar, Cresud y Ternium. YPF, Aluar, Cresud y Ternium ya tienen el balance al 30/09/2026.
- **Tabla de empresas** (`data/ar/cnv.ts`): 57 empresas del panel líder y del general, con el CUIT que devuelve el buscador de la propia CNV, revisado contra la razón social. GGAL es Grupo Financiero Galicia (el holding), no el banco.
- **Cálculo** (`src/lib/calculos/balances-cnv.ts`, 8 tests): se arma el mismo resumen que con la SEC, así la pantalla es la misma.
  - Todo en dólares al oficial mayorista del día de cierre.
  - Los resultados vienen acumulados en el ejercicio. Cada trimestre se resta **en pesos**, con el acumulado anterior llevado por IPC a la moneda del cierre nuevo, y recién después se pasa a dólares. Restar ya en dólares deformaba el trimestre cuando el dólar saltó (YPF daba +76 % interanual en vez de +41 %).
  - Bancos con su propio mapa de rubros (sin "ingresos" ni deuda financiera, como con la SEC).
- **Estados completos:** las tablas de Resultados, Balance y Flujo de caja muestran todos los rubros del formulario de la CNV, en su orden oficial (YPF: 22, 34 y 4; Banco Macro: 24, 35 y 6), y no solo los que coinciden con las filas fijas de la SEC. Los bancos tienen los suyos (depósitos, préstamos, intereses, comisiones, incobrabilidad). Gastos y costos con signo negativo, como en el formulario. El flujo de caja de las empresas es corto porque el formulario solo trae los totales de operaciones, inversión y financiación (no la inversión en bienes de uso ni los dividendos).
- **Múltiplos** para las acciones argentinas: el precio de hoy en BYMA pasado a dólares al mayorista y la cantidad de acciones del formulario (PER, precio / valor libro, valor de empresa / EBITDA).
- **Respaldo:** si la CNV no responde, la ficha usa la SEC como antes (las que tienen ADR). Los CEDEARs siguen con la SEC.
- Para el código compartido con la SEC (`calculos/balances.ts`) se separaron en funciones los "últimos 12 meses" y los indicadores, sin cambiar resultados: los 17 tests de Benja siguen pasando.

### Decisiones para revisar
1. **Las acciones argentinas se muestran en dólares** (al mayorista de cada cierre), no en pesos. En pesos no se pueden comparar balances de distintas fechas, y así quedan igual que los CEDEARs.
2. **Mayorista y no MEP:** es el que usan las empresas para su contabilidad. En dólares MEP las cifras darían algo menores.
3. **La ganancia por acción por período no se muestra** (YPF dividió sus acciones por 10 en 2026 y la serie informada no es comparable). La de 12 meses sale de la ganancia / la cantidad de acciones de hoy.
4. **Los trimestres de empresas que llevan su contabilidad en dólares** (YPF, por ejemplo) también se reexpresan por IPC antes de restar; para ellas el ajuste correcto sería el tipo de cambio. La diferencia es chica salvo en trimestres con saltos fuertes del dólar.
5. **Cada empresa nueva** se suma a mano en `data/ar/cnv.ts` (con el buscador de la CNV). Quedaron afuera Grupo Financiero Valores, Importadora Patagonia e Introductora: la CNV no las encontró con un nombre inequívoco.

---

## Balances y resultados de las empresas (punto 14 de la lista, rama `balances`, 18/11/2026)

> En la ficha de cada CEDEAR y de cada acción argentina con ADR, debajo del rendimiento. Datos reales de la SEC (EDGAR), gratis, sin cuenta y de dominio público.

- **Cuatro cifras arriba:** ingresos y ganancia neta (últimos 12 meses o último ejercicio), con el crecimiento y el margen; PER (o, si no se puede, la rentabilidad sobre el patrimonio); dividendo (o flujo de caja libre).
- **Resultados trimestrales y anuales** (selector Trimestral / Anual): el último trimestre contra el mismo del año anterior, en una frase, y el gráfico de los últimos 8 trimestres (o 4 ejercicios): ingresos en gris y ganancia en verde, o en rojo por debajo del cero si fue pérdida.
- **Los tres estados contables completos**, en solapas, con una columna de variación interanual:
  - *Resultados:* ingresos, costo de ventas, ganancia bruta, investigación y desarrollo, gastos comerciales, ganancia operativa, EBITDA, intereses, ganancia antes de impuestos, impuestos, ganancia neta, margen, ganancia y dividendo por acción, acciones.
  - *Balance:* caja, inversiones de corto plazo, cuentas por cobrar, inventarios, activo corriente, bienes de uso, llave de negocio, intangibles, activo total, cuentas por pagar, deuda de corto y de largo plazo, pasivo corriente y total, deuda financiera, patrimonio.
  - *Flujo de caja:* de las operaciones, amortizaciones, inversión en bienes de uso, flujo libre, de inversión, de financiación, dividendos pagados y recompras.
- **Números clave**, en cinco grupos con una línea que explica cada uno: valuación (capitalización, valor de empresa, PER, precio/ventas, valor libro, EV/EBITDA, rendimiento del dividendo y del flujo libre), rentabilidad (márgenes bruto, operativo, EBITDA y neto, ROE, ROA), crecimiento (anual e interanual), salud financiera (liquidez corriente, prueba ácida, deuda neta, deuda neta/EBITDA, deuda y pasivos sobre patrimonio, cobertura de intereses) y accionistas (ganancia y dividendo por acción, payout, dividendos pagados, recompras, acciones).
- **Cálculos propios** en `src/lib/calculos/balances.ts`, con 17 golden tests sobre recortes reales de Apple, Coca-Cola, Mercado Libre y Galicia (`tests/fixtures/sec-*.json`). Metodología en /metodologia#balances. La SEC suma su línea en el pie del sitio.
- Probado con Apple, Coca-Cola, Nvidia, Mercado Libre, Nebius, Nu, TSMC, YPF y Galicia. SPY (ETF) y Aluar (sin ADR) no muestran la sección.
- La sección carga aparte (con un esqueleto del mismo tamaño): la ficha no espera a la SEC.

**Decisiones para revisar:**
1. **Fuente: la SEC.** Cubre los CEDEARs de empresas (no los ETF) y las argentinas con ADR (Galicia, YPF, Pampa, Macro, BBVA, Supervielle, Central Puerto, TGS, Telecom, Loma Negra, Edenor, Cresud e IRSA). Las demás acciones argentinas necesitarían la CNV, que no tiene una API: quedan sin balances por ahora.
2. **Las argentinas suelen estar atrasadas en la SEC** (Galicia: el último con datos es de marzo de 2025). Si el último balance tiene más de 15 meses, aparece un aviso que lo dice y explica que los nuevos están en la CNV. TSMC tampoco cargó su 2025 en formato de datos.
3. **Balances en pesos (ajustados por inflación):** solo se comparan ejercicios del mismo balance y no se muestran trimestres. Mezclar balances distintos daría crecimientos inflados.
4. **Múltiplos (PER, etc.) solo en empresas de EE.UU. con balances en dólares** (10-K): en un ADR un papel puede ser varias acciones, y en pesos el precio de hoy contra un balance viejo engaña.
5. **Se muestran los ejercicios de los dos últimos balances anuales** (unos cuatro años). Más atrás aparecían cifras de antes de reestructuraciones (Nebius cuando era Yandex) o mal cargadas en la SEC.
6. **La SEC pide un mail de contacto** en cada consulta. Usamos el de `site.contacto` (`info@donderinde.com.ar` desde el 27/11/2026).
7. **Bancos:** no informan "ingresos" como el resto; se muestran ganancia, patrimonio y rentabilidad, sin flujo libre, EBITDA ni deuda neta.
8. **Deuda financiera:** en US GAAP, la deuda de largo plazo con su porción corriente más los papeles comerciales; en IFRS, los préstamos y, si los informa aparte, los bonos. No incluye arrendamientos salvo que la empresa los sume en el mismo concepto (Coca-Cola).
9. **El trimestre de cierre de ejercicio y el flujo trimestral se derivan** restando acumulados (las empresas no los informan por separado). La ganancia por acción de ese trimestre queda vacía: no es una resta exacta.

---

## Todos los logos que faltaban (punto 19, 19/11/2026)

- **De 106 a 459 logos de activos.** Casi todos los CEDEARs que operan (392 de los 404 de hoy) y las acciones argentinas del panel general que se pudieron verificar. Fuente: el logo por ticker de **Financial Modeling Prep** (`financialmodelingprep.com/image-stock/{ticker}.png`, sin cuenta; si no lo tiene responde 404, así que nunca entra una imagen genérica). CEDEARs con su ticker de EE.UU.; las brasileñas con `.SA`; las argentinas con su ADR o con `.BA`.
- **De 6 a 147 logos de medios:** los que más aparecen en las noticias de los activos (Yahoo Finance, The Motley Fool, CNBC, CNN, Reuters, Bloomberg, WSJ, FT, Forbes, Barron's, Clarín, TN, Página/12…), en `scripts/medios.json`. En cada nota de Google Noticias el medio se identifica por su dominio ("cnbc.com"), que es el nombre del logo.
- **Bancos, billeteras y exchanges: de 75 a 83.** Allaria, Banexcoin, Bibank, Eluter, Personal Pay, Saldo, SBS y Tria, con el ícono grande de su sitio. Quedan con monograma los que no publican un ícono usable (Carrefour Banco, CMF, Julio, Piano, Prex, CryptoMarket y algunos más).
- **Logos claros sobre fondo oscuro:** varios logos vienen en blanco (IBM, Ferrari, Disney, UnitedHealth…). `scripts/logos.py` los detecta y los pone sobre fondo casi negro, para que se vean.
- **Revisados a ojo** con hojas de contacto. Se descartaron los que estaban mal (Fiplasto traía el logo de Mastodon y Rosenbusch el de WordPress), los genéricos (un cuadrado gris con una letra) y los de las especies cable (BA.C es Boeing en dólar cable, no Bank of America). Coca-Cola pasó del ícono de su sitio a su logo.
- Todo con `python scripts/logos_extra.py` y después `python scripts/logos.py`. Una empresa nueva toma su logo la próxima vez que se corren.

### Decisiones para revisar
1. **Financial Modeling Prep e icon.horse no son fuentes oficiales de logos.** Se bajan una sola vez y se sirven desde nuestro sitio, como los íconos de Google de antes. Los logos son marcas de cada empresa: se usan solo para identificarla.
2. **Prefiero el monograma a un logo dudoso:** unas 20 acciones chicas del panel general (Carlos Casado, Domec…) quedan sin logo hasta conseguir uno verificado. (Carboclor, Fiplasto, Juramento y Semino los sumó Benja en `logos-y-graficos`, verificados con su sitio.)

---

## Noticias en todos los activos (punto 21, rama `noticias-activos`, 19/11/2026)

> Pedido de los fundadores: faltaban noticias en muchos activos. Sumar más fuentes, sobre todo de EE.UU. (CNN, CNBC…). Todos los activos tienen que tener noticias, directas o del mercado que los afecta.

- **Fuente nueva: Google Noticias** (RSS de búsqueda, sin autenticación), en castellano (edición Argentina) y en inglés (edición EE.UU.). Verificada el 19/11/2026: "Nvidia" trajo 100 notas de 3 días con su medio (Reuters, CNBC, The Motley Fool…). Así entran CNN, CNBC, Reuters, Bloomberg, Barron's, Seeking Alpha y cientos más, sin tener que sumar los feeds de a uno.
- **Qué se busca** (`src/lib/data/servicios/noticias-activo.ts`):
  - CEDEARs: la empresa en inglés (`"Nvidia" stock`) y en castellano (`"Nvidia" acciones`). Con contexto, "Apple" encuentra la empresa y no la fruta.
  - ETF: el ticker.
  - Acciones argentinas: el nombre en castellano y, si tienen ADR, también en inglés.
  - Bonos: el ticker (`"AL30" bonos`). LECAPs: el ticker.
  - Cripto: Bitcoin, Ethereum, "Tether" stablecoin, "USDC" stablecoin.
- **Si hay menos de 4 notas que lo nombren**, se completa con las del mercado que lo mueve, en un bloque aparte ("Lo que lo afecta"): Wall Street, el Merval, el riesgo país, las tasas en pesos o cripto. En bonos, LECAPs y cripto, las notas generales de nuestros medios pasan a ese bloque.
- **Limpieza** (`src/lib/noticias/activo.ts`, 11 tests): sin páginas de cotización ni de gráficos, sin series de opciones, sin notas automáticas de compras de fondos y cambios de precio objetivo, y sin los sitios que solo publican eso (MarketBeat, TradingView y otros). La misma noticia en varios medios queda una, con "también en N medios".
- **En la ficha:** cada nota con su medio y la marca "En inglés" cuando corresponde.
- Probado con Nvidia, Apple, Coca-Cola, SPY, Mercado Libre, Nebius, Galicia, Aluar, Transener, Morixe, AL30, GD35, S30N6, Bitcoin y USDT: todos con noticias (de 2 a 8).

### Decisiones para revisar
1. **Google Noticias y los medios de EE.UU. no tienen una licencia comercial clara** para mostrar sus titulares (igual que los feeds de CNBC o Seeking Alpha que habíamos dejado afuera). Mostramos título, medio, hora y link, y la nota se lee en el sitio de cada medio. **Antes del lanzamiento comercial hay que revisarlo** o pasar a un servicio pago de noticias.
2. **Los titulares en inglés no se traducen.** Llevan la marca "En inglés".
3. **El link pasa por Google** (news.google.com) y de ahí a la nota original.

---

## Calendario de la semana (punto 15, rama `calendario-semanal`, 19/11/2026)

> Pedido de los fundadores: inspirado en el calendario de resultados de Earnings Whispers, pero también con datos como el IPC. Sin sección nueva: arriba a la derecha de Mercados. Semanal y con muy pocas palabras.

- **Dónde:** en el encabezado de Mercados, a la derecha del título (en todas sus solapas). En el celular va debajo de la bajada y se desliza de costado, arrancando en el día de hoy.
- **Qué muestra:** lunes a viernes. En cada día, en una o dos palabras con su bandera: datos del INDEC (IPC, EMAE, PBI, Balanza, Desempleo, Pobreza, Salarios), de EE.UU. (Inflación, Empleo, PCE, PBI), la Tasa Fed, feriados, pago de bonos en dólares, vencimientos de LECAPs y de opciones de GGAL. Abajo, los logos de las empresas que presentan resultados: primero las argentinas (ADRs), después las que tienen CEDEAR por tamaño, como mucho 4 por día (+N). Hoy resaltado; los días que pasaron, más claros.
- **Al tocar algo**, una línea con el detalle: "Jueves 19 · 16:00 h · Balanza: Comercio exterior de octubre · INDEC". Los datos de EE.UU. traen lo esperado y lo anterior (y lo que dio, cuando sale). Las empresas, si es antes de la apertura o después del cierre, con link a la ficha.
- **Flechas** para ir una semana para atrás y hasta cuatro para adelante (`/api/calendario?semana=…`, que no acepta otras fechas). El sábado y el domingo arranca en la semana que viene.
- **Fuentes, verificadas el 19/11/2026:**
  - INDEC: su calendario de difusión mensual (`/Calendario/FiltrosCalendario/mes/Diciembre-2026/0`); se lee el título, la fecha y la hora de cada informe.
  - Reserva Federal: las reuniones del FOMC de 2026 y 2027 de su página oficial.
  - Nasdaq: resultados de empresas y datos económicos de EE.UU. **Su calendario económico viene corrido un día** (lo de un jueves aparece al pedir el viernes; el empleo del viernes 4/12, el sábado 5/12; la Fed del 9/12, el 10/12). Lo compensamos. Para la Fed usamos la página oficial.
  - Feriados (ArgentinaDatos), bonos y LECAPs (nuestras tablas) y opciones (data912).
- Cada fuente es independiente: si una falla, falta lo suyo y el resto se ve. Si fallan todas, el calendario no aparece y la página sigue igual. 10 tests (INDEC con un fixture real, Fed, horarios con y sin horario de verano de EE.UU., filtro de empresas, armado de la semana).

### Decisiones para revisar
1. **Va en Mercados, en todas sus solapas.** El IPC o las licitaciones también le importan a Pesos; se puede sumar ahí después.
2. **Empresas: solo las argentinas y las que tienen CEDEAR**, como mucho 4 por día. Las demás quedan en "+N".
3. **Nasdaq no es una API oficial** (igual que Yahoo): revisar sus condiciones antes del lanzamiento comercial.
4. **Las licitaciones del Tesoro y el REM del BCRA todavía no están**: no encontramos una fuente con sus fechas que se pueda leer de forma confiable. No ponemos fechas que no podamos verificar.

---

## Wall Street hoy con el gráfico del día (rama `wall-street-graficos`, 19/11/2026)

- Cada tarjeta de "Wall Street hoy" (S&P 500, Nasdaq 100, Dow Jones) suma un minigráfico del día, como el de Yahoo: el recorrido de la rueda cada 5 minutos, una línea punteada en el cierre anterior y el área entre las dos, en verde si la tarjeta viene positiva y en rojo si no.
- Fuente nueva: **Yahoo Finance** (`/v8/finance/chart/{SPY,QQQ,DIA}?range=1d&interval=5m`), verificada el 18/11/2026: 79 puntos y el cierre anterior. Caché de 5 minutos. Si no responde, la tarjeta se muestra igual, sin gráfico. data912 no tiene recorrido del día y el de Nasdaq vino incompleto (1 punto para SPY y DIA fuera de horario).
- Yahoo se sumó a las fuentes del pie.

### Decisiones para revisar
1. **El gráfico es el del ETF en Nueva York; la cifra grande, la del CEDEAR en BYMA.** Casi siempre van en el mismo sentido; el color sigue a la cifra de la tarjeta.
2. **Yahoo no es una API oficial**: antes del lanzamiento comercial hay que revisar sus condiciones o pasar a un servicio pago.

---

## Sin Siguiendo (rama `sin-siguiendo`, 19/11/2026)

> Los fundadores probaron la lista de Siguiendo y no los convenció: se saca y Mercados vuelve a verse como antes, a todo el ancho.

- Fuera la lista de Siguiendo (la columna de la derecha y el botón con estrella del celular), los grupos y el botón "Seguir" de cada ficha. Se borraron `favoritos.tsx`, `elegir-grupo.tsx`, `src/lib/favoritos/` y sus tests.
- Se quedan: Bonos como solapa de Mercados, "Wall Street hoy" arriba de CEDEARs y el botón "Avisame" de cada ficha (las alertas de precio siguen igual).
- Lo que alguien haya seguido queda guardado en su navegador (IndexedDB `rinde-favoritos`) sin usarse; no molesta.

---

## Mercados más ordenado: bonos adentro, grupos y Wall Street (rama `mercados-bonos-grupos`, 18/11/2026)

> **Actualización 19/11/2026:** los grupos y la lista de Siguiendo se sacaron (ver "Sin Siguiendo", arriba).

> Pedido de Benja: pasar Bonos a Mercados para tener menos secciones arriba, armar grupos de seguimiento y mostrar los índices de EE.UU. en CEDEARs.

- **Bonos es una solapa de Mercados** (`/mercados/bonos`): CEDEARs · Acciones · Bonos · Cripto · Opciones. El menú de arriba queda en 6 (Inicio, Dólar, Pesos, Mercados, Metas, Calculadoras). `/bonos` redirige con un 308, así que los links viejos y lo que haya indexado Google siguen andando. La ficha de cada bono, el buscador, el glosario y el sitemap apuntan a la ruta nueva.
- **Grupos de seguimiento:** cada activo que seguís puede ir a un grupo, y **cada persona arma los suyos** (no hay grupos armados de antemano; hasta 24 letras). Se elige desde la ficha (al lado de "Siguiendo") o con **Organizar** en Siguiendo, que también deja de seguir. Arriba de la lista aparecen los filtros por grupo (solo si alguno tiene grupo) y el último filtro elegido se recuerda en el navegador. Lógica pura en `src/lib/favoritos/grupos.ts` con tests.
- **Siguiendo va al costado**, para no tapar lo importante: en pantallas de 1280 px o más es una columna fija a la derecha; en el celular y la tablet, un botón con una estrella al lado de las solapas (con la cantidad) que abre la lista. En Opciones, que tiene tablas anchas, solo está el botón.
- **Wall Street hoy** (arriba de la solapa CEDEARs): S&P 500, Nasdaq 100 y Dow Jones, con la variación del día en dólares y, abajo, en pesos. Tocás uno y vas a la ficha del CEDEAR.

**Decisiones para revisar:**
1. **Los índices se miden con el CEDEAR de su ETF** (SPY, QQQ, DIA), no con el índice en sí: data912 no publica los índices y el panel de EE.UU. no tiene SPY, QQQ ni DIA. La cifra grande es la variación de la especie en dólares (D), que es la que se parece a la del índice; está aclarado debajo. Para el número del índice (6.800 puntos) hace falta una fuente con licencia.
2. **Mostramos también la variación en pesos**, que suma lo que se movió el dólar. Hoy se ve bien la diferencia: el S&P bajó 0,5 % en dólares y el CEDEAR subió 1,6 % en pesos.
3. **Los grupos son uno por activo** (un activo no puede estar en dos grupos a la vez). Es lo más simple de entender; si se quiere, se pasa a etiquetas.
4. **Bonos no tiene encabezado propio**: usa el de Mercados, como las otras solapas.

---

## Fuentes discretas (punto 17 de la lista, rama `fuentes-discretas`, 18/11/2026)

> Pedido de los fundadores: sacar de las pantallas las notas de fuente ("Fuente: ArgentinaDatos · CNV · data912 · actualizado…") y los rótulos "de ejemplo", que se veían hechos por IA. Se eligió la versión discreta.

- **Las fuentes van en un solo lugar:** una línea en el pie del sitio (DolarAPI, ArgentinaDatos, BCRA, CNV, data912, CriptoYa y Binance, más Wikipedia y Wikidata para las descripciones) y /metodologia.
- **El estado queda corto** (`EstadoDiscreto`): un punto y "En vivo", "Demorado 20 min · 16:29" o "Cierre del 18 nov". Primero lo dejamos solo como punto y no se entendía (corrección de los fundadores).
- **Inicio:** sin "Alertas de ejemplo…", "Datos de ejemplo: una cartera inventada…" ni las notas de fuente de las escenas del dólar y de las tasas. La escena de confianza pasa a titularse "Todo sale de fuentes públicas."
- **Fichas:** sin la línea "Fuente: Wikipedia (CC BY-SA 4.0)" ni "Armado con los datos de Wikidata": la atribución está en el pie.
- `SourceNote` sigue en las 28 pantallas, pero solo dibuja el punto. CLAUDE.md (regla 2), DISENO.md y DATOS_Y_FORMULAS.md actualizados; el test e2e ahora verifica que no haya "Fuente:" en las páginas y que el pie tenga las fuentes.

### Decisiones para revisar
1. **La cartera y la meta de ejemplo (en /cartera y /metas) siguen rotuladas "Datos de ejemplo".** Ahí alguien podría creer que son sus datos. Las del Inicio no, porque son una demostración.
2. **"¿De dónde sale este número?" sigue igual** (con la fórmula y la fuente): solo aparece si alguien lo toca.
3. **Wikipedia pide atribución (CC BY-SA)**: la pusimos en el pie del sitio en vez de debajo de cada descripción. Es una forma aceptada de atribuir, pero conviene confirmarlo antes del lanzamiento comercial.
4. **La frase "Es una comparación, no una recomendación"** de la escena de tasas del Inicio también se fue: el disclaimer general del pie sigue en todas las páginas.

---

## Opciones de GGAL, primera entrega (rama `opciones`, 18/11/2026)

> Punto 9 de la lista de cambios pendientes. Pantalla nueva en **/mercados/opciones** (solapa "Opciones" de Mercados), con link desde la ficha de GGAL. Datos reales de data912.

- **Cadena por vencimiento:** calls a la izquierda, puts a la derecha, la base en el medio. Compra, venta, último, volumen, volatilidad implícita y delta. Una línea marca dónde está el precio de GGAL; el lado de cada base que ya tiene valor intrínseco va sombreado. En el celular, calls o puts de a uno. Arranca en el vencimiento con más volumen.
- **Volatilidad:** la implícita de la base más cercana al precio (promedio de call y put) contra la histórica de 20 y 60 ruedas, con una frase que la explica.
- **Lanzamiento cubierto como tasa:** para cada call, la TNA si te ejercen, cuánto puede bajar GGAL y que igual te ejerzan, y el punto de equilibrio. Al lado, la caución, la LECAP y el plazo fijo de plazo parecido. Por defecto se ven las bases por debajo del precio; las de arriba, con un botón.
- **Cálculos propios** (`src/lib/calculos/opciones.ts`, 20 tests): vencimientos (tercer viernes, o el hábil anterior), lectura de los símbolos, Black-Scholes, volatilidad implícita, delta y lanzamiento cubierto. Metodología en /metodologia#opciones.
- **Validación:** se excluyen las series vencidas y las puntas cruzadas; la VI fuera de 5 %–300 % no se muestra; las puntas muy separadas se marcan; un lanzamiento con TNA fuera de ±300 % se descarta.

### Decisiones de opciones para revisar

1. **Las opciones van en Mercados (solapa "Opciones"), no en el menú de arriba.** También hay un link desde la ficha de GGAL.
2. **Vencimiento: tercer viernes del mes, o el hábil anterior si es feriado.** Es la regla de BYMA que conocemos; conviene confirmarla con un broker.
3. **Modelo Black-Scholes europeo, sin dividendos.** Las de BYMA son americanas; en puts con mucho valor intrínseco la VI es aproximada. Está dicho en la página y en la metodología.
4. **Tasa del modelo:** la caución al plazo más parecido; si la caución no está al día, la LECAP más parecida. Sin tasa disponible, 0 % (y la página lo dice).
5. **Lanzamiento cubierto con las puntas reales** (comprás la acción a la punta vendedora, vendés el call a la compradora) y días de la liquidación de hoy al cobro del ejercicio. Antes de comisiones: cambian mucho entre brokers.
6. **No sumamos el lanzamiento cubierto al comparador de /pesos.** Tiene riesgo de precio (si GGAL cae debajo del punto de equilibrio, perdés), así que mezclarlo con plazo fijo y billeteras confundiría. Se compara en la página de opciones.
7. **"Volumen" se muestra tal como lo da data912**, sin confirmar si son contratos o nominales.

### Opciones, segunda y tercera entrega (misma rama, 18/11/2026)

Opciones queda en tres solapas: **Cadena** (`/mercados/opciones`), **Tasas** (`/mercados/opciones/tasas`) y **Estrategias** (`/mercados/opciones/estrategias`). El vencimiento elegido se recuerda al pasar de una solapa a otra.

- **Calculadora de estrategias:** siete armadas (compra de call o put, lanzamiento cubierto, spreads alcista y bajista, mariposa, cono) o una propia de hasta 6 patas. Las primas arrancan en las puntas de ahora y se pueden editar. Muestra lo que pagás o cobrás hoy, la ganancia y la pérdida máximas ("sin techo" o "sin piso"), los puntos de equilibrio y el gráfico de ganancia y pérdida al vencimiento y hoy (Black-Scholes), con el resultado en cada precio al pasar el dedo. Avisa cuando hay ventas de opciones (garantía y riesgo).
- **Cajas:** para colocar o tomar pesos, con la tasa ya neta de comisión y cuántas cajas se pueden armar con las cantidades de las puntas.
- **Comisión de cada persona:** un campo en Tasas y Estrategias (arranca en 0,5 %, se recuerda en su navegador). El lanzamiento cubierto ahora también la descuenta.
- **Sonrisa de volatilidad:** gráfico de la VI por base, con puts por debajo del precio y calls por encima.
- **Historial de primas:** `scripts/guardar-opciones.mjs` guarda cada día hábil a las 19 h (mismo workflow de GitHub que las tasas) compra, venta, último y volumen de cada serie de GGAL en `data/historico/opciones/`. La primera foto es del 18/11/2026; el gráfico de cada serie aparece desde la segunda rueda.
- **Alertas de primas:** "Avisame de esta prima" en la solapa Cadena. Usa el sistema de alertas de siempre: `/api/precios` ahora entiende símbolos de opciones (GFGC5400DI → "Call GGAL 5.400 dic").
- 35 tests de opciones (cajas, estrategias calculadas a mano, comisión, historial).

**Decisiones para revisar (además de las de arriba):**
8. **Comisión de referencia: 0,5 %** (comisión + derechos de mercado) sobre cada operación, editable. Es un valor típico, no el de un broker en particular.
9. **Las cajas se filtran entre la mitad y el doble de la caución** al plazo más parecido. Sin ese filtro aparecían "préstamos al 0,3 % anual" que salían de puntas sueltas de 1 o 2 contratos en bases lejanas.
10. **La sonrisa usa solo opciones fuera del dinero.** Los puts muy adentro del dinero daban VI de 200 %: el modelo europeo no capta el ejercicio anticipado de las americanas.
11. **El historial se guarda con el mismo commit automático diario que las tasas** ("Tasas y opciones del…"). Si falla la parte de opciones, las tasas igual se guardan. Los feriados (sin volumen) no se guardan.
12. **Las opciones no se pueden "Seguir"** (favoritos): la lista de Siguiendo lleva a la ficha de cada activo y las opciones no tienen ficha. Sí tienen alertas.

**Lo que sigue:** otros subyacentes (YPF, PAMP: alcanza con sumarlos en `data/ar/opciones.ts` y en `scripts/guardar-opciones.mjs`), cuando lo decidan.

---

## Primera tanda de ideas (rama `primera-tanda`, 18/11/2026)

> Ideas de Benja para que la gente vuelva: favoritos y alertas desde la ficha, "¿qué hubiera pasado si…?", compartir el avance de una meta y empezar a guardar el historial de tasas.

**1. Favoritos y alertas desde la ficha.** Cada ficha (CEDEAR, acción, bono, LECAP, cripto) tiene "Seguir" y "Avisame". Lo que seguís aparece en "Siguiendo", arriba de Mercados, con el precio de hoy. "Avisame" crea una alerta nueva (el precio de un activo sube o baja de un valor, en pesos o, para bonos, en US$ por 100 nominales) que se suma a las de /alertas y respeta el límite de 3 del plan gratuito. Endpoint nuevo `/api/precios?t=…` (solo recibe tickers validados, hasta 40) que usan los favoritos y el vigía. Todo en el navegador (IndexedDB `rinde-favoritos`).

**2. ¿Qué hubiera pasado si…?** (`/calculadoras/que-hubiera-pasado`). Ponés un monto y hace cuánto (1 mes a 5 años): cuánto tendrías hoy quieto en pesos, en dólar MEP o blue, en un plazo fijo renovado cada 30 días, en una acción o CEDEAR (SPY, Apple, Nvidia, Mercado Libre, Galicia, YPF) o en bitcoin, y si le ganó a la inflación. Se puede compartir como imagen. Cálculos con 6 tests.

**3. Compartir el avance de una meta.** "Compartir mi avance" genera una imagen para historias con el porcentaje, la barra y cuándo llega. No muestra montos.

**4. Historial de tasas.** Un workflow de GitHub Actions (`.github/workflows/tasas-diarias.yml`) corre de lunes a viernes a las 19 y guarda una foto del día (plazo fijo por banco, billeteras y cuentas, LECAPs) en `data/historico/tasas/`, con un commit automático en `main`. La primera foto es la del 18/11/2026 (33 bancos, 21 cuentas, 8 letras). /pesos/plazo-fijo muestra cómo cambió cada banco cuando haya más de un día. Se puede correr a mano: `node scripts/guardar-tasas.mjs`.

**Dos arreglos que salieron en el camino:**
- **La tasa de plazo fijo de referencia de la cartera estaba mal en fechas de 2024:** la serie de depósitos a 30 días de ArgentinaDatos mezcla fracción (0,3443) y porcentaje (34,43) hasta enero de 2025, y la cartera dividía todo por 100. Lector nuevo que normaliza (`ad.depositos30Dias()`), con test.
- **Cambios de ratio y splits ajustados, no cortados:** SPY cambió de ratio en mayo de 2026 (×3) e YPF tuvo un split en agosto (×10). Antes la historia se cortaba ahí; ahora los precios de antes se dividen por ese entero exacto (`ajustarRatios`, con tests) y la ficha lo aclara. Un salto que no da un número entero (hay uno en agosto de 2023 en varias acciones) sigue cortando la serie.

### Decisiones de la primera tanda para revisar

1. **El historial se guarda con commits automáticos en `main`** (uno por día hábil, solo en `data/historico/tasas/`). Es la forma más simple sin una base de datos; cuando haya Supabase se puede mover ahí. Hay que hacer `git pull` seguido, pero esos archivos no chocan con el código. **Para que corra, GitHub Actions tiene que estar habilitado en el repo** (pestaña Actions) y `main` no puede tener una protección que impida el push del bot.
2. **Las alertas de un activo, como las demás, avisan solo con Rinde abierto** (revisa cada 3 minutos). Las push con la app cerrada necesitan las cuentas.
3. **"¿Qué hubiera pasado?" usa el plazo fijo promedio** (tasa de depósitos a 30 días), no el mejor banco: es lo que conseguía cualquiera.
4. **Los activos de "¿qué hubiera pasado?" son seis fijos**, elegidos por ser los más conocidos y con historia larga. Se pueden sumar más.
5. **Bitcoin en pesos arranca en febrero de 2023** (desde ahí hay dólar cripto histórico).

---

## Ficha de cada activo (rama `ficha-activo`, 18/11/2026)

> Pedido de los fundadores: al tocar un activo, que traiga toda su info más sus noticias, como la página de un activo en Google Finance.

**Dónde está:** `/activo/[ticker]` (por ejemplo `/activo/AAPL`, `/activo/GGAL`). Se llega tocando cualquier fila de CEDEARs o acciones (en la compu toda la fila es clickeable y la primera celda es un link; en el celular la fila entera es el link), desde el buscador y desde los tickers de cada noticia.

**Qué muestra:**
- Encabezado con logo, nombre, ticker, tipo (CEDEAR o acción del panel líder/general) y sector.
- **Gráfico** con rangos (1S a Máx) y selector **en pesos / en dólares** (cada cierre dividido por el MEP de ese día).
- Precio de hoy y, en los CEDEAR, cuánto más caro o barato sale su dólar implícito contra el MEP.
- **Datos clave:** cierre anterior, rango del día (o de la última rueda), rango de 52 semanas, volumen, volatilidad anual y máxima caída del último año. En los CEDEAR, además: precio de un CEDEAR en dólares, precio de la acción en EE.UU. con su variación y dólares implícitos MEP y CCL.
- **Rendimiento** a 1 semana, 1 mes, 3 meses, en el año, 1 año y 5 años, **en pesos y en dólares MEP**.
- **Noticias** de la empresa (las de la sección Noticias que la nombran) y **Acerca de** (Wikipedia, con la fuente y la licencia).
- **Otros del mismo sector** (CEDEAR) o del mismo panel (acción), con link a su ficha.

**Datos:** data912 (precio, historia con apertura/máximo/mínimo/cierre/volumen, panel de EE.UU.), ArgentinaDatos (MEP histórico), DolarAPI (MEP de hoy), Wikipedia (descripción) y los medios de Noticias. Cálculos en `src/lib/calculos/activo.ts` con 8 golden tests (`tests/activo.test.ts`).

**Fuentes verificadas (18/11/2026):**
- data912 `/historical/{cedears,stocks}/{ticker}`: además de `c` trae `o`, `h`, `l`, `v` (y `dr`, `sa`, que no usamos). Para tickers que no tiene responde 200 con `{"Error": …}`: por ejemplo **NU no tiene historia**; la ficha lo dice y muestra el resto.
- data912 `/live/usa_stocks`: precio y variación de la acción en EE.UU. (con demora).
- Wikipedia `/api/rest_v1/page/summary/{título}`: responde sin clave, pero **limita los pedidos seguidos** (429). Se cachea una semana y se pide solo el título verificado de cada ticker (`data/ar/wikipedia.ts`): la búsqueda automática confundía, por ejemplo, Tesla con Nikola Tesla.

### Fichas de bonos, LECAPs y cripto (misma rama)

- **Bonos** (`/activo/AL30`): gráfico en dólares (especie D) y en pesos, TIR, duration, paridad, cupón de hoy y hasta cuánto sube, rendimiento corriente, capital que queda, próximo pago, rango de 52 semanas, volatilidad y máxima caída. **Su par en la otra ley** (AL30 ↔ GD30) con la diferencia de TIR en puntos básicos. La **calculadora de flujos** (antes en un panel de /bonos), rendimiento por período, noticias de bonos y deuda, una descripción armada con el cronograma del bono y los otros bonos ordenados por duration.
- **LECAPs y BONCAPs** (`/activo/S29E7`): la **calculadora de cobro** arriba, la **curva** con la letra marcada (data912 no publica historia de letras), TEA/TNA/TEM, ganancia en todo el plazo, precio y valor final, **si le gana a la inflación esperada** (REM, día por día hasta el vencimiento) y **contra el mejor plazo fijo** de plazo parecido, noticias de tasas y las letras de plazo parecido.
- **Cripto** (`/activo/BTC`, ETH, USDT, USDC): BTC y ETH con gráfico en dólares (Binance, ~2 años y 9 meses) y en pesos (× dólar cripto del día); USDT y USDC con el dólar cripto en pesos y su **brecha contra el MEP**. Rango, volatilidad (anualizada con 365 días), máxima caída, **dónde comprar más barato** (los 6 exchanges con mejor precio de compra), rendimiento, noticias de cripto y Wikipedia.
- Se llega desde las tablas de Bonos y LECAPs, desde Mercados → Cripto y desde el buscador. El smoke e2e suma 5 fichas.
- Cálculos nuevos con tests: volatilidad con 365 días, serie en pesos, inflación esperada hasta el vencimiento y resumen del cronograma de un bono (12 tests en `tests/activo.test.ts`).

**Fuentes verificadas (18/11/2026):** data912 `/historical/bonds/AL30` (pesos) y `AL30D` (dólares) con apertura/máximo/mínimo/cierre/volumen; para letras responde "no tengo ese ticker". Binance `/api/v3/klines?interval=1d&limit=1000`. ArgentinaDatos `/cotizaciones/dolares/cripto` (diario desde feb 2023). Wikipedia: Bitcoin, Ethereum, USD Coin y **"Tether (criptomoneda)"** (el artículo "Tether" es una canción).

**Un hallazgo de layout:** el texto oculto para lectores de pantalla ("sube"/"baja") dentro de una tabla con scroll horizontal se escapaba del contenedor y ensanchaba la página en el celular (la barra inferior quedaba más ancha que la pantalla). Se arregla con `relative` en el contenedor con scroll; quedó aplicado en las tablas nuevas y en la de alternativas de Metas.

### Activos que no están en nuestras listas (por ejemplo NBIS)

> Pedido de Benja: "hay algunos activos sin datos, como NBIS".

- **Wikidata** como fuente nueva (CC0, sin clave; pide un User-Agent): a partir del ticker trae el perfil de la empresa (nombre, país, sede, fundación, empleados, sitio web, industria, bolsa y sus artículos de Wikipedia). Solo cotizaciones vigentes en NYSE, Nasdaq o la Bolsa de Buenos Aires; si un ticker es de varias empresas (la "C" figura en Citigroup y en tickers viejos de otras), gana la más conocida.
- **Nombres en las tablas:** los CEDEARs y acciones que no están en `data/ar/mercados.ts` ahora muestran su nombre (NBIS → Nebius Group, MU → Micron Technology). Se piden en tandas de 80, cacheadas una semana.
- **Ficha:** descripción en castellano (el artículo de Wikipedia que Wikidata asocia, o una línea armada con el perfil, con link a Wikipedia en inglés), datos de la empresa (también para las curadas), industria en el encabezado, noticias que nombran a la empresa aunque no esté en la lista, puntas de compra y venta, operaciones del día, ratio aproximado del CEDEAR (solo si da casi entero) y volumen en EE.UU.
- **Sin historia (NBIS, NU):** precio grande arriba, cierre anterior calculado con la variación del día, sin filas vacías ni tabla de rendimiento, y como parecidos los CEDEARs más operados.
- 8 tests nuevos (`tests/perfil.test.ts`) con respuestas reales de Wikidata guardadas en `tests/fixtures/wikidata.json`.

**Lo que sigue faltando:** la **historia de precios** de los CEDEARs nuevos (data912 no la tiene; las fuentes que sí, como Financial Modeling Prep o Alpha Vantage, piden crear una cuenta para sacar una API key) y los **logos** de las empresas que no están en `public/logos/`.

### Decisiones de la ficha para revisar

1. **Sin búsqueda en Wikipedia:** solo los 78 tickers con artículo verificado (74 acciones y CEDEARs, y 4 cripto) tienen descripción. Los que no tienen artículo propio (Cresud, TGN, Ternium Argentina, varias del panel general) o tienen uno ambiguo (Metrogas, Banco Hipotecario) quedan sin descripción.
2. **Los ETF los describimos nosotros** en una línea (qué índice replican).
3. **Noticias solo de los medios que ya seguimos** (últimos 3 días). Para CEDEARs de EE.UU. va a haber pocas: no sumamos Google News ni Yahoo porque sus feeds son para uso personal.
4. **Sin datos de balance** (P/E, capitalización, dividendos): no hay una fuente gratuita y confiable que los publique para usar en la web. Se suman si conseguimos una.
5. **Bonos, LECAPs y cripto también tienen ficha** (ver abajo). Al tocar una fila de Bonos o de LECAPs ahora se abre la ficha, que tiene la calculadora que antes se abría en un panel.
6. **Precio en dólares de BTC y ETH: Binance**, no el promedio en dólares de los exchanges locales (que trae unos 5 % de sobreprecio y no coincidía con el gráfico).
7. **El rendimiento de los bonos es solo precio:** no suma los cupones y el capital cobrados (está aclarado en la tabla). Un "rendimiento total" necesita reinvertir los pagos.
8. **Un ticker que no existe** muestra la página "no encontrado" con `noindex`, pero responde 200 y no 404: con la carga en streaming, Next.js ya mandó la página cuando se entera (está documentado así).

---

## Metas de ahorro (rama `metas`, 17/11/2026)

> Idea de los fundadores (audios del 17/11): separar las metas de la jubilación y hacerlas un plan fácil para quien no conoce el mercado de capitales: "quiero un auto", "un viaje de US$ 800", "un departamento", "estudios".

**Dónde está:** `/metas`, sección propia en el menú principal (entre Pesos y Bonos), en "Tus herramientas" del pie, en el buscador y como acceso directo de la app instalada. En el celular entra por "Más". Calculadoras tiene un link. La de jubilación quedó solo para jubilación.

**Qué hace:**
- Cada persona arma sus metas: nombre libre, pesos o dólares, cuánto cuesta, cuánto ya tiene, para cuándo (1 a 120 meses) y cuánto puede poner por mes (opcional). Botones de arranque rápido: "Un viaje", "Un auto", "Un departamento", "Estudios", "Fondo de emergencia".
- **El plan:** cuánto poner por mes para llegar en fecha y, con lo que la persona dijo que puede poner, en qué mes llega (o que no llega).
- **La barra de avance** con una rayita de "según el plan" y la frase "Vas adelantado / atrasado: ±$ X" (con signo y palabra, no solo color).
- **Cuánto ponés y dónde:** con "Sumar plata" la persona carga cada depósito (o retiro) con su instrumento: las opciones reales del comparador con la TEA de hoy (las 12 que más rinden de cada tipo: billeteras, cuentas, fondos, plazos fijos, LECAPs, caución), "sin invertir", "dólares guardados" u "otro" con nombre y TEA a mano. Fecha editable.
- **Dónde está tu plata:** tabla por instrumento con lo que puso, lo que vale hoy (estimado con la TEA del día en que lo puso) y la ganancia total de sus inversiones. "Actualizar valores" reemplaza la estimación por el valor real que muestra su app.
- **Comparación neutral:** si lo suyo rinde en promedio al menos 1 punto menos que la mejor opción sin plazo de hoy, dice cuánto más por mes daría ese saldo. Sin "pasate a X".
- **Historial de movimientos** con borrar y "Deshacer".
- **Resumen arriba** (con 2 metas o más): lo juntado, lo puesto, lo que dieron las inversiones y lo que hay que poner por mes entre todas, separado por moneda, y cuántas esperan la carga del mes.
- **Rendimiento real** (metas en pesos): cada aporte actualizado por IPC hasta hoy contra lo que vale: "le ganaste por +$ X", "la inflación se comió −$ X" o "quedaste parejo" (menos de 0,5 %).
- **Camino a la meta:** gráfico mes a mes de lo que pone, lo que rinde y lo que va a costar (sube con la inflación), con la fecha elegida marcada y los hitos ("el 50 % en mar 2027 · la meta en sep 2027").
- **¿Dónde rinde más lo que pongas cada mes?:** la mejor opción de cada tipo (mismo ranking neutral de la home) con cuánto poner por mes y cuándo llega con lo planeado; con liquidez y tope de cada una.
- **Vencimientos:** cuándo vence cada plazo fijo, LECAP o caución cargado; si ya venció, avisa.
- **Dólar MEP:** las metas en pesos muestran su equivalente en dólares y las en dólares, en pesos.
- **Meta de ejemplo** cuando no hay ninguna: un viaje de $ 3 M con cuatro aportes, rotulada "Datos de ejemplo" (montos inventados; tasas, inflación y dólar reales).
- **Cada 30 días** "Sumar plata" se resalta: "Pasaron 33 días: ¿cuánto pusiste este mes?". El plan se recalcula con lo que hay y las tasas de ese día.
- Varias metas a la vez. Borrar con "Deshacer".
- Se guarda **solo en el navegador** (IndexedDB, `rinde-metas`), igual que la cartera y las alertas.

**Datos:** la tasa es la **mejor opción sin plazo de hoy** (`mejoresDelDia().liquida`, la misma que usa interés compuesto) y la inflación es la esperada del REM a 12 meses, pasada a mensual. Fuente y hora en la nota de abajo, fórmula en `/metodologia#metas`.

**Cálculo:** `src/lib/calculos/metas.ts` (puro, decimal.js), 24 tests en `tests/metas.test.ts`: valuación por instrumento (aportes, retiros, ajustes, orden de carga en un mismo día), TEA promedio, plan con dos tasas (lo invertido y lo nuevo), que tener más plata nunca atrasa la fecha de llegada, camino e hitos, rendimiento real, vencimientos, alternativas (neutrales: solo por TEA) y resumen por moneda.

**Datos que usa:** opciones en pesos (ArgentinaDatos, CNV, data912), inflación esperada (REM del BCRA), IPC mensual (INDEC vía ArgentinaDatos, últimos 36 meses) y dólar MEP (DolarAPI).

**Guardado:** IndexedDB `rinde-metas` v2. Las metas creadas con la primera versión (un saldo total por fecha) se convierten solas: cada diferencia entre controles pasa a ser un movimiento "sin invertir" (o "dólares guardados").

### Decisiones de metas para revisar

1. **Las metas en pesos se piensan en precios de hoy:** el objetivo sube con la inflación esperada (un depto de $ 95 M hoy "cuesta" unos $ 263 M en 5 años con el REM actual). Es lo honesto, pero el número asusta: se puede mostrar todo en pesos de hoy si lo prefieren.
2. **El aporte mensual se toma fijo en pesos.** Si la inflación le gana, la pantalla dice "no llegás: la meta sube más rápido de lo que juntás". Una mejora posible: ofrecer "aumentar el aporte con la inflación".
3. **Las metas en dólares no rinden** salvo que la persona ponga un rendimiento, y no se ajustan por inflación.
4. **El supuesto es la mejor opción sin plazo** (liquidez inmediata), no plazo fijo ni LECAP: es lo más simple para alguien que pone plata todos los meses y la puede sacar cuando quiera.
5. **"Según el plan"** = lo que tendría hoy si hubiera puesto lo planeado todos los meses, a la tasa del plan.
6. **Valores estimados:** cada instrumento crece con la TEA del día en que se puso la plata (si vuelve a poner, pasa a la TEA de ese día) y se supone que se renueva (un plazo fijo vencido sigue rindiendo igual). Los fondos y billeteras cambian de tasa todos los días: por eso está "Actualizar valores".
7. **Lo ya invertido y lo nuevo rinden distinto en el plan:** lo que tiene, a su TEA promedio; lo que ponga, a la mejor opción sin plazo de hoy.
8. **No se conecta con la cartera.** Las metas llevan su propio registro de movimientos. Se podría vincular una meta a posiciones de la cartera, pero duplicaría la carga o mezclaría plata que no es para la meta.
9. **Las alternativas no miran el tope ni la liquidez para ordenar:** se ordenan solo por tasa y se muestran la liquidez y el tope al lado. Una LECAP puede quedar primera aunque no sirva para plata que entra todos los meses.
10. **El rendimiento real se calcula solo en pesos.** En dólares haría falta la inflación de EE.UU.
11. **Sin aviso con la app cerrada:** el recordatorio de los 30 días aparece cuando la persona entra. Avisar por push o email necesita las cuentas de la fase 2.

---

## Qué está hecho, por sección

Todo funciona con **datos reales** salvo donde se indica. Cada número muestra su fuente, su hora y su estado.

| Sección | Qué tiene | Estado |
|---|---|---|
| **Cimientos** | Sistema de diseño (colores dark y light, tipografía, movimiento), barra superior con punto que se desliza, barra de pulso (MEP, oficial, riesgo país, mejor tasa, se actualiza cada minuto), barra inferior en el celular, buscador ⌘K, modo Simple/Pro, tema claro/oscuro, colores alternativos para daltonismo. Página **/sistema** para revisar cada pieza. | ✅ |
| **Inicio** | "La foto de hoy" (dólar MEP, dónde rinde más hoy, qué pasó hoy en dos líneas), **"¿Dónde rinde más tu plata?"** con monto, plazo y liquidez, y la historia del producto en 8 escenas (ver "Rediseño" arriba). | ✅ |
| **Dólar** | Cotizaciones de los 7 dólares con variación, brecha y gráfico de 30 días · **Dónde comprar** USD, USDT y USDC: ranking por precio final con comisiones, costo de USD 1.000, filtro 24/7, orden para comprar/vender/spread, precios con condiciones especiales aparte y cotizaciones excluidas con su motivo · **Histórico** de MEP, oficial y blue (hasta 2018) y de la brecha, con el número del encabezado que sigue al cursor · **Conversor** con todos los tipos de cambio. | ✅ |
| **Pesos** | **Comparador** de 120+ opciones normalizadas a TEA, sin duplicados · **Plazo fijo** por banco a 30/60/90/180/365 días · **Billeteras y cuentas** (incluye Mercado Pago y Ualá a través de sus fondos) · **Fondos money market** con la TNA calculada desde la cuotaparte · **Caución** · **LECAPs y BONCAPs** con curva, tabla sincronizada y calculadora por letra · **Simulador** a N días con escenarios de inflación (baja, REM, alta) y resultado real. | ✅ (CER pendiente) |
| **Calculadoras** | Interés compuesto, **metas de ahorro** (ver abajo), jubilación (en dólares, con la regla del 4 % explicada), plazo fijo, conversor TNA/TEA/TEM e inflación ("¿cuánto valen hoy?"). Todas con **"Compartir resultado"** (genera una imagen para historias y WhatsApp) y link a la fórmula. | ✅ (falta "sueldo en dólares") |
| **Cartera** | Carga manual (billetera, plazo fijo, CEDEAR, acción, bono, LECAP, cripto, dólares), cartera de ejemplo rotulada, valor en pesos / dólares MEP / pesos constantes, gráfico de evolución, **"¿Le ganaste a la inflación?"** con TWR y TIR contra IPC, MEP y plazo fijo, distribución, posiciones con detalle y borrado, **ideas** (6 reglas) y exportar/importar JSON y CSV. Se guarda **solo en el navegador**. | ✅ |
| **Bonos y ONs** | Bonares y Globales con TIR, duration, paridad, cupón y próximo pago; curva separada por ley; calculadora de flujos por bono. ONs con precio y volumen del día. | ✅ (ONs sin TIR) |
| **Mercados** | CEDEARs con dólar implícito (MEP y CCL en modo Pro), buscador y filtro por sector; acciones del panel líder y general; cripto (BTC, ETH, USDT, USDC) con ranking de exchanges. | ✅ |
| **Alertas v1** | 5 tipos (precio del dólar, tasa, LECAP contra plazo fijo, vencimiento de mi cartera, dónde comprar), límite de 3 activas (plan gratuito), aviso dentro del sitio mientras haya una pestaña abierta. | ✅ |
| **Confianza** | /metodologia (fuentes, fórmulas, validaciones y cómo ordenamos), /aprender (glosario de 25 términos), /legal (borrador), 404 con el marco del sitio, error por página. | ✅ |
| **PWA y compartir** | Instalable en el celular (manifest, íconos, funciona sin conexión mostrando un aviso), imágenes de vista previa dinámicas para Inicio, Dólar y Pesos, sitemap y robots. | ✅ |

---

## Datos reales y datos de ejemplo

**Reales (en vivo o con su hora de cierre):** todos los dólares y el ranking por proveedor, plazo fijo, billeteras y cuentas, fondos, LECAPs, bonos, ONs, CEDEARs, acciones, cripto, inflación, REM, riesgo país, feriados.

**De ejemplo (rotulados "Datos de ejemplo"):** la **cartera de demostración** (cantidades inventadas, pero los precios de compra son los cierres reales de cada fecha) y las **alertas de ejemplo** de Inicio. Motivo: muestran el producto a quien todavía no cargó nada.

**Estimados (rotulados):** la valuación de billeteras con la TNA que carga la persona.

**Desactualizados (rotulados):** la **caución**: la fuente informa la última rueda del 05/11. La mostramos con un aviso y la sacamos del comparador.

---

## Fuentes verificadas (16 y 17/11/2026, con requests reales)

| Fuente | Endpoint | ¿Respondió? | Notas |
|---|---|---|---|
| DolarAPI | `/v1/dolares` | Sí | 7 casas. Precios en pesos por dólar. |
| ArgentinaDatos | `/v1/cotizaciones/dolares/{casa}` | Sí | Histórico diario desde 2018 (MEP). |
| ArgentinaDatos | `/v1/finanzas/tasas/plazoFijo` | Sí | 33 bancos. TNA como fracción. |
| ArgentinaDatos | `/v1/finanzas/fci/otros/ultimo` | Sí | Billeteras y cuentas. Brubank figura con dato de 2025: se excluye. Mercado Pago no está: se cubre con su fondo. |
| ArgentinaDatos | `/v1/finanzas/fci/comparatasas` | Sí | Subset de la CNV con variación de cuotaparte. De ahí sale la TNA de los fondos. |
| ArgentinaDatos | `/v1/finanzas/cauciones/ars` | Sí, pero viejo | Última rueda: 05/11. |
| ArgentinaDatos | `/v1/finanzas/letras` | Sí | Trae una letra dual (TTD26) con TEA −70 %: se excluye. |
| ArgentinaDatos | `/v1/finanzas/tasas/depositos30Dias` | Sí | Tasa promedio a 30 días (referencia de la cartera). |
| ArgentinaDatos | inflación, interanual, riesgo país, REM, feriados | Sí | El REM trae dos muestras: usamos "todos". |
| data912 | `/live/arg_notes`, `arg_bonds`, `arg_corp`, `arg_cedears`, `arg_stocks`, `mep`, `ccl` | Sí | Letras y bonos por 100 nominales originales. Las BONCAPs están en `arg_bonds`. |
| data912 | `/historical/{bonds,cedears,stocks}/{ticker}` | Sí | **No ajusta los cambios de ratio de CEDEARs** (SPY saltó de $53.750 a $19.550 en junio). Para letras responde un texto de error con código 200. |
| CriptoYa | `/api/bancostodos`, `/api/{usdt,usdc,btc,eth}/{ars,usd}/1` | Sí | Precios finales con comisiones. 9 de 22 bancos tienen cotizaciones de hace meses: se excluyen. |
| BCRA v4.0 | `/estadisticas/v4.0/monetarias` | Sí | Catálogo y series OK. |
| Binance | `/api/v3/klines` | Sí | Histórico semanal de BTC y ETH (para valuar carteras). |
| data912 | `/live/arg_options` | Sí (18/11/2026) | 518 opciones de BYMA; 129 de GGAL (prefijo GFG). Puntas con cantidades, último, volumen y variación. **Sin griegas**: las calculamos nosotros. Con una base de 5 cifras el mes queda en una letra (GFGC10300D). |
| data912 | `/eod/option_chain/GGAL` | Sí, pero no sirve | Es la cadena de la GGAL de Nueva York (bases en US$), no la local. No la usamos. |

---

## Calidad

- **Tests de cálculo: 56 en verde** (`pnpm test`): todos los golden tests de `DATOS_Y_FORMULAS.md` §6, incluidos la neutralidad del ranking y la exclusión de una LECAP vencida y un fondo duplicado. Sirvieron: detectaron un error real en el cálculo de cupones de la cartera.
- **e2e: 25 en verde** (`pnpm test:e2e`), en escritorio y celular: calcular en "¿Dónde rinde más?", cambiar USD/USDT en el ranking, cargar una posición en la cartera, crear una alerta, más un recorrido de 9 pantallas que verifica que no haya errores, que se vea la fuente y que nunca aparezca "NaN" ni notación científica.
- `pnpm typecheck`, `pnpm lint` y `pnpm build` **limpios**. Cero errores de consola en las 28 rutas.
- **Lighthouse en Inicio (build de producción):**
  - Escritorio: **performance 99, accesibilidad 97**.
  - Celular con la configuración estándar (CPU 4× más lenta, 4G lento): **performance 76–84, accesibilidad 96**, buenas prácticas 100, SEO 100. **No llega al 90 pedido.** El primer pintado real es a los 0,35 s; el puntaje lo baja la estimación de Lighthouse por la cantidad de JavaScript (LCP simulado 3,6 s). Es lo primero de la lista de pendientes.
  - Celular sin el freno extra de CPU: 90–91.

### Revisión visual (dos rondas con capturas, más ajustes por sección)

Algunas cosas que encontré mirando las capturas y corregí:
- El widget mostraba centavos donde no hacían falta y repetía "30 días" en la misma frase; los nombres largos se cortaban en el celular.
- El control "Para comprar · Para vender · Menor spread" se salía de la pantalla a 375 px.
- La brecha se mostraba con eje en fracciones (0,03) y una "variación de −59 %" sin sentido: ahora es en puntos porcentuales y en color neutro.
- El gráfico de la cartera decía "+153 % en toda la serie", que **inducía a error** (incluía los aportes): ahora no muestra variación.
- La curva de LECAPs tenía una "panza" artificial: pasé a Nelson-Siegel. La de bonos, con pocos puntos, a un ajuste logarítmico.
- Había puesto un ícono **dentro de un círculo de color** (prohibido por DISENO.md §2): lo saqué.
- El comparador era un muro de 70 filas: ahora muestra las 12 mejores y un botón para el resto.

Capturas finales: `.shots/final/` (29 pantallas × celular y escritorio × dark y light = 116).

---

## Las 10 decisiones más importantes que tomé solo (para validar)

1. **Plazo fijo: la tasa principal es la "para clientes".** Es la que publica cada banco como referencia; la de no clientes va en una columna aparte. Si prefieren mostrar primero la que cualquiera puede conseguir, es un cambio chico.
2. **Mercado Pago y Ualá se comparan por su fondo** (Mercado Fondo, Ualintec): es lo que efectivamente paga la plata en esas apps. Aparecen como "Mercado Fondo (Mercado Pago)".
3. **Tasas con condiciones** (plan sueldo, consumo mínimo, solo empresas) **van aparte** y no compiten en el ranking.
4. **"La mejor tasa sin plazo" exige que rinda al menos $1.000.000.** Por eso Fiwind (23 % con tope de $750.000) no figura como "la mejor": una tasa alta con tope chico engaña. En el widget sí aparece, con la aclaración del tope.
5. **"¿Dónde rinde más?" muestra máximo 2 opciones por tipo y 1 por proveedor**, para que el top 5 no sean cinco plazos fijos casi iguales. "Hoy" se muestra como ganancia de un mes.
6. **Dólar:** excluimos bancos con cotización de más de 30 horas y exchanges de más de 2 horas. El MEP vía broker y los P2P van en "condiciones especiales".
7. **Valor final de las LECAPs:** desde el 17/12/2026 sale de los comunicados oficiales. Solo una letra todavía no cargada se estima (y se rotula).
8. **Bonos:** tomamos el precio de la especie en dólares (D) como precio sucio (con cupón corrido), que es como cotiza BYMA. Solo cargué los bonos del canje 2020; faltan AN29, AO27/28/29 y BOPREAL.
9. **Cartera:** las billeteras y plazos fijos se valúan con la TNA que carga la persona (estimación); las letras sin histórico, a la tasa de compra. Si un CEDEAR tuvo cambio de ratio, usamos solo la historia posterior.
10. **Diseño** (reemplazado por el rediseño del 17/11: ahora el wordmark es "rinde" en minúscula con un punto sol, en Bricolage Grotesque): el wordmark eran tres barras crecientes + "Rinde" en Satoshi; el gris terciario del modo claro lo oscurecí (de `#6B717A` a `#61676F`) para cumplir contraste, y lo actualicé en DISENO.md.

Otras más chicas: el límite gratuito de alertas es 3 activas; los escenarios de inflación del simulador son REM, REM − 0,5 pp y REM + 1 pp por mes; la fuente Inter usa `display: optional` (en una primera visita muy lenta puede verse la fuente de respaldo); el service worker es propio (no Serwist) para no complicar el build; TypeScript 6 en vez de 7 porque el linter todavía no soporta la 7.

---

## Lo que falta, en orden de prioridad

1. **Performance en celular al 90** (hoy 76–84 con la configuración estándar): reemplazar animaciones de Motion por CSS en los controles y achicar el JavaScript de las islas interactivas.
2. **Revisar en un navegador real** las interacciones firma: las capturas se toman con movimiento reducido. Las implementadas: number ticker, indicadores deslizantes, scrub del gráfico, reordenamiento del ranking, sheets con arrastre, ⌘K, dibujo de curvas, revelado al scrollear, punto "En vivo", press, y la transformación de la card del MEP en el encabezado de /dolar (View Transitions).
3. **Bonos CER e inflación breakeven** en /pesos (la fórmula y su test ya están; falta la pantalla).
4. **Valores finales oficiales de las LECAPs** y **TIR de las ONs** (cargar prospectos).
5. Calculadora de **sueldo en dólares**, **arbitraje** del dólar y **/calendario** completo (IPC del INDEC, licitaciones).
6. **Fase 2:** cuentas con Supabase, alertas por push/email/Telegram con evaluación en el servidor, snapshots diarios para el histórico de tasas por proveedor.
7. Páginas SEO por banco, billetera y LECAP; imágenes para historias 1080×1920; logos reales con permiso.
8. **Revisión legal** de /legal y del aviso de afiliados antes de lanzar.
9. Publicar (ver `docs/DEPLOY.md`): el proyecto ya está listo para Vercel. Falta crear el repositorio en GitHub y la cuenta de Vercel (lo hacen ustedes; yo no hice push ni deploy).
