'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: Mega Evolução (4★)
//  Dê uma MEGAPEDRA a um Pokémon 3★ e ele Mega Evolui para 4★.
//  Onde conseguir Megapedras: vencendo Líderes de Ginásio do estágio 4
//  em diante, no carrossel do estágio 5 em diante e na Bênção
//  "Pulseira Mega".
//  O diferencial do Mega na luta:
//   · muito mais forte (vida x4,5 e dano x3,2 da base; habilidade x1,5 do 3★);
//   · não pode ser atordoado e começa com +40 de mana;
//   · AURA MEGA: os aliados do mesmo tipo principal ganham +20% de vida e de dano.
//  Visual: Pokémon com sprite Mega oficial usa o sprite (quando ele estiver
//  em assets/sprites); os outros ganham um visual Mega feito aqui:
//  maior, cores mais vivas, aura de energia girando e o símbolo Mega.
// =====================================================================
ESTRELA[4] = { hp: 4.5, dano: 3.2 };

// sprites Mega oficiais (ids da PokéAPI / PMD SpriteCollab) pela forma 3★
const MEGA_OFICIAL = {
  3: [10033, 'Mega Venusaur'], 6: [10034, 'Mega Charizard X'], 9: [10036, 'Mega Blastoise'], 15: [10090, 'Mega Beedrill'],
  18: [10073, 'Mega Pidgeot'], 65: [10037, 'Mega Alakazam'], 80: [10071, 'Mega Slowbro'], 94: [10038, 'Mega Gengar'],
  115: [10039, 'Mega Kangaskhan'], 127: [10040, 'Mega Pinsir'], 130: [10041, 'Mega Gyarados'], 142: [10042, 'Mega Aerodactyl'],
  150: [10044, 'Mega Mewtwo Y'], 208: [10072, 'Mega Steelix'], 212: [10046, 'Mega Scizor'],
};
const temSprite = (id) => typeof ANIMS !== 'undefined' && !!ANIMS[id];
// 4ª forma (Mega) e o valor 4★ da habilidade, para todas as famílias
LINHA_KEYS.forEach(k => {
  const L = LINHAS[k];
  const [id3, nome3] = L.formas[2];
  const of = MEGA_OFICIAL[id3];
  L.megaOficial = !!(of && temSprite(of[0]));
  L.formas[3] = [L.megaOficial ? of[0] : id3, of ? of[1] : 'Mega ' + nome3];
  if (L.hab && L.hab.v && L.hab.v.length < 4) L.hab.v[3] = Math.round(L.hab.v[2] * 1.5 / 10) * 10;
});
const ehMegaCustom = (lk, star) => star >= 4 && LINHAS[lk] && !LINHAS[lk].megaOficial;

// ---------- a Megapedra (item) ----------
ITENS.megapedra = { nome: 'Megapedra', cor: '#c070ff', st: {}, ef: {},
  desc: 'Dê a um Pokémon 3★ para ele Mega Evoluir (4★): fica muito mais forte, não pode ser atordoado e dá a Aura Mega (+20% de vida e de dano) aos aliados do mesmo tipo.' };
// ícone desenhado à mão: esfera com a hélice Mega
(() => {
  const P = hdPintor(24, 24);
  const R = ['#3a1a5a', '#6a2aa0', '#a050e0', '#e0a0ff', '#ffffff'].map(hdCor);
  P.elipse(12, 12, 10, 10, (x, y) => hdTomDe(R, 0.62 - (x - 12) / 10 * 0.3 - (y - 12) / 10 * 0.35, x, y));
  for (let t = 0; t < 1; t += 0.02) {
    const y = 4 + t * 16, a = t * Math.PI * 3;
    P.px(12 + Math.sin(a) * 5, y, hdCor('#ffd84a')); P.px(12 - Math.sin(a) * 5, y, hdCor('#5ad8ff'));
    if (Math.abs(Math.sin(a)) < 0.3) P.ret(8, y, 8, 1, hdCor('#fff6c0'), 0.7);
  }
  P.px(8, 6, hdCor('#ffffff')); P.px(7, 7, hdCor('#ffffff'));
  P.url();
  // contorno
  const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
  g.fillStyle = '#1a1030';
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.globalCompositeOperation = 'source-over'; g.drawImage(P.cv, dx, dy); }
  g.globalCompositeOperation = 'source-in'; g.fillRect(0, 0, 24, 24); g.globalCompositeOperation = 'source-over'; g.drawImage(P.cv, 0, 0);
  ICONES.megapedra = c.toDataURL();
  ICONES['m-mega'] = ICONES.megapedra;
})();

function megaEvoluir(p) {
  const L = LINHAS[p.lk];
  const antes = L.formas[2];
  p.star = 4;
  if (G.eu && todasPecas(G.eu).some(e => e.p === p)) {
    G.evolucoes.push({ uid: p.uid, de: antes, para: L.formas[3], star: 4, mega: true });
    if (G.stat) G.stat.megas = (G.stat.megas || 0) + 1;
  }
}
const _equiparItemMega = equiparItem;
equiparItem = function (p, k) {
  if (k !== 'megapedra') return _equiparItemMega(p, k);
  if (!LINHAS[p.lk] || p.star !== 3) return false;
  megaEvoluir(p);
  return true;
};
const _equiparMega = equipar;
equipar = function (P, idx, uid) {
  if (P.itens[idx] === 'megapedra') {
    const a = acharPeca(P, uid);
    if (!a) return 'Pokémon não encontrado.';
    if (a.p.star !== 3) return a.p.star >= 4 ? 'Ele já é um Mega!' : 'Só um Pokémon 3★ pode Mega Evoluir com a Megapedra.';
  }
  return _equiparMega(P, idx, uid);
};

// Bênção nova: Pulseira Mega
AUMENTOS.push({ id: 'pulseira', nome: 'Pulseira Mega', ico: 'megapedra', desc: 'Receba uma Megapedra agora. Dê a um Pokémon 3★ para ele Mega Evoluir.' });
const _escolherAumentoMega = escolherAumento;
escolherAumento = function (P, id) {
  const ja = temAumento(P, id);
  _escolherAumentoMega(P, id);
  if (id === 'pulseira' && !ja) P.itens.push('megapedra');
};

// ---------- o diferencial na luta ----------
const _criarBatalhaMega = criarBatalha;
criarBatalha = function (meus, deles, visual) {
  const e = _criarBatalhaMega(meus, deles, visual);
  e.unidades.filter(u => u.star >= 4 && u.vivo).forEach(m => {
    m.mega = true;
    m.imuneStun = true;
    if (m.manaMax) m.mana = Math.min(m.manaMax, m.mana + 40);
    const tipo = m.tipos[0];
    e.unidades.filter(a => a.lado === m.lado && a !== m && a.tipos.includes(tipo) && !a.auraMega).forEach(a => {
      a.auraMega = true;
      a.hpMax = Math.round(a.hpMax * 1.2); a.hp = a.hpMax; a.danoMul += 0.2;
    });
    fx(e, { t: 'mega', de: m.uid, nome: m.nome, tipo });
  });
  return e;
};
