import type { MetadataRoute } from "next";

// Permite "Adicionar à tela de início" no celular (Android e iPhone).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Semeador",
    short_name: "Semeador",
    description: "Posts, ofertas-semente e tráfego pago para negócio local.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1f6f4a",
    lang: "pt-BR",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
