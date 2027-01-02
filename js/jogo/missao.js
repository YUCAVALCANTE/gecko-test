// Gecko.test: uma missão inteira em tela focada.
// Abertura (o caso e a ideia) → etapas → caso novo (transferência) → regra para o diário → resultado.
import { aindaFechada } from './cuidados.js';
import { t, tx, L, nomeMundo } from './i18n.js';
import { h, rico, ricoBlocos, fala, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import { abrirFoco } from './foco.js';
import { montarExercicio, contexto } from './exercicios.js';
import { geckoVivo } from './mascote.js';
import { som, vozDoBicho } from './sons.js';
import { ev } from './metricas.js';
import { dominio, liberada } from './progresso.js';
import { idsGanhas, novasDesde, avisoNovas } from './conquistas.js';

const XP_ETAPA = 10, XP_TRANSF = 20, XP_MISSAO = 25;

// Nas perguntas de resposta pronta, chutar até acertar não dá a marca máxima. Onde se monta, roda ou escreve, tentar faz parte e não conta.
const RESPOSTA = ['escolha', 'multipla', 'classificar', 'ordenar', 'numero'];

export function telaMissao(C, raiz, id) {
  const mi = C.missoes[id];
  if (!mi || !liberada(C, id)) { if (mi) aindaFechada(); location.replace('#/'); return; }
  const mundo = C.mundos[mi.mundo - 1];
  const posNoMundo = mundo.missoes.indexOf(id) + 1;
  const reg = E.missao(id);
  const passos = ['abertura', ...mi.etapas.map((_, i) => i), 'transf', 'regra'];
  const total = passos.length;
  let passo = Math.min(reg.passo || 0, total - 1);
  const retomou = passo > 0;
  const ganhasAntes = idsGanhas(C, E.estado());
  let xpGanho = 0;
  const F = abrirFoco(raiz, {});
  const vivo = geckoVivo({ classe: 'no-palco' });
  const reagir = tipo => vivo.reagir(tipo);
  const balao = h('div', { class: 'balao', role: 'status' });
  // ao lado: as palavras do caso (fichinhas presas com alfinete) e, embaixo delas, a Gecko com o balão.
  // Juno e Dra. Iris falam dentro da folha, com o retrato ao lado da fala, quando o caso é deles.
  const etiquetas = h('div', { class: 'etiquetas', role: 'region', tabindex: '0', 'aria-label': L('Palavras do caso', 'Words in this case') });
  // só as palavras da etapa atual (as que aparecem no enunciado, nas opções ou na ficha); duas à vista e o resto num "+N".
  // No celular a lista vira uma barra recolhida "Palavras do caso · N", que abre ao toque.
  const textoDe = ex => { try { return JSON.stringify(ex).toLowerCase(); } catch { return ''; } };
  // raízes de 5 letras das palavras de um termo; palavras genéricas (teste, código, baseado) não ligam um termo a uma etapa
  const GENERICAS = new Set(['teste', 'tests', 'codig', 'basea', 'based', 'code']);
  const raiz4 = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(p => p.length > 3).map(p => p.slice(0, 5)).filter(p => !GENERICAS.has(p));
  const notaTermos = (mostrar, ex) => {
    limpar(etiquetas);
    const todos = mi.termos || [];
    if (!mostrar || !todos.length) return;
    let lista = todos;
    if (ex) {
      const alvo = textoDe(ex).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      lista = todos.filter(tm => { const r = raiz4(tx(tm.t)); return r.length && r.every(p => alvo.includes(p)); });
      // nenhum termo inteiro na etapa: vale o que tem ao menos uma palavra dela ("valor-limite" numa pergunta sobre fronteiras e valores)
      if (!lista.length) lista = todos.filter(tm => raiz4(tx(tm.t)).some(p => alvo.includes(p)));
      if (!lista.length && ex.tipo === 'bancada') lista = todos; // na bancada as palavras do caso servem à ficha inteira
      if (!lista.length) return;
    }
    const ficha = tm => h('div', { class: 'etiqueta' }, h('dt', {}, tx(tm.t)), h('dd', {}, rico(tm.d, 'span')));
    const vistas = lista.slice(0, 2), resto = lista.slice(2);
    const corpo = h('div', { class: 'nota-corpo' }, h('dl', { class: 'nota-termos' }, vistas.map(ficha)),
      resto.length ? h('details', { class: 'nota-mais' }, h('summary', {}, `+${resto.length} ${L(resto.length > 1 ? 'palavras' : 'palavra', resto.length > 1 ? 'words' : 'word')}`), h('dl', { class: 'nota-termos' }, resto.map(ficha))) : null);
    const caixa = h('details', { class: 'nota-pal' }, h('summary', { class: 'nota-tit aba-papel' }, L('Palavras do caso', 'Words in this case'), h('span', { class: 'nota-n' }, ` · ${lista.length}`)), corpo);
    if (!matchMedia('(max-width: 1020px)').matches) { caixa.open = true; etiquetas.append(caixa); return; }
    // no celular a barra recolhida fica no pé da folha, como na arte aprovada (a folha é montada logo depois desta chamada)
    caixa.classList.add('no-pe');
    queueMicrotask(() => { if (F.corpo.isConnected) F.corpo.append(caixa); });
  };
  const base = h('div', { class: 'lado-base' }, balao, vivo.el);
  F.lado.append(etiquetas, base);
  let conferirAtual = null;
  // a bancada avisa quando os testes rodam: a Gecko comemora ou pensa junto
  F.corpo.addEventListener('bancada-rodou', e => {
    // meta cumprida: a própria bancada carimba (sem um "Verificar" burocrático depois)
    if (e.detail.ok) { if (conferirAtual) conferirAtual(); return; }
    const p = e.detail.problema;
    dizer(p === 'acusaCerta' ? L('Um teste está acusando código certo. Releia a regra na ficha: o que ela promete, exatamente?', 'A test is accusing correct code. Reread the rule on the card: what exactly does it promise?')
      : p === 'sobreviventes' ? L('Leia os mutantes que sobreviveram: cada um aponta um caso que a suíte ainda não olha.', 'Read the surviving mutants: each one points to a case the suite isn\'t looking at yet.')
      : p === 'naoReproduz' ? L('O código atual passou em tudo. Onde o chamado diz que ele erra?', 'The current code passed everything. Where does the ticket say it goes wrong?')
      : p === 'sintaxe' ? L('O analisador tropeçou numa linha. Confira parênteses, aspas e vírgulas.', 'The parser tripped on a line. Check brackets, quotes and commas.')
      : L('Quase. Leia o resultado e ajuste a suíte.', 'Almost. Read the result and adjust the suite.'));
    reagir('pensa');
  });
  ev('licao_inicio', { licao: id });

  // a mesma trilha em todas as telas da missão: mundo, missão e, nos desafios, a marca de desafio
  // fora da abertura (onde o título da missão já é o h1), a trilha leva o nome da missão: é o mesmo das aulas e da tela do mundo
  // linha de contexto em pedaços que não quebram por dentro: no celular o nome da missão desce para uma linha só dele
  const nb = x => x.replace(/ /g, '\u00a0');
  const kicker = (comTitulo = true) => h('p', { class: 'kicker kicker-missao' },
    h('span', { class: 'kk' }, nb(t('mundo', { n: String(mundo.numero).padStart(2, '0') })), h('span', { class: 'kk-nome' }, nb(` · ${nomeMundo(mundo.numero)}`))), ' ',
    h('span', { class: 'kk-sep', 'aria-hidden': 'true' }, '· '), h('span', { class: 'kk' }, nb(`${L('missão', 'mission')} ${posNoMundo}${mi.desafio ? ` · ${t('desafioAto')}` : ''}`)),
    comTitulo ? h('span', { class: 'kk-tit' }, h('span', { class: 'kk-sep', 'aria-hidden': 'true' }, ' · '), tx(mi.titulo)) : null);
  const dizer = (txt) => { base.classList.remove('sem-fala'); limpar(balao).append(typeof txt === 'string' ? h('p', {}, txt) : rico(txt)); mostrarBalao(); };
  const calar = () => { limpar(balao); base.classList.add('sem-fala'); };
  // no celular a Gecko fica preso embaixo; ao rolar a página o balão recolhe para não cobrir o texto,
  // e volta quando ele tem algo novo a dizer (ou quando você toca nele)
  let rolagem = scrollY, rolandoSozinho = 0;
  // no celular o balão fica por cima da página: fala o tempo de ler e recolhe sozinho (tocar na Gecko mostra de novo)
  const celular = matchMedia('(max-width: 760px)');
  let recolher = null;
  function mostrarBalao() {
    base.classList.remove('recolhido'); rolagem = scrollY;
    clearTimeout(recolher);
    if (!celular.matches) return;
    const letras = balao.textContent.length;
    recolher = setTimeout(() => base.classList.add('recolhido'), Math.min(14000, Math.max(4500, 1500 + letras * 55)));
  }
  balao.addEventListener('pointerdown', () => clearTimeout(recolher));
  const aoRolar = () => {
    if (!base.isConnected) { removeEventListener('scroll', aoRolar); return; }
    if (Date.now() < rolandoSozinho) { rolagem = scrollY; return; }   // a rolagem foi do próprio jogo, não sua
    if (Math.abs(scrollY - rolagem) > 60) base.classList.add('recolhido');
  };
  addEventListener('scroll', aoRolar, { passive: true });
  vivo.el.addEventListener('click', mostrarBalao);
  const botao = (rot, cls, fn, attrs = {}) => h('button', { type: 'button', class: `btn ${cls || ''}`, onclick: fn, ...attrs }, rot);

  function ir(n) {
    passo = n;
    E.salvarPasso(id, Math.min(passo, total - 1));
    F.progresso(passo / total, { atual: passo + 1, total });
    som.pagina();
    const p = passos[passo];
    F.pedirConfirmacao(p !== 'abertura');
    if (p === 'abertura') return abertura();
    if (p === 'transf') return exercicio(mi.transf, true);
    if (p === 'regra') return regra();
    return exercicio(mi.etapas[p], false, p);
  }
  function focarTitulo() { const t1 = F.corpo.querySelector('h1'); if (t1) { t1.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }

  function abertura() {
    limpar(F.corpo).append(
      kicker(false),
      h('h1', { tabindex: '-1' }, tx(mi.titulo)),
      fala(mi.quem || 'gecko', rico(mi.abertura)),
      mi.desafio && mi.quem !== 'iris' ? fala('iris', L('Uma pergunta minha antes de você começar: qual é o seu oráculo? O que vai dizer que a resposta está certa sem olhar o código? Daqui eu só observo, e as dicas são poucas.', 'One question from me before you start: what is your oracle? What will tell you the answer is right without looking at the code? From here I only watch, and hints are few.')) : null,
      mi.aparte ? fala(mi.aparte.quem, rico(mi.aparte.texto)) : null,
      h('section', { class: 'ideia' }, h('h2', {}, t('ideia')), ricoBlocos(mi.ideia)),
      // no celular a coluna do lado fica embaixo: lá as palavras do caso também aparecem dentro da folha
      mi.termos?.length ? h('section', { class: 'termos so-cel' }, h('h2', {}, t('termos')),
        h('dl', {}, mi.termos.map(x => h('div', { class: 'termo' }, h('dt', {}, tx(x.t)), h('dd', {}, rico(x.d, 'span')))))) : null);
    // no computador as palavras do caso ficam na coluna do lado, como nas perguntas, e a Gecko aponta para elas
    const largo = !matchMedia('(max-width: 1020px)').matches;
    notaTermos(largo);
    dizer(retomou && passo === 0 ? t('retomando') : largo && mi.termos?.length ? L('As palavras novas do caso estão aqui em cima. Quando terminar de ler, comece.', 'The case\'s new words are up here. When you finish reading, start.') : L('Quando terminar de ler, comece.', 'When you finish reading, start.'));
    limpar(F.botoes).append(botao(t('comecarMissao'), 'ouro', () => ir(1)));
    focarTitulo();
  }

  function exercicio(ex, transf, indice) {
    notaTermos(true, ex);
    reagir(null);
    const x = montarExercicio(ex);
    const retorno = h('div', { class: 'retorno', hidden: true });
    let chutes = 0, pista = 0, demo = false, resolvido = false, certeza = null;
    const npistas = (ex.pistas || []).length;
    // na bancada a pergunta de certeza sai: o resultado aparece a cada rodada, e a calibragem perderia o sentido
    const certezaEl = (ex.tipo !== 'bancada') ? h('fieldset', { class: 'certeza' }, h('legend', {}, t('certeza')),
      ...[1, 2, 3].map(n => { const idc = `cz-${n}`; const r = h('input', { type: 'radio', name: 'certeza', id: idc, value: String(n), class: 'visualmente-oculto', onchange: () => { certeza = n; } }); return h('label', { for: idc, class: 'cz' }, r, h('span', {}, t(`certeza${n}`))); })) : null;
    limpar(F.corpo).append(
      transf ? h('p', { class: 'kicker' }, t('casoNovo')) : kicker(),
      rico(ex.enunciado, 'h1', { tabindex: '-1' }),
      transf ? h('p', { class: 'sub' }, t('casoNovoTx')) : null,
      ex.apoio ? rico(ex.apoio, 'p', { class: 'apoio' }) : null,
      (ex.contexto || []).map(contexto),
      x.el, certezaEl, retorno);
    dizer(ex.fala || (transf ? L('Caso novo. Mesma ideia, outro lugar.', 'New case. Same idea, different place.') : ex.tipo === 'bancada' ? L('Leia a ficha, escreva os testes e rode. Dá para rodar quantas vezes quiser.', 'Read the card, write the tests and run them. You can run them as many times as you like.') : (ex.tipo === 'numero' ? L('Faça a conta no papel antes de digitar: liste os valores e conte.', 'Work it out on paper before typing: list the values and count them.') : ex.tipo === 'ordenar' ? L('Pense na ordem em que as coisas acontecem de verdade.', 'Think about the order things really happen in.') : ex.tipo === 'classificar' ? L('Um item de cada vez: em que gaveta ele cabe?', 'One item at a time: which drawer does it fit?') : L('Escolha com calma; dá para tentar de novo.', 'Take your time; you can try again.'))));

    const bDica = botao(t('pedirDica'), 'couro', () => {
      if (pista < npistas) {
        pista++;
        dizer(ex.pistas[pista - 1]);
        bDica.textContent = pista < npistas ? `${t('pedirDica')} (${pista + 1}/${npistas + 1})` : t('exemplo');
        reagir('pensa');
      } else {
        demo = true;
        limpar(balao).append(h('p', { class: 'balao-tit' }, t('exemplo')), rico(ex.explica)); mostrarBalao();
        bDica.disabled = true;
      }
      anunciar(balao.textContent);
    });
    const bVer = botao(t('verificar'), 'ouro', conferir);
    conferirAtual = ex.tipo === 'bancada' ? conferir : null;
    // na bancada, rodar os testes é a ação principal (fica junto do editor); o Seguir aparece quando a meta é cumprida
    // na bancada, "Rodar os testes" é a ação principal e vai para a barra de baixo, ao lado de "Pedir dica"
    limpar(F.botoes).append(bDica, ex.tipo === 'bancada' ? (x.rodarBtn || null) : bVer);
    focarTitulo();

    function conferir() {
      if (resolvido) return;
      const r = x.conferir();
      retorno.hidden = false;
      if (r.vazio) { limpar(retorno).append(h('p', { class: 'retorno-tit' }, r.vazio)); retorno.className = 'retorno aviso'; retorno.setAttribute('role', 'status'); anunciar(r.vazio); return; }
      const chave = `${id}.${transf ? 'T' : indice + 1}`;
      ev('resposta', { licao: id, exercicio: chave, acertou: !!r.ok, detalhe: r.detalhe });
      if (certeza) E.registrarPrevisao(id, transf ? 'transf' : indice, { certeza, acertou: !!r.ok });
      if (r.ok) {
        resolvido = true;
        x.travar();
        // depois de acertar, a certeza fica marcada e travada; se a pessoa não escolheu, o bloco sai
        if (certezaEl) { if (certeza) certezaEl.querySelectorAll('input').forEach(i => { i.disabled = true; }); else certezaEl.hidden = true; }
        const primeira = transf ? !reg.transf : !reg.etapas[indice];
        E.registrarEtapa(id, indice, { pista, demo, transf, erro: chutes });
        if (primeira) { const g = (transf ? XP_TRANSF : XP_ETAPA) / (demo ? 2 : 1); xpGanho += g; E.ganharXp(g); }
        retorno.className = 'retorno ok'; retorno.setAttribute('role', 'status');
        const resumo = ex.tipo === 'bancada' && x.resumo ? x.resumo() : null;
        if (resumo) {
          // um quadro só de sucesso: o resumo da bancada sai daqui e fica no título; o carimbo da ficha só vem no fim da missão
          F.corpo.querySelector('.banc-veredito.bom')?.classList.add('visualmente-oculto');
        }
        limpar(retorno).append(
          h('p', { class: 'retorno-tit' }, resumo ? L('Meta da bancada cumprida', 'Bench goal met') : t('certo')),
          resumo ? h('p', { class: 'banc-resumo' }, resumo) : null,
          certeza === 3 ? h('p', { class: 'calibra' }, t('calibrou')) : null,
          r.porque ? rico(r.porque) : null, ricoBlocos(ex.explica, { class: 'explica' }));
        dizer(ex.falaOk || (ex.tipo === 'bancada' ? L('Pegou! A suíte cumpre a meta. Agora siga até o fim da missão.', 'Caught it! The suite meets the goal. Now carry on to the end of the mission.') : L('Isso! Mais uma pista confirmada.', 'Yes! One more clue confirmed.')));
        reagir('feliz'); som.certo();
        limpar(F.botoes).append(botao(t('seguir'), 'ouro', () => ir(passo + 1)));
        F.botoes.querySelector('button').focus();
        mostrarRetorno(retorno);
        anunciar(`${t('certo')} ${retorno.textContent}`);
      } else {
        if (RESPOSTA.includes(ex.tipo)) chutes++;
        if (r.porque || r.msg) E.registrarErro(id, r.detalhe || '');
        retorno.className = 'retorno nao'; retorno.setAttribute('role', 'alert');
        limpar(retorno).append(h('p', { class: 'retorno-tit' }, r.quase ? t('quase') : t('ainda')),
          certeza === 3 ? h('p', { class: 'calibra' }, t('surpresa')) : null,
          r.porque ? rico(r.porque) : null, r.msg ? h('p', {}, r.msg) : null,
          h('p', { class: 'small' }, L('Ajuste e verifique de novo, ou peça uma dica.', 'Adjust and check again, or get a hint.')));
        reagir('murcha'); som.erro();
        mostrarRetorno(retorno);
        if (!(pista === 0 && npistas)) dizer(L('Murchei um pouco… Releia o retorno e tente de novo.', 'I wilted a little… Read the feedback and try again.'));
        if (pista === 0 && npistas) dizer(ex.pistas[0]), pista = 1, bDica.textContent = pista < npistas ? `${t('pedirDica')} (${pista + 1}/${npistas + 1})` : t('exemplo');
      }
    }
  }

  // no celular, o retorno e a Gecko ficam abaixo da pergunta: rola até eles, acima do piso de botões
  function mostrarRetorno(el) {
    rolandoSozinho = Date.now() + 900;
    el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function regra() {
    limpar(F.corpo).append(kicker(), h('h1', { tabindex: '-1' }, t('regraDiario')),
      h('div', { class: 'lamina-regra' }, h('p', { class: 'lr-tit' }, tx(mi.titulo)), rico(mi.regra, 'p', { class: 'lr-regra' })));
    dizer(L('Essa vai para o diário. Você vai precisar dela.', 'This one goes in the journal. You\'ll need it.'));
    reagir('feliz');
    limpar(F.botoes).append(botao(L('Anotar e concluir', 'Write it down and finish'), 'ouro', concluir));
    focarTitulo();
  }

  function concluir() {
    const primeira = !E.estado().missoes[id]?.concluida;
    E.concluirMissao(id);
    F.pedirConfirmacao(false);
    if (primeira) { xpGanho += XP_MISSAO; E.ganharXp(XP_MISSAO); }
    ev('licao_fim', { licao: id });
    F.progresso(1, { atual: total, total, fim: true });
    som.fim();
    setTimeout(() => { if (F.corpo.isConnected && F.corpo.querySelector('.fim')) vozDoBicho(); }, 2100); // depois da música, o bicho comemora
    const d = dominio(C, id);
    const novas = novasDesde(C, E.estado(), ganhasAntes);
    const idx = C.ordem.indexOf(id);
    const prox = C.ordem[idx + 1];
    const projetoAberto = !prox && C.projeto;
    // a ficha do mundo no mural: carimbada quando as duas missões estão feitas, com o Juno comemorando; senão, a lupa com "1/2"
    const feitasMundo = mundo.missoes.filter(m => E.estado().missoes[m]?.concluida).length;
    const mundoFeito = feitasMundo === mundo.missoes.length;
    const nn = String(mundo.numero).padStart(2, '0');
    const fichaDoMundo = () => h('div', { class: `vitoria${mundoFeito ? '' : ' meio'}` },
      h('div', { class: 'ficha-ganha' }, h('img', { src: `img/ficha-${mundoFeito ? 'carimbo-ok' : 'lupa'}.webp`, alt: '', width: 220, height: 160 }),
        h('span', { class: 'fg-n' }, nn), h('img', { class: 'fg-icone', src: `img/mundo-${nn}.svg`, alt: '', width: 64, height: 64 }), h('span', { class: 'fg-nome' }, nomeMundo(mundo.numero)),
        mundoFeito ? null : h('span', { class: 'fg-cont' }, `${feitasMundo}/${mundo.missoes.length}`)),
      mundoFeito ? h('figure', { class: 'vitoria-juno-fig' }, h('img', { class: 'vitoria-juno', src: 'img/juno-feliz-lista.webp', alt: '', width: 560, height: 360 }), h('figcaption', {}, h('b', {}, 'Juno: '), L('“Essa vai para a minha lista de casos!”', '“That one goes on my list of cases!”'))) : null,
      h('p', { class: 'vitoria-tx' }, mundoFeito ? L(`Ficha ${nn} carimbada no mural.`, `Card ${nn} stamped on the board.`) : L(`Ficha ${nn}: ${feitasMundo} de ${mundo.missoes.length} missões. Falta a outra para o carimbo.`, `Card ${nn}: ${feitasMundo} of ${mundo.missoes.length} missions. The other one earns the stamp.`)));
    limpar(etiquetas); // no fim da missão as palavras do caso já não servem: sobra a Gecko comemorando
    limpar(F.corpo).append(h('div', { class: 'fim' },
      h('p', { class: 'kicker' }, tx(mi.titulo)),
      h('h1', { tabindex: '-1' }, t('fimTitulo')),
      fichaDoMundo(),
      h('p', { class: 'fim-xp' }, xpGanho ? t('fimXp', { n: xpGanho }) : L('Sem XP novo: esta você já tinha feito.', 'No new XP: you had done this one before.')),
      h('p', { class: 'fim-nivel' }, h('span', { class: 'fim-estrelas', 'aria-hidden': 'true' }, '★'.repeat(d) + '☆'.repeat(3 - d)), ' ', t('fimNivel', { n: t(`nivel${d}`) })),
      h('p', { class: 'small' }, t(`nivelExp${d}`)),
      avisoNovas(novas)));
    const falaFim = mundoFeito ? (prox ? (() => { const mp = C.mundos.find(w => w.missoes.includes(prox)); const np = String(mp.numero).padStart(2, '0'); return L(`Mundo ${nn} fechado. A próxima pista está no Mundo ${np}, ${nomeMundo(mp.numero)}: “${tx(C.missoes[prox].titulo)}”.`, `World ${nn} closed. The next clue is in World ${np}, ${nomeMundo(mp.numero)}: “${tx(C.missoes[prox].titulo)}”.`); })() : L('Os 12 mundos estão carimbados. O dossiê do projeto final está aberto.', 'All 12 worlds are stamped. The final project dossier is open.')) : L('Falta a outra missão deste mundo para a ficha ganhar o carimbo.', 'The other mission in this world is still to do before the card gets its stamp.');
    dizer(falaFim);
    // no celular a Gecko não aparece no fim (a tela cabe inteira): a fala dela vira uma linha da própria folha
    F.corpo.querySelector('.fim').append(h('p', { class: 'fim-prox' }, h('b', {}, 'Gecko: '), falaFim));
    reagir('feliz');
    limpar(F.botoes).append(
      botao(t('paraEstante'), 'couro', () => { location.hash = '#/'; }),
      prox ? botao(t('proxima'), 'ouro', () => { location.hash = `#/missao/${prox}`; }) : projetoAberto ? botao(t('projeto'), 'ouro', () => { location.hash = '#/projeto'; }) : null);
    focarTitulo();
    anunciar(`${t('fimTitulo')}. ${xpGanho ? t('fimXp', { n: xpGanho }) : ''}`);
  }

  ir(passo);
}
