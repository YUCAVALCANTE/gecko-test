"""Projeto final: o plano de testes da Agenda Prisma, um serviço fictício de marcação de consultas.
Rubrica do GDD: Compreensão 20, Aplicação 30, Transferência 30, Justificativa 20. Aprovação com 80 e com a
bancada (critério essencial) cumprida: erro crítico não se compensa com outros acertos."""
from conteudo import L, nota, tabela

def op(t, p, porque):
    return {"texto": t, "pontos": p, "porque": porque}

def girar(k, ops):
    melhor = max(ops, key=lambda o: o["pontos"])
    resto = [o for o in ops if o is not melhor]
    alvo = (k + 1) % len(ops)
    return resto[:alvo] + [melhor] + resto[alvo:]

DECISOES = [
  {"tema": L("Escopo e risco", "Scope and risk"), "dimensao": "justificativa",
   "enunciado": L("A Agenda Prisma tem marcação, lembrete por SMS, cancelamento e um painel para a recepção. Você tem uma semana. Por onde o plano começa?", "Prisma Diary has booking, SMS reminders, cancellation and a dashboard for reception. You have one week. Where does the plan start?"),
   "opcoes": [
     op(L("Pela marcação: erro ali deixa paciente sem atendimento e já tem chamado aberto; o painel recebe uma verificação leve", "With booking: an error there leaves patients unseen and there's already an open ticket; the dashboard gets a light check"), 10, L("Isso: risco = probabilidade × impacto, e a marcação está no topo.", "Right: risk = likelihood × impact, and booking is at the top.")),
     op(L("Pelo painel da recepção, que é a tela mais usada pela equipe da clínica todo dia", "With the reception dashboard, the screen the clinic team uses most every day"), 4, L("É usado, mas um erro no painel atrasa; um erro na marcação deixa gente sem consulta.", "It's used, but a dashboard error causes delays; a booking error leaves people without an appointment.")),
     op(L("Por todas as funções com a mesma profundidade, para nenhuma ficar sem teste", "With every feature at the same depth, so none goes untested"), 2, L("Em uma semana, profundidade igual é profundidade rasa em tudo.", "In one week, equal depth means shallow depth everywhere."))]},
  {"tema": L("Critérios", "Criteria"), "dimensao": "compreensao",
   "enunciado": L("O pedido do produto diz “marcação só em horário comercial”. Como isso entra no plano?", "Product's request says “booking only during business hours”. How does that go into the plan?"),
   "opcoes": [
     op(L("Como está: a equipe inteira sabe o que é horário comercial", "As it is: the whole team knows what business hours are"), 1, L("Cada pessoa sabe uma coisa diferente: 18h? sábado de manhã?", "Each person knows something different: 6 p.m.? Saturday morning?")),
     op(L("Como critérios verificáveis: dias úteis, das 08:00 às 17:30, blocos de 30 minutos, com exemplos na fronteira", "As verifiable criteria: weekdays, 08:00 to 17:30, 30-minute slots, with examples on the boundary"), 10, L("Isso: R1, R2 e R3 viram oráculos para os testes.", "Right: R1, R2 and R3 become oracles for the tests.")),
     op(L("Como uma pergunta para a recepção responder quando o sistema estiver pronto", "As a question for reception to answer once the system is ready"), 3, L("Tarde demais: o critério precisa existir antes do teste e do código.", "Too late: the criterion must exist before the test and the code."))]},
  {"tema": L("Classes e fronteiras", "Classes and boundaries"), "dimensao": "compreensao",
   "enunciado": L("Quais horários entram nos testes de R2?", "Which times go into the R2 tests?"),
   "opcoes": [
     op(L("08:00, 12:00 e 17:00: o começo, o meio e perto do fim do expediente", "08:00, 12:00 and 17:00: the start, the middle and near the end of the day"), 4, L("Representa a classe válida, mas não toca as fronteiras de fora.", "It represents the valid class but never touches the outer boundaries.")),
     op(L("Todos os 48 horários de meia hora do dia, um por um", "All 48 half-hour times of the day, one by one"), 3, L("Muitos casos da mesma classe; e ainda falta o horário quebrado.", "Many cases from the same class; and the odd time is still missing.")),
     op(L("07:30 e 08:00, 17:30 e 18:00, e um horário quebrado como 08:15", "07:30 and 08:00, 17:30 and 18:00, and an odd time like 08:15"), 10, L("Isso: os dois lados de cada fronteira e a classe dos horários fora do bloco.", "Right: both sides of each boundary and the class of off-slot times."))]},
  {"tema": L("Bancada: a regra provada", "Bench: the rule proven"), "dimensao": "aplicacao", "essencial": True, "pontos": 30,
   "enunciado": L("Escreva a suíte da marcação: reproduza o chamado das 18:00 e mate todos os mutantes (inclusive os das transições livre → marcado → livre), sem acusar o código certo. Este passo é essencial: sem ele, o plano não é aprovado.", "Write the booking suite: reproduce the 18:00 ticket and kill every mutant (including the free → booked → free transitions), without accusing the correct code. This step is essential: without it, the plan is not approved."),
   "bancada": {"tipo": "bancada", "sistema": "agenda", "meta": {"reproduz": True, "mutantes": "todos"},
     "inicial": "test(\"marca uma consulta\", () => {\n  const ag = novaAgenda();\n  expect(agendar(ag, \"2027-03-10\", \"10:00\")).toBe(\"ok\");\n});\n",
     "solucao": "test(\"horário comercial: fronteiras\", () => {\n  const ag = novaAgenda();\n  expect(agendar(ag, \"2027-03-10\", \"08:00\")).toBe(\"ok\");\n  expect(agendar(ag, \"2027-03-10\", \"17:30\")).toBe(\"ok\");\n  expect(agendar(ag, \"2027-03-10\", \"18:00\")).toBe(\"fora_do_horario\");\n  expect(agendar(ag, \"2027-03-10\", \"08:15\")).toBe(\"fora_do_horario\");\n});\ntest(\"sábado não\", () => {\n  expect(agendar(novaAgenda(), \"2027-03-13\", \"10:00\")).toBe(\"fora_do_horario\");\n});\ntest(\"um paciente por horário\", () => {\n  const ag = novaAgenda();\n  expect(agendar(ag, \"2027-03-10\", \"09:00\")).toBe(\"ok\");\n  expect(agendar(ag, \"2027-03-10\", \"09:00\")).toBe(\"ocupado\");\n});\ntest(\"cancelar libera; cancelar livre não\", () => {\n  const ag = novaAgenda();\n  expect(cancelar(ag, \"2027-03-10\", \"11:00\")).toBe(\"nao_marcada\");\n  agendar(ag, \"2027-03-10\", \"11:00\");\n  expect(cancelar(ag, \"2027-03-10\", \"11:00\")).toBe(\"ok\");\n  expect(agendar(ag, \"2027-03-10\", \"11:00\")).toBe(\"ok\");\n});\n",
     "enunciado": L("Suíte da marcação", "Booking suite"), "explica": L("", ""), "pistas": [L("", ""), L("", "")]},
   "porque_ok": L("A suíte reproduz o chamado (18:00 deixa de ser aceito) e mata todos os mutantes: fronteiras de 08:00 e 17:30, horário quebrado, sábado, horário duplicado e as transições do cancelamento.", "The suite reproduces the ticket (18:00 is no longer accepted) and kills every mutant: the 08:00 and 17:30 boundaries, the odd time, Saturday, the double booking and the cancel transitions."),
   "porque_nao": L("A suíte ainda deixa passar defeitos da marcação. Volte à bancada e leia os sobreviventes: cada um aponta um critério sem teste.", "The suite still lets booking defects through. Go back to the bench and read the survivors: each one points to an untested criterion.")},
  {"tema": L("Dublês", "Doubles"), "dimensao": "transferencia",
   "enunciado": L("O lembrete sai por um serviço de SMS pago, 24 horas antes da consulta. Como testar o lembrete na suíte de todo dia?", "The reminder goes out through a paid SMS service, 24 hours before the appointment. How do you test the reminder in the everyday suite?"),
   "opcoes": [
     op(L("Mandando SMS de verdade para o celular da equipe a cada execução", "Sending real SMS to the team's phones on every run"), 1, L("Lento, pago, e não dá para controlar a hora nem a falha do serviço.", "Slow, paid, and you can't control the time or the service failing.")),
     op(L("Com um relógio fixo e um espião no lugar do SMS: confere que sai uma vez, para o número certo, só para consultas confirmadas", "With a fixed clock and a spy instead of the SMS: check it goes out once, to the right number, only for confirmed appointments"), 10, L("Isso: controla o tempo, verifica a interação e não custa nada.", "Right: it controls time, verifies the interaction and costs nothing.")),
     op(L("Não testando: o serviço de SMS é de outra empresa e tem os próprios testes", "Not testing it: the SMS service belongs to another company and has its own tests"), 2, L("Os testes deles não sabem quando e para quem o seu código manda.", "Their tests don't know when and to whom your code sends.")),
   ]},
  {"tema": L("Dados de teste", "Test data"), "dimensao": "transferencia",
   "enunciado": L("Para testar o painel da recepção com volume real, alguém sugere copiar a agenda de produção, com nomes e telefones de pacientes. O que o plano diz?", "To test the reception dashboard at real volume, someone suggests copying the production diary, with patients' names and phones. What does the plan say?"),
   "opcoes": [
     op(L("Pode, desde que o banco de teste tenha senha e só a equipe acesse", "It's fine, as long as the test database has a password and only the team accesses it"), 2, L("Dado de saúde é dado sensível pela LGPD: não vai para teste nem com senha.", "Health data is sensitive data under data protection law: it doesn't go into tests, even with a password.")),
     op(L("Gerar 50 mil consultas sintéticas com a mesma distribuição de horários e dias, sem nenhum dado de paciente real", "Generate 50 thousand synthetic appointments with the same distribution of times and days, with no real patient data"), 10, L("Isso: volume e forma reais, nenhuma pessoa exposta.", "Right: real volume and shape, nobody exposed.")),
     op(L("Testar o painel com 10 consultas inventadas, que já bastam para ver se a tela abre", "Test the dashboard with 10 made-up appointments, enough to see the screen opens"), 4, L("Sem expor ninguém, mas sem volume o teste não diz nada sobre desempenho.", "Nobody exposed, but without volume the test says nothing about performance."))]},
  {"tema": L("Jornada e instabilidade", "Journey and flakiness"), "dimensao": "transferencia",
   "enunciado": L("O teste ponta a ponta da marcação falha 1 vez em 15 no servidor, sempre esperando “2 segundos” pela confirmação. O que o plano faz?", "The booking end-to-end test fails 1 in 15 times on the server, always waiting “2 seconds” for the confirmation. What does the plan do?"),
   "opcoes": [
     op(L("Ativar repetição automática até 3 vezes, para o lançamento não travar", "Turn on automatic retry up to 3 times, so the release isn't blocked"), 2, L("Esconde a instabilidade e qualquer defeito intermitente real.", "It hides the flakiness and any real intermittent defect.")),
     op(L("Trocar a espera fixa por esperar a confirmação aparecer, com limite, e medir a taxa por 50 execuções", "Replace the fixed wait with waiting for the confirmation to appear, with a limit, and measure the rate over 50 runs"), 10, L("Isso: corrige a causa (concorrência) e prova com medição.", "Right: it fixes the cause (concurrency) and proves it by measuring.")),
     op(L("Apagar o teste ponta a ponta: os unitários da marcação já cobrem a regra", "Delete the end-to-end test: the booking unit tests already cover the rule"), 3, L("Os unitários não veem a jornada; ela é a mais crítica do serviço.", "The unit tests can't see the journey; it's the service's most critical one."))]},
  {"tema": L("Recomendação", "Recommendation"), "dimensao": "justificativa",
   "enunciado": L("Fim da semana. O que vai no relatório para o comitê?", "End of the week. What goes into the report for the committee?"),
   "contexto": [tabela([L("Área", "Area"), L("Resultado", "Result")],
     [[L("Marcação (bancada)", "Booking (bench)"), L("defeito das 18:00 reproduzido e corrigido; 5 de 5 mutantes mortos", "18:00 defect reproduced and fixed; 5 of 5 mutants killed")],
      [L("Lembrete por SMS", "SMS reminder"), L("verde com dublê; contrato com o fornecedor ainda não rodou", "green with a double; contract with the provider hasn't run yet")],
      [L("Painel (50 mil consultas sintéticas)", "Dashboard (50k synthetic appointments)"), L("p95 de 1,8 s; critério: 2 s", "p95 of 1.8 s; criterion: 2 s")],
      [L("Jornada ponta a ponta", "End-to-end journey"), L("0 falhas em 50 execuções depois da correção", "0 failures in 50 runs after the fix")]])],
   "opcoes": [
     op(L("“Tudo verde, pode lançar”, que é a mensagem que o comitê precisa ouvir", "“All green, ship it”, which is the message the committee needs to hear"), 2, L("Esconde que o contrato do SMS não rodou e que o painel está perto do limite.", "It hides that the SMS contract hasn't run and the dashboard is close to its limit.")),
     op(L("Lançar com evidências: marcação provada, jornada estável; riscos residuais: contrato do SMS pendente e painel a 90% do critério, com monitoramento", "Ship with evidence: booking proven, journey stable; residual risks: SMS contract pending and dashboard at 90% of the criterion, with monitoring"), 10, L("Isso: decisão com evidência e risco escrito, com o que acompanhar.", "Right: a decision with evidence and written risk, with what to watch.")),
     op(L("Adiar até tudo ter 100% de cobertura, para não haver risco nenhum", "Postpone until everything has 100% coverage, so there's no risk at all"), 3, L("Risco zero não existe, e cobertura não mede o que falta aqui.", "Zero risk doesn't exist, and coverage doesn't measure what's missing here."))]},
]

for k, d in enumerate(DECISOES):
    if "opcoes" in d:
        d["opcoes"] = girar(k, d["opcoes"])

PROJETO = {
  "id": "projeto-final", "minimo": 80,
  "titulo": L("O plano de testes da Agenda Prisma", "The Prisma Diary test plan"),
  "cenario": L("A Agenda Prisma, um serviço fictício de marcação de consultas, vai ao ar em uma semana, e já tem um chamado aberto: alguém marcou às 18:00 e ninguém atendeu. O comitê de lançamento pediu o seu plano de testes em oito passos: escopo pelo risco, critérios, classes e fronteiras, a suíte da marcação rodando de verdade, dublês, dados de teste, jornada e a recomendação final com os riscos que ficam.",
               "Prisma Diary, a fictional appointment booking service, goes live in a week, and it already has an open ticket: someone booked at 18:00 and nobody saw them. The release committee asked for your test plan in eight steps: scope by risk, criteria, classes and boundaries, the booking suite really running, doubles, test data, the journey and the final recommendation with the risks that remain."),
  "como": L("São oito passos: sete decisões e uma bancada onde você escreve a suíte que roda de verdade. A nota, de 0 a 100, mede se você entendeu o caso, aplicou as técnicas, usou o que aprendeu num problema novo e justificou as escolhas. Passa com 80 **e** com a bancada cumprida: um erro grave não se compensa com outros acertos. Dá para refazer, e vale a melhor nota.",
            "There are eight steps: seven decisions and a bench where you write a suite that really runs. The score, from 0 to 100, measures whether you understood the case, applied the techniques, used what you learned on a new problem and justified your choices. You pass with 80 **and** the bench met: a serious mistake isn't offset by other right answers. You can redo it, and your best score counts."),
  "decisoes": DECISOES,
}

_tot = sum(d.get("pontos") or max(o["pontos"] for o in d["opcoes"]) for d in DECISOES)
assert _tot == 100, _tot
_dims = {}
for d in DECISOES:
    _dims[d["dimensao"]] = _dims.get(d["dimensao"], 0) + (d.get("pontos") or max(o["pontos"] for o in d["opcoes"]))
assert _dims == {"compreensao": 20, "aplicacao": 30, "transferencia": 30, "justificativa": 20}, _dims
