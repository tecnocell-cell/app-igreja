import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A versão nova só assume pelo botão "Atualizar" (VersaoNova.tsx) ou quando o app é fechado e reaberto.
      // "autoUpdate" recarregaria a página sozinho, o que não pode acontecer no púlpito.
      registerType: "prompt",
      includeAssets: ["icone.svg", "apple-touch-icon.png"],
      manifest: {
        id: "/",
        name: "Pregador",
        short_name: "Pregador",
        description: "Mensagens em tópicos, prontas para o púlpito",
        lang: "pt-BR",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#f6f4ef",
        theme_color: "#1f3a5f",
        icons: [
          { src: "icone-192.png", sizes: "192x192", type: "image/png" },
          { src: "icone-512.png", sizes: "512x512", type: "image/png" },
          { src: "icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // A Bíblia inteira (4 MB) entra junto: ninguém sabe de antemão que livro vai abrir no púlpito.
        globPatterns: ["**/*.{js,css,html,svg,woff2}", "fundos/*.webp", "gravuras/*.webp", "biblia/*.{json,txt}"],
        // O leitor de PDF é grande e só serve para importar, o que já exige conexão.
        globIgnores: ["assets/pdf*"],
        // Na primeira visita, o uso offline já vale sem recarregar. Versões novas continuam esperando.
        clientsClaim: true,
        importScripts: ["lembretes-sw.js"],
        // Cerca de 20 MB que nem todos usam: fica no aparelho o que foi aberto, ou tudo, pelo botão da Bíblia.
        runtimeCaching: [
          // Os mapas comprados vêm do servidor. O texto de todos fica no aparelho; as figuras, as que já foram vistas.
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/mapas/") && !url.pathname.endsWith(".pdf"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "mapas" },
          },
          // O e-book do panorama, também comprado: o texto e as páginas já vistas ficam no aparelho.
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/panorama-pdf/"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "panorama-pdf" },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/estudo/"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "estudo-3" },
          },
        ],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  server: {
    port: 5190,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:3400" },
  },
});
