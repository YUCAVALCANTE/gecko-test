# Acessibilidade · site da ementa do Gecko.test

Meta: WCAG 2.2 nível AA.

- Teste automático (`testes/acessibilidade.mjs`, roda no CI): axe-core com as regras WCAG 2.0, 2.1 e 2.2 A/AA e boas práticas, em português e inglês, no computador (1280 px), no celular (390 px) e em 320 px, com e sem animação, e com todos os mundos da ementa abertos. Também confere rolagem lateral e alvos de toque de pelo menos 24 px.
- Todo o conteúdo está no HTML antes do JavaScript; o script só troca o idioma, anima o painel e filtra a ementa.
- Botão de pausar animações no topo (fica guardado no navegador) e respeito a "reduzir movimento" do sistema.
- Ementa em `<details>`/`<summary>`: abre com teclado e leitor de tela sem script.
- O mascote tem descrição em texto; a arte decorativa fica escondida dos leitores de tela.
- Nenhuma informação depende só de cor: status e alertas têm texto.
- Testes com pessoas e tecnologias assistivas ainda são necessários antes de declarar conformidade total.
