// Camarote: descobre no GitHub se saiu versão nova e baixa o instalador dela. Quem avisa a pessoa e instala é principal.js.
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ULTIMA = 'https://api.github.com/repos/luucasviana/camarote-agentes-ia/releases/latest';

// da resposta do GitHub, só o que serve para atualizar. null quando não há nada mais novo que a versão atual
function novidade(resposta, atual) {
  const versao = /^v?(\d+\.\d+\.\d+)$/.exec(resposta?.tag_name)?.[1];
  const exe = resposta?.assets?.find((a) => a.name.endsWith('.exe')), soma = /^sha256:([0-9a-f]{64})$/.exec(exe?.digest)?.[1];
  if (!versao || !soma || versao.localeCompare(atual, 'en', { numeric: true }) <= 0) return null;
  return { versao, endereco: exe.browser_download_url, tamanho: exe.size, soma };
}

// a pasta é só dele e começa vazia, porque um instalador carrega o que encontrar ao lado. "busca" é o fetch de quem chama.
// O arquivo só é devolvido se for igual ao publicado
async function baixa({ endereco, tamanho, soma }, pasta, busca, aoAndar) {
  fs.rmSync(pasta, { recursive: true, force: true });
  fs.mkdirSync(pasta, { recursive: true });
  const arquivo = path.join(pasta, 'instalador.exe'), conta = createHash('sha256');
  const resposta = await busca(endereco, { signal: AbortSignal.timeout(30 * 60000) });
  if (!resposta.ok) throw new Error('O GitHub respondeu ' + resposta.status);
  let veio = 0, disse = 0;
  await fs.promises.writeFile(arquivo, (async function* () {
    for await (const parte of resposta.body) {
      conta.update(parte);
      veio += parte.length;
      const agora = Math.floor(100 * veio / tamanho);
      if (agora !== disse) aoAndar(disse = agora);
      yield parte;
    }
  })());
  if (conta.digest('hex') !== soma) { fs.rmSync(arquivo); throw new Error('O instalador não chegou inteiro'); }
  return arquivo;
}

module.exports = { ULTIMA, novidade, baixa };
