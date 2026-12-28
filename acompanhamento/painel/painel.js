/* ============================================================
   7. UTILITÁRIOS (texto, datas, ícones)
   ============================================================ */
'use strict';
var VERSAO_PAINEL = '0.2';
var MSG_INTERNO = 'Algo deu errado. Tente de novo em instantes.';

function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[&<>"']/g, function (c) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function semAcento(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function dois(n) { return (n < 10 ? '0' : '') + n; }
function partes(iso) { var p = String(iso || '').split('-'); return {a: +p[0], m: +p[1], d: +p[2]}; }
function hojeISO() { var d = new Date(); return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }


function somarDias(iso, n) {
  var p = partes(iso); var d = new Date(Date.UTC(p.a, p.m - 1, p.d + n));
  return d.getUTCFullYear() + '-' + dois(d.getUTCMonth() + 1) + '-' + dois(d.getUTCDate());
}

function diferencaDias(a, b) { var x = partes(a), y = partes(b); return Math.round((Date.UTC(y.a, y.m - 1, y.d) - Date.UTC(x.a, x.m - 1, x.d)) / 86400000); }
function agoraTexto() { var d = new Date(); return hojeISO() + ' ' + dois(d.getHours()) + ':' + dois(d.getMinutes()); }
function diaSemana(iso) { var p = partes(iso); return ['dom','seg','ter','qua','qui','sex','sab'][new Date(Date.UTC(p.a, p.m - 1, p.d)).getUTCDay()]; }
function dataBR(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; }
function dataHoraBR(dh) { if (!dh) return ''; var s = String(dh); return dataBR(s.slice(0, 10)) + (s.length > 10 ? ' às ' + s.slice(11, 16) : ''); }
function dataCurta(iso) { var p = partes(iso); return dois(p.d) + '/' + dois(p.m); }
function dataLonga(iso) {
  var p = partes(iso), dias = {dom:'domingo',seg:'segunda-feira',ter:'terça-feira',qua:'quarta-feira',qui:'quinta-feira',sex:'sexta-feira',sab:'sábado'};
  var meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  return dias[diaSemana(iso)] + ', ' + p.d + ' de ' + meses[p.m - 1] + ' de ' + p.a;
}
function dataValida(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') && !isNaN(Date.parse(iso)); }

function primeiroNome(nome) { return String(nome || '').trim().split(/\s+/)[0] || ''; }



var AVISO_PADRAO = 'Vale a receita entregue pela sua médica.';
function telefoneBR(t) { var d = String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return /^\d{10,11}$/.test(d) ? '(' + d.slice(0, 2) + ') ' + d.slice(2, -4) + '-' + d.slice(-4) : String(t || ''); }
function ehSim(v) { return v === true || v === 'sim'; }
/* O servidor manda os horários em lista; a tela edita em texto. Aceita "8:00, 20:00" e devolve "08:00;20:00". */
function horariosTexto(h) {
  return (Array.isArray(h) ? h : String(h || '').split(/[;,\s]+/)).map(function (s) { s = String(s).trim(); return /^\d:\d\d$/.test(s) ? '0' + s : s; }).filter(Boolean).join(';');
}
function horariosLegiveis(h) { return horariosTexto(h).split(';').join(' e '); }
var NOMES_DIAS = {seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb', dom: 'Dom'};
var DIAS_ESCOLHA = [['todos', 'Todos os dias'], ['seg;ter;qua;qui;sex', 'Segunda a sexta'], ['sab;dom', 'Fim de semana']];
/* O servidor pode devolver os dias em outra ordem ("dom;sab"); aqui a semana sempre começa na segunda. */
function ordemDias(d) {
  if (!d || d === 'todos') return 'todos';
  var l = String(d).split(/[;,\s]+/); return Object.keys(NOMES_DIAS).filter(function (x) { return l.indexOf(x) >= 0; }).join(';') || 'todos';
}
function diasLegiveis(d) {
  d = ordemDias(d);
  for (var i = 0; i < DIAS_ESCOLHA.length; i++) if (DIAS_ESCOLHA[i][0] === d) return DIAS_ESCOLHA[i][1];
  return String(d).split(';').map(function (x) { return NOMES_DIAS[x] || x; }).join(', ');
}
function pluralizar(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

/* Ícones desenhados à mão (traço 1.75, cor herdada). Sem biblioteca. */
var ICONES = {
  casa: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  pilula: '<g transform="rotate(-45 12 12)"><rect x="2.5" y="7.5" width="19" height="9" rx="4.5"/><path d="M12 7.5v9"/></g>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  chat: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4z"/>',
  documento: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  voltar: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  saida: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l5 4-5 4M9 12h11"/>',
  relogio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  estrela: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z"/>',
  copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
  telefone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  megafone: '<path d="M4 10v4h3l7 4V6l-7 4z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
  pessoas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4.5-6.2"/>',
  baixar: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  lixeira: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  chave: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3M13.5 9.5l2 2"/>',
  mapa: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'
};
function icone(nome, tam) {
  var t = tam || 20;
  return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONES[nome] || ICONES.estrela) + '</svg>';
}

/* ============================================================
   8. SESSÃO, CHAMADA AO SERVIDOR (chamar), TOASTS, MODAL
   ============================================================ */
var estado = {sessao: null, usuario: null, dono: '', tela: 'inicio', params: {}, historico: [], busca: '', cacheModelos: null, cacheJanela: '', respostas: {}};
/* Demonstração (fora do Apps Script): tudo o que é dela fica em trechos marcados, que a instalação tira. Sem eles, DEMO é null. */
var DEMO = null;

/* MEMÓRIA DAS TELAS (14.24): menos espera ao voltar a uma tela que a pessoa acabou de ver.
   Guarda o último desenho de cada tela, só na memória desta página: nunca vai para o sessionStorage nem para o localStorage.
   Ao voltar a uma tela vista há menos de MINUTOS_MEMORIA, o desenho guardado aparece na hora, e a tela busca os dados de novo
   e se redesenha (o aria-busy só desliga quando o dado novo chega). Some inteira ao sair, quando a sessão termina, quando entra
   alguém ou o perfil muda (gravarSessao) e quando começa e quando termina qualquer chamada que não esteja em CHAMADAS_DE_LEITURA.
   Ficam de fora o plano (tem edição e assinatura) e Dúvidas com resposta começada ou aberta em uma dúvida escolhida no Início. */
var MINUTOS_MEMORIA = 5, TELAS_NA_MEMORIA = 10, SEGUNDOS_LISTA_NOVA = 60;
var memoria = {telas: {}, epoca: 0, pacientes: null, pacientesEm: 0};
/* Chamada nova nasce como escrita, igual às ações: para não limpar a memória, tem de entrar aqui (e ser leitura no servidor). */
var CHAMADAS_DE_LEITURA = ['painelResumo', 'painelPacientes', 'painelPacienteCartao', 'painelPlanoHistorico', 'painelModelosPlano', 'painelConfig', 'painelDuvidas', 'painelConsultas',
  'painelDicas', 'painelFaq', 'painelComunicados', 'painelPacienteExportar'];
function esquecerTelas() { memoria.telas = {}; memoria.pacientes = null; memoria.pacientesEm = 0; memoria.epoca++; }
function chaveDaTela(tela, params) {
  params = params || {};
  if (tela === 'plano' || (tela === 'duvidas' && (params.foco || respostaComecada()))) return '';
  if (tela === 'paciente') return 'paciente:' + (params.id || '');
  if (tela === 'pacientes') return 'pacientes';
  if (tela === 'duvidas') return 'duvidas:' + (params.filtro || 'abertas');
  if (tela === 'dicas') return 'dicas:' + (params.aba || 'dicas');
  return TITULOS[tela] ? tela : '';
}
function recente(quando) { return Math.abs(Date.now() - quando) < MINUTOS_MEMORIA * 60000; }
/* De Pacientes fica a lista, não o desenho: o desenho depende do que está escrito na busca. */
function telaLembrada(chave) {
  if (chave === 'pacientes') return memoria.pacientes && recente(memoria.pacientesEm) ? htmlPacientes() : '';
  var m = chave ? memoria.telas[chave] : null;
  return m && recente(m.quando) ? m.html : '';
}
function lembrarTela(chave, html) {
  if (!chave || chave === 'pacientes' || !html) return;
  delete memoria.telas[chave]; memoria.telas[chave] = {html: html, quando: Date.now()};
  var chaves = Object.keys(memoria.telas);
  while (chaves.length > TELAS_NA_MEMORIA) delete memoria.telas[chaves.shift()];
}

function carregarSessao() {
  try {
    estado.sessao = sessionStorage.getItem('mp_sessao') || null;
    var u = sessionStorage.getItem('mp_usuario');
    estado.usuario = u ? JSON.parse(u) : null;
  } catch (e) { estado.sessao = null; estado.usuario = null; }
  estado.dono = estado.usuario ? String(estado.usuario.id_usuario || '') : '';
}
/* O que a pessoa deixou pela metade (resposta começada, plano em edição, busca, caminho de volta). */
function limparTrabalho() { estado.historico = []; estado.plano = null; estado.busca = ''; estado.respostas = {}; }
/* A sessão pode cair sem passar pelo Sair (venceu, ou foi encerrada em outro lugar). Quem entra de novo com o mesmo acesso
   continua de onde parou; se entrar outra pessoa, o trabalho da anterior não passa para ela. */
function gravarSessao(sessao, usuario) {
  var dono = usuario ? String(usuario.id_usuario || '') : '';
  if (dono !== estado.dono) limparTrabalho();
  esquecerTelas();   /* outra pessoa, ou a mesma com outro perfil: o desenho guardado pode ter o que o perfil novo não vê */
  estado.dono = dono;
  estado.sessao = sessao; estado.usuario = usuario;
  try { sessionStorage.setItem('mp_sessao', sessao); sessionStorage.setItem('mp_usuario', JSON.stringify(usuario)); } catch (e) {}
}
/* Fim da sessão: some a memória das telas e também o desenho da última tela, que ficava escondido atrás da entrada. */
function limparSessao() {
  estado.sessao = null; estado.usuario = null; estado.cacheDicas = null; estado.cacheFaq = null;
  esquecerTelas(); document.getElementById('conteudo').textContent = '';
  try { sessionStorage.removeItem('mp_sessao'); sessionStorage.removeItem('mp_usuario'); } catch (e) {}
}
/* Perfis do painel, como no servidor (Config.gs): só quem está em PERFIS_QUE_ALTERAM grava, e só quem está em PERFIS_QUE_PUBLICAM
   publica plano, encerra, reabre e exclui. Perfil que a tela não conhece só lê. Quem protege os dados é o servidor. */
var ROTULO_PERFIL = {medica: 'Médica', secretaria: 'Secretaria', admin: 'Administração', proprietaria: 'Proprietária · somente leitura'};
var PERFIS_QUE_ALTERAM = ['medica', 'secretaria', 'admin'], PERFIS_QUE_PUBLICAM = ['medica', 'admin'];
var MSG_SOMENTE_LEITURA = 'Seu acesso é somente leitura.';
function perfilAtual() { return estado.usuario ? String(estado.usuario.perfil || '') : ''; }
function rotuloPerfil(perfil) { return ROTULO_PERFIL[perfil] || 'Somente leitura'; }
function perfilPublica() { return PERFIS_QUE_PUBLICAM.indexOf(perfilAtual()) >= 0; }
function somenteLeitura() { return !!estado.usuario && PERFIS_QUE_ALTERAM.indexOf(perfilAtual()) < 0; }

/* SOMENTE LEITURA, em um lugar só e negando por padrão (como o servidor).
   Para quem não altera, só valem as ações (data-acao) e os formulários (data-form) destas duas listas. Todo o resto é escrita:
   some da tela (pintar tira o botão e o formulário do HTML) e, se um clique chegar mesmo assim, não roda (despachar).
   Ação nova nasce como escrita: para a proprietária poder usar, tem de entrar em ACOES_LEITURA. */
var ACOES_LEITURA = ['navegar', 'voltar', 'irFila', 'recarregar', 'menuUsuario', 'menuMais', 'trocarSenha', 'sair', 'fecharModal', 'continuarNaJanela', 'descartarModal',
  'abrirPaciente', 'verPlano', 'exportar', 'copiar', 'filtroDuvidas', 'abaDicas'];
var FORMULARIOS_LEITURA = ['salvarSenha'];
function acaoLiberada(nome) { return !somenteLeitura() || ACOES_LEITURA.indexOf(nome) >= 0; }
function formularioLiberado(nome) { return !somenteLeitura() || FORMULARIOS_LEITURA.indexOf(nome) >= 0; }
/* Tira do HTML os formulários e os botões de escrita. As caixas que só tinham botões saem junto, para não sobrar buraco. */
function semEscrita(html) {
  var antes;
  html = String(html)
    .replace(/<form\b[^>]*\sdata-form="([^"]*)"[^>]*>[\s\S]*?<\/form>/g, function (tudo, nome) { return FORMULARIOS_LEITURA.indexOf(nome) >= 0 ? tudo : ''; })
    .replace(/<(button|a)\b[^>]*\sdata-acao="([^"]*)"[^>]*>[\s\S]*?<\/\1>/g, function (tudo, marca, nome) { return ACOES_LEITURA.indexOf(nome) >= 0 ? tudo : ''; });
  do { antes = html; html = html.replace(/<(div|span)\b[^>]*\sclass="(?:[^"]*\s)?(?:linha|acoes|pilha)(?:\s[^"]*)?"[^>]*>\s*<\/\1>/g, ''); } while (html !== antes);
  return html;
}
function filtrado(html) { return somenteLeitura() ? semEscrita(html) : html; }
/* Todo HTML de tela e de janela entra na página por aqui. */
function pintar(el, html) { el.innerHTML = filtrado(html); }

/* chamar(nome, ...args) → Promise com `dados`. Em modo real usa google.script.run com a sessão como
   1º argumento (exceto painelEntrar, cuja assinatura do contrato é (login, senha)). Na demonstração responde DEMO.chamar. */
function chamar(nome) {
  var args = Array.prototype.slice.call(arguments, 1), sessaoDoPedido = estado.sessao;
  var lista = (nome === 'painelEntrar') ? args : [sessaoDoPedido].concat(args);
  var gravacao = CHAMADAS_DE_LEITURA.indexOf(nome) < 0 ? {area: areaTela(), fim: null} : null;
  if (gravacao) { gravacoes.push(gravacao); esquecerTelas(); }
  var promessa = new Promise(function (resolver, rejeitar) {
    function tratar(r) {
      /* terminou uma chamada que grava (ou que a tela não conhece como leitura): o que estava guardado das telas pode ter ficado velho */
      if (gravacao) { gravacoes = gravacoes.filter(function (g) { return g !== gravacao; }); esquecerTelas(); }
      /* resposta atrasada de uma sessão que já saiu: não desenha, não troca o perfil e não derruba quem entrou depois */
      if (nome !== 'painelEntrar' && estado.sessao !== sessaoDoPedido) { rejeitar({ok: false, erro: 'sessao_anterior', msg: ''}); return; }
      if (r && r.ok) { resolver(r.dados); return; }
      var erro = (r && r.erro) ? r : {ok: false, erro: 'interno', msg: MSG_INTERNO};
      if (erro.erro === 'nao_autenticado' || erro.erro === 'sessao_expirada') {
        limparSessao(); fecharModal(); mostrarEntrar('Sua sessão terminou. Entre de novo.');
      }
      if (erro.erro === 'somente_leitura' && estado.usuario && !somenteLeitura()) acertarPerfil();
      rejeitar(erro);
    }
    if (DEMO) { DEMO.chamar(nome, lista, tratar); return; }
    try {
      var runner = google.script.run
        .withSuccessHandler(tratar)
        .withFailureHandler(function (e) { tratar({ok: false, erro: 'interno', msg: (e && e.message) ? e.message : MSG_INTERNO}); });
      if (typeof runner[nome] !== 'function') { tratar({ok: false, erro: 'interno', msg: 'Esta parte do app não está disponível. Avise a Tutela Tech.'}); return; }
      runner[nome].apply(runner, lista);
    } catch (e) { tratar({ok: false, erro: 'interno', msg: MSG_INTERNO}); }
  });
  /* a espera termina depois que quem pediu a gravação já tratou a resposta (aviso, releitura da tela) */
  if (gravacao) gravacao.fim = promessa.catch(function () {}).then(function () { return new Promise(function (r) { setTimeout(r, 0); }); });
  return promessa;
}
/* Gravações sem resposta ainda, cada uma com a área da tela em que a pessoa estava ao pedir. */
var gravacoes = [];
/* Leitura que vira desenho. No desenho guardado dá para gravar antes de a leitura chegar: redesenhar nessa hora traria o botão
   de volta, com o estado antigo, e a pessoa gravaria outra vez. Então a tela espera a gravação feita nela terminar e lê de novo. */
function lerParaTela(cont, pedir) {
  return pedir().then(function (dados) {
    var g = areaTela() === cont ? gravacoes.filter(function (x) { return x.area === cont; })[0] : null;
    if (!g) return dados;
    return g.fim.then(function () { return areaTela() === cont ? lerParaTela(cont, pedir) : dados; });
  });
}

/* O servidor recusou uma escrita que a tela ainda oferecia: o perfil mudou na planilha depois da entrada. A tela busca o perfil
   que vale, fecha a janela aberta e redesenha a casca e a tela atual, já sem os controles de alterar. */
var acertandoPerfil = false;
function acertarPerfil() {
  if (acertandoPerfil) return;
  acertandoPerfil = true;
  chamar('painelResumo').then(function (d) {
    if (!d || !d.usuario || !estado.usuario || d.usuario.perfil === estado.usuario.perfil) return;
    gravarSessao(estado.sessao, d.usuario); fecharModal(); mostrarApp(); renderizar();
  }).catch(function () {}).then(function () { acertandoPerfil = false; });
}

function toast(msg, tipo) {
  var caixa = document.getElementById('toasts');
  var el = document.createElement('div');
  el.className = 'toast' + (tipo ? ' toast-' + tipo : '');
  el.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
  el.textContent = msg;
  caixa.appendChild(el);
  setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 320); }, 4200);
}
function mostrarErro(e) {
  if (!e) return;
  if (e.erro === 'nao_autenticado' || e.erro === 'sessao_expirada' || e.erro === 'sessao_anterior') return;
  toast(e.msg || MSG_INTERNO, 'erro');
}
/* Botão em estado "carregando": spinner + "Enviando..." e desabilitado; restaura depois. */
function botaoCarregando(btn, ligado, texto) {
  if (!btn) return;
  if (ligado) {
    btn.dataset.rotulo = btn.innerHTML; btn.classList.add('carregando'); btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + esc(texto || 'Enviando...');
  } else {
    btn.classList.remove('carregando'); btn.disabled = false;
    if (btn.dataset.rotulo) { btn.innerHTML = btn.dataset.rotulo; delete btn.dataset.rotulo; }
  }
}

/* Modal: Esc fecha, foco preso, devolve o foco a quem abriu (ou ao botão equivalente, se a tela foi redesenhada).
   Quem fecha é a pessoa (fundo, Esc, X, Cancelar): tentarFecharModal pergunta antes se algum campo mudou. Quem fecha é o código: fecharModal. */
var modalAbridor = null, modalCampos = '', modalFoco = null, toqueNoFundo = false;
function descreverFoco(el) {
  if (!el || !el.getAttribute || !el.closest || el.closest('#modal')) return null;
  if (el.id) return {el: el, seletor: '#' + el.id};
  if (!el.dataset || !el.dataset.acao) return null;
  var s = '[data-acao="' + el.dataset.acao + '"]';
  ['id', 'status', 'tipo', 'tela', 'i'].forEach(function (k) { if (el.dataset[k] !== undefined) s += '[data-' + k + '="' + String(el.dataset[k]).replace(/["\\]/g, '') + '"]'; });
  return {el: el, seletor: s};
}
function devolverFoco(d) {
  var alvo = d && d.el.isConnected && !d.el.disabled && d.el.offsetParent !== null ? d.el : null;
  if (!alvo && d) alvo = Array.prototype.filter.call(document.querySelectorAll(d.seletor), function (x) { return !x.disabled && x.offsetParent !== null; })[0];
  if (!alvo && document.getElementById('app').classList.contains('visivel')) alvo = document.getElementById('tela-titulo');
  if (alvo) alvo.focus({preventScroll: alvo.id === 'tela-titulo'});
}
function abrirModal(titulo, html, opcoes) {
  var fundo = document.getElementById('modal-fundo'), modal = document.getElementById('modal');
  if (!modalAberto()) modalAbridor = descreverFoco(document.activeElement) || modalAbridor;
  document.getElementById('modal-titulo').textContent = titulo;
  var corpo = filtrado(html); /* janela que era só de escrita fica vazia: diz o motivo em vez de abrir em branco */
  if (somenteLeitura() && !corpo.replace(/<[^>]*>/g, '').trim()) corpo = '<div class="aviso aviso-neutro">' + esc(MSG_SOMENTE_LEITURA) + '</div><div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Fechar</button></div>';
  pintar(document.getElementById('modal-corpo'), corpo); mostrarPergunta(false); modalCampos = camposDoModal();
  modal.className = 'modal' + (opcoes && opcoes.grande ? ' modal-g' : '');
  fundo.classList.add('aberto'); modal.scrollTop = 0;
  document.getElementById('app').inert = true; document.body.classList.add('sem-rolagem');
  var foco = modal.querySelector('[autofocus]') || modal.querySelector('#modal-corpo input:not([hidden]), #modal-corpo select, #modal-corpo textarea, #modal-corpo button, #modal-corpo a[href]');
  setTimeout(function () { if (foco && foco.isConnected) { foco.focus({preventScroll: true}); modal.scrollTop = 0; } }, 30);
}
function camposDoModal() {
  return Array.prototype.map.call(document.querySelectorAll('#modal-corpo input, #modal-corpo select, #modal-corpo textarea'), function (el) { return el.type === 'checkbox' ? el.checked : el.value; }).join('\n');
}
function mostrarPergunta(sim) { document.getElementById('modal-pergunta').classList.toggle('oculto', !sim); document.getElementById('modal-corpo').classList.toggle('oculto', sim); }
function tentarFecharModal() {
  if (!document.getElementById('modal-pergunta').classList.contains('oculto')) { continuarNaJanela(); return; }
  if (!modalAberto() || camposDoModal() === modalCampos) { fecharModal(); return; }
  var corpo = document.getElementById('modal-corpo'); modalFoco = corpo.contains(document.activeElement) ? document.activeElement : corpo.querySelector('input:not([hidden]), select, textarea');
  mostrarPergunta(true); document.querySelector('#modal-pergunta .btn').focus();
}
function continuarNaJanela() { mostrarPergunta(false); if (modalFoco && modalFoco.isConnected) modalFoco.focus(); }
function fecharModal() {
  var fundo = document.getElementById('modal-fundo');
  if (!fundo.classList.contains('aberto')) return;
  fundo.classList.remove('aberto');
  document.getElementById('modal-corpo').innerHTML = '';
  document.getElementById('app').inert = false; document.body.classList.remove('sem-rolagem');
  devolverFoco(modalAbridor);
}
/* Mensagem de erro junto do campo, ligada a ele para o leitor de tela. */
function erroCampo(id, msg) {
  var el = document.getElementById(id); if (!el) { toast(msg, 'erro'); return; }
  limparErroCampo(el);
  var p = document.createElement('span'); p.className = 'erro-campo'; p.id = id + '-erro'; p.setAttribute('role', 'alert'); p.textContent = msg;
  el.closest('.campo').appendChild(p); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id); el.focus();
}
function limparErroCampo(el) {
  if (!el || !el.id || el.getAttribute('aria-invalid') !== 'true') return;
  var p = document.getElementById(el.id + '-erro'); if (p) p.remove();
  el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby');
}
function modalAberto() { return document.getElementById('modal-fundo').classList.contains('aberto'); }
function focaveis(raiz) {
  return Array.prototype.filter.call(raiz.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'), function (el) {
    return !el.disabled && el.offsetParent !== null;
  });
}
document.addEventListener('keydown', function (e) {
  if (!modalAberto()) return;
  if (e.key === 'Escape') { e.preventDefault(); tentarFecharModal(); return; }
  if (e.key === 'Tab') {
    var lista = focaveis(document.getElementById('modal'));
    if (!lista.length) return;
    var primeiro = lista[0], ultimo = lista[lista.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
  }
});
/* O fundo só fecha se o toque começou e terminou nele: selecionar um texto e soltar fora da janela não conta. */
document.getElementById('modal-fundo').addEventListener('mousedown', function (e) { toqueNoFundo = e.target === this; });
document.getElementById('modal-fundo').addEventListener('mouseup', function (e) { if (e.target !== this) toqueNoFundo = false; });
document.getElementById('modal-fundo').addEventListener('click', function (e) { if (e.target === this && toqueNoFundo) tentarFecharModal(); toqueNoFundo = false; });

function confirmar(titulo, texto, rotulo, perigo) {
  return new Promise(function (resolver) {
    abrirModal(titulo, '<p>' + esc(texto) + '</p><div class="modal-rodape">' +
      '<button class="btn btn-secundario" type="button" data-acao="fecharModal">Agora não</button>' +
      '<button class="btn ' + (perigo ? 'btn-perigo' : '') + '" type="button" id="confirmar-ok">' + esc(rotulo || 'Confirmar') + '</button></div>');
    document.getElementById('confirmar-ok').addEventListener('click', function () { fecharModal(); resolver(true); });
    var fundo = document.getElementById('modal-fundo');
    var obs = new MutationObserver(function () { if (!fundo.classList.contains('aberto')) { obs.disconnect(); resolver(false); } });
    obs.observe(fundo, {attributes: true, attributeFilter: ['class']});
  });
}
function copiarTexto(texto) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(texto).then(function () { toast('Copiado.', 'ok'); }, function () { copiarAntigo(texto); });
  }
  copiarAntigo(texto); return Promise.resolve();
}
function copiarAntigo(texto) {
  var ta = document.createElement('textarea'); ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Copiado.', 'ok'); } catch (e) { toast('Não foi possível copiar. Selecione o texto e copie.', 'atencao'); }
  ta.remove();
}
function baixarJson(nome, obj) {
  var blob = new Blob([JSON.stringify(obj, null, 2)], {type: 'application/json'});
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.target = '_self';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function valorCampo(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
function marcado(id) { var el = document.getElementById(id); return !!(el && el.checked); }
function dadosFormulario(form) {
  var o = {};
  Array.prototype.forEach.call(form.querySelectorAll('[name]'), function (el) {
    if (el.type === 'checkbox') o[el.name] = el.checked ? 'sim' : 'nao';
    else o[el.name] = String(el.value || '').trim();
  });
  return o;
}


/* ============================================================
   10. NAVEGAÇÃO E CASCA DO PAINEL
   ============================================================ */
var TELAS = [
  {id: 'inicio', titulo: 'Início', icone: 'casa', inferior: true},
  {id: 'pacientes', titulo: 'Pacientes', icone: 'pessoas', inferior: true},
  {id: 'duvidas', titulo: 'Dúvidas', icone: 'chat', inferior: true},
  {id: 'consultas', titulo: 'Consultas', icone: 'calendario', inferior: true},
  {id: 'dicas', titulo: 'Dicas e perguntas', icone: 'estrela'},
  {id: 'comunicados', titulo: 'Comunicados', icone: 'megafone'},
  {id: 'config', titulo: 'Configurações', icone: 'engrenagem'}
];
var TITULOS = {inicio: 'Início', pacientes: 'Pacientes', paciente: 'Cartão do paciente', plano: 'Plano de acompanhamento', duvidas: 'Dúvidas', consultas: 'Consultas', dicas: 'Dicas e perguntas', comunicados: 'Comunicados', config: 'Configurações'};
var ROTULO_STATUS = {convidado: 'Convidado', ativo: 'Ativo', pausado: 'Pausado', bloqueado: 'Bloqueado', encerrado: 'Encerrado', pedido: 'Pedido', confirmada: 'Confirmada', presenca_confirmada: 'Presença confirmada', remarcar: 'Remarcar', realizada: 'Realizada', cancelada: 'Cancelada', agendado: 'Agendado', feito: 'Feito', cancelado: 'Cancelado', aberta: 'Aberta', respondida: 'Respondida', fechada: 'Fechada', rascunho: 'Rascunho', publicado: 'Publicado', substituido: 'Substituído', retirado: 'Fora do ar', nenhum: 'Sem plano', aberto: 'Aberto', usado: 'Usado', expirado: 'Vencido'};
var CLASSE_STATUS = {aberto: 'chip-dourado', usado: 'chip-ok', ativo: 'chip-ok', confirmada: 'chip-ok', presenca_confirmada: 'chip-ok', publicado: 'chip-ok', feito: 'chip-ok', respondida: 'chip-ok', realizada: 'chip-primaria', convidado: 'chip-dourado', pedido: 'chip-atencao', remarcar: 'chip-atencao', rascunho: 'chip-atencao', aberta: 'chip-atencao', agendado: 'chip-primaria', pausado: 'chip', bloqueado: 'chip-erro', encerrado: 'chip', cancelada: 'chip', cancelado: 'chip', substituido: 'chip', retirado: 'chip', nenhum: 'chip', fechada: 'chip'};
var ROTULO_CANAL = {telegram: 'Telegram', email: 'E-mail', agenda: 'Agenda do celular', nenhum: 'Sem lembretes', '': 'Não escolhido'};
var ROTULO_CATEGORIA = {agenda: 'Agenda', documentos: 'Documentos', renovacao: 'Renovação de receita', outros: 'Outros'};
var TIPOS_FILA = {
  duvida: {titulo: 'Dúvidas para responder', icone: 'chat', tile: 'tile-dourado'},
  pedido_horario: {titulo: 'Pedidos de horário', icone: 'calendario', tile: ''},
  renovacao: {titulo: 'Pedidos de renovação de receita', icone: 'documento', tile: 'tile-dourado'},
  receita_vencendo: {titulo: 'Receitas vencendo', icone: 'pilula', tile: 'tile-dourado'},
  exame_vencido: {titulo: 'Exames: prazo passou', icone: 'relogio', tile: 'tile-erro'},
  consulta_nao_confirmada: {titulo: 'Consultas sem confirmação de presença', icone: 'sino', tile: ''},
  lembrete_falhou: {titulo: 'Lembretes que não saíram hoje', icone: 'sino', tile: 'tile-erro'},
  sem_canal: {titulo: 'Pacientes sem canal de lembrete', icone: 'usuario', tile: 'tile-neutro'},
  rascunho_pendente: {titulo: 'Rascunhos de plano aguardando publicação', icone: 'pilula', tile: 'tile-dourado'}
};
function chip(status, texto) { return '<span class="chip ' + (CLASSE_STATUS[status] || '') + '">' + esc(texto || ROTULO_STATUS[status] || status) + '</span>'; }

function mostrarEntrar(aviso) {
  document.getElementById('app').classList.remove('visivel');
  document.getElementById('tela-entrar').classList.remove('oculto');
  var e = document.getElementById('entrar-erro');
  if (aviso) { e.textContent = aviso; e.classList.remove('oculto'); } else e.classList.add('oculto');
  document.getElementById('entrar-demo').textContent = DEMO ? DEMO.entrar : '';
  setTimeout(function () { document.getElementById('entrar-login').focus(); }, 50);
}
function mostrarApp() {
  document.getElementById('tela-entrar').classList.add('oculto');
  document.getElementById('app').classList.add('visivel');
  var u = estado.usuario || {}, perfil = rotuloPerfil(u.perfil);
  document.getElementById('lateral-nome').textContent = u.nome || '';
  document.getElementById('lateral-perfil').textContent = perfil + (DEMO ? DEMO.perfil : '');
  document.getElementById('lateral-avatar').textContent = inicialNome(u.nome);
  document.getElementById('selo-leitura').classList.toggle('oculto', !somenteLeitura());
  document.getElementById('chip-usuario-movel').innerHTML = icone('usuario', 18) + '<span>' + esc(apelido(u.nome)) + '</span>';
  montarNav();
}
/* "Dra. Maria Exemplo" → "Dra. Maria"; "Secretária (demo)" → "Secretária"; "Tutela Tech" → "Tutela" */
function apelido(nome) { var p = String(nome || '').replace(/\(.*?\)/g, '').trim().split(/\s+/); return /^dra?\.?$/i.test(p[0]) && p[1] ? p[0] + ' ' + p[1] : (p[0] || ''); }
function inicialNome(nome) { var p = apelido(nome).split(' '); return (p[p.length - 1] || '?').charAt(0).toUpperCase(); }
function montarNav() {
  var lateral = '', inferior = '';
  TELAS.forEach(function (t) {
    var ativo = (estado.tela === t.id || (t.id === 'pacientes' && (estado.tela === 'paciente' || estado.tela === 'plano'))) ? ' ativo' : '';
    lateral += '<button class="nav-item' + ativo + '" type="button" data-acao="navegar" data-tela="' + t.id + '"' + (ativo ? ' aria-current="page"' : '') + '>' + icone(t.icone) + '<span>' + esc(t.titulo) + '</span></button>';
    if (t.inferior) inferior += '<button class="nav-item' + ativo + '" type="button" data-acao="navegar" data-tela="' + t.id + '">' + icone(t.icone) + '<span>' + esc(t.titulo) + '</span></button>';
  });
  var maisAtivo = ['dicas', 'comunicados', 'config'].indexOf(estado.tela) >= 0 ? ' ativo' : '';
  inferior += '<button class="nav-item' + maisAtivo + '" type="button" data-acao="menuMais">' + icone('lista') + '<span>Mais</span></button>';
  document.getElementById('nav-lateral').innerHTML = lateral;
  document.getElementById('nav-inferior').innerHTML = inferior;
}
function irPara(tela, params, voltando) {
  if (!voltando && estado.tela) estado.historico.push({tela: estado.tela, params: estado.params});
  if (estado.historico.length > 20) estado.historico.shift();
  estado.tela = tela; estado.params = params || {};
  modalAbridor = null; fecharModal(); montarNav(); renderizar();
  window.scrollTo(0, 0);
  document.getElementById('tela-titulo').focus({preventScroll: true});
}
/* Antes de sair da tela com texto digitado e não salvo, pergunta. Item em branco não conta como mudança. */
function retratoPlano() {
  var d = planoParaEnvio(); d.itens = d.itens.filter(function (i) { return i.medicamento || i.instrucao || i.observacao; });
  return JSON.stringify(d);
}
function planoMudou() { return !somenteLeitura() && estado.tela === 'plano' && !!estado.plano && retratoPlano() !== estado.plano.retrato; }
function respostaComecada() { return !somenteLeitura() && Object.keys(estado.respostas).some(function (id) { return !!String(estado.respostas[id] || '').trim(); }); }
function podeSair(seguir, doPainel) {
  if (planoMudou()) confirmar('Sair sem salvar?', 'Você mudou este plano e ainda não salvou o rascunho. Se sair agora, as mudanças se perdem.', 'Sair sem salvar', true).then(function (sim) { if (sim) { estado.plano = null; seguir(); } });
  else if (respostaComecada() && doPainel) confirmar('Resposta não enviada', 'Você começou a responder uma dúvida e ainda não enviou. Se sair do painel agora, o texto se perde.', 'Sair sem enviar', true).then(function (sim) { if (sim) seguir(); });
  else if (respostaComecada() && estado.tela === 'duvidas') confirmar('Resposta não enviada', 'Você começou a responder uma dúvida e ainda não enviou. O texto fica guardado em Dúvidas enquanto o painel estiver aberto.', 'Sair desta tela').then(function (sim) { if (sim) seguir(); });
  else seguir();
}
window.addEventListener('beforeunload', function (e) {
  if (planoMudou() || respostaComecada() || (modalAberto() && camposDoModal() !== modalCampos)) { e.preventDefault(); e.returnValue = ''; }
});
function voltar() { var h = estado.historico.pop(); if (h) irPara(h.tela, h.params, true); else irPara('inicio', {}, true); }
/* Cada desenho usa uma área nova: resposta atrasada de outra tela cai na área antiga e não aparece.
   A área nova começa com "Carregando...", a não ser que já exista o que mostrar enquanto o dado novo não chega:
   - manter === true (depois de gravar): o que estava na tela continua lá, sem esvaziar nem perder a rolagem;
   - tela vista há pouco: o desenho guardado na memória das telas.
   Nos dois casos o HTML entra por pintar() (quem só lê continua sem os controles) e o aria-busy fica ligado até o dado novo. */
function areaTela() { return document.getElementById('conteudo').firstElementChild; }
function renderizar(manter) {
  var tela = estado.tela, cont = document.getElementById('conteudo'), focoAntes = descreverFoco(document.activeElement);
  var chave = chaveDaTela(tela, estado.params), epoca = memoria.epoca, antiga = areaTela(), deuCerto = false;
  var pronto = chave && manter === true && antiga ? antiga.innerHTML : telaLembrada(chave);
  document.getElementById('tela-titulo').textContent = TITULOS[tela] || 'Painel';
  document.getElementById('tela-sub').textContent = tela === 'inicio' ? dataLonga(hojeISO()) : '';
  var dir = '';
  if (tela === 'pacientes') dir = '<div class="busca">' + icone('lupa') + '<input id="busca-pacientes" type="search" placeholder="Buscar paciente" aria-label="Buscar paciente" value="' + esc(estado.busca) + '"></div><button class="btn" type="button" data-acao="novoPaciente">' + icone('mais') + 'Novo paciente</button>';
  else if (tela === 'paciente' || tela === 'plano') dir = '<button class="btn btn-secundario" type="button" data-acao="voltar">' + icone('voltar') + 'Voltar</button>';
  else if (tela === 'comunicados') dir = '<button class="btn" type="button" data-acao="novoComunicado">' + icone('mais') + 'Novo comunicado</button>';
  dir += '<button class="usuario-chip" type="button" data-acao="menuUsuario" aria-haspopup="dialog" aria-label="Sua conta: ' + esc(estado.usuario ? estado.usuario.nome : '') + '"><span class="avatar" aria-hidden="true">' + esc(inicialNome(estado.usuario && estado.usuario.nome)) + '</span><span>' + esc(estado.usuario ? apelido(estado.usuario.nome) : '') + '</span></button>';
  pintar(document.getElementById('cabecalho-direita'), dir);
  var area = document.createElement('div');
  area.innerHTML = '<div class="carregando-tela" role="status"><span class="spinner" aria-hidden="true"></span>Carregando...</div>';
  if (pronto) pintar(area, pronto);
  cont.textContent = ''; cont.appendChild(area); cont.setAttribute('aria-busy', 'true'); focoNaTela = null;
  var fn = {inicio: telaInicio, pacientes: telaPacientes, paciente: telaPaciente, plano: telaPlano, duvidas: telaDuvidas, consultas: telaConsultas, dicas: telaDicas, comunicados: telaComunicados, config: telaConfig}[tela] || telaInicio;
  Promise.resolve().then(function () { return fn(area, estado.params); }).then(function () {
    deuCerto = true;
    /* quem já andava pelo desenho guardado continua no mesmo botão depois que o dado novo entra */
    if (area.isConnected && !modalAberto() && (document.activeElement === document.body || !document.activeElement)) devolverFoco((pronto && focoNaTela) || focoAntes);
  }).catch(function (e) {
    if (!area.isConnected) return;
    /* não deu para conferir com o servidor: na próxima tentativa a tela espera a resposta, sem mostrar o desenho antigo */
    if (chave === 'pacientes') memoria.pacientes = null; else delete memoria.telas[chave];
    mostrarErro(e);
    if (e && e.erro !== 'nao_autenticado') pintar(area, '<div class="cartao"><div class="aviso aviso-erro">' + esc(e.msg || MSG_INTERNO) + '</div><button class="btn btn-secundario mt2" type="button" data-acao="recarregar">Tentar de novo</button></div>');
  }).then(function () {
    if (!area.isConnected) return;
    cont.setAttribute('aria-busy', 'false');
    /* só entra na memória o desenho feito com dado novo, e só se nada foi gravado nem mudou (busca, resposta começada) enquanto ele vinha */
    if (deuCerto && epoca === memoria.epoca && estado.sessao && areaTela() === area && chaveDaTela(tela, estado.params) === chave) lembrarTela(chave, area.innerHTML);
  });
}
/* O último lugar da tela (dentro da área) em que o foco entrou; sair para o menu ou para uma janela zera. */
var focoNaTela = null;
document.addEventListener('focusin', function (e) { var a = areaTela(); focoNaTela = a && a.contains(e.target) ? descreverFoco(e.target) : null; });

/* ============================================================
   12. TELA INÍCIO: indicadores + Fila do dia
   ============================================================ */
function saudacao() { var h = new Date().getHours(); return h < 12 ? 'Bom dia' : (h < 18 ? 'Boa tarde' : 'Boa noite'); }
function telaInicio(cont, params) {
  /* logo depois de entrar, o resumo já veio junto com o painelEntrar (14.23): vale uma vez só, sem outra ida ao servidor */
  var daEntrada = params && params.resumo ? params.resumo : null;
  if (daEntrada) delete params.resumo;
  return (daEntrada ? Promise.resolve(daEntrada) : lerParaTela(cont, function () { return chamar('painelResumo'); })).then(function (d) {
    /* o perfil que vale é o do servidor: se mudou desde a entrada, a tela acompanha */
    if (d.usuario && estado.usuario && d.usuario.perfil !== estado.usuario.perfil) { gravarSessao(estado.sessao, d.usuario); mostrarApp(); }
    var ind = d.indicadores || {}, fila = d.fila || [], leitura = somenteLeitura();
    var cartoes = [
      {chave: 'duvidas_abertas', rotulo: 'Dúvidas abertas', icone: 'chat', tela: 'duvidas', cor: 'dourado'},
      {chave: 'pedidos_horario', rotulo: 'Pedidos de horário', icone: 'calendario', tela: 'consultas', cor: 'salvia'},
      {chave: 'renovacoes', rotulo: 'Pedidos de renovação', icone: 'documento', fila: 'renovacao', cor: 'dourado'},
      {chave: 'receitas_vencendo', rotulo: 'Receitas vencendo', icone: 'pilula', fila: 'receita_vencendo', cor: 'dourado'},
      {chave: 'exames_vencidos', rotulo: 'Exames: prazo passou', icone: 'relogio', fila: 'exame_vencido', cor: 'erro'},
      {chave: 'consultas_nao_confirmadas', rotulo: 'Consultas sem confirmação', icone: 'sino', fila: 'consulta_nao_confirmada', cor: 'salvia'},
      {chave: 'convites_abertos', rotulo: 'Convites abertos', icone: 'telefone', tela: 'pacientes', cor: 'salvia'},
      {chave: 'sem_canal', rotulo: 'Sem canal de lembrete', icone: 'usuario', fila: 'sem_canal', cor: 'neutro'}
    ];
    var html = '<section class="boas-vindas"><div><h2>' + saudacao() + ', ' + esc(apelido(estado.usuario && estado.usuario.nome)) + '</h2><p>' +
      (fila.length ? (fila.length === 1 ? 'Há 1 assunto ' : 'Há ' + fila.length + ' assuntos ') + (leitura ? 'na fila do dia da clínica.' : 'esperando você na fila do dia.') : 'Nada pendente por enquanto.') + '</p>' +
      '<div class="linha">' + (fila.length ? '<button class="btn btn-destaque" type="button" data-acao="irFila">Ver a fila do dia</button>' : '') + '<button class="btn btn-claro" type="button" data-acao="novoPaciente">' + icone('mais', 18) + 'Novo paciente</button></div></div>' +
      '<button class="ativos" type="button" data-acao="navegar" data-tela="pacientes"><span class="numero">' + (+ind.pacientes_ativos || 0) + '</span><span>' + (+ind.pacientes_ativos === 1 ? 'paciente ativo' : 'pacientes ativos') + '</span></button></section>';
    html += '<div class="grade grade-indicadores mt3">';
    cartoes.forEach(function (c) {
      var n = +ind[c.chave] || 0, destino = c.tela ? 'data-acao="navegar" data-tela="' + c.tela + '"' : 'data-acao="irFila" data-tipo="' + c.fila + '"';
      html += '<button class="cartao indicador ' + (n ? 'indicador-' + c.cor : 'indicador-zero') + '" type="button" ' + destino + '>' +
        '<span class="tile">' + icone(c.icone, 24) + '</span><span class="legenda">' + esc(c.rotulo) + '</span><span class="numero">' + n + '</span></button>';
    });
    html += '</div><h2 class="mt3 titulo-secao" id="fila-titulo" tabindex="-1">Fila do dia</h2>';
    if (!fila.length) html += '<div class="cartao vazio">Nada pendente por enquanto.</div>';
    else {
      html += '<div class="lista-fila">';
      var tipos = Object.keys(TIPOS_FILA);
      fila.forEach(function (f) { if (tipos.indexOf(f.tipo) < 0) tipos.push(f.tipo); });
      tipos.forEach(function (tipo) {
        var itens = fila.filter(function (f) { return f.tipo === tipo; });
        if (!itens.length) return;
        var t = TIPOS_FILA[tipo] || {titulo: 'Outros assuntos', icone: 'lista', tile: 'tile-neutro'};
        html += '<section class="cartao fila-grupo" id="fila-' + esc(tipo) + '" tabindex="-1" aria-label="' + esc(t.titulo) + '"><div class="fila-grupo-titulo"><span class="tile tile-p ' + t.tile + '">' + icone(t.icone) + '</span><h3>' + esc(t.titulo) + '</h3><span class="contador">' + itens.length + '</span></div>';
        itens.forEach(function (f) {
          html += '<div class="fila-item"><div class="texto"><strong>' + esc(f.paciente_nome) + '</strong><span>' + esc(f.tipo === 'exame_vencido' ? nomeExameFila(f) : f.titulo) + (f.detalhe ? ' · ' + esc(f.detalhe) : '') + '</span></div><div class="acoes">' + acoesFila(f) + '</div></div>';
        });
        html += '</section>';
      });
      html += '</div>';
    }
    pintar(cont, html);
  });
}
/* O título vem do servidor como "Exame vencido · Hemograma completo": aqui interessa o nome do exame. */
function nomeExameFila(f) { return String(f.titulo || '').replace(/^[^·]*· /, ''); }
function acoesFila(f) {
  var ver = '<button class="btn btn-secundario btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(f.id_paciente) + '">Cartão</button>';
  var zap = function (tipo, id) { return '<button class="btn btn-discreto btn-p" type="button" data-acao="whatsapp" data-tipo="' + tipo + '" data-id="' + esc(id) + '">' + icone('telefone', 16) + 'WhatsApp</button>'; };
  var leitura = somenteLeitura(), agenda = '<button class="btn btn-p" type="button" data-acao="navegar" data-tela="consultas">Ver agenda</button>';
  var responder = '<button class="btn btn-p" type="button" data-acao="navegar" data-tela="duvidas" data-foco="' + esc(f.id) + '">' + (leitura ? 'Ver dúvida' : 'Responder') + '</button>';
  /* quem só lê não tem os botões de agir: fica o caminho para ver o assunto */
  if (leitura && (f.tipo === 'pedido_horario' || f.tipo === 'consulta_nao_confirmada')) return agenda + ver;
  if (leitura && f.tipo === 'renovacao') return responder + '<button class="btn btn-secundario btn-p" type="button" data-acao="verPlano" data-id="' + esc(f.id_paciente) + '">Plano</button>' + ver;
  if (leitura && f.tipo === 'rascunho_pendente') return '<button class="btn btn-p" type="button" data-acao="verPlano" data-id="' + esc(f.id_paciente) + '">Ver rascunho</button>' + ver;
  if (leitura && f.tipo === 'lembrete_falhou') return '<button class="btn btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(f.id_paciente) + '">Abrir cartão</button>';
  if (f.tipo === 'duvida') return responder + ver;
  if (f.tipo === 'pedido_horario') return '<button class="btn btn-p" type="button" data-acao="confirmarConsulta" data-id="' + esc(f.id) + '" data-nome="' + esc(f.paciente_nome) + '" data-opcoes="' + esc(f.detalhe) + '">Confirmar horário</button>' + ver;
  if (f.tipo === 'renovacao') return responder + '<button class="btn btn-secundario btn-p" type="button" data-acao="editarPlano" data-id="' + esc(f.id_paciente) + '">Plano</button>' + zap('renovacao', f.id) + ver;
  if (f.tipo === 'receita_vencendo') return '<button class="btn btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(f.id_paciente) + '">Abrir cartão</button>';
  if (f.tipo === 'exame_vencido') return '<button class="btn btn-p" type="button" data-acao="exameStatus" data-id="' + esc(f.id) + '" data-status="feito" data-exame="' + esc(nomeExameFila(f)) + '" data-nome="' + esc(f.paciente_nome) + '">Marcar como feito</button>' + zap('exame_vencido', f.id) + ver;
  if (f.tipo === 'consulta_nao_confirmada') return '<button class="btn btn-p" type="button" data-acao="consultaStatus" data-id="' + esc(f.id) + '" data-status="presenca_confirmada">Presença confirmada</button>' + zap('cobrar_confirmacao', f.id) + ver;
  if (f.tipo === 'lembrete_falhou') return '<button class="btn btn-p" type="button" data-acao="whatsappLembrete" data-id="' + esc(f.id_paciente) + '">' + icone('telefone', 16) + 'WhatsApp</button><button class="btn btn-secundario btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(f.id_paciente) + '">Abrir cartão</button>';
  if (f.tipo === 'rascunho_pendente') return '<button class="btn btn-p" type="button" data-acao="editarPlano" data-id="' + esc(f.id_paciente) + '">' + (perfilPublica() ? 'Revisar e publicar' : 'Abrir rascunho') + '</button>' + ver;
  return ver;
}

/* ============================================================
   13. TELA PACIENTES: lista, busca, novo paciente, convite
   ============================================================ */
/* A lista vem inteira do servidor, uma vez por entrada na tela; a busca filtra o que já está na página (por nome e por responsável,
   como sempre foi), sem outra ida ao servidor a cada letra. */
function telaPacientes(cont) {
  return lerParaTela(cont, function () { return chamar('painelPacientes', ''); }).then(function (lista) {
    if (areaTela() !== cont) return;   /* a pessoa já saiu daqui, ou do painel: resposta atrasada não entra na memória */
    memoria.pacientes = lista || []; memoria.pacientesEm = Date.now();
    desenharPacientes(cont);
  });
}
function desenharPacientes(cont) { pintar(cont, htmlPacientes()); }
function htmlPacientes() {
  var busca = semAcento(estado.busca);
  var lista = (memoria.pacientes || []).filter(function (p) { return !busca || semAcento(p.nome).indexOf(busca) >= 0 || semAcento(p.responsavel_nome).indexOf(busca) >= 0; });
  var html = '<div class="cartao" style="padding:12px"><div class="tabela"><div class="tabela-linha tabela-cabeca cols-pacientes"><span>Paciente</span><span>Situação</span><span>Plano</span><span>Lembretes</span><span>Último acesso / convite</span></div>';
  if (!lista.length) html += '<div class="vazio">Nenhum paciente encontrado.</div>';
  lista.forEach(function (p) {
    var extra = p.convite_aberto ? '<span class="chip chip-dourado">' + (p.convite_aberto.codigo ? 'Convite ' + esc(p.convite_aberto.codigo) : 'Convite aberto') + '</span> <span class="suave">até ' + esc(dataHoraBR(p.convite_aberto.expira_em)) + '</span>' : (p.ultimo_acesso ? '<span class="suave"><span class="so-celular">Último acesso: </span>' + esc(dataHoraBR(p.ultimo_acesso)) + '</span>' : '<span class="suave">Nunca acessou</span>');
    html += '<div class="tabela-linha cols-pacientes clicavel" role="button" tabindex="0" aria-label="Abrir o cartão de ' + esc(p.nome) + ', ' + esc(ROTULO_STATUS[p.status] || p.status) + '" data-acao="abrirPaciente" data-id="' + esc(p.id_paciente) + '">' +
      '<span class="com-inicial"><span class="inicial" aria-hidden="true">' + esc(inicialNome(p.nome)) + '</span><span><strong>' + esc(p.nome) + '</strong>' + (ehSim(p.menor) ? '<br><span class="suave">Responsável: ' + esc(p.responsavel_nome || 'não informado') + '</span>' : '') + '</span></span>' +
      '<span>' + chip(p.status) + '</span><span>' + chip(p.plano_status) + '</span>' +
      '<span class="suave">' + esc(ROTULO_CANAL[p.canal_lembrete] || p.canal_lembrete) + (p.canal_lembrete === 'telegram' ? (p.telegram_vinculado === 'sim' ? ' (vinculado)' : ' (não vinculado)') : '') + '</span>' +
      '<span>' + extra + '</span></div>';
  });
  return html + '</div></div>';
}
function modalNovoPaciente() {
  abrirModal('Novo paciente', '<form id="form-paciente" data-form="salvarPacienteNovo" novalidate>' +
    '<div class="campo"><label class="rotulo" for="np-nome">Nome completo</label><input id="np-nome" name="nome" required autofocus></div>' +
    '<div class="campos-2"><div class="campo"><label class="rotulo" for="np-nasc">Data de nascimento</label><input id="np-nasc" name="data_nascimento" type="date" required></div>' +
    '<div class="campo"><label class="rotulo" for="np-cel">Celular (WhatsApp)</label><input id="np-cel" name="celular" inputmode="tel" placeholder="45 99999-0000"></div></div>' +
    '<div class="campo"><label class="rotulo" for="np-email">E-mail (opcional)</label><input id="np-email" name="email" type="email"></div>' +
    '<div class="campo"><label class="toggle"><input type="checkbox" id="np-menor" name="menor"><span class="trilho"></span><span>Paciente menor de idade (acesso pelo responsável)</span></label></div>' +
    '<div id="np-resp" class="campos-2 oculto"><div class="campo"><label class="rotulo" for="np-rnome">Nome do responsável</label><input id="np-rnome" name="responsavel_nome"></div>' +
    '<div class="campo"><label class="rotulo" for="np-rcel">Celular do responsável</label><input id="np-rcel" name="responsavel_celular" inputmode="tel"></div></div>' +
    '<div class="campo"><label class="rotulo" for="np-obs">Observações administrativas (opcional)</label><textarea id="np-obs" name="observacoes_admin" rows="2"></textarea><span class="ajuda">Nada clínico aqui: só contato, preferências de horário e afins.</span></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Cadastrar e gerar convite</button></div></form>');
  ['np-nasc', 'np-menor'].forEach(function (id) { document.getElementById(id).addEventListener('change', ajustarMenor); });
}
/* menos de 18 anos pela data: a chave liga sozinha e os campos do responsável aparecem (o servidor exige o nome) */
function ajustarMenor() {
  var nasc = document.getElementById('np-nasc').value, menor = document.getElementById('np-menor'), hoje = hojeISO();
  if (dataValida(nasc) && nasc > (+hoje.slice(0, 4) - 18) + hoje.slice(4)) menor.checked = true;
  document.getElementById('np-resp').classList.toggle('oculto', !menor.checked);
}
function salvarPacienteNovo(form, btn) {
  ajustarMenor();
  var dados = dadosFormulario(form), cel = dados.celular.replace(/\D/g, '');
  if (dados.nome.length < 3) { erroCampo('np-nome', 'Informe o nome completo.'); return; }
  if (!dataValida(dados.data_nascimento) || dados.data_nascimento > hojeISO()) { erroCampo('np-nasc', 'Informe a data de nascimento.'); return; }
  if (cel.length < 10 || cel.length > 13) { erroCampo('np-cel', 'Informe um celular com DDD. Se for criança, use o do responsável.'); return; }
  if (dados.menor === 'sim' && !dados.responsavel_nome) { erroCampo('np-rnome', 'Informe o nome do responsável.'); return; }
  botaoCarregando(btn, true);
  chamar('painelPacienteNovo', dados).then(function (r) {
    toast('Paciente cadastrado.', 'ok');
    modalConvite(r.paciente.nome || dados.nome, r.convite);
    if (estado.tela === 'pacientes' || estado.tela === 'inicio') renderizar(true);
  }).catch(function (e) {
    botaoCarregando(btn, false);
    var campo = {nome_invalido: 'np-nome', data_invalida: 'np-nasc', celular_invalido: 'np-cel', email_invalido: 'np-email', responsavel_obrigatorio: 'np-rnome'}[e.erro];
    if (campo) erroCampo(campo, e.msg); else mostrarErro(e);
  });
}
function modalWhatsapp(m, mudouConsulta) {
  abrirModal('Mensagem pelo WhatsApp', (mudouConsulta === true || mudouConsulta === 'nova' ? '<p>O app não avisa o paciente na hora. Mande esta mensagem para ele saber da ' + (mudouConsulta === true ? 'mudança' : 'consulta') + '.</p>' : '') + '<p class="bloco-texto cartao cartao-interno" style="padding:16px">' + esc(m.texto) + '</p><div class="linha mt2"><button class="btn btn-secundario" type="button" data-acao="copiar" data-texto="' + esc(m.texto) + '">' + icone('copiar', 16) + 'Copiar texto</button>' +
    (m.link_whatsapp ? '<a class="btn btn-destaque" href="' + esc(m.link_whatsapp) + '" target="_blank" rel="noopener">' + icone('telefone', 16) + 'Abrir no WhatsApp</a>' : '<span class="suave">Sem celular cadastrado.</span>') + '</div>');
}
function modalConvite(nome, c) {
  abrirModal('Convite para ' + primeiroNome(nome), '<p class="suave">Passe o código e o link ao paciente (ou ao responsável). O convite vale até <strong>' + esc(dataHoraBR(c.expira_em)) + '</strong>.</p>' +
    '<div class="codigo-grande" aria-label="Código do convite">' + esc(c.codigo) + '</div>' +
    (c.link ? '<div class="link-caixa mt2" id="convite-link">' + esc(c.link) + '</div>' : '') +
    '<div class="linha mt2"><button class="btn btn-secundario" type="button" data-acao="copiar" data-texto="' + esc(c.codigo) + '">' + icone('copiar', 16) + 'Copiar código</button>' +
    (c.link ? '<button class="btn btn-secundario" type="button" data-acao="copiar" data-texto="' + esc(c.link) + '">' + icone('copiar', 16) + 'Copiar link</button>' : '') +
    '<button class="btn btn-secundario" type="button" data-acao="copiar" data-texto="' + esc(c.texto_whatsapp) + '">' + icone('copiar', 16) + 'Copiar mensagem</button>' +
    (c.link_whatsapp ? '<a class="btn btn-destaque" href="' + esc(c.link_whatsapp) + '" target="_blank" rel="noopener">' + icone('telefone', 16) + 'Enviar pelo WhatsApp</a>' : '<span class="suave">Sem celular cadastrado para o WhatsApp.</span>') + '</div>' +
    '<div class="modal-rodape"><button class="btn" type="button" data-acao="fecharModal">Fechar</button></div>');
}

/* ============================================================
   14. CARTÃO DO PACIENTE
   ============================================================ */
function telaPaciente(cont, params) {
  return lerParaTela(cont, function () { return chamar('painelPacienteCartao', params.id); }).then(function (d) {
    var p = d.paciente, c = p.consentimentos;
    var dado = function (k, v) { return '<div class="dado"><span class="chave">' + esc(k) + '</span><span class="valor">' + (v || '<span class="suave">Não informado</span>') + '</span></div>'; };
    var chipC = function (rot, v) { return '<span class="chip ' + (v ? 'chip-ok' : '') + '">' + esc(rot) + ': ' + (v ? 'sim' : 'não') + '</span>'; };
    var statusBotoes = p.status === 'encerrado' ? '<button class="btn btn-secundario btn-p" type="button" data-acao="reabrirPaciente" data-id="' + esc(p.id_paciente) + '" data-nome="' + esc(p.nome) + '"' + (perfilPublica() ? '' : ' disabled') + '>Reabrir acompanhamento</button>' + (perfilPublica() ? '' : '<span class="suave">Só a médica reabre.</span>') :
      ['ativo', 'pausado', 'bloqueado', 'encerrado'].filter(function (s) { return s !== p.status && !(s === 'ativo' && p.status === 'convidado'); }).map(function (s) {
      var trava = s === 'encerrado' && !perfilPublica();
      return '<button class="btn btn-secundario btn-p" type="button" data-acao="statusPaciente" data-id="' + esc(p.id_paciente) + '" data-status="' + s + '"' + (s === 'ativo' ? ' data-aviso="' + esc(avisoReativar(d.plano_atual)) + '"' : '') + (trava ? ' disabled title="Só a médica encerra"' : '') + '>' + esc({ativo: 'Reativar', pausado: 'Pausar', bloqueado: 'Bloquear', encerrado: 'Encerrar'}[s]) + '</button>';
    }).join('');
    var esq = '<section class="cartao cartao-g"><div class="cartao-cabeca"><div><h2>' + esc(p.nome) + '</h2><span class="suave">' + esc(p.id_paciente) + (p.data_nascimento ? ' · nasc. ' + esc(dataBR(p.data_nascimento)) : '') + '</span></div>' + chip(p.status) + '</div>' +
      dado('Celular', esc(telefoneBR(p.celular))) + (ehSim(p.menor) ? dado('Responsável', esc(p.responsavel_nome) + (p.responsavel_celular ? ' · ' + esc(telefoneBR(p.responsavel_celular)) : '')) : '') + dado('E-mail', esc(p.email)) +
      dado('Canal de lembrete', esc(ROTULO_CANAL[p.canal_lembrete] || p.canal_lembrete) + (p.canal_lembrete === 'telegram' ? (p.telegram_vinculado === 'sim' ? ' (vinculado)' : ' (ainda não vinculado)') : '')) +
      dado('Último acesso', esc(dataHoraBR(d.ultimo_acesso))) + dado('Aceitou o termo em', esc(dataHoraBR(p.aceitou_termo_em))) + dado('Observações administrativas', esc(p.observacoes_admin)) +
      '<div class="mt2"><span class="rotulo">Consentimentos</span><div class="consentimentos">' + (p.aceitou_termo_em && c ? chipC('Termo', c.termo) + chipC('Nome dos remédios', c.mostrar_nome_remedio) + chipC('Compartilha o que tomou', c.compartilhar_tomadas) + chipC('Resumo por e-mail', c.email) + chipC('Dicas', c.dicas) : '<span class="suave">Ainda não ativou o app.</span>') + '</div>' + (p.aceitou_termo_em && c ? '<p class="suave mt1">Quem escolhe é o paciente, no primeiro acesso ao app. Ele pode mudar depois, em Mais.</p>' : '') + '</div>' +
      (p.nome === 'Paciente removido' ? '<div class="aviso aviso-neutro mt2">Os dados pessoais deste cadastro foram apagados.</div>' : (somenteLeitura() ? '' : '<div class="mt3"><span class="rotulo">Situação</span><div class="linha">' + statusBotoes + '</div></div>') +
      '<div class="mt3 linha"><button class="btn btn-p" type="button" data-acao="novoConvite" data-id="' + esc(p.id_paciente) + '" data-nome="' + esc(p.nome) + '"' + (p.status === 'encerrado' ? ' disabled title="Acompanhamento encerrado"' : '') + '>' + icone('documento', 16) + 'Novo convite</button>' +
      (p.status !== 'convidado' ? '<button class="btn btn-secundario btn-p" type="button" data-acao="redefinirPin" data-id="' + esc(p.id_paciente) + '" data-nome="' + esc(p.nome) + '"' + (p.status === 'encerrado' ? ' disabled title="Acompanhamento encerrado"' : '') + '>' + icone('chave', 16) + 'Redefinir PIN</button>' : '') +
      (p.status === 'convidado' ? '<button class="btn btn-discreto btn-p" type="button" data-acao="whatsapp" data-tipo="convite" data-id="' + esc(p.id_paciente) + '">' + icone('telefone', 16) + 'WhatsApp do convite</button>' : '') +
      '<button class="btn btn-secundario btn-p" type="button" data-acao="exportar" data-id="' + esc(p.id_paciente) + '">' + icone('baixar', 16) + 'Exportar dados</button>' +
      '<button class="btn btn-perigo btn-p" type="button" data-acao="excluir" data-id="' + esc(p.id_paciente) + '" data-nome="' + esc(p.nome) + '"' + (perfilPublica() ? '' : ' disabled title="Só a médica exclui"') + '>' + icone('lixeira', 16) + 'Excluir</button></div><p class="suave mt1">Exportar dados baixa um arquivo com os dados deste paciente.</p>') +
      (d.convites && d.convites.length ? '<div class="mt3"><span class="rotulo">Convites</span>' + d.convites.map(function (cv) { return '<div class="dado"><span class="valor">' + (cv.codigo ? esc(cv.codigo) : 'Convite') + ' ' + chip(cv.vencido ? 'expirado' : cv.status) + '</span><span class="suave">criado ' + esc(dataHoraBR(cv.criado_em)) + ' · vale até ' + esc(dataHoraBR(cv.expira_em)) + '</span></div>'; }).join('') + (somenteLeitura() ? '<p class="suave mt1">O código do convite aparece só para quem atende o paciente.</p>' : '') + '</div>' : '') +
      '</section>';
    var dir = cartaoPlano(p, d.plano_atual, d.rascunho) + cartaoTomadas(d.tomadas) + cartaoExames(p, d.exames) + cartaoDuvidasPaciente(d.duvidas) + cartaoConsultasPaciente(p, d.consultas, d.retorno_sugerido);
    pintar(cont, '<div class="grade grade-2"><div>' + esq + '</div><div>' + dir + '</div></div>');
  });
}
/* reativar religa na hora o plano que ficou no ar: a janela diz de quando ele é e até quando vale a receita */
function avisoReativar(plano) {
  if (!plano) return 'O acesso ao app volta na hora. Este paciente não tem plano publicado.';
  var receita = plano.receita_valida_ate;
  return 'O acesso e os lembretes voltam na hora, com o plano publicado em ' + dataBR(plano.publicado_em) + '.' + (!receita ? '' : receita < hojeISO() ? ' A receita venceu em ' + dataBR(receita) + '.' : ' A receita vale até ' + dataBR(receita) + '.');
}
function modalExcluir(id, nome) {
  abrirModal('Excluir paciente', '<form data-form="excluirPaciente" data-id="' + esc(id) + '" data-nome="' + esc(nome) + '" novalidate><p>Você vai excluir <strong>' + esc(nome) + '</strong>. Não dá para desfazer.</p>' +
    '<div class="campos-2 fica-sai"><div class="aviso aviso-erro"><strong>É apagado</strong><ul><li>Nome, data de nascimento e contatos</li><li>Dados do responsável</li><li>Textos das dúvidas e das respostas</li><li>Observações de consultas, exames e planos</li><li>Instruções dos remédios, nome e preparo dos exames</li><li>Acesso ao app em todos os aparelhos</li><li>Consultas e exames em aberto, que são cancelados</li></ul></div>' +
    '<div class="aviso aviso-neutro"><strong>Fica, sem ligação com a pessoa</strong><ul><li>Remédios e horários dos planos</li><li>Doses marcadas</li><li>Datas de exames e consultas</li></ul></div></div>' +
    '<p class="suave mt2">Se o paciente pediu uma cópia dos dados, use "Exportar dados" antes de excluir.</p>' +
    '<div class="campo"><label class="rotulo" for="exc-nome">Para confirmar, digite o primeiro nome do paciente: ' + esc(primeiroNome(nome)) + '</label><input id="exc-nome" name="confirma" autocomplete="off" autofocus></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn btn-perigo" type="submit">Excluir de vez</button></div></form>');
}
/* Uma linha do plano: remédio, instrução, horários, dias e período. Com `semSituacao`, sem o selo Vigente (rascunho ainda não vale).
   Com `comObservacao`, mostra a observação do item: quem edita lê esse texto no campo da tela do plano, quem só lê não tem o campo. */
function linhaItemPlano(i, semSituacao, comObservacao) {
  var vigente = (!i.inicio || i.inicio <= hojeISO()) && (!i.fim || i.fim >= hojeISO());
  return '<div class="tabela-linha cols-lista"><span><strong>' + esc(i.medicamento) + '</strong> <span class="suave">' + esc(i.instrucao) + '</span><br><span class="suave">' + esc(horariosLegiveis(i.horarios)) + (i.dias_semana && i.dias_semana !== 'todos' ? ' · ' + esc(diasLegiveis(i.dias_semana)) : '') + (i.inicio ? ' · de ' + esc(dataBR(i.inicio)) : '') + (i.fim ? ' a ' + esc(dataBR(i.fim)) : '') + '</span>' + (comObservacao && i.observacao ? '<br><span class="suave">Observação do item: ' + esc(i.observacao) + '</span>' : '') + '</span>' + (semSituacao ? '' : chip(vigente ? 'ativo' : 'substituido', vigente ? 'Vigente' : 'Fora do período')) + '</div>';
}
/* O aviso da receita que o paciente lê com o plano (o texto padrão, se o plano não tiver um próprio). */
function linhaAvisoReceita(plano) { return '<p class="suave mt1">Aviso da receita: ' + esc(plano.aviso_receita || AVISO_PADRAO) + '</p>'; }
function cartaoPlano(p, plano, rascunho) {
  var leitura = somenteLeitura();
  var html = '<section class="cartao"><div class="cartao-cabeca"><h3>Plano de acompanhamento</h3>' + (leitura ? (plano || rascunho ? '<button class="btn btn-secundario btn-p" type="button" data-acao="verPlano" data-id="' + esc(p.id_paciente) + '">' + icone('pilula', 16) + (rascunho ? 'Ver rascunho e histórico' : 'Ver histórico') + '</button>' : '') :
    '<button class="btn btn-p" type="button" data-acao="editarPlano" data-id="' + esc(p.id_paciente) + '">' + icone('pilula', 16) + (plano || rascunho ? 'Editar plano' : 'Criar plano') + '</button>') + '</div>';
  if (rascunho) html += '<div class="aviso">Há um rascunho ' + (rascunho.criado_em ? 'de ' + esc(dataHoraBR(rascunho.criado_em)) : '') + ' aguardando ' + (leitura ? 'publicação.' : perfilPublica() ? 'a sua publicação.' : 'a publicação pela médica.') + '</div>';
  if (!plano) html += '<p class="suave mt1">Nenhum plano publicado.</p>';
  else {
    html += '<div class="linha mt1">' + chip('publicado') + '<span class="suave">em ' + esc(dataHoraBR(plano.publicado_em)) + '</span>' + (plano.receita_valida_ate ? '<span class="suave">· receita até ' + esc(dataBR(plano.receita_valida_ate)) + '</span>' : '') + '</div>';
    if (plano.observacao) html += '<p class="mt1 bloco-texto">' + esc(plano.observacao) + '</p>';
    html += '<div class="tabela mt1">';
    (plano.itens || []).forEach(function (i) { html += linhaItemPlano(i, false, leitura); });
    html += '</div>' + (leitura ? linhaAvisoReceita(plano) : '');
  }
  return html + '</section>';
}
function cartaoTomadas(t) {
  var html = '<section class="cartao"><div class="cartao-cabeca"><h3>Doses marcadas (hoje e últimos 7 dias)</h3></div>';
  if (!t) return html + '<p class="suave">O paciente não compartilha o que marca como tomado.</p></section>';
  /* hoje entra no gráfico, mas não nas somas: o dia ainda não acabou */
  var dias = (t.dias_7 || []).concat(t.hoje || []), rotulo = function (d) { return d === t.hoje ? 'Hoje' : dataCurta(d.data); };
  html += '<div class="grafico-7" role="img" aria-label="Doses marcadas como tomadas, dia a dia: ' + dias.map(function (d) { return rotulo(d) + ', ' + d.tomei + ' de ' + d.esperadas; }).join('; ') + '">';
  dias.forEach(function (d) {
    var esp = Math.max(d.esperadas, d.tomei + d.adiado + d.pulei, 1), alt = function (n) { return Math.round(100 * n / esp); };
    html += '<div class="dia" title="' + esc(dataBR(d.data)) + ': ' + d.tomei + ' tomadas, ' + d.adiado + ' adiadas, ' + d.pulei + ' puladas de ' + d.esperadas + '"><span class="dia-valor">' + (d.esperadas ? d.tomei + '/' + d.esperadas : '') + '</span><div class="barra">' +
      '<div class="seg-tomei" style="height:' + alt(d.tomei) + '%"></div><div class="seg-adiado" style="height:' + alt(d.adiado) + '%"></div><div class="seg-pulei" style="height:' + alt(d.pulei) + '%"></div></div><span class="dia-rotulo">' + esc(rotulo(d)) + '</span></div>';
  });
  html += '</div><div class="legenda-grafico mt1"><span><i style="background:var(--ok)"></i>Tomei</span><span><i style="background:var(--destaque)"></i>Adiado</span><span><i style="background:var(--texto-suave)"></i>Pulei</span></div>';
  var t7 = t.total_7 || {}, t30 = t.total_30 || {};
  /* a conta começa no aceite do termo: quem ativou o app há menos de 7 dias tem um número só */
  var conta = function (x) { return '<strong>' + (x.tomei || 0) + ' de ' + (x.esperadas || 0) + '</strong>'; }, recente = t.desde > somarDias(hojeISO(), -7);
  html += !t30.esperadas && !t30.tomei ? '<p class="mt2">Ainda não há doses de dias anteriores para contar.</p>' :
    '<p class="mt2">' + (recente ? conta(t30) + ' doses marcadas como tomadas' : conta(t7) + ' doses marcadas como tomadas em 7 dias · ' + conta(t30)) + ' desde ' + esc(dataCurta(t.desde)) + ', sem contar hoje.</p>';
  return html + '</section>';
}
function cartaoExames(p, exames) {
  var html = '<section class="cartao"><div class="cartao-cabeca"><h3>Exames</h3><button class="btn btn-secundario btn-p" type="button" data-acao="novoExame" data-id="' + esc(p.id_paciente) + '">' + icone('mais', 16) + 'Pedir exame</button></div>';
  if (!exames || !exames.length) return html + '<p class="suave">Nenhum exame pedido.</p></section>';
  html += '<div class="tabela">';
  exames.forEach(function (e) {
    var vencido = (e.status === 'pedido' || e.status === 'agendado') && e.prazo && e.prazo < hojeISO();
    html += '<div class="tabela-linha cols-lista empilhada"><span><strong>' + esc(e.nome) + '</strong> ' + (vencido ? chip('bloqueado', 'Prazo passou') : chip(e.status)) + '<br><span class="suave">' + (e.preparo ? esc(e.preparo) : 'Sem preparo') + (e.prazo ? ' · prazo ' + esc(dataBR(e.prazo)) : '') + (e.agendado_para ? ' · agendado ' + esc(dataBR(e.agendado_para)) : '') + (e.feito_em ? ' · feito ' + esc(dataBR(e.feito_em)) : '') + '</span></span><span class="linha">' +
      (e.status === 'pedido' ? '<button class="btn btn-discreto btn-p" type="button" data-acao="exameStatus" data-id="' + esc(e.id_exame) + '" data-status="agendado">Agendado</button>' : '') +
      (e.status !== 'feito' && e.status !== 'cancelado' ? '<button class="btn btn-discreto btn-p" type="button" data-acao="exameStatus" data-id="' + esc(e.id_exame) + '" data-status="feito" data-exame="' + esc(e.nome) + '" data-nome="' + esc(p.nome) + '">Feito</button><button class="btn btn-discreto btn-p" type="button" data-acao="exameStatus" data-id="' + esc(e.id_exame) + '" data-status="cancelado">Cancelar</button>' : p.nome === 'Paciente removido' ? '' : '<button class="btn btn-discreto btn-p" type="button" data-acao="exameStatus" data-id="' + esc(e.id_exame) + '" data-status="pedido" aria-label="Desfazer: ' + esc(e.nome) + ' volta para as pendências">Desfazer</button>') +
      (vencido ? '<button class="btn btn-discreto btn-p" type="button" data-acao="whatsapp" data-tipo="exame_vencido" data-id="' + esc(e.id_exame) + '" aria-label="Avisar pelo WhatsApp sobre ' + esc(e.nome) + '">' + icone('telefone', 16) + 'WhatsApp</button>' : '') + '</span></div>';
  });
  return html + '</div></section>';
}
function cartaoDuvidasPaciente(duvidas) {
  var html = '<section class="cartao"><div class="cartao-cabeca"><h3>Dúvidas</h3><button class="btn btn-discreto btn-p" type="button" data-acao="navegar" data-tela="duvidas">Ver todas</button></div>';
  if (!duvidas || !duvidas.length) return html + '<p class="suave">Nenhuma dúvida enviada.</p></section>';
  duvidas.slice().sort(function (a, b) { return String(b.criado_em).localeCompare(String(a.criado_em)); }).forEach(function (d) {
    html += '<div class="dado"><span class="valor bloco-texto">' + chip(d.status) + ' <span class="chip">' + esc(ROTULO_CATEGORIA[d.categoria] || d.categoria) + '</span> ' + esc(d.texto) + '</span><span class="suave bloco-texto">' + esc(dataHoraBR(d.criado_em)) + (d.resposta ? ' · Resposta: ' + esc(d.resposta) : '') + '</span></div>';
  });
  return html + '</section>';
}
function cartaoConsultasPaciente(p, consultas, retorno) {
  /* com pedido em aberto, marcar é responder ao pedido: senão ele ficaria esperando e viraria uma segunda consulta */
  var aberto = (consultas || []).filter(function (c) { return c.status === 'pedido' || c.status === 'remarcar'; })[0];
  var marcar = function (rotulo, classe, data, hora) { return '<button class="btn ' + classe + ' btn-p" type="button" data-acao="novaConsulta" data-id="' + esc(p.id_paciente) + '" data-nome="' + esc(p.nome) + '" data-data="' + esc(data) + '" data-hora="' + esc(hora) + '">' + rotulo + '</button>'; };
  var html = '<section class="cartao"><div class="cartao-cabeca"><h3>Consultas</h3><div class="linha">' + (p.status === 'encerrado' ? '' : aberto ? '<button class="btn btn-secundario btn-p" type="button" data-acao="confirmarConsulta" data-id="' + esc(aberto.id_consulta) + '" data-nome="' + esc(p.nome) + '" data-opcoes="' + esc(aberto.opcoes_pedidas) + '" data-obs="' + esc(aberto.observacao) + '">Confirmar horário</button>' : marcar('Marcar consulta', 'btn-secundario', '', '')) + '<button class="btn btn-discreto btn-p" type="button" data-acao="navegar" data-tela="consultas">Ver agenda</button></div></div>';
  if (retorno) {
    var dela = ' dias da consulta de ' + esc(dataBR(retorno.ultima_consulta));
    html += '<div class="aviso aviso-neutro"><strong>' + (retorno.data ? 'Sugestão de retorno: ' + esc(dataLonga(retorno.data).split(',')[0] + ', ' + dataBR(retorno.data)) : 'Retorno sem data marcada') + '</strong><br>O prazo de ' + esc(retorno.dias) + dela + (retorno.passou ? ' já passou.' : ' vai até ' + esc(dataBR(retorno.limite)) + '.') +
      (retorno.data && !somenteLeitura() ? '<div class="mt1">' + marcar('Usar esta data', '', retorno.data, retorno.hora) + '</div>' : '') + '</div>';
  }
  if (!consultas || !consultas.length) return html + '<p class="suave">Nenhuma consulta registrada.</p></section>';
  consultas.slice().sort(function (a, b) { return (b.data_hora || b.criado_em).localeCompare(a.data_hora || a.criado_em); }).forEach(function (c) {
    html += '<div class="dado"><span class="valor">' + chip(c.status) + ' ' + (c.data_hora ? esc(dataHoraBR(c.data_hora)) : '<span class="suave">sem data</span>') + (c.opcoes_pedidas ? ' · pediu: ' + esc(c.opcoes_pedidas) : '') + '</span>' + (c.observacao ? '<span class="suave">' + esc(c.observacao) + '</span>' : '') + '</div>';
  });
  return html + '</section>';
}
function modalNovoExame(idPaciente) {
  abrirModal('Pedir exame', '<form data-form="salvarExame" data-id="' + esc(idPaciente) + '" novalidate>' +
    '<div class="campo"><label class="rotulo" for="ex-nome">Exame</label><input id="ex-nome" name="nome" required autofocus></div>' +
    '<div class="campo"><label class="rotulo" for="ex-prep">Preparo</label><input id="ex-prep" name="preparo" placeholder="Ex.: jejum de 8 horas"></div>' +
    '<div class="campos-2"><div class="campo"><label class="rotulo" for="ex-prazo">Prazo</label><input id="ex-prazo" name="prazo" type="date" value="' + somarDias(hojeISO(), 30) + '"></div>' +
    '<div class="campo"><label class="rotulo" for="ex-obs">Observação</label><input id="ex-obs" name="observacao"></div></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Pedir exame</button></div></form>');
}

/* ============================================================
   15. TELA PLANO: modelos, itens editáveis, rascunho, publicação
   ============================================================ */
function itemVazio() { return {medicamento: '', instrucao: '', horarios: '08:00', inicio: hojeISO(), fim: '', dias_semana: 'todos', observacao: ''}; }
function itemEditavel(i) { return {medicamento: i.medicamento, instrucao: i.instrucao, horarios: horariosTexto(i.horarios), inicio: i.inicio, fim: i.fim, dias_semana: ordemDias(i.dias_semana), observacao: i.observacao || ''}; }
function telaPlano(cont, params) {
  var modelos = estado.cacheModelos ? Promise.resolve(estado.cacheModelos) : chamar('painelModelosPlano').then(function (m) { estado.cacheModelos = m; return m; });
  var janela = estado.cacheJanela ? Promise.resolve(estado.cacheJanela) : chamar('painelConfig').then(function (c) { estado.cacheJanela = (c.janelas || {}).doses || ''; return estado.cacheJanela; });
  return Promise.all([modelos, chamar('painelPacienteCartao', params.id), chamar('painelPlanoHistorico', params.id), janela]).then(function (r) {
    if (!cont.isConnected) return; /* a pessoa já foi para outra tela */
    var mods = r[0] || [], cartao = r[1], hist = r[2] || [];
    var base = cartao.rascunho || cartao.plano_atual;
    if (!estado.plano || estado.plano.id_paciente !== params.id || params.recarregar) {
      estado.plano = {id_paciente: params.id, nome: cartao.paciente.nome, rascunhoId: cartao.rascunho ? cartao.rascunho.id_plano : null, aviso: params.aviso || '', modeloNome: '', examesModelo: [], sujo: false,
        observacao: base ? base.observacao || '' : '', aviso_receita: base && base.aviso_receita !== AVISO_PADRAO ? base.aviso_receita || '' : '', receita_valida_ate: base ? base.receita_valida_ate || '' : '',
        itens: base ? (base.itens || []).map(itemEditavel) : []};
      estado.plano.retrato = retratoPlano(); params.recarregar = false; params.aviso = '';
    }
    estado.plano.cartao = cartao; estado.plano.historico = hist; estado.plano.modelos = mods; estado.plano.janela = r[3];
    desenharPlano(cont);
  });
}
function campoDias(i, n) {
  var fixo = DIAS_ESCOLHA.some(function (d) { return d[0] === i.dias_semana; }) && !i.escolher, lista = i.dias_semana === 'todos' ? Object.keys(NOMES_DIAS) : String(i.dias_semana).split(';');
  return '<span class="campo c-dias" style="margin:0"><label class="rotulo" for="it-' + n + '-dias">Dias da semana</label><select id="it-' + n + '-dias" data-campo-dias data-i="' + n + '">' +
    DIAS_ESCOLHA.map(function (d) { return '<option value="' + d[0] + '"' + (fixo && d[0] === i.dias_semana ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '<option value="escolher"' + (fixo ? '' : ' selected') + '>Escolher os dias</option></select></span>' +
    (fixo ? '' : '<fieldset class="c-observacao dias-escolha"><legend class="rotulo">Marque os dias do item ' + (n + 1) + '</legend>' + Object.keys(NOMES_DIAS).map(function (d) { return '<label class="dia-pilula"><input type="checkbox" id="it-' + n + '-d-' + d + '" data-dia="' + d + '" data-i="' + n + '"' + (lista.indexOf(d) >= 0 ? ' checked' : '') + '><span>' + NOMES_DIAS[d] + '</span></label>'; }).join('') + '</fieldset>');
}
/* Histórico do plano: o mesmo cartão para quem edita e para quem só lê. Quem só lê vê também a observação de cada item e o
   aviso da receita quando o plano tem um próprio. */
function historicoPlano(historico) {
  var leitura = somenteLeitura();
  var html = '<section class="cartao"><div class="cartao-cabeca"><h3>Histórico do plano</h3></div>';
  if (!historico.length) html += '<p class="suave">Nenhum plano publicado ainda.</p>';
  historico.forEach(function (v) {
    html += '<details class="dado"><summary class="valor" style="cursor:pointer">' + chip(v.status) + ' <span class="suave">' + (v.status === 'publicado' ? 'em ' : v.versao ? 'publicado em ' : 'salvo em ') + esc(dataHoraBR(v.publicado_em || v.criado_em)) + (v.observacao ? ' · ' + esc(v.observacao) : '') + '</span></summary>' +
      (v.itens || []).map(function (i) { return '<div class="suave" style="padding:4px 0 0 16px">' + esc(i.medicamento) + ' · ' + esc(i.instrucao) + ' · ' + esc(horariosLegiveis(i.horarios)) + (i.inicio ? ' · de ' + esc(dataBR(i.inicio)) : '') + (i.fim ? ' a ' + esc(dataBR(i.fim)) : '') + (leitura && i.observacao ? ' · ' + esc(i.observacao) : '') + '</div>'; }).join('') +
      (leitura && v.aviso_receita && v.aviso_receita !== AVISO_PADRAO ? '<div class="suave" style="padding:4px 0 0 16px">Aviso da receita: ' + esc(v.aviso_receita) + '</div>' : '') + '</details>';
  });
  return html + '</section>';
}
/* A tela do plano para quem só lê: o plano no ar, o rascunho (se houver) e o histórico. Sem campo e sem botão de alterar. */
function planoSomenteLeitura() {
  var pl = estado.plano, p = pl.cartao.paciente, atual = pl.cartao.plano_atual, ras = pl.cartao.rascunho;
  var corpo = function (plano, semSituacao) {
    return (plano.observacao ? '<p class="mt1 bloco-texto">' + esc(plano.observacao) + '</p>' : '') +
      ((plano.itens || []).length ? '<div class="tabela mt1">' + plano.itens.map(function (i) { return linhaItemPlano(i, semSituacao, true); }).join('') + '</div>' : '<p class="suave mt1">Sem remédios neste plano.</p>') +
      linhaAvisoReceita(plano);
  };
  var receita = function (plano) { return plano.receita_valida_ate ? '<span class="suave">· receita até ' + esc(dataBR(plano.receita_valida_ate)) + '</span>' : ''; };
  var html = '<section class="cartao cartao-g"><div class="cartao-cabeca"><div><h2>' + esc(p.nome) + '</h2><span class="suave">' + (atual ? 'Plano publicado em ' + esc(dataHoraBR(atual.publicado_em)) : 'Sem plano publicado') + (ras ? ' · rascunho salvo em ' + esc(dataHoraBR(ras.criado_em)) : '') + '</span></div>' + chip(p.status) + '</div>' +
    '<div class="aviso aviso-neutro">Aqui o plano aparece como está, sem campos para alterar.</div></section>';
  html += '<section class="cartao"><div class="cartao-cabeca"><h3>Plano no ar</h3></div>' + (atual ? '<div class="linha mt1">' + chip('publicado') + '<span class="suave">em ' + esc(dataHoraBR(atual.publicado_em)) + '</span>' + receita(atual) + '</div>' + corpo(atual) : '<p class="suave mt1">Nenhum plano publicado.</p>') + '</section>';
  if (ras) html += '<section class="cartao"><div class="cartao-cabeca"><h3>Rascunho aguardando publicação</h3></div><div class="linha mt1">' + chip('rascunho') + '<span class="suave">salvo em ' + esc(dataHoraBR(ras.criado_em)) + '</span>' + receita(ras) + '</div>' + corpo(ras, true) + '<p class="suave mt2">O paciente só vê este plano depois da publicação.</p></section>';
  return html + historicoPlano(pl.historico);
}
function desenharPlano(cont) {
  if (somenteLeitura()) { pintar(cont, planoSomenteLeitura()); return; }
  var pl = estado.plano, p = pl.cartao.paciente, atual = pl.cartao.plano_atual, ras = pl.cartao.rascunho;
  var passo = function (n, rot, feito) { return '<span class="passo' + (feito ? ' feito' : '') + '"><i></i>' + n + '. ' + esc(rot) + '</span>'; };
  var html = (pl.aviso ? '<div class="aviso" role="alert" style="margin-bottom:16px">' + esc(pl.aviso) + '</div>' : '') + '<section class="cartao cartao-g"><div class="cartao-cabeca"><div><h2>' + esc(p.nome) + '</h2><span class="suave">' + (atual ? 'Plano publicado em ' + esc(dataHoraBR(atual.publicado_em)) : 'Sem plano publicado') + (ras ? ' · rascunho salvo em ' + esc(dataHoraBR(ras.criado_em)) : '') + '</span></div>' +
    '<div class="passos">' + passo(1, 'Modelo (opcional)', !!pl.modeloNome) + passo(2, 'Itens', pl.itens.length > 0) + passo(3, 'Rascunho', !!pl.rascunhoId && !pl.sujo) + passo(4, 'Publicação', false) + '</div></div>' +
    '<div class="aviso aviso-neutro">O app mostra ao paciente: "' + esc(AVISO_PADRAO) + '" O nome do modelo não fica gravado no cadastro.</div></section>';
  html += '<section class="cartao"><div class="cartao-cabeca"><h3>Começar por um modelo</h3><span class="suave">Preenche os itens abaixo; depois ajuste o que precisar.</span></div><div class="grade grade-modelos">';
  pl.modelos.forEach(function (m, i) {
    html += '<button class="cartao modelo' + (pl.modeloNome === m.nome ? ' selecionado' : '') + '" type="button" data-acao="aplicarModelo" data-i="' + i + '"><h3>' + esc(m.nome) + '</h3><span class="suave">' + (m.itens.length ? pluralizar(m.itens.length, 'item', 'itens') : 'sem medicação') + (m.exames && m.exames.length ? ' · ' + pluralizar(m.exames.length, 'exame', 'exames') : '') + (m.dias_receita ? ' · receita ' + m.dias_receita + ' dias' : '') + '</span><span class="suave">' + esc(m.observacao) + '</span></button>';
  });
  html += '</div></section>';
  html += '<section class="cartao"><div class="cartao-cabeca"><h3>Itens do plano</h3><button class="btn btn-secundario btn-p" type="button" data-acao="adicionarItem">' + icone('mais', 16) + 'Adicionar item</button></div>';
  if (!pl.itens.length) html += '<p class="suave">Nenhum item. Um plano sem medicação também pode ser publicado (só exames e observações).</p>';
  else {
    html += '<p class="suave">Separe os horários com ponto e vírgula.' + (pl.janela ? ' Os lembretes saem das ' + esc(pl.janela) + ': fora disso o app não avisa.' : '') + '</p><div class="tabela">';
    pl.itens.forEach(function (i, n) {
      var campo = function (nome, tipo, valor, rot, extra) { return '<span class="campo c-' + nome + '" style="margin:0"><label class="rotulo" for="it-' + n + '-' + nome + '">' + rot + '</label><input id="it-' + n + '-' + nome + '" type="' + tipo + '" data-campo-item="' + nome + '" data-i="' + n + '" value="' + esc(valor) + '"' + (extra || '') + '></span>'; };
      html += '<div class="item-plano"><div class="item-topo"><strong>Item ' + (n + 1) + '</strong><button class="btn btn-discreto btn-p" type="button" data-acao="removerItem" data-i="' + n + '" aria-label="Remover o item ' + (n + 1) + '">' + icone('lixeira', 18) + 'Remover</button></div>' + campo('medicamento', 'text', i.medicamento, 'Medicamento', ' placeholder="Medicamento e dose"') + campo('instrucao', 'text', i.instrucao, 'Instrução', ' placeholder="Ex.: 1 comprimido"') +
        campo('horarios', 'text', i.horarios, 'Horários', ' placeholder="08:00;20:00"') + campo('inicio', 'date', i.inicio, 'Início') + campo('fim', 'date', i.fim, 'Fim') +
        campoDias(i, n) + campo('observacao', 'text', i.observacao, 'Observação do item (opcional)', ' placeholder="Ex.: semana 1"') +
        '</div>';
    });
    html += '</div>';
  }
  html += '<div class="campos-2 mt2"><div class="campo"><label class="rotulo" for="pl-obs">Observação para o paciente (aparece no app)</label><textarea id="pl-obs" data-campo-plano="observacao" rows="2">' + esc(pl.observacao) + '</textarea></div>' +
    '<div><div class="campo"><label class="rotulo" for="pl-receita">Receita válida até</label><input id="pl-receita" type="date" data-campo-plano="receita_valida_ate" value="' + esc(pl.receita_valida_ate) + '"></div>' +
    '<div class="campo"><label class="rotulo" for="pl-aviso">Aviso da receita (vazio = texto padrão)</label><input id="pl-aviso" data-campo-plano="aviso_receita" value="' + esc(pl.aviso_receita) + '" placeholder="Vale a receita entregue pela sua médica."></div></div></div>';
  if (pl.examesModelo.length) {
    html += '<div class="cartao cartao-interno" style="padding:16px"><div class="cartao-cabeca" style="margin-bottom:8px"><strong>Exames do modelo</strong><button class="btn btn-p" type="button" data-acao="pedirExamesModelo">Pedir estes exames</button></div>' + pl.examesModelo.map(function (e) { return '<div class="suave">' + esc(e.nome) + ' · ' + esc(e.preparo) + ' · prazo ' + e.dias_prazo + ' dias</div>'; }).join('') + '</div>';
  }
  var podePublicar = perfilPublica();
  html += '<div class="linha mt3"><button class="btn" type="button" data-acao="salvarRascunho">' + icone('documento', 16) + 'Salvar rascunho</button>' +
    '<span title="' + (podePublicar ? 'Publica e substitui o plano no ar' : 'Só a médica publica') + '"><button class="btn btn-destaque" type="button" data-acao="publicarPlano"' + (podePublicar ? '' : ' disabled aria-disabled="true"') + '>' + icone('check', 16) + 'Publicar</button></span>' +
    (podePublicar ? '' : '<span class="suave">Só a médica publica. Salve o rascunho e avise a médica.</span>') + '</div></section>';
  pintar(cont, html + historicoPlano(pl.historico));
}
function planoParaEnvio() {
  var pl = estado.plano;
  return {observacao: pl.observacao, aviso_receita: pl.aviso_receita, receita_valida_ate: pl.receita_valida_ate, itens: pl.itens.map(function (i) { return {medicamento: i.medicamento, instrucao: i.instrucao, horarios: i.horarios, inicio: i.inicio, fim: i.fim, dias_semana: i.dias_semana, observacao: i.observacao}; })};
}
function validarPlanoLocal() {
  var pl = estado.plano;
  for (var n = 0; n < pl.itens.length; n++) {
    var i = pl.itens[n];
    if (!i.medicamento.trim()) return 'Informe o medicamento do item ' + (n + 1) + '.';
    i.horarios = horariosTexto(i.horarios); var hs = i.horarios.split(';').filter(Boolean);
    if (!hs.length || hs.some(function (s) { return !/^([01]\d|2[0-3]):[0-5]\d$/.test(s); })) return 'Confira os horários do item ' + (n + 1) + '. Exemplo: 08:00;20:00.';
    if (!i.dias_semana) return 'Marque pelo menos um dia da semana no item ' + (n + 1) + '.';
    if (i.fim && i.inicio && i.fim < i.inicio) return 'No item ' + (n + 1) + ', o fim é anterior ao início.';
  }
  return '';
}
function salvarRascunho(btn, semAviso) {
  var erro = validarPlanoLocal(); if (erro) { toast(erro, 'atencao'); return Promise.reject({erro: 'plano_invalido', msg: erro, local: true}); }
  var retrato = retratoPlano();
  botaoCarregando(btn, true, 'Salvando...');
  return chamar('painelPlanoRascunho', estado.plano.id_paciente, planoParaEnvio()).then(function (plano) {
    if (estado.plano) { estado.plano.rascunhoId = plano.id_plano; estado.plano.sujo = false; estado.plano.retrato = retrato; estado.plano.aviso = ''; estado.plano.cartao.rascunho = plano; }
    if (!semAviso) toast('Rascunho salvo.', 'ok');
    return plano;
  }).finally(function () { botaoCarregando(btn, false); });
}

/* ============================================================
   15b. PUBLICAR: a médica confere o resumo e só então publica.
        O que vai ao ar é o rascunho gravado, identificado pela assinatura.
   ============================================================ */
function periodoItem(i) { return (i.inicio ? 'De ' + dataBR(i.inicio) : 'Desde já') + (i.fim ? ' até ' + dataBR(i.fim) : ', sem data para terminar'); }
/* Compara o rascunho com o plano que está no ar e devolve frases prontas: entra, sai, muda. */
function mudancasPlano(novo, atual) {
  if (!atual) return [{tipo: 'entra', texto: 'É o primeiro plano deste paciente.'}];
  var campos = [['instrucao', 'instrução', function (v) { return v; }], ['horarios', 'horários', horariosLegiveis], ['dias_semana', 'dias', diasLegiveis], ['inicio', 'início', dataBR], ['fim', 'fim', dataBR], ['observacao', 'observação', function (v) { return v; }]];
  var valor = function (i, c) { return c === 'horarios' ? horariosTexto(i[c]) : (c === 'dias_semana' ? ordemDias(i[c]) : String(i[c] || '')); };
  var chave = function (i) { return semAcento(i.medicamento).trim(); };
  var difere = function (a, b) { return campos.filter(function (c) { return valor(a, c[0]) !== valor(b, c[0]); }); };
  var velhos = (atual.itens || []).slice(), novos = [], lista = [], iguais = 0;
  (novo.itens || []).forEach(function (n) {
    for (var k = 0; k < velhos.length; k++) if (chave(velhos[k]) === chave(n) && !difere(velhos[k], n).length) { velhos.splice(k, 1); iguais++; return; }
    novos.push(n);
  });
  novos.forEach(function (n) {
    for (var k = 0; k < velhos.length; k++) if (chave(velhos[k]) === chave(n)) {
      var v = velhos.splice(k, 1)[0];
      lista.push({tipo: 'muda', texto: n.medicamento + ': ' + difere(v, n).map(function (c) { return c[1] + ' de "' + (c[2](v[c[0]]) || 'vazio') + '" para "' + (c[2](n[c[0]]) || 'vazio') + '"'; }).join('; ') + '.'});
      return;
    }
    lista.push({tipo: 'entra', texto: n.medicamento + ', ' + horariosLegiveis(n.horarios) + '.'});
  });
  velhos.forEach(function (v) { lista.push({tipo: 'sai', texto: v.medicamento + ', ' + horariosLegiveis(v.horarios) + (v.fim && v.fim < hojeISO() ? ' (já tinha terminado em ' + dataBR(v.fim) + ')' : '') + '.'}); });
  if ((novo.receita_valida_ate || '') !== (atual.receita_valida_ate || '')) lista.push({tipo: 'muda', texto: 'Validade da receita: de "' + (dataBR(atual.receita_valida_ate) || 'não informada') + '" para "' + (dataBR(novo.receita_valida_ate) || 'não informada') + '".'});
  if ((novo.observacao || '') !== (atual.observacao || '')) lista.push({tipo: 'muda', texto: 'Observação para o paciente: de "' + (atual.observacao || 'vazia') + '" para "' + (novo.observacao || 'vazia') + '".'});
  if ((novo.aviso_receita || '') !== (atual.aviso_receita || '')) lista.push({tipo: 'muda', texto: 'Aviso da receita: agora é "' + novo.aviso_receita + '".'});
  if (!lista.length) lista.push({tipo: 'igual', texto: 'Nada muda. O rascunho é igual ao plano atual.'});
  else if (iguais) lista.push({tipo: 'igual', texto: pluralizar(iguais, 'item continua igual', 'itens continuam iguais') + '.'});
  return lista;
}
/* Alertas da conferência. Funções puras: recebem o plano no ar, o rascunho e "agora" ("aaaa-mm-dd hh:mm") e não mexem na tela. */
function chaveNome(t) { return semAcento(t).replace(/\s+/g, ' ').trim(); }
/* "Medicamento A (10 mg)" → "Medicamento A": é o que diz se dois itens são o mesmo remédio. Mesma conta do servidor (nomeBaseRemedio_). */
function nomeBase(t) {
  t = String(t || '').trim(); var dose = t.search(/\d[\d.,\/]*\s*(mg|mcg|µg|ug|g|ml|ui|%)(?![a-z])/i), corte = dose > 0 ? dose : t.search(/[\s.,;:(\/]\d/);
  return (corte > 0 ? t.slice(0, corte) : t).replace(/[\s.,;:(\/\u2013\u2014-]+$/, '') || t;
}
function porNome(plano) {
  var g = {};
  ((plano && plano.itens) || []).forEach(function (i) { var k = chaveNome(nomeBase(i.medicamento)); (g[k] = g[k] || {nome: nomeBase(i.medicamento).replace(/\s+/g, ' ').trim(), itens: []}).itens.push(i); });
  return g;
}
function horasDe(i) { return horariosTexto(i.horarios).split(';').filter(Boolean); }
function valeNoDia(i, dia) { return (!i.inicio || i.inicio <= dia) && (!i.fim || i.fim >= dia) && (ordemDias(i.dias_semana) === 'todos' || ordemDias(i.dias_semana).split(';').indexOf(diaSemana(dia)) >= 0); }
/* Item que já está no plano em vigor (mesmo remédio e mesmo início): o tratamento já começou, as datas dele não mudam. */
function jaEstaNoAr(i, atual) { return ((atual && atual.itens) || []).some(function (a) { return chaveNome(a.medicamento) === chaveNome(i.medicamento) && (a.inicio || '') === (i.inicio || ''); }); }
/* Dias de [de, ate] em que o remédio seria pedido, só pelos dias da semana dos itens (as datas deles não contam). Olha 7 dias de cada ponta: o resto repete. */
function diasPedidos(itens, de, ate) {
  var pede = function (dia) { return itens.some(function (i) { var d = ordemDias(i.dias_semana); return d === 'todos' || d.split(';').indexOf(diaSemana(dia)) >= 0; }); }, lista = [], d, n;
  for (d = de, n = 0; d <= ate && n < 7; d = somarDias(d, 1), n++) if (pede(d)) lista.push(d);
  for (d = ate, n = 0; d >= de && n < 7; d = somarDias(d, -1), n++) if (pede(d) && lista.indexOf(d) < 0) lista.push(d);
  return lista.sort();
}
function emVigor(i, dia) { return !(i.inicio > dia) && !(i.fim && i.fim < dia); }
function etapaAtrasada(i, atual, hoje) { return !!i.inicio && !!i.fim && i.inicio < hoje && !jaEstaNoAr(i, atual); }
function alertasPlano(atual, novo, agora, janela) {
  var hoje = agora.slice(0, 10), hora = agora.slice(11, 16), amanha = somarDias(hoje, 1), lista = [], doNovo = porNome(novo), doAtual = porNome(atual);
  var juntar = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l.join(''); };
  var doses = function (g, dia) { return g ? g.itens.filter(function (i) { return valeNoDia(i, dia); }).reduce(function (l, i) { return l.concat(horasDe(i)); }, []).sort() : []; };
  var passou = function (h) { return h < hora; }, vem = function (h) { return h >= hora; };
  /* 1. etapa encurtada: item novo, com data para terminar, que já deveria ter começado */
  novo.itens.filter(function (i) { return etapaAtrasada(i, atual, hoje); }).forEach(function (i) {
    var resta = diferencaDias(hoje, i.fim) + 1;
    lista.push({tipo: 'etapa', texto: 'O início de ' + i.medicamento + ' é ' + dataCurta(i.inicio) + ' e hoje é ' + dataCurta(hoje) + '. ' + (resta > 0 ? 'Esta etapa terá só ' + pluralizar(resta, 'dia', 'dias') + ', em vez de ' + (diferencaDias(i.inicio, i.fim) + 1) + (horasDe(i).every(passou) ? ', e a dose de hoje já passou.' : '.') : 'Ela terminaria em ' + dataCurta(i.fim) + ' e não vai acontecer.')});
  });
  /* ... ou que começa hoje, depois do horário da dose */
  novo.itens.filter(function (i) { return i.inicio === hoje && etapaAtrasada(i, atual, amanha) && valeNoDia(i, hoje) && horasDe(i).every(passou); }).forEach(function (i) {
    var dias = diferencaDias(hoje, i.fim) + 1;
    lista.push({tipo: 'etapa', texto: 'O início de ' + i.medicamento + ' é hoje e ' + (horasDe(i).length > 1 ? 'as doses de hoje já passaram. ' : 'a dose de hoje já passou. ') + (dias > 1 ? 'Esta etapa terá só ' + pluralizar(dias - 1, 'dia', 'dias') + ', em vez de ' + dias + '.' : 'Ela era só hoje e não vai acontecer.')});
  });
  /* 2. a conta de hoje: o que o plano no ar já pediu mais o que o novo ainda vai pedir. A mais, é segunda dose; a menos, o paciente fica sem.
     `manter` é o remédio que o botão "Manter o item atual até o novo começar" conserta. */
  Object.keys(doNovo).forEach(function (k) {
    var g = doNovo[k], doDia = doses(doAtual[k], hoje), antes = doDia.filter(passou), restam = doDia.filter(vem), todas = doses(g, hoje), depois = todas.filter(vem);
    var demais = Math.min(antes.length + depois.length - todas.length, depois.length);
    if (demais > 0) lista.push({tipo: 'segunda', manter: k, texto: g.nome + ': o plano atual já pediu ' + (antes.length > 1 ? 'as doses' : 'a dose') + ' das ' + juntar(antes) + ' de hoje, e o plano novo pede outra hoje às ' + juntar(depois.slice(0, demais)) + '. ' + (restam.length ? 'Para não tomar uma dose a mais, deixe o item atual com fim hoje e o novo com início amanhã, ' : 'Para não tomar duas vezes no mesmo dia, comece o item novo amanhã, ') + dataCurta(amanha) + '.'});
    var futuros = g.itens.filter(function (i) { return i.inicio > hoje; }).map(function (i) { return i.inicio; }).sort(), valeHoje = g.itens.some(function (i) { return emVigor(i, hoje); });
    /* o plano no ar pede o remédio em algum dia entre amanhã e a véspera do novo (o item em uso ou uma etapa que ainda ia começar) */
    /* cada item do plano no ar, na primeira semana dele entre amanhã e a véspera do item novo (uma semana cobre os dias marcados) */
    var pediria = function () { return doAtual[k].itens.some(function (i) { for (var d = i.inicio > amanha ? i.inicio : amanha, n = 0; d < futuros[0] && n < 7; d = somarDias(d, 1), n++) if (valeNoDia(i, d)) return true; return false; }); };
    if (doAtual[k] && !valeHoje && futuros[0] > amanha && pediria()) {
      lista.push({tipo: 'falta', manter: k, texto: 'O plano novo só pede ' + g.nome + ' a partir de ' + dataCurta(futuros[0]) + '. Até lá, o paciente fica sem este remédio. Para não parar, deixe o item atual com fim em ' + dataCurta(somarDias(futuros[0], -1)) + '.'}); return;
    }
    /* o esperado para hoje: se o plano novo só começa depois, as doses do plano no ar; se já vale hoje, as dele, sem passar das de antes */
    var dele = futuros.reduce(function (n, d) { for (var q = 0, x = 0; x < 7 && !q; x++) q = doses(g, somarDias(d, x)).length; return Math.max(n, q); }, todas.length);
    var faltam = (valeHoje ? Math.min(doDia.length, dele) : futuros.length ? doDia.length : 0) - antes.length - depois.length;
    if (faltam > 0) lista.push({tipo: 'falta', manter: k, texto: 'Hoje o paciente fica sem ' + (faltam > 1 ? 'as doses' : 'a dose') + ' das ' + juntar(restam.filter(function (h) { return depois.indexOf(h) < 0; }).slice(-faltam)) + ' de ' + g.nome + '. Para manter ' + (faltam > 1 ? 'as' : 'a') + ' de hoje, deixe o item atual com fim hoje e o novo com início amanhã.'});
  });
  /* 3. o mesmo remédio duas vezes no mesmo dia e horário (o dia do fim também conta) */
  Object.keys(doNovo).forEach(function (k) {
    var g = doNovo[k], horas = g.itens.reduce(function (l, i) { return l.concat(horasDe(i)); }, []).filter(function (h, n, l) { return l.indexOf(h) === n; }).sort();
    horas.forEach(function (h) {
      var quantos = function (dia) { return g.itens.filter(function (i) { return valeNoDia(i, dia) && horasDe(i).indexOf(h) >= 0; }).length; }, dia = '';
      g.itens.map(function (i) { return i.inicio > hoje ? i.inicio : hoje; }).sort().forEach(function (d) { for (var n = 0; n < 7 && !dia; n++) if (quantos(somarDias(d, n)) > 1) dia = somarDias(d, n); });
      if (!dia) return;
      for (var n = 1, continua = false; n <= 7; n++) if (quantos(somarDias(dia, n)) > 1) continua = true;
      lista.push({tipo: 'repetido', texto: (continua ? 'A partir de ' : 'Em ') + dataCurta(dia) + ' há ' + quantos(dia) + ' doses de ' + g.nome + ' às ' + h + '. É isso mesmo?'});
    });
  });
  /* 3a. dois itens do mesmo remédio valendo no mesmo dia, em horários diferentes, quando o plano no ar só tinha um nesse dia.
     Pode ser de propósito (uma dose de manhã e outra à noite); o painel só pergunta, e só na primeira vez. O mesmo horário é o alerta 3. */
  Object.keys(doNovo).forEach(function (k) {
    var its = doNovo[k].itens, noAr = (doAtual[k] && doAtual[k].itens) || [], achou = null;
    for (var a = 0; a < its.length && !achou; a++) for (var b = a + 1; b < its.length && !achou; b++) {
      var x = its[a], y = its[b]; if (horasDe(x).some(function (h) { return horasDe(y).indexOf(h) >= 0; })) continue;
      var de = [x.inicio || hoje, y.inicio || hoje, hoje].sort()[2], ate = [x.fim || '9999-12-31', y.fim || '9999-12-31'].sort()[0];
      for (var d = de, n = 0; d <= ate && n < 60 && !achou; d = somarDias(d, 1), n++) {
        if (valeNoDia(x, d) && valeNoDia(y, d) && noAr.filter(function (i) { return valeNoDia(i, d); }).length < 2) achou = {dia: d, x: x, y: y, outro: [1, 2, 3, 4, 5, 6, 7].some(function (m) { var e = somarDias(d, m); return e <= ate && valeNoDia(x, e) && valeNoDia(y, e); })};
      }
    }
    if (achou) lista.push({tipo: 'juntos', texto: doNovo[k].nome + ': ' + (achou.outro ? 'a partir de ' + dataCurta(achou.dia) : 'em ' + dataCurta(achou.dia)) + ' o plano pede este remédio em dois itens no mesmo dia (' +
      achou.x.medicamento + ' às ' + juntar(horasDe(achou.x)) + ' e ' + achou.y.medicamento + ' às ' + juntar(horasDe(achou.y)) + '). É isso mesmo?'});
  });
  /* 3b. dias sem o remédio no meio do plano novo (as datas não encostam). O intervalo que começa hoje é o alerta 2, com botão. */
  Object.keys(doNovo).forEach(function (k) {
    var vivos = doNovo[k].itens.filter(function (i) { return !i.fim || i.fim >= hoje; }).map(function (i) { return {de: i.inicio > hoje ? i.inicio : hoje, ate: i.fim || '9999-12-31'}; }).sort(function (a, b) { return a.de < b.de ? -1 : a.de > b.de ? 1 : 0; });
    for (var n = 1, fim = vivos.length ? vivos[0].ate : ''; n < vivos.length; n++) {
      /* fim de semana de quem só toma de segunda a sexta não é pausa: conta o dia em que o remédio seria pedido */
      var semDose = fim !== '9999-12-31' && vivos[n].de > somarDias(fim, 1) ? diasPedidos(doNovo[k].itens, somarDias(fim, 1), somarDias(vivos[n].de, -1)) : [];
      if (semDose.length) {
        var de = semDose[0], ate = semDose[semDose.length - 1];
        lista.push({tipo: 'pausa', texto: doNovo[k].nome + ': o plano novo não pede este remédio ' + (de === ate ? 'em ' + dataCurta(de) : 'de ' + dataCurta(de) + ' a ' + dataCurta(ate)) + '. Se não for uma pausa, ajuste as datas.'});
        break;
      }
      if (vivos[n].ate > fim) fim = vivos[n].ate;
    }
  });
  /* 4. horário em que o app não manda lembrete (janela como "7h às 23h", de painelConfig) */
  var j = /(\d{1,2})\D+(\d{1,2})/.exec(janela || ''), fora = [];
  if (j) novo.itens.forEach(function (i) { if (!i.fim || i.fim >= hoje) horasDe(i).forEach(function (h) { if ((h < dois(+j[1]) + ':00' || h > dois(+j[2]) + ':00') && fora.indexOf(h) < 0) fora.push(h); }); });
  if (fora.length) lista.push({tipo: 'janela', texto: juntar(fora.sort()) + (fora.length > 1 ? ' ficam' : ' fica') + ' fora do horário de lembretes (' + janela + '): o app não vai avisar.'});
  /* 5. o que já se conferia: plano vazio, receita e fim no passado */
  if (!novo.itens.length) lista.push({tipo: 'vazio', texto: 'Este plano não tem nenhum remédio. O app não vai mandar lembretes de dose.'});
  if (!novo.receita_valida_ate) lista.push({tipo: 'receita', texto: 'A validade da receita não foi informada. O app não vai avisar quando ela estiver para vencer.'});
  else if (novo.receita_valida_ate < hoje) lista.push({tipo: 'receita', texto: 'A validade da receita já passou: ' + dataBR(novo.receita_valida_ate) + '.'});
  novo.itens.forEach(function (i) { if (i.fim && i.fim < hoje && !etapaAtrasada(i, atual, hoje)) lista.push({tipo: 'fim', texto: i.medicamento + ' tem data de fim no passado (' + dataBR(i.fim) + ').'}); });
  return lista;
}
/* Empurra os itens novos, inclusive as etapas seguintes, para a etapa mais atrasada começar em `hoje` (o dia de diaDeComecar).
   O que já está no ar não muda de data. Duas coisas acompanham a mudança, para não sobrar dia sem o remédio nem dia com ele em dobro:
   - o item que fica e dava lugar a um novo passa a terminar na véspera do novo;
   - nada passa por cima de uma etapa futura que já está no ar: o item novo (e o que fica) termina na véspera dela. */
/* Com `agora`, cada remédio anda no dia dele (hoje, se a dose da etapa atrasada ainda vem; senão amanhã), e o remédio sem etapa
   atrasada não anda: o que começa hoje e ainda tem dose por vir continua começando hoje. Sem `agora`, vale um dia só para todos. */
function itensParaHoje(atual, itens, hoje, agora) {
  if (!agora) return moverNoDia(atual, itens, hoje);
  var dias = diasDeMover(atual, itens, agora), chave = function (i) { return chaveNome(nomeBase(i.medicamento)); }, saida = itens.slice(), mudou = false;
  Object.keys(dias).forEach(function (k) {
    var pos = []; itens.forEach(function (i, n) { if (chave(i) === k) pos.push(n); });
    var doGrupo = pos.map(function (n) { return itens[n]; });
    moverNoDia(atual, doGrupo, dias[k]).forEach(function (i, j) { if (i !== doGrupo[j]) { saida[pos[j]] = i; mudou = true; } });
  });
  return mudou ? saida : itens;
}
/* Remédios que têm etapa atrasada (os mesmos dois casos do alerta 1) e o dia em que cada um recomeça. */
function diasDeMover(atual, itens, agora) {
  var hoje = agora.slice(0, 10), hora = agora.slice(11, 16), amanha = somarDias(hoje, 1), chave = function (i) { return chaveNome(nomeBase(i.medicamento)); }, dias = Object.create(null), visto = Object.create(null);
  itens.forEach(function (i) {
    var k = chave(i); if (visto[k]) return; visto[k] = true;
    var doGrupo = itens.filter(function (x) { return chave(x) === k; });
    var atrasado = doGrupo.some(function (x) { return etapaAtrasada(x, atual, hoje) || (x.inicio === hoje && etapaAtrasada(x, atual, amanha) && valeNoDia(x, hoje) && horasDe(x).every(function (h) { return h < hora; })); });
    if (atrasado) dias[k] = diaDeComecar(atual, doGrupo, agora);
  });
  return dias;
}
function moverNoDia(atual, itens, hoje) {
  var vespera = somarDias(hoje, -1), grupo = function (i) { return chaveNome(nomeBase(i.medicamento)); }, menor = function (a, b) { return b && b < a ? b : a; };
  /* véspera da próxima etapa do plano no ar (mesmo remédio) que começa depois do fim deste item; vazio se não há */
  var teto = function (i) {
    var prox = itens.filter(function (n) { return n !== i && jaEstaNoAr(n, atual) && n.inicio > vespera && n.inicio > i.fim && grupo(n) === grupo(i); }).map(function (n) { return n.inicio; }).sort()[0];
    return prox ? somarDias(prox, -1) : '';
  };
  var movidoEm = function (i, dias) {
    if (jaEstaNoAr(i, atual) || !i.inicio) return null;
    var n = Object.assign({}, i, {inicio: somarDias(i.inicio, dias), fim: i.fim ? menor(somarDias(i.fim, dias), teto(i)) : ''});
    return n.fim && n.fim < n.inicio ? null : n;   // não cabe antes da etapa que já está no ar: fica onde está
  };
  /* Quantos dias andar, POR REMÉDIO: o atraso da etapa mais atrasada dele que cabe depois de movida. Um remédio não empurra o outro
     (o que já começava hoje continua começando hoje), e a etapa que não cabe fica de fora da conta: senão cada clique empurraria
     os outros itens mais uma vez, sem nunca resolver a dela. */
  var diasDe = Object.create(null), algum = false;
  itens.forEach(function (i) {
    var k = grupo(i); if (k in diasDe) return;
    var atrasados = itens.filter(function (x) { return grupo(x) === k && etapaAtrasada(x, atual, hoje); }), dias = 0;
    while (atrasados.length) {
      dias = diferencaDias(atrasados.map(function (x) { return x.inicio; }).sort()[0], hoje);
      var cabem = atrasados.filter(function (x) { return movidoEm(x, dias); });
      if (cabem.length === atrasados.length) break;
      atrasados = cabem; dias = 0;
    }
    diasDe[k] = dias; algum = algum || dias > 0;
  });
  if (!algum) return itens;
  var movido = function (i) { var dias = diasDe[grupo(i)]; return dias ? movidoEm(i, dias) : null; };
  var encostado = function (i, n) { return i.fim >= somarDias(n.inicio, -1) || !diasPedidos(itens.filter(function (x) { return grupo(x) === grupo(i); }), somarDias(i.fim, 1), somarDias(n.inicio, -1)).length; };
  /* item que fica e ainda valia na véspera: se terminava encostado num item novo do mesmo remédio (ou em cima dele), passa a terminar na véspera do novo */
  var fimQueSegue = function (i) {
    var dias = diasDe[grupo(i)];
    if (!dias || !i.fim || i.fim < vespera) return '';
    var inicio = itens.filter(function (n) { return movido(n) && grupo(n) === grupo(i) && encostado(i, n) && i.fim < somarDias(n.inicio, dias); }).map(function (n) { return n.inicio; }).sort()[0];
    var fim = inicio ? menor(somarDias(inicio, dias - 1), teto(i)) : '';
    return fim > i.fim ? fim : '';
  };
  return itens.map(function (i) {
    if (jaEstaNoAr(i, atual)) { var fim = fimQueSegue(i); return fim ? Object.assign({}, i, {fim: fim}) : i; }
    return movido(i) || i;
  });
}
/* Dia em que a etapa mais atrasada cabe inteira: hoje, ou amanhã quando ela já começa hoje ou os horários de hoje dela já passaram. */
function diaDeComecar(atual, itens, agora) {
  var hoje = agora.slice(0, 10), amanha = somarDias(hoje, 1), etapas = itens.filter(function (i) { return etapaAtrasada(i, atual, amanha); }), primeiro = etapas.map(function (i) { return i.inicio; }).sort()[0];
  return primeiro < hoje && etapas.some(function (i) { return i.inicio === primeiro && horasDe(i).some(function (h) { return h >= agora.slice(11, 16); }); }) ? hoje : amanha;
}
/* Nos remédios de `nomes`, o plano no ar continua como está até a véspera do que vem depois, e o que muda e já valeria hoje começa amanhã.
   - Item do plano no ar que o rascunho tirou, trocou ou encurtou: vale até a véspera do próximo início do remédio, sem passar do fim que ele tem no ar. Sem próximo início, vale só hoje.
   - Item novo que já deveria ter começado: vai para amanhã, e as etapas novas seguintes andam junto. Se o rascunho mantém uma etapa futura do plano no ar, ela prende o calendário:
     aí o item novo só é encostado em amanhã.
   - Etapa futura do plano no ar não muda de data. Item que terminaria antes de começar sai (ele só valeria hoje, e hoje continua o plano no ar). */
function itensManterHoje(atual, itens, hoje, nomes) {
  var amanha = somarDias(hoje, 1), igual = function (a, b) { return jaEstaNoAr(a, {itens: [b]}) && horasDe(a).join() === horasDe(b).join() && ordemDias(a.dias_semana) === ordemDias(b.dias_semana); };
  return nomes.reduce(function (lista, nome) {
    var dele = function (i) { return chaveNome(nomeBase(i.medicamento)) === nome; };
    var soltos = ((atual && atual.itens) || []).filter(dele);   // do plano no ar; sobram aqui os que o rascunho não manteve
    var linhas = lista.map(function (i) {
      var par = null; if (dele(i)) for (var k = 0; k < soltos.length && !par; k++) if (igual(soltos[k], i)) par = soltos.splice(k, 1)[0];
      return {item: i, dele: dele(i), par: par, novo: dele(i) && !par && !jaEstaNoAr(i, atual)};
    });
    var muda = function (l) { return l.dele && !l.par; };
    var presa = linhas.some(function (l) { return l.par && l.item.inicio > hoje; });
    var primeiro = linhas.filter(function (l) { return l.novo; }).map(function (l) { return l.item.inicio; }).sort()[0], dias = !presa && primeiro && primeiro < amanha ? diferencaDias(primeiro, amanha) : 0;
    linhas.forEach(function (l) {
      var i = l.item; if (!muda(l)) return;
      if (dias && l.novo) l.item = Object.assign({}, i, {inicio: somarDias(i.inicio, dias), fim: i.fim ? somarDias(i.fim, dias) : ''});
      else if (!(i.inicio > hoje)) l.item = Object.assign({}, i, {inicio: amanha});
    });
    linhas = linhas.filter(function (l) { return !(muda(l) && l.item.fim && l.item.fim < l.item.inicio); });
    var proximo = linhas.filter(function (l) { return l.dele && l.item.inicio > hoje; }).map(function (l) { return l.item.inicio; }).sort()[0];
    var ate = function (a) { var limite = proximo ? somarDias(proximo, -1) : hoje; return a.fim && a.fim < limite ? a.fim : limite; };
    var valeAinda = function (a) { return !(a.fim && a.fim < hoje) && !(a.inicio > ate(a)); };
    linhas.forEach(function (l) { var a = l.par; if (a && l.item.fim && valeAinda(a) && l.item.fim < ate(a)) l.item = Object.assign({}, l.item, {fim: ate(a)}); });
    var mantidos = soltos.filter(valeAinda).map(function (a) { return Object.assign({}, a, {fim: ate(a)}); });
    lista = linhas.map(function (l) { return l.item; });
    var onde = lista.map(dele).indexOf(true);   // junto do item novo: na frente de tudo, mudaria o número dos outros para quem esconde os nomes
    return onde < 0 ? lista.concat(mantidos) : lista.slice(0, onde).concat(mantidos, lista.slice(onde));
  }, itens);
}
function modalPublicar(plano, pronto) {
  var atual = estado.plano.cartao.plano_atual, alertas = alertasPlano(atual, plano, agoraTexto(), estado.plano.janela);
  var etapas = alertas.filter(function (a) { return a.tipo === 'etapa'; }), doDia = alertas.filter(function (a) { return a.manter; }), aviso = function (a) { return '<div class="aviso mt1">' + esc(a.texto) + '</div>'; };
  var agora = agoraTexto(), dias = diasDeMover(atual, plano.itens, agora), quando = Object.keys(dias).map(function (k) { return dias[k]; }), moveAlgo = itensParaHoje(atual, plano.itens, '', agora) !== plano.itens;
  var comecar = quando.every(function (d) { return d === hojeISO(); }) ? 'hoje' : quando.every(function (d) { return d !== hojeISO(); }) ? 'amanhã' : 'hoje ou amanhã';
  var par = function (k, v) { return '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>'; };
  var rotulos = {entra: ['chip-ok', 'Entra'], sai: ['chip-erro', 'Sai'], muda: ['chip-atencao', 'Muda'], igual: ['', 'Igual']};
  abrirModal('Conferir e publicar', '<div id="publicar-resumo" tabindex="-1" autofocus aria-label="Resumo do plano"><p>Plano de <strong>' + esc(estado.plano.nome) + '</strong>. Confira tudo antes de publicar.</p>' +
    (pronto ? '<div class="aviso aviso-ok mt1">' + esc(pronto) + '</div>' : '') +
    (etapas.length && !moveAlgo ? etapas.map(aviso).join('') + '<p class="suave mt1">Este item não cabe antes da próxima etapa que já está no plano. Ajuste as datas dele na tela anterior.</p>' : '') +
    (etapas.length && moveAlgo ? etapas.map(aviso).join('') + '<div class="mt1"><button class="btn btn-secundario btn-quebra" type="button" data-acao="moverDatas">' + icone('calendario', 16) + 'Mover as datas para começar ' + comecar + '</button></div><p class="suave mt1">Muda o início e o fim dos itens novos do remédio atrasado, inclusive das etapas seguintes. O item que dá lugar a um novo passa a terminar na véspera dele. Os outros remédios e a validade da receita não mudam.</p>' : '') +
    (doDia.length ? doDia.map(aviso).join('') + '<div class="mt1"><button class="btn btn-secundario btn-quebra" type="button" data-acao="manterHoje" data-nomes="' + esc(JSON.stringify(doDia.map(function (a) { return a.manter; }))) + '">' + icone('calendario', 16) + 'Manter o item atual até o novo começar</button></div>' : '') +
    '<div id="publicar-erro" class="aviso aviso-erro mt1 oculto" role="alert"></div>' +
    alertas.filter(function (a) { return a.tipo !== 'etapa' && !a.manter; }).map(aviso).join('') +
    '<h3 class="mt2">O que muda' + (atual ? ' em relação ao plano no ar' : '') + '</h3><ul class="mudancas">' + mudancasPlano(plano, atual).map(function (m) { return '<li><span class="chip ' + rotulos[m.tipo][0] + '">' + rotulos[m.tipo][1] + '</span><span>' + esc(m.texto) + '</span></li>'; }).join('') + '</ul>' +
    '<h3 class="mt2">O que vai para o app</h3>' +
    (plano.itens.length ? plano.itens.map(function (i, n) {
      return '<section class="resumo-item"><h4>' + (n + 1) + '. ' + esc(i.medicamento) + '</h4><dl>' + par('Instrução', i.instrucao || 'Não informada') + par('Horários', horariosLegiveis(i.horarios)) + par('Dias', diasLegiveis(i.dias_semana)) + par('Início', i.inicio ? dataBR(i.inicio) : 'Hoje') + par('Fim', i.fim ? dataBR(i.fim) : 'Sem data para terminar') + (i.observacao ? par('Observação', i.observacao) : '') + '</dl></section>';
    }).join('') : '<p class="suave">Sem remédios neste plano.</p>') +
    '<section class="resumo-item"><h4>Receita e observação</h4><dl>' + par('Receita válida até', plano.receita_valida_ate ? dataBR(plano.receita_valida_ate) : 'Não informada') + par('Aviso da receita', plano.aviso_receita || AVISO_PADRAO) + par('Observação para o paciente', plano.observacao || 'Sem observação') + '</dl></section>' +
    '<p class="suave mt2">Ao publicar, este plano passa a valer agora no app do paciente' + (atual ? ' e o plano anterior vai para o histórico.' : '.') + '</p></div>' +
    '<div class="modal-rodape modal-rodape-fixo"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Voltar e corrigir</button><button class="btn btn-destaque" type="button" data-acao="publicarAgora" data-id="' + esc(plano.id_plano) + '" data-assinatura="' + esc(plano.assinatura) + '">' + icone('check', 16) + 'Publicar agora</button></div>', {grande: true});
}
/* Se a tela foi editada (ou ainda não há rascunho), salva primeiro; a assinatura é sempre a do rascunho conferido. */
function prepararPublicacao(btn) {
  if (!perfilPublica()) { toast('Só a médica publica.', 'atencao'); return; }
  var pl = estado.plano, ras = pl.cartao.rascunho;
  if (!pl.sujo && ras && ras.assinatura) { modalPublicar(ras); return; }
  salvarRascunho(btn, true).then(function (plano) { if (estado.plano === pl) { modalAbridor = {el: btn, seletor: '[data-acao="publicarPlano"]'}; modalPublicar(plano); } }).catch(function (e) { if (!e.local) mostrarErro(e); });
}
/* Enquanto um dos botões da conferência trabalha, os outros esperam: publicar no meio da mudança levaria as datas antigas. */
function travarConferencia(sim) { ['moverDatas', 'manterHoje', 'publicarAgora'].forEach(function (a) { var b = document.querySelector('[data-acao="' + a + '"]'); if (b) b.disabled = sim; }); }
/* As contas partem do rascunho gravado, que é o que está na janela (lá o início em branco já virou a data de hoje). */
function moverDatas(btn) {
  var cartao = estado.plano.cartao, antes = cartao.rascunho.itens, itens = itensParaHoje(cartao.plano_atual, antes, '', agoraTexto());
  /* diz a data de cada item que mudou */
  trocarItens(btn, itens, 'Datas mudadas: ' + itens.filter(function (i, n) { return i !== antes[n]; }).map(function (i) { return i.medicamento + (jaEstaNoAr(i, cartao.plano_atual) ? ' vai até ' + dataBR(i.fim) : i.inicio && i.inicio !== hojeISO() ? ' começa em ' + dataBR(i.inicio) : ' começa hoje'); }).join('; ') + '.');
}
function manterHoje(btn) {
  var cartao = estado.plano.cartao;
  trocarItens(btn, itensManterHoje(cartao.plano_atual, cartao.rascunho.itens, hojeISO(), JSON.parse(btn.dataset.nomes)), 'Pronto: o item atual continua até o novo começar.');
}
/* Salva o rascunho com os itens mudados e reabre a conferência com a assinatura nova. Se não salvar, a janela diz e nada muda. */
function trocarItens(btn, itens, pronto) {
  var pl = estado.plano, antes = pl.itens, aviso = document.getElementById('publicar-erro');
  pl.itens = itens.map(itemEditavel); aviso.classList.add('oculto'); travarConferencia(true);
  salvarRascunho(btn, true).then(function (plano) {
    if (estado.plano !== pl || estado.tela !== 'plano') return;
    desenharPlano(areaTela()); if (aviso.isConnected) modalPublicar(plano, pronto + ' Confira de novo antes de publicar.'); else toast(pronto, 'ok');
  }).catch(function (e) {
    var msg = 'Não deu para mudar as datas. ' + (e.msg || MSG_INTERNO); pl.itens = antes; travarConferencia(false);
    if (aviso.isConnected) { aviso.textContent = msg; aviso.classList.remove('oculto'); btn.focus({preventScroll: true}); } else toast(msg, 'erro');
  });
}
function publicarAgora(btn) {
  var id = estado.plano.id_paciente;
  travarConferencia(true); botaoCarregando(btn, true, 'Publicando...');
  chamar('painelPlanoPublicar', btn.dataset.id, btn.dataset.assinatura).then(function (pub) {
    estado.plano = null; var topo = estado.historico[estado.historico.length - 1];
    if (topo && topo.tela === 'paciente') estado.historico.pop();
    irPara('paciente', {id: id}, true); toast('Plano publicado.', 'ok');
  }).catch(function (e) {
    if (e.erro === 'rascunho_mudou' || e.erro === 'plano_invalido') {
      fecharModal(); estado.params.recarregar = true;
      estado.params.aviso = e.erro === 'rascunho_mudou' ? 'Este rascunho mudou desde que você abriu. A tela já mostra o rascunho atualizado. Confira de novo antes de publicar.' : 'Este rascunho já foi publicado ou não existe mais. A tela já mostra a situação atual.';
      renderizar(); toast(e.msg, 'atencao'); return;
    }
    botaoCarregando(btn, false); travarConferencia(false); mostrarErro(e);
  });
}

/* ============================================================
   16. TELAS DÚVIDAS E CONSULTAS
   ============================================================ */
function cartaoDuvida(d) {
  var html = '<section class="cartao" id="duv-' + esc(d.id_duvida) + '" tabindex="-1"><div class="cartao-cabeca"><div class="linha"><strong>' + esc(d.paciente_nome) + '</strong><span class="chip">' + esc(ROTULO_CATEGORIA[d.categoria] || d.categoria) + '</span>' + chip(d.status) + '</div><span class="suave">' + esc(dataHoraBR(d.criado_em)) + '</span></div><p class="bloco-texto">' + esc(d.texto) + '</p>';
  if (d.status === 'aberta' && somenteLeitura()) html += '<div class="linha"><span class="suave">Ainda sem resposta da clínica.</span><button class="btn btn-discreto btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(d.id_paciente) + '">Cartão do paciente</button></div>';
  else if (d.status === 'aberta') html += '<form data-form="responderDuvida" data-id="' + esc(d.id_duvida) + '" novalidate><div class="campo"><label class="rotulo" for="resp-' + esc(d.id_duvida) + '">Resposta ao paciente</label><textarea id="resp-' + esc(d.id_duvida) + '" name="resposta" data-duvida="' + esc(d.id_duvida) + '" rows="3" placeholder="Resposta administrativa, em linguagem simples.">' + esc(estado.respostas[d.id_duvida]) + '</textarea></div><div class="linha"><button class="btn" type="submit">Enviar resposta</button><button class="btn btn-discreto btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(d.id_paciente) + '">Cartão do paciente</button></div></form>';
  else if (d.resposta) html += '<div class="cartao cartao-interno" style="padding:12px 16px"><span class="suave">Resposta em ' + esc(dataHoraBR(d.respondido_em)) + '</span><p class="bloco-texto" style="margin:4px 0 0">' + esc(d.resposta) + '</p></div>';
  return html + '</section>';
}
function telaDuvidas(cont, params) {
  var filtro = params.filtro || 'abertas', epoca;
  return lerParaTela(cont, function () { epoca = memoria.epoca; return chamar('painelDuvidas', filtro); }).then(function (lista) {
    /* no desenho guardado dá para responder antes de esta lista chegar: se algo foi gravado nesse meio-tempo, ela já nasceu velha */
    if (epoca !== memoria.epoca && estado.sessao && areaTela() === cont) return telaDuvidas(cont, params);
    var html = '<div class="linha entre" style="margin-bottom:16px"><div class="abas"><button class="aba' + (filtro === 'abertas' ? ' ativa' : '') + '" type="button" aria-pressed="' + (filtro === 'abertas') + '" data-acao="filtroDuvidas" data-filtro="abertas">Abertas</button><button class="aba' + (filtro === 'todas' ? ' ativa' : '') + '" type="button" aria-pressed="' + (filtro === 'todas') + '" data-acao="filtroDuvidas" data-filtro="todas">Todas</button></div><span class="suave">Canal administrativo: agenda, documentos, renovação e outros. Nada clínico por aqui.</span></div>';
    if (!lista || !lista.length) html += '<div class="cartao vazio">Nenhuma dúvida ' + (filtro === 'abertas' ? 'aberta' : 'registrada') + '.</div>';
    /* dúvida que outra pessoa já respondeu não precisa mais do rascunho */
    var abertas = (lista || []).filter(function (d) { return d.status === 'aberta'; }).map(function (d) { return d.id_duvida; });
    Object.keys(estado.respostas).forEach(function (id) { if (abertas.indexOf(id) < 0) delete estado.respostas[id]; });
    html += (lista || []).map(cartaoDuvida).join('');
    /* quem já escrevia no desenho guardado continua no mesmo ponto do texto */
    var campo = document.activeElement, escrevia = campo && campo.dataset && campo.dataset.duvida && areaTela() === cont ? {id: campo.id, de: campo.selectionStart, ate: campo.selectionEnd} : null;
    pintar(cont, html);
    if (escrevia) { var novo = document.getElementById(escrevia.id); if (novo) { novo.focus({preventScroll: true}); novo.setSelectionRange(escrevia.de, escrevia.ate); } }
    if (params.foco) { var el = document.getElementById('duv-' + params.foco); if (el) { el.classList.add('cartao-g'); el.scrollIntoView({block: 'center'}); var ta = el.querySelector('textarea'); if (ta) ta.focus(); } }
  });
}
function telaConsultas(cont) {
  return lerParaTela(cont, function () { return chamar('painelConsultas'); }).then(function (lista) {
    var html = '<p class="suave">Pedidos de horário e consultas futuras. O aviso de 48 h e de 3 h sai pelo canal escolhido pelo paciente.</p>';
    if (!lista || !lista.length) html += '<div class="cartao vazio">Nenhum pedido ou consulta futura.</div>';
    (lista || []).forEach(function (c) {
      var ac = '';
      var bt = function (st, rot, cls) { return '<button class="btn ' + (cls || 'btn-secundario') + ' btn-p" type="button" data-acao="consultaStatus" data-id="' + esc(c.id_consulta) + '" data-status="' + st + '">' + rot + '</button>'; };
      var zap = function (tipo, rot) { return '<button class="btn btn-discreto btn-p" type="button" data-acao="whatsapp" data-tipo="' + tipo + '" data-id="' + esc(c.id_consulta) + '">' + icone('telefone', 16) + rot + '</button>'; };
      var feita = function (cls) { var dia = String(c.data_hora || '').slice(0, 10); return dia && dia <= hojeISO() ? bt('realizada', 'Realizada', cls) : ''; };
      if (c.status === 'pedido' || c.status === 'remarcar') ac = '<button class="btn btn-p" type="button" data-acao="confirmarConsulta" data-id="' + esc(c.id_consulta) + '" data-nome="' + esc(c.paciente_nome) + '" data-opcoes="' + esc(c.opcoes_pedidas) + '" data-obs="' + esc(c.observacao) + '">Confirmar horário</button>' + bt('cancelada', 'Cancelar');
      else if (c.status === 'confirmada') ac = bt('presenca_confirmada', 'Presença confirmada', 'btn') + bt('remarcar', 'Remarcar') + feita() + bt('cancelada', 'Cancelar') + zap('confirmar_consulta', 'Pedir confirmação') + zap('cobrar_confirmacao', 'Lembrar de confirmar');
      else ac = feita('btn') + bt('remarcar', 'Remarcar') + bt('cancelada', 'Cancelar');
      html += '<section class="cartao"><div class="cartao-cabeca"><div class="linha"><span class="tile tile-p ' + (c.status === 'pedido' || c.status === 'remarcar' ? 'tile-dourado' : '') + '">' + icone('calendario') + '</span><div><strong>' + esc(c.paciente_nome) + '</strong><br><span class="suave">' + (c.data_hora ? esc(dataHoraBR(c.data_hora)) : 'Sem data definida') + (c.opcoes_pedidas ? ' · pediu: ' + esc(c.opcoes_pedidas) : '') + (c.observacao ? ' · ' + esc(c.observacao) : '') + '</span></div></div>' + chip(c.status) + '</div><div class="linha">' + ac + '<button class="btn btn-discreto btn-p" type="button" data-acao="abrirPaciente" data-id="' + esc(c.id_paciente) + '">Cartão</button></div></section>';
    });
    pintar(cont, html);
  });
}
function avisarDiaDaSemana() {
  document.getElementById('cc-data').addEventListener('input', function () { document.getElementById('cc-dia').textContent = dataValida(this.value) ? dataLonga(this.value) : 'Escolha a data para ver o dia da semana.'; });
}
/* a clínica marca sem pedido do paciente; data e hora podem vir da sugestão de retorno, e continuam editáveis */
function modalNovaConsulta(id, nome, data, hora) {
  abrirModal('Marcar consulta · ' + nome, '<form data-form="salvarNovaConsulta" data-id="' + esc(id) + '" novalidate>' +
    '<div class="campos-2 mt2"><div class="campo"><label class="rotulo" for="cc-data">Data</label><input id="cc-data" name="data" type="date" required autofocus min="' + hojeISO() + '" value="' + esc(data) + '"><span class="ajuda" id="cc-dia" aria-live="polite">' + (data ? esc(dataLonga(data)) : 'Escolha a data para ver o dia da semana.') + '</span></div><div class="campo"><label class="rotulo" for="cc-hora">Hora</label><input id="cc-hora" name="hora" type="time" required value="' + esc(hora) + '"></div></div>' +
    '<div class="campo"><label class="rotulo" for="cc-obs">Observação (opcional)</label><input id="cc-obs" name="observacao" maxlength="300" placeholder="Ex.: retorno, trazer exames" value="' + (data ? 'Retorno' : '') + '"><span class="ajuda">O paciente vê este texto.</span></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Marcar consulta</button></div></form>');
  avisarDiaDaSemana();
}
function modalConfirmarConsulta(id, nome, opcoes, obs) {
  abrirModal('Confirmar horário · ' + nome, (opcoes ? '<div class="aviso aviso-neutro">O paciente pediu: ' + esc(opcoes) + (obs ? '<br>Observação do pedido: ' + esc(obs) : '') + '</div>' : '') + '<form data-form="salvarConfirmacao" data-id="' + esc(id) + '" novalidate>' +
    '<div class="campos-2 mt2"><div class="campo"><label class="rotulo" for="cc-data">Data</label><input id="cc-data" name="data" type="date" required autofocus min="' + hojeISO() + '"><span class="ajuda" id="cc-dia" aria-live="polite">Escolha a data para ver o dia da semana.</span></div><div class="campo"><label class="rotulo" for="cc-hora">Hora</label><input id="cc-hora" name="hora" type="time" required></div></div>' +
    '<div class="campo"><label class="rotulo" for="cc-obs">Observação (opcional)</label><input id="cc-obs" name="observacao" placeholder="Ex.: retorno, trazer exames"><span class="ajuda">O paciente vê este texto. Em branco, fica a observação do pedido.</span></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Confirmar consulta</button></div></form>');
  avisarDiaDaSemana();
}

/* ============================================================
   17. TELAS DICAS E FAQ, COMUNICADOS, CONFIGURAÇÕES
   ============================================================ */
function telaDicas(cont, params) {
  /* trocar de aba não espera o servidor: as duas listas vieram juntas quando a tela abriu. A busca de novo acontece do mesmo jeito. */
  if (params.troca && estado.cacheDicas && estado.cacheFaq) desenharDicas(cont, params);
  delete params.troca;
  return lerParaTela(cont, function () { return Promise.all([chamar('painelDicas'), chamar('painelFaq')]); }).then(function (r) {
    if (areaTela() !== cont) return;   /* a pessoa já saiu daqui, ou do painel: resposta atrasada não entra na memória */
    estado.cacheDicas = r[0] || []; estado.cacheFaq = r[1] || [];
    desenharDicas(cont, params);
  });
}
function desenharDicas(cont, params) {
  var aba = params.aba || 'dicas', dicas = estado.cacheDicas || [], faq = estado.cacheFaq || [];
  var html = '<div class="linha entre" style="margin-bottom:16px"><div class="abas"><button class="aba' + (aba === 'dicas' ? ' ativa' : '') + '" type="button" aria-pressed="' + (aba === 'dicas') + '" data-acao="abaDicas" data-aba="dicas">Dicas (' + dicas.length + ')</button><button class="aba' + (aba === 'faq' ? ' ativa' : '') + '" type="button" aria-pressed="' + (aba === 'faq') + '" data-acao="abaDicas" data-aba="faq">Perguntas frequentes (' + faq.length + ')</button></div>' +
    (aba === 'dicas' ? '<button class="btn" type="button" data-acao="editarDica">' + icone('mais', 16) + 'Nova dica</button>' : '<button class="btn" type="button" data-acao="editarFaq">' + icone('mais', 16) + 'Nova pergunta</button>') + '</div>';
  if (aba === 'dicas') {
    html += '<p class="suave">As dicas são liberadas ao paciente pelo dia da trilha, contado a partir do aceite do termo. Texto sem orientação clínica que substitua a médica.</p><div class="cartao" style="padding:12px"><div class="tabela">';
    dicas.forEach(function (d) { html += '<div class="tabela-linha cols-lista"><span><strong>' + esc(d.titulo) + '</strong> ' + chip(d.ativa === 'sim' ? 'ativo' : 'pausado', d.ativa === 'sim' ? 'Ativa' : 'Inativa') + '<br><span class="suave">' + esc(d.trilha) + ' · dia ' + esc(d.dia_liberacao) + ' · ' + esc(String(d.texto).slice(0, 110)) + (String(d.texto).length > 110 ? '...' : '') + '</span></span><button class="btn btn-secundario btn-p" type="button" data-acao="editarDica" data-id="' + esc(d.id_dica) + '">Editar</button></div>'; });
    html += '</div></div>';
  } else {
    html += '<div class="cartao" style="padding:12px"><div class="tabela">';
    faq.forEach(function (f) { html += '<div class="tabela-linha cols-lista"><span><strong>' + esc(f.pergunta) + '</strong> <span class="chip">' + esc(ROTULO_CATEGORIA[f.categoria] || f.categoria) + '</span> ' + chip(f.ativa === 'sim' ? 'ativo' : 'pausado', f.ativa === 'sim' ? 'Ativa' : 'Inativa') + '<br><span class="suave bloco-texto">' + esc(f.resposta) + '</span></span><button class="btn btn-secundario btn-p" type="button" data-acao="editarFaq" data-id="' + esc(f.id_faq) + '">Editar</button></div>'; });
    html += '</div></div>';
  }
  pintar(cont, html);
}
function modalDica(d) {
  d = d || {trilha: 'Começo do tratamento', dia_liberacao: 1, titulo: '', texto: '', ativa: 'sim'};
  abrirModal(d.id_dica ? 'Editar dica' : 'Nova dica', '<form data-form="salvarDica" data-id="' + esc(d.id_dica || '') + '" novalidate>' +
    '<div class="campos-2"><div class="campo"><label class="rotulo" for="dc-trilha">Trilha</label><input id="dc-trilha" name="trilha" value="' + esc(d.trilha) + '"></div><div class="campo"><label class="rotulo" for="dc-dia">Dia de liberação</label><input id="dc-dia" name="dia_liberacao" type="number" min="0" value="' + esc(d.dia_liberacao) + '"></div></div>' +
    '<div class="campo"><label class="rotulo" for="dc-titulo">Título</label><input id="dc-titulo" name="titulo" value="' + esc(d.titulo) + '" required autofocus></div>' +
    '<div class="campo"><label class="rotulo" for="dc-texto">Texto (2 a 4 frases)</label><textarea id="dc-texto" name="texto" rows="4">' + esc(d.texto) + '</textarea><span class="ajuda">Sem promessa de resultado e sem orientação clínica; assuntos de rotina e de organização.</span></div>' +
    '<div class="campo"><label class="toggle"><input type="checkbox" name="ativa"' + (d.ativa === 'sim' ? ' checked' : '') + '><span class="trilho"></span><span>Dica ativa</span></label></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Salvar</button></div></form>');
}
function modalFaq(f) {
  f = f || {categoria: 'agenda', ordem: (estado.cacheFaq || []).length + 1, pergunta: '', resposta: '', ativa: 'sim'};
  var opts = ['agenda', 'documentos', 'renovacao', 'outros'].map(function (c) { return '<option value="' + c + '"' + (f.categoria === c ? ' selected' : '') + '>' + esc(ROTULO_CATEGORIA[c]) + '</option>'; }).join('');
  abrirModal(f.id_faq ? 'Editar pergunta' : 'Nova pergunta', '<form data-form="salvarFaq" data-id="' + esc(f.id_faq || '') + '" novalidate>' +
    '<div class="campos-2"><div class="campo"><label class="rotulo" for="fq-cat">Categoria</label><select id="fq-cat" name="categoria">' + opts + '</select></div><div class="campo"><label class="rotulo" for="fq-ordem">Ordem</label><input id="fq-ordem" name="ordem" type="number" min="1" value="' + esc(f.ordem) + '"></div></div>' +
    '<div class="campo"><label class="rotulo" for="fq-perg">Pergunta</label><input id="fq-perg" name="pergunta" value="' + esc(f.pergunta) + '" required autofocus></div>' +
    '<div class="campo"><label class="rotulo" for="fq-resp">Resposta</label><textarea id="fq-resp" name="resposta" rows="4">' + esc(f.resposta) + '</textarea></div>' +
    '<div class="campo"><label class="toggle"><input type="checkbox" name="ativa"' + (f.ativa === 'sim' ? ' checked' : '') + '><span class="trilho"></span><span>Pergunta ativa</span></label></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Salvar</button></div></form>');
}
function situacaoComunicado(c) {
  if (!ehSim(c.ativo)) return {classe: '', rotulo: 'Desligado'};
  return c.vigente ? {classe: 'chip-ok', rotulo: 'No ar'} : {classe: 'chip-atencao', rotulo: 'Vencido'};
}
function telaComunicados(cont) {
  return lerParaTela(cont, function () { return chamar('painelComunicados'); }).then(function (lista) {
    var leitura = somenteLeitura();
    var html = '<p class="suave">Os comunicados no ar aparecem na tela Hoje de todos os pacientes ativos.' + (leitura ? '' : ' Não escreva nome de paciente nem assunto clínico.') + '</p>';
    if (!lista || !lista.length) html += '<div class="cartao vazio">Nenhum comunicado ainda.' + (leitura ? '' : ' Use "Novo comunicado" para avisar sobre recesso, mudança de horário ou novo telefone.') + '</div>';
    (lista || []).forEach(function (c) {
      var s = situacaoComunicado(c), ligado = ehSim(c.ativo), venceu = !!c.expira_em && String(c.expira_em).slice(0, 10) < hojeISO();
      var botao = ligado ? '<button class="btn btn-secundario btn-p" type="button" data-acao="comunicadoStatus" data-id="' + esc(c.id_comunicado) + '" data-ativo="nao">Desligar</button>'
        : '<button class="btn btn-p" type="button" data-acao="comunicadoStatus" data-id="' + esc(c.id_comunicado) + '" data-ativo="sim"' + (venceu ? ' disabled' : '') + '>Ligar de novo</button>';
      html += '<section class="cartao' + (c.vigente ? '' : ' apagado') + '" aria-label="' + esc(c.titulo) + '"><div class="cartao-cabeca"><div class="linha crescer" style="flex-wrap:nowrap"><span class="tile tile-p ' + (c.vigente ? 'tile-dourado' : 'tile-neutro') + '">' + icone('megafone') + '</span><h3>' + esc(c.titulo) + '</h3></div><span class="chip ' + s.classe + '">' + s.rotulo + '</span></div>' +
        '<p class="bloco-texto">' + esc(c.texto) + '</p><div class="linha entre"><span class="suave">Publicado por ' + esc(c.publicado_por_nome || c.publicado_por || 'usuário não informado') + ' em ' + esc(dataHoraBR(c.publicado_em)) + '<br>' + (c.expira_em ? (venceu ? 'Valeu até ' : 'Vale até ') + esc(dataBR(c.expira_em)) : 'Sem data para sair') + (venceu && !leitura ? '. Para avisar de novo, publique outro comunicado.' : '') + '</span>' + botao + '</div></section>';
    });
    pintar(cont, html);
  });
}
function modalComunicado() {
  abrirModal('Novo comunicado', '<form data-form="salvarComunicado" novalidate>' +
    '<div class="campo"><label class="rotulo" for="cm-titulo">Título</label><input id="cm-titulo" name="titulo" maxlength="120" required autofocus placeholder="Ex.: Recesso de fim de ano"></div>' +
    '<div class="campo"><label class="rotulo" for="cm-texto">Texto</label><textarea id="cm-texto" name="texto" rows="4" maxlength="1500" required></textarea></div>' +
    '<div class="campo"><label class="rotulo" for="cm-exp">Fica no app até (vazio = sem data para sair)</label><input id="cm-exp" name="expira_em" type="date" min="' + hojeISO() + '" value="' + somarDias(hojeISO(), 15) + '"></div>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Publicar comunicado</button></div></form>');
}
function telaConfig(cont) {
  return chamar('painelConfig').then(function (c) {
    var rotJan = {doses: 'Lembretes de dose', avisos: 'Outros avisos', resumo_email: 'Resumo por e-mail'}, jan = c.janelas || {};
    var linhas = [['Nome do app', c.nome_app], ['Clínica', c.nome_clinica], ['Médica', c.nome_medica], ['Registro profissional', c.crm_texto], ['WhatsApp da clínica', telefoneBR(c.whatsapp_clinica)], ['Prazo de resposta das dúvidas', c.prazo_resposta_duvidas],
      ['Agenda', c.modo_agenda === 'pedido_contato' ? 'O paciente pede o horário e a clínica confirma' : c.modo_agenda], ['Endereço da página do paciente', c.url_pagina_paciente || 'Dentro do próprio app'], ['Robô do Telegram', c.telegram_bot ? '@' + String(c.telegram_bot).replace(/^@/, '') : 'Ainda não configurado']]
      .concat(Object.keys(jan).map(function (k) { return [rotJan[k] || k, jan[k]]; })).concat([['Envio de e-mails', {sim: 'Ligado', simular: 'Demonstração: nada sai de verdade'}[c.enviar_emails] || 'Desligado: a opção E-mail fica apagada para o paciente']]);
    pintar(cont, '<section class="cartao cartao-g"><div class="cartao-cabeca"><h2>Configurações do app</h2><span class="suave">Só para leitura. Para mudar, fale com a Tutela Tech.</span></div><div class="dados-2">' + linhas.map(function (l) { return '<div class="dado"><span class="chave">' + esc(l[0]) + '</span><span class="valor">' + esc(l[1] || 'Não informado') + '</span></div>'; }).join('') + '</div></section>' +
      '<section class="cartao"><h3>Sobre o painel</h3><p class="suave mt1">Versão ' + VERSAO_PAINEL + (DEMO ? DEMO.sobre : '') + '. O app não é prontuário, não faz teleconsulta, não prescreve e não usa IA para responder paciente.</p></section>');
  });
}

/* Conta do usuário: trocar senha e sair */
function modalUsuario() {
  var u = estado.usuario || {};
  abrirModal('Sua conta', '<div class="linha"><span class="avatar avatar-g" aria-hidden="true">' + esc(inicialNome(u.nome)) + '</span><div><strong>' + esc(u.nome) + '</strong><br><span class="suave">' + esc(rotuloPerfil(u.perfil)) + '</span></div></div>' +
    '<div class="pilha mt2"><button class="btn btn-secundario" type="button" data-acao="trocarSenha">' + icone('chave', 18) + 'Trocar senha</button><button class="btn btn-secundario" type="button" data-acao="sair">' + icone('saida', 18) + 'Sair</button></div>');
}
function modalSenha() {
  var campo = function (id, nome, rot, ac, extra) { return '<div class="campo"><label class="rotulo" for="' + id + '">' + rot + '</label><input id="' + id + '" name="' + nome + '" type="password" autocomplete="' + ac + '" required' + (extra || '') + '></div>'; };
  abrirModal('Trocar senha', '<form data-form="salvarSenha" novalidate><input type="text" name="usuario" autocomplete="username" value="' + esc((estado.usuario && estado.usuario.login) || '') + '" hidden>' +
    campo('ts-atual', 'atual', 'Senha atual', 'current-password', ' autofocus') + campo('ts-nova', 'nova', 'Senha nova', 'new-password') + '<p class="suave">De 8 a 64 caracteres, diferente da atual.</p>' + campo('ts-repetir', 'repetir', 'Repita a senha nova', 'new-password') +
    '<div id="ts-aviso" class="aviso aviso-erro oculto" role="alert"></div><p class="suave">Depois da troca, os outros aparelhos em que você entrou precisam entrar de novo.' + (DEMO ? DEMO.senha : '') + '</p>' +
    '<div class="modal-rodape"><button class="btn btn-secundario" type="button" data-acao="fecharModal">Cancelar</button><button class="btn" type="submit">Trocar senha</button></div></form>');
}
function salvarSenha(form, btn) {
  /* a senha não passa por trim: espaço também conta */
  var atual = form.atual.value, nova = form.nova.value, aviso = document.getElementById('ts-aviso');
  aviso.classList.add('oculto'); ['ts-atual', 'ts-nova', 'ts-repetir'].forEach(function (id) { limparErroCampo(document.getElementById(id)); });
  if (!atual) { erroCampo('ts-atual', 'Digite a senha atual.'); return; }
  if (nova.length < 8 || nova.length > 64 || nova === atual) { erroCampo('ts-nova', 'A senha nova precisa ter de 8 a 64 caracteres e ser diferente da atual.'); return; }
  if (nova !== form.repetir.value) { erroCampo('ts-repetir', 'As duas senhas novas estão diferentes.'); return; }
  botaoCarregando(btn, true, 'Trocando...');
  chamar('painelSenhaTrocar', atual, nova).then(function () { fecharModal(); toast('Senha trocada.', 'ok'); }).catch(function (e) {
    botaoCarregando(btn, false);
    if (e.erro === 'credenciais_invalidas') erroCampo('ts-atual', 'A senha atual não confere.');
    else if (e.erro === 'senha_fraca') erroCampo('ts-nova', e.msg);
    else if (e.erro === 'bloqueado') { aviso.textContent = e.msg; aviso.classList.remove('oculto'); }
    else mostrarErro(e);
  });
}

/* ============================================================
   18. AÇÕES (cliques delegados), FORMULÁRIOS E INICIALIZAÇÃO
   ============================================================ */
var acoes = {
  navegar: function (el) { var tela = el.dataset.tela; var params = {}; if (el.dataset.foco) params.foco = el.dataset.foco; podeSair(function () { if (tela === 'pacientes') estado.busca = ''; irPara(tela, params); }); },
  voltar: function () { podeSair(voltar); },
  irFila: function (el) {
    var alvo = el.dataset.tipo ? document.getElementById('fila-' + el.dataset.tipo) : document.getElementById('fila-titulo');
    if (!alvo) { toast('Nada pendente aqui.', 'ok'); return; }
    alvo.scrollIntoView({block: 'start', behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); alvo.focus({preventScroll: true});
  },
  menuUsuario: function () { modalUsuario(); },
  trocarSenha: function () { modalSenha(); },
  recarregar: function () { renderizar(); },
  fecharModal: function () { tentarFecharModal(); },
  continuarNaJanela: function () { continuarNaJanela(); },
  descartarModal: function () { fecharModal(); },
  menuMais: function () {
    var itens = TELAS.filter(function (t) { return !t.inferior; }).map(function (t) { return '<button class="btn btn-secundario" type="button" data-acao="navegar" data-tela="' + t.id + '" style="width:100%;justify-content:flex-start">' + icone(t.icone, 18) + esc(t.titulo) + '</button>'; }).join('');
    abrirModal('Mais', '<div style="display:flex;flex-direction:column;gap:8px">' + itens + '<button class="btn btn-secundario" type="button" data-acao="trocarSenha" style="width:100%;justify-content:flex-start">' + icone('chave', 18) + 'Trocar senha</button><button class="btn btn-discreto" type="button" data-acao="sair" style="width:100%;justify-content:flex-start">' + icone('saida', 18) + 'Sair</button></div>');
  },
  sair: function (el) { podeSair(function () {
    var sessao = estado.sessao; botaoCarregando(el, true, 'Saindo...');
    chamar('painelSair').catch(function () {}).then(function () { botaoCarregando(el, false); if (estado.sessao && estado.sessao !== sessao) return; /* já entrou outra pessoa */ limparSessao(); fecharModal(); limparTrabalho(); estado.tela = 'inicio'; mostrarEntrar(); });
  }, true); },
  abrirPaciente: function (el) { var id = el.dataset.id; podeSair(function () { irPara('paciente', {id: id}); }); },
  novoPaciente: function () { modalNovoPaciente(); },
  novoConvite: function (el) {
    confirmar('Novo convite', 'Use para ativar o app em outro aparelho. O convite anterior deixa de valer. Se o paciente já tem PIN, ele continua o mesmo.', 'Gerar convite').then(function (sim) {
      if (!sim) return;
      chamar('painelConviteNovo', el.dataset.id).then(function (c) { toast('Convite gerado.', 'ok'); modalConvite(el.dataset.nome, c); if (estado.tela === 'paciente') renderizar(true); }).catch(mostrarErro);
    });
  },
  redefinirPin: function (el) {
    var id = el.dataset.id, nome = el.dataset.nome;
    confirmar('Redefinir PIN', 'O PIN atual e os aparelhos deixam de valer. Vai ser criado um convite novo para enviar.', 'Redefinir PIN').then(function (sim) {
      if (!sim) return;
      chamar('painelPinRedefinir', id).then(function (c) { toast('PIN redefinido.', 'ok'); modalConvite(nome, c); if (estado.tela === 'paciente') renderizar(true); }).catch(mostrarErro);
    });
  },
  copiar: function (el) { copiarTexto(el.dataset.texto); },
  whatsapp: function (el) {
    botaoCarregando(el, true, 'Preparando...');
    chamar('painelMensagemWhatsapp', el.dataset.tipo, el.dataset.id).then(modalWhatsapp).catch(mostrarErro).finally(function () { botaoCarregando(el, false); });
  },
  /* O servidor não tem mensagem pronta para lembrete que não saiu: o texto é montado aqui, sem falar de remédio. */
  whatsappLembrete: function (el) {
    botaoCarregando(el, true, 'Preparando...');
    chamar('painelPacienteCartao', el.dataset.id).then(function (d) {
      var p = d.paciente, cel = String(ehSim(p.menor) && p.responsavel_celular ? p.responsavel_celular : p.celular || '').replace(/\D/g, '');
      var texto = 'Olá, ' + primeiroNome(p.nome) + '! Aqui é da clínica. O aviso de hoje do app pode não ter chegado até você. Abra o app para conferir o seu dia. Se precisar, é só responder aqui.';
      modalWhatsapp({texto: texto, link_whatsapp: cel ? 'https://wa.me/' + (cel.length <= 11 ? '55' : '') + cel + '?text=' + encodeURIComponent(texto) : ''});
    }).catch(mostrarErro).finally(function () { botaoCarregando(el, false); });
  },
  statusPaciente: function (el) {
    var st = el.dataset.status, id = el.dataset.id;
    var seguir = st === 'encerrado' ? confirmar('Encerrar acompanhamento', 'O paciente perde o acesso ao app. Os dados ficam até a exclusão. Continuar?', 'Encerrar', true) :
      st === 'ativo' ? confirmar('Reativar acompanhamento', el.dataset.aviso, 'Reativar') : Promise.resolve(true);
    seguir.then(function (sim) { if (!sim) return; botaoCarregando(el, true); chamar('painelPacienteStatus', id, st).then(function () { toast('Situação atualizada.', 'ok'); renderizar(true); }).catch(function (e) { botaoCarregando(el, false); mostrarErro(e); }); });
  },
  reabrirPaciente: function (el) {
    var id = el.dataset.id, nome = el.dataset.nome;
    confirmar('Reabrir acompanhamento', 'O paciente volta como convidado: aceita o termo de novo, cria outro PIN e escolhe outra vez os lembretes e o que compartilha. O plano antigo não volta sozinho: ele vira um rascunho, para você conferir e publicar. Vai ser criado um convite novo para enviar.', 'Reabrir acompanhamento').then(function (sim) {
      if (!sim) return;
      botaoCarregando(el, true);
      chamar('painelPacienteStatus', id, 'ativo').then(function () {
        toast('Acompanhamento reaberto.', 'ok');
        return chamar('painelConviteNovo', id).then(function (c) { modalConvite(nome, c); }).catch(mostrarErro).then(function () { if (estado.tela === 'paciente') renderizar(true); });
      }).catch(function (e) { botaoCarregando(el, false); mostrarErro(e); });
    });
  },
  exportar: function (el) {
    botaoCarregando(el, true, 'Gerando...');
    chamar('painelPacienteExportar', el.dataset.id).then(function (d) { baixarJson('dados-' + el.dataset.id + '-' + hojeISO() + '.json', d); toast('Arquivo gerado.' + (d.aviso_tomadas ? ' ' + d.aviso_tomadas : ''), 'ok'); }).catch(mostrarErro).finally(function () { botaoCarregando(el, false); });
  },
  excluir: function (el) { modalExcluir(el.dataset.id, el.dataset.nome); },
  comunicadoStatus: function (el) {
    var ativo = el.dataset.ativo; botaoCarregando(el, true);
    chamar('painelComunicadoStatus', el.dataset.id, ativo).then(function () { toast(ativo === 'sim' ? 'Comunicado no ar.' : 'Comunicado desligado.', 'ok'); renderizar(true); }).catch(function (e) { botaoCarregando(el, false); mostrarErro(e); });
  },
  editarPlano: function (el) { estado.plano = null; irPara('plano', {id: el.dataset.id}); },
  /* a mesma tela, para quem só lê: desenharPlano mostra o plano, o rascunho e o histórico, sem campos */
  verPlano: function (el) { estado.plano = null; irPara('plano', {id: el.dataset.id}); },
  aplicarModelo: function (el) {
    var m = estado.plano.modelos[+el.dataset.i]; if (!m) return;
    if (estado.plano.itens.length && !el.dataset.certo) {
      confirmar('Usar este modelo?', 'Os itens que estão na tela são trocados pelos do modelo. O plano publicado só muda quando você publicar.', 'Usar modelo').then(function (sim) { if (sim) { el.dataset.certo = '1'; acoes.aplicarModelo(el); } });
      return;
    }
    estado.plano.modeloNome = m.nome; estado.plano.observacao = m.observacao || ''; estado.plano.aviso_receita = m.aviso_receita || '';
    estado.plano.receita_valida_ate = m.dias_receita ? somarDias(hojeISO(), +m.dias_receita) : '';
    estado.plano.itens = (m.itens || []).map(function (i) { return {medicamento: i.medicamento, instrucao: i.instrucao, horarios: horariosTexto(i.horarios), inicio: i.inicio || hojeISO(), fim: i.fim || '', dias_semana: i.dias_semana || 'todos', observacao: i.observacao || ''}; });
    estado.plano.examesModelo = (m.exames || []).slice(); estado.plano.sujo = true;
    desenharPlano(areaTela()); toast('Modelo aplicado. Ajuste os itens e salve o rascunho.', 'ok');
  },
  adicionarItem: function () { estado.plano.itens.push(itemVazio()); estado.plano.sujo = true; desenharPlano(areaTela()); var ult = document.querySelector('[data-campo-item="medicamento"][data-i="' + (estado.plano.itens.length - 1) + '"]'); if (ult) ult.focus(); },
  removerItem: function (el) { estado.plano.itens.splice(+el.dataset.i, 1); estado.plano.sujo = true; desenharPlano(areaTela()); document.querySelector('[data-acao="adicionarItem"]').focus(); },
  salvarRascunho: function (el) { salvarRascunho(el).then(function () { if (estado.tela !== 'plano') return; estado.params.recarregar = true; renderizar(); }).catch(function (e) { if (!e.local) mostrarErro(e); }); },
  publicarPlano: function (el) { prepararPublicacao(el); },
  publicarAgora: function (el) { publicarAgora(el); },
  moverDatas: function (el) { moverDatas(el); },
  manterHoje: function (el) { manterHoje(el); },
  pedirExamesModelo: function (el) {
    var id = estado.plano.id_paciente, lista = estado.plano.examesModelo;
    botaoCarregando(el, true, 'Pedindo...');
    lista.reduce(function (p, e) { return p.then(function () { return chamar('painelExameNovo', id, {nome: e.nome, preparo: e.preparo, prazo: e.prazo || somarDias(hojeISO(), +e.dias_prazo || 30), observacao: ''}); }); }, Promise.resolve())
      .then(function () { toast(pluralizar(lista.length, 'exame pedido', 'exames pedidos') + '.', 'ok'); estado.plano.examesModelo = []; desenharPlano(areaTela()); }).catch(function (e) { botaoCarregando(el, false); mostrarErro(e); });
  },
  novoExame: function (el) { modalNovoExame(el.dataset.id); },
  exameStatus: function (el) {
    var st = el.dataset.status, id = el.dataset.id;
    var seguir = st === 'cancelado' ? confirmar('Cancelar exame', 'O exame sai da lista de pendências do paciente. Continuar?', 'Cancelar exame', true) :
      st === 'feito' ? confirmar('Marcar exame como feito', el.dataset.exame + ', de ' + el.dataset.nome + '. O exame sai das pendências com a data de hoje. Se foi engano, dá para desfazer no cartão do paciente.', 'Marcar como feito') : Promise.resolve(true);
    seguir.then(function (sim) { if (!sim) return; botaoCarregando(el, true); chamar('painelExameStatus', id, st).then(function (x) { toast(st === 'pedido' ? 'Desfeito. O exame voltou para ' + (ROTULO_STATUS[x.status] || x.status).toLowerCase() + '.' : 'Exame atualizado.', 'ok'); renderizar(true); }).catch(function (e) { botaoCarregando(el, false); mostrarErro(e); }); });
  },
  filtroDuvidas: function (el) { irPara('duvidas', {filtro: el.dataset.filtro}, true); },
  novaConsulta: function (el) { modalNovaConsulta(el.dataset.id, el.dataset.nome, el.dataset.data, el.dataset.hora); },
  confirmarConsulta: function (el) { modalConfirmarConsulta(el.dataset.id, el.dataset.nome, el.dataset.opcoes, el.dataset.obs); },
  consultaStatus: function (el) {
    var st = el.dataset.status, id = el.dataset.id;
    var seguir = st === 'cancelada' ? confirmar('Cancelar consulta', 'Marcar esta consulta como cancelada?', 'Cancelar consulta', true) : Promise.resolve(true);
    seguir.then(function (sim) { if (!sim) return; botaoCarregando(el, true); chamar('painelConsultaStatus', id, st).then(function (c) { toast('Consulta atualizada.', 'ok'); renderizar(true); if (c.aviso_whatsapp) modalWhatsapp(c.aviso_whatsapp, true); }).catch(function (e) { botaoCarregando(el, false); mostrarErro(e); }); });
  },
  abaDicas: function (el) { irPara('dicas', {aba: el.dataset.aba, troca: true}, true); },
  editarDica: function (el) { var d = el.dataset.id ? (estado.cacheDicas || []).filter(function (x) { return x.id_dica === el.dataset.id; })[0] : null; modalDica(d); },
  editarFaq: function (el) { var f = el.dataset.id ? (estado.cacheFaq || []).filter(function (x) { return x.id_faq === el.dataset.id; })[0] : null; modalFaq(f); },
  novoComunicado: function () { modalComunicado(); }
};
var formularios = {
  salvarPacienteNovo: function (form, btn) { salvarPacienteNovo(form, btn); },
  salvarSenha: function (form, btn) { salvarSenha(form, btn); },
  excluirPaciente: function (form, btn) {
    if (semAcento(form.confirma.value).trim() !== semAcento(primeiroNome(form.dataset.nome))) { erroCampo('exc-nome', 'O nome digitado não confere. Nada foi apagado.'); return; }
    botaoCarregando(btn, true, 'Excluindo...');
    chamar('painelPacienteExcluir', form.dataset.id).then(function () { estado.historico = []; estado.busca = ''; irPara('pacientes', {}, true); toast('Paciente excluído.', 'ok'); }).catch(function (e) { botaoCarregando(btn, false); mostrarErro(e); });
  },
  salvarExame: function (form, btn) {
    var d = dadosFormulario(form); if (!d.nome) { erroCampo('ex-nome', 'Informe o nome do exame.'); return; }
    botaoCarregando(btn, true);
    chamar('painelExameNovo', form.dataset.id, d).then(function () { toast('Exame pedido.', 'ok'); fecharModal(); renderizar(true); }).catch(function (e) { botaoCarregando(btn, false); mostrarErro(e); });
  },
  responderDuvida: function (form, btn) {
    var resposta = dadosFormulario(form).resposta; if (resposta.length < 2) { erroCampo(form.resposta.id, 'Escreva a resposta.'); return; }
    botaoCarregando(btn, true);
    var mostrar = function (d) {
      delete estado.respostas[d.id_duvida];
      var cartao = document.getElementById('duv-' + d.id_duvida); if (!cartao) return;
      cartao.outerHTML = filtrado(cartaoDuvida(d)); /* só este cartão muda: quem já escreve outra resposta não é interrompido */
      if (document.activeElement === document.body) document.getElementById('duv-' + d.id_duvida).focus({preventScroll: true});
    };
    chamar('painelDuvidaResponder', form.dataset.id, resposta).then(function (d) { toast('Resposta enviada.', 'ok'); mostrar(d); }).catch(function (e) {
      botaoCarregando(btn, false); mostrarErro(e);
      /* outra pessoa respondeu antes: o cartão passa a mostrar a resposta que o paciente recebeu */
      if (e.erro === 'duvida_respondida') chamar('painelDuvidas', 'todas').then(function (l) { l.filter(function (d) { return d.id_duvida === form.dataset.id; }).forEach(mostrar); }).catch(mostrarErro);
    });
  },
  salvarNovaConsulta: function (form, btn) {
    var d = dadosFormulario(form);
    if (!dataValida(d.data) || !/^\d{2}:\d{2}$/.test(d.hora)) { erroCampo(dataValida(d.data) ? 'cc-hora' : 'cc-data', 'Informe a data e a hora.'); return; }
    botaoCarregando(btn, true);
    chamar('painelConsultaNova', form.dataset.id, d.data + ' ' + d.hora, d.observacao).then(function (c) {
      fecharModal(); toast('Consulta marcada para ' + dataHoraBR(c.data_hora) + '.', 'ok'); renderizar(true); if (c.aviso_whatsapp) modalWhatsapp(c.aviso_whatsapp, 'nova');
    }).catch(function (e) { botaoCarregando(btn, false); if (e.erro === 'data_invalida' || e.erro === 'consulta_repetida') erroCampo(d.data === hojeISO() || e.erro === 'consulta_repetida' ? 'cc-hora' : 'cc-data', e.msg); else mostrarErro(e); });
  },
  salvarConfirmacao: function (form, btn) {
    var d = dadosFormulario(form);
    if (!dataValida(d.data) || !/^\d{2}:\d{2}$/.test(d.hora)) { erroCampo(dataValida(d.data) ? 'cc-hora' : 'cc-data', 'Informe a data e a hora.'); return; }
    botaoCarregando(btn, true);
    chamar('painelConsultaConfirmar', form.dataset.id, d.data + ' ' + d.hora, d.observacao).then(function (c) {
      fecharModal(); toast('Consulta confirmada para ' + dataHoraBR(c.data_hora) + '.', 'ok'); renderizar(true); if (c.aviso_whatsapp) modalWhatsapp(c.aviso_whatsapp, true);
    }).catch(function (e) { botaoCarregando(btn, false); if (e.erro === 'data_invalida' || e.erro === 'consulta_repetida') erroCampo(d.data === hojeISO() || e.erro === 'consulta_repetida' ? 'cc-hora' : 'cc-data', e.msg); else mostrarErro(e); });
  },
  salvarDica: function (form, btn) {
    var d = dadosFormulario(form); if (form.dataset.id) d.id_dica = form.dataset.id;
    if (!d.titulo) { erroCampo('dc-titulo', 'Escreva o título.'); return; }
    if (!d.texto) { erroCampo('dc-texto', 'Escreva o texto.'); return; }
    botaoCarregando(btn, true);
    chamar('painelDicaSalvar', d).then(function () { toast('Dica salva.', 'ok'); fecharModal(); renderizar(true); }).catch(function (e) { botaoCarregando(btn, false); mostrarErro(e); });
  },
  salvarFaq: function (form, btn) {
    var d = dadosFormulario(form); if (form.dataset.id) d.id_faq = form.dataset.id;
    if (!d.pergunta) { erroCampo('fq-perg', 'Escreva a pergunta.'); return; }
    if (!d.resposta) { erroCampo('fq-resp', 'Escreva a resposta.'); return; }
    botaoCarregando(btn, true);
    chamar('painelFaqSalvar', d).then(function () { toast('Pergunta salva.', 'ok'); fecharModal(); renderizar(true); }).catch(function (e) { botaoCarregando(btn, false); mostrarErro(e); });
  },
  salvarComunicado: function (form, btn) {
    var d = dadosFormulario(form); if (!d.titulo) { erroCampo('cm-titulo', 'Escreva o título.'); return; }
    if (!d.texto) { erroCampo('cm-texto', 'Escreva o texto.'); return; }
    if (d.expira_em && d.expira_em < hojeISO()) { erroCampo('cm-exp', 'Escolha hoje ou uma data futura.'); return; }
    botaoCarregando(btn, true);
    chamar('painelComunicadoNovo', {titulo: d.titulo, texto: d.texto, expira_em: d.expira_em}).then(function () { toast('Comunicado publicado.', 'ok'); fecharModal(); renderizar(true); }).catch(function (e) { botaoCarregando(btn, false); mostrarErro(e); });
  }
};
/* Toda ação e todo formulário passam por aqui. Quem só lê não roda o que é de escrita, mesmo que o botão tenha escapado na tela. */
function despachar(el, e) {
  var nome = el.dataset.acao, fn = acoes[nome]; if (!fn) return;
  e.preventDefault();
  if (!acaoLiberada(nome)) { toast(MSG_SOMENTE_LEITURA, 'atencao'); return; }
  fn(el, e);
}
function despacharFormulario(form, e) {
  var nome = form.dataset.form, fn = formularios[nome];
  e.preventDefault();
  if (!fn) return;
  if (!formularioLiberado(nome)) { toast(MSG_SOMENTE_LEITURA, 'atencao'); return; }
  fn(form, form.querySelector('button[type="submit"]'));
}
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-acao]'); if (!el || el.disabled) return;
  despachar(el, e);
});
document.addEventListener('keydown', function (e) {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-acao]')) { e.preventDefault(); despachar(e.target, e); }
});
document.addEventListener('submit', function (e) {
  var form = e.target.closest('form[data-form]'); if (!form) return;
  despacharFormulario(form, e);
});
var temporizadorBusca = null;
document.addEventListener('input', function (e) {
  var el = e.target;
  limparErroCampo(el);
  if (el.dataset.campoDias !== undefined && estado.plano) {
    var linha = estado.plano.itens[+el.dataset.i]; linha.escolher = el.value === 'escolher';
    if (linha.escolher) { if (linha.dias_semana === 'todos') linha.dias_semana = 'seg;ter;qua;qui;sex;sab;dom'; } else linha.dias_semana = el.value;
    estado.plano.sujo = true; desenharPlano(areaTela()); var volta = document.getElementById(el.id); if (volta) volta.focus(); return;
  }
  if (el.dataset.dia && estado.plano) {
    var dias = Object.keys(NOMES_DIAS).filter(function (d) { var c = document.getElementById('it-' + el.dataset.i + '-d-' + d); return c && c.checked; });
    var item = estado.plano.itens[+el.dataset.i]; item.escolher = true; item.dias_semana = dias.length === 7 ? 'todos' : dias.join(';'); estado.plano.sujo = true; return;
  }
  if (el.dataset.duvida) { estado.respostas[el.dataset.duvida] = el.value; return; }
  if (el.id === 'busca-pacientes') {
    /* filtra na hora a lista que já está na página; se ela tem mais de um minuto (tela esquecida aberta), busca de novo por trás */
    estado.busca = el.value; clearTimeout(temporizadorBusca);
    if (memoria.pacientes) desenharPacientes(areaTela());
    /* com a tela ainda carregando, a lista que está chegando já sai filtrada */
    if (document.getElementById('conteudo').getAttribute('aria-busy') === 'true') return;
    if (!memoria.pacientes || Math.abs(Date.now() - memoria.pacientesEm) > SEGUNDOS_LISTA_NOVA * 1000) temporizadorBusca = setTimeout(function () { if (estado.tela === 'pacientes') telaPacientes(areaTela()).catch(mostrarErro); }, 250);
    return;
  }
  if (el.dataset.campoItem && estado.plano) { var it = estado.plano.itens[+el.dataset.i]; if (it) { it[el.dataset.campoItem] = el.value; estado.plano.sujo = true; } return; }
  if (el.dataset.campoPlano && estado.plano) { estado.plano[el.dataset.campoPlano] = el.value; estado.plano.sujo = true; }
});
document.getElementById('form-entrar').addEventListener('submit', function (e) {
  e.preventDefault();
  var login = valorCampo('entrar-login'), senha = document.getElementById('entrar-senha').value, btn = document.getElementById('entrar-botao'), erro = document.getElementById('entrar-erro');
  erro.classList.add('oculto');
  if (!login || !senha) { erro.textContent = 'Informe o usuário e a senha.'; erro.classList.remove('oculto'); return; }
  botaoCarregando(btn, true, 'Entrando...');
  chamar('painelEntrar', login, senha).then(function (d) {
    gravarSessao(d.sessao, d.usuario); document.getElementById('entrar-senha').value = '';
    /* o Início já veio na resposta (d.resumo): abre sem chamar o painelResumo. Sem ele (null), a tela busca como antes. */
    mostrarApp(); estado.historico = []; irPara('inicio', d.resumo && typeof d.resumo === 'object' ? {resumo: d.resumo} : {}, true);
  }).catch(function (e) { erro.textContent = e.msg || MSG_INTERNO; erro.classList.remove('oculto'); }).finally(function () { botaoCarregando(btn, false); });
});
(function iniciar() {
  document.querySelector('[data-acao="fecharModal"][aria-label="Fechar"]').innerHTML = icone('fechar');
  carregarSessao();
  if (estado.sessao && estado.usuario) { mostrarApp(); irPara('inicio', {}, true); }
  else mostrarEntrar();
})();
