/**
 * Marca en el navegador de que ya cargó su cartera. El script de preferencias la lee antes de pintar y pone `data-cartera`
 * en <html>: así Mi cartera abre con el encabezado chico y la plata más arriba, sin que nada salte.
 */
export const CLAVE_HAY_CARTERA = "rinde:hay-cartera";

export function anotarCartera(hay: boolean) {
  if (hay) document.documentElement.dataset.cartera = "";
  else delete document.documentElement.dataset.cartera;
  try {
    if (hay) localStorage.setItem(CLAVE_HAY_CARTERA, "1");
    else localStorage.removeItem(CLAVE_HAY_CARTERA);
  } catch {
    // Sin localStorage (modo privado estricto) la página abre igual: el encabezado se achica un instante después.
  }
}
