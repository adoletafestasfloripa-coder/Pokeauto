'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: "A Clareira do Tabuleiro" (menu e fundos)
//  Inspirada no menu do Pokélatro: árvore gigante com copa nas cores
//  dos tipos (folha por folha), cachoeira, escadaria, estandartes,
//  lampiões, lago e uma mesa de xadrez num toco onde os Pokémon jogam.
//  Camadas de 400x225 em pixel art, ampliadas sem borrar, com paralaxe.
// =====================================================================

const CL_W = 400, CL_H = 225, CL_HZ = 96;

const COPAS = {
  fogo:     ['#5a1e10', '#8a3216', '#c0501e', '#e8782c', '#ffa448', '#ffd27c'],
  agua:     ['#10205a', '#183c8c', '#2462c4', '#3f8af0', '#74b4ff', '#b8dcff'],
  planta:   ['#103a24', '#1a5432', '#287440', '#3f9a4c', '#6cbe5c', '#aee27c'],
  psiquico: ['#4a1042', '#76225e', '#a8387e', '#d85aa8', '#f490d0', '#ffc8ec'],
};

// Copa feita folha por folha: cada folha pega a cor conforme a luz (vem de cima à esquerda)
function copa(P, r, cx, cy, raio, tons, n) {
  P.circ(cx, cy, raio, tons[0]);
  P.circ(cx - raio * 0.1, cy - raio * 0.12, raio * 0.86, tons[1]);
  for (let k = 0; k < n; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * raio * 0.98;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const luz = (-(x - cx) - (y - cy) * 1.2) / raio + (r() - 0.5) * 0.6;
    const i = Math.max(1, Math.min(tons.length - 1, Math.round(2.6 + luz * 1.6)));
    P.ret(x - 1, y, 3, 1, tons[i]);
    P.px(x, y - 1, tons[i]);
    if (luz < -0.4) P.px(x + 1, y + 1, tons[0]);
  }
}

function arvoreGigante(P, r, cx, base, esc, noite) {
  const tr = ['#3a2416', '#5a3a22', '#7a5230', '#9a6a3e'];
  // raízes
  for (let k = -3; k <= 3; k++) P.tri(cx + k * 9 * esc, base - 10 * esc, base + 2, 5 * esc, k % 2 ? tr[1] : tr[0]);
  // tronco (mais largo embaixo, com faixa de luz)
  const alt = 70 * esc;
  for (let y = 0; y < alt; y++) {
    const t = y / alt, w = (10 + 6 * (1 - t) + (t > 0.85 ? (t - 0.85) * 60 : 0)) * esc;
    P.ret(cx - w, base - y, w * 2, 1, tr[1]);
    P.ret(cx - w, base - y, w * 0.5, 1, tr[0]);
    P.ret(cx + w * 0.15, base - y, w * 0.4, 1, tr[2]);
    if (y % 9 === 0) P.ret(cx - w * 0.6, base - y, w * 0.3, 1, tr[3]);
  }
  // galhos
  P.ret(cx - 34 * esc, base - alt + 6 * esc, 30 * esc, 4 * esc, tr[1]);
  P.ret(cx + 6 * esc, base - alt + 2 * esc, 32 * esc, 4 * esc, tr[1]);
  // copa nas quatro cores dos tipos
  const cy = base - alt - 18 * esc;
  copa(P, r, cx - 42 * esc, cy + 14 * esc, 32 * esc, COPAS.fogo, 380);
  copa(P, r, cx + 44 * esc, cy + 16 * esc, 32 * esc, COPAS.agua, 380);
  copa(P, r, cx + 26 * esc, cy - 26 * esc, 28 * esc, COPAS.psiquico, 320);
  copa(P, r, cx - 6 * esc, cy - 10 * esc, 38 * esc, COPAS.planta, 520);
  // Poké Bolas penduradas nos galhos (enfeites)
  [[-56, 30], [-30, 40], [10, 36], [38, 42], [62, 30], [-14, 18]].forEach(([dx, dy], i) => {
    const x = cx + dx * esc, y = cy + dy * esc;
    P.ret(x, y - 8 * esc, 1, 8 * esc, '#2a1d4a');
    P.circ(x, y + 2, 3 * esc, '#2a1d4a');
    P.elipse(x, y + 1, 2.4 * esc, 1.4 * esc, i % 3 === 1 ? '#3d8bfd' : i % 3 === 2 ? '#ffcf3a' : '#e2384e');
    P.ret(x - 2 * esc, y + 2, 4.8 * esc, 1, '#2a1d4a');
    P.elipse(x, y + 3.6 * esc - 1, 2.4 * esc, 1.2 * esc, '#f4f0ff');
    if (noite) P.circ(x, y + 2, 6 * esc, 'rgba(255,240,170,.12)');
  });
}

function cachoeira(P, r, x0, topo, base, larg, C) {
  const pedra = ['#4a4660', '#625e7c', '#7e7a98', '#9a96b0'];
  // penhasco
  for (let y = topo - 10; y < base; y++) {
    const w = 46 + Math.sin(y / 7) * 4 + (y - topo) * 0.25;
    P.ret(x0 - w, y, w * 2 + larg, 1, pedra[1]);
    P.ret(x0 - w, y, 6, 1, pedra[0]);
    if (y % 6 < 2) P.ret(x0 - w + 8 + (y * 7) % 20, y, 10, 1, pedra[2]);
  }
  P.ret(x0 - 52, topo - 12, 104 + larg, 4, C.chao);           // grama em cima do penhasco
  P.ret(x0 - 52, topo - 8, 104 + larg, 2, C.borda);
  // queda d'água
  for (let y = topo - 10; y < base; y++) {
    for (let x = 0; x < larg; x++) P.px(x0 + x, y, (x + y * 3) % 7 < 2 ? C.agua2 : (x % 3 ? C.agua : '#ffffff'));
  }
  // espuma e poço
  P.elipse(x0 + larg / 2, base + 2, larg + 12, 5, C.agua);
  for (let k = 0; k < 26; k++) P.px(x0 - 8 + r() * (larg + 16), base - 2 + r() * 6, '#ffffff');
}

function estandarte(P, x, topo, cor) {
  P.ret(x, topo, 2, 34, '#2a1d4a'); P.ret(x, topo, 1, 34, '#6a5a3a');
  P.ret(x + 2, topo + 2, 12, 16, '#2a1d4a'); P.ret(x + 3, topo + 3, 10, 14, cor);
  P.tri(x + 8, topo + 15, topo + 21, 5, cor);
  P.circ(x + 8, topo + 9, 3, '#fff1d0'); P.ret(x + 5, topo + 9, 7, 1, '#2a1d4a');
  P.circ(x + 1, topo - 1, 2, '#ffcf3a');
}

function lampiao(P, x, base, noite) {
  P.ret(x, base - 22, 2, 22, '#2a1d4a');
  P.ret(x - 3, base - 28, 8, 7, '#2a1d4a'); P.ret(x - 2, base - 27, 6, 5, noite ? '#fff2a0' : '#ffe08a');
  if (noite) { P.circ(x + 1, base - 24, 12, 'rgba(255,230,140,.16)'); P.circ(x + 1, base - 24, 7, 'rgba(255,230,140,.2)'); }
}

// Mesa de xadrez num toco: o tabuleiro em perspectiva com casas claras e escuras
function mesaXadrez(P, cx, cy) {
  P.elipse(cx, cy + 9, 24, 6, 'rgba(20,10,20,.35)');
  P.ret(cx - 18, cy, 36, 10, '#5a3a22'); P.ret(cx - 18, cy, 6, 10, '#3a2416'); P.ret(cx + 8, cy, 5, 10, '#7a5230');
  P.elipse(cx, cy, 20, 6, '#9a6a3e'); P.elipse(cx, cy, 17, 5, '#c08a52');
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const x = cx - 14 + i * 3.5 + j * 0.2, y = cy - 3 + j * 1.6;
    P.ret(x, y, 3.5, 1.6, (i + j) % 2 ? '#2a1d4a' : '#fff1d0');
  }
  // peças: torre dourada e peão vermelho
  P.ret(cx - 9, cy - 7, 3, 4, '#ffcf3a'); P.ret(cx - 10, cy - 8, 5, 1, '#ffcf3a');
  P.ret(cx + 7, cy - 6, 2, 3, '#e2384e'); P.circ(cx + 8, cy - 7, 1.5, '#e2384e');
}

function camadasClareira(hora) {
  const C = PALETAS[hora] || PALETAS.dia;
  const noite = hora === 'noite';
  const tom = (c) => (noite ? escurecer(c, 0.62) : hora === 'tarde' ? escurecer(c, 0.9) : c);
  const W = CL_W, H = CL_H, HZ = CL_HZ;
  return [
    { prof: 0, d: (P) => {
      P.faixas(C.ceu, 0, HZ + 20);
      const r = P.rnd(3);
      if (noite) {
        for (let k = 0; k < 140; k++) P.px(r() * W, r() * HZ, ['#ffffff', '#c8c0ff', '#fff6c0'][k % 3]);
        P.circ(330, 30, 12, C.astro[1]); P.circ(328, 29, 11, C.astro[0]); P.circ(333, 26, 3, C.astro[1]);
      } else {
        for (let k = 0; k < 4; k++) P.ret(250 + k * 22, 0, 9, 110, 'rgba(255,250,220,.06)');
        P.circ(330, 36, 24, 'rgba(255,240,180,.18)'); P.circ(330, 36, 15, C.astro[1]); P.circ(329, 35, 12, C.astro[0]);
      }
    } },
    { prof: 0.08, nuvens: true, d: (P) => {
      const r = P.rnd(21);
      for (let k = 0; k < 7; k++) P.nuvem(k * 60 + r() * 25, 14 + r() * 40, 0.9 + r() * 0.8, C.nuvem[0], C.nuvem[1]);
    } },
    { prof: 0.14, d: (P) => {
      const X = PG_EXTRA[hora] || PG_EXTRA.dia;
      const r = P.rnd(5);
      for (let k = 0; k < 7; k++) {
        const cx = k * 64 + r() * 30, h = 34 + r() * 26, w = h * 1.5;
        for (let y = 0; y < h; y++) { const ww = (w * y) / h; P.ret(cx - ww, HZ - h + y, ww * 2, 1, y < h * 0.22 ? X.neve : (y % 7 === 0 ? X.monte[1] : X.monte[0])); }
      }
      P.ret(0, HZ - 6, W, 8, X.neblina);
    } },
    { prof: 0.26, d: (P) => {
      P.morros(HZ + 6, 10, [[2, 5, 0.3], [5, 3, 1.1]], C.longe, C.longe2);
      P.ret(0, HZ + 8, W, 70, tom(C.meio));                     // chão da floresta até o platô
      for (let y = HZ + 14; y < HZ + 70; y += 4) for (let X = (y % 3) * 7; X < W; X += 17) P.ret(X, y, 6, 1, tom(C.arv[0]));
      const r = P.rnd(8);
      for (let k = 0; k < 52; k++) P.pinheiro(k * 8 + r() * 4, HZ + 12, 10 + r() * 9, tom(C.arv[0]), tom(C.arv[1]), tom(C.arv[2]), C.tronco);
    } },
    { prof: 0.42, d: (P) => {
      const r = P.rnd(14);
      // platô onde ficam a árvore e o penhasco, e a encosta de grama descendo até o campo
      P.ret(0, 146, W, 40, tom(C.chao2));
      for (let y = 150; y < 186; y += 3) for (let X = (y % 2) * 6; X < W; X += 13) P.ret(X, y, 5, 1, tom(C.borda));
      P.ret(0, 146, W, 4, tom(C.borda));
      P.ret(0, 144, W, 3, tom(C.chao));
      for (let k = 0; k < 40; k++) P.tufo(r() * W, 152 + r() * 30, tom(C.borda), tom(C.chao));
      cachoeira(P, r, 66, 70, 150, 16, { chao: tom(C.chao), borda: tom(C.borda), agua: C.agua, agua2: C.agua2 });
      for (let k = 0; k < 6; k++) P.arvore(130 + k * 16 + r() * 6, 148, 7 + r() * 3, tom(C.arv[0]), tom(C.arv[1]), tom(C.arv[2]), C.tronco);
      arvoreGigante(P, r, 286, 150, 1, noite);
      // escadaria de pedra subindo ao platô
      for (let s = 0; s < 8; s++) {
        const y = 146 + s * 4, w = 18 + s * 3;
        P.ret(200 - w, y, w * 2, 4, s % 2 ? '#8a849c' : '#a29cb4');
        P.ret(200 - w, y + 3, w * 2, 1, '#5a5470');
      }
      estandarte(P, 168, 112, '#e2384e');
      estandarte(P, 220, 112, '#3d8bfd');
    } },
    { prof: 0.66, d: (P) => {
      const r = P.rnd(33);
      P.ret(0, 176, W, H - 176, tom(C.chao));
      for (let k = 1; k <= 12; k++) {
        const y = 177 + (H - 177) * Math.pow(k / 12, 1.4), per = 9 + y / 9, off = (k * 7) % per;
        for (let x = -off; x < W; x += per) P.ret(x, y, 3 + y / 50, 1, tom(C.chao2));
      }
      // caminho de pedras da escada até a mesa
      for (let k = 0; k < 16; k++) { const y = 178 + k * 3, x = 200 + Math.sin(k / 3) * 6; P.elipse(x, y, 7 + k * 0.6, 1.4, k % 2 ? '#b8b0c8' : '#a29cb4'); }
      // lago com reflexo
      P.elipse(338, 196, 40, 11, tom(C.borda)); P.elipse(338, 195, 37, 9, C.agua);
      P.ret(318, 192, 16, 1, C.agua2); P.ret(340, 197, 20, 1, C.agua2); P.ret(326, 200, 8, 1, C.agua2);
      P.elipse(350, 193, 4, 1.6, '#4cb04a'); P.elipse(328, 198, 3, 1.2, '#4cb04a');
      // lampiões, cogumelos e flores
      [[150, 196], [252, 196], [108, 214], [290, 214]].forEach(([x, y]) => lampiao(P, x, y, noite));
      [[40, 200], [62, 212], [372, 216], [120, 184]].forEach(([x, y], i) => { P.ret(x, y - 3, 2, 3, '#f4f0e0'); P.elipse(x + 1, y - 4, 4, 2.4, i % 2 ? '#e2384e' : '#ffcf3a'); P.px(x, y - 5, '#ffffff'); });
      for (let k = 0; k < 120; k++) P.flor(r() * W, 182 + r() * 40, C.flores[k % C.flores.length]);
      for (let k = 0; k < 70; k++) P.tufo(r() * W, 182 + r() * 42, tom(C.chao2), tom(C.borda));
      mesaXadrez(P, 200, 206);
    } },
    { prof: 1, d: (P) => {
      const [f0, f1, f2] = C.frente.map(tom);
      const r = P.rnd(52);
      for (let k = 0; k < 9; k++) {
        const cx = k * 50 + r() * 20, cy = H - 2 + r() * 6;
        if (cx > 140 && cx < 260) continue;            // deixa a mesa à vista
        P.elipse(cx, cy, 28 + r() * 12, 12 + r() * 5, f0);
        P.elipse(cx - 8, cy - 6, 15, 7, f1); P.elipse(cx + 6, cy - 9, 8, 4, f2);
        for (let j = 0; j < 4; j++) P.flor(cx - 14 + r() * 28, cy - 8 + r() * 6, C.flores[(k + j) % C.flores.length]);
      }
      P.circ(-6, -8, 34, f0); P.circ(20, -12, 20, f1); P.circ(4, 18, 12, f1);
      P.circ(W + 6, -8, 34, f0); P.circ(W - 22, -12, 20, f1); P.circ(W - 4, 18, 12, f1);
    } },
  ];
}

// Posição (em % da tela) da mesa de xadrez, para colocar os Pokémon em volta dela
const MESA_PCT = { x: 50, y: 206 / CL_H * 100 };
