import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SoundProfile",
    short_name: "SoundProfile",
    description: "Sua música. Sua identidade. Avalie álbuns, monte sua biblioteca e encontre quem sente a música como você.",
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/?origem=app",
    scope: "/",
    display: "standalone",
    background_color: "#08070d",
    theme_color: "#08070d",
    categories: ["music", "social", "entertainment"],
    prefer_related_applications: false,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Buscar", short_name: "Buscar", url: "/buscar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Minha biblioteca", short_name: "Biblioteca", url: "/biblioteca", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mensagens", short_name: "Mensagens", url: "/social/mensagens", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
