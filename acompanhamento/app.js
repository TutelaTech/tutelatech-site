/* app.js · página do paciente do app "Meu acompanhamento" (protótipo v0.1, Tutela Tech).
   JS puro, sem módulos e sem build. index.html carrega config.js, demo-dados.js e app.js, nesta ordem.
   Fala com a API (Apps Script) por api(acao, dados): POST text/plain com {acao, token, sessao, dados}.
   Três jeitos de falar com o servidor, nesta ordem: google.script.run (página servida pelo Apps Script, chama apiPaciente),
   fetch em CONFIG_APP.API_URL, ou o DemoApi (demo-dados.js) quando não há nenhum dos dois.
   Os trechos entre SO-NA-PAGINA-INICIO e SO-NA-PAGINA-FIM (demonstração e service worker) não entram no Paciente.html
   gerado por ferramentas/montar-paciente.js.
   O token fica só no aparelho (localStorage) e nunca aparece na tela. */
(function () {
  'use strict';

  var CONFIG = window.CONFIG_APP || {API_URL: '', NOME_APP: 'Meu acompanhamento', VERSAO: '0.1'};
  var NO_GOOGLE = typeof google !== 'undefined' && !!google.script && !!google.script.run;
  var DEMO = !NO_GOOGLE && !CONFIG.API_URL;
  var CHAVES = {token: 'ma_token', sessao: 'ma_sessao', expira: 'ma_expira', paciente: 'ma_paciente', config: 'ma_config', hoje: 'ma_hoje_cache', nomes: 'ma_mostrar_nomes'};
  var SEGUNDOS_NOMES = 60;
  var CATEGORIAS = {agenda: 'Agenda', documentos: 'Documentos', renovacao: 'Renovação de receita', outros: 'Outros'};
  var CANAIS_ROTULO = {telegram: 'Telegram', email: 'E-mail', agenda: 'Agenda do celular', nenhum: 'Sem lembretes'};
  var CANAL_DESLIGADO = 'A clínica ainda não ligou este canal.';
  var DIAS_ROTULO = {seg: 'seg', ter: 'ter', qua: 'qua', qui: 'qui', sex: 'sex', sab: 'sáb', dom: 'dom'};
  var ABAS = [
    {id: 'hoje', rotulo: 'Hoje', icone: 'casa'}, {id: 'plano', rotulo: 'Plano', icone: 'pilula'}, {id: 'exames', rotulo: 'Exames', icone: 'lupa'},
    {id: 'dicas', rotulo: 'Dicas', icone: 'estrela'}, {id: 'mais', rotulo: 'Mais', icone: 'mais'}
  ];

  var estado = {
    tela: '', aba: 'hoje', voltar: 'mais', paciente: null, config: null, hoje: null, hojeDaEntrada: null, hojeSalvoEm: '', hojeBuscadoEm: 0, hojePedido: 0, hojeAvisado: false, offline: false,
    promptInstalar: null, ativacao: null, pin: {digitos: '', msg: '', tipoMsg: '', enviando: false, ajuda: false, bloqueadoAte: ''},
    plano: null, exames: null, dicas: null, faq: null, duvidas: null, consultas: null, comunicados: null, abasVistas: {},
    formExame: null, doseAberta: '', desfeitas: {}, marcando: '', marcacoes: 0, pref: {}, prefErro: null, prefEmail: null, prefFila: null, agenda: null, agendaFeita: '', telegramLink: null, temporizadorNomes: null,
    enviandoForm: '', instrucoesIphone: false
  };
  var raiz = null;

  /* ---------- armazenamento local ---------- */
  /* Dentro do Google e em alguns iPhones o localStorage pode falhar: o que não deu para gravar fica na memória até fechar a página. */
  var memoria = {};
  function ler(chave) {
    if (Object.prototype.hasOwnProperty.call(memoria, chave)) return memoria[chave];
    try { return window.localStorage.getItem(chave); } catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { window.localStorage.setItem(chave, valor); delete memoria[chave]; } catch (e) { memoria[chave] = String(valor); }
  }
  function apagar(chave) { delete memoria[chave]; try { window.localStorage.removeItem(chave); } catch (e) { /* nada */ } }
  function lerJSON(chave) { var v = ler(chave); if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } }
  function gravarJSON(chave, obj) { gravar(chave, JSON.stringify(obj)); }

  /* ---------- sessão neste aparelho ---------- */
  /* O servidor manda expira_em em hora de Brasília, sem fuso; aqui fica o instante em milissegundos. Sem ele, valem 12 horas. */
  function guardarSessao(d) {
    var p = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(String(d.expira_em || '')), agora = Date.now(), ate = 0;
    if (p) ate = DEMO ? new Date(+p[1], p[2] - 1, +p[3], +p[4], +p[5]).getTime() : Date.UTC(+p[1], p[2] - 1, +p[3], +p[4] + 3, +p[5]);
    if (!(ate > agora && ate < agora + 24 * 3600000)) ate = agora + 12 * 3600000;
    gravar(CHAVES.sessao, d.sessao); gravar(CHAVES.expira, String(ate));
  }
  function temSessao() { return !!ler(CHAVES.sessao); }
  function sessaoVencida() { return temSessao() && !(Number(ler(CHAVES.expira)) > Date.now()); }
  function exigeSessao(tela) { return tela !== 'pin' && tela !== 'ativar'; }
  /* apaga o que o app guardou aqui (só o token fica, se soToken), na memória da página também */
  function apagarGuardado(soToken) {
    Object.keys(CHAVES).forEach(function (k) { if (!soToken || k !== 'token') apagar(CHAVES[k]); });
    ['paciente', 'config', 'hoje', 'hojeDaEntrada', 'plano', 'exames', 'dicas', 'faq', 'duvidas', 'consultas', 'comunicados', 'formExame', 'agenda', 'telegramLink'].forEach(function (k) { estado[k] = null; });
    estado.abasVistas = {}; estado.hojeSalvoEm = ''; estado.doseAberta = ''; estado.desfeitas = {}; estado.agendaFeita = ''; estado.pref = {}; estado.prefErro = null; estado.prefEmail = null; estado.prefFila = null;
  }
  function sessaoVenceu() { apagarGuardado(true); mostrarTela('pin', {msg: 'Sua sessão expirou. Digite o PIN de novo.', tipo: 'erro'}); }

  /* ---------- utilitários ---------- */
  function h(texto) {
    return String(texto == null ? '' : texto).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; });
  }
  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function hojeISO() { return agoraISO().slice(0, 10); }
  /* O servidor trabalha em hora de Brasília: a página também, mesmo com o celular em outro fuso. A demonstração usa o relógio do computador. */
  function agoraISO() {
    var d = new Date();
    if (!DEMO) return new Date(d.getTime() - 3 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
    return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()) + ' ' + dois(d.getHours()) + ':' + dois(d.getMinutes());
  }
  function horaAgora() { return agoraISO().slice(11, 16); }
  function fusoHtml() { return DEMO || new Date().getTimezoneOffset() === 180 ? '' : '<p class="mini suave mb2">Os horários do app são de Brasília.</p>'; }
  function somarMinutosISO(isoDataHora, n) {
    var d = String(isoDataHora).split(' '), p = d[0].split('-'), hm = (d[1] || '00:00').split(':');
    var t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], +hm[0], +hm[1] + n));
    return t.getUTCFullYear() + '-' + dois(t.getUTCMonth() + 1) + '-' + dois(t.getUTCDate()) + ' ' + dois(t.getUTCHours()) + ':' + dois(t.getUTCMinutes());
  }
  function dataLocal(iso) { var p = String(iso || '').slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fData(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function fDataCurta(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1]; }
  function fDataHora(iso) { if (!iso) return ''; var hr = String(iso).slice(11, 16); return fData(iso) + (hr ? ' às ' + hr : ''); }
  function fDataExtenso(iso) {
    try { return dataLocal(iso).toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'}); } catch (e) { return fData(iso); }
  }
  function fDiasRestantes(n) {
    if (n == null) return '';
    if (n < 0) return 'prazo passou há ' + plural(-n, 'dia', 'dias');
    if (n === 0) return 'o prazo é hoje';
    return n === 1 ? 'falta 1 dia' : 'faltam ' + n + ' dias';
  }
  function plural(n, um, muitos) { return n + ' ' + (n === 1 ? um : muitos); }
  function sim(v) { return v === true || v === 'sim'; }
  function diasSemanaTexto(ds) {
    if (!ds || ds === 'todos') return 'Todos os dias';
    return ds.split(';').map(function (d) { return DIAS_ROTULO[d] || d; }).join(', ');
  }
  function ehIphone() { return /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream; }
  function instalado() {
    return window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }
  /* c = config ou convite; sem o campo (servidor antigo) o canal vale como ligado */
  function canalDesligado(canal, c) { return (canal === 'telegram' && c.telegram_bot === '') || (canal === 'email' && c.email_ligado === false); }
  function linkWhats(texto) {
    var numero = (estado.config && estado.config.whatsapp_clinica) || '';
    return 'https://wa.me/' + h(String(numero).replace(/\D/g, '')) + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }
  function baixar(nome, conteudo, tipo) {
    var blob = new Blob([conteudo], {type: tipo});
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nome; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
  }

  /* ---------- ícones SVG (traço 1.75, desenhados aqui; sem biblioteca) ---------- */
  var ICONES = {
    casa: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-6h4v6"/>',
    pilula: '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
    sino: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    documento: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    seta: '<path d="m9 6 6 6-6 6"/>',
    setaEsq: '<path d="m15 6-6 6 6 6"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    saida: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    estrela: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1L3.2 9.4l6.1-.8z"/>',
    baixar: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
    externo: '<path d="M14 4h6v6M20 4l-9 9M18 13v7H4V6h7"/>',
    aviso: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17.5v.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    pular: '<path d="M5 6l8 6-8 6zM17 6v12"/>',
    aviao: '<path d="M21 4 3 11l7 2 2 7z"/><path d="m10 13 11-9"/>',
    olho: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    olhoFechado: '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.5 6.6C4 8.2 2 12 2 12s3.5 6 10 6c1.6 0 3-.3 4.3-.9M9.9 5.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-2.6 3.4"/>',
    celular: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    apagar: '<path d="M20 6H9l-5 6 5 6h11z"/><path d="m12 9.5 5 5M17 9.5l-5 5"/>',
    desfazer: '<path d="M8.5 5 4.5 9l4 4"/><path d="M4.5 9H14a5.5 5.5 0 0 1 0 11H9"/>'
  };
  function icone(nome, classe) {
    return '<svg class="icone' + (classe ? ' ' + classe : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONES[nome] || '') + '</svg>';
  }

  /* ---------- API ---------- */
  var SEM_REDE = {erro: 'sem_rede', msg: 'Sem conexão. Verifique a internet e tente de novo.'};
  function pedirGoogle(corpo) {
    return new Promise(function (resolver, rejeitar) {
      google.script.run.withSuccessHandler(resolver).withFailureHandler(function (e) {
        var texto = String((e && e.message) || e || '');
        rejeitar(navigator.onLine === false || /network|http 0|connection|conex/i.test(texto) ? SEM_REDE : {erro: 'interno', msg: MSG_INTERNO});
      }).apiPaciente(corpo);
    });
  }
  function pedirFetch(corpo) {
    return fetch(CONFIG.API_URL, {
      method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(corpo)
    }).then(function (r) {
      return r.json().catch(function () { throw {erro: 'interno', msg: MSG_INTERNO}; });
    }, function () { throw SEM_REDE; });
  }
  var MSG_INTERNO = 'Algo deu errado. Tente de novo em instantes.';
  function api(acao, dados) {
    var corpo = {acao: acao, token: ler(CHAVES.token) || '', sessao: ler(CHAVES.sessao) || '', dados: dados || {}};
    var pedido;
    if (NO_GOOGLE) pedido = pedirGoogle(corpo);
    else if (!DEMO) pedido = pedirFetch(corpo);
    else if (window.DemoApi) pedido = window.DemoApi.chamar(acao, corpo.token, corpo.sessao, corpo.dados);
    else pedido = Promise.reject({erro: 'sem_servidor', msg: 'Esta página ainda não foi ligada à clínica. Fale com a clínica.'});
    return pedido.then(function (r) {
      if (r && r.ok) { estado.offline = false; return r.dados; }
      var e = r || {};
      var extra = e.dados && typeof e.dados === 'object' ? e.dados : {};
      var erro = {erro: e.erro || 'interno', msg: e.msg || (e.erro === 'bloqueado' ? 'Muitas tentativas. Espere 15 minutos e tente de novo.' : MSG_INTERNO),
        tentativas_restantes: e.tentativas_restantes != null ? e.tentativas_restantes : extra.tentativas_restantes,
        bloqueado_ate: e.bloqueado_ate || extra.bloqueado_ate || '', status: e.status || extra.status || ''};
      /* resposta atrasada de uma sessão que já saiu ou foi trocada: não derruba a de agora */
      if (corpo.token !== (ler(CHAVES.token) || '') || corpo.sessao !== (ler(CHAVES.sessao) || '')) throw erro;
      if (erro.erro === 'sessao_expirada' || erro.erro === 'nao_autenticado') sessaoVenceu();
      else if (erro.erro === 'token_invalido') { apagarGuardado(); iniciar('Este aparelho não está ativado. Use o código do convite.'); }
      else if (erro.erro === 'acesso_suspenso' && acao !== 'ativar' && acao !== 'convite') {
        apagarGuardado(erro.status !== 'encerrado');   /* encerrado apaga tudo; pausado ou bloqueado mantêm o token, para voltar com o mesmo PIN */
        if (erro.status === 'encerrado') mostrarTela('ativar', {reiniciar: true, raiz: true, aviso: erro.msg});
        else mostrarTela('pin', {msg: erro.msg, tipo: 'erro'});
      }
      throw erro;
    }, function (e) {
      if (e && e.erro === 'sem_rede') estado.offline = true;
      throw (e && e.erro) ? e : {erro: 'interno', msg: MSG_INTERNO};
    });
  }

  /* ---------- casca: render, barra, toast, modal ---------- */
  /* manter = true: redesenha a mesma tela sem voltar ao topo e devolve o foco ao mesmo botão (mesmo que ele tenha virado "Enviando...") */
  var focoEnviando = '';
  /* Regra 60-30-10: o dourado é de UMA ação por tela. Com várias doses, exames ou consultas, fica dourada só a primeira; as outras usam o botão comum. */
  function umDestaque(html) { var n = 0; return html.replace(/botao--destaque/g, function (m) { return n++ ? 'botao--comum' : m; }); }
  function render(html, comBarra, manter) {
    var rolagem = window.pageYOffset, ativo = document.activeElement, foco = manter ? marcaDoFoco(ativo) || (ativo === document.body ? focoEnviando : '') : '';
    focoEnviando = '';
    raiz.innerHTML = umDestaque(html) + (comBarra ? barraHtml() : '');
    if (manter) {
      raiz.firstElementChild.classList.add('tela--parada');
      window.scrollTo(0, rolagem);
      if (foco) focar(raiz.querySelector(foco) || raiz.querySelector('[data-foco-inicial]'));
      return;
    }
    window.scrollTo(0, 0);
    if (!modalAberto()) focar(raiz.querySelector('[data-foco-inicial]'));
  }
  function focar(alvo) {
    if (!alvo) return;
    if (!/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(alvo.tagName) && !alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    try { alvo.focus({preventScroll: true}); } catch (e) { alvo.focus(); }
    if (alvo.value && /^(text|email|textarea)$/.test(alvo.type)) { var v = alvo.value; alvo.value = ''; alvo.value = v; }   /* cursor no fim: em campo redesenhado ele cai no começo */
  }
  /* seletor que reencontra o elemento com foco depois do redesenho ('' se não der) */
  function marcaDoFoco(el) {
    if (!el || !raiz.contains(el)) return '';
    if (el.hasAttribute('data-foco-inicial')) return '[data-foco-inicial]';
    var s = '';
    ['data-acao', 'data-tela', 'data-aba', 'data-item', 'data-horario', 'data-status', 'data-dose-chave', 'data-exame', 'data-consulta', 'data-resposta', 'href', 'name', 'value'].forEach(function (n) {
      if (el.hasAttribute(n) && (n !== 'value' || el.type === 'radio')) s += '[' + n + '="' + String(el.getAttribute(n)).replace(/["\\]/g, '\\$&') + '"]';
    });
    return s;
  }
  function barraHtml() {
    return '<nav class="barra" aria-label="Principal">' + ABAS.map(function (a) {
      return '<button type="button" class="barra__aba" data-acao="aba" data-aba="' + a.id + '"' + (estado.aba === a.id ? ' aria-current="page"' : '') + '>' + icone(a.icone) + '<span>' + a.rotulo + '</span></button>';
    }).join('') + '</nav>';
  }
  function topoHtml(titulo, voltarPara) {
    return '<header class="topo">' +
      (voltarPara ? '<button type="button" class="botao botao--icone" data-acao="voltar" data-tela="' + h(voltarPara) + '" aria-label="Voltar">' + icone('setaEsq') + '</button>' : '') +
      '<h1 data-foco-inicial>' + h(titulo) + '</h1></header>';
  }
  function paginaHtml(titulo, corpo) { return '<main class="tela" id="tela">' + topoHtml(titulo) + corpo + '</main>'; }
  function carregandoHtml(texto) { return '<div class="carregando" role="status"><span class="spinner spinner--escuro" aria-hidden="true"></span>' + h(texto || 'Carregando...') + '</div>'; }
  function erroHtml(e) {
    var semRede = e && e.erro === 'sem_rede';
    return '<div class="cartao" role="alert"><div class="cartao__titulo"><span class="tile tile--neutro">' + icone('aviso') + '</span><h3>' + (semRede ? 'Sem conexão' : 'Não deu certo') + '</h3></div>' +
      '<p>' + h((e && e.msg) || 'Algo deu errado. Tente de novo em instantes.') + '</p>' +
      '<div class="acoes"><button type="button" class="botao botao--secundario" data-acao="recarregar">Tentar de novo</button></div></div>';
  }
  var temporizadorToast = null;
  function toast(msg, tipo) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.className = 'toast toast--visivel' + (tipo ? ' toast--' + tipo : '');
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(function () { t.className = 'toast'; }, Math.max(4000, msg.length * 80));   /* texto longo fica mais tempo */
  }
  var focoAntesModal = null, marcaAntesModal = '';
  function abrirModal(html) {
    var m = document.getElementById('modal');
    if (!modalAberto()) { focoAntesModal = document.activeElement; marcaAntesModal = marcaDoFoco(focoAntesModal); registrar({tela: estado.tela, voltar: estado.voltar, janela: true}, true); }
    m.innerHTML = '<div class="modal-fundo" data-acao="modal-fundo"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">' + html + '</div></div>';
    m.classList.remove('oculto');
    document.getElementById('toast').className = 'toast';   /* aviso de antes não fica por cima da janela */
    var primeiro = m.querySelector('[data-foco-inicial]') || m.querySelector('input, textarea, select, button');
    if (primeiro) primeiro.focus();
    document.body.classList.add('com-modal');
  }
  function fecharModal() { if (modalAberto()) { fecharJanela(); recuar(1); } }
  /* só a tela: quem veio do botão Voltar do aparelho já saiu da entrada da janela */
  function fecharJanela() {
    var m = document.getElementById('modal');
    m.classList.add('oculto'); m.innerHTML = ''; document.body.classList.remove('com-modal');
    /* a tela de baixo pode ter sido redesenhada: procura o mesmo botão de novo; se ele não existe mais, o título */
    focar(document.body.contains(focoAntesModal) && focoAntesModal !== document.body ? focoAntesModal : (marcaAntesModal && raiz.querySelector(marcaAntesModal)) || raiz.querySelector('[data-foco-inicial]'));
  }
  function prenderFoco(ev) {
    var focaveis = document.getElementById('modal').querySelectorAll('button:not([disabled]),input,textarea,select,a[href]');
    if (!focaveis.length) return;
    var primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1], atual = document.activeElement;
    if (!document.getElementById('modal').contains(atual) || (ev.shiftKey && atual === primeiro)) { (ev.shiftKey ? ultimo : primeiro).focus(); ev.preventDefault(); }
    else if (!ev.shiftKey && atual === ultimo) { primeiro.focus(); ev.preventDefault(); }
  }
  function modalAberto() { return !document.getElementById('modal').classList.contains('oculto'); }
  function botaoEnviando(botao, texto) { focoEnviando = marcaDoFoco(botao); botao.disabled = true; botao.setAttribute('aria-busy', 'true'); botao.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + h(texto || 'Enviando...'); }

  /* ---------- botão Voltar do aparelho ---------- */
  /* Cada tela vira uma entrada no histórico do navegador, e a janela aberta também: Voltar fecha a janela e, sem janela, volta uma tela.
     Entrar, sair e terminar a ativação recomeçam o histórico: não sobra tela de antes do PIN. Se o navegador recusar (dentro do Google
     a página vive em um quadro), o app segue funcionando sem isto. */
  var hist = {pos: 1, ligado: true, voltando: false, prazo: null, fila: []};
  function entradaAtual() { try { var s = window.history.state; return s && s.ma ? s : null; } catch (e) { return null; } }
  /* history.go termina depois: o que for mexer no histórico em seguida espera a vez */
  function naVez(fn) { if (hist.voltando) hist.fila.push(fn); else fn(); }
  function chegou() {
    clearTimeout(hist.prazo); hist.voltando = false; hist.pos = (entradaAtual() || {}).ma || hist.pos;
    while (hist.fila.length && !hist.voltando) hist.fila.shift()();
  }
  function registrar(dados, nova) {
    naVez(function () {
      if (!hist.ligado) return;
      dados.ma = hist.pos + (nova ? 1 : 0);
      try { window.history[nova ? 'pushState' : 'replaceState'](dados, ''); hist.ligado = (entradaAtual() || {}).ma === dados.ma; } catch (e) { hist.ligado = false; }
      if (hist.ligado) hist.pos = dados.ma;
    });
  }
  /* sai de n entradas sem trocar de tela (Infinity = volta à primeira) */
  function recuar(n) {
    naVez(function () {
      n = Math.min(n, hist.pos - 1);
      if (!hist.ligado || n < 1) return;
      hist.voltando = true; hist.prazo = setTimeout(chegou, 1500);
      try { window.history.go(-n); } catch (e) { chegou(); }
    });
  }
  function aoVoltar(ev) {
    var st = ev.state && ev.state.ma ? ev.state : null, janela = modalAberto();
    if (hist.voltando) { chegou(); return; }   /* fomos nós que pedimos */
    if (!st) return;
    hist.pos = st.ma;
    if (janela) fecharJanela();
    if (st.janela) { recuar(1); return; }   /* "avançar" até uma janela que já fechou */
    if (janela && st.tela === estado.tela) return;
    if (exigeSessao(st.tela) !== temSessao()) mostrarTela(temSessao() ? 'hoje' : ler(CHAVES.token) ? 'pin' : 'ativar', {raiz: true});
    else mostrarTela(st.tela, {volta: st});
  }

  /* ---------- roteamento ---------- */
  var TELAS = {};
  function mostrarTela(nome, params) {
    params = params || {};
    if (exigeSessao(nome) && sessaoVencida()) { sessaoVenceu(); return; }
    var antes = estado.tela, volta = params.volta;
    if (volta) estado.voltar = volta.voltar || 'mais';
    else if (antes === 'hoje' || antes === 'mais') estado.voltar = antes;   /* o "Voltar" das telas internas leva de onde a pessoa veio */
    estado.tela = nome;
    if (ABAS.some(function (a) { return a.id === nome; })) estado.aba = nome;
    else if (nome === 'duvidas' || nome === 'consultas' || nome === 'comunicados') estado.aba = estado.voltar;
    fecharModal();
    if (antes !== nome) { estado.agenda = null; estado.agendaFeita = ''; }
    if (!volta) {
      var entrada = {tela: nome, voltar: estado.voltar, antes: antes};
      if (antes && (params.raiz || antes === 'pronto' || exigeSessao(antes) !== exigeSessao(nome))) { recuar(Infinity); entrada.antes = ''; registrar(entrada, false); }
      else if (antes !== nome) registrar(entrada, !!antes);
    }
    (TELAS[nome] || TELAS.hoje)(params);
  }
  /* botão Voltar da tela: se a entrada de baixo é a tela para onde ele leva, volta; senão, abre */
  function voltarTela(tela) {
    if (hist.ligado && !hist.voltando && (entradaAtual() || {}).antes === tela) window.history.back(); else mostrarTela(tela);
  }
  /* ---------- abas já vistas nesta sessão (14.24) ---------- */
  /* Plano, Exames, Dicas, Dúvidas, Consultas e Comunicados já ficavam na memória da página (estado.plano etc.): nada disso vai para o
     aparelho, e apagarGuardado limpa tudo ao sair e quando a sessão vence. Quem volta a uma aba conferida com o servidor há menos de
     MINUTOS_ABA vê a tela na hora, e o app busca de novo em seguida (menos o Plano, que sempre espera o servidor). A resposta só troca a tela se trouxe algo diferente. Se a pessoa
     está no meio de algo, o app espera ela terminar e busca de novo: o que mudou na clínica não fica sem aparecer. Se a busca falhar,
     aparece o erro, como sempre. */
  var MINUTOS_ABA = 5, pedidoTela = 0;
  /* estado.abasVistas[aba] = quando ela foi conferida com o servidor. Sem nome, esquece todas: a próxima visita espera o servidor, como na primeira vez. */
  function esquecerAbas(nome) { if (nome) delete estado.abasVistas[nome]; else estado.abasVistas = {}; }
  /* texto digitado, janela aberta, data de exame sendo escolhida, pedido em andamento (botão "Enviando..."), opção trocada em uma lista
     ou pergunta frequente aberta */
  function noMeioDeAlgo() {
    return ocupada() || !!estado.formExame || !!raiz.querySelector('[aria-busy="true"], details.faq[open]') ||
      [].some.call(raiz.querySelectorAll('select'), function (s) { return s.selectedIndex > 0; });
  }
  /* guardado() devolve o que está na memória no formato da resposta do pedido, ou null; desenhar(dados, manter) guarda e desenha */
  function carregarTela(nome, titulo, pedido, desenhar, guardado) {
    var numero = ++pedidoTela, recente = Math.abs(Date.now() - (estado.abasVistas[nome] || 0)) < MINUTOS_ABA * 60000;
    var antes = (guardado && recente && guardado()) || null, retrato = '';
    if (antes) desenhar(antes); else render(paginaHtml(titulo, carregandoHtml()), true);
    function saiu() { return estado.tela !== nome || numero !== pedidoTela; }
    /* a pessoa está no meio de algo: olha de novo a cada 2 segundos e, quando ela terminar, busca outra vez */
    function esperarVez() { setTimeout(function () { if (saiu()) return; if (noMeioDeAlgo()) esperarVez(); else buscar(); }, 2000); }
    function buscar() {
      if (antes) retrato = JSON.stringify(guardado());
      pedido().then(function (dados) {
        if (saiu()) return;
        if (!antes) { estado.abasVistas[nome] = Date.now(); desenhar(dados); return; }
        /* marcou um exame ou mandou uma dúvida enquanto a resposta vinha: ela já nasceu velha */
        if (JSON.stringify(guardado()) !== retrato) { esperarVez(); return; }
        if (JSON.stringify(dados) === retrato) { estado.abasVistas[nome] = Date.now(); return; }
        if (noMeioDeAlgo()) { esperarVez(); return; }
        estado.abasVistas[nome] = Date.now(); desenhar(dados, true);
      }).catch(function (e) {
        if (saiu()) return;
        esquecerAbas(nome);
        if (antes && noMeioDeAlgo()) { esperarVez(); return; }
        render(paginaHtml(titulo, erroHtml(e)), true);
      });
    }
    buscar();
  }

  /* ---------- Ativar (4 passos) ---------- */
  function novaAtivacao(aviso) {
    return {passo: 1, codigo: '', data_nascimento: '', convite: null, msg: '', enviando: false, aviso: aviso || '',
      consent: {termo: false, mostrar_nome_remedio: false, compartilhar_tomadas: false, dicas: false},   // nada vem ligado, nem canal escolhido
      fasePin: 'novo', pin: '', canal: '', email: '', resultado: null, entradas: {}};
  }
  TELAS.ativar = function (params) {
    if (!estado.ativacao || params.reiniciar) estado.ativacao = novaAtivacao(params.aviso);
    if (params.aviso) estado.ativacao.aviso = params.aviso;
    var a = estado.ativacao, volta = params.volta;
    if (volta) {   /* botão Voltar do aparelho: um passo atrás; se a página foi recarregada no meio, começa de novo */
      a.passo = a.convite ? volta.passo || 1 : 1; a.fasePin = volta.fase || a.fasePin; a.msg = '';
      if (a.fasePin === 'confirmar' && !a.pin) a.fasePin = 'novo';
      if (a.passo === 3 && a.fasePin === 'novo') a.pin = '';
      if (a.passo === 4 && !a.pin && !a.pin_atual) a.passo = 3;
    }
    if (a.passo === 1) naVez(function () { a.entradas[1] = hist.pos; });
    limparTeclado();
    render(htmlAtivar(), false);
  };
  function limparTeclado() { estado.pin.digitos = ''; estado.pin.msg = ''; estado.pin.tipoMsg = ''; estado.pin.ajuda = false; }
  /* Muda o passo. Cada um tem a sua entrada no histórico: avançar cria, voltar (ou um erro que manda refazer) retorna à que já existe. */
  function irPasso(passo, fase) {
    var a = estado.ativacao; a.passo = passo; if (fase) a.fasePin = fase;
    var chave = passo === 3 ? passo + a.fasePin : passo, entrada = {tela: 'ativar', voltar: estado.voltar, antes: 'ativar', passo: passo, fase: a.fasePin};
    naVez(function () {
      if (a.entradas[chave] <= hist.pos) { recuar(hist.pos - a.entradas[chave]); return; }
      registrar(entrada, true); a.entradas[chave] = hist.pos;
    });
    render(htmlAtivar(), false);
  }
  function marcaHtml() {
    return '<div class="marca"><span class="marca__icone" aria-hidden="true"></span><div><div class="marca__nome">' + h(CONFIG.NOME_APP) + '</div><div class="marca__sub">Acompanhamento pós-consulta</div></div></div>';
  }
  function passosHtml(atual, titulo) {
    var itens = '';
    for (var i = 1; i <= 4; i++) itens += '<span class="passos__item' + (i < atual ? ' passos__item--feito' : i === atual ? ' passos__item--atual' : '') + '"></span>';
    return '<div class="passos" role="img" aria-label="Passo ' + atual + ' de 4">' + itens + '</div><p class="passos__texto">Passo ' + atual + ' de 4 · ' + h(titulo) + '</p>';
  }
  var demoHtml = function () { return ''; }, entrarDemo = function () { return ''; };
  function htmlAtivar() {
    var a = estado.ativacao, corpo = '';
    if (a.passo === 1) {
      corpo = passosHtml(1, 'Código e data de nascimento') +
        '<h1 data-foco-inicial>Ativar meu acesso</h1><p class="suave">Use o código que a clínica enviou. Se o paciente for menor de idade, o responsável faz o acesso.</p>' +
        (a.aviso ? '<div class="aviso aviso--atencao" role="alert">' + icone('aviso') + '<span>' + h(a.aviso) + '</span></div>' : '') +
        '<form data-form="convite" novalidate>' +
        '<label class="campo"><span class="campo__rotulo">Código do convite</span><input class="campo__entrada campo__entrada--codigo" name="codigo" maxlength="9" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABC234" required aria-describedby="ajuda-codigo" value="' + h(a.codigo) + '"></label><p class="campo__ajuda campo__ajuda--sobe" id="ajuda-codigo">São 6 letras e números, sem 0, 1, I nem O.</p>' +
        '<label class="campo"><span class="campo__rotulo">Data de nascimento do paciente</span><input class="campo__entrada" type="date" name="data_nascimento" required value="' + h(a.data_nascimento) + '"></label>' +
        (a.msg ? '<p class="campo__erro" role="alert">' + h(a.msg) + '</p>' : '') +
        '<button type="submit" class="botao botao--destaque botao--largo mt3">Continuar</button></form>' +
        '<p class="pequeno suave mt4 centro">Já ativou neste aparelho? <button type="button" class="botao botao--discreto botao--pequeno" data-acao="ir-pin">Entrar com o PIN</button></p>' + demoHtml();
    } else if (a.passo === 2) {
      var c = a.convite, t = c.termo;
      corpo = passosHtml(2, 'Termo e opções') +
        '<h1 data-foco-inicial>Olá, ' + h(c.primeiro_nome) + '</h1>' +
        (sim(c.menor) ? '<p class="suave">Acesso pelo responsável: <strong>' + h(c.responsavel_nome) + '</strong>.</p>' : '') + avisoTroca() +
        '<div class="cartao"><h2 class="mb2">' + h(t.titulo) + '</h2><p class="pequeno">' + h(t.resumo) + '</p></div>' +
        '<div class="cartao">' + t.itens.map(function (it) {
          return '<label class="toggle"><span class="toggle__texto"><span class="toggle__titulo">' + h(it.titulo) + (it.obrigatorio ? ' <span class="chip chip--dourado">obrigatório</span>' : '') + '</span><span class="toggle__descricao">' + h(it.descricao) + '</span></span>' +
            '<input type="checkbox" data-consent="' + h(it.chave) + '"' + (a.consent[it.chave] ? ' checked' : '') + '><span class="toggle__trilho" aria-hidden="true"></span></label>';
        }).join('') + '</div>' + (a.msg ? '<p class="campo__erro" role="alert">' + h(a.msg) + '</p>' : '') +
        '<div class="acoes"><button type="button" class="botao botao--secundario" data-acao="ativar-voltar">Voltar</button>' +
        '<button type="button" class="botao botao--destaque cresce" data-acao="ativar-passo3"' + (a.consent.termo ? '' : ' disabled') + '>Continuar</button></div>';
    } else if (a.passo === 3) {
      var titulo = a.fasePin === 'atual' ? 'Digite o PIN que você já usa' : a.fasePin === 'confirmar' ? 'Confirme o PIN' : 'Crie um PIN';
      var ajuda = a.fasePin === 'atual' ? 'Você já tem um PIN neste acompanhamento. Ele continua valendo.' : a.fasePin === 'confirmar' ? 'Digite o mesmo PIN de novo.' : 'De 4 a 6 números. Você vai usá-lo toda vez que abrir o app.';
      corpo = passosHtml(3, 'PIN') + '<h1 data-foco-inicial>' + titulo + '</h1><p class="suave">' + ajuda + '</p>' + tecladoHtml('ativar-pin-ok', 'Confirmar') + (a.fasePin === 'atual' ? esqueciHtml() : '') +
        '<div class="acoes"><button type="button" class="botao botao--discreto cresce" data-acao="ativar-voltar">Voltar</button></div>';
    } else if (a.passo === 4) {
      var canais = a.convite.canais || [];
      corpo = passosHtml(4, 'Lembretes') + '<h1 data-foco-inicial>Como quer ser lembrado?</h1><p class="suave">Os lembretes saem só das 7h às 23h e nunca dizem o nome do remédio, a não ser que você escolha isso.</p>' +
        '<form data-form="ativar" novalidate><div class="opcoes" role="radiogroup" aria-label="Canal de lembrete">' + canais.map(function (k) {
          var fora = canalDesligado(k.chave, a.convite);
          return '<label class="opcao' + (fora ? ' opcao--fora' : '') + '"><input type="radio" name="canal" value="' + h(k.chave) + '"' + (a.canal === k.chave && !fora ? ' checked' : '') + (fora ? ' disabled' : '') + '><span class="opcao__marca" aria-hidden="true"></span><span><span class="opcao__titulo">' + h(k.titulo) + '</span><span class="opcao__descricao">' + (fora ? CANAL_DESLIGADO : h(k.descricao)) + '</span></span></label>';
        }).join('') + '</div>' +
        '<label class="campo' + (a.canal === 'email' ? '' : ' oculto') + '" data-campo-email><span class="campo__rotulo">Seu e-mail</span><input class="campo__entrada" type="email" name="email" autocomplete="email" inputmode="email" value="' + h(a.email) + '" placeholder="nome@exemplo.com"><span class="campo__ajuda">Usado só para o resumo da manhã.</span></label>' +
        (a.msg ? '<p class="campo__erro" role="alert">' + h(a.msg) + '</p>' : '') +
        '<div class="acoes"><button type="button" class="botao botao--secundario" data-acao="ativar-voltar"' + (a.enviando ? ' disabled' : '') + '>Voltar</button>' +
        '<button type="submit" class="botao botao--destaque cresce" data-botao-enviar' + (a.enviando ? ' disabled' : '') + '>Ativar meu acesso</button></div></form>';
    }
    return '<main class="tela tela--entrada" id="tela">' + marcaHtml() + corpo + '</main>';
  }

  /* ---------- Pronto ---------- */
  TELAS.pronto = function (params) {
    var a = estado.ativacao, r = (a && a.resultado) || {}, p = estado.paciente || {};
    var tg = r.telegram && r.telegram.link, agenda = p.canal_lembrete === 'agenda';
    if (agenda && !(params && params.manter)) prepararAgenda();
    render('<main class="tela tela--entrada" id="tela">' + marcaHtml() +
      '<div class="cartao cartao--profundo cartao--g"><span class="tile tile--claro mb3">' + icone('check') + '</span><h1 data-foco-inicial>Pronto, ' + h(p.primeiro_nome) + '!</h1><p>Seu acesso está ativo neste aparelho. Da próxima vez, é só digitar o PIN.</p></div>' +
      (telegramLigado() ? '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('check') + '</span><h2>Telegram ligado</h2></div><p class="pequeno">Os lembretes chegam no seu Telegram.</p></div>' :
        p.canal_lembrete === 'telegram' ? '<div class="cartao' + (tg ? ' cartao--passo' : '') + '"><div class="cartao__titulo"><span class="tile' + (tg ? ' tile--dourado' : '') + '">' + icone('aviao') + '</span><h2>' + (tg ? 'Falta um passo: ligue o Telegram' : 'Telegram') + '</h2></div>' +
        (tg ? '<p class="pequeno">Toque no botão, depois em <strong>Iniciar</strong> dentro do Telegram. Este link vale por 72 horas.</p><a class="botao botao--destaque botao--largo" href="' + h(tg) + '" target="_blank" rel="noopener">' + icone('externo') + ' Ativar Telegram</a>'
            : '<p class="pequeno">A clínica ainda não ligou o Telegram. Você pode trocar o canal em Mais.</p>') + '</div>' : '') +
      (agenda ? agendaProntoHtml() : '') + instalarHtml() +
      '<button type="button" class="botao botao--destaque botao--largo" data-acao="ir" data-tela="hoje">Ver o meu dia</button></main>', false, params && params.manter);
  };
  /* quem acabou de escolher a agenda: pergunta ao servidor se já há plano com horários para colocar nela */
  function prepararAgenda() {
    api('agenda').then(function (d) { estado.agenda = d; }, function () { estado.agenda = {pendente: true, links_google: []}; })   /* na dúvida, mostra o passo */
      .then(function () { if (estado.tela === 'pronto') TELAS.pronto({manter: true}); });
  }
  function agendaProntoHtml() {
    if (!estado.agenda) return '<div class="cartao">' + carregandoHtml('Preparando a agenda...') + '</div>';
    return agendaHtml() || '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('calendario') + '</span><h2>Lembretes na agenda do celular</h2></div><p class="pequeno">Seu plano ainda não foi publicado. Quando for, o Hoje mostra como colocar os horários na agenda.</p></div>';
  }
  function instalarHtml() {
    if (instalado()) return '';
    var corpo;
    if (estado.promptInstalar) corpo = '<p class="pequeno">Instale para abrir o app direto da tela de início, sem o navegador.</p><button type="button" class="botao botao--secundario botao--largo" data-acao="instalar">' + icone('celular') + ' Instalar o app</button>';
    else if (ehIphone()) corpo = '<p class="pequeno">No iPhone: toque em <strong>Compartilhar</strong> (o quadrado com a seta para cima) e depois em <strong>Adicionar à Tela de Início</strong>.</p>';
    else corpo = '<p class="pequeno">No menu do navegador, toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela de início</strong>.</p>' +
      '<button type="button" class="botao botao--secundario botao--pequeno mt3" data-acao="instrucoes-iphone" aria-expanded="' + (estado.instrucoesIphone ? 'true' : 'false') + '">Tenho iPhone</button>' +
      (estado.instrucoesIphone ? '<p class="pequeno mt2">No Safari: toque em <strong>Compartilhar</strong> (o quadrado com a seta para cima) e depois em <strong>Adicionar à Tela de Início</strong>.</p>' : '');
    return '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('celular') + '</span><h2>Adicione à tela de início</h2></div>' + corpo + '</div>';
  }

  /* ---------- teclado do PIN ---------- */
  function contagemPin(n) { return n ? plural(n, 'número digitado', 'números digitados') : ''; }
  function tecladoHtml(acaoOk, rotuloOk) {
    var n = estado.pin.digitos.length, total = Math.max(4, Math.min(6, n)), pontos = '';
    for (var i = 0; i < total; i++) pontos += '<span class="pin__ponto' + (i < n ? ' pin__ponto--cheio' : '') + '"></span>';
    var dis = estado.pin.enviando ? ' disabled' : '';
    var teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'apagar', '0', 'ok'];
    return '<div class="pin" data-pontos aria-hidden="true">' + pontos + '</div>' +
      '<p class="visualmente-oculto" data-pin-contagem aria-live="polite">' + contagemPin(n) + '</p>' +
      '<p class="pin__msg' + (estado.pin.tipoMsg ? ' pin__msg--' + estado.pin.tipoMsg : '') + '" data-pin-msg role="status" aria-live="assertive">' + h(estado.pin.msg) + '</p>' +
      '<div class="teclado" role="group" aria-label="Teclado numérico">' + teclas.map(function (t) {
        if (t === 'apagar') return '<button type="button" class="teclado__tecla teclado__tecla--apagar" data-acao="tecla" data-tecla="apagar" aria-label="Apagar"' + dis + '>' + icone('apagar') + '</button>';
        if (t === 'ok') return '<button type="button" class="teclado__tecla teclado__tecla--ok" data-acao="' + acaoOk + '" data-pin-ok aria-label="' + h(rotuloOk) + '"' + (estado.pin.enviando || n < 4 ? ' disabled' : '') + '>' + icone('check') + '</button>';
        return '<button type="button" class="teclado__tecla" data-acao="tecla" data-tecla="' + t + '"' + dis + '>' + t + '</button>';
      }).join('') + '</div>';
  }
  function atualizarTeclado() {
    var n = estado.pin.digitos.length, total = Math.max(4, Math.min(6, n)), pontos = '';
    for (var i = 0; i < total; i++) pontos += '<span class="pin__ponto' + (i < n ? ' pin__ponto--cheio' : '') + '"></span>';
    var elPontos = raiz.querySelector('[data-pontos]'), elMsg = raiz.querySelector('[data-pin-msg]'), elOk = raiz.querySelector('[data-pin-ok]'), elCont = raiz.querySelector('[data-pin-contagem]');
    if (elPontos) elPontos.innerHTML = pontos;
    if (elCont) elCont.textContent = contagemPin(n);
    if (elMsg) { elMsg.textContent = estado.pin.msg; elMsg.className = 'pin__msg' + (estado.pin.tipoMsg ? ' pin__msg--' + estado.pin.tipoMsg : ''); }
    if (elOk) elOk.disabled = estado.pin.enviando || n < 4;
    raiz.querySelectorAll('[data-acao="tecla"]').forEach(function (b) { b.disabled = estado.pin.enviando; });
  }
  function tecla(valor) {
    if (estado.pin.enviando) return;
    if (valor === 'apagar') estado.pin.digitos = estado.pin.digitos.slice(0, -1);
    else if (/^\d$/.test(valor) && estado.pin.digitos.length < 6) estado.pin.digitos += valor;
    if (estado.pin.msg && estado.pin.tipoMsg === 'erro') { estado.pin.msg = ''; estado.pin.tipoMsg = ''; }
    atualizarTeclado();
  }
  function confirmarPin() {
    var ok = raiz.querySelector('[data-pin-ok]');
    if (ok && !ok.disabled) acao(ok.getAttribute('data-acao'), ok);
  }

  /* ---------- Entrar (PIN) ---------- */
  function esqueciHtml() {
    return '<div class="centro"><button type="button" class="botao botao--discreto" data-acao="pin-esqueci" aria-expanded="' + (estado.pin.ajuda ? 'true' : 'false') + '" aria-controls="ajuda-pin">Esqueci o PIN</button></div>' +
      '<div id="ajuda-pin"' + (estado.pin.ajuda ? '' : ' hidden') + '><div class="cartao"><div class="linha linha--topo"><span class="tile">' + icone('cadeado') + '</span><p class="cresce">Peça à clínica para redefinir o seu PIN. Você recebe um código novo pelo WhatsApp e escolhe outro PIN.</p></div>' +
      '<button type="button" class="botao botao--secundario botao--largo mt3" data-acao="ir-ativar">Já tenho o código novo</button></div></div>';
  }
  TELAS.pin = function (params) {
    estado.pin.digitos = ''; estado.pin.enviando = false; estado.pin.ajuda = false;
    if (params.msg) { estado.pin.msg = params.msg; estado.pin.tipoMsg = params.tipo || 'erro'; }
    var p = estado.paciente;
    render('<main class="tela tela--entrada" id="tela">' + marcaHtml() +
      '<h1 data-foco-inicial>' + (p && p.primeiro_nome ? 'Olá, ' + h(p.primeiro_nome) : 'Digite seu PIN') + '</h1>' +
      '<p class="suave">' + (p && p.primeiro_nome ? 'Digite seu PIN para entrar.' : 'Use o PIN criado na ativação.') + '</p>' +
      tecladoHtml('pin-entrar', 'Entrar') + esqueciHtml() +
      demoHtml() + '</main>', false);
    estado.pin.msg = ''; estado.pin.tipoMsg = '';
  };
  function entrarComPin() {
    if (estado.pin.enviando || estado.pin.digitos.length < 4) return;
    var pin = estado.pin.digitos, pedidoEm = agoraISO();
    estado.pin.enviando = true; estado.pin.msg = 'Conferindo...'; estado.pin.tipoMsg = ''; atualizarTeclado();
    api('entrar', {token: ler(CHAVES.token) || '', pin: pin}).then(function (d) {
      guardarSessao(d);
      estado.paciente = d.paciente; gravarJSON(CHAVES.paciente, d.paciente);
      estado.config = d.config; gravarJSON(CHAVES.config, d.config);
      estado.pin.digitos = ''; estado.pin.enviando = false; estado.pin.msg = ''; estado.pin.tipoMsg = '';
      /* o Hoje já veio na resposta (14.23): a tela abre com ele, sem outra ida ao servidor. Sem ele (null), o Hoje busca como antes. */
      esquecerAbas(); estado.hojeDaEntrada = d.hoje && typeof d.hoje === 'object' ? {dados: d.hoje, quando: pedidoEm} : null;
      mostrarTela('hoje');
    }).catch(function (e) {
      estado.pin.enviando = false; estado.pin.digitos = '';
      if (estado.tela !== 'pin') return;
      estado.pin.tipoMsg = 'erro'; estado.pin.msg = e.msg || 'Não foi possível entrar.';
      if (e.erro === 'pin_incorreto' && e.tentativas_restantes != null) estado.pin.msg = 'PIN incorreto. ' + (e.tentativas_restantes === 1 ? 'Você ainda tem 1 tentativa.' : 'Você ainda tem ' + e.tentativas_restantes + ' tentativas.');
      if (e.erro === 'bloqueado' && e.bloqueado_ate) estado.pin.msg = 'Muitas tentativas. Tente de novo às ' + String(e.bloqueado_ate).slice(11, 16) + '.';
      atualizarTeclado();
    });
  }

  /* ---------- tratadores da ativação ---------- */
  /* o aparelho guarda um acesso só (dois filhos, um celular): avisa antes de trocar. Fora da sessão, o app não sabe de quem é o que está aqui. */
  function avisoTroca() {
    return ler(CHAVES.token) ? '<div class="aviso aviso--atencao" role="note">' + icone('aviso') + '<span>Este celular já tem um acesso e guarda um só. Se for de outra pessoa, ele sai daqui no fim da ativação ' +
      'e só volta com um código novo da clínica. Para usar os dois, ative este em outro celular.</span></div>' : '';
  }
  function enviarConvite(form) {
    var a = estado.ativacao;
    a.codigo = String(form.codigo.value || '').replace(/[\s-]/g, '').toUpperCase(); a.data_nascimento = form.data_nascimento.value || '';
    if (a.codigo.length !== 6) { a.msg = 'O código tem 6 letras e números.'; render(htmlAtivar(), false); return; }
    if (!a.data_nascimento) { a.msg = 'Informe a data de nascimento.'; render(htmlAtivar(), false); return; }
    a.msg = ''; botaoEnviando(form.querySelector('button[type="submit"]'), 'Conferindo...');
    api('convite', {codigo: a.codigo, data_nascimento: a.data_nascimento}).then(function (d) {
      a.convite = d; a.aviso = ''; limparTeclado();
      if (estado.tela === 'ativar') irPasso(2, d.tem_pin ? 'atual' : 'novo');
    }).catch(function (e) { a.msg = e.msg; if (estado.tela === 'ativar') render(htmlAtivar(), false); });
  }
  function pinAtivacaoOk() {
    var a = estado.ativacao, d = estado.pin.digitos;
    if (d.length < 4) return;
    limparTeclado();
    if (a.fasePin === 'atual') { a.pin_atual = d; irPasso(4); }
    else if (a.fasePin === 'novo') { a.pin = d; irPasso(3, 'confirmar'); }
    else if (d === a.pin) irPasso(4);
    else { a.pin = ''; estado.pin.msg = 'Os PINs não são iguais. Crie o PIN de novo.'; estado.pin.tipoMsg = 'erro'; irPasso(3, 'novo'); }
  }
  function ativarVoltar() {
    var a = estado.ativacao;
    limparTeclado(); a.msg = '';
    if (a.passo === 3 && a.fasePin === 'confirmar') { a.pin = ''; irPasso(3, 'novo'); }
    else irPasso(Math.max(1, a.passo - 1));
  }
  function enviarAtivacao(form) {
    var a = estado.ativacao; if (a.enviando) return;
    var canal = form.querySelector('input[name="canal"]:checked'), email = form.querySelector('input[name="email"]');
    a.canal = canal ? canal.value : ''; a.email = email ? String(email.value || '').trim() : '';
    if (!a.canal) { a.msg = 'Escolha uma opção. Se não quiser lembretes, toque em Sem lembretes.'; render(htmlAtivar(), false); return; }
    if (a.canal === 'email' && !emailValido(a.email)) { a.msg = 'Informe um e-mail válido para receber o resumo.'; render(htmlAtivar(), false); return; }
    a.msg = ''; a.enviando = true; botaoEnviando(form.querySelector('[data-botao-enviar]'));
    api('ativar', {codigo: a.codigo, data_nascimento: a.data_nascimento, pin: a.pin, pin_atual: a.pin_atual || '', consentimentos: a.consent,
      canal_lembrete: a.canal, email: a.canal === 'email' ? a.email : '', user_agent: String(navigator.userAgent || '').slice(0, 200)}).then(function (d) {
      gravar(CHAVES.token, d.token); guardarSessao(d);
      estado.paciente = d.paciente; gravarJSON(CHAVES.paciente, d.paciente);
      estado.config = d.config; gravarJSON(CHAVES.config, d.config);
      apagar(CHAVES.hoje); apagar(CHAVES.nomes); estado.hoje = null; estado.hojeDaEntrada = null;
      ['plano', 'exames', 'dicas', 'faq', 'duvidas', 'consultas', 'comunicados'].forEach(function (k) { estado[k] = null; }); esquecerAbas();   /* o acesso deste aparelho pode ter trocado de pessoa */
      a.resultado = d; a.enviando = false; estado.telegramLink = d.telegram ? d.telegram.link : null;
      mostrarTela('pronto');
    }).catch(function (e) {
      var passo = 4, fase = a.fasePin;
      a.enviando = false; limparTeclado();
      if (fase === 'atual' && ['pin_incorreto', 'bloqueado', 'pin_atual_obrigatorio'].indexOf(e.erro) >= 0) { passo = 3; estado.pin.msg = e.msg; estado.pin.tipoMsg = 'erro'; }
      else if (e.erro === 'pin_invalido') { passo = 3; fase = 'novo'; a.pin = ''; estado.pin.msg = e.msg; estado.pin.tipoMsg = 'erro'; }
      else if (['dados_nao_conferem', 'convite_expirado', 'bloqueado', 'acesso_suspenso'].indexOf(e.erro) >= 0) { passo = 1; a.msg = e.msg; }
      else if (e.erro === 'termo_obrigatorio') { passo = 2; a.msg = e.msg; }
      else a.msg = e.msg;
      if (estado.tela === 'ativar') irPasso(passo, fase);
    });
  }

  /* ---------- Hoje ---------- */
  /* Vale o dia na hora em que o Hoje foi pedido. */
  function outroDia() { return String(estado.hojeSalvoEm).slice(0, 10) !== hojeISO(); }
  /* silencio: a tela fica como está até a resposta chegar */
  TELAS.hoje = function (params) {
    var silencio = !!params.silencio && !!estado.hoje, marcacoes = estado.marcacoes, inicio = agoraISO(), pedido = ++estado.hojePedido, feita = estado.agendaFeita;
    var daEntrada = estado.hojeDaEntrada;   /* o Hoje que veio junto com o PIN: vale uma vez, no lugar do pedido ao servidor */
    estado.hojeDaEntrada = null;
    if (daEntrada) inicio = daEntrada.quando;   /* perto da meia-noite, vale o dia em que o PIN foi enviado */
    if (!silencio) {
      var cache = lerJSON(CHAVES.hoje);
      estado.hoje = (cache && cache.dados) || null; estado.hojeSalvoEm = (cache && cache.quando) || '';
    }
    var doDia = !!estado.hoje && !outroDia();
    estado.hojeBuscadoEm = Date.now();
    if (!silencio) {
      estado.doseAberta = '';
      if (doDia) render(htmlHoje(), true); else if (!daEntrada) render(paginaHtml('Hoje', carregandoHtml()), true);
    }
    (daEntrada ? Promise.resolve(daEntrada.dados) : api('hoje')).then(function (d) {
      if (estado.tela !== 'hoje' || pedido !== estado.hojePedido) return;
      /* se a pessoa marcou uma dose enquanto isto carregava, a resposta já nasceu velha: valem as doses da tela */
      if (doDia && (estado.marcando || marcacoes !== estado.marcacoes)) { d.doses = estado.hoje.doses; d.resumo = estado.hoje.resumo; }
      estado.hoje = d; estado.hojeSalvoEm = inicio;
      gravarJSON(CHAVES.hoje, {quando: inicio, dados: d});
      conferirVinculo(d); agendaDeNovo(d, feita);
      render(htmlHoje(), true, doDia);
    }).catch(function (e) {
      if (estado.tela !== 'hoje' || pedido !== estado.hojePedido) return;
      if (e.erro === 'sem_rede' && estado.hoje) render(htmlHoje(), true, doDia || silencio);
      else if (!silencio) { estado.hojeAvisado = true; render(paginaHtml('Hoje', erroHtml(e)), true); }
    });
  };
  /* o Telegram pode ter sido ligado (ou bloqueado) depois do PIN: vale o que o Hoje acabou de dizer */
  function conferirVinculo(d) {
    var p = estado.paciente, ligado = d.sem_canal ? 'nao' : 'sim';
    if (!p || p.canal_lembrete !== 'telegram' || d.sem_canal === undefined || p.telegram_vinculado === ligado) return;
    p.telegram_vinculado = ligado; gravarJSON(CHAVES.paciente, p);
  }
  function telegramLigado() { var p = estado.paciente || {}; return p.canal_lembrete === 'telegram' && sim(p.telegram_vinculado); }

  /* ---------- dia novo e sessão, com o app aberto ---------- */
  /* texto digitado e ainda não enviado, ou janela aberta */
  function ocupada() {
    return modalAberto() || [].some.call(raiz.querySelectorAll('textarea, input[type="text"], input[type="email"]'), function (c) { return c.value !== c.defaultValue; });
  }
  /* A cada minuto e ao voltar para o app: dia novo recarrega o Hoje; mais de 5 minutos, busca de novo sem mexer na tela. */
  function conferirTempo(voltou) {
    if (document.visibilityState === 'hidden') return;
    if (exigeSessao(estado.tela) && sessaoVencida()) { if (voltou || !ocupada()) sessaoVenceu(); return; }
    if (voltou && (estado.tela === 'mais' || estado.tela === 'pronto')) conferirTelegram();
    if (estado.tela !== 'hoje' || estado.marcando || ocupada()) return;
    var faz = Math.abs(Date.now() - estado.hojeBuscadoEm);
    if (faz < 30000) return;   /* visibilitychange e pageshow chegam juntos */
    if (outroDia() && !estado.hojeAvisado) mostrarTela('hoje');
    else if (faz > 5 * 60000 || (voltou && estado.hojeAvisado)) TELAS.hoje({silencio: true});
  }
  /* mesma conta do servidor (14.4) */
  function resumoDoses(doses) {
    var r = {total: 0, tomadas: 0, pendentes: 0};
    doses.forEach(function (x) {
      if (!x.antes_do_plano) r.total++;
      if (x.status === 'tomei') r.tomadas++;
      else if (!x.antes_do_plano && !x.plano_anterior && (x.status === 'pendente' || x.status === 'adiado')) r.pendentes++;
    });
    return r;
  }
  function resumoHtml(d) {
    if (d.sem_plano) return '<p class="cabecalho__frase">Seu plano ainda não foi publicado.</p>';
    var r = d.resumo, quando = outroDia() ? 'em ' + fDataCurta(d.data) : 'hoje';
    if (!r.total) return '<p class="cabecalho__frase">Nenhuma dose para marcar ' + quando + '.</p>';
    var pct = Math.round(100 * r.tomadas / r.total), volta = 163.4;   /* 2 x pi x 26 */
    return '<div class="cabecalho__resumo"><span class="anel" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><circle class="anel__fundo" cx="32" cy="32" r="26"/>' +
      (pct ? '<circle class="anel__valor" cx="32" cy="32" r="26" stroke-dasharray="' + (volta * pct / 100).toFixed(1) + ' ' + volta + '"/>' : '') + '</svg>' + icone(r.tomadas === r.total ? 'check' : 'pilula') + '</span>' +
      '<p class="cabecalho__frase"><span class="cabecalho__numero">' + r.tomadas + ' de ' + r.total + '</span>' + (r.total === 1 ? 'dose tomada ' : 'doses tomadas ') + quando + '</p></div>';
  }
  function chaveDose(dose) { return dose.id_item + '|' + dose.horario; }
  function botaoDose(dose, status, classe, ic, texto) {
    return '<button type="button" class="botao ' + classe + '" data-acao="marcar" data-item="' + h(dose.id_item) + '" data-horario="' + h(dose.horario) + '" data-status="' + status + '" aria-label="' + h(texto + ', dose das ' + dose.horario) + '">' + icone(ic) + ' ' + texto + '</button>';
  }
  function doseHtml(dose) {
    var chave = chaveDose(dose), feita = dose.status === 'tomei' || dose.status === 'pulei', aberta = estado.doseAberta === chave;
    var semAcao = dose.antes_do_plano || dose.plano_anterior || outroDia(), conferir = dose.conferir && !semAcao && !feita;
    var rotulo = {tomei: 'Tomei', adiado: 'Adiado' + (dose.adiado_para ? ' para ' + dose.adiado_para : ''), pulei: 'Pulei', pendente: !dose.passou ? 'Pendente' : dose.pode_adiar === false ? 'Passou da hora' : 'Está na hora'}[dose.status] || dose.status;
    var classe = dose.status, acoes = '', nota = '', alterar = '', aviso = '';
    var mudou = dose.antes_do_plano && dose.conferir && !outroDia();   /* a clínica mudou a dose depois do horário e a pessoa não disse se tomou a anterior */
    if (mudou) { rotulo = 'Seu plano mudou'; classe = 'atencao'; }
    else if (dose.antes_do_plano) { rotulo = 'Não se aplica hoje'; classe = 'pulei'; nota = 'Este horário já tinha passado quando o plano foi publicado.'; }
    if (dose.plano_anterior) alterar = '<span class="pequeno suave">plano anterior</span>';
    var enviando = '<button type="button" class="botao botao--secundario dose__unico" disabled><span class="spinner spinner--escuro" aria-hidden="true"></span>Enviando...</button>';
    /* desfez agora a marcação de uma dose de antes do plano novo: sem este botão, um toque errado não teria volta */
    if (dose.antes_do_plano && estado.desfeitas[chave] && !outroDia()) acoes = estado.marcando === chave ? enviando : botaoDose(dose, 'tomei', 'botao--discreto dose__unico', 'check', 'Já tomei');
    if (!semAcao) {
      if (estado.marcando === chave) acoes = enviando;
      else if (feita && !aberta) alterar = '<button type="button" class="botao botao--discreto botao--pequeno" data-acao="dose-alterar" data-dose-chave="' + h(chave) + '" aria-label="Alterar a marcação da dose das ' + h(dose.horario) + '">Alterar</button>';
      else acoes = botaoDose(dose, 'tomei', conferir ? 'botao--secundario dose__unico' : 'botao--destaque', 'check', 'Tomei') + (dose.pode_adiar === false ? '' : botaoDose(dose, 'adiado', 'botao--secundario', 'relogio', 'Adiar 30 min')) + botaoDose(dose, 'pulei', 'botao--claro' + (dose.pode_adiar === false ? ' dose__unico' : ''), 'pular', 'Pular') +
        (feita ? botaoDose(dose, 'pendente', 'botao--discreto dose__unico', 'desfazer', 'Ainda não tomei') : '');
      if (dose.status === 'adiado' && !telegramLigado()) nota = 'O app não avisa: se precisar, coloque um alarme.';
      if (!feita && dose.passou && dose.pode_adiar === false) nota = 'Esqueceu esta dose? Siga a receita e, na dúvida, fale com a clínica.';
    }
    /* já tomou este remédio hoje no plano anterior, ou a dose mudou no meio do dia: quem decide é a clínica, não o app */
    if (conferir || mudou) aviso = '<div class="aviso aviso--atencao dose__aviso" role="note">' + icone('aviso') + '<div class="cresce"><p>' + (mudou ? 'Seu plano mudou depois deste horário. Se você ainda não tomou, confirme com a clínica.' :
      'Você já marcou este remédio hoje, no plano anterior. Antes de tomar esta dose, confirme com a clínica.') + '</p>' +
      (estado.config && estado.config.whatsapp_clinica ? '<a class="botao botao--claro botao--pequeno" href="' + linkWhats('Olá! Meu plano mudou hoje e tenho uma dúvida sobre a dose das ' + dose.horario + '.') + '" target="_blank" rel="noopener">' + icone('chat') + ' Falar com a clínica<span class="visualmente-oculto"> pelo WhatsApp, abre em outra janela</span></a>' : '') + '</div></div>';
    return '<li class="cartao dose' + (feita || semAcao ? ' cartao--interno dose--feita' : '') + (dose.antes_do_plano && !mudou ? ' dose--apagada' : '') + '" data-dose="' + h(chave) + '">' +
      '<div class="dose__topo"><span class="dose__hora">' + h(dose.horario) + '</span><div class="cresce"><p class="dose__nome quebra">' + h(dose.medicamento_exibicao) + '</p><p class="dose__instrucao">' + h(dose.instrucao) + '</p></div></div>' +
      '<div class="dose__linha"><span class="chip chip--' + h(classe) + '">' + (dose.status === 'tomei' ? icone('check', 'icone--chip') : '') + h(rotulo) + '</span>' + alterar + '</div>' +
      (nota ? '<p class="dose__nota">' + h(nota) + '</p>' : '') + aviso + (acoes ? '<div class="dose__acoes">' + acoes + '</div>' : '') + '</li>';
  }
  function indicadorHtml(tela, ic, numero, rotulo, classe) {
    return '<button type="button" class="indicador' + (classe ? ' indicador--' + classe : '') + '" data-acao="ir" data-tela="' + tela + '"><span class="tile tile--p">' + icone(ic) + '</span><span class="indicador__numero">' + h(numero) + '</span><span class="indicador__rotulo">' + h(rotulo) + '</span></button>';
  }
  function indicadoresHtml(d) {
    var ex = d.exames || [], vencidos = ex.filter(function (e) { return e.vencido; }).length, r = d.receita, dv = d.duvidas_abertas || 0;
    return '<div class="indicadores">' +
      indicadorHtml('exames', 'lupa', vencidos || ex.length, vencidos ? (vencidos === 1 ? 'exame: prazo passou' : 'exames: prazo passou') : ex.length === 1 ? 'exame pendente' : 'exames pendentes', vencidos ? 'erro' : 'salvia') +
      (!r || r.dias_restantes == null ? '' : indicadorHtml('plano', 'documento', Math.abs(r.dias_restantes), r.dias_restantes < 0 ? (r.dias_restantes === -1 ? 'dia de receita vencida' : 'dias de receita vencida') : r.dias_restantes === 1 ? 'dia de receita' : 'dias de receita', r.alerta ? 'atencao' : 'dourado')) +
      indicadorHtml('duvidas', 'chat', dv, dv === 1 ? 'dúvida em aberto' : 'dúvidas em aberto', '') + '</div>';
  }
  function htmlHoje() {
    var d = estado.hoje, c = estado.config || {}, nomeApp = c.nome_app || CONFIG.NOME_APP, p = estado.paciente || {}, velho = outroDia();
    estado.hojeAvisado = velho;
    var html = '<main class="tela" id="tela"><header class="cabecalho"><p class="cabecalho__app">' + h(nomeApp) + '</p>' +
      '<h1 data-foco-inicial>' + h(velho ? 'Olá' : d.saudacao) + ', ' + h(d.primeiro_nome) + '</h1><p class="cabecalho__data">' + h(fDataExtenso(d.data)) + '</p>' +
      '<div data-resumo>' + resumoHtml(d) + '</div>' +
      '<a class="botao botao--whats" href="' + linkWhats('Olá! Sou ' + d.primeiro_nome + ' e uso o app ' + nomeApp + '.') + '" target="_blank" rel="noopener">' + icone('chat') + ' Falar com a clínica<span class="visualmente-oculto"> pelo WhatsApp, abre em outra janela</span></a></header>';
    if (estado.offline) html += '<div class="conexao" role="status">' + icone('aviso', 'icone--p') + '<span>Sem conexão. Mostrando o que foi salvo ' + (velho ? 'em ' + h(fDataHora(estado.hojeSalvoEm)) : 'às ' + h(String(estado.hojeSalvoEm).slice(11, 16) || '--:--')) + '.</span></div>';
    if (d.plano_atualizado_hoje && !velho) {
      html += '<div class="aviso aviso--ok" role="note">' + icone('documento') + '<div class="cresce"><p>Seu plano foi atualizado hoje às ' + h(d.plano_atualizado_hoje) + '. Confira a aba Plano.</p><button type="button" class="botao botao--claro botao--pequeno" data-acao="ir" data-tela="plano">Ver o plano</button></div></div>';
    }
    if (d.receita && d.receita.alerta) {
      html += '<div class="aviso aviso--atencao" role="note">' + icone('aviso') + '<div class="cresce"><p><strong>' + frasesHtml(textoReceita(d.receita)) + '</strong></p><button type="button" class="botao botao--claro botao--pequeno" data-acao="ir" data-tela="plano">Ver plano e pedir renovação</button></div></div>';
    }
    if (!velho) html += agendaHtml();
    html += '<section aria-labelledby="t-doses"><div class="secao"><h2 id="t-doses">Doses de ' + (velho ? h(fDataCurta(d.data)) : 'hoje') + '</h2>' + (c.janela_doses && !d.sem_plano ? '<span class="mini suave">Lembretes das ' + h(c.janela_doses) + '</span>' : '') + '</div>' + fusoHtml() + '<div data-doses>' + dosesHtml(d) + '</div>' +
      '<p class="receita">' + icone('documento') + '<span>' + h(d.aviso_receita || 'Vale a receita entregue pela sua médica.') + '</span></p></section>';
    html += '<section aria-label="Resumo do acompanhamento">' + indicadoresHtml(d) + '</section>';
    if (d.sem_canal && !d.sem_plano) {
      html += '<button type="button" class="item mt4" data-acao="ir" data-tela="mais"><span class="tile tile--dourado">' + icone('sino') + '</span><span class="item__texto"><span class="item__titulo">Lembretes ainda não ativos</span><span class="item__sub">' +
        (p.canal_lembrete === 'email' ? 'A clínica ainda não ligou o e-mail. Veja outras opções em Mais.' : canalDesligado(p.canal_lembrete, c) ? 'A clínica ainda não ligou o Telegram. Veja outras opções em Mais.' : p.canal_lembrete === 'telegram' ? 'Falta ligar o Telegram, em Mais.' : 'Escolha como quer ser lembrado, em Mais.') + '</span></span>' + icone('seta', 'icone--seta') + '</button>';
    }
    html += '<section aria-labelledby="t-consultas"><div class="secao"><h2 id="t-consultas">Consultas</h2><button type="button" class="botao botao--discreto" data-acao="ir" data-tela="consultas" aria-label="Ver todas as consultas">Ver todas ' + icone('seta', 'icone--p') + '</button></div>';
    if (!(d.consultas || []).length) html += '<button type="button" class="item" data-acao="ir" data-tela="consultas"><span class="tile">' + icone('calendario') + '</span><span class="item__texto"><span class="item__titulo">Nenhuma consulta marcada</span><span class="item__sub">Pedir um horário à clínica</span></span>' + icone('seta', 'icone--seta') + '</button>';
    else d.consultas.forEach(function (cs) { html += consultaHojeHtml(cs); });
    html += '</section>';
    var perto = (d.exames || []).filter(function (ex) { return ex.vencido || (ex.dias_restantes != null && ex.dias_restantes <= 14); });
    if (perto.length) {
      html += '<section aria-labelledby="t-exames"><div class="secao"><h2 id="t-exames">Exames</h2><button type="button" class="botao botao--discreto" data-acao="ir" data-tela="exames" aria-label="Ver todos os exames">Ver todos ' + icone('seta', 'icone--p') + '</button></div><div class="cartao cartao--lista">';
      perto.forEach(function (ex) {
        html += '<button type="button" class="item item--dentro" data-acao="ir" data-tela="exames"><span class="tile' + (ex.vencido ? ' tile--erro' : '') + '">' + icone('lupa') + '</span><span class="item__texto"><span class="item__titulo">' + h(ex.nome) + '</span><span class="item__sub">' + (ex.vencido ? 'O prazo era ' + h(fData(ex.prazo)) : 'Até ' + h(fDataCurta(ex.prazo)) + ' · ' + h(fDiasRestantes(ex.dias_restantes))) + '</span></span>' + (ex.vencido ? '<span class="chip chip--vencido">Prazo passou</span>' : ex.status === 'agendado' ? '<span class="chip chip--ok">Agendado</span>' : '') + '</button>';
      });
      html += '</div></section>';
    }
    if ((d.comunicados || []).length) {
      html += '<section aria-labelledby="t-comunicados"><div class="secao"><h2 id="t-comunicados">Comunicados</h2></div>' + d.comunicados.map(function (cm) {
        return '<div class="aviso aviso--salvia">' + icone('sino') + '<div class="cresce"><strong class="quebra">' + h(cm.titulo) + '</strong><p class="livre">' + h(cm.texto) + '</p></div></div>';
      }).join('') + '</section>';
    }
    if (d.dica) {
      html += '<section aria-labelledby="t-dica"><div class="secao"><h2 id="t-dica">Dica da clínica</h2><button type="button" class="botao botao--discreto" data-acao="ir" data-tela="dicas" aria-label="Ver todas as dicas">Ver todas ' + icone('seta', 'icone--p') + '</button></div>' +
        '<article class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('estrela') + '</span><h3>' + h(d.dica.titulo) + '</h3></div><p class="texto livre">' + h(d.dica.texto) + '</p><p class="assinatura">' + h(d.dica.assinatura) + '</p></article></section>';
    }
    return html + '</main>';
  }
  /* Cada frase num bloco próprio: se não couber na linha, a frase desce inteira e nenhuma palavra fica sozinha no fim da linha. */
  function frasesHtml(texto) { return '<span class="frase">' + h(texto).replace(/([.!?]) (?=\S)/g, '$1</span> <span class="frase">') + '</span>'; }
  function textoReceita(r) {
    if (r.dias_restantes < 0) return 'Sua receita venceu em ' + fData(r.valida_ate) + ', há ' + plural(-r.dias_restantes, 'dia', 'dias') + '.';
    if (r.dias_restantes === 0) return 'Sua receita vence hoje.';
    return 'Sua receita vale até ' + fData(r.valida_ate) + '. ' + (r.dias_restantes === 1 ? 'Falta 1 dia.' : 'Faltam ' + r.dias_restantes + ' dias.');
  }
  function dosesHtml(d) {
    if (d.sem_plano) return '<div class="cartao"><p>Quando a médica publicar o seu plano, as doses do dia aparecem aqui.</p></div>';
    if (!(d.doses || []).length) return '<div class="cartao"><p>Nenhuma dose programada para ' + (outroDia() ? 'este dia' : 'hoje') + '.</p></div>';
    return '<ul class="lista mb3">' + d.doses.map(doseHtml).join('') + '</ul>';
  }
  function quandoConsulta(cs) {
    if (!cs.data_hora) return '<strong>Horário a combinar</strong>';
    return '<strong class="maiuscula">' + h(fDataExtenso(cs.data_hora)) + '</strong><div class="pequeno">' + h(String(cs.data_hora).slice(0, 4) === hojeISO().slice(0, 4) ? '' : String(cs.data_hora).slice(0, 4) + ', ') + 'às ' + h(String(cs.data_hora).slice(11, 16)) + '</div>';
  }
  function botaoConsulta(cs, resposta, classe) {
    return '<button type="button" class="botao ' + classe + '" data-acao="consulta-responder" data-consulta="' + h(cs.id_consulta) + '" data-quando="' + h(cs.data_hora) + '" data-resposta="' + resposta + '">' + (resposta === 'confirmo' ? icone('check') + ' Confirmo presença' : 'Preciso remarcar') + '</button>';
  }
  function consultaHojeHtml(cs) {
    var rotulo = rotuloConsulta(cs.status);
    return '<div class="cartao"><div class="linha"><span class="tile">' + icone('calendario') + '</span><div class="cresce">' + quandoConsulta(cs) +
      (cs.opcoes_pedidas ? '<div class="pequeno suave">Opções pedidas: ' + h(cs.opcoes_pedidas) + '</div>' : '') + '</div><span class="chip chip--' + rotulo.classe + '">' + rotulo.texto + '</span></div>' +
      (cs.pode_confirmar && !outroDia() ? '<div class="acoes">' + botaoConsulta(cs, 'confirmo', 'cresce') + botaoConsulta(cs, 'remarcar', 'botao--secundario cresce') + '</div>' : '') + '</div>';
  }
  function rotuloConsulta(status) {
    return {pedido: {texto: 'Pedido enviado', classe: 'atencao'}, confirmada: {texto: 'Confirmada', classe: 'ok'}, presenca_confirmada: {texto: 'Presença confirmada', classe: 'ok'},
      remarcar: {texto: 'Remarcação pedida', classe: 'atencao'}, realizada: {texto: 'Realizada', classe: 'pendente'}, cancelada: {texto: 'Cancelada', classe: 'vencido'}}[status] || {texto: status, classe: 'pendente'};
  }
  function marcarDose(botao) {
    var idItem = botao.getAttribute('data-item'), horario = botao.getAttribute('data-horario'), status = botao.getAttribute('data-status'), chave = idItem + '|' + horario;
    if (estado.marcando) return;
    if (outroDia()) { mostrarTela('hoje'); toast('O dia mudou. Confira as doses de hoje.'); return; }
    if (status === 'tomei' && minutos(horario) - minutos(horaAgora()) > 120 && !botao.hasAttribute('data-confirmado')) { confirmarAdiantada(idItem, horario); return; }
    var inicio = agoraISO();
    fecharModal();
    estado.marcando = chave; estado.marcacoes++; atualizarDoses();
    api('marcar', {id_item: idItem, data: estado.hoje.data, horario: horario, status: status}).then(function (d) {
      estado.marcando = ''; estado.doseAberta = '';
      if (!estado.hoje) return;
      estado.hoje.doses = d.doses || estado.hoje.doses;
      estado.hoje.resumo = resumoDoses(estado.hoje.doses);
      estado.hojeSalvoEm = inicio; gravarJSON(CHAVES.hoje, {quando: inicio, dados: estado.hoje});
      if (status === 'pendente') estado.desfeitas[chave] = true; else delete estado.desfeitas[chave];
      atualizarDoses(chave);
      var naoSeAplica = estado.hoje.doses.some(function (x) { return chaveDose(x) === chave && x.antes_do_plano; });
      var t = d.tomada || {}, avisa = d.vai_avisar === undefined ? telegramLigado() : d.vai_avisar;
      toast({tomei: 'Marcado como tomado às ' + horaAgora(), pulei: 'Marcado como pulado', pendente: 'Marcação desfeita.' + (naoSeAplica ? '' : ' A dose continua pendente.'),
        adiado: 'Adiado para ' + (t.adiado_para || '') + (avisa ? '' : '. O app não avisa: se precisar, coloque um alarme.')}[status], status === 'tomei' ? 'ok' : '');
    }).catch(function (e) {
      estado.marcando = ''; atualizarDoses(chave);
      if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível marcar.', 'erro');
      if ((e.erro === 'item_invalido' || e.erro === 'data_invalida') && estado.tela === 'hoje') { apagar(CHAVES.hoje); mostrarTela('hoje'); }   /* o plano mudou: busca de novo */
    });
  }
  function minutos(hhmm) { var p = String(hhmm).split(':'); return +p[0] * 60 + (+p[1] || 0); }
  /* "Tomei" de uma dose que ainda está longe costuma ser toque na linha errada */
  function confirmarAdiantada(idItem, horario) {
    abrirModal('<h2 id="modal-titulo">Você já tomou a dose das ' + h(horario) + '?</h2><p class="pequeno">Agora são ' + h(horaAgora()) + '. Faltam mais de 2 horas para este horário.</p>' +
      '<div class="acoes"><button type="button" class="botao botao--secundario cresce" data-acao="modal-fechar" data-foco-inicial>Ainda não</button>' +
      '<button type="button" class="botao cresce" data-acao="marcar" data-item="' + h(idItem) + '" data-horario="' + h(horario) + '" data-status="tomei" data-confirmado="1">Sim, já tomei</button></div>');
  }
  /* redesenha só as doses e o resumo; chaveFoco = dose que recebe o foco de volta */
  function atualizarDoses(chaveFoco) {
    if (estado.tela !== 'hoje' || !estado.hoje) return;
    var alvo = raiz.querySelector('[data-doses]'), resumo = raiz.querySelector('[data-resumo]');
    if (alvo) alvo.innerHTML = dosesHtml(estado.hoje);
    if (resumo) resumo.innerHTML = resumoHtml(estado.hoje);
    if (chaveFoco && alvo) alvo.querySelectorAll('[data-dose]').forEach(function (li) { if (li.getAttribute('data-dose') === chaveFoco) focar(li.querySelector('button:not([disabled])') || li); });
  }

  /* ---------- agenda do celular (Pronto, Hoje e Mais) ---------- */
  /* pendente = escolheu a agenda e os horários deste plano ainda não foram para lá. estado.agenda guarda os links do Google abertos na tela. */
  function agendaPendente() { return (estado.paciente || {}).canal_lembrete === 'agenda' && (estado.agenda ? !!estado.agenda.pendente : !!(estado.hoje && estado.hoje.agenda_pendente)); }
  /* a pessoa já tinha feito quando o Hoje foi pedido (feita) e ele voltou pendente: o plano mudou com o app aberto, e o cartão volta ao começo */
  function agendaDeNovo(d, feita) { if (d.agenda_pendente && feita) { estado.agenda = null; estado.agendaFeita = ''; } }
  function agendaHtml(fixo) {
    var links = estado.agenda && estado.agenda.aberta, feita = estado.agendaFeita, falta = agendaPendente();
    if (!falta && !feita && !fixo) return '';
    var titulo = feita === 'ics' ? 'Arquivo baixado' : feita === 'google' ? 'Horários na agenda' : falta ? 'Falta um passo: coloque os horários na agenda' : 'Agenda do celular';
    var texto = feita === 'ics' ? 'Agora abra o arquivo e toque em Adicionar ou Importar. Só depois disso os alarmes funcionam. Se a agenda tem horários de um plano antigo, apague.' : feita === 'google' ? 'Pronto. Quando o plano mudar, este aviso volta.' :
      falta ? 'Os lembretes só funcionam depois disso. Baixe o arquivo e abra: a agenda do celular cria os alarmes. Se a agenda já tem horários deste app, apague antes de colocar os novos.' : 'Coloque os horários das doses na agenda, com alarme.';
    return '<div class="cartao' + (falta && !feita ? ' cartao--passo' : '') + '" data-agenda><div class="cartao__titulo"><span class="tile' + (feita ? '' : falta ? ' tile--dourado' : '') + '">' + icone(feita ? 'check' : 'calendario') + '</span><h2 data-agenda-titulo>' + titulo + '</h2></div>' +
      '<p class="pequeno">' + texto + (feita || falta ? '' : ' <strong>Quando o plano mudar, apague os eventos antigos e adicione os novos.</strong>') + '</p>' +
      (feita === 'google' ? '' : '<div class="acoes acoes--coluna"><button type="button" class="botao ' + (falta && !feita && !links ? '' : 'botao--secundario ') + 'botao--largo" data-acao="agenda-ics">' + icone('baixar') + (feita ? ' Baixar de novo' : ' Baixar arquivo para a agenda') + '</button>' +
        (feita ? '' : '<button type="button" class="botao botao--discreto botao--largo" data-acao="agenda-google" aria-expanded="' + (links ? 'true' : 'false') + '">' + icone('externo') + ' Usar o Google Agenda</button>') + '</div>') +
      (links && !feita ? '<div class="mt3">' + (estado.agenda.links_google.length ? (falta ? '<p class="pequeno">Toque em cada horário e salve no Google Agenda. Depois volte aqui.</p>' : '') + estado.agenda.links_google.map(function (l) { return '<a class="item item--dentro" href="' + h(l.url) + '" target="_blank" rel="noopener"><span class="tile tile--p">' + icone('relogio') + '</span><span class="item__texto"><span class="item__titulo">' + h(l.titulo) + '</span><span class="item__sub">Abrir no Google Agenda</span></span>' + icone('externo', 'icone--seta') + '</a>'; }).join('') : '<p class="pequeno suave">Nenhum horário em uso no plano.</p>') +
        '<p class="mini suave mt2">' + h(estado.agenda.aviso || '') + '</p>' + (falta ? '<button type="button" class="botao botao--largo" data-acao="agenda-feita">' + icone('check') + ' Já adicionei</button>' : '') + '</div>' : '') + '</div>';
  }
  function redesenharAgenda() {
    if (estado.tela === 'mais') redesenharMais(); else if (estado.tela === 'pronto') TELAS.pronto({manter: true}); else if (estado.tela === 'hoje' && estado.hoje) render(htmlHoje(), true, true);
  }
  function abrirAgenda(botao, modo) {
    botaoEnviando(botao, 'Preparando...');
    api('agenda').then(function (d) {
      d.aberta = modo === 'google'; estado.agenda = d;
      if (!d.ics) { estado.agenda = null; redesenharAgenda(); toast(d.aviso || 'Você ainda não tem um plano publicado.', 'erro'); }
      else if (modo === 'ics') { baixar('meu-acompanhamento.ics', d.ics, 'text/calendar;charset=utf-8'); marcarAgendaFeita('ics'); }
      else redesenharAgenda();
    }).catch(function (e) { redesenharAgenda(); if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível preparar a agenda.', 'erro'); });
  }
  /* o cartão diz o próximo passo e só some quando a pessoa sai da tela */
  function marcarAgendaFeita(modo, botao) {
    var naTela = (estado.agenda || {}).id_plano || '';
    if (botao) botaoEnviando(botao);
    api('agenda', {feito: true, id_plano: naTela}).then(function (d) {
      estado.agenda = d; if (estado.hoje) { estado.hoje.agenda_pendente = d.pendente; gravarJSON(CHAVES.hoje, {quando: estado.hojeSalvoEm, dados: estado.hoje}); }
      if (!naTela || d.id_plano === naTela) { estado.agendaFeita = modo; return; }
      d.aberta = modo === 'google';   /* o que foi para a agenda era do plano anterior: mostra os horários novos */
      toast('Seu plano mudou. Coloque os horários novos na agenda.', 'erro');
    }).catch(function (e) {
      if (modo === 'ics') estado.agendaFeita = modo;   /* o arquivo já foi baixado: o próximo passo continua valendo */
      else if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível salvar.', 'erro');
    }).then(function () { redesenharAgenda(); if (estado.agendaFeita && !modalAberto()) focar(raiz.querySelector('[data-agenda-titulo]')); });
  }

  /* ---------- Plano ---------- */
  function nomesVisiveis() {
    if (estado.paciente && sim(estado.paciente.mostrar_nome_remedio)) return true;
    var ate = +(ler(CHAVES.nomes) || 0);
    return ate > Date.now();
  }
  function contagemNomes() { return !(estado.paciente && sim(estado.paciente.mostrar_nome_remedio)) && nomesVisiveis(); }
  function segundosNomes() { return Math.max(0, Math.ceil((+(ler(CHAVES.nomes) || 0) - Date.now()) / 1000)); }
  /* O Plano sempre espera o servidor (sem o que está na memória): receita e horários só aparecem depois de conferidos. */
  TELAS.plano = function () {
    carregarTela('plano', 'Plano', function () { return api('plano'); }, function (d, manter) { estado.plano = d; render(htmlPlano(), true, manter); if (contagemNomes()) agendarOcultarNomes(); });
  };
  function receitaInfo(pl) {
    if (estado.hoje && estado.hoje.receita && estado.hoje.receita.valida_ate === pl.receita_valida_ate) return estado.hoje.receita;
    if (!pl.receita_valida_ate) return {valida_ate: '', dias_restantes: null, alerta: false};
    var dias = Math.round((dataLocal(pl.receita_valida_ate) - dataLocal(hojeISO())) / 86400000);
    return {valida_ate: pl.receita_valida_ate, dias_restantes: dias, alerta: dias <= 7};
  }
  function itemPlanoHtml(it, mostrar) {
    var hoje = hojeISO(), situacao, encerrado = it.fim && it.fim < hoje, futuro = it.inicio && it.inicio > hoje;
    if (futuro) situacao = '<span class="chip chip--atencao">Começa em ' + h(fDataCurta(it.inicio)) + '</span>';
    else if (encerrado) situacao = '<span class="chip chip--pulei">Encerrado em ' + h(fDataCurta(it.fim)) + '</span>';
    else situacao = '<span class="chip chip--ok">Em uso</span>';
    var nome = mostrar ? it.medicamento : 'Medicamento ' + it.ordem;
    return '<li class="cartao' + (encerrado ? ' cartao--interno' : '') + '"><div class="linha linha--topo"><span class="tile' + (encerrado ? ' tile--neutro' : '') + '">' + icone('pilula') + '</span><div class="cresce"><strong class="quebra">' + h(nome) + '</strong>' +
      '<p class="dose__instrucao">' + h(it.instrucao) + '</p></div>' + situacao + '</div><div class="recuo">' +
      '<div class="destaque-horarios">' + (it.horarios || []).map(function (hr) { return '<span class="horario">' + h(hr) + '</span>'; }).join('') + '</div>' +
      '<p class="pequeno suave mt3">' + h(diasSemanaTexto(it.dias_semana)) + (it.inicio ? ' · de ' + h(fData(it.inicio)) : '') + (it.fim ? ' até ' + h(fData(it.fim)) : '') + (it.observacao ? '<br><span class="livre">' + h(it.observacao) + '</span>' : '') + '</p></div></li>';
  }
  function htmlPlano() {
    var d = estado.plano || {}, pl = d.plano, prazo = (estado.config && estado.config.prazo_resposta_duvidas) || '1 dia útil', html = '<main class="tela" id="tela">' + topoHtml('Plano');
    html += '<p class="receita fixo-topo">' + icone('documento') + '<span>' + h((pl && pl.aviso_receita) || (estado.config && estado.config.aviso_receita) || 'Vale a receita entregue pela sua médica.') + '</span></p>';
    if (!pl) {
      html += '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('pilula') + '</span><h2>Ainda sem plano publicado</h2></div><p>Quando a médica publicar o seu plano, ele aparece aqui com os horários de cada dose.</p></div>';
    } else {
      var rec = receitaInfo(pl), mostrar = nomesVisiveis(), ocultaPorPadrao = !(estado.paciente && sim(estado.paciente.mostrar_nome_remedio));
      if (pl.receita_valida_ate) {
        html += '<div class="cartao"><div class="linha linha--topo"><span class="tile' + (rec.alerta ? ' tile--atencao' : '') + '">' + icone('documento') + '</span><div class="cresce"><span class="pequeno suave">' + (rec.dias_restantes < 0 ? 'Receita venceu em' : 'Receita vale até') + '</span><p class="valor">' + h(fData(pl.receita_valida_ate)) + '</p></div>' +
          '<span class="chip chip--' + (rec.dias_restantes < 0 ? 'vencido' : rec.alerta ? 'atencao' : 'ok') + '">' + h(rec.dias_restantes < 0 ? 'há ' + plural(-rec.dias_restantes, 'dia', 'dias') : rec.dias_restantes === 0 ? 'vence hoje' : fDiasRestantes(rec.dias_restantes)) + '</span></div>' +
          (d.renovacao_pedida ? '<div class="aviso aviso--ok mt3 mb0">' + icone('check') + '<span>Renovação pedida. A clínica responde em até ' + h(prazo) + '.</span></div>'
            : rec.alerta ? '<button type="button" class="botao botao--destaque botao--largo mt3" data-acao="renovar">' + icone('documento') + ' Pedir renovação</button>' : '') + '</div>';
      }
      html += '<div class="secao"><div><h2>Medicamentos</h2><span class="mini suave">Plano publicado em ' + h(fDataHora(pl.publicado_em)) + '</span></div></div>';
      if (pl.observacao) html += '<div class="aviso">' + icone('chat') + '<span><strong>Observação da médica</strong><br><span class="livre">' + h(pl.observacao) + '</span></span></div>';
      if (ocultaPorPadrao) {
        html += '<div class="linha entre mb3"><span class="pequeno suave cresce">' + (mostrar ? 'Nomes visíveis por mais <strong data-nomes-segundos>' + segundosNomes() + '</strong> s' : 'Os nomes estão ocultos') + '</span>' +
          (mostrar ? '<button type="button" class="botao botao--discreto botao--pequeno" data-acao="nomes-ocultar">' + icone('olhoFechado') + ' Ocultar</button>' : '<button type="button" class="botao botao--secundario botao--pequeno" data-acao="nomes-mostrar">' + icone('olho') + ' Mostrar nomes por 60 s</button>') + '</div>';
      }
      /* em uso primeiro, depois os que vão começar, por fim os encerrados */
      var hoje = hojeISO(), grupo = function (it) { return it.fim && it.fim < hoje ? 2 : it.inicio && it.inicio > hoje ? 1 : 0; };
      html += '<ul class="lista mb3">' + pl.itens.slice().sort(function (x, y) { return grupo(x) - grupo(y) || x.ordem - y.ordem; }).map(function (it) { return itemPlanoHtml(it, mostrar); }).join('') + '</ul>';
    }
    /* O paciente não vê o histórico de versões do plano (decisão de 23/12/2026): ele fica só no painel da clínica e na exportação dos dados. */
    html += '<p class="pequeno suave centro mt4">Este app não substitui a receita nem a orientação da sua médica.</p>';
    return html + '</main>';
  }
  function agendarOcultarNomes() {
    clearTimeout(estado.temporizadorNomes);
    var tick = function () {
      if (estado.tela !== 'plano') return;
      var el = raiz.querySelector('[data-nomes-segundos]');
      if (!nomesVisiveis()) { apagar(CHAVES.nomes); render(htmlPlano(), true, true); return; }
      if (el) el.textContent = segundosNomes();
      estado.temporizadorNomes = setTimeout(tick, 1000);
    };
    estado.temporizadorNomes = setTimeout(tick, 1000);
  }
  /* combinado da clínica sobre retorno e renovação (TEXTO_RETORNO na Config); sem texto, não aparece */
  function avisoRetornoHtml(classe) {
    var t = (estado.config && estado.config.aviso_retorno) || '';
    return t ? '<div class="aviso' + (classe ? ' ' + classe : '') + '" data-aviso-retorno>' + icone('calendario') + '<span>' + h(t) + '</span></div>' : '';
  }
  function pedirRenovacao() {
    abrirModal('<h2 id="modal-titulo">Pedir renovação da receita?</h2><p class="pequeno">A clínica recebe o pedido, a médica avalia e a resposta chega em até ' + h((estado.config && estado.config.prazo_resposta_duvidas) || '1 dia útil') + '. A nova receita é entregue da forma combinada com a clínica.</p>' + avisoRetornoHtml() +
      '<div class="acoes"><button type="button" class="botao botao--secundario" data-acao="modal-fechar">Agora não</button><button type="button" class="botao botao--destaque" data-acao="renovar-confirmar" data-foco-inicial>Pedir renovação</button></div>');
  }
  function confirmarRenovacao(botao) {
    botaoEnviando(botao);
    api('receitaRenovar').then(function (d) {
      fecharModal(); if (estado.plano) estado.plano.renovacao_pedida = true;
      esquecerAbas('duvidas');   /* o pedido entra também na lista de dúvidas */
      toast('Pedido enviado. Resposta em até ' + (d.prazo_resposta || '1 dia útil') + '.', 'ok');
      if (estado.tela === 'plano') render(htmlPlano(), true, true);
    }).catch(function (e) { fecharModal(); if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível pedir a renovação.', 'erro'); });
  }

  /* ---------- Exames ---------- */
  TELAS.exames = function () {
    estado.formExame = null;
    carregarTela('exames', 'Exames', function () { return api('exames'); }, function (d, manter) { estado.exames = d; render(htmlExames(), true, manter); }, function () { return estado.exames; });
  };
  function rotuloExame(ex) {
    if (ex.vencido) return '<span class="chip chip--vencido">Prazo passou</span>';
    return {pedido: '<span class="chip chip--pendente">Pedido</span>', agendado: '<span class="chip chip--ok">Agendado</span>', feito: '<span class="chip chip--tomei">Feito</span>', cancelado: '<span class="chip chip--pulei">Cancelado</span>'}[ex.status] || '';
  }
  function exameHtml(ex) {
    var f = estado.formExame, concluido = ex.status === 'feito' || ex.status === 'cancelado';
    var html = '<li class="cartao' + (concluido ? ' cartao--interno' : '') + '" data-cartao-exame="' + h(ex.id_exame) + '"><div class="linha entre linha--topo"><div class="cresce"><strong class="quebra">' + h(ex.nome) + '</strong>' + (ex.preparo ? '<div class="pequeno suave">' + (/^sem preparo/i.test(ex.preparo) ? '' : 'Preparo: ') + h(ex.preparo) + '</div>' : '') + '</div>' + rotuloExame(ex) + '</div>' +
      '<p class="pequeno mt2 mb0">' + (ex.status === 'feito' ? 'Feito em ' + h(fData(ex.feito_em)) : ex.status === 'cancelado' ? 'Cancelado pela clínica' :
        'Prazo: <strong>' + h(fData(ex.prazo)) + '</strong> <span class="suave">(' + h(fDiasRestantes(ex.dias_restantes)) + ')</span>' + (ex.status === 'agendado' && ex.agendado_para ? '<br>Agendado para ' + h(fData(ex.agendado_para)) : '')) + '</p>';
    if (f && f.id_exame === ex.id_exame) {
      html += '<form class="mt3" data-form="exame" data-exame="' + h(ex.id_exame) + '" data-status="' + h(f.status) + '" novalidate><label class="campo mb2"><span class="campo__rotulo">' + (f.status === 'agendado' ? 'Para quando ficou agendado?' : 'Em que dia você fez?') + '</span><input class="campo__entrada" type="date" name="data" required value="' + h(hojeISO()) + '"' + (f.status === 'feito' ? ' max="' + h(hojeISO()) + '"' : '') + '></label>' +
        '<div class="acoes"><button type="button" class="botao botao--discreto" data-acao="exame-cancelar">Cancelar</button><button type="submit" class="botao cresce">Confirmar</button></div></form>';
    } else if (!concluido) {
      html += '<div class="acoes">' + (ex.status === 'pedido' ? '<button type="button" class="botao botao--destaque cresce" data-acao="exame-form" data-exame="' + h(ex.id_exame) + '" data-status="agendado">' + icone('calendario') + ' Já agendei</button>' : '') +
        '<button type="button" class="botao ' + (ex.status === 'pedido' ? 'botao--secundario' : 'botao--destaque') + ' cresce" data-acao="exame-form" data-exame="' + h(ex.id_exame) + '" data-status="feito">' + icone('check') + ' Já fiz</button></div>';
    } else if (ex.status === 'feito') {
      html += '<div class="acoes"><button type="button" class="botao botao--discreto botao--pequeno" data-acao="exame-desfazer" data-exame="' + h(ex.id_exame) + '" aria-label="' + h('Ainda não fiz: ' + ex.nome) + '">' + icone('desfazer') + ' Ainda não fiz</button></div>';
    }
    return html + '</li>';
  }
  function htmlExames() {
    var lista = estado.exames || [], pendentes = lista.filter(function (e) { return e.status === 'pedido' || e.status === 'agendado'; }), feitos = lista.filter(function (e) { return e.status === 'feito' || e.status === 'cancelado'; });
    var html = '<main class="tela" id="tela">' + topoHtml('Exames');
    if (!lista.length) html += '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('lupa') + '</span><h2>Nenhum exame pedido</h2></div><p>Quando a clínica pedir um exame, ele aparece aqui com o preparo e o prazo.</p></div>';
    if (pendentes.length) html += '<p class="pequeno suave mb3">Marque quando agendar e quando fizer. Leve o resultado na consulta. O app não guarda resultados.</p><ul class="lista mb4">' + pendentes.map(exameHtml).join('') + '</ul>';
    if (feitos.length) html += '<div class="secao"><h2>Concluídos</h2></div><ul class="lista">' + feitos.map(exameHtml).join('') + '</ul>';
    return html + '</main>';
  }
  function enviarExame(form) {
    var idExame = form.getAttribute('data-exame'), status = form.getAttribute('data-status'), data = form.data.value;
    if (!data) { toast('Informe a data.', 'erro'); form.data.focus(); return; }
    if (status === 'feito' && data > hojeISO()) { toast('Escolha uma data até hoje.', 'erro'); form.data.focus(); return; }
    botaoEnviando(form.querySelector('button[type="submit"]'));
    marcarExame({id_exame: idExame, status: status, data: data});
  }
  function desfazerExame(botao) { botaoEnviando(botao, 'Desfazendo...'); marcarExame({id_exame: botao.getAttribute('data-exame'), status: 'pedido'}); }
  function marcarExame(dados) {
    api('exameMarcar', dados).then(function (ex) {
      estado.formExame = null;
      estado.exames = (estado.exames || []).map(function (e) { return e.id_exame === ex.id_exame ? ex : e; });
      apagar(CHAVES.hoje);
      toast({feito: 'Exame marcado como feito.', agendado: 'Exame marcado como agendado.', pedido: 'Marcação desfeita. O exame voltou para a lista.'}[dados.status], 'ok');
      if (estado.tela === 'exames') {   /* o exame muda de lista: a tela vai junto com ele */
        render(htmlExames(), true, true);
        var cartao = raiz.querySelector('[data-cartao-exame="' + ex.id_exame + '"]');
        if (cartao) { focar(cartao); cartao.scrollIntoView({block: 'nearest'}); }
      }
    }).catch(function (e) { if (estado.tela === 'exames') render(htmlExames(), true, true); if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível marcar.', 'erro'); });
  }

  /* ---------- Dicas ---------- */
  TELAS.dicas = function () {
    carregarTela('dicas', 'Dicas', function () { return api('dicas'); }, function (d, manter) { estado.dicas = d; render(htmlDicas(), true, manter); }, function () { return estado.dicas; });
  };
  function htmlDicas() {
    var d = estado.dicas || {liberadas: []}, html = '<main class="tela" id="tela">' + topoHtml('Dicas');
    if (estado.config && estado.config.aviso_retorno) html += '<section class="cartao mb3"><div class="cartao__titulo"><span class="tile">' + icone('calendario') + '</span><h2>Retorno e renovação de receita</h2></div><p class="pequeno livre">' + h(estado.config.aviso_retorno) + '</p></section>';
    if (estado.paciente && estado.paciente.aceita_dicas === 'nao') {
      return html + '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('estrela') + '</span><h2>As dicas estão desligadas</h2></div><p>Para voltar a receber, ligue "Receber dicas da clínica" nas preferências.</p>' +
        '<button type="button" class="botao botao--secundario mt3" data-acao="ir" data-tela="mais">' + icone('engrenagem') + ' Abrir preferências</button></div></main>';
    }
    html += '<p class="pequeno suave mb3">Textos curtos da clínica, liberados aos poucos desde o início do acompanhamento. Eles não substituem a orientação da sua médica.</p>';
    if (!d.liberadas.length) html += '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('estrela') + '</span><h2>Ainda sem dicas</h2></div><p>A primeira dica é liberada no dia seguinte ao início do acompanhamento.</p></div>';
    else html += '<ul class="lista">' + d.liberadas.slice().sort(function (x, y) { return x.liberada_em < y.liberada_em ? 1 : -1; }).map(function (dc) {
      return '<li class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('estrela') + '</span><div class="cresce"><h3>' + h(dc.titulo) + '</h3><span class="mini suave">' + h(dc.trilha) + ' · ' + h(fData(dc.liberada_em)) + '</span></div></div><p class="pequeno livre">' + h(dc.texto) + '</p><p class="assinatura">' + h(dc.assinatura) + '</p></li>';
    }).join('') + '</ul>';
    if (d.proxima_em) html += '<p class="pequeno suave centro mt4">' + icone('relogio', 'icone--p') + ' Próxima dica em ' + h(fData(d.proxima_em)) + '</p>';
    return html + '</main>';
  }

  /* ---------- Dúvidas ---------- */
  TELAS.duvidas = function () {
    carregarTela('duvidas', 'Dúvidas', function () { return Promise.all([api('faq'), api('duvidas')]); }, function (r, manter) { estado.faq = r[0]; estado.duvidas = r[1]; render(htmlDuvidas(), true, manter); },
      function () { return estado.faq && estado.duvidas ? [estado.faq, estado.duvidas] : null; });
  };
  function prazoUrgenciaHtml() {
    var c = estado.config || {};
    return '<div class="aviso aviso--salvia">' + icone('relogio') + '<span>Canal administrativo: agenda, documentos e renovação. Resposta em até <strong>' + h(c.prazo_resposta_duvidas || '1 dia útil, em horário comercial') + '</strong>.</span></div>' +
      '<div class="aviso aviso--atencao" role="note">' + icone('aviso') + '<span>' + h(c.texto_urgencia || 'Este canal não é para urgências. Em urgência, ligue 192 (SAMU) ou 188 (CVV).') + '</span></div>';
  }
  function duvidaHtml(dv) {
    var chip = dv.status === 'respondida' ? '<span class="chip chip--ok">Respondida</span>' : dv.status === 'fechada' ? '<span class="chip chip--pulei">Encerrada</span>' : '<span class="chip chip--atencao">Aguardando resposta</span>';
    return '<li class="cartao"><div class="linha entre linha--topo"><span class="mini suave">' + h(CATEGORIAS[dv.categoria] || dv.categoria) + ' · ' + h(fDataHora(dv.criado_em)) + '</span>' + chip + '</div><p class="mt2 mb0 quebra livre">' + h(dv.texto) + '</p>' +
      (dv.resposta ? '<div class="resposta"><span class="resposta__rotulo">Resposta da clínica' + (dv.respondido_em ? ' · ' + h(fDataHora(dv.respondido_em)) : '') + '</span><span class="livre">' + h(dv.resposta) + '</span></div>' : '') + '</li>';
  }
  function htmlDuvidas() {
    var html = '<main class="tela" id="tela">' + topoHtml('Dúvidas', estado.voltar) + prazoUrgenciaHtml();
    html += '<section aria-labelledby="t-nova"><div class="secao"><h2 id="t-nova">Nova dúvida</h2></div><form class="cartao" data-form="duvida" novalidate>' +
      '<label class="campo"><span class="campo__rotulo">Sobre o quê?</span><select class="campo__entrada" name="categoria" required>' + Object.keys(CATEGORIAS).map(function (k) { return '<option value="' + k + '">' + h(CATEGORIAS[k]) + '</option>'; }).join('') + '</select></label>' + avisoRetornoHtml('oculto') +
      '<label class="campo"><span class="campo__rotulo">Sua dúvida</span><textarea class="campo__entrada" name="texto" maxlength="600" minlength="5" required placeholder="Escreva com suas palavras" aria-describedby="contador-duvida"></textarea></label><p class="contador" id="contador-duvida" data-contador>0 de 600 caracteres</p>' +
      '<p class="campo__erro oculto" role="alert" data-erro-form></p>' +
      '<button type="submit" class="botao botao--destaque botao--largo" data-botao-enviar>' + icone('aviao') + ' Enviar dúvida</button></form></section>';
    var minhas = estado.duvidas || [];
    html += '<section aria-labelledby="t-minhas"><div class="secao"><h2 id="t-minhas">Minhas dúvidas</h2></div>' + (minhas.length ? '<ul class="lista mb4">' + minhas.map(duvidaHtml).join('') + '</ul>' : '<div class="cartao"><p class="pequeno suave">Você ainda não mandou nenhuma dúvida.</p></div>') + '</section>';
    var faq = estado.faq || [];
    if (faq.length) {
      html += '<section aria-labelledby="t-faq"><div class="secao"><h2 id="t-faq">Perguntas frequentes</h2></div>';
      Object.keys(CATEGORIAS).forEach(function (cat) {
        var itens = faq.filter(function (f) { return f.categoria === cat; });
        if (!itens.length) return;
        html += '<h3 class="grupo">' + h(CATEGORIAS[cat]) + '</h3>' + itens.map(function (f) {
          return '<details class="faq"><summary>' + icone('seta') + '<span>' + h(f.pergunta) + '</span></summary><div class="faq__resposta livre">' + h(f.resposta) + '</div></details>';
        }).join('');
      });
      html += '</section>';
    }
    return html + '</main>';
  }
  function enviarDuvida(form) {
    var texto = String(form.texto.value || '').trim(), categoria = form.categoria.value, erro = form.querySelector('[data-erro-form]');
    if (texto.length < 5 || texto.length > 600) { erro.textContent = 'Escreva entre 5 e 600 caracteres.'; erro.classList.remove('oculto'); form.texto.focus(); return; }
    erro.classList.add('oculto');
    var botao = form.querySelector('[data-botao-enviar]'); botaoEnviando(botao);
    api('duvidaNova', {categoria: categoria, texto: texto}).then(function (d) {
      estado.duvidas = [d.duvida].concat(estado.duvidas || []);
      apagar(CHAVES.hoje);
      toast('Dúvida enviada. Resposta em até ' + (d.prazo_resposta || '1 dia útil') + '.', 'ok');
      if (estado.tela === 'duvidas') render(htmlDuvidas(), true);
    }).catch(function (e) {
      if (estado.tela !== 'duvidas') return;
      botao.disabled = false; botao.removeAttribute('aria-busy'); botao.innerHTML = icone('aviao') + ' Enviar dúvida';
      erro.textContent = e.msg || 'Não foi possível enviar.'; erro.classList.remove('oculto');
    });
  }

  /* ---------- Consultas ---------- */
  TELAS.consultas = function () {
    carregarTela('consultas', 'Consultas', function () { return api('consultas'); }, function (d, manter) { estado.consultas = d; render(htmlConsultas(), true, manter); }, function () { return estado.consultas; });
  };
  function consultaHtml(cs) {
    var rotulo = rotuloConsulta(cs.status), futura = cs.data_hora && cs.data_hora >= agoraISO();
    var html = '<li class="cartao' + (cs.status === 'realizada' || cs.status === 'cancelada' ? ' cartao--interno' : '') + '"><div class="linha linha--topo"><span class="tile' + (futura || cs.status === 'pedido' ? '' : ' tile--neutro') + '">' + icone('calendario') + '</span><div class="cresce">' + quandoConsulta(cs) +
      (cs.opcoes_pedidas ? '<div class="pequeno suave">Opções pedidas: ' + h(cs.opcoes_pedidas) + '</div>' : '') + (cs.observacao ? '<div class="pequeno suave livre">' + h(cs.observacao) + '</div>' : '') + '<div class="mini suave">' + (cs.opcoes_pedidas ? 'Pedido em ' : 'Marcada em ') + h(fData(cs.criado_em)) + '</div></div><span class="chip chip--' + rotulo.classe + '">' + rotulo.texto + '</span></div>';
    if (cs.status === 'confirmada' && futura) {
      html += '<div class="acoes">' + botaoConsulta(cs, 'confirmo', 'botao--destaque cresce') + botaoConsulta(cs, 'remarcar', 'botao--secundario cresce') + '</div>';
    } else if (cs.status === 'presenca_confirmada' && futura) {
      html += '<div class="acoes">' + botaoConsulta(cs, 'remarcar', 'botao--discreto') + '</div>';
    } else if (cs.status === 'remarcar') {
      html += '<p class="pequeno suave mt2 mb0">A clínica vai entrar em contato para combinar outro horário.</p>';
    }
    return html + '</li>';
  }
  function htmlConsultas() {
    var lista = estado.consultas || [], c = estado.config || {}, p = estado.paciente || {};
    var html = '<main class="tela" id="tela">' + topoHtml('Consultas', estado.voltar);
    html += '<section aria-labelledby="t-lista"><div class="secao"><h2 id="t-lista">Minhas consultas</h2></div>' + (lista.length ? '<ul class="lista">' + lista.map(consultaHtml).join('') + '</ul>' : '<div class="cartao"><p class="pequeno suave">Nenhuma consulta registrada ainda.</p></div>') + '</section>';
    html += '<section aria-labelledby="t-pedir"><div class="secao"><h2 id="t-pedir">Pedir horário</h2></div><form class="cartao" data-form="consulta" novalidate><p class="pequeno suave">Diga até 3 opções de dia e período. A clínica confirma pelo app' + (c.whatsapp_clinica ? ' ou pelo WhatsApp' : '') + '.</p>' +
      [1, 2, 3].map(function (n) { return '<label class="campo"><span class="campo__rotulo">Opção ' + n + (n === 1 ? '' : ' (opcional)') + '</span><input class="campo__entrada" type="text" name="opcao' + n + '" maxlength="80" placeholder="' + (n === 1 ? 'Ex.: terça de manhã' : n === 2 ? 'Ex.: quinta à tarde' : 'Ex.: sexta, qualquer horário') + '"' + (n === 1 ? ' required' : '') + '></label>'; }).join('') +
      '<label class="campo"><span class="campo__rotulo">Observação (opcional)</span><input class="campo__entrada" type="text" name="observacao" maxlength="300" placeholder="Ex.: retorno, consulta on-line"></label>' +
      '<p class="campo__erro oculto" role="alert" data-erro-form></p><button type="submit" class="botao botao--destaque botao--largo" data-botao-enviar>' + icone('calendario') + ' Enviar pedido</button></form></section>';
    html += '<a class="botao botao--secundario botao--largo mt4" href="' + linkWhats('Olá! Sou ' + (p.primeiro_nome || '') + ' e gostaria de falar sobre a minha consulta.') + '" target="_blank" rel="noopener">' + icone('chat') + ' Falar pelo WhatsApp</a>';
    return html + '</main>';
  }
  function enviarConsulta(form) {
    var opcoes = [form.opcao1.value, form.opcao2.value, form.opcao3.value].map(function (o) { return String(o || '').trim(); }).filter(Boolean), erro = form.querySelector('[data-erro-form]');
    if (!opcoes.length) { erro.textContent = 'Informe pelo menos uma opção de dia e período.'; erro.classList.remove('oculto'); form.opcao1.focus(); return; }
    erro.classList.add('oculto');
    var botao = form.querySelector('[data-botao-enviar]'); botaoEnviando(botao);
    api('consultaPedir', {opcoes: opcoes, observacao: String(form.observacao.value || '').trim()}).then(function (cs) {
      estado.consultas = [cs].concat(estado.consultas || []); apagar(CHAVES.hoje);
      toast('Pedido enviado. A clínica confirma em breve.', 'ok');
      if (estado.tela === 'consultas') render(htmlConsultas(), true);
    }).catch(function (e) {
      if (estado.tela !== 'consultas') return;
      botao.disabled = false; botao.removeAttribute('aria-busy'); botao.innerHTML = icone('calendario') + ' Enviar pedido';
      erro.textContent = e.msg || 'Não foi possível enviar.'; erro.classList.remove('oculto');
    });
  }
  function responderConsulta(botao) {
    var id = botao.getAttribute('data-consulta'), resposta = botao.getAttribute('data-resposta'), quando = botao.getAttribute('data-quando') || '';
    if (resposta === 'remarcar' && !botao.hasAttribute('data-confirmado')) {
      abrirModal('<h2 id="modal-titulo">Pedir para remarcar?</h2><p class="pequeno">A consulta atual fica marcada como "remarcação pedida" e a clínica entra em contato para combinar outro horário.</p>' +
        '<div class="acoes"><button type="button" class="botao botao--secundario" data-acao="modal-fechar">Voltar</button><button type="button" class="botao" data-acao="consulta-responder" data-consulta="' + h(id) + '" data-quando="' + h(quando) + '" data-resposta="remarcar" data-confirmado="1" data-foco-inicial>Preciso remarcar</button></div>');
      return;
    }
    botaoEnviando(botao, resposta === 'confirmo' ? 'Confirmando...' : 'Enviando...');
    api('consultaResponder', {id_consulta: id, resposta: resposta, data_hora: quando}).then(function (cs) {
      fecharModal();
      estado.consultas = (estado.consultas || []).map(function (c) { return c.id_consulta === cs.id_consulta ? cs : c; });
      if (estado.hoje && estado.hoje.consultas) {
        estado.hoje.consultas = estado.hoje.consultas.map(function (c) { return c.id_consulta === cs.id_consulta ? {id_consulta: cs.id_consulta, data_hora: cs.data_hora, status: cs.status, pode_confirmar: false, opcoes_pedidas: cs.opcoes_pedidas} : c; });
        gravarJSON(CHAVES.hoje, {quando: estado.hojeSalvoEm || agoraISO(), dados: estado.hoje});
      }
      toast(resposta === 'confirmo' ? 'Presença confirmada. Até lá!' : 'Pedido de remarcação enviado.', 'ok');
      if (estado.tela === 'consultas') render(htmlConsultas(), true); else if (estado.tela === 'hoje') render(htmlHoje(), true);
    }).catch(function (e) {
      if (!temSessao()) return;
      if (e.erro === 'consulta_mudou' || e.erro === 'estado_invalido') { consultaMudou(e); return; }
      fecharModal();
      toast(e.msg || 'Não foi possível responder.', 'erro');
      if (estado.tela === 'consultas') render(htmlConsultas(), true, true); else if (estado.tela === 'hoje') render(htmlHoje(), true, true);
    });
  }
  /* a tela estava velha: busca a lista de novo e deixa o motivo à vista até a pessoa tocar em Entendi */
  function consultaMudou(e) {
    apagar(CHAVES.hoje); esquecerAbas('consultas');
    if (estado.tela === 'consultas') mostrarTela('consultas');
    else if (estado.tela === 'hoje') { fecharModal(); render(htmlHoje(), true, true); TELAS.hoje({silencio: true}); }   /* sem tirar a pessoa do lugar */
    abrirModal('<h2 id="modal-titulo">' + (e.erro === 'consulta_mudou' ? 'O horário mudou' : 'Confira a consulta') + '</h2><p>' + h(e.msg) + '</p><div class="acoes"><button type="button" class="botao cresce" data-acao="modal-fechar" data-foco-inicial>Entendi</button></div>');
  }

  /* ---------- Comunicados ---------- */
  TELAS.comunicados = function () {
    carregarTela('comunicados', 'Comunicados', function () { return api('comunicados'); }, function (d, manter) { estado.comunicados = d; render(htmlComunicados(), true, manter); }, function () { return estado.comunicados; });
  };
  function htmlComunicados() {
    var lista = estado.comunicados || [], html = '<main class="tela" id="tela">' + topoHtml('Comunicados', estado.voltar);
    if (!lista.length) html += '<div class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('sino') + '</span><h2>Nenhum comunicado</h2></div><p>Recessos e mudanças de horário aparecem aqui.</p></div>';
    else html += '<ul class="lista">' + lista.map(function (cm) {
      return '<li class="cartao"><div class="cartao__titulo"><span class="tile">' + icone('sino') + '</span><div class="cresce"><h3>' + h(cm.titulo) + '</h3><span class="mini suave">' + h(fDataHora(cm.publicado_em)) + '</span></div></div><p class="pequeno livre">' + h(cm.texto) + '</p></li>';
    }).join('') + '</ul>';
    return html + '</main>';
  }

  /* ---------- Mais ---------- */
  TELAS.mais = function () {
    if (estado.pref.canal_lembrete && !estado.pref.canal_lembrete.salvando) delete estado.pref.canal_lembrete;   /* e-mail escolhido e não salvo: vale o canal de antes */
    estado.prefErro = null; estado.prefEmail = null;
    render(htmlMais(), true);
  };
  function redesenharMais() { if (estado.tela === 'mais') render(htmlMais(), true, true); }
  /* o que a tela mostra: a escolha que está sendo salva ou, sem ela, o que o servidor guardou */
  function valorPref(campo) {
    var p = estado.paciente || {};
    if (estado.pref[campo]) return estado.pref[campo].valor;
    if (campo === 'canal_lembrete') return p.canal_lembrete || 'nenhum';
    return campo === 'dicas' ? p.aceita_dicas === undefined || sim(p.aceita_dicas) : sim(p[campo]);
  }
  function erroPrefHtml(campo) { return estado.prefErro && estado.prefErro.campo === campo ? '<p class="campo__erro mb3" id="erro-' + campo + '" role="alert">' + h(estado.prefErro.msg) + '</p>' : ''; }
  function toggleHtml(nome, titulo, descricao) {
    return '<label class="toggle"><span class="toggle__texto"><span class="toggle__titulo">' + h(titulo) + '</span><span class="toggle__descricao">' + h(descricao) + '</span></span><input type="checkbox" name="' + nome + '"' + (valorPref(nome) ? ' checked' : '') + '><span class="toggle__trilho" aria-hidden="true"></span></label>' + erroPrefHtml(nome);
  }
  function htmlMais() {
    var p = estado.paciente || {}, c = estado.config || {}, canal = p.canal_lembrete || 'nenhum', escolhido = valorPref('canal_lembrete');
    var email = estado.prefEmail == null ? p.email || '' : estado.prefEmail, salvando = estado.pref.email && estado.pref.email.salvando, erroEmail = erroPrefHtml('email');
    var campoEmail = escolhido !== 'email' || canalDesligado('email', c) ? '' : '<div class="campo opcoes__campo"><label class="campo__rotulo" for="pref-email">Seu e-mail</label><div class="campo__junto"><input class="campo__entrada" type="email" id="pref-email" name="email" autocomplete="email" inputmode="email" value="' + h(email) + '" placeholder="nome@exemplo.com" aria-describedby="ajuda-email' + (erroEmail ? ' erro-email" aria-invalid="true' : '') + '">' +
      '<button type="submit" class="botao" data-botao-enviar' + (salvando ? ' disabled aria-busy="true"><span class="spinner" aria-hidden="true"></span>Salvando...' : '>Salvar e-mail') + '</button></div><p class="campo__ajuda" id="ajuda-email" data-ajuda-email>' + ajudaEmail(emailPorSalvar()) + '</p>' + erroEmail + '</div>';
    var html = '<main class="tela" id="tela">' + topoHtml('Mais');
    html += '<div class="cartao"><div class="linha"><span class="tile">' + icone('usuario') + '</span><div class="cresce"><strong>' + h(p.nome_exibicao || '') + '</strong>' +
      (sim(p.menor) && p.responsavel_nome ? '<div class="pequeno suave">Acesso pelo responsável: ' + h(p.responsavel_nome) + '</div>' : '') +
      '<div class="pequeno suave">Lembretes: ' + h(CANAIS_ROTULO[canal] || canal) + (canal === 'telegram' && sim(p.telegram_vinculado) ? ' (ligado)' : canal === 'telegram' || canalDesligado(canal, c) ? ' (ainda não ligado)' : '') + '</div></div></div></div>';
    html += '<div class="lista mb4">' +
      '<button type="button" class="item" data-acao="ir" data-tela="duvidas"><span class="tile">' + icone('chat') + '</span><span class="item__texto"><span class="item__titulo">Dúvidas</span><span class="item__sub">Perguntas frequentes e canal com a clínica</span></span>' + icone('seta', 'icone--seta') + '</button>' +
      '<button type="button" class="item" data-acao="ir" data-tela="consultas"><span class="tile">' + icone('calendario') + '</span><span class="item__texto"><span class="item__titulo">Consultas</span><span class="item__sub">Pedir horário, confirmar ou remarcar</span></span>' + icone('seta', 'icone--seta') + '</button>' +
      '<button type="button" class="item" data-acao="ir" data-tela="comunicados"><span class="tile">' + icone('sino') + '</span><span class="item__texto"><span class="item__titulo">Comunicados</span><span class="item__sub">Recessos e mudanças de horário</span></span>' + icone('seta', 'icone--seta') + '</button></div>';
    /* preferências */
    html += '<section aria-labelledby="t-pref"><div class="secao"><h2 id="t-pref">Preferências</h2><span class="mini suave">Cada mudança é salva na hora</span></div><form class="cartao" data-form="preferencias" novalidate>' +
      toggleHtml('mostrar_nome_remedio', 'Mostrar o nome dos remédios', 'Na tela e nos lembretes. Desligado, aparece "Medicamento 1", "Medicamento 2", e os lembretes não dizem o nome dos exames.') +
      toggleHtml('compartilhar_tomadas', 'Compartilhar o que marco como tomado', 'A clínica vê as suas marcações. Desligado, ela não vê.') +
      toggleHtml('dicas', 'Receber dicas da clínica', 'Textos curtos, liberados aos poucos, na aba Dicas.') +
      '<hr class="separador"><p class="campo__rotulo">Canal de lembrete</p><div class="opcoes" role="radiogroup" aria-label="Canal de lembrete">' + Object.keys(CANAIS_ROTULO).map(function (k) {
        var desligado = canalDesligado(k, c), fora = desligado && escolhido !== k;
        return '<label class="opcao' + (fora ? ' opcao--fora' : '') + '"><input type="radio" name="canal_lembrete" value="' + k + '"' + (escolhido === k ? ' checked' : '') + (fora ? ' disabled' : '') + '><span class="opcao__marca" aria-hidden="true"></span><span><span class="opcao__titulo">' + h(CANAIS_ROTULO[k]) + '</span>' + (desligado ? '<span class="opcao__descricao">' + CANAL_DESLIGADO + '</span>' : '') + '</span></label>' + (k === 'email' ? campoEmail : '');
      }).join('') + '</div>' + erroPrefHtml('canal_lembrete') + '</form></section>';
    /* Telegram */
    if (canal === 'telegram') {
      var faltaLigar = !sim(p.telegram_vinculado) && !canalDesligado('telegram', c);
      html += '<div class="cartao' + (faltaLigar ? ' cartao--passo' : '') + '"><div class="cartao__titulo"><span class="tile' + (faltaLigar ? ' tile--dourado' : '') + '">' + icone('aviao') + '</span><h2>' + (faltaLigar ? 'Falta um passo: ligue o Telegram' : 'Telegram') + '</h2></div>';
      if (sim(p.telegram_vinculado)) html += '<p class="pequeno">Ligado. Os lembretes chegam no seu Telegram com os botões Tomei, Adiar e Pular.</p><button type="button" class="botao botao--secundario botao--largo" data-acao="telegram-trocar">' + icone('celular') + ' Trocar de Telegram</button>';
      else if (estado.telegramLink) html += '<p class="pequeno">Toque no botão e depois em <strong>Iniciar</strong> dentro do Telegram. O link vale por 72 horas.</p><a class="botao botao--destaque botao--largo" data-telegram-link href="' + h(estado.telegramLink) + '" target="_blank" rel="noopener">' + icone('externo') + ' Abrir o Telegram</a>';
      else if (canalDesligado('telegram', c)) html += '<p class="pequeno">A clínica ainda não ligou o Telegram. Enquanto isso, use ' + (canalDesligado('email', c) ? '' : 'o e-mail ou ') + 'a agenda do celular.</p>';
      else html += '<p class="pequeno">Falta ligar o Telegram neste aparelho para receber os lembretes.</p><button type="button" class="botao botao--destaque botao--largo" data-acao="telegram-ativar">' + icone('aviao') + ' Ativar Telegram</button>';
      html += '</div>';
    }
    html += agendaHtml(true);
    html += instalarHtml();
    /* dados e sobre */
    html += '<div class="cartao"><div class="cartao__titulo"><span class="tile tile--neutro">' + icone('documento') + '</span><h2>Meus dados</h2></div><p class="pequeno">Baixe uma cópia de tudo o que o app guarda sobre você.</p><button type="button" class="botao botao--secundario botao--largo" data-acao="exportar">' + icone('baixar') + ' Exportar meus dados</button></div>';
    html += '<div class="cartao"><div class="cartao__titulo"><span class="tile tile--neutro">' + icone('estrela') + '</span><h2>Sobre</h2></div><p class="pequeno"><strong>' + h(c.nome_app || CONFIG.NOME_APP) + '</strong>' + (c.nome_clinica ? ' · ' + h(c.nome_clinica) : '') + '</p>' +
      (c.nome_medica ? '<p class="pequeno">' + h(c.nome_medica) + (c.crm_texto ? ' · ' + h(c.crm_texto) : '') + (c.area_atuacao ? ' · ' + h(c.area_atuacao) : '') + '</p>' : '') +
      '<p class="pequeno">Este app guarda o seu plano de medicação, exames pedidos, consultas e as dúvidas que você mandar. Ele não é prontuário, não dá orientação clínica e não acompanha você em tempo real. Em urgência, ligue 192 (SAMU) ou 188 (CVV). Você pode exportar ou pedir a exclusão dos seus dados a qualquer momento, por aqui.</p>' +
      (DEMO ? '<p class="mini suave">Modo demonstração: dados fictícios, nada é gravado.</p>' : '') + '</div>';
    html += '<div class="acoes acoes--coluna mt4"><button type="button" class="botao botao--secundario botao--largo" data-acao="sair">' + icone('saida') + ' Sair</button>' +
      '<button type="button" class="botao botao--perigo botao--largo" data-acao="encerrar">Encerrar acompanhamento</button></div>';
    return html + '</main>';
  }
  function emailPorSalvar() { var p = estado.paciente || {}; return p.canal_lembrete !== 'email' || (estado.prefEmail != null && estado.prefEmail !== (p.email || '')); }
  function ajudaEmail(falta) { return falta ? 'Ainda não salvo. Confira o endereço e toque em Salvar e-mail.' : 'Usado só para o resumo da manhã.'; }
  /* um pedido por vez, na ordem em que a pessoa tocou */
  function pedirPref(dados) {
    var sessao = ler(CHAVES.sessao);
    var mesma = function (d) { if (ler(CHAVES.sessao) !== sessao) throw {erro: 'sessao_expirada', msg: ''}; return d; };   /* saiu enquanto isto esperava */
    var pedido = (estado.prefFila || Promise.resolve()).then(mesma).then(function () { return api('preferencias', dados); }).then(mesma);
    estado.prefFila = pedido.catch(function () { /* o próximo da fila segue */ });
    return pedido.then(function (d) { receberPaciente(d); apagar(CHAVES.hoje); esquecerAbas(); return d; });
  }
  /* A tela muda na hora; se não der para salvar, volta ao que era e diz por quê. Devolve true se salvou. */
  function salvarPref(campo, valor, dados) {
    var vez = estado.pref[campo] = {valor: valor, salvando: true}, tinhaErro = !!estado.prefErro;
    estado.prefErro = null;
    if (campo === 'canal_lembrete' || campo === 'email' || tinhaErro) redesenharMais();
    return pedirPref(dados).then(function () {
      if (estado.pref[campo] === vez) delete estado.pref[campo];
      if (estado.prefErro && estado.prefErro.campo === campo) estado.prefErro = null;   /* a tentativa de antes falhou, esta valeu */
      if (campo === 'mostrar_nome_remedio') apagar(CHAVES.nomes);
      toast('Preferência salva', 'ok');
      if (!document.activeElement || document.activeElement.id !== 'pref-email') redesenharMais();   /* não atrapalha quem está digitando */
      return true;
    }, function (e) {
      if (estado.pref[campo] === vez) delete estado.pref[campo];
      if (!temSessao()) return false;
      estado.prefErro = {campo: campo, msg: 'Não foi salvo. ' + (e.msg || 'Tente de novo.')};
      if (estado.tela === 'mais') { redesenharMais(); trazer('.campo__erro'); } else toast('A preferência não foi salva. ' + (e.msg || 'Tente de novo.'), 'erro');
      return false;
    });
  }
  function receberPaciente(d) {
    estado.paciente = d.paciente; gravarJSON(CHAVES.paciente, d.paciente);
    estado.telegramLink = d.telegram ? d.telegram.link : null;
  }
  function emailValido(t) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t); }
  function mudarCanal(canal, confirmado) {
    var p = estado.paciente || {}, pendente = estado.pref.canal_lembrete;
    if (canal === (p.canal_lembrete || 'nenhum') && !(pendente && pendente.salvando)) {   /* voltou ao que já está salvo */
      delete estado.pref.canal_lembrete; estado.prefEmail = null; estado.prefErro = null; redesenharMais(); return;
    }
    if (telegramLigado() && !confirmado) {
      redesenharMais();   /* a escolha só muda na tela depois do sim */
      abrirModal('<h2 id="modal-titulo">Sair do Telegram?</h2><p class="pequeno">Este celular deixa de receber os lembretes.</p>' +
        '<div class="acoes"><button type="button" class="botao botao--secundario cresce" data-acao="modal-fechar" data-foco-inicial>Voltar</button><button type="button" class="botao cresce" data-acao="canal-confirmar" data-canal="' + h(canal) + '">Sair do Telegram</button></div>');
      return;
    }
    fecharModal();
    estado.agenda = null; estado.agendaFeita = '';
    if (canal === 'email' && !emailValido(p.email || '')) {   /* o canal só muda com o endereço salvo */
      estado.pref.canal_lembrete = {valor: 'email'}; estado.prefErro = null; redesenharMais(); trazer('.opcoes__campo'); return;
    }
    estado.prefEmail = null;
    salvarPref('canal_lembrete', canal, {canal_lembrete: canal}).then(function (salvou) { if (salvou && canal === 'agenda') conferirAgenda(); else if (salvou) trazer('.cartao--passo'); });
  }
  /* rola só o necessário para o próximo passo ficar à vista */
  function trazer(seletor) { var el = estado.tela === 'mais' && raiz.querySelector(seletor); if (el) el.scrollIntoView({block: 'nearest'}); }
  /* acabou de escolher a agenda: já há plano com horários para colocar nela? */
  function conferirAgenda() {
    api('agenda').then(function (d) { if (estado.tela === 'mais' && !estado.agenda && !estado.agendaFeita) { estado.agenda = d; redesenharMais(); trazer('.cartao--passo'); } }, function () { /* o cartão da agenda continua na tela */ });
  }
  function salvarEmail(form) {
    var email = String(form.email.value || '').trim(), canal = {valor: 'email', salvando: true};
    estado.prefEmail = email;
    if (!emailValido(email)) { estado.prefErro = {campo: 'email', msg: 'Informe um e-mail válido para receber o resumo.'}; redesenharMais(); focar(document.getElementById('pref-email')); return; }
    estado.pref.canal_lembrete = canal;
    salvarPref('email', email, {canal_lembrete: 'email', email: email}).then(function (salvou) {
      canal.salvando = false;
      if (salvou && estado.pref.canal_lembrete === canal) delete estado.pref.canal_lembrete;
      if (salvou && estado.prefEmail === email) estado.prefEmail = null;
      redesenharMais(); if (estado.tela === 'mais') focar(raiz.querySelector('[data-botao-enviar]'));
    });
  }
  function ativarTelegram(botao, trocar) {
    var dados = {canal_lembrete: 'telegram'};
    if (trocar) dados.trocar_telegram = true;
    botaoEnviando(botao, 'Preparando...');
    pedirPref(dados).then(function () {
      fecharModal();
      if (!estado.telegramLink && !telegramLigado()) toast('A clínica ainda não ligou o Telegram.', 'erro');
      redesenharMais(); if (estado.tela === 'mais') focar(raiz.querySelector('[data-telegram-link]'));
    }, function (e) { fecharModal(); redesenharMais(); if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível preparar o link.', 'erro'); });
  }
  function trocarTelegram() {
    abrirModal('<h2 id="modal-titulo">Trocar de Telegram?</h2><p class="pequeno">Este celular deixa de receber os lembretes. Depois, use o link novo no Telegram certo.</p>' +
      '<div class="acoes"><button type="button" class="botao botao--secundario cresce" data-acao="modal-fechar" data-foco-inicial>Voltar</button><button type="button" class="botao cresce" data-acao="telegram-trocar-sim">Trocar</button></div>');
  }
  /* voltou do Telegram: já ligou? */
  function conferirTelegram() {
    if (!estado.telegramLink || telegramLigado() || (estado.paciente || {}).canal_lembrete !== 'telegram') return;
    var link = estado.telegramLink;
    pedirPref({}).then(function () {
      if (!telegramLigado()) { estado.telegramLink = estado.telegramLink || link; return; }
      toast('Telegram ligado', 'ok');
      if (estado.tela === 'mais') redesenharMais(); else if (estado.tela === 'pronto') TELAS.pronto({manter: true});
    }).catch(function () { /* continua mostrando o link */ });
  }
  function exportarDados(botao) {
    botaoEnviando(botao, 'Preparando...');
    api('exportar').then(function (d) {
      baixar('meus-dados-acompanhamento-' + hojeISO() + '.json', JSON.stringify(d, null, 2), 'application/json;charset=utf-8');
      toast('Arquivo com os seus dados pronto.', 'ok');
      redesenharMais();
    }).catch(function (e) { redesenharMais(); if (e.erro !== 'sessao_expirada') toast(e.msg || 'Não foi possível exportar.', 'erro'); });
  }
  function sair(botao) {
    botaoEnviando(botao, 'Saindo...');
    api('sair').then(function () { apagarGuardado(true); mostrarTela('pin', {msg: 'Você saiu. Até a próxima.', tipo: 'ok'}); })
      .catch(function () { apagarGuardado(true); if (estado.tela !== 'pin') mostrarTela('pin'); });
  }
  function abrirEncerrar() {
    abrirModal('<h2 id="modal-titulo">Encerrar acompanhamento</h2><p class="pequeno">Seu acesso é encerrado agora e a clínica exclui os seus dados do app em até <strong>15 dias</strong>. Se quiser guardar uma cópia, exporte os seus dados antes.</p>' +
      '<form data-form="encerrar" novalidate><label class="campo"><span class="campo__rotulo">Motivo (opcional)</span><textarea class="campo__entrada" name="motivo" maxlength="300" style="min-height:80px" data-foco-inicial></textarea></label>' +
      '<label class="campo"><span class="campo__rotulo">Confirme com o seu PIN</span><input class="campo__entrada" type="password" name="pin" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" required></label>' +
      '<p class="campo__erro oculto" role="alert" data-erro-form></p><div class="acoes"><button type="button" class="botao botao--secundario" data-acao="modal-fechar">Voltar</button><button type="submit" class="botao botao--perigo" data-botao-enviar>Encerrar e excluir</button></div></form>');
  }
  function enviarEncerrar(form) {
    var pin = String(form.pin.value || '').trim(), erro = form.querySelector('[data-erro-form]');
    if (!/^\d{4,6}$/.test(pin)) { erro.textContent = 'Digite o seu PIN de 4 a 6 números.'; erro.classList.remove('oculto'); form.pin.focus(); return; }
    erro.classList.add('oculto');
    var botao = form.querySelector('[data-botao-enviar]'); botaoEnviando(botao);
    api('encerrar', {pin: pin, motivo: String(form.motivo.value || '').trim()}).then(function (d) {
      fecharModal(); apagarGuardado();
      mostrarTela('ativar', {reiniciar: true, aviso: 'Pedido registrado. Seus dados serão excluídos em até ' + ((d && d.prazo) || '15 dias') + '. Para voltar a usar o app, peça um novo convite à clínica.'});
    }).catch(function (e) {
      if (!modalAberto()) return;
      botao.disabled = false; botao.removeAttribute('aria-busy'); botao.textContent = 'Encerrar e excluir';
      erro.textContent = e.msg || 'Não foi possível encerrar.'; erro.classList.remove('oculto');
    });
  }

  /* ---------- despachador de ações (data-acao) ---------- */
  function acao(nome, botao) {
    switch (nome) {
      case 'aba': mostrarTela(botao.getAttribute('data-aba')); break;
      case 'ir': mostrarTela(botao.getAttribute('data-tela')); break;
      case 'voltar': voltarTela(botao.getAttribute('data-tela')); break;
      case 'recarregar': mostrarTela(estado.tela); break;
      case 'ir-pin': if (ler(CHAVES.token)) mostrarTela('pin'); else mostrarTela('pin', {msg: 'Este aparelho ainda não foi ativado. Use o código do convite.', tipo: 'erro'}); break;
      case 'ir-ativar': mostrarTela('ativar', {reiniciar: true}); break;
      case 'demo-ana': entrarDemo(true); break;
      case 'tecla': tecla(botao.getAttribute('data-tecla')); break;
      case 'pin-entrar': entrarComPin(); break;
      case 'pin-esqueci': estado.pin.ajuda = !estado.pin.ajuda; botao.setAttribute('aria-expanded', String(estado.pin.ajuda)); document.getElementById('ajuda-pin').hidden = !estado.pin.ajuda; break;
      case 'ativar-voltar': ativarVoltar(); break;
      case 'ativar-passo3': if (estado.ativacao.consent.termo) { limparTeclado(); irPasso(3); } break;
      case 'ativar-pin-ok': pinAtivacaoOk(); break;
      case 'instalar': if (estado.promptInstalar) { var ev = estado.promptInstalar; estado.promptInstalar = null; ev.prompt(); if (ev.userChoice) ev.userChoice.then(function () { redesenharMais(); }); } break;
      case 'instrucoes-iphone': estado.instrucoesIphone = !estado.instrucoesIphone; if (estado.tela === 'mais') redesenharMais(); else if (estado.tela === 'pronto') TELAS.pronto({manter: true}); break;
      case 'marcar': marcarDose(botao); break;
      case 'dose-alterar': estado.doseAberta = botao.getAttribute('data-dose-chave'); atualizarDoses(estado.doseAberta); break;
      case 'nomes-mostrar': gravar(CHAVES.nomes, String(Date.now() + SEGUNDOS_NOMES * 1000)); render(htmlPlano(), true, true); focar(raiz.querySelector('[data-acao="nomes-ocultar"]')); agendarOcultarNomes(); break;
      case 'nomes-ocultar': apagar(CHAVES.nomes); clearTimeout(estado.temporizadorNomes); render(htmlPlano(), true, true); focar(raiz.querySelector('[data-acao="nomes-mostrar"]')); break;
      case 'renovar': pedirRenovacao(); break;
      case 'renovar-confirmar': confirmarRenovacao(botao); break;
      case 'exame-form': estado.formExame = {id_exame: botao.getAttribute('data-exame'), status: botao.getAttribute('data-status')}; render(htmlExames(), true, true); focar(raiz.querySelector('form[data-form="exame"] input')); break;
      case 'exame-desfazer': desfazerExame(botao); break;
      case 'exame-cancelar': estado.formExame = null; render(htmlExames(), true, true); break;
      case 'consulta-responder': responderConsulta(botao); break;
      case 'telegram-ativar': ativarTelegram(botao); break;
      case 'telegram-trocar': trocarTelegram(); break;
      case 'telegram-trocar-sim': ativarTelegram(botao, true); break;
      case 'canal-confirmar': mudarCanal(botao.getAttribute('data-canal'), true); break;
      case 'agenda-ics': abrirAgenda(botao, 'ics'); break;
      case 'agenda-google': if (estado.agenda && estado.agenda.aberta) { estado.agenda.aberta = false; redesenharAgenda(); } else abrirAgenda(botao, 'google'); break;
      case 'agenda-feita': marcarAgendaFeita('google', botao); break;
      case 'exportar': exportarDados(botao); break;
      case 'sair': sair(botao); break;
      case 'encerrar': abrirEncerrar(); break;
      case 'modal-fechar': fecharModal(); break;
      case 'modal-fundo': break;
      default: break;
    }
  }
  function formulario(nome, form) {
    switch (nome) {
      case 'convite': enviarConvite(form); break;
      case 'ativar': enviarAtivacao(form); break;
      case 'duvida': enviarDuvida(form); break;
      case 'consulta': enviarConsulta(form); break;
      case 'exame': enviarExame(form); break;
      case 'preferencias': salvarEmail(form); break;
      case 'encerrar': enviarEncerrar(form); break;
      default: break;
    }
  }

  /* ---------- eventos ---------- */
  function ligarEventos() {
    document.body.addEventListener('click', function (ev) {
      var alvo = ev.target.closest ? ev.target.closest('[data-acao]') : null;
      if (ev.target.closest && ev.target.closest('.pular-conteudo')) { ev.preventDefault(); var t = document.getElementById('tela'); if (t) { focar(t); t.scrollIntoView(); } return; }
      if (!alvo || alvo.disabled) return;
      if (alvo.getAttribute('data-acao') === 'modal-fundo' && ev.target !== alvo) return;   /* clique dentro do modal */
      if (alvo.getAttribute('data-acao') === 'modal-fundo') { fecharModal(); return; }
      ev.preventDefault();
      acao(alvo.getAttribute('data-acao'), alvo);
    });
    document.body.addEventListener('submit', function (ev) {
      var form = ev.target.closest ? ev.target.closest('form[data-form]') : null;
      if (!form) return;
      ev.preventDefault();
      formulario(form.getAttribute('data-form'), form);
    });
    document.body.addEventListener('change', function (ev) {
      var alvo = ev.target;
      if (alvo.hasAttribute('data-consent') && estado.ativacao) {
        estado.ativacao.consent[alvo.getAttribute('data-consent')] = alvo.checked;
        var continuar = raiz.querySelector('[data-acao="ativar-passo3"]');
        if (continuar) continuar.disabled = !estado.ativacao.consent.termo;
      }
      if (alvo.name === 'categoria' && alvo.form) {
        var avisoRet = alvo.form.querySelector('[data-aviso-retorno]');
        if (avisoRet) avisoRet.classList.toggle('oculto', alvo.value !== 'renovacao');
      }
      if (alvo.name === 'canal') {
        var campo = alvo.form && alvo.form.querySelector('[data-campo-email]');
        if (campo) campo.classList.toggle('oculto', alvo.value !== 'email');
        if (estado.ativacao) estado.ativacao.canal = alvo.value;
      }
      if (alvo.form && alvo.form.getAttribute('data-form') === 'preferencias') {
        if (alvo.name === 'canal_lembrete') mudarCanal(alvo.value);
        else if (alvo.type === 'checkbox') { var dados = {}; dados[alvo.name] = alvo.checked ? 'sim' : 'nao'; salvarPref(alvo.name, alvo.checked, dados); }
      }
    });
    document.body.addEventListener('input', function (ev) {
      var alvo = ev.target;
      if (alvo.id === 'pref-email') { estado.prefEmail = alvo.value; raiz.querySelector('[data-ajuda-email]').textContent = ajudaEmail(emailPorSalvar()); }
      if (alvo.name === 'texto' && alvo.form) {
        var cont = alvo.form.querySelector('[data-contador]');
        if (cont) { var n = alvo.value.length; cont.textContent = n + ' de 600 caracteres'; cont.classList.toggle('contador--erro', n > 600 || (n > 0 && n < 5)); }
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (modalAberto()) { if (ev.key === 'Escape') fecharModal(); else if (ev.key === 'Tab') prenderFoco(ev); return; }
      var comTeclado = estado.tela === 'pin' || (estado.tela === 'ativar' && estado.ativacao && estado.ativacao.passo === 3);
      if (!comTeclado) return;
      var t = ev.target, emCampo = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
      if (emCampo) return;
      if (/^\d$/.test(ev.key)) { tecla(ev.key); ev.preventDefault(); }
      else if (ev.key === 'Backspace') { tecla('apagar'); ev.preventDefault(); }
      else if (ev.key === 'Enter' && !(t && t.tagName === 'BUTTON')) { confirmarPin(); ev.preventDefault(); }
    });
    window.addEventListener('popstate', aoVoltar);
    document.addEventListener('visibilitychange', function () { conferirTempo(true); });
    window.addEventListener('pageshow', function () { conferirTempo(true); });
    setInterval(function () { conferirTempo(false); }, 60000);
    window.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault(); estado.promptInstalar = ev;
      if (estado.tela === 'mais') redesenharMais(); else if (estado.tela === 'pronto') TELAS.pronto({manter: true});
    });
    window.addEventListener('appinstalled', function () { estado.promptInstalar = null; toast('App instalado na tela de início.', 'ok'); });
    window.addEventListener('online', function () { if (estado.offline && estado.tela === 'hoje' && !estado.marcando && !ocupada()) TELAS.hoje({silencio: true}); });
  }
  /* SO-NA-PAGINA-INICIO */
  function registrarServiceWorker() {
    if (NO_GOOGLE || !('serviceWorker' in navigator)) return;
    var local = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!local) return;
    navigator.serviceWorker.register('./sw.js').catch(function () { /* sem SW: o app funciona do mesmo jeito */ });
  }
  window.addEventListener('load', registrarServiceWorker);
  /* SO-NA-PAGINA-FIM */

  /* ---------- início ---------- */
  function iniciar(aviso) {
    if (sessaoVencida()) apagarGuardado(true);   /* sem internet também: abre no PIN, sem mostrar o que estava guardado */
    estado.paciente = lerJSON(CHAVES.paciente); estado.config = lerJSON(CHAVES.config);
    var token = ler(CHAVES.token);
    if (!token && DEMO && !aviso) token = entrarDemo();
    if (!token) mostrarTela('ativar', {reiniciar: true, raiz: true, aviso: aviso || ''});
    else if (!temSessao()) mostrarTela('pin', aviso ? {msg: aviso, tipo: 'erro'} : {});
    else mostrarTela('hoje');
  }
  /* fontes do site da médica: chegam depois da tela, para uma rede lenta nunca segurar a abertura */
  function pedirFontes() {
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Manrope:wght@400;600;700&display=swap';
    document.head.appendChild(l);
  }
  function arrancar() {
    raiz = document.getElementById('app');
    hist.pos = (entradaAtual() || {}).ma || 1;
    try { window.history.scrollRestoration = 'manual'; } catch (e) { /* nada */ }
    ligarEventos();
    iniciar();
    pedirFontes();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
