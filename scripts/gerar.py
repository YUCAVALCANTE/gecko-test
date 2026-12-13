#!/usr/bin/env python3
"""Gera o index.html do site da ementa a partir de conteudo/site.json.

Todo texto vai para o HTML nas duas línguas (atributos data-pt e data-en), com o português
já escrito: o conteúdo existe antes do JavaScript (busca e leitura sem JS) e js/site.js só
troca o idioma. A arte (mascote, fundo, ícones) fica em conteudo/arte/*.svg.

Uso: python3 scripts/gerar.py            (escreve index.html)
     python3 scripts/gerar.py --conferir (falha se o index.html estiver desatualizado)
Padrão dos sites de ementa da Code Fauna (decisão 0019 no repositório code-fauna).
"""
import html, json, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
S = json.loads((RAIZ / "conteudo" / "site.json").read_text(encoding="utf-8"))
ARTE = RAIZ / "conteudo" / "arte"
arte = lambda nome: (ARTE / f"{nome}.svg").read_text(encoding="utf-8").strip()
ICONES = json.loads((RAIZ / "conteudo" / "icones.json").read_text(encoding="utf-8"))
e = lambda s: html.escape(str(s), quote=False)
a = lambda s: html.escape(str(s), quote=True)
URL = f"https://yucavalcante.com/{S['slug']}/"


def T(txt, tag="span", cls="", attrs=""):
    """Texto bilíngue: txt = {"pt": ..., "en": ...}."""
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c}{attrs} data-pt="{a(txt["pt"])}" data-en="{a(txt["en"])}">{e(txt["pt"])}</{tag}>'


def L(pt, en):
    return {"pt": pt, "en": en}


def icone(nome):
    return f'<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">{ICONES[nome]}</svg>'


nome, base, suf = S["nome"], S["base"], S["sufixo"]
n_mundos, n_atos = len(S["mundos"]), len(S["atos"])
linha = S["linha"]

# ---------- seções ----------
nav = [("jornada", L("Jornada", "Journey")), ("ementa", L("Ementa", "Syllabus")),
       ("missao", L("Missão", "Mission")), ("personagens", L("Personagens", "Characters")),
       ("projeto", L("Projeto", "Project"))]
nav_html = "".join(f'<a href="#{i}">{T(t)}</a>' for i, t in nav)

stats = [(str(n_mundos), L("mundos", "worlds")), (str(n_atos), L("atos", "acts")),
         ("PT/EN", L("bilíngue", "bilingual")), ("0", L("custo", "cost"))]
stats_html = "".join(f'<li><b>{v}</b>{T(t)}</li>' for v, t in stats)

w = S["widget"]
widget_linhas = "".join(
    f'<li class="w-{x.get("nivel", "info")}"><time>{e(x["t"])}</time><b>{e(x["rotulo"])}</b>{T(L(x["pt"], x["en"]))}</li>'
    for x in w["linhas"])
if w["tipo"] == "kpi":
    widget_corpo = '<ul class="w-kpis">' + "".join(
        f'<li style="--v:{k["valor"]}">{T(L(k["pt"], k["en"]), "span", "k-nome")}<span class="k-barra" aria-hidden="true"><i></i></span><b>{e(k["mostra"])}</b></li>'
        for k in w["kpis"]) + "</ul>" + f'<ol class="w-linhas">{widget_linhas}</ol>'
else:
    widget_corpo = f'<ol class="w-linhas">{widget_linhas}</ol>'

atos_html = "".join(
    f'<li class="revela"><span class="num">{k:02d}</span>{T(at["nome"], "h3")}{T(at["desc"], "p")}'
    f'<span class="a-mundos">{", ".join(e(m["nome"]) for m in S["mundos"] if m["ato"] == k)}</span></li>'
    for k, at in enumerate(S["atos"], 1))

filtros = f'<button type="button" data-filtro="todos" aria-pressed="true">{T(L("Todos", "All"))}</button>' + "".join(
    f'<button type="button" data-filtro="{k}" aria-pressed="false">{T(L(f"Ato {k} · {at["nome"]["pt"]}", f"Act {k} · {at["nome"]["en"]}"))}</button>'
    for k, at in enumerate(S["atos"], 1))

mundos_html = "".join(
    f'''
        <li class="mundo" data-ato="{m["ato"]}" style="--i:{k}">
          <details>
            <summary>
              <span class="m-num" aria-hidden="true">{m["n"]:02d}</span>{icone(m["icone"])}
              <span class="m-txt"><span class="sr">{T(L(f"Mundo {m['n']}: ", f"World {m['n']}: "))}</span><h3 class="m-nome" lang="en">{e(m["nome"])}</h3>{T(m["comp"], "span", "m-comp")}</span>
              {T(L(f"Ato {m['ato']}", f"Act {m['ato']}"), "span", "m-ato")}
              <span class="m-abrir" aria-hidden="true"></span>
            </summary>
            <div class="m-corpo">
              <p><b>{T(L("Missão prática", "Hands-on mission"))}</b>{T(m["missao"])}</p>
              <p><b>{T(L("Você sai sabendo", "You leave able to"))}</b>{T(m["sabe"])}</p>
            </div>
          </details>
        </li>''' for k, m in enumerate(S["mundos"]))

ciclo_html = "".join(
    f'<li class="revela"><span class="c-n">{k:02d}</span>{T(c["nome"], "b")}{T(c["desc"], "span")}</li>'
    for k, c in enumerate(S["ciclo"], 1))

md = S["missao_demo"]
missao_html = f'''
      <div class="demo revela">
        <div class="demo-cab"><span class="demo-tag">{T(L("Missão de exemplo", "Sample mission"))}</span>{T(md["titulo"], "h3")}</div>
        <div class="demo-grade">
          <div class="demo-passo">{T(L("A situação", "The situation"), "h4")}{T(md["cena"], "p")}</div>
          <div class="demo-passo">{T(L("O que você faz", "What you do"), "h4")}{T(md["acao"], "p")}</div>
          <div class="demo-passo ok">{T(L("Como sabe que acertou", "How you know you got it"), "h4")}{T(md["criterio"], "p")}</div>
          <div class="demo-passo">{T(L("E se mudar?", "What if it changes?"), "h4")}{T(md["transferencia"], "p")}</div>
        </div>
        {arte("demo")}
      </div>'''

pers_html = "".join(
    f'''<li class="revela" style="--c:{p["cor"]}">
          <div class="p-rosto">{arte(p["arte"])}</div>
          <h3>{e(p["nome"])}</h3>{T(p["papel"], "p", "p-papel")}{T(p["desc"], "p")}
        </li>''' for p in S["personagens"])

def rub_li(k, r):
    # com peso: barra em %; sem peso (GDDs por níveis): barra cresce por nível
    if "peso" in r:
        return f'<li class="revela" style="--peso:{r["peso"]}">{T(r["nome"], "b")}<span class="r-barra" aria-hidden="true"><i></i></span><span class="r-peso">{r["peso"]}%</span>{T(r["ev"], "span", "r-ev")}</li>'
    return f'<li class="revela" style="--peso:{k * 100 // len(S["rubrica"])}">{T(r["nome"], "b")}<span class="r-barra" aria-hidden="true"><i></i></span><span class="r-peso">{k}/{len(S["rubrica"])}</span>{T(r["ev"], "span", "r-ev")}</li>'


rub_html = "".join(rub_li(k, r) for k, r in enumerate(S["rubrica"], 1))
NOTA = S.get("rubrica_nota", L("Domínio pede 80% ou mais na rubrica, com todos os critérios essenciais. XP não compensa erro crítico. Quem conclui recebe certificado de curso livre.", "Mastery takes 80% or more on the rubric, with every essential criterion met. XP never makes up for a critical mistake. Finishing earns a free-course certificate."))

mvp_html = "".join(f'<li lang="en">{e(x)}</li>' for x in S["mvp"]["mundos"])
princ_html = "".join(f'<li class="revela">{T(p["t"], "b")}{T(p["d"], "span")}</li>' for p in S["principios"])

course = {
    "@context": "https://schema.org", "@type": "Course", "name": S["seo"]["titulo"]["pt"],
    "description": S["seo"]["desc"]["pt"], "url": URL, "inLanguage": ["pt-BR", "en"], "isAccessibleForFree": True,
    "educationalLevel": "Iniciante", "teaches": S["seo"]["ensina"], "image": URL + "img/capa.png",
    "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"},
    "author": {"@type": "Person", "name": "Yury Cavalcante", "url": "https://yucavalcante.com/"},
    "offers": {"@type": "Offer", "price": 0, "priceCurrency": "BRL", "category": "Free"},
    "syllabusSections": [{"@type": "Syllabus", "name": f"Mundo {m['n']}: {m['nome']}", "description": m["comp"]["pt"]} for m in S["mundos"]],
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
<link rel="alternate" hreflang="en" href="{URL}?lang=en">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Code Fauna">
<meta property="og:title" content="{a(S["seo"]["titulo"]["pt"])}">
<meta property="og:description" content="{a(S["seo"]["desc"]["pt"])}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}img/capa.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="pt_BR">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?{S["fontes"]["google"]}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/estilo.css?v={S["versao_css"]}">
<link rel="stylesheet" href="css/tema.css?v={S["versao_css"]}">
<script type="application/ld+json">
{json.dumps(course, ensure_ascii=False, indent=1)}
</script>
</head>
<body data-titulo-pt="{a(S["seo"]["titulo"]["pt"])}" data-titulo-en="{a(S["seo"]["titulo"]["en"])}">
<a class="skip" href="#principal">{T(L("Pular para o conteúdo", "Skip to content"))}</a>
<div class="fundo" aria-hidden="true">{arte("fundo")}</div>

<header class="topo">
  <div class="topo-in">
    <a class="voltar-cf" href="/code-fauna/" aria-label="Voltar para a Code Fauna" data-aria-pt="Voltar para a Code Fauna" data-aria-en="Back to Code Fauna"><span aria-hidden="true">&lt;</span><span class="voltar-tx" aria-hidden="true"> Code Fauna</span></a>
    <a class="marca" href="#inicio"><img src="img/favicon.svg" alt="" width="32" height="32"><span>{e(base)}<b>{e(suf)}</b></span></a>
    <nav aria-label="Seções" data-aria-pt="Seções" data-aria-en="Sections">{nav_html}</nav>
    <div class="ajustes">
      <button type="button" class="ajuste" data-ajuste="movimento" aria-pressed="false" aria-label="Pausar animações" data-aria-pt="Pausar animações" data-aria-en="Pause animations"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
      <div class="lang" role="group" aria-label="Idioma / Language"><button type="button" data-set-lang="pt" aria-pressed="true">PT</button><button type="button" data-set-lang="en" aria-pressed="false">EN</button></div>
    </div>
  </div>
</header>

<main id="principal">
  <section class="hero" id="inicio" aria-labelledby="titulo">
    <div class="wrap hero-in">
      <div class="hero-txt">
        <p class="kicker"><a href="/code-fauna/">Code Fauna</a> / {T(S["hero"]["kicker"])}</p>
        <h1 id="titulo">{e(base)}<span>{e(suf)}</span></h1>
        <p class="slogan" lang="en">{e(S["slogan"])}</p>
        {T(S["hero"]["lead"], "p", "lead")}
        <div class="hero-acoes">
          <a class="btn primario" href="#ementa">{T(L("Ver a ementa", "See the syllabus"))}</a>
          <span class="status"><i aria-hidden="true"></i>{T(L("Em desenho · jogo ainda não disponível", "In design · game not available yet"))}</span>
        </div>
        <ul class="stats">{stats_html}</ul>
      </div>
      <div class="hero-arte">
        <div class="mascote">{arte("mascote")}</div>
        <figure class="widget" aria-label="{a(w["titulo"]["pt"])}" data-aria-pt="{a(w["titulo"]["pt"])}" data-aria-en="{a(w["titulo"]["en"])}">
          <figcaption>{T(w["titulo"])}<span class="w-luzes" aria-hidden="true"><i></i><i></i><i></i></span></figcaption>
          {widget_corpo}
        </figure>
      </div>
    </div>
  </section>

  <section id="sobre" class="bloco faixa">
    <div class="wrap sobre">
      <div class="revela">{T(L("Sobre o curso", "About the course"), "p", "rotulo")}{T(S["sobre"]["texto"], "p", "sobre-txt")}</div>
      <dl class="revela">
        <div>{T(L("Para quem é", "Who it is for"), "dt")}{T(S["sobre"]["publico"], "dd")}</div>
        <div>{T(L("Lugar na coleção", "Place in the collection"), "dt")}{T(S["sobre"]["lugar"], "dd")}</div>
        <div>{T(L("Número no portfólio", "Portfolio number"), "dt")}<dd>Nº {S["num"]:02d} · {e(linha)}</dd></div>
      </dl>
    </div>
  </section>

  <section id="jornada" class="bloco">
    <div class="wrap">
      <h2><small>{T(L("A jornada", "The journey"))}</small>{T(S["jornada"]["titulo"])}</h2>
      {T(S["jornada"]["texto"], "p", "intro")}
      <ol class="atos">{atos_html}</ol>
    </div>
  </section>

  <section id="ementa" class="bloco">
    <div class="wrap">
      <h2><small>{T(L("Ementa", "Syllabus"))}</small>{T(L(f"{n_mundos} mundos, do primeiro passo à entrega", f"{n_mundos} worlds, from first step to delivery"))}</h2>
      {T(L("Cada mundo tem introdução, prática guiada, um desafio independente e uma situação nova para aplicar o que aprendeu. A ordem é sugerida: um diagnóstico no começo pode indicar por onde entrar. Abra um mundo para ver a missão.", "Each world has an introduction, guided practice, an independent challenge and a new situation to apply what you learned. The order is a suggestion: a diagnostic at the start can point you to where to begin. Open a world to see its mission."), "p", "intro")}
      <div class="filtros" role="group" aria-label="Filtrar por ato" data-aria-pt="Filtrar por ato" data-aria-en="Filter by act">{filtros}</div>
      <ol class="mundos" id="lista-mundos">{mundos_html}
      </ol>
    </div>
  </section>

  <section id="missao" class="bloco">
    <div class="wrap">
      <h2><small>{T(L("Ciclo de jogo", "Game loop"))}</small>{T(L("Como funciona uma missão", "How a mission works"))}</h2>
      <ol class="ciclo" style="--passos:{len(S["ciclo"])}">{ciclo_html}</ol>
{missao_html}
    </div>
  </section>

  <section id="personagens" class="bloco">
    <div class="wrap">
      <h2><small>{T(L("Personagens", "Characters"))}</small>{T(S["personagens_titulo"])}</h2>
      <ul class="pers">{"".join(pers_html)}</ul>
    </div>
  </section>

  <section id="projeto" class="bloco">
    <div class="wrap final">
      <div class="revela">
        <h2><small>{T(L("Projeto final", "Final project"))}</small>{T(S["projeto"]["titulo"])}</h2>
        {T(S["projeto"]["texto"], "p")}
        <ul class="rubrica">{rub_html}</ul>
        {T(NOTA, "p", "nota")}
      </div>
      <div class="revela mvp">
        <h2><small>{T(L("Primeira versão", "First version"))}</small>{T(L("Por onde o jogo começa", "Where the game starts"))}</h2>
        {T(S["mvp"]["texto"], "p")}
        <ul class="chips">{mvp_html}</ul>
      </div>
    </div>
  </section>

  <section id="principios" class="bloco">
    <div class="wrap">
      <h2><small>{T(L("Princípios", "Principles"))}</small>{T(S["principios_titulo"])}</h2>
      <ul class="princ">{princ_html}</ul>
    </div>
  </section>
</main>

<footer class="rodape">
  <div class="wrap rodape-in">
    <p><a class="marca" href="#inicio"><img src="img/favicon.svg" alt="" width="28" height="28"><span>{e(base)}<b>{e(suf)}</b></span></a></p>
    {T(L(f"{nome} faz parte da Code Fauna, uma coleção gratuita e open source de jogos para aprender tecnologia. O jogo ainda está em desenho: esta ementa vem do documento de design e pode mudar.", f"{nome} is part of Code Fauna, a free and open source collection of games to learn technology. The game is still being designed: this syllabus comes from the design document and may change."), "p")}
    <p class="links"><a href="/code-fauna/">{T(L("Todos os jogos da Code Fauna", "All Code Fauna games"))}</a><a href="https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/{S["slug"]}.md">{T(L("Documento de design (GDD)", "Design document (GDD)"))}</a><a href="/code-fauna/privacidade/">{T(L("Privacidade", "Privacy"))}</a><a href="/code-fauna/termos/">{T(L("Termos de uso", "Terms of use"))}</a></p>
    {T(L("Código sob AGPL-3.0, conteúdo e arte sob CC BY-NC-SA 4.0.", "Code under AGPL-3.0, content and art under CC BY-NC-SA 4.0."), "p", "licenca")}
  </div>
</footer>
<script src="js/site.js?v={S["versao_css"]}"></script>
</body>
</html>
'''

arq = RAIZ / "index.html"
if "--conferir" in sys.argv:
    if not arq.exists() or arq.read_text(encoding="utf-8") != pagina:
        sys.exit("index.html desatualizado: rode python3 scripts/gerar.py")
    print("index.html em dia com conteudo/.")
else:
    arq.write_text(pagina, encoding="utf-8")
    print(f"index.html gerado: {n_mundos} mundos, {n_atos} atos.")
