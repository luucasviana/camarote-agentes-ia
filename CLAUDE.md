# Camarote

Um programa para Windows que mostra, numa barrinha na tela, o que o Claude Code está fazendo e chama a pessoa quando ele precisa dela. O desenho está pronto e aprovado. O programa também está pronto, em `programa/`, com instalador, e publicado em https://github.com/luucasviana/camarote-agentes-ia.

## Antes de começar

Leia nesta ordem:

1. `docs/1-comportamento.md`: o que ele faz
2. `docs/2-dados.md`: como o programa conversa com o desenho
3. `docs/3-conexao.md`: como se ligar ao Claude Code
4. `docs/4-programa.md`: janelas, ícone, painel e instalador
5. `docs/5-etapas.md`: a ordem do trabalho

Para ver tudo funcionando com dados de mentira, abra `visual/bancada.html`.

## O que já está decidido

- O visual foi aprovado. Não mude nada em `visual/` nem em `icones/` sem perguntar. Tempos e velocidades podem ser ajustados em `AJUSTE` e `RITMO_TELA`, em `visual/js/barra.js`.
- As regras da ligação estão em `programa/estado.js`, `servidor.js` e `avisos.js`. Se mudar algo nelas, rode `node programa/testes.js`.
- `visual/js/desenhos.js` e `visual/js/arte.js` foram gerados. Não edite.
- São três temas: Mar, Campo e Motor. A escolha fica no painel do ícone da barra de tarefas.
- A pessoa arrasta a barrinha para qualquer monitor, em cima ou embaixo, e ela fica onde foi solta.
- A barrinha só não chama pela conversa que a pessoa está vendo no Claude, no mesmo monitor que ela. Na dúvida, chama.
- Os textos que a pessoa vê são em português do Brasil, simples e com acentos. As frases ficam em `visual/js/textos.js`.

## Como falar com o dono do projeto

- Em português, em linguagem fácil, sem termos técnicos.
- Mostre funcionando em vez de descrever.
- Pergunte só o que for decisão dele, uma coisa por vez.

## Peça o ok antes de

- mudar `~/.claude/settings.json` ou qualquer configuração do Claude;
- instalar programas no computador;
- criar o repositório ou enviar qualquer coisa ao GitHub.

## Como validar

- Valide toda mudança antes de encerrar, no menor escopo possível: só o que foi alterado nesta tarefa.
- Revise o código e todos os textos visíveis: acentos, letras trocadas, frases quebradas.
- Mudou algo na tela? Teste só aquele trecho, com Playwright se estiver configurado.
- Teste a ligação com o Claude só quando a mudança mexer nela.
- Nada de testes globais, revisão geral ou compilação completa sem motivo técnico ou sem ele pedir.
- O mesmo erro apareceu duas vezes? Pare, pesquise na internet de 3 a 5 soluções e use a mais eficiente.

No fim de cada tarefa, conte: o que mudou, o que foi validado, o que foi testado na tela, quais ligações foram conferidas, o que não foi validado e por quê.
