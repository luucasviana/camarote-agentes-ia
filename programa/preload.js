// Farol Widget: a ponte entre o programa e as janelas. O outro lado dela é visual/js/ligacao.js.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('programa', {
  aoReceber: (fn) => ipcRenderer.on('dados', (_evento, dados) => fn(dados)),
  envia: (acao) => ipcRenderer.send('acao', acao)
});
