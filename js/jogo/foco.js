// Gecko.test: tela focada das missões, da revisão e do teste "Já sei um pouco" (o mesmo jeito do Coral.py e do Silk.web):
// topo com "‹ Code Fauna", a marca, a barra de progresso e o ✕; conteúdo no centro; botões fixos na bancada azul, embaixo.
import { oiDaTela } from './espera.js';
import { L } from './i18n.js';
import { h, limpar } from './ui.js';

export function abrirFoco(raiz, { fechar = '#/', rotuloFechar } = {}) {
  document.body.classList.add('em-foco');
  // um só indicador de progresso: a régua de passos com o rótulo "PASSO n/N" (ou a fita contínua, quando não há passos)
  const barra = h('i');
  const rotulo = h('span', { class: 'fb-rot', 'aria-hidden': 'true' });
  const trilho = h('span', { class: 'fb-trilho' }, barra);
  const caixa = h('div', { class: 'foco-barra', role: 'progressbar', 'aria-label': L('Progresso da missão', 'Mission progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, rotulo, trilho);
  const corpo = h('div', { class: 'foco-corpo' });
  const lado = h('aside', { class: 'foco-lado', 'aria-label': L('Gecko e as palavras do caso', 'Gecko and the words of the case') });
  const botoes = h('div', { class: 'piso-botoes' });
  const piso = h('div', { class: 'piso-dentro' }, botoes);
  // sair no meio da missão pede confirmação num diálogo próprio (nada de window.confirm); o progresso fica salvo
  const sair = h('button', { type: 'button', class: 'btn couro' }, '');
  const ficar = h('button', { type: 'button', class: 'btn ouro' }, L('Continuar na missão', 'Keep going'));
  const dialogo = h('dialog', { class: 'sair-dialogo', 'aria-labelledby': 'sair-t' },
    h('h2', { id: 'sair-t' }, L('Sair da missão?', 'Leave the mission?')),
    h('p', {}, L('O que você já fez fica salvo. Quando voltar, a missão continua do mesmo passo.', 'What you have done is saved. When you come back, the mission resumes at the same step.')),
    h('div', { class: 'sair-botoes' }, sair, ficar));
  let destino = fechar;
  ficar.addEventListener('click', () => dialogo.close());
  sair.addEventListener('click', () => { dialogo.close(); if (/^#/.test(destino)) location.hash = destino; else location.href = destino; });
  const confirmar = (rotulo) => ev => {
    if (!document.body.classList.contains('em-foco') || !document.body.classList.contains('pede-confirmacao')) return;
    ev.preventDefault();
    destino = ev.currentTarget.getAttribute('href');
    sair.textContent = rotulo;
    dialogo.showModal();
    ficar.focus();
  };
  const cf = h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna'));
  const x = h('a', { class: 'foco-fechar', href: fechar, 'aria-label': rotuloFechar || L('Fechar e voltar ao mural', 'Close and go back to the board') }, h('span', { 'aria-hidden': 'true' }, '✕'));
  cf.addEventListener('click', confirmar(L('Sair para a Code Fauna', 'Go to Code Fauna')));
  x.addEventListener('click', confirmar(L('Sair para o mural', 'Go to the board')));
  limpar(raiz).append(h('div', { class: 'foco' },
    h('header', { class: 'foco-topo' },
      cf,
      h('span', { class: 'marca' }, 'Gecko', h('b', {}, '.test')),
      caixa,
      x),
    h('div', { class: 'palco' }, h('div', { class: 'caderno' }, h('span', { class: 'fita-canto e', 'aria-hidden': 'true' }), h('span', { class: 'fita-canto d', 'aria-hidden': 'true' }), corpo), lado),
    h('div', { class: 'piso' }, piso), dialogo));
  // com a pessoa parada, o bicho à vista dá um oi (o gesto é a classe `acena`, que não mexe na expressão dele)
  const tela = raiz.querySelector('.foco');
  oiDaTela(tela, () => [...tela.querySelectorAll('.no-palco'), ...tela.querySelectorAll('.fala img, .fala-rosto, .retrato')], () => {});
  return {
    corpo, lado, botoes, piso,
    // a missão liga a confirmação de saída depois da abertura (na tela de abertura e no fim, sair é livre)
    pedirConfirmacao(sim) { document.body.classList.toggle('pede-confirmacao', !!sim); },
    progresso(frac, passos) {
      const p = Math.max(0.03, Math.min(1, frac)); // uma ponta de fita já no começo: a barra nunca parece um campo vazio
      caixa.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      if (passos && passos.total) {
        // régua dividida em passos: os feitos e o atual em tijolo, o atual sublinhado
        const { atual, total, fim } = passos;
        caixa.classList.add('por-passos');
        caixa.classList.toggle('concluida', !!fim);
        const palavra = fim ? L('Missão concluída', 'Mission complete') : L('Passo', 'Step');
        rotulo.replaceChildren(h('span', { class: 'fb-palavra' }, `${palavra}${fim ? ' · ' : ' '}`), `${fim ? '✓\u00a0' : ''}${atual}/${total}`);
        caixa.setAttribute('aria-valuetext', fim ? `${palavra}, ${total}/${total}` : `${palavra} ${atual} ${L('de', 'of')} ${total}`);
        trilho.replaceChildren(...Array.from({ length: total }, (_, k) => h('span', { class: `fb-passo${fim || k + 1 < atual ? ' feito' : k + 1 === atual ? ' atual' : ''}` }, String(k + 1))));
        return;
      }
      caixa.classList.remove('por-passos', 'concluida');
      rotulo.textContent = '';
      caixa.removeAttribute('aria-valuetext');
      if (!trilho.contains(barra)) trilho.replaceChildren(barra);
      barra.style.width = `${(p * 100).toFixed(1)}%`;
    },
  };
}
export function fecharFoco() { document.body.classList.remove('em-foco', 'pede-confirmacao'); }
