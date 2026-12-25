// Conta opcional no navegador, com o Supabase simulado (nenhuma requisição real sai daqui). A biblioteca de login é a
// de verdade, a mesma que o site serve, e passa pela CSP da página: se ela faltar ou for trocada, este teste falha.
// 1) js/vendor/supabase.js existe e é a cópia oficial do supabase-js (SHA-256 conferido).
// 2) Quem não entra não baixa a biblioteca nem faz requisição de conta.
// 3) "Entrar" carrega a biblioteca e leva ao login com PKCE, com a volta para o jogo.
// 4) Com uma sessão guardada (como a de outro jogo), o jogo abre conectado, lê e grava o progresso na nuvem.
// Uso: node testes/conta.mjs http://localhost:8765/   (servidor na raiz do repositório)
import { createRequire } from 'module';
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);

const BASE = (process.argv[2] || 'http://localhost:8765/').replace(/\/?$/, '/');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SB = 'https://mssudkzjvzbbdnlwnxso.supabase.co';
const SESSAO = 'sb-mssudkzjvzbbdnlwnxso-auth-token';
const TABELA = fs.readFileSync(path.join(RAIZ, 'js/jogo/conta.js'), 'utf8').match(/const TABELA = '(\w+)'/)[1];

// Pacote @supabase/supabase-js do npm, arquivo dist/umd/supabase.js. Ao atualizar a biblioteca, troque os dois valores.
const VERSAO = '2.119.2';
const SHA256 = '8816af04d9915dbba1882d6f84f0b402dc40268063a63d9c66d24f52f371c263';

let falhas = 0, oks = 0;
const ok = (cond, msg) => { if (cond) oks++; else { falhas++; console.log('  FALHOU:', msg); } };
const fim = () => { console.log(`conta: ${oks} verificações certas, ${falhas} falhas`); process.exit(falhas ? 1 : 0); };

// 1) o arquivo
const lib = path.join(RAIZ, 'js/vendor/supabase.js');
if (!fs.existsSync(lib)) { ok(false, 'js/vendor/supabase.js não existe: sem ele ninguém consegue entrar na conta'); fim(); }
ok(createHash('sha256').update(fs.readFileSync(lib)).digest('hex') === SHA256, `js/vendor/supabase.js não é a cópia oficial do supabase-js ${VERSAO}`);

const { chromium } = require('playwright');
const b = await chromium.launch();

async function abrir(preparar) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  const erros = [], pedidos = [];
  await ctx.route(SB + '/**', r => {
    const q = r.request(), u = q.url();
    pedidos.push(`${q.method()} ${u.slice(SB.length)}`);
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.includes('/auth/v1/settings')) return r.fulfill({ headers: cors, json: { external: { google: true, github: true, azure: false } } });
    if (u.includes('/auth/v1/authorize')) return r.fulfill({ contentType: 'text/html', body: '<p>login simulado</p>' });
    if (u.includes(`/rest/v1/${TABELA}`)) return q.method() === 'GET' ? r.fulfill({ headers: cors, json: [] }) : r.fulfill({ status: 201, headers: cors });
    return r.fulfill({ status: 404, headers: cors, json: {} });
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => erros.push(e.message));
  p.on('request', r => { if (/\/vendor\/supabase\.js/.test(r.url())) pedidos.push('biblioteca'); });
  if (preparar) await p.addInitScript(...preparar);
  await p.goto(BASE);
  await p.locator('.conta-btn').first().waitFor();
  return { ctx, p, erros, pedidos };
}

// 2 e 3) sem conta, e depois "Entrar"
{
  const { ctx, p, erros, pedidos } = await abrir();
  await p.waitForTimeout(800);
  ok(!pedidos.length, `sem conta, nada de login é carregado (${pedidos.join(', ')})`);
  await p.locator('.conta-btn').first().click();
  const github = p.getByRole('button', { name: 'Entrar com GitHub' });
  await github.waitFor();
  ok(await p.getByRole('button', { name: 'Entrar com Google' }).count() === 1, 'a janela mostra o Google');
  ok(await p.getByRole('button', { name: 'Entrar com Microsoft' }).count() === 0, 'a janela esconde o provedor desligado');
  await github.click();
  const foi = await p.waitForURL(/\/auth\/v1\/authorize/, { timeout: 10000 }).then(() => true, () => false);
  ok(foi, '"Entrar com GitHub" leva para a página de login');
  if (foi) {
    const u = new URL(p.url());
    ok(u.searchParams.get('provider') === 'github', 'o login é o do GitHub');
    ok(u.searchParams.get('redirect_to') === BASE, `a volta é para o jogo (${u.searchParams.get('redirect_to')})`);
    ok(!!u.searchParams.get('code_challenge'), 'o login usa PKCE');
  }
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

// 4) sessão guardada
{
  const agora = Math.floor(Date.now() / 1000), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'teste@example.com', user_metadata: { full_name: 'Pessoa Teste' }, app_metadata: { provider: 'github' } };
  const sessao = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, role: 'authenticated', exp: agora + 3600 })}.teste`, refresh_token: 'teste', token_type: 'bearer', expires_in: 3600, expires_at: agora + 3600, user };
  const { ctx, p, erros, pedidos } = await abrir([([k, s]) => localStorage.setItem(k, s), [SESSAO, JSON.stringify(sessao)]]);
  const dentro = await p.locator('.conta-btn.dentro').first().waitFor({ timeout: 10000 }).then(() => true, () => false);
  ok(dentro, 'com sessão guardada, o jogo abre conectado');
  ok(pedidos.some(x => x.startsWith(`GET /rest/v1/${TABELA}`)), 'lê o progresso da nuvem');
  ok(pedidos.some(x => x.startsWith(`POST /rest/v1/${TABELA}`)), 'grava o progresso na nuvem');
  ok(!erros.length, `sem erros na página: ${erros.join(' | ')}`);
  await ctx.close();
}

await b.close();
fim();
