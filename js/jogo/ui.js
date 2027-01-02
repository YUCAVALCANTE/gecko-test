// Gecko.test: peças de tela (HTML e SVG sem innerHTML; o texto do conteúdo nunca vira HTML).
import { t, tx, L } from './i18n.js';

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

export const limpar = el => {
  el.replaceChildren();
  return { append: (...k) => { el.append(...k.flat(Infinity).filter(x => x != null && x !== false)); return el; } };
};

// Texto do conteúdo com **destaque** e `código` (nada de HTML vindo do JSON)
export function rico(o, tag = 'p', attrs = {}) {
  const el = h(tag, attrs);
  let colar = null; // código seguido de pontuação: os dois ficam juntos, sem a vírgula órfã no começo da linha
  String(tx(o)).split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(p => {
    if (colar && p) {
      const m = p.match(/^[,.;:!?)\]]+/);
      if (m) { colar.append(m[0]); colar.classList.add('com-pont'); p = p.slice(m[0].length); }
    }
    colar = null;
    if (/^\*\*[^*]+\*\*$/.test(p)) el.append(h('strong', {}, p.slice(2, -2)));
    else if (/^`[^`]+`$/.test(p)) { colar = h('span', { class: 'sem-quebra' }, h('code', {}, p.slice(1, -1))); el.append(colar); }
    else if (p) el.append(p);
  });
  return el;
}

// Texto em blocos: linhas que começam com "- " viram uma lista; as outras, parágrafos
export function ricoBlocos(o, attrs = {}) {
  const linhas = String(tx(o)).split('\n'), el = h('div', attrs);
  let ul = null;
  for (const ln of linhas) {
    if (/^- /.test(ln)) { if (!ul) el.append(ul = h('ul', { class: 'lista-ideia' })); ul.append(rico(ln.slice(2), 'li')); }
    else if (ln.trim()) { ul = null; el.append(rico(ln, 'p')); }
  }
  return el;
}

const QUEM = { gecko: 'quemGecko', juno: 'quemJuno', iris: 'quemIris' };
export const nomeQuem = q => t(QUEM[q] || 'quemGecko');
export const retrato = (quem, classe = '') => h('img', { class: `retrato ${classe}`, src: `img/retrato-${quem}.webp`, alt: '', width: 72, height: 72 });

// Fala de um personagem: o retrato impresso em riso e uma ficha de papel ao lado
export const CORPO = { gecko: ['gecko-corpo.webp', 560, 760], juno: ['juno-corpo.webp', 560, 300], iris: ['iris-corpo.webp', 1060, 320] };
export function fala(quem, ...conteudo) {
  const src = `retrato-${CORPO[quem] ? quem : 'gecko'}.webp`, w = 110, ht = 110;
  return h('div', { class: `fala fala-${quem}` }, h('img', { class: 'fala-corpo', src: `img/${src}`, alt: '', width: w, height: ht }), h('div', { class: 'fala-lamina' }, h('p', { class: 'fala-quem' }, nomeQuem(quem)), ...conteudo));
}

export const numeroBR = n => String(n).replace('.', L(',', '.'));

// rodapé comum das telas fora da missão
export const rodape = () => h('footer', { class: 'rodape' },
  h('p', {}, t('rodape')),
  // o mesmo rodapé do jogo, da ementa, das aulas e da 404
  h('p', { class: 'links' }, h('a', { href: '/code-fauna/' }, L('Todos os jogos da Code Fauna', 'All Code Fauna games')), h('a', { href: 'ementa/' }, t('ementa')),
    h('a', { href: 'https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/gecko-test.md' }, L('Documento de design (GDD)', 'Design document (GDD)')), h('a', { href: 'https://github.com/YUCAVALCANTE/gecko-test' }, t('codigo')),
    h('a', { href: '/code-fauna/privacidade/' }, t('privacidade')), h('a', { href: '/code-fauna/termos/' }, t('termosUso'))));
