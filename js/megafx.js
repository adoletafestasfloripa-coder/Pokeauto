'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: efeito de Mega Evolução e aviso para todos
//  · Quando VOCÊ Mega Evolui: cena própria (5 s). A Megapedra sobe e
//    brilha, quatro orbes de energia giram em espiral até o Pokémon, ele
//    vira silhueta dentro de um cristal de luz, o cristal estoura em
//    estilhaços e a forma Mega aparece com o emblema girando atrás e a
//    lista do que ela ganha na luta.
//  · Quando QUALQUER treinador Mega Evolui: faixa no topo da tela para
//    todo mundo ver, aviso ao lado do retrato no lobby e os bots reagem.
// =====================================================================

G.megaAnuncios = [];

// quem é o dono de uma peça
const donoDaPeca = (p) => G.jogadores.find(P => todasPecas(P).some(e => e.p === p));

// Toda Mega Evolução (sua ou de bot) vira aviso para todos
const _megaEvoluirFx = megaEvoluir;
megaEvoluir = function (p) {
  const P = donoDaPeca(p);
  const L = LINHAS[p.lk];
  _megaEvoluirFx(p);
  if (!P || !L) return;
  G.megaAnuncios.push({ id: P.id, nome: P.nome, humano: !!P.humano, avatar: P.avatar, de: L.formas[2], para: L.formas[3], tipo: L.tipos[0] });
  G.avisos.push({ id: P.id, de: L.formas[2], para: L.formas[3], star: 4, mega: true });
};

// ---------- faixa no topo para todos os treinadores ----------
UI.megaFila = [];
function mostrarMegaAnuncios() {
  if (!G.megaAnuncios || !G.megaAnuncios.length) return;
  UI.megaFila.push(...G.megaAnuncios.splice(0));
  if (!UI.megaFaixa) proximaMegaFaixa();
}
function proximaMegaFaixa() {
  // a sua faixa espera a cena da Mega Evolução terminar
  if (UI.megaFila[0] && UI.megaFila[0].humano && UI.evoluindo) { UI.megaFaixa = setTimeout(proximaMegaFaixa, 500); return; }
  const a = UI.megaFila.shift();
  if (!a) { UI.megaFaixa = null; return; }
  const d = document.createElement('div');
  d.className = 'mega-faixa' + (a.humano ? ' minha' : '');
  d.innerHTML = `
    <div class="mf-arco"></div>
    <img class="pix mf-tr" src="${retratoURL(a.avatar)}" alt="">
    <div class="mf-txt">
      <div class="mf-rot">${ico('megapedra')} MEGA EVOLUÇÃO</div>
      <div><b>${a.humano ? 'Você' : a.nome}</b> Mega Evoluiu ${a.de[1]} para <b class="mf-mega">${a.para[1]}</b>!</div>
    </div>
    <img class="pix mf-poke" src="${retratoURL(a.para[0])}" alt="">`;
  $('notifs').appendChild(d);
  UI.megaFaixa = d;
  if (!a.humano) tocar('fanfarra');
  // os outros treinadores reagem
  if (typeof falaBot === 'function') {
    const rivais = G.jogadores.filter(P => !P.humano && P.id !== a.id && P.hp > 0);
    const frases = ['Uau, um Mega!', 'Isso vai doer…', 'Preciso de uma Megapedra!', 'Que poder!', 'Olha esse Mega!'];
    rivais.sort(() => Math.random() - 0.5).slice(0, 2).forEach((P, k) =>
      setTimeout(() => { try { falaBot(P, frases[aleat(frases.length)]); } catch {} }, 700 + k * 600));
  }
  setTimeout(() => d.classList.add('sai'), 3800);
  setTimeout(() => { d.remove(); proximaMegaFaixa(); }, 4300);
}
const _renderTudoMega = renderTudo;
renderTudo = function () {
  const r = _renderTudoMega.apply(this, arguments);
  mostrarMegaAnuncios();
  return r;
};

// aviso ao lado do retrato: com a cara de Mega
const _criarAvisoMega = criarAviso;
criarAviso = function (av) {
  _criarAvisoMega(av);
  if (!av.mega) return;
  const d = $('notifs').lastElementChild;
  if (!d || !d.classList.contains('aviso-evo')) return;
  d.classList.add('mega');
  const sub = d.querySelector('.ae-sub');
  if (sub) sub.textContent = 'Mega Evoluiu!';
  const st = d.querySelector('.st');
  if (st) st.innerHTML = ico('megapedra');
};

// ---------- a cena da sua Mega Evolução ----------
const _tocarEvolucoesMega = tocarEvolucoes;
tocarEvolucoes = function () {
  if (UI.evoluindo) return;
  if (G.evolucoes[0] && G.evolucoes[0].mega) return tocarMegaEvolucao(G.evolucoes.shift());
  return _tocarEvolucoesMega();
};

function tocarMegaEvolucao(ev) {
  UI.evoluindo = true;
  UI.brilho = UI.brilho || {};
  const lk = Object.keys(LINHAS).find(k => LINHAS[k].formas[3] === ev.para || LINHAS[k].formas[3][1] === ev.para[1]);
  const L = lk && LINHAS[lk];
  const tipo = L ? L.tipos[0] : null;
  const custom = ev.de[0] === ev.para[0];
  const cores = ['#ff6aa0', '#ffd84a', '#6ae0ff', '#c08aff'];
  const box = document.createElement('div');
  box.className = 'mega-cena' + (custom ? ' custom' : '');
  box.innerHTML = `
    <div class="mc-raios"></div>
    <div class="mc-pedra">${ico('megapedra', 'ico-g')}</div>
    <div class="mc-feixe"></div>
    <div class="mc-palco">
      <div class="mc-emblema"><div class="mc-anel"></div>${ico('megapedra', 'ico-g')}</div>
      ${cores.map((c, k) => `<i class="mc-orbe" style="--c:${c};--k:${k}"></i>`).join('')}
      <div class="spr mc-de"></div>
      <div class="spr mc-para"></div>
      <div class="mc-cristal"></div>
      ${Array.from({ length: 14 }, (_, k) => `<i class="mc-caco" style="--a:${k * 360 / 14 + (k % 3) * 9}deg;--c:${cores[k % 4]};--s:${0.7 + (k % 3) * 0.3}"></i>`).join('')}
    </div>
    <div class="mc-flash"></div>
    <div class="mc-txt">
      <div class="mc-titulo">MEGA EVOLUÇÃO!</div>
      <div class="mc-nomes">${ev.de[1]} <span>➜</span> <b>${ev.para[1]}</b></div>
      <div class="mc-bonus">
        <span>${ico('vida')} Muito mais forte</span>
        <span>${ico('escudo') || ''} Não pode ser atordoado</span>
        <span>${ico('mana') || ''} +40 de mana</span>
        ${tipo && TIPOS[tipo] ? `<span style="--tc:${TIPOS[tipo].cor}">${ico(tipo)} Aura Mega: aliados ${TIPOS[tipo].nome} +20%</span>` : ''}
      </div>
    </div>`;
  aplicarSprite(box.querySelector('.mc-de'), ev.de[0], 'Idle', 0);
  aplicarSprite(box.querySelector('.mc-para'), ev.para[0], 'Idle', 0);
  $('tabuleiro').appendChild(box);
  tocar('abrir');
  setTimeout(() => tocar('selecionar'), 700);
  setTimeout(() => tocar('selecionar'), 1300);
  setTimeout(() => tocar('captura'), 2950);
  setTimeout(() => tocar('fanfarra'), 3150);
  setTimeout(() => {
    UI.brilho[ev.uid] = Date.now();
    box.classList.add('sai');
    setTimeout(() => {
      box.remove();
      UI.evoluindo = false;
      renderTabuleiro();
      renderBanco();
      tocarEvolucoes();
    }, 400);
  }, 6200);
}
