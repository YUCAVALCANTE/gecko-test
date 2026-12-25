# Como contribuir

1. Abra uma issue contando o que quer mudar (erro de conteúdo, tradução, acessibilidade, ideia de missão).
2. Faça um fork, crie uma branch com nome descritivo e mande um pull request para a `main`.
3. Missões ficam em `ferramentas/ato*.py`; depois de editar, rode `python3 ferramentas/gerar_conteudo.py`, `python3 ferramentas/conferir_respostas.py`, `node testes/bancada.mjs`, `python3 ferramentas/gerar_pagina.py` e `python3 ferramentas/gerar_aulas.py`. Nunca edite `conteudo/jogo.json`, `index.html` ou `aulas/` à mão.
4. Rode os testes do README com a página servida localmente. O check `conteudo` do CI precisa passar.

Regras de conteúdo: todo texto em português e inglês; casos realistas e fictícios (nenhuma empresa ou pessoa real); cada exercício com duas dicas e explicação de cada alternativa; cor nunca como único sinal; linguagem simples, para quem nunca escreveu um teste. Testes que a pessoa escreve rodam no próprio analisador da bancada (js/jogo/bancada.js), nunca com eval. O currículo segue o GDD do Gecko.test no hub da Code Fauna: mudanças de currículo começam lá.

Ao contribuir, você concorda em licenciar o código sob AGPL-3.0 e o conteúdo sob CC BY-NC-SA 4.0.
