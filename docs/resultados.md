# Resultados dos testes da ligação

Testes A a E de `3-conexao.md`, feitos em 23/12/2026 no computador do dono do projeto. Onde este arquivo e o `3-conexao.md` discordarem, vale este.

| Peça | Versão |
|---|---|
| Windows | 11 Pro |
| Aplicativo do Claude | 19.56994.1 |
| Claude Code que vem no aplicativo | **2.1.355** |
| Claude Code do terminal | **2.1.322**, com o login vencido |
| `curl` do Windows | 8.23.0 |

O dono usa só o aplicativo: nenhuma das conversas guardadas neste computador nasceu no terminal.

De onde vem cada resposta:

- **ao vivo:** visto no aplicativo, com a barrinha ligada a uma conversa de verdade;
- **imitado:** visto com o Claude Code do aplicativo (2.1.355) numa configuração separada, com um aplicativo e um servidor de mentira.

## As cinco respostas

### A. No aplicativo, o pedido aparece enquanto a barrinha espera?

**Sim, e vale a primeira resposta.** Pode esperar os 10 minutos.

- Segurei uma pergunta com espera de 120 segundos. Ela apareceu no aplicativo mesmo assim, foi respondida lá aos 26 segundos, e o Claude seguiu na hora (ao vivo).
- Respondida pela barrinha, o Claude seguiu em cerca de 0,1 segundo (ao vivo, duas vezes).
- Com um pedido de permissão é igual: ele aparece no aplicativo em 0,06 segundo e some de lá quando a pessoa permite na barrinha (imitado).

### B. Com o Farol fechado, o Claude fica mais lento?

**Não.** Não precisa tirar a ligação quando a pessoa clicar em "Sair".

- O pedido aparece em 0,06 segundo com o Farol fechado, o mesmo tempo de quando não há Farol nenhum (imitado).
- Cada aviso perdido termina em 0,03 segundo e não mostra erro.
- Nenhuma janela preta piscou em 14 minutos de avisos, cerca de um deles com o Farol fechado (ao vivo). O vigia que procurava essas janelas foi testado antes com uma aberta de propósito.

### C. O limite chega quando a pessoa usa só o aplicativo?

**Não.** Em 13 minutos chegaram mais de 220 avisos do aplicativo e nenhum limite (ao vivo). O aplicativo não roda a linha de status, e os outros avisos não trazem esse número.

O caminho em si funciona: rodando à mão a mesma linha de status, o número chegou, e a resposta foi "semana 41%".

Para quem usa só o aplicativo, a barrinha fica sem o número. A pessoa precisa saber disso pelo painel.

### D. Abrir a sessão pelo ID funciona nos dois casos?

**Sessão do aplicativo: sim, mas não com o comando do `3-conexao.md`.** O `claude --desktop --resume ID` tem dois problemas:

- exige login no terminal, que quem usa só o aplicativo pode não ter;
- não roda sem uma janela de terminal, e o Farol não tem uma.

O que funciona é o link que o próprio aplicativo dá para cada conversa:

```js
shell.openExternal('claude://claude.ai/epitaxy/' + conversa); // conversa: "local_..."
```

- Do clique na barrinha até o Claude na frente: 0,4 segundo, com a janela saindo de minimizada (ao vivo).
- Com outra conversa aberta, ele troca para a certa e não cria cópia (ao vivo).

Esse ID **não é** o `session_id`. O aplicativo o entrega ao Claude Code na variável `CLAUDE_CODE_HOST_SESSION_ID`, e os avisos conseguem trazê-lo num cabeçalho (imitado):

```json
"headers": { "X-Farol": "SEGREDO", "X-Conversa": "$CLAUDE_CODE_HOST_SESSION_ID" },
"allowedEnvVars": ["CLAUDE_CODE_HOST_SESSION_ID"]
```

No `curl`, antes de `--data-binary`: `"--variable", "%CLAUDE_CODE_HOST_SESSION_ID=", "--expand-header", "X-Conversa: {{CLAUDE_CODE_HOST_SESSION_ID}}"`.

Dois cuidados:

- O `--variable` só existe no `curl` 8.3 ou mais novo. Um `curl` antigo sai com o código 2, que para o Claude Code quer dizer "bloqueie". Confira a versão antes de usar.
- Nem o link nem a variável estão na documentação: podem mudar. Se o ID não vier, abra só o aplicativo.

**Sessão do terminal: não testada.** O comando pede login no terminal, e só a pessoa pode fazer isso.

### E. Como saber se o Claude está aberto?

**Procure processos com o nome `claude.exe`.** O aplicativo e o terminal usam o mesmo nome, e a pasta diz qual é qual:

| O que está aberto | Pasta do `claude.exe` | Quantos vi |
|---|---|---|
| Aplicativo, mesmo minimizado | `C:\Program Files\WindowsApps\Claude_...\app\` | 14 a 16 |
| Conversas do aplicativo | `%LOCALAPPDATA%\Claude-Data\...\claude-code\VERSÃO\...\` | 15 |
| Terminal | `%APPDATA%\npm\node_modules\@anthropic-ai\claude-code\bin\` | 1 por janela |

Perguntar com o `tasklist` leva 0,1 segundo. De dentro de um programa que já está rodando, 0,01.

**Não vi os dois fechados:** o teste rodou dentro do aplicativo. O esperado é não sobrar nenhum `claude.exe`. Confira na etapa 4.

## O que apareceu fora do roteiro

**1. A barrinha só avisa fora do Claude.** (Regra trocada na 0.3.0: veja "Barrinha solta", no fim da lista das etapas.) Regra do dono do projeto, já escrita em `1-comportamento.md`. Testada ao vivo e em seis situações imitadas. O programa olha qual é o dono da janela da frente: se for `claude`, a barrinha não chama. Ao sair do Claude, ela espera 0,7 segundo, para não piscar numa troca rápida de janela. Quem usa o Claude no terminal tem o terminal na frente, e não o `claude`: para essa pessoa a regra ainda não vale.

**2. O aviso `Interrupt` incomoda em versões antigas.** No terminal 2.1.322, toda vez que a pessoa abre o Claude aparece a tela "Settings Warning", e ela precisa escolher "Continue". O resto da configuração continua valendo. O `Interrupt` só existe a partir da 2.1.335.

**3. Negar no aplicativo não avisa o Farol.** No terminal a ligação cai e chega `Interrupt`. No aplicativo, se o Claude continua trabalhando depois do "não", não acontece nenhum dos dois, e o cartão ficaria chamando à toa até o `Stop`. O mesmo vale para uma pergunta dispensada. O aviso `PostToolBatch` resolve: chega logo depois da resposta, e existe nas duas versões. Tudo isso foi imitado: ao negar, o aplicativo também pode mandar o Claude parar, e aí a ligação cai e chega `Interrupt`. Não vi qual dos dois ele faz.

**4. `UserPromptSubmit` nem sempre é a pessoa.** Ele chega também no meio do trabalho, quando uma tarefa em segundo plano termina. Hoje isso faz o "trabalhando há" voltar ao zero.

**5. As conversas abertas percebem a mudança sozinhas.** Ao conectar, o primeiro aviso chegou em menos de 3 segundos. Ao desconectar, não chegou mais nenhum.

## O que muda nas próximas etapas

**Etapa 4 (feita em 23/12/2026)**

- A regra de quando avisar depende de `olheiro.js`, que olha qual janela está na frente. Ele usa a peça `koffi` e gasta 0,03% de um núcleo do processador.
- O `Interrupt` entra sempre: sem ele, uma conversa interrompida no aplicativo continuaria como "trabalhando". O alerta do terminal antigo está explicado no `README.md`.
- Um aviso automático no meio do trabalho não zera mais o tempo.
- O nome da sessão é o da pasta do projeto, mesmo que o Claude esteja numa pasta de dentro. Isso acontecia em 7 de 60 conversas.
- Um pedido feito antes de conectar, ou antes de o Farol abrir, não aparece na barrinha.
- **Falta conferir de verdade** o caso em que o aplicativo e o terminal estão fechados. Com o programa instalado, dá para ver ao reiniciar o computador, antes de abrir o Claude.

**Etapa 5 (feita em 23/12/2026)**

- Permitir, negar e responder pela barrinha funcionam numa conversa de verdade do aplicativo (ao vivo: cinco respostas, todas obedecidas).
- Decidiu no aplicativo, o cartão sai em até 1 segundo, mesmo com o comando ainda rodando (imitado).
- A vez da conversa acabou com um ajudante esperando permissão: a barrinha continua chamando, e só diz "terminou" no fim de verdade (imitado).
- Passados 10 minutos sem resposta, o Claude continua perguntando na tela dele, e o cartão fica só com "Abrir conversa" (imitado, com o tempo encurtado).
- **Limite conhecido:** se a pessoa permite no aplicativo um comando demorado de um ajudante, o cartão só sai quando o comando acaba. O Claude não anota o começo desses comandos.

**Etapa 6 (feita em 23/12/2026)**

- O clique abre a conversa certa (ao vivo). Vale para a lista, os pedidos, as perguntas e o "Ver o resultado" (imitado).
- Sem o número do limite, o cartão não fala dele, e o painel explica o motivo. O dono aprovou os dois textos.
- Quando o limite acaba, a barrinha diz qual foi e quando volta, também para quem só usa o aplicativo (imitado, com o aviso igual aos que ficaram nas conversas do dono).
- **Falta conferir de verdade** o número do limite: ele só chega pelo terminal, e lá o login do dono está vencido.

**Etapa 7 (feita em 23/12/2026)**

- Instalar, instalar por cima e desinstalar funcionam, também com o Farol aberto. O ensaio usou outro nome, "Farol Ensaio", e uma cópia da configuração do dono. No fim, a configuração voltou letra por letra, e não sobrou pasta, atalho nem registro.
- O electron-builder deixava duas coisas erradas: "GitHub, Inc." como empresa e uma cópia de 105 MB do instalador que ninguém apagava. As duas foram resolvidas.
- A peça `koffi` funciona dentro do programa instalado.
- O antivírus do Windows não acusou nada no instalador.
- **Reiniciar (27/12/2026):** o Windows abriu o Farol sozinho, 29 segundos depois da entrada. O dono já o tinha aberto pelo atalho, 5 segundos antes, e o painel pulou na tela sem ninguém pedir. Isso foi corrigido. Para ver a fila: Visualizador de Eventos, `Microsoft-Windows-Shell-Core/Operational`, eventos 9705 a 9708.
- **Ligar o computador (28/12/2026):** o Camarote 0.2.0 abriu sozinho, 26 segundos depois.
- **Falta conferir de verdade** instalar em outro usuário do Windows.

**Etapa 8 (27/12/2026)**

- A página é pública, na conta pessoal do dono, com a licença MIT. O instalador fica em Releases, a partir da versão 0.1.0.
- Antes de enviar, foram conferidos os textos, as imagens, as animações e o conteúdo do instalador: nenhuma senha, e-mail nem nome de projeto real.
- Os commits usam o endereço anônimo do GitHub, para o e-mail do dono não ficar público.
- O dono baixou o instalador pela página e instalou por cima, e funcionou. O Farol continuou conectado e com o mesmo tema.

**Atualização automática (27/12/2026)**

- Pedida pelo dono depois da etapa 8: bolinha laranja no ícone, botão da mesma cor no painel e um clique para atualizar.
- O ensaio usou dois instaladores de verdade, com o nome "Farol Ensaio", e um GitHub de mentira no próprio computador. Um clique trocou a versão, o programa abriu sozinho, continuou conectado, com o mesmo tema e no mesmo lugar, e o instalador baixado foi apagado.
- Também foram provados: sem internet, arquivo trocado no caminho e instalador bloqueado pelo Windows. Nos três, o Farol continua aberto, e nos dois últimos o painel explica.
- **Falta conferir de verdade** uma atualização vinda do GitHub.

**Nome novo (27/12/2026)**

- O Farol Widget virou **Camarote** a partir da versão 0.2.0. Na página do GitHub, Camarote Agentes IA. O nome antigo não falava de IA, e já havia outros programas chamados Farol que fazem o mesmo.
- Para o Windows, é outro programa: mudaram o nome, a pasta, o `appId` e o cabeçalho dos avisos, que agora é `X-Camarote`. Assim, desinstalar um não mexe nos avisos do outro.
- **Quem tem o Farol Widget 0.1.0 desinstala antes de instalar o Camarote.** Ele não procura versões novas, e, sem desinstalar, ficam duas barrinhas.
- `visual/js/arte.js` e `visual/js/desenhos.js` são gerados e não foram editados: o nome antigo continua na primeira linha de cada um.

**Dois textos da barrinha (0.2.1, 27/12/2026)**

- Com o ok do dono, `visual/camarote.css` mudou em dois pontos. No Mar e no Campo, "Segure para permitir" ficava 3 pontos fora do meio do botão. Na barrinha fechada, a perna de letras como "j" e "g" saía cortada.

**Barrinha solta e regra nova de quando chamar (0.3.0, 28/12/2026)**

- Pedida pelo dono, que deixa o Claude num monitor e trabalha no outro: a barrinha ficava quieta com o Claude na frente. Agora ela vai para qualquer monitor, em cima ou embaixo, e só fica quieta na conversa que está aberta ao lado dela.
- **Como ela sabe qual conversa está aberta:** o título da janela do Claude é "Nome da conversa — Claude" (ao vivo). O mesmo nome fica em `customTitle`, perto do fim do arquivo da conversa. Bateu em 56 das 60 conversas conferidas; as outras 4 não tinham nome. São detalhes internos do Claude: se mudarem, a barrinha passa a chamar sempre.
- Conversas com o mesmo nome são raras. Nesse caso, ela chama.
- Olhar a janela da frente leva 0,13 ms, cinco vezes por segundo.
- A regra passou em 20 situações, no programa de verdade, com um Claude de mentira na frente (imitado). Com o Claude de verdade, ela reconheceu a conversa aberta e o monitor certo (ao vivo).
- O arrasto passou entre os dois monitores do dono, com um mouse de mentira: soltar bem na passagem, ir e voltar depressa, desligar e ligar o monitor (imitado), fechar e abrir. Passou também com a tela ampliada em 125%, 150% e 175%, num monitor só.
- O desenho em cima não mudou em nenhum ponto. Foram comparados 12 momentos, nos três temas, com o relógio controlado.
- Para a luz subir com a barrinha embaixo, `cena.js` troca quatro trechos de `desenhos.js` na hora de entregar o texto à placa de vídeo. O arquivo gerado continua igual. Se ele for gerado de novo e um trecho mudar, a luz volta a descer.
- Três defeitos só apareceram testando, e estão explicados em `4-programa.md`: os navegadores embaixo paravam de desenhar, o painel abria atrás da barrinha, e o cartão abria por trás dos menus perto do relógio.
- Instalada por cima da 0.2.0 no computador do dono: tema, lugar e ligação continuaram, e a configuração do Claude não mudou (ao vivo).
- O dono testou a versão instalada (ao vivo). Com a mão, levou a barrinha de um monitor para o outro, ida e volta, e ela grudou onde foi solta. O "terminou" apareceu com o Claude no outro monitor, e também com o Claude ao lado dela em outra conversa.
- **Falta conferir de verdade:** dois monitores com ampliações diferentes. Os do dono estão os dois em 100%.

## Como ficou o computador

No fim da etapa 3, o `settings.json` voltou a ser o original, conferido byte a byte com a cópia feita antes.

Na etapa 4, o dono conectou pelo botão do painel. Desde então os avisos estão no `settings.json`, e a cópia de antes fica ao lado, em `settings.json.antes-do-farol`. O botão "Desconectar" devolve tudo.

Na etapa 7, o Farol foi instalado, com o ok do dono, em `%LOCALAPPDATA%\Programs\farol-widget`. Desinstalar também devolve tudo.
