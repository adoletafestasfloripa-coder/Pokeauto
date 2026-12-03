'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: base técnica da Geração 2 (Johto)
//  O que já vale hoje:
//   · toda família tem o campo "regiao" (kanto ou johto), calculado pela
//     Pokédex: se alguma forma é de Kanto (1-151), a família é de Kanto;
//   · o elenco da partida respeita as regiões ativas (G.regioes);
//   · a Pokédex ganhou abas por região.
//  O que fica pronto, mas desligado (JOHTO.ativo = false):
//   · os tipos Sombrio e Aço (ícone, placa, vantagens de tipo);
//   · as famílias novas de Johto, no mesmo formato do kanto.js;
//   · os Líderes de Johto (segunda temporada da Liga dos Ginásios);
//   · as mecânicas: dia e noite, amizade dos bebês e evolução por item.
//  Para testar: localStorage.setItem('pac.johto', '1') e recarregar.
// =====================================================================

const REGIOES = {
  kanto: { nome: 'Kanto', cor: '#e2384e', dex: [1, 151] },
  johto: { nome: 'Johto', cor: '#3d8bfd', dex: [152, 251] },
};
const regiaoDoNumero = (n) => Object.keys(REGIOES).find(r => n >= REGIOES[r].dex[0] && n <= REGIOES[r].dex[1]) || 'outra';
// a família é da região mais antiga em que aparece (Pichu é de Kanto por causa do Pikachu)
function regiaoDaLinha(k) {
  const ns = LINHAS[k].formas.map(f => f[0]).filter(n => n <= 251);
  return regiaoDoNumero(ns.length ? Math.min(...ns) : LINHAS[k].formas[0][0]);
}
const marcarRegioes = () => LINHA_KEYS.forEach(k => { if (!LINHAS[k].regiao) LINHAS[k].regiao = regiaoDaLinha(k); });
marcarRegioes();

let JOHTO_LIGADO = false;
try { JOHTO_LIGADO = localStorage.getItem('pac.johto') === '1'; } catch {}
const JOHTO = { ativo: JOHTO_LIGADO };
const regioesAtivas = () => (JOHTO.ativo ? ['kanto', 'johto'] : ['kanto', 'johto'].filter(r => r === 'kanto' || LINHA_KEYS.some(k => LINHAS[k].regiao === r)));

// o elenco da partida só usa famílias das regiões ativas
const _sortearElencoJohto = sortearElenco;
sortearElenco = function () {
  const el = _sortearElencoJohto();
  const reg = G.regioes || regioesAtivas();
  el.linhas = el.linhas.filter(k => reg.includes(LINHAS[k].regiao || 'kanto'));
  return el;
};

// =====================================================================
//  Tipos novos (preparados): Sombrio e Aço
// =====================================================================
const TIPOS_JOHTO = {
  sombrio: { nome: 'Sombrio', cor: '#5a4a6a', niveis: [2, 4], v: [20, 45], desc: 'Golpe Baixo: Pokémon Sombrios causam +{v}% de dano em alvos com menos da metade da vida.' },
  aco: { nome: 'Aço', cor: '#a8b8c8', niveis: [2, 4], v: [15, 30], desc: 'Pokémon de Aço recebem {v}% menos dano de habilidades.' },
};
const EFETIVIDADE_JOHTO = {
  sombrio: { super: ['psiquico', 'fantasma'], resiste: ['lutador', 'inseto'] },
  aco: { super: ['pedra', 'gelo'], resiste: ['normal', 'voador', 'psiquico', 'inseto', 'pedra', 'dragao', 'aco', 'planta', 'gelo', 'veneno'] },
};
const SIMBOLOS_JOHTO = {
  sombrio: ['....XXXX....', '..XXXXXXXX..', '.XXXX..XXXX.', '.XXX....XX..', 'XXX.........', 'XXX.........', 'XXX.........', 'XXX.........', '.XXX....XX..', '.XXXX..XXXX.', '..XXXXXXXX..', '....XXXX....'],
  aco: ['....XXXX....', '...X....X...', '..X..XX..X..', '.X..X..X..X.', 'X..X....X..X', 'X..X....X..X', 'X..X....X..X', 'X..X....X..X', '.X..X..X..X.', '..X..XX..X..', '...X....X...', '....XXXX....'],
};
function ativarTiposJohto() {
  Object.entries(TIPOS_JOHTO).forEach(([t, d]) => {
    if (TIPOS[t]) return;
    TIPOS[t] = d;
    TIPO_KEYS.push(t);
    EFETIVIDADE[t] = { super: EFETIVIDADE_JOHTO[t].super.slice(), resiste: EFETIVIDADE_JOHTO[t].resiste.slice() };
    NOMES_PLACA[t] = 'Placa ' + d.nome;
    if (typeof SIMBOLOS !== 'undefined') SIMBOLOS[t] = SIMBOLOS_JOHTO[t];
    ICONES[t] = desenharIcone([d.cor], SIMBOLOS_JOHTO[t]);
    if (typeof desenharPlaca === 'function') ICONES['placa:' + t] = desenharPlaca(t);
  });
  // quem já existe e passa a ter Sombrio ou Aço
  EFETIVIDADE.lutador.super.push('sombrio', 'aco');
  EFETIVIDADE.fogo.super.push('aco');
  EFETIVIDADE.inseto.super.push('sombrio');
  if (LINHAS.magnemite && !LINHAS.magnemite.tipos.includes('aco')) LINHAS.magnemite.tipos.push('aco');
}

// =====================================================================
//  Famílias de Johto (mesmo formato do kanto.js)
//  [chave, custo, tipos, formas, papel, [habilidade, tipo, extra]]
// =====================================================================
const JOHTO_LINHAS = [
  ['chikorita', 1, ['planta'], [[152, 'Chikorita'], [153, 'Bayleef'], [154, 'Meganium']], 'suporte', ['Folha Mágica', 'cura']],
  ['cyndaquil', 1, ['fogo'], [[155, 'Cyndaquil'], [156, 'Quilava'], [157, 'Typhlosion']], 'mago', ['Erupção', 'area', { raio: 1 }]],
  ['totodile', 1, ['agua'], [[158, 'Totodile'], [159, 'Croconaw'], [160, 'Feraligatr']], 'lutador', ['Mordida', 'golpe']],
  ['hoothoot', 1, ['normal', 'voador'], [[163, 'Hoothoot'], [164, 'Noctowl'], [164, 'Noctowl']], 'mago', ['Hipnose', 'atordoa', { seg: 1.5 }]],
  ['mareep', 2, ['eletrico'], [[179, 'Mareep'], [180, 'Flaaffy'], [181, 'Ampharos']], 'atirador', ['Raio do Farol', 'golpe']],
  ['hoppip', 1, ['planta', 'voador'], [[187, 'Hoppip'], [188, 'Skiploom'], [189, 'Jumpluff']], 'suporte', ['Esporos', 'atordoa', { seg: 1.2, raio: 1 }]],
  ['sneasel', 2, ['sombrio', 'gelo'], [[215, 'Sneasel'], [215, 'Sneasel'], [461, 'Weavile']], 'assassino', ['Garra de Gelo', 'golpe']],
  ['murkrow', 2, ['sombrio', 'voador'], [[198, 'Murkrow'], [430, 'Honchkrow'], [430, 'Honchkrow']], 'assassino', ['Pássaro Noturno', 'golpe']],
  ['houndour', 2, ['sombrio', 'fogo'], [[228, 'Houndour'], [229, 'Houndoom'], [229, 'Houndoom']], 'lutador', ['Fogo Infernal', 'area', { raio: 1 }]],
  ['teddiursa', 2, ['normal'], [[216, 'Teddiursa'], [217, 'Ursaring'], [217, 'Ursaring']], 'lutador', ['Golpe Furioso', 'multi', { n: 3 }]],
  ['phanpy', 2, ['pedra'], [[231, 'Phanpy'], [232, 'Donphan'], [232, 'Donphan']], 'tanque', ['Rolagem', 'atordoa', { seg: 1.2 }]],
  ['skarmory', 3, ['aco', 'voador'], [[227, 'Skarmory'], [227, 'Skarmory'], [227, 'Skarmory']], 'tanque', ['Asa de Aço', 'escudo']],
  ['heracross', 3, ['inseto', 'lutador'], [[214, 'Heracross'], [214, 'Heracross'], [214, 'Heracross']], 'lutador', ['Megachifre', 'golpe']],
  ['girafarig', 3, ['normal', 'psiquico'], [[203, 'Girafarig'], [203, 'Girafarig'], [203, 'Girafarig']], 'mago', ['Psicorrajada', 'golpe']],
  ['larvitar', 4, ['pedra', 'sombrio'], [[246, 'Larvitar'], [247, 'Pupitar'], [248, 'Tyranitar']], 'tanque', ['Tempestade de Areia', 'area', { raio: 2 }]],
  ['raikou', 5, ['eletrico'], [[243, 'Raikou'], [243, 'Raikou'], [243, 'Raikou']], 'atirador', ['Trovão', 'area', { raio: 1 }]],
  ['entei', 5, ['fogo'], [[244, 'Entei'], [244, 'Entei'], [244, 'Entei']], 'lutador', ['Fogo Sagrado', 'area', { raio: 1 }]],
  ['suicune', 5, ['agua'], [[245, 'Suicune'], [245, 'Suicune'], [245, 'Suicune']], 'tanque', ['Vento Norte', 'escudo']],
  ['lugia', 5, ['psiquico', 'voador'], [[249, 'Lugia'], [249, 'Lugia'], [249, 'Lugia']], 'mago', ['Aeroblast', 'golpe']],
  ['hooh', 5, ['fogo', 'voador'], [[250, 'Ho-Oh'], [250, 'Ho-Oh'], [250, 'Ho-Oh']], 'mago', ['Fogo Sagrado', 'area', { raio: 1 }]],
];
function criarLinha([k, custo, tipos, formas, papel, [hn, ht, hx]], regiao) {
  const B = BASE_CUSTO[custo], R = PAPEIS[papel];
  const v1 = dez(HAB_CUSTO[custo] * HAB_PESO[ht]);
  const extra = Object.assign({}, hx || {});
  if (ht === 'atordoa' && !extra.seg) extra.seg = 1.5;
  LINHAS[k] = {
    custo, tipos, formas, key: k, papel, regiao,
    hp: dez(B.hp * R.hp), dano: Math.round(B.dano * R.dano), vel: R.vel, alc: R.alc, arm: Math.max(5, B.arm + R.arm),
    mana: R.mana.slice(), hab: hab(hn, ht, [v1, dez(v1 * 1.5), dez(v1 * (custo >= 4 ? 2.8 : 2.3))], extra),
  };
  if (!LINHA_KEYS.includes(k)) LINHA_KEYS.push(k);
}
// Grupos (sinergias de time) de Johto
const GRUPOS_JOHTO = {
  iniciaisJ: { nome: 'Iniciais de Johto', ico: 'pokebola', cor: '#3d8bfd', membros: ['chikorita', 'cyndaquil', 'totodile'], niveis: [2, 3], v: [15, 35],
    desc: 'Com {n} iniciais de Johto, todo o time ganha +{v}% de vida.' },
  caes: { nome: 'Cães Lendários', ico: 'aves', cor: '#ffcf3a', membros: ['raikou', 'entei', 'suicune'], niveis: [3], v: [25],
    desc: 'Com os três cães lendários, eles ganham +{v}% de dano e de vida.' },
};

// =====================================================================
//  Mecânicas de Johto (preparadas)
// =====================================================================
// Dia e noite: muda a cada estágio. Alguns tipos ficam mais fortes em cada hora.
const HORA_JOHTO = {
  dia: { nome: 'Dia', tipos: ['planta', 'fogo', 'normal'], bonus: 0.1 },
  noite: { nome: 'Noite', tipos: ['sombrio', 'fantasma', 'psiquico'], bonus: 0.12 },
};
const horaDaRodada = (estagio = G.estagio) => (estagio % 2 === 0 ? 'noite' : 'dia');
// mods de combate pela hora (vira parte de modsDe quando Johto ligar)
function modsDaHora(peca) {
  const h = HORA_JOHTO[horaDaRodada()];
  return LINHAS[peca.lk].tipos.some(t => h.tipos.includes(t)) ? { dano: h.bonus } : null;
}
// Amizade: bebês evoluem depois de N rodadas em campo (contadas no fim de cada luta)
const AMIZADE_BEBES = { pichu: 4, elekid: 4, magmar: 4, jigglypuff: 3, clefairy: 3, chansey: 5, mrmime: 4 };
function contarAmizade(P) {
  P.campo.forEach(p => {
    if (!AMIZADE_BEBES[p.lk] || p.star !== 1) return;
    p.amizade = (p.amizade || 0) + 1;
    if (p.amizade >= AMIZADE_BEBES[p.lk]) p.amizadePronta = true;
  });
}
// Evolução por item: segurar o item certo evolui na hora (as formas novas entram como 4ª forma)
const EVO_ITEM_JOHTO = {
  onix: { item: 'revestimento', vira: [208, 'Steelix'] },
  scyther: { item: 'revestimento', vira: [212, 'Scizor'] },
  horsea: { item: 'escama', vira: [230, 'Kingdra'] },
  slowpoke: { item: 'pedrarei', vira: [199, 'Slowking'] },
};

// Líderes de Johto: a segunda temporada da Liga dos Ginásios
const LIDERES_JOHTO = [
  { id: 'falkner', nome: 'Falkner', avatar: 18, tipo: 'voador', cor: '#7f9de0', cidade: 'Violet', insignia: 'Insígnia do Zéfiro', golpe: 'Ataque de Asa', time: ['hoothoot', 'pidgey', 'murkrow', 'pidgey', 'spearow', 'hoothoot'] },
  { id: 'bugsy', nome: 'Bugsy', avatar: 123, tipo: 'inseto', cor: '#9ab828', cidade: 'Azalea', insignia: 'Insígnia da Colmeia', golpe: 'Corte Fúria', time: ['caterpie', 'weedle', 'scyther', 'heracross', 'venonat', 'pinsir'] },
  { id: 'whitney', nome: 'Whitney', avatar: 241, tipo: 'normal', cor: '#ff9ac0', cidade: 'Goldenrod', insignia: 'Insígnia Planície', golpe: 'Rolagem', time: ['clefairy', 'teddiursa', 'jigglypuff', 'tauros', 'girafarig', 'chansey'] },
  { id: 'morty', nome: 'Morty', avatar: 94, tipo: 'fantasma', cor: '#5466b0', cidade: 'Ecruteak', insignia: 'Insígnia da Névoa', golpe: 'Bola Sombria', time: ['gastly', 'misdreavus', 'gastly', 'murkrow', 'misdreavus', 'gastly'] },
  { id: 'chuck', nome: 'Chuck', avatar: 62, tipo: 'lutador', cor: '#d03a62', cidade: 'Cianwood', insignia: 'Insígnia da Tempestade', golpe: 'Soco Dinâmico', time: ['machop', 'poliwag', 'heracross', 'hitmonchan', 'hitmonlee', 'machop'] },
  { id: 'jasmine', nome: 'Jasmine', avatar: 208, tipo: 'aco', cor: '#a8b8c8', cidade: 'Olivine', insignia: 'Insígnia Mineral', golpe: 'Cauda de Ferro', time: ['magnemite', 'onix', 'skarmory', 'magnemite', 'skarmory', 'onix'] },
  { id: 'pryce', nome: 'Pryce', avatar: 221, tipo: 'gelo', cor: '#5cc8c0', cidade: 'Mahogany', insignia: 'Insígnia Glacial', golpe: 'Nevasca', time: ['swinub', 'seel', 'sneasel', 'lapras', 'jynx', 'swinub'] },
  { id: 'clair', nome: 'Clair', avatar: 230, tipo: 'dragao', cor: '#2a6ad0', cidade: 'Blackthorn', insignia: 'Insígnia Ascendente', golpe: 'Sopro do Dragão', time: ['dratini', 'horsea', 'larvitar', 'dratini', 'aerodactyl', 'horsea'] },
];

// liga tudo de Johto (por enquanto só com a chave de teste)
function ligarJohto() {
  ativarTiposJohto();
  JOHTO_LINHAS.forEach(s => criarLinha(s, 'johto'));
  Object.entries(GRUPOS_JOHTO).forEach(([g, d]) => { GRUPOS[g] = d; if (!GRUPO_KEYS.includes(g)) GRUPO_KEYS.push(g); });
  marcarRegioes();
  if (typeof iniciarPool === 'function' && G.jogadores && G.jogadores.length) iniciarPool();
}
if (JOHTO.ativo) {
  try { ligarJohto(); } catch (e) { console.warn('Johto', e); JOHTO.ativo = false; }
}

// =====================================================================
//  Pokédex: abas por região
// =====================================================================
const _abrirPokedexJohto = abrirPokedex;
abrirPokedex = function () {
  const r = _abrirPokedexJohto.apply(this, arguments);
  try { abasRegiaoDex(); } catch (e) { console.warn('dex', e); }
  return r;
};
function abasRegiaoDex() {
  const grade = document.querySelector('.dex-grade');
  if (!grade) return;
  const cartas = [...grade.querySelectorAll('.dex-carta')];
  cartas.forEach((c, i) => { const k = LINHA_KEYS[i]; if (k) c.dataset.regiao = LINHAS[k].regiao || 'kanto'; });
  const conta = (r) => cartas.filter(c => !r || c.dataset.regiao === r).length;
  const regs = Object.keys(REGIOES).filter(r => conta(r));
  const abas = [['', 'Todas'], ...regs.map(r => [r, REGIOES[r].nome])];
  grade.insertAdjacentHTML('beforebegin', `<div class="dex-regioes">${abas.map(([r, n], i) => `<button class="dex-reg ${i ? '' : 'on'}" data-r="${r}" style="--rc:${r ? REGIOES[r].cor : '#ffcf3a'}">${n} <small>${conta(r)}</small></button>`).join('')}${JOHTO.ativo ? '' : '<span class="dex-breve">Johto completo em breve!</span>'}</div>`);
  document.querySelectorAll('.dex-reg').forEach(b => b.onclick = () => {
    tocar('clique');
    document.querySelectorAll('.dex-reg').forEach(x => x.classList.toggle('on', x === b));
    cartas.forEach(c => { c.style.display = !b.dataset.r || c.dataset.regiao === b.dataset.r ? '' : 'none'; });
  });
}
