// Site da ementa · idioma PT/EN, pausa das animações, filtro da ementa, painel animado e revelação ao rolar.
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

  /* ---------- Filtro da ementa ---------- */
  document.querySelectorAll('[data-filtro]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.filtro;
      document.querySelectorAll('[data-filtro]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      document.querySelectorAll('.mundo').forEach(function (li) { li.hidden = !(f === 'todos' || li.dataset.ato === f); });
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

  /* ---------- Linha da jornada acompanha a rolagem ---------- */
  var atos = document.querySelector('.atos');
  function progresso() {
    if (!atos) return;
    var r = atos.getBoundingClientRect(), vh = window.innerHeight;
    atos.style.setProperty('--progresso', Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35))).toFixed(3));
  }
  window.addEventListener('scroll', progresso, { passive: true });
  window.addEventListener('resize', progresso);

  /* ---------- Início ---------- */
  var pedido = new URLSearchParams(location.search).get('lang');
  definirIdioma(pedido || ler(CHAVE_IDIOMA, null) || ((navigator.language || 'pt').toLowerCase().indexOf('pt') === 0 ? 'pt' : 'en'));
  aplicarMov(ler(CHAVE_MOV, 'normal'));
  progresso();
  if (sistema.addEventListener) sistema.addEventListener('change', painel);
})();
