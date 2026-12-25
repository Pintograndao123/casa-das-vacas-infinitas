// Todos os modelos 3D são montados com formas simples e juntados em uma malha só,
// com a cor em cada vértice. Assim quase tudo usa um único material e poucos desenhos por quadro.

// O mundo é um pouquinho redondo: o horizonte se curva para baixo.
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(
  'gl_Position = projectionMatrix * mvPosition;',
  'mvPosition.y -= .0013 * mvPosition.z * mvPosition.z;\ngl_Position = projectionMatrix * mvPosition;');

// Chip gráfico fraco? Então os modelos são montados com menos triângulos.
let fraco = false;
try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); fraco = /HD Graphics (2|3)\d{3}|Mali-[4T]|Adreno[^\d]*[2-5]\d\d\b|SwiftShader|llvmpipe/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { }
const lados = (n, menor) => fraco ? Math.max(Math.min(n, menor), Math.round(n * .68)) : n;

const R = 46;                                   // raio da ilha
const CASA = { x: 0, z: -15 }, COZ = { x: 15, z: -7 }, LAGO = { x: -18, z: 9 }, POVO = { x: -7.5, z: 0 }, BAL = { x: 18, z: 20 };
const suave = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
function chao(x, z) {                           // altura do chão
  const d = Math.hypot(x, z);
  let h = 1.5 * Math.sin(x * .13 + 1) * Math.cos(z * .11) + .8 * Math.sin(x * .07 - z * .16);
  h *= suave(8, 17, Math.hypot(x - CASA.x, z - CASA.z)) * suave(6, 14, Math.hypot(x - COZ.x, z - COZ.z)) * suave(6, 13, Math.hypot(x - LAGO.x, z - LAGO.z)) * suave(5, 11, Math.hypot(x - BAL.x, z - BAL.z));
  if (d > R - 5) h -= ((d - R + 5) / 5) ** 2 * 1.6;
  return h;
}

let semente = 7;
const rnd = (a = 1, b) => { semente = (semente * 16807) % 2147483647; const v = semente / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
const G = {
  bola: (w = 12, h = 8) => new THREE.SphereGeometry(1, lados(w, 5), lados(h, 3)),
  caixa: () => new THREE.BoxGeometry(1, 1, 1),
  cil: (a, b, n = 12) => new THREE.CylinderGeometry(a, b, 1, lados(n, 5)),
  cone: (n = 10) => new THREE.ConeGeometry(1, 1, n < 7 ? n : lados(n, 6)),
  anel: (t = .2, n = 20, arco = Math.PI * 2, m = 6) => new THREE.TorusGeometry(1, t, lados(m, 4), lados(n, 8), arco)
};

function Montar() {
  const P = [], N = [], K = [], I = [], L = [], v = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const o = {
    // add(forma, cor, [x,y,z], escala, [rx,ry,rz], perna)
    add(g, cor, p = [0, 0, 0], s = 1, r = [0, 0, 0], perna = 0) {
      const S = typeof s === 'number' ? [s, s, s] : s, base = P.length / 3, gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color;
      m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), new THREE.Vector3(...S));
      nm.getNormalMatrix(m);
      if (typeof cor === 'string') c.set(cor);
      for (let i = 0; i < gp.count; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(m);
        n.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
        P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z);
        if (typeof cor === 'function') c.set(cor(v, n, i)); else if (!cor) c.fromBufferAttribute(gc, i);
        K.push(c.r, c.g, c.b);
        L.push(perna * Math.max(0, .55 - v.y) * .75);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i));
      else for (let i = 0; i < gp.count; i++) I.push(base + i);
      return o;
    },
    geo(pernas) {
      const g = new THREE.BufferGeometry();
      const at = (nome, a, k) => g.setAttribute(nome, new THREE.BufferAttribute(new Float32Array(a), k));
      at('position', P, 3); at('normal', N, 3); at('color', K, 3);
      if (pernas) at('aPerna', L, 1);
      g.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1));
      return g;
    }
  };
  return o;
}

// Rosto alegre reaproveitado por todo mundo.
function rosto(b, y, z, s = 1, boca = '#7a0f1c') {
  for (const l of [-1, 1]) {
    b.add(G.bola(10, 7), '#ffffff', [l * .21 * s, y + .1 * s, z - .03 * s], [.15 * s, .19 * s, .09 * s]);
    b.add(G.bola(8, 6), '#23101a', [l * .19 * s, y + .09 * s, z + .035 * s], [.085 * s, .12 * s, .05 * s]);
    b.add(G.bola(5, 4), '#ffffff', [l * .17 * s, y + .15 * s, z + .08 * s], .03 * s);
    b.add(G.bola(8, 5), '#ff7d8e', [l * .38 * s, y - .1 * s, z - .1 * s], [.09 * s, .06 * s, .05 * s]);
  }
  b.add(G.anel(.17, 12, Math.PI), boca, [0, y - .1 * s, z + .0 * s], [.19 * s, .19 * s, .13 * s], [0, 0, Math.PI]);
}

function vaca(soMontar) {
  const b = Montar(), p = '#33222b';
  b.add(G.bola(10, 7), '#ffffff', [0, .92, 0], [.56, .5, .86]);
  for (const [x, y, z, s] of [[.4, 1.08, .22, .26], [-.42, 1, -.3, .29], [.36, .95, -.5, .19], [-.3, 1.2, .35, .2]]) b.add(G.bola(6, 4), p, [x, y, z], [s * .75, s, s * 1.1]);
  b.add(G.bola(9, 6), '#ffffff', [0, 1.35, .95], [.38, .38, .36]);
  b.add(G.bola(7, 5), '#ff9fb0', [0, 1.21, 1.24], [.27, .19, .17]);
  for (const l of [-1, 1]) {
    b.add(G.bola(5, 4), '#ffffff', [l * .17, 1.47, 1.22], [.11, .13, .07]);
    b.add(G.bola(5, 3), '#17090f', [l * .16, 1.47, 1.275], [.06, .085, .04]);
    b.add(G.bola(4, 3), '#a83f58', [l * .09, 1.23, 1.4], .035);
    b.add(G.bola(5, 3), p, [l * .45, 1.46, .88], [.18, .09, .07], [0, 0, l * -.3]);
    b.add(G.cone(5), '#ffc21a', [l * .2, 1.78, .9], [.075, .25, .075], [0, 0, l * -.3]);
    for (const f of [-1, 1]) {
      b.add(G.cil(.13, .12, 5), '#ffffff', [l * .3, .33, f * .5], [1, .5, 1], [0, 0, 0], l * f);
      b.add(G.cil(.13, .15, 5), p, [l * .3, .07, f * .5], [1, .14, 1], [0, 0, 0], l * f);
    }
  }
  b.add(G.bola(6, 4), '#ff9fb0', [0, .5, -.28], [.22, .14, .22]);
  b.add(G.cil(.03, .03, 4), '#ffffff', [0, .95, -.95], [1, .6, 1], [.4, 0, 0]);
  b.add(G.bola(5, 3), p, [0, .66, -1.08], [.09, .14, .09]);
  return soMontar ? b : b.geo(true);
}

function vacaLonge() { // versão bem leve, para as vacas distantes
  const b = Montar(), p = '#33222b';
  b.add(G.bola(7, 5), '#ffffff', [0, .92, 0], [.56, .5, .86]).add(G.bola(5, 3), p, [.38, 1.05, .15], [.22, .28, .32]).add(G.bola(5, 3), p, [-.38, 1.05, -.3], [.22, .28, .32]);
  b.add(G.bola(6, 4), '#ffffff', [0, 1.35, .95], .38).add(G.bola(5, 3), '#ff9fb0', [0, 1.21, 1.22], [.27, .2, .18]);
  for (const l of [-1, 1]) { b.add(G.bola(4, 2), '#17090f', [l * .17, 1.47, 1.23], [.08, .12, .07]).add(G.cone(3), '#ffc21a', [l * .22, 1.76, .9], [.08, .25, .08]); for (const f of [-1, 1]) b.add(new THREE.CylinderGeometry(.13, .14, 1, 4, 1, true), (v) => v.y < .15 ? p : '#ffffff', [l * .3, .28, f * .5], [1, .56, 1], [0, 0, 0], l * f); }
  return b.geo(true);
}

// ---------- heróis ----------
const Peca = (g, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return m; };
function membros(mat, corMao, corBraco, corPe, corPerna, lado, ombro, quadril) {
  const br = Montar().add(G.cil(.09, .09, 7), corBraco, [0, -.2, 0], [1, .42, 1]).add(G.bola(8, 6), corMao, [0, -.45, 0], .15).geo();
  const pe = Montar().add(G.cil(.1, .1, 7), corPerna, [0, -.2, 0], [1, .42, 1]).add(G.bola(8, 6), corPe, [0, -.42, .08], [.17, .12, .25]).geo();
  return { be: Peca(br, mat, -lado, ombro), bd: Peca(br, mat, lado, ombro), pe: Peca(pe, mat, -.2, quadril), pd: Peca(pe, mat, .2, quadril) };
}
function heroi(corpo, mat, mb) {
  const g = new THREE.Group(), c = Peca(corpo, mat);
  g.add(c, mb.be, mb.bd, mb.pe, mb.pd);
  mb.be.rotation.z = -.5; mb.bd.rotation.z = .5;
  return { g, c, ...mb, fase: 0 };
}
const corpoFeliz = () => {
  const b = Montar(), arco = ['#e8291f', '#ff9d1c', '#1f9d55', '#1c7fd6'];
  b.add(G.bola(12, 9), (v) => v.y > .92 ? '#ff7a1c' : '#1c6fd0', [0, .85, 0], [.4, .46, .33]);
  for (const l of [-1, 1]) { b.add(G.caixa(), '#1c6fd0', [l * .2, 1.05, .27], [.1, .36, .1]); b.add(G.bola(6, 4), '#ffd84a', [l * .2, .95, .34], .05); }
  b.add(G.bola(18, 13), '#ffd21f', [0, 1.8, 0], [.68, .64, .64]);
  rosto(b, 1.8, .6, 1.25);
  b.add(new THREE.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, 1.15), (v) => arco[Math.floor((Math.atan2(v.z, v.x) / Math.PI + 1) * 4) % 4], [0, 1.95, 0], [.68, .58, .66]);
  b.add(G.cil(.04, .04, 5), '#4a1022', [0, 2.6, 0], [1, .2, 1]);
  return b.geo();
};
const helice = () => Montar().add(G.bola(8, 4), '#e8291f', [.26, 0, 0], [.28, .03, .1]).add(G.bola(8, 4), '#ffd21f', [-.26, 0, 0], [.28, .03, .1]).add(G.bola(6, 4), '#1c7fd6', [0, .02, 0], .07).geo();
function corpoPimenta(ouro) {
  const g = new THREE.BufferGeometry(), p = [], id = [], A = 18, V = 16;
  for (let i = 0; i <= A; i++) {
    const t = i / A, r = .6 * (t < .16 ? Math.sqrt(1 - (1 - t / .16) ** 2) : ((1 - (t - .16) / .84) ** .62)), y = 2.15 - 1.6 * t + .5 * t ** 6, z = -1.05 * t ** 2.4;
    for (let j = 0; j <= V; j++) { const a = j / V * Math.PI * 2; p.push(Math.sin(a) * r, y - Math.cos(a) * r * t * .5, z + Math.cos(a) * r); }
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; id.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(id); g.computeVertexNormals();
  const b = Montar().add(g, (v) => ouro ? (Math.sin(v.y * 9 + v.x * 3) > .5 ? '#fff0a0' : '#ffc21a') : v.y < .75 ? '#ff5a1f' : '#e5211b');
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add(G.bola(6, 4), '#25a04f', [Math.sin(a) * .3, 2.1, Math.cos(a) * .3], [.17, .09, .3], [.35, a, 0]); }
  b.add(G.cil(.07, .11, 7), '#1c7f3e', [.03, 2.38, 0], [1, .5, 1], [0, 0, -.25]);
  b.add(G.bola(7, 5), '#25a04f', [.1, 2.63, 0], .1);
  rosto(b, 1.62, .54, 1.15);
  return b.geo();
}
function corpoTomate(bigode) {
  const b = Montar();
  b.add(G.bola(18, 12), '#ee2f24', [0, 1.05, 0], [.86, .74, .82]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add(G.bola(6, 4), '#25a04f', [Math.sin(a) * .36, 1.7, Math.cos(a) * .36], [.13, .06, .33], [.3, a, 0]); }
  b.add(G.cil(.4, .36, 14), '#ffffff', [0, 1.98, 0], [1, .5, 1]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.add(G.bola(8, 6), '#ffffff', [Math.sin(a) * .28, 2.34, Math.cos(a) * .28], .28); }
  b.add(G.bola(8, 6), '#ffffff', [0, 2.48, 0], .32);
  b.add(G.cil(.41, .37, 14), bigode ? '#1c7fd6' : '#ff9d1c', [0, 1.8, 0], [1, .12, 1]);
  rosto(b, 1.12, .79, 1.3);
  if (bigode) for (const l of [-1, 1]) b.add(G.bola(8, 5), '#4a1022', [l * .15, 1.02, .87], [.19, .07, .06], [0, 0, l * .35]);
  else { for (const l of [-1, 1]) b.add(G.cone(6), '#ffd21f', [l * .13, .58, .72], [.13, .22, .08], [0, 0, l * 1.57]); b.add(G.bola(6, 4), '#ff9d1c', [0, .58, .76], .07); }
  return b.geo();
}

// ---------- ingredientes e comidas ----------
const ING = [
  { nome: 'Leite', f: b => b.add(G.cil(.36, .38, 12), '#ffffff', [0, 0, 0], [1, .85, 1]).add(G.cil(.17, .35, 12), '#ffffff', [0, .55, 0], [1, .26, 1]).add(G.cil(.2, .2, 12), '#1c7fd6', [0, .75, 0], [1, .16, 1]).add(G.cil(.375, .38, 12), '#8fd8ff', [0, -.05, 0], [1, .3, 1]) },
  { nome: 'Trigo', f: b => { for (let k = -1; k < 2; k++) { b.add(G.cil(.03, .03, 5), '#d99a1c', [k * .16, -.2, 0], [1, 1, 1], [0, 0, -k * .28]); for (let i = 0; i < 4; i++) for (const l of [-1, 1]) b.add(G.bola(5, 3), '#ffc928', [k * (.3 + i * .05) + l * .08, .25 + i * .17, 0], [.09, .15, .09], [0, 0, -l * .5]); } b.add(G.cil(.14, .14, 8), '#e8291f', [0, -.22, 0], [1, .12, 1]); } },
  { nome: 'Queijo', f: b => { b.add(new THREE.CylinderGeometry(.85, .85, .55, 10, 1, false, -.55, 1.1), '#ffc21a', [0, 0, -.45]); b.add(G.caixa(), '#ffd34d', [-.215, 0, -.09], [.05, .55, .86], [0, -.55, 0]); b.add(G.caixa(), '#ffd34d', [.215, 0, -.09], [.05, .55, .86], [0, .55, 0]); for (const [x, y, z, s] of [[.24, .1, .1, .1], [.13, -.1, -.12, .08], [-.24, .02, .1, .11], [0, .27, .12, .1], [.12, .03, .39, .09]]) b.add(G.bola(7, 5), '#e08e0b', [x, y, z], [s, s * .8, s]); } },
  { nome: 'Morango', f: b => morango(b, 0, 0, 0, 1) },
  { nome: 'Chocolate', f: b => { b.add(G.caixa(), '#5b2a14', [0, 0, 0], [.85, 1.05, .16]); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) b.add(G.caixa(), '#7c3d1e', [-.2 + i * .4, -.33 + j * .33, .09], [.32, .26, .1]); b.add(G.caixa(), '#e8291f', [0, -.36, .02], [.9, .42, .26]); b.add(G.caixa(), '#ffc928', [0, -.13, .02], [.91, .06, .27]); } }
];
function morango(b, x, y, z, s) {
  b.add(new THREE.SphereGeometry(1, 9, 6), '#f0293c', [x, y + .1 * s, z], [.42 * s, .4 * s, .42 * s]).add(G.cone(10), '#f0293c', [x, y - .22 * s, z], [.4 * s, .55 * s, .4 * s], [Math.PI, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, h = .22 - i * .05; b.add(G.bola(3, 2), '#ffe27a', [x + Math.sin(a) * (.42 - i * .018) * s, y + h * s, z + Math.cos(a) * (.42 - i * .018) * s], .04 * s); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.add(G.bola(5, 3), '#25a04f', [x + Math.sin(a) * .2 * s, y + .48 * s, z + Math.cos(a) * .2 * s], [.09 * s, .05 * s, .22 * s], [.3, a, 0]); }
  return b;
}
const prato = b => b.add(G.cil(1, .7, 20), '#ffffff', [0, -.6, 0], [1, .12, 1]).add(G.cil(.72, .72, 20), '#bfe9ff', [0, -.53, 0], [1, .03, 1]);
const granulado = (b, n, r, y, cores) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + .5) / n); b.add(G.caixa(), cores[i % cores.length], [Math.sin(a) * q, y, Math.cos(a) * q], [.12, .045, .045], [0, a * 2, 0]); } };
const CORES = ['#e8291f', '#ffc928', '#1c7fd6', '#25a04f', '#ff8ab5'];
// a,b = ingredientes · fx = poder que a comida dá
const COMIDAS = [
  { a: 0, b: 0, nome: 'Sorvete de nuvem', fx: 'voar', msg: 'Você pode voar!', f: b => { b.add(G.cone(12), '#e0a04a', [0, -.45, 0], [.42, 1.1, .42], [Math.PI, 0, 0]); b.add(G.bola(), '#ff9fc0', [-.22, .3, 0], .4).add(G.bola(), '#ffffff', [.24, .32, .05], .4).add(G.bola(), '#8fe3ff', [0, .78, 0], .4); b.add(G.bola(8, 6), '#e8291f', [0, 1.22, 0], .13); } },
  { a: 0, b: 1, nome: 'Panqueca', fx: 'pulo', msg: 'Super pulo!', f: b => { prato(b); for (let i = 0; i < 5; i++) b.add(G.bola(14, 6), i % 2 ? '#f3b45a' : '#d98a34', [rnd(-.05, .05), -.42 + i * .19, rnd(-.05, .05)], [.72, .13, .72]); b.add(G.bola(12, 5), '#a84c12', [0, .43, 0], [.55, .08, .5]).add(G.bola(8, 5), '#a84c12', [.45, .2, .48], [.1, .3, .08]).add(G.bola(8, 5), '#a84c12', [-.5, .1, .45], [.1, .4, .08]).add(G.caixa(), '#fff08a', [0, .56, 0], [.3, .16, .3], [0, .5, 0]); } },
  { a: 0, b: 2, nome: 'Pão de queijo', fx: 'gigante', msg: 'Você ficou gigante!', f: b => { prato(b); for (const [x, y, z] of [[-.38, -.25, .2], [.38, -.25, .2], [0, -.25, -.4], [0, .25, 0]]) { b.add(G.bola(12, 8), '#f8c552', [x, y, z], [.4, .34, .4]); b.add(G.bola(8, 5), '#e79a2b', [x, y + .2, z + .05], [.25, .16, .25]); } } },
  { a: 0, b: 3, nome: 'Milkshake', fx: 'veloz', msg: 'Super rápido!', f: b => { b.add(G.cil(.5, .34, 14), '#ff8fb3', [0, -.1, 0], [1, 1.2, 1]).add(G.cil(.44, .5, 14), '#ffffff', [0, -.78, 0], [1, .14, 1]); b.add(G.bola(), '#ffffff', [0, .56, 0], [.5, .26, .5]).add(G.bola(), '#ffffff', [0, .8, 0], [.3, .22, .3]); morango(b, -.1, 1.12, .05, .5); for (let i = 0; i < 6; i++) b.add(G.cil(.06, .06, 6), i % 2 ? '#ffffff' : '#e8291f', [.27 + i * .045, .75 + i * .14, 0], [1, .15, 1], [0, 0, -.3]); } },
  { a: 0, b: 4, nome: 'Chocolate quente', fx: 'noite', msg: 'Noite mágica!', f: b => { b.add(G.cil(.62, .52, 16), '#1c9fb0', [0, -.1, 0], [1, 1.05, 1]).add(G.anel(.24, 12), '#1c9fb0', [.68, -.08, 0], [.3, .34, .3]).add(G.cil(.55, .55, 16), '#6b3218', [0, .42, 0], [1, .06, 1]).add(G.cil(.63, .6, 16), '#ffc928', [0, .02, 0], [1, .14, 1]); for (const [x, z] of [[-.2, .1], [.18, .2], [.05, -.22]]) b.add(G.cil(.14, .14, 8), '#fff', [x, .5, z], [1, .18, 1], [.2, 0, .3]); } },
  { a: 1, b: 1, nome: 'Pão gigante', fx: 'vacona', msg: 'Vacas gigantes!', f: b => { b.add(G.bola(16, 9), '#d98a34', [0, -.1, 0], [1.05, .48, .5], [0, .3, 0]); for (let i = -2; i < 3; i++) b.add(G.bola(8, 5), '#ffdf9e', [i * .34 * .95, .3 - Math.abs(i) * .05, -i * .1], [.07, .1, .3], [0, .75, 0]); } },
  { a: 1, b: 2, nome: 'Pizza', fx: 'danca', msg: 'Festa das vacas!', f: b => { b.add(G.cil(1, .95, 22), '#dc9440', [0, 0, 0], [1, .12, 1], [.9, 0, 0]).add(G.anel(.09, 22), '#c67a28', [0, .03, .02], [.95, .95, 1], [.9 - Math.PI / 2, 0, 0]).add(G.cil(.87, .87, 22), '#ffd34d', [0, .045, .055], [1, .08, 1], [.9, 0, 0]); const s = Math.sin(.9), c = Math.cos(.9); for (let i = 0; i < 8; i++) { const a = i * 2.4, q = i ? .62 * Math.sqrt(i / 7) + .05 : 0, x = Math.sin(a) * q, z = Math.cos(a) * q; b.add(G.cil(.16, .16, 10), i % 3 ? '#d62a1e' : '#25a04f', [x, .1 * c - z * s, .1 * s + z * c + .03], [1, .07, i % 3 ? 1 : .55], [.9, 0, 0]); } } },
  { a: 1, b: 3, nome: 'Bolo de morango', fx: 'chuva', msg: 'Chuva de comida!', f: b => { prato(b); b.add(G.cil(.78, .78, 20), '#ffd98a', [0, -.38, 0], [1, .3, 1]).add(G.cil(.8, .8, 20), '#ff6f8f', [0, -.17, 0], [1, .13, 1]).add(G.cil(.78, .78, 20), '#ffd98a', [0, .04, 0], [1, .3, 1]).add(G.cil(.82, .82, 20), '#ffffff', [0, .25, 0], [1, .15, 1]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.add(G.bola(6, 5), '#ffffff', [Math.sin(a) * .8, .15 - (i % 3) * .06, Math.cos(a) * .8], [.13, .2, .1]); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; morango(b, Math.sin(a) * .5, .5, Math.cos(a) * .5, .42); } morango(b, 0, .62, 0, .6); } },
  { a: 1, b: 4, nome: 'Rosquinha', fx: 'arcoiris', msg: 'Vacas arco-íris!', f: b => { const g = Montar(); g.add(G.anel(.46, 22, 6.2832, 10), '#e5a24c', [0, 0, 0], [.68, .68, .8]); g.add(G.anel(.44, 22, 6.2832, 10), '#5b2a14', [0, 0, .09], [.68, .68, .78]); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = .68 + (i % 3 - 1) * .13; g.add(G.caixa(), CORES[i % 5], [Math.sin(a) * q, Math.cos(a) * q, .42 - (i % 3 ? 0 : .03) - (i % 3 === 2 ? .03 : 0)], [.14, .05, .05], [0, 0, a * 3]); } b.add(g.geo(), null, [0, 0, 0], 1, [-.35, .3, 0]); } },
  { a: 2, b: 2, nome: 'Queijo da Lua', fx: 'lua', msg: 'Gravidade da Lua!', f: b => { b.add(G.bola(18, 12), '#ffd34d', [0, 0, 0], .85); for (let i = 0; i < 16; i++) { const y = 1 - (i + .5) / 8, q = Math.sqrt(1 - y * y), a = i * 2.4, s = .1 + (i % 3) * .05; b.add(G.bola(8, 5), '#e6a017', [Math.sin(a) * q * .8, y * .8, Math.cos(a) * q * .8], s); } b.add(G.anel(.05, 28), '#8fe3ff', [0, 0, 0], [1.25, 1.25, 1], [1.25, .25, 0]); } },
  { a: 2, b: 3, nome: 'Torta de morango', fx: 'mini', msg: 'Você ficou pequenininho!', f: b => { prato(b); b.add(G.cil(.88, .7, 20), '#d28a38', [0, -.36, 0], [1, .36, 1]).add(G.cil(.8, .8, 20), '#fff2c4', [0, -.12, 0], [1, .16, 1]).add(G.bola(16, 6), '#f0293c', [0, -.04, 0], [.68, .12, .68]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(G.bola(6, 4), '#e5a24c', [Math.sin(a) * .85, -.16, Math.cos(a) * .85], .13); } morango(b, 0, .36, 0, .75); } },
  { a: 2, b: 4, nome: 'Pudim', fx: 'balao', msg: 'Vacas voadoras!', f: b => { prato(b); b.add(G.cil(.5, .78, 18), '#ffc04a', [0, -.1, 0], [1, .82, 1]).add(G.cil(.52, .53, 18), '#7a350c', [0, .33, 0], [1, .12, 1]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, h = .16 + (i % 3) * .1; b.add(G.bola(6, 5), '#7a350c', [Math.sin(a) * .56, .22 - h / 2, Math.cos(a) * .56], [.1, h, .08]); } b.add(G.bola(8, 6), '#e8291f', [0, .5, 0], .14); } },
  { a: 3, b: 3, nome: 'Gelatina', fx: 'vaquinha', msg: 'Vacas pequenininhas!', f: b => { prato(b); for (const [r, y, c] of [[.78, -.35, '#e5213f'], [.62, .02, '#ff5a7d'], [.42, .34, '#ff93ab']]) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(G.bola(7, 5), c, [Math.sin(a) * r * .72, y, Math.cos(a) * r * .72], [r * .36, .23, r * .36]); } b.add(G.cil(r * .8, r * .9, 14), c, [0, y, 0], [1, .38, 1]); } b.add(G.bola(), '#ffffff', [0, .62, 0], [.24, .16, .24]); } },
  { a: 3, b: 4, nome: 'Morango no palito', fx: 'fogos', msg: 'Fogos no céu!', f: b => { b.add(G.cil(.045, .045, 6), '#e5b973', [0, -.1, 0], [1, 2.4, 1]); for (let i = 0; i < 3; i++) { morango(b, 0, -.5 + i * .72, 0, .85); b.add(G.bola(10, 6), '#5b2a14', [0, -.38 + i * .72, 0], [.38, .3, .38]); } } },
  { a: 4, b: 4, nome: 'Brigadeiro', fx: 'milvacas', msg: 'Explosão de vacas!', f: b => { b.add(G.cil(.72, .5, 14), '#ff8ab5', [0, -.5, 0], [1, .5, 1]).add(G.bola(16, 11), '#4b1f0e', [0, .05, 0], .72); for (let i = 0; i < 44; i++) { const y = 1 - i / 34, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; if (y > -.4) b.add(G.caixa(), i % 6 ? '#8a4a26' : CORES[i % 5], [Math.sin(a) * q * .73, .05 + y * .73, Math.cos(a) * q * .73], [.16, .05, .05], [a, a * 2, i]); } } }
];

// ---------- mundo parado ----------
const COL = [];          // o que bloqueia ou faz pular: {x,z,r,top,boing}
function mundo(vacaGeo) {
  let b = Montar();
  const fixo = b, soltos = []; // soltos: enfeites grandes, em malhas próprias, que somem quando tampam a câmera
  const novo = (x, z, r) => { b = Montar(); soltos.push({ b, x, z, r }); };
  { // camadas de bolo por baixo da ilha
    const g = new THREE.BufferGeometry(), p = [], id = [], N = fraco ? 60 : 96, perfil = [[R, null]];
    for (const q of [[R + .8, -2.6], [R + .6, -4], [R - 1, -4.2], [R - 1.5, -8], [R - .5, -8.2], [R - 1.2, -10], [R - 4, -10.2], [R - 6, -15], [R - 5, -15.2], [R - 7, -17], [R - 13, -18], [R - 24, -25], [R - 38, -30], [0, -33]]) perfil.push(q);
    perfil.forEach(([r, y], i) => { for (let j = 0; j <= N; j++) { const a = j / N * 6.28318, w = y === null ? 1 : 1 + .012 * Math.sin(a * 11 + i), x = Math.sin(a) * r * w, z = Math.cos(a) * r * w; p.push(x, y === null ? chao(x, z) : y + (i === 1 || i === 2 ? Math.sin(a * 17) * 1.1 - .4 : 0), z); } });
    for (let i = 0; i < perfil.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, c = a + N + 1; id.push(a, c, a + 1, c, c + 1, a + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(id); g.computeVertexNormals();
    b.add(g, v => v.y > -4.1 ? '#2f86ea' : v.y > -8.1 ? '#ffd98a' : v.y > -10.1 ? '#ff6f8f' : v.y > -15.1 ? '#8a4a26' : v.y > -17.5 ? '#fff2c4' : '#6b3218');
  }
  // lago de leite com beira de biscoito
  b.add(G.cil(6, 6, 32), '#ffffff', [LAGO.x, .02, LAGO.z], [1, .1, 1]);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; b.add(G.cil(.75, .8, 8), i % 2 ? '#c67a28' : '#e5a24c', [LAGO.x + Math.sin(a) * 6.2, .08, LAGO.z + Math.cos(a) * 6.2], [1, .3, 1], [rnd(-.1, .1), a, 0]); }

  { // casa colorida
    const { x, z } = CASA, parede = (f, l, t, u) => (v, n) => n.y > .5 ? u : n.z > .5 ? f : n.z < -.5 ? t : l;
    b.add(G.caixa(), '#ffc928', [x, .15, z], [11, .5, 10]);
    b.add(G.caixa(), parede('#ff5d7e', '#1cb5a8', '#ff9d1c', '#fff6dc'), [x, 2.9, z], [9, 5.4, 8]);
    b.add(G.caixa(), parede('#19a9e0', '#ffc928', '#e8291f', '#fff6dc'), [x + .3, 7.4, z - .2], [7, 3.8, 6.4], [0, .12, .03]);
    b.add(G.caixa(), parede('#ffc928', '#ff7a3c', '#25a04f', '#fff6dc'), [x - .2, 10.9, z - .2], [5, 3.4, 5], [0, -.14, -.04]);
    b.add(G.cone(4), v => ['#e8291f', '#ff8ab5'][Math.floor(v.y * 1.1) & 1], [x - .3, 14.7, z - .2], [4.7, 4.6, 4.7], [0, .65, -.04]);
    for (let i = 0; i < 11; i++) b.add(G.bola(8, 6), CORES[i % 5], [x - 4.6 + i * .92, 5.6, z + 4.05], .42);
    for (let i = 0; i < 9; i++) b.add(G.bola(8, 6), CORES[(i + 2) % 5], [x - 3.2 + i * .85, 9.35, z + 3.05], .34);
    for (const [l, cor, tel] of [[-1, '#8bdc3f', '#1c7fd6'], [1, '#ff9d1c', '#e8291f']]) {
      b.add(G.cil(1.7, 1.9, 14), v => Math.floor(v.y / 1.3) & 1 ? cor : '#fff6dc', [x + l * 5.6, 3.9, z + .6], [1, 7.8, 1]);
      b.add(G.cone(14), tel, [x + l * 5.6, 9.6, z + .6], [2.6, 3.8, 2.6]);
      b.add(G.bola(8, 6), '#ffc928', [x + l * 5.6, 11.6, z + .6], .4);
      b.add(G.bola(12, 8), '#fff08a', [x + l * 5.6, 5.4, z + 2.25], [.62, .8, .25]);
    }
    for (const [wx, wy, wz, s, ry] of [[-3.05, 3.6, 4.02, .75, 0], [3.05, 3.6, 4.02, .75, 0], [-1.35, 7.5, 3.2, .85, .12], [1.95, 7.5, 2.8, .85, .12], [-.55, 11, 2.35, .95, -.14]]) {
      b.add(G.cil(1, 1, 18), '#ffffff', [x + wx, wy, z + wz], [s * 1.22, .22, s * 1.22], [Math.PI / 2, 0, 0]);
      b.add(G.cil(1, 1, 18), '#ffe25a', [x + wx, wy, z + wz + .08], [s, .22, s], [Math.PI / 2, 0, 0]);
      b.add(G.caixa(), '#ffffff', [x + wx, wy, z + wz + .2], [s * 2, .1, .06]).add(G.caixa(), '#ffffff', [x + wx, wy, z + wz + .2], [.1, s * 2, .06]);
    }
    ['#e8291f', '#ff9d1c', '#ffd21f', '#25a04f', '#1c7fd6'].forEach((c, i) => b.add(G.anel(.075, 24, Math.PI, 5), c, [x, 1.9, z + 4.1], [2.15 + i * .24, 2.15 + i * .24, 2.6]).add(G.caixa(), c, [x - 2.15 - i * .24, 1, z + 4.1], [.25, 1.9, .3]).add(G.caixa(), c, [x + 2.15 + i * .24, 1, z + 4.1], [.25, 1.9, .3]));
    b.add(G.cil(.6, .7, 10), v => Math.floor(v.y * 2) & 1 ? '#ffffff' : '#e8291f', [x + 2.9, 11.4, z - 1.5], [1, 4, 1]);
    b.add(vacaGeo, v => v.y > 0 ? '#ffc21a' : '#ffc21a', [x - .4, 16.7, z - .2], 1.15, [0, .7, 0]);
    COL.push({ x, z, r: 6.3, top: 99 }, { x: x - 5.6, z: z + .6, r: 2, top: 99 }, { x: x + 5.6, z: z + .6, r: 2, top: 99 });
  }
  { // cozinha
    const { x, z } = COZ;
    b.add(G.caixa(), '#1cb5a8', [x, .9, z - 4.6], [8.4, 1.8, 1.3]).add(G.caixa(), '#fff6dc', [x, 1.85, z - 4.6], [8.8, .2, 1.6]);
    for (const l of [-1, 1]) b.add(G.cil(.16, .16, 8), v => Math.floor(v.y * 2) & 1 ? '#ffffff' : '#e8291f', [x + l * 4.3, 2.7, z - 4.4], [1, 5.4, 1]);
    for (let i = 0; i < 9; i++) { const c = i % 2 ? '#fff6dc' : '#e8291f', px = x - 4.4 + i * 1.1; b.add(G.caixa(), c, [px, 5.5, z - 4], [1.1, .16, 3], [.3, 0, 0]).add(G.cil(.55, .55, 10), c, [px, 5.02, z - 2.58], [1, .14, 1], [Math.PI / 2, 0, 0]); }
    [[-3.3, '#ffc928'], [-2.3, '#ff8ab5'], [2.2, '#8bdc3f'], [3.2, '#19a9e0']].forEach(([d, c]) => b.add(G.cil(.35, .35, 10), c, [x + d, 2.35, z - 4.6], [1, .8, 1]).add(G.cil(.38, .38, 10), '#4a1022', [x + d, 2.8, z - 4.6], [1, .14, 1]));
    b.add(G.cil(.1, .1, 6), '#c67a28', [x - 6.6, 2.2, z - 2], [1.4, 4.4, 1.4]).add(G.bola(12, 8), '#e5a24c', [x - 6.6, 5, z - 2], [.9, 1.2, .3]);
    b.add(G.cil(.1, .1, 6), '#a9c3cf', [x + 6.6, 2.2, z - 2], [1.4, 4.4, 1.4]).add(G.caixa(), '#c6dde6', [x + 6.6, 4.4, z - 2], [1.4, .5, .2]);
    for (let i = -1; i < 2; i++) b.add(G.caixa(), '#c6dde6', [x + 6.6 + i * .55, 5.2, z - 2], [.24, 1.5, .2]);
    COL.push({ x, z: z - 4.6, r: 2.4, top: 99 }, { x: x - 3.2, z: z - 4.6, r: 1.6, top: 99 }, { x: x + 3.2, z: z - 4.6, r: 1.6, top: 99 }, { x, z, r: 2, top: 99 }, { x: x - 2.9, z: z + .5, r: 1, top: 99 }, { x: x + 2.9, z: z + .5, r: 1, top: 99 });
  }

  // enfeites espalhados
  const livre = (x, z, r) => Math.hypot(x - BAL.x, z - BAL.z) > 8.5 + r && Math.hypot(x - POVO.x, z - POVO.z) > 5 + r && Math.hypot(x, z) < R - 5 && Math.abs(x) > 3.8 + r && COL.every(c => Math.hypot(c.x - x, c.z - z) > c.r + r + 1.6) && Math.hypot(x - LAGO.x, z - LAGO.z) > 7.5 + r && Math.hypot(x - COZ.x, z - COZ.z) > 9 && Math.hypot(x - COZ.x, z - COZ.z - 8) > 6 && Math.hypot(x - CASA.x, z - CASA.z) > 11;
  const lugar = r => { for (let i = 0; i < 80; i++) { const a = rnd(6.283), d = Math.sqrt(rnd()) * (R - 6), x = Math.sin(a) * d, z = Math.cos(a) * d; if (livre(x, z, r)) return [x, chao(x, z), z]; } return null; };
  for (let i = 0; i < 9; i++) { // cogumelos que fazem pular
    const p = lugar(2); if (!p) continue;
    const [x, y, z] = p, s = rnd(1.3, 2.1); novo(x, z, 1.3 * s); const c = ['#e8291f', '#19a9e0', '#ff7ab0', '#ff9d1c'][i % 4];
    b.add(G.cil(.38, .5, 10), '#fff2c4', [x, y + .7 * s, z], [s, 1.5 * s, s]);
    b.add(new THREE.SphereGeometry(1, 16, 6, 0, 6.2832, 0, 1.6), c, [x, y + 1.3 * s, z], [1.25 * s, .8 * s, 1.25 * s]).add(G.cil(1.24, .5, 16), '#ffe6c9', [x, y + 1.24 * s, z], [s, .16 * s, s]);
    for (let k = 0; k < 7; k++) { const a = k * 2.4, q = .25 + (k % 4) * .2; b.add(G.bola(7, 4), '#ffffff', [x + Math.sin(a) * q * 1.25 * s, y + (1.3 + .8 * Math.sqrt(1 - q * q)) * s, z + Math.cos(a) * q * 1.25 * s], [.17 * s, .07 * s, .17 * s]); }
    COL.push({ x, z, r: 1.25 * s, top: y + 1.95 * s, boing: 1 });
  }
  for (let i = 0; i < 26; i++) {
    const p = lugar(1.4); if (!p) continue;
    const [x, y, z] = p, s = rnd(.9, 1.5), t = i % 3; novo(x, z, 1.5 * s);
    if (t === 0) { // pirulito
      const [c1, c2] = [['#e8291f', '#fff6dc'], ['#19a9e0', '#ffe25a'], ['#ff7ab0', '#fff6dc'], ['#25a04f', '#ffe25a']][i % 4], ry = rnd(-.6, .6);
      b.add(G.cil(.13, .13, 7), '#ffffff', [x, y + 1.9 * s, z], [s, 3.8 * s, s]);
      for (let k = 0; k < 4; k++) b.add(G.cil(1, 1, 20), k & 1 ? c2 : c1, [x, y + 4.5 * s, z], [(1.35 - k * .36) * s, (.34 + k * .09) * s, (1.35 - k * .36) * s], [Math.PI / 2, 0, ry]);
    } else if (t === 1) { // árvore de algodão-doce
      const c = [['#ff9ec4', '#ffc3da'], ['#ffd257', '#ffe48f'], ['#7fe3e0', '#b8f5ee'], ['#ff8f6b', '#ffb799']][i % 4];
      b.add(G.cil(.2, .36, 8), '#a35c33', [x, y + 1.2 * s, z], [s, 2.4 * s, s]);
      b.add(G.bola(10, 7), c[0], [x, y + 3 * s, z], [1.3 * s, 1.05 * s, 1.3 * s]).add(G.bola(10, 7), c[0], [x + .75 * s, y + 3.5 * s, z + .2], .8 * s).add(G.bola(10, 7), c[1], [x - .6 * s, y + 3.75 * s, z - .1], .85 * s).add(G.bola(10, 7), c[1], [x + .1, y + 4.35 * s, z], .75 * s);
    } else { // cristais
      const c = ['#7ff0ff', '#ffe25a', '#ff9ec4'][i % 3 === 2 ? (i / 3 | 0) % 3 : 0];
      for (let k = 0; k < 4; k++) { const a = k * 1.7, h = (k ? 1.3 : 2.6) * s; b.add(new THREE.CylinderGeometry(.0, .42, 1, 5).toNonIndexed(), c, [x + (k ? Math.sin(a) * .5 : 0), y + h * .45, z + (k ? Math.cos(a) * .5 : 0)], [s, h, s], [k ? Math.cos(a) * .4 : 0, a, k ? -Math.sin(a) * .4 : 0]); }
    }
    COL.push({ x, z, r: t === 1 ? .7 : .6, top: 99 });
  }
  b = fixo;
  for (let i = 0; i < (fraco ? 45 : 90); i++) { // florzinhas
    const p = lugar(-2.5); if (!p) continue;
    const [x, y, z] = p, c = CORES[i % 5];
    b.add(G.cil(.03, .03, 3), '#1c7f3e', [x, y + .2, z], [1, .45, 1]);
    for (let k = 0; k < 4; k++) b.add(G.bola(4, 3), c, [x + Math.sin(k * 1.571) * .13, y + .46, z + Math.cos(k * 1.571) * .13], [.12, .05, .12]);
    b.add(G.bola(4, 3), '#fff08a', [x, y + .49, z], .08);
  }
  { // capim azul com fios de todas as cores
    const fio = new THREE.ConeGeometry(1, 1, 3, 1, true), cs = ['#1f74e0', '#4fa8ff', '#1f74e0', '#6fc0ff', '#ff8ac0', '#ffd34d', '#3fd9c4', '#ff9a5a', '#2f8cf0'];
    for (let i = 0; i < (fraco ? 330 : 620); i++) {
      const a = rnd(6.283), d = Math.sqrt(rnd()) * (R - 3), x = Math.sin(a) * d, z = Math.cos(a) * d;
      if (Math.abs(x) < 3.6 || Math.hypot(x - LAGO.x, z - LAGO.z) < 7.4 || Math.hypot(x - COZ.x, z - COZ.z) < 7 || Math.hypot(x - CASA.x, z - CASA.z) < 9) continue;
      for (let k = 0; k < 3; k++) { const h = rnd(.35, .8), px = x + rnd(-.3, .3), pz = z + rnd(-.3, .3); b.add(fio, cs[(i + k * (i % 2)) % 9], [px, chao(px, pz) + h * .42, pz], [.085, h, .085], [rnd(-.3, .3), rnd(3), rnd(-.3, .3)]); }
    }
  }
  // ilhas pequenas flutuando
  for (const [x, y, z, s] of [[-62, 6, -34, 1.5], [58, 12, -48, 1.9], [70, 0, 18, 1.4], [-66, 14, 26, 1.7], [18, 17, -78, 2.2], [-20, 4, 72, 1.5]]) {
    b.add(G.bola(14, 6), '#338ff2', [x, y, z], [5 * s, 1 * s, 5 * s]).add(G.cone(12), '#ff6f8f', [x, y - 3 * s, z], [4.7 * s, 5.6 * s, 4.7 * s], [Math.PI, 0, 0]);
    b.add(G.cil(.2, .35, 6), '#a35c33', [x, y + 2 * s, z], [s, 3 * s, s]).add(G.bola(10, 7), '#ff9ec4', [x, y + 4 * s, z], 1.8 * s).add(G.bola(10, 7), '#ffe25a', [x + 2.2 * s, y + 1.5 * s, z + 1 * s], .9 * s);
    b.add(vacaGeo, null, [x - 2.4 * s, y + .8 * s, z + 1.5 * s], 1.3 * s, [0, rnd(6), 0]);
  }
  return { fixo: fixo.geo(), soltos: soltos.map(o => ({ g: o.b.geo(), x: o.x, z: o.z, r: o.r })) };
}

function ceuLonge() { // arco-íris, planeta e lua de queijo
  const b = Montar();
  ['#f0382c', '#ff9d1c', '#ffe034', '#38c26a', '#2f96ea', '#ff7ab0'].forEach((c, i) => b.add(G.anel(.024, 48, Math.PI, 4), c, [0, -14, -92], [66 - i * 3, 66 - i * 3, 66]));
  b.add(G.bola(24, 16), v => ['#ff8a5c', '#ffb27a', '#ff6f8f', '#ffc08f'][Math.floor(v.y / 3.2) & 3], [-84, 74, -120], 17).add(G.anel(.07, 48, 6.2832, 3), '#ffe25a', [-84, 74, -120], [26, 26, 8], [1.25, .3, 0]);
  const l = Montar(); l.add(G.bola(22, 14), '#ffe07a', [0, 0, 0], 1); for (const [x, y, s] of [[-.55, .55, .14], [.62, .42, .11], [.55, -.5, .15], [-.6, -.42, .1]]) l.add(G.bola(8, 5), '#e6ac2e', [x, y, .62], s); rosto(l, 0, .97, 1.4);
  b.add(l.geo(), null, [86, 66, -112], 14, [.3, -.6, .15]);
  return b.geo();
}
const nuvem = () => Montar().add(G.bola(10, 7), '#ffffff', [0, 0, 0], [3, 1.8, 2.2]).add(G.bola(9, 6), '#ffffff', [2.4, -.2, .3], [2, 1.3, 1.6]).add(G.bola(9, 6), '#fff0f4', [-2.5, -.3, 0], [2.1, 1.3, 1.7]).add(G.bola(9, 6), '#ffffff', [.8, 1, -.2], [1.8, 1.4, 1.5]).geo();
const caldeirao = () => {
  const b = Montar();
  b.add(new THREE.SphereGeometry(1, 20, 10, 0, 6.2832, .75, 2.4), '#5a3a5e', [0, 1, 0], [1.6, 1.15, 1.6]).add(G.anel(.13, 24), '#7d5583', [0, 1.8, 0], [1.2, 1.2, 1.2], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; b.add(G.bola(7, 5), '#3f2742', [Math.sin(a) * 1, .12, Math.cos(a) * 1], [.25, .3, .25]); }
  for (const l of [-1, 1]) b.add(G.anel(.2, 12), '#ffc928', [l * 1.62, 1.25, 0], .32, [0, Math.PI / 2, 0]);
  b.add(G.cil(1.12, 1.12, 20), '#7dea4f', [0, 1.72, 0], [1, .1, 1]);
  for (const [x, z, s] of [[.4, .2, .2], [-.35, .4, .26], [-.1, -.4, .18], [.6, -.35, .15]]) b.add(G.bola(8, 5), '#b6ff86', [x, 1.77, z], s);
  return b.geo();
};
const chama = () => Montar().add(G.bola(10, 7), '#ff5a1f', [0, -.2, 0], [.55, .55, .4]).add(G.cone(10), '#ff5a1f', [0, .55, 0], [.48, 1.2, .35]).add(G.bola(9, 6), '#ffc928', [0, -.28, .22], [.34, .38, .26]).add(G.cone(9), '#ffc928', [0, .2, .22], [.29, .7, .2]).geo();
const risada = () => { const b = Montar(); b.add(G.bola(16, 11), '#ffd21f', [0, 0, 0], .72); for (const l of [-1, 1]) b.add(G.anel(.2, 8, Math.PI), '#23101a', [l * .27, .14, .64], [.14, .16, .14]); b.add(G.bola(12, 7), '#7a0f1c', [0, -.2, .56], [.34, .24, .16]).add(G.bola(8, 5), '#ff7d8e', [0, -.31, .67], [.18, .1, .08]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(G.cone(5), '#ff7a1c', [Math.sin(a) * .98, Math.cos(a) * .98, 0], [.12, .3, .1], [0, 0, -a]); } return b.geo(); };

// ---------- aventura dos doces ----------
function espada() { // aponta para cima, segurada na mão
  const b = Montar();
  b.add(G.cil(.07, .07, 8), '#4a1022', [0, 0, 0], [1, .4, 1]).add(G.bola(8, 6), '#ffc928', [0, -.24, 0], .11).add(G.caixa(), '#ffc928', [0, .22, 0], [.62, .12, .16]).add(G.bola(8, 6), '#19a9e0', [0, .22, .09], .09);
  ['#e8291f', '#ff9d1c', '#ffe034', '#38c26a', '#2f96ea', '#ff7ab0'].forEach((c, i) => b.add(G.caixa(), c, [0, .42 + i * .27, 0], [.28, .28, .09]));
  b.add(G.cone(4), '#ff7ab0', [0, 2.06, 0], [.2, .34, .07], [0, .785, 0]);
  return b.geo();
}
const rastro = () => { const b = Montar(); ['#e8291f', '#ff9d1c', '#ffe034', '#38c26a', '#2f96ea', '#ff7ab0'].forEach((c, i) => b.add(G.anel(.05, 18, 2.5, 3), c, [0, 0, 0], [1.3 + i * .27, 1.3 + i * .27, 1], [-Math.PI / 2, 0, -2.82])); return b.geo(); };
function facao() { // faca de brinquedo, redonda e colorida
  return Montar().add(G.cil(.12, .12, 8), '#e8291f', [0, 0, 0], [1, .7, 1]).add(G.bola(8, 6), '#ffc928', [0, -.4, 0], .17).add(G.caixa(), '#8fe3ff', [0, 1.1, .1], [.1, 1.6, .55]).add(G.cil(.275, .275, 12), '#8fe3ff', [0, 1.9, .1], [1, .1, 1], [0, 0, Math.PI / 2]).add(G.bola(8, 6), '#ff7ab0', [0, 1.5, .1], .12).add(G.bola(8, 6), '#ffc928', [0, 1.05, .1], .12).geo();
}
function pessoa(pele, cabelo, roupa, calca, longo) {
  const b = Montar();
  for (const l of [-1, 1]) b.add(G.cil(.13, .12, 7), calca, [l * .17, .35, 0], [1, .6, 1]).add(G.bola(7, 5), '#4a1022', [l * .17, .08, .06], [.15, .1, .22]).add(G.cil(.08, .08, 6), roupa, [l * .46, 1.12, .1], [1, .5, 1], [-.5, 0, l * .6]).add(G.bola(7, 5), pele, [l * .6, .95, .22], .12);
  b.add(G.bola(12, 8), roupa, [0, .98, 0], [.38, .48, .3]).add(G.bola(14, 10), pele, [0, 1.82, 0], [.48, .5, .46]);
  b.add(new THREE.SphereGeometry(1, 14, 6, 0, 6.2832, 0, 1.35), cabelo, [0, 1.9, -.05], [.53, .5, .52], [-.25, 0, 0]);
  if (longo) for (const l of [-1, 1]) b.add(G.bola(8, 6), cabelo, [l * .5, 1.65, -.12], [.17, .36, .18]);
  rosto(b, 1.8, .43, .9);
  return b.geo();
}
function rostoMau(b, y, z, s) {
  for (const l of [-1, 1]) {
    b.add(G.bola(9, 6), '#fff6a8', [l * .22 * s, y + .08 * s, z - .02 * s], [.16 * s, .17 * s, .09 * s]).add(G.bola(6, 5), '#23101a', [l * .18 * s, y + .06 * s, z + .05 * s], [.07 * s, .09 * s, .05 * s]);
    b.add(G.caixa(), '#23101a', [l * .23 * s, y + .27 * s, z + .05 * s], [.34 * s, .08 * s, .1 * s], [0, 0, l * .5]);
  }
  b.add(G.anel(.2, 10, Math.PI), '#23101a', [0, y - .33 * s, z], [.17 * s, .14 * s, .14 * s]);
}
// tipo: 0 bala · 1 jujuba · 2 pirulito · 3 rei dos doces
function doce(tipo, mau) {
  const b = Montar(), f = mau ? rostoMau : rosto;
  if (tipo === 0) {
    const [c, d] = mau ? ['#5d3a6e', '#8a5a94'] : ['#ff5d9a', '#fff6dc'];
    b.add(G.bola(16, 11), v => Math.floor(v.x * 5 + 20) & 1 ? c : d, [0, .95, 0], [.72, .66, .62]);
    for (const l of [-1, 1]) b.add(G.cone(8), d, [l * .95, .95, 0], [.46, .62, .26], [0, 0, l * 1.571]).add(G.bola(6, 4), c, [l * 1.22, .95, 0], [.1, .42, .24]);
    f(b, .98, .6, 1.1);
  } else if (tipo === 1 || tipo === 3) {
    const c = mau ? ['#3f6b52', '#6b9a78'] : tipo === 3 ? ['#ff9d1c', '#ffd34d'] : ['#2fc98a', '#a8f5cf'];
    b.add(G.bola(16, 10), c[0], [0, .85, 0], [.72, .85, .68]).add(G.cil(.72, .8, 16), c[0], [0, .5, 0], [1, .7, .95]);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .3 + i * .045, q = y < .85 ? .76 : .72 * Math.sqrt(Math.max(0, 1 - ((y - .85) / .85) ** 2)); if (Math.cos(a) < .55) b.add(G.caixa(), c[1], [Math.sin(a) * q, y, Math.cos(a) * q * .95], .09, [a, i, 0]); }
    f(b, .95, .67, 1.15);
    if (tipo === 3) { b.add(G.cil(.5, .42, 12), '#ffc21a', [0, 1.72, 0], [1, .26, 1]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add(G.cone(5), '#ffc21a', [Math.sin(a) * .42, 1.98, Math.cos(a) * .42], [.14, .36, .14]).add(G.bola(6, 4), CORES[i % 5], [Math.sin(a) * .42, 2.18, Math.cos(a) * .42], .08); } }
  } else {
    const c = mau ? ['#7a3b2e', '#b0705a'] : ['#19a9e0', '#ffe25a'];
    b.add(G.cil(.09, .09, 7), '#ffffff', [0, .35, 0], [1, .8, 1]);
    for (let k = 0; k < 3; k++) b.add(G.cil(1, 1, 20), c[k & 1], [0, 1.35, 0], [.78 - k * .13, .4 + k * .03, .78 - k * .13], [Math.PI / 2, 0, 0]);
    f(b, 1.36, .28, 1.2);
  }
  for (const l of [-1, 1]) if (tipo !== 2) b.add(G.bola(7, 5), '#4a1022', [l * .32, .1, .12], [.2, .13, .28]);
  return b.geo();
}
const semente3d = () => Montar().add(G.bola(7, 6), '#ffffff', [0, 0, 0], [.17, .26, .12]).add(G.bola(5, 4), '#fff6dc', [0, .12, .08], [.06, .08, .06]).geo();
const flor3d = () => { const b = Montar(); b.add(G.cil(.09, .13, 6), '#7fe0a0', [0, 1.2, 0], [1, 2.4, 1]).add(G.bola(7, 4), '#7fe0a0', [.35, .7, 0], [.4, .07, .18], [0, 0, .5]).add(G.bola(7, 4), '#7fe0a0', [-.35, 1.1, 0], [.4, .07, .18], [0, 0, -.5]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add(G.bola(8, 5), '#ffffff', [Math.sin(a) * .55, 2.5 + Math.cos(a) * .55, 0], [.26, .44, .1], [0, 0, -a]); } b.add(G.bola(10, 7), '#fff08a', [0, 2.5, .06], [.36, .36, .16]); return b.geo(); };
// separa um modelo em duas metades, para o corte de desenho animado
function metade(g, lado) {
  const id = [], p = g.attributes.position, ix = g.index;
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if ((p.getX(a) + p.getX(b) + p.getX(c)) * lado > 0) id.push(a, b, c); }
  const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) h.setAttribute(k, g.attributes[k]); h.setIndex(id); return h;
}

// ---------- chão pintado: uma textura só, desenhada na hora ----------
function chaoGeo() {
  const N = fraco ? 64 : 96, A = fraco ? 22 : 34, p = [], uv = [], c = [], id = [];
  for (let i = 0; i <= A; i++) for (let j = 0; j <= N; j++) { const r = R * (i / A) ** .9, a = j / N * 6.28318, x = Math.sin(a) * r, z = Math.cos(a) * r; p.push(x, chao(x, z), z); uv.push(x / (2 * R) + .5, .5 - z / (2 * R)); c.push(1, 1, 1); }
  for (let i = 0; i < A; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, q = a + N + 1; id.push(a, q, a + 1, q, q + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  for (const [n, v, k] of [['position', p, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), k));
  g.setIndex(id); g.computeVertexNormals(); return g;
}
function pintaChao(cv, W) {
  const S = cv.width = cv.height = fraco ? 1024 : 2048, c = cv.getContext('2d'), k = S / (2 * R), X = x => (x + R) * k; semente = 99;
  const macha = (x, z, r, cor, al) => { c.globalAlpha = al; c.fillStyle = cor; c.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.283, q = r * (1 + .18 * Math.sin(a * 3 + x) + .12 * Math.sin(a * 5 + z)); c.lineTo(X(x + Math.sin(a) * q), X(z + Math.cos(a) * q)); } c.fill(); };
  const longeCentro = () => { const a = rnd(6.283), d = Math.sqrt(rnd()) * R; return [Math.sin(a) * d, Math.cos(a) * d]; };
  c.fillStyle = W.base; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) { const [x, z] = longeCentro(); macha(x, z, rnd(2, 7), W.tons[i % W.tons.length], .28); }
  for (let i = 0; i < 46; i++) { const [x, z] = longeCentro(), r = rnd(1.6, 4.2), co = W.vivas[i % W.vivas.length]; macha(x, z, r * 1.3, co, .3); macha(x, z, r, co, .85); macha(x - r * .2, z - r * .2, r * .55, '#ffffff', .16); }
  c.lineCap = 'round'; // redemoinhos
  for (let i = 0; i < 26; i++) { const [x, z] = longeCentro(), r = rnd(1.2, 3), s = i % 2 ? 1 : -1; c.globalAlpha = .4; c.strokeStyle = i % 3 ? '#ffffff' : W.vivas[i % W.vivas.length]; c.lineWidth = k * .22; c.beginPath(); for (let t = 0; t < 30; t++) { const a = t * .36 * s + i, q = r * t / 30; c.lineTo(X(x + Math.sin(a) * q), X(z + Math.cos(a) * q)); } c.stroke(); }
  for (let i = 0; i < 700; i++) { const [x, z] = longeCentro(); c.globalAlpha = .75; c.strokeStyle = i % 5 ? W.tons[i % W.tons.length] : W.vivas[i % W.vivas.length]; c.lineWidth = k * .07; for (const l of [-1, 0, 1]) { c.beginPath(); c.moveTo(X(x), X(z)); c.quadraticCurveTo(X(x + l * .1), X(z - .3), X(x + l * .3), X(z - .5)); c.stroke(); } }
  for (let i = 0; i < 230; i++) { const [x, z] = longeCentro(), q = rnd(.13, .24), co = W.vivas[(i * 3) % W.vivas.length]; c.globalAlpha = 1; c.fillStyle = i % 2 ? co : '#ffffff'; for (let f = 0; f < 5; f++) { c.beginPath(); c.arc(X(x + Math.sin(f * 1.257) * q), X(z + Math.cos(f * 1.257) * q), q * .62 * k, 0, 7); c.fill(); } c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(X(x), X(z), q * .5 * k, 0, 7); c.fill(); }
  // caminho de biscoitos: da porta até embaixo, com um ramo para a baleia
  const trilha = []; for (let z = CASA.z + 4; z < 33; z += .8) trilha.push([Math.sin(z * .25) * -1.3, z]); const ramo = []; for (let t = 0; t <= 1; t += .05) ramo.push([t * (BAL.x - 4), 12 + (BAL.z - 12) * t + Math.sin(t * 3.14) * -2]); const coz = []; for (let t = 0; t <= 1; t += .08) coz.push([1 + t * (COZ.x - 6), 0 - t * 4]);
  for (const [cor, l] of [[W.borda, 4.9], [W.trilha, 4.1]]) for (const [t, e] of [[trilha, 1], [ramo, .72], [coz, .72]]) { c.globalAlpha = 1; c.strokeStyle = cor; c.lineWidth = k * l * e; c.lineJoin = 'round'; c.beginPath(); t.forEach(([x, z]) => c.lineTo(X(x), X(z))); c.stroke(); }
  for (const [t, l] of [[trilha, 1.5], [ramo, 1], [coz, 1]]) t.forEach(([x, z], i) => { for (const q of [-1, 0, 1]) { const px = x + q * l + rnd(-.18, .18), pz = z + (i % 2) * .2 + rnd(-.1, .1), r = rnd(.3, .43); if ((i + q) % 2) continue; c.globalAlpha = 1; c.fillStyle = W.borda; c.beginPath(); c.ellipse(X(px), X(pz + .06), r * 1.15 * k, r * k, 0, 0, 7); c.fill(); c.fillStyle = W.pedra[Math.abs(i + q) % W.pedra.length]; c.beginPath(); c.ellipse(X(px), X(pz), r * 1.1 * k, r * .92 * k, 0, 0, 7); c.fill(); } });
  // piso xadrez da cozinha e palco estrelado da baleia
  c.save(); c.beginPath(); c.arc(X(COZ.x), X(COZ.z - .6), 6.1 * k, 0, 7); c.fillStyle = '#d94a3a'; c.fill(); c.beginPath(); c.arc(X(COZ.x), X(COZ.z - .6), 5.8 * k, 0, 7); c.clip(); for (let x = -5; x < 5; x++) for (let z = -5; z < 5; z++) { c.fillStyle = (x + z) & 1 ? '#fff6dc' : '#ff8f73'; c.fillRect(X(COZ.x + x * 1.3), X(COZ.z + z * 1.3), 1.3 * k + 1, 1.3 * k + 1); } c.restore();
  ['#0f7f8c', '#ffd34d', '#19b9c4', '#8ff0e4', '#0f9fae'].forEach((co, i) => { c.fillStyle = co; c.beginPath(); c.arc(X(BAL.x), X(BAL.z), (6.2 - i * .75 - (i > 1 ? .4 : 0)) * k, 0, 7); c.fill(); });
  c.fillStyle = '#fff6dc'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, q = i % 2 ? 1.1 : 2.6; c.lineTo(X(BAL.x + Math.sin(a) * q), X(BAL.z + Math.cos(a) * q)); } c.fill(); c.globalAlpha = 1;
}
// ---------- os cinco mundos ----------
const MUNDOS = [
  { nome: 'Ilha Azul', ceu: ['#1499d1', '#6be0d9', '#ffe89e', '#ffb89e'], luz: ['#ffffff', '#ffc9a0', '#fff3d0'], f: [2.1, 1.9], nev: '#ffe9b0', perto: 60, longe: 210, g: 27, est: 0, mar: 0, tom: 1, base: '#2f8cf0', tons: ['#1f74e0', '#4fa8ff', '#2a7fe6', '#6fc0ff', '#1b66cc'], vivas: ['#ff8ac0', '#ffd34d', '#3fd9c4', '#ff9a5a', '#ff6b7d', '#b8f0ff'], trilha: '#ffe39a', borda: '#d99a45', pedra: ['#f3b45a', '#e5a24c', '#ffc97a'] },
  { nome: 'Lua de Queijo', ceu: ['#061430', '#123a5e', '#ffb84d', '#e07a2a'], luz: ['#fff0c4', '#e09a3a', '#fff6d8'], f: [2.0, 1.7], nev: '#c98a3e', perto: 55, longe: 200, g: 9, est: 1, mar: 0, tom: .75, base: '#ffce45', tons: ['#ffdc6e', '#f2b52c', '#ffe58f', '#eeaa22'], vivas: ['#e39a17', '#d98a12', '#fff2b0', '#ff9d1c', '#8fe3ff'], trilha: '#fff6d8', borda: '#c98a1c', pedra: ['#8fe3ff', '#c4f2ff', '#ffffff'] },
  { nome: 'Fundo do Mar', ceu: ['#7ff0ee', '#25b4cf', '#0f86ab', '#0a5f86'], luz: ['#c9fbff', '#2f9fc0', '#e6ffff'], f: [2.0, 1.5], nev: '#1590b4', perto: 22, longe: 95, g: 10, est: 0, mar: 1, tom: .67, base: '#ffdf9e', tons: ['#ffe9b8', '#f5cd80', '#fff0cc', '#efc06c'], vivas: ['#ff6b7d', '#ff9a5a', '#19b9c4', '#ff8ac0', '#7be0a0'], trilha: '#fff8e4', borda: '#d9a050', pedra: ['#ff9fb0', '#8ff0e4', '#ffc97a'] },
  { nome: 'Reino do Sorvete', ceu: ['#ff9ec0', '#ffd0dc', '#fff4e4', '#c8f5e8'], luz: ['#ffffff', '#ffd9e6', '#fffaf0'], f: [2.25, 1.5], nev: '#ffe9ee', perto: 45, longe: 180, g: 24, est: 0, mar: 0, tom: 1.125, base: '#fff4f0', tons: ['#ffe3ec', '#ffffff', '#e6fbf4', '#fff0d6'], vivas: ['#ff9ec4', '#8ff0d8', '#ffe08a', '#c98a5a', '#ff7d9c'], trilha: '#e8a95c', borda: '#b8733a', pedra: ['#fff6dc', '#ffb3cc', '#a8f0dc'] },
  { nome: 'Floresta das Luzes', ceu: ['#03152e', '#083a50', '#127a78', '#0a4a55'], luz: ['#c4e2ff', '#5a9ab0', '#e0f4ff'], f: [1.6, 1.15], nev: '#0b4657', perto: 40, longe: 160, g: 22, est: 1, mar: 0, tom: .84, base: '#0f5f86', tons: ['#0b4c74', '#13769c', '#0e5a8c', '#1a8aa0'], vivas: ['#6bffd0', '#ff7ac0', '#ffe25a', '#5ac8ff', '#ff9a5a'], trilha: '#7ff0d8', borda: '#0a4060', pedra: ['#ffe25a', '#c8fff0', '#ff9fd0'] }
];

// ---------- baleia voadora ----------
function tubo(A, Vn, f) { // corpo arredondado ao longo de z; f(t) = [y, z, raioX, raioY]
  const g = new THREE.BufferGeometry(), p = [], id = [];
  for (let i = 0; i <= A; i++) { const [y, z, rx, ry] = f(i / A); for (let j = 0; j <= Vn; j++) { const a = j / Vn * 6.28318; p.push(Math.sin(a) * rx, y + Math.cos(a) * ry, z); } }
  for (let i = 0; i < A; i++) for (let j = 0; j < Vn; j++) { const a = i * (Vn + 1) + j, b = a + Vn + 1; id.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
function baleia() {
  const b = Montar(), azul = '#1fb0cf';
  b.add(tubo(18, 20, t => { const r = 2.15 * Math.sqrt(Math.max(0, 1 - ((t - .34) / (t < .34 ? .34 : .74)) ** 2)) ** (t < .34 ? .9 : 1.25); return [Math.max(0, t - .5) ** 2 * 3.2, 4 - t * 9, r * 1.08, r * .92]; }), v => v.y < -.42 ? (Math.floor(v.x * 2.6 + 40) & 1 ? '#fff6dc' : '#ffe2b0') : v.y > 1.25 && v.z < 1.5 ? '#1899ba' : azul);
  for (const l of [-1, 1]) {
    b.add(G.bola(12, 8), '#ffffff', [l * 1.62, .28, 2.45], [.3, .44, .42], [0, l * .5, 0]).add(G.bola(9, 7), '#17212e', [l * 1.82, .3, 2.62], [.17, .3, .27], [0, l * .5, 0]).add(G.bola(6, 5), '#ffffff', [l * 1.95, .44, 2.74], .1);
    b.add(G.bola(8, 5), '#ff8ea0', [l * 1.86, -.28, 2.2], [.13, .2, .32]);
  }
  b.add(G.anel(.05, 16, 2.5, 5), '#0e6f8c', [0, .35, 2.6], [1.55, 1.25, 1.9], [.35, 0, 3.46]);
  for (let i = 0; i < 16; i++) { const a = -1.15 + (i % 5) * .57, z = 1.6 - (i * .37) % 4.4, r = 1.98 - Math.max(0, -z) * .2; b.add(G.bola(6, 4), i % 3 ? '#8ff0e4' : '#ffe25a', [Math.sin(a) * r * 1.07, Math.cos(a) * r * .92, z], [.17, .1, .17], [0, 0, -a]); }
  // sela com tenda listrada
  b.add(G.cil(1.05, 1.2, 14), '#e8291f', [0, 2, .1], [1, .35, 1.15]).add(G.anel(.14, 18), '#ffd34d', [0, 2.2, .1], [1.05, 1.2, 1], [Math.PI / 2, 0, 0]);
  for (const [x, z] of [[-.95, 1], [.95, 1], [-.95, -.85], [.95, -.85]]) b.add(G.cil(.06, .06, 6), '#ffffff', [x, 3.6, z], [1, 3, 1]);
  b.add(G.cone(12), (v) => Math.floor((Math.atan2(v.x, v.z - .1) / 6.283 + 1) * 12) & 1 ? '#fff6dc' : '#e8291f', [0, 5.6, .1], [1.75, 1.1, 1.75]).add(G.bola(7, 5), '#ffd34d', [0, 6.2, .1], .2);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.add(G.bola(6, 4), CORES[i % 5], [Math.sin(a) * 1.65, 5.02, .1 + Math.cos(a) * 1.65], .19); }
  const cauda = Montar().add(G.bola(10, 6), azul, [-.95, 0, -.75], [1.15, .16, .55], [0, .6, 0]).add(G.bola(10, 6), azul, [.95, 0, -.75], [1.15, .16, .55], [0, -.6, 0]).add(G.bola(8, 6), azul, [0, 0, 0], [.42, .3, .7]).geo();
  const nad = l => Montar().add(G.bola(10, 6), azul, [l * 1, 0, -.2], [1.15, .13, .55], [0, l * .35, 0]).add(G.bola(8, 5), '#8ff0e4', [l * 1.2, -.05, -.25], [.8, .11, .35], [0, l * .35, 0]).geo();
  return { corpo: b.geo(), cauda, ne: nad(-1), nd: nad(1) };
}
// ---------- surpresas ----------
const presente = () => { const b = Montar(); b.add(G.caixa(), '#ff5d7e', [0, .6, 0], [1.2, 1.1, 1.2]).add(G.caixa(), '#ffd34d', [0, .6, 0], [.3, 1.13, 1.23]).add(G.caixa(), '#ffd34d', [0, .6, 0], [1.23, 1.13, .3]).add(G.caixa(), '#ff7d9c', [0, 1.2, 0], [1.36, .26, 1.36]); for (const l of [-1, 1]) b.add(G.anel(.28, 10), '#ffd34d', [l * .27, 1.5, 0], [.27, .2, .3], [0, 0, l * .5]); return b.geo(); };
const balao = () => Montar().add(G.bola(12, 9), '#19a9e0', [0, 4.1, 0], [.95, 1.15, .95]).add(G.bola(6, 4), '#a8e8ff', [-.35, 4.6, .65], [.18, .28, .1]).add(G.cone(6), '#19a9e0', [0, 2.9, 0], [.16, .22, .16]).add(G.cil(.02, .02, 4), '#ffffff', [0, 2.15, 0], [1, 1.4, 1]).geo();
const pato = () => { const b = Montar(); b.add(G.bola(10, 7), '#ffd21f', [0, .42, 0], [.42, .38, .55]).add(G.bola(9, 7), '#ffd21f', [0, .98, .28], .33).add(G.bola(7, 4), '#ff7a1c', [0, .92, .62], [.17, .07, .2]).add(G.cone(6), '#ffd21f', [0, .62, -.55], [.2, .4, .14], [-.9, 0, 0]); for (const l of [-1, 1]) b.add(G.bola(5, 4), '#17212e', [l * .17, 1.07, .54], [.06, .08, .05]).add(G.bola(7, 4), '#ffb81c', [l * .4, .48, -.05], [.1, .2, .32]); return b.geo(); };
function unicornio() { // vaca-unicórnio: crina arco-íris, chifre dourado e asas
  const b = vaca(true); const c = ['#ff5d7e', '#ff9d1c', '#ffe034', '#38c26a', '#2f96ea', '#ff7ab0'];
  b.add(G.cone(8), v => Math.floor(v.y * 9) & 1 ? '#ffe9a0' : '#ffc21a', [0, 2, 1.06], [.12, .75, .12], [.3, 0, 0]);
  for (let i = 0; i < 6; i++) b.add(G.bola(7, 5), c[i], [0, 1.82 - i * .1, .78 - i * .2], [.17, .26, .2]).add(G.bola(6, 4), c[i], [0, 1.05 - i * .13, -.95 - i * .08], [.15, .2, .15]);
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) b.add(G.bola(8, 5), i % 2 ? '#c4f2ff' : '#ffffff', [l * (.75 + i * .22), 1.35 + i * .16, -.05 - i * .12], [.5 - i * .06, .08, .24], [0, l * .3, l * (.5 + i * .12)]);
  return b.geo(true);
}
const CHAPEUS = [
  ['uma coroa', b => { b.add(G.cil(.5, .44, 12), '#ffc21a', [0, .1, 0], [1, .26, 1]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.add(G.cone(5), '#ffc21a', [Math.sin(a) * .42, .36, Math.cos(a) * .42], [.14, .4, .14]).add(G.bola(6, 4), CORES[i % 5], [Math.sin(a) * .42, .58, Math.cos(a) * .42], .08); } }],
  ['orelhas de coelho', b => { b.add(G.anel(.12, 14, Math.PI), '#ffffff', [0, -.35, 0], [.6, .5, .5]); for (const l of [-1, 1]) b.add(G.bola(9, 7), '#ffffff', [l * .26, .65, 0], [.17, .62, .12], [0, 0, l * -.18]).add(G.bola(8, 6), '#ff9fb8', [l * .26, .65, .07], [.09, .46, .09], [0, 0, l * -.18]); }],
  ['um chapéu de festa', b => { b.add(G.cone(14), v => ['#19a9e0', '#ffe25a', '#ff5d7e'][Math.floor(v.y * 5 + 9) % 3], [0, .5, 0], [.46, 1.15, .46]); for (let i = 0; i < 6; i++) b.add(G.bola(6, 4), CORES[i % 5], [Math.sin(i * 1.047) * .44, 0, Math.cos(i * 1.047) * .44], .12); b.add(G.bola(8, 6), '#ffffff', [0, 1.1, 0], .17); }],
  ['uma cartola', b => { b.add(G.cil(.82, .82, 16), '#1c4fa0', [0, 0, 0], [1, .09, 1]).add(G.cil(.52, .46, 14), '#1c4fa0', [0, .5, 0], [1, .95, 1]).add(G.cil(.49, .48, 14), '#ff5d7e', [0, .16, 0], [1, .2, 1]).add(G.bola(7, 5), '#ffe25a', [.32, .2, .38], .13); }],
  ['uma flor gigante', b => { b.add(G.cil(.05, .05, 5), '#25a04f', [0, .2, 0], [1, .7, 1]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add(G.bola(8, 5), i % 2 ? '#ff8ac0' : '#ffb3d2', [Math.sin(a) * .42, .75 + Math.cos(a) * .42, 0], [.2, .33, .09], [0, 0, -a]); } b.add(G.bola(9, 6), '#ffd34d', [0, .75, .05], [.27, .27, .13]); }]
];
function baloesNoCeu() {
  const b = Montar();
  for (const [a, d, y, s, c1, c2] of [[.4, 66, 24, 1.5, '#ff5d7e', '#fff6dc'], [2.5, 74, 32, 1.8, '#ffd34d', '#19a9e0'], [4.4, 62, 18, 1.3, '#25a04f', '#ffe9a8']]) {
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    b.add(G.bola(18, 11), v => Math.floor((Math.atan2(v.x - x, v.z - z) / 6.283 + 1) * 9) & 1 ? c1 : c2, [x, y, z], [4 * s, 4.7 * s, 4 * s]).add(G.cil(1.5, .7, 10), c1, [x, y - 4.7 * s, z], [s, 1.2 * s, s]).add(G.caixa(), '#c67a28', [x, y - 7.2 * s, z], [1.5 * s, 1.2 * s, 1.5 * s]);
    for (const [p, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.add(G.cil(.05, .05, 4), '#ffffff', [x + p * .65 * s, y - 6 * s, z + q * .65 * s], [s, 1.8 * s, s]);
  }
  return b.geo();
}
const borboleta = () => { const g = new THREE.BufferGeometry(), p = [], id = []; for (const l of [-1, 1]) { const o = p.length / 3; p.push(0, 0, .22, l * .5, 0, .42, l * .55, 0, 0, 0, 0, -.05, l * .4, 0, -.38, 0, 0, -.25); id.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4, o + 3, o + 4, o + 5); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.map((_, i) => i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.length).fill(1), 3)); g.setIndex(id); return g; };
