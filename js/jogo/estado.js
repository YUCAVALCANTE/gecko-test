// Gecko.test: progresso e ajustes no localStorage, com versão. Junta o progresso local com o da conta.
const CHAVE = 'gecko-test:v1';
const VERSAO = 1;

const novo = () => ({
  v: VERSAO,
  ajustes: { textoMaior: false, contraste: false, animacoes: null, sons: true, metricas: true },
  missoes: {}, licoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: false, diagnostico: false, xp: 0,
});

let E = novo(), disponivel = true, aoSalvar = () => {};
export function quandoSalvar(fn) { aoSalvar = fn; }

// ---------- o progresso não se perde por causa de outra aba, de outro aparelho ou de outra pessoa ----------
// O que vem do aparelho ou da conta pode estar estragado por dentro: cada campo volta ao tipo certo em vez de travar o jogo.
const GAVETAS = ['missoes']; // onde ficam as fichas do que a pessoa fez
const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const fichas = o => Object.fromEntries(Object.entries(objeto(o)).filter(([, f]) => f && typeof f === 'object'));
function arrumar(j) {
  const n = novo(), r = { ...n, ...j, ajustes: { ...n.ajustes, ...objeto(j.ajustes) } };
  for (const [k, p] of Object.entries(n)) {
    if (Array.isArray(p)) r[k] = Array.isArray(r[k]) ? r[k] : [];
    else if (p && typeof p === 'object') r[k] = objeto(r[k]);
    else if (typeof p === 'number') r[k] = Number(r[k]) || 0;
  }
  for (const g of [...GAVETAS, 'revisao']) r[g] = fichas(r[g]);
  for (const m of Object.values(r.missoes)) { m.etapas = objeto(m.etapas); m.previsoes = objeto(m.previsoes); m.erros = Array.isArray(m.erros) ? m.erros : []; }
  r.dias = r.dias.filter(Number.isFinite);
  return r;
}

// Duas abas gravam no mesmo lugar: antes de gravar, o que a outra aba escreveu é lido e juntado.
let gravado = null, aoVirDeFora = () => {};
export function quandoVierDeFora(fn) { aoVirDeFora = fn; }
function doAparelho() {
  const bruto = localStorage.getItem(CHAVE);
  if (!bruto || bruto === gravado) return null;
  gravado = bruto;
  try { const j = JSON.parse(bruto); return j && j.v === VERSAO ? arrumar(j) : null; } catch { return null; }
}
function juntarAparelho(ajustes) {
  const d = doAparelho();
  if (!d) return false;
  if ((d.limpo || 0) > (E.limpo || 0)) { const aj = E.ajustes; E = d; if (!ajustes) E.ajustes = aj; return true; } // a outra aba apagou tudo
  if ((d.limpo || 0) < (E.limpo || 0)) return false; // quem apagou foi esta aba
  juntar(d);
  E.zero = Math.max(E.zero || 0, d.zero || 0);
  for (const k of Object.keys(d)) E[k] ??= d[k];
  if (ajustes) E.ajustes = d.ajustes;
  return true;
}

export function carregar() {
  try { const d = doAparelho(); if (d) E = d; } catch { disponivel = false; }
  globalThis.addEventListener?.('storage', ev => { if (ev.key !== CHAVE || !ev.newValue) return; try { if (juntarAparelho(true)) aoVirDeFora(); } catch { /* sem armazenamento */ } });
  return E;
}

function gravar() {
  try { juntarAparelho(); const x = JSON.stringify(E); localStorage.setItem(CHAVE, x); gravado = x; disponivel = true; } catch { disponivel = false; globalThis.dispatchEvent?.(new Event('sem-guardar')); }
}
export function salvar() { gravar(); aoSalvar(); }
export const armazenamentoOk = () => disponivel;
export const estado = () => E;

// Dia local (número de dias desde 1970 no fuso da pessoa)
export const hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

// Entre duas resoluções da mesma etapa fica a melhor: sem o raciocínio pronto, com menos dicas, com menos erros de resposta.
const custo = e => (e.demo ? 1000 : 0) + (e.pista || 0) * 50 + Math.min(e.erro || 0, 49);
const melhor = (a, b) => (!a || (b && custo(b) < custo(a)) ? b : a) || null;

// Só o que vai para a nuvem (ajustes ficam no aparelho)
export function progresso() {
  const { missoes, licoes, dias, meta, revisao, revisoes, antesVisto, diagnostico, xp, zero } = E;
  return { v: VERSAO, missoes, licoes, dias, meta, revisao, revisoes, antesVisto, diagnostico, xp, ...(zero ? { zero } : {}) };
}

function juntar(nuvem) {
  for (const [id, m] of Object.entries(nuvem.missoes || {})) {
    const l = E.missoes[id];
    if (!l) { E.missoes[id] = m; continue; }
    const etapas = { ...m.etapas };
    for (const [i, e] of Object.entries(l.etapas || {})) etapas[i] = melhor(e, etapas[i]);
    l.etapas = etapas;
    l.transf = melhor(l.transf, m.transf);
    l.concluida = l.concluida || m.concluida;
    l.concluidaEm = Math.min(l.concluidaEm || Infinity, m.concluidaEm || Infinity);
    if (!isFinite(l.concluidaEm)) delete l.concluidaEm;
    l.previsoes = { ...m.previsoes, ...l.previsoes };
    if (m.respostas || l.respostas) l.respostas = { ...m.respostas, ...l.respostas }; // projeto final
    if (m.nota || l.nota) l.nota = Math.max(m.nota || 0, l.nota || 0);
    if (m.tentativas || l.tentativas) l.tentativas = Math.max(m.tentativas || 0, l.tentativas || 0);
    l.erros = [...new Set([...(m.erros || []), ...(l.erros || [])])].slice(-10);
    juntarPasso(l, m);
    l.pulada = l.pulada || m.pulada || false;
  }
  E.licoes = { ...nuvem.licoes, ...E.licoes };
  E.dias = [...new Set([...(nuvem.dias || []), ...E.dias])].sort((a, b) => a - b).slice(-400);
  if ((nuvem.meta?.em || 0) > (E.meta?.em || 0) || (!E.meta?.em && !E.meta?.porSemana && nuvem.meta?.porSemana)) E.meta = nuvem.meta;
  for (const [id, r] of Object.entries(nuvem.revisao || {})) {
    const l = E.revisao[id];
    if (!l || r.t > l.t) E.revisao[id] = r;
  }
  E.revisoes = [...new Set([...(nuvem.revisoes || []), ...(E.revisoes || [])])].sort((a, b) => a - b).slice(-400);
  E.antesVisto = E.antesVisto || nuvem.antesVisto;
  E.diagnostico = E.diagnostico || nuvem.diagnostico || false;
  E.xp = Math.max(E.xp || 0, nuvem.xp || 0);
}

// Junta o progresso da conta com o deste aparelho sem perder nada dos dois lados. Só um "apagar" pedido na própria conta,
// mais novo que o outro lado, vale por cima. Grava no aparelho sem pedir outro envio.
export function juntarProgresso(nuvem, dono) {
  if (dono && E.dono && E.dono !== dono) trocarDeDono();
  if (nuvem && nuvem.v === VERSAO) {
    const n = arrumar(nuvem), mesma = !!dono && E.dono === dono, zn = n.zero || 0, zl = E.zero || 0;
    if (mesma && zn > zl) { const { ajustes, limpo } = E, depois = feitasDepois(zn); E = { ...n, ajustes, limpo }; juntar(depois); }
    else juntar(mesma && zl > zn ? feitasDepois(zl, n) : n); // apagado aqui: da conta, só vale o que veio depois
    E.zero = mesma ? Math.max(zn, zl) : zn;
  }
  if (dono) { E.dono = dono; retomarGuardado(dono); }
  gravar();
}
// Aparelho dividido: quem saiu sem conseguir subir deixou o progresso aqui. Se entra outra pessoa, ele não se mistura com o dela:
// fica guardado à parte e volta quando o dono entrar de novo.
const lugarDe = dono => `${CHAVE}:guardado:${dono}`;
function trocarDeDono() {
  try { localStorage.setItem(lugarDe(E.dono), JSON.stringify(progresso())); } catch { /* sem espaço */ }
  E = { ...novo(), ajustes: { ...E.ajustes, nome: '' }, limpo: Math.max(Date.now(), (E.limpo || 0) + 1) };
}
function retomarGuardado(dono) {
  try {
    const g = JSON.parse(localStorage.getItem(lugarDe(dono)) || 'null');
    if (!g) return;
    const n = arrumar(g), z = E.zero || 0;
    juntar(z > (n.zero || 0) ? feitasDepois(z, n) : n); localStorage.removeItem(lugarDe(dono));
  } catch { /* estragado ou sem armazenamento */ }
}
// O progresso foi apagado em outro aparelho. O que é de antes some junto; o que foi feito depois fica.
function feitasDepois(t, de = E) {
  const r = novo();
  for (const g of GAVETAS) for (const [id, m] of Object.entries(de[g] || {})) {
    if (m.concluida && (m.concluidaEm || m.em || 0) > t) { r[g][id] = m; continue; }
    const etapas = Object.fromEntries(Object.entries(objeto(m.etapas)).filter(([, e]) => (e?.em || 0) > t));
    if (Object.keys(etapas).length || (m.passoEm || 0) > t) r[g][id] = { ...m, ...(m.etapas ? { etapas } : {}), concluida: false, concluidaEm: undefined, nota: undefined };
  }
  return r;
}
// O passo em que a pessoa parou: vale o mais recente, para uma missão terminada não voltar ao meio.
function juntarPasso(l, m) {
  const tl = l.passoEm || 0, tm = m.passoEm || 0;
  if (tm > tl) { l.passo = m.passo || 0; l.passoEm = tm; return true; }
  if (tm === tl && (m.passo || 0) > (l.passo || 0)) { l.passo = m.passo; return true; }
  return false;
}

// Esvazia o aparelho. Com dono (quem está na conta), marca também a conta, e o vazio vale por cima do que está lá.
export function limparProgresso(dono) {
  const aj = E.ajustes, agora = Math.max(Date.now(), (E.limpo || 0) + 1);
  E = { ...novo(), ajustes: aj, limpo: agora };
  if (dono) { E.zero = agora; E.dono = dono; }
  salvar();
}

export function missao(id) {
  return E.missoes[id] || (E.missoes[id] = { etapas: {}, transf: null, concluida: false, passo: 0, previsoes: {}, erros: [] });
}

export function registrarAtividade() {
  const d = hoje();
  if (E.dias[E.dias.length - 1] !== d) E.dias.push(d);
}

// Registra uma etapa resolvida. A primeira resolução vale; jogar de novo só melhora (tira a marca de exemplo).
export function registrarEtapa(id, indice, { pista = 0, demo = false, transf = false, erro = 0 } = {}) {
  const m = missao(id);
  const novoReg = { pista, demo, em: Date.now(), ...(erro ? { erro } : {}) };
  if (transf) m.transf = melhor(m.transf, novoReg); else m.etapas[indice] = melhor(m.etapas[indice], novoReg);
  registrarAtividade();
  salvar();
}

// Previsão com grau de certeza (1 chute, 2 acho, 3 tenho certeza); a primeira vale, para a calibração ser honesta.
export function registrarPrevisao(id, indice, p) { const m = missao(id); if (!m.previsoes[indice]) { m.previsoes[indice] = p; salvar(); } }
export function registrarErro(id, texto) {
  const m = missao(id);
  m.erros = [...(m.erros || []), String(texto).slice(0, 200)].slice(-10);
  salvar();
}
export function salvarPasso(id, passo) { const f = missao(id); f.passo = passo; f.passoEm = Date.now(); E.ultima = id; salvar(); }
export function concluirMissao(id) {
  const m = missao(id);
  if (!m.concluida) { m.concluida = true; m.concluidaEm = Date.now(); }
  m.passo = 0; m.passoEm = Date.now();
  salvar();
}
export function marcarLicao(id) { E.licoes[id] = true; salvar(); }
export function marcarAntes() { E.antesVisto = true; salvar(); }
// Diagnóstico "Já sei um pouco": a missão que a pessoa já domina fica liberada (não conta como concluída para o certificado)
export function marcarPulada(id) { const m = missao(id); m.pulada = true; E.diagnostico = true; salvar(); }
export function ajustar(chave, valor) { E.ajustes[chave] = valor; salvar(); }

// ---------- revisão espaçada e meta semanal ----------
// Caixas de Leitner: acertar de primeira empurra a pergunta para a próxima caixa; errar volta para a primeira.
export function responderRevisao(item, acertou) {
  const r = E.revisao[item];
  const b = acertou ? Math.min((r?.b ?? 0) + 1, 5) : 0;
  E.revisao[item] = { b, t: hoje() };
  salvar();
}
export function concluirRevisao() {
  const d = hoje();
  if (!E.revisoes) E.revisoes = [];
  if (!E.revisoes.includes(d)) E.revisoes.push(d);
  registrarAtividade();
  salvar();
}
export function definirMeta(n) { E.meta = { ...(E.meta || {}), porSemana: n, em: Date.now() }; salvar(); }
// Dias com atividade na semana atual (de segunda a domingo). O dia 0 (1/1/1970) foi uma quinta-feira.
export function inicioDaSemana(d = hoje()) { return d - ((d + 3) % 7); }
export function diasNaSemana(d = hoje()) {
  const ini = inicioDaSemana(d);
  return E.dias.filter(x => x >= ini && x <= d).length;
}

// ---------- XP, nível e sequência ----------
export function ganharXp(n) { E.xp = (E.xp || 0) + n; salvar(); }
// Nível: cada um pede um pouco mais de XP que o anterior (0, 60, 160, 320, 560, 900, 1360)
export const LIMIARES = [0, 60, 160, 320, 560, 900, 1360];
export function nivel(xp = E.xp || 0) {
  let n = 1;
  LIMIARES.forEach((l, i) => { if (xp >= l) n = i + 1; });
  const prox = LIMIARES[n] ?? null;
  return { n, atual: LIMIARES[n - 1], prox };
}
// Dias seguidos com atividade, contando até hoje (ou até ontem, se hoje ainda não jogou)
export function sequencia() {
  const d = new Set(E.dias), h = hoje();
  let x = d.has(h) ? h : h - 1, n = 0;
  while (d.has(x)) { n++; x--; }
  return n;
}
