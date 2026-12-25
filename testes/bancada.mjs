// Confere cada bancada do jogo sem navegador: o texto inicial NÃO cumpre a meta (senão o exercício não ensina nada)
// e a solução cumpre (pega o defeito, mata os mutantes, não acusa o código certo). Tudo é determinístico.
// Uso: node testes/bancada.mjs
import fs from 'fs';
import { conferirBancada, analisar, rodarSuite } from '../js/jogo/bancada.js';
import { SISTEMAS } from '../js/jogo/sistemas.js';
const J = JSON.parse(fs.readFileSync(new URL('../conteudo/jogo.json', import.meta.url)));
const txt = x => (typeof x === 'string' ? x : x.pt);
let n = 0, falhas = 0;
const exs = [];
for (const m of Object.values(J.missoes)) for (const ex of [...m.etapas, m.transf]) if (ex && ex.tipo === 'bancada') exs.push([m.id, ex]);
if (J.projeto) for (const d of J.projeto.decisoes || []) if (d.bancada) exs.push(['projeto', d.bancada]);
for (const [id, ex] of exs) {
  n++;
  const ini = conferirBancada(txt(ex.inicial), ex), sol = conferirBancada(txt(ex.solucao), ex);
  if (ini.ok) { falhas++; console.log(`FALHA ${id}: o texto inicial já cumpre a meta`); }
  if (!sol.ok) { falhas++; console.log(`FALHA ${id}: a solução não cumpre a meta (${sol.problemas.join(', ')}) ${sol.sintaxe ? sol.sintaxe.msg : ''} ${sol.mutantes.filter(x => !x.morto).map(x => x.id).join(' ')} ${(sol.certa?.testes || []).filter(t => !t.ok).map(t => t.msg).join(' | ')}`); }
}
// mensagens em inglês quando a página está em inglês
{
  n++;
  const sis = Object.keys(SISTEMAS)[0];
  globalThis.document = { documentElement: { lang: 'en' } };
  let r;
  try { r = rodarSuite(analisar("test('x', () => { expect(1).toBe(2) })"), sis, 'certa', 7); } finally { delete globalThis.document; }
  const msg = r.testes[0] && r.testes[0].msg;
  if (msg !== 'expected 2, received 1') { falhas++; console.log(`FALHA i18n: toBe em inglês saiu "${msg}"`); }
  const pt = rodarSuite(analisar("test('x', () => { expect(1).toBe(2) })"), sis, 'certa', 7).testes[0].msg;
  if (pt !== 'esperado 2, veio 1') { falhas++; console.log(`FALHA i18n: toBe em português saiu "${pt}"`); }
}
// a falha aponta a linha do expect que falhou, não a do test(...)
{
  n++;
  const sis = Object.keys(SISTEMAS)[0];
  const txt = "test('várias linhas', () => {\n  // comentário\n  const a = 1;\n  expect(a).toBe(1);\n  expect(a).toBe(2);\n});";
  const r = rodarSuite(analisar(txt), sis, 'certa', 7).testes[0];
  if (r.ok || r.linha !== 5) { falhas++; console.log(`FALHA linha: a falha apontou a linha ${r.linha}, esperava 5`); }
}
console.log(`bancada: ${n} exercícios, ${falhas} falhas`);
if (!n || falhas) process.exit(1);
