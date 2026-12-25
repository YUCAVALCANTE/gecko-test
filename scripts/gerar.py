#!/usr/bin/env python3
"""Gera o index.html do site da ementa a partir de conteudo/site.json.

Todo texto vai para o HTML nas duas línguas (atributos data-pt e data-en), com o português
já escrito: o conteúdo existe antes do JavaScript (busca e leitura sem JS) e js/site.js só
troca o idioma. A arte fica em conteudo/arte/*.svg: cena (topo inteiro, com o mascote no cenário), mapa (o cenário
onde os mundos são desenhados), palco (chão dos personagens), demo e personagens. A composição de cada
jogo (lado do texto, forma das divisórias, trilha e posição dos mundos no mapa) fica em conteudo/cenario.json.

Uso: python3 scripts/gerar.py            (escreve ementa/index.html; o jogo ocupa a raiz)
     python3 scripts/gerar.py --conferir (falha se o ementa/index.html estiver desatualizado)
Padrão dos sites de ementa da Code Fauna (decisão 0019 no repositório code-fauna).
"""
import html, json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
S = json.loads((RAIZ / "conteudo" / "site.json").read_text(encoding="utf-8"))
ARTE = RAIZ / "conteudo" / "arte"
arte = lambda nome: (ARTE / f"{nome}.svg").read_text(encoding="utf-8").strip()
C = json.loads((RAIZ / "conteudo" / "cenario.json").read_text(encoding="utf-8"))
ICONES = json.loads((RAIZ / "conteudo" / "icones.json").read_text(encoding="utf-8"))
junto = lambda s: re.sub(r"R\$ (?=\d)", "R$\u00a0", str(s))  # o valor não se separa do R$ na quebra de linha
e = lambda s: html.escape(junto(s), quote=False)
a = lambda s: html.escape(junto(s), quote=True)
URL = f"https://yucavalcante.com/{S['slug']}/ementa/"
JOGO = f"/{S['slug']}/"


def T(txt, tag="span", cls="", attrs=""):
    """Texto bilíngue: txt = {"pt": ..., "en": ...}."""
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c}{attrs} data-pt="{a(txt["pt"])}" data-en="{a(txt["en"])}">{e(txt["pt"])}</{tag}>'


def L(pt, en):
    return {"pt": pt, "en": en}


def B(x):
    """Aceita texto único ou {"pt", "en"} e devolve sempre o par."""
    return x if isinstance(x, dict) else L(x, x)


def icone(nome):
    return f'<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">{ICONES[nome]}</svg>'


nome, base, suf = S["nome"], S["base"], S["sufixo"]
n_mundos, n_atos = len(S["mundos"]), len(S["atos"])
linha = S["linha"]


def divisor(cls=""):
    """Borda de cima de uma faixa, com a forma do cenário do jogo (ondas, colinas, circuito...)."""
    return f'<svg class="divisor {cls}" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="{C["divisor"]}"/></svg>'


# ---------- cena do topo no celular: recorte {x, y, w, h} (em unidades do desenho, 1440 x 860) em volta do mascote ----------
cel = C["hero"].get("celular")
cena_attr = (f' style="--cel-ar:{cel["w"]}/{cel["h"]};--cel-l:{144000 / cel["w"]:.2f}%;--cel-x:{-cel["x"] * 100 / cel["w"]:.2f}%;'
             f'--cel-y:{-cel["y"] * 100 / cel["h"]:.2f}%"') if cel else ""

# ---------- "Enquanto isso": jogo da coleção que já dá para jogar ----------
ENQ = S["enquanto"]
ENQ_URL = JOGO  # o jogo já está no ar: os botões levam a ele
ENQ_BTN = L(f"Jogar o {nome}", f"Play {nome}")

# ---------- topo ----------
nav = [("jornada", L("Jornada", "Journey")), ("missao", L("Missão", "Mission")),
       ("personagens", L("Personagens", "Characters")), ("projeto", L("Projeto", "Project"))]
nav_html = "".join(f'<a href="#{i}">{T(t)}</a>' for i, t in nav)

ATOS = C["mapa"].get("rotulo_atos", L("atos", "acts"))
# a mesma unidade do jogo: mundos e missões (o jogo está no ar, com 2 missões por mundo)
n_missoes = sum(len(m.get("missoes", [])) for m in J["mundos"]) if (J := json.loads((RAIZ / "conteudo" / "jogo.json").read_text(encoding="utf-8"))) else 0
stats = [(str(n_mundos), L("mundos", "worlds")), (str(n_missoes), L("missões", "missions")),
         ("PT/EN", L("bilíngue", "bilingual")), (L("Grátis", "Free"), L("sem custo", "no cost"))]
stats_html = "".join(f'<li>{T(v, "b") if isinstance(v, dict) else f"<b>{v}</b>"}{T(t)}</li>' for v, t in stats)

w = S["widget"]
widget_linhas = "".join(
    f'<li class="w-{x.get("nivel", "info")}">{T(B(x["t"]), "time")}{T(B(x["rotulo"]), "b")}{T(L(x["pt"], x["en"]))}</li>'
    for x in w["linhas"])
if w["tipo"] == "kpi":
    widget_corpo = '<ul class="w-kpis">' + "".join(
        f'<li style="--v:{k["valor"]}">{T(L(k["pt"], k["en"]), "span", "k-nome")}<span class="k-barra" aria-hidden="true"><i></i></span>{T(B(k["mostra"]), "b")}</li>'
        for k in w["kpis"]) + "</ul>" + f'<ol class="w-linhas">{widget_linhas}</ol>'
else:
    widget_corpo = f'<ol class="w-linhas">{widget_linhas}</ol>'
desce = C["hero"].get("painel_desce", 0)  # px a mais para baixo no computador, para não cobrir o mascote
widget_html = f'''<figure class="widget"{f' style="--painel-desce:{desce}px"' if desce else ""} aria-label="{a(w["titulo"]["pt"])}" data-aria-pt="{a(w["titulo"]["pt"])}" data-aria-en="{a(w["titulo"]["en"])}">
          <figcaption>{T(w["titulo"])}<span class="w-luzes" aria-hidden="true"><i></i><i></i><i></i></span></figcaption>
          {widget_corpo}
        </figure>''' if C["hero"].get("widget", True) else ""

# ---------- mapa da jornada: os mundos desenhados dentro do cenário ----------
M = C["mapa"]
MW, MH = M["w"], M["h"]
ROT = M.get("rotulo_ato", L("Ato", "Act"))
pct = lambda x, t: f"{x * 100 / t:.2f}%"
# opcional: "celular" traz um mapa desenhado para a tela estreita (senão os mundos viram uma lista vertical);
# "lugares" troca os ícones pelos desenhos conteudo/arte/lugar-NN.svg
MC = M.get("celular")
def pos_cel(p):
    return f';--cx:{pct(p[0], MC["w"])};--cy:{pct(p[1], MC["h"])}' if MC else ""
LUGARES = M.get("lugares", False)
atos_rot = "".join(
    f'<li class="ato-rot" style="--x:{pct(M["atos"][k - 1][0], MW)};--y:{pct(M["atos"][k - 1][1], MH)}{pos_cel(MC["atos"][k - 1]) if MC else ""}">'
    f'<b>{T(L(f"{ROT["pt"]} {k}", f"{ROT["en"]} {k}"))}</b>{T(at["nome"], "span", "ato-nome")}</li>'
    for k, at in enumerate(S["atos"], 1))
pulsos = "".join(f'<circle class="pulso" r="{M.get("raio_pulso", 5)}" style="offset-path:path(\'{M["trilha"]}\');animation-delay:{-k * 2.2:.1f}s"/>' for k in range(M.get("pulsos", 3)))
trilha_svg = (f'<svg class="trilha" viewBox="0 0 {MW} {MH}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
              f'<path class="t-base" d="{M["trilha"]}"/><path class="t-luz" d="{M["trilha"]}" pathLength="1"/>{pulsos}</svg>')


def nome_mundo(m):
    """Nome oficial em inglês; com "nome_pt", a página em português mostra a tradução."""
    if "nome_pt" in m:
        return T(L(m["nome_pt"], m["nome"]))
    return f'<span lang="en">{e(m["nome"])}</span>'


def ato_de(m):
    return S["atos"][m["ato"] - 1]["nome"]


primeiro_do_ato = {}
for m in S["mundos"]:
    primeiro_do_ato.setdefault(m["ato"], m["n"])

nos_html = "".join(
    f'''
          <li class="no-li" data-ato="{m["ato"]}" style="--x:{pct(M["pontos"][k][0], MW)};--y:{pct(M["pontos"][k][1], MH)};--i:{k}{pos_cel(MC["pontos"][k]) if MC else ""}">
            {(f'<p class="no-ato{" dir-cel" if MC and MC["pontos"][k][0] > MC["w"] / 2 else ""}" aria-hidden="true">{T(L(f"{ROT["pt"]} {m["ato"]} · {ato_de(m)["pt"]}", f"{ROT["en"]} {m["ato"]} · {ato_de(m)["en"]}"))}</p>') if primeiro_do_ato[m["ato"]] == m["n"] else ""}
            <button type="button" class="no" data-mundo="{m["n"]}" aria-controls="placa" aria-pressed="{"true" if k == 0 else "false"}">
              <span class="no-n" aria-hidden="true">{m["n"]:02d}</span>{arte(f"lugar-{m['n']:02d}") if LUGARES else icone(m["icone"])}
              <span class="no-nome"><span class="sr">{T(L(f"Mundo {m['n']:02d}: ", f"World {m['n']:02d}: "))}</span>{nome_mundo(m)}</span>
            </button>
          </li>''' for k, m in enumerate(S["mundos"]))

det_html = "".join(
    f'''
          <article class="m-det" id="mundo-{m["n"]:02d}" data-mundo="{m["n"]}" aria-labelledby="mt-{m["n"]}">
            <img class="m-icone" src="../img/mundo-{m["n"]:02d}.svg" alt="" width="64" height="64">
            <p class="m-ato">{T(L(f"{ROT["pt"]} {m["ato"]} · {ato_de(m)["pt"]}", f"{ROT["en"]} {m["ato"]} · {ato_de(m)["en"]}"))}</p>
            <h3 id="mt-{m["n"]}"><span class="m-num">{T(L(f"Mundo {m['n']:02d}", f"World {m['n']:02d}"))}</span> {nome_mundo(m)}</h3>
            {T(m["comp"], "p", "m-comp")}
            <div class="m-bloco"><b>{T(L("Missões", "Missions"))}</b><ol class="m-missoes">{"".join(f'<li>{T(J["missoes"][mid]["titulo"])}{T(L(" (desafio do ato)", " (act challenge)")) if J["missoes"][mid].get("desafio") else ""}</li>' for mid in J["mundos"][m["n"] - 1]["missoes"])}</ol></div>
            <p class="m-bloco"><b>{T(L("Você sai sabendo", "You leave able to"))}</b>{T(m["sabe"])}</p>
          </article>''' for m in S["mundos"])

GUIA = C.get("guia", S["personagens"][0]["arte"])
mapa_html = f'''
      <div class="mapa{" com-lugares" if LUGARES else ""}{" placa-embaixo" if M.get("placa") == "embaixo" else ""}{" mapa-celular" if MC else ""}" data-mapa>
        <div class="mapa-palco" style="--ar:{MW}/{MH}{f";--ar-cel:{MC['w']}/{MC['h']}" if MC else ""}">
          <div class="mapa-arte" aria-hidden="true">{arte("mapa")}</div>{f"""
          <div class="mapa-arte mapa-arte-cel" aria-hidden="true">{arte("mapa-celular")}</div>""" if MC else ""}
          {trilha_svg}
          <ul class="atos-rot" aria-hidden="true">{atos_rot}</ul>
          <ol class="nos" aria-label="Mundos" data-aria-pt="Mundos" data-aria-en="Worlds">{nos_html}
          </ol>
        </div>
        <div class="mapa-dossie">
          <span class="md-fio" aria-hidden="true"></span>
          <span class="md-aba" aria-hidden="true">{T(L("Dossiê", "Case file"))}</span>
          <p class="md-tx"><b>{T(L("Projeto final", "Final project"))}</b> {T(J["projeto"]["titulo"])}{T(L(": abre depois dos 12 mundos e vale o certificado.", ": opens after the 12 worlds and earns the certificate."))}</p>
        </div>
        <div class="placa" id="placa" aria-live="polite">
          {det_html}
          <div class="placa-nav">
            <button type="button" class="btn" data-passo="-1">{T(L("← Anterior", "← Previous"))}</button>
            <button type="button" class="btn primario" data-passo="1">{T(L("Próximo →", "Next →"))}</button>
          </div>
        </div>
      </div>'''

# ---------- ciclo de uma missão: passos sobre uma linha ondulada ----------
nc = len(S["ciclo"])
pts = [((k + .5) * 100 / nc, 30 if k % 2 == 0 else 70) for k in range(nc)]
onda = "M" + " ".join(f"{x:.1f} {y}" for x, y in pts)
ciclo_svg = f'<svg class="ciclo-linha" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="{onda}"/></svg>'
ciclo_html = "".join(
    f'<li class="revela"><span class="c-n">{k:02d}</span>{T(c["nome"], "b")}{T(c["desc"], "span")}</li>'
    for k, c in enumerate(S["ciclo"], 1))

md = S["missao_demo"]
PG = S.get("pergunta")
criterios = f'''<ol class="demo-linha">
            <li>{T(L("A situação", "The situation"), "h4")}{T(md["cena"], "p")}</li>
            <li>{T(L("O que você faz", "What you do"), "h4")}{T(md["acao"], "p")}</li>
            <li class="ok">{T(L("Como sabe que acertou", "How you know you got it"), "h4")}{T(md["criterio"], "p")}</li>
            <li>{T(L("E se mudar?", "What if it changes?"), "h4")}{T(md["transferencia"], "p")}</li>
          </ol>'''


def sem_quebra(x):
    """Nome de espécie com hífen não parte no meio (rolinha-roxa): um caractere invisível segura os dois lados.
    O papel fica numa linha e a espécie na outra."""
    return {i: v.replace("-", "\u2060-\u2060").replace(" · ", "\n", 1) for i, v in x.items()}


def dados_diz(x):
    return f'data-diz-pt="{a(x["pt"])}" data-diz-en="{a(x["en"])}"'


def sem_convite(x):
    """O balão já convida a tentar de novo; no cartão, que continua à vista depois do acerto, fica só o motivo."""
    return {i: re.sub(r"(?<=[.!?]) (Tente outr[ao][^.]*|Tente de novo|Olhe de novo|Try (again|another)[^.]*|Look again)\.$", "", v) for i, v in x.items()}


def pg_opcao(x):
    if not x["certa"]:
        x = {**x, "porque": sem_convite(x["porque"])}
    return f'''
              <li><button type="button" class="pg-op" data-certa="{1 if x["certa"] else 0}" {dados_diz(x["porque"])}>{T(x["texto"])}<span class="pg-marca" hidden>{T(L("Resposta certa", "Right answer"))}</span><span class="pg-porque" aria-hidden="true" hidden>{T(x["porque"])}</span></button></li>'''


def pg_guia():
    return f'''<div class="pg-guia" aria-hidden="true">{arte(GUIA)}</div>'''


def pg_final():
    return f'''<div class="pg-fim" data-fim hidden>
            {f'<div class="pg-amigo" aria-hidden="true">{arte(PG["amigo"])}</div>' if "amigo" in PG else ""}
            {f'<div class="pg-fim-arte" aria-hidden="true">{arte(PG["fim"]["arte"])}</div>' if "arte" in PG["fim"] else ""}
            {T(PG["fim"]["titulo"], "h4")}
            {T(PG["fim"]["texto"], "p")}
            <button type="button" class="btn contorno" data-denovo>{T(L("Jogar de novo", "Play again"))}</button>
          </div>'''


def pg_moldura(classe, miolo):
    """Título, convite e o quadro da pergunta; os critérios da missão ficam num bloco que abre."""
    return f'''
      <div class="pg {classe}" id="jogar" data-pergunta="{PG.get("tipo", "achar")}">
        <div class="pg-topo">
          <p class="demo-tag">{T(L("Experimente uma missão", "Try a mission"))}</p>
          {T(md["titulo"], "h3")}
          {T(PG["convite"], "p", "pg-convite")}
        </div>{miolo}
      </div>
      <details class="pg-mais"><summary>{T(L("Como essa missão funciona no jogo", "How this mission works in the game"))}</summary>
          {criterios}
      </details>'''


def pergunta_rodadas():
    """Várias situações seguidas: em cada uma, escolher a resposta. Cada rodada pode ter um desenho.
    O cartão mostra o motivo; o balão só reage (PG["certo"] e PG["errado"]) e entrega o motivo aos leitores de tela."""
    certo = PG.get("certo", L("É essa. Leia o porquê na resposta.", "That is the one. Read why on the answer."))
    acabou = PG.get("acabou", L("Missão cumprida!", "Mission done!"))
    errado = PG.get("errado", L("Ainda não. Leia o motivo na resposta e tente outra.", "Not yet. Read why on the answer and try another."))
    n = len(PG["rodadas"])
    rs = "".join(
        f'''
        <div class="pg-rodada" data-rodada="{k}"{"" if k == 1 else " hidden"}>
          <div class="pg-tela">
            <p class="pg-aviso">{T(PG["aviso"])}</p>
            {f'<div class="pg-arte" aria-hidden="true"><div class="pg-antes">{arte(x["arte"])}</div>{f'<div class="pg-depois">{arte(x["arte_fim"])}</div>' if "arte_fim" in x else ""}</div>' if "arte" in x else ""}
            {f'<div class="pg-situacao">{T(x["situacao"], "p", "pg-antes")}{T(x["situacao_fim"], "p", "pg-depois")}</div>' if "situacao_fim" in x else T(x["situacao"], "p", "pg-situacao")}
          </div>
          <div class="pg-escolha">
            <h4 tabindex="-1"><span class="pg-conta">{T(L(f"{PG['nome_rodada']['pt']} {k} de {n}", f"{PG['nome_rodada']['en']} {k} of {n}"))}</span> {T(x["pergunta"])}</h4>
            <ul class="pg-ops">{"".join(pg_opcao(o) for o in x["opcoes"])}
            </ul>
            <button type="button" class="btn primario" data-segue hidden>{T(L("Continuar", "Continue"))}</button>
          </div>
        </div>''' for k, x in enumerate(PG["rodadas"], 1))
    return pg_moldura("pg-rodadas", f'''
        <div class="pg-fala">{pg_guia()}<div class="pg-balao"><div role="status" data-certo-pt="{a(certo["pt"])}" data-certo-en="{a(certo["en"])}" data-errado-pt="{a(errado["pt"])}" data-errado-en="{a(errado["en"])}" data-acabou-pt="{a(acabou["pt"])}" data-acabou-en="{a(acabou["en"])}"><p data-fala>{T(PG["comeco"])}</p><p class="so-leitor" data-fala-motivo><span data-pt="" data-en=""></span></p></div></div></div>{rs}
        {pg_final()}
        <noscript><p>Para jogar aqui, ligue o JavaScript do navegador.</p></noscript>''')


def pergunta():
    """Missão curta para jogar na página: achar os sinais e depois decidir. Textos em conteudo/site.json."""
    def dados(x):
        return f'data-diz-pt="{a(x["pt"])}" data-diz-en="{a(x["en"])}"'
    partes = "".join(
        f'''
              <li><button type="button" class="pg-parte" data-sinal="{1 if x["sinal"] else 0}" aria-pressed="false" {dados(x["porque"])}>{T(x["texto"])}<span class="pg-marca" hidden>{T(PG.get("marca_sinal", L("Sinal de golpe", "Scam sign")) if x["sinal"] else PG.get("marca_normal", L("Isso é normal", "This is fine")))}</span><span class="pg-porque" aria-hidden="true" hidden>{T(x["porque"])}</span></button></li>'''
        for x in PG["partes"])
    opcoes = "".join(
        f'''
              <li><button type="button" class="pg-op" data-certa="{1 if x["certa"] else 0}" {dados(x["porque"])}>{T(x["texto"])}<span class="pg-marca" hidden>{T(PG.get("marca_certa", L("Resposta certa", "Right answer")))}</span></button></li>'''
        for x in PG["opcoes"])
    # opcional: documento ao lado, para conferir o que a mensagem diz
    fonte = ""
    if "fonte" in PG:
        fonte = f'''
          <div class="pg-fonte">{T(PG["fonte"]["titulo"], "h4")}<ul>{"".join(T(x, "li") for x in PG["fonte"]["linhas"])}</ul></div>'''
    total = sum(1 for x in PG["partes"] if x["sinal"])
    return f'''
      <div class="pg pg-achar" id="jogar" data-pergunta="achar" data-total="{total}">
        <div class="pg-topo">
          <p class="demo-tag">{T(L("Experimente uma missão", "Try a mission"))}</p>
          {T(md["titulo"], "h3")}
          {T(PG["convite"], "p", "pg-convite")}
        </div>
        <div class="pg-celular">
{fonte}
          <p class="pg-aviso">{T(PG["aviso"])}</p>
          <ul class="pg-partes" aria-label="{a(PG["rotulo"]["pt"])}" data-aria-pt="{a(PG["rotulo"]["pt"])}" data-aria-en="{a(PG["rotulo"]["en"])}">{partes}
          </ul>
        </div>
        <div class="pg-lado">
          <div class="pg-fala">
            <div class="pg-guia" aria-hidden="true">{arte(GUIA)}</div>
            <div class="pg-balao">
              <p class="pg-conta"><b data-conta>0</b> {T(L(f"de {total} {PG.get('nome_sinais', L('sinais', 'signs'))['pt']}", f"of {total} {PG.get('nome_sinais', L('sinais', 'signs'))['en']}"))}</p>
              <p data-fala role="status">{T(PG["comeco"])}</p>
            </div>
          </div>
          <div class="pg-decide" data-decide hidden>
            {T(PG["decisao"], "h4")}
            <ul class="pg-ops">{opcoes}
            </ul>
          </div>
          <div class="pg-fim" data-fim hidden>
            {f'<div class="pg-amigo" aria-hidden="true">{arte(PG["amigo"])}</div>' if "amigo" in PG else ""}
            {f'<div class="pg-fim-arte" aria-hidden="true">{arte(PG["fim"]["arte"])}</div>' if "arte" in PG["fim"] else ""}
            {T(PG["fim"]["titulo"], "h4")}
            {T(PG["fim"]["texto"], "p")}
            <button type="button" class="btn contorno" data-denovo>{T(L("Jogar de novo", "Play again"))}</button>
          </div>
          <noscript><p>Para jogar aqui, ligue o JavaScript do navegador.</p></noscript>
        </div>
      </div>
      <details class="pg-mais"><summary>{T(L("Como essa missão funciona no jogo", "How this mission works in the game"))}</summary>
          {criterios}
      </details>'''


missao_html = (pergunta_rodadas() if PG.get("tipo") == "rodadas" else pergunta()) if PG else f'''
      <div class="demo revela">
        <div class="demo-arte">{arte("demo")}</div>
        <div class="demo-txt">
          <p class="demo-tag">{T(L("Missão de exemplo", "Sample mission"))}</p>
          {T(md["titulo"], "h3")}
          {criterios}
        </div>
      </div>'''

pers_html = "".join(
    f'''<li class="revela" style="--c:{p["cor"]}">
          <div class="p-rosto">{arte(p["arte"])}</div>
          <h3>{e(p["nome"])}</h3>{T(sem_quebra(p["papel"]), "p", "p-papel")}{T(p["desc"], "p", "p-desc")}
        </li>''' for p in S["personagens"])


def rub_li(k, r):
    # com peso: barra em %; sem peso (GDDs por níveis): barra cresce por nível
    if "peso" in r:
        return f'<li class="revela" style="--peso:{r["peso"]}">{T(r["nome"], "b")}<span class="r-barra" aria-hidden="true"><i></i></span>{T(L(f"peso {r['peso']}%", f"weight {r['peso']}%"), "span", "r-peso")}{T(r["ev"], "span", "r-ev")}</li>'
    return f'<li class="revela" style="--peso:{k * 100 // len(S["rubrica"])}">{T(r["nome"], "b")}<span class="r-barra" aria-hidden="true"><i></i></span><span class="r-peso">{k}/{len(S["rubrica"])}</span>{T(r["ev"], "span", "r-ev")}</li>'


rub_html = "".join(rub_li(k, r) for k, r in enumerate(S["rubrica"], 1))
NOTA = S.get("rubrica_nota", L("Domínio do curso pede 80% ou mais nesta rubrica, com todos os critérios essenciais. XP não compensa erro crítico. No jogo, cada missão ganha uma marca: “Com o raciocínio pronto”, “Sem ajuda nas etapas” ou “Levou para um caso novo” (3 de 3, quando você usa o que aprendeu num caso novo, sem ajuda). Quem conclui recebe certificado de curso livre.", "Course mastery takes 80% or more on this rubric, with every essential criterion met. XP never makes up for a critical mistake. In the game, each mission earns a mark: “With the ready-made reasoning”, “No help on the steps” or “Took it to a new case” (3 of 3, when you use what you learned in a new case, without help). Finishing earns a free-course certificate."))

por_nome = {m["nome"]: m for m in S["mundos"]}
mvp_html = "".join(f"<li>{nome_mundo(por_nome[x])}</li>" for x in S["mvp"]["mundos"])
princ_html = "".join(f'<li class="revela"><span class="pr-n" aria-hidden="true">{k:02d}</span>{T(p["t"], "b")}{T(p["d"], "span")}</li>' for k, p in enumerate(S["principios"], 1))

course = {
    "@context": "https://schema.org", "@type": "Course", "name": S["seo"]["titulo"]["pt"],
    "description": S["seo"]["desc"]["pt"], "url": URL, "inLanguage": ["pt-BR", "en"], "isAccessibleForFree": True,
    "educationalLevel": S["nivel"], "teaches": S["seo"]["ensina"], "image": URL + "../img/capa.png",
    "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"},
    "author": {"@type": "Person", "name": "Yury Cavalcante", "url": "https://yucavalcante.com/"},
    "offers": {"@type": "Offer", "price": 0, "priceCurrency": "BRL", "category": "Free"},
    "syllabusSections": [{"@type": "Syllabus", "name": f"Mundo {m['n']:02d}: {m.get('nome_pt', m['nome'])}", "description": m["comp"]["pt"]} for m in S["mundos"]],
}

pagina = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Gerado por scripts/gerar.py a partir de conteudo/. Não edite à mão. -->
<title>{e(S["seo"]["titulo"]["pt"])}</title>
<meta name="description" content="{a(S["seo"]["desc"]["pt"])}">
<meta name="theme-color" content="{S["cores"]["fundo"]}">
<meta name="color-scheme" content="{S.get("esquema", "dark")}">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="pt-BR" href="{URL}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Code Fauna">
<meta property="og:title" content="{a(S["seo"]["titulo"]["pt"])}">
<meta property="og:description" content="{a(S["seo"]["desc"]["pt"])}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}../img/capa.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="pt_BR">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="../manifest.webmanifest">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.goatcounter.com; font-src 'self'; connect-src 'self' https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'">
<link rel="stylesheet" href="../css/estilo.css?v={S["versao_css"]}">
<link rel="stylesheet" href="../css/tema.css?v={S["versao_css"]}">
<script type="application/ld+json">
{json.dumps(course, ensure_ascii=False, indent=1)}
</script>
</head>
<body data-titulo-pt="{a(S["seo"]["titulo"]["pt"])}" data-titulo-en="{a(S["seo"]["titulo"]["en"])}" class="lado-{C["hero"].get("lado", "esquerda")}">
<a class="skip" href="#principal">{T(L("Pular para o conteúdo", "Skip to content"))}</a>

<header class="topo">
  <div class="topo-in">
    <a class="voltar-cf" href="/code-fauna/" aria-label="Voltar para a Code Fauna" data-aria-pt="Voltar para a Code Fauna" data-aria-en="Back to Code Fauna"><span aria-hidden="true">‹</span><span class="voltar-tx" aria-hidden="true"> Code Fauna</span></a>
    <a class="marca" href="#inicio"><img src="../img/favicon.svg" alt="" width="32" height="32"><span>{e(base)}<b>{e(suf)}</b></span></a>
    <nav aria-label="Seções" data-aria-pt="Seções" data-aria-en="Sections">{nav_html}</nav>
    <div class="ajustes">
      <div class="lang" role="group" aria-label="Idioma / Language"><button type="button" data-set-lang="pt" aria-pressed="true"><span class="l-c">PT</span><span class="l-l">Português</span></button><button type="button" data-set-lang="en" aria-pressed="false" lang="en"><span class="l-c">EN</span><span class="l-l">English</span></button></div>
      <button type="button" class="ajuste ajuste-rot" data-ajuste="movimento" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>{T(L("Pausar animação", "Pause animation"), "span", "ajuste-tx")}</button>
      <a class="btn-topo" href="{ENQ_URL}">{T(L("Jogar", "Play"))}</a>
    </div>
  </div>
</header>

<main id="principal">
  <section class="cena" id="inicio" aria-labelledby="titulo">
    <div class="cena-arte{" com-recorte" if cel else ""}"{cena_attr}>{arte("cena")}</div>
    <div class="wrap cena-in">
      <div class="hero-txt">
        <p class="kicker"><a href="/code-fauna/">Code Fauna</a> / {T(S["hero"]["kicker"])}</p>
        <h1 id="titulo" style="--letras:{len(base + suf)}">{e(base)}<span>{e(suf)}</span></h1>
        {T(S["slogan_par"], "p", "slogan") if "slogan_par" in S else f'<p class="slogan" lang="en">{e(S["slogan"])}</p>'}
        {T(S["hero"]["lead"], "p", "lead")}
        <div class="hero-acoes">
          <a class="btn primario" href="{ENQ_URL}">{T(ENQ_BTN)}</a>
          <a class="btn contorno" href="#jornada">{T(S["hero"].get("botao", L("Ver os 12 mundos", "See the 12 worlds")))}</a>
        </div>
        <ul class="stats">{stats_html}</ul>
      </div>
      {widget_html}
    </div>
  </section>

  <section id="sobre" class="faixa f1">
    {divisor()}
    <div class="wrap sobre">
      <div class="revela">{T(L("Sobre o curso", "About the course"), "p", "rotulo")}{T(S["sobre"]["texto"], "p", "sobre-txt")}</div>
      <dl class="revela">
        <div>{T(L("Para quem é", "Who it is for"), "dt")}{T(S["sobre"]["publico"], "dd")}</div>
        <div>{T(L("Lugar na coleção", "Place in the collection"), "dt")}<dd>{T(S["sobre"]["lugar"])} {T(L("Ver os outros jogos da Code Fauna", "See the other Code Fauna games"), "a", attrs=' href="/code-fauna/"')}</dd></div>
        <div>{T(L("Número na coleção", "Number in the collection"), "dt")}<dd>{T(L(f"Nº {S['num']:02d} dos jogos principais da Code Fauna", f"No. {S['num']:02d} of Code Fauna's main games"))}</dd></div>
      </dl>
    </div>
  </section>

  <section id="jornada" class="faixa f0">
    {divisor()}
    <div class="wrap">
      <h2><small>{T(L("A jornada · ementa", "The journey · syllabus"))}</small>{T(S["jornada"]["titulo"])}</h2>
      {T(S["jornada"]["texto"], "p", "intro")}
      {T(L(f"São {n_mundos} mundos em {n_atos} {ATOS["pt"]}. {S["jornada"].get("toque", L("Toque num mundo do mapa", "Tap a world on the map"))["pt"]} para ver a missão e o que você sai sabendo.", f"{n_mundos} worlds in {n_atos} {ATOS["en"]}. {S["jornada"].get("toque", L("Toque num mundo do mapa", "Tap a world on the map"))["en"]} to see its mission and what you leave able to do."), "p", "intro dica")}
{mapa_html}
    </div>
  </section>

  <section id="missao" class="faixa f2">
    {divisor()}
    <div class="wrap">
      <h2><small>{T(L("Ciclo de jogo", "Game loop"))}</small>{T(L("Como funciona uma missão", "How a mission works"))}</h2>
      <div class="ciclo-wrap">{ciclo_svg}<ol class="ciclo" style="--passos:{nc}">{ciclo_html}</ol></div>
      {T(L("Esse é o caminho do raciocínio, não um número fixo de telas: no jogo, cada passo pode ser uma pergunta ou a bancada, onde você escreve testes que rodam de verdade. Por isso uma missão tem de 4 a 7 passos, e a barra de cima mostra quantos são.", "This is the path of the reasoning, not a fixed number of screens: in the game each step can be a question or the bench, where you write tests that really run. That's why a mission has 4 to 7 steps, and the top bar shows how many."), "p", "ciclo-nota")}
{missao_html}
    </div>
  </section>

  <section id="personagens" class="faixa f0">
    {divisor()}
    <div class="wrap">
      <h2><small>{T(L("Personagens", "Characters"))}</small>{T(S["personagens_titulo"])}</h2>
      <div class="palco">
        <div class="palco-arte" aria-hidden="true">{arte("palco")}</div>
        <ul class="pers">{"".join(pers_html)}</ul>
      </div>
    </div>
  </section>

  <section id="projeto" class="faixa f1">
    {divisor()}
    <div class="wrap final">
      <div class="revela">
        <h2><small>{T(L("Projeto final", "Final project"))}</small>{T(S["projeto"]["titulo"])}</h2>
        {T(S["projeto"]["texto"], "p")}
        <ul class="rubrica">{rub_html}</ul>
        {T(NOTA, "p", "nota")}
      </div>
      <div class="revela mvp">
        <h2><small>{T(L("No jogo", "In the game"))}</small>{T(L("O que vem no caminho", "What's along the way"))}</h2>
        {T(S["mvp"]["texto"], "p")}
        <ul class="chips">{mvp_html}</ul>
      </div>
    </div>
  </section>

  <section id="principios" class="faixa f0">
    {divisor()}
    <div class="wrap">
      <h2><small>{T(L("Princípios", "Principles"))}</small>{T(S["principios_titulo"])}</h2>
      <ul class="princ">{princ_html}</ul>
      <div class="enquanto">
        <div>{T(L("Quer começar hoje?", "Want to start today?"), "h3")}{T(L("De graça e sem instalar nada: o jogo roda no navegador e guarda o seu progresso.", "Free and with nothing to install: the game runs in the browser and keeps your progress."), "p")}</div>
        <a class="btn primario" href="{ENQ_URL}">{T(ENQ_BTN)}</a>
      </div>
    </div>
  </section>
</main>

<footer class="rodape">
  {divisor()}
  <div class="wrap rodape-in">
    <div class="rodape-guia" aria-hidden="true">{arte(GUIA)}</div>
    <div>
    <p><a class="marca" href="#inicio"><img src="../img/favicon.svg" alt="" width="28" height="28"><span>{e(base)}<b>{e(suf)}</b></span></a></p>
    {T(L(f"{nome} faz parte da Code Fauna, uma coleção gratuita e de código aberto de jogos para aprender tecnologia.", f"{nome} is part of Code Fauna, a free and open source collection of games to learn technology."), "p")}
    <p class="links"><a href="/code-fauna/">{T(L("Todos os jogos da Code Fauna", "All Code Fauna games"))}</a><a href="#inicio">{T(L("Ementa", "Syllabus"))}</a><a href="https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/{S["slug"]}.md">{T(L("Documento de design (GDD)", "Design document (GDD)"))}</a><a href="https://github.com/YUCAVALCANTE/{S["slug"]}">{T(L("Código no GitHub", "Code on GitHub"))}</a><a href="/code-fauna/privacidade/">{T(L("Privacidade", "Privacy"))}</a><a href="/code-fauna/termos/">{T(L("Termos de uso", "Terms of use"))}</a></p>
    {T(L("Código sob AGPL-3.0, conteúdo e arte sob CC BY-NC-SA 4.0.", "Code under AGPL-3.0, content and art under CC BY-NC-SA 4.0."), "p", "licenca")}
    </div>
  </div>
</footer>
<script src="../js/site.js?v={S["versao_css"]}"></script>
</body>
</html>
'''

# A CSP (style-src 'self') não aceita atributo style: cada estilo de elemento (só variáveis CSS de posição e cor)
# vira uma regra numa folha própria, ementa/elementos.css, e o elemento ganha data-e="N".
regras = []
def _tira_style(m):
    regras.append(m.group(1))
    return f' data-e="{len(regras)}"'
pagina = re.sub(r' style="([^"]*)"', _tira_style, pagina)
css_elementos = "/* Gerado por scripts/gerar.py: estilos de cada elemento da ementa (a CSP não aceita atributo style). */\n" + "".join(
    f'[data-e="{i}"] {{ {html.unescape(r)} }}\n' for i, r in enumerate(regras, 1))
pagina = pagina.replace('<link rel="stylesheet" href="../css/tema.css', f'<link rel="stylesheet" href="elementos.css?v={S["versao_css"]}">\n<link rel="stylesheet" href="../css/tema.css', 1)

arq = RAIZ / "ementa" / "index.html"
arq_css = RAIZ / "ementa" / "elementos.css"
arq.parent.mkdir(exist_ok=True)
if "--conferir" in sys.argv:
    if not arq.exists() or arq.read_text(encoding="utf-8") != pagina or not arq_css.exists() or arq_css.read_text(encoding="utf-8") != css_elementos:
        sys.exit("ementa/index.html desatualizado: rode python3 scripts/gerar.py")
    print("ementa/index.html em dia com conteudo/.")
else:
    arq.write_text(pagina, encoding="utf-8")
    arq_css.write_text(css_elementos, encoding="utf-8")
    print(f"ementa/index.html gerado: {n_mundos} mundos, {n_atos} atos.")
