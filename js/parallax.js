'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: fundo da página em camadas com paralaxe
//  Igual ao Pokélatro (pixelcena.js): cada camada é desenhada em pixel
//  num canvas de 400x225 e ampliada 4x (1600x900) sem borrar. Uma câmera
//  balança devagar e puxa na direção do mouse; cada camada anda conforme
//  a profundidade (0 = céu, 1 = bem perto), o que dá a paralaxe.
//  O horário (dia, entardecer, noite) é o mesmo da arena.
// =====================================================================

const PG_W = 400, PG_H = 225, PG_HZ = 120;

// Cores extras das camadas de fundo para cada horário (o resto vem de PALETAS)
const PG_EXTRA = {
  dia:   { neve: '#f4f8ff', monte: ['#7a9ac8', '#9ab8e0'], flor: ['#4a8a5a', '#5aa068', '#6cb878'], neblina: 'rgba(220,240,255,.35)' },
  tarde: { neve: '#ffe0d0', monte: ['#7a5a8a', '#a07aa0'], flor: ['#3e4a3a', '#4e5e44', '#66744a'], neblina: 'rgba(255,190,150,.28)' },
  noite: { neve: '#c8d0f4', monte: ['#262a5a', '#353a70'], flor: ['#12261e', '#1a3428', '#244436'], neblina: 'rgba(80,90,180,.22)' },
};

function camadasPagina(chave) {
  const C = PALETAS[chave], X = PG_EXTRA[chave];
  const W = PG_W, H = PG_H, HZ = PG_HZ;
  return [
    { prof: 0, d: (P) => {   // céu
      P.faixas(C.ceu, 0, HZ + 10);
      if (chave === 'noite') {
        const r = P.rnd(3);
        for (let k = 0; k < 110; k++) P.px(r() * W, r() * HZ, ['#ffffff', '#c8c0ff', '#fff6c0'][k % 3]);
        P.circ(320, 34, 12, C.astro[1]); P.circ(318, 33, 11, C.astro[0]); P.circ(323, 29, 3, C.astro[1]);
      } else {
        P.circ(320, 40, 22, 'rgba(255,240,180,.18)'); P.circ(320, 40, 15, C.astro[1]); P.circ(319, 39, 12, C.astro[0]);
      }
    } },
    { prof: 0.08, nuvens: true, d: (P) => {   // nuvens (andam sozinhas)
      const r = P.rnd(21);
      for (let k = 0; k < 7; k++) P.nuvem(k * 60 + r() * 25, 18 + r() * 50, 0.9 + r() * 0.8, C.nuvem[0], C.nuvem[1]);
    } },
    { prof: 0.15, d: (P) => {   // montanhas com neve
      const r = P.rnd(5);
      for (let k = 0; k < 7; k++) {
        const cx = k * 64 + r() * 30, h = 38 + r() * 30, w = h * 1.4;
        for (let y = 0; y < h; y++) {
          const ww = (w * y) / h;
          P.ret(cx - ww, HZ - h + y, ww * 2, 1, y < h * 0.22 ? X.neve : (y % 7 === 0 ? X.monte[1] : X.monte[0]));
        }
      }
      P.ret(0, HZ - 6, W, 8, X.neblina);
    } },
    { prof: 0.3, d: (P) => {   // morros e floresta distante
      P.morros(HZ + 4, 10, [[2, 5, 0.3], [5, 3, 1.1]], C.longe, C.longe2);
      const r = P.rnd(8);
      for (let k = 0; k < 50; k++) P.pinheiro(k * 8 + r() * 4, HZ + 8, 10 + r() * 8, X.flor[0], X.flor[1], X.flor[2], C.tronco);
    } },
    { prof: 0.5, d: (P) => {   // floresta mais perto
      P.ret(0, HZ + 10, W, 20, C.arv[0]);
      const r = P.rnd(14);
      for (let k = 0; k < 22; k++) {
        const cx = k * 19 + r() * 10;
        if (k % 4 === 1) P.arvore(cx, HZ + 26, 9 + r() * 4, C.arv[0], C.arv[1], C.arv[2], C.tronco);
        else P.pinheiro(cx, HZ + 26, 26 + r() * 16, C.arv[0], C.arv[1], C.arv[2], C.tronco);
      }
      // as árvores gigantes da clareira nas bordas (aparecem ao lado dos painéis)
      if (typeof arvoreGigante === 'function') {
        arvoreGigante(P, P.rnd(71), 18, HZ + 40, 0.62, chave === 'noite');
        arvoreGigante(P, P.rnd(72), W - 16, HZ + 40, 0.62, chave === 'noite');
      }
    } },
    { prof: 0.72, d: (P) => {   // campo com flores
      P.ret(0, HZ + 24, W, H - HZ - 24, C.chao);
      for (let k = 1; k <= 18; k++) {
        const y = HZ + 25 + (H - HZ - 25) * Math.pow(k / 18, 1.5);
        const per = 8 + y / 8, off = (k * 7) % per;
        for (let x = -off; x < W; x += per) P.ret(x, y, 3 + y / 40, 1, C.chao2);
      }
      const r = P.rnd(33);
      for (let k = 0; k < 90; k++) P.flor(r() * W, HZ + 30 + r() * (H - HZ - 34), C.flores[k % C.flores.length]);
      for (let k = 0; k < 60; k++) P.tufo(r() * W, HZ + 30 + r() * (H - HZ - 30), C.chao2, C.borda);
    } },
    { prof: 1, d: (P) => {   // arbustos e árvores da frente
      const [f0, f1, f2] = C.frente;
      const r = P.rnd(52);
      for (let k = 0; k < 9; k++) {
        const cx = k * 50 + r() * 20, cy = H - 4 + r() * 6;
        P.elipse(cx, cy, 30 + r() * 14, 14 + r() * 6, f0);
        P.elipse(cx - 8, cy - 7, 16, 8, f1); P.elipse(cx + 6, cy - 10, 8, 4, f2);
      }
      P.arvore(18, H - 10, 26, f0, f1, f2, '#2a1a10');
      P.arvore(W - 16, H - 6, 30, f0, f1, f2, '#2a1a10');
    } },
  ];
}

const PG_CACHE = {};
function urlCamadaPg(chave, i, C) {
  const k = chave + ':' + i;
  if (!PG_CACHE[k]) PG_CACHE[k] = canvasCena(PG_W, PG_H, C.d);
  return PG_CACHE[k];
}

function montarFundoPagina(chave) {
  const box = document.getElementById('fundo');
  if (box.dataset.cena === chave) return;
  box.dataset.cena = chave;
  box.innerHTML = '';
  camadasPagina(chave).forEach((C, i) => {
    const L = document.createElement('div');
    L.className = 'pg-l' + (C.nuvens ? ' pg-nuvens' : '');
    L.style.backgroundImage = `url(${urlCamadaPg(chave, i, C)})`;
    L.dataset.prof = C.prof;
    box.appendChild(L);
  });
  const vel = document.createElement('div');
  vel.className = 'pg-veu';
  box.appendChild(vel);
}

// ---------- câmera: balanço lento + puxada do mouse ----------
const CAM = { mx: 0, my: 0, x: 0, y: 0 };
addEventListener('mousemove', (e) => { CAM.mx = e.clientX / innerWidth - 0.5; CAM.my = e.clientY / innerHeight - 0.5; }, { passive: true });
function loopCamera(t) {
  requestAnimationFrame(loopCamera);
  if (document.hidden) return;
  const bx = Math.sin(t / 5200) * 0.5 + Math.sin(t / 2300) * 0.08, by = Math.sin(t / 7300) * 0.25;
  CAM.x += (bx * 0.7 + CAM.mx * 0.6 - CAM.x) * 0.05;
  CAM.y += (by * 0.6 + CAM.my * 0.5 - CAM.y) * 0.05;
  // fundo da página: até 70 px na camada mais perto
  document.querySelectorAll('#fundo > .pg-l, #telas .pg-l').forEach(l => {
    const p = +l.dataset.prof;
    l.style.translate = `${(-CAM.x * p * 70).toFixed(1)}px ${(-CAM.y * p * 24).toFixed(1)}px`;
  });
  // arena: só o céu e o horizonte se mexem (o chão da luta fica parado)
  document.querySelectorAll('#cenario [data-prof]').forEach(l => {
    const p = +l.dataset.prof;
    l.style.translate = `${(-CAM.x * p * 26).toFixed(1)}px ${(-CAM.y * p * 6).toFixed(1)}px`;
  });
}
requestAnimationFrame(loopCamera);
