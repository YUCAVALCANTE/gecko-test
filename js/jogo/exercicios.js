// Gecko.test: os tipos de exercício. Cada um monta a sua área e sabe conferir a própria resposta.
//   escolha     uma opção certa entre três ou quatro (rádio nativo, com o porquê de cada opção)
//   multipla    marcar todas as opções que valem (caixas de marcar)
//   classificar pôr cada item num grupo (um grupo de rádios por item)
//   ordenar     pôr em ordem com Subir e Descer (etapas de um processo)
//   bancada     a pessoa escreve testes (formato do Jest) que rodam de verdade contra o sistema (js/jogo/bancada.js e sistemas.js)
//   numero      calcular um valor (percentil, risco, orçamento de erro)
// Contextos (antes das opções): recibos, tabela, nota, ficha e fluxo.
import { t, tx, L } from './i18n.js';
import { h, s, rico, numeroBR } from './ui.js';
import { conferirBancada } from './bancada.js';
import { SISTEMAS } from './sistemas.js';

let serie = 0;
const novoId = p => `${p}-${++serie}`;

// ---------- contextos ----------
export function contexto(c) {
  if (c.tipo === 'recibos') return h('div', { class: 'recibos' }, c.itens.map(r => h('div', { class: 'recibo' }, h('b', {}, tx(r.rot)), h('span', {}, tx(r.val)))));
  if (c.tipo === 'tabela') return tabela(c.colunas, c.linhas, c.legenda);
  if (c.tipo === 'nota') return h('div', { class: 'nota-papel' }, c.titulo ? h('p', { class: 'nota-tit' }, tx(c.titulo)) : null, rico(c.texto));
  if (c.tipo === 'ficha') return h('dl', { class: 'ficha-cat' }, c.titulo ? h('p', { class: 'nota-tit' }, tx(c.titulo)) : null,
    c.linhas.map(([k, v]) => h('div', {}, h('dt', {}, tx(k)), h('dd', {}, tx(v)))));
  if (c.tipo === 'fluxo') return fluxo(c);
  return null;
}

function tabela(colunas, linhas, legenda, marcar) {
  return h('div', { class: 'tab-rolagem', tabindex: '0', role: 'region', 'aria-label': tx(legenda) || L('Tabela', 'Table') },
    h('table', { class: 'tab-papel' },
      legenda ? h('caption', {}, tx(legenda)) : null,
      h('thead', {}, h('tr', {}, colunas.map(c => h('th', { scope: 'col' }, tx(c))))),
      h('tbody', {}, linhas.map((l, i) => {
        const tr = h('tr', {}, l.map(v => v === '' || v == null
          ? h('td', { class: 'vazio' }, h('span', { 'aria-hidden': 'true' }, '—'), h('span', { class: 'visualmente-oculto' }, L('vazio', 'empty')))
          : h('td', { class: typeof v === 'number' ? 'num' : null }, typeof v === 'number' ? numeroBR(v) : tx(v))));
        if (marcar) marcar(tr, i);
        return tr;
      }))));
}

// Linhagem desenhada como papel preso: colunas de caixas ligadas da esquerda para a direita
function fluxo(c) {
  return h('figure', { class: 'fluxo' },
    h('ol', { class: 'fluxo-cols' }, c.colunas.map(col => h('li', {}, h('ul', {}, col.map(n => h('li', { class: `no${n.destaque ? ' destaque' : ''}` }, tx(n.t))))))),
    c.legenda ? h('figcaption', {}, tx(c.legenda)) : null);
}

// ---------- fichas (rádio e caixa) ----------
function fichas(tipo, opcoes, nome, rotulo) {
  const lista = h('div', { class: 'fichas', role: tipo === 'radio' ? 'radiogroup' : 'group', 'aria-label': rotulo });
  const inputs = opcoes.map((o, i) => {
    const id = novoId('op');
    const inp = h('input', { type: tipo, id, name: nome, value: String(i), class: 'visualmente-oculto' });
    lista.append(h('label', { class: `ficha ficha-${tipo}`, for: id }, inp, h('span', { class: 'l', 'aria-hidden': 'true' }, 'ABCDEFG'[i]), rico(o.texto, 'span', { class: 'ft' }), h('span', { class: 'marc', 'aria-hidden': 'true' })));
    return inp;
  });
  return { lista, inputs };
}

// ---------- tipos ----------
const TIPOS = {
  escolha(ex) {
    const { lista, inputs } = fichas('radio', ex.opcoes, novoId('esc'), tx(ex.enunciado).replace(/`|\*\*/g, ''));
    return {
      el: lista, focar: () => inputs[0],
      conferir() {
        const i = inputs.findIndex(x => x.checked);
        if (i < 0) return { vazio: t('escolhaUma') };
        const o = ex.opcoes[i];
        return { ok: !!o.certa, porque: o.porque, detalhe: `opcao ${'ABCDEFG'[i]}` };
      },
      travar() { inputs.forEach(x => { x.disabled = true; }); },
    };
  },
  multipla(ex) {
    const { lista, inputs } = fichas('checkbox', ex.opcoes, novoId('mul'), tx(ex.enunciado).replace(/`|\*\*/g, ''));
    return {
      el: h('div', {}, h('p', { class: 'instrucao' }, L('Marque todas as que valem.', 'Mark every one that applies.')), lista), focar: () => inputs[0],
      conferir() {
        const marc = inputs.map(x => x.checked);
        if (!marc.some(Boolean)) return { vazio: t('escolhaAlgo') };
        const faltam = ex.opcoes.filter((o, i) => o.certa && !marc[i]).length;
        const sobram = ex.opcoes.filter((o, i) => !o.certa && marc[i]).length;
        if (!faltam && !sobram) return { ok: true };
        const msg = [faltam ? L(`Falta marcar ${faltam}.`, `${faltam} still unmarked.`) : '', sobram ? L(`${sobram} marcada${sobram > 1 ? 's' : ''} não vale${sobram > 1 ? 'm' : ''}.`, `${sobram} marked one${sobram > 1 ? 's don\'t' : ' doesn\'t'} apply.`) : ''].join(' ').trim();
        return { ok: false, quase: faltam + sobram === 1, msg, detalhe: `faltam ${faltam} sobram ${sobram}` };
      },
      travar() { inputs.forEach(x => { x.disabled = true; }); },
    };
  },
  classificar(ex) {
    const grupos = ex.itens.map((it, i) => {
      const nome = novoId('cl');
      const radios = ex.categorias.map(c => {
        const id = novoId('cat');
        const r = h('input', { type: 'radio', name: nome, id, value: c.id, class: 'visualmente-oculto' });
        return { r, lab: h('label', { class: 'gaveta-op', for: id }, r, h('span', {}, tx(c.nome))) };
      });
      const fs = h('fieldset', { class: 'item-cl' }, h('legend', {}, rico(it.texto, 'span')), h('div', { class: 'gavetas-op' }, radios.map(x => x.lab)));
      return { fs, radios, it };
    });
    return {
      el: h('div', { class: 'classificar' }, grupos.map(g => g.fs)), focar: () => grupos[0].radios[0].r,
      conferir() {
        const esc = grupos.map(g => g.radios.find(x => x.r.checked)?.r.value);
        if (esc.some(v => !v)) return { vazio: t('classifiqueTodos') };
        const erradas = grupos.filter((g, i) => esc[i] !== g.it.cat);
        grupos.forEach((g, i) => g.fs.classList.toggle('errado', esc[i] !== g.it.cat));
        if (!erradas.length) return { ok: true };
        return { ok: false, quase: erradas.length === 1, msg: L(`${erradas.length} ${erradas.length > 1 ? 'itens estão na gaveta errada' : 'item está na gaveta errada'} (marcados em vermelho).`, `${erradas.length} item${erradas.length > 1 ? 's are' : ' is'} in the wrong drawer (marked in red).`), detalhe: `erradas ${erradas.length}` };
      },
      travar() { grupos.forEach(g => { g.fs.classList.remove('errado'); g.radios.forEach(x => { x.r.disabled = true; }); }); },
    };
  },
  ordenar(ex) {
    // embaralha de um jeito fixo (sempre o mesmo para a mesma missão) e nunca deixa já na ordem certa
    const n = ex.itens.length;
    let semente = JSON.stringify(ex.itens).length + n * 7919;
    const sorte = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };
    const ordem = ex.itens.map((_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    if (ordem.every((x, i) => x === i)) ordem.reverse();
    const lista = h('ol', { class: 'ordenar' });
    let travado = false;
    const pintar = (foco) => {
      lista.replaceChildren(...ordem.map((idx, pos) => {
        const cima = h('button', { type: 'button', class: 'ord-btn', disabled: pos === 0 || travado, 'aria-label': `${t('ordemCima')}: ${tx(ex.itens[idx])}`, onclick: () => mover(pos, -1) }, h('span', { 'aria-hidden': 'true' }, '▲'));
        const baixo = h('button', { type: 'button', class: 'ord-btn', disabled: pos === n - 1 || travado, 'aria-label': `${t('ordemBaixo')}: ${tx(ex.itens[idx])}`, onclick: () => mover(pos, 1) }, h('span', { 'aria-hidden': 'true' }, '▼'));
        return h('li', { class: 'ord-item' }, h('span', { class: 'ord-n', 'aria-hidden': 'true' }, String(pos + 1)), rico(ex.itens[idx], 'span', { class: 'ft' }), h('span', { class: 'ord-acoes' }, cima, baixo));
      }));
      if (foco) {
        const [pos, dir] = foco;
        const alvo = lista.children[pos]?.querySelectorAll('button')[dir < 0 ? 0 : 1];
        (alvo && !alvo.disabled ? alvo : lista.children[pos]?.querySelector('button:not([disabled])'))?.focus();
      }
    };
    const mover = (pos, d) => {
      const novo = pos + d;
      [ordem[pos], ordem[novo]] = [ordem[novo], ordem[pos]];
      pintar([novo, d]);
      const vivo = document.getElementById('anuncio');
      if (vivo) vivo.textContent = `${tx(ex.itens[ordem[novo]])}: ${t('posicao', { a: novo + 1, b: n })}`;
    };
    pintar();
    return {
      el: h('div', {}, h('p', { class: 'instrucao' }, L('Use Subir e Descer até a ordem fazer sentido.', 'Use Up and Down until the order makes sense.')), lista),
      focar: () => lista.querySelector('button:not([disabled])'),
      conferir() {
        const fora = ordem.filter((x, i) => x !== i).length;
        if (!fora) return { ok: true };
        return { ok: false, quase: fora === 2, msg: L(`${fora} etapas fora do lugar.`, `${fora} steps out of place.`), detalhe: `fora ${fora}` };
      },
      travar() { travado = true; pintar(); },
    };
  },
  bancada(ex) { return bancadaDeTestes(ex); },
  numero(ex) {
    const id = novoId('num');
    const inp = h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'num-campo', placeholder: L('digite um número', 'type a number') });
    return {
      el: h('p', { class: 'num-linha' }, h('label', { for: id }, tx(ex.rotulo) || L('Sua resposta', 'Your answer')), h('span', { class: 'num-caixa' }, inp, ex.unidade ? h('span', { class: 'num-un' }, tx(ex.unidade)) : null)),
      focar: () => inp,
      conferir() {
        let bruto = inp.value.replace(/\s/g, '').replace('%', '');
        if (/^-?\d{1,3}([.,]\d{3})+$/.test(bruto) && Math.abs(ex.resposta) >= 1000) bruto = bruto.replace(/[.,]/g, ''); // 25.088 ou 25,088 = vinte e cinco mil
        const v = parseFloat(bruto.replace(',', '.'));
        if (!isFinite(v)) return { vazio: t('digiteNumero') };
        const ok = Math.abs(v - ex.resposta) <= (ex.tolerancia ?? 0.05);
        if (ok) return { ok: true };
        return { ok: false, porque: ex.dicaErro, detalhe: 'numero' };
      },
      travar() { inp.disabled = true; },
    };
  },
};

export function montarExercicio(ex) {
  const tipo = TIPOS[ex.tipo];
  if (!tipo) throw new Error(`tipo de exercício desconhecido: ${ex.tipo}`);
  return tipo(ex);
}

// ---------- bancada de testes ----------
// A pessoa escreve testes no formato do Jest; eles rodam de verdade (js/jogo/bancada.js) contra o código certo,
// o código atual (com o defeito do chamado), os mutantes e as versões aceitáveis do sistema (js/jogo/sistemas.js).
const PROBLEMAS = {
  sintaxe: () => '',
  vazio: () => L('Escreva pelo menos um expect(…).', 'Write at least one expect(…).'),
  acusaCerta: () => L('Um teste falha num código que cumpre a regra: quem está errado é o teste.', 'A test fails on code that meets the rule: the test is the one that is wrong.'),
  instavel: () => L('No código certo, a suíte passa numas rodadas e falha noutras: o teste está instável.', 'On the correct code, the suite passes in some runs and fails in others: the test is flaky.'),
  naoReproduz: () => L('Nenhum teste falha no código atual: o chamado ainda não foi reproduzido.', 'No test fails on the current code: the ticket is not reproduced yet.'),
  sobreviventes: r => { const n = r.mutantes.filter(m => !m.morto).length; return L(`${n} ${n === 1 ? 'mutante sobreviveu' : 'mutantes sobreviveram'}: cada um é um defeito que a suíte deixaria passar.`, `${n} ${n === 1 ? 'mutant survived' : 'mutants survived'}: each one is a defect the suite would let through.`); },
  demais: (r, m) => L(`Use no máximo ${m.max} asserções (agora são ${r.asserts}).`, `Use at most ${m.max} assertions (you have ${r.asserts}).`),
  poucos: (r, m) => L(`Use pelo menos ${m.min} asserções (agora são ${r.asserts}).`, `Use at least ${m.min} assertions (you have ${r.asserts}).`),
  faltaUsar: (r, m) => L(`A suíte precisa usar ${m.exige.join(', ')}.`, `The suite must use ${m.exige.join(', ')}.`),
  usouProibido: (r, m) => L(`Desta vez, não use ${m.proibe.join(', ')}.`, `This time, don't use ${m.proibe.join(', ')}.`),
};

function metasDaBancada(m, S) {
  const itens = [];
  if (m.reproduz) itens.push(L('pelo menos um teste falha no código atual (reproduz o chamado)', 'at least one test fails on the current code (reproduces the ticket)'));
  const nm = m.mutantes === 'todos' ? Object.keys(S.mutantes || {}).length : (m.mutantes || []).length;
  if (nm) itens.push(L(`mate ${nm === 1 ? 'o mutante' : `os ${nm} mutantes`}`, `kill ${nm === 1 ? 'the mutant' : `all ${nm} mutants`}`));
  if (m.aceitaveis && m.aceitaveis.length) {
    // a meta só diz o que cumprir; o que é a versão válida fica na ficha do sistema
    const nomes = m.aceitaveis.map(a => tx((S.nomesAceitaveis || {})[a] || '')).filter(Boolean).join(L(' nem na ', ' or on the '));
    itens.push(L(`nenhum teste falha no código certo nem na ${nomes || 'outra versão válida'}`, `no test fails on the correct code or on the ${nomes || 'other valid version'}`));
  } else itens.push(L('nenhum teste falha no código certo', 'no test fails on the correct code'));
  if (m.estavel) itens.push(L(`a suíte passa nas ${m.estavel} rodadas, com horas e sortes diferentes`, `the suite passes in all ${m.estavel} runs, with different times and luck`));
  if (m.max) itens.push(L(`no máximo ${m.max} asserções`, `at most ${m.max} assertions`));
  if (m.min) itens.push(L(`pelo menos ${m.min} asserções`, `at least ${m.min} assertions`));
  if (m.exige) itens.push(L(`use ${m.exige.join(', ')}`, `use ${m.exige.join(', ')}`));
  if (m.proibe) itens.push(L(`sem ${m.proibe.join(', ')}`, `without ${m.proibe.join(', ')}`));
  return itens;
}

function bancadaDeTestes(ex) {
  const S = SISTEMAS[ex.sistema];
  if (!S) throw new Error(`sistema desconhecido: ${ex.sistema}`);
  const meta = ex.meta || {};
  let relatorio = null, textoRodado = null, travado = false;
  const idEd = novoId('banc'), idFicha = novoId('ficha');
  // o caderno: números de linha na margem (batem com as linhas citadas nos erros). Linha longa quebra sozinha
  // (nada de código cortado na borda) e o número ocupa a altura da linha inteira; o caderno cresce com a suíte.
  const editor = h('textarea', { id: idEd, class: 'banc-editor', rows: '10', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': idFicha });
  editor.value = ex.inicial || '';
  const numeros = h('div', { class: 'banc-nums', 'aria-hidden': 'true' });
  let marcadas = new Map();
  // espelho invisível com a mesma largura e fonte: mede quantas linhas de tela cada linha do código ocupa
  const espelho = h('div', { class: 'banc-espelho', 'aria-hidden': 'true' });
  const rola = h('p', { class: 'banc-rola', hidden: '' }, L('O código continua à direita: arraste o caderno para o lado →', 'The code continues to the right: swipe the notebook sideways →'));
  const caderno = h('div', { class: 'banc-caderno' });
  function numerar() {
    const linhas = editor.value.split('\n');
    const n = Math.max(10, linhas.length + 1);
    const alturas = [];
    const larg = editor.clientWidth;
    if (larg && editor.isConnected) {
      const cs = getComputedStyle(editor);
      espelho.style.setProperty('width', `${larg - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)}px`);
      espelho.style.setProperty('font', cs.font);
      espelho.style.setProperty('white-space', cs.whiteSpace);
      espelho.style.setProperty('overflow-wrap', cs.overflowWrap); espelho.style.setProperty('word-break', cs.wordBreak); espelho.style.setProperty('tab-size', cs.tabSize);
      document.body.append(espelho);
      espelho.replaceChildren(...Array.from({ length: n }, (_, i) => h('div', {}, linhas[i] || '\u00a0')));
      for (const d of espelho.children) alturas.push(d.offsetHeight);
      espelho.remove();
    }
    numeros.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const sp = h('span', { class: marcadas.get(i + 1) || null }, String(i + 1));
      if (alturas[i]) {
        sp.style.setProperty('height', `${alturas[i]}px`);
        // linha que quebrou na tela: cada continuação ganha um ↪ na calha, para não parecer linha nova sem número
        const extra = Math.round(alturas[i] / 28) - 1;
        for (let k = 0; k < extra; k++) sp.append(h('i', { class: 'banc-cont' }, '↪'));
      }
      return sp;
    }));
    const total = alturas.length ? alturas.reduce((a, b) => a + b, 0) : n * 28;
    editor.style.setProperty('height', `${total + 24}px`);
    // se ainda sobrar código à direita (linha sem espaço para quebrar), avisa
    const passa = editor.scrollWidth > editor.clientWidth + 2;
    rola.hidden = !passa; caderno.classList.toggle('passa', passa);
  }
  editor.addEventListener('input', () => { marcadas = new Map(); numerar(); });
  numerar();
  // a largura só existe depois de a tela montar (e muda ao girar o celular)
  if (typeof ResizeObserver !== 'undefined') { let ultima = 0; new ResizeObserver(() => { if (editor.clientWidth !== ultima) { ultima = editor.clientWidth; numerar(); } }).observe(editor); }
  const botao = h('button', { type: 'button', class: 'btn ouro banc-rodar', onclick: rodar }, L('Rodar os testes', 'Run the tests'));
  const resultado = h('div', { class: 'banc-resultado', 'aria-live': 'polite' });

  // no código atual (o do chamado) falhar é o bom resultado: o teste pegou o defeito. Por isso esse bloco usa rótulos próprios.
  const linhaTeste = (tt, mostrarMsg, modo) => {
    const atual = modo === 'atual';
    const cls = atual ? (tt.ok ? 'neutro' : 'pegou') : (tt.ok ? 'passou' : 'falhou');
    const marca = atual ? (tt.ok ? '–' : '✔') : (tt.ok ? '✓' : '✗');
    const oculto = atual ? (tt.ok ? L('passou no código atual (não reproduz): ', 'passed on the current code (does not reproduce): ') : L('falhou no código atual, pegou o defeito: ', 'failed on the current code, caught the defect: '))
      : (tt.ok ? L('passou: ', 'passed: ') : L('falhou: ', 'failed: '));
    return h('li', { class: cls },
      h('span', { class: 'marca', 'aria-hidden': 'true' }, marca),
      h('span', { class: 'visualmente-oculto' }, oculto),
      h('span', { class: 'nome' }, tt.nome),
      atual ? h('span', { class: 'rot-atual', 'aria-hidden': 'true' }, tt.ok ? L('passou (não reproduz)', 'passed (does not reproduce)') : L('pegou o defeito', 'caught the defect')) : null,
      !tt.ok ? h('small', {}, mostrarMsg && tt.msg ? `${L('linha', 'line')} ${tt.linha} · ${tt.msg}` : `${L('linha', 'line')} ${tt.linha}`) : null);
  };

  function bloco(titulo, sub, testes, mostrarMsg, estado, modo) {
    return h('section', { class: `banc-bloco ${estado}` }, h('h2', { class: 'banc-tit' }, titulo, sub ? h('small', {}, ` · ${sub}`) : null),
      h('ul', { class: 'banc-testes' }, testes.map(tt => linhaTeste(tt, mostrarMsg, modo))));
  }
  // a ficha do sistema: as linhas "função → o que faz" viram duas colunas (no celular, uma embaixo da outra)
  function fichaLegivel(texto) {
    const partes = []; let lista = null;
    for (const ln of texto.split('\n')) {
      const m = ln.match(/^([^•\s].*?)\s+→\s+(.+)$/); // linhas de critério (com •) ficam como texto, mesmo com seta
      if (m) { if (!lista) { lista = h('dl', { class: 'banc-fn' }); partes.push(lista); } lista.append(h('div', {}, h('dt', {}, h('code', {}, m[1])), rico(m[2], 'dd'))); continue; }
      lista = null;
      if (!ln.trim()) continue;
      const cod = /^[a-zA-Z_]\w*\s*(=|\()/.test(ln.trim()) || /^const\s/.test(ln.trim());
      partes.push(cod ? h('p', { class: 'banc-cod' }, ln) : rico(ln, 'p'));
    }
    return partes;
  }

  function rodar() {
    if (travado) return;
    const texto = editor.value;
    const r = conferirBancada(texto, ex);
    relatorio = r; textoRodado = texto;
    const partes = [];
    if (r.sintaxe) {
      partes.push(h('p', { class: 'banc-erro' }, h('b', {}, L(`Erro de sintaxe na linha ${r.sintaxe.linha}: `, `Syntax error on line ${r.sintaxe.linha}: `)), r.sintaxe.msg));
    } else if (r.problemas.includes('vazio')) {
      partes.push(h('p', { class: 'banc-erro' }, PROBLEMAS.vazio()));
    } else {
      // ordem do laudo: 1) reproduziu o chamado? 2) mutantes; 3) falsos alarmes (código certo e versões válidas),
      // recolhidos quando está tudo em ordem
      if (r.atual) {
        const pegou = r.atual.testes.some(x => !x.ok);
        partes.push(bloco(L('Reproduziu o chamado?', 'Did it reproduce the ticket?'), pegou ? L('sim: o defeito apareceu no código atual', 'yes: the defect showed up in the current code') : L('ainda não: nenhum teste falhou no código atual', 'not yet: no test failed on the current code'), r.atual.testes, true, pegou ? 'bom' : 'ruim', 'atual'));
      }
      if (r.mutantes.length) {
        const mortos = r.mutantes.filter(m => m.morto).length;
        partes.push(h('section', { class: `banc-bloco ${mortos === r.mutantes.length ? 'bom' : 'ruim'}` },
          h('h2', { class: 'banc-tit' }, L('Mutantes', 'Mutants'), h('small', {}, ` · ${mortos}/${r.mutantes.length} ${L('mortos', 'killed')}`)),
          h('ul', { class: 'banc-mutantes' }, r.mutantes.map(m => h('li', { class: m.morto ? 'morto' : 'vivo' },
            h('span', { class: 'carimbo' }, m.morto ? L('morto', 'killed') : L('sobreviveu', 'survived')), rico(m.desc, 'span', { class: 'mut-tx' }))))));
      }
      const certaOk = r.certa.testes.every(x => x.ok) && r.rodadasCertas.every(Boolean);
      const alarmes = [bloco(L('Código certo', 'Correct code'), certaOk ? L('nenhum teste acusou', 'no test accused it') : L('o teste acusou código que está certo', 'the test accused code that is correct'),
        r.certa.testes, !!ex.revelar, certaOk ? 'bom' : 'ruim')];
      if (r.rodadasCertas.length > 1 && !r.rodadasCertas.every(Boolean)) {
        const falhas = r.rodadasCertas.filter(x => !x).length;
        alarmes.push(h('p', { class: 'banc-erro' }, L(`Em ${falhas} de ${r.rodadasCertas.length} rodadas, algum teste falhou no código certo.`, `In ${falhas} of ${r.rodadasCertas.length} runs, some test failed on the correct code.`)));
      }
      (r.aceitaveis || []).forEach(a => alarmes.push(bloco(L('Versão diferente que também cumpre a regra', 'Different version that also meets the rule'), tx(a.desc).replace(/\*\*/g, ''), a.testes, !!ex.revelar, a.ok ? 'bom' : 'ruim')));
      const semAlarme = certaOk && (r.aceitaveis || []).every(a => a.ok);
      const det = h('details', { class: `banc-alarmes ${semAlarme ? 'bom' : 'ruim'}` },
        h('summary', {}, semAlarme ? L('Falsos alarmes: nenhum', 'False alarms: none') : L('Falsos alarmes: algum teste acusou código que está certo', 'False alarms: some test accused code that is correct'),
          h('span', { class: 'alarmes-lista' }, [[L('código certo', 'correct code'), certaOk], ...(r.aceitaveis || []).map(a => [tx(a.nome) || L('versão válida', 'valid version'), a.ok])]
            .map(([nome, ok]) => h('span', { class: ok ? 'bom' : 'ruim' }, `${nome} ${ok ? '✓' : '✗'}`)))),
        alarmes);
      if (!semAlarme) det.open = true;
      partes.push(det);
      // linhas que acusaram código certo ficam marcadas na margem do caderno
      r.certa.testes.concat(...(r.aceitaveis || []).map(a => a.testes)).filter(x => !x.ok && x.linha).forEach(x => marcadas.set(x.linha, 'erro'));
      partes.push(h('p', { class: 'banc-contagem' }, L(`${r.asserts} ${r.asserts === 1 ? 'asserção' : 'asserções'}`, `${r.asserts} ${r.asserts === 1 ? 'assertion' : 'assertions'}`), meta.max ? ` · ${L('máximo', 'max')} ${meta.max}` : ''));
    }
    const faltas = r.problemas.filter(p => p !== 'sintaxe' && p !== 'vazio').map(p => PROBLEMAS[p](r, meta));
    if (r.sintaxe && r.sintaxe.linha) marcadas.set(r.sintaxe.linha, 'erro');
    numerar();
    // o resumo vem em cima do laudo: primeiro o que falta, depois os detalhes
    partes.unshift(h('p', { class: `banc-veredito ${r.ok ? 'bom' : 'ruim'}` }, r.ok ? L('✓ Tudo carimbado: a suíte cumpre todas as metas.', '✓ All stamped: the suite meets every goal.') : (faltas[0] || L('Meta ainda não cumprida.', 'Goal not met yet.'))));
    limpar(resultado, partes);
    area.dispatchEvent(new CustomEvent('bancada-rodou', { bubbles: true, detail: { ok: r.ok, problema: r.problemas[0] || null } }));
  }

  const area = h('div', { class: 'bancada' },
    h('div', { class: 'banc-meta' }, h('p', {}, h('b', {}, L('Meta', 'Goal'))), h('ul', {}, metasDaBancada(meta, S).map(x => h('li', {}, rico(x, 'span'))))),
    h('div', { class: 'banc-grade' },
      // a ficha começa fechada para o caderno aparecer logo; o resumo diz o que tem dentro
      h('details', { class: 'banc-ficha-caixa' },
        h('summary', {}, h('span', { class: 'sum-tit' }, L('Ficha do sistema', 'System card')), h('small', {}, L('as funções e os critérios (abrir)', 'the functions and the criteria (open)'))),
        h('div', { class: 'banc-ficha', id: idFicha }, fichaLegivel(tx(S.ficha)),
          ...(meta.aceitaveis || []).map(a => (S.aceitaveis || {})[a] ? h('p', { class: 'banc-valida' }, h('b', {}, `${tx((S.nomesAceitaveis || {})[a] || L('Versão válida', 'Valid version')).replace(/^./, c => c.toUpperCase())}: `), `${tx(S.aceitaveis[a]).replace(/\*\*/g, '')}.`) : null)),
        S.funcoes ? h('div', { class: 'banc-funcoes' }, h('p', {}, L('Você pode chamar:', 'You can call:')), h('ul', {}, S.funcoes.map(f => h('li', {}, h('code', {}, f))))) : null),
      h('div', { class: 'banc-escrever' },
        h('label', { for: idEd }, L('Seus testes', 'Your tests'), ' ', h('code', { class: 'banc-forma' }, L('test("…", () => {…})', 'test("…", () => {…})'))),
        (caderno.append(numeros, editor), caderno), rola, botao)),
    resultado);
  return {
    el: area, focar: () => editor, rodarBtn: botao,
    conferir() {
      if (!relatorio) return { vazio: L('Rode os testes antes de verificar.', 'Run the tests before checking.') };
      if (textoRodado !== editor.value) return { vazio: L('Você mudou os testes: rode de novo antes de verificar.', 'You changed the tests: run them again before checking.') };
      const detalhe = `bancada ${relatorio.problemas.join(',') || 'ok'}`;
      if (relatorio.ok) return { ok: true, detalhe };
      const p = relatorio.problemas[0];
      return { ok: false, msg: p === 'sintaxe' ? L(`Erro de sintaxe na linha ${relatorio.sintaxe.linha}.`, `Syntax error on line ${relatorio.sintaxe.linha}.`) : PROBLEMAS[p](relatorio, meta), detalhe };
    },
    travar() { travado = true; botao.disabled = true; editor.readOnly = true; },
    resumo() {
      if (!relatorio) return '';
      const r = relatorio, mortos = r.mutantes.filter(m => m.morto).length;
      return [r.mutantes.length ? L(`${mortos}/${r.mutantes.length} mutantes mortos`, `${mortos}/${r.mutantes.length} mutants killed`) : null,
        r.atual ? L('chamado reproduzido', 'ticket reproduced') : null,
        L(`${r.asserts} ${r.asserts === 1 ? 'asserção' : 'asserções'}`, `${r.asserts} ${r.asserts === 1 ? 'assertion' : 'assertions'}`)].filter(Boolean).join(' · ');
    },
    texto: () => editor.value,
  };
}

function limpar(el, ...k) { el.replaceChildren(...k.flat(Infinity).filter(x => x != null && x !== '').map(x => (x instanceof Node ? x : document.createTextNode(String(x))))); }
