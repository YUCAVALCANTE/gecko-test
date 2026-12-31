"""Gera o index.html do jogo: a casca que o JavaScript preenche, com texto estático para busca (a lista dos 12 mundos
e das 24 missões), JSON-LD de curso e CSP sem script inline. Uso: python3 ferramentas/gerar_pagina.py [--conferir]"""
import html, json, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
C = json.loads((RAIZ / "conteudo" / "jogo.json").read_text(encoding="utf-8"))
e = lambda s: html.escape(str(s), quote=False)
URL = "https://yucavalcante.com/gecko-test/"
DESC = ("Jogue o Gecko.test: aprenda testes de software do zero, de graça, escrevendo testes que rodam de verdade no navegador: "
        "reproduzir defeitos, valores-limite, testes de unidade, mocks e stubs, contratos, integração, TDD, BDD, mutação, desempenho, testes instáveis e estratégia baseada em risco. Sem instalar nada e com a primeira missão sem conta.")
ld = {"@context": "https://schema.org", "@type": "Course", "name": "Gecko.test · Curso de testes de software grátis",
      "description": "Testes e qualidade de software do zero, jogando: observar e relatar defeitos, especificação verificável, valores-limite e classes de equivalência, testes de unidade, dublês (stub, mock, spy, fake), contratos e integração, jornadas e acessibilidade, TDD e BDD, regressão e teste de mutação, desempenho e SLO, testes instáveis e estratégia de liberação baseada em risco. Gratuito, em português e inglês.",
      "inLanguage": ["pt-BR", "en"], "isAccessibleForFree": True, "url": URL, "image": URL + "img/og.jpg",
      "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"},
      "hasCourseInstance": {"@type": "CourseInstance", "courseMode": "online", "courseWorkload": "PT9H"},
      "offers": {"@type": "Offer", "price": "0", "priceCurrency": "BRL", "category": "Free"},
      "syllabusSections": [{"@type": "Syllabus", "name": f"Mundo {m['numero']} · {m['nome']}", "description": m["tema"]["pt"]} for m in C["mundos"]]}
lista = "\n".join(
    f'      <li><a href="aulas/{m["numero"]:02d}/">Mundo {m["numero"]} · <span lang="en">{e(m["nome"])}</span> · {e(m["tema"]["pt"])}</a>: '
    + "; ".join(e(C["missoes"][i]["titulo"]["pt"]) for i in m["missoes"]) + "</li>" for m in C["mundos"])
CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.goatcounter.com; font-src 'self'; "
       "connect-src 'self' https://mssudkzjvzbbdnlwnxso.supabase.co https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'")
pagina = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>Curso de testes de software grátis, jogando · Gecko.test</title>
<meta name="description" content="{e(DESC)}">
<meta name="theme-color" content="#f2ead8">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="pt-BR" href="{URL}">
<link rel="alternate" hreflang="en" href="{URL}?lang=en">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:title" content="Gecko.test · testes de software, jogando">
<meta property="og:description" content="Testes de software do zero, grátis: reproduza defeitos, escreva testes que rodam de verdade e prove a correção, com a lagartixa Gecko.">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<link rel="preload" href="fontes/fraunces-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/source-sans-3-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/jogo.css?v=2">
<link rel="modulepreload" href="js/jogo/app.js">
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
<body>
<a class="pular" href="#app">Pular para o conteúdo / Skip to content</a>
<div class="filete" aria-hidden="true"></div>
<header id="topo" class="topo"></header>
<main id="app" tabindex="-1">
  <div class="carregando">
    <h1>Gecko.test: curso de testes de software grátis, jogando</h1>
    <p>Aprenda testes de software do zero no Instituto Prisma, com a lagartixa Gecko, a perereca Juno e a iguana Dra. Iris. Doze mundos, 24 missões, uma bancada em que você escreve testes que rodam de verdade contra o código (com defeitos e mutantes) e um projeto final: o plano de testes de um sistema inteiro. Prendendo as fichas no mural…</p>
    <ol>
{lista}
    </ol>
    <noscript><p>O jogo precisa de JavaScript ligado. / The game needs JavaScript enabled. <a href="ementa/">Ver a ementa / See the syllabus</a> · <a href="aulas/">Ler as aulas / Read the lessons</a></p></noscript>
  </div>
</main>
<div id="anuncio" class="visualmente-oculto" aria-live="polite"></div>
<script type="module" src="js/jogo/app.js"></script>
</body>
</html>
'''
arq = RAIZ / "index.html"
if "--conferir" in sys.argv:
    if not arq.exists() or arq.read_text(encoding="utf-8") != pagina:
        sys.exit("index.html desatualizado: rode python3 ferramentas/gerar_pagina.py")
    print("index.html em dia.")
else:
    arq.write_text(pagina, encoding="utf-8")
    print("index.html gerado.")
