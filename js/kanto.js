'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: todos os 151 Pokémon da geração 1
//  Junta as famílias que faltavam (47) às que já existiam, cobrindo
//  todos os Pokémon de Kanto, e cria o tipo Inseto.
//
//  ELENCO POR PARTIDA: nem todas as famílias entram em toda partida.
//  No começo de cada partida o jogo sorteia ~35 famílias com regras para
//  dar builds coerentes:
//   · 7 tipos em destaque, cada um com pelo menos 4 famílias (dá para
//     chegar no patamar alto da sinergia);
//   · quantidade certa por custo (9 de custo 1, 9 de 2, 8 de 3, 6 de 4)
//     e as lendas em grupo (as três Aves juntas ou Mew e Mewtwo juntos);
//   · grupos especiais entram completos (Fósseis, Eeveelutions...).
//  O pool compartilhado, a loja e o carrossel só usam esse elenco.
// =====================================================================

// ---------- tipo novo: Inseto ----------
TIPOS.inseto = { nome: 'Inseto', cor: '#9ab828', niveis: [2, 4, 6], v: [10, 22, 40], desc: 'Enxame: os Insetos causam +{v}% de dano e atacam {v}% mais rápido.' };
TIPO_KEYS.push('inseto');
EFETIVIDADE.inseto = { super: ['planta', 'psiquico'], resiste: ['fogo', 'lutador', 'voador', 'fantasma', 'veneno'] };
EFETIVIDADE.fogo.super.push('inseto');
EFETIVIDADE.voador.super.push('inseto');
EFETIVIDADE.pedra.super.push('inseto');
EFETIVIDADE.planta.resiste.push('inseto');
EFETIVIDADE.lutador.resiste.push('inseto');
NOMES_PLACA.inseto = 'Placa Inseto';

// ---------- as famílias novas ----------
// [chave, custo, tipos, formas (1★, 2★, 3★), papel, [habilidade, tipo, extra]]
const KANTO_NOVAS = [
  ['caterpie', 1, ['inseto', 'voador'], [[10, 'Caterpie'], [11, 'Metapod'], [12, 'Butterfree']], 'mago', ['Pó do Sono', 'atordoa', { seg: 1.5, raio: 1 }]],
  ['weedle', 1, ['inseto', 'veneno'], [[13, 'Weedle'], [14, 'Kakuna'], [15, 'Beedrill']], 'assassino', ['Agulha Dupla', 'golpe']],
  ['rattata', 1, ['normal'], [[19, 'Rattata'], [20, 'Raticate'], [20, 'Raticate']], 'assassino', ['Super Presa', 'golpe']],
  ['spearow', 1, ['normal', 'voador'], [[21, 'Spearow'], [22, 'Fearow'], [22, 'Fearow']], 'assassino', ['Bicada Broca', 'golpe']],
  ['ekans', 1, ['veneno'], [[23, 'Ekans'], [24, 'Arbok'], [24, 'Arbok']], 'lutador', ['Olhar Assustador', 'atordoa', { seg: 1.5 }]],
  ['sandshrew', 1, ['pedra'], [[27, 'Sandshrew'], [28, 'Sandslash'], [28, 'Sandslash']], 'tanque', ['Rolamento', 'escudo']],
  ['jigglypuff', 1, ['normal'], [[174, 'Igglybuff'], [39, 'Jigglypuff'], [40, 'Wigglytuff']], 'suporte', ['Canção de Ninar', 'atordoa', { seg: 1.5, raio: 1 }]],
  ['paras', 1, ['inseto', 'planta'], [[46, 'Paras'], [47, 'Parasect'], [47, 'Parasect']], 'lutador', ['Esporo', 'atordoa', { seg: 2 }]],
  ['mankey', 1, ['lutador'], [[56, 'Mankey'], [57, 'Primeape'], [57, 'Primeape']], 'assassino', ['Golpe Cruzado', 'golpe']],
  ['krabby', 1, ['agua'], [[98, 'Krabby'], [99, 'Kingler'], [99, 'Kingler']], 'lutador', ['Martelo de Caranguejo', 'golpe']],
  ['voltorb', 1, ['eletrico'], [[100, 'Voltorb'], [101, 'Electrode'], [101, 'Electrode']], 'lutador', ['Autodestruir', 'area', { raio: 1 }]],
  ['goldeen', 1, ['agua'], [[118, 'Goldeen'], [119, 'Seaking'], [119, 'Seaking']], 'lutador', ['Chifrada', 'golpe']],
  ['nidoranf', 2, ['veneno', 'pedra'], [[29, 'Nidoran♀'], [30, 'Nidorina'], [31, 'Nidoqueen']], 'tanque', ['Terremoto', 'area', { raio: 1 }]],
  ['nidoranm', 2, ['veneno', 'pedra'], [[32, 'Nidoran♂'], [33, 'Nidorino'], [34, 'Nidoking']], 'lutador', ['Megachifre', 'golpe']],
  ['clefairy', 2, ['normal'], [[173, 'Cleffa'], [35, 'Clefairy'], [36, 'Clefable']], 'suporte', ['Luz da Lua', 'cura']],
  ['vulpix', 2, ['fogo'], [[37, 'Vulpix'], [38, 'Ninetales'], [38, 'Ninetales']], 'mago', ['Lança-Chamas', 'golpe']],
  ['venonat', 2, ['inseto', 'veneno'], [[48, 'Venonat'], [49, 'Venomoth'], [49, 'Venomoth']], 'atirador', ['Raio Psíquico', 'area', { raio: 1 }]],
  ['diglett', 2, ['pedra'], [[50, 'Diglett'], [51, 'Dugtrio'], [51, 'Dugtrio']], 'assassino', ['Cavar', 'golpe']],
  ['psyduck', 2, ['agua'], [[54, 'Psyduck'], [55, 'Golduck'], [55, 'Golduck']], 'mago', ['Dor de Cabeça', 'atordoa', { seg: 1.5, raio: 1 }]],
  ['tentacool', 2, ['agua', 'veneno'], [[72, 'Tentacool'], [73, 'Tentacruel'], [73, 'Tentacruel']], 'atirador', ['Ácido', 'multi', { n: 3 }]],
  ['farfetchd', 2, ['normal', 'voador'], [[83, "Farfetch'd"], [83, "Farfetch'd"], [83, "Farfetch'd"]], 'assassino', ['Golpe de Alho-poró', 'golpe']],
  ['doduo', 2, ['normal', 'voador'], [[84, 'Doduo'], [85, 'Dodrio'], [85, 'Dodrio']], 'assassino', ['Bicada Tripla', 'multi', { n: 3 }]],
  ['shellder', 2, ['agua', 'gelo'], [[90, 'Shellder'], [91, 'Cloyster'], [91, 'Cloyster']], 'tanque', ['Concha Espinhosa', 'escudo']],
  ['cubone', 2, ['pedra'], [[104, 'Cubone'], [105, 'Marowak'], [105, 'Marowak']], 'lutador', ['Bumerangue de Osso', 'multi', { n: 2 }]],
  ['koffing', 2, ['veneno'], [[109, 'Koffing'], [110, 'Weezing'], [110, 'Weezing']], 'mago', ['Fumaça Tóxica', 'area', { raio: 2 }]],
  ['ditto', 2, ['normal'], [[132, 'Ditto'], [132, 'Ditto'], [132, 'Ditto']], 'lutador', ['Transformar', 'metronomo', { raio: 1, seg: 1, n: 2 }]],
  ['eevee', 2, ['normal'], [[133, 'Eevee'], [133, 'Eevee'], [133, 'Eevee']], 'lutador', ['Investida Rápida', 'golpe']],
  ['slowpoke', 3, ['agua', 'psiquico'], [[79, 'Slowpoke'], [80, 'Slowbro'], [80, 'Slowbro']], 'tanque', ['Cura Lenta', 'cura', { si: true }]],
  ['grimer', 3, ['veneno'], [[88, 'Grimer'], [89, 'Muk'], [89, 'Muk']], 'tanque', ['Lodo', 'area', { raio: 1 }]],
  ['lickitung', 3, ['normal'], [[108, 'Lickitung'], [463, 'Lickilicky'], [463, 'Lickilicky']], 'tanque', ['Lambida Paralisante', 'atordoa', { seg: 1.5 }]],
  ['rhyhorn', 3, ['pedra'], [[111, 'Rhyhorn'], [112, 'Rhydon'], [464, 'Rhyperior']], 'tanque', ['Chifre Broca', 'atordoa', { seg: 1.5 }]],
  ['tangela', 3, ['planta'], [[114, 'Tangela'], [465, 'Tangrowth'], [465, 'Tangrowth']], 'tanque', ['Constrição', 'dreno', { cura: 0.6 }]],
  ['mrmime', 3, ['psiquico'], [[439, 'Mime Jr.'], [122, 'Mr. Mime'], [122, 'Mr. Mime']], 'suporte', ['Barreira', 'escudo']],
  ['magmar', 3, ['fogo'], [[240, 'Magby'], [126, 'Magmar'], [467, 'Magmortar']], 'atirador', ['Soco de Fogo', 'area', { raio: 1 }]],
  ['pinsir', 3, ['inseto'], [[127, 'Pinsir'], [127, 'Pinsir'], [127, 'Pinsir']], 'lutador', ['Guilhotina', 'golpe']],
  ['tauros', 3, ['normal'], [[128, 'Tauros'], [128, 'Tauros'], [128, 'Tauros']], 'lutador', ['Desmantelar', 'golpe']],
  ['magikarp', 3, ['agua', 'voador'], [[129, 'Magikarp'], [130, 'Gyarados'], [130, 'Gyarados']], 'lutador', ['Hidro Bomba', 'area', { raio: 1 }]],
  ['porygon', 3, ['normal'], [[137, 'Porygon'], [233, 'Porygon2'], [474, 'Porygon-Z']], 'mago', ['Tri Ataque', 'multi', { n: 3 }]],
  ['omanyte', 3, ['pedra', 'agua'], [[138, 'Omanyte'], [139, 'Omastar'], [139, 'Omastar']], 'atirador', ['Canhão de Espinhos', 'golpe']],
  ['kabuto', 3, ['pedra', 'agua'], [[140, 'Kabuto'], [141, 'Kabutops'], [141, 'Kabutops']], 'assassino', ['Corte Ancestral', 'golpe']],
  ['hitmonlee', 4, ['lutador'], [[106, 'Hitmonlee'], [106, 'Hitmonlee'], [106, 'Hitmonlee']], 'assassino', ['Chute Alto', 'golpe']],
  ['chansey', 4, ['normal'], [[440, 'Happiny'], [113, 'Chansey'], [242, 'Blissey']], 'suporte', ['Ovo Macio', 'cura']],
  ['kangaskhan', 4, ['normal'], [[115, 'Kangaskhan'], [115, 'Kangaskhan'], [115, 'Kangaskhan']], 'lutador', ['Soco Cometa', 'multi', { n: 3 }]],
  ['scyther', 4, ['inseto', 'voador'], [[123, 'Scyther'], [212, 'Scizor'], [212, 'Scizor']], 'assassino', ['Corte Fúria', 'golpe']],
  ['vaporeon', 4, ['agua'], [[134, 'Vaporeon'], [134, 'Vaporeon'], [134, 'Vaporeon']], 'tanque', ['Surfar', 'area', { raio: 1 }]],
  ['jolteon', 4, ['eletrico'], [[135, 'Jolteon'], [135, 'Jolteon'], [135, 'Jolteon']], 'atirador', ['Míssil de Espinhos', 'multi', { n: 3 }]],
  ['flareon', 4, ['fogo'], [[136, 'Flareon'], [136, 'Flareon'], [136, 'Flareon']], 'lutador', ['Explosão de Fogo', 'area', { raio: 1 }]],
];

// atributos gerados pelo custo e pelo papel
const BASE_CUSTO = { 1: { hp: 520, dano: 46, arm: 22 }, 2: { hp: 620, dano: 53, arm: 28 }, 3: { hp: 740, dano: 60, arm: 32 }, 4: { hp: 930, dano: 72, arm: 38 }, 5: { hp: 1050, dano: 85, arm: 35 } };
const PAPEIS = {
  tanque: { hp: 1.3, dano: 0.8, arm: 20, vel: 0.55, alc: 1, mana: [40, 100] },
  lutador: { hp: 1.05, dano: 1, arm: 5, vel: 0.68, alc: 1, mana: [10, 70] },
  assassino: { hp: 0.85, dano: 1.2, arm: 0, vel: 0.8, alc: 1, mana: [0, 60] },
  atirador: { hp: 0.82, dano: 1.08, arm: -8, vel: 0.72, alc: 4, mana: [0, 70] },
  mago: { hp: 0.8, dano: 0.85, arm: -10, vel: 0.65, alc: 3, mana: [20, 80] },
  suporte: { hp: 0.95, dano: 0.75, arm: 0, vel: 0.62, alc: 2, mana: [30, 90] },
};
const HAB_CUSTO = { 1: 200, 2: 250, 3: 310, 4: 390, 5: 560 };
const HAB_PESO = { golpe: 1, area: 0.75, atordoa: 0.65, dreno: 0.8, escudo: 1.25, cura: 1.15, multi: 0.65, metronomo: 0.9 };
const dez = (v) => Math.round(v / 10) * 10;
KANTO_NOVAS.forEach(([k, custo, tipos, formas, papel, [hn, ht, hx]]) => {
  const B = BASE_CUSTO[custo], R = PAPEIS[papel];
  const v1 = dez(HAB_CUSTO[custo] * HAB_PESO[ht]);
  const extra = Object.assign({}, hx || {});
  if (ht === 'atordoa' && !extra.seg) extra.seg = 1.5;
  LINHAS[k] = {
    custo, tipos, formas, key: k, papel,
    hp: dez(B.hp * R.hp), dano: Math.round(B.dano * R.dano), vel: R.vel, alc: R.alc, arm: Math.max(5, B.arm + R.arm),
    mana: R.mana.slice(), hab: hab(hn, ht, [v1, dez(v1 * 1.5), dez(v1 * (custo >= 4 ? 2.8 : 2.3))], extra),
  };
  if (!LINHA_KEYS.includes(k)) LINHA_KEYS.push(k);
});

// movimentos de coreografia das famílias novas
Object.assign(MOVIMENTO, {
  diglett: 'cavar', sandshrew: 'cavar', cubone: 'cavar', rhyhorn: 'cavar', nidoranm: 'cavar', nidoranf: 'cavar',
  krabby: 'surfar', tentacool: 'surfar', goldeen: 'surfar', psyduck: 'surfar', magikarp: 'surfar', vaporeon: 'surfar', omanyte: 'surfar', kabuto: 'surfar', shellder: 'surfar', slowpoke: 'surfar',
  mankey: 'investida', tauros: 'investida', doduo: 'investida', kangaskhan: 'investida', hitmonlee: 'investida', rattata: 'investida', eevee: 'investida', flareon: 'investida', pinsir: 'investida',
  spearow: 'voo', farfetchd: 'voo', scyther: 'voo', caterpie: 'voo', weedle: 'voo',
  voltorb: 'giro', porygon: 'giro', jolteon: 'giro',
  mrmime: 'levitar', koffing: 'levitar', venonat: 'levitar', clefairy: 'levitar', jigglypuff: 'levitar',
  vulpix: 'teleporte', ditto: 'teleporte',
});

// ---------- grupos novos ----------
Object.assign(GRUPOS, {
  fosseis: { nome: 'Fósseis', ico: 'pokebola', cor: '#a08a6a', membros: ['omanyte', 'kabuto', 'aerodactyl'], niveis: [2, 3], v: [30, 70],
    desc: 'Revividos no laboratório: os Fósseis ganham +{v} de armadura.' },
  eeveelutions: { nome: 'Família Eevee', ico: 'dupla', cor: '#c8945a', membros: ['eevee', 'vaporeon', 'jolteon', 'flareon'], niveis: [2, 4], v: [20, 45],
    desc: 'Laço de irmãos: os membros ganham +{v}% de vida e de dano.' },
  nidos: { nome: 'Casal Nidoran', ico: 'dupla', cor: '#b080e0', membros: ['nidoranf', 'nidoranm'], niveis: [2], v: [30],
    desc: 'Rei e rainha: os dois causam +{v}% de dano.' },
  koga: { nome: 'Time do Koga', ico: 'insignia', cor: '#a65ad0', membros: ['koffing', 'grimer', 'venonat', 'weedle'], niveis: [2, 4], v: [2, 4],
    desc: 'Insígnia da Alma: os ataques dos membros envenenam, tirando {v}% da vida máxima do alvo por segundo.' },
  giovanni: { nome: 'Time do Giovanni', ico: 'insignia', cor: '#8a7a4a', membros: ['rhyhorn', 'nidoranm', 'nidoranf', 'diglett', 'sandshrew'], niveis: [2, 4], v: [20, 40],
    desc: 'Insígnia da Terra: os membros ganham +{v} de armadura e +{v}% de dano.' },
});
['fosseis', 'eeveelutions', 'nidos', 'koga', 'giovanni'].forEach(g => { if (!GRUPO_KEYS.includes(g)) GRUPO_KEYS.push(g); });

// =====================================================================
//  Sorteio do elenco da partida
// =====================================================================
const META_CUSTO = { 1: 9, 2: 9, 3: 8, 4: 6 };
function sortearElenco() {
  const r = Math.random;
  const embar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const destaque = embar(TIPO_KEYS.slice()).slice(0, 7);
  const escolhidas = new Set();
  // lendas em grupo
  if (r() < 0.5) ['articuno', 'zapdos', 'moltres'].forEach(k => escolhidas.add(k));
  else ['mew', 'mewtwo'].forEach(k => escolhidas.add(k));
  // grupos especiais pequenos entram inteiros (às vezes)
  [['fosseis', 0.35], ['eeveelutions', 0.35], ['nidos', 0.4]].forEach(([g, ch]) => { if (r() < ch) GRUPOS[g].membros.forEach(k => { if (LINHAS[k] && LINHAS[k].custo < 5) escolhidas.add(k); }); });
  const contaCusto = (c) => [...escolhidas].filter(k => LINHAS[k].custo === c).length;
  // por custo: primeiro as famílias com tipos em destaque
  [1, 2, 3, 4].forEach(c => {
    const cands = embar(LINHA_KEYS.filter(k => LINHAS[k].custo === c && !escolhidas.has(k)))
      .map(k => ({ k, nota: LINHAS[k].tipos.filter(t => destaque.includes(t)).length + r() * 0.9 }))
      .sort((a, b) => b.nota - a.nota);
    for (const { k } of cands) { if (contaCusto(c) >= META_CUSTO[c]) break; escolhidas.add(k); }
  });
  // garante 4 famílias para cada tipo em destaque (troca uma fora do destaque do mesmo custo)
  destaque.forEach(t => {
    let tem = [...escolhidas].filter(k => LINHAS[k].tipos.includes(t));
    const fora = LINHA_KEYS.filter(k => !escolhidas.has(k) && LINHAS[k].custo < 5 && LINHAS[k].tipos.includes(t));
    while (tem.length < 4 && fora.length) {
      const novo = fora.splice(Math.floor(r() * fora.length), 1)[0];
      const sai = [...escolhidas].find(k => LINHAS[k].custo === LINHAS[novo].custo && !LINHAS[k].tipos.some(x => destaque.includes(x)));
      if (sai) escolhidas.delete(sai);
      escolhidas.add(novo);
      tem = [...escolhidas].filter(k => LINHAS[k].tipos.includes(t));
    }
  });
  return { linhas: LINHA_KEYS.filter(k => escolhidas.has(k)), destaque };
}

// Mostra o elenco no painel de informações
function htmlElenco() {
  if (!G.linhas || !G.destaque) return '';
  const cont = (t) => G.linhas.filter(k => LINHAS[k].tipos.includes(t)).length;
  const tipos = TIPO_KEYS.filter(t => cont(t) > 0).sort((a, b) => cont(b) - cont(a));
  return `<div class="elenco"><div class="rot">Elenco desta partida · ${G.linhas.length} famílias</div>
    <div class="elenco-tipos">${tipos.map(t => `<span class="${G.destaque.includes(t) ? 'dest' : ''}" title="${cont(t)} famílias de ${TIPOS[t].nome}">${ico(t)}${cont(t)}</span>`).join('')}</div></div>`;
}
