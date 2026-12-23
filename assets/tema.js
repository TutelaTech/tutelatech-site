/* Tema claro ou escuro, igual em todas as páginas da Tutela Tech e do Rali.
   O site abre no claro. A escolha de quem troca fica guardada neste aparelho e vale em todas as páginas e guias abertas. */
(function () {
  var raiz = document.documentElement, CHAVE = 'tema';
  function escuroGuardado() { try { return localStorage.getItem(CHAVE) === 'escuro'; } catch (e) { return raiz.getAttribute('data-theme') === 'dark'; } }
  function vestir(escuro) {
    var dica = escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro';
    raiz.setAttribute('data-theme', escuro ? 'dark' : 'light');
    [].forEach.call(document.querySelectorAll('[data-tema]'), function (b) { b.setAttribute('aria-label', dica); b.title = dica; });
  }
  function conferir() { vestir(escuroGuardado()); }
  conferir();                                                   // antes de a página aparecer, para não piscar
  document.addEventListener('DOMContentLoaded', conferir);
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-tema]')) return;
    var escuro = raiz.getAttribute('data-theme') !== 'dark';
    try { localStorage.setItem(CHAVE, escuro ? 'escuro' : 'claro'); } catch (x) {}
    vestir(escuro);
  });
  window.addEventListener('storage', function (e) { if (e.key === CHAVE) conferir(); });   // outra guia trocou
  window.addEventListener('pageshow', function (e) { if (e.persisted) conferir(); });       // voltou pelo botão do navegador
})();
