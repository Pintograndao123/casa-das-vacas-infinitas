{
const $ = i => document.getElementById(i), T3 = THREE, { sin, cos, abs, hypot, min, max, random, floor, atan2, PI } = Math;
const celular = matchMedia('(pointer:coarse)').matches, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const volta = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const al = (a, b) => a + random() * (b - a);

let ren;
try { ren = new T3.WebGLRenderer({ canvas: $('c'), antialias: !fraco, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('err').hidden = false; throw e; }

// ---------- cena ----------
const uT = { value: 0 }, uNoite = { value: 0 }, uArco = { value: 0 };
const cena = new T3.Scene(), cam = new T3.PerspectiveCamera(55, 1, .3, 420);
// Luz calculada só nos vértices: quase o mesmo visual, por bem menos trabalho do chip gráfico.
const uCeu = { value: new T3.Color() }, uSolo = { value: new T3.Color() }, uSol = { value: new T3.Color() };
const cru = c => new T3.Color().setStyle(c, ''); // cor direta, para o céu
const uMar = { value: 0 }, uEst = { value: 0 }, uC = [0, 1, 2, 3].map(() => ({ value: new T3.Color() }));
const AMB = MUNDOS.map(w => ({ ...w, c: w.ceu.map(cru), a: new T3.Color(w.luz[0]).multiplyScalar(w.f[0] / PI), b: new T3.Color(w.luz[1]).multiplyScalar(w.f[0] / PI), s: new T3.Color(w.luz[2]).multiplyScalar(w.f[1] / PI), n: new T3.Color(w.nev) }));
function clareia(w, k) { // aproxima o ambiente do mundo pedido
  uC.forEach((u, i) => u.value.lerp(w.c[i], k)); uCeu.value.lerp(w.a, k); uSolo.value.lerp(w.b, k); uSol.value.lerp(w.s, k); uMar.value += (w.mar - uMar.value) * k; uEst.value += (w.est - uEst.value) * k;
  const f = cena.fog; f.color.lerp(w.n, k); f.near += (w.perto - f.near) * k; f.far += (w.longe - f.far) * k;
}
function matLuz({ brilho = '#000000', vaca: ehVaca = false, asa = false, solo = false, ...op } = {}) {
  const m = new T3.MeshBasicMaterial({ vertexColors: true, ...op }), e = { value: new T3.Color(brilho) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCeu, uSolo, uSol, uBr: e, uT, uArco });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uCeu,uSolo,uSol,uBr;' + (ehVaca ? 'attribute float aPerna;attribute float aAnim;uniform float uT;uniform float uArco;' : asa ? 'uniform float uT;' : ''))
      .replace('#include <color_vertex>', '#include <color_vertex>\n' + (ehVaca ? 'vColor.rgb=mix(vColor.rgb,vColor.rgb*(.55+.5*cos(aAnim*.15+position.z*2.+uT*4.+vec3(0.,2.1,4.2))),uArco);' : '') +
        `vec3 nl=normal;
        #ifdef USE_INSTANCING
        nl=mat3(instanceMatrix)*nl;
        #endif
        nl=normalize(mat3(modelMatrix)*nl);
        vec4 pw=vec4(position,1.);
        #ifdef USE_INSTANCING
        pw=instanceMatrix*pw;
        #endif
        pw=modelMatrix*pw;
        float borda=1.-abs(dot(nl,normalize(cameraPosition-pw.xyz)));
        vColor.rgb=vColor.rgb*(mix(uSolo,uCeu,.5+.5*nl.y)+uSol*max(0.,dot(nl,vec3(.371,.743,.557))))+uBr` + (solo ? ';vP=pw.xz;' : '+(vColor.rgb*.5+.12)*uCeu*borda*borda*borda*.55;'));
    if (asa) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(uT*13.+instanceMatrix[3].y*9.)*.9;');
    if (solo) { // luz do sol dançando no fundo do mar
      s.uniforms.uMar = uMar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;uniform float uMar,uT;').replace('#include <color_fragment>', '#include <color_fragment>\nif(uMar>.01){vec2 q=vP*.8+vec2(sin(vP.y*.7+uT),cos(vP.x*.6+uT*.8));float w=1.-abs(sin(q.x+uT*.5)*.5+sin(q.y*1.3-uT*.4)*.5);diffuseColor.rgb+=uMar*w*w*w*w*vec3(.3,.42,.4);}');
    }
    if (ehVaca) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=aPerna*sin(aAnim);');
  };
  m.customProgramCacheKey = () => ehVaca ? 'vaca' : asa ? 'asa' : solo ? 'solo' : 'luz';
  return m;
}
cena.fog = new T3.Fog('#ffe9b0', 60, 210);
clareia(AMB[0], 1);
const mat = matLuz();
const matOuro = matLuz({ brilho: '#5a3300' });
const matDuplo = matLuz({ side: T3.DoubleSide });
const poe = (g, m = mat) => { const o = new T3.Mesh(g, m); o.frustumCulled = false; cena.add(o); return o; };

const ceu = poe(new T3.SphereGeometry(300, 24, 16), new T3.ShaderMaterial({
  side: T3.BackSide, depthWrite: false, fog: false, uniforms: { n: uEst, a: uC[0], b: uC[1], c: uC[2], e: uC[3], m: uMar, t: uT },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;gl_Position.z*=.99999;}',
  fragmentShader: `varying vec3 d;uniform float n,m,t;uniform vec3 a,b,c,e;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
  void main(){vec3 v=normalize(d);float y=v.y;
    vec3 k=mix(c,b,smoothstep(-.02,.28,y));k=mix(k,a,smoothstep(.25,.85,y));k=mix(e,k,smoothstep(-.4,.0,y));
    float g=max(0.,dot(v,normalize(vec3(.35,.42,-.84))));k+=(1.-n)*(vec3(.3,.24,.1)*pow(g,14.)+vec3(.12)*smoothstep(.9962,.9975,g)*(1.-m));
    if(n>.02){vec3 q=v*70.;float s=h(floor(q));k+=n*step(.985,s)*smoothstep(.45,.0,length(fract(q)-.5))*(.65+.35*sin(t*3.+s*900.))*vec3(1.,.95,.75);
      float w=sin(v.x*5.+sin(v.z*4.+t*.25)*1.3+t*.2);k+=n*vec3(.05,.34,.26)*pow(.5+.5*w,3.)*smoothstep(.08,.3,y)*smoothstep(.85,.35,y);}
    if(m>.02)k+=m*vec3(.1,.13,.12)*pow(.5+.5*sin(atan(v.x,v.z)*17.+t*.4),4.)*smoothstep(.0,.6,y);
    gl_FragColor=vec4(k,1.);}`
}));
ceu.renderOrder = 5; // por último: só pinta onde não há nada na frente

const geoVaca = vaca();
const MUNDO = mundo(geoVaca); poe(MUNDO.fixo);
const telaChao = document.createElement('canvas'); pintaChao(telaChao, MUNDOS[0]);
const texChao = new T3.CanvasTexture(telaChao); texChao.colorSpace = T3.SRGBColorSpace; texChao.anisotropy = fraco ? 1 : 4;
const solo = poe(chaoGeo(), matLuz({ solo: true, map: texChao }));
const baloes = poe(baloesNoCeu());
const soltos = MUNDO.soltos.map(o => { const m = poe(o.g); o.g.computeBoundingSphere(); o.g.boundingSphere.radius += 5; m.frustumCulled = true; return { m, x: o.x, z: o.z, r: o.r }; });
// está entre a câmera e o herói?
const tampa = (x, z, r) => { if (modo !== 'jogo') return false; const cx = cam.position.x, cz = cam.position.z, dx = P.x - cx, dz = P.z - cz, l2 = dx * dx + dz * dz || 1, t = ((x - cx) * dx + (z - cz) * dz) / l2; return hypot(cx - x, cz - z) < r + 2 || t > -.15 && t < .93 && hypot(cx + dx * t - x, cz + dz * t - z) < r + .7; };
const longe = poe(ceuLonge(), matLuz({ fog: false })); longe.renderOrder = -1;
const mx = new T3.Matrix4(), qt = new T3.Quaternion(), eu = new T3.Euler(), v3 = new T3.Vector3(), s3 = new T3.Vector3(), cor = new T3.Color();
const inst = (g, m, n) => { const o = new T3.InstancedMesh(g, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(T3.DynamicDrawUsage); cena.add(o); return o; };
const poeI = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0, sy = s) => { mx.compose(v3.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), s3.set(s, sy, s)); m.setMatrixAt(i, mx); };

const nuvens = inst(nuvem(), matLuz({ brilho: '#4a454e' }), fraco ? 20 : 34);
for (let i = 0; i < nuvens.count; i++) { const a = i / nuvens.count * 6.283 + al(0, .2), d = al(54, 120); poeI(nuvens, i, sin(a) * d, i % 4 ? al(-24, -6) : al(16, 36), cos(a) * d, al(1.2, 3.4), 0, al(0, 6)); }

// portal arco-íris da porta
const portal = poe(new T3.CircleGeometry(2.15, 28), new T3.ShaderMaterial({
  uniforms: { t: uT }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 mvPosition=modelViewMatrix*vec4(position,1.);mvPosition.y-=.0013*mvPosition.z*mvPosition.z;gl_Position=projectionMatrix*mvPosition;}',
  fragmentShader: 'varying vec2 u;uniform float t;void main(){float r=length(u),a=atan(u.y,u.x);float k=a+log(r+.05)*3.+t*2.5;vec3 c=.62+.38*cos(k*2.+vec3(0.,2.1,4.2));gl_FragColor=vec4(mix(vec3(1.,1.,.85),c,smoothstep(.0,.5,r)),1.);}'
}));
portal.position.set(CASA.x, 1.95, CASA.z + 4.06);

// ---------- vacas ----------
const MAX = fraco ? 120 : celular ? 150 : 200;
let teto = MAX;
const matV = matLuz({ vaca: true });
// Dois modelos: o detalhado para perto e o leve para longe. Só entra na lista a vaca que aparece na tela.
const REB = [geoVaca, vacaLonge()].map(g => { const m = inst(g, matV, MAX), a = new T3.InstancedBufferAttribute(new Float32Array(MAX), 1); a.setUsage(T3.DynamicDrawUsage); g.setAttribute('aAnim', a); m.setColorAt(0, cor.set('#fff')); m.instanceColor.setUsage(T3.DynamicDrawUsage); return { m, a, c: m.instanceColor, n: 0 }; });
const PERTO = fraco ? 11 : 17;
function visivel(x, y, z, folga) { // 0 fora da tela · senão, a distância
  const e = cam.matrixWorld.elements, dx = x - e[12], dy = y - e[13], dz = z - e[14], f = -(dx * e[8] + dy * e[9] + dz * e[10]), l = abs(dx * e[0] + dy * e[1] + dz * e[2]);
  return f > -folga && l < max(0, f) * Math.tan(cam.fov * PI / 360) * cam.aspect * 1.05 + folga ? max(.01, f) : 0;
}
const CV = ['#ffffff', '#ffffff', '#ffffff', '#ff9ec4', '#ffe066', '#8ff0d8', '#8fcbff', '#ffb27a', '#fff2dc'];
const V = Array.from({ length: MAX }, (_, i) => { const k = new T3.Color(CV[i % 9]); return { k, an: al(0, 6), st: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, alvo: 0, sp: 0, t: 0, s: 0, q: 0, g: 0 }; });
let prox = 0, nasceu = 0, fila = 0, tVaca = 0;
function novaVaca(espalhada) {
  const c = V[prox]; if (c.st === 3) puf(c.x, c.y + 1, c.z, '#fff08a', 4);
  prox = (prox + 1) % teto; nasceu++;
  const v = V[(prox + 26) % teto]; if (v.st === 1 || v.st === 2) { v.st = 3; v.vy = 1; }
  if (espalhada) { let a, d; do { a = al(0, 6.28); d = Math.sqrt(random()) * 38; c.x = sin(a) * d; c.z = cos(a) * d; } while (hypot(c.x - CASA.x, c.z - CASA.z) < 9 || hypot(c.x - COZ.x, c.z - COZ.z) < 8 || abs(c.x) < 3); Object.assign(c, { st: 1, y: chao(c.x, c.z), s: 1, r: al(0, 6), t: al(0, 3), sp: 0 }); }
  else Object.assign(c, { st: 2, x: CASA.x + al(-.8, .8), y: 1.2, z: CASA.z + 4.6, vx: al(-7, 7), vy: al(7, 15), vz: al(6, 15), r: al(-.8, .8), s: .3, g: al(-7, 7), q: 0 });
}
function jogaVaca(c, x, z, f = 1) { const d = hypot(c.x - x, c.z - z) || 1; c.st = 2; c.vx = (c.x - x) / d * 6 * f; c.vz = (c.z - z) / d * 6 * f; c.vy = al(9, 14) * f; c.g = al(-8, 8); }

// ---------- sombras redondas ----------
const NS = MAX + 40, sombra = inst(new T3.CircleGeometry(1, 10).rotateX(-PI / 2), new T3.MeshBasicMaterial({ color: '#0b2a6b', transparent: true, opacity: .26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), NS);
let ns = 0;
const faz = (x, y, z, r) => { if (ns < NS) { const h = chao(x, z), k = max(.25, 1 - (y - h) * .07); poeI(sombra, ns++, x, h + .13, z, r * k); } };

// ---------- partículas ----------
const NP = celular ? 320 : 520, pg = new T3.BufferGeometry(), pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), ps = new Float32Array(NP), PT = Array.from({ length: NP }, () => ({ v: 0 }));
for (const [n, a, k] of [['position', pp, 3], ['color', pc, 3], ['aS', ps, 1]]) pg.setAttribute(n, new T3.BufferAttribute(a, k).setUsage(T3.DynamicDrawUsage));
const uH = { value: 600 }, pontos = new T3.Points(pg, new T3.ShaderMaterial({
  uniforms: { h: uH }, vertexShader: 'attribute float aS;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);m.y-=.0013*m.z*m.z;gl_Position=projectionMatrix*m;gl_PointSize=min(h*.07,aS*h/max(.5,-m.z));}',
  fragmentShader: 'varying vec3 c;void main(){vec2 p=gl_PointCoord*2.-1.;float a=atan(p.y,p.x);if(length(p)>.62+.38*cos(a*5.+1.57))discard;gl_FragColor=vec4(c,1.);}'
}));
pontos.frustumCulled = false; cena.add(pontos);
let ip = 0;
function puf(x, y, z, c, n = 10, f = 4, sobe = 4, t = .8, s = .3, g = 10) {
  if (calmo) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const k = ip = (ip + 1) % NP; cor.setStyle(Array.isArray(c) ? c[floor(random() * c.length)] : c, '');
    pp[k * 3] = x; pp[k * 3 + 1] = y; pp[k * 3 + 2] = z; pc[k * 3] = cor.r; pc[k * 3 + 1] = cor.g; pc[k * 3 + 2] = cor.b;
    const a = random() * 6.28, q = random() * f; PT[k] = { v: t * al(.6, 1.2), t, x: sin(a) * q, y: sobe * al(.3, 1.2), z: cos(a) * q, s: s * al(.7, 1.4), g };
  }
}

// ---------- heróis ----------
const HER = [
  heroi(corpoFeliz(), mat, membros(mat, '#ffd21f', '#ff7a1c', '#e8291f', '#1c6fd0', .42, 1.12, .52)),
  heroi(corpoPimenta(), mat, membros(mat, '#ffffff', '#c91a16', '#25a04f', '#c91a16', .55, 1.3, .56)),
  heroi(corpoPimenta(true), matOuro, membros(matOuro, '#ffffff', '#ffc21a', '#e8291f', '#ffc21a', .55, 1.3, .56))
];
const NOMES = ['Cara Feliz', 'Pimenta', 'Pimenta Dourada'];
const hel = Peca(helice(), mat, 0, 2.72); HER[0].g.add(hel);
const lam = Peca(espada(), mat, .02, -.5, .1); lam.rotation.x = 1.1; HER[2].bd.add(lam);
const arcoE = poe(rastro(), new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T3.DoubleSide, depthWrite: false })); arcoE.visible = false;
const TOM = [0, 1].map(i => { const h = heroi(corpoTomate(i), mat, membros(mat, '#ffffff', '#c9231a', '#4a1022', '#25a04f', .8, 1.05, .5)); h.g.position.set(COZ.x + (i ? 2.9 : -2.9), .1, COZ.z + .5); h.g.rotation.y = i ? -.35 : .35; cena.add(h.g); return h; });
HER.forEach(h => cena.add(h.g));
const pote = poe(caldeirao()); pote.position.set(COZ.x, .1, COZ.z);
function mexe(h, vel, dt, ar) {
  h.fase += vel * dt * 1.5;
  const k = min(1, vel / 5), s = sin(h.fase) * .95 * k;
  h.pe.rotation.x = ar ? .7 : s; h.pd.rotation.x = ar ? -.4 : -s;
  h.be.rotation.x = -s; if (!h.braco) h.bd.rotation.x = s;
  h.be.rotation.z = ar ? -2.3 : -.5; if (!h.braco) h.bd.rotation.z = ar && h !== HER[2] ? 2.3 : .5;
  h.c.position.y = abs(cos(h.fase)) * .1 * k + (vel < .5 ? sin(uT.value * 3 + h.g.position.x) * .025 : 0);
  h.c.rotation.z = sin(h.fase) * .06 * k;
}

// ---------- estado ----------
let salvo = {}; try { salvo = JSON.parse(localStorage.getItem('vacas1') || '{}') || {}; } catch { }
const quente = self.claude?.hot;
if (quente?.data?.bolsa) salvo = quente.data;
const bolsa = Array.isArray(salvo.bolsa) && salvo.bolsa.length === 5 ? salvo.bolsa.map(n => max(0, n | 0)) : [2, 2, 2, 2, 2];
const achadas = new Set((Array.isArray(salvo.achadas) ? salvo.achadas : []).filter(n => COMIDAS[n]));
let sementes = max(0, salvo.sementes | 0), ouro = !!salvo.ouro, nivel = max(0, salvo.nivel | 0);
let lugar = MUNDOS[salvo.mundo] ? salvo.mundo : 0, chapeu = CHAPEUS[salvo.chapeu] ? salvo.chapeu : -1;
nasceu = max(0, salvo.vacas | 0); Som.mudo = !!salvo.mudo;
const estado = () => ({ mundo: lugar, chapeu, bolsa, achadas: [...achadas], sementes, ouro, nivel, vacas: nasceu, mudo: Som.mudo });
const guarda = () => { try { localStorage.setItem('vacas1', JSON.stringify(estado())); } catch { } };
quente?.snapshot?.(estado);
setInterval(guarda, 4000); addEventListener('pagehide', guarda);

let modo = 'titulo', quem = 0, base = 0;
const P = { x: 0, y: chao(0, 12), z: 12, vy: 0, r: PI, chao: true, kx: 0, kz: 0, s: 1, turbo: 0, golpe: 0, inv: 0 };
const S = { x: 2, y: 0, z: 14, vy: 0, r: PI };
const fx = {}, tem = n => fx[n] > 0;
let camA = PI, camI = .34, camD = 10, tremor = 0;

// ---------- coisas para pegar ----------
const geoIng = ING.map(i => { const b = Montar(); i.f(b); return b.geo(); });
const geoCom = COMIDAS.map(c => { const b = Montar(); c.f(b); return b.geo(); });
const NI = 40, itens = Array.from({ length: NI }, (_, i) => ({ k: i % 5, t: i < 26 ? 0 : 1e9, x: 0, y: 0, z: 0, q: 0 })), mi = geoIng.map(g => inst(g, mat, NI));
const lugarItem = (it, x, z, q = 0) => { it.x = x; it.z = z; it.y = chao(x, z) + q; it.q = q; it.t = -1; };
function soltaItem(it) { let a, x, z; for (let k = 0; k < 20; k++) { a = al(0, 6.28); const d = Math.sqrt(random()) * 38; x = sin(a) * d; z = cos(a) * d; if (COL.every(c => hypot(c.x - x, c.z - z) > c.r + 1)) break; } if (it.k === 0 && random() < .7) { x = LAGO.x + al(-4, 4); z = LAGO.z + al(-4, 4); } lugarItem(it, x, z); }
[[1.2, 5, 3], [-1.2, 4, 1], [1, 0, 4], [-1, -3, 2]].forEach(([x, z, k]) => { const it = itens.find(i => i.t === 0 && i.k === k); lugarItem(it, x, z); });

// ---------- sementes e jardim ----------
const NM = 90, sem = inst(semente3d(), mat, NM), SM = Array.from({ length: NM }, (_, i) => { sem.setColorAt(i, cor.set(CORES[i % 5])); return { on: 0 }; });
const NF = 70, jardim = inst(flor3d(), mat, NF), FL = Array.from({ length: NF }, (_, i) => { jardim.setColorAt(i, cor.set(['#ff8ac0', '#ffe066', '#ff6b5a', '#8ff0ff', '#ffb27a', '#ffffff'][i % 6])); return { s: 0, a: 0 }; });
let ism = 0, nf = 0;
const soltaSementes = (x, y, z, n) => { for (let i = 0; i < n; i++) { const a = al(0, 6.28), v = al(2, 6), s = SM[ism = (ism + 1) % NM]; Object.assign(s, { on: 1, x, y, z, vx: sin(a) * v, vz: cos(a) * v, vy: al(6, 11), t: 0 }); } };
function planta(x, z) { const f = FL[nf % NF]; nf++; const a = al(0, 6.28), d = al(6, 13); f.x = x + sin(a) * d; f.z = z + cos(a) * d; const l = hypot(f.x, f.z); if (l > 41) { f.x *= 41 / l; f.z *= 41 / l; } if (abs(f.x) < 3.2) f.x += f.x < 0 ? -4 : 4; const o = { x: f.x, y: 0, z: f.z }; empurra(o, .8); f.x = o.x; f.z = o.z; f.y = chao(f.x, f.z); f.s = 0; f.a = al(.5, 1.05); f.r = al(-.8, .8); puf(f.x, f.y + .5, f.z, CORES, 8); }
for (let i = 0; i < min(40, floor(sementes / 3)); i++) { const a = al(0, 6.28), d = al(12, 38); planta(sin(a) * d, cos(a) * d); }

// ---------- doces ----------
const geoD = [0, 1, 2, 3].map(t => [doce(t, true), doce(t, false)]), D = [];
let onda = 0, tOnda = -1;
function novoDoce(tipo) {
  const a = al(0, 6.28), d = al(11, 17); let x = P.x + sin(a) * d, z = P.z + cos(a) * d; const l = hypot(x, z); if (l > 38) { x *= 38 / l; z *= 38 / l; }
  const m = poe(geoD[tipo][0]); D.push({ m, tipo, mau: true, x, z, y: chao(x, z) + al(14, 24), vy: 0, kx: 0, kz: 0, hp: tipo === 3 ? 8 : 2, s: tipo === 3 ? 2.7 : 1.15, f: al(0, 6), r: 0, b: 1, i: D.length });
}
function novaOnda() {
  nivel++; onda = nivel; const rei = nivel % 3 === 0, amigos = D.filter(d => !d.mau);
  while (amigos.length > 9) { const d = amigos.shift(); puf(d.x, d.y + 1, d.z, CORES, 10); cena.remove(d.m); D.splice(D.indexOf(d), 1); }
  for (let i = 0, n = min(12, 3 + nivel); i < n; i++) novoDoce(i % 3);
  if (rei) novoDoce(3);
  avisa(rei ? 'O Rei dos Doces chegou!' : nivel === 1 ? 'Doces malucos! Use a espada!' : 'Mais doces malucos!', 3.5);
}
function acerta(d, x, z, n = 1) {
  if (!d.mau || d.inv > 0) return;
  const q = hypot(d.x - x, d.z - z) || 1; d.hp -= n; d.inv = .25; d.kx = (d.x - x) / q * (d.tipo === 3 ? 7 : 15); d.kz = (d.z - z) / q * (d.tipo === 3 ? 7 : 15); d.vy = 6; d.b = 1.5;
  puf(d.x, d.y + d.s, d.z, CORES, 14, 6, 6); Som.plop(); tremor = .18;
  if (d.hp <= 0) {
    d.mau = false; d.m.geometry = geoD[d.tipo][1]; d.b = 1.9; if (d.tipo === 3) d.s = 1.9;
    puf(d.x, d.y + 1, d.z, CORES, 34, 7, 9, 1.2, .36); soltaSementes(d.x, d.y + 1, d.z, d.tipo === 3 ? 24 : 6); Som.tcharam();
    if (!D.some(e => e.mau)) {
      tOnda = 16; const rei = nivel % 3 === 0;
      if (rei) { liga('fogos', 14); liga('danca', 14); liga('arcoiris', 14); avisa('Você salvou o Reino dos Doces!', 6); } else avisa('Todos viraram do bem!', 4);
      guarda();
    }
  }
}

// ---------- pessoas e o corte engraçado ----------
const povo = [pessoa('#8a5230', '#2b1712', '#ffc928', '#1c7fd6', 1), pessoa('#ffd0a6', '#c4521a', '#25a04f', '#e8291f'), pessoa('#c98a5a', '#2b1712', '#ff7ab0', '#1cb5a8', 1)].map((g, i) => { const m = poe(g), a = (i - 1) * 1.15 - .2; m.position.set(POVO.x - sin(a + .4) * 2.4, 0, POVO.z - cos(a + .4) * 2.4); m.position.y = chao(m.position.x, m.position.z); m.rotation.y = a + .4; return m; });
const faca = poe(facao()); faca.position.set(POVO.x, 0, POVO.z);
const luz = poe(new T3.CylinderGeometry(1.7, 1.7, 30, 20, 1, true), new T3.MeshBasicMaterial({ color: '#ffe25a', transparent: true, opacity: .3, side: T3.DoubleSide, depthWrite: false, fog: false })); luz.position.set(POVO.x, 15, POVO.z);
const metades = [-1, 1].map(l => { const m = poe(corpoFeliz(), matDuplo); m.visible = false; return m; });
const recheio = [-1, 1].map((l, i) => { const m = Peca(Montar().add(G.bola(14, 8), '#fff08a', [0, 1.35, 0], [.04, .8, .5]).add(G.bola(8, 6), '#ffc21a', [0, 1.6, 0], [.07, .2, .2]).add(G.bola(8, 6), '#ffc21a', [0, 1.1, .05], [.07, .16, .16]).geo(), mat); metades[i].add(m); return m; });
const metG = [0, 1].map(k => [-1, 1].map(l => metade(HER[k].c.geometry, l)));
let tCorte = 0, passoC = 0, lugarC = POVO;
function comecaCorte() {
  modo = 'corte'; tCorte = 0; passoC = 0; base = quem; P.r = PI * .0; P.x = POVO.x; P.z = POVO.z; P.y = chao(P.x, P.z); P.vy = 0;
  S.x = POVO.x + 4.3; S.z = POVO.z - 1.6; for (const c of V) if (c.st === 1 && hypot(c.x - POVO.x - .5, c.z - POVO.z - 3.5) < 6.5) jogaVaca(c, POVO.x, POVO.z + 3, 1.1);
  $('hud').hidden = true; solta(); metades.forEach((m, i) => m.geometry = metG[quem][i]); Som.falar('Um, dois, três e...');
}
function corte(dt) {
  tCorte += dt; const t = tCorte, y = chao(POVO.x, POVO.z);
  faca.rotation.set(t < 1.5 ? -.3 - sin(t * 5) * .12 : min(1.75, -.3 + (t - 1.5) * 14), 0, 0);
  faca.position.set(POVO.x, y + (t < 1.5 ? 3.3 + sin(t * 5) * .15 : max(.6, 3.3 - (t - 1.5) * 14)), POVO.z - 1.1);
  if (t > 1.7 && passoC === 0) { passoC = 1; metades.forEach(m => m.visible = true); puf(POVO.x, y + 1.6, POVO.z, ['#fff08a', '#ffffff', '#ff8ac0'], 40, 6, 7, 1.1, .38); Som.boing(); Som.rir(); avisa('Tchac!', 1.6, 1); Som.falar('Tchac!'); tremor = .4; }
  if (t > 1.7 && t < 5) {
    const ab = t < 3.6 ? 1.25 * suave(1.7, 2.1, t) : 1.25 * (1 - suave(3.6, 4.3, t)), gira = t > 3.6 ? (t - 3.6) ** 2 * 9 : 0;
    metades.forEach((m, i) => { const l = i ? 1 : -1, a = gira; m.position.set(POVO.x + cos(a) * l * ab, y + (t < 3.6 ? abs(sin(t * 7 + i * 1.5)) * .5 : (t - 3.6) * 1.1), POVO.z - sin(a) * l * ab); m.rotation.set(0, a, l * -.22 * min(1, ab) + sin(t * 9 + i) * .1); });
    if (t > 3.4 && random() < .5) puf(POVO.x + al(-1, 1), y + al(.5, 3), POVO.z + al(-1, 1), ['#ffc21a', '#fff08a'], 2, 2, 5, .8, .34, 0);
    if (passoC === 1 && t > 3.5) { passoC = 2; Som.fogo(); }
  }
  if (t > 5 && passoC === 2) { passoC = 3; metades.forEach(m => m.visible = false); quem = 2; ouro = true; Som.tcharam(); puf(POVO.x, y + 2.5, POVO.z, ['#ffc21a', '#fff08a', '#ffffff', '#ff8ac0', '#19a9e0'], 90, 10, 10, 1.5, .45); avisa('Pimenta Dourada!', 3, 1); Som.falar('Pimenta Dourada! Que comece a aventura!'); P.y = y + 1.6; tremor = .4; retrato(); }
  if (passoC === 3) { P.r = sin((t - 5) * 2) * .3; P.y = y + max(0, 1.6 - (t - 5) * 1.2); HER[2].braco = 1; HER[2].bd.rotation.set(-.4, 0, 2.5); }
  if (t > 7.6) { HER[2].braco = 0; modo = 'jogo'; P.z += 4.5; camA = PI; P.r = 0; $('hud').hidden = false; $('seeds').hidden = false; P.golpe = 0; novaOnda(); }
}

// ---------- baleia voadora e viagem entre mundos ----------
const bG = baleia(), bal = new T3.Group(), bCau = Peca(bG.cauda, mat, 0, .9, -4.7), bNe = Peca(bG.ne, mat, -1.75, -.6, .9), bNd = Peca(bG.nd, mat, 1.75, -.6, .9);
bal.add(Peca(bG.corpo, mat), bCau, bNe, bNd); bal.scale.setScalar(1.2); cena.add(bal);
const luzB = poe(new T3.CylinderGeometry(3.4, 4.6, 26, 24, 1, true), new T3.MeshBasicMaterial({ color: '#8ff5ff', transparent: true, opacity: .2, side: T3.DoubleSide, depthWrite: false, fog: false })); luzB.position.set(BAL.x, 13, BAL.z);
const BY = chao(BAL.x, BAL.z) + 4.1, A0 = atan2(BAL.x, BAL.z), R0 = hypot(BAL.x, BAL.z); let tV = 0, trocou = false, podeV = true, tCanto = 6;
function comecaVoo() { modo = 'voo'; tV = 0; trocou = false; podeV = false; solta(); uni.t = 0; $('hud').hidden = true; Som.baleia(); avisa('Vamos viajar!', 2.6); HER.forEach(q => { q.g.scale.setScalar(1); q.g.rotation.set(0, 0, 0); }); }
function baleiaVive(dt) {
  const t = uT.value, v = modo === 'voo' ? 1.7 : 1; bCau.rotation.x = sin(t * 2.2 * v) * .4; bNe.rotation.z = .25 + sin(t * 2 * v) * .4; bNd.rotation.z = -.25 - sin(t * 2 * v) * .4;
  if (modo === 'titulo') { const a = t * .22; bal.position.set(sin(a) * 19, 11 + sin(t * .8), CASA.z + cos(a) * 19); bal.rotation.set(sin(t * .8) * -.06, a + PI / 2, .12); }
  else if (modo !== 'voo') { bal.position.set(BAL.x, BY + sin(t * 1.1) * .35, BAL.z); bal.rotation.set(sin(t * 1.1) * .04, A0 + PI / 2, 0); const q = hypot(P.x - BAL.x, P.z - BAL.z); if (q > 6) podeV = true; else if (modo === 'jogo' && podeV && q < 3.6) comecaVoo(); }
  if ((tCanto -= dt) < 0) { tCanto = al(5, 9); if (modo !== 'titulo') puf(bal.position.x, bal.position.y + 2.6, bal.position.z, ['#ffffff', '#8ff5ff'], 22, 3, 9, 1.2, .4); if (modo === 'jogo' && hypot(P.x - BAL.x, P.z - BAL.z) < 16) Som.baleia(); }
  const perto = modo === 'jogo' && (tampa(BAL.x, BAL.z, 3.4) || hypot(cam.position.x - BAL.x, cam.position.z - BAL.z) < 7.5); luzB.visible = modo === 'jogo' && !perto; bal.visible = modo !== 'cozinha' && modo !== 'corte' && !perto; faz(bal.position.x, bal.position.y - 2, bal.position.z, 2.6);
}
function vaiPara(m) { lugar = m; pintaChao(telaChao, MUNDOS[m]); texChao.needsUpdate = true; Som.tom = MUNDOS[m].tom; clareia(AMB[m], 1); }
function voo(dt) {
  tV += dt; const p = min(1, tV / 13), e = suave(0, 1, p), a = A0 + e * 2 * PI, s = sin(p * PI), rr = R0 + s ** .8 * 30, x = sin(a) * rr, z = cos(a) * rr, y = BY + s ** .75 * 21 + sin(tV * 1.4) * .7 * s, o = bal.position;
  if (p < 1) { const dx = x - o.x, dz = z - o.z, l = hypot(dx, dz); if (l > .004) { bal.rotation.y += volta(atan2(dx, dz) - bal.rotation.y) * min(1, dt * 4); bal.rotation.x += (-max(-.45, min(.45, (y - o.y) / (l + .02))) - bal.rotation.x) * min(1, dt * 3); } bal.rotation.z = -.22 * s; }
  o.set(x, y, z); P.x = x; P.z = z; P.y = y; bal.updateMatrixWorld();
  const outro = quem === 2 ? 1 - base : 1 - quem; HER.forEach((q, i) => { q.g.visible = i === quem || i === outro; if (!q.g.visible) return; v3.set(0, 1.85, i === quem ? .75 : -.45).applyMatrix4(bal.matrixWorld); q.g.position.copy(v3); q.g.rotation.copy(bal.rotation); mexe(q, 0, dt, true); });
  if (random() < .7) puf(x - sin(bal.rotation.y) * 5, y + al(-1, 1), z - cos(bal.rotation.y) * 5, CORES, 2, 1.5, 1, 1.6, .5, 0);
  const b = max(0, 1 - abs(p - .5) / .075), nv = $('nevoa').style; nv.opacity = min(1, b * 1.6); nv.visibility = b > 0 ? 'visible' : 'hidden';
  if (p > .5 && !trocou) { trocou = true; vaiPara((lugar + 1) % MUNDOS.length); setTimeout(() => modo === 'voo' && avisa(MUNDOS[lugar].nome + '!', 3.5), 700); Som.tcharam(); }
  if (p >= 1) { modo = 'jogo'; nv.visibility = 'hidden'; $('hud').hidden = false; $('hud').classList.remove('so'); P.x = sin(A0) * (R0 - 8.5); P.z = cos(A0) * (R0 - 8.5); P.y = chao(P.x, P.z) + 3; P.vy = 4; P.r = camA = A0 + PI; S.x = P.x - 1.5; S.z = P.z + 1; P.kx = P.kz = 0; Som.boing(); puf(P.x, P.y, P.z, CORES, 40, 7, 7, 1.2); guarda(); }
}
// partículas próprias de cada mundo e bichinhos voando
const NB = fraco ? 22 : 40, bor = inst(borboleta(), matLuz({ asa: true, side: T3.DoubleSide, brilho: '#1a1a1a' }), NB), BB = Array.from({ length: NB }, (_, i) => { bor.setColorAt(i, cor.set(['#ff8ac0', '#ffe25a', '#8ff5ff', '#ff9a5a', '#ffffff'][i % 5])); return { x: al(-36, 36), z: al(-36, 36), y: al(1, 4), a: al(0, 6), f: al(0, 9) }; });
function ambiente(dt) {
  const q = () => [P.x + al(-15, 15), P.z + al(-15, 15)], m = tem('noite') ? 4 : lugar; if (modo !== 'titulo' || m) {
    if (m === 1 && random() < dt * 9) { const [x, z] = q(); puf(x, P.y + al(1, 9), z, ['#fff08a', '#ffffff'], 1, .6, .2, 2.4, .3, 0); }
    if (m === 2 && random() < dt * 20) { const [x, z] = q(); puf(x, chao(x, z), z, ['#d8ffff', '#8ff5ff', '#ffffff'], 1, .5, 1.2, 3, .34, -1.4); }
    if (m === 3 && random() < dt * 26) { const [x, z] = q(); puf(x, P.y + 11, z, ['#ffffff', '#ffd0e0', '#c8f5e8'], 1, 1, -2, 3.4, .3, .4); }
    if (m === 4 && random() < dt * 22) { const [x, z] = q(); puf(x, chao(x, z) + al(.4, 5), z, ['#ffe25a', '#6bffd0', '#ff9fd0'], 1, 1, .7, 2.6, .32, -.2); }
  }
  longe.visible = m !== 2; baloes.rotation.y += dt * .015; baloes.visible = m !== 2;
  BB.forEach((b, i) => { b.f += dt; b.a += sin(b.f * .9 + i) * dt * 1.6; const v = 2.4; b.x += sin(b.a) * v * dt; b.z += cos(b.a) * v * dt; if (hypot(b.x, b.z) > 40) b.a = atan2(-b.x, -b.z); poeI(bor, i, b.x, chao(b.x, b.z) + b.y + sin(b.f * 1.7) * .7, b.z, .85, 0, b.a); }); bor.instanceMatrix.needsUpdate = true;
}

// ---------- presentes surpresa ----------
const GCH = CHAPEUS.map(([, f]) => { const b = Montar(); f(b); return b.geo(); }), chap = Peca(GCH[0], mat); chap.visible = false;
const gUni = unicornio(), mUni = inst(gUni, matV, 1), aUni = new T3.InstancedBufferAttribute(new Float32Array(1), 1); aUni.setUsage(T3.DynamicDrawUsage); gUni.setAttribute('aAnim', aUni); mUni.setColorAt(0, cor.set('#ffffff')); const uni = { t: 0, v: 0 };
const PR = [0, 1].map(() => { const m = poe(presente()), b = Peca(balao(), mat); m.add(b); m.visible = false; return { m, b, on: false, x: 0, y: 0, z: 0 }; }); let tPr = 9, nPr = floor(random() * 5);
const ND = 34, mPa = inst(pato(), mat, ND), PA = Array.from({ length: ND }, () => ({ v: 0 }));
function caiPresente() { const p = PR.find(p => !p.on); if (!p) return; const a = camA + al(-.7, .7), d = al(6, 10); p.x = P.x + sin(a) * d; p.z = P.z + cos(a) * d; dentro(p, R - 6); empurra(Object.assign(p, { y: 0 }), 1); p.y = chao(p.x, p.z) + 15; p.on = true; p.m.visible = p.b.visible = true; }
function abre(p) {
  p.on = p.m.visible = false; puf(p.x, p.y + 1, p.z, CORES, 60, 8, 10, 1.4, .4); Som.tcharam(); tremor = .25;
  const k = nPr++ % 5;
  if (k === 0 || k === 3) { chapeu = (chapeu + 1) % CHAPEUS.length; retrato(); avisa('Você ganhou ' + CHAPEUS[chapeu][0] + '!', 4); guarda(); }
  else if (k === 1) { PA.forEach(d => Object.assign(d, { v: al(16, 24), x: p.x + al(-7, 7), z: p.z + al(-7, 7), y: P.y + al(9, 26), vx: al(-1, 1), vz: al(-1, 1), vy: 0, r: al(0, 6), g: al(-4, 4) })); avisa('Chuva de patinhos!', 4); }
  else if (k === 2) { uni.t = 24; avisa('Vaca-unicórnio! Segura firme!', 4); Som.mu(1); }
  else { soltaSementes(p.x, p.y + 1, p.z, 18); liga('fogos', 7); avisa('Surpresa!', 3); if (!ouro) $('seeds').hidden = false; }
}
function surpresas(dt) {
  if (modo === 'jogo' && (tPr -= dt) < 0) { tPr = al(20, 30); caiPresente(); }
  const t = uT.value; for (const p of PR) if (p.on) { const h = chao(p.x, p.z); p.y = max(h, p.y - dt * 3); const ar = p.y > h + .02; p.b.visible = ar; p.m.position.set(p.x + (ar ? sin(t * 1.5) * .3 : 0), p.y, p.z); p.m.rotation.set(0, t * .5, ar ? sin(t * 1.5) * .1 : 0); p.m.scale.setScalar(ar ? 1 : 1 + abs(sin(t * 5)) * .08); faz(p.x, p.y, p.z, .95); if (!ar && random() < dt * 5) puf(p.x + al(-.7, .7), p.y + 1.3, p.z + al(-.7, .7), ['#fff08a', '#ffffff'], 1, .5, 2, .9, .3, 0); if (modo === 'jogo' && hypot(p.x - P.x, p.z - P.z) < 1.7 && p.y < P.y + 2.4) abre(p); }
  // vaca-unicórnio
  if (uni.t > 0) { uni.t -= dt; aUni.array[0] += (uni.v || .001) * dt * 1.7; aUni.needsUpdate = true; poeI(mUni, 0, P.x, P.y, P.z, 1.15 * P.s, P.chao ? 0 : P.vy * -.03, P.r); if (uni.v > 2) puf(P.x - sin(P.r) * 1.4, P.y + al(.4, 1.6), P.z - cos(P.r) * 1.4, CORES, 2, .6, .6, 1, .42, 0); if (uni.t <= 0) { puf(P.x, P.y + 1, P.z, CORES, 40, 6, 8); P.vy = 9; P.chao = false; Som.boing(); } } mUni.visible = uni.t > 0 && modo !== 'cozinha' && modo !== 'corte'; mUni.instanceMatrix.needsUpdate = true;
  // patinhos de borracha: quicam e podem ser chutados
  let n = 0; for (const d of PA) if (d.v > 0) {
    d.v -= dt; d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const h = chao(d.x, d.z); if (d.y < h) { d.y = h; if (d.vy < -4) { d.vy *= -.55; if (random() < .25) Som.quac(); } else d.vy = 0; d.vx *= .93; d.vz *= .93; d.g *= .9; } d.r += d.g * dt; dentro(d, R - 3);
    const x = d.x - P.x, z = d.z - P.z, q = hypot(x, z) || 1; if (q < .8 + .5 * P.s && abs(d.y - P.y) < 1.8 && modo === 'jogo') { d.vx = x / q * 9; d.vz = z / q * 9; d.vy = 7; d.g = al(-9, 9); Som.quac(); }
    poeI(mPa, n++, d.x, d.y, d.z, 1.15 * min(1, d.v), 0, d.r, d.vy ? sin(t * 9 + d.g) * .3 : sin(t * 4 + d.x) * .08); faz(d.x, d.y, d.z, .5);
  } mPa.count = n; mPa.visible = n > 0; mPa.instanceMatrix.needsUpdate = true;
}

// ---------- poderes ----------
const DUR = { milvacas: 3, noite: 25, voar: 18 };
let txtFx = null;
function liga(n, t) { fx[n] = t; }
function avisa(t, s = 3, mudoVoz) { $('toast').hidden = false; $('toast').firstChild.textContent = t; $('toast').lastChild.hidden = true; txtFx = { t: s, n: null }; $('hud').hidden = false; $('hud').classList.toggle('so', modo === 'corte' || modo === 'voo'); if (!mudoVoz) Som.falar(t); }
function comer(c) {
  const t = DUR[c.fx] || 15; liga(c.fx, t); if (c.fx === 'gigante') fx.mini = 0; if (c.fx === 'mini') fx.gigante = 0; if (c.fx === 'vacona') fx.vaquinha = 0; if (c.fx === 'vaquinha') fx.vacona = 0;
  if (c.fx === 'milvacas') fila += 110;
  avisa(c.msg, t); txtFx = { t, n: c.fx, T: t }; $('toast').lastChild.hidden = false; Som.comer();
}
function magica() {
  if (modo !== 'jogo') return;
  if (quem === 0) {
    Som.rir(); puf(P.x, P.y + 2, P.z, ['#ffd21f', '#ff8ac0', '#ffffff'], 36, 13, 6, 1);
    for (const c of V) if (c.st === 1 && hypot(c.x - P.x, c.z - P.z) < 13) { jogaVaca(c, P.x, P.z, .75); }
    for (const d of D) if (hypot(d.x - P.x, d.z - P.z) < 6) acerta(d, P.x, P.z); liga('danca', max(fx.danca || 0, 5)); Som.mu(1);
  } else if (quem === 1) { if (P.turbo <= 0) { P.turbo = 1.5; P.vy = 5; Som.fogo(); } }
  else if (P.golpe <= .12) {
    let m = null, q = 7; for (const d of D) if (d.mau) { const e = hypot(d.x - P.x, d.z - P.z) - d.s * .7; if (e < q) { q = e; m = d; } }
    if (m) { P.r = atan2(m.x - P.x, m.z - P.z); const f = min(1, max(0, q - 1.4) / 3) * 17; P.kx = sin(P.r) * f; P.kz = cos(P.r) * f; }
    P.golpe = .36; P.bateu = 0; Som.pulo();
  }
}
function pular() { if (modo !== 'jogo') return; if (P.chao) { P.vy = tem('pulo') ? 21 : uni.t > 0 ? 16 : MUNDOS[lugar].g < 12 ? 8.5 : 11.5; P.chao = false; Som.pulo(); } }
function trocar() {
  if (modo !== 'jogo') return; quem = (quem + 1) % (ouro ? 3 : 2); if (quem < 2) base = quem; retrato(); Som.clique(); Som.falar(NOMES[quem]); puf(P.x, P.y + 1.2, P.z, ['#ffffff', '#fff08a'], 16);
  if (quem === 2 && !D.some(d => d.mau)) tOnda = min(tOnda < 0 ? 3 : tOnda, 3);
}
const icone = (e, i) => { e.style.setProperty('--c', i % 6); e.style.setProperty('--r0', floor(i / 6)); };
const htmlIc = i => `<i class="ic" style="--c:${i % 6};--r0:${floor(i / 6)}"></i>`;
function retrato() { if (chap) { HER[quem].c.add(chap); chap.visible = chapeu >= 0; if (chapeu >= 0) chap.geometry = GCH[chapeu]; chap.position.set(quem ? .02 : 0, quem ? 2.22 : 2.5, 0); hel.visible = !(quem === 0 && chapeu >= 0); } icone($('face'), [20, 21, 27][quem]); icone($('mg'), [25, 24, 28][quem]); }

// ---------- cozinha ----------
const mao = [0, 1].map(() => { const m = poe(geoIng[0]); m.visible = false; return m; }), prato3 = poe(geoCom[0]); prato3.visible = false;
let esc = [], fase = '', tC = 0, com = null;
function abreCozinha() {
  if (modo !== 'jogo') return; modo = 'cozinha'; solta(); $('hud').hidden = true; $('cook').hidden = false; Som.clique();
  if (bolsa.reduce((a, b) => a + b) < 2) for (let i = 0; i < 5; i++) bolsa[i]++;
  for (const c of V) if (c.st === 1 && hypot(c.x - COZ.x, c.z - COZ.z - 3) < 7) jogaVaca(c, COZ.x, COZ.z + 1, .9);
  novaReceita();
}
function novaReceita() { if (bolsa.reduce((a, b) => a + b) < 2) for (let i = 0; i < 5; i++) bolsa[i]++; esc = []; fase = 'pega'; com = null; prato3.visible = false; mao.forEach(m => m.visible = false); $('res').hidden = true; $('tray').hidden = false; bandeja(); }
function bandeja() { $('tray').innerHTML = ING.map((g, i) => `<button id="ing${i}" ${bolsa[i] ? '' : 'disabled'}>${htmlIc(i)}${g.nome}<em>${bolsa[i]}</em></button>`).join(''); }
function escolhe(i) {
  if (fase !== 'pega' || esc.length > 1 || !bolsa[i]) return;
  bolsa[i]--; const k = esc.length; esc.push(i); mao[k].geometry = geoIng[i]; mao[k].visible = true; mao[k].userData.t = 0; TOM[k].pulo = 1; Som.pegar(); Som.falar(ING[i].nome);
  bandeja(); if (esc.length === 2) { fase = 'joga'; tC = -.7; $('tray').hidden = true; }
}
function fechaCozinha(comeu) {
  $('cook').hidden = true; $('hud').hidden = false; modo = 'jogo'; if (fase === 'pega') esc.forEach(i => bolsa[i]++); fase = ''; mao.forEach(m => m.visible = false); prato3.visible = false;
  P.x = COZ.x; P.z = COZ.z + 5; P.y = chao(P.x, P.z); P.r = comeu ? 0 : PI; camA = PI; sacola(); guarda();
}
function cozinha(dt) {
  tC += dt; const y = 2.9;
  mao.forEach((m, k) => {
    if (!m.visible) return; const l = k ? 1 : -1, t = fase === 'joga' ? max(0, tC / .7) : 0; m.userData.t += dt;
    m.position.set(COZ.x + l * 2.9 * (1 - t), y + .55 + sin(uT.value * 4 + k) * .1 + sin(min(1, t) * PI) * 2 - t * 1.4, COZ.z + .5 * (1 - t) + .3); m.rotation.y += dt * (2 + t * 10); m.scale.setScalar(min(1, m.userData.t * 5) * .95);
    if (t >= 1) { m.visible = false; puf(COZ.x, 2, COZ.z, ['#7dea4f', '#ffffff', '#ff8ac0'], 14, 4, 7); Som.plop(); if (k) { fase = 'mexe'; tC = 0; } }
  });
  if (fase === 'mexe') {
    pote.rotation.z = sin(tC * 26) * .06; pote.scale.set(1 + sin(tC * 18) * .04, 1 - sin(tC * 18) * .05, 1 + sin(tC * 18) * .04);
    if (random() < .5) puf(COZ.x + al(-.8, .8), 2.1, COZ.z + al(-.5, .5), CORES, 2, 1.5, 5, .9, .32, 2); if (floor(tC * 7) !== floor((tC - dt) * 7)) Som.mexe();
    if (tC > 1.9) {
      const [a, b] = [...esc].sort((p, q) => p - q), n = COMIDAS.findIndex(c => c.a === a && c.b === b); com = COMIDAS[n]; const nova = !achadas.has(n); achadas.add(n); fase = 'pronta'; tC = 0; pote.rotation.z = 0; pote.scale.setScalar(1);
      prato3.geometry = geoCom[n]; prato3.visible = true; $('fn').textContent = com.nome; $('res').hidden = false; puf(COZ.x, 3.6, COZ.z, CORES, nova ? 80 : 40, 7, 9, 1.4, .36); Som.tcharam(); Som.falar(com.nome); guarda();
      if (nova && achadas.size === COMIDAS.length) { liga('fogos', 25); setTimeout(() => Som.falar('Você descobriu todas as comidas!'), 1800); }
    }
  }
  if (fase === 'pronta') { const k = min(1, tC * 2.2), e = 1 - cos(k * PI * 2.5) * (1 - k) ** 2 * (k < 1 ? 1 : 0) - (1 - k) ** 3; prato3.scale.setScalar(max(.01, 1.65 * e)); prato3.position.set(COZ.x, 3.7 + sin(uT.value * 2.5) * .12, COZ.z + .8); prato3.rotation.set(.16, uT.value * .9, 0); }
}
function tomates(dt) {
  TOM.forEach((h, i) => {
    const festa = fase === 'mexe' || fase === 'pronta' || tem('danca'), t = uT.value; mexe(h, festa ? 5 : 0, dt); h.pulo = max(0, (h.pulo || 0) - dt * 2.4);
    h.g.position.y = .1 + sin(h.pulo * PI) * .9 + (festa ? abs(sin(t * 7 + i * 1.6)) * .45 : 0);
    if (esc.length > i && (fase === 'pega' || fase === 'joga')) { h.be.rotation.z = -2.8; h.bd.rotation.z = 2.8; } if (festa) { h.be.rotation.z = -2.2 + sin(t * 9) * .5; h.bd.rotation.z = 2.2 + sin(t * 9) * .5; h.c.rotation.z = sin(t * 7 + i) * .16; }
  });
}

// ---------- controles ----------
const tecla = {}, joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, olho = { id: null, x: 0, y: 0, t: 9 };
let segura = false;
function solta() { joy.id = null; joy.x = joy.y = 0; olho.id = null; segura = false; for (const k in tecla) tecla[k] = false; bolinha(); }
const st = $('stick'); let desenhado = '';
function bolinha() { const k = `translate(${(joy.x * 42).toFixed(0)}px,${(joy.y * 42).toFixed(0)}px)`; if (k !== desenhado) st.firstElementChild.style.transform = desenhado = k; }
const cv = $('c');
cv.addEventListener('pointerdown', e => {
  if (modo !== 'jogo') return; e.preventDefault(); document.activeElement?.blur?.(); try { cv.setPointerCapture(e.pointerId); } catch { }
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .5 && joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; st.style.cssText = `left:${e.clientX}px;top:${e.clientY - 66}px;bottom:auto`; }
  else if (olho.id === null) { olho.id = e.pointerId; olho.x = e.clientX; olho.y = e.clientY; }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { let x = (e.clientX - joy.ox) / 52, y = (e.clientY - joy.oy) / 52; const l = hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; bolinha(); }
  else if (e.pointerId === olho.id) { camA -= (e.clientX - olho.x) * .006; camI = min(1.1, max(.08, camI + (e.clientY - olho.y) * .004)); olho.x = e.clientX; olho.y = e.clientY; olho.t = 0; }
});
const larga = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; bolinha(); st.style.cssText = ''; } if (e.pointerId === olho.id) olho.id = null; };
cv.addEventListener('pointerup', larga); cv.addEventListener('pointercancel', larga);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code;
  if (/^(Arrow|Space)/.test(k) && modo === 'jogo') e.preventDefault();
  if (e.repeat) return; tecla[k] = true;
  if (modo === 'titulo' && (k === 'Enter' || k === 'Space')) { e.preventDefault(); jogar(); } else if (modo === 'jogo') { if (k === 'Space') pular(); else if (k === 'KeyE' || k === 'KeyX') magica(); else if (k === 'KeyC') abreCozinha(); else if (k === 'KeyV') maisVacas(); else if (k === 'KeyT') trocar(); }
  else if (modo === 'cozinha') { if (k === 'Escape' && fase !== 'joga' && fase !== 'mexe') fechaCozinha(); else if (/^Digit[1-5]$/.test(k)) escolhe(+k[5] - 1); }
  if (k === 'Escape' && !$('book').hidden) fechaLivro();
});
addEventListener('keyup', e => tecla[e.code] = false); addEventListener('blur', solta);
const bot = (id, f) => $(id).addEventListener('click', e => { f(); if (e.detail) e.currentTarget.blur(); });
$('jump').addEventListener('pointerdown', () => { segura = true; pular(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => segura = false);
$('jump').addEventListener('click', e => { if (!e.detail) pular(); else e.currentTarget.blur(); });
$('magic').addEventListener('pointerdown', magica); $('magic').addEventListener('click', e => { if (!e.detail) magica(); else e.currentTarget.blur(); });
function maisVacas() { if (modo !== 'jogo') return; fila += 20; Som.mu(1); }
bot('more', maisVacas); bot('swap', trocar); bot('pot', abreCozinha); bot('cx', () => { if (fase === 'pega' || fase === 'pronta') fechaCozinha(); });
bot('again', novaReceita); bot('eat', () => { const c = com; fechaCozinha(true); comer(c); });
$('tray').addEventListener('click', e => { const b = e.target.closest('button'); if (b) escolhe(+b.id.slice(3)); });
const somB = () => { $('on').setAttribute('visibility', Som.mudo ? 'hidden' : 'visible'); $('off').setAttribute('visibility', Som.mudo ? 'visible' : 'hidden'); };
bot('snd', () => { Som.mudo = !Som.mudo; somB(); guarda(); });
bot('bookb', () => {
  $('list').innerHTML = COMIDAS.map((c, i) => { const ok = achadas.has(i); return `<div class="${ok ? '' : 'no'}">${htmlIc(5 + i)}${ok ? c.nome : '?'}<p>${htmlIc(c.a)}+${htmlIc(c.b)}</p></div>`; }).join('');
  solta(); modo = 'livro'; $('book').hidden = false; Som.clique();
});
function fechaLivro() { $('book').hidden = true; modo = 'jogo'; } bot('bx', fechaLivro);
function jogar() { Som.ligar(); modo = 'jogo'; $('title').hidden = true; $('hud').hidden = false; $('seeds').hidden = !ouro; fila += 12; Som.tcharam(); Som.falar('Oi! Vamos brincar!'); Som.tom = MUNDOS[lugar].tom; if (ouro) { quem = 2; retrato(); tOnda = 7; } }
bot('play', jogar);
$('how').textContent = celular ? 'Arraste do lado esquerdo para andar' : 'Setas: andar · Espaço: pular · E: mágica · C: cozinhar · V: vacas · T: trocar';
function sacola(k) { $('bag').innerHTML = ING.map((g, i) => `<span class="${i === k ? 'up' : ''}">${htmlIc(i)}${bolsa[i]}</span>`).join(''); }
document.addEventListener('visibilitychange', () => { Som.pausar(document.hidden); if (document.hidden) { solta(); guarda(); } });

// ---------- ícones tirados dos próprios modelos ----------
{
  const c2 = new T3.Scene(), k2 = new T3.PerspectiveCamera(28, 1, .1, 60), L = 128, m = new T3.Mesh(geoIng[0], mat); c2.add(m);
  const lista = [...geoIng, ...geoCom, HER[0].c.geometry, HER[1].c.geometry, geoVaca, pote.geometry, chama(), risada(), sem.geometry, HER[2].c.geometry, lam.geometry];
  ren.setPixelRatio(1); ren.setSize(L * 6, L * 5, false); ren.setClearColor(0, 0); ren.clear(); ren.autoClear = false; ren.setScissorTest(true);
  lista.forEach((g, i) => { g.computeBoundingSphere(); const b = g.boundingSphere, x = (i % 6) * L, y = (4 - floor(i / 6)) * L; m.geometry = g; m.rotation.set(0, i === 22 ? .6 : i > 19 && i < 28 ? 0 : -.35, i === 28 ? -.7 : 0); m.position.copy(b.center).applyEuler(m.rotation).negate(); const d = b.radius / sin(14 * PI / 180) * (i === 28 ? .98 : .92); k2.position.set(0, d * .28, d * .96); k2.lookAt(0, 0, 0); ren.setViewport(x, y, L, L); ren.setScissor(x, y, L, L); ren.render(c2, k2); });
  const t = document.createElement('canvas'); t.width = L * 6; t.height = L * 5; t.getContext('2d').drawImage(cv, 0, 0);
  ren.setScissorTest(false); ren.autoClear = true;
  t.toBlob(b => document.documentElement.style.setProperty('--atlas', `url(${URL.createObjectURL(b)})`));
}

// ---------- tamanho e qualidade automática ----------
const dprMax = min(devicePixelRatio || 1, fraco ? 1.1 : celular ? 1.75 : 1.5); let esq = dprMax;
function tamanho() { const w = innerWidth, h = innerHeight; ren.setPixelRatio(esq); ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 55; cam.updateProjectionMatrix(); uH.value = h * esq / (2 * Math.tan(cam.fov * PI / 360)) * 1.4; }
addEventListener('resize', tamanho); tamanho();
let soma = 0, nq = 0, bons = 0, subiu = 0, ref = 0, preso = false;
function qualidade(ms) {
  if (ms > 200) return; soma += ms; if (++nq < 60) return; const m = soma / nq; soma = nq = 0; jogo.ms = m;
  if (m > 20.5) { bons = 0; if (esq > .62 && !preso) { ref ||= m; esq = max(.62, esq * .86); if (esq === .62 && m > ref * .88) { esq = min(dprMax, .9); preso = true; } tamanho(); } // baixar a nitidez não ajudou? volta a imagem boa
    else if (teto > 90) { const n = floor(teto * .75); for (let i = n; i < teto; i++) if (V[i].st) { V[i].st = 3; V[i].vy = 1; } teto = n; prox %= teto; } }
  else if (m < 17.6 && ++bons > 7 && esq < dprMax && subiu < 2) { bons = 0; subiu++; esq = min(dprMax, esq * 1.12); tamanho(); }
}

// ---------- quadro a quadro ----------
function empurra(o, r) { for (const c of COL) { const dx = o.x - c.x, dz = o.z - c.z, q = c.r + r, d2 = dx * dx + dz * dz; if (d2 < q * q && o.y < c.top - .3) { const d = Math.sqrt(d2) || .01; o.x = c.x + dx / d * q; o.z = c.z + dz / d * q; return true; } } return false; }
const dentro = (o, l) => { const d = hypot(o.x, o.z); if (d > l) { o.x *= l / d; o.z *= l / d; return true; } };
let quadro = 0, vacaS = 1;

function jogador(dt) {
  let ix = joy.x + (tecla.ArrowRight || tecla.KeyD ? 1 : 0) - (tecla.ArrowLeft || tecla.KeyA ? 1 : 0), iy = -joy.y + (tecla.ArrowUp || tecla.KeyW ? 1 : 0) - (tecla.ArrowDown || tecla.KeyS ? 1 : 0);
  if (modo !== 'jogo') ix = iy = 0; const l = hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  let vel = min(1, l) * (tem('veloz') || uni.t > 0 ? 17 : quem === 1 ? 10.5 : 8.5); const mxx = sin(camA) * iy - cos(camA) * ix, mz = cos(camA) * iy + sin(camA) * ix;
  if (l > .12) { const a = atan2(mxx, mz); P.r += volta(a - P.r) * min(1, dt * 12); olho.t += dt; if (olho.id === null && olho.t > .8) { const d = volta(P.r - camA); if (abs(d) < 2.3) camA += d * dt * 1.1; } } else vel = 0;
  if (P.turbo > 0) { P.turbo -= dt; vel = 25; P.inv = .3; puf(P.x - sin(P.r) * .8, P.y + .8, P.z - cos(P.r) * .8, ['#ff5a1f', '#ffc928', '#fff08a'], 3, 1.5, 2, .5, .5, -2); for (const c of V) if (c.st === 1 && hypot(c.x - P.x, c.z - P.z) < 2.4) { jogaVaca(c, P.x, P.z, 1.3); Som.mu(); } for (const d of D) if (hypot(d.x - P.x, d.z - P.z) < 2.6) acerta(d, P.x, P.z, 2); }
  P.x += sin(P.r) * vel * dt + P.kx * dt; P.z += cos(P.r) * vel * dt + P.kz * dt; const at = Math.exp(-dt * 6); P.kx *= at; P.kz *= at; P.inv = max(0, P.inv - dt);
  if (modo === 'jogo') empurra(P, .5 * P.s); dentro(P, R - 2.2);
  const aperta = segura || tecla.Space, g = tem('lua') ? 8 : MUNDOS[lugar].g, nada = tem('voar') || MUNDOS[lugar].mar; P.vy -= g * dt; if (nada && aperta) { P.vy = min(8, P.vy + 60 * dt); if (random() < .4) puf(P.x, P.y, P.z, ['#ffffff', '#8fe3ff'], 1, 1, -2, .7, .4, 0); } if (nada) P.vy = max(-5, P.vy);
  if (modo !== 'corte') P.y = min(26, P.y + P.vy * dt);
  const h = chao(P.x, P.z); if (P.y <= h) { P.y = h; P.vy = 0; P.chao = true; } else if (P.y > h + .25) P.chao = false; if (P.y >= 26) P.vy = min(0, P.vy);
  for (const c of COL) if (c.boing && P.vy <= 0 && P.y < c.top + .15 && P.y > c.top - .9 && hypot(c.x - P.x, c.z - P.z) < c.r + .35) { P.vy = 19; P.y = c.top + .2; P.chao = false; Som.boing(); puf(P.x, P.y, P.z, CORES, 14); }
  P.s += ((tem('gigante') ? 3 : tem('mini') ? .4 : 1) - P.s) * min(1, dt * 5);
  // espada
  const H2 = HER[2]; arcoE.visible = false;
  if (P.golpe > 0) {
    P.golpe -= dt; const t = 1 - max(0, P.golpe) / .36; H2.braco = 1; H2.bd.rotation.set(-1.45, 0, 1.9 - t * 3.4); arcoE.visible = true; arcoE.position.set(P.x, P.y + 1.25 * P.s, P.z); arcoE.rotation.y = P.r + 1.1 - t * 2.2; arcoE.scale.setScalar(P.s * (1 + t * .15)); arcoE.material.opacity = sin(min(1, t) * PI);
    if (!P.bateu && t > .25) { P.bateu = 1; for (const d of D) if (d.mau) { const q = hypot(d.x - P.x, d.z - P.z) - d.s * .7; if (q < 2.9 * P.s && (q < .8 || abs(volta(atan2(d.x - P.x, d.z - P.z) - P.r)) < 1.5)) acerta(d, P.x, P.z); } for (const c of V) if (c.st === 1 && hypot(c.x - P.x - sin(P.r) * 1.6, c.z - P.z - cos(P.r) * 1.6) < 1.7) { jogaVaca(c, P.x, P.z, .6); Som.mu(); } }
  } else if (modo !== 'corte') H2.braco = 0;
  const he = HER[quem]; he.g.position.set(P.x, P.y + (uni.t > 0 ? 1.15 * P.s : 0), P.z); he.g.rotation.y = P.r; he.g.scale.setScalar(P.s); mexe(he, uni.t > 0 ? 0 : vel, dt, !P.chao || uni.t > 0); uni.v = vel; if (P.turbo > 0) he.c.rotation.x = .5; else he.c.rotation.x = 0;
  hel.rotation.y += dt * (P.chao ? 4 + vel : 24);
  // companheiro
  const ou = quem === 2 ? 1 - base : 1 - quem, dx = P.x - S.x, dz = P.z - S.z, q = hypot(dx, dz), v2 = q > 3 && modo !== 'corte' ? min(20, (q - 2.6) * 4) : 0; if (q > .3) S.r += volta(atan2(dx, dz) - S.r) * min(1, dt * 8); S.x += dx / (q || 1) * v2 * dt; S.z += dz / (q || 1) * v2 * dt; if (q > 24) { S.x = P.x - sin(P.r) * 3; S.z = P.z - cos(P.r) * 3; }
  S.y = max(S.y, -9); empurra(S, .5); const hs = chao(S.x, S.z); S.vy -= 27 * dt; S.y += S.vy * dt; if (S.y <= hs) { S.y = hs; S.vy = 0; if (P.y > hs + 2 && random() < dt * 4) S.vy = 11; }
  const o = HER[ou]; o.g.position.set(S.x, S.y, S.z); o.g.rotation.y = S.r; o.g.scale.setScalar(1); mexe(o, v2, dt, S.y > hs + .3);
  const some = modo === 'cozinha', partido = modo === 'corte' && passoC > 0 && passoC < 3; HER.forEach((h, i) => h.g.visible = !some && (i === quem ? !partido : i === ou)); if (!some) { faz(P.x, P.y, P.z, .75 * P.s); faz(S.x, S.y, S.z, .75); }
}

function rebanho(dt) {
  REB[0].n = REB[1].n = 0; tVaca += dt; if (fila > 0 && tVaca > .035) { fila--; tVaca = 0; novaVaca(); if (fila % 4 === 0) Som.plop(); } else if (tVaca > .55) { tVaca = 0; novaVaca(); }
  vacaS += ((tem('vacona') ? 2.1 : tem('vaquinha') ? .42 : 1) - vacaS) * min(1, dt * 3);
  const luta = modo === 'jogo' && D.some(d => d.mau), danca = tem('danca'), bal = tem('balao'), t = uT.value, noAr = P.vy < -1 && modo === 'jogo';
  for (let i = 0; i < MAX; i++) {
    const c = V[i]; if (!c.st) continue;
    let y = c.y, rx = 0, rz = 0, ry = c.r; c.s = min(1, c.s + dt * 3); c.q = max(0, c.q - dt * 3);
    if (c.st === 2) {
      c.vy -= 22 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; rx = c.vy * -.04; c.r += c.g * dt * .5; dentro(c, R - 3); if (c.vy < 0 && c.y > 7 ? 0 : empurra(c, .7)) { } const h = chao(c.x, c.z); y = c.y;
      if (c.y <= h) { c.y = y = h; if (c.vy < -9) { c.vy *= -.38; c.vx *= .6; c.vz *= .6; c.q = 1; } else { c.st = 1; c.q = 1; c.t = al(.3, 2); c.sp = 0; c.alvo = c.r; } }
    } else if (c.st === 1) {
      c.t -= dt; if (c.t < 0) { c.t = al(1.2, 4.5); if (random() < .4) c.sp = 0; else { c.sp = al(.8, 2.3); c.alvo = c.r + al(-1.8, 1.8); } }
      c.r += volta(c.alvo - c.r) * min(1, dt * 2.5); c.x += sin(c.r) * c.sp * dt; c.z += cos(c.r) * c.sp * dt; c.an += c.sp * dt * 5;
      if ((i + quadro) % 5 === 0) { if (luta && hypot(c.x - P.x, c.z - P.z) < 9) { c.sp = 4.5; c.t = 1; c.alvo = atan2(c.x - P.x, c.z - P.z); } if (modo === 'corte' && hypot(c.x - POVO.x, c.z - POVO.z - 3) < 5.5) { c.sp = 3; c.alvo = atan2(c.x - POVO.x, c.z - POVO.z - 3); } if (dentro(c, R - 4) || empurra(c, .8)) c.alvo = atan2(-c.x + al(-8, 8), -c.z + al(-8, 8)); }
      const h = chao(c.x, c.z); c.y = h + (bal ? 2.6 + sin(t * 1.6 + i) * 1 : 0) * 1; y = c.a = (c.a === undefined ? c.y : c.a + (c.y - c.a) * min(1, dt * (bal || c.a > h + .3 ? 2.5 : 30))); c.y = y;
      if (danca) { y += abs(sin(t * 6 + i)) * .7; rz = sin(t * 6 + i) * .22; ry += sin(t * 3 + i) * .7; } if (bal) rz = sin(t * 1.3 + i) * .2;
      const dx = c.x - P.x, dz = c.z - P.z, q = 1.05 * vacaS + .35 * P.s, d2 = dx * dx + dz * dz;
      if (d2 < q * q && modo !== 'cozinha') {
        if (noAr && P.y > y + .7 * vacaS && P.y < y + 1.9 * vacaS) { P.vy = tem('pulo') ? 22 : 15; P.chao = false; c.q = 1; Som.boing(); Som.mu(1); bolsa[0]++; sacola(0); puf(c.x, y + 1.5, c.z, '#ffffff', 10); }
        else if (P.y < y + 1.2 * vacaS && P.y > y - 2) { const d = Math.sqrt(d2) || .1; c.x = P.x + dx / d * q; c.z = P.z + dz / d * q; if (random() < .03) Som.mu(); }
      }
    } else { c.vy += dt * 6; c.y += c.vy * dt; y = c.y; ry = c.r += dt * 2; rz = sin(t * 3 + i) * .2; c.a = undefined; if (c.y > 34) { c.st = 0; continue; } if ((quadro + i) % 9 === 0) puf(c.x, y, c.z, '#ffffff', 1, .5, -1, .7, .4, 0); }
    if (c.st !== 1) c.a = undefined;
    const s = c.s * vacaS * (.9 + (i % 5) * .06), am = 1 + sin(c.q * PI * 3) * c.q * .3; mx.compose(v3.set(c.x, y, c.z), qt.setFromEuler(eu.set(rx, ry, rz)), s3.set(s / am, s * am, s / am));
    const dist = visivel(c.x, y, c.z, 2.5 * vacaS); if (!dist || (modo === 'jogo' && dist < camD * .62 * max(1, vacaS * .8)) || (modo === 'cozinha' && c.z > COZ.z - 2 && abs(c.x - COZ.x) < 8) || (modo === 'corte' && c.z > POVO.z && abs(c.x - POVO.x) < 7)) continue; // nada tampa o herói
    const b = REB[dist < PERTO * max(1, vacaS) ? 0 : 1], n = b.n++; b.m.setMatrixAt(n, mx); b.a.array[n] = c.an; c.k.toArray(b.c.array, n * 3); if (c.st < 3) faz(c.x, y, c.z, .85 * s);
  }
  for (const b of REB) { b.m.count = b.n; b.m.visible = b.n > 0; b.m.instanceMatrix.needsUpdate = b.a.needsUpdate = b.c.needsUpdate = true; }
}

function docinhos(dt) {
  if (tOnda > 0 && modo === 'jogo' && quem === 2) { tOnda -= dt; if (tOnda <= 0) novaOnda(); }
  let k = 0; const t = uT.value;
  for (const d of D) {
    d.inv = max(0, (d.inv || 0) - dt); d.b += (1 - d.b) * min(1, dt * 7); d.f += dt * (d.mau ? 7 : 8); const h = chao(d.x, d.z); d.vy -= 24 * dt; d.y += d.vy * dt; const piso = d.y <= h; if (piso) { if (d.vy < -11) puf(d.x, h + .3, d.z, '#ffffff', 10); d.y = h; d.vy = 0; }
    let ax, az, sp; const dx = P.x - d.x, dz = P.z - d.z, q = hypot(dx, dz) || 1;
    if (d.mau) { ax = dx; az = dz; sp = modo !== 'jogo' ? 0 : d.tipo === 3 ? 2.6 : 3.4; if (q < 1 + d.s * .6 && P.inv <= 0 && P.golpe <= 0 && P.y < d.y + d.s * 1.6 && modo === 'jogo' && piso) { P.kx = dx / q * 15; P.kz = dz / q * 15; P.vy = 7; P.chao = false; P.inv = 1.3; d.b = 1.35; Som.boing(); puf(P.x, P.y + 1.4, P.z, ['#ffffff', '#fff08a'], 14); } }
    else { const a = k++ * 2.4 + t * .25, w = 3.6 + Math.sqrt(k) * 1.2; ax = P.x + sin(a) * w - d.x; az = P.z + cos(a) * w - d.z; sp = min(11, hypot(ax, az) * 1.8); }
    const l = hypot(ax, az) || 1; if (l > .4) { d.x += ax / l * sp * dt; d.z += az / l * sp * dt; } d.x += d.kx * dt; d.z += d.kz * dt; const at = Math.exp(-dt * 5); d.kx *= at; d.kz *= at; empurra(d, .7 * d.s); dentro(d, R - 3);
    if (d.mau) for (const e of D) if (e !== d && e.mau) { const x = d.x - e.x, z = d.z - e.z, m = hypot(x, z) || .1, n = (d.s + e.s) * .75; if (m < n) { d.x += x / m * (n - m) * .3; d.z += z / m * (n - m) * .3; } }
    d.r += volta((l > 1.2 || d.mau ? atan2(ax, az) : atan2(dx, dz)) - d.r) * min(1, dt * 8); const pu = piso ? abs(sin(d.f)) : 0, y = d.y + pu * (d.tipo === 3 ? .3 : .5); d.m.position.set(d.x, y, d.z); d.m.rotation.set(0, d.r, sin(d.f) * .13); d.m.scale.set(d.s * d.b, d.s * (2 - d.b) * (.93 + pu * .1), d.s * d.b); d.m.visible = modo !== 'cozinha' ? d.mau || !tampa(d.x, d.z, .8) : hypot(d.x - COZ.x, d.z - COZ.z - 3) > 8; faz(d.x, y, d.z, .8 * d.s);
  }
}

function coisas(dt) {
  const t = uT.value, n = [0, 0, 0, 0, 0];
  if (tem('chuva') && random() < dt * 7) { const it = itens.find(i => i.t > 0); if (it) { it.k = floor(random() * 5); const a = al(0, 6.28), d = al(1, 9), o = { x: P.x + sin(a) * d, z: P.z + cos(a) * d }; dentro(o, R - 4); lugarItem(it, o.x, o.z, 14); } }
  for (const it of itens) {
    if (it.t >= 0) { it.t -= dt; if (it.t <= 0) soltaItem(it); continue; } if (it.q > 0) it.q = max(0, it.q - dt * 9);
    if (!visivel(it.x, P.y, it.z, 2) && modo === 'jogo' && hypot(it.x - P.x, it.z - P.z) > 3) continue; const y = chao(it.x, it.z) + it.q + .95 + sin(t * 2.5 + it.x) * .15; if (modo === 'jogo' && abs(P.y + 1 - y) < 2 * P.s + .4 && hypot(it.x - P.x, it.z - P.z) < 1.3 * P.s + .3) { bolsa[it.k]++; sacola(it.k); Som.pegar(); puf(it.x, y, it.z, ['#fff08a', '#ffffff'], 10); it.t = al(5, 12); continue; }
    poeI(mi[it.k], n[it.k]++, it.x, y, it.z, .85, 0, t * 1.6 + it.z); faz(it.x, y, it.z, .5);
  }
  mi.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
  let j = 0; SM.forEach((s, i) => {
    if (!s.on) { poeI(sem, i, 0, -99, 0, 0); return; } s.t += dt; const dx = P.x - s.x, dz = P.z - s.z, q = hypot(dx, dz) || 1, h = chao(s.x, s.z) + .4; if (s.t > .9 && q < 7 && modo === 'jogo') { s.vx = dx / q * 13; s.vz = dz / q * 13; s.y += (P.y + 1 - s.y) * dt * 6; } else { s.vy -= 22 * dt; s.y += s.vy * dt; if (s.y < h) { s.y = h; s.vy *= -.4; s.vx *= .6; s.vz *= .6; } }
    s.x += s.vx * dt; s.z += s.vz * dt; dentro(s, R - 3); if (s.t > .9 && q < 1.3) { s.on = 0; sementes++; $('sn').textContent = sementes; Som.pegar(); if (sementes % 3 === 0) planta(P.x, P.z); } j = 1; poeI(sem, i, s.x, s.y + sin(t * 4 + i) * .08, s.z, 1.5, .3, t * 4 + i);
  }); sem.visible = !!j; if (j) sem.instanceMatrix.needsUpdate = true;
  FL.forEach((f, i) => { if (!f.a || tampa(f.x, f.z, .6)) { poeI(jardim, i, 0, -99, 0, 0); return; } f.s += (f.a - f.s) * min(1, dt * 2.5); poeI(jardim, i, f.x, f.y, f.z, f.s, 0, f.r, sin(t * 1.7 + i) * .09); }); jardim.instanceMatrix.needsUpdate = true;
}

function camera(dt) {
  let x, y, z, ax, ay, az, k = 1 - Math.exp(-dt * 7); const larg = cam.aspect;
  if (modo === 'titulo') { const a = sin(uT.value * .12) * .55, d = larg < 1 ? 42 : 31; x = sin(a) * d; z = CASA.z + cos(a) * d + 3; y = larg < 1 ? 15 : 11; ax = 0; ay = larg < 1 ? 6 : 6.5; az = CASA.z; }
  else if (modo === 'cozinha') { const d = max(8.5, 4.6 / (Math.tan(cam.fov * PI / 360) * larg)); x = COZ.x; ax = x; y = 3.6 + d * .16; z = COZ.z + d; ay = larg < 1 ? 1.4 : 1.7; az = COZ.z; k = 1 - Math.exp(-dt * 4); }
  else if (modo === 'voo') { const d = larg < 1 ? 21 : 16, w = bal.rotation.y + sin(tV * .5) * .5; x = bal.position.x - sin(w) * d; z = bal.position.z - cos(w) * d; y = bal.position.y + 7; ax = bal.position.x + sin(bal.rotation.y) * 4; ay = bal.position.y + 1.5; az = bal.position.z + cos(bal.rotation.y) * 4; k = 1 - Math.exp(-dt * 3.2); }
  else if (modo === 'corte') { const d = larg < 1 ? 10.5 : 8.2; x = POVO.x + 1.5; z = POVO.z + d; y = chao(POVO.x, POVO.z) + 3.3; ax = POVO.x; ay = y - 1.6; az = POVO.z; k = 1 - Math.exp(-dt * 4); }
  else { const al2 = D.some(d => d.mau && hypot(d.x - P.x, d.z - P.z) < 20) ? 3.5 : 0; camD += ((larg < 1 ? 13 : 10.5) * (.5 + .5 * P.s) + al2 - camD) * min(1, dt * 2); let d = camD; ax = P.x; ay = P.y + 1.9 * P.s; az = P.z; const ci = cos(camI); for (let i = 0; i < 12; i++) { x = P.x - sin(camA) * ci * d; z = P.z - cos(camA) * ci * d; if (hypot(x - CASA.x, z - CASA.z) > 8.2) break; d *= .88; } y = max(P.y + 1.6 * P.s + sin(camI) * d, chao(x, z) + 1.2); }
  const c = camera; if (!c.a) c.a = { x: ax, y: ay, z: az }, c.p = { x, y, z };
  c.p.x += (x - c.p.x) * k; c.p.y += (y - c.p.y) * k; c.p.z += (z - c.p.z) * k; c.a.x += (ax - c.a.x) * k * 1.0; c.a.y += (ay - c.a.y) * k; c.a.z += (az - c.a.z) * k;
  tremor = max(0, tremor - dt); const tr = calmo ? 0 : tremor * .5; cam.position.set(c.p.x + al(-tr, tr), c.p.y + al(-tr, tr), c.p.z); cam.lookAt(c.a.x, c.a.y, c.a.z); for (const o of soltos) o.m.visible = !tampa(o.x, o.z, o.r); ceu.position.copy(cam.position); longe.position.set(cam.position.x * .8, 0, cam.position.z * .8);
}

let ultN = -1, tFogo = 0;
function passo(dt) {
  uT.value += dt; quadro++; ns = 0; const t = uT.value;
  for (const n in fx) if (fx[n] > 0) fx[n] -= dt;
  if (txtFx) { txtFx.t -= dt; if (txtFx.n) $('toast').lastChild.style.transform = `scaleX(${max(0, txtFx.t / txtFx.T).toFixed(3)})`; if (txtFx.t <= 0) { txtFx = null; $('toast').hidden = true; } }
  uArco.value += ((tem('arcoiris') ? 1 : 0) - uArco.value) * min(1, dt * 3); clareia(tem('noite') ? AMB[4] : AMB[lugar], min(1, dt * 1.6)); const n = uEst.value; ambiente(dt);
  if (tem('fogos') && (tFogo -= dt) < 0) { tFogo = .38; puf(P.x + al(-16, 16), P.y + al(9, 17), P.z + al(-16, 16), CORES[floor(random() * 5)], 34, 10, 5, 1.3, .55, 6); Som.plop(); }
  if (modo === 'corte') corte(dt); if (modo === 'voo') voo(dt); else if (modo !== 'livro') jogador(dt); if (modo !== 'livro') { docinhos(dt); surpresas(dt); } baleiaVive(dt); rebanho(dt); coisas(dt); tomates(dt); if (modo === 'cozinha') cozinha(dt);
  povo.forEach((m, i) => { m.position.y = chao(m.position.x, m.position.z) + abs(sin(t * (ouro ? 5 : 3.4) + i)) * .35; m.rotation.z = sin(t * 3 + i) * .08; });
  if (modo !== 'corte') { const y = chao(POVO.x, POVO.z); faca.visible = luz.visible = !ouro; faca.position.set(POVO.x, y + 2.6 + sin(t * 2) * .25, POVO.z); faca.rotation.set(0, t * 1.5, .3); if (!ouro && modo === 'jogo' && hypot(P.x - POVO.x, P.z - POVO.z) < 2 && P.y < y + 1.5) comecaCorte(); } else { luz.visible = false; faca.visible = passoC < 3; }
  luz.scale.x = luz.scale.z = 1 + sin(t * 3) * .1;
  for (let i = 0; i < NP; i++) { const p = PT[i]; if (p.v > 0) { p.v -= dt; p.y -= p.g * dt; pp[i * 3] += p.x * dt; pp[i * 3 + 1] += p.y * dt; pp[i * 3 + 2] += p.z * dt; ps[i] = p.v > 0 ? p.s * min(1, p.v / p.t * 2) : 0; } } for (const a of ['position', 'color', 'aS']) pg.attributes[a].needsUpdate = true;
  faz(TOM[0].g.position.x, TOM[0].g.position.y, TOM[0].g.position.z, .9); faz(TOM[1].g.position.x, TOM[1].g.position.y, TOM[1].g.position.z, .9); povo.forEach(m => faz(m.position.x, m.position.y, m.position.z, .55)); sombra.count = ns; sombra.instanceMatrix.needsUpdate = true;
  nuvens.rotation.y += dt * .006; if (nasceu !== ultN) { ultN = nasceu; $('n').textContent = nasceu.toLocaleString('pt-BR'); }
  camera(dt);
}

if (lugar) vaiPara(lugar); for (let i = 0; i < 70; i++) novaVaca(true); $('sn').textContent = sementes; retrato(); sacola(); somB();
// acesso para testes: velocidade, qualidade e estado
self.jogo = { ms: 0, passo, ren, P, D, V, fx, get modo() { return modo; }, get quem() { return quem; }, get qual() { return { esq, teto, ms: jogo.ms, tri: ren.info.render.triangles, des: ren.info.render.calls }; }, get sementes() { return sementes; }, REB, PR, PA, uni, abre, comecaVoo, vaiPara, caiPresente, get lugar() { return lugar; }, set nPr(v) { nPr = v; }, desenha: () => ren.render(cena, cam) };
let antes = performance.now();
ren.setAnimationLoop(agora => { const ms = agora - antes; antes = agora; passo(min(.05, max(.001, ms / 1000))); ren.render(cena, cam); if (!document.hidden) qualidade(ms); });
}
