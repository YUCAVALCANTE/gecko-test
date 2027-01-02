// Gecko.test: certificado do curso (todas as missões jogáveis), com código de validação e QR pela base comum do hub
// (docs/certificados.md da Code Fauna: sigla GKT, emissão só para quem entrou e concluiu, conferida no banco).
// Sem conta, o certificado aparece sem código, com o aviso de que só o emitido pela conta é validável.
import { t, tx, L, getLang, nomeMundo } from './i18n.js';
import { h, anunciar, limpar } from './ui.js';
import * as E from './estado.js';
import { usuario, nomeUsuario, abrirConta, emitirCertificado, carregarAjudanteCert } from './conta.js';
import { calcularConquistas, selo } from './conquistas.js';

// O curso fecha com todas as missões e, se o conteúdo tiver projeto final, com ele aprovado (missoes['projeto-final'])
export const cursoCompleto = C => C.ordem.every(id => E.estado().missoes[id]?.concluida) && (!C.projeto || !!E.estado().missoes[C.projeto.id]?.concluida);
const dataLonga = ms => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));

const MOTIVOS = {
  precisa_entrar: () => L('Entre com a sua conta Code Fauna para emitir o certificado com código de validação.', 'Sign in with your Code Fauna account to issue the certificate with a verification code.'),
  curso_incompleto: e => { const n = Math.max(1, (e.minimo || 0) - (e.feitos || 0)); return L(`A conta ainda mostra ${n} ${n === 1 ? 'missão' : 'missões'} por concluir. Se você acabou de terminar, espere alguns segundos e tente de novo.`, `Your account still shows ${n} ${n === 1 ? 'mission' : 'missions'} left. If you just finished, wait a few seconds and try again.`); },
  nome_invalido: () => L('O nome precisa ter de 2 a 80 caracteres.', 'The name must be 2 to 80 characters long.'),
  rede: () => L('Não deu para emitir agora. Tente de novo em instantes.', 'Could not issue it right now. Try again in a moment.'),
};

export function telaCertificado(C, raiz) {
  const st = E.estado();
  const total = C.ordem.length;
  const feitas = C.ordem.filter(id => st.missoes[id]?.concluida).length;
  const voltar = h('a', { class: 'voltar', href: '#/' }, '← ', t('voltarEstante'));
  const titulo = L('Certificado', 'Certificate');

  const projetoFalta = C.projeto && !st.missoes[C.projeto.id]?.concluida;
  if (feitas === total && projetoFalta) {
    limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
      h('p', { class: 'sobre' }, 'Gecko.test'), h('h1', { tabindex: '-1' }, titulo),
      h('p', { class: 'lead' }, L(`Você concluiu as ${total} missões. Falta o projeto final, aprovado com ${C.projeto.minimo} de 100 pontos.`, `You've completed all ${total} missions. The final project is left, passed with ${C.projeto.minimo} out of 100 points.`)),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn ouro', href: '#/projeto' }, L('Fazer o projeto final', 'Do the final project')))));
    return;
  }
  if (feitas < total) {
    limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
      h('p', { class: 'sobre' }, 'Gecko.test'), h('h1', { tabindex: '-1' }, titulo),
      h('p', { class: 'lead' }, L(`Você concluiu ${feitas} de ${total} missões. O certificado sai quando as ${total} estiverem concluídas${C.projeto ? ' e o projeto final for aprovado' : ''}.`, `You have completed ${feitas} of ${total} missions. The certificate is available once all ${total} are complete${C.projeto ? ' and the final project is passed' : ''}.`)),
      h('p', { class: 'small' }, L('Com a conta Code Fauna, ele vem com um código e um QR code que qualquer pessoa pode conferir.', 'With a Code Fauna account, it comes with a code and a QR code anyone can verify.')),
      h('div', { class: 'acoes esq' }, h('a', { class: 'btn ouro', href: '#/' }, L('Seguir a jornada', 'Continue the journey')))));
    return;
  }

  const quando = Math.max(...[...C.ordem, ...(C.projeto ? [C.projeto.id] : [])].map(id => st.missoes[id].concluidaEm || Date.now()));
  const notaProjeto = C.projeto ? st.missoes[C.projeto.id]?.nota : null;
  const nomeTxt = h('span', { class: 'cert-nome' });
  const nomeAtual = () => (st.ajustes.nome?.trim() || nomeUsuario() || '').slice(0, 80);
  const pintarNome = () => { nomeTxt.textContent = st.certificado?.nome || nomeAtual() || L('(seu nome)', '(your name)'); };
  const campo = h('input', { id: 'cert-nome', type: 'text', maxlength: '80', autocomplete: 'name', value: nomeAtual() });
  campo.addEventListener('input', () => { E.ajustar('nome', campo.value.slice(0, 80)); if (!st.certificado) pintarNome(); });
  const validacao = h('div', { class: 'cert-validacao', hidden: true });
  const status = h('div', { class: 'cert-status', 'aria-live': 'polite' });
  const carga = h('p', { class: 'cert-carga', hidden: true });

  function mostrarCodigo(cert) {
    limpar(validacao);
    const qr = h('div', { class: 'cert-qr' });
    if (cert.qr) {
      const doc = new DOMParser().parseFromString(cert.qr, 'image/svg+xml');
      if (doc.documentElement?.nodeName === 'svg') qr.append(document.importNode(doc.documentElement, true));
    }
    const url = cert.url || `https://yucavalcante.com/code-fauna/validar/?c=${encodeURIComponent(cert.codigo)}`;
    validacao.append(qr, h('div', {},
      h('p', { class: 'cert-codigo-rot' }, L('Código de validação', 'Verification code')),
      h('p', { class: 'cert-codigo' }, cert.codigo),
      h('p', { class: 'cert-verifique' }, L('Confira a autenticidade em', 'Verify at'), ' ', h('a', { href: url }, 'yucavalcante.com/code-fauna/validar/'))));
    validacao.hidden = false;
    pintarNome();
  }

  const emitir = h('button', { class: 'btn ouro', type: 'button', onclick: async () => {
    emitir.disabled = true;
    limpar(status).append(h('p', {}, L('Emitindo…', 'Issuing…')));
    try {
      const cert = await emitirCertificado(campo.value.trim() || nomeAtual());
      st.certificado = { codigo: cert.codigo, nome: cert.nome, url: cert.url, qr: cert.qr, em: cert.emitido_em };
      E.salvar();
      mostrarCodigo(st.certificado);
      const ok = L('Certificado emitido.', 'Certificate issued.');
      limpar(status).append(h('p', { class: 'ok' }, ok));
      anunciar(`${ok} ${cert.codigo}`);
    } catch (e) {
      limpar(status).append(h('p', { class: 'erro' }, e.texto || (MOTIVOS[e.motivo] || MOTIVOS.rede)(e)),
        e.motivo === 'precisa_entrar' ? h('button', { class: 'btn couro mini', type: 'button', onclick: () => abrirConta() }, L('Entrar', 'Sign in')) : null);
    } finally { emitir.disabled = false; }
  } }, st.certificado?.codigo ? L('Emitir de novo (o código continua o mesmo)', 'Issue again (same code)') : L('Emitir com código', 'Issue with code'));

  const blocoEmitir = usuario()
    ? h('section', { class: 'cartao cert-emitir' },
        h('h2', {}, L('Certificado com código de validação', 'Certificate with verification code')),
        h('p', {}, L(`O banco confere no progresso salvo na sua conta se as ${total} missões${C.projeto ? ' e o projeto final' : ''} foram concluídos e gera um código único, com QR code.`, `The database checks the progress saved in your account for all ${total} missions${C.projeto ? ' and the final project' : ''} and generates a unique code, with a QR code.`)),
        h('p', { class: 'cert-campo' }, h('label', { for: 'cert-nome' }, L('Nome no certificado', 'Name on the certificate')), campo,
          h('small', {}, L('Pode ser diferente do nome da conta. Emitir de novo corrige o nome até 2 vezes, nos 7 dias depois da emissão, e mantém o código.', 'It can differ from the account name. Issuing again fixes the name up to 2 times, within 7 days of issue, and keeps the code.'))),
        h('div', { class: 'acoes esq' }, emitir), status)
    : h('section', { class: 'cartao cert-emitir' },
        h('h2', {}, L('Certificado com código de validação', 'Certificate with verification code')),
        h('p', {}, MOTIVOS.precisa_entrar()),
        h('p', { class: 'cert-campo' }, h('label', { for: 'cert-nome' }, L('Nome no certificado', 'Name on the certificate')), campo),
        h('div', { class: 'acoes esq' }, h('button', { class: 'btn ouro', type: 'button', onclick: () => abrirConta() }, L('Entrar', 'Sign in'))),
        h('p', { class: 'small' }, L('Sem conta, o certificado abaixo pode ser impresso, mas não tem código: só o emitido pela conta pode ser validado.', 'Without an account, the certificate below can be printed but has no code: only one issued by the account can be verified.')));

  const conquistas = calcularConquistas(C, st).filter(c => c.ganha);
  const certificado = h('section', { class: 'certificado', 'aria-labelledby': 'cert-h' },
    h('img', { class: 'cert-ave', src: 'img/retrato-gecko.webp', alt: '', width: 110, height: 110 }),
    h('p', { class: 'cert-marca' }, 'Code Fauna · Gecko.test'),
    h('h2', { id: 'cert-h' }, L('Certificado de conclusão', 'Certificate of completion')),
    h('p', { class: 'cert-texto' }, L('Certificamos que', 'This certifies that'), ' ', nomeTxt, ' ',
      L(`concluiu as ${total} missões dos ${C.mundos.length} mundos de Gecko.test · Qualidade e testes de software: reproduzir e relatar defeitos, transformar regras em critérios verificáveis, valores-limite e classes, testes de unidade com oráculos exatos, dublês, contratos e integração, jornadas e acessibilidade, TDD e BDD, regressão e mutação, desempenho e SLO, testes instáveis e estratégia baseada em risco, escrevendo testes que rodam de verdade contra o código${C.projeto ? ', e teve aprovado o projeto final, um plano de testes completo' : ''}.`,
        `completed all ${total} missions across the ${C.mundos.length} worlds of Gecko.test · Software quality and testing: reproducing and reporting defects, turning rules into verifiable criteria, boundary values and partitions, unit tests with exact oracles, test doubles, contracts and integration, journeys and accessibility, TDD and BDD, regression and mutation, performance and SLOs, flaky tests and risk-based strategy, writing tests that really run against the code${C.projeto ? ', and had the final project, a complete test plan, approved' : ''}.`)),
    h('ul', { class: 'cert-labs' }, C.mundos.map(m => h('li', {}, h('b', {}, L(`Mundo ${String(m.numero).padStart(2, "0")}`, `World ${String(m.numero).padStart(2, "0")}`)), ` · ${nomeMundo(m.numero)} · ${tx(m.tema)}`))),
    carga,
    conquistas.length ? h('div', { class: 'cert-selos' }, conquistas.map(c => h('span', { class: 'selo' }, selo(c, true), h('small', {}, L(c.nome.pt, c.nome.en))))) : null,
    h('p', { class: 'cert-data' }, dataLonga(quando)),
    validacao,
    h('p', { class: 'cert-nota' }, L('Gecko.test é um jogo gratuito e de código aberto da Code Fauna. Este certificado registra a conclusão das atividades; não é um diploma nem acreditação profissional.', 'Gecko.test is a free, open-source Code Fauna game. This certificate records completion of the activities; it is not a diploma or professional accreditation.')));

  pintarNome();
  if (st.certificado?.codigo) mostrarCodigo(st.certificado);
  // carga horária: a mesma tabela de todos os jogos, no ajudante do hub (só aparece se ele responder)
  carregarAjudanteCert().then(CF => {
    const hrs = CF?.cargaHoraria?.('test');
    if (hrs) { carga.textContent = L(`Carga horária: ${hrs} h`, `Workload: ${hrs} h`); carga.hidden = false; }
  }).catch(() => {});

  limpar(raiz).append(h('article', { class: 'pagina-cert envelope' }, voltar,
    h('p', { class: 'sobre' }, 'Gecko.test'), h('h1', { tabindex: '-1' }, titulo),
    blocoEmitir, certificado,
    h('div', { class: 'acoes esq' }, h('button', { class: 'btn couro', type: 'button', onclick: () => print() }, L('Imprimir ou salvar em PDF', 'Print or save as PDF')))));
}
