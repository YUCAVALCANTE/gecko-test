# Acessibilidade do Gecko.test

Auditoria feita em 25/12/2026, no mesmo formato das do Silk.web e do Axolotl.dl. Meta: WCAG 2.2 nível AA em todas as telas do jogo, da ementa, das aulas e da página 404.

## Como foi feita

O script `testes/acessibilidade.mjs` abre o site no Chromium (Playwright) e passa o [axe-core](https://github.com/dequelabs/axe-core) com as regras WCAG 2.0, 2.1 e 2.2 (A e AA) e as boas práticas. Além do axe, ele confere em cada tela:

- se a página rola para o lado (não pode; WCAG 1.4.10);
- se algum alvo de toque fica menor que 24 × 24 px (WCAG 2.5.8), fora links dentro de texto corrido.

Roda em três tamanhos: computador (1280 × 900), celular (iPhone 13) e 320 px de largura. As telas do jogo rodam em português (com "reduzir movimento" ligado) e em inglês. A ementa tem o próprio teste (`testes/ementa.mjs`), nas mesmas larguras. O CI (`.github/workflows/testes.yml`, check `conteudo`) roda as duas auditorias em todo PR, e o PR só entra com zero problemas.

## Telas auditadas

- Início com progresso (mural de cortiça com as 12 fichas e o dossiê do projeto final, placar, atalhos) e a janela de ajustes.
- Mundo aberto, diário de regras, selos, certificado, revisão espaçada, "Já sei um pouco" e projeto final.
- Missão em tela focada: abertura; uma pergunta de cada tipo (escolha, várias certas, classificar, ordenar, número e bancada), cada uma vazia, com o aviso de resposta em branco e com o acerto depois de uma dica; uma resposta errada; o diálogo de sair da missão.
- Ementa (`/ementa/`), índice das aulas, as aulas dos mundos 01 e 10 e a página 404.

Resultado: **0 problemas** nas três larguras, em português e inglês.

## O que mais o jogo faz

- Tudo funciona pelo teclado: escolhas são `radio` e `checkbox` nativos dentro de rótulos; ordenar tem botões "subir" e "descer"; na bancada, o caderno é uma `textarea` com rótulo, e "Rodar os testes" é um botão (também na barra fixa de baixo).
- A bancada não depende de cor nem de imagem: o laudo vem em texto, anunciado ao leitor de tela (`aria-live`), e cada teste diz se passou ou falhou, a linha e o motivo. Os carimbos MORTO e SOBREVIVEU, PEGOU O DEFEITO e PASSOU têm texto, e os números de linha do caderno batem com o laudo.
- O foco vai para o título de cada passo da missão. Acerto e erro são anunciados e explicados em texto.
- Sair da missão abre um `dialog` nativo com o foco em "Continuar na missão".
- "Reduzir movimento" (do sistema ou dos ajustes) para as reações da Gecko e as transições. Há ajustes de texto maior e de alto contraste, e os sons vêm desligados.
- Páginas de aula legíveis sem JavaScript; a ementa mostra todo o conteúdo sem depender de animação.
- Testes com pessoas e tecnologias assistivas ainda são necessários antes de declarar conformidade total.
