// Gecko.test: regras de liberação e de domínio, num lugar só (a rede, o sumário e a missão usam as mesmas).
import * as E from './estado.js';

export const feita = id => !!E.estado().missoes[id]?.concluida;
const passou = id => feita(id) || !!E.estado().missoes[id]?.pulada;
// As missões abrem em ordem; o teste "Já sei um pouco" libera um ato inteiro.
export function liberada(C, id) {
  const i = C.ordem.indexOf(id);
  return i <= 0 || passou(C.ordem[i - 1]) || passou(id);
}
export function situacao(C, id) {
  const m = E.estado().missoes[id];
  if (m?.concluida) return 'concluida';
  if (m && (m.passo > 0 || Object.keys(m.etapas || {}).length)) return 'emAndamento';
  if (m?.pulada) return 'pulada';
  return liberada(C, id) ? 'nova' : 'travada';
}
export const mundoLiberado = (C, mundo) => liberada(C, mundo.missoes[0]);
export const feitasNoMundo = mundo => mundo.missoes.filter(feita).length;
export function proximaMissao(C) {
  const ult = E.estado().ultima;
  if (ult && C.missoes[ult] && !feita(ult) && (E.estado().missoes[ult]?.passo || 0) > 0) return ult;
  return C.ordem.find(id => !feita(id) && liberada(C, id)) || null;
}
// Marca da missão: 1 com o raciocínio pronto, 2 sem ajuda nas etapas, 3 levou para um caso novo (sem ajuda)
export function dominio(C, id) {
  const m = E.estado().missoes[id], mi = C.missoes[id];
  if (!m?.concluida) return 0;
  const etapas = mi.etapas.map((_, i) => m.etapas?.[i]);
  if (etapas.some(e => !e || e.demo)) return 1;
  if (!m.transf || m.transf.demo || m.transf.pista > 0 || [...etapas, m.transf].reduce((s, e) => s + (e.erro || 0), 0) > 1) return 2;
  return 3;
}
export const totalFeitas = C => C.ordem.filter(feita).length;
