import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // A los navegadores, Next les manda primero la página y después el título y la descripción (caen en el medio del HTML).
  // A estos buscadores y redes se los manda arriba de todo, como corresponde. Es la lista de Next (que no incluye a
  // Googlebot) más Googlebot; tests/buscadores.test.ts avisa si Next suma alguno.
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i,
  // El informe semanal Pro arma el PDF con Chromium (src/lib/informe/pdf.ts): el binario y las tipografías de la marca
  // tienen que viajar con esas funciones. También el browsers.json de playwright-core: lo lee al cargarse con una ruta
  // armada en el momento, que Next no detecta solo. Sin él, el 20/12/2026 no salió el informe (tests/informe-vercel.test.ts).
  outputFileTracingIncludes: {
    "/api/informe/enviar": ["./node_modules/@sparticuz/chromium/bin/**", "./node_modules/playwright-core/browsers.json", "./src/lib/informe/fuentes/**"],
    "/api/informe/vista": ["./node_modules/@sparticuz/chromium/bin/**", "./node_modules/playwright-core/browsers.json", "./src/lib/informe/fuentes/**"],
  },
  // Bonos pasó a ser una solapa de Mercados y Metas una de Calculadoras: los links viejos siguen funcionando.
  async redirects() {
    return [
      { source: "/bonos", destination: "/mercados/bonos", permanent: true },
      { source: "/metas", destination: "/calculadoras/metas", permanent: true },
      // La solapa "Comparador" de Pesos se sacó (05/12/2026): Pesos arranca en Billeteras. Permanente (17/12/2026): con una
      // temporal, Google seguía mostrando /pesos, que no tiene contenido, en vez de las páginas que sí.
      { source: "/pesos", destination: "/pesos/billeteras", permanent: true },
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
