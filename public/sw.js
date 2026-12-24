/* Service worker do SoundProfile.
 * Objetivo: deixar o app instalável, abrir rápido e mostrar uma tela amigável sem internet.
 * Páginas e dados NÃO são guardados (têm informações da conta); só arquivos estáticos.
 */
const VERSAO = "sp-v1";
const CACHE_ESTATICO = `${VERSAO}-estatico`;
const PRE_CACHE = ["/offline.html", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE_ESTATICO).then((c) => c.addAll(PRE_CACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => !n.startsWith(VERSAO)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

function ehEstatico(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(?:woff2?|ttf|otf)$/.test(url.pathname);
}

self.addEventListener("fetch", (evento) => {
  const req = evento.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // dados e autenticação sempre vão para a rede

  // Navegação: rede primeiro; sem internet, mostra a página offline.
  if (req.mode === "navigate") {
    evento.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
    return;
  }

  // Arquivos estáticos (com hash no nome): cache primeiro.
  if (ehEstatico(url)) {
    evento.respondWith(
      caches.open(CACHE_ESTATICO).then((cache) =>
        cache.match(req).then(
          (guardado) =>
            guardado ||
            fetch(req).then((resposta) => {
              if (resposta.ok) cache.put(req, resposta.clone());
              return resposta;
            }),
        ),
      ),
    );
  }
});
