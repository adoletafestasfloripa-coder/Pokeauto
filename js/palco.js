'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: o palco da arena (HD-2D, sem 3D)
//  Mesmo jeito do palco das batalhas do Pokélatro e do menu do jogo:
//   · câmera em perspectiva de verdade: o chão é pintado no espaço do
//     mundo (a textura afina com a distância) e os Pokémon do fundo do
//     campo ficam menores;
//   · objetos em pé (árvores, lanternas, cristais, pilares...) ordenados
//     pela distância, balançando ao vento e com sombra no chão;
//   · a paisagem do horizonte própria de cada tema, desfocada e com
//     paralaxe; nuvens, pássaros, raios de sol;
//   · vida: Pokémon passeando ao fundo, partículas no espaço, água,
//     lava e luzes animadas.
//  Cada tema de tabuleiro (cosmético) é um lugar com identidade própria.
// =====================================================================
const PALCO = (() => {
  // ---------- câmera ----------
  const ZF = 1.4, Y_PERTO = 0.95, Y_LONGE = 0.4, LARG = 0.086, Z_FIM = 1.6, R = 0.4;
  const G = { W: 930, H: 524, K: 0, yh: 0, Kx: 0, cx: 0 };
  function medir(w, h) {
    G.W = w; G.H = h;
    G.K = (Y_PERTO - Y_LONGE) * h / (1 - 1 / ZF);
    G.yh = Y_PERTO * h - G.K;
    // o campo é medido pela altura: arena mais larga mostra mais cenário nas laterais, sem esticar o campo
    G.Kx = LARG * 930 / 524 * h; G.cx = w / 2;
  }
  medir(930, 524);
  const zDe = (y) => 1 + (MUNDO_A - y) / MUNDO_A * (ZF - 1);
  const pX = (X, z) => G.cx + X * G.Kx / z;
  const pY = (z, alt = 0) => G.yh + G.K / z - alt * G.Kx / z;
  const zDaTela = (py) => G.K / Math.max(1e-3, py - G.yh);

  // ---------- pintura de peças (cada uma vira um canvas) ----------
  const CACHE = {};
  const pinta = (w, h, fn) => { const P = hdPintor(w, h); fn(P); P.url(); return P.cv; };
  const peca = (k, w, h, fn) => CACHE[k] || (CACHE[k] = pinta(w, h, fn));
  const rampa = (k, hora, d) => hdRampa(HDR[k], hora, d);

  function pecas(hora) {
    const R_ = (k, d) => rampa(k, hora, d), h = hora;
    return {
      bordo: (s) => peca('bordo' + s + h, 84, 96, P => hdBordo(P, 42, 95, 0.95, R_('bordo'), R_('tronco'), s)),
      verde: (s) => peca('verde' + s + h, 84, 96, P => hdBordo(P, 42, 95, 0.95, R_('verde'), R_('tronco'), s)),
      pinho: (s, neve) => peca('pinho' + s + h + !!neve, 56, 84, P => hdPinheiro(P, 28, 83, 78, R_('pinho'), R_('tronco'), s, neve ? R_('neve') : null)),
      moita: (s) => peca('moita' + s + h, 44, 28, P => {
        const r = hdRnd(s);
        P.massa(22, 19, 19, 9, R_('verde'), { seed: s, rug: 0.45, tufo: 2.2 });
        for (let k = 0; k < 5; k++) if (s % 2) hdLirio(P, 8 + k * 7, 14 + r() * 4, 0.7, r, R_('lirio')); else hdFlor(P, 8 + k * 7, 12 + r() * 5, hdTom(['#ff8aa8', '#ffe060', '#ffffff', '#c8a0ff'][k % 4], h));
      }),
      lirios: (s) => peca('lirios' + s + h, 34, 20, P => { const r = hdRnd(s); for (let k = 0; k < 7; k++) hdLirio(P, 4 + r() * 26, 19, 0.85, r, R_('lirio')); }),
      samambaia: (s) => peca('sam' + s + h, 44, 26, P => hdSamambaia(P, 22, 25, 1, R_('verde'), hdRnd(s))),
      lanterna: () => peca('lant' + h, 24, 36, P => hdLanterna(P, 12, 35, 1, R_('pedra'), true, 'dia')),
      estandarte: (cor) => peca('est' + cor + h, 22, 46, P => hdEstandarte(P, 2, 5, 1, hdTom(cor, h))),
      pedra: (s) => peca('ped' + s + h, 30, 18, P => P.massa(15, 12, 13, 6.5, R_('pedra'), { seed: s, rug: 0.25, tufo: 2.5, luz: 0.1 })),
      cogumelos: (s) => peca('cog' + s + h, 18, 12, P => { hdCogumelo(P, 6, 11, 1, hdTom('#e2384e', h)); hdCogumelo(P, 12, 11, 0.8, hdTom('#ffcf3a', h)); }),
      coqueiro: (s) => peca('coq' + s + h, 64, 92, P => hdCoqueiro(P, 30, 91, 80, R_('coqueiro'), R_('madeira'), s)),
      guardaSol: (cor) => peca('gs' + cor + h, 40, 40, P => {
        P.linha(20, 39, 20, 8, '#e8e0d0', 1);
        P.poly([[2, 12], [20, 2], [38, 12]], (x, y) => hdTom(Math.floor((x - 2) / 6) % 2 ? '#ffffff' : cor, h));
        P.ret(2, 12, 36, 1, hdTom('#2a1d2a', h));
      }),
      pedraNeve: (s) => peca('pn' + s + h, 32, 20, P => { P.massa(16, 13, 14, 7, R_('pedra'), { seed: s, rug: 0.25, tufo: 2.5 }); P.massa(15, 8, 11, 3.5, R_('neve'), { seed: s + 3, rug: 0.4, tufo: 2, luz: 0.2 }); }),
      boneco: () => peca('boneco' + h, 24, 34, P => {
        const nv = R_('neve');
        P.massa(12, 26, 9, 7.5, nv, { seed: 2, rug: 0.1, tufo: 3, luz: 0.2 }); P.massa(12, 14, 6.5, 5.5, nv, { seed: 3, rug: 0.1, tufo: 3, luz: 0.2 });
        P.px(10, 13, '#1a1420'); P.px(14, 13, '#1a1420'); P.ret(12, 15, 4, 1, hdTom('#ff8a30', h));
        P.ret(7, 18, 11, 2, hdTom('#e2384e', h)); P.ret(15, 19, 2, 5, hdTom('#c02838', h));
        P.ret(8, 6, 8, 3, '#2a1d2a'); P.ret(6, 8, 12, 1, '#2a1d2a');
      }),
      rochaLava: (s) => peca('rl' + s + h, 36, 22, P => {
        P.massa(18, 14, 16, 8, R_('basalto'), { seed: s, rug: 0.3, tufo: 2.2, luz: 0.05 });
        const la = HDR.lava.map(hdCor); const r = hdRnd(s);
        for (let k = 0; k < 3; k++) { let x = 8 + r() * 20, y = 10 + r() * 6; for (let i = 0; i < 6; i++) { P.px(x, y, la[3 + (i % 3)]); x += (r() - 0.5) * 3; y += r() * 1.2; } }
      }),
      seca: (s) => peca('seca' + s + h, 44, 60, P => {
        const tr = R_('basalto');
        P.linha(22, 59, 23, 12, tr[2], 4); P.linha(22, 59, 23, 12, tr[4], 1);
        P.linha(23, 30, 10, 16, tr[2], 2); P.linha(23, 24, 36, 8, tr[2], 2); P.linha(14, 20, 8, 6, tr[2], 1); P.linha(32, 13, 38, 4, tr[2], 1);
      }),
      obsidiana: (s) => peca('obs' + s + h, 20, 40, P => {
        P.poly([[3, 39], [9, 2], [17, 39]], (x, y) => hdTomDe(['#0e0814', '#1e1228', '#34224a', '#5a4280'].map(hdCor), 0.35 + (x < 9 + (y - 2) * 0.0 ? 0.35 : 0), x, y));
        P.linha(9, 4, 7, 36, [140, 110, 200], 1, 0.6);
      }),
      cristal: (s) => peca('cri' + s, 34, 48, P => hdCristal(P, 17, 47, 40, [HDR.cristalA, HDR.cristalB, HDR.cristalC][s % 3], s)),
      estalagmite: (s) => peca('stg' + s + h, 20, 44, P => P.poly([[1, 43], [9 + (s % 3), 1], [19, 43]], (x, y) => hdTomDe(R_('roxo'), 0.3 + (x < 9 ? 0.3 : 0) + (43 - y) / 120 + (hdHash(x, y, s) - 0.5) * 0.15, x, y))),
      cogBrilho: (s) => peca('cb' + s, 20, 16, P => { [[6, 15, 1], [13, 15, 0.8]].forEach(([x, y, e]) => { P.ret(x - 1, y - 4 * e, 2, 4 * e, '#c8e8ff'); P.elipse(x, y - 4.5 * e, 4 * e, 2.2 * e, '#5ad8ff'); P.elipse(x - 1, y - 5.4 * e, 1.6 * e, 0.8 * e, '#d8f8ff'); }); P.brilho(10, 10, 12, [90, 210, 255], 0.5); }),
      pilar: (cor) => peca('pil' + cor + h, 22, 90, P => {
        const pd = R_('pedra');
        P.ret(5, 10, 12, 76, (x, y) => hdTomDe(pd, 0.7 - (x - 5) / 12 * 0.5 + ((y % 14) === 0 ? -0.2 : 0), x, y));
        P.ret(2, 84, 18, 6, pd[2]); P.ret(2, 4, 18, 7, hdTom(cor, h)); P.ret(2, 4, 18, 1, hdMix(hdTom(cor, h), '#fff', 0.4));
        P.ret(7, 0, 8, 5, '#2a1d2a'); P.ret(8, 1, 6, 3, '#ffd84a');
        for (let y = 22; y < 80; y += 16) P.ret(5, y, 12, 2, hdTom(cor, h));
      }),
      bandeira: (cor) => peca('band' + cor + h, 24, 52, P => {
        P.ret(2, 0, 2, 52, '#d8d0e8'); P.circ(3, 0, 1.6, '#ffd84a');
        P.poly([[4, 3], [22, 7], [4, 17]], (x, y) => hdTomDe([hdMix(cor, '#000', 0.4), hdCor(cor), hdMix(cor, '#fff', 0.3)], 0.7 - (x - 4) / 30, x, y));
      }),
    };
  }

  // ---------- os lugares ----------
  const corDia = (hora) => (hora === 'noite' ? [120, 140, 255] : hora === 'tarde' ? [255, 170, 110] : [255, 244, 210]);
  const campoQ = (X, z) => Math.pow(X / 5.8, 2) + Math.pow((z - 1.2) / 0.245, 2);
  const nevoa = (c, hora, z, forca = 0.45) => { const t = Math.max(0, (z - 1.32) / (Z_FIM - 1.32)) * forca; return t ? hdMix(c, hdTom(HD_LUZ[hora].nevoa, hora), t) : c; };
  function pedrinhas(q, X, z, ramp, x, y) {
    if (Math.abs(q - 1.02) < 0.04 && hdHash(Math.floor(X * 3.2), Math.floor(z * 36), 3) > 0.45) return hdTomDe(ramp, 0.55 + hdHash(x, y, 4) * 0.3, x, y);
    return null;
  }

  const LUGARES = {
    clareira: {
      part: { dia: 'polen', tarde: 'folhas', noite: 'vagalumes' }, npcs: [16, 19, 10, 43, 69, 25, 1, 133],
      lados: [['bordo', 101], ['bordo', 111], ['verde', 121], ['pinho', 131], ['moita', 141], ['lanterna', 0]], ladosPerto: [['moita', 151], ['lirios', 161], ['samambaia', 171]],
      chao(X, z, x, y, hora) {
        const gr = rampa('grama', hora), te = rampa('terra', hora), q = campoQ(X, z);
        const pd = pedrinhas(q, X, z, rampa('pedra', hora), x, y); if (pd) return pd;
        let l = 0.44 + (hdFbm(X * 0.7, z * 12, 11, 3) - 0.5) * 0.62 + (q < 1 ? 0.1 * (1 - q) : 0);
        const b = hdHash(x, y, 7); if (b > 0.95) l += 0.14; else if (b < 0.04) l -= 0.14;
        let c = hdTomDe(gr, l, x, y);
        // trilha até o santuário e terra batida no meio da arena
        const tr = Math.abs(X - Math.sin(z * 13) * 0.6);
        if (z > 1.43 && tr < 0.55) c = hdTomDe(te, 0.62 - tr * 0.4 + (hdHash(Math.floor(X * 6), Math.floor(z * 60), 2) - 0.5) * 0.3, x, y);
        else if (q < 0.92 && hdFbm(X * 1.7, z * 30, 21, 3) > 0.64) c = hdMix(c, hdTomDe(te, 0.62, x, y), 0.45);
        else if (q > 1.1 && hdHash(x, y, 9) > 0.985) c = hdTom(['#ff8aa8', '#ffe060', '#ffffff', '#c8a0ff'][(hdHash(x, y, 10) * 4) | 0], hora);
        // lagoa no fundo à esquerda
        const lg = Math.pow((X + 8.6) / 2.2, 2) + Math.pow((z - 1.5) / 0.05, 2);
        if (lg < 1) c = hdTomDe(rampa('agua', hora), 0.5 + (1 - lg) * 0.2 + (hdHash(x, y, 5) > 0.9 ? 0.25 : 0), x, y);
        else if (lg < 1.25) c = hdTomDe(rampa('pedra', hora), 0.5, x, y);
        return nevoa(c, hora, z);
      },
      objetos(P, r) {
        // muralha de floresta no fundo (com uma clareira no meio para ver o santuário)
        P.esp([['bordo', 10], ['bordo', 20], ['verde', 30], ['pinho', 40]], -11, 11, 1.575, 1.6, 20, 2.4, 3.2, { vao: 3.6 });
        P.esp([['bordo', 50], ['verde', 60], ['pinho', 70]], -11, 11, 1.5, 1.55, 10, 2.6, 3.4, { vao: 4.4 });
        P.esp([['moita', 1], ['moita', 2]], -9, 9, 1.43, 1.47, 18, 1.2, 1.8, { vao: 0.9 });
        P.p('estandarte', '#e2384e', -1.3, 1.45, 0.8); P.p('estandarte', '#3d8bfd', 1.3, 1.45, 0.8);
        // laterais do campo
        P.p('bordo', 81, -9.6, 1.36, 4.4); P.p('bordo', 82, 9.8, 1.3, 4.6); P.p('pinho', 83, -9.2, 1.12, 2.6); P.p('verde', 84, 9.6, 1.08, 3.8);
        P.p('lanterna', 0, -6.6, 1.06, 0.8, { luz: [0.5, 0.8] }); P.p('lanterna', 0, 6.7, 1.06, 0.8, { luz: [0.5, 0.8] });
        P.p('lanterna', 0, -7.3, 1.38, 0.75, { luz: [0.5, 0.8] }); P.p('lanterna', 0, 7.4, 1.38, 0.75, { luz: [0.5, 0.8] });
        P.esp([['lirios', 1], ['samambaia', 1], ['moita', 5], ['cogumelos', 0], ['pedra', 3]], -8.4, -6.1, 1.0, 1.42, 7, 1.1, 1.7);
        P.esp([['lirios', 9], ['samambaia', 9], ['moita', 15], ['cogumelos', 0], ['pedra', 7]], 6.1, 8.4, 1.0, 1.42, 7, 1.1, 1.7);
        // frente (por cima de tudo, desfocada)
        P.p('moita', 31, -6.2, 0.97, 3.4); P.p('samambaia', 32, -4.6, 0.972, 2.6); P.p('lirios', 33, -5.2, 0.969, 2.2);
        P.p('moita', 34, 6.3, 0.97, 3.5); P.p('samambaia', 35, 4.8, 0.972, 2.4); P.p('lirios', 36, 5.6, 0.968, 2.2);
      },
      fundo(P, hora, w, gy) {
        const R_ = (k, d) => rampa(k, hora, d);
        P.grad(0, 0, w, gy + 10, (HDR.ceu[hora] || HDR.ceu.dia).slice(-6));
        const sx = w * 0.62, sy = gy * 0.26;
        ceuAstro(P, hora, sx, sy, w);
        nuvensFinas(P, hora, w, gy);
        hdMontanhas(P, gy - 2, gy * 0.22, gy * 0.42, 70, R_('monte', 0.4), 5, R_('neve', 0.3));
        P.nevoa(gy * 0.55, gy + 4, hdTom(HD_LUZ[hora].nevoa, hora), 0.55);
        const topo = (x) => gy * 0.4 + (hdFbm(x / 10, 2, 9, 2) - 0.5) * 6 + Math.max(0, w * 0.42 - x) * 0.9 + Math.max(0, x - w * 0.66) * 0.9;
        P.rocha(w * 0.32, w * 0.74, topo, () => gy + 4, R_('pedra', 0.15), 4, { grama: R_('grama', 0.1), bloco: 7, blocoY: 4 });
        const ax = Math.round(w * 0.575), ay = Math.round(topo(ax + 2)) + 1;
        hdCachoeira(P, ax, ay, gy + 3, 5, R_('agua', 0.1), 3);
        hdSantuario(P, w * 0.49, Math.round(topo(w * 0.49)) + 2, 0.24, hora);
        hdBordo(P, w * 0.69, topo(w * 0.69) + 3, 0.32, R_('bordo', 0.1), R_('tronco'), 5);
        hdFloresta(P, gy + 2, -4, ax - 4, [R_('bordo', 0.2), R_('verde', 0.25), { pinho: true, cores: R_('pinho', 0.2), tronco: R_('tronco') }], 0.5, 4.5, 5.5, 31);
        hdFloresta(P, gy + 2, ax + 9, w + 4, [R_('bordo', 0.2), R_('verde', 0.25)], 0.5, 4.5, 5.5, 32);
        return { agua: [ax, ay, 5, gy + 3 - ay] };
      },
    },
    praia: {
      part: { dia: 'brilhos', tarde: 'brilhos', noite: 'vagalumes' }, npcs: [7, 54, 98, 120, 129, 79],
      lados: [['coqueiro', 101], ['coqueiro', 111], ['pedra', 121], ['guardaSol', '#ffcf3a'], ['moita', 131]], ladosPerto: [['pedra', 141], ['moita', 151]],
      chao(X, z, x, y, hora) {
        const ar = rampa('areia', hora), q = campoQ(X, z);
        const pd = pedrinhas(q, X, z, rampa('pedra', hora), x, y); if (pd) return pd;
        const praia = 1.5 + Math.sin(X * 0.7) * 0.012;
        if (z > praia + 0.02) {   // mar raso chegando
          const ag = rampa('agua', hora);
          return nevoa(hdTomDe(ag, 0.55 - (z - praia) * 2.5 + (hdRuido(X * 2, z * 60, 3) - 0.5) * 0.3, x, y), hora, z, 0.3);
        }
        let l = 0.5 + (hdFbm(X * 0.8, z * 14, 12, 3) - 0.5) * 0.4 + Math.sin(z * 260 + X * 0.6) * 0.04 + (q < 1 ? 0.06 : 0);
        if (z > praia - 0.015) l -= 0.18;   // areia molhada
        if (hdHash(x, y, 8) > 0.97) l += 0.2;
        let c = hdTomDe(ar, l, x, y);
        if (q > 1.1 && hdHash(x, y, 9) > 0.993) c = hdTom(['#ff9aa8', '#ffe0c0', '#ffffff'][(hdHash(x, y, 2) * 3) | 0], hora);
        return nevoa(c, hora, z, 0.3);
      },
      objetos(P, r) {
        P.esp([['coqueiro', 1]], -11, -3.6, 1.42, 1.49, 6, 3.2, 4.2);
        P.esp([['coqueiro', 11]], 3.6, 11, 1.42, 1.49, 6, 3.2, 4.2);
        P.p('coqueiro', 21, -9.6, 1.25, 4.6); P.p('coqueiro', 22, 9.8, 1.18, 4.8); P.p('coqueiro', 23, -8.8, 1.02, 4);
        P.p('guardaSol', '#e2384e', -7, 1.36, 1.9); P.p('guardaSol', '#3d8bfd', 7.2, 1.3, 1.9); P.p('guardaSol', '#ffcf3a', 7, 1.06, 1.8);
        P.esp([['pedra', 2], ['moita', 3]], -8.4, -6.2, 1.0, 1.4, 5, 0.9, 1.4);
        P.esp([['pedra', 6], ['moita', 4]], 6.2, 8.4, 1.0, 1.4, 5, 0.9, 1.4);
        P.esp([['pedra', 81], ['moita', 82]], -9.5, 9.5, 1.43, 1.48, 8, 0.8, 1.3, { vao: 2 });
        P.p('coqueiro', 31, -6.4, 0.97, 5); P.p('pedra', 32, 6, 0.968, 2.8); P.p('moita', 33, 5, 0.972, 2.4);
      },
      fundo(P, hora, w, gy) {
        const R_ = (k, d) => rampa(k, hora, d);
        P.grad(0, 0, w, gy + 10, (HDR.ceu[hora] || HDR.ceu.dia).slice(-6));
        const sx = w * 0.3, sy = gy * 0.38;
        ceuAstro(P, hora, sx, sy, w);
        nuvensFinas(P, hora, w, gy);
        const mar = Math.round(gy * 0.62), ag = R_('agua', 0.1);
        for (let y = mar; y < gy + 10; y++) for (let x = 0; x < w; x++) {
          let l = 0.4 + (y - mar) / (gy - mar + 10) * 0.25 + (hdRuido(x / 8, y * 1.6, 2) - 0.5) * 0.25;
          if (hora !== 'noite' && Math.abs(x - sx) < 10 + (y - mar) * 0.8 && hdHash(x, y, 3) > 0.55) l += 0.35;
          P.px(x, y, hdTomDe(ag, l, x, y));
        }
        hdMontanhas(P, mar + 1, 3, 5, 30, R_('verde', 0.6), 4, null, 0, w * 0.22);
        // ilhota com o farol
        const fx = w * 0.56;
        P.massa(fx, mar + 3, 18, 6, R_('pedra', 0.1), { seed: 4, rug: 0.35, tufo: 2, corte: 0.3 });
        for (let y = mar - 24; y < mar - 1; y++) { const t = (y - mar + 24) / 23, ww = 2 + t * 2, f = Math.floor((y - mar + 24) / 4) % 2 === 0; for (let xx = -ww; xx <= ww; xx++) P.px(fx + xx, y, hdTom(f ? (xx < 0 ? '#ffffff' : '#d0d0e0') : (xx < 0 ? '#e8384a' : '#a82432'), hora)); }
        P.ret(fx - 3, mar - 28, 6, 4, [255, 236, 150]); P.poly([[fx - 4, mar - 28], [fx + 4, mar - 28], [fx, mar - 32]], hdTom('#a82432', hora));
        P.brilho(fx, mar - 26, 16, [255, 230, 150], hora === 'noite' ? 0.9 : 0.35);
        // barquinho
        P.poly([[w * 0.42, mar + 4], [w * 0.42 + 12, mar + 4], [w * 0.42 + 9, mar + 6], [w * 0.42 + 3, mar + 6]], hdTom('#7a4a2a', hora));
        P.poly([[w * 0.42 + 6, mar + 3], [w * 0.42 + 6, mar - 8], [w * 0.42 + 12, mar + 2]], hdTom('#fff4e0', hora));
        return { farol: [fx, mar - 26] };
      },
    },
    neve: {
      part: { dia: 'neve', tarde: 'neve', noite: 'neve' }, npcs: [86, 220, 131, 87, 124],
      lados: [['pinho', 101], ['pinho', 111], ['pedraNeve', 121], ['boneco', 0]], ladosPerto: [['pedraNeve', 131]],
      chao(X, z, x, y, hora) {
        const nv = rampa('neve', hora), q = campoQ(X, z);
        const pd = pedrinhas(q, X, z, rampa('pedra', hora), x, y); if (pd) return pd;
        let l = 0.6 + (hdFbm(X * 0.6, z * 10, 13, 3) - 0.5) * 0.45 - (q < 1 ? 0.04 : 0);
        if (hdHash(x, y, 8) > 0.97) l += 0.25;
        let c = hdTomDe(nv, l, x, y);
        // pegadas e trilha de trenó
        if (z > 1.43 && Math.abs(X - Math.sin(z * 9) * 0.8) < 0.35) c = hdTomDe(nv, 0.4, x, y);
        const lg = Math.pow((X - 8.2) / 2.4, 2) + Math.pow((z - 1.5) / 0.05, 2);   // lago congelado
        if (lg < 1) c = hdTomDe(rampa('gelo', hora), 0.6 + (hdHash(Math.floor(X * 5), Math.floor(z * 80), 3) > 0.85 ? 0.3 : 0), x, y);
        return nevoa(c, hora, z, 0.35);
      },
      objetos(P, r) {
        P.esp([['pinho', 1]], -11, 11, 1.56, 1.6, 22, 2, 2.8, { vao: 3.4, extra: { neve: 1 } });
        P.esp([['pinho', 31]], -11, 11, 1.49, 1.54, 10, 2.2, 3, { vao: 4.4, extra: { neve: 1 } });
        P.esp([['pedraNeve', 1]], -9, 9, 1.43, 1.47, 9, 1, 1.6, { vao: 1.2 });
        P.p('pinho', 61, -9.6, 1.3, 3.4, { neve: 1 }); P.p('pinho', 62, 9.8, 1.24, 3.6, { neve: 1 }); P.p('pinho', 63, -9, 1.06, 2.8, { neve: 1 });
        P.p('boneco', 0, -6.9, 1.2, 1.3); P.p('boneco', 0, 7.2, 1.36, 1.1);
        P.p('lanterna', 0, -6.6, 1.04, 0.8, { luz: [0.5, 0.8] }); P.p('lanterna', 0, 6.7, 1.08, 0.8, { luz: [0.5, 0.8] });
        P.esp([['pedraNeve', 41]], -8.4, -6.2, 1.0, 1.4, 3, 1, 1.5); P.esp([['pedraNeve', 51]], 6.2, 8.4, 1.0, 1.4, 3, 1, 1.5);
        P.p('pinho', 71, -6.4, 0.972, 4.2, { neve: 1 }); P.p('pedraNeve', 72, 6.2, 0.968, 3);
      },
      fundo(P, hora, w, gy) {
        const R_ = (k, d) => rampa(k, hora, d);
        P.grad(0, 0, w, gy + 10, (HDR.ceu[hora] || HDR.ceu.dia).slice(-6));
        ceuAstro(P, hora, w * 0.2, gy * 0.3, w);
        nuvensFinas(P, hora, w, gy);
        hdMontanhas(P, gy, gy * 0.35, gy * 0.6, 60, R_('monte', 0.25), 7, R_('neve', 0.1));
        P.nevoa(gy * 0.6, gy + 4, hdTom(HD_LUZ[hora].nevoa, hora), 0.5);
        // penhasco com a cachoeira congelada e a cabana
        const topo = (x) => gy * 0.5 + (hdFbm(x / 10, 2, 7, 2) - 0.5) * 5 + Math.max(0, w * 0.4 - x) * 0.9 + Math.max(0, x - w * 0.64) * 0.9;
        P.rocha(w * 0.34, w * 0.72, topo, () => gy + 4, R_('pedra', 0.15), 6, { grama: R_('neve'), bloco: 7, blocoY: 4 });
        const ax = Math.round(w * 0.56), ay = Math.round(topo(ax + 2)) + 1;
        hdCachoeira(P, ax, ay, gy + 3, 5, R_('gelo'), 6);
        const cx = w * 0.47, b = Math.round(topo(cx)) + 1, ma = R_('madeira'), nv = R_('neve');
        P.ret(cx - 7, b - 6, 14, 6, (x, y) => hdTomDe(ma, 0.5 + ((y % 2) ? -0.15 : 0), x, y));
        P.ret(cx - 4, b - 4, 3, 3, [255, 214, 130]); P.ret(cx + 2, b - 4, 3, 4, ma[0]);
        P.poly([[cx - 9, b - 6], [cx + 9, b - 6], [cx, b - 13]], (x) => hdTomDe(nv, 0.85 - (x > cx ? 0.25 : 0), x, 0));
        P.ret(cx + 3, b - 14, 2, 5, R_('pedra')[3]);
        P.brilho(cx - 3, b - 3, 8, [255, 200, 120], hora === 'noite' ? 0.8 : 0.3);
        const r = hdRnd(5);
        for (let x = -4; x < w + 4; x += 5 + r() * 4) if (Math.abs(x - ax - 2) > 6) hdPinheiro(P, x, gy + 4, 9 + r() * 6, R_('pinho', 0.2), R_('tronco'), Math.floor(x), R_('neve', 0.1));
        return { agua: [ax, ay, 5, gy + 3 - ay, 'gelo'], fumaca: [cx + 4, b - 14] };
      },
    },
    vulcao: {
      part: { dia: 'brasas', tarde: 'brasas', noite: 'brasas' }, npcs: [4, 58, 77, 126, 74],
      lados: [['seca', 101], ['obsidiana', 111], ['rochaLava', 121], ['seca', 131]], ladosPerto: [['rochaLava', 141], ['obsidiana', 151]],
      chao(X, z, x, y, hora) {
        const ba = rampa('basalto', hora === 'noite' ? 'tarde' : hora), q = campoQ(X, z), la = HDR.lava.map(hdCor);
        const pd = pedrinhas(q, X, z, rampa('pedra', 'tarde'), x, y); if (pd) return pd;
        let l = 0.45 + (hdFbm(X * 0.8, z * 12, 14, 3) - 0.5) * 0.6 + (q < 1 ? 0.06 : 0);
        let c = hdTomDe(ba, l, x, y);
        // rachaduras de lava (finas e brilhantes)
        const n = hdFbm(X * 1.1, z * 15, 41, 3), zona = hdFbm(X * 0.35, z * 5, 43, 2) > 0.52 || q > 1.05;
        if (zona && Math.abs(n - 0.5) < 0.01) c = la[3 + ((hdHash(x, y, 1) * 3) | 0)];
        else if (zona && Math.abs(n - 0.5) < 0.026) c = hdMix(c, la[2], 0.45);
        // rio de lava no fundo
        if (z > 1.49 && z < 1.545) c = hdTomDe(la, 0.5 + (hdRuido(X * 3, z * 80, 4) - 0.5) * 0.5, x, y);
        else if (z > 1.48 && z < 1.555) c = hdTomDe(ba, 0.15, x, y);
        return c;
      },
      objetos(P, r) {
        P.esp([['seca', 1], ['obsidiana', 2], ['seca', 3]], -11, 11, 1.56, 1.6, 14, 1.8, 2.6, { vao: 3.6 });
        P.esp([['rochaLava', 1], ['obsidiana', 5]], -10, 10, 1.43, 1.48, 12, 1.1, 1.8, { vao: 1.4, extra: { luzLava: 1 } });
        P.p('seca', 61, -9.4, 1.3, 3.2); P.p('seca', 62, 9.6, 1.22, 3.4); P.p('obsidiana', 63, -8.8, 1.08, 1.4); P.p('obsidiana', 64, 8.6, 1.4, 1.5);
        P.esp([['rochaLava', 11], ['obsidiana', 12]], -8.4, -6.2, 1.0, 1.4, 5, 1, 1.6, { extra: { luzLava: 1 } });
        P.esp([['rochaLava', 21], ['obsidiana', 22]], 6.2, 8.4, 1.0, 1.4, 5, 1, 1.6, { extra: { luzLava: 1 } });
        P.p('rochaLava', 71, -6.2, 0.97, 3.8, { luzLava: 1 }); P.p('obsidiana', 72, 6.3, 0.968, 2.2);
      },
      fundo(P, hora, w, gy) {
        const la = HDR.lava.map(hdCor);
        P.grad(0, 0, w, gy + 10, ['#1a0812', '#2e0c18', '#4a1220', '#701c24', '#a02e28', '#d0502e'].map(hdCor));
        P.brilho(w * 0.5, gy * 0.2, w * 0.4, [255, 90, 40], 0.5);
        const ba = ['#140c10', '#22161a', '#32201e', '#462c26', '#5a3a30'].map(hdCor);
        const vx = w * 0.5, top = gy * 0.12;
        P.poly([[vx - w * 0.32, gy + 4], [vx - 9, top], [vx + 9, top], [vx + w * 0.3, gy + 4]], (x, y) => hdTomDe(ba, 0.35 + (x < vx ? 0.18 : -0.05) + (hdRuido(x / 4, y / 6, 2) - 0.5) * 0.35, x, y));
        for (let k = 0; k < 4; k++) { let x = vx - 4 + k * 3, y = top + 1; for (let i = 0; i < gy; i++) { P.px(x, y, la[3 + (i % 3)]); P.px(x + 1, y, la[4]); x += Math.sin(i / 5 + k) * 0.6 + (k - 1.5) * 0.25; y += 1; if (y > gy) break; } }
        P.brilho(vx, top, 30, [255, 140, 40], 0.9);
        for (let k = 0; k < 7; k++) P.massa(vx - 8 + k * 5, top - 4 - k * 3, 8 + k * 2, 4 + k, ['#1e1216', '#2e1e20', '#3e2a2a'].map(hdCor), { seed: k + 5, rug: 0.4, tufo: 3, contorno: false, a: 0.85 });
        hdMontanhas(P, gy + 4, gy * 0.18, gy * 0.22, 30, ba, 7, null, 0, w * 0.24); hdMontanhas(P, gy + 4, gy * 0.18, gy * 0.22, 30, ba, 8, null, w * 0.76, w);
        return { lava: [vx - 2, top + 1, 6, gy - top] };
      },
    },
    caverna: {
      part: { dia: 'cristais', tarde: 'cristais', noite: 'cristais' }, npcs: [41, 74, 95, 46, 35], interno: true,
      lados: [['cristal', 101], ['estalagmite', 111], ['estalagmite', 121], ['cogBrilho', 131]], ladosPerto: [['cristal', 141]],
      chao(X, z, x, y, hora) {
        const ro = rampa('roxo', 'dia'), q = campoQ(X, z);
        const pd = pedrinhas(q, X, z, ro, x, y); if (pd) return hdMix(pd, '#9ae8ff', 0.25);
        let l = 0.42 + (hdFbm(X * 0.9, z * 12, 15, 3) - 0.5) * 0.6 + (q < 1 ? 0.07 : 0);
        let c = hdTomDe(ro, l, x, y);
        // poças luminosas
        const pc = hdFbm(X * 0.4, z * 6, 51, 2);
        if (pc > 0.66 && q > 0.95) c = hdTomDe(HDR.cristalA.map(hdCor), 0.4 + (pc - 0.66) * 3, x, y);
        return c;
      },
      objetos(P, r) {
        P.esp([['estalagmite', 1], ['estalagmite', 2]], -11, 11, 1.55, 1.6, 18, 1.2, 2, { vao: 3.4 });
        const cores = [[120, 210, 255], [220, 140, 255], [255, 140, 210]];
        for (let k = 0; k < 10; k++) { const X = (k % 2 ? 1 : -1) * (2.6 + r() * 7), z = 1.44 + r() * 0.1; P.p('cristal', k, X, z, 1.1 + r() * 0.8, { luzCor: cores[k % 3] }); }
        P.p('cristal', 21, -9.4, 1.3, 2, { luzCor: cores[0] }); P.p('cristal', 22, 9.6, 1.22, 2.1, { luzCor: cores[2] }); P.p('estalagmite', 23, -8.8, 1.06, 1.6); P.p('estalagmite', 24, 8.8, 1.38, 1.6);
        P.esp([['cogBrilho', 1], ['cristal', 31]], -8.4, -6.2, 1.0, 1.4, 4, 0.8, 1.2, { extra: { luzCor: [90, 210, 255] } });
        P.esp([['cogBrilho', 2], ['cristal', 41]], 6.2, 8.4, 1.0, 1.4, 4, 0.8, 1.2, { extra: { luzCor: [220, 140, 255] } });
        P.p('cristal', 61, -6.2, 0.97, 2.4, { luzCor: cores[1] }); P.p('cristal', 62, 6.3, 0.968, 2.6, { luzCor: cores[0] });
      },
      fundo(P, hora, w, gy) {
        const ro = rampa('roxo', 'dia');
        P.grad(0, 0, w, gy + 10, ['#06040e', '#0e0a1e', '#18122e', '#221a40'].map(hdCor));
        P.rocha(-2, w + 2, (x) => gy * 0.2 + (hdFbm(x / 16, 3, 3, 3) - 0.5) * gy * 0.4, () => gy + 4, ro, 9, { bloco: 9, blocoY: 6, luz: -0.1 });
        for (let x = 0; x < w; x += 4 + hdHash(x, 1, 2) * 4) { const h = 6 + hdHash(x, 2, 2) * gy * 0.4; P.poly([[x - 3, 0], [x + 3, 0], [x, h]], (xx, yy) => hdTomDe(ro, 0.25 + (xx < x ? 0.15 : 0) - yy / 200, xx, yy)); }
        const ax = Math.round(w * 0.5);
        hdCachoeira(P, ax, Math.round(gy * 0.25), gy + 3, 5, HDR.cristalA.map(hdCor), 4);
        P.brilho(ax + 2, gy, 30, [120, 220, 255], 0.6, 0.6);
        for (let k = 0; k < 16; k++) { const x = 6 + k * (w / 16) + hdHash(k, 3, 1) * 8; if (Math.abs(x - ax - 2) < 10) continue; hdCristal(P, x, gy + 4, 7 + hdHash(k, 4, 1) * 9, [HDR.cristalA, HDR.cristalB, HDR.cristalC][k % 3], k + 3); }
        return { agua: [ax, Math.round(gy * 0.25), 5, gy + 3 - Math.round(gy * 0.25), 'cristal'] };
      },
    },
    ginasio: {
      part: { dia: 'confete', tarde: 'confete', noite: 'confete' }, npcs: [], interno: true,
      lados: [['pilar', '#e2384e'], ['bandeira', '#ffcf3a'], ['pilar', '#3d8bfd'], ['bandeira', '#4cc46a']],
      chao(X, z, x, y, hora) {
        const ma = HDR.madeira.map(hdCor), q = campoQ(X, z);
        const tab = Math.floor(z * 90), off = (tab % 3) * 0.7;
        const junta = Math.abs(((X + off) % 2.2 + 2.2) % 2.2) < 0.06 || Math.abs((z * 90) % 1) < 0.08;
        let l = 0.52 + (hdHash(Math.floor((X + off) / 2.2), tab, 3) - 0.5) * 0.18 + (hdRuido(X * 4, z * 4, 4) - 0.5) * 0.12 + (q < 1 ? 0.06 : -0.06);
        let c = junta ? ma[1] : hdTomDe(ma, l, x, y);
        // linhas da quadra
        if (Math.abs(q - 1) < 0.03 || (Math.abs(z - 1.2) < 0.004 && q < 1) || Math.abs(campoQ(X * 5.8 / 1.2, 1.2 + (z - 1.2) * 0.245 / 0.06) - 1) < 0.12) c = hdCor('#fff4e0');
        if (q > 1.08 && q < 1.5) c = hdMix(c, '#2a4a9a', 0.55);
        if (z > 1.52) c = hdTomDe(['#1a1230', '#241a40', '#2e2250'].map(hdCor), 0.5, x, y);
        return c;
      },
      objetos(P, r) {
        [-1, 1].forEach((s, i) => {
          const cor = i ? '#3d8bfd' : '#e2384e';
          [[7.2, 1.48], [8.2, 1.3], [7.4, 1.08]].forEach(([X, z]) => P.p('pilar', cor, s * X, z, 1.3, { luz: [0.5, 0.97], luzCor: [255, 230, 160] }));
          P.p('bandeira', cor, s * 6.4, 1.2, 1.1); P.p('bandeira', cor, s * 6.6, 1.42, 1);
        });
        for (let k = -4; k <= 4; k++) if (k) P.p('bandeira', ['#ffcf3a', '#4cc46a', '#e2384e', '#3d8bfd'][(k + 4) % 4], k * 1.9, 1.57, 0.9);
      },
      fundo(P, hora, w, gy) {
        P.grad(0, 0, w, gy + 10, ['#0c0820', '#140e2e', '#1e163e', '#281e4e'].map(hdCor));
        const top = (x) => gy * 0.08 + Math.pow((x - w / 2) / (w / 2), 2) * gy * 0.12;
        for (let x = 0; x < w; x++) for (let y = Math.floor(top(x)); y < gy + 4; y++) P.px(x, y, hdTomDe(['#2a1638', '#3a2048', '#4a2a58'].map(hdCor), 0.45 + (hdRuido(x / 5, y / 3, 2) - 0.5) * 0.3, x, y));
        hdTorcida(P, Math.floor(gy * 0.1), gy - 6, top, hdRnd(3));
        P.ret(0, gy - 6, w, 10, '#2a1d4a'); P.ret(0, gy - 6, w, 1, '#8a7ac0');
        const cx = w / 2;
        P.ret(cx - 26, 2, 52, 18, '#1a1228'); P.ret(cx - 25, 3, 50, 16, '#0a0814');
        for (let k = 0; k < 8; k++) P.ret(cx - 22 + k * 6, 6, 4, 3, k % 3 ? '#ffcf3a' : '#ff5a6a');
        P.ret(cx - 10, 12, 20, 5, '#3d8bfd');
        [0.12, 0.88].forEach(f => { P.circ(w * f, 4, 3, '#fff8d0'); P.brilho(w * f, 4, 40, [255, 240, 200], 0.7); });
        return { placar: [cx, 10] };
      },
    },
  };

  // ---------- céu: sol/lua e nuvens finas ----------
  function ceuAstro(P, hora, sx, sy, w) {
    if (hora === 'noite') {
      const r = hdRnd(4);
      for (let k = 0; k < w * 0.4; k++) P.px(r() * w, r() * sy * 2.2, ['#ffffff', '#c8c0ff', '#fff6c0'][k % 3], 0.4 + r() * 0.6);
      P.brilho(sx, sy, 34, [170, 180, 255], 0.5); P.circ(sx, sy, 6, '#f4f0ff'); P.circ(sx + 2, sy - 2, 5, [226, 224, 250]);
    } else {
      P.brilho(sx, sy, w * 0.35, hora === 'tarde' ? [255, 150, 100] : [255, 244, 200], hora === 'tarde' ? 0.7 : 0.4);
      P.brilho(sx, sy, 24, [255, 250, 230], 0.8);
      P.circ(sx, sy, 7, hora === 'tarde' ? '#ffe2a0' : '#fffbe8'); P.circ(sx, sy, 5, '#ffffff');
    }
  }
  function nuvensFinas(P, hora, w, gy) {
    const r = hdRnd(9);
    const c = (hora === 'noite' ? ['#1a1e48', '#262c62', '#343c7a'] : hora === 'tarde' ? ['#7a2a6a', '#b84a7a', '#f08a7a', '#ffc49a'] : ['#a8c8ec', '#cfe2f6', '#f0f8ff', '#ffffff']).map(hdCor);
    for (let k = 0; k < 6; k++) P.massa(r() * w, gy * (0.1 + r() * 0.35), 16 + r() * 26, 1.6 + r() * 1.6, c, { seed: 70 + k, rug: 0.4, tufo: 3, contorno: false, a: 0.6 });
  }

  // ---------- peças em pé de um lugar ----------
  const VENTO = { bordo: 0.03, verde: 0.03, pinho: 0.025, coqueiro: 0.05, moita: 0.03, lirios: 0.04, samambaia: 0.04, bandeira: 0.04 };
  function montarItens(L, pc, r) {
    const itens = [];
    const p = (tipo, arg, X, z, w, o = {}) => {
      const img = tipo === 'pinho' ? pc.pinho(arg, o.neve) : pc[tipo](arg);
      itens.push(Object.assign({ img, X, z, w, fase: r() * 6.28, vento: VENTO[tipo] || 0 }, o));
    };
    // espalha várias peças numa faixa (sem tampar a trilha do meio lá no fundo)
    const esp = (lista, X0, X1, z0, z1, n, w0, w1, o = {}) => {
      for (let k = 0; k < n; k++) {
        const X = X0 + r() * (X1 - X0), z = z0 + r() * (z1 - z0);
        if (o.vao && Math.abs(X) < o.vao) continue;
        const [tipo, arg] = lista[Math.floor(r() * lista.length)];
        p(tipo, typeof arg === 'number' ? arg + k : arg, X, z, w0 + r() * (w1 - w0), o.extra || {});
      }
    };
    L.objetos({ p, esp }, r);
    // laterais largas: mais cenário dos dois lados do campo (aparece quando a arena é larga)
    if (L.lados) [[-17, -9.4], [9.4, 17]].forEach(([a, b]) => {
      esp(L.lados, a, b, 1.42, 1.6, 9, 2.4, 3.8);
      esp(L.lados, a, b, 1.0, 1.42, 7, 2, 3.2);
      if (L.ladosPerto) esp(L.ladosPerto, a + (a < 0 ? 3 : 0), b - (b > 0 ? 3 : 0), 0.975, 1.08, 3, 1.4, 2.4);
    });
    return itens.sort((a, b) => b.z - a.z);
  }

  // ---------- montar o palco ----------
  let vivo = null;
  function parar() { if (vivo) { vivo.parar(); vivo = null; } }

  // Desenha o chão (pixel a pixel, em perspectiva) e as sombras das peças
  function pintarChao(L, hora, cw, ch, itens) {
    const P = hdPintor(cw, ch);
    const yTop = Math.max(0, Math.floor(pY(Z_FIM) * R));
    for (let y = yTop; y < ch; y++) {
      const z = zDaTela((y + 0.5) / R);
      for (let x = 0; x < cw; x++) {
        const X = ((x + 0.5) / R - G.cx) * z / G.Kx;
        P.px(x, y, L.chao(X, z, x, y, hora));
      }
    }
    // a borda do platô some na névoa
    const nev = hdTom(HD_LUZ[hora].nevoa, hora);
    for (let y = yTop; y < yTop + 8; y++) for (let x = 0; x < cw; x++) { const a = (1 - (y - yTop) / 8) * 0.75 + (hdBayer(x, y) - 0.5) * 0.15; if (a > 0) P.px(x, y, L.interno ? [10, 6, 20] : nev, Math.min(1, a)); }
    // sombra de cada peça no chão
    itens.forEach(it => {
      if (it.semSombra) return;
      const s = G.Kx / it.z * R, bx = pX(it.X, it.z) * R, by = pY(it.z) * R;
      P.elipse(bx, by, it.w * s * 0.36, Math.max(1, it.w * s * 0.1), [16, 10, 36], 0.32);
    });
    P.url();
    return P.cv;
  }

  function iniciar(chave, temaId) {
    parar();
    const tab = document.getElementById('tabuleiro');
    const W = tab.clientWidth || 930, H = tab.clientHeight || 524;
    medir(W, H);
    const L = LUGARES[temaId] || LUGARES.clareira, hora = L.interno ? 'noite' : chave;
    const cw = Math.round(W * R), ch = Math.round(H * R);
    const pc = pecas(L.interno ? 'dia' : hora);
    // as peças em pé
    const r = hdRnd(17);
    const itens = montarItens(L, pc, r);
    const atras = itens.filter(it => it.z >= 0.975), frente = itens.filter(it => it.z < 0.975);
    // chão (cache por tema, hora e tamanho)
    const kc = temaId + hora + cw + 'x' + ch;
    const chao = CACHE['chao' + kc] || (CACHE['chao' + kc] = pintarChao(L, hora, cw, ch, atras));
    // paisagem do horizonte
    const gy = Math.max(30, Math.round(pY(Z_FIM) * R)), pw = Math.round(cw * 1.1);
    const kf = 'fundo' + temaId + hora + pw + 'x' + gy;
    if (!CACHE[kf]) { const P = hdPintor(pw, gy + 12); const fx = L.fundo(P, hora, pw, gy) || {}; P.url(); CACHE[kf] = { url: P.cv.toDataURL(), fx }; }
    const F = CACHE[kf];
    const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
    let vidaFundo = '';
    const fx = F.fx;
    if (fx.agua) vidaFundo += `<div class="hd-agua ${fx.agua[4] || ''}" style="left:${pct(fx.agua[0], pw)};top:${pct(fx.agua[1], gy + 12)};width:${pct(fx.agua[2], pw)};height:${pct(fx.agua[3], gy + 12)}"></div>`;
    if (fx.lava) vidaFundo += `<div class="hd-agua lava" style="left:${pct(fx.lava[0], pw)};top:${pct(fx.lava[1], gy + 12)};width:${pct(fx.lava[2], pw)};height:${pct(fx.lava[3], gy + 12)}"></div>`;
    if (fx.farol) vidaFundo += `<div class="hd-farol" style="left:${pct(fx.farol[0], pw)};top:${pct(fx.farol[1], gy + 12)}"><i></i></div>`;
    if (fx.fumaca) for (let k = 0; k < 4; k++) vidaFundo += `<i class="hd-fumaca" style="left:${pct(fx.fumaca[0], pw)};top:${pct(fx.fumaca[1], gy + 12)};--a:${(-k * 1.1).toFixed(1)}s"></i>`;
    if (fx.placar) vidaFundo += `<div class="hd-placar" style="left:${pct(fx.placar[0], pw)};top:${pct(fx.placar[1], gy + 12)}"></div>` +
      Array.from({ length: 16 }, () => `<i class="hd-flash" style="left:${(3 + r() * 94).toFixed(1)}%;top:${(15 + r() * 60).toFixed(1)}%;--a:${(-r() * 4).toFixed(2)}s;--d:${(2.5 + r() * 3).toFixed(1)}s"></i>`).join('');
    if (!L.interno && hora !== 'noite') for (let k = 0; k < 3; k++) vidaFundo += `<i class="hd-ave" style="--y:${(8 + r() * 30).toFixed(1)}%;--a:${(-r() * 26).toFixed(1)}s;--d:${(18 + r() * 12).toFixed(1)}s;--esc:${(0.8 + r() * 0.5).toFixed(2)}"></i>`;
    const fundoAlt = ((gy + 12) / R / H * 100).toFixed(2);
    const C = PALETAS[hora] || PALETAS.dia;
    document.getElementById('cenario').innerHTML = `
      <div class="palco-fundo" data-prof="0.7" style="height:${fundoAlt}%;background-image:url(${F.url})">${vidaFundo}</div>
      <canvas class="palco-cv" width="${cw}" height="${ch}"></canvas>
      <div class="palco-npcs"></div>
      ${!L.interno && hora !== 'noite' ? `<div class="hd-raios ${hora} arena" style="--sx:80%;--sy:-4%"><i></i><i></i><i></i><i></i></div>` : ''}
      <div class="hd-luz-arena ${hora}${L.interno ? ' interno' : ''}"></div>
      <div class="cen-vinheta" style="--vin:${C.vinheta}"></div>`;
    document.getElementById('cenarioFrente').innerHTML = `<canvas class="palco-cv palco-frente" width="${cw}" height="${ch}"></canvas>`;
    document.getElementById('particulas').innerHTML = '';
    const cv = document.querySelector('#cenario .palco-cv'), x = cv.getContext('2d');
    const cf = document.querySelector('#cenarioFrente .palco-cv'), xf = cf.getContext('2d');
    x.imageSmoothingEnabled = false; xf.imageSmoothingEnabled = false;
    // brilho redondo reaproveitável
    const luzImg = CACHE.luz || (CACHE.luz = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })());
    const tinta = {};
    const luzCor = (rgb) => { const k = rgb.join(); if (tinta[k]) return tinta[k]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(luzImg, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = `rgb(${k})`; g.fillRect(0, 0, 64, 64); return (tinta[k] = c); };
    // Pokémon passeando ao fundo
    const caixaNpc = document.querySelector('#cenario .palco-npcs');
    const npcs = L.npcs.filter(id => typeof ANIMS !== 'undefined' && ANIMS[id]).sort(() => r() - 0.5).slice(0, 3).map((id, i) => {
      const el = document.createElement('div');
      el.className = 'cl-ator palco-npc';
      el.innerHTML = '<div class="sombra"></div><div class="spr"></div>';
      caixaNpc.appendChild(el);
      const faixa = [[-9.5, -3.5, 1.55], [3.5, 9.5, 1.56], [-10.5, -7, 1.2]][i];
      return { id, el, spr: el.querySelector('.spr'), X: faixa[0] + r() * (faixa[1] - faixa[0]), z: faixa[2], de: faixa[0], ate: faixa[1], dir: i % 2 ? -1 : 1, vel: 0.5 + r() * 0.4, pausa: r() * 3, chave: '' };
    });
    // partículas no espaço
    const TP = { polen: ['#fff0b0', 0.25, 0.04], folhas: ['#f0883a', 0.8, 0.07], vagalumes: ['#f4ff9a', -0.1, 0.06], brilhos: ['#fff8c0', 0.2, 0.04], neve: ['#ffffff', 0.7, 0.06],
      brasas: ['#ffb04a', -0.9, 0.05], cristais: ['#9af0ff', -0.2, 0.05], confete: ['#ffcf3a', 0.9, 0.06] }[L.part[hora] || 'polen'];
    const parts = Array.from({ length: 46 }, (_, i) => ({ X: -11 + ((i * 71) % 220) / 10, y: ((i * 29) % 60) / 10, z: 0.95 + ((i * 43) % 60) / 100, f: i * 1.7, c: L.part[hora] === 'confete' ? ['#ffcf3a', '#e2384e', '#3d8bfd', '#4cc46a', '#ffffff'][i % 5] : TP[0] }));
    const luzes = atras.filter(it => it.luz || it.luzCor || it.luzLava);
    let raf = 0, t = 0, antes = performance.now(), quadro = 0;
    const desenharPeca = (g, it, tt) => {
      const s = G.Kx / it.z * R, dw = it.w * s, dh = dw * it.img.height / it.img.width;
      const bx = pX(it.X, it.z) * R, by = pY(it.z) * R;
      const v = it.vento ? (Math.sin(tt * 1.6 + it.fase + it.X * 0.6) + Math.sin(tt * 3.1 + it.fase) * 0.4) * it.vento : 0;
      g.setTransform(1, 0, -v, 1, Math.round(bx), Math.round(by));
      g.drawImage(it.img, Math.round(-dw / 2), Math.round(-dh), Math.round(dw), Math.round(dh));
      g.setTransform(1, 0, 0, 1, 0, 0);
    };
    function desenhar(dt) {
      // chão, efeitos do chão e peças de trás
      x.clearRect(0, 0, cw, ch);
      x.drawImage(chao, 0, 0);
      if (temaId === 'praia') {   // ondas chegando na areia
        for (let k = 0; k < 4; k++) { const f = (t * 0.25 + k / 4) % 1, z = 1.56 - f * 0.05; x.fillStyle = `rgba(255,255,255,${(0.55 * (1 - f)).toFixed(2)})`; x.fillRect(0, Math.round(pY(z) * R), cw, 1); }
      }
      if (temaId === 'vulcao') {   // a lava pulsa
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.18 + Math.sin(t * 2) * 0.08;
        x.drawImage(luzCor([255, 90, 30]), 0, pY(1.55) * R - 20, cw, 40); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      }
      atras.forEach(it => desenharPeca(x, it, t));
      // luzes (lanternas, cristais, lava, holofotes)
      x.globalCompositeOperation = 'lighter';
      luzes.forEach(it => {
        const s = G.Kx / it.z * R, dw = it.w * s, dh = dw * it.img.height / it.img.width;
        const [fx0, fy0] = it.luz || [0.5, 0.5], cor = it.luzCor || (it.luzLava ? [255, 110, 40] : [255, 200, 120]);
        const q = (it.luz ? 1.6 : 1.3) * dw * (0.92 + Math.sin(t * 7 + it.fase) * 0.08);
        const bx = pX(it.X, it.z) * R - dw / 2 + dw * fx0, by = pY(it.z) * R - dh + dh * (1 - fy0) + (it.luz ? dh * 0 : 0);
        x.globalAlpha = (hora === 'noite' || L.interno ? 0.8 : hora === 'tarde' ? 0.55 : 0.3);
        x.drawImage(luzCor(cor), bx - q, by - q, q * 2, q * 2);
      });
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      // frente: peças desfocadas e partículas
      xf.clearRect(0, 0, cw, ch);
      frente.forEach(it => desenharPeca(xf, it, t));
      const [, queda, tam] = TP;
      parts.forEach(p => {
        const yy = ((p.y - t * queda * 0.5) % 6 + 6) % 6;
        const X = p.X + Math.sin(t * 0.5 + p.f) * 0.6;
        const px_ = pX(X, p.z) * R, py_ = pY(p.z, yy) * R;
        const u = Math.max(1, G.Kx / p.z * R * tam);
        xf.globalAlpha = L.part[hora] === 'vagalumes' ? 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + p.f)) : 0.75;
        xf.fillStyle = p.c;
        xf.fillRect(Math.round(px_), Math.round(py_), Math.round(u), Math.round(u));
      });
      xf.globalAlpha = 1;
      // Pokémon do fundo
      npcs.forEach(n => {
        if (n.pausa > 0) n.pausa -= dt; else { n.X += n.dir * n.vel * dt; if (n.X > n.ate || n.X < n.de) { n.X = Math.max(n.de, Math.min(n.ate, n.X)); n.dir *= -1; n.pausa = 1.5 + Math.random() * 3; } }
        const anim = n.pausa > 0 ? 'Idle' : 'Walk', row = n.pausa > 0 ? 0 : n.dir > 0 ? 2 : 6;
        const k = anim + row; if (n.chave !== k) { n.chave = k; aplicarSprite(n.spr, n.id, anim, row); }
        n.el.style.left = pX(n.X, n.z) + 'px'; n.el.style.top = pY(n.z) + 'px';
        n.el.style.setProperty('--esc', (2.2 / n.z).toFixed(2));
      });
    }
    function laco(agora) {
      if (!cv.isConnected) return;
      raf = requestAnimationFrame(laco);
      if (agora - antes < 33) return;
      const dt = Math.min(0.1, (agora - antes) / 1000); antes = agora;
      if (document.hidden) return;
      t += dt; quadro++;
      desenhar(dt);
    }
    desenhar(0);
    raf = requestAnimationFrame(laco);
    vivo = { parar() { cancelAnimationFrame(raf); }, temaId, hora };
    return true;
  }

  // Imagem parada do palco (para a loja, o banco e "ver o tabuleiro")
  function previa(temaId, hora = 'dia', w = 372, h = 210) {
    const k = 'prev' + temaId + hora + w;
    if (CACHE[k]) return CACHE[k];
    const salvo = { W: G.W, H: G.H };
    medir(w / R, h / R);
    const L = LUGARES[temaId] || LUGARES.clareira, hr = L.interno ? 'noite' : hora, pc = pecas(L.interno ? 'dia' : hr);
    const itens = montarItens(L, pc, hdRnd(17));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const gy = Math.round(pY(Z_FIM) * R), P = hdPintor(w, gy + 12); L.fundo(P, hr, w, gy); P.url();
    g.drawImage(P.cv, 0, 0);
    g.drawImage(pintarChao(L, hr, w, h, itens.filter(i => i.z >= 0.975)), 0, 0);
    itens.forEach(it => { const s = G.Kx / it.z * R, dw = it.w * s, dh = dw * it.img.height / it.img.width; g.drawImage(it.img, Math.round(pX(it.X, it.z) * R - dw / 2), Math.round(pY(it.z) * R - dh), Math.round(dw), Math.round(dh)); });
    medir(salvo.W, salvo.H);
    return (CACHE[k] = c.toDataURL());
  }

  // Faixa do banco: o horizonte do tema com o chão dele
  function faixaBanco(temaId, hora = 'dia') {
    const k = 'banco' + temaId + hora;
    if (CACHE[k]) return CACHE[k];
    const L = LUGARES[temaId] || LUGARES.clareira, hr = L.interno ? 'noite' : hora;
    const w = 312, P = hdPintor(w, 40); L.fundo(P, hr, w, 26); P.url();
    const c = document.createElement('canvas'); c.width = w; c.height = 34; const g = c.getContext('2d');
    g.drawImage(P.cv, 0, -4);
    const Q = hdPintor(w, 12);
    for (let y = 0; y < 12; y++) for (let xx = 0; xx < w; xx++) { const z = 1.05 + y * 0.004; Q.px(xx, y, L.chao((xx - w / 2) / 14, 1.25 - y * 0.01, xx, y, hr)); }
    Q.url(); g.drawImage(Q.cv, 0, 22);
    return (CACHE[k] = c.toDataURL());
  }

  return {
    get ativo() { return !!vivo; }, iniciar, parar, previa, faixaBanco, medir, LUGARES,
    telaDe: (x, y) => { const z = zDe(y); return { x: pX(x - MUNDO_L / 2, z), y: pY(z) }; },
    mundoDe: (px, py) => { const z = zDaTela(py); return { x: (px - G.cx) * z / G.Kx + MUNDO_L / 2, y: MUNDO_A - (z - 1) / (ZF - 1) * MUNDO_A }; },
    escala: (y) => 2.6 / zDe(y),
  };
})();

// ---------- ligação com o jogo (substitui os cenários pintados antigos) ----------
function artesCena(chave, tema = 'clareira', temaBanco = tema) {
  const img = PALCO.previa(tema, chave);
  return { ceu: img, fundo: img, frente: '', nuvens: '', banco: PALCO.faixaBanco(temaBanco, chave), part: 'polen' };
}

function montarCenario(chave) {
  const tema = typeof cosmeticoEquipado === 'function' ? cosmeticoEquipado('tabuleiro') : 'clareira';
  const temaBanco = typeof cosmeticoEquipado === 'function' ? cosmeticoEquipado('banco') : 'clareira';
  const tab = document.getElementById('tabuleiro');
  const marca = chave + '|' + tema + '|' + temaBanco + '|' + tab.clientWidth + 'x' + tab.clientHeight;
  if (tab.dataset.cena === marca && PALCO.ativo && tab.querySelector('.palco-cv')) return;
  tab.dataset.cena = marca;
  PALCO.iniciar(chave, tema);
  document.getElementById('game').style.setProperty('--cena-banco', `url(${PALCO.faixaBanco(temaBanco, chave)})`);
}
