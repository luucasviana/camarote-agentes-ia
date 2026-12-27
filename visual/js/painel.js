// Camarote: o painel que abre pelo ícone da barra de tarefas.
//
//   const painel = new Painel(elemento, (acao) => { ... });
//   painel.recebe({ ...dados });
//
// Recebe os mesmos dados da barrinha e mais quatro: conectando, problema, abreComWindows e nova.
const MARCA_PAINEL = `
<div class="painel" role="dialog" aria-label="Painel do Camarote">
  <div class="topo"><img class="ico" alt="" width="32" height="32" src="arte/icone.png"><strong>Camarote</strong><span class="lig"><i></i><span class="ligt"></span></span></div>
  <div class="falta">
    <h2></h2>
    <p></p>
    <button class="conecta" type="button"><span></span></button>
  </div>
  <div class="trio" role="group" aria-label="Tema da barrinha"><button type="button" data-tema-op="mar"><canvas aria-hidden="true"></canvas><span>Mar</span></button><button type="button" data-tema-op="campo"><canvas aria-hidden="true"></canvas><span>Campo</span></button><button type="button" data-tema-op="motor"><canvas aria-hidden="true"></canvas><span>Motor</span></button></div>
  <button class="chave" type="button" role="switch" aria-checked="false"><span>Abrir junto com o Windows</span><i></i></button>
  <p class="porque">O aplicativo do Claude não informa quanto do limite da semana já foi. A barrinha avisa quando ele acabar.</p>
  <div class="nova" hidden><i></i><p></p><button class="atualiza" type="button"></button></div>
  <div class="pe"><button class="desliga" type="button">Desconectar</button><button class="sair" type="button">Sair</button></div>
</div>
<p class="vivo" aria-live="polite"></p>`;

class Painel extends Cena {
  constructor(raiz, aoAgir) {
    raiz.classList.add('fw', 'janela-painel');
    raiz.innerHTML = MARCA_PAINEL;
    // as três cenas são pintadas numa tela só, fora da página, e copiadas para cada botão
    super(document.createElement('canvas'));
    this.raiz = raiz;
    this.aoAgir = aoAgir || (() => {});
    this.q = (s) => raiz.querySelector(s);
    this.dados = { tema: 'mar', conectado: false, conectando: false, problema: '', abreComWindows: false, claudeAberto: null, sessoes: [], pedidos: [], limites: null, nova: null };
    this.opcoes = [...raiz.querySelectorAll('[data-tema-op]')].map((b, i) => { const c = b.querySelector('canvas'); return { t: b.dataset.temaOp, b, c, i, x: c.getContext('2d', { alpha: false }), ant: 0 }; });
    this.luz.width = 256; this.luz.height = 160;
    this.R = this.monta();
    const o = this.ouve.bind(this), age = (s, f) => o(this.q(s), 'click', () => this.aoAgir(f()));
    this.opcoes.forEach((a) => o(a.b, 'click', () => { if (a.t !== this.dados.tema) this.aoAgir({ tipo: 'tema', valor: a.t }); }));
    o(this.q('.conecta'), 'click', () => { if (!this.dados.conectando) this.aoAgir({ tipo: 'conectar' }); });
    age('.desliga', () => ({ tipo: 'desconectar' }));
    age('.chave', () => ({ tipo: 'abreComWindows', valor: !this.dados.abreComWindows }));
    o(this.q('.atualiza'), 'click', () => { if (this.dados.nova.baixado === null) this.aoAgir({ tipo: 'atualizar' }); });
    age('.sair', () => ({ tipo: 'sair' }));
    o(raiz, 'keydown', (e) => { if (e.key === 'Escape') this.aoAgir({ tipo: 'fecharPainel' }); });
    this.ro = new ResizeObserver(() => this.altura());
    this.ro.observe(this.q('.painel'));
    this.soltar.push(() => this.ro.disconnect());
    this.recebe({});
    this.raf = requestAnimationFrame((x) => this.passo(x));
  }

  recebe(d) {
    const a = this.dados, antes = { ...a };
    for (const k of Object.keys(a)) if (d && d[k] !== undefined) a[k] = d[k];
    const v = a.conectado, p = this.q('.painel'), foco = document.activeElement;
    this.raiz.dataset.tema = this.tema = this.antes = a.tema in LUGARES ? a.tema : 'mar';
    p.classList.toggle('sem', !v); p.classList.toggle('indo', !v && !!a.conectando); p.classList.toggle('ruim', !v && !!a.problema && !a.conectando);
    this.q('.ligt').textContent = v ? 'Conectado' : 'Sem conexão';
    this.q('.falta h2').textContent = a.problema && !a.conectando ? 'Não deu para conectar' : 'Falta só conectar com o Claude';
    this.q('.falta p').textContent = a.problema && !a.conectando ? limpa(a.problema) : 'Ele vai avisar a barrinha quando começar, precisar de você ou terminar. Tudo fica no seu computador.';
    this.q('.conecta span').textContent = a.conectando ? 'Conectando' : a.problema ? 'Tentar de novo' : 'Conectar com o Claude';
    this.q('.conecta').setAttribute('aria-disabled', !!a.conectando);
    this.q('.chave').setAttribute('aria-checked', !!a.abreComWindows);
    this.opcoes.forEach((x) => x.b.setAttribute('aria-pressed', x.t === a.tema));
    // quem usa o teclado não perde o lugar quando o botão some
    if (v && !antes.conectado && foco === this.q('.conecta')) this.q('.trio [aria-pressed=true]').focus({ preventScroll: true });
    if (!v && antes.conectado && foco === this.q('.desliga')) this.q('.conecta').focus({ preventScroll: true });
    if (v !== antes.conectado || a.conectando !== antes.conectando) this.q('.vivo').textContent = v ? 'Conectado ao Claude' : a.conectando ? 'Conectando com o Claude' : 'Sem conexão com o Claude';
    const nova = a.nova, baixando = !!nova && nova.baixado !== null, aviso = !nova ? '' : baixando ? 'Baixando. No fim, o Camarote fecha e abre de novo sozinho.' : nova.problema || 'Saiu a versão ' + nova.versao;
    this.q('.nova').hidden = !nova;
    if (this.q('.nova p').textContent !== aviso) this.q('.nova p').textContent = this.q('.vivo').textContent = aviso;
    this.q('.atualiza').textContent = baixando ? nova.baixado + '%' : nova && nova.problema ? 'Tentar de novo' : 'Atualizar';
    this.q('.atualiza').setAttribute('aria-disabled', baixando);
    // as miniaturas mostram a mesma situação da barrinha
    const S = Array.isArray(a.sessoes) ? a.sessoes : [], n = S.filter((s) => s.estado === 'trabalhando').length, sem = a.limites && a.limites.semana;
    this.est = v ? 'work' : 'off'; this.andando = v ? Math.min(5, n || 2) : 0;
    this.papeis = [0, 1, 2, 3, 4].map((i) => (v ? (i < this.andando ? 'anda' : '') : i < 2 ? 'para' : ''));
    this.q('.porque').hidden = !!sem;
    this.uso = sem && sem.usado >= 0 ? Math.min(0.98, sem.usado / 100) : SEM_LIMITE;
    this.altura();
  }
  // a janela do painel tem o tamanho exato do conteúdo
  altura() { const h = Math.ceil(this.q('.painel').getBoundingClientRect().height); if (h && h !== this.disse) { this.disse = h; this.aoAgir({ tipo: 'alturaPainel', valor: h }); } }

  apresenta() { this.disse = 0; this.altura(); }

  passo(agora) {
    if (!this.vivo) return;
    this.raf = -1;
    const dt = Math.min(0.05, Math.max(0, (agora - (this.ant || agora)) / 1000));
    this.ant = agora;
    if (!this.calmo) this.t += dt;
    if (this.t - this.base > 3600) { this.base = this.t - 9; this.baseV = this.brisa; }
    this.caminhaLuz(dt);
    if (this.R) this.miniaturas(agora);
    this.raf = !this.calmo || !this.opcoes.every((a) => a.feita) ? requestAnimationFrame((x) => this.passo(x)) : 0;
  }
  acorda() { if (this.vivo && !this.raf) { this.ant = 0; this.opcoes.forEach((a) => { a.feita = false; }); this.raf = requestAnimationFrame((x) => this.passo(x)); } }

  // cada opção de tema mostra a cena de verdade, pequenininha. Uma por vez, dez vezes por segundo
  miniaturas(agora) {
    const r = this.receita(), d = this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vez = ((this.vez || 0) + 1) % (this.opcoes.length * 2);
    this.opcoes.forEach((a, i) => {
      const w = a.b.clientWidth, h = a.b.clientHeight;
      if (!w || (a.feita && this.vez !== i * 2)) return;
      if (!pronto(this.R, a.t)) return;
      const pw = Math.round(w * d), ph = Math.round(h * d);
      if (a.c.width !== pw || a.c.height !== ph) { a.c.width = pw; a.c.height = ph; }
      if (this.luz.width < pw || this.luz.height < ph) { this.luz.width = Math.max(this.luz.width, pw); this.luz.height = Math.max(this.luz.height, ph); }
      if (!a.feita && !a.ant) for (let q = 0; q < 60; q++) this.frota(0.1, a.t, true);
      this.frota(Math.min(0.1, a.ant ? (agora - a.ant) / 1000 : 0), a.t); a.ant = agora;
      const esc = h * 0.70, hor = h * 0.735, lx = w * 0.66;
      if (a.t === 'motor') pinta(this.R, 'motor', { ...this.eixoMiudo(this.p, w, h, d) }, pw, ph, null);
      else pinta(this.R, a.t, {
        ...r.comum, ...r[a.t](0), dpr: d, ilha: [w / 2, 0, w, h], raio: 0, cam: [(w / 2 - lx) / esc, 1 / esc, hor], sol: [(w * 0.24 - lx) / esc, 0.80 * (1 - r.comum.uso) + 0.04, 0.10],
        corte: h + 30, scrim: 66, scrimd: 0, scrimf: 0.34, topo: 0, vaza: 0, exp: 0.92, borda: 0, raios: 0, bicho: 1.7
      }, pw, ph, null);
      a.x.drawImage(this.luz, 0, this.luz.height - ph, pw, ph, 0, 0, pw, ph);
      a.feita = true;
      a.b.classList.add('feita');
    });
  }
}
