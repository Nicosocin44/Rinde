import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Las imágenes para Instagram quedan abiertas: Instagram las baja de ahí al publicar.
    rules: [{ userAgent: "*", allow: ["/", "/api/instagram/imagen/"], disallow: ["/api/", "/sistema", "/admin"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
