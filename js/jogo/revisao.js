// Gecko.test: revisão espaçada (caixas de Leitner) com os cartões das missões já concluídas.
// Acertar de primeira empurra o cartão para mais longe (1, 3, 7, 16 e 35 dias); errar a traz de volta para amanhã.
import { t, tx, L } from './i18n.js';
import { h, rico, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { montarExercicio, contexto } from './exercicios.js';
import { geckoVivo } from './mascote.js';
import { som } from './sons.js';
import { ev } from './metricas.js';

export const INTERV = [1, 1, 3, 7, 16, 35];
const POR_SESSAO = 5;
const diaDe = ms => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);

// Fichas de revisão: as perguntas de revisão de cada missão e as etapas de escolha única
export function itensDisponiveis(C) {
  const st = E.estado(), itens = [];
  for (const mid of C.ordem) {
    const def = C.missoes[mid], reg = st.missoes[mid];
    if (!reg?.concluida) continue;
    const desde = reg.concluidaEm ? diaDe(reg.concluidaEm) : E.hoje() - 1;
    (def.revisao || []).forEach((ex, k) => itens.push({ id: `rev:${mid}:${k}`, mid, desde, ex }));
    def.etapas.forEach((ex, k) => { if (ex.tipo === 'escolha') itens.push({ id: `et:${mid}:${k}`, mid, desde, ex }); });
  }
  return itens;
}
export function itensDevidos(C) {
  const d = E.hoje(), rev = E.estado().revisao || {};
  return itensDisponiveis(C).filter(i => { const r = rev[i.id]; return r ? d - r.t >= INTERV[r.b] : d - i.desde >= 1; })
    .sort((a, b) => (rev[a.id]?.b ?? -1) - (rev[b.id]?.b ?? -1));
}

export function telaRevisao(C, raiz) {
  const dev = itensDevidos(C);
  const treino = !dev.length;
  const fila = (treino ? itensDisponiveis(C).sort(() => Math.random() - 0.5) : dev).slice(0, POR_SESSAO);
  const F = abrirFoco(raiz, { rotuloFechar: L('Fechar a revisão', 'Close the review') });
  const vivo = geckoVivo({ classe: 'no-palco' });
  const balao = h('div', { class: 'balao', role: 'status' });
  F.lado.append(h('div', { class: 'lado-base' }, balao, vivo.el));
  const dizer = txt => limpar(balao).append(h('p', {}, txt));
  if (!fila.length) {
    limpar(F.corpo).append(h('p', { class: 'kicker' }, t('revisao')), h('h1', { tabindex: '-1' }, L('Ainda não há perguntas de revisão', 'No review questions yet')),
      h('p', { class: 'sub' }, L('As perguntas de revisão aparecem no dia seguinte ao fim de cada missão.', 'Review questions show up the day after you finish each mission.')));
    dizer(L('Conclua uma missão e volte amanhã.', 'Finish a mission and come back tomorrow.'));
    limpar(F.botoes).append(h('a', { class: 'btn ouro', href: '#/' }, t('paraEstante')));
    F.corpo.querySelector('h1').focus();
    return;
  }
  let i = 0, acertos = 0;
  function mostrar() {
    F.progresso(i / fila.length);
    const it = fila[i];
    const x = montarExercicio(it.ex);
    const ret = h('div', { class: 'retorno', hidden: true });
    let tentou = false;
    limpar(F.corpo).append(
      h('p', { class: 'kicker' }, `${t('revisao')}${treino ? L(' · treino livre', ' · free practice') : ''} · ${i + 1}/${fila.length}`, ' · ', tx(C.missoes[it.mid].titulo)),
      rico(it.ex.enunciado, 'h1', { tabindex: '-1' }), (it.ex.contexto || []).map(contexto), x.el, ret);
    dizer(L('Puxe pela memória. Sem pressa.', 'Dig into your memory. No rush.'));
    const b = h('button', { type: 'button', class: 'btn ouro', onclick: () => {
      const r = x.conferir();
      ret.hidden = false;
      if (r.vazio) { ret.className = 'retorno aviso'; limpar(ret).append(h('p', { class: 'retorno-tit' }, r.vazio)); return; }
      if (!treino && !tentou) E.responderRevisao(it.id, !!r.ok);
      ev('treino', { licao: it.mid, exercicio: it.id.slice(0, 20), acertou: !!r.ok });
      if (r.ok) {
        if (!tentou) acertos++;
        x.travar();
        ret.className = 'retorno ok'; ret.setAttribute('role', 'status');
        limpar(ret).append(h('p', { class: 'retorno-tit' }, t('certo')), rico(it.ex.explica));
        vivo.reagir('feliz'); som.certo();
        limpar(F.botoes).append(h('button', { type: 'button', class: 'btn ouro', onclick: () => { i++; i < fila.length ? mostrar() : fim(); } }, t('seguir')));
        F.botoes.querySelector('button').focus();
      } else {
        ret.className = 'retorno nao'; ret.setAttribute('role', 'alert');
        limpar(ret).append(h('p', { class: 'retorno-tit' }, t('ainda')), r.porque ? rico(r.porque) : null, r.msg ? h('p', {}, r.msg) : null);
        vivo.reagir('pensa'); som.erro();
      }
      tentou = true;
      anunciar(ret.textContent);
    } }, t('verificar'));
    limpar(F.botoes).append(b);
    F.corpo.querySelector('h1').focus();
  }
  function fim() {
    F.progresso(1);
    if (!treino) E.concluirRevisao(); else E.registrarAtividade();
    som.fim();
    limpar(F.corpo).append(h('p', { class: 'kicker' }, t('revisao')), h('h1', { tabindex: '-1' }, L('Revisão feita', 'Review done')),
      h('p', { class: 'fim-xp' }, L(`${acertos} de ${fila.length} de primeira`, `${acertos} of ${fila.length} on the first try`)),
      h('p', { class: 'small' }, L('As que você errou voltam amanhã; as certas, daqui a mais tempo.', 'The ones you missed come back tomorrow; the right ones, later on.')));
    vivo.reagir('feliz');
    dizer(L('Teste de regressão vale para a memória também: revisar é rodar a suíte de novo.', 'Regression testing works for memory too: reviewing is running the suite again.'));
    limpar(F.botoes).append(h('a', { class: 'btn ouro', href: '#/' }, t('paraEstante')));
    F.corpo.querySelector('h1').focus();
  }
  mostrar();
}
