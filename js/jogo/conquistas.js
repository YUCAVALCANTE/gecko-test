// Gecko.test: carimbos. Celebram o que o próprio jogo consegue observar (fechar um ato, resolver casos novos
// sem ajuda, revisar, ter certeza e acertar). Não liberam nada: XP não substitui domínio (GDD).
import { L } from './i18n.js';
import { h } from './ui.js';

const feitas = (st, ids) => ids.filter(id => st.missoes[id]?.concluida).length;
const doAto = (n, nome, icon) => ({
  id: `ato-${n}`, icone: icon, nome,
  desc: { pt: `Concluir todas as missões do ato ${n}.`, en: `Complete every mission in act ${n}.` },
  medir: (C, st) => { const ids = C.mundos.filter(m => m.ato === n).flatMap(m => m.missoes); return [feitas(st, ids), ids.length]; },
});
export const CONQUISTAS = [
  { id: 'primeira', icone: 'lupa', nome: { pt: 'Primeira pista', en: 'First clue' }, desc: { pt: 'Concluir a primeira missão.', en: 'Complete the first mission.' },
    medir: (C, st) => [Math.min(1, feitas(st, C.ordem)), 1] },
  doAto(1, { pt: 'Reconhecer', en: 'Recognise' }, 'olho'),
  doAto(2, { pt: 'Construir', en: 'Build' }, 'blocos'),
  doAto(3, { pt: 'Diagnosticar', en: 'Diagnose' }, 'alvo'),
  doAto(4, { pt: 'Defender', en: 'Defend' }, 'escudo'),
  { id: 'transferir', icone: 'pena', nome: { pt: 'Caso novo, sem ajuda', en: 'New case, no help' }, desc: { pt: 'Resolver 6 casos novos sem pedir dica.', en: 'Solve 6 new cases without a hint.' },
    medir: (C, st) => [Math.min(6, Object.values(st.missoes).filter(m => m.transf && !m.transf.demo && !m.transf.pista).length), 6] },
  { id: 'calibrado', icone: 'alvo', nome: { pt: 'Certeza calibrada', en: 'Calibrated confidence' }, desc: { pt: 'Marcar “Tenho certeza” e acertar 5 vezes.', en: 'Pick “I\'m sure” and be right 5 times.' },
    medir: (C, st) => [Math.min(5, Object.values(st.missoes).flatMap(m => Object.values(m.previsoes || {})).filter(p => p?.certeza === 3 && p.acertou).length), 5] },
  { id: 'revisao', icone: 'relogio', nome: { pt: 'Regressão em dia', en: 'Regression up to date' }, desc: { pt: 'Fazer a revisão em 5 dias diferentes.', en: 'Do the review on 5 different days.' },
    medir: (C, st) => [Math.min(5, (st.revisoes || []).length), 5] },
  { id: 'sequencia', icone: 'fogo', nome: { pt: 'Três dias seguidos', en: 'Three days in a row' }, desc: { pt: 'Jogar em 3 dias seguidos.', en: 'Play on 3 days in a row.' },
    medir: (C, st) => { let m = 0, run = 0, ant = null; for (const d of st.dias) { run = ant === d - 1 ? run + 1 : 1; ant = d; m = Math.max(m, run); } return [Math.min(3, m), 3]; } },
  { id: 'projeto', icone: 'balanca', nome: { pt: 'Plano aprovado', en: 'Plan approved' }, desc: { pt: 'Ter o plano de testes da Agenda Prisma aprovado.', en: 'Get the Prisma Diary test plan approved.' },
    medir: (C, st) => [st.missoes['projeto-final']?.concluida ? 1 : 0, 1] },
];

export function calcularConquistas(C, st) {
  return CONQUISTAS.map(c => { const [a, b] = c.medir(C, st); return { ...c, a, b, ganha: b > 0 && a >= b }; });
}
export const idsGanhas = (C, st) => new Set(calcularConquistas(C, st).filter(c => c.ganha).map(c => c.id));
export const novasDesde = (C, st, antes) => calcularConquistas(C, st).filter(c => c.ganha && !antes.has(c.id));

// cada conquista tem o seu carimbo de borracha (img/selos, gerados por ferramentas/gerar_selos.py);
// o que ainda falta aparece como contorno fantasma, sem tinta
export function selo(c, ganha = true) {
  const el = h('span', { class: `selo${ganha ? ' ganho' : ''}`, 'aria-hidden': 'true' }, h('img', { src: `img/selos/${c.id}.svg`, alt: '', width: 120, height: 120 }));
  // selo ainda não ganho: impresso só no tambor azul, em retícula, com o contorno do carimbo (a máscara usa o próprio desenho)
  if (!ganha) el.style.setProperty('--m', `url("img/selos/${c.id}.svg")`);
  return el;
}
export function avisoNovas(novas) {
  if (!novas.length) return null;
  return h('div', { class: 'novas' }, h('p', { class: 'retorno-tit' }, L('Selo novo!', 'New badge!')),
    h('ul', {}, novas.map(c => h('li', {}, selo(c), h('span', {}, L(c.nome.pt, c.nome.en))))));
}
