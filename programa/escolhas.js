// Camarote: guarda no computador o que a pessoa escolheu.
//
//   const escolhas = new Escolhas(caminho);
//   escolhas.tema;                       // o que está valendo
//   escolhas.guarda({ tema: 'campo' });  // muda só isso. Devolve false se não deu para gravar
//   escolhas.primeiraVez;                // true quando não havia nada guardado
const fs = require('node:fs');

// cada escolha: o que vale no começo e o que é aceito
const CAMPOS = {
  tema: ['mar', (v) => ['mar', 'campo', 'motor'].includes(v)],
  lugar: [0, (v) => typeof v === 'number' && v > -0.5 && v < 0.5],
  borda: ['cima', (v) => ['cima', 'baixo'].includes(v)],
  // o número que o Windows dá ao monitor. 0 é o principal
  tela: [0, Number.isSafeInteger],
  abreComWindows: [true, (v) => typeof v === 'boolean'],
  // por onde o Claude fala com o programa. Sorteados na primeira vez
  porta: [0, (v) => Number.isInteger(v) && v > 1023 && v < 65536],
  segredo: ['', (v) => typeof v === 'string' && /^[0-9a-f]{48}$/.test(v)],
  // o último limite conhecido, no formato de docs/2-dados.md
  limites: [null, (v) => typeof v === 'object' && [v?.semana, v?.cinco].every((q) => !q || (q.usado >= 0 && q.zera >= 0))]
};

class Escolhas {
  constructor(arquivo) {
    this.arquivo = arquivo;
    this.primeiraVez = true;
    for (const k in CAMPOS) this[k] = CAMPOS[k][0];
    try { this.troca(JSON.parse(fs.readFileSync(arquivo, 'utf8'))); this.primeiraVez = false; } catch { /* primeira vez ou arquivo estragado: começa do zero */ }
  }
  troca(novas) { for (const k in CAMPOS) if (CAMPOS[k][1](novas[k])) this[k] = novas[k]; }

  guarda(novas) {
    this.troca(novas);
    const tudo = {}; for (const k in CAMPOS) tudo[k] = this[k];
    // grava ao lado e só então troca: se a luz cair no meio, o arquivo antigo continua inteiro
    try { fs.writeFileSync(this.arquivo + '.novo', JSON.stringify(tudo)); fs.renameSync(this.arquivo + '.novo', this.arquivo); return true; } catch { return false; }
  }
}

module.exports = { Escolhas };
