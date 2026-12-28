// Camarote: pergunta ao Windows que conversa a pessoa está vendo no aplicativo do Claude, em que monitor, e se ele está aberto.
// Olha o nome do programa que está na frente. Se for o Claude, lê também o título da janela, que traz o nome da conversa.
// Nunca o título de outro programa, nem o que está dentro de uma janela.
//
//   const olheiro = new Olheiro({ aoMudar, janela });   // janela(): o número da janela da barrinha, para comparar os monitores
//   setInterval(() => olheiro.olha(), 200);
//   olheiro.conversa;      // o nome da conversa aberta, com o Claude na frente. '' quando a pessoa está em outro lugar
//   olheiro.aqui;          // essa janela do Claude está no mesmo monitor que a barrinha
//   olheiro.windows.tapada(); // outra janela cobre a barrinha bem onde o mouse está
//   olheiro.aberto;        // existe algum Claude aberto, no aplicativo ou no terminal. null: não dá para saber
const path = require('node:path');

const SAIDA = 700; // ao sair da conversa, espera um instante: numa troca rápida de janela, a barrinha não pisca
const PROCESSOS = 5000; // de quanto em quanto tempo confere se ele está aberto

function doWindows(nossa) {
  const koffi = require('koffi'), user = koffi.load('user32.dll'), kernel = koffi.load('kernel32.dll');
  const frente = user.func('intptr __stdcall GetForegroundWindow()'), dono = user.func('uint32 __stdcall GetWindowThreadProcessId(intptr janela, _Out_ uint32* processo)');
  const titulo = user.func('int __stdcall GetWindowTextW(intptr janela, _Out_ uint16_t* texto, int tamanho)'), monitor = user.func('intptr __stdcall MonitorFromWindow(intptr janela, uint32 senao)'), MAIS_PERTO = 2;
  const PONTO = koffi.struct({ x: 'int32', y: 'int32' }), mouse = user.func('__stdcall', 'GetCursorPos', 'bool', [koffi.out(koffi.pointer(PONTO))]), noPonto = user.func('__stdcall', 'WindowFromPoint', 'intptr', [PONTO]);
  const vizinha = user.func('intptr __stdcall GetWindow(intptr janela, uint32 qual)'), inteira = user.func('intptr __stdcall GetAncestor(intptr janela, uint32 qual)'), estilo = user.func('int32 __stdcall GetWindowLongW(intptr janela, int qual)');
  const onde = () => { const p = { x: 0, y: 0 }; mouse(p); return p; }, porCima = (j) => !!(estilo(j, -20) & 8); // WS_EX_TOPMOST
  const todos = kernel.func('bool __stdcall K32EnumProcesses(_Out_ uint32* lista, uint32 bytes, _Out_ uint32* usados)');
  const abre = kernel.func('void* __stdcall OpenProcess(uint32 acesso, bool herda, uint32 processo)'), fecha = kernel.func('bool __stdcall CloseHandle(void* processo)');
  const caminho = kernel.func('bool __stdcall QueryFullProcessImageNameW(void* processo, uint32 formato, _Out_ uint16_t* texto, _Inout_ uint32* tamanho)');
  const texto = Buffer.alloc(2048), SO_O_NOME = 0x1000; // PROCESS_QUERY_LIMITED_INFORMATION: o menor acesso que existe
  const claude = (id) => {
    const p = id && abre(SO_O_NOME, false, id);
    if (!p) return false;
    const n = [texto.length / 2], ok = caminho(p, 0, texto, n);
    fecha(p);
    return ok && path.win32.basename(texto.toString('utf16le', 0, n[0] * 2)).toLowerCase() === 'claude.exe';
  };
  return {
    naFrente: () => {
      const j = frente(), id = [0]; dono(j, id);
      return claude(id[0]) ? { titulo: texto.toString('utf16le', 0, titulo(j, texto, texto.length / 2) * 2), aqui: monitor(j, MAIS_PERTO) === monitor(nossa(), MAIS_PERTO) } : null;
    },
    // onde o mouse está, outra janela cobre a barrinha: o painel, a caixinha da setinha, o menu do volume, o calendário.
    // Das janelas que ficam sempre por cima, como a barrinha, só não cobrem as que vêm depois dela na fila
    tapada: (ponto = onde()) => {
      const j = inteira(noPonto(ponto), 2);
      if (!j || !porCima(j)) return false;
      for (let k = nossa(), n = 0; k && n < 500 && porCima(k); k = vizinha(k, 2), n++) if (k === j) return false;
      return true;
    },
    aberto: () => { const lista = new Uint32Array(8192), usados = [0]; return todos(lista, lista.byteLength, usados) ? lista.subarray(0, usados[0] / 4).some(claude) : null; }
  };
}
// sem a peça do Windows, a barrinha avisa sempre
function comCuidado(nossa) { try { return doWindows(nossa); } catch (e) { console.error('Não deu para perguntar ao Windows sobre a janela da frente: ' + e.message); return { naFrente: () => null, tapada: () => false, aberto: () => null }; } }
// "Arrumar o login — Claude". Na tela inicial, o título é só "Claude"
const nomeEm = (titulo) => (titulo.match(/^(.+) — Claude$/s) || ['', ''])[1];

class Olheiro {
  constructor({ aoMudar = () => {}, janela = () => 0, windows = comCuidado(janela), agora = Date.now } = {}) { Object.assign(this, { aoMudar, windows, agora, conversa: '', aqui: false, aberto: null, saiu: 0, conferiu: -Infinity }); }

  olha() {
    const t = this.agora(), { conversa, aqui, aberto } = this, claude = this.windows.naFrente(), nome = claude ? nomeEm(claude.titulo) : '';
    if (nome) Object.assign(this, { conversa: nome, aqui: claude.aqui, saiu: 0 });
    else if (this.conversa) { this.saiu ||= t; if (t - this.saiu >= SAIDA) Object.assign(this, { conversa: '', aqui: false }); }
    if (t - this.conferiu >= PROCESSOS) { this.conferiu = t; this.aberto = this.windows.aberto(); }
    if (this.conversa !== conversa || this.aqui !== aqui || this.aberto !== aberto) this.aoMudar();
  }
}

module.exports = { Olheiro };
