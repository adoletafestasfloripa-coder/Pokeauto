'use strict';
// Sons sintetizados (sem arquivos) e uma música chiptune simples em loop.
const AUDIO = (() => {
  let ac = null, master, sfxBus, musBus;
  const cfg = { som: true, musica: true, volSom: 0.7, volMus: 0.35 };

  function ctx() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.connect(ac.destination);
        sfxBus = ac.createGain(); sfxBus.connect(master);
        musBus = ac.createGain(); musBus.connect(master);
        // eco suave na música: dá corpo ao sintetizador sem precisar de arquivos
        const eco = ac.createDelay(1), volta = ac.createGain(), abafa = ac.createBiquadFilter(), saida = ac.createGain();
        eco.delayTime.value = 0.27; volta.gain.value = 0.3; abafa.type = 'lowpass'; abafa.frequency.value = 2200; saida.gain.value = 0.32;
        musBus.connect(eco); eco.connect(abafa); abafa.connect(volta).connect(eco); abafa.connect(saida).connect(master);
        aplicarVol();
      } catch { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function aplicarVol() {
    if (!ac) return;
    sfxBus.gain.value = cfg.som ? cfg.volSom : 0;
    musBus.gain.value = cfg.musica ? cfg.volMus * 0.9 : 0;
  }

  function tom(freq, dur = 0.08, tipo = 'square', vol = 0.08, quando = 0, slide = 0, bus) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + quando;
    const o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function ruido(dur = 0.15, vol = 0.1, quando = 0, filtro = 1200) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + quando;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro;
    const g = a.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(sfxBus); s.start(t);
  }

  let pitchFichas = 0;
  const sfx = {
    clique: () => tom(900, 0.04, 'triangle', 0.06),
    hover: () => tom(1400, 0.02, 'sine', 0.025),
    selecionar: () => { tom(700, 0.05, 'triangle', 0.07); tom(1050, 0.05, 'triangle', 0.05, 0.03); },
    desselecionar: () => tom(520, 0.05, 'triangle', 0.06),
    carta: () => { ruido(0.06, 0.08, 0, 3000); tom(300, 0.04, 'sine', 0.04); },
    fichas: () => { pitchFichas = Math.min(pitchFichas + 1, 24); tom(440 * Math.pow(2, pitchFichas / 12), 0.07, 'square', 0.05); },
    mult: () => { tom(330, 0.1, 'sawtooth', 0.06); tom(660, 0.08, 'square', 0.04, 0.03); },
    xmult: () => { tom(196, 0.22, 'sawtooth', 0.09, 0, 2); tom(392, 0.18, 'square', 0.05, 0.05, 2); },
    moeda: () => { tom(1320, 0.06, 'square', 0.05); tom(1760, 0.12, 'square', 0.05, 0.06); },
    resetPitch: () => { pitchFichas = 0; },
    impacto: (forte) => { ruido(forte ? 0.35 : 0.18, forte ? 0.22 : 0.14, 0, forte ? 900 : 1600); tom(forte ? 90 : 140, 0.25, 'sine', 0.2, 0, 0.5); },
    fogo: () => { ruido(0.3, 0.12, 0, 2500); tom(200, 0.25, 'sawtooth', 0.04, 0, 1.6); },
    agua: () => { for (let i = 0; i < 4; i++) tom(600 + Math.random() * 600, 0.07, 'sine', 0.05, i * 0.04, 0.6); },
    planta: () => { ruido(0.2, 0.06, 0, 5000); tom(880, 0.12, 'triangle', 0.04, 0, 1.3); },
    psiquico: () => { tom(500, 0.35, 'sine', 0.07, 0, 2); tom(750, 0.35, 'sine', 0.05, 0.05, 1.5); },
    evolucao: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tom(f, 0.16, 'square', 0.06, i * 0.09)),
    vitoria: () => [523, 659, 784, 1047].forEach((f, i) => tom(f, 0.22, 'triangle', 0.09, i * 0.12)),
    fanfarra: () => [392, 392, 392, 523, 659, 784, 1047].forEach((f, i) => tom(f, i < 3 ? 0.1 : 0.25, 'square', 0.07, [0, .12, .24, .4, .55, .7, .85][i])),
    derrota: () => [392, 330, 262, 196].forEach((f, i) => tom(f, 0.3, 'triangle', 0.08, i * 0.22)),
    chefe: () => { tom(110, 0.5, 'sawtooth', 0.08, 0, 0.7); tom(117, 0.5, 'sawtooth', 0.06, 0.05, 0.7); },
    comprar: () => { tom(880, 0.07, 'square', 0.05); tom(1320, 0.12, 'square', 0.05, 0.07); },
    erro: () => tom(160, 0.15, 'square', 0.06),
    abrir: () => { ruido(0.25, 0.1, 0, 4000); [660, 880, 1100].forEach((f, i) => tom(f, 0.1, 'triangle', 0.05, 0.1 + i * 0.06)); },
    captura: () => { [0, .25, .5].forEach((q) => tom(300, 0.1, 'square', 0.05, q)); tom(880, 0.3, 'triangle', 0.08, 0.85); tom(1175, 0.4, 'triangle', 0.08, 1.0); },
    nivel: () => [784, 988, 1175, 1568].forEach((f, i) => tom(f, 0.12, 'triangle', 0.07, i * 0.07)),
    corte: () => { ruido(0.08, 0.1, 0, 7000); tom(1600, 0.08, 'sawtooth', 0.03, 0, 0.4); },
    critico: () => { tom(880, 0.08, 'square', 0.07); tom(1320, 0.16, 'square', 0.07, 0.07); ruido(0.2, 0.12, 0.02, 3000); },
    nocaute: () => { ruido(0.6, 0.25, 0, 700); tom(70, 0.7, 'sine', 0.25, 0, 0.4); [1047, 1319, 1568].forEach((f, i) => tom(f, 0.2, 'triangle', 0.06, 0.25 + i * 0.08)); },
    contra: () => { tom(240, 0.12, 'sawtooth', 0.06, 0, 0.5); ruido(0.15, 0.1, 0.08, 1400); },
    chamas: () => { ruido(0.5, 0.12, 0, 1800); tom(150, 0.4, 'sawtooth', 0.04, 0, 2.5); },
    efetivo: () => { tom(660, 0.08, 'square', 0.06); tom(990, 0.18, 'square', 0.06, 0.08); },
    rasgar: () => { ruido(0.35, 0.16, 0, 5000); ruido(0.2, 0.1, 0.12, 2500); },
    conquista: () => { [784, 988, 1175, 1568, 1976].forEach((f, i) => tom(f, 0.22, 'triangle', 0.07, i * 0.08)); tom(392, 0.6, 'square', 0.04, 0.1); ruido(0.5, 0.05, 0.3, 8000); },
    desmaio: () => { tom(600, 0.5, 'square', 0.05, 0, 0.2); ruido(0.3, 0.08, 0.3, 800); },
    enviar: () => { ruido(0.2, 0.08, 0, 3000); tom(400, 0.1, 'square', 0.05, 0.1); tom(800, 0.2, 'triangle', 0.06, 0.2); },
    lancar: () => { ruido(0.35, 0.08, 0, 2500); tom(600, 0.3, 'sine', 0.04, 0, 0.5); },
    sugar: () => { tom(900, 0.5, 'sawtooth', 0.05, 0, 0.25); ruido(0.4, 0.08, 0.05, 1500); },
    balanco: (i) => { tom(180 + i * 30, 0.06, 'square', 0.08); ruido(0.05, 0.06, 0.02, 2000); },
    escapa: () => { ruido(0.3, 0.2, 0, 3000); tom(700, 0.2, 'square', 0.06, 0, 0.4); tom(300, 0.3, 'triangle', 0.05, 0.15, 0.6); },
    condicao: () => { ruido(0.4, 0.14, 0, 900); tom(330, 0.25, 'sawtooth', 0.06, 0, 0.5); tom(220, 0.35, 'square', 0.04, 0.15, 0.6); },
    carga: () => { tom(180, 0.5, 'sawtooth', 0.04, 0, 1.8); tom(90, 0.5, 'square', 0.03, 0.05, 1.5); },
    status: () => { tom(520, 0.08, 'square', 0.05); tom(390, 0.1, 'square', 0.05, 0.07); tom(260, 0.18, 'triangle', 0.06, 0.14); },
    resistido: () => { tom(300, 0.12, 'triangle', 0.06); tom(220, 0.2, 'triangle', 0.06, 0.1); },
  };

  // ---- Música: várias faixas (menu, jornada, batalha, líder, captura) ----
  const _ = null;
  const C = (r) => [r, r + 4, r + 7], Cm = (r) => [r, r + 3, r + 7], C7 = (r) => [r, r + 4, r + 7, r + 11], Cm7 = (r) => [r, r + 3, r + 7, r + 10];
  const FAIXAS = {
    // abertura: fanfarra heroica em ré, cheia de bateria
    abertura: { bpm: 126, acordes: [C(50), C(46), C(48), C(50)], arpejo: 'sobe', timbre: 'square', baixo: 'oitavas', bateria: 'epica', volMel: 0.04, pad: true,
      mel: [74, _, 74, 74, 81, _, _, 79, 77, _, 76, _, 74, _, _, _, 70, _, 74, 77, 82, _, 81, _, 79, _, 78, _, 76, _, 78, _] },
    menu: { bpm: 84, acordes: [C7(53), Cm7(57), Cm7(50), C7(46)], arpejo: 'sobe', timbre: 'triangle', baixo: 'longo', bateria: 'leve', volMel: 0.05,
      mel: [72, _, 76, _, 74, 72, _, 69, 72, _, _, _, 69, _, 67, _, 69, _, 72, _, 74, _, 76, 77, 76, _, 74, _, 72, _, _, _] },
    jornada: { bpm: 104, acordes: [Cm(57), C(53), C(48), C(55)], arpejo: 'pula', timbre: 'triangle', baixo: 'longo', bateria: 'leve', volMel: 0.05,
      mel: [76, _, 72, 74, 76, _, 79, 76, 77, _, 74, 72, 74, _, _, _, 72, _, 69, 71, 72, _, 76, 74, 74, _, 71, 72, 74, _, _, _] },
    batalha: { bpm: 132, acordes: [Cm(57), C(53), C(55), Cm(52)], arpejo: 'pula', timbre: 'square', baixo: 'oitavas', bateria: 'forte', volMel: 0.035,
      mel: [69, _, 72, 74, 76, _, 74, 72, 71, _, 72, 74, 76, _, 79, _, 77, _, 76, 74, 72, _, 71, 72, 69, _, _, _, 64, _, 67, _] },
    lider: { bpm: 148, acordes: [Cm(50), C(46), C(48), C(45)], arpejo: 'sobe', timbre: 'square', baixo: 'oitavas', bateria: 'epica', volMel: 0.04,
      mel: [74, 73, 74, 77, 76, 74, 73, _, 74, _, 77, 79, 81, _, 79, 77, 76, _, 74, 73, 70, _, 73, _, 74, _, _, _, 69, 70, 73, _] },
    captura: { bpm: 96, acordes: [Cm(52), C(48), Cm(52), C(47)], arpejo: 'sobe', timbre: 'triangle', baixo: 'longo', bateria: 'tique', volMel: 0.045,
      mel: [_, _, 76, _, _, _, 79, _, _, _, 78, _, 76, _, _, _, _, _, 74, _, _, _, 76, _, 71, _, _, _, _, _, _, _] },
  };
  let musTimer = null, passoMus = 0, proxTempo = 0, fatorTempo = 1, faixa = 'menu', proxFaixa = null;
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function bumbo(t) { const a = ac; const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; const q = a.currentTime + t; o.frequency.setValueAtTime(130, q); o.frequency.exponentialRampToValueAtTime(45, q + 0.12); g.gain.setValueAtTime(0.18, q); g.gain.exponentialRampToValueAtTime(0.0001, q + 0.16); o.connect(g).connect(musBus); o.start(q); o.stop(q + 0.2); }
  function ruidoMus(dur, vol, t, filtro) { const a = ac; const q = a.currentTime + t; const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = filtro; const g = a.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(musBus); s.start(q); }
  // voz da melodia: duas ondas levemente desafinadas (coro), ataque e soltura macios
  function voz(freq, dur, tipo, vol, t) {
    const a = ac, q = a.currentTime + t;
    const g = a.createGain(), f = a.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = tipo === 'sine' || tipo === 'triangle' ? 7000 : 2800;
    g.gain.setValueAtTime(0.0001, q); g.gain.linearRampToValueAtTime(vol, q + 0.018);
    g.gain.setValueAtTime(vol * 0.75, q + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, q + dur);
    for (const d of [-7, 7]) { const o = a.createOscillator(); o.type = tipo; o.frequency.value = freq; o.detune.value = d; o.connect(f); o.start(q); o.stop(q + dur + 0.05); }
    f.connect(g).connect(musBus);
  }
  // fundo: o acorde inteiro sustentado, entrando devagar
  function fundo(notas, dur, t, vol) {
    const a = ac, q = a.currentTime + t;
    for (const n of notas) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.value = hz(n);
      g.gain.setValueAtTime(0.0001, q); g.gain.linearRampToValueAtTime(vol, q + Math.min(0.5, dur * 0.3));
      g.gain.setValueAtTime(vol, q + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, q + dur);
      o.connect(g).connect(musBus); o.start(q); o.stop(q + dur + 0.05);
    }
  }
  function agendar() {
    const a = ac; if (!a) return;
    // a aba ficou escondida (o relógio andou sem agendar): recomeça do agora, sem despejar notas atrasadas
    if (proxTempo < a.currentTime - 0.1) proxTempo = a.currentTime + 0.05;
    while (proxTempo < a.currentTime + 0.3) {
      if (proxFaixa && passoMus % 8 === 0) { faixa = proxFaixa; proxFaixa = null; passoMus = 0; }
      const F = FAIXAS[faixa];
      const col = 60 / F.bpm / 2 / fatorTempo;
      const p = passoMus % 32;
      const acd = F.acordes[Math.floor(passoMus / 8) % F.acordes.length];
      const t = proxTempo - a.currentTime;
      // baixo
      if (F.baixo === 'longo') { if (p % 8 === 0) tom(hz(acd[0] - 12), col * 7.5, 'triangle', 0.12, t, 0, musBus); }
      else if (p % 2 === 0) tom(hz(acd[0] - 12 + (p % 4 === 2 ? 12 : 0)), col * 0.9, 'triangle', 0.13, t, 0, musBus);
      // arpejo
      const idx = F.arpejo === 'sobe' ? p % acd.length : [0, 2, 1, 2][p % 4] % acd.length;
      tom(hz(acd[idx] + (F.arpejo === 'sobe' && p % 8 >= 4 ? 12 : 0)), col * 0.9, faixa === 'menu' ? 'sine' : 'square', faixa === 'menu' ? 0.04 : 0.024, t, 0, musBus);
      // fundo de acordes nas faixas calmas (e na abertura)
      if (p % 8 === 0 && (F.pad ?? (F.bateria === 'leve' || F.bateria === 'tique'))) fundo(acd.map((n) => n + 12), col * 8, t, F.bateria === 'epica' ? 0.016 : 0.022);
      // melodia: sempre; nas faixas calmas a 2ª volta desce uma oitava (mais macia)
      const m = F.mel[p];
      const calma = F.bateria === 'leve' || F.bateria === 'tique';
      if (m) voz(hz(m - (calma && Math.floor(passoMus / 32) % 2 === 1 ? 12 : 0)), col * 1.7, F.timbre, F.volMel * 1.15, t);
      // bateria
      if (F.bateria === 'leve') { if (p % 4 === 2) ruidoMus(0.03, 0.03, t, 6000); }
      else if (F.bateria === 'tique') { if (p % 2 === 0) ruidoMus(0.02, 0.025, t, 8000); if (p % 16 === 0) bumbo(t); }
      else {
        if (p % 4 === 0 || (F.bateria === 'epica' && p % 4 === 3)) bumbo(t);
        if (p % 4 === 2) ruidoMus(0.09, 0.06, t, 1800);
        ruidoMus(0.02, 0.022, t, 8000);
      }
      if (fatorTempo > 1 && p % 2 === 0) tom(hz(acd[0] + 24), col * 0.5, 'square', 0.012, t, 0, musBus);
      proxTempo += col; passoMus++;
    }
  }
  function tocarMusica() {
    if (!ctx() || musTimer) return;
    proxTempo = ac.currentTime + 0.05;
    musTimer = setInterval(agendar, 100);
  }
  function musica(nome) { if (!FAIXAS[nome] || nome === faixa && !proxFaixa) return; proxFaixa = nome; }
  // o navegador só libera o som depois do primeiro toque ou tecla: nessa hora a música começa sozinha
  const liberar = () => { removeEventListener('pointerdown', liberar, true); removeEventListener('keydown', liberar, true); if (ctx()) tocarMusica(); };
  addEventListener('pointerdown', liberar, true); addEventListener('keydown', liberar, true);

  function config(novo) { Object.assign(cfg, novo); aplicarVol(); }
  // Tensão: a música acelera no último ataque
  function tensao(on) { fatorTempo = on ? 1.3 : 1; }
  return { sfx, tocarMusica, config, cfg, ctx, tensao, musica, FAIXAS, tom, ruido };
})();
