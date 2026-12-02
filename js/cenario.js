'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: cenário da arena em pixel art
//  Mesmo pincel do Pokélatro (js/pixelcena.js de lá): cada camada é
//  desenhada pixel a pixel num canvas pequeno (312x176) e ampliada 3x
//  sem borrar. Camadas: fundo (céu, morros, árvores, campo), nuvens que
//  andam, partículas no ar e a folhagem da frente (por cima dos Pokémon).
//  O horário muda com o estágio: dia, entardecer e noite.
// =====================================================================

const CEN_W = 312, CEN_H = 176, CEN_HZ = 47;   // HZ = linha do horizonte

const PALETAS = {
  dia: {
    ceu: ['#5ab4f0', '#6cbcf2', '#80c6f4', '#96d0f6', '#b0dcf8', '#cdeaf6', '#e4f4f0'], astro: ['#fff4b0', '#ffe070'],
    longe: '#86b8a8', longe2: '#b2d6c6', meio: '#5a9a6a', arv: ['#2a6a3a', '#358a42', '#4fb04a'], tronco: '#5a3a22',
    chao: '#6cc456', chao2: '#5cb04a', clareira: '#7fd068', clareira2: '#8edc74', borda: '#56a846',
    agua: '#3a90d8', agua2: '#7cc8f4', pedra: ['#8a8494', '#aaa4b4', '#6a6478'],
    frente: ['#1f5a2e', '#2f7a3c', '#45964a'], nuvem: ['#ffffff', '#dceeff'], flores: ['#ff6a8a', '#ffe060', '#ffffff', '#b08aff'],
    part: 'petala', vinheta: 'rgba(20,40,30,.28)',
  },
  tarde: {
    ceu: ['#5a3a8a', '#8a4a8e', '#b8607e', '#e07a70', '#f6a066', '#ffc47a', '#ffdc9a'], astro: ['#fff0c0', '#ffb060'],
    longe: '#9a6a8a', longe2: '#c08aa0', meio: '#5a5a50', arv: ['#2a3a30', '#3a4e38', '#5a6e40'], tronco: '#3a2418',
    chao: '#82a84a', chao2: '#729840', clareira: '#98b858', clareira2: '#a8c462', borda: '#6a8c3c',
    agua: '#c07a8a', agua2: '#ffbc9a', pedra: ['#8a6a74', '#b08a90', '#6a4a58'],
    frente: ['#1e2e1e', '#2c3e26', '#40522e'], nuvem: ['#ffd8b8', '#e8a0a0'], flores: ['#ff8a6a', '#ffd060', '#fff0d0', '#ff6a9a'],
    part: 'brilho', vinheta: 'rgba(60,20,40,.32)',
  },
  noite: {
    ceu: ['#070a26', '#0c1238', '#121a4c', '#1a2660', '#243474', '#30448a', '#3e5698'], astro: ['#f4f0ff', '#d0c8f4'],
    longe: '#2a2e5e', longe2: '#3e4278', meio: '#1c2c3a', arv: ['#0e2220', '#16322a', '#20443a'], tronco: '#1a1414',
    chao: '#2e6a4e', chao2: '#286046', clareira: '#367a5a', clareira2: '#3e8664', borda: '#245a42',
    agua: '#22307a', agua2: '#5a78d0', pedra: ['#4a4a6a', '#6a6a8a', '#34344e'],
    frente: ['#0a1814', '#12241c', '#1a3426'], nuvem: ['#4a4e86', '#363a6a'], flores: ['#8a9aff', '#ffe9a0', '#c8d0ff', '#b08aff'],
    part: 'vagalume', vinheta: 'rgba(0,0,20,.45)',
  },
};

// ---------- pincel (igual ao do Pokélatro, com largura própria) ----------
function pincelCena(x, W) {
  const P = {
    ret: (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); },
    px: (a, b, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), 1, 1); },
    elipse: (cx, cy, rx, ry, c) => {
      x.fillStyle = c;
      for (let y = -ry; y <= ry; y++) {
        const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
        x.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
      }
    },
    circ: (cx, cy, r, c) => P.elipse(cx, cy, r, r, c),
    tri: (cx, topo, base, larg, c) => { const h = base - topo; for (let y = 0; y <= h; y++) { const w = (larg * y) / Math.max(1, h); P.ret(cx - w, topo + y, w * 2 + 1, 1, c); } },
    faixas: (cores, y0, y1) => { const n = cores.length, h = (y1 - y0) / n; cores.forEach((c, i) => P.ret(0, y0 + i * h, W, h + 1, c)); },
    rnd: (seed) => { let s = (seed | 0) * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); },
    morros: (base, alt, ondas, cor, crista) => {
      for (let X = 0; X < W; X++) {
        let h = alt;
        ondas.forEach(([n, a, f]) => { h += Math.sin((X / W) * Math.PI * 2 * n + f) * a; });
        P.ret(X, base - h, 1, h + 2, cor);
        if (crista) P.ret(X, base - h, 1, 1, crista);
      }
    },
    nuvem: (cx, cy, s, c, sombra) => {
      P.elipse(cx, cy, 13 * s, 4 * s, c); P.elipse(cx + 10 * s, cy - 3 * s, 9 * s, 5 * s, c); P.elipse(cx - 10 * s, cy + 1 * s, 7 * s, 3 * s, c);
      if (sombra) P.ret(cx - 18 * s, cy + 3 * s, 36 * s, 1, sombra);
    },
    pinheiro: (cx, base, h, escuro, medio, claro, tronco) => {
      const n = Math.max(3, Math.round(h / 9));
      for (let k = 0; k < n; k++) {
        const topo = base - h + (k * h * 0.72) / n, alt = h * 0.36, larg = h * 0.17 * (1 + k * 0.5);
        for (let y = 0; y < alt; y++) {
          const w = Math.max(1, (larg * y) / alt);
          P.ret(cx - w, topo + y, w * 2 + 1, 1, escuro);
          P.ret(cx - w, topo + y, Math.max(1, w * 0.9), 1, medio);
          if (y > 1) P.ret(cx - w + 1, topo + y, Math.max(1, w * 0.35), 1, claro);
        }
      }
      P.ret(cx - Math.max(1, h * 0.04), base - 2, Math.max(2, h * 0.08), Math.max(3, h * 0.12), tronco);
    },
    arvore: (cx, base, r, escuro, medio, claro, tronco) => {
      P.ret(cx - Math.max(1, r * 0.15), base - r * 0.9, Math.max(2, r * 0.3), r * 0.9, tronco);
      P.circ(cx, base - r * 1.4, r, escuro); P.circ(cx - r * 0.25, base - r * 1.55, r * 0.8, medio); P.circ(cx - r * 0.45, base - r * 1.75, r * 0.38, claro);
      P.circ(cx + r * 0.7, base - r * 1.15, r * 0.6, escuro); P.circ(cx - r * 0.8, base - r * 1.1, r * 0.55, medio);
    },
    coqueiro: (cx, base, h, folha, folha2, tronco) => {
      for (let y = 0; y < h; y++) P.ret(cx + Math.sin(y / h * 1.6) * 3, base - y, 2, 1, y % 3 ? tronco : '#8a5a2a');
      const tx = cx + Math.sin(1.6) * 3, ty = base - h;
      [[-1, -0.3], [1, -0.3], [-0.8, 0.5], [0.8, 0.5], [0, -0.9]].forEach(([dx, dy], i) => {
        for (let k = 0; k < 9; k++) P.ret(tx + dx * k, ty + dy * k + k * k * 0.12, 2, 1, i % 2 ? folha : folha2);
      });
    },
    cristal: (cx, base, h, c) => { P.tri(cx, base - h, base, h * 0.22, c); P.ret(cx - 1, base - h + 2, 1, h * 0.6, '#ffffff'); },
    tufo: (cx, base, c, claro) => { P.ret(cx, base - 2, 1, 2, c); P.ret(cx + 1, base - 3, 1, 3, claro); P.ret(cx + 2, base - 2, 1, 2, c); },
    flor: (cx, cy, c) => { P.px(cx, cy - 1, c); P.px(cx - 1, cy, c); P.px(cx + 1, cy, c); P.px(cx, cy + 1, c); P.px(cx, cy, '#fff6a0'); },
    pedra: (cx, cy, rx, ry, [base, luz, sombra]) => {
      P.elipse(cx, cy + 1, rx, ry, sombra); P.elipse(cx, cy, rx, ry, base); P.elipse(cx - rx * 0.3, cy - ry * 0.4, rx * 0.4, Math.max(1, ry * 0.4), luz);
    },
  };
  return P;
}

function canvasCena(W, H, desenhar) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  desenhar(pincelCena(x, W));
  return cv.toDataURL();
}

// ---------- fundo: céu, horizonte e o campo ----------
// parte 'ceu' = céu, morros e árvores do horizonte (essa camada tem paralaxe)
// parte 'chao' = o campo da luta (fica parado para os Pokémon pisarem nele)
function desenharFundo(P, C, parte) {
  const W = CEN_W, H = CEN_H, HZ = CEN_HZ;
  const r = P.rnd(7);
  if (parte === 'ceu') {
  P.faixas(C.ceu, 0, HZ);
  P.ret(0, HZ - 1, W, 10, C.chao);
  if (C === PALETAS.noite) {
    for (let k = 0; k < 70; k++) P.px(r() * W, r() * (HZ - 8), ['#ffffff', '#c8c0ff', '#fff6c0'][k % 3]);
    P.circ(252, 14, 8, C.astro[1]); P.circ(250, 13, 7, C.astro[0]); P.circ(254, 11, 2, C.astro[1]);
  } else {
    P.circ(252, 16, 13, 'rgba(255,240,180,.25)');
    P.circ(252, 16, 9, C.astro[1]); P.circ(251, 15, 7, C.astro[0]);
  }
  // morros distantes e mais perto
  P.morros(HZ - 2, 9, [[2, 4, 0.4], [5, 2, 1.3]], C.longe, C.longe2);
  const T = C.tema || {};
  if (T.mar) {   // praia: o mar no horizonte e coqueiros
    P.ret(0, HZ - 7, W, 9, C.agua);
    for (let k = 0; k < 30; k++) P.ret(r() * W, HZ - 6 + r() * 7, 4 + r() * 6, 1, C.agua2);
    for (let k = 0; k < 7; k++) P.coqueiro(k * 48 + r() * 20, HZ + 4, 16 + r() * 8, C.arv[1], C.arv[2], C.tronco);
    return;
  }
  P.morros(HZ, 4, [[3, 3, 2.1], [7, 1, 0.2]], C.meio);
  if (T.piso) {   // ginásio: arquibancada com torcida
    for (let fila = 0; fila < 4; fila++) {
      P.ret(0, HZ - 14 + fila * 4, W, 4, fila % 2 ? '#5a4a6a' : '#4a3a5a');
      for (let X = (fila % 2) * 3; X < W; X += 6) P.ret(X, HZ - 14 + fila * 4, 2, 2, ['#ff6a7a', '#ffcf3a', '#7ac8ff', '#8dff9b'][(X + fila) % 4]);
    }
    P.ret(0, HZ + 1, W, 2, '#2a1d4a');
    return;
  }
  // linha de árvores (ou cristais) no horizonte
  for (let k = 0; k < 40; k++) {
    const cx = k * 8 + r() * 5;
    if (T.cristais) { P.cristal(cx, HZ + 3, 8 + r() * 10, C.flores[k % C.flores.length]); continue; }
    if (k % 5 === 2) P.arvore(cx, HZ + 3, 4 + r() * 2, C.arv[0], C.arv[1], C.arv[2], C.tronco);
    else {
      const h = 9 + r() * 8;
      P.pinheiro(cx, HZ + 3, h, C.arv[0], C.arv[1], C.arv[2], C.tronco);
      if (T.neve) { P.ret(cx - 1, HZ + 3 - h, 3, 2, '#ffffff'); P.ret(cx - 2, HZ + 3 - h * 0.6, 5, 1, '#ffffff'); }
    }
  }
  if (T.lava) for (let k = 0; k < 6; k++) { const cx = k * 55 + r() * 30; P.tri(cx, HZ - 16, HZ + 2, 9, '#2a1a1e'); P.ret(cx - 1, HZ - 16, 3, 3, '#ff6a1a'); }
  return;
  }
  // campo com listras em perspectiva (mais juntas perto do horizonte)
  P.ret(0, HZ + 2, W, H - HZ, C.chao);
  for (let k = 1; k <= 26; k++) {
    const y = HZ + 1 + (H - HZ) * Math.pow(k / 26, 1.6);
    const per = 6 + y / 7, larg = 2 + y / 28, off = (k * 5) % per;
    for (let X = -off; X < W; X += per) P.ret(X, y, larg, 1, C.chao2);
  }
  // clareira onde acontece a luta (grama mais clara, borda pontilhada)
  P.elipse(156, 114, 148, 52, C.borda);
  P.elipse(156, 114, 145, 50, C.clareira);
  for (let k = 0; k < 220; k++) {
    const a = r() * Math.PI * 2, d = 0.86 + r() * 0.16;
    P.px(156 + Math.cos(a) * 145 * d, 114 + Math.sin(a) * 50 * d, k % 2 ? C.chao : C.clareira2);
  }
  for (let k = 1; k <= 14; k++) {
    const y = 66 + 96 * Math.pow(k / 14, 1.3);
    const meia = 145 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 114) / 50, 2))) * 0.9;
    for (let X = 156 - meia + (k * 7) % 11; X < 156 + meia; X += 10 + y / 9) P.ret(X, y, 2 + y / 40, 1, C.clareira2);
  }
  const T = C.tema || {};
  if (T.piso) {   // ginásio: tábuas de madeira e a marcação da arena
    for (let y = HZ + 4; y < H; y += 4) {
      P.ret(0, y, W, 1, C.chao2);
      for (let X = ((y / 4) % 3) * 13; X < W; X += 40) P.ret(X, y - 3, 1, 3, C.chao2);
    }
    P.elipse(156, 114, 30, 10, '#ffffff'); P.elipse(156, 114, 28, 9, C.clareira);
    P.ret(6, 113, W - 12, 2, '#ffffff');
  }
  if (T.lava) {   // rachaduras de lava no chão
    for (let k = 0; k < 14; k++) {
      let x0 = r() * W, y0 = HZ + 10 + r() * (H - HZ - 20);
      for (let s = 0; s < 8; s++) { const x1 = x0 + (r() - 0.5) * 12, y1 = y0 + r() * 4; P.ret(Math.min(x0, x1), y0, Math.abs(x1 - x0) + 1, 1, s % 2 ? '#ff6a1a' : '#ffb030'); x0 = x1; y0 = y1; }
    }
  }
  if (T.cristais) for (let k = 0; k < 12; k++) {
    const X = k < 6 ? 6 + r() * 40 : W - 46 + r() * 40, Y = HZ + 20 + r() * (H - HZ - 30);
    P.cristal(X, Y, 6 + r() * 8, C.flores[k % C.flores.length]);
  }
  // lagoa à esquerda, com taboas (lava no vulcão, gelo na neve)
  P.elipse(30, 66, 27, 8, C.borda);
  P.elipse(30, 65, 25, 7, C.agua);
  P.ret(14, 63, 10, 1, C.agua2); P.ret(30, 66, 14, 1, C.agua2); P.ret(20, 68, 6, 1, C.agua2);
  [[8, 62], [11, 60], [50, 61], [53, 63], [47, 59]].forEach(([cx, cy]) => {
    P.ret(cx, cy - 6, 1, 7, C.arv[1]); P.ret(cx, cy - 8, 1, 3, C.tronco);
  });
  // árvores grandes nas laterais
  P.pinheiro(300, 84, 40, C.arv[0], C.arv[1], C.arv[2], C.tronco);
  P.arvore(282, 74, 11, C.arv[0], C.arv[1], C.arv[2], C.tronco);
  P.arvore(8, 92, 13, C.arv[0], C.arv[1], C.arv[2], C.tronco);
  if (!T.piso) {
    // caminho de pedrinhas contornando a clareira
    for (let k = 0; k < 64; k++) {
      const a = k / 64 * Math.PI * 2;
      if (Math.sin(a) > 0.55) continue;                     // a frente fica aberta
      const x = 156 + Math.cos(a) * 150, y = 114 + Math.sin(a) * 54;
      if (y < HZ + 6) continue;
      P.elipse(x, y, 2.4, 1.1, C.pedra[2]); P.elipse(x, y - 0.5, 2, 0.8, C.pedra[1]);
    }
    // cerca de madeira perto da lagoa
    for (let k = 0; k < 6; k++) {
      const x = 58 + k * 6, y = 74 + k * 0.6;
      P.ret(x, y - 6, 2, 7, '#2a1d4a'); P.ret(x, y - 6, 1, 6, '#a8743e');
      if (k < 5) { P.ret(x + 1, y - 5, 6, 1, '#c08a52'); P.ret(x + 1, y - 2, 6, 1, '#8a5a2a'); }
    }
    // placa com a Poké Bola
    P.ret(24, 134, 2, 10, '#2a1d4a'); P.ret(18, 126, 14, 9, '#2a1d4a'); P.ret(19, 127, 12, 7, '#c08a52');
    P.circ(25, 130, 2.5, '#e2384e'); P.ret(22, 130, 7, 1, '#2a1d4a'); P.px(25, 131, '#ffffff');
    // tronco caído e cogumelos
    P.ret(250, 146, 22, 6, '#2a1d4a'); P.ret(251, 147, 20, 4, '#7a5230'); P.ret(251, 147, 20, 1, '#9a6a3e');
    P.elipse(271, 149, 3, 3, '#2a1d4a'); P.elipse(271, 149, 2, 2, '#c08a52'); P.px(271, 149, '#7a5230');
    [[246, 152], [276, 151], [40, 160], [292, 92], [12, 96]].forEach(([x, y], i) => {
      P.ret(x, y - 2, 1, 2, '#f4f0e0'); P.elipse(x, y - 3, 2.5, 1.5, i % 2 ? '#e2384e' : '#ffcf3a'); P.px(x - 1, y - 4, '#ffffff');
    });
    // moitas nas bordas do campo
    [[6, 112], [300, 104], [8, 150], [304, 140]].forEach(([x, y]) => {
      P.elipse(x, y, 9, 5, C.arv[0]); P.elipse(x - 2, y - 2, 6, 3, C.arv[1]); P.px(x - 4, y - 3, C.arv[2]); P.flor(x + 3, y - 2, C.flores[0]);
    });
  }
  // pedras, tufos e flores
  [[70, 58, 4, 2], [238, 60, 5, 2], [16, 128, 6, 3], [296, 120, 7, 3], [276, 150, 4, 2], [44, 156, 5, 2]]
    .forEach(([cx, cy, rx, ry]) => P.pedra(cx, cy, rx, ry, C.pedra));
  for (let k = 0; k < 90; k++) {
    const X = r() * W, Y = HZ + 6 + r() * (H - HZ - 8);
    const dentro = Math.pow((X - 156) / 145, 2) + Math.pow((Y - 114) / 50, 2) < 0.8;
    if (dentro && r() < 0.75) continue;
    P.tufo(X, Y, C.chao2, C.borda);
  }
  for (let k = 0; k < 70; k++) {
    const X = r() * W, Y = HZ + 8 + r() * (H - HZ - 10);
    const dentro = Math.pow((X - 156) / 145, 2) + Math.pow((Y - 114) / 50, 2) < 0.85;
    if (dentro && r() < 0.85) continue;
    P.flor(X, Y, C.flores[k % C.flores.length]);
  }
}

// ---------- frente: folhagem que fica por cima dos Pokémon ----------
function desenharFrente(P, C) {
  const W = CEN_W, H = CEN_H;
  const [f0, f1, f2] = C.frente;
  // galhos pendurados nos cantos de cima
  P.circ(-4, -2, 20, f0); P.circ(12, -6, 14, f1); P.circ(2, 10, 9, f1); P.circ(16, 2, 6, f2);
  P.circ(W + 4, -2, 22, f0); P.circ(W - 14, -6, 14, f1); P.circ(W - 4, 12, 9, f1); P.circ(W - 18, 2, 6, f2);
  // arbustos nos cantos de baixo
  P.elipse(10, H + 2, 34, 15, f0); P.elipse(2, H - 8, 16, 9, f1); P.elipse(26, H - 6, 11, 6, f1); P.elipse(20, H - 10, 6, 3, f2);
  P.elipse(W - 10, H + 2, 36, 16, f0); P.elipse(W - 2, H - 9, 16, 9, f1); P.elipse(W - 28, H - 6, 12, 6, f1); P.elipse(W - 22, H - 11, 6, 3, f2);
  // grama baixa ao longo da borda de baixo
  for (let X = 0; X < W; X += 2) {
    const h = 2 + ((X * 7) % 5);
    for (let y = 0; y < h; y++) P.ret(X + (y > h / 2 ? 1 : 0), H - y, 1, 1, y > h - 2 ? f2 : f1);
  }
  const r = P.rnd(41);
  for (let k = 0; k < 10; k++) P.flor(r() * W, H - 3 - r() * 3, C.flores[k % C.flores.length]);
}

// Faixa do banco (como o acampamento dos parceiros no Pokélatro): céu, árvores e grama
function desenharBanco(P, C) {
  const W = CEN_W, H = 34;
  P.faixas(C.ceu.slice(2), 0, 16);
  P.morros(16, 4, [[3, 2, 0.5], [7, 1, 1.4]], C.longe, C.longe2);
  const r = P.rnd(61);
  for (let k = 0; k < 44; k++) P.pinheiro(k * 7.3 + r() * 3, 20, 7 + r() * 6, C.arv[0], C.arv[1], C.arv[2], C.tronco);
  P.ret(0, 19, W, H - 19, C.chao);
  for (let y = 21; y < H; y += 3) for (let x = (y % 2) * 5; x < W; x += 11) P.ret(x, y, 4, 1, C.chao2);
  for (let k = 0; k < 40; k++) P.flor(r() * W, 22 + r() * 10, C.flores[k % C.flores.length]);
}

function desenharNuvens(P, C) {
  const r = P.rnd(13);
  for (let k = 0; k < 6; k++) P.nuvem(k * 52 + r() * 20, 8 + r() * 18, 0.7 + r() * 0.5, C.nuvem[0], C.nuvem[1]);
}

// ---------- montar no tabuleiro ----------
// Junta as cores do horário (céu) com as do tema equipado (chão, árvores, lagoa).
// À noite e no entardecer, as cores do tema escurecem junto.
function paletaCom(chave, tema) {
  const base = PALETAS[chave];
  const T = TEMAS[tema] || TEMAS.clareira;
  const f = chave === 'noite' ? 0.55 : chave === 'tarde' ? 0.85 : 1;
  const tom = (c) => (f === 1 ? c : escurecer(c, f));
  const cores = {};
  Object.entries(T.cores).forEach(([k, v]) => { cores[k] = Array.isArray(v) ? v.map(tom) : tom(v); });
  return Object.assign({}, base, cores, { tema: T });
}

const CENA_CACHE = {};
function artesCena(chave, tema = 'clareira', temaBanco = tema) {
  const k = chave + '|' + tema + '|' + temaBanco;
  if (!CENA_CACHE[k]) {
    const C = paletaCom(chave, tema);
    const B = paletaCom(chave, temaBanco);
    CENA_CACHE[k] = {
      ceu: canvasCena(CEN_W, CEN_H, P => desenharFundo(P, C, 'ceu')),
      fundo: canvasCena(CEN_W, CEN_H, P => desenharFundo(P, C, 'chao')),
      frente: canvasCena(CEN_W, CEN_H, P => desenharFrente(P, C)),
      nuvens: canvasCena(CEN_W, 40, P => desenharNuvens(P, C)),
      banco: canvasCena(CEN_W, 34, P => desenharBanco(P, B)),
      part: C.tema.lava ? 'brasa' : C.tema.neve ? 'neve' : C.tema.cristais ? 'brilho' : C.part,
    };
  }
  return CENA_CACHE[k];
}

const paletaDoEstagio = (estagio) => (estagio <= 2 ? 'dia' : estagio <= 4 ? 'tarde' : 'noite');

function montarCenario(chave) {
  if (typeof montarFundoPagina === 'function') montarFundoPagina(chave);
  const tema = typeof cosmeticoEquipado === 'function' ? cosmeticoEquipado('tabuleiro') : 'clareira';
  const temaBanco = typeof cosmeticoEquipado === 'function' ? cosmeticoEquipado('banco') : 'clareira';
  const tab = document.getElementById('tabuleiro');
  const marca = chave + '|' + tema + '|' + temaBanco;
  if (tab.dataset.cena === marca) return;
  tab.dataset.cena = marca;
  const A = artesCena(chave, tema, temaBanco);
  const C = PALETAS[chave];
  document.getElementById('cenario').innerHTML = `
    <div class="cen-l cen-ceu" data-prof="0.6" style="background-image:url(${A.ceu})"></div>
    <div class="cen-nuvens" data-prof="0.25" style="background-image:url(${A.nuvens})"></div>
    <div class="cen-l" style="background-image:url(${A.fundo})"></div>
    <div class="cen-vinheta" style="--vin:${C.vinheta}"></div>`;
  document.getElementById('cenarioFrente').innerHTML = `<div class="cen-l" style="background-image:url(${A.frente})"></div>`;
  document.getElementById('game').style.setProperty('--cena-banco', `url(${A.banco})`);
  // partículas no ar: pétalas, brilhos, vaga-lumes, neve ou brasas (conforme horário e tema)
  const box = document.getElementById('particulas');
  box.innerHTML = '';
  const r = pincelCena(null, CEN_W).rnd(5);
  const tipo = A.part;
  const n = tipo === 'vagalume' || tipo === 'neve' ? 22 : 14;
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i');
    p.className = 'part ' + tipo;
    p.style.left = (r() * 100) + '%';
    p.style.top = (tipo === 'vagalume' || tipo === 'brasa' ? 30 + r() * 65 : r() * 60) + '%';
    p.style.animationDuration = (tipo === 'vagalume' ? 4 + r() * 5 : 9 + r() * 8) + 's';
    p.style.animationDelay = (-r() * 12) + 's';
    box.appendChild(p);
  }
}