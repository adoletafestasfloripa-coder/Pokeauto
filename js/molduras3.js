'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: 50 molduras novas (medalhões HD)
//  O pintor de medalhões veio do Pokélatro (Ballitro/js/molduras_hd.js):
//  metal em relevo, filigrana em espiral, gemas lapidadas, asas, chamas,
//  cristais... Aqui entram 50 temas próprios do Poké Auto Chess (tipos,
//  lendários, Mega, líderes de ginásio, Poké Bolas, estações e realeza),
//  à venda na Loja (aba Molduras) por Fichas, conforme a raridade.
//  Geometria (em 480): a foto é um círculo de raio ~149 no centro; o aro
//  fica entre 146 e 176 e os enfeites vão até a borda. Desenha em 240 px.
// =====================================================================
const MOLD3 = (() => {
  const S = 480, C = 240, TAU = Math.PI * 2;
  const METAL = {
    ouro: ['#fff8c8', '#ffd75a', '#d39a1e', '#8a5408', '#2e1804'],
    prata: ['#ffffff', '#e4eaf6', '#a4b0c6', '#5e687e', '#1e2230'],
    rose: ['#fff2ee', '#ffc4c0', '#d8828c', '#8a3a50', '#2e0c18'],
    obsidiana: ['#b8a8f0', '#6a58b0', '#36286a', '#1a1238', '#06030e'],
    bronze: ['#ffe4b8', '#e0a060', '#a46030', '#5a3012', '#221006'],
    gelo: ['#ffffff', '#dff6ff', '#8ccfef', '#3a7ab8', '#0e2448'],
    jade: ['#e8ffe0', '#9ee08a', '#4aa050', '#1e5a2a', '#08200e'],
    rubi: ['#ffe0e4', '#ff7080', '#d42a40', '#7a0c1c', '#2a0208'],
    branco: ['#ffffff', '#fbf6ee', '#e0d6c6', '#a89a86', '#2a2236'],
  };
  const GEMA = {
    rubi: ['#ffd8de', '#ff2c4a', '#6a0016'], safira: ['#dceaff', '#2f6cff', '#0a1c6a'], esmeralda: ['#d8ffe4', '#1fc46a', '#04502a'],
    ametista: ['#f2deff', '#a04ae8', '#3a0a70'], topazio: ['#fff6c8', '#ffb31a', '#8a4800'], diamante: ['#ffffff', '#cdeeff', '#6a9ac8'],
    rosa: ['#ffe6f4', '#ff5ab4', '#8a0a52'], agua: ['#e0fbff', '#2ec8ff', '#0a4a80'], onix: ['#b0a8c8', '#3a3050', '#0a0614'],
    citrino: ['#fffbd0', '#ffe02a', '#9a7a00'], fogo: ['#fff0c8', '#ff6a1a', '#8a1400'], jade: ['#e8ffe8', '#5ad07a', '#145a2a'],
  };
  const rad = (a) => ((a - 90) * Math.PI) / 180;
  const P = (a, r) => [C + Math.cos(rad(a)) * r, C + Math.sin(rad(a)) * r];
  let x;   // contexto atual

  // ---------- metal: brilho em faixas (luz vindo do alto à esquerda) ----------
  function brilhoMetal(pal) {
    const g = x.createLinearGradient(0, 0, S, S);
    const seq = [1, 0, 2, 1, 3, 2, 0, 1, 2, 3, 1, 0, 2];
    seq.forEach((k, i) => g.addColorStop(i / (seq.length - 1), pal[k]));
    return g;
  }
  // traço em relevo: contorno escuro, corpo metálico e um fio de luz
  function relevo(caminho, w, pal, luz = 0.75) {
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    caminho(); x.strokeStyle = pal[4]; x.lineWidth = w + 4.5; x.stroke();
    caminho(); x.strokeStyle = brilhoMetal(pal); x.lineWidth = w; x.stroke();
    x.translate(-w * 0.2, -w * 0.26); caminho(); x.globalAlpha = luz; x.strokeStyle = pal[0]; x.lineWidth = Math.max(1, w * 0.3); x.stroke();
    x.restore();
  }
  // forma cheia em metal, com contorno
  function cheio(caminho, pal, contorno = 3) {
    x.save(); caminho(); x.fillStyle = brilhoMetal(pal); x.fill();
    x.lineWidth = contorno; x.strokeStyle = pal[4]; x.lineJoin = 'round'; x.stroke(); x.restore();
  }
  // ---------- o aro ----------
  function aro(pal, o = {}) {
    const r1 = o.r1 || 146, r2 = o.r2 || 176;
    x.save();
    const anel = () => { x.beginPath(); x.arc(C, C, r2, 0, TAU); x.arc(C, C, r1, 0, TAU, true); };
    anel();
    const g = x.createConicGradient(-Math.PI * 0.75, C, C);
    [[0, 1], [0.08, 0], [0.18, 1], [0.3, 2], [0.42, 3], [0.52, 2], [0.6, 1], [0.66, 0], [0.74, 1], [0.86, 2], [1, 1]].forEach(([s, k]) => g.addColorStop(s, pal[k]));
    x.fillStyle = g; x.fill();
    if (o.esmalte) {   // metade colorida (ex.: Poké Bola)
      x.save(); anel(); x.clip();
      o.esmalte.forEach(([a1, a2, cor]) => { x.beginPath(); x.moveTo(C, C); x.arc(C, C, r2 + 2, rad(a1), rad(a2)); x.closePath(); x.fillStyle = cor; x.fill(); });
      x.restore();
    }
    // volume de tubo: bordas escuras, meio claro
    anel();
    const t = x.createRadialGradient(C, C, r1, C, C, r2);
    t.addColorStop(0, 'rgba(0,0,0,.45)'); t.addColorStop(0.3, 'rgba(255,255,255,.12)'); t.addColorStop(0.55, 'rgba(255,255,255,.28)'); t.addColorStop(1, 'rgba(0,0,0,.5)');
    x.fillStyle = t; x.fill();
    // padrão gravado
    const rm = (r1 + r2) / 2;
    if (o.padrao === 'contas') for (let k = 0; k < (o.n || 36); k++) { const [px, py] = P((360 / (o.n || 36)) * k, rm); perola(px, py, (r2 - r1) * 0.22, pal); }
    if (o.padrao === 'corda') { x.lineCap = 'round'; for (let k = 0; k < 64; k++) { const a = (360 / 64) * k, [ax, ay] = P(a, r1 + 4), [bx, by] = P(a + 4, r2 - 4); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(ax - 1, ay - 1); x.lineTo(bx - 1, by - 1); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.2; x.stroke(); } }
    if (o.padrao === 'gravado') { x.setLineDash([10, 7]); x.beginPath(); x.arc(C, C, rm, 0, TAU); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2.5; x.stroke(); x.setLineDash([]); }
    if (o.padrao === 'escamas') for (let k = 0; k < 40; k++) for (const rr of [r1 + 8, r2 - 8]) { const a = (360 / 40) * k + (rr > rm ? 4.5 : 0), [px, py] = P(a, rr); x.beginPath(); x.arc(px, py, 7, rad(a) + 0.3, rad(a) + Math.PI - 0.3); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.stroke(); }
    if (o.gemas) o.gemas.forEach(([a, cor, r]) => { const [px, py] = P(a, rm); gema(px, py, r || (r2 - r1) * 0.36, cor, pal); });
    // contornos e chanfros
    x.lineWidth = 4; x.strokeStyle = pal[4];
    x.beginPath(); x.arc(C, C, r2, 0, TAU); x.stroke(); x.beginPath(); x.arc(C, C, r1, 0, TAU); x.stroke();
    x.lineCap = 'round';
    x.beginPath(); x.arc(C, C, r2 - 3, rad(280), rad(380)); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.5; x.stroke();
    x.beginPath(); x.arc(C, C, r1 + 3, rad(100), rad(200)); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.stroke();
    x.restore();
  }
  const aroFino = (pal, r, w = 6) => relevo(() => { x.beginPath(); x.arc(C, C, r, 0, TAU); }, w, pal, 0.6);

  // ---------- filigrana: volutas em espiral, folhinhas e contas ----------
  function voluta(bx, by, ang, tam, sent, pal, w) {
    const pts = [[bx, by]]; let px = bx, py = by;
    const N = 28;
    for (let i = 1; i <= N; i++) { const t = i / N, th = ang + sent * 4.8 * Math.pow(t, 2.1), ds = (tam / N) * 1.9 * (1 - 0.72 * t); px += Math.cos(th) * ds; py += Math.sin(th) * ds; pts.push([px, py]); }
    relevo(() => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } }, w, pal);
    const [ex, ey] = pts[pts.length - 1];
    x.beginPath(); x.arc(ex, ey, w * 0.75, 0, TAU); x.fillStyle = pal[1]; x.fill(); x.lineWidth = 2; x.strokeStyle = pal[4]; x.stroke();
  }
  function filigrana(pal, o = {}) {
    const n = o.n || 12, r = o.r || 178, tam = (o.tam || 46) * 1.3, w = (o.w || 6) * 1.25, giro = o.giro || 0, pula = o.pula || [];
    const livre = (a) => !pula.some((p) => Math.abs(((a - p + 540) % 360) - 180) < (o.folga || 16));
    // segunda camada: volutas menores entre as grandes (deixa a renda mais cheia)
    for (let k = 0; k < n; k++) {
      const a = giro + (360 / n) * (k + 0.5); if (!livre(a)) continue;
      const [bx, by] = P(a, r - 4), dir = rad(a);
      voluta(bx, by, dir - 0.9, tam * 0.5, -1, pal, w * 0.7); voluta(bx, by, dir + 0.9, tam * 0.5, 1, pal, w * 0.7);
    }
    for (let k = 0; k < n; k++) {
      const a = giro + (360 / n) * k;
      if (!livre(a)) continue;
      const [bx, by] = P(a, r), dir = rad(a);
      voluta(bx, by, dir - 0.55, tam, -1, pal, w);
      voluta(bx, by, dir + 0.55, tam, 1, pal, w);
      if (o.folha !== false) folha(...P(a, r + 4), dir, tam * 0.75, tam * 0.2, pal[1], pal[3], pal[4]);
      if (o.conta !== false) perola(...P(a, r + tam * 0.86), w * 0.95, o.perola ? null : pal);
    }
  }
  function folha(fx, fy, ang, len, wid, c1, c2, cont = '#1b1030') {
    x.save(); x.translate(fx, fy); x.rotate(ang);
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.9, len, 0); x.bezierCurveTo(len * 0.75, wid * 0.9, len * 0.3, wid, 0, 0);
    const g = x.createLinearGradient(0, -wid, len * 0.4, wid); g.addColorStop(0, c1); g.addColorStop(1, c2);
    x.fillStyle = g; x.fill(); x.lineWidth = 2.4; x.strokeStyle = cont; x.stroke();
    x.beginPath(); x.moveTo(len * 0.08, 0); x.quadraticCurveTo(len * 0.5, -wid * 0.15, len * 0.92, 0); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.4; x.stroke();
    x.restore();
  }
  function perola(px, py, r, pal) {
    const g = x.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
    if (pal) { g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[3]); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#efe6f4'); g.addColorStop(1, '#9a8aae'); }
    x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = g; x.fill(); x.lineWidth = 1.8; x.strokeStyle = pal ? pal[4] : '#3a2a4a'; x.stroke();
  }
  // ---------- gema lapidada num engaste ----------
  function gema(gx, gy, r, cor, pal = METAL.ouro, forma = 'redonda') {
    const [cl, cm, ce] = GEMA[cor] || GEMA.rubi;
    x.save();
    const corpo = () => { x.beginPath(); if (forma === 'gota') { x.moveTo(gx, gy - r * 1.45); x.bezierCurveTo(gx + r * 1.1, gy - r * 0.2, gx + r, gy + r, gx, gy + r); x.bezierCurveTo(gx - r, gy + r, gx - r * 1.1, gy - r * 0.2, gx, gy - r * 1.45); } else if (forma === 'losango') { x.moveTo(gx, gy - r * 1.3); x.lineTo(gx + r * 0.95, gy); x.lineTo(gx, gy + r * 1.3); x.lineTo(gx - r * 0.95, gy); x.closePath(); } else x.arc(gx, gy, r, 0, TAU); };
    // engaste
    x.save(); x.translate(gx, gy); x.scale(1.3, 1.3); x.translate(-gx, -gy); corpo(); x.restore();
    x.fillStyle = brilhoMetal(pal); x.fill(); x.lineWidth = 2.5; x.strokeStyle = pal[4]; x.stroke();
    // pedra
    corpo();
    const g = x.createRadialGradient(gx - r * 0.35, gy - r * 0.45, r * 0.05, gx, gy, r * 1.2);
    g.addColorStop(0, cl); g.addColorStop(0.45, cm); g.addColorStop(1, ce);
    x.fillStyle = g; x.fill(); x.lineWidth = 2; x.strokeStyle = '#120818'; x.stroke();
    // facetas
    x.save(); corpo(); x.clip();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.39; x.beginPath(); x.moveTo(gx + Math.cos(a) * r * 0.45, gy + Math.sin(a) * r * 0.45); x.lineTo(gx + Math.cos(a) * r * 1.4, gy + Math.sin(a) * r * 1.4); x.strokeStyle = k % 2 ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.22)'; x.lineWidth = 1.3; x.stroke(); }
    x.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.39; x[k ? 'lineTo' : 'moveTo'](gx + Math.cos(a) * r * 0.45, gy + Math.sin(a) * r * 0.45); } x.closePath(); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.stroke();
    x.restore();
    // brilho
    x.beginPath(); x.ellipse(gx - r * 0.34, gy - r * 0.42, r * 0.3, r * 0.15, -0.6, 0, TAU); x.fillStyle = 'rgba(255,255,255,.9)'; x.fill();
    brilhinho(gx + r * 0.45, gy - r * 0.55, r * 0.45);
    x.restore();
  }
  function brilhinho(bx, by, s, cor = '#ffffff') {
    x.beginPath(); x.moveTo(bx, by - s); x.quadraticCurveTo(bx + s * 0.15, by - s * 0.15, bx + s, by); x.quadraticCurveTo(bx + s * 0.15, by + s * 0.15, bx, by + s); x.quadraticCurveTo(bx - s * 0.15, by + s * 0.15, bx - s, by); x.quadraticCurveTo(bx - s * 0.15, by - s * 0.15, bx, by - s); x.fillStyle = cor; x.fill();
  }
  // ---------- enfeites ----------
  function pena(px, py, ang, len, wid, c1, c2) {
    x.save(); x.translate(px, py); x.rotate(ang);
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * 0.25, -wid, len * 0.8, -wid * 0.75, len, -wid * 0.1); x.bezierCurveTo(len * 0.85, wid * 0.6, len * 0.3, wid * 0.85, 0, 0);
    const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, c2); g.addColorStop(0.55, c1); g.addColorStop(1, '#ffffff');
    x.fillStyle = g; x.fill(); x.lineWidth = 2.4; x.strokeStyle = '#1b1030'; x.stroke();
    x.beginPath(); x.moveTo(2, 0); x.quadraticCurveTo(len * 0.5, -wid * 0.1, len * 0.95, -wid * 0.08); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.6; x.stroke();
    for (let k = 1; k < 5; k++) { const t = k / 5; x.beginPath(); x.moveTo(len * t, -wid * 0.05); x.lineTo(len * (t + 0.08), wid * 0.5 * (1 - t * 0.5)); x.strokeStyle = 'rgba(27,16,48,.25)'; x.lineWidth = 1; x.stroke(); }
    x.restore();
  }
  function asas(c1, c2, o = {}) {
    const esc = o.esc || 1;
    for (const lado of [-1, 1]) {
      const bx = C + lado * 150, by = C - (o.y || 20);
      for (let fila = 0; fila < 3; fila++) for (let k = 0; k < 6; k++) {
        const ang = lado > 0 ? -1.3 + k * 0.3 + fila * 0.12 : Math.PI + 1.3 - k * 0.3 - fila * 0.12;
        const len = (100 - fila * 26 - k * 7) * esc, wid = (17 - fila * 3) * esc;
        pena(bx + lado * fila * 6, by + k * 9 + fila * 6, ang, len, wid, fila === 2 ? '#ffffff' : c1, c2);
      }
    }
  }
  function chama(cx2, cy2, ang, h, w, cores = ['#c81e04', '#ff7a1a', '#ffe05a']) {
    x.save(); x.translate(cx2, cy2); x.rotate(ang + Math.PI / 2);
    const forma = (hh, ww) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-ww, -hh * 0.22, -ww * 0.7, -hh * 0.7, 0, -hh); x.bezierCurveTo(ww * 0.15, -hh * 0.78, ww * 0.85, -hh * 0.6, ww * 0.55, -hh * 0.38); x.bezierCurveTo(ww * 0.95, -hh * 0.2, ww * 0.6, 0, 0, 0); };
    forma(h, w); let g = x.createLinearGradient(0, 0, 0, -h); g.addColorStop(0, cores[0]); g.addColorStop(0.55, cores[1]); g.addColorStop(1, cores[2]);
    x.fillStyle = g; x.fill(); x.lineWidth = 2.4; x.strokeStyle = '#2a0a04'; x.stroke();
    x.translate(0, -h * 0.05); forma(h * 0.62, w * 0.55); g = x.createLinearGradient(0, 0, 0, -h * 0.6); g.addColorStop(0, cores[1]); g.addColorStop(1, '#fffbe0'); x.fillStyle = g; x.fill();
    x.restore();
  }
  function cristal(px, py, ang, len, wid, c1, c2, c3) {
    x.save(); x.translate(px, py); x.rotate(ang);
    const p = [[0, -wid], [len * 0.78, -wid * 0.8], [len, 0], [len * 0.78, wid * 0.8], [0, wid]];
    x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.fillStyle = c2; x.fill();
    x.beginPath(); x.moveTo(0, -wid); x.lineTo(len * 0.78, -wid * 0.8); x.lineTo(len, 0); x.lineTo(0, 0); x.closePath(); x.fillStyle = c1; x.fill();
    x.beginPath(); x.moveTo(0, wid); x.lineTo(len * 0.78, wid * 0.8); x.lineTo(len, 0); x.lineTo(0, wid * 0.2); x.closePath(); x.fillStyle = c3; x.fill();
    x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.lineWidth = 2.4; x.strokeStyle = '#120a26'; x.lineJoin = 'round'; x.stroke();
    x.beginPath(); x.moveTo(len * 0.1, -wid * 0.55); x.lineTo(len * 0.65, -wid * 0.5); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.6; x.stroke();
    x.restore();
  }
  function louros(a1, a2, r, c1, c2, lado = 1) {
    x.save(); x.beginPath(); x.arc(C, C, r, rad(a1), rad(a2), a2 < a1); x.strokeStyle = '#5a3a10'; x.lineWidth = 5; x.stroke(); x.restore();
    const n = Math.round(Math.abs(a2 - a1) / 9);
    for (let k = 0; k <= n; k++) {
      const a = a1 + ((a2 - a1) * k) / n, [px, py] = P(a, r), t = rad(a) + (a2 > a1 ? Math.PI / 2 : -Math.PI / 2);
      folha(px, py, t - 0.6, 34 - k * 0.6, 9, c1, c2); folha(px, py, t + 0.6, 30 - k * 0.6, 8, c1, c2);
    }
  }
  function coroa(cx2, cy2, s, pal, cor = 'rubi') {
    x.save(); x.translate(cx2, cy2); x.scale(s, s);
    cheio(() => { x.beginPath(); x.moveTo(-42, 10); x.lineTo(-48, -26); x.lineTo(-26, -6); x.lineTo(-14, -38); x.lineTo(0, -10); x.lineTo(14, -38); x.lineTo(26, -6); x.lineTo(48, -26); x.lineTo(42, 10); x.closePath(); }, pal, 3);
    cheio(() => { x.beginPath(); x.rect(-44, 4, 88, 16); }, pal, 3);
    x.restore();
    for (const [dx, dy] of [[-48, -26], [-14, -38], [14, -38], [48, -26]]) perola(cx2 + dx * s, cy2 + dy * s - 5 * s, 5 * s);
    gema(cx2, cy2 + 12 * s, 6.5 * s, cor, pal); gema(cx2 - 26 * s, cy2 + 12 * s, 4.5 * s, 'safira', pal); gema(cx2 + 26 * s, cy2 + 12 * s, 4.5 * s, 'safira', pal);
  }
  function pokebola(px, py, r) {
    x.save();
    x.beginPath(); x.arc(px, py, r + 6, 0, TAU); x.fillStyle = brilhoMetal(METAL.ouro); x.fill(); x.lineWidth = 3; x.strokeStyle = '#2e1804'; x.stroke();
    x.beginPath(); x.arc(px, py, r, Math.PI, 0); x.closePath(); let g = x.createLinearGradient(px, py - r, px, py); g.addColorStop(0, '#ff6a7a'); g.addColorStop(1, '#c4142c'); x.fillStyle = g; x.fill();
    x.beginPath(); x.arc(px, py, r, 0, Math.PI); x.closePath(); g = x.createLinearGradient(px, py, px, py + r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c8c8d8'); x.fillStyle = g; x.fill();
    x.fillStyle = '#1b1030'; x.fillRect(px - r, py - r * 0.1, r * 2, r * 0.2);
    x.beginPath(); x.arc(px, py, r, 0, TAU); x.lineWidth = 3; x.strokeStyle = '#1b1030'; x.stroke();
    x.beginPath(); x.arc(px, py, r * 0.32, 0, TAU); x.fillStyle = '#1b1030'; x.fill(); x.beginPath(); x.arc(px, py, r * 0.2, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.ellipse(px - r * 0.4, py - r * 0.5, r * 0.28, r * 0.13, -0.6, 0, TAU); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill();
    x.restore();
  }
  function estrela(px, py, ro, ri, n, c1, c2, cont = '#2e1804') {
    x.beginPath(); for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU - Math.PI / 2, r = k % 2 ? ri : ro; x[k ? 'lineTo' : 'moveTo'](px + Math.cos(a) * r, py + Math.sin(a) * r); } x.closePath();
    const g = x.createRadialGradient(px - ro * 0.2, py - ro * 0.3, 1, px, py, ro); g.addColorStop(0, c1); g.addColorStop(1, c2);
    x.fillStyle = g; x.fill(); x.lineWidth = 2.6; x.strokeStyle = cont; x.lineJoin = 'round'; x.stroke();
  }
  function lua(px, py, r, pal) {
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 2 + 8); const y = c.getContext('2d'), o = r + 4;
    y.beginPath(); y.arc(o, o, r, 0, TAU); y.fillStyle = '#000'; y.fill(); y.globalCompositeOperation = 'destination-out'; y.beginPath(); y.arc(o + r * 0.48, o - r * 0.22, r * 0.86, 0, TAU); y.fill();
    y.globalCompositeOperation = 'source-in'; const g = y.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[3]); y.fillStyle = g; y.fillRect(0, 0, c.width, c.height);
    x.save(); x.shadowColor = pal[4]; x.shadowBlur = 0; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { x.filter = 'brightness(0)'; x.drawImage(c, px - o + dx, py - o + dy); } x.filter = 'none'; x.drawImage(c, px - o, py - o); x.restore();
  }
  function laco(px, py, s, c1, c2) {
    x.save(); x.translate(px, py); x.scale(s, s); x.lineJoin = 'round';
    const pinta = (fn) => { fn(); const g = x.createLinearGradient(-40, -20, 40, 20); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1b1030'; x.stroke(); };
    pinta(() => { x.beginPath(); x.moveTo(-6, 4); x.lineTo(-22, 44); x.lineTo(-12, 38); x.lineTo(-6, 48); x.lineTo(2, 8); x.closePath(); });
    pinta(() => { x.beginPath(); x.moveTo(6, 4); x.lineTo(22, 44); x.lineTo(12, 38); x.lineTo(6, 48); x.lineTo(-2, 8); x.closePath(); });
    pinta(() => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-20, -26, -48, -16, -40, 4); x.bezierCurveTo(-34, 16, -14, 12, 0, 0); });
    pinta(() => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(20, -26, 48, -16, 40, 4); x.bezierCurveTo(34, 16, 14, 12, 0, 0); });
    x.beginPath(); x.moveTo(-34, -6); x.quadraticCurveTo(-22, -14, -10, -4); x.moveTo(34, -6); x.quadraticCurveTo(22, -14, 10, -4); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2.4; x.stroke();
    pinta(() => { x.beginPath(); x.ellipse(0, 1, 9, 10, 0, 0, TAU); });
    x.restore();
  }
  function pingente(px, py, s, cor, pal = METAL.ouro) {
    relevo(() => { x.beginPath(); x.arc(px, py, 8 * s, 0, TAU); }, 4 * s, pal);
    gema(px, py + 28 * s, 13 * s, cor, pal, 'gota');
  }
  function raio(px, py, ang, s) {
    x.save(); x.translate(px, py); x.rotate(ang); x.scale(s, s);
    x.beginPath(); [[-8, 0], [10, 0], [2, -16], [18, -16], [-6, -50], [-1, -26], [-14, -26]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath();
    const g = x.createLinearGradient(0, 0, 0, -50); g.addColorStop(0, '#ff9a00'); g.addColorStop(0.5, '#ffe14a'); g.addColorStop(1, '#fffbd0');
    x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2a1604'; x.lineJoin = 'round'; x.stroke();
    x.beginPath(); x.moveTo(-4, -4); x.lineTo(3, -18); x.lineTo(-2, -40); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.stroke();
    x.restore();
  }
  function engrenagem(px, py, r, dentes, pal) {
    cheio(() => { x.beginPath(); for (let k = 0; k < dentes * 2; k++) { const a0 = (k / (dentes * 2)) * TAU, rr = k % 2 ? r : r * 1.22; x.arc(px, py, rr, a0, a0 + TAU / (dentes * 2)); } x.closePath(); }, pal, 3);
    x.beginPath(); x.arc(px, py, r * 0.42, 0, TAU); x.fillStyle = pal[4]; x.fill();
    x.beginPath(); x.arc(px, py, r * 0.72, 0, TAU); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 2; x.stroke();
    gema(px, py, r * 0.28, 'topazio', pal);
  }
  function floco(px, py, r) {
    const braco = () => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU - Math.PI / 2, ex = px + Math.cos(a) * r, ey = py + Math.sin(a) * r; x.moveTo(px, py); x.lineTo(ex, ey); for (const t of [0.45, 0.7]) { const mx = px + Math.cos(a) * r * t, my = py + Math.sin(a) * r * t; for (const s of [-1, 1]) { x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + s * 0.7) * r * 0.26, my + Math.sin(a + s * 0.7) * r * 0.26); } } } };
    relevo(braco, 5, METAL.gelo, 0.9);
    gema(px, py, r * 0.2, 'diamante', METAL.prata);
  }
  function olho(px, py, r) {
    x.save(); x.beginPath(); x.moveTo(px - r * 1.6, py); x.quadraticCurveTo(px, py - r * 1.3, px + r * 1.6, py); x.quadraticCurveTo(px, py + r * 1.3, px - r * 1.6, py); x.closePath();
    x.fillStyle = brilhoMetal(METAL.ouro); x.fill(); x.lineWidth = 3; x.strokeStyle = '#2e1804'; x.stroke();
    x.beginPath(); x.moveTo(px - r * 1.3, py); x.quadraticCurveTo(px, py - r * 0.95, px + r * 1.3, py); x.quadraticCurveTo(px, py + r * 0.95, px - r * 1.3, py); x.fillStyle = '#fff8fd'; x.fill();
    const g = x.createRadialGradient(px - 3, py - 3, 1, px, py, r * 0.7); g.addColorStop(0, '#ffe0f8'); g.addColorStop(0.5, '#ff4ac8'); g.addColorStop(1, '#6a0a50');
    x.beginPath(); x.arc(px, py, r * 0.62, 0, TAU); x.fillStyle = g; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1b1030'; x.stroke();
    x.beginPath(); x.ellipse(px, py, r * 0.16, r * 0.45, 0, 0, TAU); x.fillStyle = '#1b1030'; x.fill();
    x.beginPath(); x.arc(px + r * 0.22, py - r * 0.24, r * 0.15, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.restore();
  }
  function nuvem(px, py, s) {
    const bolas = [[-30, 4, 18], [-12, -10, 22], [12, -12, 20], [30, 2, 17], [0, 6, 20]];
    for (const [dx, dy, r] of bolas) { x.beginPath(); x.arc(px + dx * s, py + dy * s, (r + 3) * s, 0, TAU); x.fillStyle = '#1b1030'; x.fill(); }
    for (const [dx, dy, r] of bolas) { const g = x.createRadialGradient(px + dx * s - 5, py + dy * s - 7, 2, px + dx * s, py + dy * s, r * s); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d4e4f8'); x.beginPath(); x.arc(px + dx * s, py + dy * s, r * s, 0, TAU); x.fillStyle = g; x.fill(); }
  }
  function concha(px, py, s) {
    x.save(); x.translate(px, py); x.scale(s, s);
    x.beginPath(); x.moveTo(0, 20); for (let k = 0; k <= 8; k++) { const a = Math.PI + (k / 8) * Math.PI; x.lineTo(Math.cos(a) * 34, -6 + Math.sin(a) * 30 + (k % 2 ? 4 : 0)); } x.closePath();
    const g = x.createLinearGradient(0, -36, 0, 20); g.addColorStop(0, '#ffe8e0'); g.addColorStop(1, '#ff9a8a'); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1b1030'; x.lineJoin = 'round'; x.stroke();
    for (let k = 1; k < 8; k++) { const a = Math.PI + (k / 8) * Math.PI; x.beginPath(); x.moveTo(0, 18); x.lineTo(Math.cos(a) * 30, -6 + Math.sin(a) * 26); x.strokeStyle = 'rgba(160,60,50,.5)'; x.lineWidth = 1.6; x.stroke(); }
    x.restore();
    perola(px, py - 2 * s, 7 * s);
  }
  function onda(px, py, ang, s) {
    x.save(); x.translate(px, py); x.rotate(ang); x.scale(s, s);
    x.beginPath(); x.moveTo(-26, 10); x.bezierCurveTo(-26, -16, 0, -30, 20, -18); x.bezierCurveTo(30, -12, 26, 2, 16, 0); x.bezierCurveTo(10, -10, 0, -6, 2, 4); x.bezierCurveTo(4, 10, 12, 12, 18, 10); x.closePath();
    const g = x.createLinearGradient(-26, -30, 20, 10); g.addColorStop(0, '#9ae4ff'); g.addColorStop(0.5, '#2f8cff'); g.addColorStop(1, '#0a3a9a');
    x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#0a1438'; x.lineJoin = 'round'; x.stroke();
    x.beginPath(); x.moveTo(-20, 0); x.bezierCurveTo(-18, -18, 2, -24, 16, -16); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.lineCap = 'round'; x.stroke();
    x.restore();
  }
  function flor(px, py, r, c1, c2) {
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - Math.PI / 2; x.save(); x.translate(px + Math.cos(a) * r * 0.55, py + Math.sin(a) * r * 0.55); x.rotate(a + Math.PI / 2);
      x.beginPath(); x.ellipse(0, 0, r * 0.42, r * 0.6, 0, 0, TAU); const g = x.createLinearGradient(0, -r * 0.6, 0, r * 0.6); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1b1030'; x.stroke(); x.restore(); }
    x.beginPath(); x.arc(px, py, r * 0.32, 0, TAU); x.fillStyle = '#ffcf3a'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1b1030'; x.stroke();
  }
  function pedra(px, py, s, c1, c2) {
    const v = [[-1, -0.25], [-0.5, -1], [0.6, -0.9], [1, 0.1], [0.45, 0.9], [-0.8, 0.75]];
    x.beginPath(); v.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](px + a * s, py + b * s)); x.closePath();
    const g = x.createLinearGradient(px - s, py - s, px + s, py + s); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill(); x.lineWidth = 2.6; x.strokeStyle = '#1b1030'; x.lineJoin = 'round'; x.stroke();
    x.beginPath(); x.moveTo(px - 0.7 * s, py - 0.3 * s); x.lineTo(px - 0.3 * s, py - 0.8 * s); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2; x.stroke();
  }
  function gosma(a, len, w) {
    const [px, py] = P(a, 170);
    x.save(); x.translate(px, py); x.rotate(rad(a) - Math.PI / 2);
    x.beginPath(); x.moveTo(-w, 0); x.bezierCurveTo(-w, len * 0.6, -w * 0.5, len, 0, len + w * 0.6); x.bezierCurveTo(w * 0.5, len, w, len * 0.6, w, 0); x.closePath();
    const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, '#7a2ab8'); g.addColorStop(1, '#d070ff'); x.fillStyle = g; x.fill(); x.lineWidth = 2.6; x.strokeStyle = '#1a0630'; x.stroke();
    x.beginPath(); x.moveTo(-w * 0.4, 4); x.lineTo(-w * 0.4, len * 0.7); x.strokeStyle = 'rgba(255,220,255,.7)'; x.lineWidth = 2; x.lineCap = 'round'; x.stroke();
    x.restore();
  }
  function chifre(lado) {
    x.save(); x.translate(C + lado * 70, C - 150);
    x.beginPath(); x.moveTo(-14 * lado, 6); x.bezierCurveTo(-10 * lado, -40, 20 * lado, -70, 50 * lado, -80); x.bezierCurveTo(30 * lado, -56, 18 * lado, -26, 16 * lado, 10); x.closePath();
    const g = x.createLinearGradient(0, 10, 50 * lado, -80); g.addColorStop(0, '#a88a5a'); g.addColorStop(0.6, '#fff2d0'); g.addColorStop(1, '#ffffff');
    x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2a1a08'; x.lineJoin = 'round'; x.stroke();
    for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(-10 * lado + k * 5 * lado, -k * 14); x.lineTo(14 * lado + k * 5 * lado, -k * 12 + 4); x.strokeStyle = 'rgba(90,60,20,.45)'; x.lineWidth = 1.8; x.stroke(); }
    x.restore();
  }
  function sol(px, py, r, escuro) {
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, L = k % 2 ? r * 0.55 : r * 0.95; x.beginPath(); x.moveTo(px + Math.cos(a - 0.13) * r * 0.9, py + Math.sin(a - 0.13) * r * 0.9); x.lineTo(px + Math.cos(a) * (r + L), py + Math.sin(a) * (r + L)); x.lineTo(px + Math.cos(a + 0.13) * r * 0.9, py + Math.sin(a + 0.13) * r * 0.9); x.closePath(); x.fillStyle = brilhoMetal(METAL.ouro); x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#2e1804'; x.stroke(); }
    x.beginPath(); x.arc(px, py, r, 0, TAU); const g = x.createRadialGradient(px - r * 0.3, py - r * 0.3, 1, px, py, r);
    if (escuro) { g.addColorStop(0, '#3a2a5a'); g.addColorStop(1, '#06020e'); } else { g.addColorStop(0, '#fffbe0'); g.addColorStop(0.6, '#ffd04a'); g.addColorStop(1, '#e08a00'); }
    x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2e1804'; x.stroke();
    if (escuro) { x.beginPath(); x.arc(px, py, r - 3, rad(250), rad(380)); x.strokeStyle = '#fff6c0'; x.lineWidth = 3; x.stroke(); }
  }
  function aurora() {
    const cores = ['#5affc8', '#4ad8ff', '#a070ff', '#ff70d0'];
    cores.forEach((c, i) => { x.save(); x.globalAlpha = 0.75; x.beginPath(); x.arc(C, C, 196 + i * 9, rad(200 + i * 6), rad(520 - i * 6)); x.strokeStyle = c; x.lineWidth = 9; x.lineCap = 'round'; x.shadowColor = c; x.shadowBlur = 14; x.stroke(); x.restore(); });
  }

  function sino(px, py, s, pal) {
    x.save(); x.translate(px, py); x.scale(s, s);
    cheio(() => { x.beginPath(); x.moveTo(-6, -34); x.quadraticCurveTo(-26, -30, -26, -4); x.quadraticCurveTo(-28, 14, -36, 20); x.lineTo(36, 20); x.quadraticCurveTo(28, 14, 26, -4); x.quadraticCurveTo(26, -30, 6, -34); x.closePath(); }, pal, 3);
    x.beginPath(); x.moveTo(-30, 14); x.lineTo(30, 14); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2.5; x.stroke();
    x.beginPath(); x.moveTo(-14, -24); x.quadraticCurveTo(-18, -4, -16, 8); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.lineCap = 'round'; x.stroke();
    x.restore(); perola(px, py + 26 * s, 7 * s, pal); relevo(() => { x.beginPath(); x.arc(px, py - 38 * s, 6 * s, 0, TAU); }, 3 * s, pal);
  }
  function escudo(px, py, s, cor) {
    x.save(); x.translate(px, py); x.scale(s, s);
    cheio(() => { x.beginPath(); x.moveTo(0, -36); x.quadraticCurveTo(18, -28, 32, -30); x.quadraticCurveTo(34, 10, 0, 38); x.quadraticCurveTo(-34, 10, -32, -30); x.quadraticCurveTo(-18, -28, 0, -36); x.closePath(); }, METAL.prata, 3);
    x.beginPath(); x.moveTo(0, -28); x.quadraticCurveTo(13, -22, 24, -23); x.quadraticCurveTo(25, 6, 0, 28); x.quadraticCurveTo(-25, 6, -24, -23); x.quadraticCurveTo(-13, -22, 0, -28); x.fillStyle = cor; x.fill();
    x.restore(); gema(px, py, 9 * s, 'safira', METAL.ouro);
  }
  function espada(ang, pal) {
    x.save(); x.translate(C, C); x.rotate(ang);
    cheio(() => { x.beginPath(); x.moveTo(-7, -150); x.lineTo(0, -232); x.lineTo(7, -150); x.closePath(); }, METAL.prata, 2.5);
    cheio(() => { x.beginPath(); x.rect(-26, -152, 52, 10); }, pal, 2.5);
    x.restore();
  }
  function tufo(a, len, c1, c2) { const [px, py] = P(a, 166); pena(px, py, rad(a) + (Math.sin(a) * 0.3), len, len * 0.32, c1, c2); }
  // pedra de evolução: gema grande com o símbolo dentro
  function pedraEvo(px, py, r, cor, simbolo) {
    gema(px, py, r, cor, METAL.prata, 'gota');
    x.save(); x.globalAlpha = 0.9;
    if (simbolo === 'chama') chama(px, py + r * 0.55, -Math.PI / 2, r * 1.1, r * 0.42, ['#ffb060', '#fff0c0', '#ffffff']);
    if (simbolo === 'gota') { x.beginPath(); x.moveTo(px, py - r * 0.6); x.bezierCurveTo(px + r * 0.5, py, px + r * 0.4, py + r * 0.45, px, py + r * 0.45); x.bezierCurveTo(px - r * 0.4, py + r * 0.45, px - r * 0.5, py, px, py - r * 0.6); x.fillStyle = '#e8fbff'; x.fill(); }
    if (simbolo === 'raio') raio(px, py + r * 0.4, 0, r * 0.024 * 20 / 20);
    if (simbolo === 'folha') folha(px - r * 0.4, py + r * 0.35, -0.9, r * 1.0, r * 0.28, '#e8ffd8', '#7ad85a');
    if (simbolo === 'lua') { x.beginPath(); x.arc(px, py, r * 0.42, 0.6, 5.2); x.arc(px + r * 0.2, py - r * 0.1, r * 0.34, 4.9, 0.9, true); x.fillStyle = '#fff6ff'; x.fill(); }
    if (simbolo === 'sol') { estrela(px, py, r * 0.55, r * 0.3, 8, '#ffffff', '#ffd75a', 'rgba(0,0,0,0)'); }
    x.restore();
  }

  // =================== AS 50 MOLDURAS NOVAS DO POKÉ AUTO CHESS ===================
  const M = METAL;
  const anel = (n, fn, giro = 0) => { for (let k = 0; k < n; k++) fn((360 / n) * k + giro, k); };
  const esmalteListras = (cor, n) => Array.from({ length: n }, (_, i) => [i * (360 / n), i * (360 / n) + 360 / n / 2, cor]);
  const TEMAS = {
    // ---- tipos ----
    m_brasa: { luz: '#ff7a2e', part: 'brasa', d() { anel(12, (a, k) => chama(...P(a, 168), rad(a), k % 2 ? 50 : 76, 21), 15); aro(M.bronze, { padrao: 'corda', gemas: [[90, 'fogo'], [270, 'fogo']] }); sol(C, C - 190, 22); gema(C, C + 176, 14, 'fogo', M.ouro, 'gota'); } },
    m_mare: { luz: '#4ab8ff', part: 'bolha', d() { anel(12, (a) => onda(...P(a, 188), rad(a) + Math.PI / 2, 1.1), 15); aro(M.gelo, { padrao: 'contas', n: 38 }); perola(C, C - 184, 20); concha(C, C + 188, 1.15); } },
    m_tempestade: { luz: '#ffe14a', part: 'faisca', raios: 1, d() { anel(10, (a, k) => raio(...P(a, 166), rad(a) + Math.PI / 2, k % 2 ? 0.95 : 1.25), 18); aro(M.obsidiana, { padrao: 'gravado', gemas: [[90, 'citrino'], [270, 'citrino']] }); estrela(C, C - 186, 28, 11, 4, '#ffffff', '#ffe14a'); gema(C, C + 176, 14, 'citrino', M.ouro, 'losango'); } },
    m_bosque: { luz: '#7ae060', part: 'folha', d() { louros(200, 340, 184, '#9ae070', '#1e6a2a'); louros(160, 20, 184, '#9ae070', '#1e6a2a'); aro(M.jade, { padrao: 'corda' }); flor(C, C - 186, 22, '#fff6c8', '#ffd040'); for (const a of [-40, 40]) flor(...P(a, 182), 14, '#ffffff', '#c8f0b0'); gema(C, C + 176, 14, 'esmeralda', M.ouro, 'gota'); } },
    m_geada: { luz: '#9fe6ff', part: 'neve', d() { anel(14, (a, k) => cristal(...P(a, 168), rad(a), k % 2 ? 42 : 66, k % 2 ? 9 : 12, '#ffffff', '#a8e8ff', '#4aa8d8'), 12); aro(M.gelo, { padrao: 'escamas' }); floco(C, C - 192, 30); floco(C - 62, C - 176, 16); floco(C + 62, C - 176, 16); } },
    m_rocha: { luz: '#d8a050', part: 'poeira', d() { anel(14, (a, k) => pedra(...P(a, 186), k % 2 ? 15 : 22, k % 3 ? '#c8a070' : '#a8a8b8', k % 3 ? '#5a3a1a' : '#3a3a48'), 6); aro(M.bronze, { padrao: 'escamas', gemas: [[0, 'topazio', 14], [180, 'topazio', 12]] }); } },
    m_veneno: { luz: '#c060ff', part: 'bolha', d() { aro(M.obsidiana, { padrao: 'contas', n: 32 }); [95, 120, 145, 170, 195, 220, 245, 268].forEach((a, i) => gosma(a, 22 + (i % 3) * 14, 9)); filigrana(M.jade, { n: 6, tam: 34, giro: 300, pula: [60, 120, 180, 240] }); gema(C, C - 180, 17, 'ametista', M.jade); } },
    m_espectro: { luz: '#8a4ae8', part: 'fantasma', d() { anel(12, (a, k) => chama(...P(a, 166), rad(a), k % 2 ? 46 : 68, 19, ['#1a0640', '#7a3ad8', '#e8d0ff']), 15); aro(M.obsidiana, { padrao: 'gravado', gemas: [[60, 'ametista'], [300, 'ametista']] }); lua(C, C - 194, 30, M.obsidiana); olho(C, C + 182, 16); } },
    m_mente: { luz: '#ff6ad8', part: 'estrela', raios: 1, d() { filigrana(M.rose, { n: 12, tam: 46, pula: [0, 180] }); aro(M.rose, { padrao: 'contas', n: 36, gemas: [[90, 'rosa'], [270, 'rosa']] }); olho(C, C - 190, 26); pingente(C, C + 176, 1, 'rosa', M.rose); } },
    m_punho: { luz: '#ff5a5a', part: 'faisca', d() { filigrana(M.prata, { n: 8, tam: 38, pula: [0, 180], folha: false }); aro(M.prata, { esmalte: esmalteListras('#d02838', 16) }); estrela(C, C - 186, 26, 12, 5, '#fff6c8', '#ff6a4a'); laco(C, C + 186, 1.15, '#ff5a5a', '#8a0a18'); } },
    m_ceu: { luz: '#8fd0ff', part: 'pena', d() { asas('#f0f8ff', '#5a98e0'); aro(M.prata, { padrao: 'contas', n: 36, gemas: [[180, 'agua', 13]] }); nuvem(C, C - 188, 1.15); } },
    m_dragao: { luz: '#7a6aff', part: 'brasa', raios: 1, d() { asas('#8a6aff', '#1a0a6a', { esc: 1.05 }); chifre(-1); chifre(1); aro(M.obsidiana, { padrao: 'escamas', gemas: [[90, 'safira'], [270, 'safira']] }); gema(C, C - 176, 15, 'fogo', M.ouro); pingente(C, C + 176, 1.15, 'safira'); } },
    m_casulo: { luz: '#c8e060', part: 'folha', d() { anel(16, (a, k) => folha(...P(a, 172), rad(a) + (k % 2 ? 0.4 : -0.4), k % 2 ? 46 : 60, 15, '#d8f080', '#4a8a1a'), 11); aro(M.ouro, { padrao: 'corda', gemas: [[90, 'citrino'], [270, 'citrino']] }); gema(C, C - 184, 20, 'citrino', M.ouro, 'gota'); perola(C, C + 180, 12, M.ouro); } },
    m_fada: { luz: '#ffaae0', part: 'petala', raios: 1, d() { anel(10, (a, k) => estrela(...P(a, 192), k % 2 ? 13 : 19, k % 2 ? 6 : 8, 4, '#ffffff', '#ffb0e0', '#5a1040'), 18); aro(M.rose, { padrao: 'contas', n: 40 }); flor(C, C - 186, 24, '#fff0fa', '#ff8ad0'); laco(C, C + 186, 1.1, '#ffb0e0', '#c04a98'); } },
    m_aco: { luz: '#c8d8f0', part: 'faisca', d() { anel(8, (a, k) => engrenagem(...P(a, 190), k % 2 ? 19 : 26, k % 2 ? 9 : 12, M.prata), 22.5); aro(M.prata, { padrao: 'gravado', gemas: [[90, 'safira'], [270, 'safira']] }); engrenagem(C, C - 196, 32, 14, M.prata); } },
    m_terra: { luz: '#e0a060', part: 'poeira', d() { anel(10, (a, k) => cristal(...P(a, 168), rad(a), k % 2 ? 38 : 56, k % 2 ? 10 : 13, '#ffe0b0', '#d88a40', '#7a3a10'), 18); anel(5, (a) => pedra(...P(a, 194), 14, '#c8a070', '#5a3a1a'), 0); aro(M.bronze, { padrao: 'corda', gemas: [[180, 'topazio', 14]] }); } },
    m_classico: { luz: '#a8c8ff', part: null, d() { aroFino(M.prata, 186, 5); aro(M.prata, { padrao: 'contas', n: 40, gemas: [[90, 'safira', 11], [270, 'safira', 11]] }); laco(C, C - 190, 1.05, '#5a8aff', '#1a3a9a'); gema(C, C + 176, 13, 'diamante', M.prata); } },
    m_estrelado: { luz: '#8a7aff', part: 'estrela', d() { aurora(); anel(10, (a, k) => estrela(...P(a, 196), k % 2 ? 12 : 18, k % 2 ? 5 : 8, 4, '#ffffff', '#b8c8ff', '#120a2e'), 18); aro(M.obsidiana, { padrao: 'gravado' }); lua(C, C - 196, 30, M.prata); gema(C, C + 176, 13, 'ametista', M.prata); } },
    // ---- lendários e especiais ----
    m_articuno: { luz: '#9fe6ff', part: 'neve', raios: 1, d() { asas('#e8f8ff', '#3a8ad8', { esc: 1.1 }); aro(M.gelo, { padrao: 'contas', n: 40, gemas: [[90, 'agua'], [270, 'agua']] }); floco(C, C - 194, 32); pingente(C, C + 176, 1.1, 'diamante', M.prata); } },
    m_zapdos: { luz: '#ffe14a', part: 'faisca', raios: 1, d() { asas('#fff6a0', '#c89a00', { esc: 1.1 }); anel(6, (a) => raio(...P(a, 170), rad(a) + Math.PI / 2, 1), 30); aro(M.ouro, { padrao: 'gravado', gemas: [[90, 'citrino'], [270, 'citrino']] }); estrela(C, C - 190, 30, 12, 4, '#ffffff', '#ffe14a'); } },
    m_moltres: { luz: '#ff8a2e', part: 'brasa', raios: 1, d() { asas('#ffd060', '#d83a08', { esc: 1.1 }); anel(8, (a, k) => chama(...P(a, 168), rad(a), k % 2 ? 44 : 62, 18), 22.5); aro(M.ouro, { padrao: 'corda', gemas: [[90, 'fogo'], [270, 'fogo']] }); chama(C, C - 182, -Math.PI / 2, 58, 22); } },
    m_genoma: { luz: '#c08aff', part: 'estrela', raios: 1, d() { filigrana(M.obsidiana, { n: 12, tam: 48, pula: [0] }); aro(M.obsidiana, { padrao: 'escamas', gemas: [[60, 'ametista'], [120, 'ametista'], [240, 'ametista'], [300, 'ametista']] }); gema(C, C - 186, 24, 'ametista', M.prata, 'losango'); pingente(C, C + 176, 1.1, 'ametista', M.prata); } },
    m_bolha: { luz: '#ffb0e8', part: 'bolha', raios: 1, d() { anel(16, (a, k) => perola(...P(a, 184), k % 2 ? 9 : 14, k % 2 ? null : M.rose), 0); aro(M.rose, { padrao: 'contas', n: 36 }); gema(C, C - 186, 22, 'rosa', M.rose); perola(C, C + 182, 14); } },
    m_megaevo: { luz: '#ffffff', part: 'estrela', raios: 1, arco: 1, d() { filigrana(M.obsidiana, { n: 12, tam: 44, pula: [0] }); aro(M.obsidiana, { padrao: 'corda', gemas: ['rosa', 'citrino', 'agua', 'ametista', 'rosa', 'citrino', 'agua', 'ametista'].map((c, i) => [i * 45 + 22.5, c, 11]) }); gema(C, C - 190, 28, 'ametista', M.prata); estrela(C, C - 190, 14, 6, 4, '#ffffff', '#fff6c0', 'rgba(0,0,0,0)'); pingente(C, C + 176, 1.1, 'diamante', M.prata); } },
    m_raro: { luz: '#ffe9a0', part: 'estrela', raios: 1, d() { anel(14, (a, k) => estrela(...P(a, 190), k % 2 ? 12 : 20, k % 2 ? 5 : 8, 4, '#ffffff', '#ffd75a'), 0); aro(M.prata, { padrao: 'contas', n: 40, gemas: [[90, 'diamante'], [270, 'diamante']] }); estrela(C, C - 194, 32, 13, 4, '#ffffff', '#ffe9a0'); } },
    m_chavemega: { luz: '#e0a0ff', part: 'faisca', raios: 1, d() { aroFino(M.ouro, 188, 6); aro(M.obsidiana, { padrao: 'gravado' }); [['rosa', 0], ['citrino', 90], ['agua', 180], ['ametista', 270]].forEach(([c, a]) => gema(...P(a, 186), 20, c, M.ouro)); anel(4, (a) => perola(...P(a, 186), 8, M.ouro), 45); } },
    // ---- líderes de ginásio ----
    m_brock: { luz: '#c8a070', part: 'poeira', d() { anel(10, (a, k) => pedra(...P(a, 188), k % 2 ? 16 : 23, '#b8b0a8', '#4a4038'), 18); aro(M.bronze, { padrao: 'escamas' }); gema(C, C - 184, 22, 'topazio', M.bronze, 'losango'); pingente(C, C + 176, 1, 'topazio', M.bronze); } },
    m_misty: { luz: '#3d8bdd', part: 'bolha', d() { anel(10, (a) => onda(...P(a, 188), rad(a) + Math.PI / 2, 1), 18); aro(M.prata, { padrao: 'contas', n: 36 }); gema(C, C - 186, 22, 'agua', M.prata, 'gota'); estrela(C, C + 184, 20, 9, 5, '#fff6c8', '#ffb040'); } },
    m_surge: { luz: '#f0c418', part: 'faisca', d() { anel(6, (a, k) => raio(...P(a, 168), rad(a) + Math.PI / 2, 1.1), 30); anel(6, (a) => engrenagem(...P(a, 194), 15, 8, M.prata), 0); aro(M.ouro, { padrao: 'gravado' }); estrela(C, C - 186, 26, 11, 8, '#ffffff', '#ffd040'); } },
    m_erika: { luz: '#7ae060', part: 'petala', d() { louros(200, 330, 184, '#9ae070', '#1e6a2a'); louros(160, 30, 184, '#9ae070', '#1e6a2a'); aro(M.jade, { padrao: 'contas', n: 36 }); [['#ff8a9a', '#c8283c'], ['#ffd060', '#ff8a1a'], ['#fff6a0', '#d8b820'], ['#a0e8a0', '#2a9a3a'], ['#a0d0ff', '#2a6ad8'], ['#e0b0ff', '#8a3ad8']].forEach(([c1, c2], i) => flor(...P(-50 + i * 20, 184), 13, c1, c2)); } },
    m_sabrina: { luz: '#f2607e', part: 'estrela', raios: 1, d() { filigrana(M.rose, { n: 10, tam: 42, pula: [0, 180] }); aro(M.ouro, { padrao: 'gravado', gemas: [[90, 'rosa'], [270, 'rosa']] }); lua(C - 36, C - 186, 18, M.ouro); olho(C + 18, C - 190, 18); gema(C, C + 176, 14, 'ametista', M.ouro); } },
    m_blaine: { luz: '#ff6a2a', part: 'brasa', d() { anel(10, (a, k) => chama(...P(a, 168), rad(a), k % 2 ? 46 : 66, 20, ['#a01004', '#ff5a1a', '#ffd060']), 18); anel(5, (a) => pedra(...P(a, 196), 13, '#5a4040', '#1a0a0a'), 0); aro(M.bronze, { padrao: 'corda', gemas: [[90, 'rubi'], [270, 'rubi']] }); gema(C, C - 186, 22, 'fogo', M.bronze, 'gota'); } },
    // ---- Poké Bolas ----
    m_grande: { luz: '#4a8aff', part: 'estrela', d() { aro(M.prata, { esmalte: [[-90, 90, '#2a6ae0'], [90, 270, '#f4f0ff']], padrao: 'gravado' }); for (const a of [-50, 50]) { const [px, py] = P(a, 161); x.beginPath(); x.arc(px, py, 10, 0, TAU); x.fillStyle = '#e2384e'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#1b1030'; x.stroke(); } filigrana(M.prata, { n: 8, tam: 36, pula: [0, 180, 90, 270] }); gema(C, C - 184, 18, 'safira', M.prata); gema(C, C + 180, 14, 'rubi', M.prata); } },
    m_ultra: { luz: '#ffd040', part: 'faisca', d() { aro(M.ouro, { esmalte: [[-90, 90, '#1a1a24'], [90, 270, '#f4f0ff']], padrao: 'corda' }); for (const a of [-60, 60]) { const [px, py] = P(a, 161); x.beginPath(); x.arc(px, py, 12, 0, TAU); x.fillStyle = '#ffd040'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#1b1030'; x.stroke(); } filigrana(M.ouro, { n: 10, tam: 40, pula: [0, 180] }); gema(C, C - 184, 20, 'citrino', M.ouro, 'losango'); } },
    m_mestra: { luz: '#c060ff', part: 'estrela', raios: 1, d() { asas('#f0d8ff', '#7a2ad8', { esc: 0.95, y: 30 }); aro(M.ouro, { esmalte: [[-90, 90, '#7a2ad8'], [90, 270, '#f4f0ff']], padrao: 'contas', n: 36 }); for (const a of [-55, 55]) gema(...P(a, 161), 11, 'rosa', M.ouro); coroa(C, C - 196, 1.05, M.ouro, 'ametista'); pokebola(C, C + 188, 18); } },
    m_premier: { luz: '#ffffff', part: 'estrela', d() { aroFino(M.rubi, 190, 4); aro(M.branco, { padrao: 'contas', n: 40, gemas: [[90, 'rubi', 10], [270, 'rubi', 10]] }); aroFino(M.rubi, 142, 4); gema(C, C - 184, 16, 'rubi', M.branco); pingente(C, C + 176, 1, 'diamante', M.branco); } },
    m_safari: { luz: '#a0c860', part: 'folha', d() { anel(18, (a, k) => folha(...P(a, 174), rad(a) + (k % 2 ? 0.5 : -0.5), 50, 14, k % 3 ? '#a8c860' : '#6a8a3a', '#2a3a10'), 10); aro(M.jade, { esmalte: esmalteListras('#5a7a2a', 12), padrao: 'gravado' }); gema(C, C - 184, 18, 'jade', M.bronze); } },
    m_luxo: { luz: '#ffd75a', part: 'estrela', raios: 1, d() { filigrana(M.ouro, { n: 12, tam: 48, pula: [0, 180] }); aro(M.obsidiana, { padrao: 'corda', esmalte: [[-90, 90, '#141018']] }); aroFino(M.ouro, 146, 5); coroa(C, C - 194, 1.1, M.ouro, 'rubi'); gema(C, C + 178, 14, 'rubi', M.ouro); } },
    // ---- estações e natureza ----
    m_sakura: { luz: '#ffaad0', part: 'petala', d() { anel(12, (a, k) => flor(...P(a, 184), k % 2 ? 14 : 20, '#fff0f8', '#ff8ac0'), 15); aro(M.rose, { padrao: 'contas', n: 36 }); relevo(() => { x.beginPath(); x.arc(C, C, 196, rad(200), rad(340)); }, 6, M.bronze); flor(C, C - 190, 24, '#ffffff', '#ffaad0'); } },
    m_outono: { luz: '#ffa040', part: 'folha', d() { anel(16, (a, k) => folha(...P(a, 170), rad(a) + (k % 2 ? 0.5 : -0.5), k % 2 ? 48 : 62, 16, k % 3 ? '#ffb040' : '#ff5a2a', '#8a2008'), 11); aro(M.bronze, { padrao: 'corda', gemas: [[90, 'topazio'], [270, 'topazio']] }); hdFolhaBordo(C, C - 188); gema(C, C + 176, 13, 'fogo', M.bronze, 'gota'); } },
    m_inverno: { luz: '#cfe8ff', part: 'neve', d() { anel(8, (a) => floco(...P(a, 190), 18), 22.5); louros(200, 340, 180, '#5a9a7a', '#123a2a'); aro(M.prata, { padrao: 'contas', n: 36, gemas: [[90, 'rubi'], [270, 'rubi']] }); sino(C, C - 194, 1, M.ouro); } },
    m_verao: { luz: '#ffd040', part: 'petala', raios: 1, d() { anel(14, (a) => folha(...P(a, 172), rad(a), 58, 15, '#7ae060', '#1e6a2a'), 0); aro(M.ouro, { padrao: 'corda' }); sol(C, C - 190, 24); for (const a of [50, 310, 130, 230]) flor(...P(a, 182), 15, '#ffe060', '#ff5a3a'); } },
    m_boreal: { luz: '#5affc8', part: 'neve', raios: 1, d() { aurora(); anel(12, (a, k) => cristal(...P(a, 168), rad(a), k % 2 ? 36 : 54, 10, '#e0fff8', '#7affd8', '#2a8a9a'), 15); aro(M.gelo, { padrao: 'contas', n: 40 }); estrela(C, C - 192, 26, 11, 4, '#ffffff', '#a8f8ff', '#0e2448'); } },
    m_rubro: { luz: '#ff3a4a', part: 'brasa', raios: 1, d() { anel(16, (a, k) => chama(...P(a, 168), rad(a), k % 2 ? 50 : 76, 20, ['#4a0008', '#d81a2a', '#ff9a8a']), 0); aro(M.obsidiana, { padrao: 'corda', gemas: [[90, 'rubi'], [270, 'rubi']] }); sol(C, C - 194, 26, true); } },
    // ---- realeza e coleção ----
    m_rei: { luz: '#ffd75a', part: 'estrela', raios: 1, d() { louros(205, 330, 188, '#ffe27a', '#9a6a08'); louros(155, 30, 188, '#ffe27a', '#9a6a08'); aro(M.ouro, { padrao: 'contas', n: 36, gemas: [[60, 'rubi'], [120, 'safira'], [240, 'safira'], [300, 'rubi']] }); coroa(C, C - 196, 1.35, M.ouro, 'rubi'); pingente(C, C + 176, 1.15, 'rubi'); } },
    m_cavaleiro: { luz: '#8ab8ff', part: 'faisca', d() { espada(-0.55, M.ouro); espada(0.55, M.ouro); filigrana(M.prata, { n: 10, tam: 42, pula: [0, 330, 30, 180] }); aro(M.prata, { padrao: 'corda', gemas: [[90, 'safira'], [270, 'safira']] }); escudo(C, C + 186, 0.95, '#2a5ac8'); estrela(C, C - 190, 22, 9, 5, '#ffffff', '#c8d8ff', '#1a2040'); } },
    m_bussola: { luz: '#ffc080', part: 'poeira', d() { aro(M.bronze, { padrao: 'gravado' }); anel(16, (a, k) => { const [a1, b1] = P(a, 150), [a2, b2] = P(a, k % 4 ? 160 : 170); x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.strokeStyle = '#2a1406'; x.lineWidth = k % 4 ? 3 : 5; x.stroke(); }); anel(4, (a) => estrela(...P(a, 194), 22, 8, 4, '#fff8c8', '#d8a020'), 0); anel(4, (a) => perola(...P(a, 190), 9, M.bronze), 45); gema(C, C - 194, 12, 'jade', M.bronze); } },
    m_abismo: { luz: '#4ad8c8', part: 'bolha', d() { anel(20, (a, k) => perola(...P(a, 186), k % 2 ? 8 : 12), 0); anel(4, (a) => concha(...P(a, 196), 0.75), 45); aro(M.jade, { padrao: 'escamas' }); perola(C, C - 192, 18); } },
    m_prisma: { luz: '#cdeeff', part: 'estrela', raios: 1, arco: 1, d() { const cs = [['#ffe0e4', '#ff7080', '#a8203a'], ['#fff6c8', '#ffc040', '#a86a00'], ['#e0ffe8', '#5ad08a', '#1a7a4a'], ['#e0f0ff', '#5aa0ff', '#1a4ab0'], ['#f0e0ff', '#b07aff', '#5a2ab0']]; anel(20, (a, k) => cristal(...P(a, 168), rad(a), k % 2 ? 40 : 62, k % 2 ? 9 : 12, ...cs[k % 5]), 0); aro(M.prata, { padrao: 'contas', n: 44 }); gema(C, C - 180, 18, 'diamante', M.prata, 'losango'); } },
    m_lenda: { luz: '#fff1a0', part: 'estrela', raios: 1, arco: 1, d() { asas('#fff6d8', '#d8a020', { esc: 1.1, y: 30 }); louros(200, 300, 190, '#ffe27a', '#9a6a08'); louros(160, 60, 190, '#ffe27a', '#9a6a08'); aro(M.ouro, { padrao: 'contas', n: 40, gemas: [[90, 'rubi', 12], [270, 'safira', 12]] }); aroFino(M.prata, 182, 5); coroa(C, C - 198, 1.3, M.ouro, 'diamante'); pokebola(C, C + 188, 20); } },
  };
  // folha de bordo grande (enfeite do topo da moldura de outono)
  function hdFolhaBordo(px, py) {
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.62; folha(px, py + 8, a, k === 2 ? 40 : 32, 12, '#ffb040', '#c8300a'); }
    gema(px, py + 8, 7, 'fogo', M.bronze);
  }

  // nome, raridade e descrição de cada uma
  const LISTA = [
    ['m_brasa', 'Coração de Brasa', 'rara', 'Bronze em brasa com labaredas e um sol no alto.'],
    ['m_mare', 'Maré Alta', 'rara', 'Ondas quebrando, pérola e concha.'],
    ['m_tempestade', 'Tempestade Elétrica', 'epica', 'Raios dourados em volta de um aro de obsidiana.'],
    ['m_bosque', 'Bosque Verdejante', 'comum', 'Louros, flores do campo e uma esmeralda.'],
    ['m_geada', 'Geada Eterna', 'rara', 'Cristais de gelo e três flocos de neve.'],
    ['m_rocha', 'Muralha de Pedra', 'comum', 'Pedras empilhadas sobre bronze em escamas.'],
    ['m_veneno', 'Gosma Tóxica', 'rara', 'Gosma roxa escorrendo do aro.'],
    ['m_espectro', 'Chama Espectral', 'epica', 'Fogo fantasma, lua escura e um olho que vigia.'],
    ['m_mente', 'Terceiro Olho', 'epica', 'Ouro rosé e um olho psíquico.'],
    ['m_punho', 'Faixa do Lutador', 'comum', 'Aro listrado de vermelho e a faixa do dojo.'],
    ['m_ceu', 'Asas do Céu', 'rara', 'Asas brancas e uma nuvem no alto.'],
    ['m_dragao', 'Escama de Dragão', 'lendaria', 'Asas roxas, chifres e escamas de obsidiana.'],
    ['m_casulo', 'Casulo Dourado', 'comum', 'Folhas em espiral e uma gota de âmbar.'],
    ['m_fada', 'Pó de Fada', 'rara', 'Estrelinhas rosa, flor e laço.'],
    ['m_aco', 'Engrenagem de Aço', 'rara', 'Engrenagens de prata girando em volta.'],
    ['m_terra', 'Fenda Sísmica', 'comum', 'Cristais de âmbar saindo da terra.'],
    ['m_classico', 'Laço Clássico', 'comum', 'Prata com contas e um laço azul.'],
    ['m_estrelado', 'Céu Estrelado', 'epica', 'Aurora, estrelas e a lua.'],
    ['m_articuno', 'Pluma Glacial', 'lendaria', 'Asas de gelo e um floco no alto.'],
    ['m_zapdos', 'Pluma Trovejante', 'lendaria', 'Asas de trovão e raios em volta.'],
    ['m_moltres', 'Pluma Flamejante', 'lendaria', 'Asas de fogo e uma chama viva.'],
    ['m_genoma', 'Genoma', 'lendaria', 'Obsidiana e ametistas: poder criado em laboratório.'],
    ['m_bolha', 'Bolha Rosa', 'epica', 'Pérolas rosa flutuando em volta.'],
    ['m_megaevo', 'Pulseira Mega', 'lendaria', 'As quatro cores da Mega Evolução.'],
    ['m_raro', 'Brilho Raro', 'epica', 'Estrelas douradas de um Pokémon brilhante.'],
    ['m_chavemega', 'Chave Mega', 'epica', 'Quatro gemas da Megapedra em cruz.'],
    ['m_brock', 'Insígnia da Rocha', 'rara', 'Homenagem ao Brock: pedra e topázio.'],
    ['m_misty', 'Insígnia da Cascata', 'rara', 'Homenagem à Misty: ondas e estrela-do-mar.'],
    ['m_surge', 'Insígnia do Trovão', 'rara', 'Homenagem ao Lt. Surge: raios e engrenagens.'],
    ['m_erika', 'Insígnia do Arco-íris', 'rara', 'Homenagem à Erika: flores de seis cores.'],
    ['m_sabrina', 'Insígnia do Pântano', 'rara', 'Homenagem à Sabrina: lua e olho psíquico.'],
    ['m_blaine', 'Insígnia do Vulcão', 'rara', 'Homenagem ao Blaine: lava e brasa.'],
    ['m_grande', 'Grande Bola', 'comum', 'Esmalte azul com as marcas vermelhas.'],
    ['m_ultra', 'Ultra Bola', 'rara', 'Esmalte preto e amarelo em ouro.'],
    ['m_mestra', 'Bola Mestra', 'lendaria', 'Esmalte roxo, asas e coroa.'],
    ['m_premier', 'Bola Premier', 'comum', 'Branco perolado com fio vermelho.'],
    ['m_safari', 'Bola Safári', 'comum', 'Camuflagem verde e folhagem.'],
    ['m_luxo', 'Bola Luxo', 'epica', 'Obsidiana, ouro e coroa.'],
    ['m_sakura', 'Cerejeira', 'rara', 'Flores de cerejeira num galho de bronze.'],
    ['m_outono', 'Bordo de Outono', 'rara', 'Folhas vermelhas e alaranjadas.'],
    ['m_inverno', 'Sino de Inverno', 'rara', 'Flocos, ramos de pinheiro e um sino.'],
    ['m_verao', 'Sol de Verão', 'rara', 'Folhas tropicais, flores e o sol.'],
    ['m_boreal', 'Véu Boreal', 'epica', 'Aurora e cristais verde-água.'],
    ['m_rubro', 'Eclipse Rubro', 'lendaria', 'Fogo vermelho em volta de um sol negro.'],
    ['m_rei', 'Coroa do Rei', 'lendaria', 'Louros de ouro, rubis e uma coroa grande.'],
    ['m_cavaleiro', 'Escudo do Cavaleiro', 'epica', 'Espadas cruzadas e escudo azul.'],
    ['m_bussola', 'Bússola do Explorador', 'comum', 'Bronze marcado com os quatro pontos cardeais.'],
    ['m_abismo', 'Pérolas do Abismo', 'epica', 'Colar de pérolas e conchas do fundo do mar.'],
    ['m_prisma', 'Cristal Prismático', 'lendaria', 'Cristais de cinco cores e um diamante.'],
    ['m_lenda', 'Lenda de Kanto', 'lendaria', 'Asas, louros, coroa e a Poké Bola de ouro.'],
  ];
  const RARIDADE = {
    comum: { nome: 'Comum', preco: 150, cor: '#9aa4b8' },
    rara: { nome: 'Rara', preco: 300, cor: '#3a9aff' },
    epica: { nome: 'Épica', preco: 600, cor: '#c060ff' },
    lendaria: { nome: 'Lendária', preco: 1000, cor: '#ffb020' },
  };

  // ---------- desenhar e guardar ----------
  const feitas = {};
  function arte(key) {
    if (feitas[key]) return feitas[key];
    const T = TEMAS[key]; if (!T) return null;
    const c = document.createElement('canvas'); c.width = c.height = 240; x = c.getContext('2d');
    x.scale(0.5, 0.5);
    x.translate(C, C); x.scale(0.87, 0.87); x.translate(-C, -C);
    try { T.d(); } catch (e) { console.warn('moldura', key, e); }
    return (feitas[key] = c.toDataURL('image/png'));
  }
  return { TEMAS, LISTA, RARIDADE, arte };
})();

// ---------- entra no jogo: catálogo, HTML do avatar e loja ----------
MOLD3.LISTA.forEach(([key, nome, rar, desc]) => {
  const R = MOLD3.RARIDADE[rar];
  MOLDURAS[key] = { nome, fundo: `conic-gradient(${MOLD3.TEMAS[key].luz}, #fff, ${MOLD3.TEMAS[key].luz})`, hd: true, raridade: rar, preco: R.preco, desc };
});

// HTML de um avatar com moldura (as novas são medalhões pintados; as antigas continuam em CSS)
function htmlMoldura(id, tam, dentro, extra = '') {
  const m = MOLDURAS[id] || MOLDURAS.simples;
  if (!m.hd) return `<span class="av-moldura ${id && id !== 'simples' ? 'gira' : ''} ${extra}" style="--tam:${tam}px;--mold:${m.fundo}">${dentro}</span>`;
  const T = MOLD3.TEMAS[id];
  return `<span class="av-moldura hd ${extra}" style="--tam:${tam}px;--mc:${T.luz};--mh-img:url(${MOLD3.arte(id)})">${T.raios ? `<i class="mh-raios${T.arco ? ' arco' : ''}"></i>` : ''}<i class="mh-luz"></i>${dentro}<i class="mh-arte"></i><i class="mh-brilho"></i></span>`;
}
avatarMoldura = function (p, tam = 48) {
  return htmlMoldura(p.moldura, tam, `<img class="pix" src="${retratoURL(p.avatar)}" alt="">`);
};

// Loja: aba nova "Molduras" (o que você compra entra na coleção de molduras do perfil)
COSMETICOS.moldura = MOLD3.LISTA.map(([key, nome, rar, desc]) => ({ id: key, nome, preco: MOLD3.RARIDADE[rar].preco, desc: `${MOLD3.RARIDADE[rar].nome} · ${desc}`, raridade: rar }));
COSMETICOS.moldura.unshift({ id: 'simples', nome: 'Simples', preco: 0, desc: 'O aro de todo treinador.' });
CATEGORIAS.push({ id: 'moldura', nome: 'Molduras', desc: 'O medalhão em volta da sua foto de treinador: aparece no menu, no perfil e nas salas.' });
const _previaCosmeticoMold = previaCosmetico;
previaCosmetico = function (cat, c) {
  if (cat !== 'moldura') return _previaCosmeticoMold(cat, c);
  const p = perfilAtual();
  return `<div class="lj-prev lj-mold r-${c.raridade || 'comum'}">${htmlMoldura(c.id, 92, `<img class="pix" src="${retratoURL(p ? p.avatar : 25)}" alt="">`)}</div>`;
};
const _abrirLojaMold = abrirLoja;
abrirLoja = function () {
  const p = perfilAtual();
  if (p) {
    prepararNovidades(p);
    p.colecao.moldura = [...new Set([...(p.colecao.moldura || []), ...p.molduras.filter(id => COSMETICOS.moldura.some(c => c.id === id))])];
    p.colecao.moldura.forEach(id => { if (!p.molduras.includes(id)) p.molduras.push(id); });
    const naLoja = (id) => COSMETICOS.moldura.some(c => c.id === id);
    // na primeira abertura a loja só lê a moldura que você já usa; depois, o que você equipar aqui vale
    if (LOJA._mold !== undefined && p.equipado.moldura !== LOJA._mold) p.moldura = p.equipado.moldura;
    p.equipado.moldura = naLoja(p.moldura) ? p.moldura : '-';   // '-' = usando uma moldura que não é da loja
    LOJA._mold = p.equipado.moldura;
    salvarPerfis();
  }
  return _abrirLojaMold();
};

