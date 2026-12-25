// Sons feitos na hora, sem nenhum arquivo de áudio.
const Som = (() => {
  let ac, out, mudo = false, tom = 1, passo = 0, prox = 0, ultimoMu = 0;
  const nota = (f, dur = .15, tipo = 'sine', vol = .2, ate = f, quando = 0) => {
    if (!ac || mudo) return;
    const t = Math.max(ac.currentTime, quando || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + dur + .02);
  };
  const seq = (fs, d, tipo, vol) => fs.forEach((f, i) => ac && nota(f, d * 1.8, tipo, vol, f, ac.currentTime + i * d));
  const mel = [523, 0, 659, 784, 0, 659, 880, 0, 784, 0, 659, 523, 587, 0, 392, 0, 440, 0, 523, 659, 0, 523, 784, 0, 659, 587, 523, 0, 523, 0, 0, 0];
  const bx = [131, 131, 175, 196, 110, 131, 175, 131];
  setInterval(() => {
    if (!ac || mudo || ac.state !== 'running') return;
    if (prox < ac.currentTime) prox = ac.currentTime + .05;
    while (prox < ac.currentTime + .3) {
      const m = mel[passo % 32];
      if (m) nota(m * tom, .22, 'triangle', .05, m * tom, prox);
      if (passo % 4 === 0) nota(bx[(passo / 4 | 0) % 8] * tom, .3, 'sine', .1, bx[(passo / 4 | 0) % 8] * tom, prox);
      passo++; prox += .19;
    }
  }, 120);
  return {
    ligar() {
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          out = ac.createDynamicsCompressor(); out.connect(ac.destination);
        }
        ac.resume();
      } catch { ac = null; }
    },
    pausar(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    get mudo() { return mudo; },
    set mudo(v) { mudo = v; if (v) try { speechSynthesis.cancel(); } catch { } },
    set tom(v) { tom = v; },
    baleia() { [[180, 420, 0], [420, 260, .7], [300, 620, 1.3]].forEach(([f, g, d]) => ac && nota(f, .95, 'sine', .22, g, ac.currentTime + d)); },
    quac() { nota(520, .13, 'sawtooth', .07, 330); },
    pulo() { nota(300, .2, 'sine', .2, 720); },
    boing() { nota(180, .32, 'triangle', .3, 760); },
    pegar() { seq([880, 1320], .06, 'sine', .15); },
    clique() { nota(620, .08, 'triangle', .2, 820); },
    mu(forca) {
      if (!ac || mudo || (!forca && ac.currentTime - ultimoMu < .22)) return;
      ultimoMu = ac.currentTime;
      const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), k = .85 + Math.random() * .7;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(130 * k, t);
      o.frequency.linearRampToValueAtTime(185 * k, t + .16);
      o.frequency.linearRampToValueAtTime(110 * k, t + .7);
      f.type = 'lowpass'; f.Q.value = 5;
      f.frequency.setValueAtTime(260, t);
      f.frequency.linearRampToValueAtTime(900, t + .2);
      f.frequency.linearRampToValueAtTime(320, t + .7);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.14, t + .08);
      g.gain.linearRampToValueAtTime(0, t + .74);
      o.connect(f).connect(g).connect(out);
      o.start(t); o.stop(t + .76);
    },
    rir() { [0, 1, 2, 3, 4].forEach(i => ac && nota(520 - i * 30, .1, 'triangle', .25, 380 - i * 20, ac.currentTime + i * .12)); },
    fogo() { nota(90, .9, 'sawtooth', .16, 420); },
    plop() { nota(500, .16, 'sine', .3, 140); },
    mexe() { nota(200 + Math.random() * 200, .12, 'sine', .15, 420); },
    tcharam() { seq([523, 659, 784, 1047, 1319], .09, 'triangle', .2); },
    comer() { [0, .13, .26].forEach(d => ac && nota(240, .09, 'square', .1, 120, ac.currentTime + d)); },
    // Fala o nome das coisas em voz alta, para quem ainda está aprendendo a ler.
    falar(txt) {
      if (mudo) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(txt);
        u.lang = 'pt-BR'; u.pitch = 1.35; u.rate = .95;
        speechSynthesis.speak(u);
      } catch { }
    }
  };
})();
