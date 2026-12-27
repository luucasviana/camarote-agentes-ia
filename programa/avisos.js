// Camarote: o que entra e o que sai de ~/.claude/settings.json. Aqui só se calcula o conteúdo novo.
// Quem lê, guarda a cópia, pede o ok da pessoa e grava é o programa.
const MARCA = 'X-Camarote: ';
const NO_WINDOWS = { curl: 'C:/Windows/System32/curl.exe', nada: 'NUL', sempre: 'file:///C:/Windows/win.ini' };

// o número da conversa no aplicativo, para abrir a certa. No terminal essa variável não existe, e o cabeçalho não vai
const CONVERSA = 'CLAUDE_CODE_HOST_SESSION_ID';

// o curl só lê variáveis a partir da versão 8.3. Um mais antigo sairia com o código 2, que para o Claude quer dizer "bloqueie"
const leVariavel = (versao) => { const [, a, b] = /^curl (\d+)\.(\d+)/.exec(versao) || []; return a > 8 || (+a === 8 && b >= 3); };

function pecas({ porta, segredo, variavel = false, sistema = NO_WINDOWS }) {
  const { curl, nada, sempre } = sistema, url = 'http://127.0.0.1:' + porta;
  const conversa = variavel ? ['--variable', '%' + CONVERSA + '=', '--expand-header', 'X-Conversa: {{' + CONVERSA + '}}'] : [];
  // a segunda leitura, depois de --next, sempre dá certo: sem ela, com o programa fechado, o Claude mostraria "hook failed"
  const aviso = (espera, fundo) => ({ type: 'command', command: curl, args: ['-s', '-m', String(espera), '-o', nada, '-H', 'Content-Type: application/json', '-H', MARCA + segredo, ...conversa, '--data-binary', '@-', url + '/evento', '--next', '-s', '-o', nada, sempre], ...(fundo ? { async: true } : {}) });
  const pedido = { type: 'http', url: url + '/pedido', headers: { 'X-Camarote': segredo, 'X-Conversa': '$' + CONVERSA }, allowedEnvVars: [CONVERSA], timeout: 600 };
  const hooks = {};
  for (const e of ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PostToolBatch', 'Stop', 'StopFailure']) hooks[e] = [{ hooks: [aviso(3, true)] }];
  hooks.Notification = [{ matcher: 'permission_prompt|elicitation_dialog|elicitation_url_dialog|agent_needs_input', hooks: [aviso(3, true)] }];
  // estes dois não podem rodar em segundo plano, então esperam no máximo 1 segundo
  for (const e of ['Interrupt', 'SessionEnd']) hooks[e] = [{ hooks: [aviso(1, false)] }];
  hooks.PermissionRequest = [{ hooks: [pedido] }];
  return { hooks, statusLine: { type: 'command', command: curl + ' -s -m 2 -H "' + MARCA + segredo + '" --data-binary "@-" ' + url + '/limites' } };
}

const nosso = (h) => !!h && ((h.headers && 'X-Camarote' in h.headers) || (Array.isArray(h.args) && h.args.some((a) => String(a).startsWith(MARCA))));
const nossaLinha = (l) => !!l && typeof l.command === 'string' && l.command.includes(MARCA);
const copia = (c) => (c && typeof c === 'object' && !Array.isArray(c) ? JSON.parse(JSON.stringify(c)) : {});

// tira só o que é nosso e deixa o resto exatamente como estava
function semAvisos(config) {
  const c = copia(config);
  if (c.hooks && typeof c.hooks === 'object') {
    for (const e of Object.keys(c.hooks)) {
      if (!Array.isArray(c.hooks[e]) || !c.hooks[e].some((g) => g && Array.isArray(g.hooks) && g.hooks.some(nosso))) continue;
      c.hooks[e] = c.hooks[e].map((g) => (g && Array.isArray(g.hooks) && g.hooks.some(nosso) ? { ...g, hooks: g.hooks.filter((h) => !nosso(h)) } : g)).filter((g) => !g || !Array.isArray(g.hooks) || g.hooks.length);
      if (!c.hooks[e].length) delete c.hooks[e];
    }
    if (!Object.keys(c.hooks).length) delete c.hooks;
  }
  if (nossaLinha(c.statusLine)) delete c.statusLine;
  return c;
}
// acrescenta os nossos. Se já houver uma linha de status da pessoa, ela fica, e o limite não chega
function comAvisos(config, opcoes) {
  const c = semAvisos(config), p = pecas(opcoes);
  c.hooks = c.hooks || {};
  for (const e of Object.keys(p.hooks)) c.hooks[e] = [...(Array.isArray(c.hooks[e]) ? c.hooks[e] : []), ...p.hooks[e]];
  const linhaDaPessoa = !!c.statusLine;
  if (!linhaDaPessoa) c.statusLine = p.statusLine;
  return { config: c, linhaDaPessoa };
}
const ligado = (config) => JSON.stringify(copia(config)) !== JSON.stringify(semAvisos(config));

module.exports = { comAvisos, semAvisos, ligado, leVariavel, CURL: NO_WINDOWS.curl };
