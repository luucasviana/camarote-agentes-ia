# Como o Camarote se comporta

O desenho de tudo isto já está pronto em `visual/`. Este arquivo explica o que ele faz, para você ligar o programa sem quebrar nada.

## A ideia

Uma barrinha pequena fica na beira da tela, em cima ou embaixo, por cima de tudo. Ela mostra o que o Claude Code está fazendo e chama a pessoa quando ele precisa de uma resposta. O mouse passa por ela normalmente quando a pessoa está trabalhando em outra coisa.

## As situações

A barrinha escolhe a situação sozinha, a partir dos dados que recebe. A ordem abaixo é a de prioridade: a primeira que valer é a que aparece.

| Situação | Quando | Na barrinha fechada | Ícone da barra de tarefas |
|---|---|---|---|
| `off` | Claude fechado, ou falta conectar | "Claude fechado" ou "Falta conectar" | cinza |
| `ask` | uma sessão pede permissão | "Aplicativo espera você", com a luz varrendo a tela | bolinha amarela piscando |
| `quest` | uma sessão faz uma pergunta | igual a `ask` | bolinha amarela piscando |
| `cheio` | acabou o limite da semana ou das 5 horas | "Volta segunda, 9h" | parado |
| `done` | uma sessão terminou e a pessoa ainda não viu | "Loja virtual terminou", com luz verde | bolinha verde |
| `work` | tem sessão trabalhando | "3 trabalhando" e "62%" | em movimento |
| `on` | Claude aberto, nenhuma sessão trabalhando | só "62%" | parado |

O número de sessões trabalhando e o limite da semana usado aparecem sempre que couberem.

O aplicativo do Claude não informa quanto do limite já foi: esse número só chega para quem usa o terminal. Sem ele, o cartão não fala de limite, e o painel explica o motivo. Quando o limite acaba, a barrinha avisa nos dois casos.

## Quando sai versão nova

O ícone da barra de tarefas ganha uma bolinha laranja, parada, no canto de cima à direita. No painel aparece "Saiu a versão 0.3.0", com o botão **Atualizar** no mesmo laranja. Um clique baixa a versão nova, fecha o Camarote e abre de novo, já conectado, com o mesmo tema e no mesmo lugar.

As bolinhas amarela e verde ficam no mesmo canto e têm a vez, porque falam do Claude e passam logo.

## O que cada tema mostra

| | Mar | Campo | Motor |
|---|---|---|---|
| Quem chama | farol | moinho | anel que cresce e vira engrenagem |
| Cada sessão | um barco, cada um de uma cor | uma capivara | um anel do eixo |
| Trabalhando | navega à toa pela água | caminha à toa pelo campo | gira |
| Parada | ancorada no cais | deitada na sombra do ipê | anel parado, com a marca alinhada |
| Limite da semana | o sol se põe | o sol se põe | a linha violeta se apaga |
| Terminou | o barco chega ao cais | a capivara entra na lagoa | a luz dá a volta no anel |
| Claude fechado | noite | noite | eixo liso, apagado |

A cena tem cinco lugares. Cada sessão guarda o dela, com a mesma cor, até fechar. Se houver mais de cinco, quem pede passa na frente, e a lista termina com "E mais duas trabalhando".

## Mouse

- **Parar em cima** abre o cartão depois de 120 ms. Passar rápido não abre. Se outra janela estiver por cima da barrinha, como o painel ou o menu do volume, o mouse é da outra janela, e o cartão não abre.
- **Sair** fecha depois de 260 ms.
- **Pedido novo** abre o cartão sozinho. Se ninguém chegar perto em 20 segundos, ele recolhe, e a luz continua chamando.
- **Quieta só na conversa aberta.** A barrinha não avisa quando três coisas acontecem juntas: a pessoa está no aplicativo do Claude, ele está no mesmo monitor que a barrinha, e o aviso é da conversa que está aberta. Em qualquer outro caso ela avisa: pedido, pergunta e "terminou". Na dúvida, também: duas conversas com o mesmo nome, ou um título que ela não conhece. Se a pessoa abrir a conversa que pedia, ela recolhe; se sair, ela chama de novo. (Regra do dono do projeto, 28/12/2026. Antes, com o Claude na frente, ela não avisava nunca.)
- **Clicar na paisagem** abre ou recolhe.
- **Clicar numa linha** da lista abre aquela sessão no Claude.
- **Clicar com o Claude fechado** abre o Claude. Se ainda falta conectar, abre o painel.

Os tempos ficam em `AJUSTE`, no começo de `visual/js/barra.js`.

## Permitir, negar e responder

- **Permitir** pede para segurar o botão por 0,6 segundo, para ninguém aprovar sem querer.
- **Negar** e as **respostas** são um clique só.
- Logo que o pedido aparece, os botões ficam 0,35 segundo sem responder: a pessoa podia estar clicando em outra coisa.
- Se o pedido mudar enquanto a pessoa segura, nada é aprovado.
- O comando aparece inteiro. Se não couber, dá para rolar, e a barrinha diz quantas linhas faltam. Acima de 4.000 letras, só dá para aprovar na conversa.
- Letras invisíveis, que poderiam esconder parte de um comando, aparecem como um losango.
- Com mais de um pedido, eles aparecem por ordem de chegada, e o cartão avisa "mais um esperando".
- Se o programa não confirmar a resposta em 4 segundos, o pedido volta a aparecer.

No modo automático do Claude Code, que hoje é o padrão, ele quase não pede permissão. As perguntas continuam chegando.

## Arrastar

- A pessoa pega a barrinha e leva para onde quiser, em qualquer monitor. No caminho, ela fica recolhida e anda solta com o mouse.
- Solta na metade de cima da tela, ela gruda em cima. Na metade de baixo, gruda embaixo, logo acima da barra de tarefas. Nos dois lugares, desliza para os lados.
- Embaixo, o cartão e a luz do alerta abrem para cima. Os botões aparecem perto do mouse, então ficam 0,35 segundo sem responder.
- Perto do meio, a 12 px ou menos, ela encaixa no meio.
- Ela nunca sai da tela.
- Se ela estava chamando, ou se um pedido chega no meio do arrasto, o cartão abre quando ela é solta.
- O lugar é guardado como fração da largura, contada a partir do meio, junto com a beira e o monitor. Assim continua certo se a tela mudar de tamanho.
- Se o monitor for desligado, ela vai para o principal. Quando ele volta, ela também volta.

## Quanto tempo dura o "terminou"

Quem decide é o programa, trocando o estado da sessão de `terminou` para `parada`. A regra combinada:

- quando a pessoa clica em "Já vi" ou em "Ver o resultado";
- quando ela manda um pedido novo naquela sessão;
- quando ela abre aquela conversa no aplicativo do Claude, em qualquer monitor;
- quando ela já estava naquela conversa, no mesmo monitor que a barrinha;
- depois de 2 minutos, se outra sessão continua trabalhando;
- depois de 10 minutos, se nenhuma está trabalhando.

Uma conversa que só parou para esperar os ajudantes não terminou: ela continua como "trabalhando". E uma conversa sem nenhuma notícia por 15 minutos deixa de contar como trabalhando.

## Movimento reduzido

Se a pessoa desligou os efeitos de animação no Windows, as cenas ficam paradas e só mudam quando algo muda. Isso já funciona.
