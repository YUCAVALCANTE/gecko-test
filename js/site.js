// Site da ementa · idioma PT/EN, pausa das animações, mapa dos mundos, painel animado e revelação ao rolar.
// Mesmo código em todos os sites de ementa da Code Fauna; a identidade de cada jogo fica em css/tema.css.
(function () {
  'use strict';
  var raiz = document.documentElement;
  var CHAVE_IDIOMA = 'code-fauna-idioma';            // mesma chave do hub: a escolha vale para a coleção
  var CHAVE_MOV = 'code-fauna-ementa-movimento';
  function ler(k, p) { try { return localStorage.getItem(k) || p; } catch (e) { return p; } }
  function gravar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var sistema = window.matchMedia('(prefers-reduced-motion: reduce)');
  function parado() { return sistema.matches || raiz.dataset.movimento === 'parado'; }

  /* ---------- Idioma ---------- */
  var idioma = 'pt';
  function definirIdioma(l) {
    idioma = l === 'en' ? 'en' : 'pt';
    raiz.lang = idioma === 'en' ? 'en' : 'pt-BR';
    document.querySelectorAll('[data-pt]').forEach(function (el) { el.textContent = el.getAttribute('data-' + idioma); });
    document.querySelectorAll('[data-aria-pt]').forEach(function (el) { el.setAttribute('aria-label', el.getAttribute('data-aria-' + idioma)); });
    document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === idioma)); });
    var t = document.body.getAttribute('data-titulo-' + idioma); if (t) document.title = t;
    gravar(CHAVE_IDIOMA, idioma);
  }
  document.querySelectorAll('[data-set-lang]').forEach(function (b) {
    b.addEventListener('click', function () { definirIdioma(b.dataset.setLang); });
  });

  /* ---------- Pausar animações ---------- */
  var bMov = document.querySelector('[data-ajuste="movimento"]');
  function aplicarMov(v) {
    if (v === 'parado') raiz.dataset.movimento = 'parado'; else delete raiz.dataset.movimento;
    if (bMov) bMov.setAttribute('aria-pressed', String(v === 'parado'));
    painel();
  }
  if (bMov) bMov.addEventListener('click', function () {
    var v = raiz.dataset.movimento === 'parado' ? 'normal' : 'parado';
    gravar(CHAVE_MOV, v); aplicarMov(v);
  });

  /* ---------- Mapa da jornada: um mundo aberto por vez, o guia pula a cada troca ---------- */
  raiz.classList.add('js');
  var placa = document.getElementById('placa');
  var mapa = document.querySelector('[data-mapa]');
  var botoes = Array.prototype.slice.call(document.querySelectorAll('.no'));
  var dets = Array.prototype.slice.call(document.querySelectorAll('.m-det'));
  var balao = document.querySelector('[data-balao]');
  var estreito = window.matchMedia('(max-width: 880px)');
  var atual = 1;
  function abrir(n, foco) {
    n = Math.max(1, Math.min(dets.length, n)); atual = n;
    botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.mundo === n)); });
    dets.forEach(function (d) {
      var ativo = +d.dataset.mundo === n;
      d.hidden = !ativo;
      if (ativo && !parado()) { d.classList.remove('entra'); void d.offsetWidth; d.classList.add('entra'); }
    });
    if (balao) balao.textContent = (n < 10 ? '0' : '') + n;
    if (placa && !parado()) { placa.classList.remove('troca'); void placa.offsetWidth; placa.classList.add('troca'); }
    posicionar();
    if (foco && estreito.matches && placa) placa.scrollIntoView({ block: 'nearest', behavior: parado() ? 'auto' : 'smooth' });
  }
  function posicionar() {
    if (!placa || !mapa) return;
    if (estreito.matches && !mapa.classList.contains('mapa-celular')) {
      var li = botoes[atual - 1] && botoes[atual - 1].parentNode;
      if (li && placa.parentNode !== li) li.appendChild(placa);
    } else if (placa.parentNode !== mapa) mapa.appendChild(placa);
  }
  botoes.forEach(function (b) { b.addEventListener('click', function () { abrir(+b.dataset.mundo, true); }); });
  document.querySelectorAll('[data-passo]').forEach(function (b) {
    b.addEventListener('click', function () { abrir(atual + (+b.dataset.passo)); var bt = botoes[atual - 1]; if (bt) bt.focus({ preventScroll: estreito.matches }); });
  });
  if (estreito.addEventListener) estreito.addEventListener('change', posicionar);
  if (dets.length) abrir(1);

  /* ---------- Pergunta para jogar: achar os sinais, depois decidir ---------- */
  document.querySelectorAll('[data-pergunta="achar"]').forEach(function (pg) {
    var total = +pg.dataset.total;
    var partes = Array.prototype.slice.call(pg.querySelectorAll('.pg-parte'));
    var ops = Array.prototype.slice.call(pg.querySelectorAll('.pg-op'));
    var fala = pg.querySelector('[data-fala] span'), conta = pg.querySelector('[data-conta]');
    var decide = pg.querySelector('[data-decide]'), fim = pg.querySelector('[data-fim]');
    var comeco = { pt: fala.dataset.pt, en: fala.dataset.en };
    // guarda os dois idiomas na fala, para a troca PT/EN continuar funcionando
    function dizer(pt, en) { fala.setAttribute('data-pt', pt); fala.setAttribute('data-en', en); fala.textContent = idioma === 'en' ? en : pt; }
    function achados() { return partes.filter(function (b) { return b.dataset.sinal === '1' && b.getAttribute('aria-pressed') === 'true'; }).length; }
    partes.forEach(function (b) {
      b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', 'true');
        b.querySelector('.pg-marca').hidden = false; b.querySelector('.pg-porque').hidden = false;
        conta.textContent = achados();
        dizer(b.dataset.dizPt, b.dataset.dizEn);
        if (achados() === total) decide.hidden = false;
      });
    });
    ops.forEach(function (b) {
      b.addEventListener('click', function () {
        if (!fim.hidden) return;
        dizer(b.dataset.dizPt, b.dataset.dizEn);
        if (b.dataset.certa === '1') { b.classList.add('certa'); b.querySelector('.pg-marca').hidden = false; ops.forEach(function (o) { if (o !== b) o.setAttribute('aria-disabled', 'true'); }); fim.hidden = false; }
        else b.setAttribute('aria-disabled', 'true');
      });
    });
    pg.querySelector('[data-denovo]').addEventListener('click', function () {
      partes.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.querySelector('.pg-marca').hidden = true; b.querySelector('.pg-porque').hidden = true; });
      ops.forEach(function (b) { b.removeAttribute('aria-disabled'); b.classList.remove('certa'); b.querySelector('.pg-marca').hidden = true; });
      conta.textContent = '0'; decide.hidden = true; fim.hidden = true; dizer(comeco.pt, comeco.en);
      partes[0].focus({ preventScroll: true }); pg.scrollIntoView({ block: 'start', behavior: parado() ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Pergunta em rodadas: uma situação de cada vez ---------- */
  document.querySelectorAll('[data-pergunta="rodadas"]').forEach(function (pg) {
    var rodadas = Array.prototype.slice.call(pg.querySelectorAll('[data-rodada]'));
    var fala = pg.querySelector('[data-fala] span'), fim = pg.querySelector('[data-fim]');
    var comeco = { pt: fala.dataset.pt, en: fala.dataset.en };
    var motivo = pg.querySelector('[data-fala-motivo] span'), reacao = pg.querySelector('[data-certo-pt]').dataset;
    function escrever(el, pt, en) { el.setAttribute('data-pt', pt); el.setAttribute('data-en', en); el.textContent = idioma === 'en' ? en : pt; }
    function dizer(pt, en, motivoPt, motivoEn) { escrever(motivo, motivoPt || '', motivoEn || ''); escrever(fala, pt, en); }
    function mostrar(k, foco) {
      rodadas.forEach(function (r, i) { r.hidden = i !== k; });
      if (foco) { rodadas[k].querySelector('h4').focus({ preventScroll: true }); rodadas[k].scrollIntoView({ block: 'nearest', behavior: parado() ? 'auto' : 'smooth' }); }
    }
    rodadas.forEach(function (r, k) {
      var ops = Array.prototype.slice.call(r.querySelectorAll('.pg-op')), segue = r.querySelector('[data-segue]');
      ops.forEach(function (b) {
        b.addEventListener('click', function () {
          if (r.dataset.feita) return;
          b.querySelector('.pg-porque').hidden = false;
          if (b.dataset.certa === '1' && k === rodadas.length - 1) dizer(reacao.acabouPt, reacao.acabouEn, b.dataset.dizPt, b.dataset.dizEn);
          else if (b.dataset.certa === '1') dizer(reacao.certoPt, reacao.certoEn, b.dataset.dizPt, b.dataset.dizEn);
          else dizer(reacao.erradoPt, reacao.erradoEn, b.dataset.dizPt, b.dataset.dizEn);
          if (b.dataset.certa !== '1') { b.setAttribute('aria-disabled', 'true'); return; }
          r.dataset.feita = '1';
          b.classList.add('certa'); b.querySelector('.pg-marca').hidden = false;
          ops.forEach(function (o) { if (o !== b) o.setAttribute('aria-disabled', 'true'); });
          if (k < rodadas.length - 1) segue.hidden = false; else fim.hidden = false;
        });
      });
      segue.addEventListener('click', function () { dizer(comeco.pt, comeco.en); mostrar(k + 1, true); });
    });
    pg.querySelector('[data-denovo]').addEventListener('click', function () {
      rodadas.forEach(function (r) {
        delete r.dataset.feita; r.querySelector('[data-segue]').hidden = true;
        r.querySelectorAll('.pg-op').forEach(function (b) { b.removeAttribute('aria-disabled'); b.classList.remove('certa'); b.querySelector('.pg-marca').hidden = true; b.querySelector('.pg-porque').hidden = true; });
      });
      fim.hidden = true; dizer(comeco.pt, comeco.en); mostrar(0, true);
    });
  });

  /* ---------- Painel animado do topo: as linhas aparecem uma a uma ---------- */
  var linhas = Array.prototype.slice.call(document.querySelectorAll('.w-linhas li'));
  var timer = null, passo = 0, MAX = 4;
  function painel() {
    clearTimeout(timer);
    if (!linhas.length) return;
    if (parado()) { linhas.forEach(function (li, i) { li.hidden = i >= MAX; li.classList.remove('entrando'); }); return; }
    linhas.forEach(function (li) { li.hidden = true; });
    passo = 0;
    (function proximo() {
      var visiveis = linhas.filter(function (li) { return !li.hidden; });
      if (visiveis.length >= MAX) visiveis[0].hidden = true;
      var li = linhas[passo % linhas.length];
      li.hidden = false; li.classList.remove('entrando'); void li.offsetWidth; li.classList.add('entrando');
      li.parentNode.appendChild(li);
      passo++;
      timer = setTimeout(proximo, passo < 3 ? 450 : 2100);
    })();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else painel(); });

  /* ---------- Revelar ao rolar ---------- */
  var alvos = document.querySelectorAll('.revela');
  if ('IntersectionObserver' in window && !parado()) {
    raiz.classList.add('com-revela');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('visivel'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    alvos.forEach(function (el, i) { el.style.setProperty('--d', (i % 4) * 90 + 'ms'); io.observe(el); });
  }

  /* ---------- Início ---------- */
  var pedido = new URLSearchParams(location.search).get('lang');
  definirIdioma(pedido || ler(CHAVE_IDIOMA, null) || ((navigator.language || 'pt').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en'));
  aplicarMov(ler(CHAVE_MOV, 'normal'));
  if (sistema.addEventListener) sistema.addEventListener('change', painel);
})();
