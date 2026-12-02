'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: ícones desenhados à mão (pixel art 24x24)
//  Cada símbolo tem volume (luz de cima à esquerda), brilho e contorno
//  escuro de 1 pixel. Viram:
//   · ícones do menu  → ICONES['m-<nome>']
//   · medalhas das conquistas (moldura de bronze, prata, ouro ou platina
//     com o símbolo no meio) → ICONES['cq-<id>']
//  Mostre sempre em 2x (48 px) ou 1x para o pixel ficar certinho.
// =====================================================================
const ICO2 = (() => {
  const S = 24;
  const ramp = (c) => [hdMix(c, '#000', 0.55), hdMix(c, '#000', 0.3), hdCor(c), hdMix(c, '#fff', 0.35), hdMix(c, '#fff', 0.72)];
  const BR = [255, 255, 255];

  // contorno de 1 pixel em volta de tudo que foi pintado
  function contornar(P, cor = '#1a1030') {
    const { W, H, d } = P, alfa = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[((y * W + x) << 2) + 3]);
    const marcar = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (alfa(x, y) > 40) continue;
      if (alfa(x - 1, y) > 120 || alfa(x + 1, y) > 120 || alfa(x, y - 1) > 120 || alfa(x, y + 1) > 120) marcar.push([x, y]);
    }
    marcar.forEach(([x, y]) => P.px(x, y, cor));
  }
  // esfera / disco com luz
  function bola(P, cx, cy, r, c, ry = r) {
    const R = ramp(c);
    P.elipse(cx, cy, r, ry, (x, y) => hdTomDe(R, 0.62 - (x - cx) / r * 0.28 - (y - cy) / ry * 0.34, x, y));
  }
  // polígono com luz vindo da esquerda e de cima
  function forma(P, pts, c, forca = 0.5) {
    const R = ramp(c);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    P.poly(pts, (x, y) => hdTomDe(R, 0.72 - (x - x0) / Math.max(1, x1 - x0) * forca - (y - y0) / Math.max(1, y1 - y0) * 0.2, x, y));
  }
  const caixa = (P, x, y, w, h, c) => forma(P, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c);
  const brilho = (P, x, y, n = 1) => { P.px(x, y, BR); if (n > 1) { P.px(x - 1, y, BR, 0.7); P.px(x + 1, y, BR, 0.7); P.px(x, y - 1, BR, 0.7); P.px(x, y + 1, BR, 0.7); } };
  const estrela = (P, cx, cy, r, c, ri = r * 0.45) => { const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? ri : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } forma(P, pts, c, 0.6); };
  const pokebola = (P, cx, cy, r, cima, faixa = '#2a1d2a') => {
    bola(P, cx, cy, r, '#f4f0ea');
    const R = ramp(cima);
    P.elipse(cx, cy, r, r, (x, y) => (y < cy ? hdTomDe(R, 0.65 - (x - cx) / r * 0.3 - (y - cy) / r * 0.3, x, y) : null));
    P.ret(cx - r, cy - 1, r * 2, 2, faixa); P.circ(cx, cy, 3, faixa); P.circ(cx, cy, 1.6, '#ffffff'); brilho(P, cx - r * 0.45, cy - r * 0.5);
  };
  // P.elipse ignora cor nula: pequeno ajuste
  const _px = (P) => { const o = P.px; P.px = (x, y, c, a) => { if (c) o(x, y, c, a); }; };

  // ---------- os símbolos (24x24) ----------
  const SIMB = {
    espadas(P) {
      [[3, 20, 19, 4], [20, 20, 4, 4]].forEach(([x0, y0, x1, y1], k) => {
        P.linha(x0, y0, x1, y1, '#c8d0e0', 3); P.linha(x0 - 1, y0 - 1, x1 - 1, y1 - 1, '#ffffff', 1);
        const gx = x0 + (x1 - x0) * 0.22, gy = y0 + (y1 - y0) * 0.22;
        P.linha(gx - 3, gy - 3 * (k ? -1 : 1), gx + 3, gy + 3 * (k ? -1 : 1), '#ffcf3a', 2);
        P.linha(x0, y0, gx, gy, '#8a5a32', 2); P.circ(x0, y0, 1.6, '#ffcf3a');
      });
    },
    trofeu(P) {
      forma(P, [[5, 3], [19, 3], [18, 10], [14, 14], [10, 14], [6, 10]], '#ffcf3a');
      P.linha(5, 5, 2, 6, '#e0a020', 2); P.linha(2, 6, 5, 10, '#e0a020', 2); P.linha(19, 5, 22, 6, '#e0a020', 2); P.linha(22, 6, 19, 10, '#e0a020', 2);
      caixa(P, 10, 14, 4, 4, '#e0a020'); caixa(P, 6, 18, 12, 3, '#8a5a32'); caixa(P, 8, 17, 8, 2, '#ffcf3a');
      estrela(P, 12, 8, 3, '#fff6c0'); brilho(P, 7, 5);
    },
    coroa(P) {
      forma(P, [[3, 18], [3, 7], [8, 12], [12, 4], [16, 12], [21, 7], [21, 18]], '#ffcf3a');
      caixa(P, 3, 17, 18, 3, '#e0a020');
      bola(P, 12, 14, 2, '#e2384e'); bola(P, 7, 15, 1.5, '#3d8bfd'); bola(P, 17, 15, 1.5, '#4cc46a');
      [[3, 7], [12, 4], [21, 7]].forEach(([x, y]) => bola(P, x, y, 1.6, '#fff6c0')); brilho(P, 5, 10);
    },
    estrela(P) { estrela(P, 12, 12.5, 10.5, '#ffcf3a'); brilho(P, 9, 8, 2); },
    estrelas3(P) { estrela(P, 6, 15, 5.5, '#ffcf3a'); estrela(P, 18, 15, 5.5, '#ffcf3a'); estrela(P, 12, 8, 6.5, '#ffe070'); brilho(P, 10, 6); },
    chama(P) {
      forma(P, [[12, 1], [18, 9], [20, 15], [17, 21], [12, 23], [7, 21], [4, 15], [6, 9], [9, 12]], '#e2502a', 0.3);
      forma(P, [[12, 7], [16, 13], [16, 18], [12, 21], [8, 18], [8, 14], [10, 15]], '#ff9a30', 0.3);
      forma(P, [[12, 12], [14, 16], [12, 20], [10, 16]], '#fff0a0', 0.2);
    },
    gota(P) { forma(P, [[12, 1], [17, 9], [19, 14], [17, 20], [12, 23], [7, 20], [5, 14], [7, 9]], '#3d8bfd', 0.6); P.linha(8, 14, 9, 18, '#c8e8ff', 2); brilho(P, 9, 11); },
    folha(P) {
      forma(P, [[3, 21], [5, 11], [11, 4], [21, 2], [19, 12], [13, 19]], '#4cb04a', 0.5);
      P.linha(4, 20, 19, 4, '#2a7a30', 1); for (let k = 0; k < 4; k++) P.linha(8 + k * 3, 16 - k * 3, 12 + k * 3, 16 - k * 3, '#2a7a30', 1); brilho(P, 8, 9);
    },
    raio(P) { forma(P, [[14, 1], [5, 13], [11, 13], [8, 23], [19, 9], [13, 9], [17, 1]], '#ffd84a', 0.4); brilho(P, 13, 4); },
    rocha(P) { forma(P, [[8, 2], [16, 2], [22, 8], [22, 16], [16, 22], [8, 22], [2, 16], [2, 8]], '#8a849c', 0.6); forma(P, [[9, 6], [15, 6], [18, 9], [18, 15], [15, 18], [9, 18], [6, 15], [6, 9]], '#b8b0c8', 0.5); brilho(P, 8, 7); },
    cascata(P) { forma(P, [[12, 1], [20, 11], [20, 17], [12, 23], [4, 17], [4, 11]], '#4aa8ff', 0.5); forma(P, [[12, 6], [16, 12], [12, 18], [8, 12]], '#c8e8ff', 0.3); },
    trovao(P) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; forma(P, [[12, 12], [12 + Math.cos(a - 0.3) * 6, 12 + Math.sin(a - 0.3) * 6], [12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11], [12 + Math.cos(a + 0.3) * 6, 12 + Math.sin(a + 0.3) * 6]], k % 2 ? '#ffb030' : '#ff7a2a', 0.3); } bola(P, 12, 12, 4, '#ffe070'); },
    arcoiris(P) { ['#e2384e', '#ff9a30', '#ffd84a', '#4cc46a', '#3d8bfd', '#9a5af0'].forEach((c, k) => { const a = k * Math.PI / 3; bola(P, 12 + Math.cos(a) * 6.5, 12 + Math.sin(a) * 6.5, 4.2, c); }); bola(P, 12, 12, 3.6, '#fff6c0'); },
    pantano(P) { bola(P, 12, 12, 10, '#ffcf3a'); bola(P, 12, 12, 7, '#c88a10'); bola(P, 12, 12, 5, '#ffe070'); bola(P, 12, 12, 2.4, '#c88a10'); brilho(P, 7, 6); },
    vulcao(P) { forma(P, [[2, 22], [9, 8], [15, 8], [22, 22]], '#6a4a40', 0.5); forma(P, [[9, 8], [15, 8], [14, 12], [12, 10], [10, 13]], '#ff6a1a', 0.2); forma(P, [[10, 7], [12, 1], [14, 7]], '#ffb030', 0.2); P.linha(12, 12, 11, 20, '#ff6a1a', 2); },
    olho(P) { forma(P, [[1, 12], [7, 5], [17, 5], [23, 12], [17, 19], [7, 19]], '#f4f0ff', 0.3); bola(P, 12, 12, 6, '#9a5af0'); bola(P, 12, 12, 2.6, '#2a1040'); brilho(P, 10, 9, 2); },
    moedas(P) { [[8, 18], [16, 18], [12, 13], [8, 8]].forEach(([x, y]) => { bola(P, x, y, 6, '#ffcf3a', 3); P.elipse(x, y, 3.6, 1.6, '#e0a020'); }); brilho(P, 5, 6); },
    moeda(P) { bola(P, 12, 12, 10, '#ffcf3a'); bola(P, 12, 12, 7.5, '#e0a020'); P.ret(10, 7, 2, 10, '#fff6c0'); P.ret(12, 7, 3, 2, '#fff6c0'); P.ret(14, 8, 2, 3, '#fff6c0'); P.ret(12, 11, 3, 2, '#fff6c0'); brilho(P, 7, 6, 2); },
    bolsa(P) { forma(P, [[3, 9], [21, 9], [20, 22], [4, 22]], '#e2384e', 0.5); P.linha(8, 9, 9, 3, '#8a1a2a', 2); P.linha(9, 3, 15, 3, '#8a1a2a', 2); P.linha(15, 3, 16, 9, '#8a1a2a', 2); bola(P, 12, 15, 3.5, '#ffcf3a'); brilho(P, 6, 11); },
    setas(P) {
      for (let a = 0.3; a < Math.PI - 0.2; a += 0.05) P.ret(12 + Math.cos(a + Math.PI) * 8 - 1, 12 + Math.sin(a + Math.PI) * 8 - 1, 3, 3, '#4cc46a');
      for (let a = 0.3; a < Math.PI - 0.2; a += 0.05) P.ret(12 + Math.cos(a) * 8 - 1, 12 + Math.sin(a) * 8 - 1, 3, 3, '#3d8bfd');
      forma(P, [[17, 2], [23, 6], [17, 9]], '#4cc46a'); forma(P, [[7, 15], [7, 22], [1, 18]], '#3d8bfd');
    },
    etiqueta(P) { forma(P, [[2, 10], [10, 2], [22, 2], [22, 14], [14, 22]], '#ffcf3a', 0.5); bola(P, 17, 7, 2, '#2a1d2a'); P.linha(8, 12, 14, 18, '#c88a10', 1); P.linha(10, 10, 16, 16, '#c88a10', 1); },
    martelo(P) { caixa(P, 2, 17, 20, 5, '#5a5a6a'); caixa(P, 5, 14, 14, 3, '#7a7a8a'); P.linha(8, 12, 18, 2, '#8a5a32', 3); forma(P, [[2, 6], [8, 1], [13, 6], [7, 11]], '#a8b0c8', 0.6); brilho(P, 6, 4); for (let k = 0; k < 3; k++) P.px(15 + k * 2, 11 - k, '#ffd84a'); },
    escudo(P) { forma(P, [[3, 3], [21, 3], [21, 12], [12, 22], [3, 12]], '#3d8bfd', 0.5); forma(P, [[7, 6], [17, 6], [17, 12], [12, 18], [7, 12]], '#e8f0ff', 0.4); estrela(P, 12, 11, 4, '#ffcf3a'); },
    livro(P) { forma(P, [[3, 4], [12, 6], [12, 22], [3, 20]], '#e2384e', 0.4); forma(P, [[12, 6], [21, 4], [21, 20], [12, 22]], '#c82838', 0.4); P.linha(5, 8, 10, 9, '#fff1d0', 1); P.linha(5, 11, 10, 12, '#fff1d0', 1); P.linha(14, 9, 19, 8, '#fff1d0', 1); P.linha(14, 12, 19, 11, '#fff1d0', 1); },
    ticket(P) { forma(P, [[2, 6], [22, 6], [22, 10], [20, 12], [22, 14], [22, 18], [2, 18], [2, 14], [4, 12], [2, 10]], '#3ac0a8', 0.5); for (let y = 7; y < 18; y += 2) P.px(16, y, '#1a6a5a'); estrela(P, 9, 12, 4, '#ffcf3a'); },
    brilho(P) { forma(P, [[12, 0], [14, 10], [24, 12], [14, 14], [12, 24], [10, 14], [0, 12], [10, 10]], '#9ae8ff', 0.4); forma(P, [[12, 5], [13, 11], [19, 12], [13, 13], [12, 19], [11, 13], [5, 12], [11, 11]], '#ffffff', 0.2); forma(P, [[19, 1], [20, 4], [23, 5], [20, 6], [19, 9], [18, 6], [15, 5], [18, 4]], '#fff6b0', 0.2); },
    cometa(P) { for (let k = 0; k < 12; k++) P.linha(2 + k * 0.6, 22 - k, 12, 12, ['#9ae8ff', '#f0a0ff', '#ffffff'][k % 3], 1, 0.6); estrela(P, 15, 9, 7, '#ffe070'); brilho(P, 14, 7); },
    ovo(P) { forma(P, [[12, 1], [17, 5], [19, 12], [18, 18], [12, 23], [6, 18], [5, 12], [7, 5]], '#fff4e0', 0.4); bola(P, 9, 9, 2.2, '#4cc46a'); bola(P, 15, 14, 2.6, '#4cc46a'); bola(P, 9, 18, 1.8, '#4cc46a'); brilho(P, 8, 5); },
    pokebola(P) { pokebola(P, 12, 12, 11, '#e2384e'); },
    grandebola(P) { pokebola(P, 12, 12, 11, '#2f7de1'); P.ret(5, 4, 3, 3, '#e2384e'); P.ret(16, 4, 3, 3, '#e2384e'); },
    ultrabola(P) { pokebola(P, 12, 12, 11, '#3a3a48'); P.ret(5, 3, 2, 8, '#ffd84a'); P.ret(17, 3, 2, 8, '#ffd84a'); },
    mestrabola(P) { pokebola(P, 12, 12, 11, '#9a5af0'); bola(P, 7, 6, 2, '#f070c0'); bola(P, 17, 6, 2, '#f070c0'); P.ret(10, 5, 4, 2, '#ffffff'); },
    coracao(P) { bola(P, 7.5, 9, 5.5, '#e2384e'); bola(P, 16.5, 9, 5.5, '#e2384e'); forma(P, [[2.5, 11], [21.5, 11], [12, 22]], '#c8283c', 0.3); brilho(P, 6, 6, 2); },
    curativo(P) { bola(P, 7.5, 9, 5.5, '#e2384e'); bola(P, 16.5, 9, 5.5, '#e2384e'); forma(P, [[2.5, 11], [21.5, 11], [12, 22]], '#c8283c', 0.3); forma(P, [[4, 14], [18, 4], [21, 8], [7, 18]], '#f4dcc0', 0.3); P.px(12, 11, '#c8a080'); P.px(13, 10, '#c8a080'); },
    ampulheta(P) { caixa(P, 4, 1, 16, 3, '#8a5a32'); caixa(P, 4, 20, 16, 3, '#8a5a32'); forma(P, [[6, 4], [18, 4], [13, 12], [18, 20], [6, 20], [11, 12]], '#c8e8ff', 0.3); forma(P, [[8, 6], [16, 6], [12, 11]], '#ffcf3a', 0.2); forma(P, [[12, 14], [16, 19], [8, 19]], '#ffcf3a', 0.2); },
    calendario(P) { caixa(P, 2, 4, 20, 18, '#fff4e0'); caixa(P, 2, 4, 20, 5, '#e2384e'); P.ret(6, 2, 2, 5, '#2a1d2a'); P.ret(16, 2, 2, 5, '#2a1d2a'); for (let y = 11; y < 21; y += 3) for (let x = 4; x < 21; x += 4) P.ret(x, y, 2, 2, '#8a849c'); P.ret(12, 14, 2, 2, '#e2384e'); },
    rei(P) { caixa(P, 4, 19, 16, 4, '#ffcf3a'); forma(P, [[7, 19], [9, 9], [15, 9], [17, 19]], '#ffcf3a'); caixa(P, 7, 7, 10, 3, '#e0a020'); P.ret(11, 1, 2, 6, '#ffcf3a'); P.ret(9, 3, 6, 2, '#ffcf3a'); brilho(P, 9, 12); },
    peao(P) { caixa(P, 5, 19, 14, 4, '#e8e0d0'); forma(P, [[8, 19], [10, 12], [14, 12], [16, 19]], '#e8e0d0'); bola(P, 12, 9, 4.5, '#e8e0d0'); brilho(P, 10, 7); },
    evolucao(P) { forma(P, [[12, 1], [21, 11], [15, 11], [15, 22], [9, 22], [9, 11], [3, 11]], '#5fe07a', 0.5); brilho(P, 11, 5, 2); P.px(19, 17, BR); P.px(4, 18, BR); },
    gema(P) { forma(P, [[6, 3], [18, 3], [23, 9], [12, 22], [1, 9]], '#4ad8ff', 0.5); P.linha(1, 9, 23, 9, '#c8f4ff', 1); P.linha(6, 3, 9, 9, '#c8f4ff', 1); P.linha(18, 3, 15, 9, '#c8f4ff', 1); P.linha(9, 9, 12, 22, '#2a9ad8', 1); P.linha(15, 9, 12, 22, '#2a9ad8', 1); },
    sino(P) { forma(P, [[12, 2], [17, 6], [18, 15], [21, 18], [3, 18], [6, 15], [7, 6]], '#ffcf3a', 0.5); bola(P, 12, 20, 2.4, '#c88a10'); brilho(P, 9, 7); },
    trevo(P) { [[8, 8], [16, 8], [8, 15], [16, 15]].forEach(([x, y]) => bola(P, x, y, 4.6, '#4cc46a')); P.linha(12, 12, 15, 23, '#2a7a30', 2); brilho(P, 6, 6); },
    pergaminho(P) { forma(P, [[5, 3], [19, 3], [19, 21], [5, 21]], '#f4dcb0', 0.3); bola(P, 5, 4, 2.5, '#c8a070'); bola(P, 19, 20, 2.5, '#c8a070'); for (let y = 8; y < 19; y += 3) P.linha(8, y, 16, y, '#8a6a4a', 1); },
    engrenagem(P) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; caixa(P, 12 + Math.cos(a) * 9 - 2, 12 + Math.sin(a) * 9 - 2, 4, 4, '#a8b0c8'); } bola(P, 12, 12, 8, '#a8b0c8'); bola(P, 12, 12, 3, '#3a3448'); brilho(P, 8, 7); },
    pergunta(P) { forma(P, [[3, 4], [12, 6], [12, 22], [3, 20]], '#3d8bfd', 0.4); forma(P, [[12, 6], [21, 4], [21, 20], [12, 22]], '#2a6ad0', 0.4); P.ret(15, 8, 4, 2, '#fff1d0'); P.ret(18, 9, 2, 3, '#fff1d0'); P.ret(16, 12, 2, 3, '#fff1d0'); P.ret(16, 17, 2, 2, '#fff1d0'); },
    capelo(P) { forma(P, [[1, 9], [12, 3], [23, 9], [12, 15]], '#2a2a48', 0.4); forma(P, [[6, 12], [18, 12], [18, 18], [12, 21], [6, 18]], '#3a3a5a', 0.4); P.linha(20, 10, 20, 18, '#ffcf3a', 1); bola(P, 20, 19, 1.6, '#ffcf3a'); },
    claquete(P) { caixa(P, 2, 9, 20, 13, '#2a2a3a'); forma(P, [[2, 4], [21, 1], [22, 6], [3, 9]], '#3a3a4a', 0.3); for (let k = 0; k < 4; k++) forma(P, [[4 + k * 5, 4 - k * 0.8], [7 + k * 5, 3.5 - k * 0.8], [8 + k * 5, 8 - k * 0.8], [5 + k * 5, 8.5 - k * 0.8]], '#f4f0ea', 0.1); P.ret(5, 13, 14, 1, '#8a849c'); P.ret(5, 17, 10, 1, '#8a849c'); },
    globo(P) { bola(P, 12, 12, 11, '#3d8bfd'); forma(P, [[6, 5], [11, 4], [12, 9], [8, 12], [5, 10]], '#4cc46a', 0.3); forma(P, [[13, 13], [19, 12], [18, 19], [14, 20]], '#4cc46a', 0.3); P.linha(1, 12, 23, 12, '#c8e8ff', 1, 0.5); brilho(P, 7, 5); },
    troca(P) { forma(P, [[2, 8], [16, 8], [16, 4], [22, 10], [16, 16], [16, 12], [2, 12]], '#3d8bfd', 0.4); forma(P, [[22, 15], [8, 15], [8, 19], [2, 15.5], [8, 11], [8, 13], [22, 13]].map(([x, y]) => [x, y + 3]), '#e2384e', 0.4); },
    pokedex(P) { forma(P, [[3, 2], [21, 2], [21, 22], [3, 22]], '#e2384e', 0.4); caixa(P, 6, 8, 12, 9, '#9ae8ff'); bola(P, 7, 4.5, 2, '#4aa8ff'); P.px(11, 4, '#ffd84a'); P.px(13, 4, '#5fe07a'); P.ret(6, 19, 5, 1, '#2a1d2a'); bola(P, 16, 19.5, 1.4, '#2a1d2a'); brilho(P, 8, 10); },
    prancheta(P) { caixa(P, 3, 3, 18, 20, '#c8965a'); caixa(P, 5, 5, 14, 16, '#fffaf0'); caixa(P, 8, 1, 8, 4, '#8a849c'); P.linha(7, 13, 10, 16, '#27a356', 2); P.linha(10, 16, 17, 8, '#27a356', 2); },
    medalha(P) { forma(P, [[6, 1], [11, 1], [13, 10], [8, 10]], '#e2384e', 0.3); forma(P, [[13, 1], [18, 1], [16, 10], [11, 10]], '#3d8bfd', 0.3); bola(P, 12, 15, 7.5, '#ffcf3a'); bola(P, 12, 15, 5, '#e0a020'); estrela(P, 12, 15, 4, '#fff6c0'); },
    louros(P) {
      for (let k = 0; k < 6; k++) { const a = Math.PI * (0.55 + k * 0.13); bola(P, 12 + Math.cos(a) * 9, 13 + Math.sin(a) * 9, 2.4, '#4cb04a', 1.6); bola(P, 12 - Math.cos(a) * 9, 13 + Math.sin(a) * 9, 2.4, '#4cb04a', 1.6); }
      estrela(P, 12, 10, 5.5, '#ffcf3a'); bola(P, 12, 21, 2, '#e2384e');
    },
    alvo(P) { bola(P, 12, 12, 11, '#e2384e'); bola(P, 12, 12, 8, '#fff4e0'); bola(P, 12, 12, 5, '#e2384e'); bola(P, 12, 12, 2, '#fff4e0'); P.linha(23, 1, 13, 11, '#8a5a32', 2); forma(P, [[19, 1], [23, 1], [23, 5]], '#4cc46a'); },
    caixaPresente(P) { caixa(P, 3, 10, 18, 12, '#9a5af0'); caixa(P, 2, 7, 20, 4, '#b48aff'); caixa(P, 10, 7, 4, 15, '#ffcf3a'); bola(P, 8, 5, 3, '#ffcf3a', 2); bola(P, 16, 5, 3, '#ffcf3a', 2); },
    paleta(P) { forma(P, [[2, 12], [6, 4], [16, 2], [22, 8], [21, 16], [14, 15], [12, 21], [5, 20]], '#e8c890', 0.3); [['#e2384e', 7, 8], ['#3d8bfd', 12, 6], ['#4cc46a', 17, 8], ['#ffcf3a', 7, 14]].forEach(([c, x, y]) => bola(P, x, y, 2, c)); },
    foguete(P) { forma(P, [[12, 1], [17, 8], [17, 17], [7, 17], [7, 8]], '#e8e0f0', 0.5); bola(P, 12, 9, 2.4, '#3d8bfd'); forma(P, [[7, 12], [3, 18], [7, 18]], '#e2384e'); forma(P, [[17, 12], [21, 18], [17, 18]], '#e2384e'); forma(P, [[9, 17], [15, 17], [12, 23]], '#ff9a30', 0.2); },
    lupa(P) { bola(P, 10, 10, 8, '#9ae8ff'); P.elipse(10, 10, 8, 8, null); P.linha(15, 15, 22, 22, '#8a5a32', 3); brilho(P, 7, 7, 2); },
  };

  const CACHE = {};
  function simbolo(nome) {
    if (CACHE[nome]) return CACHE[nome];
    const P = hdPintor(S, S);
    _px(P);
    (SIMB[nome] || SIMB.estrela)(P);
    contornar(P);
    P.url();
    return (CACHE[nome] = P.cv);
  }
  const url = (cv) => cv.toDataURL();

  // ---------- medalha de conquista (40x40) ----------
  const TIER = {
    bronze: ['#6a3a1a', '#a8642e', '#d8904a', '#f4c08a'],
    prata: ['#5a6478', '#9aa4bc', '#d0d8e8', '#ffffff'],
    ouro: ['#8a5a10', '#d0a024', '#ffd84a', '#fff4b0'],
    platina: ['#3a2a7a', '#7a6ad8', '#c8b8ff', '#ffffff'],
  };
  function medalha(sim, tier, fundo) {
    const P = hdPintor(44, 44);
    _px(P);
    const T = TIER[tier] || TIER.bronze, cx = 22, cy = 20;
    // fitas
    forma(P, [[12, 26], [19, 26], [16, 43], [12, 39], [9, 42]], fundo, 0.2);
    forma(P, [[25, 26], [32, 26], [35, 42], [32, 39], [28, 43]], fundo, 0.2);
    // disco com borda serrilhada
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; P.circ(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 2.4, T[1]); }
    P.elipse(cx, cy, 18, 18, (x, y) => hdTomDe(T, 0.75 - (x - cx) / 18 * 0.3 - (y - cy) / 18 * 0.35, x, y));
    P.circ(cx, cy, 15, T[0]);
    P.elipse(cx, cy, 14.5, 14.5, (x, y) => hdTomDe(ramp(fundo), 0.5 - (x - cx) / 14 * 0.2 - (y - cy) / 14 * 0.3, x, y));
    contornar(P);
    P.url();
    const c = P.cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(simbolo(sim), cx - 12, cy - 12);   // o símbolo em tamanho real (24x24)
    // brilho no aro
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(9, 8, 3, 1); c.fillRect(8, 9, 1, 3);
    return P.cv.toDataURL();
  }

  // ---------- registra os ícones do menu ----------
  const MENU = {
    jogar: 'espadas', ranqueada: 'trofeu', desafio: 'alvo', passe: 'ticket', loja: 'bolsa', pokedex: 'pokedex', missoes: 'prancheta',
    conquistas: 'medalha', historico: 'ampulheta', fama: 'louros', opcoes: 'engrenagem', como: 'pergunta', tutorial: 'capelo',
    abertura: 'claquete', online: 'globo', creditos: 'coracao', fichas: 'moeda', vitorias: 'estrela', troca: 'troca',
    temporada: 'coroa', calendario: 'calendario', presente: 'caixaPresente', visual: 'paleta',
  };
  Object.entries(MENU).forEach(([k, s]) => { ICONES['m-' + k] = url(simbolo(s)); });
  return { simbolo, medalha, SIMB, registrar: (id, sim, tier, fundo) => { ICONES['cq-' + id] = medalha(sim, tier, fundo); } };
})();
