import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // El informe semanal Pro arma el PDF con Chromium (src/lib/informe/pdf.ts): el binario y las tipografías de la marca
  // tienen que viajar con esas funciones.
  outputFileTracingIncludes: {
    "/api/informe/enviar": ["./node_modules/@sparticuz/chromium/bin/**", "./src/lib/informe/fuentes/**"],
    "/api/informe/vista": ["./node_modules/@sparticuz/chromium/bin/**", "./src/lib/informe/fuentes/**"],
  },
  // Bonos pasó a ser una solapa de Mercados y Metas una de Calculadoras: los links viejos siguen funcionando.
  async redirects() {
    return [
      { source: "/bonos", destination: "/mercados/bonos", permanent: true },
      { source: "/metas", destination: "/calculadoras/metas", permanent: true },
      // La solapa "Comparador" de Pesos se sacó (05/12/2026): Pesos arranca en Billeteras. Temporal, por si vuelve.
      { source: "/pesos", destination: "/pesos/billeteras", permanent: false },
    ];
  },
  // View Transitions: desde Next 16.3 funcionan sin flag (componente <ViewTransition> de React 19.3).
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
