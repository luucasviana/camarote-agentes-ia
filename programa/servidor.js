// Farol Widget: o servidorzinho que ouve o Claude Code. Só atende este computador, e só quem sabe o segredo.
const http = require('node:http');

const TEMPO_DO_PEDIDO = 600000; // o mesmo "timeout" do PEDIDO em avisos.js
const MAIOR = 8 * 1024 * 1024;

function abreServidor({ porta = 0, segredo, estado }) {
  const servidor = http.createServer((req, res) => {
    const fim = (codigo, corpo = '', tipo = 'application/json') => { if (res.writableEnded || res.destroyed) return; res.writeHead(codigo, { 'content-type': tipo + '; charset=utf-8' }); res.end(corpo); };
    // página da internet sempre manda Origin: nenhuma pode falar aqui
    if (req.method !== 'POST' || req.headers['x-farol'] !== segredo || req.headers.origin) { req.resume(); return fim(403); }
    const partes = []; let tamanho = 0;
    req.on('data', (p) => { tamanho += p.length; if (tamanho > MAIOR) req.destroy(); else partes.push(p); });
    req.on('end', () => {
      let j; try { j = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { return fim(400); }
      // vira um link: só passa o que tem cara de conversa
      if (j) j.conversa = /^local_[\w-]{1,80}$/.test(req.headers['x-conversa']) ? req.headers['x-conversa'] : '';
      if (req.url === '/evento') { fim(200); return estado.evento(j); }
      if (req.url === '/limites') return fim(200, estado.limite(j), 'text/plain');
      if (req.url !== '/pedido') return fim(404);
      if (!j || !j.session_id) return fim(200);
      // a resposta fica esperando a pessoa. Vazia quer dizer: decida na tela do Claude
      const chegou = Date.now(); let respondeu = false;
      const id = estado.pedido(j, (corpo) => { respondeu = true; fim(200, corpo ? JSON.stringify(corpo) : ''); });
      res.on('close', () => { if (!respondeu) estado.caiu(id, Date.now() - chegou > TEMPO_DO_PEDIDO - 2000); });
    });
  });
  servidor.requestTimeout = 0; servidor.headersTimeout = 20000; servidor.keepAliveTimeout = 5000;
  return new Promise((ok, erro) => { servidor.once('error', erro); servidor.listen(porta, '127.0.0.1', () => { servidor.off('error', erro); ok({ porta: servidor.address().port, fecha: () => { servidor.close(); servidor.closeAllConnections(); } }); }); });
}

module.exports = { abreServidor };
