// Confere as peças da ligação, as escolhas guardadas e a conta das janelas, sem abrir nada e sem mexer no Claude: node programa/testes.js
const { Estado, fazendo, cartao, resumo, projeto } = require('./estado.js');
const { comAvisos, semAvisos, ligado, leVariavel } = require('./avisos.js');
const { abreServidor } = require('./servidor.js');
const { Escolhas } = require('./escolhas.js');
const { Configuracao } = require('./configuracao.js');
const { Olheiro } = require('./olheiro.js');
const { quadros, ondeAbre, ondeFica } = require('./bandeja.js');
const { espia, limiteAcabou, comoChama } = require('./conversa.js');
const { novidade, baixa } = require('./atualizacao.js');
const assert = require('node:assert'), http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');

let n=0; const ok=(t,f)=>{f();n++;console.log('ok  ' + t)};

ok('nome do projeto',()=>{assert.equal(projeto('C:\\Users\\ana\\Loja 1.0'),'Loja 1.0');
  assert.equal(projeto('C:\\Users\\ana\\Blog\\.claude\\worktrees\\zen-keller-1a2b'),'Blog');
  assert.equal(projeto('/home/a/b/'),'b');
  assert.equal(projeto(undefined),'Claude')});

ok('o que está fazendo',()=>{assert.equal(fazendo('Bash',{description:'Roda os testes'}),'roda os testes');
  assert.equal(fazendo('Bash',{description:'NPM install'}),'NPM install');
  assert.equal(fazendo('Edit',{file_path:'C:\\a\\b\\tela.tsx'}),'alterando tela.tsx');
  assert.equal(fazendo('WebFetch',{url:'https://www.exemplo.com/a?b'}),'lendo exemplo.com');
  assert.equal(fazendo('mcp__claude_ai__gmail',{}),'usando claude ai')});

ok('resumo',()=>{assert.equal(resumo('Pronto. **Instalei** tudo.'),'Pronto. Instalei tudo');
  assert.equal(resumo('## Resultado\n\n- Arrumei o [calendário](http://x) e as cores. Falta conferir.'),'Resultado');
  assert.equal(resumo(''),'');
  assert.ok([...resumo('a'.repeat(300))].length<=90)});

ok('cartões',()=>{assert.deepEqual(cartao('ExitPlanMode',{plan:'x'}).podePermitir,false);
  assert.deepEqual(cartao('AskUserQuestion',{questions:[{question:'q',options:[{label:'a'},{label:'b'}],multiSelect:true}]}).opcoes,[]);
  assert.equal(cartao('AskUserQuestion',{questions:[{question:'a',options:[]},{question:'b',options:[]}]}).titulo,'São 2 perguntas para você.');
  assert.equal(cartao('Bash',{command:'rm -rf /',description:'Limpar'}).comando,'rm -rf /')});
let t=1000; const E=()=>new Estado({agora:()=>t}), ev=(nome,x={})=>({session_id:'s1',cwd:'/p/Loja',prompt_id:'m1',hook_event_name:nome,...x});

ok('ciclo de uma sessão',()=>{const e=E();
  e.evento(ev('SessionStart',{prompt_id:undefined}));
  assert.equal(e.dados().sessoes[0].estado,'parada');
  e.evento(ev('UserPromptSubmit'));
  t += 5000;
  e.evento(ev('PreToolUse',{tool_name:'Read',tool_input:{file_path:'/a/b.js'}}));
  assert.equal(e.dados().sessoes[0].fazendo,'lendo b.js');
  t += 5000;
  e.evento(ev('Stop',{last_assistant_message:'Tudo certo por aqui.'}));let s=e.dados().sessoes[0];
  assert.equal(s.estado,'terminou');
  assert.equal(s.levou,10000);
  assert.equal(s.resumo,'Tudo certo por aqui');
  e.evento(ev('PostToolUse',{tool_name:'Read',tool_input:{}}));
  e.evento(ev('PreToolUse',{tool_name:'Read',tool_input:{}}));
  assert.equal(e.dados().sessoes[0].estado,'terminou','aviso atrasado não ressuscita');
  t += 11*60000;e.tique();
  assert.equal(e.dados().sessoes[0].estado,'parada');
  e.evento(ev('UserPromptSubmit',{prompt_id:'m2'}));
  assert.equal(e.dados().sessoes[0].estado,'trabalhando');
  e.evento(ev('SessionEnd'));
  assert.equal(e.dados().sessoes.length,0)});

ok('aviso automático no meio do trabalho não zera o tempo', () => {
  const e = E(), s = () => e.dados().sessoes[0];
  e.evento(ev('UserPromptSubmit')); const comecou = s().desde;
  t += 60000; e.evento(ev('UserPromptSubmit', { prompt_id: 'm2' }));
  assert.equal(s().desde, comecou);
  e.evento(ev('Stop', { prompt_id: 'm2' })); assert.equal(s().levou, 60000);
  t += 5000; e.evento(ev('UserPromptSubmit', { prompt_id: 'm3' })); assert.equal(s().desde, t);
});

ok('nome do projeto, com o Claude trabalhando numa pasta de dentro', () => {
  const casa = 'C:\\Users\\ana\\', guardada = (p) => casa + '.claude\\projects\\' + p + '\\x.jsonl', aviso = (e, cwd, p) => { e.evento(ev('PreToolUse', { cwd, transcript_path: guardada(p), tool_name: 'Read' })); return e.dados().sessoes[0].nome; };
  assert.equal(aviso(E(), casa + 'Loja 1.0', 'C--Users-ana-Loja-1-0'), 'Loja 1.0');
  assert.equal(aviso(E(), casa + 'Loja 1.0\\site\\imagens', 'C--Users-ana-Loja-1-0'), 'Loja 1.0');
  assert.equal(aviso(E(), casa + 'Loja\\.claude\\worktrees\\feliz-123\\site', 'C--Users-ana-Loja--claude-worktrees-feliz-123'), 'Loja');
  const e = E();
  assert.equal(aviso(e, 'C:\\outra', 'C--Users-ana-Loja'), 'outra', 'fora do projeto, é o que dá para saber');
  assert.equal(aviso(e, casa + 'Loja', 'C--Users-ana-Loja'), 'Loja', 'acerta quando ele volta');
  assert.equal(aviso(e, 'C:\\outra', 'C--Users-ana-Loja'), 'Loja', 'e não erra de novo');
});

// a conversa que a pessoa está vendo no Claude é achada pelo nome, e só ela fica quieta
const chamadas = (nomes) => { const e = new Estado({ agora: () => t, comoChama: (arquivo) => nomes[arquivo] || '' }); for (const id of Object.keys(nomes)) { e.evento(ev('UserPromptSubmit', { session_id: id, transcript_path: id })); e.evento(ev('Stop', { session_id: id, transcript_path: id })); } return e; };
ok('o que terminou só é visto na conversa que a pessoa abriu', () => {
  const e = chamadas({ a: 'Loja virtual', x: 'Blog novo' });
  e.viu(e.comNome('Loja virtual'));
  assert.deepEqual(e.dados().sessoes.map((s) => s.estado), ['parada', 'terminou']);
  e.viu(e.comNome('')); e.viu(e.comNome('Outra conversa')); e.viu(null);
  assert.equal(e.dados().sessoes[1].estado, 'terminou', 'sem saber qual é, nada muda');
});

ok('a conversa aberta: na dúvida, nenhuma', () => {
  assert.equal(chamadas({ a: 'Loja', x: 'Blog' }).comNome('Blog'), 'x');
  assert.equal(chamadas({ a: 'Loja', x: 'Loja' }).comNome('Loja'), null, 'duas com o mesmo nome');
  assert.equal(chamadas({ a: '', x: '' }).comNome(''), null, 'sem nome');
});

ok('a conversa mudou de nome com um aviso esperando', () => {
  const nomes = { a: 'Nova conversa' }, e = chamadas(nomes);
  nomes.a = 'Arrumar o login'; assert.equal(e.comNome('Arrumar o login'), null);
  e.tique(); assert.equal(e.comNome('Arrumar o login'), 'a');
  nomes.a = ''; e.tique(); assert.equal(e.comNome('Arrumar o login'), 'a', 'sem achar o nome, vale o último');
});

ok('o nome da conversa sai do fim do arquivo dela', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'camarote-')), a = path.join(pasta, 'x.jsonl'), linha = (nome) => JSON.stringify({ type: 'custom-title', customTitle: nome, sessionId: 's' }) + '\n';
  try {
    assert.equal(comoChama(a), '', 'ainda sem arquivo'); assert.equal(comoChama(undefined), '');
    fs.writeFileSync(a, linha('Antiga') + JSON.stringify({ type: 'user', message: linha('"mentira"') }) + '\n' + linha('Loja "nova" \\ água') + JSON.stringify({ type: 'user', message: 'o texto cita ' + linha('Outra') }) + '\n');
    assert.equal(comoChama(a), 'Loja "nova" \\ água', 'vale o último anotado, e não o que alguém escreveu na conversa');
    fs.appendFileSync(a, 'x'.repeat(70000)); assert.equal(comoChama(a), '', 'só lê o fim');
  } finally { fs.rmSync(pasta, { recursive: true }); }
});

ok('duas sessões na mesma pasta',()=>{const e=E();
  e.evento(ev('SessionStart'));
  e.evento(ev('SessionStart',{session_id:'s2'}));
  assert.deepEqual(e.dados().sessoes.map(s=>s.nome),['Loja','Loja 2']);e.limite({session_id:'s2',session_name:'arrumar login'});
  assert.deepEqual(e.dados().sessoes.map(s=>s.nome),['Loja','Loja: arrumar login'])});

ok('pedido respondido no claude sai da barrinha',()=>{const e=E();let r='nada';e.pedido(ev('PermissionRequest',{tool_name:'Bash',tool_input:{command:'x'}}),(c)=>{r=c});
  assert.equal(e.dados().pedidos.length,1);
  e.evento(ev('PostToolUse',{tool_name:'Bash',tool_input:{command:'y'}}));
  assert.equal(e.dados().pedidos.length,1,'outra ação não tira');
  e.evento(ev('PostToolUse',{tool_name:'Bash',tool_input:{command:'x'}}));
  assert.equal(e.dados().pedidos.length,0);
  assert.equal(r,null)});

// no fim do passo o conteúdo vem escrito de outro jeito (testado com Edit e AskUserQuestion): só o número do comando serve
const usa = (e, tool_use_id, x, responde = () => {}) => { const d = { tool_name: 'Edit', tool_input: { file_path: 'a.js', replace_all: false }, ...x }; e.evento(ev('PreToolUse', { ...d, tool_use_id })); e.pedido(ev('PermissionRequest', d), responde); };
const acabaPasso = (e, tool_use_id, x) => e.evento(ev('PostToolBatch', { tool_calls: [{ tool_name: 'Edit', tool_input: { replace_all: false, file_path: 'a.js' }, tool_use_id }], ...x })), quantos = (e) => e.dados().pedidos.length;

ok('negar ou dispensar no próprio Claude também tira o pedido, e só o de quem era', () => {
  assert.ok(comAvisos({}, { porta: 5, segredo: 'z' }).config.hooks.PostToolBatch, 'o Claude só conta se a gente pedir');
  const e = E(), soltou = [], pede = (id, x) => usa(e, id, x, (corpo) => soltou.push([id, corpo]));
  pede('u1'); pede('u2', { agent_id: 'a1' }); pede('u3', { session_id: 's2' });
  acabaPasso(e, 'u9', { agent_id: 'a2' }); assert.equal(quantos(e), 3, 'outro ajudante terminou um passo dele');
  acabaPasso(e, 'u2', { agent_id: 'a1' }); assert.equal(quantos(e), 2); acabaPasso(e, 'u1'); assert.equal(quantos(e), 1);
  assert.deepEqual(soltou, [['u2', null], ['u1', null]], 'quem esperava a resposta é solto, sem decisão nenhuma');
});

ok('decidiu no Claude um comando demorado: o cartão sai já, sem esperar o comando acabar', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'camarote-')), transcript_path = path.join(pasta, 's1.jsonl'), anota = (x) => fs.appendFileSync(transcript_path, JSON.stringify(x) + '\n');
  try {
    const e = new Estado({ agora: () => t, espia }), soltou = [], tem = () => { e.tique(); return e.dados().pedidos.map((p) => p.comando); }, usa = (tool_use_id, command, x) => { e.evento(ev('PreToolUse', { tool_name: 'Bash', tool_input: { command }, tool_use_id, transcript_path, ...x })); e.pedido(ev('PermissionRequest', { tool_name: 'Bash', tool_input: { command }, transcript_path, ...x }), (corpo) => soltou.push(corpo)); };
    usa('u1', 'npm test'); assert.deepEqual(tem(), ['npm test'], 'conversa nova, ainda sem arquivo');
    anota({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'u1' }] } }); anota({ type: 'call-started', toolUseId: 'u0' }); assert.deepEqual(tem(), ['npm test'], 'o pedido em si e o começo de outro comando não decidem nada');
    anota({ type: 'call-started', toolUseId: 'u1' }); assert.deepEqual(tem(), []); assert.deepEqual(soltou, [null]);
    // o "não" para o primeiro de dois, com o segundo ainda esperando
    usa('u2', 'rm a'); anota({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'u2' }] } }); usa('u3', 'rm b'); assert.deepEqual(tem(), ['rm b']);
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
});

ok('aviso atrasado do passo anterior não apaga o pedido novo', () => {
  t = 1000; const e = E(); usa(e, 'u2'); t += 800; acabaPasso(e, 'u1'); assert.equal(quantos(e), 1, 'o Claude tentou a mesma coisa de novo, e ainda espera a decisão');
  // o aviso com o número pode se perder: um aviso não atrasa tanto, então o passo que acabou é o deste pedido
  t += 9000; acabaPasso(e, 'u3'); assert.equal(quantos(e), 0);
});

ok('conversa sem notícia nenhuma por 15 minutos deixa de contar como trabalhando', () => {
  t = 1000; const e = E(), estado = () => e.dados().sessoes[0].estado, passa = (min) => { t += min * 60000; e.tique(); return estado(); };
  e.evento(ev('PreToolUse', { tool_name: 'Bash', tool_input: { command: 'npm test' } })); assert.equal(passa(14), 'trabalhando', 'um comando pode levar 10 minutos calado');
  e.evento(ev('PostToolUse', { tool_name: 'Bash', tool_input: { command: 'npm test' } })); assert.equal(passa(14), 'trabalhando', 'cada notícia recomeça a espera'); assert.equal(passa(2), 'parada');
  e.evento(ev('PreToolUse', { tool_name: 'Bash', tool_input: { command: 'ls' } })); assert.equal(estado(), 'trabalhando', 'deu notícia, voltou');
});

ok('parar para esperar os ajudantes não é terminar, e os pedidos deles continuam', () => {
  const e = E(), pede = (nome, x) => e.pedido(ev('PermissionRequest', { tool_name: 'Bash', tool_input: { command: nome }, ...x }), () => {}), tem = () => e.dados().pedidos.map((p) => p.comando), s = () => e.dados().sessoes[0];
  e.evento(ev('UserPromptSubmit')); pede('principal'); pede('ajudante', { agent_id: 'a1' });
  e.evento(ev('Stop', { background_tasks: [{ id: 'a1', type: 'subagent', status: 'running' }] }));
  assert.deepEqual(tem(), ['ajudante']); assert.deepEqual([s().estado, s().fazendo], ['trabalhando', 'trabalhando com ajudantes']);
  e.evento(ev('PreToolUse', { agent_id: 'a1', tool_name: 'Read', tool_input: { file_path: 'C:/x/a.md' } })); assert.equal(s().fazendo, 'lendo a.md', 'o ajudante usa o mesmo número de mensagem');
  // programa que fica rodando ao fundo não segura a conversa
  e.evento(ev('Stop', { background_tasks: [{ id: 'b1', type: 'shell', status: 'running' }, { id: 'a1', type: 'subagent', status: 'completed' }] })); assert.equal(s().estado, 'terminou'); assert.deepEqual(tem(), []);
});

ok('notificação',()=>{const e=E();e.pedido(ev('PermissionRequest',{tool_name:'Bash',tool_input:{command:'x'}}),()=>{});
  e.evento(ev('Notification',{notification_type:'permission_prompt'}));
  assert.equal(e.dados().pedidos.length,1);const f=E();
  f.evento(ev('Notification',{notification_type:'elicitation_dialog'}));
  assert.equal(f.dados().pedidos[0].podePermitir,false);
  f.evento(ev('Stop',{last_assistant_message:'x'}));
  assert.equal(f.dados().pedidos.length,0)});

ok('abrir conversa devolve a decisão e tira os botões',()=>{const e=E();let r='nada',v=0;const id=e.pedido(ev('PermissionRequest',{tool_name:'Bash',tool_input:{command:'x'}}),(c)=>{r=c;v++});
  assert.equal(e.acao({tipo:'abrir',pedido:id,sessao:'s1'}),false);
  assert.equal(r,null);
  assert.equal(e.dados().pedidos[0].podePermitir,false);
  e.evento(ev('Interrupt'));
  assert.equal(v,1,'responde uma vez so');
  assert.equal(e.dados().pedidos.length,0)});

ok('limite',()=>{const e=E();
  assert.equal(e.limite({}),'');
  assert.equal(e.dados().limites,null);const f=e.limite({rate_limits:{seven_day:{used_percentage:41.2,resets_at:(t+1e6)/1000},five_hour:{used_percentage:23.5,resets_at:(t+1e5)/1000}}});
  assert.equal(f,'semana 41%, 5 horas 24%');
  t += 2e5;
  assert.equal(e.dados().limites.cinco,null);
  assert.equal(e.dados().limites.semana.usado,41.2)});

// no aplicativo o número do limite nunca chega. Só dá para saber quando ele acaba, por uma anotação na conversa
const comConversa = (faz) => { const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'camarote-')), transcript_path = path.join(pasta, 's1.jsonl'); try { faz(transcript_path, (x) => fs.appendFileSync(transcript_path, JSON.stringify(x) + '\n')); } finally { fs.rmSync(pasta, { recursive: true, force: true }); } };
const semCota = (rateLimitType, resetsAt) => ({ type: 'assistant', error: 'rate_limit', quotaLimits: { status: 'rejected', resetsAt, rateLimitType, upgradePaths: ['upgrade_plan'], isUsingOverage: false } });

ok('o limite acabou no aplicativo: diz qual foi e quando volta, até a pessoa tentar de novo', () => comConversa((transcript_path, anota) => {
  t = 1000; const e = new Estado({ agora: () => t, limiteAcabou }), falha = () => { e.evento(ev('StopFailure', { error: 'rate_limit', transcript_path })); e.tique(); return e.dados().limites; }, volta = 5000;
  assert.equal(falha(), null, 'sem anotação, não inventa');
  anota(semCota('seven_day_overage_included', volta)); assert.equal(falha(), null, 'acabou só o de um modelo: os outros continuam');
  anota(semCota('seven_day', volta)); anota({ type: 'user', message: { content: 'falando de "quotaLimits":{"rateLimitType":"five_hour"}' } });
  assert.deepEqual(falha(), { semana: { usado: 100, zera: volta * 1000 }, cinco: null });
  e.evento(ev('UserPromptSubmit', { prompt_id: 'm2' })); assert.equal(e.dados().limites, null, 'ela pode ter comprado mais. Se não, o aviso chega de novo');
  e.evento(ev('StopFailure', { error: 'overloaded', transcript_path })); e.tique(); assert.equal(e.dados().limites, null, 'outro erro não é limite');
  assert.ok(falha()); t = volta * 1000 + 1; assert.equal(e.dados().limites, null, 'voltou');
  anota({ quotaLimits: { rateLimitType: 'seven_day', resetsAt: '{' } }); fs.appendFileSync(transcript_path, '"quotaLimits":{quebrado}'); assert.equal(falha(), null, 'anotação que mudou de jeito não derruba o programa');
}));

ok('a pessoa tenta de novo: o limite que não acabou continua valendo', () => { t = 1000; const e = E(); e.limite({ rate_limits: { seven_day: { used_percentage: 41, resets_at: 9 }, five_hour: { used_percentage: 100, resets_at: 9 } } }); e.evento(ev('UserPromptSubmit')); assert.deepEqual(e.dados().limites, { semana: { usado: 41, zera: 9000 }, cinco: null }); });

ok('cada aviso diz de qual conversa do aplicativo veio', () => {
  const de = (x) => comAvisos({}, { porta: 5, segredo: 'z', ...x }).config.hooks, args = (h) => h.Stop[0].hooks[0].args, novo = args(de({ variavel: true })), pedido = de({}).PermissionRequest[0].hooks[0];
  assert.ok(novo.includes('--expand-header') && novo.indexOf('--expand-header') < novo.indexOf('--data-binary')); assert.equal(pedido.headers['X-Conversa'], '$CLAUDE_CODE_HOST_SESSION_ID'); assert.deepEqual(pedido.allowedEnvVars, ['CLAUDE_CODE_HOST_SESSION_ID']);
  // um curl antigo não conhece essas opções e sai com o código 2, que para o Claude quer dizer "bloqueie"
  assert.ok(!args(de({})).some((a) => /variable|expand/.test(a)));
});

ok('só usa a variável com um curl que sabe ler', () => { const v = (x) => leVariavel('curl ' + x + ' (Windows) libcurl/' + x); assert.deepEqual(['7.83.1', '8.2.1', '8.3.0', '8.23.0', '9.0.0'].map(v), [false, false, true, true, true]); assert.equal(leVariavel(''), false); });

ok('o último limite conhecido volta quando o programa abre de novo', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'camarote-')), a = path.join(pasta, 'e.json'), limites = { semana: { usado: 100, zera: 5 }, cinco: null };
  try {
    assert.equal(new Escolhas(a).limites, null); new Escolhas(a).guarda({ limites }); assert.deepEqual(new Escolhas(a).limites, limites);
    new Escolhas(a).guarda({ tema: 'campo' }); assert.deepEqual(new Escolhas(a).limites, limites, 'mudar o tema não esquece o limite');
    fs.writeFileSync(a, '{"limites":{"semana":{"usado":"x"}}}'); assert.equal(new Escolhas(a).limites, null); new Escolhas(a).guarda({ limites: null }); assert.equal(new Escolhas(a).limites, null);
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
});

ok('settings.json: acrescenta e devolve igual',()=>{const op={porta:5,segredo:'z'};for(const c of [{}, {model:'opus',permissions:{allow:['Bash(ls)']}}, {hooks:{Stop:[{hooks:[{type:'command',command:'meu.sh'}]}],PreToolUse:[{matcher:'Bash',hooks:[{type:'http',url:'http://x'}]}]},statusLine:{type:'command',command:'minha linha'}}, {hooks:{Notification:[{matcher:'',hooks:[{type:'command',command:'a'},{type:'command',command:'b'}]}]}}]){const antes=JSON.stringify(c),r=comAvisos(c,op);
  assert.equal(JSON.stringify(c),antes,'não mexe no original');
  assert.ok(ligado(r.config));
  assert.equal(r.linhaDaPessoa,!!c.statusLine);
  assert.equal(JSON.stringify(comAvisos(r.config,op).config),JSON.stringify(r.config),'duas vezes dá no mesmo');
  assert.deepEqual(semAvisos(r.config),c);
  assert.ok(!ligado(c))}
  const r=comAvisos({hooks:{Stop:[{hooks:[{type:'command',command:'meu.sh'}]}]}},op).config;
  assert.equal(r.hooks.Stop.length,2);
  assert.equal(r.hooks.Stop[0].hooks[0].command,'meu.sh')});

// o que a pessoa escolheu, guardado num arquivo
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'camarote-')), arquivo = path.join(pasta, 'escolhas.json');
process.on('exit', () => fs.rmSync(pasta, { recursive: true, force: true }));

ok('escolhas: na primeira vez, a barrinha fica no meio', () => { assert.equal(new Escolhas(arquivo).lugar, 0); });

ok('escolhas: fechar e abrir de novo, no mesmo lugar', () => {
  assert.equal(new Escolhas(arquivo).guarda({ lugar: -0.3125 }), true);
  assert.equal(new Escolhas(arquivo).lugar, -0.3125);
});

ok('escolhas: valor impossível não troca o que já estava guardado', () => {
  for (const lugar of [7, -0.5, 0.5, NaN, null, undefined, '0.2', {}]) new Escolhas(arquivo).guarda({ lugar });
  assert.equal(new Escolhas(arquivo).lugar, -0.3125);
});

ok('escolhas: em que monitor e em que beira a barrinha ficou', () => {
  const a = path.join(pasta, 'beira.json'), le = () => { const e = new Escolhas(a); return [e.borda, e.tela]; };
  assert.deepEqual(le(), ['cima', 0], 'no começo, em cima no monitor principal');
  new Escolhas(a).guarda({ borda: 'baixo', tela: 2528732444 }); assert.deepEqual(le(), ['baixo', 2528732444]);
  for (const [borda, tela] of [['meio', '2'], [null, NaN], [undefined, 1.5]]) new Escolhas(a).guarda({ borda, tela });
  assert.deepEqual(le(), ['baixo', 2528732444], 'valor impossível não troca o que já estava');
});

ok('escolhas: arquivo estragado começa do zero, sem travar', () => {
  for (const ruim of ['', '{"lugar":0.2', 'null', '[]', '7', '{"lugar":"esquerda"}', '{"lugar":7}', '{"lugar":null}']) {
    fs.writeFileSync(arquivo, ruim);
    assert.equal(new Escolhas(arquivo).lugar, 0, ruim);
  }
});

ok('escolhas: só a primeira vez é a primeira vez', () => {
  fs.rmSync(arquivo);
  const e = new Escolhas(arquivo);
  assert.equal(e.primeiraVez, true); e.guarda({});
  assert.equal(new Escolhas(arquivo).primeiraVez, false);
});

ok('escolhas: tema e chave do Windows também ficam, sem mexer no resto', () => {
  const e = new Escolhas(arquivo);
  assert.deepEqual([e.tema, e.lugar, e.abreComWindows], ['mar', 0, true]);
  e.guarda({ lugar: 0.25 }); e.guarda({ tema: 'motor' }); e.guarda({ abreComWindows: false });
  e.guarda({ tema: 'floresta', abreComWindows: 'sim' });
  const f = new Escolhas(arquivo);
  assert.deepEqual([f.tema, f.lugar, f.abreComWindows], ['motor', 0.25, false]);
});

ok('escolhas: o arquivo da etapa 1, só com o lugar, continua valendo', () => {
  fs.writeFileSync(arquivo, '{"lugar":0.2}');
  const e = new Escolhas(arquivo);
  assert.deepEqual([e.tema, e.lugar, e.primeiraVez], ['mar', 0.2, false]);
});

ok('escolhas: sem conseguir gravar, avisa e continua', () => {
  const e = new Escolhas(path.join(pasta, 'não existe', 'escolhas.json'));
  assert.equal(e.guarda({ lugar: 0.1 }), false);
  assert.equal(e.lugar, 0.1);
});

ok('escolhas: a porta e o segredo da ligação também ficam', () => {
  const segredo = 'a1'.repeat(24); fs.rmSync(arquivo, { force: true });
  let e = new Escolhas(arquivo); assert.deepEqual([e.porta, e.segredo], [0, '']);
  e.guarda({ porta: 50123, segredo }); e.guarda({ tema: 'campo' });
  e = new Escolhas(arquivo); e.guarda({ porta: 80, segredo: 'x" & calc' });
  assert.deepEqual([e.porta, e.segredo, e.tema], [50123, segredo, 'campo']);
});

// o arquivo de configuração do Claude, sempre numa pasta de mentira
const op = { porta: 50123, segredo: 'z' }, casaDoClaude = (texto) => { const p = fs.mkdtempSync(path.join(pasta, 'claude-')); if (texto !== undefined) fs.writeFileSync(path.join(p, 'settings.json'), texto); return new Configuracao(p); };
const letras = (c) => fs.readFileSync(c.arquivo).toString('latin1'), tem = (c) => fs.readdirSync(c.pasta).sort();

ok('configuração: ligar guarda uma cópia, e desligar devolve letra por letra', () => {
  // jeitos de escrever que um JSON.stringify não devolveria: recuo, fim de linha do Windows, marca no começo, sem linha no fim
  for (const texto of ['{\n  "model": "opus"\n}\n', '{\r\n    "tema" : "ção",\r\n    "hooks":{"Stop":[{"hooks":[{"type":"command","command":"meu.sh"}]}]}}', '\ufeff{"env":{}}', '{}', '']) {
    const c = casaDoClaude(texto), antes = letras(c);
    assert.equal(c.ligada(), false);
    assert.equal(c.liga(op), ''); assert.equal(c.ligada(), true);
    assert.equal(fs.readFileSync(c.copia).toString('latin1'), antes); assert.ok(JSON.parse(fs.readFileSync(c.arquivo, 'utf8')).hooks.PermissionRequest);
    assert.equal(c.desliga(), ''); assert.equal(c.ligada(), false);
    assert.equal(letras(c), antes); assert.deepEqual(tem(c), ['settings.json'], 'sem sobras');
  }
});

ok('configuração: se o arquivo não existia, ele deixa de existir', () => {
  const c = casaDoClaude(); assert.equal(c.liga(op), ''); assert.deepEqual(tem(c), ['settings.json']);
  assert.equal(c.desliga(), ''); assert.deepEqual(tem(c), []);
});

ok('configuração: o que a pessoa mudou enquanto estava ligado fica', () => {
  const c = casaDoClaude('{"model":"opus"}'); c.liga(op);
  const agora = JSON.parse(fs.readFileSync(c.arquivo, 'utf8')); agora.model = 'sonnet'; agora.hooks.Stop.push({ hooks: [{ type: 'command', command: 'novo.sh' }] }); fs.writeFileSync(c.arquivo, JSON.stringify(agora));
  assert.equal(c.desliga(), '');
  assert.deepEqual(JSON.parse(fs.readFileSync(c.arquivo, 'utf8')), { model: 'sonnet', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'novo.sh' }] }] } });
  assert.deepEqual(tem(c), ['settings.json', 'settings.json.antes-do-camarote'], 'a cópia de antes continua ao lado');
});

ok('configuração: mudou a porta, os avisos acompanham e a cópia continua sendo a de antes', () => {
  const c = casaDoClaude('{"model":"opus"}'); c.liga(op); c.liga({ ...op, porta: 50999 });
  const texto = fs.readFileSync(c.arquivo, 'utf8'); assert.ok(texto.includes(':50999/') && !texto.includes(':50123/'));
  assert.equal(fs.readFileSync(c.copia, 'utf8'), '{"model":"opus"}');
  const antes = fs.statSync(c.arquivo).mtimeMs; c.liga({ ...op, porta: 50999 }); assert.equal(fs.statSync(c.arquivo).mtimeMs, antes, 'sem novidade, nem encosta no arquivo');
  c.desliga(); assert.equal(fs.readFileSync(c.arquivo, 'utf8'), '{"model":"opus"}');
});

ok('configuração: com erro de escrita no arquivo, avisa e não mexe', () => {
  for (const texto of ['{"model":"opus",}', '[]', 'null', '"oi"']) {
    const c = casaDoClaude(texto); assert.match(c.liga(op), /erro de escrita/); assert.equal(c.ligada(), false); assert.match(c.desliga(), /erro de escrita/);
    assert.equal(letras(c), texto); assert.deepEqual(tem(c), ['settings.json']);
  }
});

ok('configuração: sem conseguir gravar, avisa e o arquivo continua inteiro', () => {
  const c = casaDoClaude('{"model":"opus"}'); fs.chmodSync(c.arquivo, 0o444);
  assert.match(c.liga(op), /gravar/); assert.equal(letras(c), '{"model":"opus"}'); assert.ok(!tem(c).some((f) => f.endsWith('.novo')));
  fs.chmodSync(c.arquivo, 0o666);
});

ok('configuração: sem o Claude Code no computador, avisa e não cria nada', () => {
  const p = path.join(pasta, 'sem-claude'), c = new Configuracao(p); assert.match(c.liga(op), /Não achei/); assert.equal(fs.existsSync(p), false); assert.equal(c.ligada(), false);
});

ok('configuração: respeita a pasta que a pessoa escolheu para o Claude', () => {
  const antes = process.env.CLAUDE_CONFIG_DIR;
  try { process.env.CLAUDE_CONFIG_DIR = 'D:\\meu claude'; assert.equal(new Configuracao().arquivo, path.join('D:\\meu claude', 'settings.json')); delete process.env.CLAUDE_CONFIG_DIR; assert.equal(new Configuracao().arquivo, path.join(os.homedir(), '.claude', 'settings.json')); }
  finally { if (antes === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = antes; }
});

// quem olha a janela da frente
const olha = (windows) => { let t = 0; const o = new Olheiro({ windows, agora: () => t, aoMudar: () => { o.vezes = (o.vezes || 0) + 1; } }); return Object.assign(o, { passa: (ms) => { for (let i = 0; i < ms; i += 200) { t += 200; o.olha(); } } }); };
const claude = (titulo, aqui = true) => ({ titulo, aqui });
ok('olheiro: entrar numa conversa vale na hora; sair, só depois de um instante', () => {
  let frente = null; const o = olha({ naFrente: () => frente, aberto: () => true }), ve = () => [o.conversa, o.aqui];
  o.passa(400); assert.deepEqual(ve(), ['', false]);
  frente = claude('Loja virtual — Claude'); o.passa(200); assert.deepEqual(ve(), ['Loja virtual', true]);
  frente = null; o.passa(600); frente = claude('Loja virtual — Claude'); o.passa(200); frente = null; o.passa(600); assert.deepEqual(ve(), ['Loja virtual', true], 'numa troca rápida, nada muda');
  o.passa(400); assert.deepEqual(ve(), ['', false]);
});

ok('olheiro: trocar de conversa dentro do Claude', () => {
  let frente = claude('Loja — Claude'); const o = olha({ naFrente: () => frente, aberto: () => true });
  o.passa(400); const vezes = o.vezes; frente = claude('Blog — Claude — Claude'); o.passa(200); assert.deepEqual([o.conversa, o.vezes], ['Blog — Claude', vezes + 1]);
  // a tela inicial não é uma conversa. No meio de uma troca, ela pode aparecer por um instante
  frente = claude('Claude'); o.passa(600); assert.equal(o.conversa, 'Blog — Claude'); o.passa(400); assert.equal(o.conversa, '');
});

ok('olheiro: sabe se o Claude está no mesmo monitor que a barrinha', () => {
  let frente = claude('Loja — Claude', false); const o = olha({ naFrente: () => frente, aberto: () => true });
  o.passa(200); assert.deepEqual([o.conversa, o.aqui], ['Loja', false]);
  const vezes = o.vezes; frente = claude('Loja — Claude'); o.passa(400); assert.deepEqual([o.aqui, o.vezes], [true, vezes + 1], 'a barrinha mudou de monitor');
});

ok('olheiro: percebe o Claude abrir e fechar, e só avisa quando algo muda', () => {
  let aberto = true; const o = olha({ naFrente: () => null, aberto: () => aberto });
  o.passa(12000); assert.deepEqual([o.aberto, o.vezes], [true, 1]);
  aberto = false; o.passa(6000); assert.deepEqual([o.aberto, o.vezes], [false, 2]);
  aberto = true; o.passa(6000); assert.deepEqual([o.aberto, o.vezes], [true, 3]);
});

// onde a janela da barrinha fica
ok('janela da barrinha: em cima, 600 de altura; embaixo ou arrastando, até a barra de tarefas', () => {
  const tela = (x, y, width, height, barra = 48) => ({ bounds: { x, y, width, height }, workArea: { x, y, width, height: height - barra } });
  assert.deepEqual(ondeFica(tela(0, 0, 1920, 1080), false), { x: 0, y: 0, width: 1920, height: 600 });
  assert.deepEqual(ondeFica(tela(0, 0, 1920, 1080), true), { x: 0, y: 0, width: 1920, height: 1032 });
  assert.deepEqual(ondeFica(tela(-1080, -200, 1080, 1920), true), { x: -1080, y: -200, width: 1080, height: 1872 }, 'monitor em pé, à esquerda e mais alto');
  // cobrindo a tela toda, o Windows acharia que é um jogo
  assert.equal(ondeFica(tela(0, 0, 1920, 1080, 0), true).height, 1079, 'monitor sem barra de tarefas');
  assert.deepEqual(ondeFica({ bounds: { x: 0, y: 0, width: 1920, height: 1080 }, workArea: { x: 0, y: 48, width: 1920, height: 1032 } }, true), { x: 0, y: 0, width: 1920, height: 1079 }, 'barra de tarefas em cima');
});

// o ícone da barra de tarefas e o lugar do painel
ok('ícone: cada sinal tem os seus desenhos, nos três temas e nas duas cores', () => {
  assert.deepEqual([quadros('trabalhando').nomes.length, quadros('trabalhando').ms, quadros('chamando').nomes.length, quadros('chamando').ms], [8, 130, 2, 600]);
  for (const cor of ['escuro', 'claro']) for (const tema of ['mar', 'campo', 'motor']) for (const sinal of ['dormindo', 'parado', 'trabalhando', 'chamando', 'pronto'])
    for (const nome of quadros(sinal).nomes) assert.ok(fs.existsSync(path.join(__dirname, '..', 'icones', 'bandeja', cor, tema, nome + '.ico')), [cor, tema, nome].join('/'));
});

ok('ícone: com versão nova, a bolinha laranja entra onde não há outra bolinha', () => {
  const nomes = (sinal) => quadros(sinal, true).nomes;
  assert.deepEqual([nomes('parado'), nomes('dormindo'), nomes('pronto'), nomes('chamando')], [['parado-nova'], ['dormindo-nova'], ['pronto'], ['chamando-1', 'chamando-2']]);
  assert.deepEqual([quadros('trabalhando', true).ms, nomes('trabalhando').length, nomes('trabalhando')[7]], [130, 8, 'trabalhando-8-nova']);
  for (const cor of ['escuro', 'claro']) for (const tema of ['mar', 'campo', 'motor']) for (const sinal of ['dormindo', 'parado', 'trabalhando'])
    for (const nome of nomes(sinal)) assert.ok(fs.existsSync(path.join(__dirname, '..', 'icones', 'bandeja', cor, tema, nome + '.ico')), [cor, tema, nome].join('/'));
});

// a versão nova
ok('versão nova: só oferece o que é mais novo, com instalador e com a soma para conferir', () => {
  const publicado = (v, exe) => ({ tag_name: 'v' + v, assets: [{ name: 'notas.txt', digest: 'sha256:' + '0'.repeat(64), size: 1, browser_download_url: 'https://x/notas.txt' }, { name: `Farol-${v}.exe`, digest: 'sha256:' + 'ab'.repeat(32), size: 5, browser_download_url: 'https://x/camarote.exe', ...exe }] });
  assert.deepEqual(novidade(publicado('0.2.0'), '0.1.0'), { versao: '0.2.0', endereco: 'https://x/camarote.exe', tamanho: 5, soma: 'ab'.repeat(32) });
  assert.equal(novidade(publicado('0.10.0'), '0.9.9')?.versao, '0.10.0', 'dez vem depois de nove');
  assert.equal(novidade(publicado('1.0.0'), '0.9.9')?.versao, '1.0.0');
  for (const [resposta, atual, motivo] of [[publicado('0.2.0'), '0.2.0', 'a mesma'], [publicado('0.1.9'), '0.2.0', 'mais velha'], [publicado('0.2.0', { digest: null }), '0.1.0', 'sem a soma'], [publicado('0.2.0', { name: 'farol.zip' }), '0.1.0', 'sem instalador'],
    [publicado('teste'), '0.1.0', 'o nome não é uma versão'], [{ message: 'API rate limit exceeded' }, '0.1.0', 'o GitHub recusou'], [null, '0.1.0', 'resposta vazia']]) assert.equal(novidade(resposta, atual), null, motivo);
});

ok('painel: a 8 px da barra de tarefas e da beira, em qualquer lado', () => {
  const abre = (icone, area) => { const { x, y, width, height } = ondeAbre(icone, area, 372, 300); assert.deepEqual([width, height], [372, 300]); return [x, y]; };
  const ic = (x, y) => ({ x, y, width: 24, height: 40 }), tela = { x: 0, y: 0, width: 1920, height: 1080 };
  assert.deepEqual(abre(ic(1500, 1036), { ...tela, height: 1032 }), [1326, 724], 'embaixo, centrado no ícone');
  assert.deepEqual(abre(ic(1880, 1036), { ...tela, height: 1032 }), [1540, 724], 'embaixo, no canto');
  assert.deepEqual(abre(ic(1880, 4), { x: 0, y: 48, width: 1920, height: 1032 }), [1540, 56], 'em cima');
  assert.deepEqual(abre(ic(10, 1000), { x: 62, y: 0, width: 1858, height: 1080 }), [70, 772], 'à esquerda');
  assert.deepEqual(abre(ic(1880, 1000), { x: 0, y: 0, width: 1858, height: 1080 }), [1478, 772], 'à direita');
  assert.deepEqual(abre({ x: 0, y: 0, width: 0, height: 0 }, { ...tela, height: 1032 }), [1540, 724], 'sem saber onde o ícone está');
});

ok('painel: com o ícone na caixinha da setinha, fica acima dele, sem cobrir', () => {
  const abre = (icone, area) => { const { x, y } = ondeAbre({ width: 40, height: 40, ...icone }, { x: 0, width: 1920, height: 1032, ...area }, 372, 300); return [x, y]; };
  assert.deepEqual(abre({ x: 1594, y: 935 }, { y: 0 }), [1428, 627], 'barra de tarefas embaixo');
  assert.deepEqual(abre({ x: 1594, y: 65 }, { y: 48 }), [1428, 113], 'em cima: não cabe acima, vai para baixo dele');
  assert.deepEqual(abre({ x: 1500, y: 1036 }, { y: 0, height: 1080 }), [1334, 728], 'barra de tarefas que se esconde sozinha');
});

(async()=>{const e=E(),s=await abreServidor({segredo:'abc',estado:e});const manda=(h,c='{}',m='POST',u='/evento')=>new Promise((r)=>{const q=http.request({port:s.porta,host:'127.0.0.1',method:m,path:u,headers:h},(x)=>{x.resume();r(x.statusCode)});q.on('error',()=>r('erro'));q.end(c)});
  const R=[await manda({}),await manda({'x-camarote':'errado'}),await manda({'x-camarote':'abc',origin:'https://site.com'}),await manda({'x-camarote':'abc'},'','GET'),await manda({'x-camarote':'abc'},'{quebrado'),await manda({'x-camarote':'abc'},'{}'),await manda({'x-camarote':'abc'},'{}','POST','/outro')]; assert.deepEqual(R,[403,403,403,403,400,200,404]);console.log('ok  servidor recusa quem não deve',R.join());
  // o aviso de verdade, com o curl do Windows: a conversa chega, e o que não tem cara de conversa é recusado
  { const h = comAvisos({}, { porta: s.porta, segredo: 'abc', variavel: true }).config.hooks.Stop[0].hooks[0], manda = (session_id, conversa) => new Promise((r) => { const p = require('node:child_process').spawn(h.command, h.args, { windowsHide: true, env: { ...process.env, CLAUDE_CODE_HOST_SESSION_ID: conversa } }); p.on('close', r); p.stdin.end(JSON.stringify(ev('SessionStart', { session_id }))); });
    assert.deepEqual(await Promise.all([manda('app', 'local_ab-12'), manda('terminal', undefined), manda('estranho', 'local_a/../b?c')]), [0, 0, 0]); assert.deepEqual(['app', 'terminal', 'estranho'].map((id) => e.sessoes.get(id).conversa), ['local_ab-12', undefined, undefined]); ['app', 'terminal', 'estranho'].forEach((id) => e.sessoes.delete(id)); console.log('ok  o aviso traz a conversa do aplicativo'); }
  // a ligação cai: o pedido sai
  await new Promise((r)=>{const q=http.request({port:s.porta,host:'127.0.0.1',method:'POST',path:'/pedido',headers:{'x-camarote':'abc'}},()=>{});q.on('error',()=>{});q.end(JSON.stringify(ev('PermissionRequest',{tool_name:'Bash',tool_input:{command:'x'}})));setTimeout(()=>{assert.equal(e.dados().pedidos.length,1);q.destroy();setTimeout(()=>{assert.equal(e.dados().pedidos.length,0);console.log('ok  ligação caiu, pedido saiu');r()},150)},150)});
  // a versão nova: baixa numa pasta limpa, conta o andamento e não entrega arquivo trocado
  { const certo = Buffer.alloc(300000, 'camarote'), soma = require('node:crypto').createHash('sha256').update(certo).digest('hex'), pasta = path.join(os.tmpdir(), 'camarote-testes-' + process.pid), andou = [];
    const site = http.createServer((q, r) => { r.statusCode = q.url === '/sumiu' ? 404 : 200; r.end(certo); }); await new Promise((r) => site.listen(0, '127.0.0.1', r));
    const pega = (u, soma, aoAndar = () => {}) => baixa({ endereco: `http://127.0.0.1:${site.address().port}${u}`, tamanho: certo.length, soma }, pasta, fetch, aoAndar);
    assert.ok(fs.readFileSync(await pega('/', soma, (n) => andou.push(n))).equals(certo)); assert.equal(andou.at(-1), 100); assert.ok(andou.every((n, i) => !i || n > andou[i - 1]), 'avisa só quando o número muda');
    fs.writeFileSync(path.join(pasta, 'intruso.dll'), ''); await assert.rejects(pega('/', 'f'.repeat(64))); assert.deepEqual(fs.readdirSync(pasta), [], 'nem o arquivo trocado nem o que já estava lá');
    await assert.rejects(pega('/sumiu', soma)); fs.rmSync(pasta, { recursive: true }); site.closeAllConnections(); site.close(); console.log('ok  versão nova: baixa numa pasta limpa, conta o andamento e não entrega arquivo trocado'); }
  s.fecha();console.log('TOTAL', n + 4)})();
