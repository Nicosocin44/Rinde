#!/usr/bin/env python3
"""
Oportunidades de SEO a partir de los exports de Search Console.

Uso:
    python scripts/seo-oportunidades.py                      lee seo-data/ e imprime el informe
    python scripts/seo-oportunidades.py --md informe.md      además lo guarda en Markdown
    python scripts/seo-oportunidades.py --sitemap https://www.donderinde.com.ar/sitemap.xml
    python scripts/seo-oportunidades.py --antes seo-data/2026-12   compara contra un export anterior

Qué archivos espera en la carpeta (Search Console → Rendimiento → Exportar → CSV):
    Consultas.csv    las consultas
    Páginas.csv      las páginas
    por-pagina/<nombre>/Consultas.csv + Filtros.csv    opcional, para la canibalización: el mismo export, con la página
                     filtrada. Sin Filtros.csv, la página es el nombre de la carpeta ("pesos__plazo-fijo" → /pesos/plazo-fijo).
                     También sirve un Consultas-y-paginas.csv con las columnas Consulta, Página, Clics, Impresiones, CTR, Posición.

Acepta los exports en español o en inglés, con coma o punto decimal y con o sin "%". No usa nada fuera de la biblioteca
estándar. Los datos de búsqueda no se suben al repo: es público y `seo-data/` está en .gitignore.
"""

from __future__ import annotations

import argparse
import csv
import io
import re
import sys
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import unquote, urlsplit

# Supuesto, no un dato nuestro: cuántos de cada 100 que ven el resultado hacen clic, según la posición. Los estudios
# publicados dan curvas parecidas en la forma y distintas en el nivel (entre 27 % y 43 % para el primero). Sirve para
# ordenar páginas entre sí, no para prometer clics. Para usar otra: --curva 0.28,0.15,0.10,...
CURVA_CTR = [0.28, 0.15, 0.10, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018]

# Una consulta con muchas impresiones, bien ubicada y sin un solo clic casi nunca es gente: son programas que consultan
# Google. Se marca, no se borra.
IMPRESIONES_SOSPECHOSAS = 200
POSICION_SOSPECHOSA = 12

COLUMNAS = {
    "clave": ("consultas principales", "consulta", "consultas", "top queries", "query", "queries", "paginas principales", "pagina", "paginas", "top pages", "page", "pages"),
    "clics": ("clics", "clicks"),
    "impresiones": ("impresiones", "impressions"),
    "ctr": ("ctr",),
    "posicion": ("posicion", "position"),
}


@dataclass(frozen=True)
class Fila:
    clave: str
    clics: int
    impresiones: int
    posicion: float

    @property
    def ctr(self) -> float:
        return self.clics / self.impresiones if self.impresiones else 0.0

    @property
    def puntaje(self) -> float:
        """Impresiones × 1/posición: mucha gente buscando y poca distancia que recorrer."""
        return self.impresiones / self.posicion if self.posicion else 0.0

    @property
    def sospechosa(self) -> bool:
        return self.clics == 0 and self.impresiones >= IMPRESIONES_SOSPECHOSAS and self.posicion <= POSICION_SOSPECHOSA


# ───────────────────────── Lectura ─────────────────────────


def sin_acentos(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn").strip().lower()


def numero(texto: str, miles: bool = True) -> float:
    """ "1,234" "1.234" "25.00%" "8,7" "1.234,5" → número. Con un solo separador y tres cifras detrás, son miles
    (salvo en la posición, que nunca llega a mil)."""
    t = texto.replace("%", "").replace(" ", "").replace(" ", "").strip()
    if not t or t in {"-", "—"}:
        return 0.0
    if "," in t and "." in t:
        decimal = max(t.rfind(","), t.rfind("."))
        t = re.sub(r"[.,]", "", t[:decimal]) + "." + t[decimal + 1 :]
    elif miles and re.fullmatch(r"\d{1,3}([.,]\d{3})+", t):
        t = re.sub(r"[.,]", "", t)
    return float(t.replace(",", "."))


def leer_texto(archivo: Path) -> str:
    crudo = archivo.read_bytes()
    for codificacion in ("utf-8-sig", "utf-16", "latin-1"):
        try:
            return crudo.decode(codificacion)
        except UnicodeDecodeError:
            continue
    raise ValueError(f"No pude leer {archivo}")


def leer_tabla(archivo: Path) -> tuple[list[str], list[list[str]]]:
    texto = leer_texto(archivo)
    primera = texto.splitlines()[0] if texto.strip() else ""
    separador = max(",;\t", key=primera.count)
    filas = [f for f in csv.reader(io.StringIO(texto), delimiter=separador) if any(c.strip() for c in f)]
    return (filas[0], filas[1:]) if filas else ([], [])


def columna(encabezado: list[str], nombre: str) -> int | None:
    limpios = [sin_acentos(c) for c in encabezado]
    return next((limpios.index(a) for a in COLUMNAS[nombre] if a in limpios), None)


def leer_filas(archivo: Path) -> list[Fila]:
    encabezado, filas = leer_tabla(archivo)
    clave, clics, impresiones, posicion = (columna(encabezado, c) for c in ("clave", "clics", "impresiones", "posicion"))
    if None in (clave, clics, impresiones, posicion):
        raise SystemExit(f"{archivo}: no encuentro las columnas. Esperaba consulta o página, clics, impresiones y posición; hay: {', '.join(encabezado)}")
    return [Fila(f[clave].strip(), int(numero(f[clics])), int(numero(f[impresiones])), numero(f[posicion], miles=False)) for f in filas if len(f) > max(clave, clics, impresiones, posicion)]


def buscar(carpeta: Path, *nombres: str) -> Path | None:
    for archivo in sorted(carpeta.glob("*.csv")):
        if sin_acentos(archivo.stem) in nombres:
            return archivo
    return None


def ruta(url: str) -> str:
    """https://www.donderinde.com.ar/pesos/lecaps/ → /pesos/lecaps"""
    partes = urlsplit(url)
    return (unquote(partes.path).rstrip("/") or "/") + (f"?{partes.query}" if partes.query else "")


def leer_pares(carpeta: Path) -> dict[str, dict[str, Fila]]:
    """consulta → página → fila. Vacío si no hay exports por página."""
    pares: dict[str, dict[str, Fila]] = defaultdict(dict)
    junto = buscar(carpeta, "consultas-y-paginas", "consultas y paginas")
    if junto:
        encabezado, filas = leer_tabla(junto)
        limpios = [sin_acentos(c) for c in encabezado]
        consulta = next((i for i, c in enumerate(limpios) if c in {"consulta", "query"}), None)
        pagina = next((i for i, c in enumerate(limpios) if c in {"pagina", "page"}), None)
        clics, impresiones, posicion = (columna(encabezado, c) for c in ("clics", "impresiones", "posicion"))
        if None in (consulta, pagina, clics, impresiones, posicion):
            raise SystemExit(f"{junto}: esperaba Consulta, Página, Clics, Impresiones, CTR y Posición")
        for f in filas:
            p = ruta(f[pagina])
            pares[f[consulta].strip()][p] = Fila(p, int(numero(f[clics])), int(numero(f[impresiones])), numero(f[posicion], miles=False))
    por_pagina = carpeta / "por-pagina"
    for sub in sorted(por_pagina.iterdir()) if por_pagina.is_dir() else []:
        consultas = buscar(sub, "consultas", "queries") if sub.is_dir() else None
        if not consultas:
            continue
        p = "/" + sub.name.replace("__", "/").strip("/")
        filtros = buscar(sub, "filtros", "filters")
        if filtros:
            url = re.search(r"https?://[^\s\",;]+", leer_texto(filtros))
            p = ruta(url.group(0)) if url else p
        for f in leer_filas(consultas):
            pares[f.clave][p] = Fila(p, f.clics, f.impresiones, f.posicion)
    return pares


def leer_sitemap(origen: str) -> set[str]:
    if origen.startswith("http"):
        pedido = urllib.request.Request(origen, headers={"User-Agent": "seo-oportunidades/1.0"})
        with urllib.request.urlopen(pedido, timeout=20) as r:
            xml = r.read()
    else:
        xml = Path(origen).read_bytes()
    return {ruta(e.text.strip()) for e in ET.fromstring(xml).iter() if e.tag.endswith("loc") and e.text}


# ───────────────────────── Análisis ─────────────────────────


def a_un_paso(filas: list[Fila], desde: float, hasta: float) -> list[Fila]:
    return sorted((f for f in filas if desde <= f.posicion <= hasta), key=lambda f: (-f.puntaje, f.clave))


def ctr_esperado(posicion: float, curva: list[float]) -> float:
    return curva[min(len(curva), max(1, round(posicion))) - 1]


def ctr_bajo(filas: list[Fila], curva: list[float], minimo: int) -> list[tuple[Fila, float]]:
    """En las primeras 10, con menos de la mitad de los clics que les tocaría. Ordenadas por clics que faltan."""
    r = [(f, f.impresiones * ctr_esperado(f.posicion, curva)) for f in filas if f.posicion < 10.5 and f.impresiones >= minimo]
    return sorted(((f, e) for f, e in r if f.clics < e / 2), key=lambda x: (-(x[1] - x[0].clics), x[0].clave))


def canibalizacion(pares: dict[str, dict[str, Fila]], minimo: int) -> list[tuple[str, list[Fila]]]:
    """Consultas en las que aparecen dos o más páginas nuestras, cada una con una parte que se note (10 % o más)."""
    r = []
    for consulta, paginas in pares.items():
        total = sum(f.impresiones for f in paginas.values())
        reparto = sorted((f for f in paginas.values() if total and f.impresiones / total >= 0.1), key=lambda f: -f.impresiones)
        if total >= minimo and len(reparto) > 1:
            r.append((consulta, reparto))
    return sorted(r, key=lambda x: -sum(f.impresiones for f in x[1]))


# ───────────────────────── Salida ─────────────────────────


def n(x: float, decimales: int = 0) -> str:
    """Formato argentino: 1.234,5"""
    return f"{x:,.{decimales}f}".replace(",", "·").replace(".", ",").replace("·", ".")


def tabla(encabezado: list[str], filas: list[list[str]]) -> str:
    """Markdown con las columnas alineadas: se lee igual en la terminal y en el documento."""
    celdas = [encabezado, *([c.replace("|", "\\|") for c in f] for f in filas)]
    anchos = [max(len(f[i]) for f in celdas) for i in range(len(encabezado))]
    linea = lambda f: "| " + " | ".join(c.ljust(a) for c, a in zip(f, anchos)) + " |"
    return "\n".join([linea(encabezado), "|" + "|".join("-" * (a + 2) for a in anchos) + "|", *map(linea, celdas[1:])])


def informe(args: argparse.Namespace) -> str:
    carpeta = Path(args.carpeta)
    archivo_consultas, archivo_paginas = buscar(carpeta, "consultas", "queries"), buscar(carpeta, "paginas", "pages")
    if not archivo_consultas or not archivo_paginas:
        raise SystemExit(f"En {carpeta} tienen que estar Consultas.csv y Páginas.csv (Search Console → Rendimiento → Exportar → CSV).")
    consultas = leer_filas(archivo_consultas)
    paginas = [Fila(ruta(f.clave), f.clics, f.impresiones, f.posicion) for f in leer_filas(archivo_paginas)]
    curva = [float(x) for x in args.curva.split(",")] if args.curva else CURVA_CTR
    partes: list[str] = []
    seccion = lambda titulo, cuerpo: partes.append(f"## {titulo}\n\n{cuerpo}")

    total = sum(p.impresiones for p in paginas)
    sospechosas = [q for q in consultas if q.sospechosa]
    media = sum(p.posicion * p.impresiones for p in paginas) / total if total else 0
    lineas = [
        f"- {n(len(paginas))} páginas con impresiones: {n(total)} impresiones, {n(sum(p.clics for p in paginas))} clics, posición media {n(media, 1)}.",
        f"- {n(len(consultas))} consultas visibles, con {n(sum(q.impresiones for q in consultas))} impresiones. Google no muestra las consultas muy poco buscadas, así que la suma no coincide con la de páginas.",
    ]
    if sospechosas:
        lineas.append(f"- Posible tráfico automático: {', '.join(q.clave for q in sospechosas)} ({n(sum(q.impresiones for q in sospechosas))} impresiones bien ubicadas y ningún clic). Van marcadas con *.")
    partes.append("# Oportunidades de SEO\n\n" + "\n".join(lineas))
    marca = lambda f: f.clave + (" *" if f.sospechosa else "")

    oportunidades = a_un_paso(consultas, args.desde, args.hasta)
    seccion(
        f"A un paso: consultas en posición {n(args.desde)} a {n(args.hasta)}",
        f"{n(len(oportunidades))} consultas. Puntaje = impresiones × 1/posición.\n\n"
        + tabla(["#", "Consulta", "Impresiones", "Posición", "Clics", "Puntaje"], [[str(i), marca(f), n(f.impresiones), n(f.posicion, 1), n(f.clics), n(f.puntaje, 1)] for i, f in enumerate(oportunidades[: args.top], 1)]),
    )
    cerca = a_un_paso(paginas, args.desde, args.hasta)
    seccion(
        "A un paso: páginas",
        tabla(["#", "Página", "Impresiones", "Posición", "Clics", "Puntaje"], [[str(i), f.clave, n(f.impresiones), n(f.posicion, 1), n(f.clics), n(f.puntaje, 1)] for i, f in enumerate(cerca[: args.top], 1)]),
    )
    bajo = ctr_bajo(consultas, curva, args.minimo)
    seccion(
        "Clics por debajo de lo esperable en las primeras 10",
        "Candidatas a mejorar título y descripción. Los clics esperados salen de una curva supuesta: sirven para ordenar, no para prometer.\n\n"
        + (tabla(["Consulta", "Impresiones", "Posición", "Clics", "Clics esperados"], [[marca(f), n(f.impresiones), n(f.posicion, 1), n(f.clics), n(e, 1)] for f, e in bajo[: args.top]]) if bajo else "Ninguna."),
    )
    sin_clics = sorted((p for p in paginas if p.clics == 0 and p.impresiones >= args.minimo), key=lambda p: -p.impresiones)
    seccion("Páginas con impresiones y sin clics", tabla(["Página", "Impresiones", "Posición"], [[p.clave, n(p.impresiones), n(p.posicion, 1)] for p in sin_clics[: args.top]]) if sin_clics else "Ninguna.")

    pares = leer_pares(carpeta)
    if pares:
        pisadas = canibalizacion(pares, args.minimo)
        cuerpo = tabla(["Consulta", "Páginas que compiten (impresiones, posición)"], [[q, " · ".join(f"{f.clave} ({n(f.impresiones)}, {n(f.posicion, 1)})" for f in r)] for q, r in pisadas[: args.top]]) if pisadas else "Ninguna consulta con dos páginas nuestras compitiendo."
    else:
        cuerpo = "Sin datos: los exports de Consultas y de Páginas no dicen qué página apareció en cada consulta. Exportá las consultas de cada página sospechosa en seo-data/por-pagina/ (ver el encabezado del script)."
    seccion("Canibalización: dos páginas nuestras para la misma consulta", cuerpo)

    if args.sitemap:
        mapa, vistas = leer_sitemap(args.sitemap), {p.clave for p in paginas}
        cero = sorted(mapa - vistas)
        seccion(f"Páginas del mapa del sitio sin ninguna impresión ({len(cero)} de {len(mapa)})", "\n".join(f"- {p}" for p in cero) or "Ninguna.")
        afuera = sorted(vistas - mapa)
        if afuera:
            seccion("Con impresiones y fuera del mapa (direcciones viejas, redirecciones o no indexables)", "\n".join(f"- {p}" for p in afuera))

    if args.antes:
        archivo = buscar(Path(args.antes), "consultas", "queries")
        if not archivo:
            raise SystemExit(f"En {args.antes} no hay un Consultas.csv para comparar.")
        antes = {f.clave: f for f in leer_filas(archivo)}
        # Positivo = subió. Pesa por impresiones: pasar de 90 a 60 con una impresión no dice nada.
        cambios = sorted(((f, antes[f.clave]) for f in consultas if f.clave in antes and f.impresiones >= args.minimo), key=lambda x: -(x[1].posicion - x[0].posicion) * x[0].impresiones)
        fila = lambda f, a: [f.clave, n(a.posicion, 1), n(f.posicion, 1), n(a.impresiones), n(f.impresiones), n(a.clics), n(f.clics)]
        cab = ["Consulta", "Posición antes", "Posición ahora", "Impr. antes", "Impr. ahora", "Clics antes", "Clics ahora"]
        suben = [fila(f, a) for f, a in cambios if f.posicion < a.posicion][: args.top]
        bajan = [fila(f, a) for f, a in reversed(cambios) if f.posicion > a.posicion][: args.top]
        seccion("Contra el export anterior: las que más subieron", tabla(cab, suben) if suben else "Ninguna.")
        seccion("Contra el export anterior: las que más bajaron", tabla(cab, bajan) if bajan else "Ninguna.")
    return "\n\n".join(partes) + "\n"


def main() -> None:
    p = argparse.ArgumentParser(description="Oportunidades de SEO a partir de los exports de Search Console.")
    p.add_argument("carpeta", nargs="?", default="seo-data", help="carpeta con Consultas.csv y Páginas.csv (por defecto, seo-data)")
    p.add_argument("--sitemap", help="dirección o archivo del sitemap, para encontrar páginas sin impresiones")
    p.add_argument("--antes", help="carpeta con un export anterior, para comparar")
    p.add_argument("--desde", type=float, default=5, help="posición desde la que cuenta 'a un paso' (5)")
    p.add_argument("--hasta", type=float, default=20, help="posición hasta la que cuenta 'a un paso' (20)")
    p.add_argument("--top", type=int, default=20, help="filas por tabla (20)")
    p.add_argument("--minimo", type=int, default=5, help="impresiones mínimas para opinar sobre los clics (5)")
    p.add_argument("--curva", help="CTR esperado por posición, separado por comas: 0.28,0.15,...")
    p.add_argument("--md", help="archivo Markdown donde guardar el informe")
    args = p.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # la consola de Windows no siempre viene en UTF-8
    texto = informe(args)
    print(texto)
    if args.md:
        Path(args.md).write_text(texto, encoding="utf-8", newline="\n")
        print(f"Guardado en {args.md}")


if __name__ == "__main__":
    main()
