'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: Carrossel em HD-2D
//  Tela cheia com cenário pintado pixel a pixel (céu do fim de tarde,
//  montanhas, floresta e uma arena redonda de pedra com trilha de terra).
//  Os Pokémon andam na trilha carregando o item; no meio, um pedestal
//  mostra quem está escolhendo. Em cima, a fila dos treinadores; embaixo,
//  um cartão com tudo sobre o Pokémon que está sob o mouse.
//  As regras continuam em jogo.js (escolherCarrossel, passoBotCarrossel...).
// =====================================================================

const CAR2 = {
  W: 400, H: 225, ESC: 4,          // canvas pequeno ampliado 4x (1600x900)
  cx: 200, cy: 152,                // centro da arena no canvas
  trilhaX: 127, trilhaY: 44,       // raio da trilha onde os Pokémon andam
  fundo: '', hover: -1,
};
const car2Palco = (a) => ({         // posição na tela (1600x900) de um ângulo da trilha
  x: (CAR2.cx + Math.cos(a) * CAR2.trilhaX) * CAR2.ESC,
  y: (CAR2.cy + Math.sin(a) * CAR2.trilhaY) * CAR2.ESC,
  prof: (Math.sin(a) + 1) / 2,
});

// ---------- o cenário ----------
function pintarCarrossel2() {
  if (CAR2.fundo) return CAR2.fundo;
  const { W, H, cx, cy } = CAR2, hora = 'tarde';
  const P = hdPintor(W, H);
  const R = (k, dist) => hdRampa(HDR[k], hora, dist);
  const r = hdRnd(77);

  // céu e sol
  P.grad(0, 0, W, 120, HDR.ceu.tarde.map(hdCor));
  P.brilho(312, 62, 90, [255, 200, 130], 0.55);
  P.brilho(312, 62, 22, [255, 246, 210], 1);
  P.circ(312, 62, 9, '#fff4d0');
  // nuvens
  const nuv = ['#7a3a78', '#b0507e', '#e47a84', '#ffaa8a', '#ffd0a0'].map(hdCor);
  [[60, 30, 26, 7], [110, 22, 18, 5], [210, 38, 30, 7], [350, 26, 20, 5], [20, 52, 18, 5], [262, 18, 14, 4]].forEach(([x, y, rx, ry], k) =>
    P.massa(x, y, rx, ry, nuv, { seed: 30 + k, rug: 0.5, tufo: 2.4, luz: 0.12, contorno: false }));
  // montanhas em duas camadas
  hdMontanhas(P, 112, 34, 30, 70, R('monte', 0.45), 5, R('neve', 0.35));
  hdMontanhas(P, 120, 18, 20, 44, R('monte', 0.2), 9, null);
  P.nevoa(84, 124, HD_LUZ.tarde.nevoa, 0.45);
  // floresta ao longe
  const pinho = { pinho: true, cores: R('pinho', 0.15), tronco: R('tronco', 0.15) };
  hdFloresta(P, 122, -8, W + 8, [R('verde', 0.2), pinho, R('verde', 0.1)], 1, 9, 8, 11);
  // campo
  hdGramado(P, 0, 118, W, H, R('grama'), 4, { mancha: 30, luzFn: (x, y) => (y - 118) / 107 * 0.18 - 0.12 + Math.max(0, 1 - Math.hypot(x - 312, (y - 118) * 2) / 160) * 0.15 });
  P.nevoa(116, 132, HD_LUZ.tarde.nevoa, 0.35, true);
  for (let k = 0; k < 220; k++) {
    const x = r() * W, y = 124 + r() * 100;
    if (Math.hypot((x - cx) / 160, (y - cy) / 58) < 1) continue;
    if (r() < 0.25) hdFlor(P, x, y, ['#ff7a9a', '#ffe36a', '#ffffff', '#c09aff'][k % 4]);
    else hdTufo(P, x, y, 0.8 + (y - 120) / 120, R('grama'), r);
  }
  // árvores nas laterais
  hdBordo(P, 22, 176, 1.25, R('bordo'), R('tronco'), 3);
  hdBordo(P, 380, 182, 1.35, R('bordo'), R('tronco'), 8);
  hdPinheiro(P, 56, 150, 46, R('pinho', 0.05), R('tronco'), 4);
  hdPinheiro(P, 346, 148, 50, R('pinho', 0.05), R('tronco'), 6);
  // estandartes e lanternas em volta da arena
  hdEstandarte(P, 74, 104, 1, '#e2384e');
  hdEstandarte(P, 318, 104, 1, '#3a7ae0');
  hdEstandarte(P, 120, 96, 0.8, '#ffcf3a');
  hdEstandarte(P, 272, 96, 0.8, '#40b860');
  hdLanterna(P, 40, 214, 1.1, R('pedra'), true, hora);
  hdLanterna(P, 362, 216, 1.1, R('pedra'), true, hora);

  // ----- a arena redonda -----
  const ped = R('pedra'), gra = R('grama'), ter = R('terra'), ouro = R('ouro');
  const RX = 152, RY = 54, ALT = 9;
  P.elipse(cx, cy + ALT + 4, RX + 6, RY + 5, [12, 6, 20], 0.4);                 // sombra
  // lateral de pedra em blocos (só aparece embaixo)
  P.elipse(cx, cy + ALT, RX, RY, (x, y) => {
    const a = Math.atan2((y - cy - ALT) / RY, (x - cx) / RX);
    const bl = Math.floor((a + Math.PI) / (Math.PI * 2) * 48), fila = Math.floor((y - cy) / 4.5);
    const j = ((a + Math.PI) / (Math.PI * 2) * 48) % 1;
    let l = 0.22 + hdHash(bl, fila, 3) * 0.22 - Math.abs(Math.cos(a)) * 0.08;
    if (j < 0.08) l = 0.02;
    return hdTomDe(ped, l, x, y);
  });
  // borda de cima (pedra clara em blocos)
  P.elipse(cx, cy, RX, RY, (x, y) => {
    const a = Math.atan2((y - cy) / RY, (x - cx) / RX);
    const t = ((a + Math.PI) / (Math.PI * 2) * 40) % 1;
    let l = 0.55 + hdHash(Math.floor((a + Math.PI) / (Math.PI * 2) * 40), 1, 5) * 0.2 - Math.sin(a) * -0.08;
    if (t < 0.06) l -= 0.3;
    return hdTomDe(ped, l, x, y);
  });
  for (let x = cx - RX + 4; x < cx + RX - 4; x++) {                              // brilho na quina da frente
    const dy = RY * Math.sqrt(1 - ((x - cx) / RX) ** 2);
    P.px(x, cy + dy - 1, ped[6], 0.7);
  }
  // anel de grama com flores
  P.elipse(cx, cy, 144, 49, (x, y) => hdTomDe(gra, 0.5 + (hdFbm(x / 10, y / 5, 21, 2) - 0.5) * 0.6 - (y - cy) / 49 * -0.08, x, y));
  for (let k = 0; k < 160; k++) {
    const a = r() * Math.PI * 2, d = 0.93 + r() * 0.05;
    const x = cx + Math.cos(a) * 144 * d, y = cy + Math.sin(a) * 49 * d;
    if (r() < 0.5) hdFlor(P, x, y, ['#ff7a9a', '#ffe36a', '#ffffff', '#c09aff'][k % 4]); else hdTufo(P, x, y, 0.7, gra, r);
  }
  // trilha de terra batida
  P.elipse(cx, cy, 137, 47, ter[1]);
  P.elipse(cx, cy, 136, 46, (x, y) => {
    const q = Math.hypot((x - cx) / 136, (y - cy) / 46);
    let l = 0.55 + (hdFbm(x / 6, y / 3, 41, 2) - 0.5) * 0.5 - Math.abs(q - 0.93) * 2;
    if (hdHash(x, y, 9) > 0.97) l += 0.3;
    return hdTomDe(ter, l, x, y);
  });
  // gramado de dentro (cortado em faixas)
  P.elipse(cx, cy, 117, 39, gra[1]);
  P.elipse(cx, cy, 116, 38, (x, y) => hdTomDe(gra, 0.5 + (Math.floor((x - cx + 200) / 14) % 2 ? 0.1 : -0.04) + (hdFbm(x / 12, y / 5, 51, 2) - 0.5) * 0.35, x, y));
  // emblema pintado no chão: anel dourado com runas
  for (let t = 0; t < Math.PI * 2; t += 0.004) {
    P.px(cx + Math.cos(t) * 84, cy + 3 + Math.sin(t) * 27, ouro[3], 0.85);
    P.px(cx + Math.cos(t) * 80, cy + 3 + Math.sin(t) * 25.7, '#fff4e0', 0.5);
  }
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, x = cx + Math.cos(a) * 92, y = cy + 3 + Math.sin(a) * 30;
    P.ret(x - 1, y - 1, 3, 3, ouro[2]); P.px(x, y, '#fff4b0');
    P.brilho(x, y, 6, [255, 220, 120], 0.35);
  }
  // pedestal no meio, em três degraus
  [[40, 13, 6], [31, 10, 6], [22, 7, 7]].forEach(([rx, ry, h], k) => {
    const y = cy + 2 - k * 6;
    P.elipse(cx, y + h, rx, ry, (x, yy) => hdTomDe(ped, 0.25 + (x - cx) / rx * -0.12 + hdHash(Math.floor((x - cx + 50) / 6), k, 7) * 0.15, x, yy));
    P.ret(cx - rx, y, rx * 2, h, (x, yy) => hdTomDe(ped, 0.32 + (x - cx) / rx * -0.18 + hdHash(Math.floor((x - cx + 50) / 6), k, 8) * 0.12, x, yy));
    P.elipse(cx, y, rx, ry, (x, yy) => hdTomDe(ped, 0.62 + (x - cx) / rx * -0.08 - (yy - y) / ry * 0.1, x, yy));
    for (let t = 0; t < Math.PI; t += 0.01) P.px(cx + Math.cos(t) * rx, y + Math.sin(t) * ry, ped[5]);
  });
  // círculo dourado no topo do pedestal (onde aparece o treinador da vez)
  const topo = cy + 2 - 12;
  P.elipse(cx, topo, 16, 5, ouro[1]); P.elipse(cx, topo, 14, 4.4, ouro[3]); P.elipse(cx, topo, 11, 3.4, '#fff4c0');
  P.brilho(cx, topo - 4, 40, [255, 220, 140], 0.5, 0.8);
  // postes com corda na borda de trás e dos lados (a frente fica aberta)
  const postes = 20, pos = [];
  for (let k = 0; k < postes; k++) {
    const a = k / postes * Math.PI * 2;
    pos.push({ x: cx + Math.cos(a) * 147, y: cy + Math.sin(a) * 51, ok: Math.sin(a) < 0.45 });
  }
  pos.forEach((p, k) => {
    const q = pos[(k + 1) % postes];
    if (p.ok && q.ok) for (let s = 1; s < 12; s++) { const t = s / 12; P.px(p.x + (q.x - p.x) * t, p.y - 9 + (q.y - p.y) * t + Math.sin(t * Math.PI) * 3, '#f0dca8'); }
  });
  pos.forEach(p => {
    if (!p.ok) return;
    P.ret(p.x - 1, p.y - 11, 3, 12, '#2a1a14'); P.ret(p.x, p.y - 11, 1, 11, '#a06a34');
    P.ret(p.x - 1, p.y - 13, 3, 3, ouro[3]); P.px(p.x, p.y - 13, '#fff4b0');
  });
  // luz do fim de tarde vindo da direita
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = Math.max(0, 0.16 - Math.hypot(x - 330, y - 60) / 1600);
    if (f > 0) P.soma(x, y, [255, 170, 110], f);
  }
  CAR2.fundo = P.url();
  return CAR2.fundo;
}

// ---------- montar a tela ----------
iniciarCarrossel = function () {
  musica('captura');
  tocar('abrir');
  CAR.em3d = false;
  CAR2.hover = -1;
  $('modal').classList.add('car2-on');
  const faiscas = Array.from({ length: 26 }, (_, k) =>
    `<i style="left:${(k * 37) % 100}%;top:${30 + (k * 53) % 65}%;--d:${(k % 7) * 0.7}s;--t:${5 + (k % 5)}s"></i>`).join('');
  abrirModal(`
    <div class="car2-cena" id="car2Cena">
      <div class="car2-fundo" style="background-image:url(${pintarCarrossel2()})"></div>
      <div class="car2-raios"></div>
      <div class="car2-faiscas">${faiscas}</div>
      <div class="car2-vez" id="car2Vez"></div>
      <div id="carAnel" class="car2-anel"></div>
    </div>
    <div class="car2-topo">
      <h2 class="fita fita-grande">Carrossel</h2>
      <p class="car2-sub">Cada treinador leva um Pokémon e o item que ele carrega. <b>Quem tem menos vida escolhe primeiro.</b></p>
    </div>
    <div class="car2-ordem" id="carOrdem"></div>
    <div class="car2-cartao" id="car2Cartao"></div>
    <div class="car2-rodape" id="carRodape"></div>`, 'modal-car2');
  const anel = $('carAnel');
  G.carrossel.opcoes.forEach((o, i) => {
    const L = LINHAS[o.lk];
    const d = document.createElement('button');
    d.className = `car-poke car2-poke c${L.custo}`;
    d.dataset.i = i;
    d.innerHTML = `<div class="car2-aro"></div><div class="car-item-flut">${ico(o.item, 'ico-g')}</div><div class="sombra"></div><div class="spr"></div>
      <div class="car-nome c${L.custo}">${L.formas[0][1]}${ehLenda(o.lk) ? ' ★★' : ''}</div><div class="car-dono"></div>`;
    d.onclick = () => escolherNoCarrossel(i);
    d.onmouseenter = () => { CAR2.hover = i; cartaoCarrossel2(); };
    d.onmouseleave = () => { if (CAR2.hover === i) CAR2.hover = -1; cartaoCarrossel2(); };
    anel.appendChild(d);
  });
  desenharCarrossel();
  cartaoCarrossel2();
  cancelAnimationFrame(CAR.raf);
  CAR.ultimo = performance.now();
  CAR.raf = requestAnimationFrame(girarCarrossel);
  proximoNoCarrossel();
};

// Os Pokémon andam na trilha; quem já tem dono para e fica olhando para a frente
girarCarrossel = function (t) {
  const anel = $('carAnel');
  if (!anel || $('modal').classList.contains('hidden')) return;
  CAR.raf = requestAnimationFrame(girarCarrossel);
  const dt = Math.min(50, t - CAR.ultimo);
  CAR.ultimo = t;
  const devagar = minhaVezCarrossel() ? (CAR2.hover >= 0 ? 0.00003 : 0.0001) : 0.00026;
  CAR.ang += dt * devagar;
  // a cena (1600x900) cobre a tela inteira, seja qual for o formato da janela
  const cena = $('car2Cena'), caixa = cena && cena.parentElement;
  if (caixa) {
    const w = caixa.offsetWidth, h = caixa.offsetHeight, k = Math.max(w / 1600, h / 900);
    const chave = `${w}x${h}`;
    if (cena.dataset.tam !== chave) {
      cena.dataset.tam = chave;
      cena.style.transform = `translate(${(w - 1600 * k) / 2}px, ${(h - 900 * k) / 2 + (h > 900 * w / 1600 ? 0 : 0)}px) scale(${k})`;
    }
  }
  const n = anel.children.length;
  [...anel.children].forEach((d, i) => {
    const a = CAR.ang + (i / n) * Math.PI * 2;
    const p = car2Palco(a);
    d.style.left = p.x + 'px';
    d.style.top = p.y + 'px';
    d.style.zIndex = 10 + Math.round(p.prof * 100);
    d.style.setProperty('--esc', (2.1 + p.prof * 1.1).toFixed(2));
    d.style.setProperty('--luz', (0.78 + p.prof * 0.22).toFixed(2));
    const o = G.carrossel && G.carrossel.opcoes[i];
    if (o) aplicarSprite(d.querySelector('.spr'), LINHAS[o.lk].formas[0][0], o.dono ? 'Idle' : 'Walk', o.dono ? 0 : direcaoPara(-Math.sin(a), Math.cos(a) * 0.35));
  });
};

// Fila dos treinadores, pedestal da vez e rodapé
desenharCarrossel = function () {
  const c = G.carrossel;
  if (!c || !$('carOrdem')) return;
  $('carOrdem').innerHTML = c.ordem.map((P, i) => {
    const pego = c.opcoes.find(o => o.dono === P);
    const est = i < c.vez ? 'foi' : i === c.vez && !carrosselAcabou() ? 'agora' : '';
    const hp = Math.max(0, P.hp);
    return `<div class="car2-tr ${est} ${P.humano ? 'eu' : ''}" data-id="${P.id}">
      <span class="car2-pos">${i + 1}º</span>
      <div class="car2-av"><img class="pix" src="${retratoURL(P.avatar)}" alt=""></div>
      <div class="car2-tr-info"><b>${P.humano ? 'Você' : P.nome}</b>
        <div class="car2-hp"><i style="width:${hp}%"></i><span>${ico('vida')} ${hp}</span></div></div>
      <div class="car2-pegou">${pego ? `<img class="pix" src="${retratoURL(LINHAS[pego.lk].formas[0][0])}" alt="">${ico(pego.item)}` : est === 'agora' ? '<span class="car2-pontos"><i></i><i></i><i></i></span>' : ''}</div>
    </div>`;
  }).join('');
  [...$('carAnel').children].forEach((d, i) => {
    const o = c.opcoes[i];
    d.classList.toggle('pego', !!o.dono);
    d.disabled = !!o.dono || !minhaVezCarrossel();
    d.classList.toggle('escolhivel', !o.dono && minhaVezCarrossel());
    d.querySelector('.car-dono').innerHTML = o.dono ? `<img class="pix" src="${retratoURL(o.dono.avatar)}" alt="">${o.dono.humano ? 'Você' : o.dono.nome}` : '';
  });
  // pedestal: quem está escolhendo agora
  const vez = $('car2Vez');
  if (carrosselAcabou()) vez.innerHTML = '';
  else {
    const P = c.ordem[c.vez];
    vez.innerHTML = `<div class="car2-vez-av ${P.humano ? 'eu' : ''}"><img class="pix" src="${retratoURL(P.avatar)}" alt=""></div>
      <div class="car2-vez-txt">${P.humano ? 'Sua vez!' : `${P.nome} escolhe`}</div>`;
  }
  const rod = $('carRodape');
  if (carrosselAcabou()) {
    rod.innerHTML = '<button class="btn b-grande car2-cont" id="bCont">Continuar</button>';
    $('bCont').onclick = () => { cancelAnimationFrame(CAR.raf); fecharModal(); depoisDaRodada(); };
  } else if (minhaVezCarrossel()) {
    rod.innerHTML = '<div class="car2-msg eu">Escolha um Pokémon: clique nele na trilha</div>';
  } else {
    rod.innerHTML = `<div class="car2-msg">${c.ordem[c.vez].nome} está escolhendo…</div>`;
  }
  cartaoCarrossel2();
};

// Cartão com tudo sobre o Pokémon sob o mouse
function cartaoCarrossel2() {
  const el = $('car2Cartao');
  if (!el || !G.carrossel) return;
  const o = G.carrossel.opcoes[CAR2.hover];
  if (!o) {
    el.className = 'car2-cartao vazio';
    el.innerHTML = `<div class="car2-dica">Passe o mouse num Pokémon para ver o item e os tipos dele.</div>`;
    return;
  }
  const L = LINHAS[o.lk];
  const meus = new Set(todasPecas(G.eu).map(e => e.p.lk));
  const tipos = L.tipos.map(t => {
    const n = [...meus].filter(k => LINHAS[k] && LINHAS[k].tipos.includes(t)).length;
    return `<div class="car2-tipo" style="--tc:${TIPOS[t].cor}">${ico(t)}<b>${TIPOS[t].nome}</b><span>${n ? `você tem ${n}` : 'novo no time'}</span></div>`;
  }).join('');
  const tem = meus.has(o.lk);
  el.className = `car2-cartao c${L.custo}`;
  el.innerHTML = `
    <div class="car2-c-topo">
      <div class="car2-c-arte"><img class="pix" src="${retratoURL(L.formas[0][0])}" alt=""></div>
      <div><div class="car2-c-nome">${L.formas[0][1]}</div>
        <div class="car2-c-sub"><span class="moeda-custo c${L.custo}">${L.custo}</span>${ehLenda(o.lk) ? '<span class="car2-lenda">Lendário · chega com ★★</span>' : tem ? '<span class="car2-tem">Você já tem um</span>' : ''}</div></div>
    </div>
    <div class="car2-tipos">${tipos}</div>
    <div class="car2-c-item">${htmlItem(o.item)}</div>
    ${o.dono ? `<div class="car2-c-dono">Escolhido por <b>${o.dono.humano ? 'você' : o.dono.nome}</b></div>` : ''}`;
}

// Pulo, estrelinhas e o retrato voando até o treinador que escolheu
pularNoCarrossel = function (i) {
  const d = $('carAnel') && $('carAnel').children[i];
  if (!d) return;
  d.classList.remove('pulou'); void d.offsetWidth; d.classList.add('pulou');
  efeitoVitoria(d, 'estrelas', true);
  const o = G.carrossel && G.carrossel.opcoes[i];
  const caixa = d.closest('.modal-car2');
  const alvo = o && o.dono && caixa && caixa.querySelector(`.car2-tr[data-id="${o.dono.id}"]`);
  if (!alvo) return;
  const cr = caixa.getBoundingClientRect(), k = cr.width / caixa.offsetWidth || 1;
  const de = d.getBoundingClientRect(), pa = alvo.getBoundingClientRect();
  const voa = document.createElement('img');
  voa.className = 'pix car2-voa';
  voa.src = retratoURL(LINHAS[o.lk].formas[0][0]);
  voa.style.left = ((de.left + de.width / 2 - cr.left) / k) + 'px';
  voa.style.top = ((de.top + de.height * 0.3 - cr.top) / k) + 'px';
  caixa.appendChild(voa);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    voa.style.left = ((pa.left + pa.width - 34 - cr.left) / k) + 'px';
    voa.style.top = ((pa.top + pa.height / 2 - cr.top) / k) + 'px';
    voa.classList.add('foi');
  }));
  setTimeout(() => {
    voa.remove();
    const novo = caixa.querySelector(`.car2-tr[data-id="${o.dono.id}"]`);
    if (novo) { novo.classList.remove('ganhou'); void novo.offsetWidth; novo.classList.add('ganhou'); }
  }, 700);
};

// ao fechar o modal por qualquer caminho, o fundo escuro normal volta
const _fecharModalCar2 = fecharModal;
fecharModal = function () {
  $('modal').classList.remove('car2-on');
  return _fecharModalCar2();
};
const _abrirModalCar2 = abrirModal;
abrirModal = function (html, classe) {
  if (!String(classe || '').includes('modal-car2')) $('modal').classList.remove('car2-on');
  return _abrirModalCar2(html, classe);
};
