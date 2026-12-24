/* Service worker da casca do app "Meu acompanhamento" (protótipo v0.1).
   Guarda SÓ os arquivos da casca (index, css, js, manifest, ícones).
   Busca na rede primeiro, para a página nunca ficar velha; sem rede, usa a cópia guardada.
   A API (POST para o Apps Script, outra origem) e qualquer outro pedido ficam só na rede (network-only):
   nenhum dado do paciente é guardado aqui. Só apaga guardados deste app (ma-), nunca os de outra página do mesmo endereço. */
var NOME_CACHE = 'ma-5fd2054bea';
var CASCA = [
  './index.html', './estilo.css', './config.js', './app.js', './manifest.webmanifest',
  './icones/icone.svg', './icones/icone-192.png', './icones/icone-512.png'
];
var URLS_CASCA = CASCA.map(function (caminho) { return new URL(caminho, self.location.href).href; });

var RAIZ = new URL('./', self.location.href).href;

function semBusca(url) { return url.split('?')[0].split('#')[0]; }
function chaveCasca(url) {            /* a raiz da pasta (./) é servida pelo index.html guardado */
  var limpa = semBusca(url);
  if (limpa === RAIZ) return RAIZ + 'index.html';
  return URLS_CASCA.indexOf(limpa) >= 0 ? limpa : '';
}

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(NOME_CACHE)
      .then(function (cache) { return cache.addAll(CASCA.map(function (c) { return new Request(c, {cache: 'reload'}); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(chaves.filter(function (c) { return c.indexOf('ma-') === 0 && c !== NOME_CACHE; }).map(function (c) { return caches.delete(c); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (evento) {
  var pedido = evento.request;
  if (pedido.method !== 'GET') return;                       // POST (API): só rede
  var chave = chaveCasca(pedido.url);
  if (!chave) return;                                        // API, fontes, qualquer outra coisa: só rede
  evento.respondWith(
    fetch(pedido).then(function (resposta) {
      if (resposta && resposta.ok) {
        var copia = resposta.clone();
        caches.open(NOME_CACHE).then(function (cache) { cache.put(chave, copia); });
      }
      return resposta;
    }).catch(function () {
      return caches.match(chave).then(function (guardado) { return guardado || Response.error(); });
    })
  );
});
