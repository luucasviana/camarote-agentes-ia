# A ligação com o Claude Code

De onde vem cada informação:

- **documentado:** conferido na documentação oficial em 23/12/2026;
- **testado:** visto funcionando no Claude Code 2.1.357, no terminal, em Linux, conversando com um servidor de mentira no lugar da Anthropic;
- **testar:** ainda sem resposta. Descubra no computador antes de construir em cima.

- Avisos (hooks): https://code.claude.com/docs/en/hooks
- Linha de status: https://code.claude.com/docs/en/statusline
- Aplicativo: https://code.claude.com/docs/en/desktop

## O que já está pronto

Três peças da ligação já estão escritas em `programa/`:

| Arquivo | O que faz |
|---|---|
| `avisos.js` | calcula o que entra e o que sai de `settings.json`, sem tocar no que já era da pessoa |
| `servidor.js` | o servidorzinho que ouve o Claude Code e segura os pedidos |
| `estado.js` | guarda sessões, pedidos e limite, e entrega os dados prontos para as janelas |

Na etapa 4 entraram mais duas: `configuracao.js`, que guarda a cópia e grava o `settings.json`, e `olheiro.js`, que vê qual conversa do Claude está na frente, em que monitor, e se ele está aberto. Na etapa 5 entrou `conversa.js`, que descobre se um pedido já foi decidido na tela do Claude e como a conversa se chama.

As três primeiras passaram num teste completo, com o Claude Code de um lado e a barrinha do outro: abrir e fechar sessões, permitir, negar, responder, abrir a conversa, responder no próprio terminal e ter duas sessões na mesma pasta.

O teste **não** cobriu o Windows, o aplicativo do Claude, o limite da semana (que só chega com uma conta de verdade) e abrir a conversa pelo ID.

Para usar:

```js
const estado = new Estado({ aoMudar: manda });
const { porta } = await abreServidor({ porta: config.porta, segredo: config.segredo, estado });
setInterval(() => estado.tique(), 1000);
ipcMain.on('acao', (_evento, acao) => { if (!estado.acao(acao)) trata(acao); });
function manda() { const dados = { ...escolhas, claudeAberto, ...estado.dados() }; janelas.forEach((j) => j.webContents.send('dados', dados)); }
```

`node programa/testes.js` confere as três em um segundo. O resto deste arquivo explica as regras que elas seguem.

## O caminho

1. O programa abre um servidorzinho que só atende o próprio computador, em `127.0.0.1`.
2. O botão "Conectar com o Claude" acrescenta avisos em `~/.claude/settings.json`. Esse arquivo vale para todos os projetos, no terminal e nas sessões locais do aplicativo (documentado).
3. A cada passo, o Claude Code avisa o servidorzinho.
4. O programa monta os dados de `2-dados.md` e manda para as janelas.

Ficam de fora as conversas comuns do Claude e as sessões na nuvem: elas não leem esse arquivo (documentado).

## O que acrescentar em `settings.json`

Dois tipos de aviso. `PORTA` e `SEGREDO` são sorteados na primeira vez e guardados na configuração do programa. Se um dia a porta estiver ocupada, sorteie outra e atualize os avisos.

**AVISO**, para o que não precisa de resposta. Roda em segundo plano, então não atrasa o Claude (testado):

```json
{
  "type": "command",
  "command": "C:/Windows/System32/curl.exe",
  "args": ["-s", "-m", "3", "-o", "NUL", "-H", "Content-Type: application/json", "-H", "X-Camarote: SEGREDO", "--data-binary", "@-", "http://127.0.0.1:PORTA/evento", "--next", "-s", "-o", "NUL", "file:///C:/Windows/win.ini"],
  "async": true
}
```

O final, a partir de `--next`, não é enfeite. Sem ele, com o programa fechado, o Claude mostra "hook failed" a cada passo. O `curl` devolve o resultado da última leitura, e ler um arquivo que sempre existe faz ele terminar bem (testado, com um arquivo do Linux).

Para dizer de qual conversa do aplicativo veio, o AVISO leva mais quatro itens, antes de `--data-binary`:

```json
"--variable", "%CLAUDE_CODE_HOST_SESSION_ID=", "--expand-header", "X-Conversa: {{CLAUDE_CODE_HOST_SESSION_ID}}"
```

Eles só entram se o `curl` do computador for o 8.3 ou mais novo. Um mais antigo sai com o código 2, que para o Claude quer dizer "bloqueie". O programa confere a versão toda vez que conecta ou abre.

**PEDIDO**, para permissões e perguntas. Este espera a resposta da pessoa. Com o programa fechado, o Claude segue normalmente, sem mostrar erro (testado):

```json
{
  "type": "http",
  "url": "http://127.0.0.1:PORTA/pedido",
  "headers": { "X-Camarote": "SEGREDO", "X-Conversa": "$CLAUDE_CODE_HOST_SESSION_ID" },
  "allowedEnvVars": ["CLAUDE_CODE_HOST_SESSION_ID"],
  "timeout": 600
}
```

Onde vai cada um:

| Evento | Tipo | Observação |
|---|---|---|
| `SessionStart` | AVISO | não aceita o tipo `http` (documentado) |
| `UserPromptSubmit` | AVISO | |
| `PreToolUse` | AVISO | |
| `PostToolUse`, `PostToolUseFailure` | AVISO | |
| `PostToolBatch` | AVISO | o fim de um passo. No aplicativo, é o único aviso que chega depois de um "não" (testado) |
| `Notification` | AVISO | só alguns tipos: veja o `matcher` abaixo |
| `Stop`, `StopFailure` | AVISO | |
| `Interrupt` | AVISO sem `async`, com `-m 1` | existe a partir da versão 2.1.335, e ignora `async` (documentado) |
| `SessionEnd` | AVISO sem `async`, com `-m 1` | tem só 1,5 segundo para rodar (documentado) |
| `PermissionRequest` | PEDIDO | |

Cada entrada tem este formato:

```
"Stop": [{ "hooks": [ AVISO ] }]
"Notification": [{ "matcher": "permission_prompt|elicitation_dialog|elicitation_url_dialog|agent_needs_input", "hooks": [ AVISO ] }]
```

### Regras para mexer nesse arquivo

- Antes da primeira mudança, mostre à pessoa o que vai entrar e faça uma cópia do arquivo ao lado.
- Acrescente. Nunca troque nem apague avisos que já existiam.
- Reconheça os seus pelo cabeçalho `X-Camarote`, para poder tirar só eles.
- Se o arquivo não abrir por erro de escrita, não mexa. Avise pelo campo `problema`.
- Se a pessoa usa a variável `CLAUDE_CONFIG_DIR`, a pasta é outra.
- Sessões já abertas costumam perceber a mudança sozinhas (documentado).
- Os avisos só rodam em pastas que a pessoa já marcou como confiáveis no Claude Code (documentado).

## O que cada evento muda

Todo evento traz `session_id`, `cwd` e `hook_event_name`. Menos o `SessionStart`, todos os que vimos trazem também `prompt_id`, que muda a cada mensagem da pessoa.

| Evento | Mudança |
|---|---|
| `SessionStart` | cria a sessão, `parada` |
| `UserPromptSubmit` | `trabalhando`, `desde` agora, `fazendo` "lendo o seu pedido" |
| `PreToolUse` | atualiza `fazendo` (tabela abaixo) e guarda o número do comando, `tool_use_id`: o `PermissionRequest` não traz |
| `PermissionRequest` | cria o pedido e segura a resposta |
| `PostToolUse`, `PostToolUseFailure` | se havia pedido dessa sessão com a mesma ferramenta e os mesmos dados, ele já foi respondido no Claude: tire |
| `PostToolBatch` | tira os pedidos daquele passo. Compare pelo número do comando, porque o conteúdo vem escrito de outro jeito (testado) |
| `Notification` | se não há pedido aberto dessa sessão, cria um com `podePermitir: false` e `podeNegar: false`. Com pedido aberto, ignore: ela chega uns 6 segundos depois do `PermissionRequest` (testado) |
| `Stop` | `terminou`, `levou`, `resumo`. Tira os pedidos da sessão. Se `background_tasks` mostra um `subagent` ou `workflow` rodando, a conversa só parou para esperar: continua `trabalhando`, e os pedidos dos ajudantes ficam (testado) |
| `StopFailure` | `parada`. Com `error: "rate_limit"`, procura na conversa qual limite acabou |
| `Interrupt` | `parada`. Tira os pedidos da sessão. Chega também quando a pessoa nega no terminal, com `reason: "permission_denied"` (testado) |
| `SessionEnd` | tira a sessão. O comando `/clear` encerra uma e começa outra, com outro `session_id` (testado) |

Cuidados:

- **Qualquer evento de uma sessão desconhecida cria a sessão.** Ela já estava aberta quando o programa ligou.
- **Os avisos chegam fora de ordem.** Vimos o `PermissionRequest` chegar antes do `PreToolUse` da mesma ação (testado). E depois de um `Stop` ou `Interrupt`, ignore eventos de ferramenta com o mesmo `prompt_id`.
- **Um aviso pode chegar depois do pedido seguinte.** Um `PostToolBatch` só tira o que é do passo dele.
- **Os ajudantes usam o mesmo `session_id`.** O que separa é o `agent_id`: o passo de um não decide o pedido do outro (testado).
- **Interromper a conversa quando só um ajudante trabalha não gera aviso nenhum** (testado). Depois de 15 minutos sem notícia, a sessão vira `parada`.
- **Uma janela fechada à força não manda `SessionEnd`.** De tempos em tempos, confira se ainda existe algum processo do Claude. Se não existir, feche todas as sessões.
- **`resumo`** é a primeira frase de `last_assistant_message`, sem símbolos de formatação, com até 90 letras.

### Nome da sessão

É a última pasta de `cwd`. Se o caminho tiver `.claude/worktrees/`, é a pasta que vem antes disso, porque o aplicativo pode criar uma cópia de trabalho com nome sorteado. Com duas sessões na mesma pasta, acrescente o título, se vier em `session_title`, ou um número: "Loja virtual 2".

### O que ela está fazendo

| Ferramenta | `fazendo` |
|---|---|
| `Bash`, `PowerShell` | a `description`, com a primeira letra minúscula, ou "rodando um comando" |
| `Edit`, `Write`, `NotebookEdit` | "alterando " e o nome do arquivo |
| `Read` | "lendo " e o nome do arquivo |
| `Grep`, `Glob` | "procurando nos arquivos" |
| `WebSearch` | "pesquisando na internet" |
| `WebFetch` | "lendo " e o endereço do site, sem o resto do caminho |
| `Agent`, `Task` | "trabalhando com ajudantes" |
| `TodoWrite`, `TaskCreate`, `TaskUpdate` | "organizando as tarefas" |
| começa com `mcp__` | "usando " e o nome da conexão |
| outra | "trabalhando" |

## Pedidos

### Quando eles aparecem

Depende do modo de permissão da sessão:

- **Manual:** o Claude pede antes de cada ação que precisa de autorização.
- **Automático:** é o padrão do Claude Code hoje. O próprio Claude avalia cada ação e quase nunca pergunta, então `PermissionRequest` quase não chega.
- **Perguntas** (`AskUserQuestion`) chegam nos dois modos (testado).

Isso é esperado. Não tente mudar o modo da pessoa.

### O que mostrar

| Ferramenta | `titulo` | `comando` |
|---|---|---|
| `Bash`, `PowerShell` | a `description`, ou "Rodar um comando" | o `command` inteiro |
| `Edit`, `NotebookEdit` | "Alterar um arquivo" | o caminho |
| `Write` | "Criar ou trocar um arquivo" | o caminho |
| `WebFetch` | "Abrir um site" | o endereço |
| `ExitPlanMode` | "Aprovar o plano" | nada, com `podePermitir: false` e `podeNegar: false` |
| `AskUserQuestion` | a pergunta | é do tipo `pergunta` |
| outra | "Usar " e o nome | os dados recebidos, em JSON |

A `description` é escrita pelo próprio Claude e pode não contar tudo. Por isso o comando sempre vai inteiro.

Em `AskUserQuestion`, `tool_input.questions` é uma lista. Só dá para responder pela barrinha quando há uma pergunta, sem `multiSelect`, com 2 a 4 opções. `opcoes` recebe os `label`. Nos outros casos, mande `opcoes: []`.

### O que responder

Todas estas formas são documentadas e foram testadas.

Permitir:

```json
{ "hookSpecificOutput": { "hookEventName": "PermissionRequest", "decision": { "behavior": "allow" } } }
```

Negar:

```json
{ "hookSpecificOutput": { "hookEventName": "PermissionRequest", "decision": { "behavior": "deny", "message": "A pessoa negou este pedido. Procure outro caminho ou pergunte o que ela prefere." } } }
```

Responder a uma pergunta. `questions` volta igual ao que chegou:

```json
{ "hookSpecificOutput": { "hookEventName": "PermissionRequest", "decision": { "behavior": "allow", "updatedInput": { "questions": [], "answers": { "Qual cor uso no botão principal?": "Azul" } } } } }
```

Deixar para a conversa: status 200 com corpo vazio. O pedido continua na tela do Claude.

### A pessoa pode responder nos dois lugares

No terminal, o pedido do Claude aparece ao mesmo tempo que o da barrinha, e vale a primeira resposta (testado). Quando ela responde no Claude:

- **permitiu:** chega `PostToolUse` com os mesmos dados. A ligação do PEDIDO pode continuar aberta até a sessão fechar, então não espere que ela caia;
- **negou ou apertou Esc:** a ligação cai, e chega `Interrupt`;
- **respondeu a pergunta:** chega `PostToolUse` de `AskUserQuestion`.

No aplicativo também vale a primeira resposta, mas os sinais são outros (testado com a versão 2.1.355):

- **permitiu:** o `PostToolUse` só chega quando o comando acaba, e pode demorar minutos. Por isso `conversa.js` olha uma vez por segundo o arquivo da conversa, em `transcript_path`: o Claude anota `call-started` quando o comando começa;
- **negou:** a ligação não cai, e não chega `Interrupt`. O resultado aparece no arquivo da conversa, e o `PostToolBatch` chega no fim do passo;
- **interrompeu, ou cancelou o ajudante:** a ligação cai.

A anotação `call-started` é um detalhe interno do Claude e pode mudar. Se mudar, o cartão só demora mais para sair. Ela não existe para os ajudantes nem para o que só lê, como abrir um site.

Se a ligação cair aos 10 minutos, o tempo acabou, e o Claude continua esperando na tela dele. Troque o pedido para `podePermitir: false` e `podeNegar: false`, até chegar outro evento da sessão.

## Limite da semana

O Claude Code entrega o limite à linha de status, em `rate_limits`, para quem assina Pro, Max ou Ultra, e só depois da primeira resposta da sessão (documentado):

```json
{ "rate_limits": { "five_hour": { "used_percentage": 23.5, "resets_at": 1738425600 }, "seven_day": { "used_percentage": 41.2, "resets_at": 1738857600 } } }
```

`resets_at` vem em segundos: multiplique por 1000. Cada parte pode faltar.

Para receber, em `settings.json`:

```json
"statusLine": { "type": "command", "command": "C:/Windows/System32/curl.exe -s -m 2 -H \"X-Camarote: SEGREDO\" --data-binary \"@-\" http://127.0.0.1:PORTA/limites" }
```

- O que o servidorzinho devolver aparece no rodapé do terminal (testado). Devolva algo útil, como "semana 41%, 5 horas 24%".
- **Se a pessoa já tem uma linha de status, não troque.** Pergunte antes.
- Guarde o último valor no computador e jogue fora quando passar da hora de `resets_at`.
- Não use a senha, a chave nem a credencial do Claude para buscar esse número, e não use endereços que a documentação não mostra.
- Sem o número, mande `limites: null`. A barrinha sabe lidar com isso.

### No aplicativo

O aplicativo não roda a linha de status, então o número nunca chega (testado). Mas, quando o limite acaba, chega `StopFailure` com `error: "rate_limit"`, e o Claude anota na conversa qual foi e quando volta:

```json
"quotaLimits": { "status": "rejected", "resetsAt": 1792688400, "rateLimitType": "seven_day" }
```

- `seven_day` é o da semana, e `five_hour`, o das 5 horas. Os outros são o limite de um modelo só: a pessoa troca de modelo e continua, então ignore.
- O limite que acabou vale até a hora de `resetsAt` ou até a pessoa mandar outra mensagem. Se ainda não voltou, o aviso chega de novo.
- É um detalhe interno do Claude, como o `call-started`. Se mudar, a barrinha só deixa de avisar que o limite acabou.

## Abrir a conversa certa

**Conversa do aplicativo:** o programa abre `claude://claude.ai/epitaxy/` mais o número que veio em `X-Conversa` (testado). Esse número não é o `session_id`. Como ele vira um link, o servidorzinho só aceita o que tem cara de conversa: `local_`, letras, números e traços.

**Conversa do terminal:** o número não vem, e o clique abre só o aplicativo. O comando `claude --desktop --resume ID`, com o `session_id`, faria isso a partir da versão 2.1.285 (documentado), mas exige login no terminal e não roda sem uma janela de terminal.

## Segurança

- O servidorzinho escuta só em `127.0.0.1`.
- Recuse tudo o que vier sem o `X-Camarote` certo, ou com o cabeçalho `Origin`: assim, nenhuma página da internet consegue falar com ele.
- Nenhum caminho do servidorzinho aprova nada. Quem aprova é só a pessoa, na barrinha.
- Não grave pedidos, comandos nem mensagens em arquivo.
- Nada da pessoa sai do computador. O painel promete isso a ela. O programa só usa a internet para perguntar ao GitHub qual é a última versão e, se a pessoa pedir, baixar o instalador. Vai sem cookie e sem nada que diga quem ela é.

## O que ainda falta testar

**Respondido em 23/12/2026.** As respostas estão em `resultados.md` e valem mais que este arquivo.

Anote o que descobrir em `docs/resultados.md`. As respostas mudam o que vem depois.

**A. No aplicativo, o pedido do Claude aparece enquanto a barrinha espera?** No terminal, sim. No aplicativo, ninguém viu ainda.
- Se aparece: espere até 10 minutos. Vale a primeira resposta.
- Se não aparece: a pessoa ficaria presa. Devolva a decisão para a conversa depois de 45 segundos e troque o pedido para `podePermitir: false`.

**B. No Windows, com o programa fechado, o Claude fica mais lento?** Tentar falar com uma porta fechada pode levar uns 2 segundos no Windows. Isso só pesaria no PEDIDO, que não roda em segundo plano. Veja também se pisca alguma janela preta.
- Se incomodar: tire a ligação quando a pessoa clicar em "Sair" e coloque de novo quando o programa abrir.

**C. O limite chega quando a pessoa usa só o aplicativo?** A documentação só fala do terminal. Se não chegar, a barrinha funciona sem o número, e a pessoa precisa saber disso.

**D. Abrir a sessão pelo ID funciona nos dois casos?** Teste com uma sessão criada no aplicativo e com outra criada no terminal. Veja se a janela vem para a frente.

**E. Como saber se o Claude está aberto?** Veja quais processos existem com o aplicativo aberto, com o terminal aberto e com os dois fechados.
