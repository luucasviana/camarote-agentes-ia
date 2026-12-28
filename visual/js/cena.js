// Camarote: o motor de desenho dos três temas. Não precisa mexer aqui para ligar o programa ao Claude.
// Quem manda na cena é barra.js, por três coisas: est (a situação), papeis (o que cada sessão faz) e uso (o limite).
const L = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)); };
const mistura = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const escala = (cores) => cores.map((k) => [k[0], ...k.slice(1).map(L)]);
// cores conforme o limite usado: zênite, meio, horizonte, sol e o chão de cada tema
const CEU = {
  mar: escala([
    [0, '#2F78B4', '#86BFD8', '#FDEBC6', '#FFF0CC', '#0F4C6B'],
    [0.38, '#23699F', '#8DBCCB', '#F6DDB2', '#FFE7B4', '#0E4A63'],
    [0.62, '#1F5C80', '#DB8A78', '#FFB47C', '#FFBC7A', '#123E55'],
    [0.80, '#23386A', '#C05A64', '#FF9350', '#FF9A4E', '#142F4C'],
    [0.94, '#15183F', '#4A2D66', '#D0596A', '#FF7650', '#101F3C'],
    [1, '#0A1030', '#1B1E47', '#5B3560', '#C2506A', '#0B1730']
  ]),
  campo: escala([
    [0, '#3487C6', '#A5CFE2', '#F3EEDC', '#FFF4DC', '#9CC06A', '#3F7A3C'],
    [0.38, '#33809F', '#B4D3D3', '#FAEBCB', '#FFEEC6', '#A2BD62', '#3E7638'],
    [0.62, '#3A789F', '#DAD8C2', '#FFD69C', '#FFD79A', '#B4B85C', '#41713A'],
    [0.80, '#34508A', '#D9977C', '#FFB56A', '#FFB064', '#C08F48', '#465A30'],
    [0.94, '#171B42', '#5A3560', '#DE6E5C', '#FF8450', '#6A5240', '#26351F'],
    [1, '#0A1030', '#1E1E48', '#6A3A58', '#C2506A', '#2C3340', '#101E1C']
  ])
};
const NOITE = {
  mar: ['#050A1E', '#0C1B3C', '#28466F', '#9FB4DD', '#07172A'].map(L),
  campo: ['#050A1E', '#0D1E3C', '#2A4A66', '#9FB4DD', '#17383C', '#0A1D1F'].map(L)
};
const FUNDO = L('#0C3246');
function ceuDe(tema, p, noite) {
  const C = CEU[tema], N = NOITE[tema];
  let i = 0; while (i < C.length - 2 && p > C[i + 1][0]) i++;
  const a = C[i], b = C[i + 1], t = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])));
  const r = N.map((n, j) => mistura(mistura(a[j + 1], b[j + 1], t), n, noite));
  if (tema === 'mar') r.push(mistura(r[4], FUNDO, 0.7));
  return r;
}
function cria(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const tela = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tela);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.getExtension('EXT_shader_texture_lod');
  return { gl, tela, ext: gl.getExtension('KHR_parallel_shader_compile'), temas: {} };
}
// peças esculpidas em 3D: a tinta e quanto cada luz chega em cada ponto. A cena acende tudo ao vivo
const PRANCHA = { w: 1024, h: 592, passo: 680, W: 1024, H: 2048 };
async function figura(b64) {
  const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
  const f = new Blob([u], { type: 'image/webp' }), im = await createImageBitmap(f, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => createImageBitmap(f));
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data;
}
function pecas(R, tema) {
  const { gl } = R, A = { tx: gl.createTexture(), ok: false, erro: false }, P = PRANCHA;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.activeTexture(gl.TEXTURE0);
  Promise.all(ARTE[tema].map(figura)).then(([cor, luz]) => {
    if (gl.isContextLost()) return;
    // três andares na mesma imagem: tinta + cobertura; céu, sol alto, sol baixo; lâmpada, janela, linha da água
    const d = new Uint8Array(P.W * P.H * 4), n = P.w * P.h, g = (k, i) => luz[(n * k + i) * 4];
    const linha = new Uint8Array(P.w).fill(64);
    if (tema === 'mar') for (let x = 0; x < P.w; x++) for (let y = P.h - 1; y > P.h - 58; y--) if (g(0, y * P.w + x) > 110) { const v = (P.h - y) / P.h * MAR.h + MAR.y; linha[x] = Math.max(0, Math.min(255, Math.round((-0.030 - v) / 0.060 * 255))); break; }
    const andar = (k, pinta) => { for (let y = -30; y < P.passo - 30; y++) { const yy = Math.max(0, Math.min(P.h - 1, y)), o = (P.h - 1 - yy) * P.w, l = P.passo * k + y; if (l < 0 || l >= P.H) continue; let j = l * P.W * 4; for (let x = 0; x < P.w; x++, j += 4) pinta(j, o + x, x, y === yy); } };
    andar(0, (j, i, x, dentro) => { d[j] = cor[i * 4]; d[j + 1] = cor[i * 4 + 1]; d[j + 2] = cor[i * 4 + 2]; d[j + 3] = dentro ? g(0, i) : 0; });
    andar(1, (j, i) => { d[j] = g(1, i); d[j + 1] = g(2, i); d[j + 2] = g(3, i); d[j + 3] = 255; });
    andar(2, (j, i, x) => { d[j] = g(4, i); d[j + 1] = g(5, i); d[j + 2] = tema === 'mar' ? linha[x] : g(6, i); d[j + 3] = 255; });
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, P.W, P.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0); A.ok = true;
  }).catch(() => { A.erro = true; });
  return A;
}
const MAR = { x: -0.72, y: -0.104, w: 1.8416, h: 1.0648 };
// com a barrinha embaixo, a luz do alerta sobe em vez de descer. "uVira" vai de 1, em cima, a -1, embaixo.
// desenhos.js é gerado e não se edita: a troca é feita aqui, na hora de entregar o texto à placa de vídeo
const VIRA = [
  ['uniform vec2 uRes;', 'uniform vec2 uRes;uniform float uVira;'],
  ['vec2(cc,-.055-.05*ss)', 'vec2(cc,(-.055-.05*ss)*uVira)'],
  ['s.y<uFim)', '(s.y<uFim||uVira<1.))'],
  ['smoothstep(uFim,uFim*.42,s.y)', 'mix(smoothstep(0.,uFim*.58,s.y),smoothstep(uFim,uFim*.42,s.y),uVira*.5+.5)']
];
// a placa de vídeo prepara cada tema em segundo plano; só depois ele aparece
function prepara(R, tema) {
  if (R.temas[tema]) return;
  const { gl } = R, pr = gl.createProgram(), onde = {};
  R.arte = R.arte || {}; if (ARTE[tema]) R.arte[tema] = pecas(R, tema);
  if (tema === 'campo') R.bichos = new Bichos(gl, CAPIVARA, PELO_V, PELO_F); else if (tema === 'mar') R.velas = new Veleiros(gl, VELA_V, VELA_F);
  const faz = (tipo, texto) => { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(pr, s); };
  faz(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
  faz(gl.FRAGMENT_SHADER, VIRA.reduce((texto, [de, para]) => texto.replace(de, para), DESENHO[tema]));
  gl.bindAttribLocation(pr, 0, 'a');
  gl.linkProgram(pr);
  R.temas[tema] = { pr, ok: false, erro: false, u: (n) => (n in onde ? onde[n] : (onde[n] = gl.getUniformLocation(pr, n))) };
}
function pronto(R, tema) {
  prepara(R, tema);
  const T = R.temas[tema], { gl, ext } = R;
  if (T.ok || T.erro) return T.ok;
  if (R.arte[tema] && !R.arte[tema].ok && !R.arte[tema].erro) return false;
  const prs = [T.pr, ...(tema === 'motor' ? [] : [(tema === 'campo' ? R.bichos : R.velas).pr])];
  if (ext && !prs.every((p) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))) return false;
  T.ok = prs.every((p) => gl.getProgramParameter(p, gl.LINK_STATUS)); T.erro = !T.ok;
  return T.ok;
}
// "junta" mistura este desenho com o que já está pintado, na troca de tema
function pinta(R, tema, e, vw, vh, recorte, junta) {
  if (tema === 'motor') return pintaEixo(R, e, vw, vh, recorte, junta);
  const { gl } = R, { pr, u } = R.temas[tema], um = (n, v) => gl.uniform1f(u(n), v);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.tela); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, vw, vh);
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  if (junta == null) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  else { gl.enable(gl.BLEND); gl.blendColor(junta, junta, junta, junta); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); }
  if (recorte) { const [x, y, w, h] = recorte.map((v) => v * e.dpr); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x), Math.floor(vh - y - h), Math.ceil(w), Math.ceil(h)); }
  const [z, m, h, s, a, b] = ceuDe(tema, e.uso, e.noite);
  gl.uniform2f(u('uRes'), vw, vh);
  um('uDpr', e.dpr); um('uVira', e.vira || 1); um('uT', e.t); um('uRad', e.raio); um('uExp', e.exp); um('uNoite', e.noite); um('uLua', e.lua);
  um('uCorte', e.corte); um('uScrim', e.scrim); um('uScrimD', e.scrimd); um('uScrimF', e.scrimf); um('uTopo', e.topo || 0); um('uVaza', e.vaza); um('uFeixe', e.feixe); um('uAng', e.ang);
  um('uSolV', e.solv); um('uTarde', Math.max(0, Math.min(1, (e.uso - 0.15) / 0.7))); um('uCasa', e.casa); um('uGrao', e.grao); um('uBorda', e.borda); um('uRaio', e.raios);
  gl.uniform4fv(u('uIsl'), e.ilha); gl.uniform3fv(u('uCam'), e.cam); gl.uniform3fv(u('uSol'), e.sol); gl.uniform4fv(u('uLamp'), e.lamp);
  gl.uniform3fv(u('uCz'), z); gl.uniform3fv(u('uCm'), m); gl.uniform3fv(u('uCh'), h); gl.uniform3fv(u('uCs'), s); gl.uniform3fv(u('uCa'), a); gl.uniform3fv(u('uCf'), b);
  const junto = (k) => e.frota.reduce((r, f) => { r.push(...f[k]); return r; }, []);
  gl.uniform4fv(u('uB[0]'), junto('p'));
  const Q = tema === 'mar' ? TILE : QUADRO;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (tema === 'mar' ? R.velas : R.bichos).tx); gl.uniform1i(u('uCap'), 0); gl.uniform4f(u('uQ'), Q.pw, Q.ph, Q.W, Q.H);
  if (R.arte[tema]) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.arte[tema].tx); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u('uArte'), 1); }
  if (tema === 'mar') { gl.uniform4fv(u('uBc[0]'), junto('c')); gl.uniform4fv(u('uBl[0]'), junto('l')); }
  else { gl.uniform4fv(u('uBx[0]'), junto('x')); um('uVento', e.vento); um('uVt', e.vt); um('uBicho', e.bicho || 1); um('uFim', e.fim || 1e4); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// ossos: 0 corpo, 1 pescoço, 2 cabeça, 3 e 4 orelhas, 5-8 pata da frente (lado z+), 9-12 a outra, 13-16 pata de trás (z+), 17-20 a outra, 21 laranja
const m3 = {
  t: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z],
  z: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; },
  x: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; },
  y: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; },
  v: (...ms) => ms.reduce((a, b) => { const r = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0); return r; }),
  em: (p, ...r) => m3.v(m3.t(p[0], p[1], p[2] || 0), ...r, m3.t(-p[0], -p[1], -(p[2] || 0))),
  p: (m, x, y) => [m[0] * x + m[1] * y + m[3], m[4] * x + m[5] * y + m[7]]
};
const OS = { S: [0.325, 0.420], E: [0.283, 0.290], W: [0.322, 0.122], B: [0.332, 0.036], H: [-0.235, 0.470], K: [-0.120, 0.310], A: [-0.312, 0.155], C: [-0.268, 0.038] };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), angu = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const lig = (a, b, t) => a + (b - a) * t, degrau = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gira = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const osso = (ra, rb, a, b) => m3.v(m3.t(a[0], a[1], 0), m3.z(angu(a, b) - angu(ra, rb)), m3.t(-ra[0], -ra[1], 0));
function dobra(P, Q, l1, l2, lado) { // acha o cotovelo ou o joelho
  const D = dist(P, Q), d = Math.max(Math.abs(l1 - l2) + 0.004, Math.min(l1 + l2 - 0.002, D)), b = angu(P, Q);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * lado;
  return [[P[0] + l1 * Math.cos(b + a), P[1] + l1 * Math.sin(b + a)], [P[0] + d * Math.cos(b), P[1] + d * Math.sin(b)]];
}
const curva = (u, pts) => { let i = 0; while (i < pts.length - 2 && u > pts[i + 1][0]) i++; const [a, va] = pts[i], [b, vb] = pts[i + 1]; return lig(va, vb, degrau(a, b, u)); };
const APOIO = 0.64;
// um passo: apoio (o pé fica parado no chão enquanto o corpo passa) e balanço (o pé volta para a frente)
function passada(f) {
  f -= Math.floor(f);
  if (f < APOIO) { const u = f / APOIO; return { x: 0.5 - u, y: 0, pf: curva(u, [[0, 0.10], [0.25, 0], [0.55, -0.06], [1, -0.62]]), pt: curva(u, [[0, 0.20], [0.3, 0.06], [0.6, -0.08], [1, -0.62]]), ded: 0 }; }
  const u = (f - APOIO) / (1 - APOIO), e = u * u * (3 - 2 * u);
  return { x: -0.5 + e, y: Math.sin(Math.PI * Math.pow(u, 0.75)), pf: curva(u, [[0, -0.62], [0.38, -1.25], [1, 0.10]]), pt: curva(u, [[0, -0.62], [0.35, -0.95], [1, 0.20]]), ded: Math.sin(Math.PI * Math.pow(u, 0.65)) * 0.75 };
}
// p: fase, anda, deita, agua, cab (sobe +), olha (vira), sono, resp, ore [e, d], laranja
function pose(p) {
  const M = new Float32Array(66 * 4), poe = (i, m) => M.set(m, i * 12);
  const an = p.anda, d = p.deita, ag = p.agua, f = p.fase, w2 = 4 * Math.PI * f, w1 = 2 * Math.PI * f;
  const dy = -0.018 * an + 0.0065 * an * Math.cos(w2 + 0.6) - 0.216 * d - 0.468 * ag + 0.0022 * p.resp;
  const inc = 0.014 * an * Math.sin(w2) - 0.030 * d + 0.05 * ag, rol = 0.022 * an * Math.sin(w1 + 0.4);
  const C = m3.v(m3.t(0, dy, 0), m3.em([0, 0.45, 0], m3.z(inc), m3.x(rol), m3.y(0.030 * an * Math.sin(w1))));
  const cb = p.cab + 0.030 * an * Math.sin(w2 + 2.2);
  const P = m3.v(C, m3.em([0.335, 0.470, 0], m3.z(cb * 0.60), m3.y(p.olha * 0.45))), K = m3.v(P, m3.em([0.515, 0.530, 0], m3.z(cb * 0.50), m3.y(p.olha * 0.55), m3.x(p.olha * 0.10)));
  poe(0, C); poe(1, P); poe(2, K);
  poe(3, m3.v(K, m3.em([0.560, 0.622, 0.066], m3.x(0.35 * p.ore[0]), m3.z(0.45 * p.ore[0] + 0.25 * p.sono)))); poe(4, m3.v(K, m3.em([0.560, 0.622, -0.066], m3.x(-0.35 * p.ore[1]), m3.z(0.45 * p.ore[1] + 0.25 * p.sono))));
  poe(21, p.laranja > 0.01 ? m3.v(K, m3.em([0.604, 0.652, 0], [p.laranja, 0, 0, 0, 0, p.laranja, 0, 0, 0, 0, p.laranja, 0])) : [0, 0, 0, 0, 0, 0, 0, -9, 0, 0, 0, 0]);
  const O = OS, l = { se: dist(O.S, O.E), ew: dist(O.E, O.W), hk: dist(O.H, O.K), ka: dist(O.K, O.A) };
  [[5, 0.25], [9, 0.75]].forEach(([b, of]) => { // patas da frente
    const s = passada(f + of), S0 = m3.p(C, O.S[0] + 0.075 * s.x * an, O.S[1] + 0.008 * an * Math.abs(s.x)), lado = b === 5 ? 1 : -1;
    const bx = lig(lig(O.B[0], 0.365 + 0.350 * s.x, an), 0.500 + 0.020 * lado, d), by = Math.max(lig(O.B[1] + 0.056 * s.y * an, 0.026, d), 0.030 + 0.085 * Math.sin(s.ded * an) * (1 - d)) - 0.468 * ag, gi = lig(s.pf * an, 1.20, d), B = [bx, by];
    const v = gira([O.W[0] - O.B[0], O.W[1] - O.B[1]], gi), W = [B[0] + v[0], B[1] + v[1]];
    const [E, W2] = dobra(S0, W, l.se, l.ew, -1), B2 = [W2[0] - v[0], W2[1] - v[1]];
    poe(b, osso(O.S, O.E, S0, E)); poe(b + 1, osso(O.E, O.W, E, W2)); poe(b + 2, osso(O.W, O.B, W2, B2)); poe(b + 3, m3.v(m3.t(B2[0], B2[1], 0), m3.z(lig(-s.ded * an, 0.02, d)), m3.t(-O.B[0], -O.B[1], 0)));
  });
  [[13, 0], [17, 0.5]].forEach(([b, of]) => { // patas de trás
    const s = passada(f + of), H0 = m3.p(C, O.H[0], O.H[1]), lado = b === 13 ? 1 : -1;
    const bx = lig(lig(O.C[0], -0.335 + 0.350 * s.x, an), -0.150 + 0.015 * lado, d), by = Math.max(lig(O.C[1] + 0.058 * s.y * an, 0.032, d), 0.032 + 0.150 * Math.sin(s.ded * 0.8 * an) * (1 - d)) - 0.468 * ag, gi = lig(s.pt * an, 1.10, d), B = [bx, by];
    const v = gira([O.A[0] - O.C[0], O.A[1] - O.C[1]], gi), A = [B[0] + v[0], B[1] + v[1]];
    const [Kn, A2] = dobra(H0, A, l.hk, l.ka, 1), B2 = [A2[0] - v[0], A2[1] - v[1]];
    poe(b, osso(O.H, O.K, H0, Kn)); poe(b + 1, osso(O.K, O.A, Kn, A2)); poe(b + 2, osso(O.A, O.C, A2, B2)); poe(b + 3, m3.v(m3.t(B2[0], B2[1], 0), m3.z(lig(-s.ded * 0.8 * an, 0.02, d)), m3.t(-O.C[0], -O.C[1], 0)));
  });
  return M;
}
const PARADA = { fase: 0, anda: 0, deita: 0, agua: 0, cab: 0, olha: 0, sono: 0, resp: 0, ore: [0, 0], laranja: 0, pisca: 0 };
// quadro de cada capivara: 1.52 x 1.14 unidades, pés em y = 0
const QUADRO = { x0: -0.76, y0: -0.16, w: 1.52, h: 1.14, pw: 400, ph: 300, W: 2048, H: 512 }, MEIO = 0.170, CIMA = 0.13;
class Bichos {
  constructor(gl, dado, vs, fs) {
    this.gl = gl;
    const s = atob(dado.b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
    this.d = dado; this.nt = dado.t * 3;
    this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, u.subarray(0, dado.n * 24), gl.STATIC_DRAW);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, u.slice(dado.n * 24), gl.STATIC_DRAW);
    const pr = this.pr = gl.createProgram(), onde = {};
    for (const [t, x] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(pr, h); this['e' + t] = h; }
    ['aP', 'aN', 'aF', 'aJ', 'aW'].forEach((n, i) => gl.bindAttribLocation(pr, i, n));
    gl.linkProgram(pr);
    this.u = (n) => (n in onde ? onde[n] : (onde[n] = gl.getUniformLocation(pr, n)));
    const Q = QUADRO;
    this.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Q.W, Q.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tx, 0);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, Q.W, Q.H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  erro() { const gl = this.gl; return gl.getProgramParameter(this.pr, gl.LINK_STATUS) ? '' : (gl.getShaderInfoLog(this['e' + gl.VERTEX_SHADER]) || '') + (gl.getShaderInfoLog(this['e' + gl.FRAGMENT_SHADER]) || '') + gl.getProgramInfoLog(this.pr); }
  // lista: [{ pose, giro, tom:[r,g,b,semente], luz:{L,Lc,Ac,Ab,R,Rc,D,Dc} }]
  desenha(lista, camadas) {
    const gl = this.gl, u = this.u, Q = QUADRO;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.useProgram(this.pr);
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, Q.W, Q.H); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
    [[4, gl.UNSIGNED_SHORT, 0], [4, gl.BYTE, 8], [4, gl.BYTE, 12], [4, gl.UNSIGNED_BYTE, 16, false], [4, gl.UNSIGNED_BYTE, 20]].forEach(([n, t, o, z], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z !== false, 24, o); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3fv(u('uMin'), this.d.min); gl.uniform3fv(u('uTam'), this.d.tam);
    const cc = Math.cos(CIMA), sc = Math.sin(CIMA), sx = 2 / Q.w, sy = 2 / Q.h;
    lista.forEach((b, i) => {
      if (!b) return;
      gl.viewport(i * Q.pw, 0, Q.pw, Q.ph);
      const c = Math.cos(b.giro), s = Math.sin(b.giro);
      // da capivara para a tela: gira em volta do meio do corpo, câmera um pouco acima
      const X = [c, 0, s], Y = [s * sc, cc, -c * sc], Z = [-s * cc, sc, c * cc], k = MEIO;
      gl.uniform4fv(u('uV[0]'), [X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0]);
      gl.uniform4f(u('uCam'), sx, sy, k, -1 - Q.y0 * sy);
      gl.uniform4fv(u('uO[0]'), b.pose);
      gl.uniform4fv(u('uTom'), b.tom); gl.uniform1f(u('uPisca'), b.pisca || 0); gl.uniform1f(u('uPelo'), b.pelo || 1); gl.uniform1f(u('uFio'), Math.max(0.28, Math.min(1, Q.pw / Q.w * 0.56 / 158)));
      for (const n in b.luz) gl.uniform3fv(u('u' + n), b.luz[n]);
      gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(u('uH'), 0);
      gl.drawElements(gl.TRIANGLES, this.nt, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.BLEND); gl.depthMask(false);
      for (let j = 1; j <= camadas; j++) { gl.uniform1f(u('uH'), j / camadas); gl.drawElements(gl.TRIANGLES, this.nt, gl.UNSIGNED_SHORT, 0); }
    });
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.generateMipmap(gl.TEXTURE_2D);
    for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
  }
}

// O veleiro: proa em x+, mastro em x = 0.02, linha d'água em y = 0, boreste em z+.
// peças: 0 casco, 1 convés, 2 cabine, 3 cockpit, 4 mastro, 5 vela grande, 6 genoa, 7 vela dobrada na retranca, 8 genoa enrolada, 9 cabos, 10 borda, 11 retranca
const MASTRO = 0.02, TOPO = 1.2;
const VELEIRO = (() => {
  const v = [], ix = [], S = Math.sin, C = Math.cos, PI = Math.PI, { pow, min, max, abs, sqrt, sign } = Math;
  const malha = (nu, nv, peca, f) => {
    const b = v.length / 8, e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, w = j / nv, p = f(u, w), a = f(min(1, u + e), w), a2 = f(max(0, u - e), w), c = f(u, min(1, w + e)), c2 = f(u, max(0, w - e));
      const p1 = [0, 1, 2].map((k) => a[k] - a2[k]), p2 = [0, 1, 2].map((k) => c[k] - c2[k]);
      const n = [p1[1] * p2[2] - p1[2] * p2[1], p1[2] * p2[0] - p1[0] * p2[2], p1[0] * p2[1] - p1[1] * p2[0]], l = Math.hypot(...n) || 1;
      v.push(p[0], p[1], p[2], peca, n[0] / l, n[1] / l, n[2] / l, p[3] || 0);
      if (i < nu && j < nv) { const k = b + j * (nu + 1) + i; ix.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); }
    }
  };
  const passo = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // casco: borda que sobe na proa, boca cheia no meio, proa lançada e espelho de popa
  const borda = (s) => 0.146 + 0.056 * pow(max(0, (s - 0.35) / 0.65), 2) + 0.020 * pow(max(0, (0.35 - s) / 0.35), 2);
  const boca = (s) => 0.152 * (s < 0.42 ? 0.72 + 0.28 * S(s / 0.42 * PI / 2) : pow(max(0, 1 - pow((s - 0.42) / 0.58, 2.1)), 0.80));
  const ondeX = (s, q) => { const xs = -0.440 - 0.032 * q, xb = 0.405 + (q > 0 ? 0.098 * pow(q, 0.85) : 0.3 * q); return xs + (xb - xs) * s; };
  const meia = (s, q) => { const k = 0.86 - 0.36 * pow(s, 5); return boca(s) * (q > 0 ? k + (1 - k) * pow(q, 0.65) : k * (1 + q * 0.9)); };
  for (const l of [1, -1]) {
    malha(30, 9, 0, (u, w) => { const s = l > 0 ? u : 1 - u, q = 1 - 1.40 * w, h = borda(s); return [ondeX(s, q), q * h, l * meia(s, q), h * (1 - q)]; });
    malha(30, 1, 10, (u, w) => { const s = l > 0 ? u : 1 - u, h = borda(s), b = boca(s); return [ondeX(s, 1), h + 0.005 * S(w * PI) + 0.004, l * (b + 0.004 - w * min(b, 0.017))]; });
  }
  malha(8, 6, 0, (u, w) => { const q = 1 - 1.40 * w, h = borda(0); return [ondeX(0, q), q * h, meia(0, q) * (2 * u - 1), h * (1 - q)]; });
  const piso = (s) => borda(s) - 0.012;
  malha(30, 4, 1, (u, w) => { const z = 1 - 2 * w; return [ondeX(u, 0.93), piso(u) + 0.006 * (1 - z * z), 0.955 * boca(u) * z]; });
  const sDe = (x) => (x + 0.47) / 0.965;
  malha(4, 4, 3, (u, w) => { const x = -0.385 + 0.27 * u, z = 1 - 2 * w; return [x, piso(sDe(x)) + 0.011, 0.66 * boca(sDe(x)) * z, u]; });
  // cabine baixa, com a frente inclinada
  malha(26, 14, 2, (u, w) => {
    const x = -0.105 + 0.385 * u, a = PI * w, lz = min(0.082, 0.66 * boca(sDe(x))), alt = 0.060 * passo(-0.001, 0.02, u) * (1 - passo(0.56, 1, u));
    return [x, piso(sDe(x)) + 0.004 + alt * pow(abs(S(a)), 0.45), lz * sign(C(a)) * pow(abs(C(a)), 0.45) * (1 - 0.12 * pow(abs(S(a)), 2)), alt / 0.060];
  });
  // mastro, cruzetas e retranca
  const tubo = (peca, n, m, a, b, r0, r1) => {
    const d = [0, 1, 2].map((k) => b[k] - a[k]), l = Math.hypot(...d), t = d.map((k) => k / l), o = abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const c = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nm = (p) => { const h = Math.hypot(...p); return p.map((k) => k / h); };
    const e1 = nm(c(t, o)), e2 = c(t, e1);
    malha(n, m, peca, (u, w) => { const g = -2 * PI * u, r = r0 + (r1 - r0) * w; return [0, 1, 2].map((k) => a[k] + d[k] * w + r * (e1[k] * C(g) + e2[k] * S(g))).concat(w); });
  };
  tubo(4, 8, 6, [MASTRO, 0.15, 0], [MASTRO, TOPO, 0], 0.0125, 0.0080);
  tubo(4, 6, 1, [MASTRO, 0.79, -0.072], [MASTRO, 0.79, 0.072], 0.0042, 0.0042);
  tubo(11, 8, 2, [MASTRO, 0.224, 0], [-0.500, 0.224, 0], 0.0110, 0.0090);
  // velas: só os parâmetros; a forma nasce no desenho, com o vento
  const plano = (nu, nv, peca) => malha(nu, nv, peca, (u, w) => [u, w, 0]);
  plano(14, 26, 5); plano(12, 22, 6); plano(10, 40, 7); plano(8, 10, 8);
  const cheio = ix.length;
  // cabos: fitas finas entre dois pontos
  const cabo = (a, b) => { const k = v.length / 8; for (const [p, q, l] of [[a, b, -1], [a, b, 1], [b, a, 2], [b, a, -2]]) v.push(...p, 9, ...q, l); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
  cabo([-0.462, 0.168, 0], [MASTRO, TOPO - 0.01, 0]);
  for (const l of [1, -1]) { cabo([MASTRO - 0.03, 0.148, 0.146 * l], [MASTRO, 0.79, 0.072 * l]); cabo([MASTRO, 0.79, 0.072 * l], [MASTRO, 1.06, 0]); }
  cabo([0.462, 0.185, 0], [MASTRO + 0.008, 1.03, 0]);
  return { v: new Float32Array(v), i: new Uint16Array(ix), cheio, cabos: ix.length - cheio };
})();
// quadro de cada barco: 1.24 x 1.40 unidades, água em y = 0; embaixo o barco, em cima o reflexo
const TILE = { x0: -0.62, y0: -0.08, w: 1.24, h: 1.40, pw: 400, ph: 452, W: 0, H: 0 }, INCL = 0.11;
class Veleiros {
  constructor(gl, vs, fs) {
    this.gl = gl;
    this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, VELEIRO.v, gl.STATIC_DRAW);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, VELEIRO.i, gl.STATIC_DRAW);
    const pr = this.pr = gl.createProgram(), onde = {};
    for (const [t, x] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(pr, h); this['e' + t] = h; }
    ['aP', 'aN'].forEach((n, i) => gl.bindAttribLocation(pr, i, n));
    gl.linkProgram(pr);
    this.u = (n) => (n in onde ? onde[n] : (onde[n] = gl.getUniformLocation(pr, n)));
    this.tx = gl.createTexture(); this.fb = gl.createFramebuffer(); this.rb = gl.createRenderbuffer();
  }
  erro() { const gl = this.gl; return gl.getProgramParameter(this.pr, gl.LINK_STATUS) ? '' : (gl.getShaderInfoLog(this['e' + gl.VERTEX_SHADER]) || '') + (gl.getShaderInfoLog(this['e' + gl.FRAGMENT_SHADER]) || '') + gl.getProgramInfoLog(this.pr); }
  // k: quantos pontos do quadro para cada unidade do barco
  cabe(k) {
    const gl = this.gl, Q = TILE, pw = Math.min(408, Math.round(k * Q.w / 4) * 4), ph = Math.min(512, Math.round(pw * Q.h / Q.w)), g = pw > 204 || ph > 256 ? 2048 : 1024;
    Q.pw = pw; Q.ph = ph;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tx);
    if (g <= Q.W && this.feito) return;
    Q.W = g; Q.H = g / 2; this.feito = true;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Q.W, Q.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tx, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, Q.W, Q.H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // lista: [{ m: posição no mar, vela: [içada, retranca, barriga, tremor], genoa: [ângulo, barriga], cor, casco, luz }]
  desenha(lista, k, t) {
    this.cabe(k);
    const gl = this.gl, u = this.u, Q = TILE, V = VELEIRO;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.useProgram(this.pr);
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, Q.W, Q.H); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(u('uT'), t);
    gl.uniform4f(u('uCam'), 2 / Q.w, 2 / Q.h, -1 - Q.y0 * 2 / Q.h, Q.w / Q.pw);
    lista.forEach((b, i) => {
      gl.uniform4fv(u('uM[0]'), b.m); gl.uniform4fv(u('uVela'), b.vela); gl.uniform2fv(u('uGen'), b.genoa); gl.uniform3fv(u('uCor'), b.cor); gl.uniform3fv(u('uPint'), b.casco);
      for (const n in b.luz) { const x = b.luz[n]; if (x.length) gl.uniform3fv(u('u' + n), x); else gl.uniform1f(u('u' + n), x); }
      for (const f of [0, 1]) { // o barco e, visto de baixo, o reflexo dele
        gl.viewport(i * Q.pw, f * Q.ph, Q.pw, Q.ph);
        gl.uniform2f(u('uIncl'), Math.cos(INCL), f ? -Math.sin(INCL) : Math.sin(INCL));
        gl.disable(gl.BLEND); gl.depthMask(true); gl.drawElements(gl.TRIANGLES, V.cheio, gl.UNSIGNED_SHORT, 0);
        gl.enable(gl.BLEND); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, V.cabos, gl.UNSIGNED_SHORT, V.cheio * 2);
      }
    });
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.generateMipmap(gl.TEXTURE_2D);
    gl.disableVertexAttribArray(1);
  }
}
// posição no mar: rumo, caturro (proa sobe e desce), aderna (deita para o lado do vento) e onda
const navega = (rumo, caturro, aderna, onda) => m3.v(m3.t(0, onda, 0), m3.y(rumo), m3.z(caturro), m3.x(aderna));
const noTopo = (m) => { const x = m[0] * MASTRO + m[1] * TOPO + m[3], y = m[4] * MASTRO + m[5] * TOPO + m[7], z = m[8] * MASTRO + m[9] * TOPO + m[11]; return [x, y * Math.cos(INCL) - z * Math.sin(INCL)]; };

const suave = (x) => x * x * (3 - 2 * x);
// cada capivara tem o seu tom natural de castanho
const TOM = [[1, 1, 1, 0], [1.16, 1, 0.88, 0.37], [0.80, 0.84, 0.90, 0.71], [1.24, 1.17, 1.06, 0.13], [0.94, 0.88, 0.80, 0.55]];
const FUNDURA = 8, CICLO = 0.547, PORTE = 0.360;
const naLagoa = (x, y) => Math.pow((x + 0.64) / 0.30, 2) + Math.pow((y + 0.126) / 0.036, 2) < 1;
const tamanho = (y) => 0.44 + (-y - 0.04) / 0.17 * 0.38;
const parado = (b) => 1 - b.anda;
const uni = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const calma = (c, k) => { const l = c[0] * 0.25 + c[1] * 0.6 + c[2] * 0.15; return c.map((v) => v + (l - v) * k); };
// a vela abre para o lado em que aparece melhor em cada rumo, e assim fica cheia na volta inteira
const abertura = (g, lado) => (lado > 0 ? 0.87 - 0.257 * Math.max(0, Math.min(2.37, g + 1.54)) : 0.55 - 0.40 * Math.exp(-Math.pow(((g < -1 ? g + 6.283 : g) - 2.16) / 0.42, 2)));
const volta1 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const AMBAR = [1, 0.60, 0.12], VERDE = [0.30, 1, 0.58], QUENTE = [1, 0.86, 0.60];
// os cinco lugares da cena. Cada sessão do Claude ocupa um, com a sua cor, até fechar
const CORES = [
  { cor: '#3F8FD6', casco: '#1C4F8C' },
  { cor: '#E4553A', casco: '#A32C1E' },
  { cor: '#8E62BE', casco: '#55348C' },
  { cor: '#1FA39B', casco: '#0E625F' },
  { cor: '#EFE7D6', casco: '#7B4425' }
];
// onde cada um para, onde fica quem pede e onde chega quem terminou
const LUGARES = {
  mar: { parados: [[0.79, -0.075, -0.55], [1.20, -0.086, -0.42], [-0.92, -0.085, -0.70], [-1.22, -0.12, -0.52], [-0.60, -0.145, -0.40]], pede: [-0.80, -0.196, -0.32], chega: [0.86, -0.074, -0.44] },
  campo: { parados: [[0.76, -0.086, 3.50], [1.19, -0.112, -0.42], [0.40, -0.160, -0.30], [-0.22, -0.186, 3.45], [-1.24, -0.118, -0.40]], pede: [-0.26, -0.226, -0.50], chega: [-0.64, -0.124, -0.32] },
  motor: {}
};
// até onde a luz do alerta desce na tela, e a posição do sol quando o limite ainda não é conhecido
const FIM = 440, SEM_LIMITE = 0.30;
// a cena viva: o tempo, a luz da hora e o que cada sessão está fazendo. Não sabe nada de janela nem de botão
class Cena {
  constructor(luz) {
    this.luz = luz;
    this.est = 'off';
    this.papeis = ['para', 'para', '', '', ''];
    this.foco = -1;
    this.andando = 0;
    this.uso = SEM_LIMITE;
    this.aberta = false;
    this.tema = this.antes = 'mar';
    this.troca = 1;
    this.t = 9;
    this.base = this.baseV = 0;
    this.ang = 2.5;
    this.pas = 0.42;
    this.brisa = 0;
    this.seg = 0;
    this.destaque = -1;
    this.nitidez = 1;
    this.dpr = 1;
    this.vivo = true;
    this.soltar = [];
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    this.calmo = m.matches;
    this.ouve(m, 'change', () => { this.calmo = m.matches; this.acorda(); });
    this.frotas = {};
    for (const t of ['mar', 'campo']) this.frotas[t] = CORES.map((p, i) => ({ x: LUGARES[t].parados[i][0], y: LUGARES[t].parados[i][1], z: 0.4, s: 0.6, vis: 0, vela: 0, luz: [1, 0.85, 0.6, 0], cor: L(p.cor), casco: L(p.casco), rumo: LUGARES.mar.parados[i][2], lado: 0, ret: 0, bar: 0, ret2: 0, bar2: 0, ader: 0, solto: 0, preso: 0, vira: 0, passo: 0, pausa: 0, giro: 0, anda: 0, fase: i * 0.37, deita: 1, agua: 0, cab: 0, olha: 0, sono: 0, luzir: 0 }));
    this.x = eixoNovo();
    this.ouve(luz, 'webglcontextlost', (e) => { e.preventDefault(); this.R = null; this.semDesenho(true); });
    this.ouve(luz, 'webglcontextrestored', () => { this.R = this.monta(); this.acorda(); });
  }
  ouve(el, ev, fn, op) { el.addEventListener(ev, fn, op); this.soltar.push(() => el.removeEventListener(ev, fn, op)); }
  monta() { try { return cria(this.luz); } catch (e) { return null; } }
  semDesenho() {}
  acorda() {}

  // para onde a luz, o céu e o vento caminham em cada situação
  alvo() {
    const s = this.est, ab = this.aberta;
    const a = { uso: s === 'cheio' ? 1 : this.uso, noite: 0, lua: 0, solv: 1, casa: 1, cor: QUENTE, li: 0.7, feixe: 0.2, vaza: 0, exp: ab ? 0.95 : 0.70, giro: 0.62, pas: 0.42 + 0.13 * Math.min(5, this.andando), vento: 1 };
    if (s === 'off') Object.assign(a, { noite: 1, lua: 1, solv: 0, casa: 0, li: 0, feixe: 0, exp: 0.62, pas: 0, vento: 0.35 });
    if (s === 'on') Object.assign(a, { li: 0.55, feixe: 0.05, pas: 0, vento: 0.6 });
    if (s === 'ask' || s === 'quest') Object.assign(a, { noite: 0.965, solv: 0.03, cor: AMBAR, li: 1, feixe: 1, vaza: 1, exp: 0.95, giro: 1.55, pas: 0.50, vento: 1.25 });
    if (s === 'done') Object.assign(a, { cor: VERDE, li: 1, feixe: 0.12 + 0.75 * (this.festa || 0), vaza: 0.75 * (this.festa || 0), giro: 2.1, exp: ab ? 0.95 : 0.78, pas: 0.35 + 3.2 * (this.festa || 0), vento: 1 });
    if (s === 'cheio') Object.assign(a, { noite: 0.42, lua: 0.9, solv: 0, li: 0.3, feixe: 0, exp: ab ? 1.15 : 1, pas: 0, vento: 0.4 });
    return a;
  }

  frota(dt, tema, seco) {
    if (tema === 'campo') return this.manada(dt, seco);
    if (tema === 'motor') return this.eixo(dt, seco);
    const s = this.est, T = LUGARES.mar;
    const k = this.calmo ? 1 : 1 - Math.exp(-dt * 1.9), kv = this.calmo ? 1 : 1 - Math.exp(-dt * 2.4), kl = this.calmo ? 1 : 1 - Math.exp(-dt * 7);
    this.frotas.mar.forEach((b, i) => {
      let x, y, r, vis = 1, vela = 1, luz = [1, 0.85, 0.6, 0.14], solto = false;
      const papel = this.papeis[i];
      if (papel === 'pede') { [x, y, r] = T.pede; luz = [...AMBAR, 0.55 + 0.45 * Math.sin(this.t * 5.2)]; }
      else if (papel === 'chega') { [x, y, r] = T.chega; vela = 0; luz = [...VERDE, 0.9]; }
      else if (papel === 'anda') {
        if (this.calmo) [x, y, r] = CANTOS.mar[i]; else { this.veleja(b, i, dt, seco, b.vis < 0.02); solto = true; }
      } else { [x, y, r] = T.parados[i]; vela = 0; vis = papel ? 1 : 0; luz = papel === 'espera' ? [...AMBAR, 0.55 + 0.45 * Math.sin(this.t * 5.2)] : [1, 0.8, 0.5, papel && s === 'cheio' ? 0.35 : 0]; }
      if (this.destaque === i && s === 'work') luz = [1, 0.95, 0.85, 1];
      if (!solto) {
      b.solto = 0;
      if (b.vis < 0.02 && vis > 0) { b.x = x; b.y = y; b.rumo = r; }
      // o barco aponta para onde vai e, chegando, acerta a posição
      const dx = x - b.x, dy = y - b.y, longe = Math.hypot(dx, dy * FUNDURA), w = degrau(0.24, 0.62, longe), m = Math.atan2(dy * FUNDURA, dx);
      const falta = volta1(Math.atan2((1 - w) * Math.sin(r) + w * Math.sin(m), (1 - w) * Math.cos(r) + w * Math.cos(m)) - b.rumo);
      b.rumo = volta1(b.rumo + (this.calmo ? falta : Math.sign(falta) * Math.min(Math.abs(falta) * (1 - Math.exp(-dt * 3.4)), 2.8 * dt)));
      const anda = this.calmo ? 1 : Math.min(k, 1.8 * dt / Math.max(longe, 1e-5));
      b.x += dx * anda; b.y += dy * anda;
      }
      b.z = Math.cos(b.rumo);
      b.vis += (vis - b.vis) * kv; b.vela += (vela - b.vela) * kv;
      // vento: a vela grande troca de lado primeiro, a genoa logo depois, e o barco aderna
      const g = b.rumo, kr = this.calmo ? 1 : 1 - Math.exp(-dt * 3.4), ke = this.calmo ? 1 : 1 - Math.exp(-dt * 3);
      if (!b.lado) b.lado = g > -1.54 && g < 0.84 ? 1 : -1;
      else if (b.lado > 0 ? g < -1.62 || g > 0.92 : g > -1.46 && g < 0.76) b.lado = -b.lado;
      b.ret += (b.lado * b.vela * abertura(g, b.lado) - b.ret) * kr;
      b.bar += (b.lado * b.vela - b.bar) * kr;
      b.ret2 += (b.ret - b.ret2) * ke; b.bar2 += (b.bar - b.bar2) * ke;
      b.ader += (b.lado * b.vela * (0.055 + 0.085 * Math.exp(-Math.pow((g - 0.75) / 0.9, 2))) - b.ader) * ke;
      b.luz = b.luz.map((v, j) => v + (luz[j] - v) * kl);
      b.s = tamanho(b.y) * b.vis;
    });
  }

  // prepara os veleiros em 3D, na luz da hora, do mais longe para o mais perto
  barcos(p, feixe, ang, detalhe) {
    const lista = this.frotas.mar.map((b, i) => [b, i]).filter(([b]) => b.vis > 0.01).sort((a, b) => b[0].y - a[0].y);
    const [z, m, h, s, a] = ceuDe('mar', p.uso, p.noite), v3 = (c, q) => c.map((v) => v * q), so = (...cs) => cs[0].map((_, i) => cs.reduce((r, c) => r + c[i], 0));
    const alt = 1 - p.uso, t = this.t, pede = this.papeis.indexOf('pede');
    const base = {
      L: uni([-0.64, 0.26 + 0.50 * alt, -0.60]), Lc: so(v3(calma(s, 0.50), 1.30 * p.solv), v3([0.050, 0.075, 0.130], p.lua)),
      Ac: so(v3(calma(mistura(h, m, 0.5), 0.42), 0.66), v3([0.030, 0.045, 0.080], p.noite)), Ab: so(v3(calma(mistura(h, a, 0.45), 0.35), 0.34), v3([0.008, 0.014, 0.028], p.noite)),
      Jan: p.casa * (0.10 + 0.90 * p.noite)
    };
    this.R.velas.desenha(lista.map(([b, i]) => {
      const bal = 0.045 * Math.sin(t * 1.3 + b.x * 3) + 0.030 * Math.sin(t * 0.8 + b.x);
      b.m = navega(b.rumo, bal * 0.75, b.ader + 0.030 * Math.sin(t * 1.05 + i * 2.1), 0.007 * Math.sin(t * 1.7 + i * 1.9));
      // o facho do farol acende o barco quando passa por ele
      const px = b.x, pz = (-0.045 - b.y) * FUNDURA, l = Math.hypot(px, pz) || 1, q = Math.abs(px / l * Math.cos(ang) + pz / l * Math.sin(ang)), facho = Math.exp(-(1 - q) * 9);
      return { m: b.m, vela: [b.vela, b.ret, b.bar, 0.14 * b.vela + 0.5 * Math.max(0, b.vela - Math.abs(b.bar))], genoa: [b.ret2, b.bar2], cor: b.cor, casco: b.casco, luz: { ...base, D: uni([-b.x, 0.768 - b.y - 0.15, -pz]), Dc: v3(p.cor, feixe * (pede === i ? 0.62 + 0.55 * b.luz[3] : 0.85 * facho + 0.08)) } };
    }), detalhe ? Math.max(detalhe * 0.328 * (this.nitidez > 0.6 ? 2.4 : 1.6), 38 * this.dpr) : 76, t - this.base);
    const vazio = { p: [0, 0, 0, 0], c: [0, 0, 0, 0], l: [0, 0, 0, 0] };
    return [0, 1, 2, 3, 4].map((j) => { const b = lista[j] && lista[j][0]; return b ? { p: [b.x, b.y, b.z, b.s], c: [...noTopo(b.m), Math.abs(b.bar), b.vela], l: b.luz } : vazio; });
  }

  // cada capivara tem um lugar para estar e vai até lá andando: vira, caminha, deita ou entra na lagoa
  manada(dt, seco) {
    const s = this.est, T = LUGARES.campo, ja = seco || this.calmo;
    const k = (v) => (ja ? 1 : 1 - Math.exp(-dt * v));
    this.frotas.campo.forEach((b, i) => {
      const papel = this.papeis[i];
      let a, vis = 1;
      if (papel === 'pede') a = { p: T.pede, olha: 1, cab: 0.10, pressa: 1 };
      else if (papel === 'chega') a = { p: T.chega, agua: 1, cab: 0.17, olha: 0.45, sono: 0.35, pressa: 0.6 };
      else if (papel === 'anda') a = this.calmo ? { p: CANTOS.campo[i], trilha: 1, cab: -0.10 } : this.caminha(b, i, dt, seco, b.vis < 0.02);
      else if (papel === 'espera') a = { p: T.parados[i], olha: 1, cab: 0.10 };
      else if (papel && s === 'cheio') a = { p: T.parados[i], deita: 1, sono: 0.62, cab: -0.12 };
      else { a = { p: T.parados[i], deita: 1, sono: s === 'off' ? 1 : 0.22, cab: s === 'off' ? -0.36 : 0.03 }; vis = papel ? 1 : 0; }
      const [x, y, gz] = a.p || [b.x, b.y, b.giro], dx = x - b.x, dy = y - b.y, longe = Math.hypot(dx, dy * FUNDURA);
      if (!a.solto) b.solto = 0;
      if (a.solto) { /* já deu o passo dela */ } else if (ja || (b.vis < 0.02 && vis > 0)) Object.assign(b, { x, y, giro: gz, deita: a.deita || 0, agua: a.agua || 0, anda: a.trilha ? 1 : 0, cab: a.cab, olha: 0, sono: a.sono || 0 });
      else {
        const indo = longe > 0.09, rumo = indo ? Math.atan2(dy * FUNDURA, dx) : gz;
        const falta = Math.atan2(Math.sin(rumo - b.giro), Math.cos(rumo - b.giro));
        b.giro += Math.sign(falta) * Math.min(Math.abs(falta) * k(4.2), 2.4 * dt);
        // primeiro levanta e vira, depois anda
        const livre = Math.pow(1 - b.deita, 2) * (1 - 0.45 * b.agua) * (indo ? Math.max(0.12, Math.cos(falta)) : 1);
        const v = Math.min(0.34 + 0.32 * (a.pressa || 0), 0.05 + longe * 4) * livre, m = Math.min(1, v * dt / Math.max(longe, 1e-5));
        b.x += dx * m; b.y += dy * m;
        const vel = longe * m / Math.max(dt, 1e-3) / (PORTE * tamanho(b.y));
        b.anda += (Math.min(1, vel / 0.26) - b.anda) * k(6);
        b.fase += Math.min(vel, 3.2) * dt / (CICLO * (1 + 0.5 * degrau(1, 2.6, vel)));
        b.deita += ((a.deita && longe < 0.05 && Math.abs(falta) < 0.35 ? 1 : 0) - b.deita) * k(1.7);
        const fundo = a.agua && longe < 0.12 ? 1 : naLagoa(b.x, b.y) ? 0.40 : 0;
        b.agua += (fundo - b.agua) * k(fundo > b.agua ? 2.4 : 3.6);
      }
      // cabeça: acompanha o que ela faz e, parada, olha em volta; chamando, encara quem está na tela
      const parada = 1 - b.anda, tela = -Math.max(-0.95, Math.min(0.95, Math.atan2(Math.cos(b.giro), -Math.sin(b.giro))));
      const olha = (a.olha || 0) * tela * parada + (1 - (a.olha || 0)) * (1 - (a.sono || 0)) * (a.pasta ? 0.12 : 1) * parada * 0.38 * Math.sin(this.t * 0.31 + i * 2.1) * Math.sin(this.t * 0.17 + i);
      const realce = this.destaque === i && s === 'work' ? 1 : 0;
      b.olha += ((realce ? tela * 0.8 : olha) - b.olha) * k(2.2);
      b.cab += (a.cab + realce * (a.pasta ? 1 : 0.14) + 0.03 * parada * Math.sin(this.t * 0.43 + i * 1.3) - b.cab) * k(2);
      b.sono += ((a.sono || 0) - b.sono) * k(1.2);
      b.luzir += (realce - b.luzir) * k(7);
      b.vis += (vis - b.vis) * k(2.4);
      b.s = PORTE * tamanho(b.y);
    });
  }

  // prepara as capivaras visíveis em 3D, na luz da hora, da mais longe para a mais perto
  bichos(p, sinal, ang, detalhe) {
    const R = this.R, lista = this.frotas.campo.map((b, i) => [b, i]).filter(([b]) => b.vis > 0.01).sort((a, b) => b[0].y - a[0].y);
    const [z, m, h, s, a] = ceuDe('campo', p.uso, p.noite), v3 = (c, q) => c.map((v) => v * q), so = (...cs) => cs[0].map((_, i) => cs.reduce((r, c) => r + c[i], 0));
    const alt = 1 - p.uso, sol = calma(s, 0.32), claro = m[0] * 0.25 + m[1] * 0.6 + m[2] * 0.15;
    const base = {
      L: uni([-0.55, 0.30 + 0.62 * alt, 0.56]), Lc: so(v3(sol, 1.12 * p.solv), v3([0.050, 0.072, 0.120], p.lua)),
      Ac: so(v3(calma(mistura(h, m, 0.6), 0.25), 0.60), v3([0.010, 0.016, 0.030], p.noite)), Ab: v3(calma(a, 0.35), 0.10 + 0.22 * claro),
      R: uni([-0.78, 0.30, -0.52]), Rc: so(v3(s, 0.85 * p.solv), v3([0.10, 0.14, 0.22], p.lua))
    };
    const f = Math.max(0, Math.min(1, sinal));
    const largo = detalhe ? Math.max(120, Math.min(400, 1.52 * PORTE * 0.84 * detalhe * (this.nitidez > 0.6 ? 2 : 1.4))) : 96;
    QUADRO.pw = Math.round(largo / 8) * 8; QUADRO.ph = QUADRO.pw * 0.75;
    const fios = detalhe ? Math.round(Math.max(4, Math.min(14, QUADRO.pw / 25))) : 3;
    R.bichos.desenha(lista.map(([b, i]) => {
      // o facho que varre o campo ilumina quem ele alcança
      const vx = b.x + 0.032, vy = b.y + 0.10 - 0.60, d = Math.hypot(vx, vy), an = Math.atan2(vy, vx) - ang, r = an - Math.round(an / 1.5707963) * 1.5707963;
      const al = d * Math.cos(r), pe = d * Math.sin(r), lar = 0.09 + 0.105 * al, facho = Math.exp(-pe * pe / (lar * lar) * 1.7) * Math.exp(-al / 2.5);
      const t = this.t, pulso = (x, w) => { const u = x - Math.floor(x); return this.calmo || u > w ? 0 : Math.sin(u / w * Math.PI); };
      return {
        giro: b.giro, tom: TOM[i].map((v, j) => (j < 3 ? v * (1 + 0.35 * b.luzir) : v)), pisca: Math.min(1, b.sono + pulso(t * 0.23 + i * 0.31, 0.035)),
        luz: { ...base, D: uni([-b.x, 0.62 - b.y, 0.34]), Dc: v3(p.cor, f * (1.30 * facho + 0.34 * Math.exp(-Math.hypot(b.x, b.y) * 0.9))) },
        pose: pose({ fase: b.fase, anda: b.anda, deita: b.deita, agua: b.agua, cab: b.cab, olha: b.olha, sono: b.sono, resp: this.calmo ? 0 : Math.sin(t * 1.5 + i * 1.9) * parado(b), ore: [pulso(t * 0.13 + i * 0.43, 0.05), pulso(t * 0.11 + i * 0.29 + 0.5, 0.05)], laranja: degrau(0.62, 0.98, b.agua) })
      };
    }), fios);
    const vazio = { p: [0, 0, 0, 0], x: [0, 0, 0, 0] };
    return [0, 1, 2, 3, 4].map((j) => { const b = lista[j] && lista[j][0]; return b ? { p: [b.x, b.y, b.s, Math.min(1, b.vis)], x: [b.agua, Math.abs(Math.cos(b.giro)), 0.10 * p.solv, b.luzir] } : vazio; });
  }

  // um instante a mais: a luz e as medidas chegam aos poucos, e a cena anda
  caminhaLuz(dt) {
    const a = this.alvo();
    if (!this.p) { this.p = { ...a, cor: [...a.cor] }; for (let i = 0; i < 60; i++) this.frota(0.1, this.tema, true); }
    const p = this.p, c = this.calmo ? 1 : 1 - Math.exp(-dt * 4.2);
    for (const k in a) { if (k === 'cor') p.cor = p.cor.map((v, i) => v + (a.cor[i] - v) * c); else p[k] += (a[k] - p[k]) * (k === 'uso' ? (this.calmo ? 1 : 1 - Math.exp(-dt * 6)) : c); }
    if (this.calmo) return;
    // os giros dão a volta sem crescer para sempre: o programa fica ligado por dias
    this.ang += dt * p.giro; this.pas += dt * p.pas; this.brisa += dt * p.vento;
    if (this.ang > 40) this.ang -= 12 * Math.PI;
    if (this.pas > 40) this.pas -= 12 * Math.PI;
  }
  // o que muda de um tema para outro na hora de pintar
  receita() {
    const p = this.p, cl = this.clarao || 0, feixe = p.feixe + cl * 0.6;
    const comum = { t: this.t - this.base, noite: p.noite, lua: p.lua, solv: p.solv, casa: p.casa, uso: p.uso, feixe, lamp: [...p.cor.map((v, i) => v + ([1, 0.95, 0.8][i] - v) * cl), p.li + cl], grao: 0.009 };
    return {
      comum,
      mar: (detalhe) => { const ang = this.calmo ? 2.75 : this.ang; return { ang, frota: this.barcos(p, feixe, ang, detalhe) }; },
      campo: (detalhe) => {
        const sinal = Math.max(0, feixe - 0.2) * 1.25, ang = this.calmo ? 0.42 : this.pas;
        return { lamp: [...comum.lamp.slice(0, 3), comum.lamp[3] * (0.12 + 0.88 * Math.min(1, sinal))], ang, vento: p.vento, vt: this.brisa - this.baseV, feixe: sinal, frota: this.bichos(p, sinal, ang, detalhe) };
      },
      motor: () => ({})
    };
  }
  desliga() {
    this.vivo = false;
    cancelAnimationFrame(this.raf);
    this.soltar.forEach((f) => f());
    const x = this.R && this.R.gl.getExtension('WEBGL_lose_context');
    if (x) x.loseContext();
  }
}

// passeio livre: cada barco e cada capivara escolhe o próprio caminho, sem andar em roda
const FRENTE = { mar: -0.205, campo: -0.204 };
// por onde cada um começa quando a cena abre: x, y e rumo, bem espalhados
const CANTOS = {
  mar: [[-1.12, -0.150, 0.35], [0.66, -0.184, 2.85], [-0.40, -0.196, 0.20], [1.14, -0.130, 3.55], [0.10, -0.136, -0.45]],
  campo: [[0.30, -0.176, 0.30], [-1.16, -0.142, -0.25], [0.98, -0.128, 3.30], [-0.16, -0.112, 2.75], [-0.62, -0.197, 0.10]]
};
const naAgua = (x, y, k) => Math.hypot((x + 0.64) / 0.315, (y + 0.126) / 0.041) < k;
const chao = (dx, dy) => Math.hypot(dx, dy * FUNDURA);

Object.assign(Cena.prototype, {
  // até onde vão para os lados: a cena toda cabe na barrinha
  beiras() { return [-1.60, 1.26]; },
  // até onde vão para o fundo: os barcos passam ao largo das pedras e do píer; as capivaras ficam na frente do morro
  teto(t, x) { return t === 'campo' ? -0.082 : -0.056 - 0.046 * degrau(-0.98, -0.78, x); },

  // sorteia lugares e fica com o melhor: nem perto demais, nem onde já tem alguém, e sem meia-volta à toa
  escolhe(t, b, i, rumo) {
    const [x0, x1] = this.beiras(t); let bom = [b.x, b.y], nota = -1e9;
    for (let k = 0; k < 18; k++) {
      const x = x0 + (x1 - x0) * Math.random(), cima = this.teto(t, x), y = cima + (FRENTE[t] - cima) * Math.random();
      if (t === 'campo' && naAgua(x, y, 1.45)) continue;
      const d = chao(x - b.x, y - b.y), vira = Math.abs(volta1(Math.atan2((y - b.y) * FUNDURA, x - b.x) - rumo));
      let q = 0.55 * Math.random() - 3 * Math.max(0, 0.70 - d) - 0.55 * Math.max(0, d - 1.9) - vira * (t === 'mar' ? 0.50 : 0.16) - (t === 'campo' && (b.x + 0.64) * (x + 0.64) < 0 && Math.abs(b.x + 0.64) > 0.2 ? 0.45 : 0);
      this.frotas[t].forEach((o, j) => {
        if (j === i || o.vis < 0.3) return;
        q -= 1.1 * Math.max(0, 0.65 - chao(x - o.x, y - o.y)) + (o.solto && o.meta ? 1.7 * Math.max(0, 0.80 - chao(x - o.meta[0], y - o.meta[1])) : 0);
      });
      if (q > nota) { nota = q; bom = [x, y]; }
    }
    b.meta = bom; b.depois = null; b.nada = 0; b.preso = 0;
    if (t !== 'campo') return;
    // lagoa no caminho: quase sempre dá a volta pela frente, às vezes atravessa
    let corta = false;
    for (let k = 1; k < 12; k++) if (naAgua(b.x + (bom[0] - b.x) * k / 12, b.y + (bom[1] - b.y) * k / 12, 1.12)) corta = true;
    if (!corta) return;
    if (Math.random() < 0.3) { b.nada = 1; return; }
    b.depois = bom; b.meta = [-0.64 + 0.30 * (Math.random() - 0.5), -0.194 - 0.008 * Math.random()];
  },

  // para onde apontar agora: o destino, desviando cedo de quem vai cruzar o caminho, da lagoa e das beiras
  desvia(t, b, i, rumo, { vel, folga, curva }) {
    const [x0, x1] = this.beiras(t), cr = Math.cos(rumo), sr = Math.sin(rumo); let dx = b.meta[0] - b.x, dz = (b.meta[1] - b.y) * FUNDURA, freio = 1, pressa = 0;
    // vela é alta: dois barcos precisam de mais distância no fundo para não parecerem grudados
    const az = t === 'mar' ? 0.60 : 1;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    this.frotas[t].forEach((o, j) => {
      if (j === i || o.vis < 0.2) return;
      // em quanto tempo os dois ficam mais perto, se ninguém mudar de rumo, e quanto sobra entre eles
      const rx = o.x - b.x, rz = (o.y - b.y) * FUNDURA * az, d = Math.hypot(rx, rz) || 0.01, go = t === 'mar' ? o.rumo : o.giro, vo = o.solto ? (t === 'mar' ? vel : o.passo) : 0;
      if (d > 2.4) return;
      const wx = vel * cr - vo * Math.cos(go), wz = (vel * sr - vo * Math.sin(go)) * az, w2 = wx * wx + wz * wz + 1e-5, q = Math.max(0, Math.min(7, (rx * wx + rz * wz) / w2));
      let mx = rx - wx * q, mz = rz - wz * q, m = Math.hypot(mx, mz);
      if (m < 0.02) { const lado = j > i ? 1 : -1; mx = -sr * lado; mz = cr * lado; m = 0.02; } else { mx /= m; mz /= m; }
      const f = Math.max(0, 1 - m / folga) * (1 - q / 9), g = Math.max(0, 1 - d / (folga * 1.25));
      dx -= mx * f * 2.6 + rx / d * g * 2.2; dz -= mz * f * 2.6 + rz / d * g * 2.2;
      pressa = Math.max(pressa, f, g);
      // alguém logo à frente: diminui e deixa passar
      if ((rx * cr + rz * sr) / d > 0.55) freio = Math.min(freio, 0.25 + 0.75 * degrau(folga * 0.62, folga * 1.35, d));
    });
    if (t === 'campo' && !b.nada) {
      const ax = (b.x + 0.64) / 0.315, ay = (b.y + 0.126) / 0.041, r = Math.hypot(ax, ay);
      if (r < 1.55) { const gx = ax / 0.315, gz = ay / 0.041 / FUNDURA, g = Math.hypot(gx, gz) || 1, f = 2.4 * (1.55 - r) / 0.55; dx += gx / g * f; dz += gz / g * f; }
    }
    // perto da beira a curva começa antes, no tamanho exato de não passar dela
    let n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
    const cabe = (falta) => { const c = Math.max(0, Math.min(1, falta / curva)); return Math.sqrt(1 - (1 - c) * (1 - c)); };
    const cima = (this.teto(t, b.x + 0.25 * cr) - b.y) * FUNDURA, baixo = (b.y - FRENTE[t]) * FUNDURA, meio = cima > baixo ? 1 : -1;
    const lx = cabe(dx > 0 ? x1 - b.x : b.x - x0);
    if (Math.abs(dx) > lx) { dx = Math.sign(dx) * lx; dz = (Math.abs(dz) > 0.25 ? Math.sign(dz) : meio) * Math.sqrt(1 - lx * lx); }
    const lz = cabe(dz > 0 ? cima : baixo);
    if (Math.abs(dz) > lz) { dz = Math.sign(dz) * lz; dx = (Math.sign(dx) || 1) * Math.sqrt(1 - lz * lz); }
    // já passou da beira: volta para dentro
    const fx = b.x < x0 ? 1 : b.x > x1 ? -1 : 0, fz = baixo < 0 ? 1 : cima < 0 ? -1 : 0;
    if (fx) dx = fx * Math.max(0.5, Math.abs(dx)); if (fz) dz = fz * Math.max(0.35, Math.abs(dz));
    // quanto falta de espaço para completar a curva, em cada beira para onde ele aponta
    const sobra = (falta, para) => (para > 0.05 ? falta / Math.max(0.05, 1 - Math.sqrt(1 - Math.min(1, para * para))) : 9);
    const aperta = Math.max(pressa, 1 - Math.min(sobra(cima, sr), sobra(baixo, -sr), sobra(x1 - b.x, cr), sobra(b.x - x0, -cr)) / (curva * 1.15));
    return [Math.atan2(dz, dx), freio, l, Math.max(0, Math.min(1, aperta))];
  },

  // põe na cena: no começo, espalhados; depois, quem chega entra pelo lado mais vazio
  poe(t, b, i, seco) {
    let [x, y, r] = CANTOS[t][i];
    const [x0, x1] = this.beiras(t);
    if (seco) x = Math.max(x0 + 0.08, Math.min(x1 - 0.08, x));
    else {
      const lado = this.frotas[t].reduce((q, o, j) => q + (j !== i && o.vis > 0.3 ? Math.sign(o.x) : 0), 0) > 0 ? -1 : 1;
      x = lado < 0 ? x0 - 0.05 : x1 + 0.05; y = -0.13 - 0.06 * Math.random(); r = lado < 0 ? 0 : Math.PI;
    }
    b.x = x; b.y = y;
    return r;
  },

  // um barco solto: segue no próprio rumo e só faz curva larga
  veleja(b, i, dt, seco, novo) {
    if (!b.solto) { b.solto = 1; b.vira = 0; b.meta = null; if (seco || novo) b.rumo = this.poe('mar', b, i, seco); }
    if (!b.meta || chao(b.meta[0] - b.x, b.meta[1] - b.y) < 0.30 || (b.preso += dt) > 24) this.escolhe('mar', b, i, b.rumo);
    // ao longe tudo parece mais lento, e o vento nunca sopra igual
    const t = this.t, v = 0.165 * (tamanho(b.y) / 0.62) * (1 + 0.20 * Math.sin(t * 0.19 + i * 1.7)) * (0.35 + 0.65 * b.vela);
    const [rumo, freio, , aperta] = this.desvia('mar', b, i, b.rumo, { vel: v, folga: 0.58, curva: Math.max(0.36, v * 2.7) }), lim = 0.40 + 0.44 * aperta;
    const quer = Math.max(-lim, Math.min(lim, volta1(rumo + 0.14 * (1 - aperta) * Math.sin(t * 0.23 + i * 2.4) - b.rumo) * (0.85 + aperta)));
    b.vira += (quer - b.vira) * (1 - Math.exp(-dt * (1.5 + 2.5 * aperta)));
    b.rumo = volta1(b.rumo + b.vira * dt);
    b.passo += (v * (0.45 + 0.55 * freio) - b.passo) * (1 - Math.exp(-dt * 1.2));
    b.x += b.passo * Math.cos(b.rumo) * dt; b.y = Math.max(-0.226, Math.min(this.teto('mar', b.x) + 0.012, b.y + b.passo * Math.sin(b.rumo) * dt / FUNDURA));
  },

  // uma capivara solta: anda, para, olha em volta ou pasta, e escolhe outro lugar
  caminha(b, i, dt, seco, novo) {
    if (!b.solto) { Object.assign(b, { solto: 1, meta: null, depois: null, pausa: 0, pasta: 0, preso: 0, vira: 0 }); if (seco || novo) { b.giro = this.poe('campo', b, i, seco); b.deita = b.agua = b.olha = b.sono = 0; b.anda = 1; } }
    if (!b.meta) this.escolhe('campo', b, i, b.giro);
    const outras = this.frotas.campo.filter((o) => o !== b && o.solto && o.vis > 0.3), descansa = outras.filter((o) => o.pausa > 0).length;
    if (b.pausa > 0) { b.pausa -= dt; if (b.pausa <= 0) { b.pausa = b.pasta = 0; this.escolhe('campo', b, i, b.giro); } }
    else if (chao(b.meta[0] - b.x, b.meta[1] - b.y) < 0.13 || (b.preso += dt) > 20) {
      if (b.depois && b.preso <= 20) { b.meta = b.depois; b.depois = null; }
      // sempre tem alguém andando: quem trabalha não dorme
      else if (b.preso <= 20 && !naAgua(b.x, b.y, 1.1) && Math.random() < (outras.length ? 0.78 : 0.45) && (outras.length ? descansa < Math.max(1, Math.floor((outras.length + 1) / 2)) : true)) { b.pausa = outras.length ? 2.6 + 3.6 * Math.random() : 1.8 + 1.4 * Math.random(); b.pasta = Math.random() < 0.62 ? 1 : 0; }
      else this.escolhe('campo', b, i, b.giro);
    }
    const [rumo, freio, longe] = this.desvia('campo', b, i, b.giro, { vel: b.passo, folga: 0.40, curva: 0.16 }), t = this.t, k = (v) => 1 - Math.exp(-dt * v);
    const falta = b.pausa > 0 ? 0 : volta1(rumo + (0.30 * Math.sin(t * 0.41 + i * 2.1) + 0.16 * Math.sin(t * 0.93 + i * 1.3)) * Math.min(1, longe) - b.giro);
    b.vira += (Math.max(-1.25, Math.min(1.25, falta * 1.9)) - b.vira) * k(4.5);
    b.giro = volta1(b.giro + b.vira * dt * Math.pow(1 - b.deita, 2));
    const v = b.pausa > 0 ? 0 : (0.150 + 0.034 * Math.sin(i * 2.3 + 1)) * (tamanho(b.y) / 0.62) * freio * Math.max(0.12, Math.cos(falta)) * Math.pow(1 - b.deita, 2) * (1 - 0.35 * b.agua);
    b.passo += (v - b.passo) * k(3.4);
    b.x += b.passo * Math.cos(b.giro) * dt; b.y += b.passo * Math.sin(b.giro) * dt / FUNDURA;
    const vel = b.passo / (PORTE * tamanho(b.y));
    b.anda += (Math.min(1, vel / 0.26) - b.anda) * k(6);
    b.fase += vel * dt / CICLO;
    b.deita += (0 - b.deita) * k(1.7);
    const fundo = naLagoa(b.x, b.y) ? 0.40 : 0;
    b.agua += (fundo - b.agua) * k(fundo > b.agua ? 2.4 : 3.6);
    return { solto: 1, pasta: b.pasta, cab: b.pasta ? -1.10 + 0.05 * Math.sin(t * 5.2 + i) * (0.5 + 0.5 * Math.sin(t * 0.9 + i)) : b.pausa > 0 ? 0.06 : -0.10 };
  }
});

// Motor: a barrinha é a própria peça, um eixo de metal torneado com cinco anéis e uma linha
const VIOLETA = L('#AA00FF'), DENTES = { barra: 22, cena: 40 }, PASSO = 2 * Math.PI / DENTES.barra;
const RITMO = [0.62, 0.47, 0.74, 0.55, 0.68];
// mola com freio: leva o valor até o alvo, com ou sem balanço no fim
const amortece = (o, alvo, w, z, dt) => { for (let r = 0; r < 4; r++) { const h = dt / 4; o.v += ((alvo - o.k) * w * w - 2 * z * w * o.v) * h; o.k += o.v * h; } };
const eixoNovo = () => ({ ent: '', desde: 9, luz: 1, linha: 1, regua: 1, volta: 0, qual: 0, varre: 9, forca: 0, tique: 0, bate: 9, an: CORES.map((_, i) => ({ g: 0.9 + i * 1.37, v: 0.5, alvo: null, e: 0, ve: 0, b: 0.6, p: 1, r: 0, m: 1, s0: null })) });
// o próximo ponto em que a marca do anel fica alinhada com a linha
const encaixe = (g, folga) => 2 * Math.PI * Math.ceil((g + folga) / (2 * Math.PI) - 1e-6);

// os números da régua, gravados como numa lente
function gravaRegua(R, aspecto, sobra, usa) {
  const { gl } = R; let q = R.regua;
  if (q && (!usa || (Math.abs(q.aspecto / aspecto - 1) < 0.02 && q.letra === R.letra))) return q;
  const c = document.createElement('canvas'); c.width = 2048; c.height = 64;
  const x = c.getContext('2d'), k = (2048 / 64) / aspecto;
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "500 50px 'Geist Mono', ui-monospace, Consolas, monospace";
  [0, 25, 50, 75, 100].forEach((n) => { x.setTransform(k, 0, 0, 1, (sobra + n / 100) / (1 + 2 * sobra) * 2048, 34); x.fillText(String(n), 0, 0); });
  if (!q) q = R.regua = { tx: gl.createTexture() };
  q.aspecto = aspecto; q.letra = R.letra;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return q;
}
function pintaEixo(R, e, vw, vh, recorte, junta) {
  const { gl } = R, { pr, u } = R.temas.motor, um = (n, v) => gl.uniform1f(u(n), v), v4 = (n, v) => gl.uniform4fv(u(n), v);
  const num = e.regua[2] || e.eixo[3] * 0.165, reta = Math.max(1, e.regua[1] - e.regua[0]), sobra = 1.25 * num / reta, tx = gravaRegua(R, (reta + 2.5 * num) / num, sobra, e.cena && e.luz[3] > 0.01);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.tela); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, vw, vh); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  if (junta == null) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  else { gl.enable(gl.BLEND); gl.blendColor(junta, junta, junta, junta); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); }
  if (recorte) { const [x, y, w, h] = recorte.map((v) => v * e.dpr); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor(x)), Math.floor(vh - y - h), Math.ceil(w), Math.ceil(h)); }
  gl.uniform2f(u('uRes'), vw, vh);
  um('uDpr', e.dpr); um('uT', e.t); um('uGrao', e.grao); um('uNA', e.amostras); um('uCena', e.cena); um('uCorte', e.corte); um('uFim', e.fim || 1e5); um('uTopo', e.topo || 0);
  v4('uEx', e.eixo); v4('uCf', e.conf); v4('uAn[0]', e.aneis); v4('uAp[0]', e.jeito); v4('uLn', e.linha); v4('uLz', e.luz); v4('uRg', [e.regua[0], e.regua[1], num, sobra]); v4('uFl', e.folha || [0, 0, 0, 0]);
  gl.uniform2f(u('uVo'), e.volta[0], e.volta[1]); gl.uniform3fv(u('uCor'), VIOLETA); gl.uniform2fv(u('uCa'), e.cai);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.tx); gl.uniform1i(u('uTx'), 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

Object.assign(Cena.prototype, {
  eixo(dt, seco) {
    const x = this.x, s = this.est, ja = seco || this.calmo, k = (v) => (ja ? 1 : 1 - Math.exp(-dt * v));
    const chama = s === 'ask' || s === 'quest', quem = this.foco, seg = this.seg, ent = s + quem;
    if (x.ent !== ent) { x.ent = ent; x.desde = 0; x.tique = 0.35; x.an.forEach((a) => { a.alvo = null; a.s0 = null; }); if (!seco && s !== 'off') { x.varre = 0; x.forca = s === 'done' ? 1.5 : chama ? 1.0 : 0.6; } }
    x.desde += dt; x.bate += dt; x.varre += dt / (s === 'done' ? 1.1 : 0.85);
    x.an.forEach((a, i) => {
      const meu = i === quem, gira = this.papeis[i] === 'anda', tem = s !== 'off' && this.papeis[i] !== '';
      if (ja || x.desde > i * 0.09) a.p += ((tem ? 1 : 0) - a.p) * k(tem ? 6.5 : 5);
      a.b += ((s === 'off' ? 0.3 : meu ? 1.12 : gira ? 1 : s === 'cheio' ? 0.55 : 0.85) - a.b) * k(5);
      a.r += ((this.destaque === i && s === 'work' ? 1 : 0) - a.r) * k(9);
      a.m += ((s === 'off' ? 0 : 1) - a.m) * k(6);
      const alvoE = chama && meu ? 1 - suave(seg) : 0;
      if (ja) { a.e = alvoE; a.ve = 0; } else { const q = { k: a.e, v: a.ve }; amortece(q, alvoE, seg > 0.01 || !chama ? 24 : 12.5, seg > 0.01 || !chama ? 1 : 0.50, dt); a.e = Math.max(0, q.k); a.ve = q.v; }
      if (this.calmo) { a.g = chama && meu ? 0.9 : 0; return; }
      if (gira) { a.v += (RITMO[i] - a.v) * k(2.2); a.g += a.v * dt; a.alvo = null; return; }
      if (chama && meu) {
        // segurando: ele dá a volta e encaixa. esperando: tenta engatar, um dente por vez
        if (seg > 0) { if (a.s0 == null) a.s0 = a.g; a.g = a.s0 + (encaixe(a.s0, 2.2) - a.s0) * suave(seg); a.v = 0; a.alvo = a.g; return; }
        a.s0 = null;
        if (a.alvo == null) a.alvo = a.g + 0.8;
        x.tique += dt;
        if (x.tique > 1.15) { x.tique = 0; x.bate = 0; a.alvo += PASSO; }
        const q = { k: a.g, v: a.v }; amortece(q, a.alvo, 30, 0.42, dt); a.g = q.k; a.v = q.v; return;
      }
      // parado: corre até a marca alinhar com a linha, com um leve encaixe no fim
      if (a.alvo == null) a.alvo = encaixe(a.g, s === 'done' && meu ? 7 : 0.25);
      const q = { k: a.g, v: a.v }; amortece(q, a.alvo, s === 'done' ? 9.5 : 7.5, 0.72, dt); a.g = q.k; a.v = q.v;
    });
    if (x.an.every((a) => a.g > 60)) x.an.forEach((a) => { a.g -= 12 * Math.PI; if (a.alvo != null) a.alvo -= 12 * Math.PI; });
    const res = this.calmo ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 1.35);
    if (s === 'done') { x.qual = quem; x.volta = ja ? 1 : Math.min(1, x.volta + (x.desde > 0.25 ? dt / 0.75 : 0)); } else x.volta += (0 - x.volta) * k(9);
    x.regua += ((s === 'off' ? 0 : 1) - x.regua) * k(4);
    x.luz += (({ off: 0.36, on: 0.86, work: 1, ask: 0.94, quest: 0.94, done: 1.08, cheio: 0.50 })[s] - x.luz) * k(4);
    x.linha += (({ off: 0, on: 0.62 + 0.38 * res, work: 1, ask: 1, quest: 1, done: 1.15, cheio: 0 })[s] - x.linha) * k(s === 'off' || s === 'cheio' ? 4 : 5);
  },
  // largura do grupo de anéis neste instante
  grupo(larg, vao) { const n = this.x.an.reduce((q, a) => q + a.p, 0); return Math.max(0, n * (larg + vao) - vao); },
  // o que vale para qualquer tamanho: anéis, linha e luz
  pecaEixo(ini, larg, vao, R, rolo, de, ate) {
    const x = this.x, A = [], P = []; let u = ini;
    // cada anel abre a partir de uma fresta, e os vizinhos dão lugar
    x.an.forEach((a) => { A.push(u, u + larg * a.p, a.e, (a.g + rolo) % (2 * Math.PI)); P.push(a.b, a.m, a.p, a.r); u += (larg + vao) * a.p; });
    const v = x.varre < 1.2 ? x.varre : 9;
    return { aneis: A, jeito: P, volta: [x.qual, suave(x.volta)], luz: [x.luz, de + (ate - de) * (v * 1.3 - 0.15), v < 1.2 ? x.forca * Math.sin(Math.PI * Math.min(1, v / 1.2)) : 0, 0] };
  },
  // a barrinha: fechada é o eixo; aberta, o eixo vira o rolo de onde o cartão desce
  eixoDaBarra(p, cx, topo, w, h) {
    const m = this.m, a = Math.max(0, Math.min(1, (h - 38) / Math.max(60, (this.aberta ? this.g.h : 300) - 38))), R = 19 + 6 * a, y = topo + R, E = cx - w / 2, D = cx + w / 2;
    const larg = R * 0.52, vao = R * 0.13, fim = D - m.dir, ini = fim - this.grupo(larg, vao), l0 = E + 21, l1 = D - 21, x = this.x;
    return {
      ...this.pecaEixo(ini, larg, vao, R, 2 * Math.PI * a, E, D), cena: 0, dpr: this.dpr, t: this.t % 60, amostras: this.dpr > 1.4 ? 6 : 8, grao: 0.008, corte: 1e5, fim: 1e5,
      eixo: [E + R, D - R, y, R], conf: [43 + 7 * a, DENTES.barra, 1, 2 * Math.PI * a], regua: [l0, l1], linha: [l0, l1, l0 + (l1 - l0) * p.uso, x.linha * (p.uso > 0.995 ? 0 : 1)], cai: [cx + w * 0.12, w * 0.62], folha: [E + 9, D - 9, topo + h, a]
    };
  },
  // a opção Motor no painel
  eixoMiudo(p, w, h, d) {
    const R = h * 0.335, larg = R * 0.52, vao = R * 0.13, ini = w * 0.40, x = this.x;
    return { ...this.pecaEixo(ini, larg, vao, R, 0, 0, w), cena: 1, dpr: d, t: this.t % 60, amostras: 8, grao: 0.008, corte: h + 50, eixo: [w * 0.17, w + R * 3, h * 0.42, R], conf: [R * 1.5, DENTES.barra, 0, 0], regua: [w * 0.2, w], linha: [w * 0.25, w + R * 2, w * 0.25, x.linha], cai: [w * 0.6, w * 0.7] };
  },
  medidasDoEixo(s, T, cw) {
    if (this.aberta) { const c = this.qa('.carta').find((q) => q.dataset.c.split(' ').includes(s)); return { w: cw, h: 66 + c.offsetHeight, raio: 25, esc: 76, hor: 84, corte: 66, dir: 34, sol: 88, solk: 1, solr: 0.074, scrim: 0, scrimd: 0 }; }
    const n = this.papeis.filter(Boolean).length, G = Math.max(0, n * 19 * 0.65 - 19 * 0.13), por = this.q('.m2').offsetWidth;
    const [w, dir] = { off: [T + 44, 24], on: [22 + G + por + 34, por + 34], work: [T + 40 + G + por + 34, por + 34] }[s] || [T + 40 + G + 24, 24];
    this.fechada = w;
    return { w, h: 38, raio: 19, esc: 27, hor: 28, corte: 52, dir, sol: 26, solk: 0.8, solr: 0.105, scrim: 0, scrimd: 0 };
  }
});
