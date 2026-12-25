// Auditoria de acessibilidade do site da ementa: axe-core (WCAG 2.0/2.1/2.2 A e AA + boas práticas)
// em português e inglês, no computador, no celular e em 320 px; também confere rolagem lateral,
// alvos de toque de pelo menos 24 px e a ementa aberta. Uso: python3 -m http.server 8000 e
// node testes/acessibilidade.mjs [http://localhost:8000/]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://localhost:8000/';
const b = await chromium.launch();
let problemas = 0;
for (const [nome, w, h] of [['computador', 1280, 900], ['celular', 390, 844], ['320 px', 320, 700]]) {
  for (const movimento of ['reduce', 'no-preference']) {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: movimento, bypassCSP: true }); // a ementa tem CSP; o axe entra por script inline só no teste
    for (const lang of ['pt', 'en']) {
      await p.goto(`${BASE}?lang=${lang}`); await p.waitForTimeout(400);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await p.evaluate(() => document.querySelectorAll('.revela').forEach((el) => el.classList.add('visivel')));
      // pergunta para jogar: metade das rodadas audita o começo, a outra metade joga até o fim (parte por parte, com um erro)
      if (movimento === 'reduce' && await p.locator('[data-pergunta]').count()) {
        for (const x of await p.locator('.pg-parte').all()) await x.click();
        const rodadas = await p.locator('[data-rodada]').count();
        for (let k = 1; k <= Math.max(rodadas, 1); k++) {
          const caixa = rodadas ? p.locator(`[data-rodada="${k}"]`) : p;
          if (rodadas) {
            await caixa.locator('.pg-op[data-certa="0"]').first().click();
            await caixa.locator('.pg-op[data-certa="1"]').click();
          } else {
            for (const x of await caixa.locator('.pg-op[data-certa="0"]').all()) await x.click();
            await caixa.locator('.pg-op[data-certa="1"]').click();
          }
          if (rodadas && k < rodadas) await caixa.locator('[data-segue]').click();
        }
        if (!(await p.locator('[data-fim]').isVisible())) { problemas++; console.log(`✗ ${nome} ${lang}: a pergunta não chegou ao fim`); }
      }
      await p.waitForTimeout(800);
      await p.addScriptTag({ content: axe });
      const r = await p.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      const extra = await p.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > window.innerWidth) out.push('rolagem lateral');
        document.querySelectorAll('a, button, summary').forEach((el) => {
          const q = el.getBoundingClientRect();
          if (q.width && q.height && (q.width < 24 || q.height < 24) && !el.closest('p, li, dd')) out.push('alvo pequeno: ' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30));
        });
        return out;
      });
      for (const v of r.violations) { problemas++; console.log(`✗ ${nome} ${lang} ${movimento}: ${v.id} → ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`); }
      for (const x of extra) { problemas++; console.log(`✗ ${nome} ${lang}: ${x}`); }
      if (!r.violations.length && !extra.length) console.log(`✓ ${nome} ${lang} ${movimento === 'reduce' ? '(sem movimento)' : ''}`);
    }
    await p.close();
  }
}
await b.close();
console.log(problemas ? `\n${problemas} problema(s).` : '\nNenhum problema encontrado.');
process.exit(problemas ? 1 : 0);
