'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: cenários em pixel art no estilo HD-2D
//  Nada de 3D: cada camada é pintada pixel a pixel num canvas pequeno
//  (com textura, luz vinda do sol, contorno e pontilhado nas transições)
//  e ampliada sem borrar. Por cima entram os truques do HD-2D: camadas
//  de longe e de perto desfocadas (profundidade de campo), brilho suave
//  do sol, raios de luz, névoa e partículas no ar.
//  Usado no menu, na abertura, nas arenas e nos cosméticos (tema da
//  arena e do banco).
// =====================================================================

// ---------- cores ----------
const HD_CORES = {};
function hdCor(c) {
  if (typeof c !== 'string') return c;
  let v = HD_CORES[c];
  if (v) return v;
  if (c[0] === '#') { const n = parseInt(c.slice(1, 7), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255, 1]; }
  else { const m = c.match(/[\d.]+/g).map(Number); v = [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]]; }
  return (HD_CORES[c] = v);
}
const hdMix = (a, b, t) => {
  a = hdCor(a); b = hdCor(b);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
};

// ---------- ruído ----------
function hdHash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function hdRuido(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hdHash(xi, yi, s), b = hdHash(xi + 1, yi, s), c = hdHash(xi, yi + 1, s), d = hdHash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function hdFbm(x, y, s, o = 3) {
  let t = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < o; i++) { t += hdRuido(x * f, y * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2; }
  return t / n;
}
const HD_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const hdBayer = (x, y) => HD_BAYER[((y & 3) << 2) | (x & 3)];
function hdRnd(a) {
  a |= 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Escolhe a cor da rampa para uma luz de 0 a 1, com pontilhado entre os tons
function hdTomDe(ramp, l, x, y) {
  const n = ramp.length;
  const f = Math.max(0, Math.min(0.9999, l)) * (n - 1);
  let i = Math.floor(f);
  if (f - i > hdBayer(x, y)) i++;
  return ramp[Math.min(n - 1, i)];
}

// ---------- luz do horário ----------
const HD_LUZ = {
  dia:   { mul: [1, 1, 1], add: [0, 0, 0], nevoa: '#d4e8f6' },
  tarde: { mul: [1.04, 0.8, 0.86], add: [22, 2, 18], nevoa: '#f2a08c' },
  noite: { mul: [0.36, 0.44, 0.78], add: [2, 6, 24], nevoa: '#242a60' },
};
function hdTom(c, hora, dist = 0) {
  const L = HD_LUZ[hora] || HD_LUZ.dia;
  c = hdCor(c);
  let r = Math.min(255, c[0] * L.mul[0] + L.add[0]), g = Math.min(255, c[1] * L.mul[1] + L.add[1]), b = Math.min(255, c[2] * L.mul[2] + L.add[2]);
  if (dist) { const n = hdCor(L.nevoa); r += (n[0] - r) * dist; g += (n[1] - g) * dist; b += (n[2] - b) * dist; }
  return [r, g, b, c[3]];
}
const hdRampa = (cores, hora, dist) => cores.map(c => hdTom(c, hora, dist));

// ---------- rampas de cor (do escuro para o claro) ----------
const HDR = {
  ceu: {
    dia:   ['#2a64cc', '#3a80e0', '#5299ee', '#6cb2f4', '#8ec8f8', '#b4dcfa', '#d8eefa', '#f4faf0'],
    tarde: ['#26124c', '#401a68', '#6a2276', '#9a307c', '#c84478', '#ec6474', '#fc8e6c', '#ffb874', '#ffdc98'],
    noite: ['#04051a', '#080b28', '#0e1238', '#151a4a', '#1e245c', '#2a3070', '#383e86'],
  },
  bordo:  ['#3a0c12', '#661616', '#962418', '#c43e1c', '#e6642a', '#ff9446', '#ffc870'],
  verde:  ['#0e2a1e', '#173f28', '#225a30', '#327838', '#4a9842', '#6eb852', '#a4dc70'],
  pinho:  ['#0a1e22', '#123030', '#1a443a', '#265c48', '#367658', '#4c926a', '#6aae7e'],
  tronco: ['#1e100c', '#341e14', '#4e301e', '#6c4628', '#8c6038', '#aa7c4a'],
  monte:  ['#262650', '#33366a', '#454a84', '#5c649e', '#7682b8', '#96a4d0', '#bcc8e6'],
  pedra:  ['#221e34', '#342e4a', '#4a4462', '#625c7c', '#7e7898', '#9e98b4', '#c4c0d4'],
  grama:  ['#1a4026', '#22562c', '#2e6e32', '#3e8838', '#52a040', '#6eba4c', '#94d260', '#c0e884'],
  terra:  ['#3a2418', '#54361f', '#6e4a2a', '#8a6038', '#a87a4c', '#c49864'],
  agua:   ['#10285e', '#183e88', '#2458b0', '#3678d4', '#54a0ec', '#86c6f8', '#c4e8ff', '#ffffff'],
  verm:   ['#3a0a12', '#6e1420', '#a8222e', '#d83c3c', '#ff7060'],
  telha:  ['#0c1628', '#142a44', '#1e4264', '#2c5c86', '#4280aa', '#6aa8cc'],
  ouro:   ['#5a3a10', '#9a6a18', '#d8a42a', '#ffd84a', '#fff4b0'],
  lirio:  ['#5a0a16', '#a0141e', '#e0302e', '#ff6a4e', '#ffb08a'],
  bambu:  ['#123a1c', '#1e5626', '#2e7a30', '#48a03c', '#78c458', '#b0e07c'],
  areia:  ['#8a6a40', '#a8844e', '#c49e5e', '#dcb872', '#ecd08c', '#f8e6b0', '#fff6d8'],
  neve:   ['#6a7ea8', '#8296c0', '#9cb0d6', '#b8cae6', '#d2e0f2', '#e8f0fa', '#ffffff'],
  gelo:   ['#3a5a8c', '#5a7cb0', '#7ea2d0', '#a6c8ea', '#cfe6fa', '#ffffff'],
  basalto:['#140e10', '#22181a', '#30222a', '#402e32', '#54403e', '#6c5450'],
  lava:   ['#5a0a04', '#a01e06', '#e04a0a', '#ff7a1a', '#ffb030', '#ffe070', '#fffac0'],
  roxo:   ['#160f2c', '#201844', '#2c2258', '#3a2e70', '#4a3c88', '#5e4ea2', '#7866bc'],
  madeira:['#4a2a12', '#663a1a', '#844e24', '#a46632', '#c08044', '#d89c5a', '#ecbc7a'],
  coqueiro:['#123a22', '#1e5a2c', '#2e7e36', '#46a040', '#6ec04e', '#a2dc6a'],
  cristalA:['#14204a', '#1e3a8a', '#2e64c8', '#4a9cf0', '#8ad4ff', '#e0f8ff'],
  cristalB:['#3a1050', '#62208a', '#9038c0', '#c060e8', '#e8a0ff', '#fff0ff'],
  cristalC:['#4a0e30', '#802050', '#c03878', '#f06aa8', '#ffaad4', '#fff0f8'],
  sakura: ['#4a1430', '#7a2448', '#b03a66', '#e05a8a', '#f888b0', '#ffb8d0', '#ffe2ee'],
  arenito:['#4a2a18', '#6e4024', '#94582e', '#b8743c', '#d4945a', '#ecb87e', '#fad8a8'],
  lodo:   ['#0c140e', '#142218', '#1c3020', '#26402a', '#325234', '#44683e'],
  musgo:  ['#0a1a12', '#12261a', '#1c3624', '#284a2e', '#365e38', '#4c7a44'],
  marmore:['#6a6a8a', '#8c8eac', '#aeb2ca', '#ccd2e4', '#e4eaf6', '#f8fbff'],
  nuvem:  ['#8a9ccc', '#a8b8e0', '#c8d6f0', '#e2ecfa', '#f4f8ff', '#ffffff'],
};

// ---------- o pintor ----------
function hdPintor(W, H) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H), d = img.data;
  const P = { W, H, d, cv };

  P.px = (x, y, c, a = 1) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    c = hdCor(c);
    const al = (c[3] === undefined ? 1 : c[3]) * a;
    if (al <= 0) return;
    const k = (y * W + x) << 2;
    if (al >= 1) { d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; return; }
    const dA = d[k + 3] / 255, oA = al + dA * (1 - al);
    d[k] = (c[0] * al + d[k] * dA * (1 - al)) / oA;
    d[k + 1] = (c[1] * al + d[k + 1] * dA * (1 - al)) / oA;
    d[k + 2] = (c[2] * al + d[k + 2] * dA * (1 - al)) / oA;
    d[k + 3] = oA * 255;
  };
  P.pega = (x, y) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return null;
    const k = (y * W + x) << 2;
    return [d[k], d[k + 1], d[k + 2], d[k + 3] / 255];
  };
  // luz somada (brilho): em pixel vazio vira uma névoa de luz
  P.soma = (x, y, c, f) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H || f <= 0) return;
    c = hdCor(c);
    const k = (y * W + x) << 2;
    if (d[k + 3] === 0) { d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = Math.min(255, f * 255); return; }
    d[k] = Math.min(255, d[k] + c[0] * f); d[k + 1] = Math.min(255, d[k + 1] + c[1] * f); d[k + 2] = Math.min(255, d[k + 2] + c[2] * f);
    d[k + 3] = Math.max(d[k + 3], Math.min(255, f * 255));
  };
  P.ret = (x, y, w, h, c, a = 1) => {
    const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h);
    const fn = typeof c === 'function';
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) P.px(xx, yy, fn ? c(xx, yy) : c, a);
  };
  P.elipse = (cx, cy, rx, ry, c, a = 1) => {
    const fn = typeof c === 'function';
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const dy = (y + 0.5 - cy) / ry;
      if (Math.abs(dy) > 1) continue;
      const w = rx * Math.sqrt(1 - dy * dy);
      for (let x = Math.round(cx - w); x < Math.round(cx + w); x++) P.px(x, y, fn ? c(x, y) : c, a);
    }
  };
  P.circ = (cx, cy, r, c, a) => P.elipse(cx, cy, r, r, c, a);
  // polígono (preenchimento par-ímpar); a cor pode ser uma função (x, y)
  P.poly = (pts, c, a = 1) => {
    const fn = typeof c === 'function';
    let y0 = Infinity, y1 = -Infinity;
    pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) P.px(x, y, fn ? c(x, y) : c, a);
    }
  };
  P.linha = (x0, y0, x1, y1, c, esp = 1, a = 1) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      P.ret(x0 + (x1 - x0) * t - esp / 2 + 0.5, y0 + (y1 - y0) * t - esp / 2 + 0.5, esp, esp, c, a);
    }
  };
  // degradê vertical pontilhado
  P.grad = (x0, y0, w, h, ramp, a = 1) => {
    for (let y = Math.floor(y0); y < y0 + h; y++) {
      const t = (y - y0) / Math.max(1, h - 1);
      for (let x = Math.floor(x0); x < x0 + w; x++) P.px(x, y, hdTomDe(ramp, t, x, y), a);
    }
  };
  // brilho redondo e suave (luz do sol, lampiões, cristais)
  P.brilho = (cx, cy, r, c, f = 1, achatar = 1) => {
    for (let y = Math.floor(cy - r * achatar); y <= cy + r * achatar; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const q = Math.hypot(x - cx, (y - cy) / achatar) / r;
        if (q < 1) P.soma(x, y, c, (1 - q) * (1 - q) * f);
      }
    }
  };
  // névoa: faixa que vai do transparente ao cheio (pontilhada)
  P.nevoa = (y0, y1, c, aMax, sobe = false) => {
    for (let y = Math.floor(y0); y < y1; y++) {
      let t = (y - y0) / Math.max(1, y1 - y0);
      if (sobe) t = 1 - t;
      for (let x = 0; x < W; x++) {
        const a = aMax * t + (hdBayer(x, y) - 0.5) * 0.08;
        if (a > 0) P.px(x, y, c, Math.min(1, a));
      }
    }
  };

  // Massa orgânica: copa de árvore, moita, nuvem ou rocha redonda.
  // Borda irregular, tufos com o topo aceso, sombra embaixo e contorno escuro.
  P.massa = (cx, cy, rx, ry, ramp, o = {}) => {
    const s = o.seed || 1, rug = o.rug ?? 0.35, tf = o.tufo ?? 3, luz = o.luz ?? 0, rel = o.relevo ?? 1.4;
    const x0 = Math.floor(cx - rx * 1.4), x1 = Math.ceil(cx + rx * 1.4), y0 = Math.floor(cy - ry * 1.4), y1 = Math.ceil(cy + ry * 1.4);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const m = new Float32Array(bw * bh).fill(-1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (o.corte !== undefined && ny > o.corte) continue;
      const r = Math.hypot(nx, ny);
      const borda = 1 + (hdFbm(x / (tf * 2.2), y / (tf * 2.2), s, 2) - 0.5) * rug * 2;
      if (r < borda) m[(y - y0) * bw + (x - x0)] = r / borda;
    }
    const em = (x, y) => (x < x0 || y < y0 || x > x1 || y > y1) ? -1 : m[(y - y0) * bw + (x - x0)];
    const n = ramp.length;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const q = em(x, y);
      if (q < 0) continue;
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      let l = 0.52 - nx * 0.3 - ny * 0.4 + luz;
      const t0 = hdRuido(x / tf, (y - 1) / tf, s + 3), t1 = hdRuido(x / tf, (y + 1) / tf, s + 3);
      l += (t0 - t1) * rel + (hdRuido(x / tf, y / tf, s + 3) - 0.5) * 0.22;
      l -= q * q * 0.22;
      let c;
      if (o.contorno !== false && (em(x, y + 1) < 0 || em(x + 1, y) < 0 || em(x - 1, y) < 0 || em(x, y - 1) < 0)) {
        c = em(x, y - 1) < 0 && l > 0.5 ? ramp[Math.min(n - 1, Math.floor(l * (n - 1)))] : ramp[0];
      } else c = hdTomDe(ramp, l, x, y);
      P.px(x, y, c, o.a ?? 1);
    }
  };

  // Rocha em blocos (penhascos): cada bloco tem a sua luz e as juntas são escuras
  P.rocha = (x0, x1, topoFn, baseFn, ramp, s, o = {}) => {
    for (let x = Math.floor(x0); x <= x1; x++) {
      const t = Math.round(topoFn(x)), b = Math.round(baseFn(x));
      for (let y = t; y < b; y++) {
        const wx = x + (hdRuido(x / 7, y / 7, s) - 0.5) * 8, wy = y + (hdRuido(x / 7 + 9, y / 7, s) - 0.5) * 5;
        const bx = o.bloco || 12, by = o.blocoY || 7;
        const cxl = Math.floor(wx / bx), cyl = Math.floor(wy / by), fx = wx / bx - cxl, fy = wy / by - cyl;
        let l = 0.28 + hdHash(cxl, cyl, s) * 0.36 + (0.5 - fx) * 0.24 + (0.5 - fy) * 0.18 + (o.luz || 0);
        l += (x - x0 < 6 ? -0.12 : 0) - Math.max(0, (y - (b - 16)) / 16) * 0.2;
        if (o.luzFn) l += o.luzFn(x, y);
        let c = hdTomDe(ramp, l, x, y);
        if (fx > 0.92 || fy > 0.86) c = ramp[0];
        else if (fy < 0.12) c = ramp[Math.min(ramp.length - 1, Math.floor(l * (ramp.length - 1)) + 1)];
        P.px(x, y, c);
      }
      // grama na beirada de cima, com fios caindo
      if (o.grama) {
        const g = o.grama, h = 2 + Math.floor(hdHash(x, 3, s) * 3);
        for (let k = 0; k < h; k++) P.px(x, t + k - 1, g[Math.max(0, g.length - 2 - k)]);
        if (hdHash(x, 7, s) > 0.82) for (let k = 0; k < 3 + hdHash(x, 9, s) * 6; k++) P.px(x, t + h + k, g[1 + (k % 2)]);
        P.px(x, t - 2, g[g.length - 1], 0.6);
      }
    }
  };

  P.url = () => { ctx.putImageData(img, 0, 0); return cv.toDataURL(); };
  P.fim = () => { ctx.putImageData(img, 0, 0); return cv; };
  return P;
}

// =====================================================================
//  ELEMENTOS DO CENÁRIO (s = escala; 1 = tamanho do menu)
// =====================================================================

function hdBordo(P, cx, base, s, folhas, tronco, seed) {
  const H = 44 * s, nt = tronco.length;
  // raízes e tronco levemente curvo, com casca
  for (let y = 0; y < H; y++) {
    const t = y / H, w = (4.2 - 2 * t) * s + (t < 0.12 ? (0.12 - t) * 34 * s : 0), xo = Math.sin(t * 2.4 + seed) * 2.5 * s;
    for (let x = -w; x <= w; x++) {
      const l = 0.55 - (x / w) * 0.35 + (hdRuido((cx + x) / 1.6, (base - y) / 5, seed) - 0.5) * 0.4;
      P.px(cx + xo + x, base - y, hdTomDe(tronco, l, Math.round(cx + x), base - y));
    }
  }
  // galhos
  const topo = base - H;
  [[-1, 0.62, 18], [1, 0.7, 20], [-1, 0.9, 12], [1, 0.95, 10]].forEach(([dir, h, L]) => {
    const y = base - H * h;
    P.linha(cx, y, cx + dir * L * s, y - 10 * s, tronco[2], Math.max(1, 2.2 * s));
    P.linha(cx, y - 1, cx + dir * L * s, y - 11 * s, tronco[3], Math.max(1, s));
  });
  // copa: tufos de trás (na sombra) para a frente (no sol)
  const tf = Math.max(1.6, 2.8 * s);
  [[-22, -4, 15, -0.28], [22, -2, 16, -0.28], [0, -20, 17, -0.18], [-15, -13, 14, -0.06], [15, -15, 14, -0.06],
   [0, -2, 16, 0.04], [-27, 7, 10, -0.02], [27, 8, 10, -0.02], [-8, 8, 11, 0.08], [10, 9, 11, 0.06]].forEach(([dx, dy, r, l], k) => {
    P.massa(cx + dx * s, topo + dy * s, r * s, r * 0.82 * s, folhas, { seed: seed * 7 + k, luz: l, rug: 0.42, tufo: tf });
  });
}

function hdPinheiro(P, cx, base, h, ramp, tronco, seed, neve) {
  P.ret(cx - Math.max(1, h * 0.04), base - h * 0.16, Math.max(2, h * 0.08), h * 0.16, tronco[2]);
  const n = Math.max(3, Math.round(h / 9));
  for (let k = 0; k < n; k++) {
    const topo = base - h + (k * h * 0.66) / n, alt = h * 0.4, larg = h * (0.13 + 0.2 * k / n);
    for (let y = 0; y < alt; y++) {
      const yy = Math.round(topo + y);
      const w = larg * Math.pow(y / alt, 0.85) * (1 + (hdHash(Math.round(cx), yy, seed) - 0.5) * 0.3);
      for (let x = -w; x <= w; x++) {
        const xx = Math.round(cx + x);
        let l = 0.62 - (x / Math.max(1, w)) * 0.34 - (y / alt) * 0.28 + (hdHash(xx, yy, seed + 1) - 0.5) * 0.22;
        let c = hdTomDe(ramp, l, xx, yy);
        if (neve && (y < 2 + hdHash(xx, 1, seed) * 3 || (y < alt * 0.5 && x < 0 && hdHash(xx, yy, seed + 2) > 0.45))) c = hdTomDe(neve, 0.6 + (x < 0 ? 0.3 : 0), xx, yy);
        P.px(xx, yy, c);
      }
    }
  }
}

function hdCoqueiro(P, cx, base, h, ramp, tronco, seed) {
  const r = hdRnd(seed);
  let x = cx;
  for (let y = 0; y < h; y++) {
    x = cx + Math.sin(y / h * 1.5) * h * 0.18;
    const c = (y % 4 < 1) ? tronco[1] : tronco[3];
    P.ret(x - 1.5, base - y, 3, 1, c); P.px(x - 1.5, base - y, tronco[1]); P.px(x + 1, base - y, tronco[4]);
  }
  const tx = x, ty = base - h;
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.55 + (r() - 0.5) * 0.2, L = h * (0.42 + r() * 0.12);
    for (let i = 0; i < L; i++) {
      const t = i / L, px = tx + Math.cos(a) * i, py = ty + Math.sin(a) * i + t * t * L * 0.55;
      P.px(px, py, ramp[2]); P.px(px, py - 1, ramp[4]);
      if (i > 2 && i % 2 === 0) { P.linha(px, py, px - Math.sin(a) * 3, py + 3, ramp[1 + (i % 3)]); P.linha(px, py, px + Math.sin(a) * 3, py + 3, ramp[2]); }
    }
  }
  P.circ(tx - 1, ty + 2, 2, '#5a3a1e'); P.circ(tx + 2, ty + 3, 2, '#6a4422');
}

function hdBambu(P, x0, base, h, s, ramp, seed) {
  const r = hdRnd(seed);
  for (let k = 0; k < 5; k++) {
    const x = x0 + k * 6 * s + r() * 3, hh = h * (0.7 + r() * 0.35), inc = (r() - 0.5) * 0.12;
    for (let y = 0; y < hh; y++) {
      const xx = x + y * inc, yy = base - y;
      const no = y % Math.round(10 * s) === 0;
      P.ret(xx, yy, 2.4 * s, 1, no ? ramp[1] : ramp[3]);
      P.px(xx, yy, no ? ramp[0] : ramp[4]);
      if (no && y > hh * 0.4 && r() > 0.35) {
        const d = r() > 0.5 ? 1 : -1;
        for (let i = 0; i < 7 * s; i++) { P.px(xx + d * i, yy - i * 0.35 + i * i * 0.03, ramp[2 + (i % 3)]); P.px(xx + d * i, yy - i * 0.35 + 1, ramp[2]); }
      }
    }
  }
}

function hdLirio(P, x, y, s, r, ramp) {
  const h = (5 + r() * 5) * s, lean = (r() - 0.5) * 2;
  P.linha(x, y, x + lean, y - h, '#2a6030');
  const hx = x + lean, hy = y - h;
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.48 + (r() - 0.5) * 0.25, L = (2.6 + r() * 1.6) * s;
    for (let t = 0; t <= L; t += 0.7) P.px(hx + Math.cos(a) * t, hy + Math.sin(a) * t + t * t * 0.12, ramp[2 + (t > L * 0.6 ? 1 : 0)]);
    const L2 = L * 1.5;
    P.px(hx + Math.cos(a) * L2, hy + Math.sin(a) * L2 - 1, ramp[4]);
  }
  P.px(hx, hy, ramp[3]);
}

function hdSamambaia(P, x, y, s, ramp, r) {
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (k - 2.5) * 0.42, L = (10 + r() * 6) * s, curva = (k - 2.5) * 0.05;
    for (let i = 0; i < L; i++) {
      const t = i / L, ang = a + curva * i;
      const px = x + Math.cos(ang) * i, py = y + Math.sin(ang) * i + t * t * L * 0.4;
      P.px(px, py, ramp[2]);
      if (i % 2 === 0 && t < 0.92) {
        const fl = (1 - t) * 3 * s;
        P.linha(px, py, px + Math.cos(ang - 1.2) * fl, py + Math.sin(ang - 1.2) * fl, ramp[3 + (i % 4 === 0 ? 1 : 0)]);
        P.linha(px, py, px + Math.cos(ang + 1.2) * fl, py + Math.sin(ang + 1.2) * fl, ramp[2]);
      }
    }
  }
}

function hdTufo(P, x, y, s, ramp, r) {
  const n = 3 + Math.floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const h = (2 + r() * 3) * s, d = (k - n / 2) * 0.5;
    for (let i = 0; i < h; i++) P.px(x + k + d * i / h, y - i, ramp[Math.min(ramp.length - 1, 2 + Math.floor(i / h * 3))]);
  }
}

function hdFlor(P, x, y, c) {
  P.px(x, y - 1, c); P.px(x - 1, y, c); P.px(x + 1, y, c); P.px(x, y + 1, c); P.px(x, y, '#fff6a0');
}

function hdCogumelo(P, x, y, s, cor) {
  P.ret(x - s * 0.8, y - 3 * s, 1.6 * s, 3 * s, '#f0e6d0');
  P.elipse(x, y - 3.4 * s, 3 * s, 1.8 * s, cor);
  P.elipse(x - s, y - 4 * s, 1.2 * s, 0.6 * s, hdMix(cor, '#ffffff', 0.4));
  P.px(x + s, y - 3.6 * s, '#ffffff');
}

function hdLanterna(P, x, base, s, ramp, acesa, hora) {
  P.ret(x - 5 * s, base - 3 * s, 10 * s, 3 * s, ramp[2]); P.ret(x - 5 * s, base - 3 * s, 10 * s, 1, ramp[4]);
  P.ret(x - 1.8 * s, base - 14 * s, 3.6 * s, 11 * s, ramp[3]); P.ret(x - 1.8 * s, base - 14 * s, 1, 11 * s, ramp[5]);
  P.ret(x - 6 * s, base - 17 * s, 12 * s, 3 * s, ramp[3]); P.ret(x - 6 * s, base - 17 * s, 12 * s, 1, ramp[5]);
  P.ret(x - 4 * s, base - 25 * s, 8 * s, 8 * s, ramp[2]);
  P.ret(x - 2.2 * s, base - 23.5 * s, 4.4 * s, 5 * s, acesa ? '#ffe7a0' : ramp[0]);
  P.poly([[x - 8 * s, base - 25 * s], [x + 8 * s, base - 25 * s], [x + 3 * s, base - 30 * s], [x - 3 * s, base - 30 * s]], ramp[3]);
  P.ret(x - 8 * s, base - 25.5 * s, 16 * s, 1, ramp[5]);
  P.circ(x, base - 31 * s, 1.4 * s, ramp[4]);
  if (acesa) P.brilho(x, base - 21 * s, 22 * s, [255, 196, 110], hora === 'noite' ? 0.85 : hora === 'tarde' ? 0.5 : 0.25);
}

function hdEstandarte(P, x, topo, s, cor) {
  const pano = [hdMix(cor, '#000000', 0.55), hdMix(cor, '#000000', 0.3), cor, hdMix(cor, '#ffffff', 0.3)];
  P.ret(x, topo, 2 * s, 40 * s, '#3a2416'); P.ret(x, topo, 1, 40 * s, '#8a6038');
  P.circ(x + s, topo - 1, 1.8 * s, '#ffd84a');
  P.poly([[x + 2 * s, topo + 3 * s], [x + 16 * s, topo + 3 * s], [x + 16 * s, topo + 26 * s], [x + 9 * s, topo + 21 * s], [x + 2 * s, topo + 26 * s]],
    (xx, yy) => hdTomDe(pano, 0.75 - (xx - x) / (16 * s) * 0.5 + Math.sin(yy / 3) * 0.08, xx, yy));
  const cx = x + 9 * s, cy = topo + 11 * s;
  P.circ(cx, cy, 4 * s, '#2a1d2a'); P.elipse(cx, cy - s * 0.6, 3.2 * s, 2.4 * s, '#fff1d0');
  P.ret(cx - 3.2 * s, cy - 0.5, 6.4 * s, 1.2, '#2a1d2a'); P.circ(cx, cy, 1.2 * s, '#2a1d2a'); P.px(cx, cy, '#fff1d0');
}

// Santuário de dois andares (desenho próprio do jogo): base de pedra, pilares
// vermelhos, painéis de papel acesos, telhados curvos e uma Poké Bola no topo.
function hdSantuario(P, cx, base, s, hora) {
  const ped = hdRampa(HDR.pedra, hora), verm = hdRampa(HDR.verm, hora), telha = hdRampa(HDR.telha, hora), ouro = hdRampa(HDR.ouro, hora);
  const papel = hora === 'noite' ? [255, 222, 150] : hora === 'tarde' ? [255, 226, 176] : [255, 244, 214];
  for (let k = 0; k < 3; k++) {
    const w = (46 - k * 5) * s, h = 4 * s, y = base - (k + 1) * h;
    P.ret(cx - w, y, w * 2, h, (xx, yy) => hdTomDe(ped, 0.55 + (hdHash(Math.floor(xx / 6), k, 4) - 0.5) * 0.3, xx, yy));
    P.ret(cx - w, y, w * 2, 1, ped[5]); P.ret(cx - w, y + h - 1, w * 2, 1, ped[1]);
  }
  const piso = base - 12 * s;
  const corpo = (y, meia, h, nPaineis) => {
    P.ret(cx - meia, y - h, meia * 2, h, verm[1]);
    const pw = (meia * 2 - 8 * s) / nPaineis;
    for (let i = 0; i < nPaineis; i++) {
      const x = cx - meia + 4 * s + i * pw + s;
      P.ret(x, y - h + 3 * s, pw - 2 * s, h - 5 * s, papel);
      for (let g = 1; g < 3; g++) P.ret(x + g * (pw - 2 * s) / 3, y - h + 3 * s, 1, h - 5 * s, verm[0]);
      P.ret(x, y - h + 3 * s + (h - 5 * s) / 2, pw - 2 * s, 1, verm[0]);
    }
    [-1, -0.34, 0.34, 1].forEach(i => {
      const x = cx + i * (meia - 2 * s) - 2 * s;
      P.ret(x, y - h, 4 * s, h, verm[3]); P.ret(x, y - h, 1, h, verm[4]); P.ret(x + 4 * s - 1, y - h, 1, h, verm[1]);
    });
    P.ret(cx - meia, y - 2 * s, meia * 2, 2 * s, verm[2]);
    if (hora !== 'dia') P.brilho(cx, y - h / 2, meia * 1.3, [255, 200, 120], hora === 'noite' ? 0.45 : 0.22, 0.6);
  };
  const telhado = (yb, meia, alt) => {
    const pts = [[cx - meia - 7 * s, yb - 4 * s], [cx - meia + 2 * s, yb + 1], [cx + meia - 2 * s, yb + 1], [cx + meia + 7 * s, yb - 4 * s],
      [cx + meia * 0.58, yb - alt], [cx - meia * 0.58, yb - alt]];
    P.poly(pts, (x, y) => {
      const t = (y - (yb - alt)) / alt;
      let l = 0.75 - t * 0.45 + ((x - cx) / meia) * -0.08;
      if (Math.floor(x / Math.max(2, 3 * s)) % 2 === 0) l -= 0.1;
      return hdTomDe(telha, l, x, y);
    });
    P.linha(cx - meia - 7 * s, yb - 4 * s, cx - meia + 2 * s, yb + 1, ouro[2], Math.max(1, s));
    P.linha(cx + meia + 7 * s, yb - 4 * s, cx + meia - 2 * s, yb + 1, ouro[2], Math.max(1, s));
    P.ret(cx - meia + 2 * s, yb, (meia - 2 * s) * 2, Math.max(1, 1.4 * s), ouro[3]);
    P.ret(cx - meia * 0.58, yb - alt - s, meia * 1.16, 2 * s, ouro[2]); P.ret(cx - meia * 0.58, yb - alt - s, meia * 1.16, 1, ouro[4]);
    P.circ(cx - meia - 7 * s, yb - 5 * s, 1.3 * s, ouro[3]); P.circ(cx + meia + 7 * s, yb - 5 * s, 1.3 * s, ouro[3]);
  };
  corpo(piso, 32 * s, 22 * s, 4);
  telhado(piso - 22 * s, 44 * s, 13 * s);
  const y2 = piso - 35 * s;
  corpo(y2, 20 * s, 14 * s, 2);
  telhado(y2 - 14 * s, 30 * s, 10 * s);
  // haste dourada com a Poké Bola
  const ty = y2 - 24 * s;
  P.ret(cx - s, ty - 12 * s, 2 * s, 12 * s, ouro[2]); P.ret(cx - s, ty - 12 * s, 1, 12 * s, ouro[4]);
  P.circ(cx, ty - 16 * s, 4.2 * s, '#2a1420');
  P.elipse(cx, ty - 17 * s, 3.4 * s, 2.6 * s, hdTom('#e8384a', hora));
  P.elipse(cx, ty - 14.6 * s, 3.4 * s, 1.6 * s, hdTom('#fff4e8', hora));
  P.ret(cx - 3.6 * s, ty - 16 * s, 7.2 * s, 1, '#2a1420'); P.circ(cx, ty - 16 * s, 1.2 * s, '#fff4e8'); P.px(cx - 2 * s, ty - 18 * s, '#ffffff');
  P.brilho(cx, ty - 16 * s, 14 * s, [255, 220, 160], 0.4);
  // lanternas vermelhas penduradas no beiral
  [-38, 38].forEach(dx => {
    const x = cx + dx * s, y = piso - 20 * s;
    P.ret(x, y, 1, 4 * s, '#2a1420');
    P.elipse(x, y + 7 * s, 3 * s, 3.6 * s, verm[3]); P.ret(x - 3 * s, y + 6.5 * s, 6 * s, 1, verm[1]);
    P.elipse(x - s, y + 6 * s, 1, 1.6 * s, verm[4]);
    P.brilho(x, y + 7 * s, 12 * s, [255, 120, 80], hora === 'noite' ? 0.7 : 0.3);
  });
}

function hdCachoeira(P, x0, y0, y1, w, aguaIn, s) {
  const agua = aguaIn.length >= 8 ? aguaIn : Array.from({ length: 8 }, (_, i) => aguaIn[Math.round(i / 7 * (aguaIn.length - 1))]);
  for (let x = x0; x < x0 + w; x++) {
    for (let y = y0; y < y1; y++) {
      const st = hdRuido((x - x0) * 0.9, y / 8, s);
      let l = 0.45 + st * 0.5 + ((x - x0) / w < 0.25 ? 0.12 : 0);
      if (x === x0 || x === x0 + w - 1) l -= 0.3;
      P.px(x, y, hdTomDe(agua, l, x, y));
    }
  }
  // espuma em cima e embaixo
  for (let k = 0; k < 10; k++) P.massa(x0 + (k / 9) * w, y1 - 2 + hdHash(k, 1, s) * 4, 4 * (1 + hdHash(k, 2, s)), 3, [agua[4], agua[5], agua[6], agua[7]], { seed: s + k, rug: 0.5, tufo: 1.6, contorno: false });
  for (let k = 0; k < 5; k++) P.massa(x0 + (k / 4) * w, y0 + 1, 3, 2, [agua[4], agua[6], agua[7]], { seed: s + 40 + k, rug: 0.5, tufo: 1.6, contorno: false });
  P.brilho(x0 + w / 2, y1, w * 2.2, [255, 255, 255], 0.35, 0.5);
}

// Lagoa com o reflexo do que está acima dela (na mesma camada)
function hdLago(P, cx, cy, rx, ry, agua, s, borda) {
  const top = cy - ry;
  const borda1 = borda || agua[1];
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) {
    for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      const e = 1 + (hdRuido(x / 6, y / 3, s) - 0.5) * 0.12;
      const q = Math.hypot(nx, ny);
      if (q > e + 0.08) continue;
      if (q > e) { P.px(x, y, borda1); continue; }
      const prof = (y - top) / (2 * ry);
      let l = 0.62 - prof * 0.3 + (hdRuido(x / 16, y * 1.4, s + 2) - 0.5) * 0.25;
      let c = hdTomDe(agua, l, x, y);
      P.px(x, y, c);
      const src = P.pega(x + Math.round((hdRuido(x / 3, y * 2, s) - 0.5) * 2), top - 2 - (y - top) * 1.6);
      if (src && src[3] > 0.6 && src[1] !== undefined) P.px(x, y, [src[0] * 0.8 + 10, src[1] * 0.82 + 14, src[2] * 0.9 + 30], 0.5 * (1 - prof * 0.6));
      if (hdRuido(x / 9, y * 1.1, s + 5) > 0.7 && hdBayer(x, y) > 0.3) P.px(x, y, agua[agua.length - 2], 0.8);
    }
  }
  // brilho na borda de cima
  for (let x = Math.floor(cx - rx * 0.8); x < cx + rx * 0.8; x++) if (hdHash(x, 1, s) > 0.4) P.px(x, top + 1 + hdHash(x, 2, s) * 2, agua[agua.length - 1], 0.7);
}

function hdMontanhas(P, yBase, alt, amp, freq, ramp, s, neve, x0 = 0, x1 = P.W) {
  const hAt = (x) => alt + (1 - Math.abs(2 * hdFbm(x / freq, 0.5, s, 4) - 1)) * amp - amp * 0.4;
  for (let x = x0; x < x1; x++) {
    const h = hAt(x), topo = yBase - h, inc = hAt(x + 2) - hAt(x - 2);
    // o sol vem da direita: encosta que desce para a direita fica acesa
    const face = Math.max(-0.35, Math.min(0.35, -inc * 0.22));
    const neveFundo = neve ? Math.max(0, h - (alt + amp * 0.2)) * 0.6 : 0;
    for (let y = Math.floor(topo); y < yBase + 4; y++) {
      const dt = y - topo;
      const f = hdFbm(x / 16 + dt * 0.03, y / 8, s, 3);
      let l = 0.5 + face + (f - 0.5) * 0.45 - dt / (alt + amp) * 0.35;
      // ravinas: riscos diagonais mais escuros descendo da crista
      if (hdRuido(x / 5 + dt * 0.18, dt / 26, s + 4) > 0.78) l -= 0.18;
      let c = hdTomDe(ramp, l, x, y);
      if (neve && dt < neveFundo * (0.6 + hdRuido(x / 5, y / 5, s + 9) * 0.6)) c = hdTomDe(neve, 0.5 + face * 1.3 + (f - 0.5) * 0.3, x, y);
      if (dt < 1) c = hdTomDe(neve && neveFundo > 0 ? neve : ramp, 0.8 + face, x, y);
      P.px(x, y, c);
    }
  }
}

// Fileira de copas (floresta ao longe)
function hdFloresta(P, y, x0, x1, ramps, s, raio, passo, seed) {
  const r = hdRnd(seed);
  for (let x = x0; x < x1; x += passo * (0.7 + r() * 0.6)) {
    const rr = raio * (0.7 + r() * 0.6), ramp = ramps[Math.floor(r() * ramps.length)];
    if (ramp.pinho) hdPinheiro(P, x, y + rr * 0.6, rr * 3.2, ramp.cores, ramp.tronco, seed + Math.floor(x));
    else P.massa(x, y - rr * 0.3 + (r() - 0.5) * rr * 0.6, rr, rr * 0.85, ramp, { seed: seed + Math.floor(x), rug: 0.45, tufo: Math.max(1.4, rr / 5), luz: -0.05 });
  }
}

function hdGramado(P, x0, y0, x1, y1, ramp, s, o = {}) {
  for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
    if (o.mascara && !o.mascara(x, y)) continue;
    let l = (o.base ?? 0.45) + (hdFbm(x / (o.mancha || 36), y / ((o.mancha || 36) * 0.4), s, 3) - 0.5) * 0.75;
    const b = hdHash(x, Math.floor(y / 2), s + 7);
    if (b > 0.96) l += 0.14; else if (b < 0.04) l -= 0.14;
    if (o.luzFn) l += o.luzFn(x, y);
    P.px(x, y, hdTomDe(ramp, l, x, y));
  }
}

function hdCristal(P, x, base, h, rampHex, seed) {
  const ramp = rampHex.map(hdCor);
  const r = hdRnd(seed);
  for (let k = 0; k < 4; k++) {
    const hh = h * (0.5 + r() * 0.6), w = hh * 0.22, dx = (k - 1.5) * w * 1.1, inc = (k - 1.5) * 0.25;
    const top = [x + dx + inc * hh, base - hh];
    P.poly([[x + dx - w, base], [x + dx - w + inc * hh * 0.8, base - hh * 0.8], top, [x + dx + w + inc * hh * 0.8, base - hh * 0.8], [x + dx + w, base]],
      (xx, yy) => hdTomDe(ramp, 0.4 + (xx < x + dx + inc * (base - yy) ? 0.35 : -0.05) + (base - yy) / hh * 0.2, xx, yy));
  }
  P.brilho(x, base - h * 0.5, h * 1.3, ramp[4], 0.35);
}

function hdMesaToco(P, cx, cy, s, hora) {
  const tr = hdRampa(HDR.tronco, hora), ma = hdRampa(HDR.madeira, hora);
  P.elipse(cx, cy + 11 * s, 26 * s, 6 * s, [10, 6, 14], 0.35);
  for (let y = 0; y < 11 * s; y++) for (let x = -19 * s; x <= 19 * s; x++) {
    const l = 0.5 - (x / (19 * s)) * 0.3 + (hdRuido((cx + x) / 1.5, (cy + y) / 6, 3) - 0.5) * 0.4;
    P.px(cx + x, cy + y, hdTomDe(tr, l, Math.round(cx + x), Math.round(cy + y)));
  }
  [-21, 21].forEach(dx => P.massa(cx + dx * s, cy + 9 * s, 4 * s, 3 * s, tr, { seed: dx + 50, rug: 0.3, tufo: 2 }));
  P.elipse(cx, cy, 20 * s, 6 * s, ma[2]);
  P.elipse(cx, cy, 18.5 * s, 5.2 * s, ma[4]);
  for (let k = 1; k < 4; k++) P.elipse(cx, cy, k * 5 * s, k * 1.4 * s, ma[3], 0.25);
  // tabuleiro em perspectiva
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const x = cx - 14 * s + i * 3.5 * s + (j - 1.5) * 0.3 * s, y = cy - 3.4 * s + j * 1.7 * s;
    P.ret(x, y, 3.5 * s, 1.7 * s, (i + j) % 2 ? hdTom('#2a1d4a', hora) : hdTom('#fff1d0', hora));
  }
  P.ret(cx - 9 * s, cy - 8 * s, 3 * s, 4 * s, hdTom('#ffcf3a', hora)); P.ret(cx - 10 * s, cy - 9 * s, 5 * s, 1.4 * s, hdTom('#ffcf3a', hora));
  P.ret(cx + 7 * s, cy - 6 * s, 2 * s, 3 * s, hdTom('#e2384e', hora)); P.circ(cx + 8 * s, cy - 7 * s, 1.5 * s, hdTom('#e2384e', hora));
}

// =====================================================================
//  MENU: o Santuário do Tabuleiro (640x360, ampliado na tela inteira)
// =====================================================================
const HUB_W = 640, HUB_H = 360;
const HUB_SOL = { dia: [500, 118], tarde: [470, 176], noite: [512, 70] };
const HUB_MESA = { x: 400, y: 322 };
const hubTopoPenhasco = (x) => 168 + (hdFbm(x / 30, 2, 5, 3) - 0.5) * 22 + (x < 372 ? (372 - x) * 1.6 : 0) + (x > 572 ? (x - 572) * 1.2 : 0);
const HUB_CACHOEIRA = { x: 470, w: 18, base: 280 };

function camadasHubHD(hora, semMesa) {
  const W = HUB_W, H = HUB_H, noite = hora === 'noite';
  const R = (k, dist) => hdRampa(HDR[k], hora, dist);
  const [sx, sy] = HUB_SOL[hora] || HUB_SOL.dia;
  const corSol = hora === 'tarde' ? [255, 170, 110] : noite ? [170, 180, 255] : [255, 244, 200];
  return [
    { prof: 0, d: (P) => {
      P.grad(0, 0, W, 300, HDR.ceu[hora] || HDR.ceu.dia);
      if (noite) {
        const r = hdRnd(3);
        for (let k = 0; k < 260; k++) { const x = r() * W, y = r() * 230; P.px(x, y, ['#ffffff', '#c8c0ff', '#fff6c0'][k % 3], 0.4 + r() * 0.6); if (r() > 0.93) { P.px(x - 1, y, '#ffffff', 0.4); P.px(x + 1, y, '#ffffff', 0.4); P.px(x, y - 1, '#ffffff', 0.4); P.px(x, y + 1, '#ffffff', 0.4); } }
        // faixa da Via Láctea
        for (let k = 0; k < 900; k++) { const t = r(), x = t * W, y = 40 + t * 110 + (r() - 0.5) * 40; P.px(x, y, '#b8b0ff', 0.15 + r() * 0.3); }
        P.brilho(sx, sy, 70, corSol, 0.5);
        P.circ(sx, sy, 13, '#f4f0ff'); P.circ(sx + 4, sy - 3, 11, [228, 226, 250]); P.circ(sx - 4, sy + 3, 2, '#d8d4f4'); P.circ(sx + 2, sy + 5, 1.5, '#d8d4f4');
      } else {
        P.brilho(sx, sy, 230, corSol, hora === 'tarde' ? 0.75 : 0.45);
        P.brilho(sx, sy, 70, [255, 250, 230], 0.8);
        P.circ(sx, sy, 15, hora === 'tarde' ? '#ffe2a0' : '#fffbe8');
        P.circ(sx, sy, 12, '#ffffff');
        // nuvens finas e compridas acesas pelo sol
        const r = hdRnd(9);
        for (let k = 0; k < 9; k++) {
          const y = 50 + k * 22 + r() * 10, x = r() * W, w = 60 + r() * 120;
          const c = hora === 'tarde' ? ['#7a2a6a', '#b84a7a', '#f08a7a', '#ffc49a'] : ['#a8c8ec', '#cfe2f6', '#f0f8ff', '#ffffff'];
          P.massa(x, y, w, 2.5 + r() * 2, c.map(v => hdCor(v)), { seed: 70 + k, rug: 0.4, tufo: 4, contorno: false, a: 0.55 });
        }
      }
    } },
    { prof: 0.05, nuvens: true, d: (P) => {
      const r = hdRnd(21);
      const base = noite ? ['#1a1e48', '#262c62', '#343c7a', '#4a528e'] : hora === 'tarde' ? ['#6a2a6a', '#a8466e', '#e47a74', '#ffb68a', '#ffe0b0'] : ['#9ab6d8', '#c4daf0', '#e6f2fc', '#ffffff'];
      const ramp = base.map(v => hdCor(v));
      for (let k = 0; k < 7; k++) {
        const x = k * 96 + r() * 40, y = 40 + r() * 110, rx = 26 + r() * 30;
        for (const dx of [0, -W, W]) {
          P.massa(x + dx, y, rx, rx * 0.42, ramp, { seed: 30 + k, rug: 0.32, tufo: 4.5, corte: 0.35, contorno: false });
          P.massa(x + dx + rx * 0.5, y - rx * 0.2, rx * 0.6, rx * 0.36, ramp, { seed: 50 + k, rug: 0.32, tufo: 4, corte: 0.4, contorno: false, luz: 0.08 });
        }
      }
    } },
    { prof: 0.12, cls: 'hd-longe', d: (P) => {
      hdMontanhas(P, 236, 34, 110, 120, R('monte', 0.34), 5, R('neve', 0.25));
      hdMontanhas(P, 254, 18, 60, 80, R('monte', 0.16), 8, R('neve', 0.12));
      P.nevoa(196, 262, hdTom(HD_LUZ[hora].nevoa, hora), 0.85);
    } },
    { prof: 0.24, cls: 'hd-meio', d: (P) => {
      const bordo = R('bordo', 0.35), verde = R('verde', 0.38), pinho = R('pinho', 0.35), tronco = R('tronco', 0.35);
      for (let x = 0; x < W; x++) { const y = 250 + Math.sin(x / 70) * 6 + Math.sin(x / 23) * 2; P.ret(x, y, 1, 80, hdTomDe(verde, 0.2, x, Math.round(y))); }
      hdFloresta(P, 244, -10, W + 10, [bordo, verde, { pinho: true, cores: pinho, tronco }, bordo], 1, 10, 12, 61);
      P.nevoa(220, 262, hdTom(HD_LUZ[hora].nevoa, hora, 0.2), 0.5, true);
      const bordo2 = R('bordo', 0.15), verde2 = R('verde', 0.18), pinho2 = R('pinho', 0.15);
      hdFloresta(P, 262, -10, W + 10, [bordo2, verde2, { pinho: true, cores: pinho2, tronco }, bordo2], 1, 13, 15, 62);
      hdFloresta(P, 280, -10, W + 10, [R('bordo', 0.05), R('verde', 0.08), bordo2], 1, 15, 17, 63);
    } },
    { prof: 0.42, cls: 'hd-foco', d: (P) => {
      const ped = R('pedra'), grama = R('grama'), bordo = R('bordo'), tronco = R('tronco'), agua = R('agua'), bambu = R('bambu');
      // chão do platô (fica atrás da lagoa e da escada)
      hdGramado(P, 0, 276, W, 300, grama, 31, { base: 0.42 });
      // penhasco com a cachoeira
      const topo = hubTopoPenhasco;
      P.rocha(352, 604, topo, () => 284, ped, 7, { grama, luzFn: (x) => (x > sx - 40 && x < sx + 60 ? 0.06 : 0) });
      P.rocha(300, 372, (x) => 236 + (hdRuido(x / 10, 1, 3) - 0.5) * 10 + Math.max(0, 330 - x) * 0.8, () => 288, ped, 9, { grama });
      // a água desce num canal no topo e cai
      const C = HUB_CACHOEIRA;
      hdCachoeira(P, C.x, Math.round(topo(C.x + C.w / 2)) + 2, C.base, C.w, agua, 4);
      // árvores grandes de bordo
      hdBordo(P, 586, topo(586) + 4, 1.05, bordo, tronco, 11);
      hdBordo(P, 322, 280, 1.45, bordo, tronco, 12);
      hdBordo(P, 626, 292, 1.6, bordo, tronco, 13);
      // santuário no alto do penhasco e a escada de pedra até o chão
      const sb = Math.round(topo(404)) + 3;
      hdSantuario(P, 404, sb, 1.05, hora);
      for (let y = sb + 1; y < 290; y += 5) {
        const w = 13 + (y - sb) * 0.06;
        P.ret(404 - w, y, w * 2, 5, (x, yy) => hdTomDe(ped, 0.62 + (hdHash(Math.floor(x / 5), y, 2) - 0.5) * 0.2 - (yy - y) * 0.09, x, yy));
        P.ret(404 - w, y, w * 2, 1, ped[6]);
        P.ret(404 - w - 2, y, 2, 5, ped[1]); P.ret(404 + w, y, 2, 5, ped[1]);
      }
      // bambuzal à direita
      hdBambu(P, 598, 298, 120, 1, bambu, 5);
      // lagoa ao pé da cachoeira, refletindo o penhasco
      hdLago(P, 506, 292, 76, 13, agua, 3, grama[1]);
      if (!noite || true) P.brilho(sx, sy + 60, 150, corSol, hora === 'tarde' ? 0.14 : 0.06);
    } },
    { prof: 0.66, d: (P) => {
      const grama = R('grama'), ped = R('pedra'), lirio = R('lirio'), verde = R('verde'), terra = R('terra');
      const r = hdRnd(33);
      hdGramado(P, 0, 296, W, H, grama, 41, { base: 0.5, luzFn: (x, y) => -Math.max(0, (y - 340) / 20) * 0.15 + (Math.abs(x - 420) < 120 ? 0.06 : 0) });
      // beirada da lagoa (pedrinhas)
      for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI, x = 506 + Math.cos(a) * 78, y = 300 + Math.sin(a) * 4; P.massa(x, y, 4 + r() * 3, 2.5, ped, { seed: 300 + k, rug: 0.2, tufo: 2 }); }
      // caminho de pedras da escada até a mesa
      if (!semMesa) for (let k = 0; k < 5; k++) { const y = 299 + k * 5, x = 404 + Math.sin(k) * 3; P.massa(x, y, 7 + k * 0.6, 2.2, ped, { seed: 400 + k, rug: 0.2, tufo: 2, luz: 0.1 }); }
      // estandartes ladeando a escada
      hdEstandarte(P, 374, 264, 1, hdTom('#e2384e', hora));
      hdEstandarte(P, 420, 264, 1, hdTom('#3d8bfd', hora));
      // lanternas de pedra acesas
      hdLanterna(P, 334, 322, 1.05, ped, true, hora);
      hdLanterna(P, 470, 326, 1.05, ped, true, hora);
      hdLanterna(P, 214, 312, 0.9, ped, true, hora);
      // lírios vermelhos em canteiros, samambaias e cogumelos
      [[300, 334, 14], [520, 318, 12], [596, 342, 16], [170, 340, 12], [460, 350, 10], [262, 312, 8]].forEach(([cx, cy, n]) => {
        for (let k = 0; k < n; k++) hdLirio(P, cx + (r() - 0.5) * 34, cy + (r() - 0.5) * 10, 1, r, lirio);
      });
      [[560, 330], [250, 348], [120, 322]].forEach(([x, y]) => hdSamambaia(P, x, y, 1, verde, r));
      [[352, 344, '#e2384e'], [364, 348, '#ffcf3a'], [548, 352, '#e2384e'], [106, 350, '#ffcf3a']].forEach(([x, y, c]) => hdCogumelo(P, x, y, 1, hdTom(c, hora)));
      for (let k = 0; k < 140; k++) hdTufo(P, r() * W, 300 + r() * 60, 1, grama, r);
      for (let k = 0; k < 70; k++) hdFlor(P, r() * W, 304 + r() * 54, hdTom(['#ff8aa8', '#ffe060', '#ffffff', '#c8a0ff'][k % 4], hora));
      // folhas de bordo caídas no chão
      for (let k = 0; k < 90; k++) P.px(r() * W, 298 + r() * 62, hdTomDe(R('bordo'), 0.5 + r() * 0.4, k, k));
      if (!semMesa) hdMesaToco(P, HUB_MESA.x, HUB_MESA.y, 1.25, hora);
    } },
    { prof: 1, cls: 'hd-perto', d: (P) => {
      const bordo = R('bordo'), verde = R('verde'), lirio = R('lirio');
      const r = hdRnd(52);
      // moitas nas pontas de baixo, com lírios
      [[30, 372, 52], [128, 380, 40], [560, 376, 44], [650, 366, 56]].forEach(([x, y, rr], k) => {
        P.massa(x, y, rr, rr * 0.7, verde, { seed: 900 + k, rug: 0.45, tufo: 3.4, luz: -0.05 });
      });
      for (let k = 0; k < 16; k++) { const lado = k % 2 ? 560 + r() * 80 : r() * 150; hdLirio(P, lado, 352 + r() * 14, 1.6, r, lirio); }
      // galho de bordo entrando pelo canto de cima à direita
      P.linha(W + 4, 6, 560, 30, R('tronco')[2], 4); P.linha(600, 22, 586, 4, R('tronco')[2], 2);
      [[600, 26, 22], [566, 38, 16], [630, 12, 24], [580, 8, 14]].forEach(([x, y, rr], k) => P.massa(x, y, rr, rr * 0.7, bordo, { seed: 950 + k, rug: 0.5, tufo: 3, luz: 0.05 }));
    } },
  ];
}

const HUB_CACHE = {};
function cenaHubHD(hora = horaReal(), atores = '', o = {}) {
  const semMesa = !!o.semMesa;
  const camadas = camadasHubHD(hora, semMesa);
  const [sx, sy] = HUB_SOL[hora] || HUB_SOL.dia;
  const C = HUB_CACHOEIRA, topoAgua = hubTopoPenhasco(C.x + C.w / 2) + 2;
  const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
  const html = camadas.map((L, i) => {
    const k = hora + ':' + i + ':' + (semMesa ? 1 : 0);
    if (!HUB_CACHE[k]) { const P = hdPintor(HUB_W, HUB_H); L.d(P); HUB_CACHE[k] = P.url(); }
    let extra = '';
    if (i === 4) extra = `<div class="hd-agua" style="left:${pct(C.x, HUB_W)};top:${pct(topoAgua, HUB_H)};width:${pct(C.w, HUB_W)};height:${pct(C.base - topoAgua, HUB_H)}"></div>
      <div class="hd-brilho-lago" style="left:${pct(506, HUB_W)};top:${pct(292, HUB_H)}"></div>`;
    if (i === 5) extra = `<div class="cl-atores">${atores}</div>`;
    return `<div class="pg-l hd-l ${L.cls || ''}${L.nuvens ? ' pg-nuvens' : ''}" data-prof="${L.prof}" style="background-image:url(${HUB_CACHE[k]})">${extra}</div>`;
  });
  // por cima: raios de sol, brilho, partículas e vinheta
  const part = hora === 'noite' ? 'vagalume' : 'folha';
  const r = hdRnd(77);
  let parts = '';
  for (let k = 0; k < (part === 'folha' ? 22 : 28); k++) {
    parts += `<i class="hd-p ${part}" style="left:${(r() * 100).toFixed(1)}%;top:${(part === 'folha' ? -10 - r() * 20 : 40 + r() * 55).toFixed(1)}%;--d:${(part === 'folha' ? 9 + r() * 9 : 4 + r() * 5).toFixed(1)}s;--a:${(-r() * 18).toFixed(1)}s;--x:${(r() * 30 - 15).toFixed(0)}vw;--esc:${(0.7 + r() * 0.8).toFixed(2)}"></i>`;
  }
  return html.join('') + `
    <div class="hd-raios ${hora}" style="--sx:${pct(sx, HUB_W)};--sy:${pct(sy, HUB_H)}"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="hd-sol ${hora}" style="left:${pct(sx, HUB_W)};top:${pct(sy, HUB_H)}"></div>
    <div class="hd-parts">${parts}</div>
    <div class="hd-vinheta ${hora}"></div>`;
}

// Onde ficam os Pokémon em volta da mesa (em % da tela)
const HUB_MESA_PCT = { x: HUB_MESA.x / HUB_W * 100, y: HUB_MESA.y / HUB_H * 100 };

// O fundo da página fica atrás do véu de mesa: não precisa mais ser pintado
function montarFundoPagina() {}

// =====================================================================
//  ABERTURA: o Coliseu do Tabuleiro (640x360), feito só para a briga
//  Pôr do sol enorme atrás da arquibancada lotada, pilares com tochas,
//  estandartes dos dois lados, um tabuleiro de pedra em perspectiva com
//  runas no centro e braseiros na frente. Os Pokémon pisam nas casas.
// =====================================================================
const INTRO_TAB = { cx: 320, yT: 200, yF: 326, hwT: 120, hwF: 262, linhas: 6, colunas: 8 };
// X de -4 a 4 (colunas), Z de -3 (fundo) a 3 (frente), Y = altura
function introProjetar(X, Y, Z) {
  const T = INTRO_TAB;
  const t = (Z + 3) / 6, f = t <= 0 ? t : Math.pow(t, 1.25);
  const y = T.yT + (T.yF - T.yT) * f, hw = T.hwT + (T.hwF - T.hwT) * f;
  return { x: T.cx + X / 4 * hw, y: y - Y * 24 * (hw / T.hwT), esc: hw / T.hwT };
}

function hdTorcida(P, y0, y1, topoFn, r) {
  const pele = ['#f4c8a0', '#d89a70', '#a86a48', '#ffe0c0', '#7a4a30'];
  const roupa = ['#e2384e', '#3d8bfd', '#ffcf3a', '#4cc46a', '#f0f0f0', '#ff8a3a', '#9a5ae0', '#2a2a3a'];
  for (let y = y0; y < y1; y += 6) {
    const fundo = 1 - (y - y0) / (y1 - y0);
    for (let x = 0; x < P.W; x += 4) {
      if (y < topoFn(x) + 2) continue;
      const xx = x + (Math.floor(y / 6) % 2) * 2;
      const esc = (c) => hdMix(c, '#2a1236', 0.25 + fundo * 0.45);
      P.ret(xx, y + 2, 3, 3, esc(roupa[(hdHash(xx, y, 3) * 8) | 0]));
      P.circ(xx + 1.5, y + 1, 1.3, esc(pele[(hdHash(xx, y, 4) * 5) | 0]));
      if (hdHash(xx, y, 5) > 0.86) { P.px(xx - 1, y - 1, esc(pele[0])); P.px(xx + 3, y - 1, esc(pele[0])); }
      if (hdHash(xx, y, 6) > 0.97) P.ret(xx + 1, y - 4, 1, 4, esc(roupa[(hdHash(xx, y, 7) * 8) | 0]));
    }
    P.ret(0, y + 5, P.W, 1, [40, 18, 50, 0.6]);
  }
}

function camadasIntroHD() {
  const W = 640, H = 360, T = INTRO_TAB;
  const topoArq = (x) => 116 + Math.pow((x - 320) / 320, 2) * 40;
  const PIL = [40, 172, 468, 600];
  const ped = HDR.pedra.map(hdCor), ouro = HDR.ouro.map(hdCor), verm = HDR.verm.map(hdCor);
  return [
    { prof: 0, d: (P) => {
      P.grad(0, 0, W, 210, ['#10081c', '#1e0a30', '#360e44', '#56124e', '#801a4e', '#aa2a48', '#d24c3e', '#ee7a40', '#ffb060'].map(hdCor));
      P.brilho(320, 128, 300, [255, 110, 70], 0.55);
      P.brilho(320, 128, 90, [255, 220, 150], 0.9);
      P.circ(320, 128, 38, '#ffd890'); P.circ(320, 128, 32, '#fff0c0');
      const r = hdRnd(11);
      for (let k = 0; k < 14; k++) {
        const x = r() * W, y = 20 + r() * 90, w = 40 + r() * 90;
        P.massa(x, y, w, 4 + r() * 4, ['#1a0a24', '#2e1036', '#4a1640', '#7a2a48', '#c85a4a'].map(hdCor), { seed: 20 + k, rug: 0.4, tufo: 4, contorno: false, luz: -0.1 + (1 - Math.abs(x - 320) / 320) * 0.25, a: 0.9 });
      }
      for (let k = 0; k < 40; k++) P.px(r() * W, r() * 60, '#ffe8d0', 0.3 + r() * 0.5);
    } },
    { prof: 0.08, cls: 'hd-longe', d: (P) => {
      hdMontanhas(P, 160, 22, 50, 70, ['#1a0c26', '#26102e', '#341638', '#4a1e44', '#62284e'].map(hdCor), 3);
      // torres de castelo em silhueta, com janelas acesas
      [[90, 92, 14], [130, 104, 10], [520, 96, 13], [556, 108, 9]].forEach(([x, top, w]) => {
        P.ret(x - w / 2, top, w, 160 - top, '#1e0c2a');
        P.poly([[x - w / 2 - 2, top], [x + w / 2 + 2, top], [x, top - w * 1.4]], '#2a1034');
        for (let j = 0; j < 3; j++) P.ret(x - 1, top + 8 + j * 12, 2, 3, [255, 190, 110]);
      });
      P.nevoa(120, 168, '#c04a52', 0.5);
    } },
    { prof: 0.2, d: (P) => {
      // arquibancada em arco, lotada
      for (let x = 0; x < W; x++) for (let y = Math.floor(topoArq(x)); y < 206; y++) P.px(x, y, hdTomDe(['#2a1638', '#3a2048', '#4a2a58', '#5e3868'].map(hdCor), 0.4 + (hdRuido(x / 6, y / 4, 2) - 0.5) * 0.3, x, y));
      for (let x = 0; x < W; x++) { const y = topoArq(x); P.ret(x, y - 3, 1, 3, ped[4]); P.px(x, y - 3, ped[6]); }
      hdTorcida(P, 116, 184, topoArq, hdRnd(3));
      // fachada com arcos acesos por dentro
      P.ret(0, 184, W, 22, (x, y) => hdTomDe(ped, 0.45 + ((x % 24) < 1 ? -0.3 : 0) + ((y - 184) % 7 === 0 ? -0.2 : 0), x, y));
      P.ret(0, 184, W, 2, ouro[2]);
      for (let x = 12; x < W; x += 24) { P.ret(x, 190, 12, 16, '#140816'); P.elipse(x + 6, 190, 6, 4, '#140816'); P.ret(x + 2, 194, 8, 12, [255, 150, 80, 0.35]); }
      // pilares com tochas e estandartes compridos
      PIL.forEach((x, i) => {
        P.ret(x - 9, 66, 18, 142, (xx, yy) => hdTomDe(ped, 0.6 - (xx - x + 9) / 18 * 0.4 + ((yy % 12) === 0 ? -0.25 : 0), xx, yy));
        P.ret(x - 12, 62, 24, 6, ped[5]); P.ret(x - 12, 62, 24, 1, ped[6]); P.ret(x - 12, 200, 24, 8, ped[3]);
        P.ret(x - 7, 54, 14, 8, '#2a1d2a'); P.ret(x - 6, 55, 12, 4, ouro[2]);
        P.brilho(x, 50, 46, [255, 150, 70], 0.7);
        const cor = i < 2 ? '#d8283c' : '#2c6ee0', pano = [hdMix(cor, '#000', 0.5), hdMix(cor, '#000', 0.25), hdCor(cor), hdMix(cor, '#fff', 0.25)];
        const bx = x + (i % 2 ? -26 : 14);
        P.ret(bx - 2, 72, 22, 2, ouro[3]);
        P.poly([[bx, 74], [bx + 18, 74], [bx + 18, 150], [bx + 9, 140], [bx, 150]], (xx, yy) => hdTomDe(pano, 0.72 - (xx - bx) / 18 * 0.45 + Math.sin(yy / 4) * 0.05, xx, yy));
        P.ret(bx + 1, 76, 1, 64, ouro[3]); P.ret(bx + 16, 76, 1, 64, ouro[3]);
        P.circ(bx + 9, 98, 6, '#2a1420'); P.elipse(bx + 9, 97, 5, 3.6, '#fff1d0'); P.elipse(bx + 9, 95, 5, 2.6, cor);
        P.ret(bx + 4, 97.5, 10, 1, '#2a1420'); P.circ(bx + 9, 98, 1.6, '#2a1420'); P.px(bx + 9, 98, '#fff1d0');
      });
    } },
    { prof: 0, cls: 'ib-fixo', d: (P) => {
      // chão de areia batida em volta do tabuleiro
      for (let y = 204; y < H; y++) for (let x = 0; x < W; x++) P.px(x, y, hdTomDe(['#2a1a2a', '#3a2432', '#4c3038', '#5e3c40', '#704a48'].map(hdCor), 0.42 + (hdFbm(x / 20, y / 8, 5, 3) - 0.5) * 0.5 + (y - 204) / 300, x, y));
      P.brilho(320, 210, 260, [255, 140, 80], 0.35, 0.35);
      // a plataforma: lateral de pedra na frente
      for (let y = T.yF; y < T.yF + 22; y++) {
        const hw = T.hwF + 6 + (y - T.yF) * 0.4;
        for (let x = Math.floor(T.cx - hw); x < T.cx + hw; x++) {
          const bl = Math.floor((x + (Math.floor((y - T.yF) / 7) % 2) * 9) / 18), junta = (x + (Math.floor((y - T.yF) / 7) % 2) * 9) % 18 === 0 || (y - T.yF) % 7 === 0;
          P.px(x, y, junta ? ped[1] : hdTomDe(ped, 0.42 + (hdHash(bl, Math.floor((y - T.yF) / 7), 3) - 0.5) * 0.25 - (y - T.yF) / 60, x, y));
        }
      }
      // as casas do tabuleiro (cor de creme e roxo, com textura de pedra)
      const claro = ['#9a8a78', '#b8a68e', '#d4c2a4', '#eadcc0', '#fff4dc'].map(hdCor), escuro = ['#1e1432', '#2a1d46', '#3a2a5c', '#4c3a72', '#62508c'].map(hdCor);
      const bordaY = (i) => T.yT + (T.yF - T.yT) * Math.pow(i / T.linhas, 1.25);
      for (let j = 0; j < T.linhas; j++) {
        const ya = bordaY(j), yb = bordaY(j + 1);
        for (let i = 0; i < T.colunas; i++) {
          const pt = (ii, yy) => { const t = (yy - T.yT) / (T.yF - T.yT), f = Math.pow(Math.max(0, t), 1 / 1.25); const hw = T.hwT + (T.hwF - T.hwT) * f; return [T.cx + (ii / T.colunas * 2 - 1) * hw, yy]; };
          const ramp = (i + j) % 2 ? escuro : claro;
          P.poly([pt(i, ya), pt(i + 1, ya), pt(i + 1, yb), pt(i, yb)], (x, y) => {
            const luz = 0.55 + (hdFbm(x / 9, y / 4, 8 + i + j * 8, 2) - 0.5) * 0.35 - (y - ya) / (yb - ya) * 0.12 + (1 - Math.abs(x - T.cx) / 300) * 0.1;
            return hdTomDe(ramp, luz, x, y);
          });
        }
      }
      // moldura dourada e runas no centro
      const pt0 = (s, yy) => { const t = (yy - T.yT) / (T.yF - T.yT), f = Math.pow(Math.max(0, t), 1 / 1.25); return T.cx + s * (T.hwT + (T.hwF - T.hwT) * f); };
      for (let y = T.yT; y <= T.yF; y++) { [-1, 1].forEach(s => { P.ret(pt0(s, y) - (s > 0 ? 0 : 3), y, 3, 1, ouro[2]); P.px(pt0(s, y) + (s > 0 ? 2 : -3), y, ouro[4]); }); }
      P.ret(T.cx - T.hwT - 3, T.yT - 2, T.hwT * 2 + 6, 3, ouro[2]); P.ret(T.cx - T.hwT - 3, T.yT - 2, T.hwT * 2 + 6, 1, ouro[4]);
      P.ret(T.cx - T.hwF - 4, T.yF, T.hwF * 2 + 8, 3, ouro[2]); P.ret(T.cx - T.hwF - 4, T.yF, T.hwF * 2 + 8, 1, ouro[4]);
      const cy = (T.yT + T.yF) / 2 + 8;
      for (let a = 0; a < Math.PI * 2; a += 0.003) { P.px(T.cx + Math.cos(a) * 92, cy + Math.sin(a) * 24, [120, 230, 255], 0.75); P.px(T.cx + Math.cos(a) * 70, cy + Math.sin(a) * 18, [120, 230, 255], 0.5); }
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P.ret(T.cx + Math.cos(a) * 81 - 1, cy + Math.sin(a) * 21 - 1, 3, 3, [160, 240, 255]); }
      P.brilho(T.cx, cy, 110, [100, 200, 255], 0.2, 0.3);
      // obeliscos com cristais nos quatro cantos
      [[-1, T.yT], [1, T.yT], [-1, T.yF], [1, T.yF]].forEach(([s, y], k) => {
        const x = pt0(s, y) + s * 10, h = y === T.yF ? 34 : 22, w = y === T.yF ? 6 : 4;
        P.ret(x - w, y - h, w * 2, h, (xx, yy) => hdTomDe(ped, 0.6 - (xx - x + w) / (w * 2) * 0.4, xx, yy));
        hdCristal(P, x, y - h + 1, h * 0.55, HDR.cristalA, 30 + k);
      });
    } },
    { prof: 0, cls: 'ib-fixo hd-perto', d: (P) => {
      // braseiros e a torcida da primeira fila (de costas, em silhueta)
      [[34, 338], [606, 338]].forEach(([x, y]) => {
        P.linha(x - 10, y + 22, x, y, '#1a0e14', 3); P.linha(x + 10, y + 22, x, y, '#1a0e14', 3);
        P.elipse(x, y - 2, 16, 6, '#2a1a1e'); P.elipse(x, y - 4, 14, 4, '#ff8a30'); P.elipse(x, y - 4, 9, 2.5, '#ffe080');
        P.brilho(x, y - 10, 70, [255, 140, 60], 0.75);
      });
      const r = hdRnd(91);
      for (let x = -4; x < W + 4; x += 9 + r() * 5) {
        if (x > 20 && x < 52 || x > 588 && x < 622) continue;
        const y = 352 + r() * 6, s = 0.9 + r() * 0.4;
        P.circ(x, y - 8 * s, 5 * s, '#0e0612'); P.elipse(x, y + 4, 9 * s, 7 * s, '#0e0612');
        if (r() > 0.7) { P.linha(x + 6, y - 2, x + 10, y - 16 * s, '#0e0612', 3); P.circ(x + 10, y - 17 * s, 2, '#0e0612'); }
        if (r() > 0.88) { P.ret(x - 9, y - 26, 2, 20, '#1a0a14'); P.ret(x - 7, y - 26, 10, 7, r() > 0.5 ? '#a0182a' : '#1c3e90'); }
      }
    } },
  ];
}

const INTRO_CACHE = {};
function cenaIntroHD() {
  const W = 640, H = 360;
  const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
  const html = camadasIntroHD().map((L, i) => {
    if (!INTRO_CACHE[i]) { const P = hdPintor(W, H); L.d(P); INTRO_CACHE[i] = P.url(); }
    const fixo = (L.cls || '').includes('ib-fixo');
    return `<div class="${fixo ? 'ib-l' : 'pg-l'} hd-l ${L.cls || ''}" ${fixo ? '' : `data-prof="${L.prof}"`} style="background-image:url(${INTRO_CACHE[i]})"></div>`;
  });
  const r = hdRnd(7);
  let fx = '';
  [40, 172, 468, 600].forEach(x => { fx += `<i class="ib-fogo peq" style="left:${pct(x, W)};top:${pct(54, H)}"></i>`; });
  [[34, 334], [606, 334]].forEach(([x, y]) => { fx += `<i class="ib-fogo" style="left:${pct(x, W)};top:${pct(y, H)}"></i>`; });
  for (let k = 0; k < 22; k++) fx += `<i class="hd-flash" style="left:${(3 + r() * 94).toFixed(1)}%;top:${(34 + r() * 16).toFixed(1)}%;--a:${(-r() * 5).toFixed(2)}s;--d:${(2 + r() * 4).toFixed(1)}s"></i>`;
  for (let k = 0; k < 26; k++) fx += `<i class="ib-brasa" style="left:${(r() * 100).toFixed(1)}%;--a:${(-r() * 7).toFixed(1)}s;--d:${(4 + r() * 4).toFixed(1)}s;--x:${(r() * 60 - 30).toFixed(0)}px"></i>`;
  const cy = (INTRO_TAB.yT + INTRO_TAB.yF) / 2 + 8;
  return html.join('') + `
    <div class="ib-runa" style="left:${pct(INTRO_TAB.cx, W)};top:${pct(cy, H)}"></div>
    <div class="ib-holofote e"></div><div class="ib-holofote d"></div>
    ${fx}
    <div class="ib-relampago"></div>
    <div class="hd-vinheta tarde"></div>`;
}
