# O programa em volta do desenho

## Com o que construir

Recomendação: **Electron** com **electron-builder**.

- O desenho já é uma página com WebGL, e roda igual lá dentro.
- A barrinha precisa ficar por cima de tudo, transparente, deixando o mouse passar, e ainda perceber quando ele chega perto. O Electron faz isso no Windows com `setIgnoreMouseEvents(true, { forward: true })`.

O preço é o tamanho: o instalador tem 105 MB, e o programa instalado, 317 MB. Outro caminho serve, desde que cumpra a lista acima.

As duas janelas foram abertas no Electron 45.8.2, com a configuração abaixo, sem erros e com fundo transparente. Isso foi feito em Linux, sem placa de vídeo. No Windows, funciona desde a etapa 1.

## Pastas

```
programa/      o programa, a ligação com o Claude e o que roda ao instalar e desinstalar
visual/        o desenho pronto
icones/        ícone do programa e da barra de tarefas
github/        imagens da página do GitHub
docs/          estas instruções
```

## A janela da barrinha

```js
const barra = new BrowserWindow({
  ...ondeFica(tela, embaixo || levando), // bandeja.js
  type: 'toolbar', transparent: true, frame: false, hasShadow: false,
  resizable: false, movable: false, focusable: false, skipTaskbar: true, show: false,
  webPreferences: { preload, contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
});
barra.setAlwaysOnTop(true, 'screen-saver');
barra.setIgnoreMouseEvents(true, { forward: true });
barra.loadFile('visual/barra.html');
barra.once('ready-to-show', () => barra.showInactive());
```

- A janela tem a largura do monitor, e quase tudo é transparente. Com a barrinha em cima, ela tem 600 de altura: a luz do alerta usa esse espaço. Com a barrinha embaixo, ou no meio de um arrasto, ela vai até a barra de tarefas.
- Ela sempre começa no alto do monitor. Assim, mudar a altura não faz a barrinha piscar (filmado em 14 mudanças).
- Ela nunca tem o tamanho exato do monitor. O Windows acharia que é um jogo em tela cheia.
- `type: 'toolbar'`: com o mouse na barrinha, a janela recebe cliques. Sem esse tipo, os navegadores embaixo se acham cobertos por ela e param de desenhar (testado).
- `focusable: false` impede que ela roube o teclado de quem está digitando.
- Em `{ tipo: 'mouse', sobre }`: com `true`, `setIgnoreMouseEvents(false)`; com `false`, `setIgnoreMouseEvents(true, { forward: true })`.
- Quando a tela mudar (`display-metrics-changed`, `display-added`, `display-removed`), ajuste posição e tamanho. O desenho se acerta sozinho. Se o monitor escolhido sumiu, vale o principal, sem esquecer a escolha.
- Depois de criar a janela, confira o tamanho: com a tela ampliada, ela nasce uns 2 px maior que o pedido.
- Não desligue a aceleração de vídeo: o desenho depende dela.

### O mouse pode escapar

A própria documentação do Electron avisa: no Windows, o `forward` para de funcionar enquanto a janela ativa for de um programa aberto como administrador, como o Gerenciador de Tarefas. A barrinha poderia ficar aberta, ou não abrir.

Então, 8 vezes por segundo, compare `screen.getCursorScreenPoint()` com a última posição que a barrinha recebeu. Se for diferente, chame `barra.mouse(x, y)` na página, com a posição relativa à janela. Fora dela, `barra.mouse(-1, -1)`.

### Outra janela por cima

O `forward` conta o mouse mesmo quando ele está em outra janela, por cima da barrinha. Embaixo, perto do relógio, isso acontece toda hora: a caixinha da setinha, o volume, o calendário, o painel do Camarote. Por isso, em `{ tipo: 'mouse', sobre: true }`, o programa pergunta ao Windows qual janela está naquele ponto (`tapada`, em `olheiro.js`). Se for uma por cima da barrinha, responde `barra.mouse(-1, -1)`.

## O ícone da barra de tarefas

Os arquivos ficam em `icones/bandeja/<escuro|claro>/<mar|campo|motor>/`. Cada `.ico` tem 16, 20, 24, 28, 32, 40 e 48 px.

| `sinal` | Arquivos | Ritmo |
|---|---|---|
| `parado` | `parado.ico` | fixo |
| `trabalhando` | `trabalhando-1.ico` a `trabalhando-8.ico` | um a cada 130 ms, em volta |
| `chamando` | `chamando-1.ico` e `chamando-2.ico` | um a cada 600 ms |
| `pronto` | `pronto.ico` | fixo |
| `dormindo` | `dormindo.ico` | fixo |

Com versão nova, `parado`, `trabalhando` e `dormindo` usam os arquivos terminados em `-nova.ico`, com a bolinha laranja (`#ff6a1f`, a mesma cor do botão do painel).

- `escuro` e `claro` são as cores da barra de tarefas: `nativeTheme.shouldUseDarkColorsForSystemIntegratedUI`. Troque quando `nativeTheme` avisar mudança.
- Carregue as imagens uma vez e guarde. Não leia o arquivo a cada quadro.
- O texto que aparece ao passar o mouse é a `frase`.
- Clique abre o painel. Outro clique fecha. Cuidado: esse segundo clique tira o foco do painel antes, e ele fecharia e abriria de novo. Ignore o clique se o painel fechou há menos de 200 ms.
- O Windows costuma guardar ícones novos na caixinha da setinha. A pessoa arrasta para fora, se quiser.

## O painel

- Largura 372, altura do último `alturaPainel`, sem moldura, transparente.
- Aparece logo acima do ícone, a 8 px da barra de tarefas e a pelo menos 8 px da beira da tela. Funciona também com a barra de tarefas em outro lado.
- Fica por cima da barrinha: `setAlwaysOnTop(true, 'pop-up-menu')`. Sem o segundo valor, o Electron o põe atrás da barra de tarefas, e a barrinha cobre os botões dele.
- Fecha quando perde o foco e com `Esc`.
- Na primeira vez que o programa abre, o painel abre sozinho, com "Falta só conectar com o Claude".
- Sem o número do limite da semana, uma frase embaixo da chave explica por que ele não aparece.
- Fechado, ele não precisa existir: crie quando abrir, para economizar memória.

## Guardar escolhas

Um arquivo em `app.getPath('userData')`: `tema`, `lugar`, `borda`, `tela` (o número do monitor, ou 0 para o principal), `abreComWindows`, `porta`, `segredo` e o último limite conhecido. Se o arquivo estiver estragado, comece do zero sem travar.

## Outros cuidados

- **Um só por vez:** `app.requestSingleInstanceLock()`. Abrir de novo mostra o painel. Quando é o Windows que abre de novo, não mostra: veja o próximo item.
- **Abrir com o Windows:** `app.setLoginItemSettings`. Começa ligado depois que a pessoa conecta pela primeira vez. Desconectado, sai da lista: sem conexão, o painel não mostra a chave, e a pessoa não teria como desligar. Uma falha ao conectar não mexe na lista. Vale só para o programa instalado. O Windows abre os programas numa fila, que no computador do dono demorou de 1 a 29 segundos. Nesse tempo, a pessoa pode abrir pelo atalho. Por isso a entrada na lista leva `--com-o-windows`, e o segundo Camarote fecha sem mostrar o painel.
- **Tela bloqueada ou computador dormindo:** `powerMonitor` avisa. Mande `parada: true` e, na volta, `parada: false`.
- **Leveza:** em repouso, a barrinha desenha 12 a 30 vezes por segundo. A meta é ficar abaixo de 2% da placa de vídeo e do processador. Meça no Gerenciador de Tarefas.
- **Dias ligado:** o desenho já está preparado para isso. Deixe uma noite inteira rodando e confira a memória de manhã.

## O instalador

Para montar, rode `npm run instalador`. Leva uns 3 minutos, e o arquivo sai em `dist/`.

Ele instala só para a pessoa, sem pedir senha de administrador, e abre o Camarote no fim. A configuração está em `package.json`, em `build`. O que não é óbvio nela:

- `electronDist` usa o Electron que já está em `node_modules`, sem baixar outro.
- `author` é o nome da empresa que o Windows mostra. Sem ele, apareceria "GitHub, Inc.", que vem do Electron.
- `deleteAppDataOnUninstall` apaga também as escolhas da pessoa ao desinstalar. Uma versão nova por cima não apaga.
- `packElevateHelper` e `differentialPackage` ficam desligados: servem ao atualizador do electron-builder, que o Camarote não usa.

`programa/instalador.nsh` cuida de duas coisas:

- **Ao instalar,** apaga uma cópia de 105 MB do próprio instalador, que o electron-builder deixa em `%LOCALAPPDATA%` para o atualizador dele.
- **Ao desinstalar,** roda o programa com `--desconectar`, antes de apagar os arquivos. Ele tira os avisos de `settings.json`, sai da lista de abrir com o Windows e fecha, sem abrir janela. Numa versão nova por cima isso não roda, e a pessoa continua conectada.

Para testar uma mudança sem instalar, saia do Camarote pelo painel e rode `npm start`. Com ele aberto, o `npm start` só mostra o painel do que já está rodando.

O instalador não tem assinatura digital, que é paga. Por isso o Windows mostra um aviso azul na primeira vez, e o Controle Inteligente de Aplicativos, quando ligado, não deixa abrir. O `README.md` explica os dois.

## A atualização

Fica em `programa/atualizacao.js` e só vale para o programa instalado.

- Ao abrir e a cada hora, pergunta ao GitHub qual é a última versão. Sem internet, fica para a próxima.
- Só oferece uma versão maior que a instalada, com um `.exe` e com a soma SHA-256 que o próprio GitHub calcula.
- Baixa numa pasta temporária só dele, vazia, e compara a soma. Se não bater, apaga e avisa.
- Abre o instalador com `--updated /S --force-run`: sem janela, e com o Camarote abrindo no fim. Assim o aviso azul do Windows não aparece.
- Ao abrir, a versão nova apaga o instalador baixado.

**Para lançar uma versão:** suba `version` em `package.json`, monte o instalador e publique em Releases com o nome `v` mais o número, com o instalador junto. Em até uma hora, quem está com o Camarote aberto recebe o aviso. Rascunho e pré-lançamento não avisam ninguém.

Quem controla a conta do GitHub manda programa para todos que usam o Camarote. Ela precisa de verificação em duas etapas.

## O GitHub

- Nome: `camarote-agentes-ia`. O programa se chama só Camarote.
- Descrição: "Um widget animado que mostra na tela o que o Claude Code está fazendo".
- Assuntos: `claude-code`, `widget`, `windows`, `electron`, `desktop-widget`, `webgl`.
- Imagem de compartilhamento: `github/capa.jpg`, em Settings, Social preview.
- O instalador vai em Releases, não junto com o código.
- O `README.md` já está escrito.
- A licença é a MIT, escolhida pelo dono: qualquer pessoa pode usar, mudar e distribuir, mantendo o aviso de autoria.
