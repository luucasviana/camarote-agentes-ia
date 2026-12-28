// Camarote: a barrinha, encostada em cima ou embaixo na tela.
//
//   const barra = new Barrinha(elemento, (acao) => { ... });
//   barra.recebe({ ...dados });   // o programa conta o que está acontecendo no Claude
//   acao                          // a barrinha conta o que a pessoa fez
//
// O formato dos dados e das ações está em docs/dados.md. A barrinha só mostra e avisa: quem decide é o programa.

const ICONE = {
  velas: [['#3F8FD6', '#2B6DB4'], ['#E4553A', '#B23725'], ['#A67BD8', '#7A50B4'], ['#1FA39B', '#157C76'], ['#EFE7D6', '#9A5F36']],
  marcas: ['M9.00 5.90L9.00 2.70', 'M11.95 8.04L14.99 7.05', 'M10.82 11.51L12.70 14.10', 'M7.18 11.51L5.30 14.10', 'M6.05 8.04L3.01 7.05'],
  barco: (v, c) => `<svg class="bc" viewBox="0 0 18 18" aria-hidden="true"><path d="M8.3 1.2C5.2 3.7 3 7.6 2.3 12.1c2 .5 4 .5 6 .2z" fill="${v}"/><path d="M9.7 3.4 15.5 12c-2 .7-4 .8-6 .3.4-3 .5-6 .2-8.9z" fill="#F3EDE0"/><path d="M1.5 13.6h15c-.4 1.8-1.4 3-2.9 3.3H4.7C3 16.6 1.9 15.4 1.5 13.6z" fill="${c}"/><path d="M1.5 13.6h15l-.4 1.1H1.9z" fill="#F3EDE0"/></svg>`,
  capivara: `<svg class="cp" viewBox="0 0 26 15.2" aria-hidden="true"><path d="M.5 5.5C.4 5.9 .5 6.3 .5 6.7C.6 7 .8 7.6 1 7.9C1.2 8.2 1.6 8.7 2 9C2.3 9.2 3.3 9.6 3.5 9.8C3.7 9.9 3.6 9.8 3.5 10C3.4 10.1 2.8 10.6 2.7 10.8C2.6 11.1 2.6 11.5 2.7 11.9C2.9 12.4 3.5 13.8 3.7 14.1C3.9 14.5 3.7 14.4 4 14.5C4.3 14.6 5.6 14.7 6 14.7C6.5 14.7 7.2 14.6 7.4 14.6C7.6 14.5 7.5 14.3 7.5 14.3C7.5 14.2 7.3 14.1 7.3 14.1C7.3 14 7.5 13.9 7.5 13.8C7.5 13.7 7.7 13.7 7.4 13.6C7.1 13.5 5.4 13 5.1 12.9C4.7 12.7 4.9 12.7 4.8 12.6C4.8 12.5 4.4 12.3 4.7 12C4.9 11.8 6 11.3 6.4 11C6.9 10.8 7.9 10.5 8.2 10.3C8.5 10.1 8.7 9.8 8.8 9.7C9 9.6 8.5 9.5 9.3 9.6C10 9.7 13.4 10.1 14.1 10.4C14.9 10.7 14.7 11.2 14.8 11.8C15 12.3 15.3 13.9 15.5 14.3C15.6 14.7 15.6 14.5 15.9 14.5C16.1 14.6 17.1 14.6 17.3 14.6C17.5 14.5 17.4 14.5 17.5 14.4C17.5 14.3 17.5 13.9 17.5 13.8C17.4 13.6 17.1 13.3 17 13.2C16.9 13.1 16.7 13.1 16.6 13.1C16.5 13 16.4 13 16.4 12.7C16.3 12.3 16.2 10.9 16.3 10.5C16.3 10.1 16.1 10.5 16.6 10.1C17 9.6 19.2 7.9 19.7 7.4C20.3 7 20.1 7.1 20.4 7C20.7 6.9 21.4 6.8 21.9 6.8C22.5 6.8 23.8 6.9 24.2 6.9C24.6 6.9 24.7 6.7 24.9 6.6C25 6.5 25.2 6.3 25.2 6.2C25.3 6.1 25.4 6.1 25.4 5.8C25.4 5.5 25.5 4.3 25.5 3.9C25.5 3.6 25.5 3.7 25.3 3.5C25.2 3.3 24.9 3 24.5 2.8C24.1 2.6 23 2.2 22.5 2.1C22 1.9 21.2 1.9 21 1.8C20.7 1.7 20.8 1.4 20.7 1.3C20.6 1.2 20.4 1 20.2 1C20.1 1 20 1.1 19.9 1.2C19.8 1.3 19.9 1.7 19.4 1.8C18.9 1.9 17.2 2 16.5 2C15.8 2 15.4 1.9 14.4 1.7C13.5 1.5 11 .8 10 .6C9 .4 8 .5 7.4 .5C6.8 .5 6.4 .6 6 .7C5.6 .8 5 1 4.6 1.2C4.1 1.4 3.2 1.7 2.8 1.9C2.5 2.1 2.3 2.2 2 2.4C1.8 2.7 1.2 3.3 1 3.7C.8 4.1 .6 5 .5 5.5Z" fill="#B98A62"/><circle cx="22.5" cy="3.3" r=".55" fill="#24150c"/></svg>`,
  anel: (d) => `<svg class="an" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="6.3"/><path d="${d}"/></svg>`,
  // os três desenhos vão juntos; o tema mostra só o dele
  de: (i) => ICONE.barco(...ICONE.velas[i]) + ICONE.capivara + ICONE.anel(ICONE.marcas[i])
};
const ARCO = (c) => `<div class="lim ${c}"><svg viewBox="0 0 68 34" aria-hidden="true"><path d="M6 27A28 21 0 0 1 62 27" pathLength="100"/><path class="ja" d="M6 27A28 21 0 0 1 62 27" pathLength="100"/><path class="mar0" d="M1 30.5h66"/><circle r="4.6"/></svg><p><b></b> <i></i><br><span></span></p><em class="tr"></em></div>`;
const MARCA_BARRA = `
<canvas class="luz" aria-hidden="true"></canvas>
<div class="ilha">
  <button class="mini" type="button" aria-expanded="false"><span class="m1"></span><span class="m2"></span></button>
  <div class="carta" data-c="work on">
    <p class="livre"></p>
    <div class="lista"></div>
    <p class="resto"></p>
    <div class="lims">${ARCO('semana')}${ARCO('cinco')}</div>
  </div>
  <div class="carta" data-c="ask">
    <p class="quem"><span class="ic"></span><span class="nome"></span><em class="ha"></em></p>
    <h2></h2>
    <code tabindex="0"></code>
    <p class="mais"></p>
    <div class="acoes"><button class="segura" type="button"><span>Segure para permitir</span><span class="cheio" aria-hidden="true">Segure para permitir</span></button><button class="bt negar" type="button">Negar</button><button class="bt so abrir" type="button">Abrir conversa</button></div>
  </div>
  <div class="carta" data-c="quest">
    <p class="quem"><span class="ic"></span><span class="nome"></span><em class="ha"></em></p>
    <h2></h2>
    <div class="acoes tres opcoes"></div>
    <button class="liga abrir" type="button">Responder na conversa</button>
  </div>
  <div class="carta" data-c="done">
    <p class="quem"><span class="ic"></span><span class="nome"></span><em class="levou"></em></p>
    <h2></h2>
    <div class="acoes"><button class="bt claro abrir" type="button">Ver o resultado</button><button class="bt visto" type="button">Já vi</button></div>
  </div>
  <div class="carta" data-c="cheio">
    <p class="quem"><span class="nome"></span></p>
    <h2></h2>
    <p class="nota"></p>
  </div>
</div>
<p class="vivo" aria-live="polite"></p>`;

// ajustes de comportamento, em milissegundos
const AJUSTE = {
  altura: 600,          // altura do desenho, quase todo transparente: a luz do alerta usa esse espaço
  folga: 5,             // distância entre a barrinha e a beira em que ela está
  abrir: 120,           // espera antes de abrir quando o mouse passa por cima, para não abrir sem querer
  fechar: 260,          // espera antes de fechar quando o mouse sai
  recolher: 20000,      // pedido aberto sem ninguém por perto: o cartão recolhe e a luz continua chamando
  firmar: 350,          // logo que um pedido aparece, cliques não valem: a pessoa podia estar clicando em outra coisa
  segurar: 620,         // quanto tempo segurar o botão para permitir
  resposta: 4000,       // se o programa não confirmar a resposta nesse tempo, o pedido volta a aparecer
  comandoLongo: 4000    // comando maior que isto (em letras) só pode ser visto e aprovado na conversa
};
// quantas vezes por segundo a cena é desenhada em cada situação. Mexendo, abrindo ou chamando, vai a 60
const RITMO_TELA = { off: 12, on: 30, work: 30, cheio: 12, done: 30, ask: 60, quest: 60 };

class Barrinha extends Cena {
  constructor(raiz, aoAgir) {
    raiz.classList.add('fw', 'barra', 'preparando');
    raiz.innerHTML = MARCA_BARRA;
    super(raiz.querySelector('.luz'));
    this.raiz = raiz;
    this.aoAgir = aoAgir || (() => {});
    this.q = (s) => raiz.querySelector(s);
    this.qa = (s) => [...raiz.querySelectorAll(s)];
    this.ilha = this.q('.ilha');
    this.mini = this.q('.mini');
    this.dados = { tema: 'mar', lugar: 0, borda: 'cima', conectado: true, claudeAberto: null, sessoes: [], pedidos: [], limites: null, parada: false };
    this.vagas = [null, null, null, null, null];
    this.respondidos = new Map();
    this.pedido = null;
    this.pronta = null;
    this.fora = false;
    this.porSi = false;
    this.sobre = false;
    this.onde = 0;
    this.borda = 'cima';
    this.arr = null;
    this.relogio = 0;
    this.chegou = 0;
    this.pausaAte = 0;
    this.quadros = [];
    this.costura = 0;
    raiz.dataset.tema = this.tema;
    this.R = this.monta();
    if (this.R) prepara(this.R, this.tema);
    this.liga();
    this.mede();
    this.situa();
    this.raf = requestAnimationFrame((x) => this.passo(x));
  }

  // ---------- o programa conta o que está acontecendo ----------
  recebe(d) {
    if (!d || typeof d !== 'object') return;
    const a = this.dados;
    for (const k of Object.keys(a)) if (d[k] !== undefined) a[k] = d[k];
    if (!Array.isArray(a.sessoes)) a.sessoes = [];
    if (!Array.isArray(a.pedidos)) a.pedidos = [];
    if (d.lugar !== undefined && !this.arr) this.onde = d.lugar > -0.5 && d.lugar < 0.5 ? +d.lugar : 0;
    if (d.borda !== undefined && !this.arr) this.borda = d.borda === 'baixo' ? 'baixo' : 'cima';
    if (d.tema !== undefined) this.muda(a.tema);
    this.situa();
  }

  // decide a situação: quem pede vem primeiro, depois o limite, quem terminou, quem trabalha
  situa() {
    clearTimeout(this.ts);
    const agora = performance.now(), falta = this.pausaAte - agora;
    if (falta > 0) { this.ts = setTimeout(() => this.situa(), falta + 4); return; }
    const d = this.dados, S = d.sessoes.filter((s) => s && s.id != null), acha = (id) => S.find((s) => s.id === id);
    let volta = 0;
    for (const [id, t] of this.respondidos) {
      if (!d.pedidos.some((p) => p.id === id)) this.respondidos.delete(id);
      else if (agora - t >= AJUSTE.resposta) this.respondidos.delete(id);
      else volta = Math.max(volta, AJUSTE.resposta - (agora - t));
    }
    if (volta) this.ts = setTimeout(() => this.situa(), volta + 20);
    const fila = d.pedidos.filter((p) => p && p.id != null && !this.respondidos.has(p.id));
    fila.forEach((p) => { if (!acha(p.sessao)) S.push({ id: p.sessao, nome: p.nome || 'Claude', estado: 'trabalhando' }); });
    const pedido = fila[0] || null, ligado = d.conectado && (d.claudeAberto == null ? S.length > 0 : d.claudeAberto || S.length > 0);
    const acabou = this.acabou(d.limites), prontas = S.filter((s) => s.estado === 'terminou').sort((x, y) => (y.desde || 0) - (x.desde || 0)), rodando = S.filter((s) => s.estado === 'trabalhando');
    const est = !ligado ? 'off' : pedido ? (pedido.tipo === 'pergunta' ? 'quest' : 'ask') : acabou ? 'cheio' : prontas.length ? 'done' : rodando.length ? 'work' : 'on';
    const quem = pedido ? pedido.sessao : est === 'done' ? prontas[0].id : null, esperam = new Set(fila.map((p) => p.sessao));
    this.distribui(S, quem);
    this.papeis = this.vagas.map((id, i) => {
      if (est === 'off') return i < 2 ? 'para' : '';
      const s = id != null && acha(id);
      if (!s) return '';
      if (id === quem) return est === 'done' ? 'chega' : 'pede';
      return est === 'cheio' ? 'para' : esperam.has(id) ? 'espera' : s.estado === 'trabalhando' ? 'anda' : 'para';
    });
    const outro = est !== this.est || (pedido && pedido.id) !== (this.pedido && this.pedido.id) || (est === 'done' && this.pronta && this.pronta.id !== quem);
    Object.assign(this, { sessoes: S, fila, pedido, limite: acabou, pronta: est === 'done' ? prontas[0] : null, foco: quem == null ? -1 : this.vagas.indexOf(quem), andando: rodando.length });
    const sem = d.limites && d.limites.semana;
    this.semana = sem && sem.usado >= 0 ? +sem.usado : null;
    this.uso = this.semana == null ? SEM_LIMITE : Math.min(1, this.semana / 100);
    if (outro) {
      this.solta && this.solta();
      this.est = est;
      this.fora = false;
      this.relogio = 0;
      this.chegou = agora;
      this.aberta = this.porSi = est === 'ask' || est === 'quest';
      // no meio do arrasto ela continua recolhida, e abre quando for solta
      if (this.arr && this.arr.indo) { this.arr.chama = this.aberta; this.aberta = this.porSi = false; }
      if (est === 'done') { this.ang = 2.2; this.festa = 1; }
      if (this.aberta) this.ang = 2.9;
      clearTimeout(this.abrindo);
      this.vigia();
    }
    this.escreve();
    if (outro) this.q('.vivo').textContent = this.frase();
    this.conta();
    this.acorda();
  }
  acabou(l) {
    if (!l) return null;
    const cheio = (q) => l[q] && l[q].usado >= 100 && (!l[q].zera || l[q].zera > Date.now());
    return cheio('semana') ? { qual: 'semana', zera: l.semana.zera } : cheio('cinco') ? { qual: 'cinco', zera: l.cinco.zera } : null;
  }
  // cada sessão guarda o seu lugar na cena até fechar. Se faltar lugar, quem pede passa na frente
  distribui(S, quem) {
    const V = this.vagas, acha = (id) => S.find((s) => s.id === id), peso = (s) => (!s ? -1 : s.id === quem ? 3 : s.estado === 'trabalhando' ? 2 : s.estado === 'terminou' ? 1 : 0);
    V.forEach((id, i) => { if (id != null && !acha(id)) V[i] = null; });
    for (const s of S) { const i = V.indexOf(null); if (i < 0) break; if (!V.includes(s.id)) V[i] = s.id; }
    for (const s of S) {
      if (V.includes(s.id)) continue;
      let j = 0; V.forEach((id, i) => { if (peso(acha(id)) < peso(acha(V[j]))) j = i; });
      if (peso(acha(V[j])) < peso(s)) V[j] = s.id;
    }
  }
  // conta para o programa o que o ícone da barra de tarefas deve mostrar
  conta() {
    const s = this.est, sinal = s === 'ask' || s === 'quest' ? 'chamando' : s === 'done' ? 'pronto' : s === 'off' ? 'dormindo' : s === 'work' ? 'trabalhando' : 'parado';
    const x = { tipo: 'situacao', situacao: s, sinal, tema: this.dados.tema, frase: this.frase() }, k = JSON.stringify(x);
    if (k !== this.contado) { this.contado = k; this.aoAgir(x); }
  }
  apresenta() { this.contado = ''; this.conta(); }
  frase() {
    const n = this.andando, u = this.semana == null ? '' : ' ' + porcento(this.semana) + '% do limite da semana usado', q = this.nomeDe(this.foco);
    return {
      off: this.dados.conectado ? 'Claude fechado' : 'Falta conectar com o Claude',
      on: 'Claude livre, sem trabalho.' + u,
      work: n + (n > 1 ? ' sessões trabalhando.' : ' sessão trabalhando.') + u,
      ask: q + ' pede permissão', quest: q + ' tem uma pergunta', done: q + ' terminou',
      cheio: this.limite ? (this.limite.qual === 'semana' ? 'Limite da semana acabou. ' : 'Limite das 5 horas acabou. ') + quando(this.limite.zera, 'volta') : ''
    }[this.est];
  }
  nomeDe(i, n = 18) { const s = i >= 0 && this.sessoes.find((x) => x.id === this.vagas[i]); return s ? curto(s.nome || 'Claude', n) : 'Claude'; }

  // ---------- a pessoa mexe ----------
  liga() {
    const o = this.ouve.bind(this), i = this.ilha;
    // a janela deixa o mouse passar; estas posições chegam mesmo assim
    o(window, 'mousemove', (e) => this.mouse(e.clientX, e.clientY));
    o(document.documentElement, 'mouseleave', () => { if (!this.arr) this.mouse(-1, -1); });
    this.arrasta();
    o(i, 'keydown', (e) => {
      if (e.key === 'Escape') { this.abre(false); this.mini.focus(); }
      const passo = { ArrowLeft: -40, ArrowRight: 40, Home: 0 }[e.key];
      if (passo !== undefined && e.target === this.mini) { e.preventDefault(); this.leva(passo ? this.meio() + passo : this.W / 2); this.guarda(); }
    });
    // clique na barrinha abre; com ela aberta, clique na paisagem recolhe
    o(i, 'click', (e) => {
      if (e.target.closest('.carta')) return;
      if (this.est === 'off') return this.aoAgir({ tipo: this.dados.conectado ? 'abrirClaude' : 'painel' });
      clearTimeout(this.abrindo);
      this.abre(!this.aberta);
    });
    const da = () => ({ pedido: this.pedido.id, sessao: this.pedido.sessao });
    o(this.q('.negar'), 'click', () => { if (this.vale()) this.responde({ tipo: 'negar', ...da() }); });
    this.qa('.abrir').forEach((b) => o(b, 'click', () => {
      const s = this.pedido ? this.pedido.sessao : this.pronta && this.pronta.id;
      if (s == null) return;
      this.aoAgir({ tipo: 'abrir', sessao: s, pedido: this.pedido ? this.pedido.id : null });
      if (this.pronta) this.aoAgir({ tipo: 'visto', sessao: s });
      this.abre(false);
    }));
    o(this.q('.visto'), 'click', () => { if (this.pronta) this.aoAgir({ tipo: 'visto', sessao: this.pronta.id }); });
    o(this.q('code'), 'scroll', () => this.sobraComando(this.q('[data-c=ask]'), false));
    this.segura(this.q('.segura'));
    this.ro = new ResizeObserver(() => { this.mede(); this.acorda(); });
    this.ro.observe(this.raiz);
    this.soltar.push(() => this.ro.disconnect());
    const fontes = document.fonts;
    if (fontes) ["600 13px 'Instrument Sans'", "500 13px 'Geist'", "500 13px 'Geist Mono'"].forEach((f) => fontes.load(f).then(() => { if (this.vivo) { if (this.R) this.R.letra = (this.R.letra || 0) + 1; this.mede(); this.acorda(); } }).catch(() => {}));
    this.tique = setInterval(() => this.horas(), 1000);
    this.soltar.push(() => { clearInterval(this.tique); [this.ts, this.abrindo, this.fechando, this.tv, this.tr].forEach(clearTimeout); });
  }
  // os botões só valem para o pedido que a pessoa está vendo, e não no instante em que ele aparece
  vale() { return !!this.pedido && performance.now() - this.chegou > AJUSTE.firmar && performance.now() > this.pausaAte; }
  responde(a) { this.respondidos.set(a.pedido, performance.now()); this.aoAgir(a); this.situa(); }

  // o programa também pode chamar: barra.mouse(x, y), com a posição dentro da janela, ou barra.mouse(-1, -1) quando ele saiu
  mouse(x, y) {
    this.mx = x; this.my = y;
    const m = this.m, w = this.larg || 0, h = this.alt || 0, cx = this.cx || 0, dentro = !!m && x >= cx - w / 2 && x <= cx + w / 2 && y >= this.y && y <= this.y + h;
    if (this.arr) return;
    if (dentro === this.sobre) return;
    this.sobre = dentro;
    this.aoAgir({ tipo: 'mouse', sobre: dentro });
    clearTimeout(this.abrindo); clearTimeout(this.fechando);
    if (dentro) this.abrindo = setTimeout(() => { if (this.sobre && !this.arr && !this.fora) this.abre(true); }, AJUSTE.abrir);
    else { this.fechando = setTimeout(() => { if (!this.sobre && !this.arr && !this.chama()) this.abre(false); }, AJUSTE.fechar); this.fora = false; }
    this.vigia();
  }
  chama() { return this.aberta && this.porSi && (this.est === 'ask' || this.est === 'quest'); }
  vigia() {
    clearTimeout(this.tv);
    if (this.chama() && !this.sobre) this.tv = setTimeout(() => { if (this.chama() && !this.sobre && !this.seg) this.abre(false); }, AJUSTE.recolher);
  }
  // fora: a pessoa recolheu com o mouse ainda em cima; só volta a abrir se ela sair e voltar, ou clicar
  abre(v) {
    if (this.est === 'off') v = false;
    this.fora = !v && this.sobre;
    if (v === this.aberta) return;
    this.aberta = v;
    this.porSi = false;
    // embaixo, o cartão abre com os botões debaixo do mouse: por um instante, o clique ainda é para a barrinha
    if (v && this.borda === 'baixo') this.chegou = performance.now();
    this.escreve();
    this.vigia();
    this.acorda();
  }
  cedo() { return performance.now() - this.chegou < AJUSTE.firmar; }

  // arrastar: ela anda solta pela tela, recolhida. De lado, fica onde for largada, e perto do meio encaixa no meio.
  // De altura, gruda na beira mais perto, em cima ou embaixo
  arrasta() {
    const o = this.ouve.bind(this), i = this.ilha;
    o(i, 'pointerdown', (e) => {
      if (e.button || this.arr || (e.target.closest('.segura,.bt,.liga,.lin,code') && !this.cedo())) return;
      this.arr = { id: e.pointerId, x: e.clientX, y: e.clientY, indo: false };
    });
    // ouve a janela inteira: a pessoa pode sair da barrinha antes de o arrasto começar, ou soltar o botão longe dela
    o(window, 'pointermove', (e) => {
      const a = this.arr;
      if (!a || e.pointerId !== a.id || a.fim) return;
      // o botão já foi solto, e o Windows não contou: aconteceu com outra tela por cima, como a de bloqueio
      if (!e.buttons) return solta(e);
      if (!a.indo) { if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 6) return; this.pega(e); }
      a.x = e.clientX; a.y = e.clientY;
      // fora da janela, o mouse pode ter passado para outro monitor
      if (a.x < 0 || a.y < 0 || a.x >= this.W || a.y >= this.alto) this.aoAgir({ tipo: 'passou' });
    });
    const solta = (e) => {
      const a = this.arr;
      if (!a || e.pointerId !== a.id) return;
      if (a.indo && e.type === 'pointerup') { a.x = e.clientX; a.y = e.clientY; }
      // solta bem na passagem de um monitor para o outro: termina quando ela chegar
      if (this.longe) { a.fim = true; return; }
      if (a.indo) this.gruda(); else this.arr = null;
      this.mouse(e.type === 'pointercancel' ? -1 : e.clientX, e.type === 'pointercancel' ? -1 : e.clientY);
    };
    o(window, 'pointerup', solta);
    o(window, 'pointercancel', solta);
    // o clique que vem junto com o soltar não abre nem fecha nada, e o que vem junto com o abrir não vale para os botões
    o(i, 'click', (e) => { if (performance.now() - (this.soltou || -1e4) < 80 || (this.cedo() && e.target.closest('.carta'))) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  pega(e) {
    const a = this.arr;
    clearTimeout(this.abrindo);
    // "dx" e "dy" vão do mouse até a barrinha agora; "px" e "py", do ponto em que a pessoa pegou
    Object.assign(a, { indo: true, dx: this.cx - e.clientX, dy: this.y - e.clientY, px: this.cx - a.x, py: this.y - a.y, chama: this.chama() });
    this.voa = false;
    this.abre(false);
    try { this.ilha.setPointerCapture(a.id); } catch (x) { /* segue sem prender o ponteiro */ }
    this.raiz.classList.add('levando');
    this.aoAgir({ tipo: 'levando', valor: true });
    this.acorda();
  }
  // vai com o mouse. Se a pessoa pegou pelo cartão aberto, a barrinha recolhida vem para baixo do mouse
  acompanha(dt) {
    const a = this.arr, m = this.m, c = this.calmo ? 1 : 1 - Math.exp(-dt * 18), f = Math.max(0, this.fechada / 2 - 14);
    a.dx += (Math.max(-f, Math.min(f, a.px)) - a.dx) * c;
    a.dy += (Math.max(-30, Math.min(-8, a.py)) - a.dy) * c;
    this.leva(a.x + a.dx);
    this.poeNoAlto(Math.max(AJUSTE.folga, Math.min(this.alto - AJUSTE.folga - m.h, a.y + a.dy)));
  }
  gruda() {
    const a = this.ultimo = this.arr, y = this.y;
    this.arr = null;
    a.fim = true;
    this.raiz.classList.remove('levando');
    this.borda = y + this.alt / 2 < this.alto / 2 ? 'cima' : 'baixo';
    this.poeNoAlto(y);
    this.voa = true;
    this.guarda();
    this.soltou = performance.now();
    if (a.chama && this.pedido) { this.aberta = this.porSi = true; this.escreve(); this.vigia(); }
    this.acorda();
  }
  // o meio da barrinha, sem deixar que ela saia da tela
  meio(w = this.fechada || 174) { const f = Math.min(this.W / 2, w / 2 + 8); return Math.max(f, Math.min(this.W - f, this.W * (0.5 + this.onde))); }
  leva(x) {
    const f = Math.min(this.W / 2, (this.fechada || 174) / 2 + 8), v = Math.max(f, Math.min(this.W - f, x));
    this.onde = Math.abs(v - this.W / 2) < 12 ? 0 : v / this.W - 0.5;
    this.acorda();
  }
  guarda() { Object.assign(this.dados, { lugar: +this.onde.toFixed(4), borda: this.borda }); this.aoAgir({ tipo: 'lugar', valor: this.dados.lugar, borda: this.borda }); }
  // o alto da barrinha quando ela está encostada. Embaixo, quem fica parado é o pé dela: o cartão abre para cima
  encosto(h) { return this.borda === 'baixo' ? this.alto - AJUSTE.folga - h : AJUSTE.folga; }
  // "d" é a distância que falta para encostar. A mola que cuida das medidas leva ela a zero
  poeNoAlto(y) { this.m.d = y - this.encosto(this.m.h); this.v.d = 0; }

  // o programa chama estas duas quando leva a janela para outro monitor no meio do arrasto. A primeira espera a tela mostrar que ela
  // se apagou. A segunda recebe o tamanho novo da janela e onde o mouse está nela, e só acende com tudo já medido e desenhado
  apaga() {
    this.longe = true;
    this.raiz.classList.add('longe');
    return new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); setTimeout(ok, 100); });
  }
  async acende(w, h, x, y) {
    for (let i = 0; i < 30 && (Math.abs(innerWidth - w) > 1 || Math.abs(innerHeight - h) > 1); i++) await new Promise(requestAnimationFrame);
    this.longe = false;
    this.mede();
    // se a pessoa soltou antes de ela chegar, o arrasto acaba aqui, já no monitor novo
    const a = this.arr = this.arr || this.ultimo;
    Object.assign(a, { x, y });
    this.acompanha(1);
    this.desenha();
    this.raiz.classList.remove('longe');
    if (a.fim) { this.gruda(); this.mouse(x, y); }
  }

  // segurar para permitir: vale só para o pedido que estava na tela quando a pessoa apertou
  segura(b) {
    let ini = 0, id = 0, qual = null;
    const pinta = (v) => { this.seg = v; b.style.setProperty('--p', v.toFixed(3)); };
    const dizer = (t) => { b.firstElementChild.textContent = t; };
    const anda = () => {
      const v = Math.min(1, (performance.now() - ini) / AJUSTE.segurar);
      pinta(v);
      if (v < 1) { id = requestAnimationFrame(anda); return; }
      ini = 0; b.classList.add('ok');
      if (this.pedido && this.pedido.id === qual) {
        this.clarao = 1;
        this.pausaAte = performance.now() + (this.tema === 'motor' ? 460 : 260);
        this.responde({ tipo: 'permitir', pedido: qual, sessao: this.pedido.sessao });
      }
      setTimeout(() => { pinta(0); b.classList.remove('ok', 'ap'); }, 900);
    };
    const comeca = () => { if (ini || !this.vale()) return; qual = this.pedido.id; ini = performance.now(); b.classList.add('ap'); dizer('Segure para permitir'); id = requestAnimationFrame(anda); };
    const para = () => { b.classList.remove('ap'); if (!ini) return false; ini = 0; cancelAnimationFrame(id); pinta(0); return true; };
    const larga = () => { if (para()) { dizer(FRASES[this.tema].segure); clearTimeout(this.tr); this.tr = setTimeout(() => dizer('Segure para permitir'), 2600); } };
    this.solta = () => { para(); dizer('Segure para permitir'); };
    this.ouve(b, 'pointerdown', (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch (x) { /* segue sem prender */ } comeca(); });
    this.ouve(b, 'pointerup', larga);
    this.ouve(b, 'pointercancel', larga);
    this.ouve(b, 'keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); comeca(); } });
    this.ouve(b, 'keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); larga(); } });
    this.ouve(b, 'contextmenu', (e) => e.preventDefault());
  }

  // ---------- o que está escrito ----------
  escreve() {
    const s = this.est, F = FRASES[this.tema], c = this.qa('.carta').find((x) => x.dataset.c.split(' ').includes(s)), u = this.semana;
    this.q('.m1').textContent = { off: this.dados.conectado ? 'Claude fechado' : 'Falta conectar', on: '', work: this.andando + ' trabalhando', ask: this.nomeDe(this.foco) + ' espera você', quest: this.nomeDe(this.foco) + ' espera você', done: this.nomeDe(this.foco) + ' terminou', cheio: this.limite ? quando(this.limite.zera, 'curto') : '' }[s];
    this.q('.m2').textContent = (s === 'on' || s === 'work') && u != null ? porcento(u) + '%' : '';
    this.mini.setAttribute('aria-label', this.frase());
    this.mini.setAttribute('aria-expanded', this.aberta);
    this.mini.classList.toggle('some', this.aberta);
    this.ilha.dataset.est = s;
    if (s === 'work' || s === 'on') this.escreveLista(s, F);
    if (this.pedido) this.escrevePedido(c, this.pedido);
    if (s === 'done') {
      c.querySelector('.nome').textContent = this.nomeDe(this.foco, 24) + ' terminou';
      c.querySelector('h2').textContent = curto(this.pronta.resumo || 'Trabalho terminado', 90);
    }
    if (s === 'cheio') {
      c.querySelector('.nome').textContent = this.limite.qual === 'semana' ? 'Limite da semana acabou' : 'Limite das 5 horas acabou';
      c.querySelector('h2').textContent = quando(this.limite.zera, 'volta');
      c.querySelector('.nota').textContent = F.nota;
    }
    if (c && s !== 'cheio' && c.querySelector('.ic') && this.foco >= 0) this.icone(c.querySelector('.ic'), this.foco);
    this.qa('.carta').forEach((x) => { const v = this.aberta && x === c; x.classList.toggle('ab', v); x.inert = !v; });
    this.horas(true);
    this.dims();
  }
  icone(el, i) { if (el.dataset.i !== String(i)) { el.dataset.i = i; el.innerHTML = ICONE.de(i); } }
  escreveLista(s, F) {
    const lista = this.q('.lista'), S = this.sessoes, n = S.length, u = this.dados.limites;
    this.q('.livre').hidden = s !== 'on';
    if (s === 'on') this.q('.livre').textContent = 'Nada rodando agora. ' + (n ? maiuscula(quantas(n)) + (n > 1 ? ' sessões abertas, ' + F.varias : ' sessão aberta, ' + F.uma) : 'Nenhuma sessão aberta') + '.';
    const linhas = s === 'work' ? this.vagas.map((id, i) => ({ i, s: S.find((x) => x.id === id) })).filter((x) => x.s && x.s.estado === 'trabalhando') : [];
    while (lista.children.length > linhas.length) lista.lastElementChild.remove();
    while (lista.children.length < linhas.length) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lin';
      b.innerHTML = '<span class="ic"></span><span class="fa"><b></b> <i></i></span><em></em>';
      const acende = (v) => () => { this.destaque = v ? +b.dataset.vaga : -1; this.acorda(); };
      b.addEventListener('pointerenter', acende(1)); b.addEventListener('pointerleave', acende(0)); b.addEventListener('focus', acende(1)); b.addEventListener('blur', acende(0));
      b.addEventListener('click', () => { this.aoAgir({ tipo: 'abrir', sessao: this.vagas[+b.dataset.vaga], pedido: null }); this.abre(false); });
      lista.append(b);
    }
    linhas.forEach((x, k) => {
      const b = lista.children[k];
      b.dataset.vaga = x.i; this.icone(b.querySelector('.ic'), x.i);
      b.querySelector('b').textContent = curto(x.s.nome || 'Claude', 24);
      b.querySelector('i').textContent = curto(x.s.fazendo || 'trabalhando', 60);
      b.dataset.desde = x.s.desde || '';
    });
    if (this.destaque >= 0 && !linhas.some((x) => x.i === this.destaque)) this.destaque = -1;
    // as que não couberam na lista e as que estão abertas sem trabalho
    const mais = this.andando - linhas.length, paradas = n - this.andando, r = this.q('.resto');
    const partes = s === 'work' ? [mais > 0 ? 'mais ' + quantas(mais) + ' trabalhando' : '', paradas > 0 ? quantas(paradas) + (paradas > 1 ? ' abertas, paradas' : ' aberta, parada') : ''].filter(Boolean) : [];
    r.hidden = !partes.length; r.textContent = partes.length ? 'E ' + partes.join(' e ') + '.' : '';
    const arco = (q, nome) => {
      const e = this.q('.lim.' + q), v = u && u[q] && u[q].usado >= 0 ? u[q] : null;
      e.hidden = !v; if (!v) return false;
      const k = porcento(+v.usado), a = Math.PI * (1 - Math.min(1, v.usado / 100)), z = quando(v.zera, 'zera');
      e.querySelector('b').textContent = k + '%'; e.querySelector('i').textContent = nome; e.querySelector('span').textContent = z; e.classList.toggle('uma', !z);
      e.querySelector('.ja').setAttribute('stroke-dasharray', k + ' 200'); e.style.setProperty('--u', k + '%');
      const c = e.querySelector('circle'); c.setAttribute('cx', (34 + 28 * Math.cos(a)).toFixed(1)); c.setAttribute('cy', (27 - 21 * Math.sin(a)).toFixed(1));
      return true;
    };
    const tem = [arco('semana', 'da semana'), arco('cinco', 'das 5 horas')];
    this.q('.lims').hidden = !tem.some(Boolean);
  }
  escrevePedido(c, p) {
    const n = this.nomeDe(this.foco, 20), pergunta = p.tipo === 'pergunta';
    c.querySelector('.nome').textContent = n + (pergunta ? ' tem uma pergunta' : ' pede permissão');
    c.querySelector('h2').textContent = curto(p.titulo || (pergunta ? 'O Claude quer saber uma coisa' : 'Posso continuar?'), 150);
    if (!pergunta) {
      const cod = limpa(p.comando || '').replace(/\s+$/, ''), code = c.querySelector('code'), longo = cod.length > AJUSTE.comandoLongo, pode = p.podePermitir !== false && !longo;
      if (code.textContent !== cod) { code.textContent = longo ? cod.slice(0, 400) + '…' : cod; code.scrollTop = 0; }
      code.hidden = !cod;
      c.querySelector('.segura').hidden = !pode; c.querySelector('.negar').hidden = p.podeNegar === false;
      c.querySelector('.abrir').className = 'bt abrir ' + (pode ? 'so' : 'claro');
      this.sobraComando(c, longo);
    } else {
      const ops = Array.isArray(p.opcoes) ? p.opcoes.slice(0, 4).map((x) => limpa(x)) : [], cx = c.querySelector('.opcoes'), chave = p.id + '|' + ops.join('|');
      if (cx.dataset.de !== chave) {
        cx.dataset.de = chave; cx.replaceChildren(...ops.map((t, k) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'bt'; b.textContent = t; b.title = t;
          b.addEventListener('click', () => { if (this.vale() && this.pedido.id === p.id) this.responde({ tipo: 'responder', pedido: p.id, sessao: p.sessao, resposta: p.opcoes[k] }); });
          return b;
        }));
      }
      cx.hidden = !ops.length;
      // resposta curta fica lado a lado; comprida, uma embaixo da outra
      cx.classList.toggle('pilha', ops.length > 3 || ops.some((t) => t.length > (ops.length > 2 ? 13 : 22)));
      c.querySelector('.abrir').className = ops.length ? 'liga abrir' : 'bt claro abrir sozinho';
    }
  }
  // comando que não cabe inteiro: rola, e a barrinha diz quanto falta ver
  sobraComando(c, longo) {
    const code = c.querySelector('code'), m = c.querySelector('.mais'), lh = parseFloat(getComputedStyle(code).lineHeight) || 19, resta = code.scrollHeight - code.clientHeight, n = Math.round((resta - code.scrollTop) / lh);
    m.hidden = !longo && resta < lh * 0.5;
    code.classList.toggle('corta', !m.hidden && n >= 1);
    m.textContent = longo ? 'O comando é grande. Veja inteiro na conversa antes de aprovar.' : n >= 1 ? 'Role para ver mais ' + (n > 1 ? n + ' linhas' : 'uma linha') + '.' : 'Fim do comando.';
  }
  horas(tudo) {
    if (!this.aberta && !tudo) return;
    const agora = Date.now(), poe = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
    if (this.pedido) {
      const c = this.qa('.carta').find((x) => x.dataset.c === this.est), mais = this.fila.length - 1, q = this.pedido.quando;
      c.querySelector('.ha').classList.toggle('fila', mais > 0);
      poe(c.querySelector('.ha'), mais > 0 ? 'mais ' + (mais > 1 ? mais + ' esperando' : 'um esperando') : q ? faz(agora - q) : '');
    }
    if (this.pronta) poe(this.q('[data-c=done] .levou'), this.pronta.levou ? 'em ' + tempo(this.pronta.levou) : '');
    this.qa('.lin').forEach((l) => poe(l.querySelector('em'), l.dataset.desde ? tempo(agora - l.dataset.desde) : ''));
    // o limite volta sozinho quando chega a hora
    if (this.est === 'cheio' && !this.acabou(this.dados.limites)) this.situa();
  }

  // ---------- medidas ----------
  mede() {
    this.W = Math.max(200, this.raiz.clientWidth);
    this.H = AJUSTE.altura;
    this.alto = this.raiz.clientHeight || this.H;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2) * this.nitidez;
    const w = Math.round(this.W * this.dpr), h = Math.round(this.H * this.dpr);
    if (this.luz.width !== w || this.luz.height !== h) { this.luz.width = w; this.luz.height = h; }
    this.luz.style.height = this.H + 'px';
    if (this.pedido && this.est === 'ask') this.sobraComando(this.q('[data-c=ask]'), limpa(this.pedido.comando || '').length > AJUSTE.comandoLongo);
    this.dims();
  }
  dims() {
    const s = this.est, T = this.q('.m1').offsetWidth, cw = Math.min(408, this.W - 16);
    this.raiz.style.setProperty('--cw', cw + 'px');
    if (this.tema === 'motor') { this.g = this.medidasDoEixo(s, T, cw); return; }
    if (this.aberta) {
      const c = this.qa('.carta').find((x) => x.dataset.c.split(' ').includes(s));
      this.g = { w: cw, h: 118 + c.offsetHeight, raio: 26, esc: 76, hor: 84, corte: 118, dir: 104, sol: 88, solk: 1, solr: 0.074, scrim: 0, scrimd: 0 };
      return;
    }
    const m = { off: [T + 88, 34, 40], on: [134, 34, 76], work: [T + 172, 38, 76], ask: [T + 112, 38, 44], quest: [T + 112, 38, 44], done: [T + 124, 38, 52], cheio: [T + 110, 38, 44] }[s];
    const [w, h, dir] = m;
    this.fechada = w;
    const ini = T ? T + 26 : 0, fim = w - dir - 10;
    this.g = { w, h, raio: h / 2, esc: h * 0.71, hor: h * 0.735, corte: h + 14, dir, sol: s === 'on' ? 26 : ini + (fim - ini) * 0.42, solk: 0.80, solr: 0.105, scrim: T ? T + 24 : 0, scrimd: s === 'on' || s === 'work' ? 40 : 0 };
  }

  // ---------- o desenho, quadro a quadro ----------
  passo(agora) {
    if (!this.vivo) return;
    this.raf = -1;
    if (this.dados.parada) { this.ant = 0; this.raf = 0; return; }
    const mexe = this.mexendo(), fps = mexe ? 60 : this.relogio > 120 ? Math.min(30, RITMO_TELA[this.est]) : RITMO_TELA[this.est], passou = agora - (this.ant || 0);
    if (!this.ant || fps >= 60 || passou >= 1000 / fps - 3) {
      const dt = Math.min(0.1, Math.max(0, this.ant ? passou / 1000 : 0));
      if (fps >= 60) this.ritmo(this.ant ? passou : 0); else this.quadros = [];
      this.ant = agora;
      for (let r = Math.max(1, Math.ceil(dt / 0.05)), i = 0; i < r; i++) this.avanca(dt / r);
      this.desenha();
    }
    this.raf = !this.calmo || this.relogio < 0.4 || mexe || !this.pintou ? requestAnimationFrame((x) => this.passo(x)) : 0;
  }
  mexendo() {
    if (this.arr || this.troca < 1 || this.costura || this.seg || this.clarao || this.festa || !this.m) return true;
    for (const k in this.g) if (Math.abs(this.g[k] - this.m[k]) > 0.02 || Math.abs(this.v[k]) > 0.5) return true;
    return this.aberta && this.sobre;
  }
  acorda() { if (this.vivo && !this.raf && this.p && !this.dados.parada) { this.relogio = 0; this.ant = 0; this.raf = requestAnimationFrame((x) => this.passo(x)); } }

  avanca(dt) {
    if (!this.calmo) this.t += dt;
    if (this.festa) this.festa = Math.max(0, this.festa - dt / 3.6);
    if (this.clarao) this.clarao = Math.max(0, this.clarao - dt / 0.9);
    this.relogio += dt;
    const g = Object.assign(this.g, { d: 0 });
    if (!this.m) { this.m = { ...g }; this.v = {}; for (const k in g) this.v[k] = 0; }
    const m = this.m;
    this.caminhaLuz(dt);
    if (this.calmo) { Object.assign(m, g); for (const k in g) this.v[k] = 0; }
    else for (let r = 0; r < 4; r++) for (const k in g) { const h = dt / 4; this.v[k] += ((g[k] - m[k]) * 230 - this.v[k] * 25) * h; m[k] += this.v[k] * h; }
    if (this.arr && this.arr.indo && !this.longe) this.acompanha(dt);
    // chegou à beira: o programa já pode encolher a janela
    else if (this.voa && Math.abs(m.d) < 0.3 && Math.abs(this.v.d) < 4) { this.voa = false; m.d = this.v.d = 0; this.aoAgir({ tipo: 'levando', valor: false }); }
    this.frota(dt, this.tema);
    if (this.troca < 1) {
      this.frota(dt, this.antes);
      if (this.podeTrocar) this.troca = this.calmo ? 1 : Math.min(1, this.troca + dt / 0.95);
    }
    // de hora em hora o relógio da cena recomeça, com uma passagem suave, para o desenho não perder precisão
    if (this.costura) { this.costura = Math.min(1, this.costura + dt / 2.5); if (this.costura >= 1) this.costura = 0; }
    else if (this.t - this.base > 3600 && this.troca >= 1) { this.velho = [this.base, this.baseV]; this.base = this.t - 9; this.baseV = this.brisa; this.costura = 1e-4; }
  }

  // placa de vídeo fraca ou ocupada: diminui a nitidez em vez de travar, e cinco minutos depois tenta voltar
  ritmo(ms) {
    if (!ms || ms > 1500) return;
    if (this.troca < 1) { this.quadros = []; return; }
    this.quadros.push(ms);
    const n = this.quadros.length;
    if (n < 6 || (n < 45 && Math.min(...this.quadros) < 90)) return;
    const md = this.quadros.sort((x, y) => x - y)[n >> 1];
    this.quadros = [];
    const t = performance.now();
    if (md > 27 && this.nitidez > 0.6) { this.nitidez = Math.max(0.5, this.nitidez * (md > 90 ? 0.6 : 0.78)); this.baixou = t; this.mede(); }
    else if (md < 19 && this.nitidez < 1 && t - this.baixou > 3e5) { this.nitidez = Math.min(1, this.nitidez * 1.3); this.baixou = t; this.mede(); }
  }

  // troca de tema: a cena nova aparece por cima da antiga, com tudo no mesmo lugar
  muda(t) {
    if (t === this.tema || !(t in LUGARES)) return;
    const parada = this.troca >= 1;
    this.troca = parada ? 0 : 1 - this.troca;
    this.antes = this.tema;
    this.tema = t;
    this.podeTrocar = false;
    if (t === 'motor') this.x.ent = '';
    if (parada && this.p) for (let i = 0; i < 40; i++) this.frota(0.1, t, true);
    this.raiz.dataset.tema = t;
    // sem nada na tela ainda, já começa no tema certo
    if (!this.pintou) { this.troca = 1; this.antes = t; this.p = null; this.m = null; }
  }
  semDesenho(v) { this.raiz.classList.toggle('preparando', v); if (v) this.pintou = false; }

  desenha() {
    const p = this.p, m = this.m, w = this.larg = Math.max(40, m.w), h = this.alt = Math.max(24, m.h), st = this.ilha.style;
    st.width = w.toFixed(1) + 'px'; st.height = h.toFixed(1) + 'px';
    st.borderRadius = Math.min(m.raio, h / 2).toFixed(1) + 'px';
    const cx = this.cx = this.meio(w), y = this.y = this.encosto(h) + m.d, folga = AJUSTE.folga, px = window.devicePixelRatio || 1;
    // o desenho acompanha a barrinha: em cima, ela fica no começo dele, com espaço para a luz descer; embaixo, no fim, com espaço para a luz subir
    const desceu = Math.max(0, Math.min(1, (y - folga) / Math.max(1, this.alto - 2 * folga - h))), luzY = Math.round(desceu * (this.alto - this.H) * px) / px, topo = y - luzY;
    st.top = y.toFixed(1) + 'px';
    this.luz.style.transform = luzY ? `translateY(${luzY}px)` : '';
    this.raiz.style.setProperty('--dx', (cx - this.W / 2).toFixed(1) + 'px');
    // ela abriu ou fechou debaixo do mouse parado
    if (this.mx != null) this.mouse(this.mx, this.my);
    const R = this.R;
    if (!R) { this.pintou = true; return; }
    const nova = pronto(R, this.tema);
    if (R.temas[this.tema].erro) { const outro = Object.keys(LUGARES).find((t) => !(R.temas[t] && R.temas[t].erro)); if (!outro) { this.R = null; return; } this.troca = 1; this.antes = this.tema; return this.muda(outro); }
    this.podeTrocar = nova;
    if (this.troca >= 1 && !nova) return;
    if (this.troca < 1 && !pronto(R, this.antes)) { if (!nova) return; this.troca = 1; }
    this.semDesenho(false); this.pintou = true;
    const r = this.receita(), lx = cx + w / 2 - m.dir, esc = m.esc;
    const cena = (t) => (t === 'motor' ? { ...r.comum, ...this.eixoDaBarra(p, cx, topo, w, h) } : {
      ...r.comum, ...r[t](232 * this.dpr), dpr: this.dpr, vira: 1 - 2 * desceu || 1e-3, ilha: [cx, topo, w, h], raio: Math.min(m.raio, h / 2), cam: [(cx - lx) / esc, 1 / esc, m.hor],
      sol: [(cx - w / 2 + m.sol - lx) / esc, m.solk * (1 - p.uso) + 0.02 + 0.2 * (1 - m.solk), m.solr],
      corte: m.corte, scrim: Math.max(0, m.scrim * (t === 'campo' ? 1.12 : 1)), scrimd: Math.max(0, m.scrimd * (t === 'campo' ? 1.25 : 1)), scrimf: t === 'campo' ? 0.20 : 0.26, vaza: p.vaza, exp: p.exp, borda: 1, raios: 0.4,
      bicho: 1.18 + 0.42 * Math.max(0, Math.min(1, (76 - esc) / 49)), fim: FIM
    });
    const area = p.vaza > 0.01 ? [0, 0, this.W, this.H] : [cx - w / 2 - 70, topo - 70, w + 140, h + 170], pinte = (t, e, junta) => pinta(R, t, e, this.luz.width, this.luz.height, area, junta);
    if (this.troca < 1) { pinte(this.antes, cena(this.antes), null); if (nova) pinte(this.tema, cena(this.tema), suave(this.troca)); }
    else {
      const e = cena(this.tema);
      if (this.costura) pinte(this.tema, { ...e, t: this.t - this.velho[0], vt: this.brisa - this.velho[1] }, null);
      pinte(this.tema, e, this.costura ? suave(this.costura) : null);
      // com o tema escolhido na tela, os outros vão sendo preparados para a troca ser na hora
      for (const t in LUGARES) prepara(R, t);
    }
  }
}
