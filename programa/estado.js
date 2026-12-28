// Camarote: transforma os avisos do Claude Code nos dados que a barrinha mostra.
// Não sabe nada de janela, de rede nem de arquivo. As regras estão em docs/3-conexao.md.
//
//   const estado = new Estado({ aoMudar: () => mandaParaAsJanelas(estado.dados()) });
//   estado.evento(aviso);                 // chegou um AVISO
//   estado.pedido(aviso, responde);       // chegou um PEDIDO: responde(corpo) devolve a decisão ao Claude
//   estado.acao(acao);                    // a pessoa fez algo na barrinha
//   estado.limite(linhaDeStatus);         // chegou a linha de status
//   estado.tique();                       // uma vez por segundo

const MIN = 60000;
const TEMPO = { terminouComOutras: 2 * MIN, terminouSozinha: 10 * MIN, semNoticia: 15 * MIN, atraso: 3000 }; // atraso: o máximo que um aviso demora para chegar, o "-m 3" de avisos.js

const texto = (v) => (typeof v === 'string' ? v : '');
const base = (caminho) => texto(caminho).split(/[\\/]+/).filter(Boolean).pop() || '';
// no aplicativo, a sessão pode rodar numa cópia de trabalho com nome sorteado: vale a pasta do projeto
const projeto = (cwd) => base(texto(cwd).replace(/[\\/]\.claude[\\/]worktrees[\\/].*$/, '')) || 'Claude';
// o Claude pode estar numa pasta de dentro do projeto. O nome da pasta onde ele guarda a conversa diz qual é a do projeto
function raiz(cwd, conversa) {
  const marca = texto(conversa).split(/[\\/]+/).at(-2);
  for (let p = texto(cwd), acima; p; p = acima) { if (p.replace(/[^a-zA-Z0-9]/g, '-') === marca) return p; acima = p.replace(/[\\/]+[^\\/]*$/, ''); if (acima === p) break; }
  return '';
}
const minuscula = (s) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const site = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'um site'; } };
const conexao = (nome) => nome.split('__')[1]?.replace(/_/g, ' ') || 'uma conexão';

// "rodando os testes": o que a sessão está fazendo agora
function fazendo(ferramenta, dados = {}) {
  const arquivo = base(dados.file_path || dados.notebook_path);
  if (ferramenta === 'Bash' || ferramenta === 'PowerShell') return minuscula(texto(dados.description).trim()) || 'rodando um comando';
  if (['Edit', 'Write', 'NotebookEdit'].includes(ferramenta)) return arquivo ? 'alterando ' + arquivo : 'alterando um arquivo';
  if (ferramenta === 'Read') return arquivo ? 'lendo ' + arquivo : 'lendo um arquivo';
  if (ferramenta === 'Grep' || ferramenta === 'Glob') return 'procurando nos arquivos';
  if (ferramenta === 'WebSearch') return 'pesquisando na internet';
  if (ferramenta === 'WebFetch') return 'lendo ' + site(dados.url);
  if (ferramenta === 'Agent' || ferramenta === 'Task') return 'trabalhando com ajudantes';
  if (['TodoWrite', 'TaskCreate', 'TaskUpdate'].includes(ferramenta)) return 'organizando as tarefas';
  if (ferramenta.startsWith('mcp__')) return 'usando ' + conexao(ferramenta);
  return 'trabalhando';
}

// o que o cartão mostra. O comando vai sempre inteiro: a descrição é escrita pelo próprio Claude e pode não contar tudo
function cartao(ferramenta, dados = {}) {
  const permissao = (titulo, comando) => ({ tipo: 'permissao', titulo, comando });
  if (ferramenta === 'AskUserQuestion') {
    const p = Array.isArray(dados.questions) ? dados.questions : [], uma = p.length === 1 && !p[0].multiSelect, opcoes = uma ? (p[0].options || []).map((o) => o.label) : [];
    return { tipo: 'pergunta', titulo: p.length > 1 ? 'São ' + p.length + ' perguntas para você.' : texto(p[0]?.question) || 'O Claude quer saber uma coisa', opcoes: opcoes.length >= 2 && opcoes.length <= 4 ? opcoes : [] };
  }
  if (ferramenta === 'Bash' || ferramenta === 'PowerShell') return permissao(texto(dados.description).trim() || 'Rodar um comando', texto(dados.command));
  if (ferramenta === 'Write') return permissao('Criar ou trocar um arquivo', texto(dados.file_path));
  if (ferramenta === 'Edit' || ferramenta === 'NotebookEdit') return permissao('Alterar um arquivo', texto(dados.file_path || dados.notebook_path));
  if (ferramenta === 'WebFetch') return permissao('Abrir um site', texto(dados.url));
  if (ferramenta === 'ExitPlanMode') return { ...permissao('Aprovar o plano', ''), podePermitir: false, podeNegar: false };
  return permissao('Usar ' + (ferramenta.startsWith('mcp__') ? conexao(ferramenta) : ferramenta), JSON.stringify(dados, null, 2));
}

// primeira frase da resposta do Claude, sem símbolos de formatação
function resumo(t) {
  const limpo = texto(t).replace(/```[\s\S]*?```/g, ' ').replace(/^\s*(#+|[-*>]|\d+\.)\s+/gm, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]+/g, '').trim();
  const linha = limpo.split('\n').map((l) => l.trim()).find(Boolean) || '', frase = (linha.match(/^.{12,}?[.!?](?=\s|$)/u) || [linha])[0];
  return [...frase].length > 90 ? [...frase].slice(0, 89).join('').trimEnd() + '…' : frase.replace(/\.$/, '');
}

// a conversa parou só para esperar: quando o ajudante acabar, ela continua sozinha
const ajudando = (e) => Array.isArray(e.background_tasks) && e.background_tasks.some((b) => b && ['subagent', 'workflow'].includes(b.type) && b.status === 'running');

const chave = (agente, ferramenta, dados) => [agente || '', ferramenta, dados].join('|');
const decisao = (d) => ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: d } });

class Estado {
  constructor({ aoMudar = () => {}, agora = Date.now, espia = () => () => false, limiteAcabou = () => null, comoChama = () => '' } = {}) {
    Object.assign(this, { espia, limiteAcabou, comoChama }); // conversa.js
    this.aoMudar = aoMudar;
    this.agora = agora;
    this.sessoes = new Map();
    this.pedidos = [];
    this.limites = null;
    this.conta = 0;
  }

  // qualquer aviso de uma sessão desconhecida cria a sessão: ela já estava aberta quando o programa ligou
  sessao(e) {
    let s = this.sessoes.get(e.session_id);
    if (!s) { s = { id: e.session_id, estado: 'parada', fazendo: '', desde: this.agora(), acabou: new Set(), usos: new Map() }; this.sessoes.set(s.id, s); }
    s.sinal = this.agora();
    const certa = raiz(e.cwd, e.transcript_path);
    if (certa) s.pasta = projeto(certa); else if (e.cwd && !s.pasta) s.pasta = projeto(e.cwd);
    if (e.conversa) s.conversa = e.conversa;
    if (e.session_title) s.titulo = texto(e.session_title);
    if (e.transcript_path) s.arquivo = e.transcript_path;
    this.batiza(s);
    return s;
  }
  // como a conversa se chama na tela do Claude
  batiza(s) { s.naTela = this.comoChama(s.arquivo) || s.naTela; }
  // o id da sessão que tem esse nome na tela do Claude. Na dúvida, com duas de mesmo nome, nenhuma
  comNome(nome) { const S = nome ? [...this.sessoes.values()].filter((s) => s.naTela === nome) : []; return S.length === 1 ? S[0].id : null; }

  evento(e) {
    if (!e || !e.session_id) return;
    const nome = e.hook_event_name;
    if (nome === 'SessionEnd') { this.tira(e.session_id); this.sessoes.delete(e.session_id); return this.aoMudar(); }
    const s = this.sessao(e), t = this.agora(), velho = e.prompt_id && s.acabou.has(e.prompt_id);
    const comeca = () => { if (s.estado !== 'trabalhando') { s.desde = t; s.estado = 'trabalhando'; } };
    const para = (estado) => { s.estado = estado; if (e.prompt_id) s.acabou.add(e.prompt_id); if (s.acabou.size > 50) s.acabou.delete(s.acabou.values().next().value); s.usos.clear(); this.tira(s.id); };
    // o pedido não traz o número do comando: só este aviso traz, com o mesmo conteúdo
    if (nome === 'PreToolUse') s.usos.set(chave(e.agent_id, e.tool_name, JSON.stringify(e.tool_input)), e.tool_use_id);
    // chega também no meio do trabalho, quando uma tarefa em segundo plano termina: aí o tempo continua contando
    if (nome === 'UserPromptSubmit') {
      comeca(); s.fazendo = 'lendo o seu pedido';
      // tentou de novo: pode ter comprado mais. Se não, o aviso de limite chega outra vez
      const resta = (q) => (q && q.usado < 100 ? q : null), l = this.limites;
      if (l) this.limites = { semana: resta(l.semana), cinco: resta(l.cinco) };
    }
    // os avisos chegam fora de ordem: depois do fim, nada daquela mensagem volta a contar
    else if (nome === 'PreToolUse' && !velho) { comeca(); if (e.tool_name !== 'AskUserQuestion') s.fazendo = fazendo(texto(e.tool_name), e.tool_input); }
    else if (nome === 'PostToolUse' || nome === 'PostToolUseFailure') {
      // a pessoa respondeu no próprio Claude
      const dados = JSON.stringify(e.tool_input), igual = (p) => p.sessao === s.id && p.ferramenta === e.tool_name && (p.dados === dados || e.tool_name === 'AskUserQuestion');
      this.pedidos.filter(igual).forEach((p) => p.responde(null)); this.pedidos = this.pedidos.filter((p) => !igual(p));
      if (!velho) comeca();
    }
    // acabou um passo inteiro: tudo o que ele pedia já foi decidido no próprio Claude. O "não" do aplicativo só chega assim.
    // Cada ajudante tem os seus passos, e o de um não decide o pedido do outro. Pedido novo que não é deste passo fica: o aviso pode ter chegado atrasado
    else if (nome === 'PostToolBatch') {
      const feitos = new Set((Array.isArray(e.tool_calls) ? e.tool_calls : []).map((c) => c && c.tool_use_id).filter(Boolean));
      this.tira(s.id, (p) => p.agente === (e.agent_id || '') && (feitos.has(this.uso(p)) || t - p.quando > TEMPO.atraso));
      for (const [k, uso] of s.usos) if (feitos.has(uso)) s.usos.delete(k);
    }
    else if (nome === 'Notification') { if (!this.pedidos.some((p) => p.sessao === s.id)) this.entra(s, { tipo: 'permissao', titulo: 'O Claude precisa de você nesta conversa', comando: '', podePermitir: false, podeNegar: false }, '', '', () => {}); }
    else if (nome === 'Stop' && ajudando(e)) { this.tira(s.id, (p) => !p.agente); comeca(); s.fazendo = 'trabalhando com ajudantes'; }
    else if (nome === 'Stop') { const levou = t - s.desde; para('terminou'); s.desde = t; s.levou = levou; s.resumo = resumo(e.last_assistant_message); }
    else if (nome === 'StopFailure' || nome === 'Interrupt') { para('parada'); if (e.error === 'rate_limit') s.semCota = e.transcript_path; }
    this.aoMudar();
  }

  // guarda o pedido até a pessoa decidir. "responde" é chamada uma vez só, com o corpo ou com null para deixar para a conversa
  pedido(e, responde) {
    const s = this.sessao(e);
    if (s.estado !== 'trabalhando') { s.estado = 'trabalhando'; s.desde = this.agora(); }
    const p = this.entra(s, cartao(texto(e.tool_name), e.tool_input), texto(e.tool_name), JSON.stringify(e.tool_input), responde);
    p.entrada = e.tool_input;
    p.agente = e.agent_id || '';
    p.decidiu = this.espia(e.transcript_path);
    this.aoMudar();
    return p.id;
  }
  entra(s, cartaz, ferramenta, dados, responde) {
    let foi = false;
    const p = { id: 'p' + ++this.conta + '-' + this.agora(), sessao: s.id, agente: '', quando: this.agora(), ferramenta, dados, cartaz, responde: (corpo) => { if (!foi) { foi = true; responde(corpo); } } };
    this.pedidos.push(p);
    return p;
  }
  uso(p) { const s = this.sessoes.get(p.sessao); return s && s.usos.get(chave(p.agente, p.ferramenta, p.dados)); }
  // sem dizer quais, tira os da sessão inteira
  tira(sessao, quais = () => true) { const sai = (p) => p.sessao === sessao && quais(p); this.pedidos.filter(sai).forEach((p) => p.responde(null)); this.pedidos = this.pedidos.filter((p) => !sai(p)); }
  // a decisão agora é só na tela do Claude: o cartão continua avisando, sem os botões
  soNaConversa(id) {
    const p = this.pedidos.find((q) => q.id === id);
    if (!p) return;
    p.responde(null);
    p.cartaz = { ...p.cartaz, podePermitir: false, podeNegar: false, ...(p.cartaz.opcoes ? { opcoes: [] } : {}) };
    this.aoMudar();
  }
  // a ligação do pedido caiu. Antes do tempo, a pessoa negou no terminal, interrompeu ou cancelou o ajudante; no fim do tempo, o Claude continua esperando na tela dele
  caiu(id, acabouOTempo) { if (acabouOTempo) return this.soNaConversa(id); this.pedidos = this.pedidos.filter((p) => p.id !== id); this.aoMudar(); }

  // devolve true quando a ação era daqui
  acao(a) {
    const p = this.pedidos.find((q) => q.id === a.pedido), s = this.sessoes.get(a.sessao);
    const fim = (corpo) => { if (!p) return; this.pedidos = this.pedidos.filter((q) => q !== p); p.responde(corpo); this.aoMudar(); };
    if (a.tipo === 'permitir') fim(decisao({ behavior: 'allow' }));
    else if (a.tipo === 'negar') fim(decisao({ behavior: 'deny', message: 'A pessoa negou este pedido. Procure outro caminho ou pergunte o que ela prefere.' }));
    else if (a.tipo === 'responder') { if (p) fim(decisao({ behavior: 'allow', updatedInput: { questions: p.entrada.questions, answers: { [p.entrada.questions[0].question]: a.resposta } } })); }
    else if (a.tipo === 'visto') { if (this.viu(a.sessao)) this.aoMudar(); }
    // abrir a conversa é com o programa; aqui só a decisão volta para lá
    else if (a.tipo === 'abrir') { if (p) this.soNaConversa(p.id); return false; }
    else return false;
    return true;
  }

  // devolve a frase que aparece no rodapé do terminal
  limite(j) {
    const r = (j && j.rate_limits) || {}, le = (q) => (q && q.used_percentage >= 0 ? { usado: q.used_percentage, zera: q.resets_at ? q.resets_at * 1000 : 0 } : null);
    if (j && j.session_id && j.session_name) { const s = this.sessoes.get(j.session_id); if (s && s.titulo !== j.session_name) { s.titulo = j.session_name; this.aoMudar(); } }
    const semana = le(r.seven_day), cinco = le(r.five_hour);
    if (semana || cinco) { this.limites = { semana: semana || (this.limites && this.limites.semana) || null, cinco: cinco || (this.limites && this.limites.cinco) || null }; this.aoMudar(); }
    const l = this.dados().limites;
    return l ? [l.semana && 'semana ' + Math.round(l.semana.usado) + '%', l.cinco && '5 horas ' + Math.round(l.cinco.usado) + '%'].filter(Boolean).join(', ') : '';
  }

  // "terminou" não fica para sempre. "Trabalhando" sem notícia também não: quem interrompe só o ajudante não gera aviso nenhum
  tique() {
    const t = this.agora(), outras = [...this.sessoes.values()].some((s) => s.estado === 'trabalhando'), prazo = outras ? TEMPO.terminouComOutras : TEMPO.terminouSozinha;
    let mudou = false;
    for (const p of [...this.pedidos]) {
      // o começo do comando de um ajudante não é anotado
      const uso = !p.agente && this.uso(p);
      if (uso && p.decidiu(uso)) { this.tira(p.sessao, (q) => q === p); mudou = true; }
    }
    // o Claude pode trocar o nome da conversa com um aviso esperando
    for (const s of this.sessoes.values()) if (s.estado === 'terminou' || this.pedidos.some((p) => p.sessao === s.id)) { const antes = s.naTela; this.batiza(s); mudou ||= s.naTela !== antes; }
    for (const s of this.sessoes.values()) if (s.semCota) {
      const l = this.limiteAcabou(s.semCota);
      s.semCota = '';
      if (l) { this.limites = { ...this.limites, ...l }; mudou = true; }
    }
    for (const s of this.sessoes.values()) if ((s.estado === 'terminou' && t - s.desde > prazo) || (s.estado === 'trabalhando' && t - s.sinal > TEMPO.semNoticia)) { s.estado = 'parada'; mudou = true; }
    if (mudou) this.aoMudar();
  }
  // a pessoa está vendo esta conversa: se terminou, ela já viu. Devolve true quando mudou algo
  viu(id) { const s = this.sessoes.get(id); if (!s || s.estado !== 'terminou') return false; s.estado = 'parada'; return true; }
  // nenhum processo do Claude aberto: as sessões que sobraram foram fechadas à força
  claudeFechou() { if (!this.sessoes.size) return; [...this.sessoes.keys()].forEach((id) => this.tira(id)); this.sessoes.clear(); this.aoMudar(); }

  // o que vai para as janelas, no formato de docs/2-dados.md
  dados() {
    const t = this.agora(), vistos = new Map(), S = [...this.sessoes.values()], repete = (p) => S.filter((s) => (s.pasta || 'Claude') === p).length > 1;
    const vale = (q) => (q && (!q.zera || q.zera > t) ? q : null), semana = vale(this.limites && this.limites.semana), cinco = vale(this.limites && this.limites.cinco);
    return {
      sessoes: S.map((s) => {
        const pasta = s.pasta || 'Claude', n = (vistos.get(pasta) || 0) + 1; vistos.set(pasta, n);
        // duas sessões na mesma pasta: o título ajuda a separar; sem título, um número
        const nome = !repete(pasta) ? pasta : s.titulo ? pasta + ': ' + s.titulo : n > 1 ? pasta + ' ' + n : pasta;
        return { id: s.id, nome, estado: s.estado, fazendo: s.fazendo, desde: s.desde, ...(s.estado === 'terminou' ? { levou: s.levou, resumo: s.resumo } : {}) };
      }),
      pedidos: this.pedidos.map((p) => ({ id: p.id, sessao: p.sessao, quando: p.quando, ...p.cartaz })),
      limites: semana || cinco ? { semana, cinco } : null
    };
  }
}

module.exports = { Estado, fazendo, cartao, resumo, projeto };
