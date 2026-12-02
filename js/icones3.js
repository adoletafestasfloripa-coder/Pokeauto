'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: ícones HD do menu
//  Desenhados à mão em canvas 96×96 (traço grosso escuro, degradês,
//  reflexo e brilho), no mesmo acabamento das molduras HD. Substituem
//  os ícones 24×24 do menu (ICONES['m-*']) e entram os novos: Salas e Clã.
// =====================================================================
const ICO3 = (() => {
  const S = 96, TAU = Math.PI * 2, TINTA = '#1b1030';
  let x;
  const grad = (x0, y0, x1, y1, cores) => { const g = x.createLinearGradient(x0, y0, x1, y1); cores.forEach((c, i) => g.addColorStop(i / (cores.length - 1), c)); return g; };
  const radial = (cx, cy, r, cores) => { const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r); cores.forEach((c, i) => g.addColorStop(i / (cores.length - 1), c)); return g; };
  // pinta um caminho: contorno grosso, preenchimento e um fio de luz por cima
  function forma(caminho, fill, o = {}) {
    x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
    caminho(); x.lineWidth = o.borda ?? 7; x.strokeStyle = TINTA; x.stroke();
    caminho(); x.fillStyle = fill; x.fill();
    if (o.luz !== false) { x.save(); caminho(); x.clip(); x.translate(-3, -4); caminho(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke(); x.restore(); }
    x.restore();
  }
  const circ = (cx, cy, r) => () => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); };
  const ret = (x0, y0, w, h, r = 6) => () => { x.beginPath(); x.roundRect(x0, y0, w, h, r); };
  const poly = (pts) => () => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); };
  function brilho(bx, by, s, cor = '#ffffff') {
    x.save(); x.beginPath(); x.moveTo(bx, by - s); x.quadraticCurveTo(bx + s * 0.15, by - s * 0.15, bx + s, by); x.quadraticCurveTo(bx + s * 0.15, by + s * 0.15, bx, by + s);
    x.quadraticCurveTo(bx - s * 0.15, by + s * 0.15, bx - s, by); x.quadraticCurveTo(bx - s * 0.15, by - s * 0.15, bx, by - s); x.fillStyle = cor; x.fill(); x.restore();
  }
  function estrela(cx, cy, ro, ri, n, cores) {
    forma(() => { x.beginPath(); for (let k = 0; k < n * 2; k++) { const a = k / (n * 2) * TAU - Math.PI / 2, r = k % 2 ? ri : ro; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); }, radial(cx, cy, ro, cores));
  }
  function pokebola(cx, cy, r, borda = 6) {
    forma(circ(cx, cy, r), '#fff', { borda, luz: false });
    x.save(); x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.closePath(); x.fillStyle = grad(cx, cy - r, cx, cy, ['#ff7a8a', '#d81e36']); x.fill();
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI); x.closePath(); x.fillStyle = grad(cx, cy, cx, cy + r, ['#ffffff', '#c8c8dc']); x.fill();
    x.fillStyle = TINTA; x.fillRect(cx - r, cy - r * 0.12, r * 2, r * 0.24);
    x.beginPath(); x.arc(cx, cy, r * 0.34, 0, TAU); x.fill(); x.beginPath(); x.arc(cx, cy, r * 0.2, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.ellipse(cx - r * 0.42, cy - r * 0.5, r * 0.26, r * 0.12, -0.6, 0, TAU); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill();
    x.restore();
  }
  function espada(ang) {
    x.save(); x.translate(48, 50); x.rotate(ang);
    forma(poly([[-5, 18], [-5, -34], [0, -44], [5, -34], [5, 18]]), grad(-5, 0, 5, 0, ['#ffffff', '#c8d4ec', '#7a88a8']));
    forma(ret(-15, 16, 30, 7, 3), grad(0, 16, 0, 23, ['#fff2a0', '#ffc020', '#a86a08']));
    forma(ret(-4, 23, 8, 14, 3), grad(-4, 0, 4, 0, ['#ff6a6a', '#a8142a']));
    forma(circ(0, 40, 4.5), '#ffcf3a');
    x.restore();
  }
  const D = {
    jogar() { espada(-0.75); espada(0.75); pokebola(48, 50, 13, 5); brilho(70, 18, 6); },
    ranqueada() {
      forma(() => { x.beginPath(); x.moveTo(26, 16); x.lineTo(70, 16); x.lineTo(68, 40); x.quadraticCurveTo(64, 60, 48, 62); x.quadraticCurveTo(32, 60, 28, 40); x.closePath(); }, grad(26, 0, 70, 0, ['#fff4b0', '#ffcf3a', '#d08a10', '#ffd84a']));
      for (const s of [-1, 1]) { x.save(); x.lineWidth = 9; x.strokeStyle = TINTA; x.beginPath(); x.arc(48 + s * 24, 30, 10, s > 0 ? -1.4 : 1.7, s > 0 ? 1.4 : 4.6, s < 0); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#ffcf3a'; x.stroke(); x.restore(); }
      forma(ret(42, 60, 12, 12, 2), grad(0, 60, 0, 72, ['#ffd84a', '#a86a08']));
      forma(ret(30, 72, 36, 12, 4), grad(0, 72, 0, 84, ['#8a5a3a', '#4a2a14']));
      estrela(48, 36, 11, 5, 5, ['#ffffff', '#fff2a0']); brilho(30, 22, 5);
    },
    desafio() {
      forma(circ(46, 52, 32), '#fff'); [[32, '#e2384e'], [24, '#fff'], [16, '#e2384e'], [8, '#fff'], [4, '#e2384e']].forEach(([r, c]) => { x.beginPath(); x.arc(46, 52, r, 0, TAU); x.fillStyle = c; x.fill(); });
      x.save(); x.lineWidth = 7; x.strokeStyle = TINTA; x.beginPath(); x.moveTo(48, 50); x.lineTo(82, 16); x.stroke(); x.lineWidth = 3.5; x.strokeStyle = '#a86a3a'; x.stroke(); x.restore();
      forma(poly([[72, 14], [86, 10], [82, 24]]), '#3d8bfd'); forma(poly([[78, 20], [90, 22], [80, 30]]), '#3d8bfd');
    },
    passe() {
      forma(() => { x.beginPath(); x.moveTo(12, 28); x.lineTo(84, 28); x.lineTo(84, 42); x.arc(84, 50, 8, -Math.PI / 2, Math.PI / 2, true); x.lineTo(84, 72); x.lineTo(12, 72); x.lineTo(12, 58); x.arc(12, 50, 8, Math.PI / 2, -Math.PI / 2, true); x.closePath(); }, grad(12, 28, 84, 72, ['#ffe28a', '#ffb020', '#e2384e']));
      x.save(); x.setLineDash([4, 4]); x.lineWidth = 2.5; x.strokeStyle = 'rgba(60,20,10,.55)'; x.beginPath(); x.moveTo(64, 32); x.lineTo(64, 68); x.stroke(); x.restore();
      estrela(38, 50, 14, 6, 5, ['#ffffff', '#fff2a0']); brilho(76, 36, 4);
    },
    loja() {
      forma(ret(18, 34, 60, 50, 8), grad(18, 34, 78, 84, ['#ff8a6a', '#e2384e', '#a01a3a']));
      x.save(); x.lineWidth = 8; x.strokeStyle = TINTA; x.beginPath(); x.arc(48, 34, 15, Math.PI, 0); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#ffcf3a'; x.stroke(); x.restore();
      forma(ret(18, 34, 60, 10, 4), grad(0, 34, 0, 44, ['#ffd84a', '#d08a10']));
      pokebola(48, 62, 12, 5); brilho(70, 50, 4);
    },
    pokedex() {
      forma(ret(16, 14, 64, 72, 10), grad(16, 14, 80, 86, ['#ff6a7a', '#e2384e', '#9a1028']));
      forma(circ(30, 28, 9), radial(30, 28, 9, ['#e0f8ff', '#3d8bfd', '#123a8a']));
      [['#ff5a5a', 46], ['#ffd84a', 56], ['#5ad07a', 66]].forEach(([c, cx]) => { x.beginPath(); x.arc(cx, 24, 3.5, 0, TAU); x.fillStyle = c; x.fill(); x.lineWidth = 2; x.strokeStyle = TINTA; x.stroke(); });
      forma(ret(24, 42, 48, 30, 5), grad(0, 42, 0, 72, ['#d8fff0', '#7ad8b0']));
      x.fillStyle = 'rgba(20,80,60,.6)'; for (let k = 0; k < 3; k++) x.fillRect(30, 48 + k * 7, 26 - k * 6, 3);
      forma(ret(56, 76, 18, 6, 3), '#2a1d4a');
    },
    missoes() {
      forma(ret(20, 16, 56, 70, 6), grad(0, 16, 0, 86, ['#c8905a', '#8a5a2a']));
      forma(ret(26, 24, 44, 56, 3), grad(0, 24, 0, 80, ['#ffffff', '#f0e6d0']), { borda: 5 });
      forma(ret(36, 10, 24, 12, 4), grad(0, 10, 0, 22, ['#e0e6f0', '#8a98b8']));
      for (let k = 0; k < 3; k++) {
        const y = 38 + k * 14;
        x.save(); x.lineWidth = 4; x.strokeStyle = k < 2 ? '#27a356' : '#c8bca8'; x.lineCap = 'round'; x.beginPath(); x.moveTo(31, y); x.lineTo(35, y + 4); x.lineTo(42, y - 4); x.stroke();
        x.fillStyle = '#b8ac98'; x.fillRect(47, y - 2, 18, 4); x.restore();
      }
    },
    conquistas() {
      forma(poly([[30, 8], [44, 8], [52, 40], [40, 46]]), grad(30, 8, 44, 46, ['#ff6a6a', '#b8142a']));
      forma(poly([[66, 8], [52, 8], [44, 40], [56, 46]]), grad(52, 8, 66, 46, ['#6aa8ff', '#1a4ab0']));
      forma(circ(48, 60, 24), radial(48, 60, 24, ['#fff6c0', '#ffcf3a', '#b87a10']));
      forma(circ(48, 60, 16), radial(48, 60, 16, ['#ffe28a', '#d89a18']), { borda: 3 });
      estrela(48, 60, 11, 5, 5, ['#ffffff', '#fff2a0']); brilho(64, 46, 5);
    },
    historico() {
      forma(ret(22, 10, 52, 9, 3), grad(0, 10, 0, 19, ['#c8905a', '#6a3a14'])); forma(ret(22, 77, 52, 9, 3), grad(0, 77, 0, 86, ['#c8905a', '#6a3a14']));
      forma(() => { x.beginPath(); x.moveTo(28, 19); x.lineTo(68, 19); x.quadraticCurveTo(68, 40, 52, 48); x.quadraticCurveTo(68, 56, 68, 77); x.lineTo(28, 77); x.quadraticCurveTo(28, 56, 44, 48); x.quadraticCurveTo(28, 40, 28, 19); x.closePath(); }, 'rgba(220,240,255,.55)');
      x.save(); x.beginPath(); x.moveTo(34, 30); x.lineTo(62, 30); x.quadraticCurveTo(58, 42, 48, 46); x.quadraticCurveTo(38, 42, 34, 30); x.fillStyle = '#ffcf6a'; x.fill();
      x.beginPath(); x.moveTo(48, 50); x.lineTo(47, 64); x.lineTo(49, 64); x.closePath(); x.fill(); x.beginPath(); x.moveTo(32, 76); x.quadraticCurveTo(48, 58, 64, 76); x.fill(); x.restore();
      for (const xx of [24, 70]) forma(ret(xx - 2, 18, 5, 60, 2), '#8a5a2a', { borda: 4 });
    },
    fama() {
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
        const a = Math.PI / 2 + s * (0.5 + k * 0.38), px = 48 + Math.cos(a) * 30, py = 52 + Math.sin(a) * 30;
        x.save(); x.translate(px, py); x.rotate(a + s * 1.2);
        forma(() => { x.beginPath(); x.ellipse(0, 0, 11, 5, 0, 0, TAU); }, grad(-11, 0, 11, 0, ['#fff2a0', '#d8a020']), { borda: 4 }); x.restore();
      }
      estrela(48, 46, 20, 9, 5, ['#ffffff', '#ffd84a', '#d08a10']); brilho(66, 24, 5);
    },
    opcoes() {
      forma(() => { x.beginPath(); for (let k = 0; k < 16; k++) { const a0 = k / 16 * TAU, r = k % 2 ? 26 : 36; x.arc(48, 48, r, a0, a0 + TAU / 16); } x.closePath(); }, radial(48, 48, 36, ['#ffffff', '#c8d4ec', '#6a7898']));
      forma(circ(48, 48, 12), radial(48, 48, 12, ['#e0f8ff', '#3d8bfd', '#123a8a'])); brilho(40, 40, 4);
    },
    como() {
      forma(() => { x.beginPath(); x.moveTo(48, 26); x.quadraticCurveTo(30, 16, 10, 22); x.lineTo(10, 76); x.quadraticCurveTo(30, 70, 48, 80); x.quadraticCurveTo(66, 70, 86, 76); x.lineTo(86, 22); x.quadraticCurveTo(66, 16, 48, 26); x.closePath(); }, grad(0, 20, 0, 80, ['#ffffff', '#ece0c8']));
      x.save(); x.lineWidth = 3; x.strokeStyle = TINTA; x.beginPath(); x.moveTo(48, 26); x.lineTo(48, 80); x.stroke(); x.restore();
      x.save(); x.font = '900 40px sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = TINTA; x.strokeText('?', 70, 64); x.fillStyle = '#3d8bfd'; x.fillText('?', 70, 64); x.restore();
      x.fillStyle = '#b8ac98'; for (let k = 0; k < 4; k++) x.fillRect(18, 34 + k * 9, 22, 3);
    },
    tutorial() {
      forma(poly([[48, 18], [90, 36], [48, 54], [6, 36]]), grad(0, 18, 0, 54, ['#4a3a8a', '#1a1040']));
      forma(() => { x.beginPath(); x.moveTo(24, 44); x.lineTo(24, 64); x.quadraticCurveTo(48, 78, 72, 64); x.lineTo(72, 44); x.lineTo(48, 54); x.closePath(); }, grad(0, 44, 0, 74, ['#3a2a6a', '#140a30']));
      x.save(); x.lineWidth = 3; x.strokeStyle = '#ffcf3a'; x.beginPath(); x.moveTo(48, 36); x.lineTo(80, 42); x.lineTo(80, 64); x.stroke(); x.restore();
      forma(circ(80, 68, 6), '#ffcf3a', { borda: 4 }); forma(circ(48, 36, 4), '#ffcf3a', { borda: 3 });
    },
    abertura() {
      forma(ret(14, 40, 68, 44, 5), grad(0, 40, 0, 84, ['#3a3050', '#141020']));
      x.save(); x.translate(14, 40); x.rotate(-0.28);
      forma(ret(0, -16, 68, 16, 4), '#fff');
      x.fillStyle = TINTA; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(6 + k * 17, -16); x.lineTo(16 + k * 17, -16); x.lineTo(10 + k * 17, 0); x.lineTo(0 + k * 17, 0); x.closePath(); x.fill(); }
      x.restore();
      x.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(20 + k * 17, 40); x.lineTo(30 + k * 17, 40); x.lineTo(24 + k * 17, 50); x.lineTo(14 + k * 17, 50); x.closePath(); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '900 14px sans-serif'; x.fillText('POKÉ', 26, 72);
    },
    salas() {
      forma(poly([[12, 44], [48, 14], [84, 44]]), grad(0, 14, 0, 44, ['#ff7a8a', '#c81e36']));
      forma(ret(20, 42, 56, 42, 4), grad(0, 42, 0, 84, ['#fff6e8', '#e0d0b8']));
      forma(ret(40, 58, 16, 26, 3), grad(0, 58, 0, 84, ['#8a5a3a', '#4a2a14']));
      for (const xx of [26, 60]) forma(ret(xx, 52, 11, 10, 2), radial(xx + 5, 57, 8, ['#fffbe0', '#ffd84a']), { borda: 4 });
      pokebola(48, 34, 7, 4);
      x.save(); x.lineWidth = 4; x.strokeStyle = TINTA; x.beginPath(); x.moveTo(74, 30); x.lineTo(74, 8); x.stroke(); x.restore();
      forma(poly([[74, 8], [90, 13], [74, 18]]), '#3d8bfd', { borda: 4 });
    },
    cla() {
      forma(() => { x.beginPath(); x.moveTo(48, 10); x.quadraticCurveTo(66, 18, 82, 16); x.quadraticCurveTo(84, 60, 48, 88); x.quadraticCurveTo(12, 60, 14, 16); x.quadraticCurveTo(30, 18, 48, 10); x.closePath(); }, grad(14, 10, 82, 88, ['#ffe28a', '#ffb020', '#c86a08']));
      forma(() => { x.beginPath(); x.moveTo(48, 20); x.quadraticCurveTo(62, 26, 74, 25); x.quadraticCurveTo(75, 58, 48, 78); x.quadraticCurveTo(21, 58, 22, 25); x.quadraticCurveTo(34, 26, 48, 20); x.closePath(); }, grad(22, 20, 74, 78, ['#6a8aff', '#2a3ab0']), { borda: 4 });
      x.save(); x.fillStyle = '#e2384e'; x.beginPath(); x.moveTo(48, 20); x.quadraticCurveTo(62, 26, 74, 25); x.lineTo(74, 46); x.lineTo(22, 46); x.lineTo(22, 25); x.quadraticCurveTo(34, 26, 48, 20); x.closePath(); x.fill(); x.restore();
      estrela(48, 50, 14, 6, 5, ['#ffffff', '#fff2a0']); brilho(30, 24, 4);
    },
    online() { D.salas(); },
    kofi() {
      forma(() => { x.beginPath(); x.moveTo(14, 34); x.lineTo(70, 34); x.lineTo(66, 76); x.quadraticCurveTo(64, 86, 54, 86); x.lineTo(30, 86); x.quadraticCurveTo(20, 86, 18, 76); x.closePath(); }, grad(14, 34, 70, 86, ['#ffffff', '#e8f4ff', '#9ac8f0']));
      x.save(); x.lineWidth = 9; x.strokeStyle = TINTA; x.beginPath(); x.arc(72, 52, 11, -1.3, 1.3); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#e8f4ff'; x.stroke(); x.restore();
      forma(() => { x.beginPath(); x.ellipse(42, 36, 27, 6, 0, 0, Math.PI * 2); }, grad(0, 30, 0, 42, ['#a86a3a', '#5a3014']), { borda: 4, luz: false });
      forma(() => { x.beginPath(); x.moveTo(42, 72); x.bezierCurveTo(26, 62, 26, 48, 35, 46); x.bezierCurveTo(39, 45, 42, 48, 42, 51); x.bezierCurveTo(42, 48, 45, 45, 49, 46); x.bezierCurveTo(58, 48, 58, 62, 42, 72); x.closePath(); }, radial(38, 54, 18, ['#ffd0e0', '#ff5a6a', '#c8183a']), { borda: 4 });
      for (const [sx, d] of [[30, 0], [44, 4], [58, 2]]) { x.save(); x.lineWidth = 3.5; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(sx, 26 - d); x.quadraticCurveTo(sx - 5, 18 - d, sx, 12 - d); x.quadraticCurveTo(sx + 5, 6 - d, sx, 2 - d); x.stroke(); x.restore(); }
    },
    creditos() {
      forma(() => { x.beginPath(); x.moveTo(48, 82); x.bezierCurveTo(14, 58, 8, 36, 22, 24); x.bezierCurveTo(34, 14, 46, 22, 48, 32); x.bezierCurveTo(50, 22, 62, 14, 74, 24); x.bezierCurveTo(88, 36, 82, 58, 48, 82); x.closePath(); }, radial(40, 40, 46, ['#ffd0e0', '#ff5a8a', '#b81a4a']));
      brilho(30, 34, 6); brilho(66, 30, 3.5);
    },
    fichas() {
      forma(circ(48, 50, 34), radial(48, 50, 34, ['#fff6c0', '#ffcf3a', '#b87a10']));
      forma(circ(48, 50, 25), radial(48, 50, 25, ['#ffe28a', '#d89a18']), { borda: 3 });
      x.save(); x.lineWidth = 3; x.strokeStyle = 'rgba(120,70,0,.7)'; x.beginPath(); x.arc(48, 50, 16, 0, TAU); x.moveTo(32, 50); x.lineTo(64, 50); x.stroke(); x.beginPath(); x.arc(48, 50, 6, 0, TAU); x.stroke(); x.restore();
      brilho(34, 32, 6);
    },
    vitorias() { estrela(48, 50, 38, 16, 5, ['#ffffff', '#ffd84a', '#d08a10']); brilho(64, 26, 6); },
    troca() {
      for (const s of [1, -1]) {
        x.save(); x.translate(48, 48); x.rotate(s > 0 ? 0 : Math.PI);
        x.lineCap = 'round'; x.lineWidth = 14; x.strokeStyle = TINTA; x.beginPath(); x.arc(0, 0, 26, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
        x.lineWidth = 7; x.strokeStyle = s > 0 ? '#3d8bfd' : '#27a356'; x.stroke();
        forma(poly([[18, -30], [34, -8], [10, -6]]), s > 0 ? '#3d8bfd' : '#27a356', { borda: 5 });
        x.restore();
      }
    },
    temporada() {
      forma(poly([[14, 70], [10, 26], [30, 46], [48, 16], [66, 46], [86, 26], [82, 70]]), grad(10, 16, 86, 70, ['#fff4b0', '#ffcf3a', '#c87a10']));
      forma(ret(14, 66, 68, 14, 4), grad(0, 66, 0, 80, ['#ffd84a', '#a86a08']));
      [[30, 73, '#e2384e'], [48, 73, '#3d8bfd'], [66, 73, '#e2384e']].forEach(([cx, cy, c]) => forma(circ(cx, cy, 4.5), c, { borda: 3 }));
      for (const [cx, cy] of [[10, 26], [48, 16], [86, 26]]) forma(circ(cx, cy, 5), '#fff', { borda: 3 });
    },
    calendario() {
      forma(ret(14, 18, 68, 66, 8), '#fff6e8'); forma(ret(14, 18, 68, 18, 8), grad(0, 18, 0, 36, ['#ff7a8a', '#c81e36']));
      for (const xx of [30, 66]) forma(ret(xx - 3, 10, 6, 16, 3), '#8a98b8', { borda: 4 });
      x.fillStyle = '#c8bca8'; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) x.fillRect(22 + i * 14, 44 + j * 12, 9, 7);
      x.fillStyle = '#e2384e'; x.fillRect(50, 56, 9, 7);
    },
    presente() {
      forma(ret(16, 40, 64, 44, 6), grad(0, 40, 0, 84, ['#7ad8ff', '#2a8ad8']));
      forma(ret(12, 30, 72, 14, 5), grad(0, 30, 0, 44, ['#9ae8ff', '#3aa0e8']));
      x.fillStyle = '#ffcf3a'; x.fillRect(42, 30, 12, 54); x.strokeStyle = TINTA; x.lineWidth = 3; x.strokeRect(42, 30, 12, 54);
      for (const s of [-1, 1]) forma(() => { x.beginPath(); x.ellipse(48 + s * 14, 22, 14, 8, s * 0.4, 0, TAU); }, '#ffcf3a', { borda: 5 });
    },
    visual() {
      forma(() => { x.beginPath(); x.moveTo(48, 12); x.bezierCurveTo(86, 12, 92, 58, 70, 66); x.bezierCurveTo(58, 70, 62, 84, 48, 84); x.bezierCurveTo(16, 84, 6, 56, 10, 40); x.bezierCurveTo(14, 22, 30, 12, 48, 12); x.closePath(); }, grad(0, 12, 0, 84, ['#ffe8c8', '#d8a870']));
      [['#e2384e', 30, 32], ['#ffcf3a', 50, 26], ['#27a356', 68, 36], ['#3d8bfd', 26, 54]].forEach(([c, cx, cy]) => forma(circ(cx, cy, 7), c, { borda: 4 }));
      forma(circ(52, 62, 7), '#fff6e8', { borda: 4 });
    },
    missao() { D.missoes(); },
  };
  const url = {};
  function desenhar(nome) {
    const c = document.createElement('canvas'); c.width = c.height = S; x = c.getContext('2d');
    x.translate(S / 2, S / 2); x.scale(0.92, 0.92); x.translate(-S / 2, -S / 2);
    try { D[nome](); } catch (e) { console.warn('ícone', nome, e); }
    return c.toDataURL();
  }
  Object.keys(D).forEach(n => { ICONES['m-' + n] = url[n] = desenhar(n); });
  return { HD: new Set(Object.keys(D).map(n => 'm-' + n)) };
})();
// os ícones HD não são pixel art: aparecem suavizados
ico = function (nome, cls = '') {
  if (!ICONES[nome]) return '';
  return `<img class="ico ${ICO3.HD.has(nome) ? 'icohd' : 'icopx'} ${cls}" src="${ICONES[nome]}" alt="" draggable="false">`;
};
