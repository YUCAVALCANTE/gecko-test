// Gecko.test: os sistemas do Instituto Prisma que a pessoa testa na bancada (js/jogo/bancada.js).
// Cada sistema tem:
//   ficha     o que aparece na tela: o código (quando a missão é achar o defeito) ou a especificação (caixa-preta)
//   criar(versao, sorte) devolve as funções que os testes podem chamar, na versão pedida:
//             'certa' (a regra como deveria ser), 'atual' (o código com o defeito relatado) ou o id de um mutante
//   mutantes  { id: descrição } de defeitos plantados de propósito; um teste bom "mata" cada um
//   aceitaveis { id: descrição } de versões diferentes da certa que TAMBÉM cumprem a regra (meta.aceitaveis):
//             nenhum teste pode falhar nelas; servem para pegar testes que exigem mais do que a regra pede
// Tudo é determinístico: o mesmo teste dá o mesmo resultado em qualquer máquina (a sorte vem com semente).
const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
const L = (pt, en) => ({ pt, en });

function espiao(nome) {
  const f = (...args) => { f.chamadas.push(args); return true; };
  f.__espiao = true; f.nome = nome; f.chamadas = [];
  return f;
}

export const SISTEMAS = {
  // ---------------------------------------------------------------- Mundo 1
  desconto: {
    ficha: L(`// Loja Prisma · regra: 10% de desconto em compras a partir de R$ 100,00
function desconto(valor) {
  if (valor > 100) {
    return arredondar(valor * 0.9);
  }
  return valor;
}`, `// Prisma Shop · rule: 10% off purchases from R$ 100.00
function desconto(valor) {
  if (valor > 100) {
    return arredondar(valor * 0.9);
  }
  return valor;
}`),
    funcoes: ['desconto(valor)'],
    mutantes: {},
    criar(v) {
      const lim = v === 'atual' ? (x => x > 100) : (x => x >= 100);
      return { desconto: valor => (lim(valor) ? r2(valor * 0.9) : valor) };
    },
  },

  // ---------------------------------------------------------------- Mundo 2
  frete: {
    ficha: L(`ESPECIFICAÇÃO · frete da Loja Prisma (caixa-preta: você não vê o código)
frete({ valor, regiao, peso })  →  preço do frete em reais

C1  Região "SE": frete grátis em compras a partir de R$ 200,00
C2  Outras regiões: frete grátis a partir de R$ 300,00
C3  Acima de 30 kg o frete é sempre pago, mesmo com valor alto
C4  Frete pago custa R$ 25,00 no "SE" e R$ 40,00 nas outras regiões
peso em kg é opcional: sem peso, vale 1 kg`,
`SPECIFICATION · Prisma Shop shipping (black box: you can't see the code)
frete({ valor, regiao, peso })  →  shipping price in reais

C1  Region "SE": free shipping on purchases from R$ 200.00
C2  Other regions: free shipping from R$ 300.00
C3  Above 30 kg shipping is always paid, even for a high value
C4  Paid shipping costs R$ 25.00 in "SE" and R$ 40.00 elsewhere
peso (weight, kg) is optional: without it, it counts as 1 kg`),
    funcoes: ['frete({ valor, regiao, peso })'],
    mutantes: {
      limiteSE: L('no SE usa “maior que 200” em vez de “a partir de 200”', 'in SE uses “greater than 200” instead of “from 200”'),
      ignoraPeso: L('esquece a regra dos 30 kg', 'forgets the 30 kg rule'),
      mesmoLimite: L('usa R$ 300 para todas as regiões', 'uses R$ 300 for every region'),
      pesoInclusivo: L('cobra frete já com 30 kg exatos', 'charges shipping at exactly 30 kg'),
      precoOutras: L('cobra R$ 25 também fora do SE', 'charges R$ 25 outside SE too'),
    },
    criar(v) {
      return {
        frete({ valor, regiao, peso = 1 } = {}) {
          const se = regiao === 'SE';
          const pesado = v === 'ignoraPeso' ? false : v === 'pesoInclusivo' ? peso >= 30 : peso > 30;
          const limite = v === 'mesmoLimite' ? 300 : se ? 200 : 300;
          const gratis = v === 'limiteSE' && se ? valor > limite : valor >= limite;
          if (gratis && !pesado) return 0;
          return se || v === 'precoOutras' ? 25 : 40;
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 3
  aluguel: {
    ficha: L(`ESPECIFICAÇÃO · aluguel de bicicletas do parque Prisma
podeAlugar(idade)  →  true ou false

• Pode alugar quem tem de 18 a 70 anos, inclusive.
• A idade é um número inteiro de anos, a partir de 0 (0 é válido e dá false).
• Idade negativa (como -1) ou que não é inteira (como 17.5 ou "18"): erro "idade inválida".`,
`SPECIFICATION · Prisma park bike rental
podeAlugar(idade)  →  true or false

• People aged 18 to 70, inclusive, can rent.
• Age is a whole number of years, from 0 (0 is valid and gives false).
• A negative age (like -1) or one that isn't a whole number (like 17.5 or "18"): error "idade inválida".`),
    funcoes: ['podeAlugar(idade)'],
    mutantes: {
      maior18: L('usa idade > 18 (deixa de fora quem tem 18)', 'uses age > 18 (leaves out 18-year-olds)'),
      menor70: L('usa idade < 70 (deixa de fora quem tem 70)', 'uses age < 70 (leaves out 70-year-olds)'),
      ate71: L('aceita até 71 anos', 'accepts up to 71'),
      a17: L('aceita a partir de 17 anos', 'accepts from 17'),
      semTeto: L('esquece o limite de cima', 'forgets the upper limit'),
      aceitaNegativo: L('não reclama de idade negativa', "doesn't complain about a negative age"),
      aceitaFracao: L('aceita idade quebrada (18,5 dá true em vez de erro)', 'accepts a fractional age (18.5 gives true instead of an error)'),
      zeroInvalido: L('trata 0 como inválido (usa idade <= 0 na validação)', 'treats 0 as invalid (uses age <= 0 in the validation)'),
    },
    criar(v) {
      return {
        podeAlugar(idade) {
          if (typeof idade !== 'number' || (v !== 'aceitaFracao' && !Number.isInteger(idade))) throw new Error('idade inválida');
          if (v !== 'aceitaNegativo' && (v === 'zeroInvalido' ? idade <= 0 : idade < 0)) throw new Error('idade inválida');
          const min = v === 'a17' ? 17 : 18;
          const okMin = v === 'maior18' ? idade > 18 : idade >= min;
          const okMax = v === 'semTeto' ? true : v === 'menor70' ? idade < 70 : v === 'ate71' ? idade <= 71 : idade <= 70;
          return okMin && okMax;
        },
      };
    },
  },

  parcelas: {
    ficha: L(`ESPECIFICAÇÃO · parcelamento da Loja Prisma
parcelar(total, n)  →  lista com o valor de cada parcela

• n é inteiro de 1 a 12; fora disso: erro "parcelas".
• Cada parcela precisa ser de pelo menos R$ 20,00; senão: erro "mínima".
• As parcelas somam exatamente o total. Todas iguais, arredondadas
  para baixo no centavo; o que sobrar de centavos vai na **última**.`,
`SPECIFICATION · Prisma Shop instalments
parcelar(total, n)  →  list with each instalment's value

• n is an integer from 1 to 12; otherwise: error "parcelas".
• Each instalment must be at least R$ 20.00; otherwise: error "mínima".
• The instalments add up to exactly the total. All equal, rounded
  down to the cent; any leftover cents go on the **last** one.`),
    funcoes: ['parcelar(total, n)'],
    mutantes: {
      aceita13: L('aceita 13 parcelas', 'accepts 13 instalments'),
      aceitaZero: L('aceita 0 parcelas e devolve lista vazia', 'accepts 0 instalments and returns an empty list'),
      semMinimo: L('esquece a parcela mínima', 'forgets the minimum instalment'),
      minimoEstrito: L('exige parcela **maior** que R$ 20 (recusa R$ 20 exatos)', 'requires an instalment **above** R$ 20 (refuses exactly R$ 20)'),
      centavosSomem: L('arredonda todas para baixo e perde os centavos que sobram', 'rounds them all down and loses the leftover cents'),
      restoNaPrimeira: L('põe os centavos que sobram na primeira parcela', 'puts the leftover cents on the first instalment'),
    },
    criar(v) {
      return {
        parcelar(total, n) {
          const max = v === 'aceita13' ? 13 : 12;
          if (!Number.isInteger(n) || n > max || (n < 1 && v !== 'aceitaZero')) throw new Error('parcelas');
          if (n === 0) return [];
          const cent = Math.round(total * 100);
          const base = Math.floor(cent / n);
          if (v !== 'semMinimo' && (v === 'minimoEstrito' ? base <= 2000 : base < 2000)) throw new Error('mínima');
          const lista = Array(n).fill(base / 100);
          const resto = cent - base * n;
          if (v === 'centavosSomem') return lista;
          if (v === 'restoNaPrimeira') lista[0] = (base + resto) / 100; else lista[n - 1] = (base + resto) / 100;
          return lista;
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 4
  carrinho: {
    ficha: L(`ESPECIFICAÇÃO · total do carrinho
totalCarrinho(itens)  →  total em reais, arredondado no centavo
itens = [{ preco: 19.9, qtd: 2 }, …]

• Total = soma de preco × qtd de cada item, arredondada no centavo.
• Carrinho vazio vale 0.
• qtd precisa ser inteiro maior que zero; senão: erro "quantidade".`,
`SPECIFICATION · cart total
totalCarrinho(itens)  →  total in reais, rounded to the cent
itens = [{ preco: 19.9, qtd: 2 }, …]

• Total = sum of preco × qtd for each item, rounded to the cent.
• An empty cart is worth 0.
• qtd must be an integer greater than zero; otherwise: error "quantidade".`),
    funcoes: ['totalCarrinho(itens)'],
    mutantes: {
      semArredondar: L('não arredonda: 0,1 + 0,2 vira 0,30000000000000004', "doesn't round: 0.1 + 0.2 becomes 0.30000000000000004"),
      ignoraQtd: L('soma só os preços e ignora a quantidade', 'adds only the prices and ignores the quantity'),
      aceitaQtdZero: L('aceita quantidade zero', 'accepts quantity zero'),
      vazioQuebra: L('carrinho vazio dá erro em vez de 0', 'an empty cart throws instead of 0'),
    },
    criar(v) {
      return {
        totalCarrinho(itens) {
          if (v === 'vazioQuebra' && !itens.length) throw new Error('carrinho vazio');
          let t = 0;
          for (const it of itens) {
            if (!Number.isInteger(it.qtd) || it.qtd < 0 || (it.qtd === 0 && v !== 'aceitaQtdZero')) throw new Error('quantidade');
            t += v === 'ignoraQtd' ? it.preco : it.preco * it.qtd;
          }
          return v === 'semArredondar' ? t : r2(t);
        },
      };
    },
  },

  cupom: {
    ficha: L(`// Loja Prisma · aplicarCupom(total, codigo)
// "BEMVINDO": 10% de desconto em compras a partir de R$ 50,00
// "DEZ": R$ 10,00 de desconto em compras a partir de R$ 60,00
// codigo null: sem cupom. Código desconhecido, vazio ("") ou undefined: erro "cupom".
// Maiúsculas e minúsculas tanto faz.
function aplicarCupom(total, codigo) {
  if (codigo === null) return total;
  const c = codigo.toUpperCase();
  if (c === "BEMVINDO") return arredondar(total * 0.9);
  if (c === "DEZ") return total >= 60 ? total - 10 : total;
  throw new Error("cupom");
}`, `// Prisma Shop · aplicarCupom(total, codigo)
// "BEMVINDO": 10% off purchases from R$ 50.00
// "DEZ": R$ 10.00 off purchases from R$ 60.00
// codigo null: no coupon. Unknown, empty ("") or undefined code: error "cupom".
// Upper or lower case doesn't matter.
function aplicarCupom(total, codigo) {
  if (codigo === null) return total;
  const c = codigo.toUpperCase();
  if (c === "BEMVINDO") return arredondar(total * 0.9);
  if (c === "DEZ") return total >= 60 ? total - 10 : total;
  throw new Error("cupom");
}`),
    funcoes: ['aplicarCupom(total, codigo)'],
    mutantes: {
      dezSemMinimo: L('"DEZ" sem o mínimo de R$ 60', '"DEZ" without the R$ 60 minimum'),
      invalidoIgnorado: L('código desconhecido é ignorado em vez de dar erro', 'an unknown code is ignored instead of throwing'),
      diferenciaCaixa: L('"bemvindo" em minúsculas não vale', 'lower-case "bemvindo" is not accepted'),
      bemvindo20: L('"BEMVINDO" dá 20% em vez de 10%', '"BEMVINDO" gives 20% instead of 10%'),
      vazioSemCupom: L('código vazio ("") é tratado como "sem cupom" em vez de dar erro', 'an empty code ("") is treated as "no coupon" instead of throwing'),
    },
    criar(v) {
      return {
        aplicarCupom(total, codigo) {
          if (codigo === null || (v === 'vazioSemCupom' && codigo === '')) return total;
          if (typeof codigo !== 'string' || codigo.trim() === '') throw new Error('cupom');
          const c = v === 'diferenciaCaixa' ? codigo : codigo.toUpperCase();
          if (c === 'BEMVINDO') {
            if (v !== 'atual' && total < 50) return total;
            return r2(total * (v === 'bemvindo20' ? 0.8 : 0.9));
          }
          if (c === 'DEZ') return (v === 'dezSemMinimo' || total >= 60) ? r2(total - 10) : total;
          if (v === 'invalidoIgnorado') return total;
          throw new Error('cupom');
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 5
  cobranca: {
    ficha: L(`ESPECIFICAÇÃO · cobrar(valor, gateway)  →  "pago", "recusado" ou "tentar_depois"
O gateway de pagamento é um serviço de fora. No teste, use um dublê:
  gatewayStub(["ok"])                 STUB: responde "ok" na 1ª chamada
  gatewayStub(["timeout", "ok"])      demora demais na 1ª, aprova na 2ª
  gatewayStub(["recusado"])           recusa o cartão
  tentativas(gateway)                 SPY: quantas vezes o gateway foi chamado
  chaves(gateway)                     SPY: a chave de idempotência de cada chamada, em ordem

• "ok" → "pago". "recusado" → "recusado", sem repetir: repetir um cartão recusado só dá
  outra recusa, pode disparar alerta de fraude e fere as regras das bandeiras.
• "timeout" → tenta de novo só uma vez; se demorar de novo → "tentar_depois".
• Timeout não quer dizer que a cobrança falhou: a 1ª pode ter passado no gateway.
  Por isso cada cobrança leva uma chave de idempotência, e a nova tentativa usa
  a **mesma** chave (o gateway reconhece e não cobra duas vezes).`,
`SPECIFICATION · cobrar(valor, gateway)  →  "pago", "recusado" or "tentar_depois"
The payment gateway is an outside service. In the test, use a double:
  gatewayStub(["ok"])                 STUB: answers "ok" on the 1st call
  gatewayStub(["timeout", "ok"])      times out on the 1st, approves on the 2nd
  gatewayStub(["recusado"])           declines the card
  tentativas(gateway)                 SPY: how many times the gateway was called
  chaves(gateway)                     SPY: each call's idempotency key, in order

• "ok" → "pago". "recusado" → "recusado", with no retry: retrying a declined card only
  gets another decline, may trigger a fraud alert and breaks card scheme rules.
• "timeout" → retry only once; if it times out again → "tentar_depois".
• A timeout doesn't mean the charge failed: the 1st one may have gone through.
  That's why each charge carries an idempotency key, and the retry uses
  the **same** key (the gateway recognises it and doesn't charge twice).`),
    funcoes: ['cobrar(valor, gateway)', 'gatewayStub(respostas)', 'tentativas(gateway)', 'chaves(gateway)'],
    mutantes: {
      semRetry: L('desiste no primeiro timeout, sem tentar de novo', 'gives up on the first timeout, without retrying'),
      retryDemais: L('tenta até 3 vezes', 'retries up to 3 times'),
      retryNaRecusa: L('tenta de novo também quando o cartão é recusado', 'also retries when the card is declined'),
      timeoutViraRecusa: L('trata timeout como cartão recusado', 'treats a timeout as a declined card'),
      chaveNovaNoRetry: L('gera uma chave de idempotência nova na nova tentativa (se a 1ª passou, cobra duas vezes)', 'generates a new idempotency key on the retry (if the 1st went through, it charges twice)'),
    },
    criar(v, sorte) {
      let serie = Math.floor(sorte() * 9000) + 1000;
      return {
        gatewayStub(respostas) {
          const lista = Array.isArray(respostas) ? respostas : [respostas];
          const g = { __gateway: true, chamadas: 0, chaves: [] };
          g.cobrar = (valor, chave) => { const r = lista[Math.min(g.chamadas, lista.length - 1)]; g.chamadas++; g.chaves.push(chave); return r; };
          return g;
        },
        tentativas(g) { if (!g || !g.__gateway) throw new Error('passe um gatewayStub'); return g.chamadas; },
        chaves(g) { if (!g || !g.__gateway) throw new Error('passe um gatewayStub'); return [...g.chaves]; },
        cobrar(valor, g) {
          if (!g || !g.__gateway) throw new Error('gateway');
          const max = v === 'retryDemais' ? 3 : v === 'semRetry' ? 1 : 2;
          let chave = `cob-${serie++}`;
          for (let k = 0; k < max; k++) {
            if (k > 0 && v === 'chaveNovaNoRetry') chave = `cob-${serie++}`;
            const r = g.cobrar(valor, chave);
            if (r === 'ok') return 'pago';
            if (r === 'recusado') { if (v === 'retryNaRecusa' && k === 0) continue; return 'recusado'; }
            if (r === 'timeout' && v === 'timeoutViraRecusa') return 'recusado';
          }
          return 'tentar_depois';
        },
      };
    },
  },

  confirmacao: {
    ficha: L(`// confirmarPedido(pedido, enviarEmail)  →  true se mandou a confirmação
// pedido = { numero: 81, email: "ana@exemplo.com", pago: true }
// Regra: pedido pago manda UM e-mail para o cliente, com o assunto
// "Pedido 81 confirmado". Pedido não pago não manda nada e devolve false.
// No teste, passe um espião no lugar do envio de verdade:
//   const enviar = espiao("enviarEmail")
function confirmarPedido(pedido, enviarEmail) {
  if (!pedido.pago) return false;
  enviarEmail(pedido.email, "Pedido " + pedido.numero + " confirmado");
  registrar(pedido);   // o registro também chama o aviso…
  return true;
}`, `// confirmarPedido(pedido, enviarEmail)  →  true if it sent the confirmation
// pedido = { numero: 81, email: "ana@exemplo.com", pago: true }
// Rule: a paid order sends ONE e-mail to the customer, with the subject
// "Pedido 81 confirmado". An unpaid order sends nothing and returns false.
// In the test, pass a spy instead of the real sender:
//   const enviar = espiao("enviarEmail")
function confirmarPedido(pedido, enviarEmail) {
  if (!pedido.pago) return false;
  enviarEmail(pedido.email, "Pedido " + pedido.numero + " confirmado");
  registrar(pedido);   // the log also triggers the notice…
  return true;
}`),
    funcoes: ['confirmarPedido(pedido, enviarEmail)', 'espiao(nome)'],
    mutantes: {
      naoEnvia: L('esquece de mandar o e-mail', 'forgets to send the e-mail'),
      enviaSemPagar: L('manda e-mail também para pedido não pago', 'sends an e-mail for unpaid orders too'),
      assuntoErrado: L('assunto sem o número do pedido', 'subject without the order number'),
      destinoErrado: L('manda para o e-mail da loja em vez do cliente', "sends to the shop's e-mail instead of the customer's"),
    },
    criar(v) {
      return {
        espiao,
        confirmarPedido(p, enviar) {
          if (typeof enviar !== 'function') throw new Error('passe a função de envio');
          if (!p.pago && v !== 'enviaSemPagar') return false;
          if (v !== 'naoEnvia') {
            const dest = v === 'destinoErrado' ? 'loja@prisma.example' : p.email;
            enviar(dest, v === 'assuntoErrado' ? 'Pedido confirmado' : `Pedido ${p.numero} confirmado`);
            if (v === 'atual') enviar(dest, `Pedido ${p.numero} confirmado`);
          }
          return !!p.pago;
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 6
  pedidosApi: {
    ficha: L(`CONTRATO · o app (consumidor) usa a API de pedidos (fornecedor)
buscarPedido(id, usuario)  →  objeto do pedido   (usuario é opcional: sem ele, "ana")
criarPedido(itens)         →  pedido novo, com um id **novo** a cada execução

O app depende destes campos:
  id           número (o mesmo pedido)
  status       texto em minúsculas: "aguardando", "pago", "enviado" ou "cancelado"
  valor_total  número em reais (R$ 29,90 por unidade de "CAN-01")
  itens        lista de { sku: texto, qtd: número }

Estado combinado com o fornecedor: o pedido 7 é da "ana": pago, R$ 59,80,
2 unidades do sku "CAN-01". O pedido 9 é da "bia".
Pedido criado agora: status "aguardando"; o id muda a cada execução.
Segurança: pedido de outra pessoa → erro "403" (nunca devolver o pedido).
O fornecedor pode **acrescentar** campos; não pode tirar nem renomear.
No teste, expect.any(Number) aceita qualquer número (matcher por **tipo**).`,
`CONTRACT · the app (consumer) uses the orders API (provider)
buscarPedido(id, usuario)  →  order object   (usuario is optional: without it, "ana")
criarPedido(itens)         →  new order, with a **new** id on every run

The app depends on these fields:
  id           number (the same order)
  status       lower-case text: "aguardando", "pago", "enviado" or "cancelado"
  valor_total  number in reais (R$ 29.90 per unit of "CAN-01")
  itens        list of { sku: text, qtd: number }

Provider state agreed: order 7 belongs to "ana": paid, R$ 59.80,
2 units of sku "CAN-01". Order 9 belongs to "bia".
An order created now: status "aguardando"; the id changes on every run.
Security: someone else's order → error "403" (never return the order).
The provider may **add** fields; it may not remove or rename them.
In the test, expect.any(Number) accepts any number (a **type** matcher).`),
    funcoes: ['buscarPedido(id, usuario)', 'criarPedido(itens)', 'expect.any(Number)'],
    mutantes: {
      statusMaiusculo: L('status em maiúsculas ("PAGO")', 'status in upper case ("PAGO")'),
      idTexto: L('id vem como texto ("7")', 'id comes back as text ("7")'),
      itensSemQtd: L('itens sem o campo qtd', 'items without the qtd field'),
      valorEmCentavos: L('valor_total em centavos (5980): o **tipo** continua número, só o valor exato pega', 'valor_total in cents (5980): the **type** is still a number, only the exact value catches it'),
      novoIdTexto: L('o pedido criado vem com o id como texto ("4821")', 'the created order comes back with the id as text ("4821")'),
      semDono: L('devolve o pedido de outra pessoa (IDOR: falta conferir o dono)', "returns someone else's order (IDOR: the owner check is missing)"),
    },
    criar(v, sorte) {
      const DONOS = { 7: 'ana', 9: 'bia' };
      const pedido = (id, status, itens, extra) => {
        const p = { id: v === 'idTexto' ? String(id) : id, status: v === 'statusMaiusculo' ? status.toUpperCase() : status,
          itens: itens.map(it => (v === 'itensSemQtd' ? { sku: it.sku } : { sku: it.sku, qtd: it.qtd })), criado_em: '2026-12-20', canal: 'app', ...extra };
        const total = r2(itens.reduce((a, it) => a + 29.9 * it.qtd, 0));
        if (v === 'atual') p.total = total; else p.valor_total = v === 'valorEmCentavos' ? Math.round(total * 100) : total;
        return p;
      };
      return {
        buscarPedido(id, usuario = 'ana') {
          const dono = DONOS[id];
          if (!dono) throw new Error('404');
          if (dono !== usuario && v !== 'semDono') throw new Error('403');
          return pedido(id, 'pago', [{ sku: 'CAN-01', qtd: 2 }], {});
        },
        criarPedido(itens) {
          if (!Array.isArray(itens) || !itens.length || !itens.every(it => it && typeof it.sku === 'string' && Number.isInteger(it.qtd) && it.qtd > 0)) throw new Error('itens');
          const id = 1000 + Math.floor(sorte() * 9000);
          const p = pedido(id, 'aguardando', itens, { criado_em: `2026-12-${21 + Math.floor(sorte() * 8)}` });
          if (v === 'novoIdTexto') p.id = String(id);
          return p;
        },
      };
    },
  },

  estoque: {
    ficha: L(`ESPECIFICAÇÃO · reserva de estoque (integração com um banco em memória: um FAKE, rápido,
que não mostra trava, transação nem duas reservas ao mesmo tempo; isso pede o banco de verdade)
novoEstoque({ "CAN-01": 5 })   cria um estoque **novo** só para o seu teste
reservar(estoque, sku, qtd)    →  true se reservou, false se não deu
saldo(estoque, sku)            →  quanto ainda há

• Só reserva se houver saldo suficiente; senão devolve false e **não** mexe no saldo.
• sku que não existe: false.
• qtd precisa ser inteiro maior que zero; senão: erro "quantidade".`,
`SPECIFICATION · stock reservation (integration with an in-memory database: a FAKE, fast,
which shows no locks, transactions or two simultaneous reservations; those need the real database)
novoEstoque({ "CAN-01": 5 })   creates a **new** stock just for your test
reservar(estoque, sku, qtd)    →  true if it reserved, false if it couldn't
saldo(estoque, sku)            →  how much is left

• It only reserves if there is enough; otherwise it returns false and does **not** touch the balance.
• A sku that doesn't exist: false.
• qtd must be an integer greater than zero; otherwise: error "quantidade".`),
    funcoes: ['novoEstoque(itens)', 'reservar(estoque, sku, qtd)', 'saldo(estoque, sku)'],
    mutantes: {
      permiteNegativo: L('reserva mesmo sem saldo e deixa o saldo negativo', 'reserves even without stock and leaves a negative balance'),
      falhaMexe: L('quando não dá, devolve false mas desconta o saldo assim mesmo', "when it can't, returns false but deducts the balance anyway"),
      skuQuebra: L('sku desconhecido dá erro em vez de false', 'an unknown sku throws instead of false'),
      aceitaZero: L('aceita reservar quantidade zero', 'accepts reserving quantity zero'),
      reservaTudo: L('reservar exatamente o saldo inteiro é recusado', 'reserving exactly the whole balance is refused'),
    },
    criar(v) {
      return {
        novoEstoque(itens) { return { __estoque: true, s: { ...(itens || {}) } }; },
        saldo(e, sku) { return e.s[sku] ?? 0; },
        reservar(e, sku, qtd) {
          if (!e || !e.__estoque) throw new Error('passe um estoque criado com novoEstoque');
          if (!Number.isInteger(qtd) || qtd < 0 || (qtd === 0 && v !== 'aceitaZero')) throw new Error('quantidade');
          if (!(sku in e.s)) { if (v === 'skuQuebra') throw new Error('sku'); return false; }
          const tem = v === 'reservaTudo' ? e.s[sku] > qtd : e.s[sku] >= qtd;
          if (!tem && v !== 'permiteNegativo') { if (v === 'falhaMexe') e.s[sku] -= qtd; return false; }
          e.s[sku] -= qtd;
          return true;
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 7
  loja: {
    ficha: L(`JORNADA · a loja inteira, como o cliente usa (teste ponta a ponta simulado)
const s = abrirLoja()          abre a loja numa sessão nova
buscar(s, "caneca")            →  lista de nomes encontrados
adicionar(s, "Caneca térmica") põe no carrinho (o nome como aparece na busca)
carrinho(s)                    →  lista do que está no carrinho
pagar(s, "pix")                paga com "pix" ou "cartao"
tela(s)                        →  em que tela o cliente está:
                                  "busca", "carrinho", "confirmacao" ou "erro"
mensagem(s)                    →  o aviso mostrado na tela
lista[0]                       o primeiro item de uma lista (lista[1], o segundo…)

Relato do suporte: "não consigo comprar a Caneca térmica; as outras canecas vão".`,
`JOURNEY · the whole shop, as the customer uses it (simulated end-to-end test)
const s = abrirLoja()          opens the shop in a new session
buscar(s, "caneca")            →  list of names found
adicionar(s, "Caneca térmica") puts it in the cart (the name as the search shows it)
carrinho(s)                    →  list of what's in the cart
pagar(s, "pix")                pays with "pix" or "cartao"
tela(s)                        →  which screen the customer is on:
                                  "busca", "carrinho", "confirmacao" or "erro"
mensagem(s)                    →  the notice shown on screen
lista[0]                       a list's first item (lista[1], the second…)

Support report: "I can't buy the Caneca térmica; the other mugs work".`),
    funcoes: ['abrirLoja()', 'buscar(s, termo)', 'adicionar(s, nome)', 'carrinho(s)', 'pagar(s, metodo)', 'tela(s)', 'mensagem(s)'],
    mutantes: {
      pagaVazio: L('confirma pagamento com o carrinho vazio', 'confirms payment with an empty cart'),
      metodoInvalido: L('aceita qualquer forma de pagamento', 'accepts any payment method'),
    },
    criar(v) {
      // o defeito de integração: na versão atual, a busca devolve os nomes em Unicode decomposto (NFD: "e" + acento
      // combinante) e o carrinho compara com o catálogo, que está em NFC ("é" num caractere só). Na tela, os dois são iguais.
      const PRODUTOS = ['Caneca branca', 'Caneca térmica', 'Caneca de vidro', 'Garrafa', 'Bule'].map(x => x.normalize('NFC'));
      const sem = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return {
        abrirLoja() { return { __loja: true, carrinho: [], tela: 'busca', msg: '' }; },
        buscar(s, termo) {
          s.tela = 'busca';
          const achados = PRODUTOS.filter(p => sem(p).includes(sem(termo)));
          return v === 'atual' ? achados.map(p => p.normalize('NFD')) : achados;
        },
        adicionar(s, nome) {
          const chave = v === 'atual' ? String(nome) : String(nome).normalize('NFC');
          const achou = PRODUTOS.find(p => p === chave);
          if (!achou) { s.tela = 'erro'; s.msg = 'Produto não encontrado'; return false; }
          s.carrinho.push(achou); s.tela = 'carrinho'; s.msg = ''; return true;
        },
        carrinho(s) { return [...s.carrinho]; },
        pagar(s, metodo) {
          if (!s.carrinho.length && v !== 'pagaVazio') { s.tela = 'erro'; s.msg = 'Carrinho vazio'; return false; }
          if (!['pix', 'cartao'].includes(metodo) && v !== 'metodoInvalido') { s.tela = 'erro'; s.msg = 'Forma de pagamento inválida'; return false; }
          s.tela = 'confirmacao'; s.msg = 'Pedido confirmado'; return true;
        },
        tela(s) { return s.tela; },
        mensagem(s) { return s.msg; },
      };
    },
  },

  acesso: {
    ficha: L(`ACESSIBILIDADE · a tela de pagamento, lida por uma ferramenta de inspeção
const t = abrirPagamento()
nomeAcessivel(t, "pagar")   →  o nome que o leitor de tela anuncia no botão
ordemDoFoco(t)              →  a ordem em que o Tab passa pelos controles
ordemVisual(t)              →  a ordem em que os controles aparecem, de cima para baixo
contraste(t, "aviso")       →  razão de contraste do texto do aviso (4,8 quer dizer 4,8:1)
temRotulo(t, "cpf")         →  true se o campo tem rótulo ligado a ele
tamanhoDoAlvo(t, "pagar")   →  o lado menor da área clicável do botão, em px

Critérios do Instituto (WCAG 2.2 AA):
• todo botão tem um nome que diz a ação; o de pagar se chama “Pagar” (4.1.2)
• o foco segue uma ordem com sentido (2.4.3): a da tarefa, CPF → cartão → pagar (ids cpf, cartao e pagar).
  Não precisa ser a mesma ordem visual; precisa preservar o sentido e a operação.
• texto normal com contraste de pelo menos 4,5:1 (1.4.3)
• todo campo com rótulo (1.3.1)
• alvo de toque com pelo menos 24 px (2.5.8)`,
`ACCESSIBILITY · the payment screen, read by an inspection tool
const t = abrirPagamento()
nomeAcessivel(t, "pagar")   →  the name a screen reader announces for the button
ordemDoFoco(t)              →  the order in which Tab goes through the controls
ordemVisual(t)              →  the order in which the controls appear, top to bottom
contraste(t, "aviso")       →  contrast ratio of the notice text (4.8 means 4.8:1)
temRotulo(t, "cpf")         →  true if the field has a label tied to it
tamanhoDoAlvo(t, "pagar")   →  the shorter side of the button's clickable area, in px

The Institute's criteria (WCAG 2.2 AA):
• every button has a name that states the action; the pay button is called “Pagar” (4.1.2)
• focus follows a meaningful order (2.4.3): the task's, CPF → card → pay (ids cpf, cartao and pagar).
  It doesn't have to match the visual order; it must preserve meaning and operation.
• normal text with a contrast of at least 4.5:1 (1.4.3)
• every field with a label (1.3.1)
• touch target of at least 24 px (2.5.8)`),
    funcoes: ['abrirPagamento()', 'nomeAcessivel(t, id)', 'ordemDoFoco(t)', 'ordemVisual(t)', 'contraste(t, id)', 'temRotulo(t, id)', 'tamanhoDoAlvo(t, id)'],
    mutantes: {
      nomeGenerico: L('o botão de pagar tem um nome genérico, “Botão”, que não diz a ação', 'the pay button has a generic name, “Botão”, that doesn\'t state the action'),
      focoFora: L('o Tab pula do CPF direto para o botão', 'Tab jumps from the CPF straight to the button'),
      contrasteBaixo: L('o aviso tem contraste 4,4:1 (abaixo de 4,5:1)', 'the notice has a contrast of 4.4:1 (below 4.5:1)'),
      semRotuloCartao: L('o campo do cartão perdeu o rótulo', 'the card field lost its label'),
      alvoPequeno: L('o botão de pagar ficou com 23 px', 'the pay button shrank to 23 px'),
    },
    nomesAceitaveis: { barraFixa: L('versão com a barra fixa', 'fixed-bar version') },
    aceitaveis: {
      barraFixa: L('o botão de pagar fica numa barra fixa no topo da tela, então a ordem visual muda. O foco continua na ordem da tarefa', 'the pay button sits in a fixed bar at the top of the screen, so the visual order changes. Focus still follows the task order'),
    },
    criar(v) {
      return {
        abrirPagamento() { return { __tela: true }; },
        nomeAcessivel(t, id) { return id === 'pagar' ? (v === 'atual' ? '' : v === 'nomeGenerico' ? 'Botão' : 'Pagar') : id === 'voltar' ? 'Voltar' : ''; },
        ordemDoFoco() { return v === 'focoFora' ? ['cpf', 'pagar', 'cartao'] : ['cpf', 'cartao', 'pagar']; },
        ordemVisual() { return v === 'barraFixa' ? ['pagar', 'cpf', 'cartao'] : ['cpf', 'cartao', 'pagar']; },
        contraste(t, id) { return id === 'aviso' ? (v === 'contrasteBaixo' ? 4.4 : 4.5) : 7.2; },
        temRotulo(t, id) { return !(v === 'semRotuloCartao' && id === 'cartao') && ['cpf', 'cartao'].includes(id); },
        tamanhoDoAlvo(t, id) { return id === 'pagar' ? (v === 'alvoPequeno' ? 23 : 24) : 32; },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 8
  pontos: {
    ficha: L(`HISTÓRIA · programa de fidelidade (ainda não existe código: escreva o teste **antes**)
pontosFidelidade(valor, categoria)  →  pontos ganhos na compra

• 1 ponto por real inteiro gasto (R$ 59,90 dá 59 pontos).
• Compras abaixo de R$ 10,00 não pontuam.
• Categoria "ouro" ganha o dobro.
• No máximo 1.000 pontos por compra (depois de dobrar).

// o código de hoje, só o esqueleto:
function pontosFidelidade(valor, categoria) {
  return 0; // TODO
}`,
`STORY · loyalty programme (there's no code yet: write the test **first**)
pontosFidelidade(valor, categoria)  →  points earned on the purchase

• 1 point per whole real spent (R$ 59.90 gives 59 points).
• Purchases below R$ 10.00 earn nothing.
• The "ouro" (gold) category earns double.
• At most 1,000 points per purchase (after doubling).

// today's code, just the skeleton:
function pontosFidelidade(valor, categoria) {
  return 0; // TODO
}`),
    funcoes: ['pontosFidelidade(valor, categoria)'],
    mutantes: {
      arredondaCima: L('arredonda para cima (59,90 vira 60)', 'rounds up (59.90 becomes 60)'),
      minimoInclusivo: L('R$ 10,00 exatos não pontuam', 'exactly R$ 10.00 earns nothing'),
      ouroSemDobro: L('categoria ouro não dobra', 'gold category does not double'),
      tetoAntes: L('aplica o teto antes de dobrar (ouro chega a 2.000)', 'applies the cap before doubling (gold reaches 2,000)'),
      semTeto: L('não tem teto', 'has no cap'),
    },
    criar(v) {
      return {
        pontosFidelidade(valor, cat) {
          if (v === 'atual') return 0;
          if (v === 'minimoInclusivo' ? valor <= 10 : valor < 10) return 0;
          let p = v === 'arredondaCima' ? Math.ceil(valor) : Math.floor(valor);
          if (v === 'tetoAntes') p = Math.min(p, 1000);
          if (cat === 'ouro' && v !== 'ouroSemDobro') p *= 2;
          if (v !== 'semTeto' && v !== 'tetoAntes') p = Math.min(p, 1000);
          return p;
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 9
  frete2: {
    ficha: L(`// frete por distância · a suíte abaixo cobre 100% das linhas. Será que basta?
function fretePorKm(km, expresso) {
  if (km <= 0) throw new Error("distância");
  let preco = 8 + km * 0.5;        // tarifa base + R$ 0,50 por km
  if (km > 100) preco = preco * 0.9;   // 10% off em viagens longas
  if (expresso) preco = preco + 15;
  return arredondar(preco);
}`, `// distance shipping · the suite below covers 100% of the lines. Is that enough?
function fretePorKm(km, expresso) {
  if (km <= 0) throw new Error("distância");
  let preco = 8 + km * 0.5;        // base fare + R$ 0.50 per km
  if (km > 100) preco = preco * 0.9;   // 10% off on long trips
  if (expresso) preco = preco + 15;
  return arredondar(preco);
}`),
    funcoes: ['fretePorKm(km, expresso)'],
    mutantes: {
      longaInclusiva: L('km >= 100 em vez de km > 100', 'km >= 100 instead of km > 100'),
      descontoNoExpresso: L('aplica o desconto também sobre a taxa do expresso', 'also discounts the express fee'),
      zeroValido: L('aceita distância zero', 'accepts zero distance'),
      tarifaKm: L('R$ 0,60 por km em vez de R$ 0,50', 'R$ 0.60 per km instead of R$ 0.50'),
      expressoIgnorado: L('ignora o expresso', 'ignores express'),
    },
    criar(v) {
      return {
        fretePorKm(km, expresso) {
          if (v === 'zeroValido' ? km < 0 : km <= 0) throw new Error('distância');
          let p = 8 + km * (v === 'tarifaKm' ? 0.6 : 0.5);
          const longa = v === 'longaInclusiva' ? km >= 100 : km > 100;
          if (v === 'descontoNoExpresso') { if (expresso) p += 15; if (longa) p *= 0.9; return r2(p); }
          if (longa) p *= 0.9;
          if (expresso && v !== 'expressoIgnorado') p += 15;
          return r2(p);
        },
      };
    },
  },

  taxa: {
    ficha: L(`// LEGADO · ninguém sabe exatamente a regra, mas o sistema cobra assim há 6 anos
// e a contabilidade conta com isso. A equipe vai refatorar esta função.
// Antes, escreva testes de CARACTERIZAÇÃO: que fixem o que ela faz HOJE.
function calcularTaxa(valor) { /* 40 linhas de ifs aninhados */ }
// Dica: escreva um palpite, rode e leia o "veio …" da falha.
// Interessam as faixas e as fronteiras: 1.000, 5.000 e os centavos.`,
`// LEGACY · nobody knows the exact rule, but the system has charged this way for 6 years
// and accounting relies on it. The team is going to refactor this function.
// First, write CHARACTERISATION tests: pin down what it does TODAY.
function calcularTaxa(valor) { /* 40 lines of nested ifs */ }
// Tip: write a guess, run it and read the failure's "got …".
// What matters are the bands and the boundaries: 1,000, 5,000 and the cents.`),
    funcoes: ['calcularTaxa(valor)'],
    mutantes: {
      arredondaCima: L('a refatoração arredonda os centavos para cima', 'the refactor rounds cents up'),
      faixaInclusiva: L('5.000 exatos caem na faixa de cima', 'exactly 5,000 falls in the upper band'),
      semBase: L('esquece a parcela fixa da faixa de cima', 'forgets the upper band\'s fixed amount'),
      excessoErrado: L('cobra 5% sobre o valor inteiro, não só sobre o que passa de 1.000', 'charges 5% on the whole value, not only on what exceeds 1,000'),
      quatroPorCento: L('cobra 4% em vez de 5% na faixa do meio', 'charges 4% instead of 5% in the middle band'),
    },
    criar(v) {
      const baixo = x => Math.floor(x * 100 + 1e-9) / 100, cima = x => Math.ceil(x * 100 - 1e-9) / 100;
      const arr = v === 'arredondaCima' ? cima : baixo;
      return {
        calcularTaxa(valor) {
          if (valor <= 1000) return 0;
          const topo = v === 'faixaInclusiva' ? valor >= 5000 : valor > 5000;
          if (!topo) return arr(v === 'excessoErrado' ? valor * 0.05 : (valor - 1000) * (v === 'quatroPorCento' ? 0.04 : 0.05));
          return arr((v === 'semBase' ? 0 : 180) + (valor - 5000) * 0.08);
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 10
  latencia: {
    ficha: L(`DESEMPENHO · 1.000 medições do tempo de resposta da busca (ms), na versão nova
Cada medição é **uma** requisição (não uma pessoa: quem faz 20 buscas tem 20 chances de cair na cauda).
amostra()            →  lista com as 1.000 medições
media(lista)         →  média
percentil(lista, p)  →  o valor **até o qual** ficam p% das medições (posto mais próximo:
                        o valor na posição ⌈p/100 × n⌉ da lista em ordem): p50, p95, p99
maximo(lista)        →  a pior medição

Critério de serviço combinado com o produto:
  "95% das buscas respondem em até 400 ms e 99% em até 1.000 ms"`,
`PERFORMANCE · 1,000 response-time measurements of search (ms), on the new version
Each measurement is **one** request (not one person: someone doing 20 searches has 20 chances to land in the tail).
amostra()            →  list with the 1,000 measurements
media(lista)         →  mean
percentil(lista, p)  →  the value **up to which** p% of measurements fall (nearest rank:
                        the value at position ⌈p/100 × n⌉ of the sorted list): p50, p95, p99
maximo(lista)        →  the worst measurement

Service criterion agreed with product:
  "95% of searches respond within 400 ms and 99% within 1,000 ms"`),
    funcoes: ['amostra()', 'media(lista)', 'percentil(lista, p)', 'maximo(lista)'],
    mutantes: {
      regressaoP99: L('só a cauda extrema piorou: p95 bom, p99 perto de 1,5 s', 'only the extreme tail got worse: p95 fine, p99 around 1.5 s'),
    },
    nomesAceitaveis: { mediaPior: L('versão com a média pior', 'worse-average version') },
    aceitaveis: {
      mediaPior: L('média pior (cerca de 270 ms), mas p95 e p99 dentro do critério', 'a worse mean (about 270 ms), but p95 and p99 within the criterion'),
    },
    criar(v) {
      const sorte = rngLocal(42), lista = [];
      const normal = () => { let u = 0, w = 0; while (!u) u = sorte(); while (!w) w = sorte(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w); };
      for (let i = 0; i < 1000; i++) {
        if (v === 'regressaoP99') {
          const lento = sorte() < 0.03;
          lista.push(Math.round(lento ? 1500 + normal() * 80 : 125 + normal() * 22));
        } else if (v === 'mediaPior') {
          sorte();
          lista.push(Math.round(270 + normal() * 35));
        } else {
          const lento = sorte() < (v === 'atual' ? 0.08 : 0.03);
          const base = v === 'atual' ? 105 : 125;
          lista.push(Math.round(lento ? (v === 'atual' ? 850 : 330) + normal() * 60 : base + normal() * 22));
        }
      }
      const ord = x => [...x].sort((a, b) => a - b);
      return {
        amostra: () => [...lista],
        media: x => Math.round(x.reduce((a, b) => a + b, 0) / x.length * 10) / 10,
        percentil: (x, p) => { const o = ord(x); return o[Math.min(o.length - 1, Math.max(0, Math.ceil(p / 100 * o.length) - 1))]; },
        maximo: x => Math.max(...x),
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 11
  saudacao: {
    ficha: L(`// O teste abaixo passa de manhã e falha à tarde no servidor de integração.
// saudacao(relogio)  →  "Bom dia" (5h às 11h59), "Boa tarde" (12h às 17h59)
//                       ou "Boa noite" (18h às 4h59)
// relogioReal()           o relógio de verdade: cada execução roda numa hora diferente
// relogioFixo("09:00")    um relógio de mentira, parado na hora que você mandar
test("cumprimenta o cliente", () => {
  expect(saudacao(relogioReal())).toBe("Bom dia");
});`, `// The test below passes in the morning and fails in the afternoon on the CI server.
// saudacao(relogio)  →  "Bom dia" (5:00 to 11:59), "Boa tarde" (12:00 to 17:59)
//                       or "Boa noite" (18:00 to 4:59)
// relogioReal()           the real clock: each run happens at a different hour
// relogioFixo("09:00")    a fake clock, stopped at the hour you choose
test("greets the customer", () => {
  expect(saudacao(relogioReal())).toBe("Bom dia");
});`),
    funcoes: ['saudacao(relogio)', 'relogioReal()', 'relogioFixo("HH:MM")'],
    mutantes: {
      meioDiaManha: L('12h00 ainda dá "Bom dia"', '12:00 still gives "Bom dia"'),
      tardeAte18: L('18h00 ainda dá "Boa tarde"', '18:00 still gives "Boa tarde"'),
      madrugadaDia: L('de madrugada (3h) dá "Bom dia"', 'at 3 a.m. it gives "Bom dia"'),
    },
    criar(v, sorte) {
      const minutos = s => { const [hh, mm] = String(s).split(':').map(Number); if (!(hh >= 0 && hh < 24 && mm >= 0 && mm < 60)) throw new Error('hora'); return hh * 60 + mm; };
      return {
        relogioReal() { return { __relogio: true, min: Math.floor(sorte() * 24 * 60) }; },
        relogioFixo(hhmm) { return { __relogio: true, min: minutos(hhmm) }; },
        saudacao(rel) {
          if (!rel || !rel.__relogio) throw new Error('passe um relógio');
          const h = rel.min / 60;
          if (v === 'madrugadaDia' ? h < 12 : (h >= 5 && h < 12)) return 'Bom dia';
          if (v === 'meioDiaManha' && h < 12.0001 && h >= 12) return 'Bom dia';
          if (h >= 12 && (v === 'tardeAte18' ? h <= 18 : h < 18)) return 'Boa tarde';
          return 'Boa noite';
        },
      };
    },
  },

  // ---------------------------------------------------------------- Mundo 12
  combo: {
    ficha: L(`// LIBERAÇÃO 4.2 · cupom e pontos juntos. É a última mudança antes de lançar.
// descontoFinal(total, cupomPct, pontos)  →  quanto o cliente paga
// Regra aprovada pelo produto:
//   1. o cupom tira cupomPct% do total (ex.: 10)
//   2. cada ponto vale R$ 0,01 e é abatido depois do cupom
//   3. o desconto TOTAL (cupom + pontos) nunca passa de 30% do total
//   4. o resultado é arredondado no centavo, meio centavo para cima (29,985 → 29,99)
function descontoFinal(total, cupomPct, pontos) {
  let desc = total * cupomPct / 100;
  desc = Math.min(desc, total * 0.3);      // limite de 30%
  desc = desc + pontos * 0.01;
  return arredondar(total - desc);
}`, `// RELEASE 4.2 · coupon and points together. It's the last change before launch.
// descontoFinal(total, cupomPct, pontos)  →  what the customer pays
// Rule approved by product:
//   1. the coupon takes cupomPct% off the total (e.g. 10)
//   2. each point is worth R$ 0.01 and is deducted after the coupon
//   3. the TOTAL discount (coupon + points) never exceeds 30% of the total
//   4. the result is rounded to the cent, half a cent rounding up (29.985 → 29.99)
function descontoFinal(total, cupomPct, pontos) {
  let desc = total * cupomPct / 100;
  desc = Math.min(desc, total * 0.3);      // 30% cap
  desc = desc + pontos * 0.01;
  return arredondar(total - desc);
}`),
    funcoes: ['descontoFinal(total, cupomPct, pontos)'],
    mutantes: {
      limite40: L('limite de 40% em vez de 30%', '40% cap instead of 30%'),
      pontoVale10: L('cada ponto vale R$ 0,10', 'each point is worth R$ 0.10'),
      semArredondar: L('não arredonda o centavo', "doesn't round to the cent"),
      ignoraPontos: L('esquece os pontos', 'forgets the points'),
    },
    criar(v) {
      return {
        descontoFinal(total, pct, pontos) {
          let d = total * pct / 100;
          const lim = total * (v === 'limite40' ? 0.4 : 0.3);
          if (v === 'atual') { d = Math.min(d, lim); d += pontos * 0.01; }
          else { d += v === 'ignoraPontos' ? 0 : pontos * (v === 'pontoVale10' ? 0.1 : 0.01); d = Math.min(d, lim); }
          const res = total - d;
          return v === 'semArredondar' ? res : r2(res);
        },
      };
    },
  },
  // ---------------------------------------------------------------- Projeto final
  agenda: {
    ficha: L(`AGENDA PRISMA · marcação de consultas (caixa-preta)
const ag = novaAgenda()               uma agenda vazia, só para o seu teste
agendar(ag, "2027-03-10", "08:00")    →  "ok", "ocupado" ou "fora_do_horario"
cancelar(ag, "2027-03-10", "08:00")   →  "ok" ou "nao_marcada"

R1  Consultas de segunda a sexta (10/03/2027 é quarta; 13/03/2027 é sábado).
R2  Horários das 08:00 às 17:30, em blocos de 30 minutos (08:00, 08:30 … 17:30).
    A hora vai como "HH:MM"; "8:00" vale o mesmo que "08:00".
R3  Um paciente por horário: o segundo pedido no mesmo dia e hora é "ocupado".
R4  Estados de cada horário:  livre --agendar--> marcado --cancelar--> livre
    Cancelar um horário livre (nunca marcado ou já cancelado) dá "nao_marcada".
Chamado aberto: "consegui marcar às 18:00 e ninguém me atendeu".`,
`PRISMA DIARY · appointment booking (black box)
const ag = novaAgenda()               an empty diary, just for your test
agendar(ag, "2027-03-10", "08:00")    →  "ok", "ocupado" or "fora_do_horario"
cancelar(ag, "2027-03-10", "08:00")   →  "ok" or "nao_marcada"

R1  Appointments Monday to Friday (10/03/2027 is a Wednesday; 13/03/2027 is a Saturday).
R2  Times from 08:00 to 17:30, in 30-minute slots (08:00, 08:30 … 17:30).
    The time goes as "HH:MM"; "8:00" counts the same as "08:00".
R3  One patient per slot: the second request for the same day and time is "ocupado".
R4  States of each slot:  free --agendar--> booked --cancelar--> free
    Cancelling a free slot (never booked or already cancelled) gives "nao_marcada".
Open ticket: "I managed to book at 18:00 and nobody saw me".`),
    funcoes: ['novaAgenda()', 'agendar(agenda, dia, hora)', 'cancelar(agenda, dia, hora)'],
    mutantes: {
      ultimoFora: L('recusa o último horário, 17:30', 'refuses the last slot, 17:30'),
      primeiroFora: L('recusa o primeiro horário, 08:00', 'refuses the first slot, 08:00'),
      aceitaSabado: L('aceita sábado', 'accepts Saturday'),
      duplica: L('deixa marcar duas pessoas no mesmo horário', 'lets two people book the same slot'),
      quebrado: L('aceita horário quebrado, como 08:15', 'accepts an odd time, like 08:15'),
      cancelaNaoLibera: L('cancelar não libera o horário: depois de cancelado, continua "ocupado"', 'cancelling doesn\'t free the slot: after cancelling, it is still "ocupado"'),
      cancelaLivre: L('cancelar um horário livre responde "ok"', 'cancelling a free slot answers "ok"'),
    },
    criar(v) {
      const diaSemana = d => { const [a, m, dd] = String(d).split('-').map(Number); return new Date(Date.UTC(a, m - 1, dd)).getUTCDay(); };
      const lerHora = hora => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora)); return m ? { hh: Number(m[1]), mm: Number(m[2]) } : null; };
      const chave = (dia, h) => `${dia} ${String(h.hh).padStart(2, '0')}:${String(h.mm).padStart(2, '0')}`;
      return {
        novaAgenda() { return { __agenda: true, marcados: new Set(), cancelados: new Set() }; },
        agendar(ag, dia, hora) {
          if (!ag || !ag.__agenda) throw new Error('passe uma agenda criada com novaAgenda');
          const h = lerHora(hora);
          if (!h || h.mm > 59) return 'fora_do_horario';
          const ds = diaSemana(dia);
          const util = v === 'aceitaSabado' ? ds !== 0 : ds >= 1 && ds <= 5;
          const min = h.hh * 60 + h.mm;
          const ini = v === 'primeiroFora' ? 8 * 60 + 1 : 8 * 60;
          const fim = v === 'atual' ? 18 * 60 : v === 'ultimoFora' ? 17 * 60 + 29 : 17 * 60 + 30;
          const bloco = v === 'quebrado' ? h.mm % 15 === 0 : h.mm % 30 === 0;
          if (!util || min < ini || min > fim || !bloco) return 'fora_do_horario';
          const k = chave(dia, h);
          if ((ag.marcados.has(k) && v !== 'duplica') || (v === 'cancelaNaoLibera' && ag.cancelados.has(k))) return 'ocupado';
          ag.marcados.add(k);
          return 'ok';
        },
        cancelar(ag, dia, hora) {
          if (!ag || !ag.__agenda) throw new Error('passe uma agenda criada com novaAgenda');
          const h = lerHora(hora);
          const k = h ? chave(dia, h) : '';
          if (!ag.marcados.has(k)) return v === 'cancelaLivre' ? 'ok' : 'nao_marcada';
          ag.marcados.delete(k); ag.cancelados.add(k);
          return 'ok';
        },
      };
    },
  },

};

function rngLocal(semente) {
  let a = semente >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
