# A conversa entre o programa e o desenho

São duas janelas, `visual/barra.html` e `visual/painel.html`. As duas falam com o programa do mesmo jeito: ele manda dados, elas devolvem ações.

O desenho só mostra e avisa. Quem guarda tudo e decide é o programa. Depois de cada ação, ele atualiza os dados e manda de novo para as duas janelas.

## A ponte

O programa coloca na janela um objeto `programa` com duas funções. No Electron, isso fica no preload:

```js
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('programa', {
  aoReceber: (fn) => ipcRenderer.on('dados', (_evento, dados) => fn(dados)),
  envia: (acao) => ipcRenderer.send('acao', acao)
});
```

`visual/js/ligacao.js` faz o resto. Quando a janela fica pronta, ela envia `{ tipo: 'pronta', janela: 'barra' }` ou `'painel'`. Responda com os dados completos.

## Dados: do programa para as janelas

Mande o objeto inteiro ou só o que mudou. Listas são sempre trocadas por inteiro.

| Campo | Valor |
|---|---|
| `tema` | `'mar'`, `'campo'` ou `'motor'` |
| `lugar` | de `-0.5` a `0.5`: fração da largura da tela a partir do meio. `0` é o meio |
| `borda` | `'cima'` ou `'baixo'`: a beira em que a barrinha fica |
| `conectado` | `true` quando a ligação com o Claude Code está instalada |
| `claudeAberto` | `true` ou `false`. Com `null`, vale "tem alguma sessão" |
| `sessoes` | lista de sessões, abaixo |
| `pedidos` | lista de pedidos, abaixo, por ordem de chegada |
| `limites` | `{ semana: { usado, zera }, cinco: { usado, zera } }`. Use `null` no que não souber: o cartão esconde essa parte, e o painel explica |
| `parada` | `true` para parar de desenhar, com a tela bloqueada ou o computador dormindo |
| `conectando` | só no painel: mostra "Conectando" |
| `problema` | só no painel: explica em palavras simples por que não conectou |
| `abreComWindows` | só no painel: posição da chave |
| `nova` | só no painel: `null`, ou `{ versao, baixado, problema }` quando saiu versão nova. `baixado` é `null` até a pessoa pedir, e depois vai de 0 a 100 |

Todas as datas são em milissegundos, como em `Date.now()`. `usado` vai de 0 a 100.

### Sessão

```json
{ "id": "3f2a…", "nome": "Loja virtual", "estado": "trabalhando", "fazendo": "rodando os testes", "desde": 1798059327533 }
```

| Campo | Valor |
|---|---|
| `id` | o `session_id` do Claude Code |
| `nome` | nome do projeto |
| `estado` | `'trabalhando'`, `'parada'` ou `'terminou'` |
| `fazendo` | frase curta, em minúscula, que completa "Loja virtual…" |
| `desde` | quando começou o trabalho atual |
| `levou` | só em `terminou`: quantos milissegundos levou |
| `resumo` | só em `terminou`: uma frase com o resultado |

### Pedido

```json
{ "id": "p-17", "sessao": "3f2a…", "tipo": "permissao", "titulo": "Instalar os componentes do projeto", "comando": "npm install", "quando": 1798059327533 }
```

| Campo | Valor |
|---|---|
| `id` | criado pelo programa. Nunca repita |
| `sessao` | o `id` da sessão que pede |
| `tipo` | `'permissao'` ou `'pergunta'` |
| `titulo` | uma frase. Em pergunta, é a própria pergunta |
| `comando` | o comando, caminho ou endereço, inteiro, sem resumir |
| `podePermitir` | `false` tira o botão de permitir e destaca "Abrir conversa" |
| `podeNegar` | `false` tira o botão de negar |
| `opcoes` | em pergunta: de 2 a 4 respostas. Lista vazia mostra só "Responder na conversa" |
| `quando` | hora em que chegou |

## Ações: das janelas para o programa

### Da barrinha

| Ação | O que o programa faz |
|---|---|
| `{ tipo: 'mouse', sobre }` | `true`: a janela passa a receber cliques, a não ser que outra janela esteja por cima dela bem ali. `false`: volta a deixar o mouse passar |
| `{ tipo: 'situacao', situacao, sinal, tema, frase }` | troca o ícone da barra de tarefas pelo `sinal` e o texto dele pela `frase` |
| `{ tipo: 'levando', valor }` | `true`: a pessoa começou a arrastar, e a janela cresce até a barra de tarefas. `false`: a barrinha grudou, e a janela volta ao tamanho certo |
| `{ tipo: 'passou' }` | no arrasto, o mouse saiu da janela. Se ele está em outro monitor, leva a janela para lá |
| `{ tipo: 'lugar', valor, borda }` | guarda o lugar, a beira e o monitor em que a janela está |
| `{ tipo: 'permitir', pedido, sessao }` | responde ao Claude, tira o pedido da lista e manda os dados |
| `{ tipo: 'negar', pedido, sessao }` | idem |
| `{ tipo: 'responder', pedido, sessao, resposta }` | idem. `resposta` é uma das `opcoes`, igual à recebida |
| `{ tipo: 'abrir', sessao, pedido }` | abre essa sessão no Claude. Se `pedido` não for `null`, devolve a decisão para a conversa |
| `{ tipo: 'visto', sessao }` | muda a sessão de `terminou` para `parada` |
| `{ tipo: 'abrirClaude' }` | abre o Claude |
| `{ tipo: 'painel' }` | abre o painel |

`sinal` é `dormindo`, `parado`, `trabalhando`, `chamando` ou `pronto`: o mesmo nome dos arquivos em `icones/bandeja/`.

### Do painel

| Ação | O que o programa faz |
|---|---|
| `{ tipo: 'alturaPainel', valor }` | ajusta a altura da janela do painel |
| `{ tipo: 'tema', valor }` | guarda o tema e manda os dados |
| `{ tipo: 'conectar' }` | manda `conectando: true`, instala a ligação e manda `conectado: true` ou `problema` |
| `{ tipo: 'desconectar' }` | tira a ligação e manda `conectado: false` |
| `{ tipo: 'abreComWindows', valor }` | liga ou desliga, guarda e manda os dados |
| `{ tipo: 'fecharPainel' }` | esconde o painel |
| `{ tipo: 'atualizar' }` | baixa a versão nova, confere, fecha o programa e instala |
| `{ tipo: 'sair' }` | fecha o programa |

## Se o mouse escapar

A barrinha também aceita a posição do mouse por fora: `barra.mouse(x, y)`, com a posição dentro da janela, ou `barra.mouse(-1, -1)` quando ele saiu. O arquivo `4-programa.md` explica quando isso é necessário.

## Trocar de monitor no meio do arrasto

O programa chama `barra.apaga()`, espera a resposta, move a janela e chama `barra.acende(largura, altura, x, y)`, com o tamanho novo dela e a posição do mouse dentro dela. Sem isso, a barrinha apareceria por um instante no lugar errado. Ela some por uns 20 ms.

## Para testar sem o Claude

Abra `visual/bancada.html` no navegador. Ela faz o papel do programa, tem um botão para cada situação e mostra as ações que chegam. O código dela, no fim do arquivo, é um exemplo curto de como reagir a cada uma.
