"use client";

import { useEffect } from "react";

/** Registra el service worker, solo en el sitio publicado: en localhost mostraría archivos viejos (ver public/sw.js). */
export function RegistroSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || location.hostname === "localhost" || !("serviceWorker" in navigator)) return;
    const registrar = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") registrar();
    else window.addEventListener("load", registrar, { once: true });
  }, []);
  return null;
}
