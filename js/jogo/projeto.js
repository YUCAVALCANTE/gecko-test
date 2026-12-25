// Gecko.test: projeto final. O plano de testes da Agenda Prisma (fictícia), decisão por decisão, com uma bancada
// de verdade no meio; no fim, o comitê dá a nota (de 0 a 100, nas quatro dimensões da rubrica) com o comentário de
// cada passo. A bancada é essencial: sem ela cumprida, não há aprovação, qualquer que seja a nota.
// Aprovado com a nota mínima, entra em missoes['projeto-final'] = { concluida, nota } (o banco confere no certificado).
import { t, tx, L, nomeMundo } from './i18n.js';
import { h, rico, fala, anunciar, limpar, rodape } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { contexto, montarExercicio } from './exercicios.js';
import { geckoVivo } from './mascote.js';
import { som } from './sons.js';
import { ev } from './metricas.js';
import { totalFeitas, feita, proximaMissao } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

export function telaProjeto(C, raiz) {
  const P = C.projeto;
  if (totalFeitas(C) < C.ordem.length) { dossieFechado(C, raiz); return; }
  const F = abrirFoco(raiz, { rotuloFechar: L('Fechar o projeto', 'Close the project') });
  const vivo = geckoVivo({ classe: 'no-palco' });
  const balao = h('div', { class: 'balao', role: 'status' });
  F.lado.append(h('div', { class: 'lado-base' }, balao, vivo.el));
  const dizer = txt => limpar(balao).append(rico(txt));
  const escolhas = [];
  const antes = idsGanhas(C, E.estado());
  let i = -1;
  function abertura() {
    F.progresso(0);
    limpar(F.corpo).append(h('p', { class: 'kicker' }, t('projeto')), h('h1', { tabindex: '-1' }, tx(P.titulo)),
      fala('iris', rico(P.cenario)), h('section', { class: 'ideia' }, h('h2', {}, L('Como funciona', 'How it works')), rico(P.como)));
    dizer(L('Oito passos e nenhuma dica: aqui você é quem decide e quem prova.', 'Eight steps and no hints: here you are the one who decides and proves.'));
    limpar(F.botoes).append(h('button', { type: 'button', class: 'btn ouro', onclick: () => { i = 0; decisao(); } }, L('Começar o relatório', 'Start the report')));
    F.corpo.querySelector('h1').focus();
  }
  function decisao() {
    F.progresso((i + 1) / (P.decisoes.length + 1));
    const d = P.decisoes[i];
    const x = d.bancada ? montarExercicio(d.bancada) : montarExercicio({ tipo: 'escolha', enunciado: d.enunciado, opcoes: d.opcoes });
    const aviso = h('p', { class: 'retorno aviso', hidden: true, role: 'status' });
    limpar(F.corpo).append(h('p', { class: 'kicker' }, `${t('projeto')} · ${L('passo', 'step')} ${i + 1}/${P.decisoes.length} · ${tx(d.tema)}`),
      rico(d.enunciado, 'h1', { tabindex: '-1' }), (d.contexto || []).map(contexto), x.el, aviso);
    dizer(d.bancada ? L('Rode os testes quantas vezes quiser. Quando a suíte estiver pronta, registre.', 'Run the tests as often as you like. When the suite is ready, record it.')
      : (d.fala || L('Pense no que o comitê vai perguntar.', 'Think about what the committee will ask.')));
    limpar(F.botoes).append(h('button', { type: 'button', class: 'btn ouro', onclick: () => {
      if (d.bancada) {
        const r = x.conferir();
        if (r.vazio) { aviso.hidden = false; aviso.textContent = r.vazio; return; }
        escolhas[i] = { bancada: !!r.ok };
      } else {
        const marcada = [...F.corpo.querySelectorAll('input[type=radio]')].findIndex(r => r.checked);
        if (marcada < 0) { aviso.hidden = false; aviso.textContent = t('escolhaUma'); return; }
        escolhas[i] = marcada;
      }
      i++; i < P.decisoes.length ? decisao() : parecer();
    } }, d.bancada ? L('Registrar a suíte', 'Record the suite') : L('Registrar a decisão', 'Record the decision')));
    F.corpo.querySelector('h1').focus();
  }
  function parecer() {
    F.progresso(1);
    const pontos = (d, k) => (d.bancada ? (escolhas[k].bancada ? d.pontos : 0) : d.opcoes[escolhas[k]].pontos);
    const maximo = d => (d.bancada ? d.pontos : Math.max(...d.opcoes.map(x => x.pontos)));
    const nota = P.decisoes.reduce((s, d, k) => s + pontos(d, k), 0);
    const essenciais = P.decisoes.every((d, k) => !d.essencial || pontos(d, k) === maximo(d));
    const aprovado = nota >= P.minimo && essenciais;
    ev('resposta', { licao: 'projeto-final', acertou: aprovado, detalhe: `nota ${nota}` });
    if (aprovado) {
      const m = E.missao('projeto-final');
      m.nota = Math.max(m.nota || 0, nota);
      E.concluirMissao('projeto-final');
      E.registrarAtividade(); E.salvar();
      som.fim(); vivo.reagir('feliz');
    } else vivo.reagir('pensa');
    const novas = novasDesde(C, E.estado(), antes);
    limpar(F.corpo).append(h('p', { class: 'kicker' }, t('projeto')),
      h('h1', { tabindex: '-1' }, aprovado ? L('O comitê aprovou o relatório', 'The committee approved the report') : L('O comitê pediu ajustes', 'The committee asked for changes')),
      h('p', { class: 'fim-xp' }, L(`Nota: ${nota} de 100 (mínimo ${P.minimo})`, `Score: ${nota} out of 100 (minimum ${P.minimo})`)),
      essenciais ? null : h('p', { class: 'retorno aviso' }, L('A bancada da marcação é essencial e ainda não foi cumprida: sem ela, o plano não é aprovado.', 'The booking bench is essential and hasn\'t been met yet: without it, the plan isn\'t approved.')),
      avisoNovas(novas),
      h('ol', { class: 'parecer' }, P.decisoes.map((d, k) => { const p = pontos(d, k), m = maximo(d); return h('li', { class: p === m ? 'cheio' : 'parcial' },
        h('p', { class: 'par-tit' }, `${tx(d.tema)} · ${p}/${m}`), rico(d.bancada ? (p === m ? d.porque_ok : d.porque_nao) : d.opcoes[escolhas[k]].porque)); })));
    dizer(aprovado ? L('Risco, critérios, uma suíte que prova a regra e riscos escritos. É isso que o comitê queria ver.', 'Risk, criteria, a suite that proves the rule and written risks. That\'s what the committee wanted to see.')
      : L('Leia o parecer de cada decisão e tente de novo. A nota que vale é a melhor.', 'Read the feedback on each decision and try again. Your best score is the one that counts.'));
    limpar(F.botoes).append(h('button', { type: 'button', class: 'btn couro', onclick: () => { escolhas.length = 0; abertura(); } }, L('Refazer o relatório', 'Redo the report')),
      aprovado ? h('a', { class: 'btn ouro', href: '#/certificado' }, t('certificado')) : null);
    F.corpo.querySelector('h1').focus();
    anunciar(F.corpo.querySelector('h1').textContent);
  }
  abertura();
}

// Em que mundo se aprende o que cada passo do relatório pede (na ordem das decisões do projeto)
// cada passo do relatório usa missões de mundos certos; juntos, os 8 passos passam pelos 12 mundos
const MISSOES_DO_PASSO = [['m01a', 'm12a'], ['m02a', 'm08b'], ['m03a', 'm03b'], ['m04a', 'm09a'], ['m05a', 'm05b'], ['m06b'], ['m07a', 'm11a'], ['m10b', 'm12b']];
const mundoDe = id => Number(id.slice(1, 3));
// um mundo que aparece em dois passos ganha o número da missão, para os dois não parecerem repetidos
const REPETIDOS = (() => { const c = {}; MISSOES_DO_PASSO.forEach(ms => new Set(ms.map(mundoDe)).forEach(n => { c[n] = (c[n] || 0) + 1; })); return c; })();
function rotuloPasso(C, ms) {
  const porMundo = [];
  for (const id of ms) { const n = mundoDe(id); let g = porMundo.find(x => x.n === n); if (!g) porMundo.push(g = { n, ks: [], ids: [] }); g.ks.push(id.endsWith('a') ? 1 : 2); g.ids.push(id); }
  // uma etiqueta por mundo ("07 Jornada", com a missão quando o mundo aparece em dois passos)
  // a etiqueta de um mundo já feito ganha o ✓ azul do carimbo (e o texto para leitor de tela)
  // o ✓ só vem com o mundo inteiro feito (as duas missões); com uma só, a etiqueta mostra "1/2", como a ficha do mural
  const etiqueta = g => { const mw = C.mundos[g.n - 1].missoes, nf = mw.filter(feita).length, ok = nf === mw.length;
    return h('span', { class: `fp-etq${ok ? ' feito' : ''}` },
    ok ? h('span', { class: 'fp-ok', 'aria-hidden': 'true' }, '✓ ') : null, h('b', {}, String(g.n).padStart(2, '0')), ` ${nomeMundo(g.n)}`,
    !ok && nf > 0 ? h('span', { class: 'fp-parcial' }, ` ${nf}/${mw.length}`) : null,
    REPETIDOS[g.n] > 1 && g.ks.length === 1 ? h('small', {}, L(` (missão ${g.ks[0]})`, ` (mission ${g.ks[0]})`)) : null,
    ok ? h('span', { class: 'visualmente-oculto' }, L(', feito', ', done')) : null); };
  return [h('span', { class: 'fp-rot' }, porMundo.length === 1 ? L('Mundo', 'World') : L('Mundos', 'Worlds')), ...porMundo.map(etiqueta)];
}
// Projeto ainda travado: o dossiê fechado com fita, quanto falta e o que vai ser entregue (sem abrir as decisões)
function dossieFechado(C, raiz) {
  const P = C.projeto;
  const feitas = totalFeitas(C), total = C.ordem.length, faltam = total - feitas;
  const proxima = proximaMissao(C);
  const regua = h('i');
  regua.style.setProperty('width', `${Math.max(3, (feitas / total) * 100).toFixed(1)}%`);
  limpar(raiz).append(h('div', { class: 'volume dossie-pagina' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('section', { class: 'dossie dossie-grande travado', 'aria-labelledby': 'dossie-t' },
      h('span', { class: 'dossie-aba', 'aria-hidden': 'true' }, L('Dossiê', 'Case file')),
      h('span', { class: 'dossie-fita', 'aria-hidden': 'true' }),
      h('span', { class: 'dossie-fechado', 'aria-hidden': 'true' }, L('Fechado', 'Closed')),
      h('div', { class: 'dossie-tx' },
        h('p', { class: 'kicker' }, t('projeto')),
        h('h1', { id: 'dossie-t', tabindex: '-1' }, tx(P.titulo)),
        h('p', { class: 'dossie-falta' }, L(`Faltam ${faltam} de ${total} missões para abrir.`, `${faltam} of ${total} missions to go before it opens.`)),
        h('div', { class: 'regua-nivel', role: 'img', 'aria-label': L(`${feitas} de ${total} missões feitas`, `${feitas} of ${total} missions done`) }, regua)),
      h('img', { class: 'dossie-iris', src: 'img/iris-corpo.webp', alt: '', width: 530, height: 160 })),
    h('div', { class: 'dossie-previa' },
      h('section', { class: 'folha dossie-entrega' },
        h('h2', {}, L('O que você vai entregar', 'What you will deliver')),
        fala('iris', rico(P.cenario)),
        h('ol', { class: 'dossie-passos' }, P.decisoes.map((d, i) => {
          // cada passo do relatório usa o que um mundo ensina: a ficha mostra qual, e fica carimbada quando ele está feito
          const ms = MISSOES_DO_PASSO[i] || [];
          const pronto = ms.length && ms.every(feita);
          return h('li', { class: `ficha-passo${pronto ? ' pronto' : ''}` },
            h('span', { class: 'fp-n', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
            h('span', { class: 'fp-tema' }, tx(d.tema)),
            h('span', { class: 'fp-mundo' }, ms.length ? rotuloPasso(C, ms) : ''),
            h('span', { class: 'fp-estado' }, pronto ? L('pronto', 'ready') : L('falta', 'to do')));
        })),
        rico(P.como, 'p', { class: 'small' }))),
    h('p', { class: 'dossie-acoes' },
      proxima ? h('a', { class: 'btn ouro', href: `#/missao/${proxima}` }, L('Ir para a próxima missão', 'Go to the next mission')) : null,
      h('a', { class: `btn ${proxima ? 'couro' : 'ouro'}`, href: '#/' }, t('voltarEstante'))),
    rodape()));
  raiz.querySelector('h1').focus();
}
