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
const { x, y, width } = screen.getPrimaryDisplay().bounds;
const barra = new BrowserWindow({
  x, y, width, height: 600,
  transparent: true, frame: false, hasShadow: false,
  resizable: false, movable: false, focusable: false, skipTaskbar: true, show: false,
  webPreferences: { preload, contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
});
barra.setAlwaysOnTop(true, 'screen-saver');
barra.setIgnoreMouseEvents(true, { forward: true });
barra.loadFile('visual/barra.html');
barra.once('ready-to-show', () => barra.showInactive());
```

- A janela tem 600 de altura, mas quase tudo é transparente. A luz do alerta usa esse espaço.
- `focusable: false` impede que ela roube o teclado de quem está digitando.
- Em `{ tipo: 'mouse', sobre }`: com `true`, `setIgnoreMouseEvents(false)`; com `false`, `setIgnoreMouseEvents(true, { forward: true })`.
- Quando a tela mudar (`display-metrics-changed`, `display-added`, `display-removed`), ajuste posição e largura. O desenho se acerta sozinho.
- Não desligue a aceleração de vídeo: o desenho depende dela.

### O mouse pode escapar

A própria documentação do Electron avisa: no Windows, o `forward` para de funcionar enquanto a janela ativa for de um programa aberto como administrador, como o Gerenciador de Tarefas. A barrinha poderia ficar aberta, ou não abrir.

Então, 8 vezes por segundo, compare `screen.getCursorScreenPoint()` com a última posição que a barrinha recebeu. Se for diferente, chame `barra.mouse(x, y)` na página, com a posição relativa à janela. Fora dela, `barra.mouse(-1, -1)`.

## O ícone da barra de tarefas

Os arquivos ficam em `icones/bandeja/<escuro|claro>/<mar|campo|motor>/`. Cada `.ico` tem 16, 20, 24, 28, 32, 40 e 48 px.

| `sinal` | Arquivos | Ritmo |
|---|---|---|
| `parado` | `parado.ico` | fixo |
| `trabalhando` | `trabalhando-1.ico` a `trabalhando-8.ico` | um a cada 130 ms, em volta |
| `chamando` | `chamando-1.ico` e `chamando-2.ico` | um a cada 600 ms |
| `pronto` | `pronto.ico` | fixo |
| `dormindo` | `dormindo.ico` | fixo |

- `escuro` e `claro` são as cores da barra de tarefas: `nativeTheme.shouldUseDarkColorsForSystemIntegratedUI`. Troque quando `nativeTheme` avisar mudança.
- Carregue as imagens uma vez e guarde. Não leia o arquivo a cada quadro.
- O texto que aparece ao passar o mouse é a `frase`.
- Clique abre o painel. Outro clique fecha. Cuidado: esse segundo clique tira o foco do painel antes, e ele fecharia e abriria de novo. Ignore o clique se o painel fechou há menos de 200 ms.
- O Windows costuma guardar ícones novos na caixinha da setinha. A pessoa arrasta para fora, se quiser.

## O painel

- Largura 372, altura do último `alturaPainel`, sem moldura, transparente.
- Aparece logo acima do ícone, a 8 px da barra de tarefas e a pelo menos 8 px da beira da tela. Funciona também com a barra de tarefas em outro lado.
- Fecha quando perde o foco e com `Esc`.
- Na primeira vez que o programa abre, o painel abre sozinho, com "Falta só conectar com o Claude".
- Sem o número do limite da semana, uma frase embaixo da chave explica por que ele não aparece.
- Fechado, ele não precisa existir: crie quando abrir, para economizar memória.

## Guardar escolhas

Um arquivo em `app.getPath('userData')`: `tema`, `lugar`, `abreComWindows`, `porta`, `segredo` e o último limite conhecido. Se o arquivo estiver estragado, comece do zero sem travar.

## Outros cuidados

- **Um só por vez:** `app.requestSingleInstanceLock()`. Abrir de novo mostra o painel. Quando é o Windows que abre de novo, não mostra: veja o próximo item.
- **Abrir com o Windows:** `app.setLoginItemSettings`. Começa ligado depois que a pessoa conecta pela primeira vez. Desconectado, sai da lista: sem conexão, o painel não mostra a chave, e a pessoa não teria como desligar. Uma falha ao conectar não mexe na lista. Vale só para o programa instalado. O Windows abre os programas numa fila, que no computador do dono demorou de 1 a 29 segundos. Nesse tempo, a pessoa pode abrir pelo atalho. Por isso a entrada na lista leva `--com-o-windows`, e o segundo Farol fecha sem mostrar o painel.
- **Tela bloqueada ou computador dormindo:** `powerMonitor` avisa. Mande `parada: true` e, na volta, `parada: false`.
- **Leveza:** em repouso, a barrinha desenha 12 a 30 vezes por segundo. A meta é ficar abaixo de 2% da placa de vídeo e do processador. Meça no Gerenciador de Tarefas.
- **Dias ligado:** o desenho já está preparado para isso. Deixe uma noite inteira rodando e confira a memória de manhã.

## O instalador

Para montar, rode `npm run instalador`. Leva uns 3 minutos, e o arquivo sai em `dist/`.

Ele instala só para a pessoa, sem pedir senha de administrador, e abre o Farol no fim. A configuração está em `package.json`, em `build`. O que não é óbvio nela:

- `electronDist` usa o Electron que já está em `node_modules`, sem baixar outro.
- `author` é o nome da empresa que o Windows mostra. Sem ele, apareceria "GitHub, Inc.", que vem do Electron.
- `deleteAppDataOnUninstall` apaga também as escolhas da pessoa ao desinstalar. Uma versão nova por cima não apaga.
- `packElevateHelper` e `differentialPackage` ficam desligados: servem a um atualizador automático, que o Farol não tem.

`programa/instalador.nsh` cuida de duas coisas:

- **Ao instalar,** apaga uma cópia de 105 MB do próprio instalador, que o electron-builder deixa em `%LOCALAPPDATA%` para o atualizador.
- **Ao desinstalar,** roda o programa com `--desconectar`, antes de apagar os arquivos. Ele tira os avisos de `settings.json`, sai da lista de abrir com o Windows e fecha, sem abrir janela. Numa versão nova por cima isso não roda, e a pessoa continua conectada.

Para testar uma mudança sem instalar, saia do Farol pelo painel e rode `npm start`. Com ele aberto, o `npm start` só mostra o painel do que já está rodando.

O instalador não tem assinatura digital, que é paga. Por isso o Windows mostra um aviso azul na primeira vez, e o Controle Inteligente de Aplicativos, quando ligado, não deixa abrir. O `README.md` explica os dois.

## O GitHub

- Nome: `farol-widget`.
- Descrição: "Um widget animado que mostra no topo da tela o que o Claude Code está fazendo".
- Assuntos: `claude-code`, `widget`, `windows`, `electron`, `desktop-widget`, `webgl`.
- Imagem de compartilhamento: `github/capa.jpg`, em Settings, Social preview.
- O instalador vai em Releases, não junto com o código.
- O `README.md` já está escrito.
- A licença é a MIT, escolhida pelo dono: qualquer pessoa pode usar, mudar e distribuir, mantendo o aviso de autoria.
