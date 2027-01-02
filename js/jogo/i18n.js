// Gecko.test: textos fixos da interface em PT e EN. tx() lê os textos {pt, en} do conteúdo.
const CHAVE_IDIOMA = 'code-fauna-idioma';
let lang = 'pt';
export const getLang = () => lang;
export function setLang(l, guardar = false) {
  lang = l === 'en' ? 'en' : 'pt';
  document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  if (guardar) { try { localStorage.setItem(CHAVE_IDIOMA, lang); } catch { /* sem armazenamento */ } }
}
// Idioma: ?lang= na URL, depois o escolhido em qualquer jogo da Code Fauna, depois o do navegador.
export function idiomaInicial() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'pt') return q;
  try { const g = localStorage.getItem(CHAVE_IDIOMA); if (g === 'en' || g === 'pt') return g; } catch { /* nada */ }
  return /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
}
export const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? '');
export const L = (pt, en) => lang === 'en' ? en : pt;

const T = {
  pt: {
    titulo: 'Curso de testes de software grátis, jogando · Gecko.test',
    voltarCf: 'Voltar para a Code Fauna', ajustes: 'Ajustes', fechar: 'Fechar', idioma: 'Idioma', inicio: 'Início',
    lead: 'Produtos chegam ao Instituto Prisma com sintomas vagos: “às vezes o desconto some”. Com a lagartixa Gecko, você reproduz a falha, encontra a causa, escreve testes que rodam de verdade contra o código e prova que a correção resolve, do primeiro chamado até a decisão de lançar.',
    comecar: 'Começar a jornada', continuar: 'Continuar', continuarMissao: 'Continuar: {m}', proximaMissao: 'Próxima missão:', primeiraVez: 'A primeira missão leva um minuto.',
    xp: 'XP', nivel: 'Nível', sequencia: 'Dias seguidos', meta: 'Meta da semana', metaDias: '{a} de {b} dias', semMeta: 'Definir meta',
    estante: 'O mural de investigação', estanteTx: 'Cada mundo é uma ficha presa no mural, ligada à próxima pelo fio. As 12 fichas formam 4 atos de 3 mundos, marcados na cortiça; a última missão de cada ato é um desafio. Ao concluir as duas missões, a ficha ganha o carimbo.', leadCurto: 'Reproduza a falha, ache a causa e prove a correção com testes que rodam de verdade.', estanteCurto: 'Cada ficha é um mundo com duas missões. Siga o fio de cima para baixo.',
    ato: 'Ato {n}', mundo: 'Mundo {n}', missoesDe: '{a} de {b} missões', travado: 'Conclua o mundo {n} para abrir', aberto: 'Aberto', completo: 'Completo',
    gavetas: 'Arquivo do Instituto', revisao: 'Revisão', revisaoTx: '{n} perguntas para hoje', revisaoNada: 'Nada para hoje', diario: 'Diário de regras', diarioTx: '{n} regras anotadas',
    conquistas: 'Selos', conquistasTx: '{a} de {b} selos', certificado: 'Certificado', certificadoTx: '{a}/{b} missões + projeto final', jaSei: 'Já sei um pouco', jaSeiTx: 'Teste rápido por ato',
    projeto: 'Projeto final', projetoTx: 'O plano de testes',
    sumario: 'Sumário', vaiSaber: 'Ao fim deste mundo você sabe', desafioAto: 'Desafio do ato', nova: 'Nova', emAndamento: 'Em andamento', concluida: 'Concluída', pulada: 'Liberada pelo teste',
    jogar: 'Jogar', jogarDeNovo: 'Jogar de novo', retomar: 'Retomar', voltarEstante: 'Voltar ao mural',
    passo: 'Passo {a} de {b}', verificar: 'Verificar', seguir: 'Seguir', pedirDica: 'Pedir dica', dicaN: 'Dica {a} de {b}', exemplo: 'Ver o raciocínio', comecarMissao: 'Começar a missão',
    certo: 'Isso!', quase: 'Quase', ainda: 'Ainda não', escolhaUma: 'Escolha uma opção antes de verificar.', escolhaAlgo: 'Marque pelo menos uma opção.', classifiqueTodos: 'Escolha um grupo para cada item.', preenchaTudo: 'Preencha todas as células.', digiteNumero: 'Escreva um número, como 12 ou 12,5.', treineAntes: 'Rode os testes antes de verificar.', treineDeNovo: 'Você mudou os testes: rode de novo antes de verificar.',
    certeza: 'Antes de verificar: quanta certeza você tem?', certeza1: 'Chute', certeza2: 'Acho que sim', certeza3: 'Tenho certeza',
    calibrou: 'Você tinha certeza e acertou: confiança bem calibrada.', surpresa: 'Você tinha certeza e não era isso. Ótimo: é a surpresa que mais ensina.',
    casoNovo: 'Caso novo', casoNovoTx: 'Agora sem a lição: use o que a missão mostrou.', regraDiario: 'Para o diário', ideia: 'A ideia', termos: 'Palavras do caso',
    fimTitulo: 'Missão concluída', fimXp: '+{n} XP', fimNivel: 'Marca da missão: {n}', nivel1: 'Com o raciocínio pronto', nivel2: 'Sem ajuda nas etapas', nivel3: 'Levou para um caso novo',
    nivelExp1: 'Você usou o raciocínio pronto em alguma etapa. Volte depois e resolva sem ele para subir a marca (1 de 3).', nivelExp2: 'Resolveu as etapas sem ajuda. Jogue de novo errando no máximo uma pergunta e acerte o caso novo sem ajuda para chegar a “Levou para um caso novo” (2 de 3).', nivelExp3: 'Marca 3 de 3: resolveu tudo e usou o que aprendeu num caso novo, sem ajuda.',
    proxima: 'Próxima missão', paraEstante: 'Voltar ao mural', retomando: 'Você parou aqui da última vez.',
    ordemCima: 'Subir', ordemBaixo: 'Descer', posicao: 'posição {a} de {b}',
    textoMaior: 'Texto maior', contraste: 'Mais contraste', animacoes: 'Animações', sons: 'Sons', metricas: 'Métricas anônimas', metricasTx: 'Ajudam a descobrir onde as pessoas travam. Nada que você digita sai do aparelho.',
    apagar: 'Apagar meu progresso neste aparelho', apagarQ: 'Tem certeza? Clique de novo para apagar.', apagado: 'Progresso apagado.', sim: 'Ligado', nao: 'Desligado', auto: 'Seguir o sistema',
    quemGecko: 'Gecko, investigadora de defeitos', quemJuno: 'Juno, aprendiz', quemIris: 'Dra. Iris, mentora de qualidade',
    rodape: 'Gecko.test faz parte da Code Fauna. Gratuito e de código aberto.', privacidade: 'Privacidade', termosUso: 'Termos de uso', ementa: 'Ementa', codigo: 'Código no GitHub',
    erroCarregar: 'Não deu para abrir o jogo. Tente atualizar a página.', semArmazenamento: 'Este navegador não deixa guardar o progresso. Dá para jogar, mas ele some ao fechar.',
    nivelNome1: 'Ovo na parede', nivelNome2: 'Filhote no rodapé', nivelNome3: 'Filhote na janela', nivelNome4: 'Lagartixa da lâmpada', nivelNome5: 'Lagartixa do teto', nivelNome6: 'Lagartixa do forro', nivelNome7: 'Lagartixa do Prisma',
  },
  en: {
    titulo: 'Free software testing course, as a game · Gecko.test',
    voltarCf: 'Back to Code Fauna', ajustes: 'Settings', fechar: 'Close', idioma: 'Language', inicio: 'Home',
    lead: 'Products reach the Prisma Institute with vague symptoms: “sometimes the discount disappears”. With Gecko the lizard, you reproduce the failure, find the cause, write tests that really run against the code and prove the fix works, from the first ticket to the decision to ship.',
    comecar: 'Start the journey', continuar: 'Continue', continuarMissao: 'Continue: {m}', proximaMissao: 'Next mission:', primeiraVez: 'The first mission takes one minute.',
    xp: 'XP', nivel: 'Level', sequencia: 'Day streak', meta: 'Weekly goal', metaDias: '{a} of {b} days', semMeta: 'Set a goal',
    estante: 'The investigation board', estanteTx: 'Each world is a card pinned to the board, tied to the next by thread. The 12 cards form 4 acts of 3 worlds, marked on the cork; the last mission of each act is a challenge. Finish both missions and the card gets the stamp.', leadCurto: 'Reproduce the failure, find the cause and prove the fix with tests that really run.', estanteCurto: 'Each card is a world with two missions. Follow the thread from top to bottom.',
    ato: 'Act {n}', mundo: 'World {n}', missoesDe: '{a} of {b} missions', travado: 'Finish world {n} to open', aberto: 'Open', completo: 'Complete',
    gavetas: 'Institute files', revisao: 'Review', revisaoTx: '{n} questions for today', revisaoNada: 'Nothing for today', diario: 'Rule journal', diarioTx: '{n} rules written down',
    conquistas: 'Badges', conquistasTx: '{a} of {b} badges', certificado: 'Certificate', certificadoTx: '{a}/{b} missions + final project', jaSei: 'I know a bit', jaSeiTx: 'Quick test per act',
    projeto: 'Final project', projetoTx: 'The test plan',
    sumario: 'Contents', vaiSaber: 'By the end of this world you can', desafioAto: 'Act challenge', nova: 'New', emAndamento: 'In progress', concluida: 'Completed', pulada: 'Unlocked by the test',
    jogar: 'Play', jogarDeNovo: 'Play again', retomar: 'Resume', voltarEstante: 'Back to the board',
    passo: 'Step {a} of {b}', verificar: 'Check', seguir: 'Continue', pedirDica: 'Get a hint', dicaN: 'Hint {a} of {b}', exemplo: 'See the reasoning', comecarMissao: 'Start the mission',
    certo: 'That\'s it!', quase: 'Almost', ainda: 'Not yet', escolhaUma: 'Pick an option before checking.', escolhaAlgo: 'Mark at least one option.', classifiqueTodos: 'Pick a group for each item.', preenchaTudo: 'Fill in every cell.', digiteNumero: 'Type a number, such as 12 or 12.5.', treineAntes: 'Run the tests before checking.', treineDeNovo: 'You changed the tests: run them again before checking.',
    certeza: 'Before checking: how sure are you?', certeza1: 'Guess', certeza2: 'I think so', certeza3: 'I\'m sure',
    calibrou: 'You were sure and you were right: well-calibrated confidence.', surpresa: 'You were sure and it wasn\'t that. Great: this is the surprise that teaches most.',
    casoNovo: 'New case', casoNovoTx: 'Now without the lesson: use what the mission showed.', regraDiario: 'For the journal', ideia: 'The idea', termos: 'Words in this case',
    fimTitulo: 'Mission complete', fimXp: '+{n} XP', fimNivel: 'Mission mark: {n}', nivel1: 'With the ready-made reasoning', nivel2: 'No help on the steps', nivel3: 'Took it to a new case',
    nivelExp1: 'You used the ready-made reasoning in some step. Come back later and solve it without it to raise the mark (1 of 3).', nivelExp2: 'You solved the steps on your own. Play again with one wrong answer at most, and get the new case right without help to reach “Took it to a new case” (2 of 3).', nivelExp3: 'Mark 3 of 3: you solved everything and used what you learned in a new case, without help.',
    proxima: 'Next mission', paraEstante: 'Back to the board', retomando: 'You stopped here last time.',
    ordemCima: 'Move up', ordemBaixo: 'Move down', posicao: 'position {a} of {b}',
    textoMaior: 'Larger text', contraste: 'More contrast', animacoes: 'Animations', sons: 'Sounds', metricas: 'Anonymous metrics', metricasTx: 'They help find where people get stuck. Nothing you type leaves your device.',
    apagar: 'Delete my progress on this device', apagarQ: 'Are you sure? Click again to delete.', apagado: 'Progress deleted.', sim: 'On', nao: 'Off', auto: 'Follow the system',
    quemGecko: 'Gecko, defect investigator', quemJuno: 'Juno, apprentice', quemIris: 'Dr. Iris, quality mentor',
    rodape: 'Gecko.test is part of Code Fauna. Free and open source.', privacidade: 'Privacy', termosUso: 'Terms of use', ementa: 'Syllabus', codigo: 'Code on GitHub',
    erroCarregar: 'Could not open the game. Try reloading the page.', semArmazenamento: 'This browser won\'t let us save progress. You can play, but it is lost when you close it.',
    nivelNome1: 'Egg on the wall', nivelNome2: 'Hatchling by the baseboard', nivelNome3: 'Hatchling at the window', nivelNome4: 'Gecko by the lamp', nivelNome5: 'Ceiling gecko', nivelNome6: 'Rafter gecko', nivelNome7: 'Prisma wall gecko',
  },
};

export function t(chave, vars) {
  let s = T[lang][chave] ?? T.pt[chave] ?? chave;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// nomes dos mundos em português (os do GDD seguem em inglês, mostrados como subtítulo)
export const NOME_MUNDO = [
  ['Observar', 'Observe'], ['Especificar', 'Specify'], ['Limites', 'Boundaries'], ['Unidade', 'Unit'], ['Dublês', 'Doubles'], ['Integração', 'Integration'],
  ['Jornada', 'Journey'], ['Design', 'Design'], ['Regressão', 'Regression'], ['Desempenho', 'Performance'], ['Confiabilidade', 'Reliability'], ['Liberação', 'Release']];
export const nomeMundo = n => L(...NOME_MUNDO[n - 1]);
