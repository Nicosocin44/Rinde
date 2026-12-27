import type { Page } from "@playwright/test";

type MetaGuardada = { nombre: string; objetivo: number; fechaObjetivo: string; aportes: { monto: number }[] };

/** Lo que quedó de verdad en el navegador, no lo que muestra la pantalla. */
export const metasGuardadas = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<MetaGuardada[]>((ok, no) => {
        const r = indexedDB.open("rinde-metas");
        r.onerror = () => no(r.error);
        r.onsuccess = () => {
          const db = r.result;
          const nombre = db.objectStoreNames[0]!;
          const todo = db.transaction(nombre).objectStore(nombre).getAll();
          todo.onsuccess = () => (db.close(), ok(todo.result as MetaGuardada[]));
          todo.onerror = () => no(todo.error);
        };
      }),
  );
