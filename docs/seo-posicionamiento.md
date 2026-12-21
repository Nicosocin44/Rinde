# SEO: subir posiciones en Google

> Rama `seo-posicionamiento`, 17/12/2026. Sigue a `docs/seo-auditoria.md`, que se ocupó de que Google pueda leer el sitio. Esto es para que lo elija.
>
> **Este repositorio es público: acá no hay cifras nuestras de Search Console.** Quedan en la compu de cada uno, en `seo-data/`, junto con la tabla completa que arma el script.
>
> **19/12/2026: no se suma nada que se vea.** Benja decidió que esta rama solo traiga lo que trabaja por detrás: títulos, descripciones, la redirección de `/pesos` y el script. Las preguntas, la línea de fuente y día, los enlaces nuevos y las tres páginas nuevas se hicieron y se sacaron; quedan en el historial de la rama. Abajo figuran como propuestas, no como hechos.

## Cómo se repite el análisis

1. En Search Console, Rendimiento → Exportar → CSV. Guardar `Consultas.csv` y `Páginas.csv` en `seo-data/` (git la ignora).
2. Correr el script. Solo usa lo que trae Python:

```
python scripts/seo-oportunidades.py
python scripts/seo-oportunidades.py --antes seo-data/diciembre   # compara con un export anterior
```

Para detectar dos páginas que compiten por lo mismo hace falta el export filtrado por página: `seo-data/por-pagina/<nombre>/Consultas.csv`. El script explica cada opción con `--help`.

**Dos límites.** La cantidad de clics que se espera en cada puesto es un supuesto: [Backlinko midió 27,6 %](https://backlinko.com/google-ctr-stats) para el primero, y otros estudios dan cerca de 40 %. Además, el script marca con `*` las búsquedas que parecen hechas por programas: muchas apariciones, buen puesto y ningún clic.

## Dónde están las oportunidades

| Tema | Qué vimos | Qué hicimos |
|---|---|---|
| Fichas de empresas de EE.UU. | Se busca por el nombre y por "acción" o "stock", mucho más que por "CEDEAR" | El título empieza con el nombre de la empresa |
| Inflación y conversor | Cerca de la primera página, con búsquedas de montos concretos ("500.000 pesos en dólares") | Título y descripción que hablan de esos montos. La página no se tocó |
| Plazo fijo | Muchas búsquedas distintas, lejos de la primera página, y cuatro páginas nuestras compitiendo | Cada página con su intención, y dos calculadoras nuevas |
| Bitcoin y USDT | Se busca "precio en dólares" y "dólar cripto" | Título con esas palabras |
| LECAPs y bonos | Se busca cuánto pagan, la calculadora y dónde comprar | Preguntas nuevas y una página de pagos |
| Billeteras | Casi no aparecemos | Título con "cuál rinde más" y enlaces desde el Inicio y el pie |

## Qué tienen los que están primero

Leídos el 17/12/2026. **El orden exacto en Google Argentina no se pudo verificar:** nuestra herramienta de búsqueda sale desde Estados Unidos.

| Búsqueda | A quién miramos | Qué tienen | Qué hicimos |
|---|---|---|---|
| Calculadora de inflación | indicadores.ar, finarg.net, [Chequeado](https://chequeado.com/inflacionacumulada), [El Economista](https://eleconomista.com.ar/servicios/calculadora-inflacion-argentina), INDEC | Series largas (finarg, desde 1943) y ejemplos con montos | Los ejemplos van en la descripción |
| Pesos a dólares | Infobae, Investing, cotizacion-dolar.com.ar | El precio del día. No vimos que respondieran "con 500.000 pesos, ¿cuántos dólares?" | La descripción nombra esos montos |
| LECAPs | argentina.gob.ar, IOL, Balanz, Rankia, [cuantomecuesta](https://cuantomecuesta.com/ar/comprar-lecap) | Explicación y dónde comprar. Una mostraba tasas de mayo | Preguntas con las tasas del día |
| Plazo fijo | La Nación, El Cronista, El Economista, calcularsueldo.com.ar | Una nota por día con la tasa de cada banco | Preguntas con el banco que más paga, calculado al momento |
| Plazo fijo en dólares | [iProfesional](https://www.iprofesional.com/finanzas/443309-depositos-en-dolares-son-record-que-tasa-ofrecen-bancos-por-un-plazo-fijo-verde), iProUP, DolarHoy | Notas con la tasa de algunos bancos | Página nueva |
| Plazo fijo UVA | [calcularsueldo.com.ar](https://calcularsueldo.com.ar/inversiones/simulador-plazo-fijo-uva), iProfesional, Forbes | Simulador, sin la inflación que lo empata con el común | Página nueva |
| Cuánto paga el AL30 | Docta, argen.bond, [valordolarblue.ar](https://valordolarblue.ar) (con montos que no coinciden con el decreto) | Cronogramas por bono | Página nueva, verificada con el decreto |
| Bitcoin y USDT | iProUP, Infocampo, CriptoNoticias | Una nota por día con el precio | Título y preguntas |
| Acciones y CEDEARs | iocharts, TradingView, Rankia | Ratio, gráfico y datos de la empresa | Título con el nombre primero |
| Billeteras | El Economista, iProfesional, El Cronista | Ranking del día | Título y preguntas |

**No se pudo verificar:** la calculadora de Naranja X (respondía con error), el mínimo de un plazo fijo en dólares en BBVA y el orden real de los resultados desde Argentina.

## Qué cambió en cada página

Regla: la palabra que se busca va primero, hasta 60 caracteres con "· Rinde", y nunca un precio que se mueva durante el día.

| Página | Título antes → después | Descripción antes → después |
|---|---|---|
| `/calculadoras/inflacion` | Calculadora de inflación → **Calculadora de inflación: cuánto valen hoy tus pesos** | Cuánto valen hoy tus pesos de otra fecha, según el IPC del INDEC. → **¿Cuánto serían hoy $ 10.000 de 2017 o $ 700.000 de 2021? Poné el monto y la fecha y mirá cuánto valen hoy, con el IPC del INDEC hasta nov 2026.** |
| `/dolar/conversor` | Conversor de pesos a dólares → **Conversor de pesos a dólares: cuántos comprás hoy** | Cuántos dólares comprás con tus pesos en cada tipo de cambio, y al revés. → **Cuántos dólares podés comprar hoy con $ 100.000, $ 500.000, 1 millón o 2 millones de pesos, al oficial, al MEP y al blue. Y cuántos pesos son tus dólares.** |
| `/dolar/comprar` | Dónde comprar dólares: ranking por app y banco → **Dónde conviene comprar dólares hoy: apps y bancos** | Sin cambios |
| `/pesos/plazo-fijo` | Plazo fijo: tasas por banco hoy → **Tasas de plazo fijo hoy, banco por banco** | Tasa de plazo fijo de cada banco a 30, 60, 90, 180 y 365 días, con la TEA y lo que ganás. → **Qué banco paga más por un plazo fijo hoy: la tasa de cada uno a 30, 60, 90, 180 y 365 días, si hace falta ser cliente y cómo fue cambiando.** |
| `/calculadoras/plazo-fijo` | Calculadora de plazo fijo → **Calculadora de plazo fijo: simulá cuánto te da** | Poné el monto, la tasa y los días: cuánto cobrás al vencimiento de un plazo fijo y si le ganás a la inflación esperada. → **Simulador de plazo fijo en pesos: poné el monto, la tasa y los días, y mirá cuánto cobrás al vencimiento y si le ganás a la inflación esperada.** |
| `/pesos/simulador` | Simulador: ¿cuánto gano con mi plata a N días? → **Simulador de inversiones en pesos: qué rinde más** | Compará billeteras, fondos, plazo fijo, caución y LECAPs para tu monto y plazo, con escenarios de inflación. → **Elegí el monto y los días y compará lado a lado billeteras, fondos, plazo fijo, caución y LECAPs: cuánto ganás con cada una, con la inflación descontada.** |
| `/pesos/billeteras` | Billeteras y cuentas remuneradas: cuánto pagan hoy → **Billeteras virtuales: cuál rinde más hoy** | Mercado Pago, Ualá, Naranja X, Belo y bancos: tasa, tope y condiciones de cada cuenta remunerada. → **Cuánto pagan hoy Mercado Pago, Ualá, Naranja X, Brubank, Belo y las demás cuentas remuneradas: tasa, tope y condiciones, de mayor a menor.** |
| `/pesos/lecaps` | LECAPs y BONCAPs: curva de tasas y calculadora → **LECAPs hoy: tasas, calculadora y dónde comprar** | Curva de letras capitalizables del Tesoro con TNA, TEA y TEM, y calculadora de cobro al vencimiento. → **Cuánto rinde hoy cada LECAP y BONCAP (TNA, TEA y TEM), cuánto cobrás al vencimiento con tu monto y qué broker cobra menos por comprarlas.** |
| `/pesos/caucion` | Caución hoy: la tasa en pesos a cada plazo → **Tasa de caución hoy: cuánto paga cada plazo** | Sin cambios |
| `/calculadoras/tasas` | Conversor de tasas: TNA, TEA y TEM → **Calculadora de TNA, TEA y TEM: pasá una tasa a otra** | Pasá una TNA a TEA y TEM, y al revés, para comparar en la misma cuenta. → **Calculadora de TNA: pasala a TEA y a TEM, o al revés, para comparar en la misma cuenta lo que paga una billetera, un plazo fijo o una LECAP.** |
| `/mercados/cripto` | Cripto: Bitcoin, Ether, USDT y USDC en pesos → **Criptomonedas hoy: precio en pesos y dónde comprar** | Precio de las principales criptomonedas en pesos y dólares, y dónde conviene comprarlas. → **Cotización de Bitcoin, Ethereum, USDT y USDC hoy en pesos y en dólares, y en qué exchange sale más barata cada una, con las comisiones incluidas.** |
| `/mercados/bonos` | Bonos en dólares y ONs: TIR, duration y flujos → **Bonos en dólares hoy: precio, TIR y cuánto pagan** | Bonares y Globales con TIR, duration, paridad y calculadora de flujos. Obligaciones negociables. → **Cotización del AL30, el GD30 y los demás Bonares y Globales: precio, TIR, paridad y calculadora de cobros. Y las obligaciones negociables que operaron hoy.** |
| `/activo/BTC` | Bitcoin (BTC) hoy: precio en pesos y dólares → **Bitcoin (BTC) hoy: precio en dólares y pesos argentinos** (63 caracteres: el corte cae en "· Rinde") | Bitcoin: precio en pesos y en dólares, dónde comprarlo más barato, gráfico, rendimiento y noticias. → **Cotización de Bitcoin hoy en dólares y en pesos argentinos, en qué exchange sale más barato comprarlo, con las comisiones incluidas, gráfico y cuánto subió o bajó en el año.** |
| `/activo/USDT` | USDT hoy: precio en pesos y dólares → **Dólar cripto hoy: precio del USDT en pesos** | Mismo cambio que Bitcoin, con "dólar cripto" |
| CEDEARs | CEDEAR ARM hoy: cotización en pesos y dólares → **Arm Holdings (ARM) hoy: acción y CEDEAR en pesos** | Nombra la acción y el CEDEAR |
| CEDEARs de fondos | CEDEAR SPY hoy… → **ETF S&P 500 (SPY) hoy: precio del CEDEAR en pesos** | Nombra el fondo y el CEDEAR |
| Bonos | Igual | Suma el próximo pago: "Próximo pago: 9 ene 2027, US$ 8,24 cada 100 nominales" |

**Contenido**

- *(Sacado el 19/12.)* **Preguntas con respuesta calculada** en plazo fijo, su calculadora, billeteras, LECAPs, criptomonedas y las páginas nuevas. Los números salen de los mismos datos de la página, nunca escritos a mano.
- *(Sacado el 19/12.)* **Fuente y día:** una línea por página, en las 15 páginas de datos y en las fichas.
- **En el conversor y en inflación no se agregó nada a la vista,** por pedido de Benja.

**Datos estructurados.** BreadcrumbList en todas las páginas internas, revisado en cada tipo. Sin FAQPage: [Google dejó de mostrar las preguntas frecuentes](https://www.searchenginejournal.com/google-drops-faq-rich-results-from-search/574429/) el 7/5/2026.

## Páginas que competían entre sí

| Búsqueda | Competían | Ahora |
|---|---|---|
| plazo fijo | `/pesos/plazo-fijo`, `/calculadoras/plazo-fijo`, `/pesos/simulador` y `/pesos` | Tasas por banco; cuánto te da; comparar inversiones. `/pesos` lleva a Billeteras de forma permanente |
| cripto | `/activo/BTC` y `/mercados/cripto` | Bitcoin por un lado; todas las criptomonedas y dónde comprarlas por el otro |

## Enlaces internos

*Propuesta, sacada el 19/12: el sitio sigue con los enlaces que ya tenía.*

| Desde | Hacia | Con qué texto |
|---|---|---|
| Pie, en todo el sitio | Las 20 páginas que más nos importan, en cuatro columnas | El nombre con el que se buscan: "Tasas de plazo fijo", "Billeteras virtuales" |
| Inicio, abajo del comparador | Billeteras, plazo fijo, LECAPs, caución y fondos | Dentro de una oración |
| `/dolar` | Conversor y dónde comprar | "Cuántos dólares son tus pesos" |
| `/mercados/bonos` y cada ficha de bono | Pagos de los bonos | "Cuánto paga cada bono" |
| Fichas de cripto | Dónde comprar dólares y precios por exchange | "Ver dónde conviene comprar dólares hoy" |
| `/pesos/plazo-fijo` | Las tres calculadoras de plazo fijo | "Calculá cuánto te da con tu monto" |
| Las tres calculadoras de plazo fijo | Entre ellas | En pesos, UVA, En dólares |
| `/calculadoras/tasas` | Plazo fijo, billeteras y LECAPs | Dentro de una oración |

## Páginas nuevas

Las tres primeras se hicieron y se sacaron el 19/12 (no sumar nada que se vea). El código está en el historial de la rama.

| # | Página | Qué busca la persona | Qué tiene que no está en otra nuestra | Esfuerzo |
|---|---|---|---|---|
| 1 | `/mercados/bonos/pagos` | Cuánto paga el AL30, cuándo y cuánto me toca | Próximos pagos de los 11 bonos, con tus nominales. Verificado con el Decreto 676/2020 | Sacada el 19/12 |
| 2 | `/calculadoras/plazo-fijo-dolares` | Cuánto paga un plazo fijo en dólares | Promedio del BCRA mes a mes, tres bancos y cuánto tiene que subir el dólar para empatar con pesos | Sacada el 19/12 |
| 3 | `/calculadoras/plazo-fijo-uva` | Si conviene UVA o común | La inflación que los empata y el interés extra de cinco bancos | Sacada el 19/12 |
| 4 | Ratios de CEDEARs | Cuántos CEDEARs son una acción | Todos los ratios en una tabla, con buscador | Bajo |
| 5 | Feriados y horario de la bolsa 2027 | Si hoy hay mercado y a qué hora abre | BYMA y Wall Street juntos | Bajo |
| 6 | Simulador de caución | Cuánto queda después de la comisión | La tasa neta según cada broker | Bajo |
| 7 | Plazo fijo por banco | El simulador de un banco puntual | La historia de la tasa de ese banco, que guardamos nosotros. Solo para los que se buscan | Medio |
| 8 | Vencimientos de LECAPs y licitaciones | Cuándo vence cada letra y cuándo sale otra | El resultado de cada licitación | Medio |
| 9 | Valor de la UVA hoy | La UVA del día y la de una fecha | La historia y los valores ya publicados hasta el 15 | Bajo |
| 10 | Mercado Pago o Ualá: cuál rinde más | Elegir entre dos billeteras | Las dos historias juntas | Medio |

De la 8 a la 10 **todavía no vimos búsquedas** que nos lleguen: conviene esperar al export de enero.

## Velocidad

PageSpeed Insights, celular, sobre la versión publicada el 17/12/2026 (todavía sin esta rama).

| Página | Rendimiento | Accesibilidad | Prácticas | SEO | LCP | Bloqueo | CLS |
|---|---|---|---|---|---|---|---|
| `/` | 100 | 96 | 100 | 100 | 1,1 s | 10 ms | 0 |
| `/calculadoras/inflacion` | 100 | 100 | 100 | 100 | 1,1 s | 20 ms | 0 |
| `/pesos/plazo-fijo` | 100 | 96 | 100 | 100 | 1,1 s | 10 ms | 0 |
| `/activo/ARM` | 99 | 97 | 100 | 100 | 1,0 s | 10 ms | 0 |
| `/activo/BTC`, primera vez | 89 | 97 | 100 | 100 | 3,6 s | 90 ms | 0 |
| `/activo/BTC`, segunda vez | 99 | 97 | 100 | 100 | 1,1 s | 0 ms | 0 |

Google considera bueno un LCP de hasta 2,5 s y un CLS de hasta 0,1. **El INP no se puede medir así:** sale de visitas reales, y todavía no hay suficientes.

- **Arreglado:** el contraste en la fila destacada de las tablas.
- **Para decidir aparte: las fichas se arman de cero en cada visita.** Tienen puesto que se guarden 30 segundos, pero falta una función para que Next lo respete. Por eso Bitcoin a veces tarda. Lo probamos en local y la segunda visita respondió en 0,15 s. No entró en esta rama porque, sin visitas por un rato, la primera persona vería un precio viejo durante unos segundos.

## Plan de 8 semanas

| Semana | Qué hacer | Cómo se sabe si anduvo |
|---|---|---|
| 1 (21/12) | Publicar #100, #102, #104 y esta rama. Reenviar el mapa y pedir la indexación de billeteras, plazo fijo y LECAPs | El mapa dice "Correcto" |
| 2 (28/12) | Ver en Search Console que Google ya muestra los títulos nuevos | Los títulos nuevos aparecen en los resultados |
| 3 (04/01) | Decidir si las fichas se guardan. Cargar las letras de la primera licitación | PageSpeed de Bitcoin sin saltos |
| 4 (11/01) | Nuevo export y `--antes`. Revisar los títulos de las páginas que ganaron apariciones y no clics | Más clics con las mismas apariciones |
| 5 (18/01) | Ratios de CEDEARs y feriados de la bolsa | Indexadas |
| 6 (25/01) | Simulador de caución. Página "Sobre Rinde", con quiénes somos | Publicadas |
| 7 (01/02) | Contarles a medios y a sitios de finanzas sobre los datos que solo tenemos nosotros: la historia de las tasas | Primeros enlaces de otros sitios |
| 8 (08/02) | Tercer export. Seguir con lo que subió y dejar lo que no se movió | Tabla comparada |

**Lo que más pesa a partir de ahora no está en el código:** que otros sitios nos enlacen. Es un sitio de menos de un mes compitiendo con diarios y bancos en "plazo fijo" o "dólar". Donde podemos ganar antes es en búsquedas más puntuales.
