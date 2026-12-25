// Gecko.test: a Gecko viva, impressa em riso. Três poses do mesmo desenho (corpo, feliz e pensa) empilhadas;
// o CSS troca a pose com um esmaecido curto e faz a respiração e o piscar da cauda. Com "reduzir movimento" só troca a pose.
// feliz: cabeça erguida, lupa no alto. pensa: cabeça inclinada, lupa baixa, cauda em interrogação (passa sozinha).
// murcha (erro): volta para a pose pensativa, sem festa.
import { h } from './ui.js';

const ESTADOS = ['feliz', 'pensa', 'murcha'];

export function geckoVivo({ classe = '' } = {}) {
  const pose = n => h('img', { class: `gk-${n}`, src: `img/gecko-${n}.webp`, alt: '', width: 560, height: 760, decoding: 'async' });
  const el = h('div', { class: `gecko-vivo ${classe}`, 'aria-hidden': 'true' }, h('div', { class: 'gk-respira' }, ['corpo', 'feliz', 'pensa'].map(pose)));
  let tempo = null, vez = 0;
  // só aparece quando as três poses carregaram: nunca um quadro vazio no meio da troca
  el.classList.add('gk-esperando');
  Promise.all([...el.querySelectorAll('img')].map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))).then(() => el.classList.remove('gk-esperando'));
  return {
    el,
    reagir(tipo) {
      const minha = ++vez;
      el.classList.remove(...ESTADOS);
      if (!tipo || minha !== vez) return;
      el.classList.add(tipo);
      clearTimeout(tempo);
      // a alegria fica até a próxima resposta; o "pensando" e o erro passam sozinhos
      if (tipo !== 'feliz') tempo = setTimeout(() => el.classList.remove(tipo), 2400);
    },
  };
}
