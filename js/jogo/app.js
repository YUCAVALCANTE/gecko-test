// Gecko.test: abertura do jogo, rotas e telas do Instituto (início, mural de investigação, mundo, diário, carimbos).
// Rotas: #/  #/mundo/N  #/missao/ID  #/revisao  #/diagnostico[/N]  #/projeto  #/diario  #/conquistas  #/certificado
import { aindaFechada } from './cuidados.js';
import { t, tx, L, getLang, setLang, idiomaInicial, nomeMundo } from './i18n.js';
import { h, rico, anunciar, limpar, rodape, cliqueSeparado } from './ui.js';
import * as E from './estado.js';
import { geckoVivo } from './mascote.js';
import { icone } from './icones.js';
import { ligarSons, vozLigada, vozDoBicho } from './sons.js';
import { andarNoMapa } from './caminho.js';
import { telaMissao } from './missao.js';
import { telaRevisao, itensDevidos } from './revisao.js';
import { telaDiagnostico } from './diagnostico.js';
import { telaProjeto } from './projeto.js';
import { telaCertificado } from './certificado.js';
import { calcularConquistas, selo } from './conquistas.js';
import { fecharFoco } from './foco.js';
import { situacao, mundoLiberado, feitasNoMundo, proximaMissao, totalFeitas, dominio } from './progresso.js';
import { iniciarMetricas } from './metricas.js';
import { iniciarConta, botaoConta, usuario, telaDeConsulta } from './conta.js';

const raiz = document.getElementById('app');
const topo = document.getElementById('topo');
let C = null;

// clicar no bicho, em qualquer tela: ele dá um pulinho e fala
document.addEventListener('click', e => {
  const b = e.target.closest?.('.gecko-vivo, .marco-anda');
  if (!b) return;
  if (!document.documentElement.classList.contains('sem-movimento')) b.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(-7%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out', composite: 'add' });
  vozDoBicho();
});

const viajante = () => h('span', { class: 'marco-anda', 'aria-hidden': 'true' }, h('img', { src: 'img/gecko-corpo.webp', alt: '', width: 1120, height: 1520 })); // quem anda pelo mapa até o mundo da vez
const mundoDaVez = () => { const p = proximaMissao(C); return p ? C.missoes[p].mundo : 0; };
// ---------- ajustes visuais ----------
function aplicarAjustes() {
  const a = E.estado().ajustes;
  ligarSons(a.sons !== false, a.somBicho ?? a.sons !== false); // quem já jogava sem som continua sem som
  document.documentElement.classList.toggle('texto-maior', !!a.textoMaior);
  document.documentElement.classList.toggle('contraste', !!a.contraste);
  const reduz = a.animacoes === false || (a.animacoes == null && matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.classList.toggle('sem-movimento', reduz);
}

function abrirAjustes() {
  const voltar = document.activeElement;
  const a = E.estado().ajustes;
  const fechar = () => { dlg.close(); dlg.remove(); voltar?.focus?.(); };
  const alternar = (chave, rot, desc) => {
    const id = `aj-${chave}`;
    const c = h('input', { type: 'checkbox', id, role: 'switch', onchange: () => { if (chave === 'sons') E.ajustar('somBicho', vozLigada()); E.ajustar(chave, c.checked); aplicarAjustes(); if (chave === 'somBicho') vozDoBicho(); } });
    c.checked = chave === 'animacoes' ? !document.documentElement.classList.contains('sem-movimento') : chave === 'somBicho' ? vozLigada() : a[chave] !== false && !!a[chave];
    return h('div', { class: 'aj-linha' }, h('label', { for: id }, rot), c, desc ? h('p', { class: 'small' }, desc) : null);
  };
  let confirmar = false; const separado = cliqueSeparado();
  const apagar = h('button', { type: 'button', class: 'btn perigo', onclick: e => {
    if (!separado(e)) return;
    if (!confirmar) { confirmar = true; apagar.textContent = t('apagarQ'); return; }
    E.limparProgresso(usuario()?.id); anunciar(t('apagado')); fechar(); rota();
  } }, usuario() ? L('Apagar meu progresso neste aparelho e na conta', 'Delete my progress on this device and in the account') : t('apagar'));
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, t('ajustes')), h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('fechar'), onclick: fechar }, '✕')),
    h('div', { class: 'aj-linha' }, h('span', { id: 'aj-idioma' }, t('idioma')),
      h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'aj-idioma' }, ['pt', 'en'].map(l => h('button', { type: 'button', 'aria-pressed': String(getLang() === l), onclick: () => { trocarIdioma(l); fechar(); } }, l === 'pt' ? 'Português' : 'English')))),
    alternar('textoMaior', t('textoMaior')), alternar('contraste', t('contraste')), alternar('animacoes', t('animacoes')), alternar('sons', L('Sons do jogo', 'Game sounds')), alternar('somBicho', L('Som do bicho', 'Animal sounds')),
    alternar('metricas', t('metricas'), t('metricasTx')), h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg);
  dlg.showModal();
}

function trocarIdioma(l) {
  setLang(l, true);
  document.title = t('titulo');
  const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u);
  rota();
}

// ---------- topo ----------
function montarTopo() {
  limpar(topo).append(h('div', { class: 'topo-in' },
    h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': t('voltarCf') }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna')),
    h('a', { class: 'marca', href: '#/' }, 'Gecko', h('b', {}, '.test')),
    h('nav', { class: 'topo-acoes', 'aria-label': L('Atalhos', 'Shortcuts') },
      h('div', { class: 'lang', role: 'group', 'aria-label': L('Idioma', 'Language') }, ['pt', 'en'].map(l => h('button', { type: 'button', lang: l, 'aria-pressed': String(getLang() === l), 'aria-label': l === 'pt' ? 'PT, Português' : 'EN, English', onclick: () => { if (getLang() !== l) trocarIdioma(l); } }, l.toUpperCase()))),
      (() => { const o = getLang() === 'pt' ? 'en' : 'pt'; return h('button', { type: 'button', class: 'lang-troca', lang: o, 'aria-label': o === 'pt' ? 'PT, Português' : 'EN, English', onclick: () => trocarIdioma(o) }, o === 'pt' ? 'Português' : 'English'); })(),
      h('button', { type: 'button', class: 'botao-icone', 'aria-label': t('ajustes'), onclick: abrirAjustes }, icone('engrenagem')),
      botaoConta())));
}

// ---------- início: a ficha de entrada, o placar, o mural de investigação e o arquivo ----------
function telaInicio() {
  const st = E.estado();
  const prox = proximaMissao(C);
  const nv = E.nivel();
  const novo = !Object.keys(st.missoes).length;
  const proxDef = prox && C.missoes[prox];
  // entrada curta: o mural (o mapa do jogo) aparece logo abaixo, sem rolar
  const entrada = h('section', { class: 'entrada folha', 'aria-labelledby': 'titulo' },
    h('div', { class: 'entrada-marca' },
      h('p', { class: 'kicker' }, L('Qualidade e testes de software', 'Software quality and testing')),
      h('h1', { id: 'titulo', tabindex: '-1' }, 'Gecko', h('span', {}, '.test')),
      h('p', { class: 'slogan' }, L('Encontre. Corrija. Prove.', 'Find it. Fix it. Prove it.'))),
    h('div', { class: 'entrada-acao' },
    h('p', { class: 'lead' }, t('lead')),
    h('p', { class: 'lead-curto' }, t('leadCurto')),
    proxDef && !novo ? h('p', { class: 'proxima-missao' }, h('span', {}, t('proximaMissao')), ' ', tx(proxDef.titulo)) : null,
    proxDef ? h('a', { class: 'btn ouro grande', href: `#/missao/${prox}` }, novo ? t('comecar') : t('continuar'))
      : C.projeto && !st.missoes[C.projeto.id]?.concluida ? h('a', { class: 'btn ouro grande', href: '#/projeto' }, t('projeto'))
        : h('a', { class: 'btn ouro grande', href: '#/certificado' }, t('certificado')),
    null));
  const meta = st.meta?.porSemana || 0;
  const nivelFrac = nv.prox ? Math.max(0, Math.min(1, ((st.xp || 0) - nv.atual) / (nv.prox - nv.atual))) : 1;
  const nivelBarra = h('i');
  nivelBarra.style.width = `${(nivelFrac * 100).toFixed(0)}%`;
  if (nivelFrac <= 0) nivelBarra.classList.add('vazia'); // pelo CSSOM: a CSP não deixa atributo style
  const placar = h('section', { class: 'placar folha', 'aria-label': L('Seu placar', 'Your score') },
    h('dl', {},
      h('div', {}, h('dt', {}, t('xp')), h('dd', {}, String(st.xp || 0))),
      h('div', {}, h('dt', {}, t('nivel')), h('dd', {}, `${nv.n}`, h('small', {}, t(`nivelNome${nv.n}`)))),
      h('div', {}, h('dt', {}, t('sequencia')), h('dd', {}, String(E.sequencia())))),
    h('div', { class: 'regua-bloco' },
      h('p', { class: 'regua-rot', id: 'regua-rot' }, nv.prox ? L(`${(st.xp || 0) - nv.atual}/${nv.prox - nv.atual} XP · faltam ${nv.prox - (st.xp || 0)} para o nível ${nv.n + 1}`, `${(st.xp || 0) - nv.atual}/${nv.prox - nv.atual} XP · ${nv.prox - (st.xp || 0)} to level ${nv.n + 1}`) : L('Nível máximo', 'Top level')),
      h('div', { class: 'regua-nivel', role: 'progressbar', 'aria-labelledby': 'regua-rot', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(nivelFrac * 100)) }, nivelBarra)),
    h('div', { class: 'meta' }, h('span', { id: 'meta-rot' }, L('Meta da semana: quantos dias você quer estudar?', 'Weekly goal: how many days do you want to study?')),
      h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'meta-rot' }, [2, 3, 5].map(n => h('button', { type: 'button', 'aria-pressed': String(meta === n), onclick: () => { E.definirMeta(meta === n ? 0 : n); rota(); } }, L(`${n} dias`, `${n} days`)))),
      h('p', { class: 'small' }, meta ? t('metaDias', { a: Math.min(E.diasNaSemana(), meta), b: meta }) : L('Nenhuma meta escolhida ainda.', 'No goal chosen yet.'))));
  const dev = itensDevidos(C).length;
  const conq = calcularConquistas(C, st);
  // o arquivo do Instituto: pastas com etiqueta, cada uma um atalho
  const pasta = (href, ic, rot, sub) => h('li', {}, h('a', { class: 'pasta', href }, icone(ic), h('span', { class: 'pasta-tx' }, h('b', {}, rot), h('small', {}, sub))));
  const arquivo = h('nav', { class: 'arquivo', 'aria-label': t('gavetas') }, h('ul', {},
    pasta('#/revisao', 'relogio', t('revisao'), dev ? t('revisaoTx', { n: dev }) : t('revisaoNada')),
    pasta('#/diario', 'pena', t('diario'), t('diarioTx', { n: totalFeitas(C) })),
    pasta('#/conquistas', 'escudo', t('conquistas'), t('conquistasTx', { a: conq.filter(c => c.ganha).length, b: conq.length })),
    pasta('#/diagnostico', 'alvo', t('jaSei'), t('jaSeiTx')),
    pasta('#/certificado', 'folha', t('certificado'), t('certificadoTx', { a: totalFeitas(C), b: C.ordem.length }))));
  limpar(raiz).append(h('div', { class: 'casa' }, entrada, mural(), placar, arquivo, rodape()));
  const vez = proximaMissao(C);
  andarNoMapa(raiz.querySelector('.marco-anda'), [...raiz.querySelectorAll('[data-mundo]')].map(el => ({ id: el.dataset.mundo, el })), String(vez ? C.missoes[vez].mundo : ''), { olha: 0 });
}

// ---------- o mural: cada mundo é uma ficha presa na cortiça, ligada à próxima pelo fio ----------
// posições em % da cena (as mesmas do desenho): computador 1600 × 900, celular 900 × 2040
const FICHAS = {
  pc: [[38.76, 19.56, 0.6], [54.14, 19.56, -0.3], [69.25, 19.56, 0.6], [85.07, 19.56, -0.3], [84.53, 44.22, 0.3], [69.2, 44.22, -0.6],
    [54.28, 44.22, 0.6], [39.28, 44.22, -0.3], [38.94, 68.89, -0.6], [53.75, 68.89, -0.3], [69.94, 68.89, -0.6], [85.22, 68.89, 0.3]],
  cel: [[26.08, 23.43, 0.3], [74.2, 23.43, -0.5], [74.23, 35.98, -0.3], [26.1, 35.98, -0.3], [25.74, 48.53, 0.5], [74.25, 48.53, 0.5],
    [74.03, 61.08, -0.3], [25.68, 61.08, -0.3], [25.94, 73.63, -0.3], [74.28, 73.63, 0.5], [73.77, 86.18, -0.5], [25.76, 86.18, 0.5]],
};


function mural() {
  const projetoFeito = C.projeto && E.estado().missoes[C.projeto.id]?.concluida;
  const tudo = totalFeitas(C) >= C.ordem.length;
  const fichas = C.mundos.map((m, i) => {
    const lib = mundoLiberado(C, m);
    const f = feitasNoMundo(m), n = m.missoes.length;
    const estado = !lib ? 'fita' : f === n ? 'carimbo-ok' : 'lupa';
    const li = h('li', { class: `ficha-mural ${estado}`, 'data-mundo': m.numero });
    const [x, y, a] = FICHAS.pc[i], [xc, yc, ac] = FICHAS.cel[i];
    for (const [k, v] of Object.entries({ '--x': `${x}%`, '--y': `${y}%`, '--a': `${a}deg`, '--xc': `${xc}%`, '--yc': `${yc}%`, '--ac': `${ac}deg` })) li.style.setProperty(k, v);
    const oculto = lib ? t('missoesDe', { a: f, b: n }) : t('travado', { n: String(m.numero - 1).padStart(2, '0') });
    const corpo = [h('img', { class: 'fm-estado', src: `img/ficha-${estado}.webp`, alt: '', width: 220, height: 160 }),
      h('span', { class: 'fm-nome' }, nomeMundo(m.numero)),
      lib && f < n ? h('span', { class: 'fm-conta', 'aria-hidden': 'true' }, `${f}/${n}`) : null,
      i % 3 === 0 ? h('span', { class: `fm-ato${FICHAS.cel[i][0] > 50 ? ' dir-cel' : ''}`, 'aria-hidden': 'true' }, `${t('ato', { n: m.ato })} · ${tx(C.atos[m.ato - 1].nome)}`) : null,
      h('span', { class: 'visualmente-oculto' }, `${i % 3 === 0 ? `${t('ato', { n: m.ato })}, ${tx(C.atos[m.ato - 1].nome)}. ` : ''}${t('mundo', { n: String(m.numero).padStart(2, '0') })}: ${tx(m.tema)}. ${oculto}`)];
    li.append(lib ? h('a', { href: `#/mundo/${m.numero}` }, corpo) : h('span', { class: 'fm-in', 'aria-disabled': 'true' }, corpo));
    if (m.numero === mundoDaVez()) li.append(viajante());
    return li;
  });
  // o projeto final é a pasta do dossiê presa embaixo do mural: o fio que sai da ficha 12 desce até ela
  const faltam = C.ordem.length - totalFeitas(C);
  const projeto = C.projeto ? h('div', { class: `dossie${tudo ? '' : ' travado'}${projetoFeito ? ' completo' : ''}` },
    h('span', { class: 'dossie-fio', 'aria-hidden': 'true' }),
    h('span', { class: 'dossie-aba', 'aria-hidden': 'true' }, L('Dossiê', 'Case file')),
    tudo ? null : h('span', { class: 'dossie-fita', 'aria-hidden': 'true' }),
    tudo ? null : h('span', { class: 'dossie-carimbo', 'aria-hidden': 'true' }, L('Fechado', 'Closed')),
    h('div', { class: 'dossie-tx' },
      h('p', { class: 'kicker' }, t('projeto')), h('p', { class: 'dossie-tit' }, tx(C.projeto.titulo)),
      h('p', { class: 'small' }, tudo ? L('As 12 fichas estão carimbadas: o dossiê está aberto.', 'All 12 cards are stamped: the case file is open.')
        : L(`Abre quando as 24 missões estiverem concluídas. Faltam ${faltam}.`, `Opens when all 24 missions are complete. ${faltam} to go.`))),
    tudo ? h('a', { class: 'btn ouro', href: '#/projeto' }, projetoFeito ? t('jogarDeNovo') : t('comecarMissao'))
      : h('a', { class: 'link-seta', href: '#/projeto' }, L('Ver o que vem', 'See what\'s coming'), h('span', { 'aria-hidden': 'true' }, ' →'))) : null;
  return h('section', { class: 'mural-sec', 'aria-labelledby': 'mural-t' },
    h('h2', { id: 'mural-t' }, t('estante')), h('p', { class: 'sub' }, t('estanteTx')), h('p', { class: 'sub-curto' }, t('estanteCurto')),
    h('div', { class: 'mural' },
      h('picture', {}, h('source', { media: '(max-width: 760px)', srcset: 'img/cena-fundo-cel.webp', width: 900, height: 2040 }),
        h('img', { class: 'mural-fundo', src: 'img/cena-fundo.webp', width: 1600, height: 900, alt: L('O mural de investigação do Instituto Prisma: doze fichas presas na cortiça, ligadas por um fio vermelho com setas, de cima para baixo; ao lado, a lagartixa Gecko segura uma lupa sobre um recibo em que o desconto saiu 0,00.', 'The Prisma Institute investigation board: twelve cards pinned to the cork, tied by a red thread with arrows, top to bottom; beside it, Gecko the lizard holds a magnifying glass over a receipt where the discount came out as 0.00.') })),
      h('ol', { class: 'mural-fichas' }, fichas)),
    projeto);
}

// ---------- um mundo: a ficha aberta em cima da mesa, com as missões como etiquetas ----------
function telaMundo(n) {
  const m = C.mundos[n - 1];
  if (!m || !mundoLiberado(C, m)) { if (m) aindaFechada(); location.replace('#/'); return; }
  const ato = C.atos[m.ato - 1];
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('div', { class: 'mundo-aberto' },
      h('section', { class: 'mundo-cab folha' },
        h('img', { class: 'mundo-icone', src: `img/mundo-${String(m.numero).padStart(2, '0')}.svg`, alt: '', width: 64, height: 64 }),
        h('div', { class: 'mundo-tit' },
          h('p', { class: 'kicker' }, `${t('ato', { n: m.ato })} · ${tx(ato.nome)} · ${t('mundo', { n: String(m.numero).padStart(2, '0') })}`),
          h('h1', { tabindex: '-1' }, nomeMundo(m.numero), h('small', {}, tx(m.tema))),
          (() => { const ld = rico(m.missao, 'p', { class: 'lead' }); ld.prepend(h('b', {}, L('Objetivo: ', 'Goal: '))); return ld; })()),
        // quem acompanha o mundo: o Juno com a prancheta quando a missão é dele; senão a Gecko com a lupa, subindo pela ficha
        m.missoes.some(id => /Juno/.test(C.missoes[id].titulo.pt))
          ? h('img', { class: 'mundo-fig juno', src: 'img/juno-corpo.webp', alt: '', width: 280, height: 150 })
          : h('img', { class: 'mundo-fig gecko', src: 'img/gecko-corpo.webp', alt: '', width: 140, height: 190 })),
      h('section', { class: 'mundo-missoes', 'aria-labelledby': 'sum-t' },
        h('h2', { id: 'sum-t', class: 'visualmente-oculto' }, t('sumario')),
        h('ol', { class: 'sumario' }, m.missoes.map((id, i) => {
          const mi = C.missoes[id], sit = situacao(C, id);
          const d = dominio(C, id);
          return h('li', { class: `cap folha ${sit}` },
            h('span', { class: 'cap-n', 'aria-hidden': 'true' }, String(i + 1)),
            h('div', { class: 'cap-tx' },
              h('p', { class: 'cap-tit' }, tx(mi.titulo), mi.desafio ? h('span', { class: 'tag' }, t('desafioAto')) : null),
              h('p', { class: 'cap-sit' }, t(sit === 'travada' ? 'nova' : sit),
                d ? h('span', { class: 'cap-dom' }, ' · ', h('span', { 'aria-hidden': 'true' }, '★'.repeat(d) + '☆'.repeat(3 - d)), h('span', { class: 'visualmente-oculto' }, L(`marca da missão ${d} de 3`, `mission mark ${d} of 3`))) : null)),
            sit === 'travada' ? h('span', { class: 'cap-trava' }, L('Depois da anterior', 'After the previous one'))
              : h('a', { class: `btn ${sit === 'concluida' ? 'couro' : 'ouro'} mini`, href: `#/missao/${id}`, 'aria-label': `${t(sit === 'concluida' ? 'jogarDeNovo' : sit === 'emAndamento' ? 'retomar' : 'jogar')}: ${tx(mi.titulo)}` },
                t(sit === 'concluida' ? 'jogarDeNovo' : sit === 'emAndamento' ? 'retomar' : 'jogar')));
        }))),
      h('section', { class: 'mundo-sabe folha' }, h('h2', {}, t('vaiSaber')), rico(m.sabe))),
    rodape()));
  raiz.querySelector('h1').focus();
}

// ---------- diário: as regras das missões concluídas, uma ficha pautada por mundo ----------
function telaDiario() {
  const feitas = C.ordem.filter(id => E.estado().missoes[id]?.concluida);
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'diario' }, h('h1', { tabindex: '-1' }, t('diario')),
      h('p', { class: 'sub' }, L('Cada missão concluída deixa a sua regra numa ficha do mundo.', 'Each mission you complete leaves its rule on the world\'s card.')),
      feitas.length ? h('div', { class: 'placas' }, C.mundos.filter(m => m.missoes.some(id => feitas.includes(id))).map(m => h('section', { class: 'placa folha' },
        h('h2', {}, h('span', { class: 'placa-n' }, String(m.numero).padStart(2, '0')), ' ', nomeMundo(m.numero), h('small', {}, tx(m.tema))),
        h('ul', {}, m.missoes.filter(id => feitas.includes(id)).map(id => h('li', {}, h('b', {}, tx(C.missoes[id].titulo)), rico(C.missoes[id].regra, 'span')))))))
        : h('div', { class: 'vazio folha' }, h('img', { src: 'img/retrato-gecko.webp', alt: '', width: 88, height: 88 }),
          h('p', {}, L('O diário ainda está vazio. Cada missão concluída deixa aqui a sua regra.', 'The journal is still empty. Each mission you complete leaves its rule here.')))),
    chaoComGecko(feitas.length ? 'feliz' : 'pensa'),
    rodape()));
  raiz.querySelector('h1').focus();
}

// a Gecko na parede do fim da página (diário e conquistas); reage quando você chega até ela
function chaoComGecko(estado) {
  const vivo = geckoVivo({ classe: 'no-chao' });
  if (estado && 'IntersectionObserver' in window) {
    const ob = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { ob.disconnect(); setTimeout(() => vivo.reagir(estado), 300); } }, { threshold: .6 });
    ob.observe(vivo.el);
  }
  return h('div', { class: 'chao-gecko' }, vivo.el);
}

// ---------- conquistas: carimbos no papel; ficam fortes quando você ganha ----------
function telaConquistas() {
  const lista = calcularConquistas(C, E.estado());
  const n = lista.filter(c => c.ganha).length;
  limpar(raiz).append(h('div', { class: 'volume' },
    h('a', { class: 'voltar', href: '#/' }, '‹ ', t('voltarEstante')),
    h('article', { class: 'selos-pag' },
      h('div', { class: 'selos-cab' },
        h('div', {}, h('h1', { tabindex: '-1' }, t('conquistas')),
          h('p', { class: 'sub' }, L('Selos por coisas que o jogo consegue ver você fazer. Não liberam nada: só marcam o papel.', 'Badges for things the game can see you do. They unlock nothing: they just mark the paper.'))),
        h('p', { class: 'selos-conta' }, h('b', {}, `${n}/${lista.length}`), h('span', {}, L('selos ganhos', 'badges earned')))),
      h('ul', { class: 'selos' }, lista.map(c => h('li', { class: `folha${c.ganha ? ' ganho' : ''}` }, selo(c, c.ganha),
        h('p', { class: 'selo-nome' }, L(c.nome.pt, c.nome.en)), h('p', { class: 'small' }, L(c.desc.pt, c.desc.en)),
        h('p', { class: 'selo-prog' }, c.ganha ? L('Ganho', 'Earned') : `${c.a}/${c.b}`))))),
    rodape()));
  raiz.querySelector('h1').focus();
}

// ---------- roteador ----------
function rota() {
  if (!C) return;
  document.querySelectorAll('dialog[open]').forEach(d => { if (!d.classList.contains('ajustes')) return; });
  const [, tela, arg] = (location.hash || '#/').replace(/^#/, '').split('/');
  fecharFoco();
  montarTopo();
  document.title = t('titulo');
  if (tela === 'missao') telaMissao(C, raiz, arg);
  else if (tela === 'mundo') telaMundo(+arg);
  else if (tela === 'revisao') telaRevisao(C, raiz);
  else if (tela === 'diagnostico') telaDiagnostico(C, raiz, arg ? +arg : null);
  else if (tela === 'projeto') telaProjeto(C, raiz);
  else if (tela === 'diario') telaDiario();
  else if (tela === 'conquistas') telaConquistas();
  else if (tela === 'certificado') { limpar(raiz); telaCertificado(C, raiz); raiz.querySelector('h1')?.focus(); }
  else { telaInicio(); if (rota.vezes++) raiz.querySelector('h1')?.focus(); else scrollTo(0, 0); }
}
rota.vezes = 0;

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial());
  aplicarAjustes();
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', aplicarAjustes);
  try {
    const r = await fetch('conteudo/jogo.json?v=1');
    C = await r.json();
  } catch {
    limpar(raiz).append(h('p', { class: 'erro-carga' }, t('erroCarregar')));
    return;
  }
  addEventListener('hashchange', rota);
  iniciarMetricas();
  rota();
  if (!E.armazenamentoOk()) anunciar(t('semArmazenamento'));
  const aoMudarConta = () => { if (!document.body.classList.contains('em-foco')) rota(); else montarTopo(); };
  // Chegou progresso da conta ou de outra aba: a tela não é refeita por baixo de quem está respondendo, escrevendo ou navegando nela.
  let quem = usuario()?.id;
  const semAtrapalhar = () => {
    const trocou = quem !== usuario()?.id, foco = document.activeElement, campos = 'input, textarea, select, [contenteditable="true"]';
    quem = usuario()?.id;
    const ocupada = raiz.contains(foco) && (trocou ? foco.matches(campos) : foco !== raiz && !foco.matches('h1'));
    if (ocupada || (!trocou && (!telaDeConsulta() || raiz.querySelector('input[type="text"], textarea, [contenteditable="true"]')))) { montarTopo(); return; }
    const y = scrollY; aoMudarConta(); if (!trocou) scrollTo(0, y);
  };
  E.quandoVierDeFora(() => { aplicarAjustes(); semAtrapalhar(); });
  iniciarConta(semAtrapalhar);
}
iniciar();
