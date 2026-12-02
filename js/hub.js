'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: abertura, login, menu (hub) e perfis
//  - Abertura cinematográfica: câmera descendo pelas camadas do cenário,
//    tarjas de cinema, Pokémon correndo, aves lendárias passando e o
//    emblema do jogo caindo com clarão.
//  - Login: perfis locais (ficam salvos neste navegador).
//  - Menu: Contra Bots, Ranqueada (liberada após 20 partidas completas)
//    e Contra Jogadores (precisa de servidor online; ainda não disponível).
// =====================================================================

const PARTIDAS_PARA_RANQUEADA = 20;
const PDL_POR_LUGAR = [0, 40, 30, 20, 10, -5, -15, -25, -35];
const AVATARES = [25, 1, 4, 7, 133, 52, 152, 155, 158, 252, 255, 258];

// ---------- perfis (localStorage) ----------
const PERFIS = (() => {
  try { return JSON.parse(localStorage.getItem('pac.perfis')) || { lista: [], atual: null }; } catch { return { lista: [], atual: null }; }
})();
let salvarPerfis = () => { try { localStorage.setItem('pac.perfis', JSON.stringify(PERFIS)); } catch {} };
const perfilAtual = () => prepararCosmeticos(PERFIS.lista.find(p => p.id === PERFIS.atual) || null);

function ligaDe(pdl) {
  if (pdl >= 300) return { nome: 'Liga Bola Mestra', ico: 'liga-mestra' };
  if (pdl >= 200) return { nome: 'Liga Ultra Bola', ico: 'liga-ultra' };
  if (pdl >= 100) return { nome: 'Liga Grande Bola', ico: 'liga-grande' };
  return { nome: 'Liga Poké Bola', ico: 'liga-poke' };
}

// Chamado no fim de cada partida completa
function registrarPartida(lugar, modo) {
  const p = perfilAtual();
  if (!p) return null;
  const antes = p.partidas;
  p.partidas++;
  if (lugar === 1) p.vitorias++;
  if (lugar <= 4) p.top4++;
  p.melhor = Math.min(p.melhor || 8, lugar);
  const r = { faltam: Math.max(0, PARTIDAS_PARA_RANQUEADA - p.partidas), liberou: antes < PARTIDAS_PARA_RANQUEADA && p.partidas >= PARTIDAS_PARA_RANQUEADA };
  if (modo === 'ranqueada') {
    r.pdl = PDL_POR_LUGAR[lugar];
    p.pdl = Math.max(0, (p.pdl || 0) + r.pdl);
    p.ranqueadas = (p.ranqueadas || 0) + 1;
  }
  r.liga = ligaDe(p.pdl || 0);
  if (typeof avancarMissoes === 'function') avancarMissoes(p, lugar, G.evolucoesPartida || 0);
  // Fichas Poké: a moeda da loja de cosméticos (a ranqueada paga 50% a mais)
  r.fichas = Math.round(FICHAS_POR_LUGAR[lugar] * (modo === 'ranqueada' ? 1.5 : 1));
  p.fichas = (p.fichas || 0) + r.fichas;
  salvarPerfis();
  return r;
}

// ---------- o emblema do jogo (pixel art) ----------
// Poké Bola com uma torre de xadrez na frente, anel dourado e asas de louro.
// Brasão do jogo (96x96): anel dourado, miolo em tabuleiro de xadrez, rei de xadrez
// dourado com coroa atrás de uma Poké Bola, asas de louro e faixa vermelha com estrelas.
function desenharEmblema() {
  return canvasCena(96, 96, (P) => {
    const T = '#2a1d4a';
    const disco = (cx, cy, r, f) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const c = f(x, y); if (c) P.px(cx + x, cy + y, c); } };
    // asas de louro
    for (let lado of [-1, 1]) for (let k = 0; k < 7; k++) {
      const a = 0.35 + k * 0.27, cx = 48 + lado * Math.cos(a) * 43, cy = 52 + Math.sin(a) * 34 - 14;
      P.elipse(cx, cy, 6, 3, T); P.elipse(cx, cy - 1, 5, 2, k % 2 ? '#5fc05a' : '#3a8a3a'); P.px(cx - lado * 2, cy - 2, '#8adc78');
    }
    // anel dourado com relevo (luz em cima à esquerda)
    disco(48, 44, 38, () => T);
    disco(48, 44, 36, (x, y) => (x + y < -20 ? '#fff2a0' : x + y > 24 ? '#b47a00' : '#ffcf3a'));
    disco(48, 44, 31, () => T);
    // miolo: tabuleiro de xadrez
    disco(48, 44, 30, (x, y) => (((Math.floor((x + 32) / 6) + Math.floor((y + 32) / 6)) % 2) ? '#3a2a7a' : '#5a4aa0'));
    disco(48, 44, 30, (x, y) => (y < -18 && x * x + y * y > 600 ? 'rgba(255,255,255,.12)' : null));
    // rei de xadrez dourado (atrás da bola)
    const ouro = '#ffcf3a', sombra = '#b47a00', luz = '#fff2a0';
    P.ret(37, 8, 22, 4, T); P.ret(46, 2, 4, 10, T); P.ret(43, 4, 10, 4, T);              // cruz
    P.ret(47, 3, 2, 8, ouro); P.ret(44, 5, 8, 2, ouro);
    P.ret(35, 11, 26, 12, T); P.ret(36, 12, 24, 10, ouro); P.ret(52, 12, 8, 10, sombra); P.ret(37, 12, 4, 10, luz);
    [[36, 9], [46, 8], [56, 9]].forEach(([x, y]) => { P.ret(x - 1, y - 1, 6, 5, T); P.ret(x, y, 4, 4, ouro); });
    P.circ(48, 17, 3, T); P.circ(48, 17, 2, '#e2384e'); P.px(47, 16, '#ffb0b8');
    P.ret(38, 22, 20, 4, T); P.ret(39, 23, 18, 2, luz);
    P.ret(40, 26, 16, 14, T); P.ret(41, 26, 14, 14, ouro); P.ret(51, 26, 4, 14, sombra); P.ret(42, 26, 3, 14, luz);
    // Poké Bola na frente
    disco(48, 54, 19, () => T);
    disco(48, 54, 17, (x, y) => (y < -1 ? (x + y < -18 ? '#ff8a9a' : y < -12 ? '#ff5a6a' : '#e2384e') : (x - y > 18 ? '#c8c2d8' : '#f4f0ff')));
    P.ret(31, 52, 35, 4, T);
    disco(48, 54, 6, () => T); disco(48, 54, 4, () => '#ffffff'); disco(48, 54, 2, () => '#d8d2ec');
    P.ret(38, 41, 3, 2, 'rgba(255,255,255,.8)');
    // faixa vermelha com estrelas
    P.ret(14, 74, 68, 12, T);
    P.tri(10, 74, 86, 4, T); P.tri(86, 74, 86, 4, T);
    P.ret(15, 75, 66, 10, '#e2384e'); P.ret(15, 75, 66, 3, '#ff6a7a'); P.ret(15, 83, 66, 2, '#a81c30');
    [26, 37, 48, 59, 70].forEach((x, i) => {
      const c = i === 2 ? '#ffffff' : '#ffcf3a';
      P.px(x, 77, c); P.ret(x - 2, 79, 5, 1, c); P.ret(x - 1, 80, 3, 1, c); P.px(x - 1, 81, c); P.px(x + 1, 81, c);
    });
    // brilhos
    [[12, 18], [84, 14], [88, 46], [8, 50]].forEach(([x, y]) => { P.ret(x - 3, y, 7, 1, '#ffffff'); P.ret(x, y - 3, 1, 7, '#ffffff'); P.px(x, y, '#fff6a0'); });
  });
}
function desenharEmblemaAntigo() {
  return canvasCena(64, 64, (P) => {
    const T = '#2a1d4a';
    // asas de louro
    for (let k = 0; k < 6; k++) {
      const a = 0.55 + k * 0.32;
      [[-1, '#3a8a3a'], [1, '#3a8a3a']].forEach(([lado, c]) => {
        const cx = 32 + lado * Math.cos(a) * 29, cy = 34 + Math.sin(a) * 26 - 6;
        P.elipse(cx, cy, 4, 2, T); P.elipse(cx, cy - 1, 3, 1, k % 2 ? '#5fc05a' : c);
      });
    }
    // anel dourado e Poké Bola
    P.circ(32, 30, 26, T); P.circ(32, 30, 25, '#e0a020'); P.circ(32, 30, 23, '#ffcf3a'); P.circ(32, 30, 21, T);
    P.circ(32, 30, 20, '#f4f0ff');
    for (let y = -20; y <= 0; y++) { const w = Math.round(Math.sqrt(400 - y * y)); P.ret(32 - w, 30 + y, w * 2, 1, y < -14 ? '#ff6a7a' : '#e2384e'); }
    P.ret(12, 29, 40, 3, T);
    P.circ(28, 18, 3, 'rgba(255,255,255,.55)');
    // torre de xadrez dourada
    const g = '#ffcf3a', gs = '#b47a00';
    P.ret(21, 47, 22, 6, T); P.ret(22, 48, 20, 4, g); P.ret(22, 51, 20, 1, gs);
    P.ret(24, 32, 16, 16, T); P.ret(25, 33, 14, 15, g); P.ret(35, 33, 4, 15, gs);
    P.ret(22, 24, 20, 9, T); P.ret(23, 25, 18, 7, g); P.ret(36, 25, 5, 7, gs);
    [[22, 19], [29, 19], [36, 19]].forEach(([x, y]) => { P.ret(x, y, 6, 6, T); P.ret(x + 1, y + 1, 4, 5, g); });
    P.ret(30, 36, 4, 7, T);
  });
}
let EMBLEMA = '';

// ---------- telas ----------
const tela = () => document.getElementById('telas');
function mostrarTela(html, classe) {
  const t = tela();
  t.onclick = null;          // a abertura deixa um clique registrado; cada tela começa limpa
  document.getElementById('game').classList.add('no-hub');   // com o mundo 3D, o HUD da partida some por trás
  t.className = 'tela ' + classe;
  t.innerHTML = html;
  return t;
}
function esconderTelas() {
  const t = tela();
  t.onclick = null;
  t.className = 'hidden';
  t.innerHTML = '';
  document.getElementById('game').classList.remove('no-hub');
}
const mundo3D = () => typeof MUNDO !== 'undefined' && MUNDO.ativo;

// fundo em camadas (o mesmo da página) para as telas do hub
// A clareira do menu (árvore gigante, cachoeira, mesa de xadrez...) no horário real do dia
function horaReal() {
  const h = new Date().getHours();
  return h >= 18 || h < 6 ? (h >= 18 && h < 19 ? 'tarde' : 'noite') : h >= 16 ? 'tarde' : 'dia';
}
// O Santuário do Tabuleiro em pixel art HD-2D (js/hd2d.js)
function camadasHub(hora = horaReal(), atores = '', o = {}) {
  return cenaHubHD(hora, atores, o);
}

function spriteHTML(id, anim = 'Idle', row = 0, extra = '') {
  return `<div class="spr hub-spr ${extra}" data-sid="${id}" data-anim="${anim}" data-row="${row}"></div>`;
}
function ativarSprites(raiz) {
  raiz.querySelectorAll('.hub-spr').forEach(s => aplicarSprite(s, +s.dataset.sid, s.dataset.anim, +s.dataset.row));
}

// ---------- 1. abertura ----------
function abrirAbertura() {
  if (!EMBLEMA) {
    EMBLEMA = desenharEmblema();
    const ic = document.querySelector('link[rel=icon]');
    if (ic) ic.href = EMBLEMA;
  }
  musica('menu');
  const t = mostrarTela(`
    <div class="ab-preto">
      <img class="ab-mini pix" src="${EMBLEMA}" alt="">
      <div class="ab-press">Clique para começar</div>
      <div class="ab-aviso">use fones · som ligado</div>
    </div>`, 'tela-abertura espera');
  t.onclick = () => { t.onclick = null; cinematica(); };
}

// ---------- abertura: a briga no gramado do santuário ----------
// 8 Pokémon caem no campo e brigam; 3 Charmander se fundem num Charizard,
// que levanta voo e varre o campo com uma onda de fogo. Aí surge o título.
function introBatalha() {
  musica('abertura');
  tocar('abrir');
  const t = mostrarTela(`
    <div class="ab-cena ib-cena">${cenaIntroHD()}</div>
    <div class="ib-camada" id="ibCamada"></div>
    <div class="ab-tarja cima"></div><div class="ab-tarja baixo"></div>
    <div class="ib-texto" id="ibTexto"></div>
    <div class="ib-flash" id="ibFlash"></div>
    <button class="btn b-peq papel ab-pular">Pular</button>`, 'tela-abertura intro3d');
  const camada = t.querySelector('#ibCamada');
  const timers = [];
  const depois = (ms, fn) => timers.push(setTimeout(fn, ms));
  let vivo = true, raf = 0;
  // atores: X, Z no mundo (o campo tem centro em 0,0); Y = altura
  const A = (id, X, Z, lado) => {
    const el = document.createElement('div');
    el.className = 'ib-poke';
    el.innerHTML = '<div class="sombra"></div><div class="spr"></div>';
    camada.appendChild(el);
    return { id, X, Z, Y: 8 + Math.random() * 3, vy: 0, lado, el, anim: 'Idle', row: lado === 'nos' ? 4 : 0, vivo: true, chave: '' };
  };
  // cada um numa casa do tabuleiro: nós na frente, eles no fundo
  const nos = [A(4, -2.5, 1.5, 'nos'), A(4, 0, 2.1, 'nos'), A(4, 2.5, 1.5, 'nos'), A(7, -1, 2.6, 'nos')];
  const eles = [A(94, -2.8, -1.6, 'eles'), A(68, -1, -2.3, 'eles'), A(95, 1, -2.3, 'eles'), A(130, 2.8, -1.6, 'eles')];
  const todos = [...nos, ...eles];
  // a perspectiva do tabuleiro pintado (coordenadas do quadro 640x360 → tela)
  const projetar = (X, Y, Z) => {
    const W = UI.largura, H = UI.altura, p = introProjetar(X, Y, Z);
    return { x: p.x / 640 * W, y: p.y / 360 * H, ppu: 50 * p.esc * W / 1600 };
  };
  const pTela = (a) => projetar(a.X, a.Y, a.Z);
  let ultimo = performance.now();
  function quadro() {
    if (!vivo) return;
    raf = requestAnimationFrame(quadro);
    const agora = performance.now(), dt = Math.min(12, (agora - ultimo) / 16.67);
    ultimo = agora;
    todos.forEach(a => {
      if (a.Y > 0 || a.vy) { a.vy -= 0.018 * dt; a.Y = Math.max(0, a.Y + a.vy * dt); if (a.Y === 0 && a.vy < 0) { a.vy = 0; if (!a.pousou) { a.pousou = true; efeitoEm('poeira', pTela(a), 'normal', { dur: 500 }, camada); tocar('impacto'); } } }
      const p = pTela(a), chao = projetar(a.X, 0, a.Z);
      a.el.style.left = p.x + 'px';
      a.el.style.top = p.y + 'px';
      a.el.style.zIndex = Math.round(10 + (a.Z + 5) * 10);
      a.el.style.setProperty('--esc', Math.max(1.6, Math.min(5, p.ppu * (a.grande ? 0.06 : 0.042))).toFixed(2));
      a.el.querySelector('.sombra').style.translate = `0 ${chao.y - p.y}px`;
      const k = a.id + a.anim + a.row;
      if (a.chave !== k) { a.chave = k; aplicarSprite(a.el.querySelector('.spr'), a.id, a.anim, a.row, a.anim === 'Attack'); }
    });
  }
  raf = requestAnimationFrame(quadro);
  todos.forEach((a, i) => { a.Y = 3.5 + i * 0.45; });
  const textoGrande = (txt, cls = '') => {
    const el = t.querySelector('#ibTexto');
    el.className = 'ib-texto on ' + cls; el.textContent = txt;
    setTimeout(() => { el.className = 'ib-texto'; }, 1300);
  };
  depois(900, () => textoGrande('8 treinadores. 1 arena.'));
  // a briga: ataques trocados entre os dois lados
  const TIPO = { 4: 'fogo', 7: 'agua', 94: 'fantasma', 68: 'lutador', 95: 'pedra', 130: 'agua' };
  for (let k = 0; k < 16; k++) depois(1500 + k * 190, () => {
    const atk = todos.filter(a => a.vivo)[Math.floor(Math.random() * 8)];
    if (!atk) return;
    const lista = (atk.lado === 'nos' ? eles : nos).filter(a => a.vivo);
    const alvo = lista[Math.floor(Math.random() * lista.length)];
    if (!alvo) return;
    atk.anim = 'Attack'; atk.row = direcaoPara(alvo.X - atk.X, (alvo.Z - atk.Z) * 0.6);
    setTimeout(() => { atk.anim = 'Idle'; }, 380);
    const pa = pTela(atk), pb = pTela(alvo);
    pa.y -= 30; pb.y -= 30;
    if (k % 3 === 0) { efeitoEm('corte', pb, TIPO[atk.id], { '--rot': '20deg' }, camada); tocar('corte'); }
    else projetil(pa, pb, TIPO[atk.id], k % 4 === 1, null, camada);
    const n = document.createElement('div');
    n.className = 'pop ataque' + (k % 5 === 0 ? ' crit' : '');
    n.textContent = 40 + Math.floor(Math.random() * 90);
    n.style.left = pb.x + 'px'; n.style.top = (pb.y - 30) + 'px';
    camada.appendChild(n);
    setTimeout(() => n.remove(), 800);
  });
  // a fusão: os três Charmander correm para o meio, viram luz e evoluem
  depois(4700, () => {
    textoGrande('3 iguais...', 'ib-amarelo');
    nos.slice(0, 3).forEach((a, i) => { a.anim = 'Walk'; a.row = i === 0 ? 2 : i === 2 ? 6 : 4; a.x0 = a.X; a.z0 = a.Z; });
    const ini = performance.now();
    const correr = () => {
      const k = Math.min(1, (performance.now() - ini) / 700), e = 1 - (1 - k) * (1 - k);
      nos.slice(0, 3).forEach(a => { a.X = a.x0 * (1 - e); a.Z = a.z0 + (1.2 - a.z0) * e; });
      if (k < 1 && vivo) requestAnimationFrame(correr);
    };
    correr();
  });
  depois(5500, () => {
    tocar('evolucao');
    t.querySelector('.ib-runa')?.classList.add('forte');
    nos.slice(0, 3).forEach(a => a.el.classList.add('ib-luz'));
    efeitoEm('onda', pTela(nos[1]), 'fogo', { '--r': '260px', dur: 800 }, camada);
  });
  depois(6300, () => {
    const fl = t.querySelector('#ibFlash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
    nos[0].el.remove(); nos[2].el.remove(); nos[0].vivo = nos[2].vivo = false;
    todos.splice(todos.indexOf(nos[0]), 1); todos.splice(todos.indexOf(nos[2]), 1);
    const z = nos[1];
    z.el.classList.remove('ib-luz'); z.id = 6; z.grande = true; z.anim = 'Idle'; z.row = 4; z.X = 0; z.Z = 1.2;
    textoGrande('...evoluem!', 'ib-amarelo');
    tocar('fanfarra');
  });
  // Charizard levanta voo e varre o campo com fogo
  depois(7300, () => {
    const z = nos[1];
    tocar('lancar');
    z.anim = 'Walk'; z.row = 4;
    const ini = performance.now();
    const voar = () => {
      const k = Math.min(1, (performance.now() - ini) / 600);
      z.Y = Math.sin(k * Math.PI / 2) * 3.2;
      if (k < 1 && vivo) requestAnimationFrame(voar);
    };
    voar();
  });
  depois(8000, () => {
    const z = nos[1];
    z.anim = 'Attack'; z.row = 4;
    tocar('chamas'); tocar('impacto', true);
    const pz = projetar(0, 0, -1.8);
    efeitoEm('onda', pz, 'fogo', { '--r': '1100px', dur: 900 }, camada);
    efeitoEm('explosao', pz, 'fogo', { dur: 700 }, camada);
    t.classList.remove('ib-treme'); void t.offsetWidth; t.classList.add('ib-treme');
    eles.forEach((a, i) => {
      efeitoEm('explosao', pTela(a), 'fogo', { dur: 650 }, camada);
      a.vivo = false; a.vy = 0.32; a.Y = 0.01;
      const ini = performance.now(), x0 = a.X, z0 = a.Z;
      const voa = () => {
        const k = (performance.now() - ini) / 1000;
        a.Z = z0 - k * 7; a.X = x0 + (x0 < 0 ? -3 : 3) * k;
        a.el.style.rotate = (k * 900 * (i % 2 ? 1 : -1)) + 'deg';
        a.el.style.opacity = String(Math.max(0, 1 - k));
        if (k < 1 && vivo) requestAnimationFrame(voa);
      };
      voa();
    });
    nos[3].anim = 'Idle'; nos[3].row = 0; nos[3].vy = 0.25; nos[3].Y = 0.01;
  });
  depois(8700, () => { const z = nos[1]; z.vy = -0.05; z.anim = 'Idle'; z.row = 0; });
  // o título
  depois(9300, () => {
    const fl = t.querySelector('#ibFlash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
    tocar('fanfarra');
    t.insertAdjacentHTML('beforeend', `
      <div class="ib-logo">
        <div class="ab-onda"></div>
        <img class="ib-emblema pix" src="${EMBLEMA}" alt="">
        <div class="logo-txt grande"><span class="l1">POKÉ</span><span class="l2">AUTO CHESS</span></div>
        <div class="fita fita-logo grande">Batalha automática</div>
        <div class="ab-slogan">Monte seu time. Evolua. Seja o último de pé.</div>
        <div class="ab-press">Clique para continuar</div>
      </div>`);
    t.onclick = seguir;
  });
  let foi = false;
  function seguir() {
    if (foi) return;
    foi = true;
    vivo = false;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    t.onclick = null;
    tocar('clique');
    abrirLogin();
  }
  t.querySelector('.ab-pular').onclick = (e) => { e.stopPropagation(); seguir(); };
}

function cinematica() {
  return introBatalha();
}

// ---------- 2. login ----------
function abrirLogin(criando) {
  musica('menu');
  const perfis = PERFIS.lista.slice().sort((a, b) => (b.ultimo || 0) - (a.ultimo || 0));
  if (!perfis.length) criando = true;
  let corpo;
  if (criando) {
    corpo = `
      <div class="lg-novo">
        <div class="lg-parceiro">${spriteHTML(AVATARES[0], 'Idle', 0, 'lg-grande')}<div class="sombra"></div></div>
        <div class="lg-form">
          <div class="rot">Nome do treinador</div>
          <input id="lgNome" maxlength="14" placeholder="Seu nome" autocomplete="off">
          <div class="rot">Parceiro</div>
          <div class="lg-avs">${AVATARES.map((id, i) => `<button class="lg-av ${i ? '' : 'sel'}" data-id="${id}"><img class="pix" src="${retratoURL(id)}" alt=""></button>`).join('')}</div>
          <div class="linha-btn">
            ${perfis.length ? '<button class="btn b-peq papel" id="lgVoltar">Voltar</button>' : ''}
            <button class="btn b-grande" id="lgCriar">Criar treinador</button>
          </div>
          <p class="fraco mini">O perfil fica salvo neste navegador.</p>
        </div>
      </div>`;
  } else {
    corpo = `
      <div class="lg-cartas">${perfis.map((p, i) => `
        <button class="lg-carta" data-id="${p.id}" style="--i:${i}">
          <div class="lg-arte">${spriteHTML(p.avatar, 'Idle', 0)}</div>
          <div class="lg-nome">${p.nome}</div>
          <div class="lg-info">${ico(ligaDe(p.pdl || 0).ico)} ${p.partidas} partidas · ${p.vitorias} vitórias</div>
        </button>`).join('')}
        <button class="lg-carta nova" id="lgNovoBtn" style="--i:${perfis.length}"><div class="lg-mais">+</div><div class="lg-nome">Novo treinador</div></button>
      </div>`;
  }
  const t = mostrarTela(`
    <div class="ab-cena">${camadasHub('dia')}</div>
    <div class="lg-caixa caixa">
      <h2 class="fita fita-grande">${criando ? 'Crie seu treinador' : 'Quem vai jogar?'}</h2>
      ${corpo}
    </div>`, 'tela-login');
  ativarSprites(t);
  if (criando) {
    let avatar = AVATARES[0];
    t.querySelectorAll('.lg-av').forEach(b => b.onclick = () => {
      t.querySelectorAll('.lg-av').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel');
      avatar = +b.dataset.id;
      const s = t.querySelector('.lg-grande');
      aplicarSprite(s, avatar, 'Idle', 0, true);
      const box = t.querySelector('.lg-parceiro');
      box.classList.remove('pula'); void box.offsetWidth; box.classList.add('pula');
      tocar('selecionar');
    });
    const criar = () => {
      const nome = (t.querySelector('#lgNome').value || '').trim();
      if (!nome) { tocar('erro'); t.querySelector('#lgNome').focus(); t.querySelector('#lgNome').classList.add('erro'); return; }
      const p = { id: 'p' + Date.now().toString(36), nome, avatar, partidas: 0, vitorias: 0, top4: 0, pdl: 0, ranqueadas: 0, ultimo: Date.now() };
      PERFIS.lista.push(p);
      PERFIS.atual = p.id;
      salvarPerfis();
      tocar('evolucao');
      entrarComo(p);
    };
    t.querySelector('#lgCriar').onclick = criar;
    t.querySelector('#lgNome').addEventListener('keydown', e => { if (e.key === 'Enter') criar(); e.stopPropagation(); });
    const v = t.querySelector('#lgVoltar');
    if (v) v.onclick = () => { tocar('clique'); abrirLogin(false); };
    setTimeout(() => t.querySelector('#lgNome').focus(), 50);
  } else {
    t.querySelectorAll('.lg-carta[data-id]').forEach(b => b.onclick = () => {
      const p = PERFIS.lista.find(x => x.id === b.dataset.id);
      b.classList.add('escolhida');
      tocar('selecionar');
      setTimeout(() => entrarComo(p), 450);
    });
    t.querySelector('#lgNovoBtn').onclick = () => { tocar('clique'); abrirLogin(true); };
  }
}

function entrarComo(p) {
  p.ultimo = Date.now();
  PERFIS.atual = p.id;
  salvarPerfis();
  abrirMenu();
}

// ---------- 3. menu (hub) ----------
// A clareira ocupa a tela; os modos ficam à esquerda como cartas, a licença no
// canto e um mural de madeira com as estatísticas. Na mesa de xadrez, o seu
// parceiro joga contra um rival sorteado e dois espectadores torcem.
const MENU = { vida: 0 };

function atoresMesa(p) {
  const parceiro = itemCosmetico('parceiro', p.equipado.parceiro).poke;
  const pool = LINHA_KEYS.map(k => LINHAS[k].formas[LINHAS[k].formas.length - 1][0]);
  const rival = pool[Math.floor(Math.random() * pool.length)];
  const plateia = [pool[Math.floor(Math.random() * pool.length)], pool[Math.floor(Math.random() * pool.length)]];
  if (mundo3D()) { MUNDO.atoresMesa([parceiro, rival, plateia[0], plateia[1]]); return ''; }
  const ator = (id, x, y, row, cls, esc) =>
    `<div class="cl-ator ${cls}" style="left:${x}%;top:${y}%;--esc:${esc}" data-id="${id}"><div class="sombra"></div>${spriteHTML(id, 'Idle', row)}</div>`;
  const { x: mx, y: my } = HUB_MESA_PCT;
  return ator(plateia[0], mx - 3.4, my - 0.6, 0, 'plateia', 2.1) + ator(plateia[1], mx + 3.4, my - 0.6, 0, 'plateia', 2.1) +
    ator(parceiro, mx - 6.6, my + 5, 2, 'parceiro', 2.6) + ator(rival, mx + 6.6, my + 5, 6, 'rival', 2.6);
}

// =====================================================================
//  3. MENU (hub) — refeito do zero no padrão do menu do Pokélatro
//  Esquerda: logo e a grade de cartões (Jogar, Loja, Pokédex, Ranqueada,
//  Missões, Contra Jogadores e quatro cartões quadrados) + botões redondos.
//  Direita: licença de treinador e quadros de madeira (Liga, Missões, Hall da Fama).
//  Ao fundo: a clareira 3D com os Pokémon jogando xadrez.
// =====================================================================
const MISSOES = [
  { id: 'jogar', nome: 'Jogue 1 partida completa', meta: 1, premio: 30 },
  { id: 'top4', nome: 'Termine no Top 4', meta: 1, premio: 40 },
  { id: 'evoluir', nome: 'Evolua 5 Pokémon', meta: 5, premio: 35 },
];
const hoje = () => new Date().toISOString().slice(0, 10);
function missoesDoDia(p) {
  if (!p.missoes || p.missoes.dia !== hoje()) p.missoes = { dia: hoje(), prog: { jogar: 0, top4: 0, evoluir: 0 }, pegas: [] };
  return p.missoes;
}
// chamado no fim da partida (registrarPartida) com a colocação e quantas evoluções você fez
function avancarMissoes(p, lugar, evolucoes) {
  const m = missoesDoDia(p);
  m.prog.jogar++;
  if (lugar <= 4) m.prog.top4++;
  m.prog.evoluir += evolucoes || 0;
}

const CONQUISTAS = [
  { nome: 'Primeira partida', desc: 'Complete 1 partida.', ok: (p) => p.partidas >= 1, ico: 'espadas' },
  { nome: 'Campeão', desc: 'Termine em 1º lugar.', ok: (p) => p.vitorias >= 1, ico: 'g-aves' },
  { nome: 'Veterano', desc: 'Complete 10 partidas.', ok: (p) => p.partidas >= 10, ico: 'insignia' },
  { nome: 'Sempre no pódio', desc: 'Fique no Top 4 em 5 partidas.', ok: (p) => p.top4 >= 5, ico: 'estrela' },
  { nome: 'Pronto para a Liga', desc: 'Libere a Ranqueada (20 partidas).', ok: (p) => p.partidas >= PARTIDAS_PARA_RANQUEADA, ico: 'liga-poke' },
  { nome: 'Grande Bola', desc: 'Chegue à Liga Grande Bola.', ok: (p) => (p.pdl || 0) >= 100, ico: 'liga-grande' },
  { nome: 'Ultra Bola', desc: 'Chegue à Liga Ultra Bola.', ok: (p) => (p.pdl || 0) >= 200, ico: 'liga-ultra' },
  { nome: 'Mestre Pokémon', desc: 'Chegue à Liga Bola Mestra.', ok: (p) => (p.pdl || 0) >= 300, ico: 'liga-mestra' },
  { nome: 'Colecionador', desc: 'Tenha 10 cosméticos.', ok: (p) => Object.values(p.colecao || {}).reduce((s, l) => s + l.length, 0) >= 10, ico: 'ficha' },
];

function abrirMenu() {
  const p = perfilAtual();
  if (!p) return abrirLogin();
  clearInterval(UI.timer);
  UI.timer = null;
  musica('menu');
  const liberada = p.partidas >= PARTIDAS_PARA_RANQUEADA;
  const liga = ligaDe(p.pdl || 0);
  const parc = itemCosmetico('parceiro', p.equipado.parceiro);
  const m = missoesDoDia(p);
  const missoesHtml = MISSOES.map(ms => {
    const v = Math.min(ms.meta, m.prog[ms.id] || 0), feita = v >= ms.meta, pega = m.pegas.includes(ms.id);
    return `<div class="mn3-missao ${feita ? 'feita' : ''} ${pega ? 'pega' : ''}">
      <span class="mn3-check">${pega ? '✓' : ''}</span>
      <div class="mn3-mt"><b>${ms.nome}</b><div class="mn3-barra"><i style="width:${v / ms.meta * 100}%"></i></div></div>
      ${feita && !pega ? `<button class="btn b-peq mn3-resgatar" data-id="${ms.id}">${ico('ficha')} ${ms.premio}</button>` : `<span class="mn3-prog">${v}/${ms.meta}</span>`}
    </div>`;
  }).join('');
  const fama = PERFIS.lista.slice().map(prepararCosmeticos).sort((a, b) => (b.vitorias - a.vitorias) || ((b.pdl || 0) - (a.pdl || 0)) || (b.top4 - a.top4)).slice(0, 3);
  const famaHtml = fama.map((f, i) => `<div class="mn3-fama ${f.id === p.id ? 'eu' : ''}"><span class="mn3-pos p${i + 1}">${i + 1}</span>
    <img class="pix" src="${retratoURL(f.avatar)}" alt=""><b>${f.nome}</b><span class="mn3-fv">${f.vitorias} ${ico('estrela')}</span></div>`).join('');
  const conq = CONQUISTAS.filter(c => c.ok(p)).length;
  const t = mostrarTela(`
    <div class="ab-cena">${camadasHub(horaReal(), atoresMesa(p))}</div>
    <div class="mn3-veu"></div>

    <div class="mn3-esq">
      <div class="mn3-logo">
        <img class="pix" src="${EMBLEMA}" alt="">
        <div><div class="logo-txt grande"><span class="l1">POKÉ</span><span class="l2">AUTO CHESS</span></div>
        <div class="fita fita-logo">Batalha automática</div></div>
      </div>

      <div class="mn3-grade">
        <button class="mn3-tile t-jogar" id="mBots">
          <div class="mn3-medalha"><img class="pix" src="${retratoURL(parc.poke)}" alt=""></div>
          <div class="mn3-txt"><div class="mn3-t">Jogar</div><div class="mn3-d">Contra 7 treinadores de Kanto</div></div>
          <div class="mn3-pokebola"></div>
        </button>
        <div class="mn3-pilha">
          <button class="mn3-tile t-loja" id="mLoja"><div class="mn3-mini">${ico('ficha')}</div><div class="mn3-txt"><div class="mn3-t">Loja</div><div class="mn3-d">${p.fichas} Fichas</div></div></button>
          <button class="mn3-tile t-dex" id="mDex"><div class="mn3-mini">${ico('pokebola') || ico('liga-poke')}</div><div class="mn3-txt"><div class="mn3-t">Pokédex</div><div class="mn3-d">${LINHA_KEYS.length} famílias</div></div></button>
        </div>
        <button class="mn3-tile t-rank ${liberada ? '' : 'bloq'}" id="mRank">
          <div class="mn3-grande-ico">${ico(liga.ico)}</div>
          <div class="mn3-t">Ranqueada</div>
          <div class="mn3-d">${liberada ? `${liga.nome}<br>${p.pdl || 0} pontos` : `Libera com ${PARTIDAS_PARA_RANQUEADA} partidas`}</div>
          ${liberada ? '' : `<div class="mn3-prog-r"><i style="width:${Math.min(100, p.partidas / PARTIDAS_PARA_RANQUEADA * 100)}%"></i><span>${p.partidas}/${PARTIDAS_PARA_RANQUEADA}</span></div><div class="mn3-cad">${ico('cadeado')}</div>`}
        </button>

        <button class="mn3-tile t-evento" id="mOnline">
          <div class="mn3-mini grande">${ico('g-mews')}</div>
          <div class="mn3-txt"><div class="mn3-rot">Em breve</div><div class="mn3-t">Contra Jogadores</div><div class="mn3-d">Partidas online com outros treinadores</div></div>
        </button>
        <button class="mn3-tile t-missoes" id="mMissoes">
          <div class="mn3-txt"><div class="mn3-t">Missões</div><div class="mn3-d">${MISSOES.filter(ms => (m.prog[ms.id] || 0) >= ms.meta).length}/${MISSOES.length} do dia</div></div>
          <div class="mn3-bolinhas">${MISSOES.map(ms => `<i class="${m.pegas.includes(ms.id) ? 'ok' : (m.prog[ms.id] || 0) >= ms.meta ? 'pronta' : ''}"></i>`).join('')}</div>
        </button>

        <div class="mn3-quadrados">
          <button class="mn3-sq" id="mColecao"><span>${ico('estrela')}</span><b>Coleção</b><i>${Object.values(p.colecao).reduce((s, l) => s + l.length, 0)} itens</i></button>
          <button class="mn3-sq" id="mConq"><span>${ico('insignia')}</span><b>Conquistas</b><i>${conq}/${CONQUISTAS.length}</i></button>
          <button class="mn3-sq" id="mFama"><span>${ico('coroa') || ico('g-lance')}</span><b>Hall da Fama</b><i>${PERFIS.lista.length} treinadores</i></button>
          <button class="mn3-sq" id="mTroca2"><span>${ico('g-iniciais')}</span><b>Treinadores</b><i>trocar perfil</i></button>
        </div>
      </div>

      <div class="mn3-redondos">
        <button class="mn3-red" id="mSom"><span>${ico('sino')}</span>Opções</button>
        <button class="mn3-red" id="mComo"><span>${ico('estrela')}</span>Como jogar</button>
        <button class="mn3-red" id="mAbertura"><span>${ico('carrossel')}</span>Abertura</button>
        <button class="mn3-red" id="mCreditos"><span>${ico('g-aves')}</span>Créditos</button>
      </div>
    </div>

    <div class="mn3-licenca">
      <div class="mn3-lic-rot">Licença de treinador</div>
      <img class="pix" src="${retratoURL(p.avatar)}" alt="">
      <b>${p.nome}</b>
      <span class="mn3-chip" title="${liga.nome}">${ico(liga.ico)}</span>
      <span class="mn3-chip" title="Fichas Poké">${ico('ficha')} ${p.fichas}</span>
      <span class="mn3-chip" title="Vitórias">${ico('estrela')} ${p.vitorias}</span>
      <button class="btn b-peq mn3-troca" id="mTroca">⇄ Trocar treinador</button>
    </div>

    <div class="mn3-dir">
      <div class="mn3-madeira">
        <div class="mn3-placa">${ico(liga.ico)} <div><div class="mn3-pr">Liga Pokémon</div><b>${liberada ? liga.nome : 'Treinamento'}</b><div class="mn3-pr">${liberada ? `${p.pdl || 0} pontos de liga` : `${p.partidas}/${PARTIDAS_PARA_RANQUEADA} partidas até a Ranqueada`}</div></div></div>
        <div class="mn3-papel">
          <div class="mn3-pt">${ico('insignia')} Missões do dia</div>
          ${missoesHtml}
          <div class="mn3-rodape">Novas missões amanhã</div>
        </div>
      </div>
      <div class="mn3-madeira menor">
        <div class="mn3-pt claro">${ico('estrela')} Hall da Fama <span>mais vitórias</span></div>
        <div class="mn3-papel">${famaHtml || '<p class="mn3-vazio">Ninguém ainda. Seja o primeiro!</p>'}</div>
      </div>
    </div>

    <div class="mn3-legal">Criado por <b>Victor Lobo</b> · Fan-game não oficial e sem fins lucrativos. Pokémon © Nintendo, Creatures, GAME FREAK. Sprites: PMD SpriteCollab e PokéSprite.</div>`, 'tela-menu tela-menu3');
  ativarSprites(t);
  const jogar = (modo) => {
    tocar('enviar');
    clearInterval(MENU.vida);
    esconderTelas();
    comecarPartida(modo);
    G.eu.nome = p.nome;
    G.eu.avatar = p.avatar;
    renderTudo();
  };
  const sair = () => clearInterval(MENU.vida);
  const ligar = (id, fn) => { const b = t.querySelector('#' + id); if (b) b.onclick = fn; };
  ligar('mBots', () => jogar('normal'));
  ligar('mRank', () => {
    if (!liberada) { tocar('erro'); avisoMenu(`Jogue mais ${PARTIDAS_PARA_RANQUEADA - p.partidas} partidas completas para liberar a Ranqueada.`); return; }
    jogar('ranqueada');
  });
  ligar('mLoja', () => { tocar('abrir'); sair(); abrirLoja(); });
  ligar('mColecao', () => { tocar('abrir'); sair(); abrirLoja(); });
  ligar('mDex', () => { tocar('abrir'); sair(); abrirPokedex(); });
  ligar('mConq', () => { tocar('abrir'); sair(); abrirConquistas(); });
  ligar('mFama', () => { tocar('abrir'); sair(); abrirHallDaFama(); });
  ligar('mMissoes', () => { tocar('clique'); t.querySelector('.mn3-dir .mn3-papel')?.classList.add('destaque'); setTimeout(() => t.querySelector('.mn3-dir .mn3-papel')?.classList.remove('destaque'), 1200); });
  ligar('mOnline', () => { tocar('erro'); avisoMenu('Partidas online precisam de um servidor. Ainda não está disponível.'); });
  ligar('mComo', () => { tocar('clique'); mostrarComoJogar(); });
  ligar('mSom', () => { tocar('clique'); abrirOpcoesSom(); });
  ligar('mCreditos', () => { tocar('clique'); abrirCreditos(); });
  ligar('mTroca', () => { tocar('clique'); sair(); abrirLogin(false); });
  ligar('mTroca2', () => { tocar('clique'); sair(); abrirLogin(false); });
  ligar('mAbertura', () => { tocar('clique'); sair(); cinematica(); });
  t.querySelectorAll('.mn3-resgatar').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    const ms = MISSOES.find(x => x.id === b.dataset.id);
    if (!ms || m.pegas.includes(ms.id)) return;
    m.pegas.push(ms.id);
    p.fichas += ms.premio;
    salvarPerfis();
    tocar('captura');
    efeitoVitoria(b.closest('.mn3-missao'), 'estrelas', true);
    setTimeout(abrirMenu, 700);
  });
  // os Pokémon da mesa (3D) pulam de vez em quando
  clearInterval(MENU.vida);
  MENU.vida = setInterval(() => {
    if (!t.isConnected || !t.classList.contains('tela-menu')) { clearInterval(MENU.vida); return; }
    if (mundo3D()) MUNDO.pularAtor(Math.floor(Math.random() * 4));
  }, 1700);
}

// ---------- telas secundárias do menu ----------
function telaSecundaria(titulo, corpo, classe = '') {
  const t = mostrarTela(`
    <div class="ab-cena escura">${camadasHub(horaReal())}</div>
    <div class="lj-caixa caixa sec-caixa ${classe}">
      <div class="lj-topo"><button class="btn b-peq papel" id="secVoltar">‹ Voltar</button><h2 class="fita fita-grande">${titulo}</h2><span></span></div>
      <div class="sec-corpo">${corpo}</div>
    </div>`, 'tela-loja tela-sec');
  t.querySelector('#secVoltar').onclick = () => { tocar('clique'); abrirMenu(); };
  ativarSprites(t);
  return t;
}

function abrirPokedex() {
  const cartas = LINHA_KEYS.map((k, i) => {
    const L = LINHAS[k];
    const formas = L.formas.filter((f, j) => j === 0 || f[0] !== L.formas[j - 1][0]);
    return `<div class="dex-carta c${L.custo} t-${L.tipos[0]}" style="--i:${i}">
      <div class="moeda-custo c${L.custo}">${L.custo}</div>
      <div class="dex-formas">${formas.map(f => `<div class="dex-f"><img class="pix" src="${retratoURL(f[0])}" alt=""><span>${f[1]}</span></div>`).join('<i>›</i>')}</div>
      <div class="dex-tipos">${chipsTipos(L.tipos)}</div>
      <div class="dex-hab"><b>${L.hab.nome}</b> ${textoHab(L, 1)}</div>
      ${gruposDe(k).length ? `<div class="dex-grupos">${gruposDe(k).map(g => `<span title="${GRUPOS[g].nome}">${ico('g-' + g)}</span>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
  telaSecundaria('Pokédex', `<p class="lj-catdesc">Todas as famílias da loja, com as evoluções, os tipos, a habilidade e os grupos especiais.</p><div class="dex-grade">${cartas}</div>`);
}

function abrirConquistas() {
  const p = perfilAtual();
  const lista = CONQUISTAS.map((c, i) => `<div class="conq ${c.ok(p) ? 'ok' : ''}" style="--i:${i}">
    <div class="conq-ico">${ico(c.ico)}</div><div><b>${c.nome}</b><div>${c.desc}</div></div><span>${c.ok(p) ? '✓' : ''}</span></div>`).join('');
  telaSecundaria('Conquistas', `<div class="conq-grade">${lista}</div>`);
}

function abrirHallDaFama() {
  const lista = PERFIS.lista.slice().map(prepararCosmeticos).sort((a, b) => (b.vitorias - a.vitorias) || ((b.pdl || 0) - (a.pdl || 0)) || (b.top4 - a.top4));
  const linhas = lista.map((f, i) => `<div class="fama-linha p${Math.min(4, i + 1)}" style="--i:${i}">
    <span class="mn3-pos p${i + 1}">${i + 1}</span><img class="pix" src="${retratoURL(f.avatar)}" alt="">
    <b>${f.nome}</b><span>${ico(ligaDe(f.pdl || 0).ico)} ${f.pdl || 0}</span><span>${f.vitorias} vitórias</span><span>${f.top4} top 4</span><span>${f.partidas} partidas</span></div>`).join('');
  telaSecundaria('Hall da Fama', `<div class="fama-lista">${linhas || '<p>Ninguém jogou ainda.</p>'}</div>`);
}

function abrirCreditos() {
  abrirModal(`
    <h2 class="fita fita-grande">Créditos</h2>
    <div class="como">
      <p><b>Poké Auto Chess</b>, um auto chess de Pokémon criado por <b>Victor Lobo</b>.</p>
      <p>Sprites dos Pokémon: PMD SpriteCollab. Ícones de itens: PokéSprite (msikma).</p>
      <p>Visual inspirado no Pokélatro e no PokéBonk. Cenários pintados em pixel art HD-2D.</p>
      <p class="fraco">Fan-game não oficial e sem fins lucrativos. Pokémon © Nintendo, Creatures, GAME FREAK.</p>
      <p class="kofi-cred">Gostou do jogo? Se quiser apoiar, fique à vontade: ${typeof linkKofi === 'function' ? linkKofi('ko-fi.com/victorlobo') : '<a href="https://ko-fi.com/victorlobo" target="_blank" rel="noopener noreferrer">ko-fi.com/victorlobo</a>'}</p>
    </div>
    <button class="btn b-grande" id="bOkCred">Fechar</button>`);
  $('bOkCred').onclick = () => fecharModal();
}
function pularAtor(a) { a.classList.remove('pula'); void a.offsetWidth; a.classList.add('pula'); }

function avisoMenu(msg) {
  const t = tela();
  t.querySelector('.mn-aviso')?.remove();
  const d = document.createElement('div');
  d.className = 'mn-aviso';
  d.textContent = msg;
  t.appendChild(d);
  setTimeout(() => d.remove(), 2800);
}

// ---------- 4. loja de cosméticos ----------
const LOJA = { cat: 'parceiro' };

function previaCosmetico(cat, c) {
  if (cat === 'parceiro') return `<div class="lj-prev lj-parc"><div class="sombra"></div>${spriteHTML(c.poke, 'Idle', 0)}</div>`;
  if (cat === 'tabuleiro') {
    const A = artesCena('dia', c.id);
    return `<div class="lj-prev lj-tab" style="background-image:url(${A.fundo}),url(${A.ceu})"></div>`;
  }
  if (cat === 'banco') {
    const A = artesCena('dia', 'clareira', c.id);
    return `<div class="lj-prev lj-banco" style="background-image:url(${A.banco})">${spriteHTML(25, 'Idle', 1)}</div>`;
  }
  return `<div class="lj-prev lj-vit" data-efeito="${c.id}"><span>Passe o mouse</span></div>`;
}

function abrirLoja() {
  const p = perfilAtual();
  musica('captura');
  const cats = CATEGORIAS.map(c => `<button class="lj-aba ${LOJA.cat === c.id ? 'on' : ''}" data-cat="${c.id}">${c.nome}</button>`).join('');
  const catInfo = CATEGORIAS.find(c => c.id === LOJA.cat);
  const itens = COSMETICOS[LOJA.cat].map((c, i) => {
    const tem = p.colecao[LOJA.cat].includes(c.id);
    const eq = p.equipado[LOJA.cat] === c.id;
    const botao = eq ? '<button class="btn b-peq lj-eq" disabled>Equipado</button>'
      : tem ? `<button class="btn b-peq b-azul lj-equipar" data-id="${c.id}">Equipar</button>`
      : c.passe ? `<button class="btn b-peq lj-passe" disabled>Passe · nível ${c.passe}</button>`
        : `<button class="btn b-peq lj-comprar ${p.fichas < c.preco ? 'caro' : ''}" data-id="${c.id}">${ico('ficha')} ${c.preco}</button>`;
    const desc = c.desc || (TEMAS[c.id] && LOJA.cat === 'tabuleiro' ? TEMAS[c.id].desc : '');
    return `<div class="lj-item ${eq ? 'equipado' : ''} ${tem ? 'tem' : ''}" style="--i:${i}">
      ${previaCosmetico(LOJA.cat, c)}
      <div class="lj-nome">${c.nome}</div>
      ${desc ? `<div class="lj-desc">${desc}</div>` : ''}
      ${botao}
    </div>`;
  }).join('');
  const jaNaLoja = tela().classList.contains('tela-loja');   // trocar de aba não repete a animação de entrada
  const t = mostrarTela(`
    <div class="ab-cena escura">${camadasHub(horaReal())}</div>
    <div class="lj-caixa caixa ${jaNaLoja ? 'sem-anim' : ''}">
      <div class="lj-topo">
        <button class="btn b-peq papel" id="ljVoltar">‹ Voltar</button>
        <h2 class="fita fita-grande">Loja de Cosméticos</h2>
        <div class="lj-carteira">${ico('ficha')} <b>${p.fichas}</b> <span>Fichas Poké</span></div>
      </div>
      <div class="lj-abas">${cats}</div>
      <p class="lj-catdesc">${catInfo.desc} <span class="fraco">Ganhe Fichas jogando: quanto melhor a colocação, mais Fichas (a ranqueada paga 50% a mais).</span></p>
      <div class="lj-grade">${itens}</div>
    </div>`, 'tela-loja');
  ativarSprites(t);
  t.querySelector('#ljVoltar').onclick = () => { tocar('clique'); abrirMenu(); };
  t.querySelectorAll('.lj-aba').forEach(b => b.onclick = () => { tocar('carta'); LOJA.cat = b.dataset.cat; abrirLoja(); });
  t.querySelectorAll('.lj-equipar').forEach(b => b.onclick = () => {
    p.equipado[LOJA.cat] = b.dataset.id;
    salvarPerfis();
    tocar('selecionar');
    abrirLoja();
  });
  t.querySelectorAll('.lj-comprar').forEach(b => b.onclick = () => {
    const c = itemCosmetico(LOJA.cat, b.dataset.id);
    if (p.fichas < c.preco) { tocar('erro'); return; }
    p.fichas -= c.preco;
    p.colecao[LOJA.cat].push(c.id);
    p.equipado[LOJA.cat] = c.id;
    salvarPerfis();
    tocar('captura');
    abrirLoja();
    const card = [...tela().querySelectorAll('.lj-item')].find(x => x.querySelector('.lj-nome').textContent === c.nome);
    if (card) { card.classList.add('comprado'); efeitoVitoria(card, 'estrelas', true); }
  });
  // prévia dos efeitos de vitória ao passar o mouse
  t.querySelectorAll('.lj-vit').forEach(v => v.addEventListener('mouseenter', () => efeitoVitoria(v, v.dataset.efeito, true)));
}

// ---------- efeitos de vitória ----------
// Partículas por cima de um container (a arena, ou a prévia pequena na loja).
function efeitoVitoria(box, tipo, pequeno) {
  if (!box) return;
  const camada = document.createElement('div');
  camada.className = 'vit-camada' + (pequeno ? ' pequeno' : '');
  box.appendChild(camada);
  const W = box.clientWidth || 900, H = box.clientHeight || 500;
  const n = pequeno ? 18 : 60;
  const add = (cls, estilo) => {
    const d = document.createElement('i');
    d.className = cls;
    Object.entries(estilo).forEach(([k, v]) => { if (k.startsWith('--')) d.style.setProperty(k, v); else d.style[k] = v; });
    camada.appendChild(d);
    return d;
  };
  const cores = ['#ff5a6a', '#ffcf3a', '#5fe07a', '#5aa0ff', '#c07ae8', '#ffffff'];
  const r = Math.random;
  if (tipo === 'confete') for (let k = 0; k < n; k++) add('vt-confete', { left: r() * 100 + '%', background: cores[k % cores.length], animationDelay: r() * 0.6 + 's', animationDuration: 1.6 + r() * 1.2 + 's', '--rot': r() * 720 + 'deg' });
  if (tipo === 'estrelas') for (let k = 0; k < n; k++) add('vt-estrela', { left: '50%', top: '45%', '--dx': (r() - 0.5) * W * 1.1 + 'px', '--dy': (r() - 0.6) * H * 1.1 + 'px', animationDelay: r() * 0.3 + 's' });
  if (tipo === 'pokebolas') for (let k = 0; k < n * 0.6; k++) add('vt-bola', { left: r() * 95 + '%', animationDelay: r() * 0.9 + 's', animationDuration: 1.2 + r() * 0.8 + 's' });
  if (tipo === 'fogos') for (let f = 0; f < (pequeno ? 2 : 6); f++) {
    const cx = 15 + r() * 70, cy = 15 + r() * 40, c = cores[f % 5], at = f * 0.35;
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * Math.PI * 2, d = (pequeno ? 40 : 110) * (0.7 + r() * 0.3);
      add('vt-faisca', { left: cx + '%', top: cy + '%', background: c, boxShadow: `0 0 6px ${c}`, '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px', animationDelay: at + 's' });
    }
  }
  if (tipo === 'arcoiris') { add('vt-arco', {}); for (let k = 0; k < n * 0.6; k++) add('vt-estrela', { left: 10 + r() * 80 + '%', top: 20 + r() * 50 + '%', '--dx': '0px', '--dy': '-40px', animationDelay: 0.3 + r() * 0.8 + 's' }); }
  if (tipo === 'raios') { add('vt-flash', {}); for (let k = 0; k < (pequeno ? 3 : 7); k++) add('vt-raio', { left: 8 + r() * 84 + '%', animationDelay: k * 0.15 + 's' }); }
  setTimeout(() => camada.remove(), 3200);
}
