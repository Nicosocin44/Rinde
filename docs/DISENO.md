# Sistema de diseño

> Lo que más nos importa. Si hay que elegir entre una feature más y una pantalla impecable, gana la pantalla impecable.

La idea en una línea: **calma con pulso.** Un fondo sereno y ordenado, donde los números están vivos. Como entrar a una tienda de Apple: nada grita, todo está en su lugar y cada detalle responde al tacto.

> **La pizarra, 22/12/2026 (rama `rediseno-pizarra`; Nico la aprobó el 28/12/2026).** Nico pidió una interfaz "mucho más clara, profesional y de finanzas". La idea sale de la pizarra de una casa de cambio y del tablero de la Bolsa: un tablero verde oscuro que enmarca, y adentro blanco con tablas limpias. Lo que cambia:
> - **Color:** blanco en vez de crema, verde pizarra en vez de negro, y más verde y rojo donde algo sube o baja (§3).
> - **Tipografía:** una sola familia, Archivo (Omnibus-Type, Buenos Aires), a la mitad del tamaño anterior (§4).
> - **Forma:** radios de 6, 10, 12 y 16 px. Sin píldoras, sin láminas de 44 px, sin nada inclinado (§5).
> - **Cada control tiene su forma:** línea abajo = dónde estoy; segmentado claro = qué filtro; color pleno = qué puedo hacer (§6 y §8).
> - **Inicio:** el tablero del día reemplaza a la historia por escenas (§10).
> - **Calculadoras y Metas:** la cuenta sale en una tarjeta pizarra, en vez de una lila, coral o celeste según el tema (§3 y §8).
> - **Movimiento:** quedan los que dicen que un número cambió. Se van el relleno que sube, el titular palabra por palabra y el scroll con coreografía (§7).
>
> Donde lo de más abajo contradiga a este cuadro o a las tablas "La pizarra", ganan estos.
>
> **Rediseño del 17/11/2026 (rama `rediseno`).** Los fundadores sintieron que la primera versión era "muy clásica de IA" y pidieron el nivel de moahu.com.ar, Apple y Whoop. Lo que cambia:
> - **Tipografía con carácter:** Bricolage Grotesque para títulos y cifras, Instrument Sans para el texto (§4).
> - **Láminas:** secciones con esquinas de 44 px que alternan papel y tinta.
> - **Tarjetas de color pleno** con significado fijo (§3).
> - **Botones en píldora** con relleno que sube al pasar el mouse.
> - **Navegación en cápsula flotante.**
> - **La home como una historia por escenas** (§7).
>
> Donde este documento y el rediseño se contradecían, ganó el rediseño y se corrigió acá.

---

## 0. La vara: qué tomamos de cada referente

| Referente | Qué tomamos | Qué no |
|---|---|---|
| **Apple** (apple.com, apps nativas) | Jerarquía tipográfica enorme y segura. Aire. Una idea por pantalla. Materiales translúcidos solo en la navegación. Controles segmentados con indicador que se desliza. Movimiento preciso y corto. Scroll que cuenta una historia en las secciones de producto | Fotos de producto gigantes (no tenemos producto físico) |
| **Whoop** | Lienzo oscuro y profundo. **Un número protagonista** que responde la pregunta del día. *Progressive disclosure* en tres capas (un vistazo → tendencia → detalle). El color existe solo para dar significado | Neones ácidos por todos lados |
| **Mercury** | Plata tratada con calma visual. Tablas limpias. Confianza | — |
| **Linear** | Velocidad, teclado primero (⌘K), bordes finos, precisión | Estética de herramienta de desarrolladores |
| **Stripe** | Tablas y detalle de datos con claridad. Documentación como producto (nuestra /metodologia) | Gradientes animados de fondo |
| **Robinhood** | Gráfico de precio donde arrastrás el dedo y el número del encabezado sigue al cursor | Gamificación, confeti |

---

## 1. Principios

1. **Una pregunta, una respuesta grande.** Cada pantalla abre respondiendo algo concreto ("¿Dónde rinde más tu plata hoy?") con un número protagonista. El detalle vive abajo o a un click.
2. **El color es información.** El texto y los datos son monocromáticos, y el color aparece para decir algo:
   - **Señales chicas:** sube (verde), baja (rojo), atención (ámbar), selección y foco (azul).
   - **Superficies con color:** dos y nada más. Verde pizarra para lo que enmarca y para el resultado de una cuenta; sol para lo mejor o lo cumplido (la fila ganadora, la cinta, una meta a la que llegaste).
3. **Los números son el héroe.** Cifras tabulares, alineadas, grandes y con buena tipografía. Una cifra bien compuesta vale más que cualquier ilustración.
4. **Aire antes que bordes.** Se separa con espacio y jerarquía, no con cajas dentro de cajas. Los bordes son líneas finas (*hairlines*), casi invisibles.
5. **Movimiento con propósito.** Toda animación explica algo: de dónde viene un panel, qué cambió, adónde fuiste. Corta, suave y nunca bloquea.
6. **Simple por defecto, profundo a demanda.** El modo Simple habla en pesos por mes; el modo Pro muestra TEM, TIR y duration. La misma pantalla, distinta densidad.
7. **Confianza sin ruido.** Las fuentes van en el pie del sitio y en /metodologia, no en cada pantalla (pedido de los fundadores, 18/11/2026: las notas al pie se veían "hechas por IA"). El estado del dato es un punto con dos o tres palabras: "En vivo", "Demorado 20 min · 16:29", "Cierre del 18 nov" (el punto solo no se entiende). "¿De dónde sale este número?" a un click.

---

## 2. Anti "hecho por IA": lo que está prohibido

Si una pantalla tiene cualquiera de estas cosas, no está terminada.

**Visual**
- ❌ Gradientes violeta, índigo o azul-violeta. Texto con gradiente. Manchas de luz difusas (*blobs*) de fondo.
- ❌ Glassmorphism por todas partes. El blur se usa **solo** en la barra de navegación, la barra inferior mobile y los overlays.
- ❌ `rounded-2xl` + `shadow-xl` en todo. Cards dentro de cards dentro de cards.
- ❌ Íconos dentro de círculos de color pastel. Emojis usados como íconos. "✨".
- ❌ El look por defecto de shadcn/ui sin tocar. Recharts o Chart.js con estilos por defecto. Paletas arcoíris en gráficos.
- ❌ Hero con "Revolucioná tus finanzas" + dos botones + tres cards de features con ícono, título y descripción.
- ❌ Todo centrado. Muros de cards idénticas.
- ❌ Ruido o grano encima de todo. Bordes con brillo animado. Cursores personalizados.
- ❌ Fotos de stock, ilustraciones genéricas o generadas, avatares 3D.

**Contenido**
- ❌ Lorem ipsum. Testimonios inventados. Métricas inventadas ("+10.000 usuarios confían en nosotros").
- ❌ Copy genérico o traducido del inglés ("Desbloqueá el poder de tus finanzas", "Potenciá tu futuro financiero").
- ❌ "Powered by AI" o badges que no informan nada.

**Test de las cinco preguntas** (respondé con capturas en la mano):
1. Si tapo el logo, ¿parece un template? → Si sí, rehacer.
2. ¿Cuál es el número o la respuesta más importante de esta pantalla? ¿Es lo primero que se ve?
3. ¿Hay algún color que no signifique nada?
4. ¿Algún elemento se puede sacar sin perder información? → Sacarlo.
5. ¿Un diseñador de Apple lo publicaría tal cual? Sé honesto.

---

## 3. Color

Los tokens se definen como CSS variables (`--color-*`) y se exponen en Tailwind v4 con `@theme`. **Dark y light son de primera clase.** Por defecto se sigue la preferencia del sistema, con toggle manual.

### Dark (el modo "vitrina")

| Token | Valor | Uso |
|---|---|---|
| `bg` | `#0B0C0E` | Fondo de página (grafito profundo, no negro puro) |
| `bg-raised` | `#111215` | Bandas o secciones alternas |
| `surface` | `#16181C` | Cards y paneles |
| `surface-2` | `#1D2025` | Hover, inputs, filas activas |
| `border` | `rgba(255,255,255,0.07)` | Hairlines |
| `border-strong` | `rgba(255,255,255,0.13)` | Inputs, separadores de tabla al hacer hover |
| `text` | `#F3F4F6` | Principal |
| `text-2` | `#A3A8B1` | Secundario |
| `text-3` | `#80868F` | Terciario, fuentes, ejes |
| `accent` | `#7AB8F5` | **Celeste**: selección, foco, links, marca. Usar poco |
| `accent-soft` | `rgba(122,184,245,0.12)` | Fondo de "Mejor opción" y del ítem seleccionado |
| `gain` | `#3CCB7F` | Sube / positivo |
| `loss` | `#F2555A` | Baja / negativo |
| `warn` | `#F2B544` | Atención, datos demorados |

### Light (el modo "día")

| Token | Valor |
|---|---|
| `bg` | `#F7F7F4` (papel cálido, no blanco puro) |
| `bg-raised` | `#F0F0EC` |
| `surface` | `#FFFFFF` |
| `surface-2` | `#F2F2EE` |
| `border` | `rgba(12,14,18,0.08)` |
| `border-strong` | `rgba(12,14,18,0.16)` |
| `text` | `#0E1013` |
| `text-2` | `#565C66` |
| `text-3` | `#61676F` (era `#6B717A`; se oscureció el 17/11/2026 porque no llegaba a 4,5:1 sobre `accent-soft`) |
| `accent` | `#1766C2` |
| `accent-soft` | `rgba(23,102,194,0.08)` |
| `gain` | `#0B7A48` |
| `loss` | `#C2353A` |
| `warn` | `#8F5E07` |

Los valores ya están verificados con contraste AA (≥ 4,5:1) para texto chico sobre `bg` y `surface`, en ambos modos. Si se ajusta un color, se vuelve a verificar.

### La pizarra (22/12/2026): los tokens vigentes

| Token | Claro | Oscuro | Pizarra (`.pizarra`, igual en los dos temas) |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#0B110E` | `#0C2D22` |
| `bg-raised` | `#F4F7F5` | `#101814` | `#092419` |
| `surface` / `surface-2` | `#FFFFFF` / `#EEF3F0` | `#141D18` / `#1C2822` | `#123A2C` / `#184636` |
| `text` / `text-2` / `text-3` | `#0E1A15` / `#43514A` / `#5C6A63` | `#EEF3F0` / `#A9B6AF` / `#8A9891` | `#F5FAF7` / `#BACDC4` / `#9AB3A7` |
| `gain` / `loss` | `#08763F` / `#C4222B` | `#3ECF82` / `#FF7175` | `#56DC96` / `#FF8F8F` |
| `accent` | `#1459B8` | `#82B7F8` | `#FFC93C` |
| `inverse` (botón principal) | `#0C3327` | `#EEF3F0` | `#F5FAF7` |
| `mejor` (fila ganadora) | `#FFF6DA` | sol al 11 % | sol al 12 % |

- **Verde y rojo:** suba y baja, y también plata que ganás o perdés. En tablas, la variación lleva fondo al 10 %.
- **Sol:** lo mejor de hoy (la fila ganadora y su etiqueta), la cinta, la sección activa del menú y un solo botón por pantalla.
- **Azul:** un link, algo elegido o algo que podés cambiar (los huecos de las calculadoras). No compite con suba y baja.
- **Verde pizarra:** el marco (menú, tablero del Inicio, pie), el botón principal y la tarjeta donde sale una cuenta: la respuesta de una calculadora, la caja de Rindecito en Metas y cuánto poner por mes para una meta. En ningún otro lado.
- Todos los pares de texto y fondo dan 4,5:1 o más (medidos el 22/12/2026).

### Tokens del rediseño anterior (17/11/2026)

Quedan como referencia histórica, igual que las tablas de arriba.

| Token | Papel (light) | Tinta (dark) |
|---|---|---|
| `bg` | `#F4F3EF` | `#0D0D0C` |
| `text` | `#111110` | `#F4F3EF` |
| `text-3` | `#66655F` | — |
| `accent` | `#1766C2` | `#7DC1FF` |
| `gain` / `loss` / `warn` | — | `#3DDC84` / `#FF5A5F` / `#FFC93C` |

**Colores plenos de tarjeta** (iguales en los dos temas, siempre con texto en tinta vía `.sobre-color`). Desde La pizarra, en el sitio solo queda sol; los otros siguen en las imágenes para compartir, que todavía usan el diseño anterior:

| Color | Valor | Tema |
|---|---|---|
| verde | `#3DDC84` | Dólar |
| celeste | `#7DC1FF` | Tasas en pesos |
| sol | `#FFC93C` | Lo del día (cinta, cierre) |
| coral | `#FF8A65` | Inflación |
| lila | `#C3B1FF` | Cartera |

**Por qué celeste:** es un guiño argentino sutil, se distingue bien del verde y del rojo (no compite con suba y baja) y sobre grafito se ve premium.

**Accesibilidad:** verificar contraste AA de cada combinación texto/fondo. Para daltonismo, el cambio nunca se comunica solo con color: siempre va con signo (+/−) o flecha (▲/▼). En ajustes hay una opción "colores alternativos" (azul/naranja).

### Gráficos

- **Serie única de precio:** verde o rojo según la variación del período elegido (como Robinhood). Relleno con degradé del 16 % al 0 % de opacidad.
- **Comparaciones:** rampa de celeste + grises. Si hacen falta categorías (distribución de cartera), usar 6 tonos apagados: celeste `#7AB8F5`, salvia `#8CC5A3`, arena `#D8B47A`, lavanda grisácea `#A9A3D9`, terracota suave `#D98C7A` y gris `#8A9099`.
- La grilla son 3 o 4 líneas horizontales con `border` de opacidad. Sin líneas verticales y sin cajas.

---

## 4. Tipografía

### La pizarra (22/12/2026): la escala vigente

Una sola familia variable, **Archivo** (Omnibus-Type, Buenos Aires, OFL), para títulos, texto y cifras. Los títulos se distinguen por peso (700) y ancho (105 %), no por otra letra. Tiene cifras tabulares (verificadas: el 1 y el 8 miden lo mismo). Geist Mono sigue para los códigos.

| Estilo | Celular · compu | Peso |
|---|---|---|
| Display (la frase del Inicio) | 32 · 52 px | 700 |
| H1 | 28 · 38 | 700 |
| H2 | 22 · 28 | 700 |
| H3 | 18 · 20 | 650 |
| Cifra héroe | 44 · 56 | 650, tabular |
| Cifra card | 24 · 30 | 650, tabular |
| Bajada | 16 · 17, en tinta | 400 |

Siguen las reglas de abajo sobre color de la prosa, etiquetas en minúscula y cifras alineadas a la derecha. Las familias y los tamaños de la tabla que sigue quedan como referencia.

### Escala anterior (17/11/2026)

| Rol | Fuente | Notas |
|---|---|---|
| Display, títulos y **cifras** | **Bricolage Grotesque** (Google Fonts, OFL, vía `next/font`) | Grotesca con carácter, de trazo levemente irregular. Tiene cifras tabulares (`tnum`), que se verificaron. Se probó Poppins (la de Moahu) y se descartó porque no tiene cifras tabulares |
| UI y cuerpo | **Instrument Sans** (Google Fonts, OFL) | Neutra y legible en 14–17 px. Contrasta con la display sin pelearse |
| Mono (solo tickers y códigos) | **Geist Mono** | Muy dosificado. No es la estética del sitio |

### Escala (mobile · desktop)

| Estilo | Tamaño | Peso | Tracking |
|---|---|---|---|
| Display (portada) | 54 · 88 · 120 px | 800 | −0,045em |
| H1 | 44 · 76 | 800 | −0,042em |
| H2 | 34 · 54 | 800 | −0,035em |
| H3 | 22 · 26 | 700 | −0,02em |
| Cifra gigante (escenas) | 96 · 200 | 800 | −0,06em, tabular |
| Cifra héroe | 60 · 96 | 700 | −0,045em, tabular |
| Cifra card | 32 · 40 | 700 | −0,035em, tabular |
| Bajada (`text-bajada`) | 18/25 · 21/29, en Bricolage y en tinta | 500 | −0,012em |
| Bajada chica (`text-bajada-chica`) | 16/23 · 17/25, en Bricolage y en tinta | 500 | −0,008em |
| Cuerpo | 16/24 (17–21 en la portada) | 400 | 0 |
| Chico | 14/20 | 400/500 | 0 |
| Label | 12/16, **en minúscula normal** (no mayúsculas) | 600 | +0,01em, color `text-3` |
| Micro (fuente, hora) | 11/14 | 400 | +0,02em, `text-3` |

**Reglas:**
- Los títulos van en peso 800 con tracking negativo: el titular es parte del diseño, no un contenedor neutro.
- **No se resalta una sola palabra del titular** con otro color o en itálica: es una de las marcas más claras de "hecho por IA".
- **Las etiquetas no van en mayúsculas** ni hay etiquetas decorativas arriba de cada título. Si una etiqueta no informa algo, se saca.
- **La prosa que acompaña a un título o a una cifra protagonista va en la voz de los títulos y en tinta, no en gris** (pedido de Nico, 19/12/2026: "los textos en letra color gris son muy fácil de percibir que son hechos con IA"). Es la bajada de cada página (`text-bajada`) y la de secciones, tarjetas, estados vacíos y respuestas héroe (`text-bajada-chica`). La jerarquía la dan el tamaño y el peso, no el gris. El texto largo (`.prosa`: metodología, aprender, legal) también va en tinta.
- **El gris queda para el dato chico:** fechas, horas, subtítulos de fila, unidades, notas al pie de un gráfico, la línea de "Es una comparación, no una recomendación". Si un párrafo de dos o más líneas está en gris, probablemente le corresponde la bajada.
- Signo de moneda más chico: `$` al 60 % del tamaño de la cifra, alineado arriba. **En las cifras grandes, el signo, la coma, los decimales y el "%" van del mismo color que el número** (pedido de los fundadores, 18/11/2026). En las cifras chicas de tablas, el signo y los decimales pueden ir atenuados.
- Números siempre alineados a la derecha en tablas.
- Formato `es-AR` en todos lados: `$ 1.234,56`, `24,5 %`, `+0,25 %`, `16 nov`, `hace 2 min`.

---

## 5. Espacio, forma y profundidad

> **La pizarra (22/12/2026):** radios de 6 (chips), 10 (botones, inputs y segmentados), 12 (cards) y 16 (paneles y sheets). Círculo completo solo para puntos, interruptores, barras finas y Rindecito. Entre bloques, 56–80 px. En toda pantalla, el primer dato de la tabla o del gráfico tiene que verse sin scrollear en 1440×900.

- **Grilla:** 12 columnas, máximo 1280 px de contenido (1440 en tablas anchas), gutter de 24 px (16 en mobile), márgenes laterales de 24 / 40 / 64 px según el ancho.
- **Escala de espacio:** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Entre secciones grandes: 96–128 px en desktop. En el Inicio, donde cada escena ya trae su propio aire (28/12/2026, pedido de Benja): 64 px entre láminas en desktop y 40 en el celular; adentro de cada escena, 64 arriba y 48 abajo (64 y 64 en el celular). Una escena fija con poco contenido no ocupa la pantalla entera (`fijo` y `topeFijo`, en `escena.tsx`).
- **Radios (la jerarquía se nota en el radio):** píldora completa (botones, chips, controles segmentados y nav), 16 (inputs), 24 (cards), 32 (tarjetas de color y paneles), 44 (láminas: secciones enteras de la home). Nunca mezclar radios dentro de un mismo componente.
- **Láminas:** secciones de ancho casi completo (con un hueco de 8–14 px a los costados), con esquinas de 44 px, que alternan papel y tinta (`.inversa` invierte los tokens dentro de la lámina).
- **Profundidad:** casi no hay sombras. Las cards se separan con `surface` sobre `bg` + hairline. En dark, un brillo interno de 1 px arriba (`inset 0 1px 0 rgba(255,255,255,0.04)`). Sombra real solo en overlays (popover, sheet, palette).
- **Blur:** `backdrop-filter: blur(20px) saturate(160%)` solo en la nav, la barra inferior mobile y los overlays.

---

## 6. Navegación y layout

> **La pizarra (22/12/2026):**
> - **Menú:** barra opaca a todo el ancho (56 · 60 px) en verde pizarra. La sección activa lleva una línea sol de 3 px que se desliza. "Mi cartera" es el botón sol.
> - **Barra de pulso:** pegada debajo, con MEP, oficial, CCL, blue, riesgo país y mejor tasa.
> - **Solapas:** fila subrayada de borde a borde, no un segmentado.
> - **Celular:** barra inferior opaca y pegada al borde. Rindecito vive adentro, a la derecha: antes tapaba precios.

### Desktop
- **Barra superior:** una cápsula flotante de 64 px, translúcida, separada 16 px del borde, que toma sombra al scrollear.
  - Izquierda: wordmark en minúscula con un punto sol.
  - Centro: Inicio · Dólar · Pesos · Bonos · Mercados · Calculadoras. El ítem activo es una píldora invertida que se **desliza** entre ítems (layout animation).
  - Derecha: buscador ⌘K, toggle Simple/Pro, tema, y el botón "Mi cartera" (primario).
- **Barra de pulso** (debajo de la nav, 36 px, solo en desktop): MEP, oficial, riesgo país y la mejor tasa, con *number ticker*. **No es un marquee que se desplaza**: son cuatro valores quietos que se actualizan.
- **Solapas de sección** (ej. /pesos): texto sobre una línea de lado a lado de la pantalla; la activa, en negrita y con un subrayado de 3 px que se desliza de una a otra. Pegajosas (*sticky*) debajo de la nav. Pedido de Benja del 26/12/2026: antes iban en óvalo. Las internas de una sección (Opciones) usan el mismo estilo (`Solapa`).

### Mobile (se diseña primero)
- **Título grande** estilo iOS que se colapsa al scrollear y pasa a la barra superior.
- **Barra inferior** translúcida con 5 ítems: Inicio, Dólar, Pesos, Cartera, Más. Íconos de 22 px con trazo de 1,5 y label de 10 px.
- El detalle se abre en **sheets** (paneles desde abajo) con arrastre para cerrar.
- Las tablas pasan a **listas** con las dos métricas clave por fila, ordenables con un selector.
- Zonas táctiles de 44 px como mínimo.

### Plantilla de página
```
[Título grande]                              [acciones]
[Bajada: una o dos líneas, text-bajada]
[Respuesta héroe: cifra grande + delta + contexto + sparkline]
[Controles: segmentado / filtros]
[Ranking o gráfico principal]
[Tabla completa / detalle]
[Fuente · hora · estado · "¿Cómo lo calculamos?"]
```

---

## 7. Movimiento

### La regla (no negociable, 17/11/2026)

**Acción → llegada → pausa.** Nada se mueve en loop.
- Cada animación arranca por algo que hace el usuario: scrollear, tocar, pasar el mouse o cargar la página.
- Llega a su lugar y queda quieta.
- Nada de efectos decorativos que no cuenten algo.

Consecuencias concretas:
- **Cinta de cotizaciones (primera excepción, pedida por los fundadores el 17/11/2026):** gira sola y continua, como una rueda (referencia: la franja de rulo.com.ar). Con `prefers-reduced-motion` queda quieta.
- **Botón de Rindecito (segunda excepción, pedida por los fundadores el 19/12/2026, "para que se entienda que hay algo ahí"):** cada 3,6 s el punto sol de la "r" late (crece a 1,6 y vuelve) y del círculo sale un anillo fino en `sol` que se agranda a 1,55 y se apaga; después, pausa. Es un latido con pausa, no un brillo que recorre el borde ni algo que flota: el botón en sí no se mueve. Se frena al pasar el mouse y con el foco, y con `prefers-reduced-motion` queda quieto.
- **Cinta desde La pizarra (22/12/2026):** derecha, fina (40 px) y en sol, al pie del tablero. Pasa lo más operado de la Bolsa, porque los dólares ya están arriba. Se frena al pasar el mouse.
- **Punto "En vivo":** late **una vez** cuando llega un dato nuevo y después queda quieto (antes latía cada 2 s).
- **Prohibido:** elementos que flotan, gradientes que giran, brillos que recorren bordes y skeletons con barrido infinito. Los skeletons quedan quietos con opacidad fija.
- **Herramientas:** todo lo atado al scroll se hace con **GSAP + ScrollTrigger**. Motion queda para las microinteracciones (botones, solapas, sheets, indicadores que se deslizan). **Lenis** (scroll suave) va solo en la home, nunca en tablas ni en la app.
- **Escenas largas:** `position: sticky` dentro de un contenedor alto, con GSAP leyendo el progreso. No se usa `pin` de GSAP, para evitar saltos de layout. Solo se animan `transform` y `opacity`.
- **Efectos pesados** (partículas, texturas, 3D), solo si cuentan algo, y en `<canvas>` (o OffscreenCanvas en un worker).
- **`prefers-reduced-motion`:** todo pasa a fundidos simples de 120 ms, y las escenas aparecen ya armadas.

### Tokens

| Token | Valor | Uso |
|---|---|---|
| `dur-micro` | 120 ms | Hover, press, cambio de color |
| `dur-short` | 200 ms | Tabs, toggles, tooltips |
| `dur-base` | 320 ms | Paneles, cards, expandir filas |
| `dur-long` | 560 ms | Coreografías de entrada, transición entre páginas |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Por defecto (sale rápido, frena suave) |
| `ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Salidas |
| `spring-ui` | stiffness 420, damping 36, mass 1 | Indicadores que se deslizan, sheets |
| `spring-soft` | stiffness 220, damping 28 | Elementos grandes |

**Reglas:** nada rebota de más; las salidas duran el 70 % de las entradas; nunca se anima `width` o `height` directamente (usar `transform` y layout animations); con `prefers-reduced-motion` todo pasa a fundidos de 120 ms o a nada.

### Interacciones firma (estas nos distinguen; tienen que estar impecables)

1. **Number ticker:** cuando un precio cambia, los dígitos ruedan como un odómetro (solo los que cambian) y la cifra se tiñe de verde o rojo un 20 % durante 600 ms, para luego volver. Sin parpadeos.
2. **Indicador deslizante:** en controles segmentados, solapas y nav, el fondo, el subrayado o el punto activo viaja con `spring-ui` (`layoutId` compartido).
3. **Scrub del gráfico:** al pasar el cursor o el dedo, una línea vertical fina sigue al puntero con un punto en la serie, y **la cifra del encabezado cambia al valor de ese momento**, con su fecha. Al soltar, vuelve al valor actual con una transición suave.
4. **Card → detalle (elemento compartido):** al tocar la card del MEP en Inicio, la card se transforma en el encabezado de /dolar (View Transitions API, con Motion como fallback).
5. **Dibujo de gráficos:** la primera vez que un gráfico entra en pantalla, la línea se dibuja en 600 ms (`pathLength`) y el relleno aparece después con un fundido.
6. **Ranking que se reordena:** al cambiar "mejor para comprar" ↔ "mejor para vender", las filas se mueven a su nueva posición (FLIP / layout animation), no saltan.
7. **Escenas al scrollear** (la historia de la home): cada sección cuenta una idea, y el movimiento es parte del argumento (barras que crecen hasta su tasa, precios que llegan a su lugar en una regla, montos que se arman mes a mes). La narrativa y la coreografía de cada escena están en `docs/PROGRESO.md`. El fundido genérico de "aparecer" se usa poco: si todo aparece igual, nada se destaca.
8. **Sheet y paleta ⌘K:** entrada con `spring-ui` desde abajo o con un escalado de 0,98 → 1, y el fondo se oscurece con blur.
9. **Anillo de una meta:** se dibuja al abrir y, al sumar plata, el punto sol viaja hasta su lugar nuevo en 900 ms (`--duration-anillo`), con el arco. Al llegar, la tarjeta pasa a verde claro y enseguida a sol, con un círculo que crece desde el medio, una sola vez.
10. **Punto "En vivo":** un punto de 6 px. Cuando llega un dato nuevo, el halo late una vez. Nada más.
11. **Press:** los botones y cards táctiles bajan a `scale(0.98)` en 120 ms.

---

## 8. Componentes

| Componente | Especificación |
|---|---|
| **Button** | Rectángulo de radio 10, semibold, en alturas 36 / 44 / 48. Primario en verde pizarra, `sol` (uno por pantalla), secundario con borde, fantasma sin fondo. Al pasar el mouse cambia de tono. Con `flecha`, una flecha simple avanza 3 px. Al presionar baja a `scale(0.98)` |
| **SegmentedControl** | Para filtrar o cambiar la vista sin salir de la pantalla. Riel `surface-2` de radio 10 y un "thumb" claro (`thumb`) que se desliza. Teclado: flechas. Con `estilo="linea"`, se ve como las solapas de sección: es para listas largas de categorías (los sectores de los CEDEARs), no para controles de dos o tres opciones |
| **Card** | `surface` + hairline + radio 14 + padding 20/24. Sin sombra. Hover (si es clickeable): borde `border-strong` y press |
| **Stat** | Label (en minúscula, `text-3`) → cifra → delta + contexto en una línea → sparkline opcional |
| **Delta** | `+0,25 %` con ▲ en `gain`, `−0,10 %` con ▼ en `loss`. Fondo `gain`/`loss` al 10 % solo en tablas |
| **NumberTicker** | Ver interacción firma 1. Acepta formato es-AR y `decimal.js` |
| **Sparkline** | 80×24 px, trazo 1,5, sin ejes, con punto final |
| **DataTable** | Encabezado pegajoso, label en minúscula `text-3`, filas de 52 px, sin cebra, encabezado sobre `bg-raised`, hover `surface-2`, números a la derecha y tabulares, columnas ordenables (flecha que rota), la fila "mejor" en `mejor` y la etiqueta "Mejor" en sol. En mobile se convierte en lista |
| **ProviderMark** | Monograma de 28 px: cuadrado de radio 8, fondo neutro y dos letras en peso 600. Mismo tamaño para todos. Los logos reales llegan después, con permiso y normalizados |
| **FreshnessBadge** | Punto + "En vivo" / "Demorado 20 min" / "Cierre 16 nov" / "Datos de ejemplo" (este último en `warn`) |
| **SourceNote** | Desde el 18/11/2026 solo muestra el `EstadoDiscreto`. Las fuentes están en el pie. |
| **EstadoDiscreto** | Punto de 6 px (gain: en vivo; warn: demorado o desactualizado; color del texto: cierre) + "En vivo" / "Demorado 20 min · 16:29" / "Cierre del 18 nov". Toma el color del texto que lo rodea. |
| **MetricExplainer** | "¿De dónde sale este número?": popover (sheet en mobile) con la fórmula escrita y **completada con los valores reales**, la fuente y un link a /metodologia. Es parte de la identidad del producto |
| **CommandPalette (⌘K)** | Busca instrumentos (AL30, T15E7, AAPL), bancos, billeteras, calculadoras y acciones ("crear alerta"). Navegable con teclado |
| **Sheet** | Mobile: desde abajo con *handle*, arrastre para cerrar y radio 20 arriba. Desktop: panel lateral derecho de 480 px |
| **Input de dinero** | Formatea en vivo (`$ 1.000.000`), acepta "1M" o "500k", sin flechas nativas, con teclado numérico en mobile |
| **Ocultar saldos (ojo)** | Solo en /cartera (desde el 19/12/2026). `IconButton` de 44 px con el ojo (abierto: se ven; tachado: ocultos), `aria-pressed`, al final del renglón de la variación del día. Oculto, todo importe se cambia por `$ ••••` / `US$ ••••`: siempre cuatro puntos, para no dar pistas de cuántos dígitos tiene. En el total grande, los puntos son círculos dibujados (con la letra, a ese tamaño salen manchas) y el renglón no cambia de alto. Las cantidades y los costos también se ocultan; los porcentajes, la composición y los precios de mercado quedan. Se recuerda en el navegador |
| **Contacto (formulario)** | Desde el 19/12/2026. "Contacto" del pie (y de Legal) abre un Sheet, sin salir de la página. Motivo en píldoras (radio: borde `border-strong`; elegida en `inverse`), y debajo Tu nombre, Tu mail (con el de la cuenta si entró) y Tu consulta, con una línea de ayuda según el motivo. Errores en `loss`, en una línea, que se van al corregir. Botón primario a lo ancho. Enviada: estado tipográfico "Recibimos tu consulta" + "Cerrar" |
| **Slider** | Riel de 4 px, thumb de 20 px con sombra mínima, valor flotante al arrastrar. Se toca en 44 px de alto |
| **Renglon** | Desde el 22/12/2026. Fila que se abre: título a la izquierda, la respuesta corta a la derecha (`text-2`) y la flecha que gira. Cerrada ya contesta; abierta muestra el detalle. Separadas por hairline, sin caja |
| **Frase con huecos (calculadoras)** | Desde el 24/12/2026. La cuenta se escribe como una frase en semibold (24 px en mobile, 32 en desktop) y lo que se cambia va en **huecos** que se tocan: en azul (`accent`) sobre el mismo azul al 11 %; mientras se escribe, fondo `surface` y borde azul de 2 px. El hueco mide lo que mide su texto y se toca en 44 px de alto. Tres tipos: monto (acepta "1M", "500k"), número (con flechas del teclado) y lista (la del sistema, transparente encima). El signo que sigue va pegado al hueco: nunca empieza un renglón. Reemplaza al formulario de campos apilados cuando son 5 datos o menos |
| **Respuesta de una calculadora** | Tarjeta `pizarra` (radio 16) al lado de la frase (abajo en mobile), a la vista sin bajar: rótulo, `CifraGrande`, una línea si hace falta y dos datos en renglones. Igual en todas las calculadoras. Sin verde ni rojo adentro: la cifra es la única protagonista. En los gráficos de abajo, lo que ponés va en gris y lo que ganás en `gain`; en Inflación, lo que subieron los precios va en `loss` suavizado |
| **CifraGrande** | La cifra protagonista en Archivo negrita (700). El tamaño sale del ancho disponible y de la cantidad de dígitos: entra siempre en un renglón |
| **Portada de Calculadoras** | Tres grupos de a tres, en cards blancas con borde. En los dos primeros, una pieza grande con su dibujo y dos chicas. La primera de todas (Interés compuesto) va en `pizarra`: una sola por pantalla. Cada pieza muestra la respuesta de hoy a un ejemplo, con la misma cuenta con la que abre la calculadora. Sin dato del día queda solo el ejemplo |
| **MenuOpciones** | Botón "⋯" de 44 px que abre un menú (popover) de acciones con ícono de trazo 1,5 y filas de 44 px. Lo que borra va último y en `loss` |
| **Tarjeta de una meta** | Card `pizarra`: nombre e ícono, "Poné por mes", la cifra en `CifraGrande` (se achica sola para que entren montos enormes), el anillo con marcas en 25, 50 y 75 %, y "Llevás" / "Te faltan". Cumplida, es sol (`sobre-color`) y dice "Llegaste.". En la lista es una card común con el anillo chico; solo la cumplida lleva color |
| **Contale tu meta (Rindecito en Metas)** | Desde el 22/12/2026. Card `pizarra` con el monograma, el campo (`surface` con borde) y, en su misma fila de abajo, la lista "Billetera o broker" y la flecha. El campo, la lista y la flecha tienen que quedar a la vista al abrir, sin que la barra de abajo los tape: por debajo de 340 px la card se compacta, y al tocar el campo sube lo justo. **Todo pasa adentro de la card: nunca abre el panel.** Lo que escribió la persona va a la derecha en burbuja `surface-2`; lo que pregunta Rindecito, a la izquierda sin caja. Mientras piensa, una línea: "Haciendo la cuenta…". Con la cuenta lista, la card muestra nombre e ícono, "Poné por mes" con `CifraGrande`, los datos en una fila, el lugar para elegir y "Guardar meta" / "Cambiar algo" lado a lado. El foco va al nombre de la meta |
| **Toast** | Abajo al centro en mobile (arriba del botón de Rindecito) y abajo a la derecha en desktop (arriba del botón). Una línea. Sin íconos de colores |
| **Rindecito (botón)** | Círculo de 52 px en `inverse` con el monograma: la "r" del logotipo en Bricolage extra negrita con su punto sol (tipografía, no un ícono). Siempre visible, salvo donde Rindecito ya está en la página (la caja de Metas): ahí tapaba la caja y abría otra cosa, el chat. Abajo a la derecha: en mobile, 12 px arriba de la barra inferior y alineado con su borde derecho; en desktop, a 24 px de las esquinas, y al pasar el mouse se estira en píldora con "Rindecito" y el punto crece (como en el logotipo). Press `scale(0.97)`. Cada 3,6 s el punto late y sale un anillo en `sol` (ver §7, segunda excepción); se frena al pasar el mouse. Abre un Sheet (desde el 18/12/2026) |
| **Rindecito (panel)** | Sheet con título "Rindecito", "Nueva charla" en el encabezado y el campo fijo abajo (píldora con borde, botón de enviar `inverse` de 40 px). Preguntas a la derecha en burbuja `surface-2`; respuestas a la izquierda sin caja, en 15 px, con **cifras en negrita** y rutas del sitio como links. Pie: "Es una comparación, no una recomendación." y las preguntas que quedan hoy. Sin Pro: estado tipográfico con el monograma y "Ver Rinde Pro" |
| **Skeleton** | Misma forma que el contenido final, brillo muy sutil (opacidad de 4 % a 8 %). Nunca spinners para contenido |
| **EmptyState** | Tipográfico: una frase, una línea de ayuda y un botón. Sin ilustraciones |
| **PartnerCTA** | Botón secundario "Abrir cuenta en X" + micro "Enlace de afiliado". Nunca dentro de la celda del ranking; va en el detalle del proveedor |

**Íconos:** Lucide con trazo de 1,5, de 16 a 20 px, en color `text-2`. Nunca dentro de círculos de color.

---

## 9. Visualización de datos

- **Encabezado vivo:** todo gráfico tiene arriba la cifra actual + delta del período + selector de rango (1S, 1M, 3M, 1A, 5A, Máx) como control segmentado.
- **Ejes:** solo el eje Y a la derecha, con 3–4 valores en `text-3` de 11 px. Eje X con 4–6 fechas. Sin título de ejes si el encabezado ya lo dice.
- **Tooltip:** no es una caja flotante gigante. La información va al encabezado (scrub) y, si hace falta, a un chip chico pegado al punto.
- **Curvas de rendimiento (LECAPs, bonos):** puntos de 9 px con el **ticker siempre al lado**, sin encimarse (si no entra, se ve al tocar el punto), y la curva ajustada suave (spline o Nelson-Siegel) en `accent`, de 2 px, con degradé debajo. De fondo, los **tramos corto, mediano y largo** con su nombre arriba (solo el del medio sombreado, sin líneas verticales). Arriba del gráfico, la tasa promedio de cada tramo con su cambio en la semana: ▲ y en verde si subió, ▼ y en rojo si bajó, en puntos. Sin la curva de la semana anterior dibujada: el cambio va solo en las cifras (pedido de Nico, 18/12/2026). Los puntos atípicos van huecos y fuera del ajuste. Con dos curvas (Globales y Bonares), cada una lleva su nombre al final; en el celular, solo en la leyenda. **Hover sincronizado** con la tabla de al lado. El punto seleccionado crece y se pinta de `accent`. (Desde el 18/12/2026: antes el ticker solo se veía con hover y no había tramos.)
- **Comparaciones de rendimiento:** barras horizontales finas (8 px) con radio completo, ordenadas, con el valor al final de la barra. La "mejor" en `gain` (es plata que ganás) y el resto en gris.
- **Distribución de cartera:** donut fino (anillo de 14 px) con el total en el centro, o una barra apilada horizontal. Leyenda como lista con porcentajes, no como cuadraditos de color sueltos.
- **Interés compuesto:** área apilada (aportes en gris, intereses en `gain`) con la cifra final grande arriba.
- **Camino de una meta:** una barra por mes (o cada varios, si son muchos), partida en lo puesto (gris) y lo que rindió (`accent`), y la meta como línea con su nombre encima. Dos carteles en píldora: "Tu fecha" (borde, línea punteada) y "Llegás" (`inverse`, línea llena); si caen el mismo mes, es uno solo. Siempre hay barra para el mes que muestra el encabezado. La plata que no rinde se dibuja rayada, además de decirlo.
- **Rendimiento por mes (cartera):** barras verticales desde el cero, en el mismo lugar que el gráfico de valor (selector Línea / Barras en la fila de botones, sin sumar otro bloque). Para arriba en `gain` si el mes ganó, para abajo en `loss` si perdió, con la punta redondeada; el mes en curso, más tenue. El cero es la línea más marcada. Al tocar o pasar el mouse, el mes y su porcentaje van al encabezado y arriba de la barra; sin tocar nada, el encabezado dice cuántos meses dieron positivo. Crecen desde el cero al aparecer y quedan quietas.
- **Escalas defendidas:** si un dato es atípico, se excluye y se avisa; nunca se deja que rompa la escala.
- Lightweight Charts se usa con los colores, fuentes y crosshair de este sistema, no con su tema por defecto.

---

## 10. Pantallas clave (wireframes)

> Las cifras son ilustrativas. Siempre salen de los datos.

### Inicio

> **La pizarra (22/12/2026).** De arriba para abajo: el tablero (la frase del día; los siete dólares con compra, venta, variación y 30 días; la mejor tasa de cada tipo en TNA y TEA; riesgo país, Merval, S&P 500 e inflación), la cinta, "¿Dónde rinde más tu plata?", lo que más se movió, noticias con lo que viene, y la cartera contra la inflación. En 1440×900 el tablero y la cinta entran enteros.

### Inicio anterior (desktop)

> Reemplazado el 17/11/2026: la home ahora es la portada ("la foto de hoy" en una frase), la cinta, el comparador y una historia en 8 escenas. La narrativa y la coreografía están en `docs/PROGRESO.md`. El wireframe de abajo queda como referencia histórica.
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Rinde    Inicio  Dólar  Pesos  Bonos  Mercados  Calculadoras   ⌘K  Simple|Pro  [Mi cartera] │
├─────────────────────────────────────────────────────────────────────────────┤
│ MEP $ 1.5xx ▲0,2%   Oficial $ 1.5xx   Riesgo país 6xx   Mejor tasa 24 % TNA   ● En vivo │
└─────────────────────────────────────────────────────────────────────────────┘

  Lunes 16 de noviembre                                    ● Mercado abierto · 18:41

  La foto de hoy
  ┌──────────────────────────┬──────────────────────────┬──────────────────────────┐
  │ DÓLAR MEP                │ DÓNDE RINDE MÁS HOY       │ QUÉ PASÓ HOY             │
  │ $ 1.584,99               │ 24,0 % TNA                │ El MEP subió 0,2 %, las  │
  │ ▲ 0,25 %  ╱╲╱‾‾╲╱         │ Plazo fijo a 30 días · X  │ LECAPs cortas comprimie- │
  │ Oficial $ 1.5xx · brecha │ Sin plazo: 21 % en Y      │ ron y el riesgo país...  │
  └──────────────────────────┴──────────────────────────┴──────────────────────────┘

  ¿Dónde rinde más tu plata?
  [ $ 1.000.000        ]  [ Hoy | 30 d | 60 d | 90 d | 180 d ]  [ ☐ Necesito liquidez ]
  ┌──────────────────────────────────────────────────────────────────────────────┐
  │ 1  LECAP T15E7          ████████████████████████  25,9 % TEA   + $ 58.900   │
  │ 2  Plazo fijo · Banco X  ██████████████████████    24,0 % TNA   + $ 54.200   │
  │ 3  Caución 30 d          ████████████████████      22,1 %       + $ 50.100   │
  │ ...                                                  ¿Cómo lo calculamos? →  │
  └──────────────────────────────────────────────────────────────────────────────┘

  [ Bento: Ranking del dólar (top 3) | Curva LECAPs mini | Inflación + REM | Próximos eventos ]

  ── sección de producto (scroll) ──
  Tu cartera, en serio.            [componente real de cartera en modo demo]
  Te avisamos antes.               [componente real de alertas]
```

### Dólar → "Dónde comprar"
```
  Dónde comprar dólares                                  [ USD | USDT | USDC ]
  Te conviene comprar en Banco X: USD 1.000 te cuestan $ 1.567.000.
  Son $ 14.200 menos que el promedio.                    [ Comprar | Vender | Spread ]  [☐ 24/7]

  #  PROVEEDOR          COMPRÁS A     VENDÉS A     SPREAD    USD 1.000 TE CUESTAN   VAR
  1  [BX] Banco X  Mejor $ 1.567,00   $ 1.548,00   1,2 %     $ 1.567.000            ▲0,1%
  2  [UA] App Y        $ 1.569,00    $ 1.545,00   1,6 %     $ 1.569.000            ▲0,1%
  ...
  Precios con condiciones especiales (no comparables)  ▸
  Fuente: … · actualizado 18:41 · ● En vivo
```

### Pesos → LECAPs
```
  LECAPs y BONCAPs                                       [ Simple | Pro ]
  La curva hoy: rinden entre 24 % y 30 % TEA. A más plazo, más tasa.
  ┌────────────────────────────── curva ───────────────────────────────┐
  │                                              ● T30J7               │
  │                                   ● T31Y7  ●                       │
  │                   ● T15E7  (hover sincronizado con la tabla)       │
  │      ● S30N6                                                       │
  └────────────────────────────────────────────────────────────────────┘
  TICKER   VENCE      DÍAS   PRECIO    TNA     TEA     TEM    [Calcular]
  ...
  Excluidas: 1 letra vencida o sin operaciones hoy. ¿Por qué? →
```

### Cartera (mobile)
```
  Mi cartera                                 [ARS | USD | Real]
  $ 12.480.300
  ▲ $ 84.200 hoy (+0,68 %)
  ╱‾╲__╱‾‾╲╱‾‾‾  [1M | 3M | 1A | Todo]

  ¿Le ganaste a la inflación?   Sí, por 3,1 pp en 12 meses   ⓘ

  Ideas (2)
  ┌──────────────────────────────────────┐
  │ Tus $ 2.000.000 en X rinden 32 % TNA. │
  │ En Y rendirían 36 %: ≈ $ 6.600/mes.   │
  │ Ver cuenta · Es una comparación, no   │
  │ una recomendación.                    │
  └──────────────────────────────────────┘

  Distribución   ◯ donut   Pesos 54 % · Dólares 46 %
  Posiciones     lista con monto, % y delta
```

---

## 11. Voz y microcopy

- **Voseo, directo, sin jerga en modo Simple:** "¿Dónde rinde más tu plata hoy?", "Comprás a", "Vendés a", "Ganás por mes", "Vence el jueves".
- **Cifras antes que adjetivos:** "Son $ 6.600 más por mes", no "¡Una gran oportunidad!".
- **Sin signos de exclamación.** Sin "increíble", "potenciá" ni "desbloqueá".
- **Errores humanos:** "No pudimos actualizar el dólar cripto. Mostramos el último dato (18:12)."
- **Términos técnicos con explicación al toque:** TNA, TEA, TEM, TIR, duration, CER, MEP y CCL tienen un tooltip de una línea y link a /aprender.

---

## 12. Accesibilidad y responsive

- Contraste AA mínimo. Foco visible con anillo `accent` de 2 px y offset de 2 px.
- Áreas táctiles de 44 px como mínimo. Si el control se ve más chico, la zona se agranda con un `after:` invisible.
- Todo usable con teclado (tabs, segmentados, tablas ordenables, palette).
- `prefers-reduced-motion` respetado (ver §7).
- Breakpoints: 375 (diseño base), 768, 1024, 1280, 1440.
- Las tablas no hacen scroll horizontal en mobile: se transforman en listas. Formas que ya usamos: dar vuelta la tabla cuando tiene pocas filas y muchas columnas (rendimiento por período de una ficha), o dejar las dos métricas clave como columnas y pasar el resto a una línea chica debajo del nombre (dónde comprar cripto, comparador). Excepción: los estados contables (muchos períodos por rubro) deslizan de costado con la primera columna fija, como en cualquier balance.
- **Tiras que deslizan de costado** (solapas, filtros, chips, índices): en el celular corren hasta el borde de la pantalla (`-mx-4 px-4`) y llevan `carril`, que esfuma el lado que todavía tiene más para ver. Nunca se cortan secas a mitad de palabra.
- Imágenes OG y de compartir: mismo sistema (grafito, cifra grande, wordmark chico), 1200×630 y 1080×1920 para historias.

---

## 13. Checklist de revisión visual (antes de dar algo por terminado)

Correr `pnpm shots` y, con las capturas abiertas, verificar:

- [ ] Lo más importante de la pantalla es lo primero que se ve y es una cifra o una respuesta.
- [ ] No hay ningún elemento prohibido de la §2.
- [ ] El color solo aparece con significado (suba, baja, atención, selección).
- [ ] Las cifras son tabulares, están alineadas a la derecha en tablas y en formato es-AR.
- [ ] El espaciado sigue la escala; nada se siente apretado ni flotando.
- [ ] Un solo radio por componente; nada de cards dentro de cards.
- [ ] Dark y light se ven igual de cuidados.
- [ ] Mobile 375: sin scroll horizontal, títulos que no se cortan mal, zonas táctiles de 44 px.
- [ ] Carga, vacío y error están diseñados (forzarlos para capturarlos).
- [ ] Sin notas de fuente en pantalla; cada dato de mercado lleva su estado corto (punto + "En vivo" / "Demorado" / "Cierre").
- [ ] Las interacciones firma de la §7 que aplican están implementadas y se sienten suaves (revisar en el navegador, no solo en capturas).
- [ ] Pasó el test de las cinco preguntas de la §2.
