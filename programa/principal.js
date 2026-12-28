// Camarote: o programa. Abre a barrinha na tela, põe o ícone na barra de tarefas, abre o painel por ele,
// guarda o que a pessoa escolheu, faz a ligação com o Claude e se atualiza.
const { app, BrowserWindow, ipcMain, nativeImage, nativeTheme, net, powerMonitor, screen, shell, Tray } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { Escolhas } = require('./escolhas.js');
const { Estado } = require('./estado.js');
const { espia, limiteAcabou, comoChama } = require('./conversa.js');
const { abreServidor } = require('./servidor.js');
const { Configuracao } = require('./configuracao.js');
const { Olheiro } = require('./olheiro.js');
const { quadros, ondeAbre, ondeFica } = require('./bandeja.js');
const { ULTIMA, novidade, baixa } = require('./atualizacao.js');

const daqui = (...p) => path.join(__dirname, ...p);
const seguro = { preload: daqui('preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true };
let escolhas, barra, bandeja, painel;

// ---------- o que as janelas mostram ----------
const estado = new Estado({ aoMudar: atualiza, espia, limiteAcabou, comoChama });
let abriu = '';
const olheiro = new Olheiro({
  janela: () => (barra.isDestroyed() ? 0 : barra.getNativeWindowHandle().readInt32LE()),
  aoMudar: () => {
    if (olheiro.aberto === false) estado.claudeFechou();
    estado.tique();
    // a pessoa acabou de abrir esta conversa: o "terminou" dela já foi visto, em qualquer monitor
    if (olheiro.conversa !== abriu) { abriu = olheiro.conversa; estado.viu(estado.comNome(abriu)); }
    atualiza();
  }
});
const ligacao = { conectado: false, conectando: false, problema: '' };

// com a tela bloqueada ou o computador dormindo, ninguém está vendo: o desenho para
const descanso = new Set();
for (const [comeca, acaba] of [['lock-screen', 'unlock-screen'], ['suspend', 'resume']]) {
  powerMonitor.on(comeca, () => { descanso.add(comeca); manda(); });
  powerMonitor.on(acaba, () => { descanso.delete(comeca); manda(); });
}

// a barrinha só não chama pela conversa que a pessoa está vendo: aberta no Claude, com ele na frente e no mesmo monitor que ela
const vendo = () => (olheiro.aqui ? estado.comNome(olheiro.conversa) : null);
function dados() {
  const d = estado.dados(), vista = vendo();
  return { ...d, pedidos: d.pedidos.filter((p) => p.sessao !== vista), ...ligacao, claudeAberto: olheiro.aberto, parada: descanso.size > 0, tema: escolhas.tema, abreComWindows: escolhas.abreComWindows, nova };
}
function atualiza() {
  estado.viu(vendo());
  if (JSON.stringify(estado.limites) !== JSON.stringify(escolhas.limites)) escolhas.guarda({ limites: estado.limites });
  manda();
}
// a janela que está fechando ainda aparece na lista por um instante, já sem conteúdo
function manda() { const d = dados(); BrowserWindow.getAllWindows().forEach((j) => { if (!j.webContents.isDestroyed()) j.webContents.send('dados', d); }); }

// ---------- a ligação com o Claude ----------
const configuracao = new Configuracao();
let porta;
// a porta e o segredo são sorteados na primeira vez. Se a porta estiver ocupada, sorteia outra, e os avisos acompanham
async function abrePorta() {
  const segredo = escolhas.segredo || randomBytes(24).toString('hex'), tenta = (porta) => abreServidor({ porta, segredo, estado });
  const s = await tenta(escolhas.porta).catch(() => tenta(0));
  if (s.porta !== escolhas.porta) escolhas.guarda({ porta: s.porta, segredo });
  return { porta: s.porta, segredo };
}
async function conecta() {
  Object.assign(ligacao, { conectando: true, problema: '' });
  manda();
  const problema = await porta.then((p) => configuracao.liga(p), () => 'Não consegui abrir a ligação com o Claude. Saia do Camarote, abra de novo e tente outra vez.');
  Object.assign(ligacao, { conectado: !problema, conectando: false, problema });
  if (!problema) abreComWindows();
  manda();
}
function desconecta() {
  const problema = configuracao.desliga();
  Object.assign(ligacao, { conectado: configuracao.ligada(), problema });
  abreComWindows();
  estado.claudeFechou();
  manda();
}

// só o programa instalado entra na lista do Windows, e só enquanto está conectado. Quem o desligou pelas configurações do próprio Windows
// continua na lista, e a escolha dela fica
const NO_INICIO = '--com-o-windows';
function abreComWindows() {
  const quer = escolhas.abreComWindows && ligacao.conectado;
  if (app.isPackaged && app.getLoginItemSettings({ args: [NO_INICIO] }).openAtLogin !== quer) app.setLoginItemSettings({ openAtLogin: quer, args: [NO_INICIO] });
}

// ---------- a versão nova ----------
let nova = null; // { versao, baixado, problema, ... }. "baixado" vai de 0 a 100, e é null enquanto a pessoa não pediu
const pastaNova = path.join(app.getPath('temp'), 'camarote-versao-nova');
const busca = (endereco, opcoes) => net.fetch(endereco, { ...opcoes, credentials: 'omit' });
async function procuraNova() {
  try {
    const resposta = await busca(ULTIMA);
    if (!resposta.ok) return;
    const achou = novidade(await resposta.json(), app.getVersion());
    if (nova?.baixado != null) return;
    nova = achou && { ...achou, baixado: null, problema: '' };
    manda();
    pintaIcone();
  } catch {} // sem internet, fica para a próxima
}
async function instalaNova() {
  if (!nova || nova.baixado !== null) return;
  const conta = (mudou) => { Object.assign(nova, mudou); manda(); };
  conta({ baixado: 0, problema: '' });
  try {
    const instalador = await baixa(nova, pastaNova, busca, (baixado) => conta({ baixado }));
    // sem abrir janela, o instalador espera o Camarote sair, troca os arquivos e abre a versão nova
    await once(spawn(instalador, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }), 'spawn');
    app.quit();
  } catch { conta({ baixado: null, problema: 'Não deu para atualizar. Confira a internet.' }); }
}

// ---------- a barrinha ----------
let tela, levando = false, passando = false;
// o monitor em que a pessoa deixou a barrinha, ou aquele em que ela está sendo levada. Se ele for desligado, vale o principal até ele voltar
const telaCerta = () => screen.getAllDisplays().find((d) => d.id === (levando ? tela.id : escolhas.tela)) || screen.getPrimaryDisplay();
const lugarDaJanela = () => ondeFica(tela, levando || escolhas.borda === 'baixo');
function encaixa() {
  const certo = lugarDaJanela(), errado = () => { const b = barra.getBounds(); return ['x', 'y', 'width', 'height'].some((k) => b[k] !== certo[k]); };
  // entre monitores com ampliação diferente, a primeira vez pode sair no tamanho do monitor antigo
  for (let i = 0; i < 2 && errado(); i++) barra.setBounds(certo);
}
const naBarra = (ordem) => barra.webContents.executeJavaScript('barra.' + ordem).catch(() => {});
// no meio do arrasto, o mouse passou para outro monitor: a janela vai atrás. A barrinha se apaga antes e acende depois,
// senão aparece por um instante no lugar errado
async function passaDeMonitor() {
  const nova = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  if (passando || !levando || nova.id === tela.id) return;
  passando = true;
  await naBarra('apaga()');
  tela = nova;
  levando = true; // a pessoa pode ter soltado nesse meio-tempo: a barrinha ainda vai pousar
  encaixa();
  const m = screen.getCursorScreenPoint(), { x, y, width, height } = barra.getBounds();
  await naBarra(`acende(${width}, ${height}, ${m.x - x}, ${m.y - y})`);
  passando = false;
}

function abreBarra() {
  tela = telaCerta();
  // "toolbar": sem isso, com o mouse na barrinha, os navegadores embaixo se acham cobertos por uma janela inteira e param de desenhar
  barra = new BrowserWindow({
    ...lugarDaJanela(), type: 'toolbar', transparent: true, frame: false, hasShadow: false,
    resizable: false, movable: false, focusable: false, skipTaskbar: true, show: false,
    webPreferences: { ...seguro, backgroundThrottling: false }
  });
  barra.setAlwaysOnTop(true, 'screen-saver');
  barra.setIgnoreMouseEvents(true, { forward: true });
  barra.loadFile(daqui('..', 'visual', 'barra.html'));
  // com a tela ampliada, ela nasce um pouco maior que o pedido
  barra.once('ready-to-show', () => { encaixa(); barra.showInactive(); });
  for (const mudou of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(mudou, () => { tela = telaCerta(); encaixa(); });
  const vigia = setInterval(confereMouse, 125);
  barra.once('closed', () => clearInterval(vigia));
}

// com um programa de administrador na frente, o Windows para de contar à janela onde está o mouse.
// Por isso o programa também olha, e avisa a barrinha quando ela está com a posição errada
let mouseFora = false;
function confereMouse() {
  const m = screen.getCursorScreenPoint(), j = barra.getBounds(), x = m.x - j.x, y = m.y - j.y;
  const dentro = x >= 0 && y >= 0 && x < j.width && y < j.height;
  if (!dentro && mouseFora) return;
  mouseFora = !dentro;
  const onde = dentro ? [x, y] : [-1, -1];
  barra.webContents.executeJavaScript(`{ const b = window.barra; if (b && b.mouse && !(Math.abs(b.mx - ${onde[0]}) <= 1 && Math.abs(b.my - ${onde[1]}) <= 1)) b.mouse(${onde}); }`).catch(() => {});
}

// ---------- o ícone da barra de tarefas ----------
let mostra = { sinal: 'dormindo', tema: 'mar', frase: 'Camarote' }, giro, passo = 0;
const imagens = new Map();
// cada desenho é lido uma vez só. "escuro" e "claro" são as cores da barra de tarefas
function desenho(nome) {
  const arquivo = daqui('..', 'icones', 'bandeja', nativeTheme.shouldUseDarkColorsForSystemIntegratedUI ? 'escuro' : 'claro', mostra.tema, nome + '.ico');
  if (!imagens.has(arquivo)) imagens.set(arquivo, nativeImage.createFromPath(arquivo));
  return imagens.get(arquivo);
}
function pintaIcone() {
  const { ms, nomes } = quadros(mostra.sinal, nova), troca = () => bandeja.setImage(desenho(nomes[passo++ % nomes.length]));
  clearInterval(giro);
  troca();
  if (ms) giro = setInterval(troca, ms);
  bandeja.setToolTip(mostra.frase + (nova ? '\nSaiu uma versão nova' : ''));
}
function poeIcone() {
  mostra.tema = escolhas.tema;
  bandeja = new Tray(desenho(mostra.sinal));
  pintaIcone();
  nativeTheme.on('updated', pintaIcone);
  // clicar no ícone com o painel aberto tira o foco dele antes: ele fecha, e este mesmo clique o abriria de novo.
  // Meio segundo cobre também quem segura o botão um pouco mais
  bandeja.on('click', () => { if (aberto) fechaPainel(); else if (Date.now() - fechouEm > 500) abrePainel(); });
  // no clique duplo, o segundo clique também tira o foco do painel: ele volta
  bandeja.on('double-click', abrePainel);
}

// ---------- o painel ----------
// ao fechar, ele só se esconde, e sai da memória um minuto depois. Fechar de vez com um tema ainda em preparo congela
// a barrinha por vários segundos, e é logo que o programa começa que a pessoa mais abre e fecha o painel
let aberto = false, pronto = false, fechouEm = 0, altura, icone, despedida;
function abrePainel() {
  clearTimeout(despedida);
  aberto = true;
  // alguém pode ter tirado os avisos da configuração por fora
  if (ligacao.conectado && !configuracao.ligada()) { ligacao.conectado = false; manda(); }
  // só ao abrir: com o ícone na caixinha da setinha, o Windows muda a resposta quando ela fecha, e o painel pularia
  icone = bandeja.getBounds();
  if (painel) return poePainel();
  pronto = false;
  painel = new BrowserWindow({ width: 372, height: 300, transparent: true, frame: false, resizable: false, skipTaskbar: true, show: false, webPreferences: seguro });
  painel.loadFile(daqui('..', 'visual', 'painel.html'));
  painel.on('blur', fechaPainel);
  // o desenho só ouve o Esc com algum botão em foco, e ao abrir nenhum está
  painel.webContents.on('before-input-event', (_e, tecla) => { if (tecla.type === 'keyDown' && tecla.key === 'Escape') fechaPainel(); });
  painel.once('closed', () => { painel = null; aberto = false; });
}
// a altura é ele quem diz, e muda conforme o que mostra
function poePainel() {
  if (!aberto || !pronto) return;
  painel.setBounds(ondeAbre(icone, screen.getDisplayNearestPoint(icone).workArea, 372, altura));
  // por cima de tudo, senão a caixinha da setinha e a barrinha cobrem um pedaço dele. Sem o "pop-up-menu", ele fica atrás delas
  painel.setAlwaysOnTop(true, 'pop-up-menu');
  painel.show();
}
function fechaPainel() {
  if (!aberto) return;
  aberto = false;
  fechouEm = Date.now();
  // fechado com o Esc, ele ainda está com o teclado. Fora de cima de tudo, o próximo da fila é o programa de antes
  if (painel.isFocused()) { painel.setAlwaysOnTop(false); painel.blur(); }
  painel.hide();
  despedida = setTimeout(() => painel?.destroy(), 60000);
}

// ---------- o que as janelas pedem ----------
ipcMain.on('acao', (evento, a) => {
  if (a.tipo === 'pronta') {
    evento.sender.send('dados', { ...dados(), lugar: escolhas.lugar, borda: escolhas.borda });
    // o painel só aparece depois de se arrumar com esses dados, senão pisca "Falta conectar" antes
    if (a.janela === 'painel') evento.sender.executeJavaScript('0').then(() => { pronto = true; poePainel(); }).catch(() => {});
  }
  else if (a.tipo === 'mouse') {
    // o Windows conta o mouse à barrinha mesmo quando ele está em outra janela, por cima dela
    if (a.sobre && olheiro.windows.tapada()) naBarra('mouse(-1, -1)');
    else if (a.sobre) barra.setIgnoreMouseEvents(false);
    else barra.setIgnoreMouseEvents(true, { forward: true });
  }
  else if (a.tipo === 'situacao') { mostra = a; pintaIcone(); }
  // arrastando, a janela cresce até a barra de tarefas. Quando a barrinha gruda em cima, ela volta a ter 600 de altura
  else if (a.tipo === 'levando') { levando = a.valor; encaixa(); }
  else if (a.tipo === 'passou') passaDeMonitor();
  else if (a.tipo === 'lugar' || a.tipo === 'tema' || a.tipo === 'abreComWindows') {
    const onde = a.tipo === 'lugar' && { borda: a.borda, tela: tela.id === screen.getPrimaryDisplay().id ? 0 : tela.id };
    if (!escolhas.guarda({ [a.tipo]: a.valor, ...onde })) console.error('Não deu para guardar as escolhas em ' + escolhas.arquivo);
    if (a.tipo === 'abreComWindows') abreComWindows();
    if (a.tipo !== 'lugar') manda();
  }
  else if (a.tipo === 'painel') abrePainel();
  else if (a.tipo === 'alturaPainel') { altura = a.valor; poePainel(); }
  else if (a.tipo === 'fecharPainel') fechaPainel();
  else if (a.tipo === 'atualizar') instalaNova();
  else if (a.tipo === 'sair') app.quit();
  else if (a.tipo === 'conectar') conecta();
  else if (a.tipo === 'desconectar') desconecta();
  else if (!estado.acao(a) && (a.tipo === 'abrir' || a.tipo === 'abrirClaude')) {
    // sem o número da conversa, como no terminal, abre só o aplicativo
    const conversa = estado.sessoes.get(a.sessao)?.conversa;
    shell.openExternal('claude://' + (conversa ? 'claude.ai/epitaxy/' + conversa : ''));
  }
});

// é assim que o desinstalador chama, antes de apagar os arquivos: tira o que pusemos fora da nossa pasta e fecha, sem abrir janela
if (process.argv.includes('--desconectar')) {
  configuracao.desliga();
  app.setLoginItemSettings({ openAtLogin: false });
  app.exit();
}
// um só por vez: abrir de novo mostra o painel do que já está aberto. Quando é o Windows que abre de novo, não: ao ligar o computador
// ele demora até meio minuto, e a pessoa pode ter aberto pelo atalho antes
else if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, args) => { if (!args.includes(NO_INICIO)) abrePainel(); });
  app.whenReady().then(() => {
    escolhas = new Escolhas(path.join(app.getPath('userData'), 'escolhas.json'));
    estado.limites = escolhas.limites;
    abreBarra();
    poeIcone();
    porta = abrePorta();
    porta.catch(() => {}); // quem conta à pessoa é o conecta
    setInterval(() => olheiro.olha(), 200);
    setInterval(() => estado.tique(), 1000);
    // já estava conectado: confere se os avisos batem com a porta e com esta versão do programa
    if (configuracao.ligada()) conecta();
    // só o programa instalado se atualiza. Antes, apaga o instalador da última vez, que ainda pode estar acabando
    if (app.isPackaged) {
      fs.rm(pastaNova, { recursive: true, force: true, maxRetries: 9, retryDelay: 1000 }, () => {});
      procuraNova();
      setInterval(procuraNova, 3600000);
    }
    // na primeira vez, o painel abre sozinho e pede para conectar
    if (escolhas.primeiraVez) abrePainel();
  });
}
