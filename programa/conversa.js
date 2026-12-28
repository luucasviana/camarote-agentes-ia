// Camarote: descobre, no arquivo da conversa, o que nenhum aviso conta: que a pessoa já decidiu um pedido na tela do Claude,
// qual limite acabou e como a conversa se chama. São detalhes internos do Claude, que podem mudar. Se mudarem, o cartão só demora
// mais para sair, a barrinha deixa de dizer que o limite acabou e chama também na conversa que já está aberta.
const fs = require('node:fs');

const tamanho = (arquivo) => { try { return fs.statSync(arquivo).size; } catch { return 0; } };
// o que entrou no arquivo depois de "desde"
function novidade(arquivo, desde) {
  let f;
  try {
    f = fs.openSync(arquivo, 'r');
    const b = Buffer.alloc(Math.max(0, tamanho(arquivo) - desde));
    return b.toString('utf8', 0, fs.readSync(f, b, 0, b.length, desde));
  } catch { return ''; } finally { if (f !== undefined) fs.closeSync(f); }
}

// devolve uma função que diz se o comando de número "uso" já foi decidido. O PostToolUse só chega quando ele acaba, mas o Claude anota
// quando ele começa ("call-started") e o resultado de quem levou um "não"
function espia(arquivo) {
  const desde = tamanho(arquivo);
  let visto = desde;
  return (uso) => {
    const t = tamanho(arquivo);
    if (t === visto) return false;
    visto = t;
    const novo = novidade(arquivo, desde);
    return novo.includes('"toolUseId":"' + uso + '"') || novo.includes('"tool_use_id":"' + uso + '"');
  };
}

// os outros tipos são o limite de um modelo só: a pessoa troca de modelo e continua
const LIMITES = { seven_day: 'semana', five_hour: 'cinco' };
const fim = (arquivo) => novidade(arquivo, Math.max(0, tamanho(arquivo) - 65536));
// o último limite que acabou nesta conversa, no formato de docs/2-dados.md
function limiteAcabou(arquivo) {
  const anotado = fim(arquivo).match(/"quotaLimits":\{[^{}]*\}/g);
  if (!anotado) return null;
  try {
    const { rateLimitType, resetsAt } = JSON.parse('{' + anotado.at(-1) + '}').quotaLimits, qual = LIMITES[rateLimitType];
    return qual ? { [qual]: { usado: 100, zera: (resetsAt || 0) * 1000 } } : null;
  } catch { return null; }
}

// o nome da conversa, o mesmo que aparece no título da janela do Claude. Ele repete a anotação de tempos em tempos: está sempre perto do fim
function comoChama(arquivo) {
  const anotado = fim(arquivo).match(/"customTitle":"(?:[^"\\]|\\.)*"/g);
  try { return anotado ? JSON.parse('{' + anotado.at(-1) + '}').customTitle : ''; } catch { return ''; }
}

module.exports = { espia, limiteAcabou, comoChama };
