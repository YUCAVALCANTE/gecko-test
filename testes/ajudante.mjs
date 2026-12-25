// Ajudante dos testes: responde cada tipo de exercício pela interface, usando a resposta certa do conteúdo.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const C = JSON.parse(fs.readFileSync(path.join(RAIZ, 'conteudo/jogo.json'), 'utf8'));
const tx = (o, l = 'pt') => typeof o === 'string' ? o : o[l];
const limpa = s => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

export async function responder(p, ex, certo = true) {
  const corpo = p.locator('.foco-corpo');
  if (ex.tipo === 'escolha') {
    const i = ex.opcoes.findIndex(o => o.certa === certo);
    await corpo.locator('.fichas label').nth(i).click();
  } else if (ex.tipo === 'multipla') {
    for (const [i, o] of ex.opcoes.entries()) if (o.certa) await corpo.locator('.fichas label').nth(i).click();
  } else if (ex.tipo === 'classificar') {
    for (const [i, it] of ex.itens.entries()) {
      let k = ex.categorias.findIndex(c => c.id === it.cat);
      if (!certo && i === 0) k = (k + 1) % ex.categorias.length; // erra de propósito o primeiro item
      await corpo.locator('fieldset.item-cl').nth(i).locator('.gaveta-op').nth(k).click();
    }
  } else if (ex.tipo === 'ordenar') {
    const certos = ex.itens.map(o => limpa(tx(o)));
    for (let pos = 0; pos < certos.length; pos++) {
      for (let g = 0; g < 20; g++) {
        const atuais = (await corpo.locator('.ord-item .ft').allTextContents()).map(limpa);
        const onde = atuais.indexOf(certos[pos]);
        if (onde === pos) break;
        await corpo.locator('.ord-item').nth(onde).locator('.ord-btn').first().click();
      }
    }
  } else if (ex.tipo === 'bancada') {
    // escreve a solução do conteúdo no caderno, roda os testes e espera o laudo
    await corpo.locator('.banc-editor').fill(ex.solucao);
    await p.locator('.banc-rodar').click();
    await corpo.locator('.banc-veredito').waitFor({ timeout: 20000 });
  } else if (ex.tipo === 'numero') {
    await corpo.locator('input.num-campo').fill(String(ex.resposta).replace('.', ','));
  } else throw new Error('tipo ' + ex.tipo);
}

export const botao = (p, nome) => p.locator('.piso-botoes .btn', { hasText: nome });

// Joga uma missão inteira; devolve a página na tela de fim
export async function jogarMissao(p, base, id, { aoExercicio } = {}) {
  const mi = C.missoes[id];
  // começa do início da missão (sem retomar de onde parou) e recarrega a página
  await p.evaluate(m => { try { const e = JSON.parse(localStorage.getItem('gecko-test:v1')); if (e?.missoes?.[m]) { e.missoes[m].passo = 0; localStorage.setItem('gecko-test:v1', JSON.stringify(e)); } } catch { /* nada */ } }, id).catch(() => {});
  await p.goto(`${base}?m=${id}#/missao/${id}`);
  await botao(p, 'Começar a missão').click();
  for (const [k, ex] of [...mi.etapas, mi.transf].entries()) {
    await p.locator('.foco-corpo h1').waitFor();
    if (aoExercicio) await aoExercicio(ex, k);
    await responder(p, ex);
    // na bancada, rodar os testes já confere: com a meta cumprida a ficha é carimbada sozinha
    if (ex.tipo !== 'bancada') await botao(p, 'Verificar').click();
    await p.locator('.retorno.ok').waitFor({ timeout: 3000 }).catch(async () => {
      throw new Error(`${id} exercício ${k + 1} (${ex.tipo}) não ficou certo: ${await p.locator('.retorno').textContent().catch(() => '')}`);
    });
    await botao(p, 'Seguir').click();
  }
  await botao(p, 'Anotar e concluir').click();
  await p.locator('.fim').waitFor();
}

export async function fazerProjeto(p, base) {
  await p.goto(`${base}#/projeto`);
  await botao(p, 'Começar o relatório').click();
  for (const d of C.projeto.decisoes) {
    if (d.bancada) {
      await p.locator('.foco-corpo .banc-editor').fill(d.bancada.solucao);
      await p.locator('.foco-corpo .banc-rodar').click();
      await p.locator('.foco-corpo .banc-veredito.bom').waitFor({ timeout: 20000 });
      await botao(p, 'Registrar a suíte').click();
      continue;
    }
    const melhor = d.opcoes.reduce((m, o, i) => o.pontos > d.opcoes[m].pontos ? i : m, 0);
    await p.locator('.foco-corpo .fichas label').nth(melhor).click();
    await botao(p, 'Registrar a decisão').click();
  }
  await p.locator('.parecer').waitFor();
}
