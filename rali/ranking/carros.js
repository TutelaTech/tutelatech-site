/* ============================================================================
   carros.js — Rali de Inovação · carrinhos vistos de cima (flat geométrico)

   carroSvg(k, largura, opcoes)  ->  string com um <svg> completo
     k        número inteiro da equipe (0, 1, 2…): o mesmo k dá sempre o mesmo carro
     largura  largura em px (a altura é a metade; viewBox 0 0 48 24, frente à direita)
     opcoes   { numero: '07' }   número no teto/capô (só a partir de 56 px de largura)
              { apagado: true }  o mesmo carro em tons de cinza

   Script comum (ES5), sem dependências. Não usa <defs> nem id.
   ============================================================================ */
var carroSvg = (function () {
  'use strict';

  // [carroceria, contorno, detalhe, tom, nome, detalhe da 2ª volta, nome desse detalhe]
  // O contorno é sempre um tom médio: aparece no asfalto escuro e no cartão branco.
  // tom: 0 = número branco · 1 = número escuro · 2 = número e faróis escuros
  // Nenhuma carroceria é cinza: o cinza fica só para o carro "apagado" (equipe fora da corrida).
  var CORES = [
    ['#EE3B3B', '#A31C28', '#FFFFFF', 0, 'vermelho', '#FFD84D', 'amarelos'],
    ['#2EA3F2', '#1466AE', '#FFD84D', 1, 'azul-céu', '#FFFFFF', 'brancos'],
    ['#FFCC1F', '#B98500', '#2B4BD8', 2, 'amarelo', '#EE3B3B', 'vermelhos'],
    ['#8E59F0', '#5A2FB6', '#C6F432', 0, 'roxo', '#FFFFFF', 'brancos'],
    ['#22B573', '#0F774A', '#FFD84D', 1, 'verde', '#FFFFFF', 'brancos'],
    ['#FF7A1F', '#B94A00', '#FFFFFF', 1, 'laranja', '#2B4BD8', 'azuis'],
    ['#3558F0', '#1D33A6', '#FF8A1F', 0, 'azul-royal', '#FFFFFF', 'brancos'],
    ['#F5F7FA', '#8C9BB3', '#EE3B3B', 2, 'branco', '#2E7CF6', 'azuis'],
    ['#F2459A', '#AC1D66', '#FFFFFF', 1, 'rosa', '#FFD84D', 'amarelos'],
    ['#12BFAE', '#0A7D73', '#FFD84D', 1, 'turquesa', '#FFFFFF', 'brancos'],
    ['#C9A7FF', '#7A55C8', '#3B1F8F', 1, 'lilás', '#F2459A', 'rosa'],
    ['#A8DB2E', '#6A9410', '#7A3FE0', 2, 'lima', '#0B1424', 'pretos']
  ];
  var CINZA = ['#6C7789', '#4C566A', '#A3ADBD', 0];
  var VIDRO = '#0B1424', BRILHO = '#4F74A8', PNEU = '#5F6B84', FAROL = '#FFE9A8';

  /* ---- peças ---- */
  function forma(d, cor, extra) {
    return '<path d="' + d + '" fill="' + cor + '"' + (extra || '') + '/>';
  }
  function ret(x, y, w, h, raio, cor, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + raio +
      '" fill="' + cor + '"' + (extra || '') + '/>';
  }
  function bola(x, y, r, cor) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + cor + '"/>';
  }
  function traco(d, cor, w) {
    return '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="' + w + '" stroke-linecap="round"/>';
  }
  // Desenha a metade de cima e repete espelhada em torno do eixo do carro (y = 12).
  function par(s) {
    return s + '<g transform="matrix(1 0 0 -1 0 24)">' + s + '</g>';
  }
  function num(n, x, cor) {
    if (!n) return '';
    var t = n.length > 2 ? 5.2 : 7;
    return '<text x="' + x + '" y="' + (12 + t * 0.36) + '" font-size="' + t + '" text-anchor="middle" fill="' + cor +
      '" font-weight="800" font-family="\'Barlow Semi Condensed\',\'Arial Narrow\',Arial,sans-serif">' + n + '</text>';
  }

  /* ---- modelos (cada um devolve o miolo do svg) ---- */

  // 0 · GT: cupê baixo, capô longo em cunha, faixa central
  function gt(t, n) {
    return par(forma('M26.4 4.7 27.5 2.8Q28.9 2.6 28.9 3.7V4.7Z', t.c, t.o)) +
      par(forma('M2.6 12.3V6.6C2.6 4.8 3.9 3.7 6 3.6 11 3.5 15 4.4 21 4.4 25 4.4 28 3.9 31 4 34.5 4.1 38.6 5.9 42.2 6.9Q45.6 7.8 45.6 10.8V12.3', t.c, t.o)) +
      ret(3.2, 10.4, 8.6, 3.2, 0, t.d) + ret(30.6, 10.4, 14.4, 3.2, 0, t.d) +
      par(forma('M11.4 12.3V8.1Q11.4 6.7 13 6.6L24.6 6.2C28.8 6.3 30.9 8.8 31 12.3', t.v)) +
      par(forma('M14.6 12.3V8.3Q14.6 7.4 15.6 7.4H23.2Q25.2 8.2 25.4 12.3', t.c)) +
      traco('M27.3 8.4Q28.9 9.5 29.2 11.2', t.l, 1) +
      par(traco('M38.2 6.9 42.3 8', t.f, 1.2)) +
      num(n, 20, t.n);
  }

  // 1 · Fórmula: corpo fino, rodas expostas, asas na frente e atrás
  function formula(t, n) {
    return ret(40.8, 3.6, 4, 16.8, 1, t.d, t.o) +
      par(ret(6.4, 2.2, 8, 4.4, 1.2, t.p) + ret(32.8, 2.6, 7.4, 4.2, 1.2, t.p) +
        ret(9.6, 6, 1.6, 3.4, 0, t.p) + ret(35.8, 6.4, 1.4, 4, 0, t.p)) +
      par(forma('M4.4 12.3V9.6L13 8.9C14.8 8.8 14.8 6.3 17 6.3H25.4C27.6 6.3 28.2 8.5 30.2 8.8L43.6 10.9Q45.2 11.1 45.2 12.3', t.c, t.o)) +
      forma('M23.2 12a2.6 2.6 0 0 1 2.6-2.6h1.8q3 .5 3.4 2.6-.4 2.1-3.4 2.6h-1.8a2.6 2.6 0 0 1-2.6-2.6', t.v) +
      bola(26, 12, 1.9, t.d) +
      ret(1.8, 4.6, 4.4, 14.8, 0.9, t.d, t.o) +
      num(n, 18, t.n);
  }

  // 2 · Hatch de rali: curto e quadrado, aerofólio grande, quatro faróis de milha
  function hatch(t, n) {
    return par(ret(9.2, 1.8, 6.6, 4, 1.2, t.p) + ret(31, 1.8, 6.6, 4, 1.2, t.p) +
        forma('M26.6 4.4 27.6 2.4Q29 2.2 29 3.4V4.4Z', t.c, t.o)) +
      par(forma('M5 12.3V6.4Q5 3.7 7.8 3.6H30L38 4.2Q43.5 4.8 43.6 9.4V12.3', t.c, t.o)) +
      par(ret(30.2, 8, 8.6, 1.9, 0, t.d)) +
      par(forma('M10.8 12.3V7.8Q10.8 6.1 12.5 6H25.4C28.6 6 30.6 8.2 30.8 12.3', t.v)) +
      par(forma('M13 12.3V8Q13 7.1 14 7.1H23.4Q24.9 8.4 25 12.3', t.c)) +
      (n ? '' : ret(22.5, 10.8, 1.7, 2.4, 0.6, t.v)) +
      traco('M27 8.3Q28.8 9.4 29.1 11.2', t.l, 1) +
      ret(38.6, 6.6, 3, 10.8, 1.5, t.v) +
      bola(40.1, 8.1, 1, t.a) + bola(40.1, 10.7, 1, t.a) + bola(40.1, 13.3, 1, t.a) + bola(40.1, 15.9, 1, t.a) +
      ret(3.4, 4.4, 4, 15.2, 1, t.d, t.o) +
      num(n, 18.9, t.n);
  }

  // 3 · Picape baja: rodas grandes para fora, caçamba com estepe, cabine dupla
  function picape(t, n) {
    return ret(43.6, 6.8, 2.3, 10.4, 1, t.d, t.o) +
      par(ret(5.6, 1.4, 9, 4.6, 1.3, t.p) + ret(32.4, 1.4, 9, 4.6, 1.3, t.p) +
        forma('M6.6 5.4 7.8 3.6H12.4L13.6 5.4Z', t.c, t.o) + forma('M33.4 5.4 34.6 3.6H39.2L40.4 5.4Z', t.c, t.o)) +
      par(forma('M3 12.3V6.6Q3 5.2 4.4 5.2H41Q44.6 5.4 44.8 9V12.3', t.c, t.o)) +
      ret(4.8, 7, 12.2, 10, 1, t.b) +
      bola(10.9, 12, 3.5, t.p) + bola(10.9, 12, 1.5, t.d) +
      ret(17.5, 6.2, 1.6, 11.6, 0.8, t.d) +
      par(forma('M19.8 12.3V7.6Q19.8 6.6 20.8 6.6H32C34.6 6.6 35.8 8.8 36 12.3', t.v)) +
      par(forma('M21.6 12.3V8.4Q21.6 7.6 22.4 7.6H30.8Q32.2 8.6 32.3 12.3', t.c)) +
      traco('M33.6 8.4Q34.8 9.5 35 11.2', t.l, 1) +
      par(ret(38, 8, 3.6, 1.2, 0.6, t.v)) +
      par(ret(42.8, 6.3, 1.4, 2.6, 0.6, t.f)) +
      num(n, 26.9, t.n);
  }

  // 4 · Elétrico: gota lisa (frente redonda, traseira mais estreita), teto de vidro inteiro, barra de luz e raio
  function eletrico(t, n) {
    return par(ret(8.6, 3, 6.4, 4, 1.2, t.p) + ret(29.4, 1.9, 6.4, 4, 1.2, t.p)) +
      par(forma('M3.4 12.3C3.4 8.6 4.4 6 7 5.4 14 3.9 21 3.5 30 3.5 39.4 3.5 44.8 7 44.8 12.3', t.c, t.o)) +
      par(forma('M11.4 12.3Q11.4 11 12.6 10.6C18 9 23.5 6.6 29.2 6.6 34.2 6.6 37.4 9 37.4 12.3', t.v)) +
      traco('M32.6 8.4Q35.2 9.4 35.6 11.2', t.l, 1) +
      traco('M40.6 6.8Q43.2 9.2 43.2 12T40.6 17.2', t.d, 1.1) +
      forma('M9.6 8.6 6.6 12.6H8.2L7 15.4 10 11.4H8.4Z', t.d) +
      num(n, 28.2, '#FFFFFF');
  }

  // 5 · Protótipo: largo e baixo, para-lamas separados do bico, asa de ponta a ponta
  function prototipo(t, n) {
    return ret(36.6, 6.4, 8.6, 11.2, 1.2, t.p) +
      par(forma('M3.4 12.3V4.6Q3.4 3 5 3H14.5L26 5Q27.8 5.3 28.6 4.2 29.5 2.9 31.2 2.9H41.5C44.4 2.9 45.6 4.2 45.6 5.6 45.6 7 44.6 7.8 43 7.8H38Q36.4 7.8 36.4 8.9 36.4 9.6 37.6 9.7L44 10.5Q45.4 10.8 45.4 12.3', t.c, t.o)) +
      par(forma('M20 12.3Q20 11.2 21.2 10.8C24 9.8 26 8.4 29 8.4 32.6 8.4 35 10 35 12.3', t.v)) +
      traco('M30.8 9.7Q32.8 10.2 33.2 11.4', t.l, 1) +
      (n ? '' : ret(6.4, 11.3, 12, 1.4, 0.7, t.d)) +
      par(ret(8, 5.4, 5, 1.1, 0.55, t.b)) +
      par(ret(42.8, 4.2, 1.4, 2.4, 0.6, t.f)) +
      ret(1.8, 2.6, 3.8, 18.8, 1, t.d, t.o) +
      num(n, 12.8, t.n);
  }

  var MODELOS = [['GT', gt], ['Fórmula', formula], ['Hatch de rali', hatch],
    ['Picape baja', picape], ['Elétrico', eletrico], ['Endurance', prototipo]];

  // Modelo = k % 6. A cor anda pela paleta e pula uma casa a cada volta de 12,
  // então a dupla modelo+cor não se repete (as 72 combinações saem para k = 0…71).
  // A cada 72 equipes muda a cor dos detalhes (faixas, asas, para-choques): 144 carros diferentes.
  function cor(k) {
    return (k + Math.floor(k / 12)) % 12;
  }
  // onde fica o número (e o disco da 2ª volta) em cada modelo
  var DISCO_X = [20, 18, 18.9, 26.9, 28.2, 12.8];
  function volta(k) {
    return Math.floor(k / 72) % 2;
  }
  // k aceito: inteiro de 0 em diante; qualquer outra coisa vira 0 (nunca quebra a página)
  function limparK(k) {
    k = Math.abs(Math.round(+k));
    return isFinite(k) ? k : 0;
  }

  function carroSvg(k, largura, opcoes) {
    var o = opcoes || {};
    k = limparK(k);
    largura = +largura;
    if (!isFinite(largura) || largura <= 0) largura = 48;
    var c = o.apagado ? CINZA : CORES[cor(k)];
    var t = {
      c: c[0], b: c[1], d: !o.apagado && volta(k) ? c[5] : c[2],
      n: c[3] ? '#0B2545' : '#FFFFFF',
      f: o.apagado ? c[2] : c[3] > 1 ? VIDRO : FAROL,
      a: o.apagado ? c[2] : FAROL,
      v: o.apagado ? '#2E3848' : VIDRO,
      l: o.apagado ? '#566277' : BRILHO,
      p: o.apagado ? '#465064' : PNEU,
      // contorno com pelo menos ~1 px, mesmo no carro pequeno da pista
      o: ' stroke="' + c[1] + '" stroke-width="' + Math.max(0.7, Math.round(5300 / largura) / 100) + '" stroke-linejoin="round"'
    };
    var n = o.numero != null && largura >= 56 ? String(o.numero).replace(/[<>&"]/g, '') : '';
    var disco = !o.apagado && volta(k), x = DISCO_X[k % 6], raio = n ? 4.6 : 3.4;
    // na 2ª volta o número vai num disco branco no teto (e o disco aparece mesmo sem número)
    var extra = disco ? bola(x, 12, raio, '#FFFFFF') + '<circle cx="' + x + '" cy="12" r="' + raio + '" fill="none" stroke="' + t.d + '" stroke-width="1"/>' + (n ? num(n, x, '#0B2545') : '') : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" class="carro" viewBox="0 0 48 24" width="' + largura +
      '" height="' + largura / 2 + '" aria-hidden="true" focusable="false">' +
      MODELOS[k % 6][1](t, disco ? '' : n) + extra + '</svg>';
  }

  // Ficha do carro, para legendas:
  // carroSvg.ficha(7)  -> { modelo: 'Fórmula', cor: 'branco', detalhes: '' }
  // carroSvg.ficha(79) -> { modelo: 'Fórmula', cor: 'branco', detalhes: 'azuis' }
  carroSvg.ficha = function (k) {
    k = limparK(k);
    var c = CORES[cor(k)];
    return { modelo: MODELOS[k % 6][0], cor: c[4], detalhes: volta(k) ? c[6] : '', disco: !!volta(k) };
  };

  return carroSvg;
})();
