'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: pedestais do parceiro (substituem os "bancos")
//  Cada pedestal é pintado pixel a pixel (mesmo pincel HD-2D dos cenários)
//  e fica embaixo do parceiro na arena. Os ids antigos dos bancos
//  continuam valendo, então quem já comprou um banco ganha o pedestal dele.
//  A faixa do banco agora acompanha o tabuleiro equipado.
// =====================================================================

COSMETICOS.banco = [
  { id: 'clareira', nome: 'Toco Musgoso', preco: 0, desc: 'Um toco antigo coberto de musgo e cogumelos.' },
  { id: 'praia', nome: 'Monte de Areia', preco: 120, desc: 'Areia da praia com conchas e uma estrela-do-mar.' },
  { id: 'neve', nome: 'Bloco de Gelo', preco: 150, desc: 'Gelo cristalino com pingentes pendurados.' },
  { id: 'folha', nome: 'Vitória-régia', preco: 180, desc: 'Uma folha gigante boiando numa poça d’água.' },
  { id: 'caverna', nome: 'Geodo de Cristal', preco: 220, desc: 'Rocha aberta com cristais que brilham.' },
  { id: 'ginasio', nome: 'Pódio de Campeão', preco: 260, desc: 'O degrau mais alto, com a faixa dourada.' },
  { id: 'vulcao', nome: 'Rocha de Magma', preco: 300, desc: 'Basalto rachado com lava pulsando por dentro.' },
  { id: 'pokebola', nome: 'Poké Bola Gigante', preco: 360, desc: 'O parceiro em cima da Poké Bola dele.' },
  { id: 'nuvem', nome: 'Nuvem Fofa', preco: 420, desc: 'Uma nuvem que flutua e balança devagar.' },
  { id: 'runas', nome: 'Altar Rúnico', preco: 500, desc: 'Pedra antiga com runas que acendem.' },
  { id: 'trono', nome: 'Trono Dourado', preco: 650, desc: 'Ouro, joias e uma almofada de veludo.' },
  { id: 'celeste', nome: 'Pilar Celestial', preco: 900, desc: 'Mármore dos céus com um anel de luz girando.' },
];
{
  const c = CATEGORIAS.find(x => x.id === 'banco');
  if (c) { c.nome = 'Pedestais'; c.desc = 'Onde o seu parceiro fica na arena.'; }
}

// ---------- tabuleiros novos (o desenho de cada um fica em js/palco.js) ----------
Object.assign(TEMAS, {
  sakura: { nome: 'Templo Sakura', desc: 'Cerejeiras em flor, portal vermelho e pétalas no ar.', cores: {} },
  deserto: { nome: 'Ruínas do Deserto', desc: 'Lajotas antigas na areia, colunas e a pirâmide ao longe.', cores: {} },
  pantano: { nome: 'Pântano Sombrio', desc: 'Névoa, cogumelos que brilham e vaga-lumes a noite toda.', cores: {} },
  ceu: { nome: 'Jardim Celeste', desc: 'Uma plataforma de mármore acima das nuvens.', cores: {} },
});
COSMETICOS.tabuleiro.push(
  { id: 'sakura', nome: 'Templo Sakura', preco: 450 },
  { id: 'deserto', nome: 'Ruínas do Deserto', preco: 450 },
  { id: 'pantano', nome: 'Pântano Sombrio', preco: 550 },
  { id: 'ceu', nome: 'Jardim Celeste', preco: 750 },
);

const VAZIO = [0, 0, 0, 0];
const PED = { W: 56, H: 40, CX: 28, CY: 12, RX: 22, RY: 6.5, cache: {} };

function pedPintar(id) {
  if (PED.cache[id]) return PED.cache[id];
  const { W, H, CX, CY, RX, RY } = PED;
  const P = hdPintor(W, H);
  const rp = (k) => HDR[k].map(hdCor);
  const sombra = (a = 0.35) => P.elipse(CX, H - 5, RX + 3, 4, [10, 6, 24], a);
  // cilindro: lado com luz vinda da esquerda e tampa por cima
  const cilindro = (lado, tampa, alt, o = {}) => {
    for (let y = CY; y <= CY + alt; y++) {
      const rx = RX * (o.afina ? 1 - (y - CY) / alt * o.afina : 1);
      for (let x = Math.round(CX - rx); x < Math.round(CX + rx); x++) {
        const t = (x - CX + rx) / (2 * rx);
        let l = 0.75 - t * 0.6 + (o.tex ? o.tex(x, y) : 0) - (y > CY + alt - 3 ? 0.15 : 0);
        P.px(x, y, hdTomDe(lado, l, x, y));
      }
      const ry = RY * (o.afina ? 1 - (y - CY) / alt * o.afina : 1);
      if (y === CY + alt) P.elipse(CX, y, rx, ry, (x, yy) => yy > y ? hdTomDe(lado, 0.15, x, yy) : VAZIO);
    }
    P.elipse(CX, CY, RX, RY, (x, y) => hdTomDe(tampa, 0.55 + (CX - x) / RX * 0.2 - (y - CY) / RY * 0.15 + (o.tampaTex ? o.tampaTex(x, y) : 0), x, y));
    for (let x = CX - RX + 2; x < CX + RX - 2; x++) P.px(x, CY - Math.round(RY * Math.sqrt(Math.max(0, 1 - Math.pow((x - CX) / RX, 2)))), tampa[tampa.length - 1], 0.8);
  };

  switch (id) {
    case 'praia': {
      sombra(0.25);
      P.massa(CX, CY + 8, RX + 2, 11, rp('areia'), { seed: 3, rug: 0.25, tufo: 2.5, luz: 0.15, corte: 0.7 });
      P.elipse(CX, CY + 1, RX - 3, RY, (x, y) => hdTomDe(rp('areia'), 0.75 + (hdHash(x, y, 2) - 0.5) * 0.15, x, y));
      for (let k = 0; k < 5; k++) P.linha(13, 24, 9 + k * 2.5, 17, k % 2 ? hdCor('#ffb0c0') : hdCor('#ff8aa8'), 1);
      P.elipse(13, 25, 4, 1.5, hdCor('#e07090'));
      [[40, 22], [37, 20], [43, 20], [38, 25], [42, 25]].forEach(([x, y]) => P.linha(40, 22.5, x, y, hdCor('#ff8a3a'), 1.6));
      P.px(40, 22, '#ffe0a0');
      break;
    }
    case 'neve': {
      sombra();
      cilindro(rp('gelo'), rp('neve'), 18, { tex: (x, y) => ((x + y) % 9 === 0 ? 0.35 : 0) });
      for (let k = 0; k < 7; k++) { const x = 9 + k * 6, h = 3 + hdHash(k, 1, 4) * 5; P.poly([[x - 1.5, CY + 18], [x + 1.5, CY + 18], [x, CY + 18 + h]], hdCor('#e8f6ff')); }
      P.massa(CX - 4, CY - 1, 14, 3.5, rp('neve'), { seed: 9, rug: 0.4, tufo: 2, luz: 0.25 });
      break;
    }
    case 'folha': {
      P.elipse(CX, CY + 16, RX + 5, 8, (x, y) => hdTomDe(rp('agua'), 0.45 + (hdRuido(x / 3, y, 4) - 0.5) * 0.3, x, y));
      const vd = rp('verde');
      P.elipse(CX, CY + 13, RX, 7, (x, y) => {
        const a = Math.atan2(y - CY - 13, x - CX);
        if (a > 0.15 && a < 0.55) return VAZIO;   // o corte da folha
        return hdTomDe(vd, 0.55 + (CX - x) / RX * 0.15 + (Math.abs(Math.sin(a * 6)) < 0.08 ? -0.2 : 0), x, y);
      });
      P.elipse(CX, CY + 15, RX, 7, (x, y) => (y > CY + 18 ? vd[1] : VAZIO));
      P.circ(CX + 11, CY + 8, 3, hdCor('#ff8ac0')); P.circ(CX + 11, CY + 7, 1.6, hdCor('#ffd0e8')); P.px(CX + 11, CY + 7, '#fff6a0');
      break;
    }
    case 'caverna': {
      sombra();
      cilindro(rp('roxo'), rp('roxo'), 16, { tex: (x, y) => (hdHash(x >> 2, y >> 2, 6) - 0.5) * 0.3, afina: 0.1 });
      P.elipse(CX, CY, RX - 4, RY - 2, (x, y) => hdTomDe(rp('cristalB'), 0.3 + hdHash(x, y, 3) * 0.5, x, y));
      [[8, 30, 12, 0], [47, 30, 13, 1], [16, 34, 9, 2], [39, 34, 9, 0]].forEach(([x, b, h, k]) => hdCristal(P, x, b, h, [HDR.cristalA, HDR.cristalB, HDR.cristalC][k], k + 2));
      P.brilho(CX, CY, 20, [200, 140, 255], 0.5);
      break;
    }
    case 'ginasio': {
      sombra();
      const vm = rp('verm'), ou = rp('ouro');
      P.ret(6, 20, 44, 13, (x, y) => hdTomDe(vm, 0.7 - (x - 6) / 44 * 0.5, x, y));
      P.ret(6, 18, 44, 2, ou[3]); P.ret(6, 33, 44, 1, vm[0]);
      P.ret(12, 8, 32, 12, (x, y) => hdTomDe(vm, 0.8 - (x - 12) / 32 * 0.5, x, y));
      P.ret(12, 6, 32, 2, ou[4]); P.ret(12, 14, 32, 2, ou[2]);
      P.ret(25, 9, 2, 4, ou[4]); P.px(24, 9, ou[4]);
      break;
    }
    case 'vulcao': {
      sombra();
      const la = rp('lava');
      cilindro(rp('basalto'), rp('basalto'), 17, { tex: (x, y) => (hdHash(x >> 2, y >> 1, 5) - 0.5) * 0.3, afina: 0.12 });
      for (let k = 0; k < 4; k++) { let x = 10 + k * 11, y = CY + 2; for (let i = 0; i < 16; i++) { P.px(x, y, la[3 + (i % 3)]); x += (hdHash(k, i, 2) - 0.5) * 2; y += 1; } }
      P.elipse(CX, CY, RX - 6, RY - 2.5, (x, y) => hdTomDe(la, 0.55 + hdHash(x, y, 1) * 0.4, x, y));
      P.brilho(CX, CY, 18, [255, 120, 40], 0.7);
      break;
    }
    case 'pokebola': {
      sombra();
      cilindro(['#2a0c12', '#6e1420', '#b8222e', '#e2384e', '#ff7a7a', '#ffc0c0'].map(hdCor), ['#8a1a26', '#c82838', '#ee4a56', '#ff8a8a', '#ffd0d0'].map(hdCor), 18,
        { tex: (x, y) => (y > CY + 9 ? 0.6 : 0) });
      for (let y = CY + 10; y <= CY + 18; y++) for (let x = CX - RX; x < CX + RX; x++) { const t = (x - CX + RX) / (2 * RX); P.px(x, y, hdTomDe(['#6a6a80', '#a8a8bc', '#dcdcea', '#ffffff'].map(hdCor), 0.85 - t * 0.6, x, y)); }
      P.ret(CX - RX, CY + 8, RX * 2, 3, '#1a1420');
      P.circ(CX, CY + 10, 4.5, '#1a1420'); P.circ(CX, CY + 10, 3, '#f4f4f8'); P.circ(CX - 1, CY + 9, 1, '#ffffff');
      break;
    }
    case 'nuvem': {
      const nv = ['#8aa0d0', '#b0c4ea', '#d4e2f8', '#eef4ff', '#ffffff'].map(hdCor);
      P.massa(CX, CY + 9, RX + 2, 8, nv, { seed: 4, rug: 0.35, tufo: 3, luz: 0.2 });
      P.massa(CX - 11, CY + 6, 9, 6, nv, { seed: 5, rug: 0.4, tufo: 3, luz: 0.3 });
      P.massa(CX + 10, CY + 5, 10, 7, nv, { seed: 6, rug: 0.4, tufo: 3, luz: 0.3 });
      P.massa(CX, CY + 2, 12, 6, nv, { seed: 7, rug: 0.4, tufo: 3, luz: 0.35 });
      break;
    }
    case 'runas': {
      sombra();
      const pd = rp('pedra');
      cilindro(pd, pd, 18, { tex: (x, y) => (hdHash(x >> 3, y >> 2, 8) - 0.5) * 0.25 - ((y - CY) % 6 === 0 ? 0.12 : 0) });
      for (let k = 0; k < 5; k++) { const x = 10 + k * 8, y = CY + 6 + (k % 2) * 4; P.ret(x, y, 1, 4, '#7af8ff'); P.ret(x - 1, y + 1, 3, 1, '#7af8ff'); P.brilho(x, y + 2, 5, [90, 230, 255], 0.5); }
      for (let a = 0; a < 6.28; a += 0.09) P.px(CX + Math.cos(a) * 13, CY + Math.sin(a) * 3.6, '#7af8ff');
      P.brilho(CX, CY, 16, [90, 230, 255], 0.35);
      break;
    }
    case 'trono': {
      sombra();
      const ou = rp('ouro');
      cilindro(ou, ou, 17, { tex: (x, y) => ((y - CY) === 8 ? 0.3 : 0) });
      [[12, 20, '#e2384e'], [CX, 22, '#3d8bfd'], [44, 20, '#4cc46a']].forEach(([x, y, c]) => { P.circ(x, y, 2, hdCor(c)); P.px(x - 1, y - 1, '#ffffff'); });
      P.elipse(CX, CY - 1, RX - 4, RY - 1.5, (x, y) => hdTomDe(['#3a0a2a', '#6a1240', '#9a1e5a', '#c83a7a', '#ee6aa0'].map(hdCor), 0.55 + (CX - x) / RX * 0.25, x, y));
      P.px(CX, CY - 2, ou[4]);
      break;
    }
    case 'celeste': {
      P.brilho(CX, CY + 8, 26, [180, 220, 255], 0.35);
      sombra(0.25);
      const mm = ['#5a6a9a', '#8a9ac4', '#b8c6e6', '#dce6f8', '#ffffff'].map(hdCor);
      cilindro(mm, mm, 18, { tex: (x) => ((x - 4) % 6 === 0 ? -0.25 : 0) });
      P.ret(CX - RX, CY + 16, RX * 2, 2, hdCor('#ffd84a'));
      for (let a = 0; a < 6.28; a += 0.05) P.px(CX + Math.cos(a) * (RX + 3), CY + 9 + Math.sin(a) * 5, '#bfe8ff', Math.sin(a) > 0 ? 0.9 : 0.35);
      break;
    }
    default: {   // clareira: toco musgoso
      sombra();
      const tr = rp('tronco'), ma = rp('madeira'), gr = rp('grama');
      cilindro(tr, ma, 17, { tex: (x) => ((x * 7) % 5 === 0 ? -0.2 : 0), tampaTex: (x, y) => (Math.round(Math.hypot((x - CX) / RX, (y - CY) / RY) * 5) % 2 ? -0.12 : 0.05) });
      for (let x = CX - RX; x < CX + RX; x++) if (hdHash(x, 2, 3) > 0.35) { const h = 1 + hdHash(x, 4, 3) * 4; for (let k = 0; k < h; k++) P.px(x, CY + 2 + k + Math.round(RY * 0.8 * Math.sqrt(Math.max(0, 1 - Math.pow((x - CX) / RX, 2)))), gr[3 + (k % 3)]); }
      P.massa(CX - 13, CY + 18, 7, 3.5, gr, { seed: 2, rug: 0.4, tufo: 2 });
      P.massa(CX + 15, CY + 19, 6, 3, gr, { seed: 3, rug: 0.4, tufo: 2 });
      hdCogumelo(P, CX + 17, CY + 17, 1, hdCor('#e2384e')); hdCogumelo(P, CX + 13, CY + 18, 0.7, hdCor('#ffcf3a'));
    }
  }
  return (PED.cache[id] = P.url());
}

// ---------- na arena ----------
const _montarParceiroPed = montarParceiro;
montarParceiro = function () {
  const el = $('parceiro');
  const ped = cosmeticoEquipado('banco');
  if (el.dataset.ped !== ped) { el.dataset.id = ''; el.dataset.ped = ped; }
  _montarParceiroPed();
  if (!el.querySelector('.ped')) {
    el.classList.add('com-ped');
    el.className = el.className.replace(/\bped-\S+/g, '') + ' ped-' + ped;
    el.insertAdjacentHTML('afterbegin', `<div class="ped" style="background-image:url(${pedPintar(ped)})"></div>${pedBrilhos(ped)}`);
  }
};
function pedBrilhos(id) {
  if (id === 'vulcao') return '<div class="ped-fx brasas"><i></i><i></i><i></i></div>';
  if (id === 'caverna' || id === 'celeste' || id === 'trono') return '<div class="ped-fx brilhos"><i></i><i></i><i></i><i></i></div>';
  if (id === 'runas') return '<div class="ped-fx runas"></div>';
  return '';
}

// A faixa do banco agora segue o tabuleiro equipado (os pedestais não são cenário)
const _montarCenarioPed = montarCenario;
montarCenario = function (chave) {
  _montarCenarioPed(chave);
  const tema = cosmeticoEquipado('tabuleiro');
  if (typeof PALCO !== 'undefined') document.getElementById('game').style.setProperty('--cena-banco', `url(${PALCO.faixaBanco(PALCO.LUGARES[tema] ? tema : 'clareira', chave)})`);
};

// ---------- na loja ----------
const _previaCosmeticoPed = previaCosmetico;
previaCosmetico = function (cat, c) {
  if (cat === 'banco') {
    const parc = itemCosmetico('parceiro', cosmeticoEquipado('parceiro'));
    return `<div class="lj-prev lj-ped ped-${c.id}"><div class="ped-palco"><div class="ped" style="background-image:url(${pedPintar(c.id)})"></div>${pedBrilhos(c.id)}${spriteHTML(parc.poke, 'Idle', 0)}</div></div>`;
  }
  if (cat === 'tabuleiro') return `<div class="lj-prev lj-tab lj-tab-carregando" data-tema="${c.id}"><span class="lj-tab-spin"></span></div>`;
  return _previaCosmeticoPed(cat, c);
};

// As prévias dos tabuleiros são pintadas uma por vez, sem travar a tela
const PREV_TAB = { fila: [], rodando: false };
function pintarPreviasTabuleiro() {
  document.querySelectorAll('.lj-tab-carregando').forEach(el => { if (!PREV_TAB.fila.includes(el)) PREV_TAB.fila.push(el); });
  if (PREV_TAB.rodando) return;
  PREV_TAB.rodando = true;
  const passo = () => {
    const el = PREV_TAB.fila.shift();
    if (!el) { PREV_TAB.rodando = false; return; }
    if (el.isConnected) {
      const grande = !!el.closest('.lj2-palco');
      const url = PALCO.previa(el.dataset.tema, 'dia', grande ? 560 : 372, grande ? 316 : 210);
      el.style.backgroundImage = `url(${url})`;
      el.classList.remove('lj-tab-carregando');
      el.innerHTML = '';
    }
    setTimeout(passo, 16);
  };
  setTimeout(passo, 30);
}
const _abrirLojaPed = abrirLoja;
abrirLoja = function () {
  const r = _abrirLojaPed.apply(this, arguments);
  if (LOJA.cat === 'tabuleiro') {
    // a vitrine primeiro (é a que você está olhando)
    const v = document.querySelector('.lj2-palco .lj-tab-carregando');
    if (v) PREV_TAB.fila.unshift(v);
    pintarPreviasTabuleiro();
  }
  return r;
};
if (typeof mostrarVitrine2 === 'function') {
  const _mv2 = mostrarVitrine2;
  mostrarVitrine2 = function (t, i) {
    _mv2(t, i);
    const v = t.querySelector('.lj2-palco .lj-tab-carregando');
    if (v) { PREV_TAB.fila.unshift(v); pintarPreviasTabuleiro(); }
  };
}
