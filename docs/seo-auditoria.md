# Auditoría SEO de Rinde

> Hecha el 16 y 17/12/2026 sobre el repo y una copia de producción en la compu, leyendo cada página como la lee Googlebot (sin ejecutar JavaScript). Los arreglos están en la rama `seo-tecnico`.

## En corto

- **Las 12 páginas que Search Console marca "sin indexar" no son un problema.** Son archivos (íconos, fuentes), versiones con parámetros, dos direcciones que no existen y dos páginas que ya están en Google.
- **Lo que nos frenaba era otra cosa.** "Dónde comprar" y "Noticias" llegaban casi vacías, los precios venían mezclados con dígitos de relleno, 29 páginas compartían título principal con otra y a 42 fichas no llegaba ningún link.
- **No hace falta cambiar la arquitectura.** El sitio ya se arma en el servidor; fallaban piezas puntuales.

## Qué es cada grupo de Search Console

| Grupo | Páginas | Qué son | Qué hacer |
|---|---|---|---|
| Rastreada, sin indexar (9) | `/apple-icon`, `/icon`, `/opengraph-image`, dos fuentes `.woff2`, `/manifest.webmanifest` | Archivos, no páginas | Nada: Google no los tiene que indexar |
| | `/mercados/comparar?t=CAPX` y `?t=QQQ` | El comparador con un activo ya elegido. Su dirección oficial es `/mercados/comparar` | Nada: es lo esperado |
| | `/mercados/bonos` | Google la leyó antes de que tuviera su dirección oficial | Nada: ya figura en Google |
| Descubierta, sin indexar (1) | `/activo/T30J7` | Letra que Google todavía no había visitado | Nada: ya figura en Google |
| 404 (2) | `/$` y `/&` | Google las sacó de un texto del código y probó si eran direcciones. Ningún link del sitio lleva ahí | Nada: un 301 no corresponde, porque nunca fueron páginas |

## Diagnóstico y arreglos

Se leyeron 103 de las 197 direcciones del mapa, con todos los tipos de página. Todas respondieron 200, sin títulos ni descripciones repetidos, sin direcciones oficiales mal apuntadas, sin `noindex` por error y sin imágenes sin medidas o sin texto alternativo.

### Crítico

| Problema | Antes | Ahora |
|---|---|---|
| `/dolar/comprar` se dibujaba recién con JavaScript | 24 palabras | 656 palabras, con el ranking completo |
| `/noticias`, igual | 20 palabras | 7.824 palabras, con todos los titulares |
| Cada cifra animada llevaba escondido "0123456789" por dígito, y Google leía los precios mezclados | 960 dígitos de relleno en `/dolar` | 0. El precio va de corrido y los dígitos vuelven a rodar cuando cambia |

### Importante

| Problema | Antes | Ahora |
|---|---|---|
| Título, descripción y dirección oficial de las fichas, para Googlebot | Llegaban al final de la página | Arriba, donde Google los busca |
| Fichas sin ningún link desde el sitio | 42, y otras 10 a cuatro clics | 0: hay un índice "CEDEARs de la A a la Z" y otro de acciones |
| Título principal (h1) repetido | 4 páginas de Dólar, 6 de Pesos, 11 de Mercados y 8 de Calculadoras | Uno propio por página |
| Mapa del sitio sin fecha de cambio | 0 de 197 | 180 de 197. Las demás no tienen una fecha cierta, y va sin fecha antes que con una inventada |
| Migas (en qué sección está cada página) | Solo en las fichas | En todas las páginas internas |
| De madrugada, Mercados decía "Cierre del 17 dic" con precios del 16 | Fecha equivocada | El día de la última rueda |

### Mejora

| Problema | Ahora |
|---|---|
| El menú pasaba por la redirección de `/pesos` | Va directo a `/pesos/billeteras` |
| Si fallaba una fuente, la ficha se titulaba "Activo" | Conserva su título |
| Títulos y descripciones cortos en histórico, fondos, caución, CEDEARs, acciones y tres calculadoras | Más claros. Conversor e inflación no se tocaron |

## Velocidad

Medida en la compu, simulando un celular lento con 4G. Todavía no hay datos de usuarios reales en Search Console.

| Página | Aparece lo principal, antes | Ahora |
|---|---|---|
| `/dolar/comprar` | 3,0 s | 1,2 s |
| `/noticias` | 3,3 s, y la página saltaba (CLS 0,221) | 1,7 s, sin saltos |
| `/mercados` | 1,7 s | 1,5 s |
| `/` | 2,5 s | 2,4 s |
| `/dolar` | 1,2 s | 1,4 s |
| Billeteras, plazo fijo, bonos, inflación, fichas | entre 1,0 y 2,1 s | Igual |

Nuestro límite es 2,5 s. El costo del arreglo: `/noticias` pesa más (de 48 a 79 KB comprimidos) y `/mercados` también (de 41 a 50 KB).

## Datos estructurados

- **Están:** WebSite y Organization en el Inicio, BreadcrumbList en las páginas internas.
- **FAQPage, no.** Google dejó de mostrar las preguntas frecuentes en los resultados [el 7 de mayo de 2026](https://www.searchenginejournal.com/google-drops-faq-rich-results-from-search/574429/). Una pregunta útil puede estar en la página, pero la marca no suma.
- **FinancialProduct, no:** no tiene un resultado especial en Google.
- **Dataset, más adelante:** sirve [cuando hay un archivo de datos para ofrecer](https://developers.google.com/search/docs/appearance/structured-data/dataset), como el historial de tasas.
- **Fechas del mapa:** Google usa `lastmod` si es verídico e [ignora la prioridad y la frecuencia](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Por eso sacamos esas dos.

## Pendiente

**Para decidir entre los dos**

1. ✔ *Hecho en `seo-posicionamiento`.* **`/pesos`: ¿redirección definitiva?** Hoy es temporal "por si vuelve", y Google conserva la página vieja en sus resultados. Definitiva, la reemplaza por Billeteras. Recomendación: sí.
2. ✔ *Hecho en `seo-posicionamiento`.* **Fuente y fecha a la vista.** Desde el 18/11 las fuentes van solo en el pie y en Metodología. Recomendación: una línea por página, no por widget. Además, Metodología todavía dice que cada dato muestra su fuente, y ya no es así.
3. **Página "Sobre Rinde".** No existe, y es lo primero que mira alguien que duda si creernos. Necesita información de ustedes.

**Técnico**

4. **Fichas de bonos y letras muy parecidas entre sí.** Solo entre 4 % y 11 % del texto es propio, y GD35 y GD46 coinciden en 86 %. Un CEDEAR tiene entre 17 % y 37 % propio.
5. **Un ticker que no existe responde 200 en vez de 404.** Lleva `noindex`, así que Google no lo guarda. Es prolijidad.
6. **JavaScript pesado:** entre 220 y 394 KB por página. En un celular lento bloquea entre 0,5 y 1,7 segundos, y el Inicio es el peor.
7. **Imagen para compartir:** 93 de las 103 páginas leídas usan la genérica.
8. **El historial de tasas perdió dos días hábiles** (1 y 14 de diciembre). GitHub corrió la tarea tan tarde que ya era la rueda siguiente, y la anterior quedó sin guardar. Se arregla corriéndola varias veces por día, como la de caución.

**Queda como está:** `/cartera`, `/alertas` y parte de `/calculadoras/metas` llegan con poco texto porque muestran datos guardados en el navegador de cada persona.

**Al integrar:** esta rama puede chocar con la que suma los CEDEARs que faltan al mapa (`mapa-cedears`). Cuando esa entre, el índice de la A a la Z tiene que sumar los mismos nombres; un test avisa si falta.

## Checklist para hacer a mano en Search Console

Después de que los cambios estén publicados:

- [ ] **Sitemaps:** volver a enviar `https://www.donderinde.com.ar/sitemap.xml` y ver que diga "Correcto".
- [ ] **Inspeccionar `/dolar/comprar` y `/noticias`:** "Probar URL publicada" y, en "Ver página probada", confirmar que aparecen el ranking y los titulares.
- [ ] **Pedir la indexación** de `/dolar/comprar`, `/noticias`, `/dolar`, `/mercados`, `/mercados/acciones`, `/pesos/billeteras`, `/pesos/plazo-fijo` y el Inicio. Hay un límite por día: si lo corta, seguir al siguiente.
- [ ] **No tocar "Validar corrección"** en los tres grupos. No hay nada roto, y la validación fallaría: los archivos van a seguir sin indexarse, y `/$` y `/&` van a seguir dando 404.
- [ ] **Si `/pesos` pasa a definitiva,** inspeccionarla y pedir la indexación para que Google vea el cambio.
- [ ] **A mediados de enero,** mirar Páginas, Rendimiento y Métricas web principales, y comparar con hoy.
- [ ] **Bing Webmaster Tools:** crear la cuenta. Permite importar el sitio desde Search Console.
