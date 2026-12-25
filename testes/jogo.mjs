// Joga o Gecko.test inteiro pela interface, no Chromium: as 24 missões em ordem (com cada tipo de exercício, inclusive
// as bancadas em que os testes rodam de verdade), erra de propósito para ver o retorno, usa as dicas, confere o mural de mundos, diário, carimbos, revisão, "Já sei um pouco",
// projeto final e certificado; também PT/EN e celular. Uso: node testes/jogo.mjs http://localhost:8765/
import { createRequire } from 'module';
import { C, jogarMissao, fazerProjeto, responder, botao } from './ajudante.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
let falhas = 0, oks = 0;
const ok = (c, m) => { if (c) oks++; else { falhas++; console.log('  FALHOU:', m); } };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
const p = await ctx.newPage();
const erros = [];
p.on('pageerror', e => erros.push(e.message));
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) erros.push(m.text()); });

// início
await p.goto(BASE);
await p.locator('.entrada h1').waitFor();
ok(await p.locator('.ficha-mural[data-mundo]').count() === 12, 'mural com 12 fichas');
ok(await p.locator('.ficha-mural.fita[data-mundo]').count() === 11, 'só o primeiro mundo aberto no começo');
ok(await p.locator('.dossie.travado').count() === 1, 'projeto final no mural, fechado');
await p.goto(`${BASE}#/projeto`);
await p.locator('.dossie-grande h1').waitFor();
ok((await p.locator('.dossie-falta').textContent()).includes('24'), 'o dossiê fechado diz quanto falta');
await p.goto(`${BASE}#/`);
await p.locator('.entrada h1').waitFor();
ok(await p.locator('.voltar-cf[href="/code-fauna/"]').count() === 1, 'botão de voltar à Code Fauna no topo');
ok(await p.locator('a[href="/code-fauna/privacidade/"]').count() === 1, 'link de privacidade no rodapé');

// primeira missão: errar, pedir dica, depois acertar
const m1 = C.missoes.m01a;
await p.goto(`${BASE}#/missao/m01a`);
await botao(p, 'Começar a missão').click();
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.aviso').count() === 1, 'verificar sem escolher avisa');
await responder(p, m1.etapas[0], false);
await botao(p, 'Verificar').click();
ok(await p.locator('.retorno.nao').count() === 1, 'resposta errada mostra o retorno de erro');
ok((await p.locator('.balao').textContent()).length > 10, 'a Gecko dá a primeira dica sozinha depois do erro');
await p.locator('.piso-botoes .btn').first().click();
await p.locator('.piso-botoes .btn').first().click();
ok(await p.locator('.balao .balao-tit').count() === 1, 'a última dica mostra o raciocínio');
// sair no meio da missão pede confirmação; "continuar" fica na missão
await p.locator('.foco-fechar').click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 1, 'o ✕ no meio da missão pede confirmação');
await p.locator('dialog.sair-dialogo button', { hasText: 'Continuar na missão' }).click();
ok(await p.locator('dialog.sair-dialogo[open]').count() === 0 && /#\/missao\/m01a/.test(p.url()), 'continuar fecha o diálogo e fica na missão');

// todas as missões, em ordem
const tipos = new Set();
for (const id of C.ordem) {
  await jogarMissao(p, BASE, id, { aoExercicio: ex => tipos.add(ex.tipo) });
  ok(await p.locator('.fim h1').textContent() === 'Missão concluída', `${id} concluída`);
}
ok(['escolha', 'multipla', 'classificar', 'ordenar', 'bancada', 'numero'].every(t => tipos.has(t)), `todos os tipos jogados (${[...tipos].join(', ')})`);
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('gecko-test:v1')));
ok(C.ordem.every(id => st.missoes[id]?.concluida), 'progresso salvo com as 24 missões');
ok(st.xp > 1000, `XP acumulado (${st.xp})`);

// estante completa, volume, diário, selos
await p.goto(BASE);
await p.locator('.entrada h1').waitFor();
ok(await p.locator('.ficha-mural.carimbo-ok[data-mundo]').count() === 12, 'as 12 fichas carimbadas');
ok(await p.locator('.dossie:not(.travado) a.btn.ouro[href="#/projeto"]').count() === 1, 'projeto final aberto');
await p.goto(`${BASE}#/mundo/5`);
ok(await p.locator('.cap.concluida').count() === 2, 'mundo 5 com as 2 missões concluídas');
await p.goto(`${BASE}#/diario`);
ok(await p.locator('.diario li').count() === 24, 'diário com 24 regras');

// projeto final e certificado
await fazerProjeto(p, BASE);
ok((await p.locator('.foco-corpo h1').textContent()).includes('aprovou'), 'projeto final aprovado com as melhores decisões');
await p.goto(`${BASE}#/conquistas`);
ok(await p.locator('.selos li.ganho').count() >= 6, 'selos ganhos');
await p.goto(`${BASE}#/certificado`);
await p.locator('.certificado').waitFor();
ok((await p.locator('.cert-texto').textContent()).includes('24 missões'), 'certificado com as 24 missões');

// revisão (fichas vencidas: volta a data de conclusão em 2 dias)
await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('gecko-test:v1')); for (const m of Object.values(e.missoes)) m.concluidaEm -= 2 * 86400000; localStorage.setItem('gecko-test:v1', JSON.stringify(e)); });
await p.goto(`${BASE}#/revisao`); await p.reload();
await p.locator('.foco-corpo h1').waitFor();
ok(await p.locator('.foco-corpo .fichas label').count() >= 3, 'revisão mostra uma ficha');

// "Já sei um pouco" num navegador limpo libera o ato 2
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR', isMobile: true, hasTouch: true });
const q = await ctx2.newPage();
q.on('pageerror', e => erros.push(e.message));
await q.goto(`${BASE}#/diagnostico/2`);
const ato2 = C.mundos.filter(m => m.ato === 2);
for (const id of [0, 1, 2, 3].map(k => ato2[k % ato2.length].missoes[(k + Math.floor(k / ato2.length)) % 2])) {
  const ex = C.missoes[id].revisao[0];
  await q.locator('.foco-corpo .fichas label').nth(ex.opcoes.findIndex(o => o.certa)).click();
  await q.locator('.piso-botoes .btn').click();
}
await q.goto(BASE);
await q.locator('.entrada h1').waitFor();
ok(await q.locator('a[href="#/mundo/5"]').count() === 1, 'diagnóstico liberou o ato 2');
ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular sem rolagem lateral');

// inglês
await q.goto(`${BASE}?lang=en`);
await q.locator('.entrada h1').waitFor();
ok(/Start|Continue/.test(await q.locator('.entrada .btn').textContent()), 'inglês pelo ?lang=en');
ok(await q.evaluate(() => document.documentElement.lang) === 'en', 'lang="en" no html');

ok(!erros.length, 'sem erros de JavaScript: ' + erros.join(' | '));
await b.close();
console.log(`jogo: ${oks} verificações certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
