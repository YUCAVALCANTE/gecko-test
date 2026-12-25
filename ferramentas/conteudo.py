"""Gecko.test: peças para escrever o conteúdo das missões em Python (PT e EN lado a lado).
Os arquivos ato1.py … ato4.py usam estas funções; gerar_conteudo.py junta tudo em conteudo/jogo.json."""

def L(pt, en):
    return {"pt": pt, "en": en}

# ---------- contextos ----------
def recibos(*itens):
    return {"tipo": "recibos", "itens": [{"rot": r, "val": v} for r, v in itens]}
def tabela(colunas, linhas, legenda=None):
    return {"tipo": "tabela", "colunas": colunas, "linhas": linhas, **({"legenda": legenda} if legenda else {})}
def nota(texto, titulo=None):
    return {"tipo": "nota", "texto": texto, **({"titulo": titulo} if titulo else {})}
def ficha(titulo, *linhas):
    return {"tipo": "ficha", "titulo": titulo, "linhas": [list(x) for x in linhas]}
def fluxo(colunas, legenda=None):
    """colunas = [[nó, nó], [nó], ...]; nó = L(...) ou (L(...), True) para destacar"""
    cols = [[{"t": n[0], "destaque": True} if isinstance(n, tuple) else {"t": n} for n in c] for c in colunas]
    return {"tipo": "fluxo", "colunas": cols, **({"legenda": legenda} if legenda else {})}

# ---------- exercícios ----------
def _base(tipo, enunciado, explica, pistas, contexto=None, **extra):
    assert len(pistas) == 2, enunciado
    d = {"tipo": tipo, "enunciado": enunciado, "explica": explica, "pistas": pistas}
    if contexto: d["contexto"] = contexto if isinstance(contexto, list) else [contexto]
    d.update({k: v for k, v in extra.items() if v is not None})
    return d

_giro = [0]

def _girar(opcoes):
    """Põe a certa numa posição que gira (A, B, C, A...), mantendo a ordem das erradas.
    Sem isso, quem escreve tende a pôr a certa sempre no começo."""
    certa = next(o for o in opcoes if o[1])
    erradas = [o for o in opcoes if not o[1]]
    alvo = _giro[0] % len(opcoes)
    _giro[0] += 1
    return erradas[:alvo] + [certa] + erradas[alvo:]

def escolha(enunciado, opcoes, explica, pistas, contexto=None, apoio=None):
    """opcoes = [(texto, certa, porque)]: exatamente uma certa; o porquê aparece quando a pessoa escolhe aquela ficha."""
    assert sum(1 for o in opcoes if o[1]) == 1, enunciado
    opcoes = _girar(opcoes)
    return _base("escolha", enunciado, explica, pistas, contexto, apoio=apoio,
                 opcoes=[{"texto": t, "certa": c, "porque": p} for t, c, p in opcoes])

def multipla(enunciado, opcoes, explica, pistas, contexto=None, apoio=None):
    """opcoes = [(texto, certa)]"""
    assert any(c for _, c in opcoes) and not all(c for _, c in opcoes), enunciado
    return _base("multipla", enunciado, explica, pistas, contexto, apoio=apoio, opcoes=[{"texto": t, "certa": c} for t, c in opcoes])

def classificar(enunciado, categorias, itens, explica, pistas, contexto=None, apoio=None):
    """categorias = [(id, nome)]; itens = [(texto, id)]"""
    ids = {c[0] for c in categorias}
    assert all(i[1] in ids for i in itens), enunciado
    return _base("classificar", enunciado, explica, pistas, contexto, apoio=apoio,
                 categorias=[{"id": i, "nome": n} for i, n in categorias], itens=[{"texto": t, "cat": c} for t, c in itens])

def ordenar(enunciado, itens, explica, pistas, contexto=None, apoio=None):
    """itens já na ordem certa; o jogo embaralha"""
    return _base("ordenar", enunciado, explica, pistas, contexto, apoio=apoio, itens=itens)

def bancada(enunciado, sistema, meta, inicial, solucao, explica, pistas, apoio=None, revelar=False):
    """Bancada de testes: a pessoa escreve testes no formato do Jest e eles rodam contra o sistema (js/jogo/sistemas.js).
    meta: {'reproduz': True} (algum teste falha no código atual), {'mutantes': 'todos' | [ids]} (cada mutante morre),
          {'max': n} (no máximo n expect), {'min': n}, {'estavel': n} (n rodadas com relógio/sorte diferentes),
          {'exige': [nomes]} (precisa usar essas funções). Nenhum teste pode falhar no código certo, sempre.
    inicial: o texto que já vem na bancada (NÃO cumpre a meta); solucao: um texto que cumpre (o CI confere os dois)."""
    ok = {"reproduz", "mutantes", "max", "min", "estavel", "exige", "proibe", "aceitaveis"}
    assert set(meta) <= ok and meta, enunciado
    extra = {"revelar": True} if revelar else {}  # revelar: mostra o valor que o código certo devolveu (só em teste de caracterização)
    return _base("bancada", enunciado, explica, pistas, None, apoio=apoio, sistema=sistema, meta=meta, inicial=inicial, solucao=solucao, **extra)

def numero(enunciado, resposta, explica, pistas, contexto=None, unidade=None, tolerancia=0.05, rotulo=None, dica_erro=None, apoio=None):
    return _base("numero", enunciado, explica, pistas, contexto, apoio=apoio, resposta=resposta, unidade=unidade, tolerancia=tolerancia,
                 rotulo=rotulo, dicaErro=dica_erro)

def termo(t, d):
    return {"t": t, "d": d}

def missao(id, mundo, titulo, quem, abertura, ideia, termos, etapas, transf, regra, revisao, resumo=None, desafio=False, aparte=None):
    assert quem in ("gecko", "juno", "iris")
    assert all(r["tipo"] == "escolha" for r in revisao) and revisao, id
    d = {"id": id, "mundo": mundo, "titulo": titulo, "quem": quem, "abertura": abertura, "ideia": ideia, "termos": termos,
         "etapas": etapas, "transf": transf, "regra": regra, "revisao": revisao}
    if resumo: d["resumo"] = resumo
    if desafio: d["desafio"] = True
    if aparte:  # uma fala curta de outro personagem na abertura (quem é dono do caso e ainda não apareceu)
        assert aparte[0] in ("gecko", "juno", "iris") and aparte[0] != quem, id
        d["aparte"] = {"quem": aparte[0], "texto": aparte[1]}
    return d

# ---------- mundos e atos (a ordem e os atos vêm do GDD e de conteudo/site.json) ----------
ATOS = [
    {"nome": L("Reconhecer", "Recognise")},
    {"nome": L("Construir", "Build")},
    {"nome": L("Diagnosticar", "Diagnose")},
    {"nome": L("Defender", "Defend")},
]
MUNDOS = [
    (1, "Observe", "lupa", L("Qualidade, defeito, erro e falha", "Quality, defect, error and failure")),
    (2, "Specification", "lista", L("Critérios de aceitação e oráculos", "Acceptance criteria and oracles")),
    (3, "Boundaries", "regua", L("Classes de equivalência e valores-limite", "Equivalence classes and boundary values")),
    (4, "Unit", "peca", L("Testes unitários e isolamento", "Unit tests and isolation")),
    (5, "Doubles", "mascara", L("Mocks, stubs e fakes", "Mocks, stubs and fakes")),
    (6, "Integration", "encaixe", L("Contratos, integração e dados de teste", "Contracts, integration and test data")),
    (7, "Journey", "pegadas", L("Testes ponta a ponta e acessibilidade", "End-to-end tests and accessibility")),
    (8, "Design", "ciclo", L("TDD, BDD e refatoração", "TDD, BDD and refactoring")),
    (9, "Regression", "camadas", L("Cobertura, mutação e regressão", "Coverage, mutation and regression")),
    (10, "Performance", "velocimetro", L("Carga, latência e critérios de serviço", "Load, latency and service criteria")),
    (11, "Reliability", "raio", L("Testes instáveis, falhas intermitentes e triagem", "Flaky tests, intermittent failures and triage")),
    (12, "Release", "selo", L("Estratégia de qualidade e risco", "Quality strategy and risk")),
]
