# Gecko.test

**Find it. Fix it. Prove it.** · Encontre. Corrija. Prove.

Produtos chegam ao Instituto Prisma com sintomas vagos: “às vezes o desconto some”. Com a lagartixa Gecko, você reproduz a falha, encontra a causa, escreve testes que rodam de verdade contra o código e prova que a correção resolve. O caminho vai do primeiro chamado até o nível profissional: mutantes, contratos, desempenho, confiabilidade e liberação.

- Jogo: https://yucavalcante.com/gecko-test/
- Ementa: https://yucavalcante.com/gecko-test/ementa/
- Aulas para ler sem JavaScript: https://yucavalcante.com/gecko-test/aulas/
- GDD: [docs/gdd/gecko-test.md](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/gecko-test.md) no hub da [Code Fauna](https://yucavalcante.com/code-fauna/)

## O jogo

Testes e qualidade de software, em português e inglês, sem instalar nada e com a primeira missão sem conta.

- **12 mundos em 4 atos** (Reconhecer, Construir, Diagnosticar, Defender), como fichas num mural de cortiça: Observar, Especificar, Limites, Unidade, Dublês, Integração, Jornada, Design, Regressão, Desempenho, Confiabilidade e Liberação.
- **24 missões**, duas por mundo. Cada uma é um caso com abertura, etapas, um caso novo para transferir a ideia e a regra que vai para o diário. A última de cada ato é um desafio.
- **A bancada**: a pessoa escreve testes no estilo Jest (`test`, `expect`, `toBe`, `toEqual`, `toThrow`, `test.each`, testes baseados em propriedades), que rodam de verdade contra o código do chamado, contra o código certo, contra versões diferentes que também cumprem a regra e contra mutantes. A meta é reproduzir o defeito, matar os mutantes e não acusar código correto, dentro de um limite de asserções. O analisador é próprio (`js/jogo/bancada.js`), sem `eval`, então a CSP segue `script-src 'self'`.
- **6 tipos de exercício**: escolha, várias certas, classificar, ordenar, número e bancada (19 bancadas nas missões e mais uma no projeto).
- **Ajuda em degraus**: duas dicas e depois "Ver o raciocínio". Certeza antes de responder, revisão espaçada, "Já sei um pouco" por ato, dias seguidos, meta semanal, níveis do ovo à lagartixa do Prisma e selos em carimbo.
- **Projeto final**: "O plano de testes da Agenda Prisma", com 8 decisões e uma bancada. Passa com 80 e com a bancada cumprida.
- **Certificado com código** (sigla GKT), conferido pelo banco no servidor. A conta é opcional, com Google, GitHub ou Microsoft.
- Arte em **risografia** de 4 tambores (ocre, tijolo, azul e tinta escura), com retícula e desregistro. Personagens: a lagartixa-de-parede Gecko (*Hemidactylus mabouia*, investigadora de defeitos), o sapo-martelo Juno (*Boana faber*, aprendiz) e a iguana-verde Dra. Iris (*Iguana iguana*, mentora de qualidade).

## Como mexer

- Conteúdo das missões: `ferramentas/ato1.py` a `ato4.py` e `ferramentas/projeto_final.py` (helpers em `ferramentas/conteudo.py`). Depois rode `python3 ferramentas/gerar_conteudo.py` (escreve `conteudo/jogo.json`) e `python3 ferramentas/conferir_respostas.py` (posição e tamanho das respostas certas).
- Sistemas da bancada (código certo, código do chamado, mutantes e versões aceitáveis): `js/jogo/sistemas.js`. `node testes/bancada.mjs` confere que cada solução cumpre a meta e que o caderno inicial não cumpre.
- Página do jogo: `python3 ferramentas/gerar_pagina.py`. Aulas: `python3 ferramentas/gerar_aulas.py`. Selos: `python3 ferramentas/gerar_selos.py`. Ementa: `conteudo/site.json` e `python3 scripts/gerar.py` (escreve `ementa/index.html`). Todos aceitam `--conferir`, que só verifica se o arquivo gerado está em dia.
- Motor do jogo: `js/jogo/` (módulos ES, sem build). Estilo: `css/jogo.css`; aulas e 404: `css/aula.css`; ementa: `css/estilo.css` e `css/tema.css`.
- Banco: `supabase/esquema.sql` (roda uma vez no SQL Editor do projeto comum da Code Fauna, depois do `code-fauna-tudo.sql`).

## Testes

```sh
npm install --no-save playwright@1.66.0 axe-core@4
mkdir -p code-fauna/js && printf '// vazio\n' > code-fauna/js/medicao.js
python3 -m http.server 8765 &
node testes/bancada.mjs                                   # as bancadas: solução cumpre, caderno inicial não
node testes/jogo.mjs http://localhost:8765/              # joga as 24 missões, o projeto, o certificado, a revisão, o inglês e o celular
node testes/conta.mjs http://localhost:8765/             # conta com o Supabase simulado
node testes/acessibilidade.mjs http://localhost:8765/    # axe WCAG 2.2 AA em todas as telas, 3 larguras
node testes/ementa.mjs http://localhost:8765/ementa/     # a ementa
```

O CI (`.github/workflows/testes.yml`, check `conteudo`) roda tudo isso e confere se os arquivos gerados estão em dia. Detalhes em [ACESSIBILIDADE.md](ACESSIBILIDADE.md) e [AUDITORIA-UIUX.md](AUDITORIA-UIUX.md).

## Licenças

Código sob AGPL-3.0 (`LICENSE`); conteúdo educacional e arte sob CC BY-NC-SA 4.0 (`LICENSE-CONTEUDO`). Fontes sob SIL OFL 1.1 (`fontes/LICENCA-FONTES.txt`); supabase-js sob MIT (`js/vendor/`). Nome e logo seguem a política de marca da Code Fauna.
