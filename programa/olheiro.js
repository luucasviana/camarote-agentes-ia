// Farol Widget: pergunta ao Windows se o Claude está na frente e se ele está aberto.
// Só olha o nome do programa. Nunca o título da janela, nem o que está nela.
//
//   const olheiro = new Olheiro({ aoMudar });
//   setInterval(() => olheiro.olha(), 200);
//   olheiro.naFrente;      // a janela da frente é a do aplicativo do Claude
//   olheiro.aberto;        // existe algum Claude aberto, no aplicativo ou no terminal. null: não dá para saber
const path = require('node:path');

const SAIDA = 700; // ao sair do Claude, espera um instante: numa troca rápida de janela, a barrinha não pisca
const PROCESSOS = 5000; // de quanto em quanto tempo confere se ele está aberto

function doWindows() {
  const koffi = require('koffi'), user = koffi.load('user32.dll'), kernel = koffi.load('kernel32.dll');
  const janela = user.func('void* __stdcall GetForegroundWindow()'), dono = user.func('uint32 __stdcall GetWindowThreadProcessId(void* janela, _Out_ uint32* processo)');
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
    naFrente: () => { const id = [0]; dono(janela(), id); return claude(id[0]); },
    aberto: () => { const lista = new Uint32Array(8192), usados = [0]; return todos(lista, lista.byteLength, usados) ? lista.subarray(0, usados[0] / 4).some(claude) : null; }
  };
}
// sem a peça do Windows, a barrinha avisa sempre
function comCuidado() { try { return doWindows(); } catch (e) { console.error('Não deu para perguntar ao Windows sobre a janela da frente: ' + e.message); return { naFrente: () => false, aberto: () => null }; } }

class Olheiro {
  constructor({ aoMudar = () => {}, windows = comCuidado(), agora = Date.now } = {}) { Object.assign(this, { aoMudar, windows, agora, naFrente: false, aberto: null, saiu: 0, conferiu: -Infinity }); }

  olha() {
    const t = this.agora(), { naFrente, aberto } = this;
    if (this.windows.naFrente()) { this.naFrente = true; this.saiu = 0; }
    else if (this.naFrente) { this.saiu ||= t; if (t - this.saiu >= SAIDA) this.naFrente = false; }
    if (t - this.conferiu >= PROCESSOS) { this.conferiu = t; this.aberto = this.windows.aberto(); }
    if (this.naFrente !== naFrente || this.aberto !== aberto) this.aoMudar();
  }
}

module.exports = { Olheiro };
