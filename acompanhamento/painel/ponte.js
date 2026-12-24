/* ponte.js · faz o painel funcionar em endereço próprio (14.27 da ESPECIFICACAO.md).
   O painel fala com o app por google.script.run, que só existe dentro do Google. Aqui esse mesmo nome vira um POST para o /exec:
   {painel: 'painelResumo', args: [sessao, ...]}. A tela não muda. A sessão vai no corpo do pedido, nunca no endereço.
   Aberto dentro de outra página (iframe), nada é ligado: ninguém consegue pôr o painel por baixo de uma tela falsa. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbwAwnKKoCK3tNqTjM1I4tO6ECN5KyXgNrA7uTrbZIyPD3dVevIZ3EhO0_JZa8M5wkvTxg/exec';
  var SEM_REDE = 'Sem conexão. Verifique a internet e tente de novo.', FALHOU = 'Algo deu errado. Tente de novo em instantes.';
  /* a conexão caiu com uma gravação a caminho: ela pode ter chegado, e repetir sem olhar duplicaria o cadastro */
  var TALVEZ = 'A conexão caiu antes da resposta. Confira se já foi salvo antes de tentar de novo.';
  function semResposta(nome) { return navigator.onLine === false || nome === 'painelEntrar' || (window.CHAMADAS_DE_LEITURA || []).indexOf(nome) >= 0 ? null : TALVEZ; }
  function pedir(nome, args, estado) {
    function errado(msg) { if (estado.errado) estado.errado(new Error(msg)); }
    fetch(API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({painel: nome, args: args}), credentials: 'omit', referrerPolicy: 'no-referrer'})
      .then(function (r) { return r.json().catch(function () { throw new Error(semResposta(nome) || FALHOU); }); }, function () { throw new Error(semResposta(nome) || SEM_REDE); })
      .then(function (r) { if (estado.certo) estado.certo(r); }, function (e) { errado(e.message); });
  }
  function criar(estado) {
    return new Proxy({}, {get: function (alvo, nome) {
      if (nome === 'withSuccessHandler') return function (f) { return criar({certo: f, errado: estado.errado}); };
      if (nome === 'withFailureHandler') return function (f) { return criar({certo: estado.certo, errado: f}); };
      if (typeof nome !== 'string' || !/^painel[A-Z]/.test(nome)) return undefined;
      return function () { pedir(nome, Array.prototype.map.call(arguments, function (v) { return v === undefined ? null : v; }), estado); };
    }});
  }
  if (window.top === window.self) window.google = {script: {run: criar({})}};
  /* fontes: chegam depois da tela, para uma rede lenta nunca segurar a entrada */
  window.addEventListener('load', function () {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Manrope:wght@400;500;600;700&display=swap'; document.head.appendChild(l);
  });
})();
