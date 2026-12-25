// Gecko.test: a bancada de testes. A pessoa escreve testes no formato do Jest e eles rodam de verdade,
// sem eval (a CSP do jogo não permite): um analisador próprio lê o texto e só chama as funções do sistema
// em teste (js/jogo/sistemas.js). Cada suíte roda contra várias versões do mesmo código:
//   certa     a regra como deveria ser (nenhum teste pode falhar aqui: senão o teste acusa código certo)
//   atual     o código com o defeito relatado (pelo menos um teste tem que falhar: reproduzir)
//   mutantes  versões com um defeito plantado cada (cada uma precisa ser "morta" por algum teste)
// Funciona no navegador e no Node (testes/bancada.mjs confere todas as bancadas do conteúdo).
import { SISTEMAS } from './sistemas.js';

const EN = () => typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en';
const M = (pt, en) => (EN() ? en : pt);

// ---------------------------------------------------------------- analisador
const PALAVRAS = new Set(['const', 'let', 'var', 'true', 'false', 'null', 'undefined', 'not']);

export class ErroSintaxe extends Error {
  constructor(msg, linha) { super(msg); this.linha = linha; }
}

function tokens(texto) {
  const out = [];
  let i = 0, linha = 1;
  const n = texto.length;
  while (i < n) {
    const c = texto[i];
    if (c === '\n') { linha++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && texto[i + 1] === '/') { while (i < n && texto[i] !== '\n') i++; continue; }
    if (c === '/' && texto[i + 1] === '*') { const f = texto.indexOf('*/', i + 2); const fim = f < 0 ? n : f + 2; linha += (texto.slice(i, fim).match(/\n/g) || []).length; i = fim; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(texto[i + 1] || ''))) {
      let j = i; while (j < n && /[0-9._]/.test(texto[j])) j++;
      if (/[eE]/.test(texto[j] || '') && /[-+0-9]/.test(texto[j + 1] || '')) { j += 2; while (j < n && /[0-9]/.test(texto[j])) j++; }
      const bruto = texto.slice(i, j).replace(/_/g, '');
      const v = Number(bruto);
      if (!isFinite(v)) throw new ErroSintaxe(M(`número estranho: ${bruto}`, `strange number: ${bruto}`), linha);
      out.push({ t: 'num', v, linha }); i = j; continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, s = '';
      while (j < n && texto[j] !== c) {
        if (texto[j] === '\n' && c !== '`') throw new ErroSintaxe(M('texto sem aspas de fechamento', 'string missing its closing quote'), linha);
        if (texto[j] === '\\' && j + 1 < n) { const e = texto[j + 1]; s += e === 'n' ? '\n' : e === 't' ? '\t' : e; j += 2; continue; }
        if (c === '`' && texto[j] === '$' && texto[j + 1] === '{') throw new ErroSintaxe(M('use texto simples, sem ${…}', 'use a plain string, without ${…}'), linha);
        s += texto[j]; j++;
      }
      if (j >= n) throw new ErroSintaxe(M('texto sem aspas de fechamento', 'string missing its closing quote'), linha);
      out.push({ t: 'str', v: s, linha }); i = j + 1; continue;
    }
    if (/[A-Za-z_$À-ÿ]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_$À-ÿ]/.test(texto[j])) j++;
      out.push({ t: 'id', v: texto.slice(i, j), linha }); i = j; continue;
    }
    if (c === '=' && texto[i + 1] === '>') { out.push({ t: 'p', v: '=>', linha }); i += 2; continue; }
    if ('()[]{},.:;=-+*'.includes(c)) { out.push({ t: 'p', v: c, linha }); i++; continue; }
    throw new ErroSintaxe(M(`símbolo inesperado: ${c}`, `unexpected symbol: ${c}`), linha);
  }
  out.push({ t: 'fim', v: '', linha });
  return out;
}

export function analisar(texto) {
  const tk = tokens(texto);
  let p = 0;
  const olha = (k = 0) => tk[p + k];
  const e = (t, v) => olha().t === t && (v === undefined || olha().v === v);
  const p_ = v => e('p', v);
  const pega = (t, v, msg) => {
    if (!e(t, v)) throw new ErroSintaxe(msg || M(`esperava "${v ?? t}" e veio "${olha().v || 'o fim'}"`, `expected "${v ?? t}" but found "${olha().v || 'the end'}"`), olha().linha);
    return tk[p++];
  };

  // parâmetros de função seta: () =>   x =>   (a, b) =>   devolve a lista de nomes, ou null se não é seta
  function parametrosSeta() {
    if (olha().t === 'id' && olha(1).v === '=>' && !PALAVRAS.has(olha().v)) return { nomes: [olha().v], tam: 2 };
    if (!p_('(')) return null;
    const nomes = [];
    let k = 1;
    if (olha(k).t === 'p' && olha(k).v === ')') return olha(k + 1).v === '=>' ? { nomes, tam: k + 2 } : null;
    for (;;) {
      if (olha(k).t !== 'id' || PALAVRAS.has(olha(k).v)) return null;
      nomes.push(olha(k).v); k++;
      if (olha(k).t === 'p' && olha(k).v === ',') { k++; continue; }
      if (olha(k).t === 'p' && olha(k).v === ')' && olha(k + 1).t === 'p' && olha(k + 1).v === '=>') return { nomes, tam: k + 2 };
      return null;
    }
  }
  // expressão: + e - (esquerda para a direita), * antes de + e -
  function expr() {
    const seta = parametrosSeta();
    if (seta) {
      const l = olha().linha; p += seta.tam;
      if (p_('{')) { p++; const corpo = []; while (!p_('}')) { if (e('fim')) throw new ErroSintaxe(M('faltou fechar a chave da função', 'missing closing brace of the function'), l); corpo.push(instrucao()); } p++; return { k: 'thunk', params: seta.nomes, corpo, linha: l }; }
      return { k: 'thunk', params: seta.nomes, corpo: [{ k: 'expr', x: expr(), linha: l }], linha: l };
    }
    let x = produto();
    while (p_('+') || p_('-')) { const op = tk[p++].v; x = { k: 'bin', op, a: x, b: produto(), linha: x.linha }; }
    return x;
  }
  function produto() {
    let x = unario();
    while (p_('*')) { p++; x = { k: 'bin', op: '*', a: x, b: unario(), linha: x.linha }; }
    return x;
  }
  function unario() {
    if (p_('-')) { const l = tk[p++].linha; const x = unario(); return { k: 'neg', x, linha: l }; }
    let x = primario();
    for (;;) {
      if (p_('.')) { p++; const nome = pega('id', undefined, M('depois do ponto vem um nome', 'a name must follow the dot')).v; x = { k: 'membro', x, nome, linha: x.linha }; continue; }
      if (p_('(')) { const args = argumentos(); x = { k: 'chamada', f: x, args, linha: x.linha }; continue; }
      if (p_('[')) { p++; const i = expr(); pega('p', ']', M('faltou fechar o colchete', 'missing closing bracket')); x = { k: 'indice', x, i, linha: x.linha }; continue; }
      break;
    }
    return x;
  }
  function argumentos() {
    pega('p', '(');
    const args = [];
    while (!p_(')')) { args.push(expr()); if (!p_(')')) pega('p', ',', M('separe os argumentos com vírgula', 'separate the arguments with commas')); }
    p++;
    return args;
  }
  function primario() {
    const t = olha();
    if (t.t === 'num' || t.t === 'str') { p++; return { k: 'lit', v: t.v, linha: t.linha }; }
    if (t.t === 'id') {
      p++;
      if (t.v === 'true') return { k: 'lit', v: true, linha: t.linha };
      if (t.v === 'false') return { k: 'lit', v: false, linha: t.linha };
      if (t.v === 'null') return { k: 'lit', v: null, linha: t.linha };
      if (t.v === 'undefined') return { k: 'lit', v: undefined, linha: t.linha };
      return { k: 'nome', nome: t.v, linha: t.linha };
    }
    if (p_('[')) {
      p++; const itens = [];
      while (!p_(']')) { itens.push(expr()); if (!p_(']')) pega('p', ',', M('separe os itens com vírgula', 'separate the items with commas')); }
      p++; return { k: 'lista', itens, linha: t.linha };
    }
    if (p_('{')) {
      p++; const campos = [];
      while (!p_('}')) {
        const ch = olha();
        if (ch.t !== 'id' && ch.t !== 'str') throw new ErroSintaxe(M('esperava o nome de um campo', 'expected a field name'), ch.linha);
        p++;
        if (p_(':')) { p++; campos.push([ch.v, expr()]); } else campos.push([ch.v, { k: 'nome', nome: ch.v, linha: ch.linha }]);
        if (!p_('}')) pega('p', ',', M('separe os campos com vírgula', 'separate the fields with commas'));
      }
      p++; return { k: 'objeto', campos, linha: t.linha };
    }
    if (p_('(')) { p++; const x = expr(); pega('p', ')'); return x; }
    throw new ErroSintaxe(M(`não entendi "${t.v || 'o fim'}" aqui`, `didn't understand "${t.v || 'the end'}" here`), t.linha);
  }
  function fimInstrucao() { if (p_(';')) p++; }
  function bloco(nomeBloco) {
    // test('nome', () => { ... })  ou  describe('nome', () => { ... })
    const l = olha().linha; p++;
    pega('p', '(');
    const nome = pega('str', undefined, M(`${nomeBloco} precisa de um nome entre aspas`, `${nomeBloco} needs a name in quotes`)).v;
    pega('p', ','); pega('p', '('); pega('p', ')'); pega('p', '=>'); pega('p', '{', M('o corpo do teste vai entre chaves', 'the test body goes inside braces'));
    const corpo = [];
    while (!p_('}')) { if (e('fim')) throw new ErroSintaxe(M('faltou fechar a chave do teste', 'missing closing brace of the test'), l); corpo.push(instrucao()); }
    p++; pega('p', ')', M('faltou fechar o parêntese do teste', 'missing closing parenthesis of the test')); fimInstrucao();
    return { k: nomeBloco === 'describe' ? 'grupo' : 'teste', nome, corpo, linha: l };
  }
  function instrucao() {
    const t = olha();
    if (t.t === 'id' && (t.v === 'test' || t.v === 'it') && olha(1).v === '(') return bloco('test');
    if (t.t === 'id' && t.v === 'describe' && olha(1).v === '(') return bloco('describe');
    if (t.t === 'id' && (t.v === 'const' || t.v === 'let' || t.v === 'var')) {
      p++; const nome = pega('id', undefined, M('depois de const vem um nome', 'a name must follow const')).v;
      if (PALAVRAS.has(nome)) throw new ErroSintaxe(M(`"${nome}" não pode ser nome de variável`, `"${nome}" can't be a variable name`), t.linha);
      pega('p', '=', M('faltou o = da variável', 'missing the = of the variable')); const x = expr(); fimInstrucao();
      return { k: 'const', nome, x, linha: t.linha };
    }
    if (t.t === 'id' && t.v === 'expect' && olha(1).v === '(') {
      p++; pega('p', '('); const alvo = expr(); pega('p', ')', 'faltou fechar o expect(…)');
      let nao = false;
      pega('p', '.', M('depois de expect(…) vem .toBe(…) ou outro comparador', 'expect(…) must be followed by .toBe(…) or another matcher'));
      if (e('id', 'not')) { p++; nao = true; pega('p', '.'); }
      const comp = pega('id', undefined, M('faltou o comparador, como toBe', 'missing the matcher, such as toBe')).v;
      const args = argumentos(); fimInstrucao();
      return { k: 'expect', alvo, nao, comp, args, linha: t.linha };
    }
    const x = expr(); fimInstrucao();
    return { k: 'expr', x, linha: t.linha };
  }
  const prog = [];
  while (!e('fim')) prog.push(instrucao());
  return prog;
}

// ---------------------------------------------------------------- execução
export class Falha extends Error {}
const PROIBIDO = new Set(['__proto__', 'constructor', 'prototype']);

// comparadores assimétricos, como no Jest: expect.any(Number) aceita qualquer número
const TIPOS = { Number: 'number', String: 'string', Boolean: 'boolean' };
function ehAssim(x) { return x !== null && typeof x === 'object' && x.__assim === true; }
export function igual(a, b) {
  if (ehAssim(b)) return b.testa(a);
  if (ehAssim(a)) return a.testa(b);
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  return ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && igual(a[k], b[k]));
}
// toStrictEqual: como toEqual, mas campo undefined conta, e lista não é igual a objeto com as mesmas chaves
export function igualEstrito(a, b) {
  if (ehAssim(b)) return b.testa(a);
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b) || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (Array.isArray(a) && a.length !== b.length) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && igualEstrito(a[k], b[k]));
}
function contem(obj, parte) {
  if (ehAssim(parte)) return parte.testa(obj);
  if (parte === null || typeof parte !== 'object') return igual(obj, parte);
  if (obj === null || typeof obj !== 'object') return false;
  if (Array.isArray(parte)) return Array.isArray(obj) && obj.length === parte.length && parte.every((x, i) => contem(obj[i], x));
  return Object.keys(parte).every(k => Object.prototype.hasOwnProperty.call(obj, k) && contem(obj[k], parte[k]));
}

export function mostrar(v, prof = 0) {
  if (v === undefined) return 'undefined';
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  if (typeof v === 'function') return M('[função]', '[function]');
  if (ehAssim(v)) return v.nome;
  if (v && v.__gerador) return M(`[gerador ${v.nome}]`, `[generator ${v.nome}]`);
  if (v && v.__espiao) return M(`[espião ${v.nome}]`, `[spy ${v.nome}]`);
  if (Array.isArray(v)) return prof > 2 ? '[…]' : `[${v.map(x => mostrar(x, prof + 1)).join(', ')}]`;
  if (v && typeof v === 'object') return prof > 2 ? '{…}' : `{ ${Object.keys(v).map(k => `${k}: ${mostrar(v[k], prof + 1)}`).join(', ')} }`;
  return String(v);
}

function avaliar(no, amb, sis) {
  switch (no.k) {
    case 'lit': return no.v;
    case 'neg': { const v = avaliar(no.x, amb, sis); if (typeof v !== 'number') throw new Falha(M('o sinal de menos só vale para números', 'the minus sign only works on numbers')); return -v; }
    case 'bin': {
      const a = avaliar(no.a, amb, sis), b = avaliar(no.b, amb, sis);
      if (typeof a !== 'number' || typeof b !== 'number') throw new Falha(M(`${no.op} só vale entre números (veio ${mostrar(a)} e ${mostrar(b)})`, `${no.op} only works between numbers (received ${mostrar(a)} and ${mostrar(b)})`));
      return no.op === '+' ? a + b : no.op === '-' ? a - b : a * b;
    }
    case 'indice': {
      const o = avaliar(no.x, amb, sis), i = avaliar(no.i, amb, sis);
      if (!Array.isArray(o) && typeof o !== 'string') throw new Falha(M(`só dá para usar [ ] em listas e textos, veio ${mostrar(o)}`, `[ ] only works on arrays and strings, received ${mostrar(o)}`));
      if (!Number.isInteger(i)) throw new Falha(M(`a posição entre [ ] precisa ser um número inteiro, veio ${mostrar(i)}`, `the index inside [ ] must be an integer, received ${mostrar(i)}`));
      return o[i];
    }
    case 'lista': return no.itens.map(x => avaliar(x, amb, sis));
    case 'objeto': { const o = {}; for (const [k, x] of no.campos) { if (PROIBIDO.has(k)) throw new Falha(M(`campo proibido: ${k}`, `forbidden field: ${k}`)); o[k] = avaliar(x, amb, sis); } return o; }
    case 'nome': {
      if (Object.prototype.hasOwnProperty.call(amb, no.nome)) return amb[no.nome];
      if (Object.prototype.hasOwnProperty.call(sis, no.nome)) return sis[no.nome];
      throw new Falha(M(`não existe "${no.nome}" aqui (veja as funções do sistema na ficha)`, `"${no.nome}" doesn't exist here (see the system's functions on the card)`));
    }
    case 'membro': {
      const o = avaliar(no.x, amb, sis);
      if (PROIBIDO.has(no.nome)) throw new Falha(M(`campo proibido: ${no.nome}`, `forbidden field: ${no.nome}`));
      if (o === null || o === undefined) throw new Falha(M(`não dá para ler .${no.nome} de ${mostrar(o)}`, `can't read .${no.nome} of ${mostrar(o)}`));
      if (no.nome === 'length' && (Array.isArray(o) || typeof o === 'string')) return o.length;
      if (typeof o !== 'object' || !Object.prototype.hasOwnProperty.call(o, no.nome)) return undefined;
      return o[no.nome];
    }
    case 'chamada': {
      const f = avaliar(no.f, amb, sis);
      if (typeof f !== 'function') throw new Falha(M(`${mostrar(f)} não é uma função`, `${mostrar(f)} is not a function`));
      const args = no.args.map(x => avaliar(x, amb, sis));
      return f(...args);
    }
    case 'thunk': return (...args) => {
      const local = { ...amb };
      (no.params || []).forEach((nome, k) => { local[nome] = args[k]; });
      let ult;
      for (const i of no.corpo) ult = executar(i, local, sis, null);
      return ult;
    };
    default: throw new Falha(M('instrução que não sei executar', 'statement I don\'t know how to run'));
  }
}

const COMPARADORES = {
  toBe: (v, [x]) => [Object.is(v, x), M(`esperado ${mostrar(x)}, veio ${mostrar(v)}`, `expected ${mostrar(x)}, received ${mostrar(v)}`)],
  toEqual: (v, [x]) => [igual(v, x), M(`esperado ${mostrar(x)}, veio ${mostrar(v)}`, `expected ${mostrar(x)}, received ${mostrar(v)}`)],
  toStrictEqual: (v, [x]) => [igualEstrito(v, x), M(`esperado exatamente ${mostrar(x)} (campos undefined e tipo de lista/objeto contam), veio ${mostrar(v)}`, `expected exactly ${mostrar(x)} (undefined fields and array/object type count), received ${mostrar(v)}`)],
  toBeCloseTo: (v, [x, d = 2]) => [typeof v === 'number' && Math.abs(v - x) < Math.pow(10, -d) / 2, M(`esperado perto de ${mostrar(x)}, veio ${mostrar(v)}`, `expected close to ${mostrar(x)}, received ${mostrar(v)}`)],
  toBeTruthy: v => [!!v, M(`esperado verdadeiro, veio ${mostrar(v)}`, `expected truthy, received ${mostrar(v)}`)],
  toBeFalsy: v => [!v, M(`esperado falso, veio ${mostrar(v)}`, `expected falsy, received ${mostrar(v)}`)],
  toBeNull: v => [v === null, M(`esperado null, veio ${mostrar(v)}`, `expected null, received ${mostrar(v)}`)],
  toBeUndefined: v => [v === undefined, M(`esperado undefined, veio ${mostrar(v)}`, `expected undefined, received ${mostrar(v)}`)],
  toBeDefined: v => [v !== undefined, 'esperado um valor, veio undefined'],
  // toContain compara com === (como o Jest): um objeto só "está contido" se for o mesmo objeto; para comparar pelo conteúdo, toContainEqual
  toContain: (v, [x]) => [(Array.isArray(v) || typeof v === 'string') && (typeof v === 'string' ? typeof x === 'string' && v.includes(x) : v.some(y => y === x)), M(`esperado que ${mostrar(v)} contivesse ${mostrar(x)}${x !== null && typeof x === 'object' ? ' (toContain compara com ===; para objetos e listas use toContainEqual)' : ''}`, `expected ${mostrar(v)} to contain ${mostrar(x)}${x !== null && typeof x === 'object' ? ' (toContain compares with ===; for objects and arrays use toContainEqual)' : ''}`)],
  toContainEqual: (v, [x]) => [Array.isArray(v) && v.some(y => igual(y, x)), M(`esperado que ${mostrar(v)} tivesse um item igual a ${mostrar(x)}`, `expected ${mostrar(v)} to have an item equal to ${mostrar(x)}`)],
  toHaveLength: (v, [x]) => [v != null && v.length === x, M(`esperado tamanho ${x}, veio ${v == null ? mostrar(v) : v.length}`, `expected length ${x}, received ${v == null ? mostrar(v) : v.length}`)],
  toHaveProperty: (v, [k, ...val]) => {
    const tem = v != null && typeof v === 'object' && Object.prototype.hasOwnProperty.call(v, k);
    if (!val.length) return [tem, M(`esperado o campo "${k}" em ${mostrar(v)}`, `expected field "${k}" in ${mostrar(v)}`)];
    return [tem && igual(v[k], val[0]), M(`esperado ${k} = ${mostrar(val[0])}, veio ${tem ? mostrar(v[k]) : 'sem o campo'}`, `expected ${k} = ${mostrar(val[0])}, received ${tem ? mostrar(v[k]) : 'no such field'}`)];
  },
  toMatchObject: (v, [x]) => [contem(v, x), M(`esperado que ${mostrar(v)} tivesse ${mostrar(x)}`, `expected ${mostrar(v)} to match ${mostrar(x)}`)],
  toBeGreaterThan: (v, [x]) => [typeof v === 'number' && v > x, M(`esperado mais que ${mostrar(x)}, veio ${mostrar(v)}`, `expected more than ${mostrar(x)}, received ${mostrar(v)}`)],
  toBeGreaterThanOrEqual: (v, [x]) => [typeof v === 'number' && v >= x, M(`esperado pelo menos ${mostrar(x)}, veio ${mostrar(v)}`, `expected at least ${mostrar(x)}, received ${mostrar(v)}`)],
  toBeLessThan: (v, [x]) => [typeof v === 'number' && v < x, M(`esperado menos que ${mostrar(x)}, veio ${mostrar(v)}`, `expected less than ${mostrar(x)}, received ${mostrar(v)}`)],
  toBeLessThanOrEqual: (v, [x]) => [typeof v === 'number' && v <= x, M(`esperado no máximo ${mostrar(x)}, veio ${mostrar(v)}`, `expected at most ${mostrar(x)}, received ${mostrar(v)}`)],
  toHaveBeenCalled: v => { espiaoOu(v); return [v.chamadas.length > 0, M(`esperado que ${v.nome} fosse chamado, e não foi`, `expected ${v.nome} to be called, but it wasn't`)]; },
  toHaveBeenCalledTimes: (v, [x]) => { espiaoOu(v); return [v.chamadas.length === x, M(`esperado ${x} chamada(s) de ${v.nome}, vieram ${v.chamadas.length}`, `expected ${x} call(s) to ${v.nome}, received ${v.chamadas.length}`)]; },
  toHaveBeenCalledWith: (v, args) => { espiaoOu(v); return [v.chamadas.some(c => igual(c, args)), M(`esperado ${v.nome}(${args.map(a => mostrar(a)).join(', ')}); chamadas: ${v.chamadas.map(c => `(${c.map(a => mostrar(a)).join(', ')})`).join(' ') || 'nenhuma'}`, `expected ${v.nome}(${args.map(a => mostrar(a)).join(', ')}); calls: ${v.chamadas.map(c => `(${c.map(a => mostrar(a)).join(', ')})`).join(' ') || 'none'}`)]; },
};
function espiaoOu(v) { if (!v || !v.__espiao) throw new Falha(M('esse comparador é para espiões (mocks): passe o espião no expect', 'this matcher is for spies (mocks): pass the spy to expect')); }

function executar(no, amb, sis, reg) {
  if (no.k === 'const') { amb[no.nome] = avaliar(no.x, amb, sis); return undefined; }
  if (no.k === 'expr') return avaliar(no.x, amb, sis);
  if (no.k === 'expect') {
    const comp = COMPARADORES[no.comp];
    if (!comp && no.comp !== 'toThrow') throw new Falha(M(`comparador desconhecido: ${no.comp}`, `unknown matcher: ${no.comp}`));
    const args = no.args.map(x => avaliar(x, amb, sis));
    let ok, msg;
    if (no.comp === 'toThrow') {
      if (no.alvo.k !== 'thunk') throw new Falha(M('para toThrow, embrulhe a chamada numa função: expect(() => f(x)).toThrow()', 'for toThrow, wrap the call in a function: expect(() => f(x)).toThrow()'));
      const fn = avaliar(no.alvo, amb, sis);
      let erro = null;
      try { fn(); } catch (err) { if (err instanceof Falha) throw err; erro = err; }
      if (args.length && erro) { ok = String(erro.message).includes(String(args[0])); msg = M(`esperado erro com "${args[0]}", veio "${erro.message}"`, `expected an error with "${args[0]}", received "${erro.message}"`); }
      else { ok = !!erro; msg = erro ? M(`esperado que não desse erro, veio "${erro.message}"`, `expected no error, received "${erro.message}"`) : M('esperado um erro, e a função não reclamou', 'expected an error, but the function did not throw'); }
    } else {
      const v = avaliar(no.alvo, amb, sis);
      [ok, msg] = comp(v, args);
    }
    if (no.nao) { ok = !ok; msg = M(`esperado o contrário: ${msg}`, `expected the opposite: ${msg}`); }
    if (reg) reg.asserts++;
    if (!ok) throw new Falha(msg);
    return undefined;
  }
  throw new Falha(M('instrução que não sei executar', 'statement I don\'t know how to run'));
}

// ---------------------------------------------------------------- ajudantes de toda bancada
// paraTodo(gerador, …, prop): teste baseado em propriedades. Roda a propriedade com CASOS_PROPRIEDADE entradas
// geradas (as bordas de cada gerador primeiro, depois sorteios com semente fixa: o mesmo teste vê as mesmas
// entradas em qualquer máquina e em todas as versões do código). Para no primeiro contraexemplo e mostra a entrada.
// A propriedade falha se um expect dentro dela falhar ou se ela devolver false.
export const CASOS_PROPRIEDADE = 100;
export const SEMENTE_PROPRIEDADE = 20261223;
function gerador(nome, bordas, sortear) { return { __gerador: true, nome, bordas, sortear }; }
function exigeNumeros(nome, a, b) {
  if (typeof a !== 'number' || typeof b !== 'number' || !(a <= b)) throw new Falha(M(`${nome}(a, b) precisa de dois números, com a ≤ b`, `${nome}(a, b) needs two numbers, with a ≤ b`));
}
export function ajudantes() {
  let chamadas = 0;
  return {
    inteiro(a, b) {
      exigeNumeros('inteiro', a, b);
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Falha(M('inteiro(a, b) precisa de limites inteiros', 'inteiro(a, b) needs integer bounds'));
      return gerador(`inteiro(${a}, ${b})`, [a, b], r => a + Math.floor(r() * (b - a + 1)));
    },
    centavos(a, b) {
      exigeNumeros('centavos', a, b);
      const ca = Math.round(a * 100), cb = Math.round(b * 100);
      return gerador(`centavos(${mostrar(a)}, ${mostrar(b)})`, [ca / 100, cb / 100], r => (ca + Math.floor(r() * (cb - ca + 1))) / 100);
    },
    umDe(lista) {
      if (!Array.isArray(lista) || !lista.length) throw new Falha(M('umDe(lista) precisa de uma lista com pelo menos um item', 'umDe(lista) needs an array with at least one item'));
      return gerador(`umDe(${mostrar(lista)})`, [lista[0], lista[lista.length - 1]], r => lista[Math.floor(r() * lista.length)]);
    },
    paraTodo(...args) {
      const prop = args.pop();
      if (typeof prop !== 'function') throw new Falha(M('o último argumento de paraTodo é a propriedade: (x) => { expect(…) }', 'the last argument of paraTodo is the property: (x) => { expect(…) }'));
      if (!args.length || !args.every(g => g && g.__gerador)) throw new Falha(M('paraTodo(gerador, …, propriedade): use geradores como inteiro(1, 12) ou centavos(20, 500)', 'paraTodo(generator, …, property): use generators such as inteiro(1, 12) or centavos(20, 500)'));
      const sorte = rng(SEMENTE_PROPRIEDADE + 7919 * chamadas++);
      for (let k = 0; k < CASOS_PROPRIEDADE; k++) {
        const entrada = args.map(g => (k < 2 ? g.bordas[k] : g.sortear(sorte)));
        let res;
        try { res = prop(...entrada); } catch (err) {
          throw new Falha(M(`a propriedade falhou para (${entrada.map(x => mostrar(x)).join(', ')}): ${err instanceof Falha ? err.message : M(`o código lançou um erro: ${err.message}`, `the code threw an error: ${err.message}`)}`, `the property failed for (${entrada.map(x => mostrar(x)).join(', ')}): ${err instanceof Falha ? err.message : M(`o código lançou um erro: ${err.message}`, `the code threw an error: ${err.message}`)}`));
        }
        if (res === false) throw new Falha(M(`a propriedade deu false para (${entrada.map(x => mostrar(x)).join(', ')})`, `the property returned false for (${entrada.map(x => mostrar(x)).join(', ')})`));
      }
      return true;
    },
    soma(lista) { if (!Array.isArray(lista)) throw new Falha(M('soma(lista) precisa de uma lista', 'soma(lista) needs an array')); return lista.reduce((a, b) => a + b, 0); },
    maior(lista) { if (!Array.isArray(lista) || !lista.length) throw new Falha(M('maior(lista) precisa de uma lista com itens', 'maior(lista) needs a non-empty array')); return Math.max(...lista); },
    menor(lista) { if (!Array.isArray(lista) || !lista.length) throw new Falha(M('menor(lista) precisa de uma lista com itens', 'menor(lista) needs a non-empty array')); return Math.min(...lista); },
    Number: 'Number', String: 'String', Boolean: 'Boolean',
    expect: {
      any(tipo) {
        if (!TIPOS[tipo]) throw new Falha(M('expect.any aceita Number, String ou Boolean', 'expect.any accepts Number, String or Boolean'));
        return { __assim: true, nome: `expect.any(${tipo})`, testa: v => typeof v === TIPOS[tipo] && !(tipo === 'Number' && Number.isNaN(v)) };
      },
    },
  };
}

// Roda uma suíte contra uma versão do sistema. Devolve { testes: [{ nome, ok, msg, linha }], asserts }.
export function rodarSuite(prog, sistemaId, versao, semente = 1) {
  const S = SISTEMAS[sistemaId];
  if (!S) throw new Error(M(`sistema desconhecido: ${sistemaId}`, `unknown system: ${sistemaId}`));
  const sis = { ...ajudantes(), ...S.criar(versao, rng(semente)) };
  const reg = { asserts: 0 };
  const testes = [];
  const amb = {};
  // instruções soltas fora de test(): cada expect solto vira um teste; const soltos valem para os seguintes
  const rodarCorpo = (corpo, nome, linha, base) => {
    const local = { ...base };
    try {
      for (const i of corpo) {
        if (i.k === 'teste' || i.k === 'grupo') throw new Falha(M('não ponha um test() dentro de outro', 'don\'t put a test() inside another one'));
        try { executar(i, local, sis, reg); } catch (e) { if (e && typeof e === 'object' && !e.linha && i.linha) e.linha = i.linha; throw e; } // a falha aponta a linha da instrução
      }
      testes.push({ nome, ok: true, linha });
    } catch (err) {
      testes.push({ nome, ok: false, linha: err.linha || linha, msg: err instanceof Falha ? err.message : M(`o código lançou um erro: ${err.message}`, `the code threw an error: ${err.message}`), quebrou: !(err instanceof Falha) });
    }
  };
  const visitar = (lista, prefixo) => {
    for (const i of lista) {
      if (i.k === 'grupo') { visitar(i.corpo, `${prefixo}${i.nome} › `); continue; }
      if (i.k === 'teste') { rodarCorpo(i.corpo, prefixo + i.nome, i.linha, amb); continue; }
      if (i.k === 'expect') { rodarCorpo([i], `${prefixo}${M('linha', 'line')} ${i.linha}`, i.linha, amb); continue; }
      try { executar(i, amb, sis, null); } catch (err) {
        testes.push({ nome: `${prefixo}${M('linha', 'line')} ${i.linha}`, ok: false, linha: i.linha, msg: err instanceof Falha ? err.message : M(`o código lançou um erro: ${err.message}`, `the code threw an error: ${err.message}`), quebrou: !(err instanceof Falha) });
      }
    }
  };
  visitar(prog, '');
  return { testes, asserts: reg.asserts };
}

export function contarAsserts(prog) {
  let n = 0;
  // conta também os expect dentro de funções (como a propriedade de paraTodo)
  const v = x => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(v); return; }
    if (x.k === 'expect') n++;
    for (const k of Object.keys(x)) if (x[k] && typeof x[k] === 'object') v(x[k]);
  };
  v(prog); return n;
}
function usaNomes(prog) {
  const nomes = new Set();
  const v = x => { if (!x || typeof x !== 'object') return; if (x.k === 'nome') nomes.add(x.nome); for (const k of Object.keys(x)) { const y = x[k]; if (Array.isArray(y)) y.forEach(v); else if (y && typeof y === 'object') v(y); } };
  prog.forEach(v);
  return nomes;
}

// gerador pseudoaleatório com semente (mulberry32): o mesmo resultado em qualquer máquina
export function rng(semente) {
  let a = semente >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Confere uma suíte contra a meta da bancada. Devolve um relatório que a tela mostra.
//   meta = { reproduz: bool, mutantes: [ids] | 'todos', max: n, min: n, estavel: n de rodadas, exige: [nomes], proibe: [nomes],
//            aceitaveis: [ids] }  aceitáveis: versões diferentes da certa que também cumprem a regra; nenhum teste pode falhar nelas
//            (o problema aparece como 'acusaCerta': o teste acusa código que cumpre a regra)
export function conferirBancada(texto, ex) {
  const R = { ok: false, sintaxe: null, certa: null, atual: null, mutantes: [], problemas: [], asserts: 0 };
  let prog;
  try { prog = analisar(texto); } catch (err) { R.sintaxe = { msg: err.message, linha: err.linha }; R.problemas.push('sintaxe'); return R; }
  R.asserts = contarAsserts(prog);
  const meta = ex.meta || {};
  const S = SISTEMAS[ex.sistema];
  if (!R.asserts) { R.problemas.push('vazio'); return R; }
  const rodadas = meta.estavel || 1;
  // código certo: nenhum teste pode falhar, em nenhuma rodada
  const certas = [];
  for (let k = 0; k < rodadas; k++) certas.push(rodarSuite(prog, ex.sistema, 'certa', 7 + k * 101));
  R.certa = certas[0];
  R.rodadasCertas = certas.map(r => r.testes.every(x => x.ok));
  if (!R.rodadasCertas.every(Boolean)) R.problemas.push(rodadas > 1 && R.rodadasCertas.some(Boolean) ? 'instavel' : 'acusaCerta');
  R.aceitaveis = (meta.aceitaveis || []).map(id => {
    const r = rodarSuite(prog, ex.sistema, id, 7);
    return { id, ok: r.testes.every(x => x.ok), testes: r.testes, desc: (S.aceitaveis || {})[id], nome: (S.nomesAceitaveis || {})[id] };
  });
  if (R.aceitaveis.some(a => !a.ok) && !R.problemas.includes('acusaCerta')) R.problemas.push('acusaCerta');
  if (meta.reproduz) {
    R.atual = rodarSuite(prog, ex.sistema, 'atual', 7);
    if (R.atual.testes.every(x => x.ok)) R.problemas.push('naoReproduz');
  }
  const ids = meta.mutantes === 'todos' ? Object.keys(S.mutantes || {}) : (meta.mutantes || []);
  for (const id of ids) {
    const r = rodarSuite(prog, ex.sistema, id, 7);
    const morto = r.testes.some(x => !x.ok);
    R.mutantes.push({ id, morto, desc: S.mutantes[id] });
  }
  if (R.mutantes.some(m => !m.morto)) R.problemas.push('sobreviventes');
  if (meta.max && R.asserts > meta.max) R.problemas.push('demais');
  if (meta.min && R.asserts < meta.min) R.problemas.push('poucos');
  if (meta.exige || meta.proibe) {
    const usados = usaNomes(prog);
    if (meta.exige && meta.exige.some(n => !usados.has(n))) R.problemas.push('faltaUsar');
    if (meta.proibe && meta.proibe.some(n => usados.has(n))) R.problemas.push('usouProibido');
  }
  R.ok = R.problemas.length === 0;
  return R;
}
