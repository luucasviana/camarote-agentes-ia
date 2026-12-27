// Farol Widget: a ponte entre o desenho e o programa.
//
// O programa coloca na janela um objeto chamado "programa" (no Electron, pelo preload), com duas funções:
//   programa.aoReceber((dados) => ...)   chama a função toda vez que algo muda no Claude
//   programa.envia(acao)                 recebe o que a pessoa fez
// Aberto direto no navegador, sem programa nenhum, o desenho aparece parado, esperando dados.
function ligaPrograma(peca, nome) {
  window[nome] = peca;
  const p = window.programa;
  if (!p) return peca;
  peca.aoAgir = (acao) => p.envia(acao);
  p.aoReceber((dados) => peca.recebe(dados));
  p.envia({ tipo: 'pronta', janela: nome });
  peca.apresenta();
  return peca;
}
