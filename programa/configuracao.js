// Farol Widget: põe e tira os nossos avisos no arquivo de configuração do Claude. O que entra e o que sai é conta de
// avisos.js; aqui se lê, se guarda a cópia e se grava.
//
//   const configuracao = new Configuracao();       // ~/.claude/settings.json, ou a pasta de CLAUDE_CONFIG_DIR
//   configuracao.ligada();                         // os nossos avisos estão lá?
//   configuracao.liga({ porta, segredo });         // devolve '' ou o problema, em palavras simples
//   configuracao.desliga();                        // idem
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { isDeepStrictEqual: igual } = require('node:util');
const { execFileSync } = require('node:child_process');
const { comAvisos, semAvisos, ligado, leVariavel, CURL } = require('./avisos.js');

const PROBLEMA = {
  semClaude: 'Não achei o Claude Code neste computador. Use a aba Code do Claude uma vez e tente de novo.',
  estragado: 'O arquivo de configuração do Claude está com um erro de escrita, e não mexi nele. Conserte o settings.json, na pasta .claude, e tente de novo.',
  naoGrava: 'Não consegui gravar na configuração do Claude. Tente de novo daqui a pouco.'
};

function entende(bytes) {
  const texto = bytes.toString('utf8').replace(/^\uFEFF/, ''), config = texto.trim() ? JSON.parse(texto) : {};
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new SyntaxError('não é uma configuração');
  return config;
}

const curlLeVariavel = () => { try { return leVariavel(execFileSync(CURL, ['--version'], { windowsHide: true, timeout: 3000 }).toString()); } catch { return false; } };

class Configuracao {
  constructor(pasta = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')) {
    this.pasta = pasta;
    this.arquivo = path.join(pasta, 'settings.json');
    this.copia = this.arquivo + '.antes-do-farol';
  }

  // bytes é null quando o arquivo ainda não existe
  le() {
    let bytes;
    try { bytes = fs.readFileSync(this.arquivo); } catch (e) { if (e.code !== 'ENOENT') throw e; return { bytes: null, config: {} }; }
    return { bytes, config: entende(bytes) };
  }
  // grava ao lado e só então troca: se a luz cair no meio, o arquivo antigo continua inteiro. Um atalho continua sendo atalho
  poe(conteudo) {
    const alvo = fs.existsSync(this.arquivo) ? fs.realpathSync(this.arquivo) : this.arquivo;
    try { fs.writeFileSync(alvo + '.novo', conteudo); fs.renameSync(alvo + '.novo', alvo); } catch (e) { fs.rmSync(alvo + '.novo', { force: true }); throw e; }
  }

  ligada() { try { return ligado(this.le().config); } catch { return false; } }

  liga(opcoes) {
    if (!fs.existsSync(this.pasta)) return PROBLEMA.semClaude;
    return this.tenta(() => {
      const { bytes, config } = this.le(), nova = comAvisos(config, { variavel: curlLeVariavel(), ...opcoes }).config;
      if (igual(nova, config)) return;
      // a cópia é de antes de a gente mexer: com os nossos avisos dentro, não serviria para voltar atrás
      if (bytes && !ligado(config)) fs.writeFileSync(this.copia, bytes);
      this.poe(JSON.stringify(nova, null, 2) + '\n');
    });
  }

  desliga() {
    return this.tenta(() => {
      const { config } = this.le(), resto = semAvisos(config);
      if (igual(resto, config)) return;
      const copia = fs.existsSync(this.copia) ? fs.readFileSync(this.copia) : null;
      // ninguém mexeu em mais nada: volta letra por letra ao que era
      if (copia && igual(resto, entende(copia))) { this.poe(copia); fs.rmSync(this.copia); }
      else if (!copia && !Object.keys(resto).length) fs.rmSync(this.arquivo);
      else this.poe(JSON.stringify(resto, null, 2) + '\n');
    });
  }

  tenta(faz) { try { faz(); return ''; } catch (e) { return e instanceof SyntaxError ? PROBLEMA.estragado : PROBLEMA.naoGrava; } }
}

module.exports = { Configuracao };
