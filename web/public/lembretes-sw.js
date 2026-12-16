/* Parte do service worker: mostra os lembretes que o servidor envia. */
self.addEventListener("push", (evento) => {
  const { titulo, corpo, url } = evento.data.json();
  evento.waitUntil(
    self.registration.showNotification(titulo, { body: corpo, icon: "/icone-192.png", lang: "pt-BR", data: { url } }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const url = new URL(evento.notification.data.url, self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: "window" }).then((janelas) => {
      // Nunca troca a página de uma janela aberta: ela pode estar no púlpito.
      const aberta = janelas.find((j) => j.url === url);
      return aberta ? aberta.focus() : self.clients.openWindow(url);
    }),
  );
});
