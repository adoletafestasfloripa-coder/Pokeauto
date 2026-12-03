'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: o HUB no Bosque de Viridian (pixel art HD-2D)
//  Substitui o Santuário do menu. Sete camadas com parallax:
//   céu entre as copas → troncos distantes na névoa → árvores do meio →
//   árvores antigas com raízes, riacho e ponte → chão da clareira com a
//   mesa de toco → folhagem da frente (samambaias, galhos e cipós).
//  Por cima: fachos de luz atravessando a copa, poeira dourada no ar,
//  folhas verdes caindo, vaga-lumes e Butterfree passando ao longe.
// =====================================================================

const VIR = { furo: { dia: [430, 18], tarde: [470, 30], noite: [440, 22] } };
HUB_SOL.dia = VIR.furo.dia; HUB_SOL.tarde = VIR.furo.tarde; HUB_SOL.noite = VIR.furo.noite;

// tronco grande com casca, musgo, luz de um lado e raízes abertas na base
function virTronco(P, x, base, topo, w, ramp, musgo, seed, o = {}) {
  const n = ramp.length;
  for (let y = Math.floor(topo); y < base; y++) {
    const t = (y - topo) / (base - topo);
    const curva = Math.sin(t * 2.2 + seed) * w * 0.12;
    const ww = w * (0.5 + 0.5 * Math.pow(t, 3) * 1.4 + 0.5) * (o.afina ? 0.8 + t * 0.2 : 1);
    const raiz = t > 0.82 ? Math.pow((t - 0.82) / 0.18, 2) * w * 0.9 : 0;
    const x0 = x + curva - ww / 2 - raiz, x1 = x + curva + ww / 2 + raiz;
    for (let xx = Math.floor(x0); xx < x1; xx++) {
      const u = (xx - x0) / (x1 - x0);
      const veio = hdRuido(xx / 2.2, y / 14, seed) - 0.5;
      let l = 0.18 + u * 0.55 - Math.pow(Math.abs(u - 0.62) * 1.6, 2) * 0.25 + veio * 0.35;
      if (u < 0.08 || u > 0.94) l -= 0.15;
      let c = hdTomDe(ramp, l, xx, y);
      // musgo no lado da sombra e nas raízes
      const fm = hdFbm(xx / 5, y / 7, seed + 5, 3);
      if (musgo && ((u < 0.3 && fm > 0.6 - t * 0.08) || (raiz && fm > 0.56) || (y - topo < 3 + fm * 4 && fm > 0.5 && t > 0.3)))
        c = hdTomDe(musgo, 0.12 + u * 0.45 + veio * 0.25 + (fm - 0.6) * 0.8, xx, y);
      P.px(xx, y, c);
    }
  }
  // buraco no tronco (toca)
  if (o.toca) { P.elipse(x + w * 0.08, base - (base - topo) * 0.35, w * 0.16, w * 0.22, ramp[0]); P.elipse(x + w * 0.1, base - (base - topo) * 0.35 + 1, w * 0.1, w * 0.15, [8, 10, 6]); }
}
// copa densa: vários tufos de folhagem
function virCopa(P, cx, cy, rx, ry, ramp, seed, luz = 0) {
  const r = hdRnd(seed);
  for (let k = 0; k < 9; k++) {
    const a = r() * Math.PI * 2, d = r() * 0.7;
    P.massa(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 0.7, rx * (0.35 + r() * 0.3), ry * (0.35 + r() * 0.3), ramp, { seed: seed + k * 7, rug: 0.5, tufo: Math.max(2, rx / 9), luz: luz + (Math.sin(a) < 0 ? 0.08 : -0.06) });
  }
}
// capim alto (a "grama alta" onde moram os Pokémon selvagens)
function virCapim(P, x0, x1, base, alt, ramp, seed) {
  const r = hdRnd(seed);
  for (let x = x0; x < x1; x += 1) {
    const h = alt * (0.6 + r() * 0.6), inc = (r() - 0.5) * 0.5;
    for (let i = 0; i < h; i++) P.px(x + inc * i, base - i, ramp[Math.min(ramp.length - 1, 1 + Math.floor((i / h) * (ramp.length - 1)))]);
    if (r() > 0.92) P.px(x + inc * h, base - h, ramp[ramp.length - 1]);
  }
}
function virPlaca(P, x, base, hora) {
  const ma = hdRampa(HDR.madeira, hora);
  P.ret(x - 1, base - 22, 3, 22, ma[1]); P.ret(x, base - 22, 1, 22, ma[3]);
  P.ret(x - 14, base - 30, 28, 11, (xx, yy) => hdTomDe(ma, 0.55 + (hdRuido(xx / 3, yy, 4) - 0.5) * 0.4 - (yy - (base - 30)) * 0.03, xx, yy));
  P.ret(x - 14, base - 30, 28, 1, ma[6]); P.ret(x - 14, base - 20, 28, 1, ma[0]);
  // "letras" da placa
  for (let k = 0; k < 7; k++) P.ret(x - 11 + k * 3.2, base - 27 + (k % 2), 2, 1, ma[0]);
  for (let k = 0; k < 5; k++) P.ret(x - 8 + k * 3.4, base - 24, 2, 1, ma[0]);
}

// luz própria do bosque (verde de dia, dourada à tarde, azulada à noite) e névoa da mesma cor
const VIR_LUZ = {
  dia: { mul: [0.95, 1.02, 0.95], add: [0, 4, 0], nevoa: [168, 214, 176] },
  tarde: { mul: [1.08, 0.96, 0.74], add: [18, 8, 0], nevoa: [214, 190, 120] },
  noite: { mul: [0.34, 0.46, 0.72], add: [2, 8, 22], nevoa: [30, 46, 70] },
};
function virTom(c, hora, dist = 0) {
  const L = VIR_LUZ[hora] || VIR_LUZ.dia;
  c = hdCor(c);
  let r = Math.min(255, c[0] * L.mul[0] + L.add[0]), g = Math.min(255, c[1] * L.mul[1] + L.add[1]), b = Math.min(255, c[2] * L.mul[2] + L.add[2]);
  if (dist) { r += (L.nevoa[0] - r) * dist; g += (L.nevoa[1] - g) * dist; b += (L.nevoa[2] - b) * dist; }
  return [r, g, b, c[3]];
}
function camadasViridianHD(hora, semMesa) {
  const W = HUB_W, H = HUB_H, noite = hora === 'noite';
  const R = (k, dist) => HDR[k].map(c => virTom(c, hora, dist));
  const hdTom = (c, h, d) => virTom(c, h, d);   // tudo neste bosque usa a luz dele
  const [sx, sy] = VIR.furo[hora] || VIR.furo.dia;
  const luzCor = hora === 'tarde' ? [255, 190, 120] : noite ? [150, 190, 255] : [255, 248, 200];
  const nevoa = `rgb(${(VIR_LUZ[hora] || VIR_LUZ.dia).nevoa.join(',')})`;
  const folhas = R('verde'), folhasL = R('verde', 0.35), folhasM = R('verde', 0.18);
  const casca = R('tronco'), cascaL = R('tronco', 0.4), cascaM = R('tronco', 0.2);
  const musgo = R('grama');
  const corFurtiva = hora === 'tarde' ? ['#ffe0a0', '#ffc070'] : noite ? ['#9ab8ff', '#c8d8ff'] : ['#fffbe0', '#e8ffd0'];
  return [
    // 0: céu aparecendo entre as copas
    { prof: 0, d: (P) => {
      const base = noite ? ['#050a14', '#0a1424', '#102034', '#183048', '#20405a'] : hora === 'tarde' ? ['#2a2a14', '#4a4a1e', '#7a6a2a', '#c09a4a', '#ffe0a0'] : ['#1a4a3a', '#2a6a4a', '#4a9a6a', '#8ac89a', '#d8f0d0'];
      P.grad(0, 0, W, H, base.map(hdCor).reverse());
      P.brilho(sx, sy, 260, luzCor, noite ? 0.25 : 0.7);
      P.brilho(sx, sy, 60, [255, 255, 240], noite ? 0.35 : 0.9);
      if (noite) { const r = hdRnd(4); for (let k = 0; k < 120; k++) { const x = sx + (r() - 0.5) * 260, y = r() * 90; P.px(x, y, '#ffffff', 0.3 + r() * 0.6); } P.circ(sx, sy, 9, '#f0f4ff'); }
    } },
    // 1: troncos distantes na névoa
    { prof: 0.05, nuvens: false, d: (P) => {
      const r = hdRnd(11);
      for (let x = -10; x < W + 10; x += 22 + r() * 16) virTronco(P, x, 300, -20, 8 + r() * 6, R('tronco', 0.75), null, Math.floor(x), { afina: true });
      for (let k = 0; k < 16; k++) virCopa(P, k * 44 + r() * 20, 10 + r() * 30, 40, 30, R('verde', 0.7), 100 + k);
      P.nevoa(120, 300, hdTom(nevoa, hora), 0.75);
    } },
    // 2: árvores mais perto, ainda na névoa
    { prof: 0.12, cls: 'hd-longe', d: (P) => {
      const r = hdRnd(21);
      for (let x = 0; x < W; x += 40 + r() * 30) virTronco(P, x, 286, -10, 12 + r() * 8, R('tronco', 0.55), R('grama', 0.55), Math.floor(x) + 3);
      for (let k = 0; k < 12; k++) virCopa(P, k * 58 + r() * 30, 18 + r() * 34, 52, 36, R('verde', 0.5), 200 + k);
      for (let k = 0; k < 10; k++) P.massa(k * 70 + r() * 30, 284, 40, 16, R('verde', 0.5), { seed: 230 + k, rug: 0.5, tufo: 4 });
      P.nevoa(170, 292, hdTom(nevoa, hora, 0.1), 0.55);
    } },
    // 3: árvores do meio com raízes e arbustos
    { prof: 0.24, cls: 'hd-meio', d: (P) => {
      const r = hdRnd(31);
      for (let x = 0; x < W; x++) { const y = 278 + Math.sin(x / 50) * 4; P.ret(x, y, 1, 82, hdTomDe(R('grama', 0.3), 0.25, x, Math.round(y))); }
      // patamar de pedra: o fundo do bosque fica num nível mais alto que a clareira
      const pdM = R('pedra', 0.22), grM = R('grama', 0.18), topoM = (x) => 258 + Math.sin(x / 37) * 2 + Math.sin(x / 13) * 0.8;
      for (let x = 0; x < W; x++) { const t = Math.round(topoM(x)); for (let y = t - 30; y < t; y++) P.px(x, y, hdTomDe(grM, 0.3 + (hdRuido(x / 6, y / 4, 34) - 0.5) * 0.3, x, y)); }
      P.rocha(0, 350, topoM, () => 294, pdM, 33, { grama: grM, bloco: 9, blocoY: 6 });
      P.rocha(430, W, topoM, () => 294, pdM, 34, { grama: grM, bloco: 9, blocoY: 6 });
      for (let k = 0; k < 7; k++) {   // escada no meio
        const y0 = 258 + k * 5, x0 = 350 - k * 2.5, w = 80 + k * 5;
        P.ret(x0, y0, w, 5, (x, y) => hdTomDe(pdM, (y - y0) < 1 ? 0.82 : 0.42 - (y - y0) * 0.04 + (hdHash(x >> 2, k, 3) - 0.5) * 0.1, x, y));
        P.ret(x0 - 2, y0, 3, 5, pdM[1]); P.ret(x0 + w - 1, y0, 3, 5, pdM[1]);
      }
      [[346, 254], [434, 254]].forEach(([x, b]) => hdLanterna(P, x, b, 0.7, pdM, true, hora));
      [[40, 18], [150, 22], [255, 16], [520, 20], [600, 24]].forEach(([x, w], k) => virTronco(P, x + r() * 10, 292, -20, w, cascaL, R('grama', 0.3), 300 + k));
      for (let k = 0; k < 9; k++) virCopa(P, k * 80 + r() * 30, 14 + r() * 30, 64, 40, folhasL, 330 + k, 0.02);
      for (let k = 0; k < 14; k++) P.massa(k * 48 + r() * 20, 288, 26 + r() * 14, 14, R('verde', 0.28), { seed: 360 + k, rug: 0.5, tufo: 3 });
      P.nevoa(240, 296, hdTom(nevoa, hora, 0.2), 0.35, true);
    } },
    // 4: foco: árvores antigas, riacho com ponte, pedras e placa
    { prof: 0.42, cls: 'hd-foco', d: (P) => {
      const ped = R('pedra'), agua = R('agua'), grama = R('grama'), ma = R('madeira');
      hdGramado(P, 0, 286, W, 310, grama, 41, { base: 0.38 });
      // riacho que vem do fundo e passa atrás da clareira
      for (let y = 286; y < 306; y++) {
        const t = (y - 286) / 20, cx = 520 + Math.sin(y / 6) * 6 - t * 30, w = 10 + t * 26;
        for (let x = Math.floor(cx - w); x < cx + w; x++) {
          const l = 0.5 + (hdRuido(x / 5, y / 2, 7) - 0.5) * 0.5 + (Math.abs(x - cx) > w - 2 ? -0.3 : 0);
          P.px(x, y, hdTomDe(agua, l, x, y));
        }
      }
      for (let k = 0; k < 18; k++) { const y = 288 + k, cx = 520 - k * 1.5; P.massa(cx - 12 - k * 1.3, y, 3 + (k % 3), 2, ped, { seed: 600 + k, rug: 0.2, tufo: 2 }); P.massa(cx + 12 + k * 1.3, y, 3 + (k % 2), 2, ped, { seed: 640 + k, rug: 0.2, tufo: 2 }); }
      // pontezinha de madeira
      for (let k = 0; k < 9; k++) P.ret(486 + k * 6, 294, 5, 6, (x, y) => hdTomDe(ma, 0.5 + (hdRuido(x / 2, y, k) - 0.5) * 0.4 - (y - 294) * 0.05, x, y));
      P.ret(484, 290, 56, 2, ma[2]); P.ret(484, 289, 56, 1, ma[5]);
      [486, 510, 538].forEach(x => P.ret(x, 288, 2, 10, ma[1]));
      // árvores antigas emoldurando a clareira
      virTronco(P, 300, 304, -30, 30, casca, musgo, 41, { toca: true });
      virTronco(P, 610, 308, -30, 36, casca, musgo, 42);
      virTronco(P, 198, 300, -30, 22, casca, musgo, 43);
      virCopa(P, 300, 10, 90, 44, folhas, 410, 0.04);
      virCopa(P, 620, 20, 96, 50, folhas, 420, 0.02);
      virCopa(P, 190, 4, 70, 36, folhas, 430, 0);
      // pedras com musgo e a placa da floresta
      [[352, 300, 10], [456, 304, 8], [240, 304, 7]].forEach(([x, y, s], k) => { P.massa(x, y, s, s * 0.6, ped, { seed: 700 + k, rug: 0.3, tufo: 2.5 }); P.massa(x - s * 0.3, y - s * 0.4, s * 0.6, s * 0.25, musgo, { seed: 720 + k, rug: 0.5, tufo: 2, contorno: false }); });
      virPlaca(P, 470, 304, hora);
      P.brilho(sx, sy + 200, 160, luzCor, noite ? 0.05 : 0.12, 1.4);
    } },
    // 5: chão da clareira, capim alto, flores, cogumelos, tronco caído e a mesa
    { prof: 0.66, d: (P) => {
      const grama = R('grama'), verde = R('verde'), lirio = R('lirio'), ped = R('pedra');
      const r = hdRnd(51);
      hdGramado(P, 0, 302, W, H, grama, 52, { base: 0.48, luzFn: (x, y) => -Math.max(0, (y - 340) / 20) * 0.15 + Math.max(0, 1 - Math.hypot(x - 420, (y - 320) * 2) / 140) * 0.16 });
      // manchas de luz no chão (o sol passando entre as folhas)
      for (let k = 0; k < 16; k++) { const x = 300 + r() * 260, y = 306 + r() * 46; P.brilho(x, y, 8 + r() * 10, luzCor, noite ? 0.06 : 0.22, 0.35); }
      // capim alto nos cantos
      virCapim(P, 0, 150, 336, 22, grama, 61); virCapim(P, 520, 640, 340, 24, grama, 62);
      virCapim(P, 150, 230, 318, 14, grama, 63);
      // tronco caído com cogumelos
      const tr = R('tronco');
      P.elipse(130, 336, 66, 4, [6, 12, 6], 0.45);
      for (let x = 70; x < 190; x++) {
        const y = 318 + Math.sin(x / 30) * 2;
        for (let k = 0; k < 15; k++) { const v = k / 14; P.px(x, y + k, hdTomDe(tr, 0.82 - Math.pow(v, 1.4) * 0.75 + (hdRuido(x / 2.5, k / 3, 8) - 0.5) * 0.35, x, k)); }
      }
      P.elipse(190, 325, 5, 7.5, tr[1]); P.elipse(190, 325, 4, 6.5, tr[4]); P.elipse(190, 325, 2.2, 3.6, tr[3]);
      for (let k = 0; k < 8; k++) P.massa(80 + k * 14, 318, 6, 2.5, musgoDe(hora), { seed: 800 + k, rug: 0.5, tufo: 2, contorno: false });
      [[96, 322, '#e2384e'], [120, 321, '#ffcf3a'], [150, 322, '#e2384e'], [360, 344, '#c890ff'], [560, 330, '#e2384e'], [250, 336, '#ffcf3a']].forEach(([x, y, c]) => hdCogumelo(P, x, y, 1, hdTom(c, hora)));
      // flores, samambaias, lírios
      [[240, 334], [570, 342], [40, 344], [430, 352]].forEach(([x, y]) => hdSamambaia(P, x, y, 1.1, verde, r));
      for (let k = 0; k < 18; k++) hdLirio(P, 330 + (r() - 0.5) * 300, 330 + r() * 26, 0.9, r, lirio);
      for (let k = 0; k < 120; k++) hdTufo(P, r() * W, 306 + r() * 54, 1, grama, r);
      for (let k = 0; k < 80; k++) hdFlor(P, r() * W, 308 + r() * 50, hdTom(['#ffffff', '#ffe060', '#ff8aa8', '#a0d0ff'][k % 4], hora));
      // pedrinhas do caminho até a mesa
      if (!semMesa) for (let k = 0; k < 6; k++) P.massa(392 + Math.sin(k * 1.3) * 10, 306 + k * 3, 5 + k * 0.5, 2, ped, { seed: 860 + k, rug: 0.2, tufo: 2, luz: 0.1 });
      if (!semMesa) hdMesaToco(P, HUB_MESA.x, HUB_MESA.y, 1.25, hora);
    } },
    // 6: frente: samambaias grandes, galhos e cipós descendo da copa
    { prof: 1, cls: 'hd-perto', d: (P) => {
      const verde = R('verde', 0), r = hdRnd(71);
      [[20, 370, 58], [110, 384, 40], [590, 380, 50], [656, 362, 60]].forEach(([x, y, rr], k) => P.massa(x, y, rr, rr * 0.7, verde, { seed: 900 + k, rug: 0.5, tufo: 3.4, luz: -0.08 }));
      [[60, 352], [600, 356], [150, 360]].forEach(([x, y]) => hdSamambaia(P, x, y, 2, verde, r));
      // copa da frente cobrindo o topo
      for (let k = 0; k < 12; k++) P.massa(k * 60 + r() * 20, -6 + r() * 14, 40 + r() * 20, 22, verde, { seed: 950 + k, rug: 0.55, tufo: 3.5, luz: -0.12 });
      // cipós pendurados
      [[120, 70], [210, 40], [560, 90], [612, 56]].forEach(([x, len], k) => {
        for (let y = 8; y < len; y++) { const xx = x + Math.sin(y / 9 + k) * 2; P.px(xx, y, verde[2]); P.px(xx + 1, y, verde[1]); if (y % 7 === 0) P.massa(xx + (y % 14 ? 3 : -3), y, 3, 2, verde, { seed: 980 + k * 10 + y, rug: 0.3, tufo: 1.5, contorno: false }); }
      });
    } },
  ];
}
function musgoDe(hora) { return ['#1a3a1a', '#2a5a2a', '#3a7a32', '#5a9a3a', '#8ac050'].map(c => virTom(c, hora)); }

const VIR_CACHE = {};
// Pokémon selvagens em profundidades diferentes (menores e mais apagados quanto mais longe)
const VIR_NPCS = {
  longe: [[43, 16, 72.2, 1.6, 0], [10, 27, 72.6, 1.5, 2], [16, 76, 71.8, 1.6, 6], [69, 88, 72.4, 1.6, 0]],
  meio: [[1, 89, 85, 2.2, 6], [11, 41, 84, 2, 0]],
};
cenaHubHD = function (hora = horaReal(), atores = '', o = {}) {
  const semMesa = !!o.semMesa;
  const camadas = camadasViridianHD(hora, semMesa);
  const [sx, sy] = VIR.furo[hora] || VIR.furo.dia;
  const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
  const html = camadas.map((L, i) => {
    const k = hora + ':' + i + ':' + (semMesa ? 1 : 0);
    if (!VIR_CACHE[k]) { const P = hdPintor(HUB_W, HUB_H); L.d(P); VIR_CACHE[k] = P.url(); }
    let extra = '';
    if (i === 3) extra = `<div class="cl-atores vir-fundo">${VIR_NPCS.longe.map(([id, x, y, esc, row]) => `<div class="cl-ator vir-npc" style="left:${x}%;top:${y}%;--esc:${esc}"><div class="sombra"></div>${spriteHTML(id, 'Idle', row)}</div>`).join('')}</div>`;
    if (i === 4) extra = `<div class="cl-atores vir-meio">${VIR_NPCS.meio.map(([id, x, y, esc, row]) => `<div class="cl-ator vir-npc" style="left:${x}%;top:${y}%;--esc:${esc}"><div class="sombra"></div>${spriteHTML(id, 'Idle', row)}</div>`).join('')}</div>`;
    if (i === 4) extra += `<div class="vir-riacho" style="left:${pct(486, HUB_W)};top:${pct(286, HUB_H)};width:${pct(70, HUB_W)};height:${pct(20, HUB_H)}"></div>`;
    if (i === 5) extra = `<div class="cl-atores">${atores}</div>`;
    return `<div class="pg-l hd-l ${L.cls || ''}" data-prof="${L.prof}" style="background-image:url(${VIR_CACHE[k]})">${extra}</div>`;
  });
  const r = hdRnd(91);
  let parts = '';
  // folhas verdes caindo, poeira dourada nos fachos e vaga-lumes
  for (let k = 0; k < 16; k++) parts += `<i class="hd-p folha vir-folha" style="left:${(r() * 100).toFixed(1)}%;top:${(-10 - r() * 20).toFixed(1)}%;--d:${(10 + r() * 9).toFixed(1)}s;--a:${(-r() * 18).toFixed(1)}s;--x:${(r() * 30 - 15).toFixed(0)}vw;--esc:${(0.7 + r() * 0.8).toFixed(2)}"></i>`;
  for (let k = 0; k < 30; k++) parts += `<i class="vir-poeira" style="left:${(55 + (r() - 0.5) * 40).toFixed(1)}%;top:${(10 + r() * 70).toFixed(1)}%;--d:${(5 + r() * 6).toFixed(1)}s;--a:${(-r() * 8).toFixed(1)}s"></i>`;
  for (let k = 0; k < (hora === 'noite' ? 34 : hora === 'tarde' ? 18 : 8); k++) parts += `<i class="hd-p vagalume" style="left:${(r() * 100).toFixed(1)}%;top:${(45 + r() * 50).toFixed(1)}%;--d:${(4 + r() * 5).toFixed(1)}s;--a:${(-r() * 8).toFixed(1)}s;--x:${(r() * 10 - 5).toFixed(0)}vw;--esc:${(0.7 + r() * 0.8).toFixed(2)}"></i>`;
  const borboletas = [0, 1, 2].map(k => `<div class="vir-borboleta" style="--y:${18 + k * 9}%;--d:${22 + k * 7}s;--a:${-k * 9}s"><div class="spr hub-spr" data-sid="12" data-anim="Walk" data-row="2"></div></div>`).join('');
  return html.join('') + `
    <div class="vir-fachos ${hora}" style="--sx:${pct(sx, HUB_W)}"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="hd-sol ${hora}" style="left:${pct(sx, HUB_W)};top:${pct(sy, HUB_H)}"></div>
    ${hora === 'noite' ? '' : `<div class="vir-borboletas">${borboletas}</div>`}
    <div class="hd-parts">${parts}</div>
    <div class="vir-nevoa"></div>
    <div class="hd-vinheta ${hora}"></div>`;
};
