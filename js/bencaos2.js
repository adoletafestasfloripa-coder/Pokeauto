'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: tela de escolha das Bênçãos
//  Tela cheia por cima da arena: três cartas descem uma de cada vez,
//  cada uma com a categoria (cor), quando o efeito vale, um pedestal
//  pintado em pixel art com o ícone e a descrição. Cada carta pode ser
//  trocada uma vez (como no TFT). Dá para espiar o próprio time antes
//  de escolher.
// =====================================================================

const BEN_CAT = {
  economia: { nome: 'Economia', cor: '#ffcf3a', ico: 'ouro' },
  itens:    { nome: 'Itens',    cor: '#4aa8ff', ico: 'faixa' },
  combate:  { nome: 'Combate',  cor: '#ff5a5a', ico: 'garra' },
  especial: { nome: 'Especial', cor: '#c070ff', ico: 'megapedra' },
};
const BEN_INFO = {
  tesouro: ['economia', 'Na hora'], amuleto: ['economia', 'Toda rodada'], doce: ['economia', 'Na hora e toda rodada'], mapa: ['economia', 'Toda rodada'],
  mochila: ['itens', 'Na hora'], placas: ['itens', 'Na hora'], presente: ['itens', 'Na hora'], pulseira: ['itens', 'Na hora'],
  ervas: ['combate', 'Em toda luta'], bandana: ['combate', 'Em toda luta'], meditacao: ['combate', 'Em toda luta'], pena: ['combate', 'Em toda luta'], barreira: ['combate', 'Em toda luta'],
  pocao: ['especial', 'Na hora'], brilho: ['especial', 'Na hora e o resto da partida'], ovo: ['especial', 'Na hora'],
};
const benInfo = (id) => { const [cat, quando] = BEN_INFO[id] || ['especial', 'Até o fim da partida']; return { cat, quando, ...BEN_CAT[cat] }; };

// Pedestal de pedra com runas acesas na cor da categoria (pixel art, guardado por cor)
const BEN_PED = {};
function pedestalBencao(cor) {
  if (BEN_PED[cor]) return BEN_PED[cor];
  const P = hdPintor(64, 40), ped = HDR.pedra.map(hdCor), c = hdCor(cor);
  const cx = 32;
  P.brilho(cx, 14, 30, c, 0.55, 0.7);
  P.elipse(cx, 33, 28, 6, [8, 4, 16], 0.5);
  [[26, 6, 7, 28], [21, 5, 6, 22], [16, 4, 5, 17]].forEach(([rx, ry, h, y]) => {
    P.ret(cx - rx, y - h, rx * 2, h, (x, yy) => hdTomDe(ped, 0.3 - (x - cx) / rx * 0.18 + hdHash(Math.floor((x + 40) / 5), y, 3) * 0.14, x, yy));
    P.elipse(cx, y, rx, ry, (x, yy) => hdTomDe(ped, 0.28 - (x - cx) / rx * 0.15, x, yy));
    P.ret(cx - rx, y - h, rx * 2, h, (x, yy) => hdTomDe(ped, 0.32 - (x - cx) / rx * 0.18 + hdHash(Math.floor((x + 40) / 5), y, 3) * 0.14, x, yy));
    P.elipse(cx, y - h, rx, ry, (x, yy) => hdTomDe(ped, 0.66 - (x - cx) / rx * 0.08, x, yy));
    for (let k = 0; k < 5; k++) {                         // runas acesas na lateral
      const x = cx - rx + 4 + k * (rx * 2 - 8) / 4, yy = y - h / 2;
      P.px(x, yy, c); P.px(x, yy - 1, c, 0.6); P.soma(x, yy, c, 0.5);
    }
  });
  P.elipse(cx, 12, 11, 3, c, 0.85); P.elipse(cx, 12, 7, 2, [255, 255, 255], 0.8);
  return (BEN_PED[cor] = P.url());
}

let BEN = { trocou: [], escolhendo: false };

mostrarAumentos = function () {
  const op = G.escolhaAumento;
  if (!op || !$('modal').classList.contains('hidden')) return;
  tocar('abrir');
  BEN = { trocou: [false, false, false], escolhendo: false };
  $('modal').classList.add('ben-on');
  const n = G.eu.aumentos.length + 1;
  const faiscas = Array.from({ length: 22 }, (_, k) => `<i style="left:${(k * 41) % 100}%;top:${20 + (k * 29) % 75}%;--d:${(k % 6) * 0.8}s;--t:${5 + (k % 4)}s"></i>`).join('');
  abrirModal(`
    <div class="ben-raios"></div>
    <div class="car2-faiscas ben-faiscas">${faiscas}</div>
    <div class="ben-topo">
      <h2 class="fita fita-grande">Escolha uma Bênção</h2>
      <div class="ben-joias">${[1, 2, 3].map(k => `<i class="${k < n ? 'tem' : k === n ? 'agora' : ''}"></i>`).join('')}<span>Bênção ${n} de 3</span></div>
      <p class="ben-sub">O bônus vale até o fim da partida. Você pode <b>trocar cada carta uma vez</b>.</p>
    </div>
    <div class="ben-lista" id="benLista"></div>
    <div class="ben-baixo">
      <div class="ben-meus">${htmlBencaosMinhas()}</div>
      <button class="btn ben-espiar" id="benEspiar">👁 Ver meu time</button>
    </div>`, 'modal-ben');
  desenharCartasBencao(true);
  $('benEspiar').onclick = () => {
    const on = $('modal').classList.toggle('ben-espiando');
    $('benEspiar').innerHTML = on ? 'Voltar às Bênçãos' : `👁 Ver meu time`;
  };
};

function htmlBencaosMinhas() {
  const lista = G.eu.aumentos || [];
  if (!lista.length) return '<span class="ben-meus-vazio">Você ainda não tem Bênçãos.</span>';
  return '<span class="rot">Suas Bênçãos</span>' + lista.map(id => {
    const a = aumentoPorId(id), b = benInfo(id);
    return a ? `<span class="ben-chip" style="--bc:${b.cor}" title="${a.desc}">${ico(a.ico)}${a.nome}</span>` : '';
  }).join('');
}

function htmlCartaBencao(id, i, entrar) {
  const a = aumentoPorId(id), b = benInfo(id);
  return `<div class="ben-slot" style="--i:${i}">
    <button class="ben-carta cat-${b.cat}${entrar ? ' entra' : ' troca'}" data-i="${i}" style="--bc:${b.cor}">
      <div class="ben-brilho"></div>
      <div class="ben-cat">${ico(b.ico)}${b.nome}</div>
      <div class="ben-arte" style="background-image:url(${pedestalBencao(b.cor)})"><div class="ben-ico">${ico(a.ico, 'ico-g')}</div></div>
      <div class="ben-nome">${a.nome}</div>
      <div class="ben-quando">${b.quando}</div>
      <div class="ben-desc">${a.desc}</div>
      <div class="ben-pegar">Escolher</div>
    </button>
    <button class="ben-trocar" data-i="${i}" ${BEN.trocou[i] ? 'disabled' : ''}>${BEN.trocou[i] ? 'Já trocada' : '↻ Trocar'}</button>
  </div>`;
}

function desenharCartasBencao(entrar) {
  const el = $('benLista');
  el.innerHTML = G.escolhaAumento.map((id, i) => htmlCartaBencao(id, i, entrar)).join('');
  if (entrar) G.escolhaAumento.forEach((_, i) => setTimeout(() => tocar('selecionar'), 180 + i * 220));
  ligarCartasBencao();
}

function ligarCartasBencao() {
  document.querySelectorAll('.ben-carta').forEach(c => c.onclick = () => escolherCartaBencao(+c.dataset.i));
  document.querySelectorAll('.ben-trocar').forEach(b => b.onclick = () => trocarCartaBencao(+b.dataset.i));
}

// Troca uma carta por outra Bênção que você não tem e que não está na mesa
function trocarCartaBencao(i) {
  if (BEN.trocou[i] || BEN.escolhendo) return;
  const op = G.escolhaAumento;
  const livres = AUMENTOS.filter(a => !temAumento(G.eu, a.id) && !op.includes(a.id));
  if (!livres.length) return;
  op[i] = livres[aleat(livres.length)].id;
  BEN.trocou[i] = true;
  tocar('selecionar');
  const slot = document.querySelectorAll('.ben-slot')[i];
  const tmp = document.createElement('div');
  tmp.innerHTML = htmlCartaBencao(op[i], i, false);
  slot.replaceWith(tmp.firstElementChild);
  ligarCartasBencao();
}

function escolherCartaBencao(i) {
  if (BEN.escolhendo) return;
  BEN.escolhendo = true;
  const id = G.escolhaAumento[i];
  escolherAumento(G.eu, id);
  G.escolhaAumento = null;
  tocar('captura');
  $('modal').classList.remove('ben-espiando');
  document.querySelectorAll('.ben-slot').forEach((s, k) => s.classList.add(k === i ? 'ganhou' : 'perdeu'));
  const carta = document.querySelectorAll('.ben-carta')[i];
  if (carta) efeitoVitoria(carta, 'estrelas', true);
  setTimeout(() => {
    fecharModal();
    renderTudo();
    anunciar(aumentoPorId(id).nome + '!');
  }, 950);
}

// o fundo especial sai junto com o modal
const _fecharModalBen = fecharModal;
fecharModal = function () {
  $('modal').classList.remove('ben-on', 'ben-espiando');
  return _fecharModalBen();
};
