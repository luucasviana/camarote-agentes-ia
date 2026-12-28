// Camarote: o ícone da barra de tarefas e o lugar das janelas. Aqui só se calcula quais desenhos ele mostra, onde o painel abre
// e que pedaço da tela a janela da barrinha ocupa.
// Quem mexe no ícone e nas janelas é principal.js.

// os arquivos de cada sinal, na ordem, e de quanto em quanto tempo um troca pelo outro. Com versão nova, entra a bolinha laranja,
// menos em "chamando" e "pronto": a deles fica no mesmo canto, fala do Claude e passa logo
function quadros(sinal, nova) {
  const fim = nova ? '-nova' : '';
  if (sinal === 'trabalhando') return { ms: 130, nomes: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => 'trabalhando-' + n + fim) };
  if (sinal === 'chamando') return { ms: 600, nomes: ['chamando-1', 'chamando-2'] };
  return { ms: 0, nomes: [sinal === 'pronto' ? sinal : sinal + fim] };
}

// o painel fica centrado no ícone, mas sempre dentro da área livre da tela e a 8 px dela. Como o ícone está na barra
// de tarefas, isso já encosta o painel nela, esteja ela embaixo, em cima ou de lado
function ondeAbre(icone, area, width, height) {
  const cabe = (meio, tamanho, inicio, espaco) => Math.round(Math.max(inicio + 8, Math.min(inicio + espaco - tamanho - 8, meio - tamanho / 2)));
  // sem saber onde o ícone está, vale o canto de baixo, à direita
  const i = icone.width ? icone : { x: area.x + area.width, y: area.y + area.height, width: 0, height: 0 };
  const x = cabe(i.x + i.width / 2, width, area.x, area.width);
  // na caixinha da setinha, o ícone está dentro da área livre: o painel fica acima dele, ou abaixo se não couber
  if (icone.width && i.x >= area.x && i.y >= area.y && i.x + i.width <= area.x + area.width && i.y + i.height <= area.y + area.height) {
    const acima = i.y - 8 - height;
    return { x, y: acima >= area.y + 8 ? acima : i.y + i.height + 8, width, height };
  }
  return { x, y: cabe(i.y + i.height / 2, height, area.y, area.height), width, height };
}

// a janela da barrinha tem a largura do monitor, quase tudo transparente. Em cima, 600 de altura bastam: a luz do alerta usa esse espaço.
// Embaixo, ou enquanto a pessoa arrasta, ela desce até a barra de tarefas. O começo é sempre o mesmo, para a barrinha não piscar
// quando o tamanho muda, e sobra 1 ponto no fim: uma janela do tamanho exato do monitor, para o Windows, é um jogo
function ondeFica({ bounds: { x, y, width, height }, workArea }, inteira) {
  return { x, y, width, height: inteira ? Math.min(workArea.y + workArea.height, y + height - 1) - y : 600 };
}

module.exports = { quadros, ondeAbre, ondeFica };
