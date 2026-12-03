'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: dados do jogo (regras no estilo TFT)
//  - Cada "linha" é uma família evolutiva: 1★ forma base, 2★ evolução,
//    3★ evolução final (3 cópias iguais se fundem e evoluem).
//  - hp, dano, vel (ataques por segundo), alc (alcance em hexágonos),
//    arm (armadura), mana [inicial, máxima], hab (habilidade própria).
//  - custo = tier da loja (1 a 5).
// =====================================================================

// ---------- Sinergias (tipos) ----------
// niveis: patamares de Pokémon DIFERENTES do tipo; v: valor de cada patamar.
const TIPOS = {
  fogo:     { nome: 'Fogo',     cor: '#ff8a3a', niveis: [2, 4],    v: [20, 45],   desc: 'Pokémon de Fogo causam +{v}% de dano.' },
  agua:     { nome: 'Água',     cor: '#3d8bdd', niveis: [2, 4, 6], v: [4, 8, 14], desc: 'Pokémon de Água ganham +{v} de mana a cada ataque.' },
  planta:   { nome: 'Planta',   cor: '#4cb04a', niveis: [2, 4],    v: [2, 4],     desc: 'Pokémon de Planta regeneram {v}% da vida máxima por segundo.' },
  eletrico: { nome: 'Elétrico', cor: '#f0c418', niveis: [2, 4],    v: [60, 140],  desc: 'Ataques de Pokémon Elétricos têm 30% de chance de dar um choque de {v} no alvo e nos vizinhos dele.' },
  psiquico: { nome: 'Psíquico', cor: '#f2607e', niveis: [2, 4, 6], v: [15, 35, 60], desc: 'Todo o time ganha +{v} de poder de habilidade.' },
  voador:   { nome: 'Voador',   cor: '#7f9de0', niveis: [2, 4, 6], v: [15, 25, 40], desc: 'Pokémon Voadores esquivam de {v}% dos ataques.' },
  veneno:   { nome: 'Veneno',   cor: '#a65ad0', niveis: [2, 4],    v: [1, 2],     desc: 'Ataques de Pokémon Venenosos envenenam: o alvo perde {v}% da vida máxima por segundo durante 4 s.' },
  pedra:    { nome: 'Pedra',    cor: '#bba870', niveis: [2, 4],    v: [25, 60],   desc: 'Pokémon de Pedra ganham +{v} de armadura.' },
  lutador:  { nome: 'Lutador',  cor: '#d03a62', niveis: [2, 3],    v: [20, 40],   desc: 'Pokémon Lutadores ganham +{v}% de velocidade de ataque.' },
  normal:   { nome: 'Normal',   cor: '#9aa0a8', niveis: [2, 3],    v: [60, 140],  desc: 'Todo o time ganha +{v} de vida.' },
  fantasma: { nome: 'Fantasma', cor: '#5466b0', niveis: [2],       v: [25],       desc: 'No início do combate, os 2 inimigos mais fortes são amaldiçoados e recebem +{v}% de dano.' },
  dragao:   { nome: 'Dragão',   cor: '#2a6ad0', niveis: [2],       v: [35],       desc: 'Dragões ganham +{v}% de vida e de dano.' },
  gelo:     { nome: 'Gelo',     cor: '#5cc8c0', niveis: [2, 4],    v: [20, 35],   desc: 'Ataques de Pokémon de Gelo reduzem a velocidade de ataque do alvo em {v}% por 3 s.' },
};
const TIPO_KEYS = Object.keys(TIPOS);

// ---------- Vantagem de tipo (como nos jogos) ----------
// Quem ataca → { super: tipos que levam mais dano, resiste: menos dano, imune: quase nada }
// "Pedra" aqui junta Pedra e Terra (por isso Elétrico mal arranha e Pedra queima Elétrico).
const EFETIVIDADE = {
  fogo:     { super: ['planta', 'gelo'], resiste: ['fogo', 'agua', 'pedra', 'dragao'] },
  agua:     { super: ['fogo', 'pedra'], resiste: ['agua', 'planta', 'dragao'] },
  planta:   { super: ['agua', 'pedra'], resiste: ['fogo', 'planta', 'veneno', 'voador', 'dragao'] },
  eletrico: { super: ['agua', 'voador'], resiste: ['eletrico', 'planta', 'dragao'], imune: ['pedra'] },
  psiquico: { super: ['lutador', 'veneno'], resiste: ['psiquico'] },
  voador:   { super: ['planta', 'lutador'], resiste: ['eletrico', 'pedra'] },
  veneno:   { super: ['planta'], resiste: ['veneno', 'pedra', 'fantasma'] },
  pedra:    { super: ['fogo', 'gelo', 'voador', 'eletrico', 'veneno'], resiste: ['lutador', 'planta'] },
  lutador:  { super: ['normal', 'gelo', 'pedra'], resiste: ['veneno', 'voador', 'psiquico'], imune: ['fantasma'] },
  normal:   { super: [], resiste: ['pedra'], imune: ['fantasma'] },
  fantasma: { super: ['psiquico', 'fantasma'], resiste: [], imune: ['normal'] },
  dragao:   { super: ['dragao'], resiste: [] },
  gelo:     { super: ['planta', 'voador', 'dragao', 'pedra'], resiste: ['fogo', 'agua', 'gelo'] },
};
const MULT_SUPER = 1.4, MULT_RESISTE = 0.7, MULT_IMUNE = 0.4;

// Multiplicador de um tipo atacando um Pokémon (soma os dois tipos de quem defende)
function multTipo(tAtk, tiposDef) {
  const E = EFETIVIDADE[tAtk];
  let m = 1;
  tiposDef.forEach(t => {
    if (E.imune && E.imune.includes(t)) m *= MULT_IMUNE;
    else if (E.super.includes(t)) m *= MULT_SUPER;
    else if (E.resiste.includes(t)) m *= MULT_RESISTE;
  });
  return Math.max(0.3, Math.min(2, m));
}
// O atacante usa o melhor dos seus tipos contra o alvo (como escolher o golpe certo)
function efetividade(tiposAtk, tiposDef) {
  return Math.max(...tiposAtk.map(t => multTipo(t, tiposDef)));
}

// ---------- Grupos especiais (sinergias que vêm da história dos jogos) ----------
const GRUPOS = {
  iniciais: { nome: 'Iniciais de Kanto', ico: 'pokebola', cor: '#e2384e', membros: ['bulbasaur', 'charmander', 'squirtle', 'pichu'], niveis: [2, 4], v: [15, 35],
    desc: 'Laço com o treinador: os Iniciais ganham +{v}% de vida e de dano e começam com mana extra.' },
  aves: { nome: 'Aves Lendárias', ico: 'aves', cor: '#ffcf3a', membros: ['articuno', 'zapdos', 'moltres'], niveis: [3], v: [25],
    desc: 'As três aves juntas: todo o time causa +{v}% de dano e as aves começam com a mana cheia.' },
  mews: { nome: 'Mew e Mewtwo', ico: 'dupla', cor: '#c07ae8', membros: ['mew', 'mewtwo'], niveis: [2], v: [60],
    desc: 'Original e clone lado a lado: os dois ganham +{v} de poder de habilidade e não podem ser atordoados.' },
  // ----- times dos líderes de ginásio de Kanto -----
  brock: { nome: 'Time do Brock', ico: 'insignia', cor: '#a89a70', membros: ['geodude', 'onix'], niveis: [2], v: [300],
    desc: 'Insígnia da Rocha: os membros começam a luta com um escudo de {v}.' },
  misty: { nome: 'Time da Misty', ico: 'insignia', cor: '#3d8bdd', membros: ['staryu', 'horsea', 'poliwag'], niveis: [2, 3], v: [15, 35],
    desc: 'Insígnia da Cascata: os membros atacam {v}% mais rápido.' },
  surge: { nome: 'Time do Lt. Surge', ico: 'insignia', cor: '#f0c418', membros: ['pichu', 'magnemite', 'elekid'], niveis: [2, 3], v: [120, 260],
    desc: 'Insígnia do Trovão: no início da luta, cada membro dá um choque de {v} no inimigo mais perto e o atordoa por 1 s.' },
  erika: { nome: 'Time da Erika', ico: 'insignia', cor: '#4cb04a', membros: ['bellsprout', 'oddish', 'exeggcute'], niveis: [2, 3], v: [1, 2],
    desc: 'Insígnia do Arco-íris: todo o time regenera {v}% da vida máxima por segundo.' },
  sabrina: { nome: 'Time da Sabrina', ico: 'insignia', cor: '#f2607e', membros: ['abra', 'drowzee', 'mewtwo'], niveis: [2, 3], v: [25, 50],
    desc: 'Insígnia do Pântano: os membros ganham +{v} de poder de habilidade.' },
  blaine: { nome: 'Time do Blaine', ico: 'insignia', cor: '#ff8a3a', membros: ['growlithe', 'ponyta', 'moltres'], niveis: [2, 3], v: [2, 4],
    desc: 'Insígnia do Vulcão: os ataques dos membros queimam, tirando {v}% da vida máxima do alvo por segundo.' },
  // ----- Elite Four -----
  lorelei: { nome: 'Elite: Lorelei', ico: 'coroa', cor: '#5cc8c0', membros: ['seel', 'lapras', 'jynx'], niveis: [2, 3], v: [20, 40],
    desc: 'Frio da Elite: os inimigos começam a luta {v}% mais lentos por 6 s.' },
  bruno: { nome: 'Elite: Bruno', ico: 'coroa', cor: '#d03a62', membros: ['machop', 'hitmonchan', 'onix'], niveis: [2, 3], v: [150, 350],
    desc: 'Treino pesado: os membros ganham +{v} de vida.' },
  agatha: { nome: 'Elite: Agatha', ico: 'coroa', cor: '#5466b0', membros: ['gastly', 'zubat', 'misdreavus'], niveis: [2, 3], v: [15, 30],
    desc: 'Assombração: os ataques dos membros roubam {v}% do dano como vida.' },
  lance: { nome: 'Elite: Lance', ico: 'coroa', cor: '#2a6ad0', membros: ['dratini', 'aerodactyl', 'horsea'], niveis: [2, 3], v: [20, 40],
    desc: 'Mestre dos dragões: os membros causam +{v}% de dano.' },
  // ----- outros -----
  bebes: { nome: 'Bebês', ico: 'bebe', cor: '#ffb8cc', membros: ['pichu', 'elekid'], niveis: [2], v: [25],
    desc: 'Pequenos e ágeis: os membros esquivam de +{v}% dos ataques.' },
};
const GRUPO_KEYS = Object.keys(GRUPOS);
const gruposDe = (lk) => GRUPO_KEYS.filter(g => GRUPOS[g].membros.includes(lk));

// ---------- Habilidades ----------
// tipo: golpe (dano no alvo) · area (alvo + vizinhos até "raio") · atordoa (dano + atordoa "seg")
//       dreno (dano + cura "cura" do dano) · escudo (escudo em si por 4 s) · cura (aliado mais ferido, ou "si")
//       multi (dano em "n" inimigos aleatórios) · metronomo (sorteia uma das outras)
// v: valor por estrela [1★, 2★, 3★]. ouro: ao derrotar o alvo, o treinador ganha 1 de ouro.
function hab(nome, tipo, v, extra) { return Object.assign({ nome, tipo, v }, extra || {}); }

// ---------- Elenco (famílias evolutivas) ----------
// formas: [[id, nome] 1★, 2★, 3★]
const LINHAS = {
  // ----- custo 1 -----
  charmander: { custo: 1, tipos: ['fogo'], formas: [[4, 'Charmander'], [5, 'Charmeleon'], [6, 'Charizard']],
    hp: 500, dano: 50, vel: 0.7, alc: 1, arm: 20, mana: [0, 60], hab: hab('Brasas', 'area', [160, 240, 380], { raio: 1 }) },
  squirtle: { custo: 1, tipos: ['agua'], formas: [[7, 'Squirtle'], [8, 'Wartortle'], [9, 'Blastoise']],
    hp: 620, dano: 40, vel: 0.6, alc: 1, arm: 40, mana: [30, 80], hab: hab('Concha Protetora', 'escudo', [260, 380, 600]) },
  bulbasaur: { custo: 1, tipos: ['planta', 'veneno'], formas: [[1, 'Bulbasaur'], [2, 'Ivysaur'], [3, 'Venusaur']],
    hp: 600, dano: 40, vel: 0.6, alc: 1, arm: 30, mana: [20, 80], hab: hab('Drenar', 'dreno', [180, 270, 420], { cura: 0.6 }) },
  pidgey: { custo: 1, tipos: ['normal', 'voador'], formas: [[16, 'Pidgey'], [17, 'Pidgeotto'], [18, 'Pidgeot']],
    hp: 450, dano: 45, vel: 0.75, alc: 2, arm: 15, mana: [0, 50], hab: hab('Ataque de Asa', 'golpe', [200, 300, 450]) },
  geodude: { custo: 1, tipos: ['pedra'], formas: [[74, 'Geodude'], [75, 'Graveler'], [76, 'Golem']],
    hp: 650, dano: 40, vel: 0.55, alc: 1, arm: 45, mana: [30, 90], hab: hab('Desmoronar', 'atordoa', [120, 180, 280], { seg: 1.5 }) },
  machop: { custo: 1, tipos: ['lutador'], formas: [[66, 'Machop'], [67, 'Machoke'], [68, 'Machamp']],
    hp: 600, dano: 50, vel: 0.65, alc: 1, arm: 25, mana: [0, 60], hab: hab('Golpe de Caratê', 'golpe', [220, 330, 500]) },
  gastly: { custo: 1, tipos: ['fantasma', 'veneno'], formas: [[92, 'Gastly'], [93, 'Haunter'], [94, 'Gengar']],
    hp: 450, dano: 45, vel: 0.7, alc: 3, arm: 15, mana: [0, 70], hab: hab('Lambida', 'atordoa', [150, 220, 350], { seg: 1 }) },
  abra: { custo: 1, tipos: ['psiquico'], formas: [[63, 'Abra'], [64, 'Kadabra'], [65, 'Alakazam']],
    hp: 420, dano: 40, vel: 0.7, alc: 4, arm: 10, mana: [0, 60], hab: hab('Confusão', 'golpe', [240, 360, 560]) },
  bellsprout: { custo: 1, tipos: ['planta', 'veneno'], formas: [[69, 'Bellsprout'], [70, 'Weepinbell'], [71, 'Victreebel']],
    hp: 500, dano: 45, vel: 0.65, alc: 2, arm: 20, mana: [0, 70], hab: hab('Folha Navalha', 'area', [150, 230, 350], { raio: 1 }) },
  meowth: { custo: 1, tipos: ['normal'], formas: [[52, 'Meowth'], [53, 'Persian'], [53, 'Persian']],
    hp: 500, dano: 45, vel: 0.75, alc: 1, arm: 20, mana: [0, 60], hab: hab('Dia de Pagamento', 'golpe', [180, 270, 400], { ouro: true }) },

  // ----- custo 2 -----
  pichu: { custo: 2, tipos: ['eletrico'], formas: [[172, 'Pichu'], [25, 'Pikachu'], [26, 'Raichu']],
    hp: 550, dano: 55, vel: 0.75, alc: 1, arm: 20, mana: [20, 70], hab: hab('Choque do Trovão', 'area', [200, 300, 460], { raio: 1 }) },
  poliwag: { custo: 2, tipos: ['agua', 'lutador'], formas: [[60, 'Poliwag'], [61, 'Poliwhirl'], [62, 'Poliwrath']],
    hp: 700, dano: 55, vel: 0.65, alc: 1, arm: 35, mana: [20, 80], hab: hab('Soco Dinâmico', 'atordoa', [200, 300, 450], { seg: 1.5 }) },
  oddish: { custo: 2, tipos: ['planta', 'veneno'], formas: [[43, 'Oddish'], [44, 'Gloom'], [45, 'Vileplume']],
    hp: 600, dano: 40, vel: 0.6, alc: 3, arm: 20, mana: [30, 80], hab: hab('Aromaterapia', 'cura', [260, 380, 560]) },
  growlithe: { custo: 2, tipos: ['fogo'], formas: [[58, 'Growlithe'], [59, 'Arcanine'], [59, 'Arcanine']],
    hp: 700, dano: 55, vel: 0.7, alc: 1, arm: 30, mana: [0, 70], hab: hab('Velocidade Extrema', 'golpe', [250, 380, 560]) },
  zubat: { custo: 2, tipos: ['veneno', 'voador'], formas: [[41, 'Zubat'], [42, 'Golbat'], [169, 'Crobat']],
    hp: 550, dano: 50, vel: 0.8, alc: 1, arm: 20, mana: [0, 60], hab: hab('Sanguessuga', 'dreno', [200, 300, 450], { cura: 0.8 }) },
  magnemite: { custo: 2, tipos: ['eletrico'], formas: [[81, 'Magnemite'], [82, 'Magneton'], [462, 'Magnezone']],
    hp: 550, dano: 50, vel: 0.7, alc: 4, arm: 25, mana: [0, 80], hab: hab('Canhão Zap', 'atordoa', [260, 390, 600], { seg: 1.5 }) },
  seel: { custo: 2, tipos: ['agua', 'gelo'], formas: [[86, 'Seel'], [87, 'Dewgong'], [87, 'Dewgong']],
    hp: 750, dano: 45, vel: 0.6, alc: 1, arm: 40, mana: [40, 90], hab: hab('Raio de Gelo', 'area', [150, 220, 340], { raio: 2 }) },
  horsea: { custo: 2, tipos: ['agua', 'dragao'], formas: [[116, 'Horsea'], [117, 'Seadra'], [230, 'Kingdra']],
    hp: 500, dano: 55, vel: 0.7, alc: 4, arm: 15, mana: [0, 70], hab: hab('Jato d\'Água', 'golpe', [260, 390, 600]) },

  // ----- custo 3 -----
  dratini: { custo: 3, tipos: ['dragao'], formas: [[147, 'Dratini'], [148, 'Dragonair'], [149, 'Dragonite']],
    hp: 800, dano: 65, vel: 0.7, alc: 1, arm: 35, mana: [0, 80], hab: hab('Fúria do Dragão', 'area', [300, 450, 700], { raio: 1 }) },
  staryu: { custo: 3, tipos: ['agua', 'psiquico'], formas: [[120, 'Staryu'], [121, 'Starmie'], [121, 'Starmie']],
    hp: 650, dano: 60, vel: 0.75, alc: 4, arm: 20, mana: [0, 70], hab: hab('Psíquico', 'golpe', [320, 480, 750]) },
  onix: { custo: 3, tipos: ['pedra'], formas: [[95, 'Onix'], [208, 'Steelix'], [208, 'Steelix']],
    hp: 950, dano: 50, vel: 0.55, alc: 1, arm: 60, mana: [50, 100], hab: hab('Endurecer', 'escudo', [500, 750, 1100]) },
  elekid: { custo: 3, tipos: ['eletrico'], formas: [[239, 'Elekid'], [125, 'Electabuzz'], [466, 'Electivire']],
    hp: 750, dano: 65, vel: 0.75, alc: 1, arm: 30, mana: [20, 80], hab: hab('Soco Trovão', 'atordoa', [280, 420, 650], { seg: 1 }) },
  ponyta: { custo: 3, tipos: ['fogo'], formas: [[77, 'Ponyta'], [78, 'Rapidash'], [78, 'Rapidash']],
    hp: 700, dano: 65, vel: 0.8, alc: 1, arm: 30, mana: [0, 70], hab: hab('Roda de Fogo', 'area', [260, 390, 600], { raio: 1 }) },
  drowzee: { custo: 3, tipos: ['psiquico'], formas: [[96, 'Drowzee'], [97, 'Hypno'], [97, 'Hypno']],
    hp: 750, dano: 50, vel: 0.65, alc: 3, arm: 25, mana: [40, 100], hab: hab('Hipnose', 'atordoa', [150, 220, 350], { seg: 2.5 }) },
  swinub: { custo: 3, tipos: ['gelo', 'pedra'], formas: [[220, 'Swinub'], [221, 'Piloswine'], [473, 'Mamoswine']],
    hp: 900, dano: 55, vel: 0.6, alc: 1, arm: 45, mana: [40, 100], hab: hab('Avalanche', 'area', [200, 300, 460], { raio: 2 }) },
  exeggcute: { custo: 3, tipos: ['planta', 'psiquico'], formas: [[102, 'Exeggcute'], [103, 'Exeggutor'], [103, 'Exeggutor']],
    hp: 700, dano: 55, vel: 0.65, alc: 3, arm: 25, mana: [20, 90], hab: hab('Barragem de Ovos', 'area', [280, 420, 650], { raio: 1 }) },
  misdreavus: { custo: 3, tipos: ['fantasma'], formas: [[200, 'Misdreavus'], [429, 'Mismagius'], [429, 'Mismagius']],
    hp: 650, dano: 55, vel: 0.7, alc: 3, arm: 20, mana: [0, 80], hab: hab('Bola Sombria', 'golpe', [330, 500, 780]) },

  // ----- custo 4 -----
  lapras: { custo: 4, tipos: ['agua', 'gelo'], formas: [[131, 'Lapras'], [131, 'Lapras'], [131, 'Lapras']],
    hp: 1000, dano: 65, vel: 0.65, alc: 1, arm: 45, mana: [50, 110], hab: hab('Nevasca', 'area', [300, 450, 900], { raio: 2 }) },
  snorlax: { custo: 4, tipos: ['normal'], formas: [[143, 'Snorlax'], [143, 'Snorlax'], [143, 'Snorlax']],
    hp: 1200, dano: 70, vel: 0.55, alc: 1, arm: 50, mana: [60, 120], hab: hab('Descansar', 'cura', [600, 900, 2000], { si: true }) },
  aerodactyl: { custo: 4, tipos: ['pedra', 'voador'], formas: [[142, 'Aerodactyl'], [142, 'Aerodactyl'], [142, 'Aerodactyl']],
    hp: 900, dano: 80, vel: 0.8, alc: 1, arm: 35, mana: [0, 70], hab: hab('Pedra Afiada', 'golpe', [400, 600, 1200]) },
  jynx: { custo: 4, tipos: ['psiquico', 'gelo'], formas: [[124, 'Jynx'], [124, 'Jynx'], [124, 'Jynx']],
    hp: 750, dano: 60, vel: 0.7, alc: 4, arm: 20, mana: [20, 90], hab: hab('Beijo Amoroso', 'atordoa', [300, 450, 900], { seg: 2, raio: 1 }) },
  hitmonchan: { custo: 4, tipos: ['lutador'], formas: [[107, 'Hitmonchan'], [107, 'Hitmonchan'], [107, 'Hitmonchan']],
    hp: 950, dano: 75, vel: 0.8, alc: 1, arm: 40, mana: [0, 70], hab: hab('Soco Mach', 'golpe', [380, 570, 1100]) },

  // ----- custo 5 -----
  mewtwo: { custo: 5, tipos: ['psiquico'], formas: [[150, 'Mewtwo'], [150, 'Mewtwo'], [150, 'Mewtwo']],
    hp: 1000, dano: 90, vel: 0.8, alc: 4, arm: 30, mana: [30, 100], hab: hab('Psicorruptura', 'area', [600, 900, 3000], { raio: 1 }) },
  mew: { custo: 5, tipos: ['psiquico'], formas: [[151, 'Mew'], [151, 'Mew'], [151, 'Mew']],
    hp: 1000, dano: 70, vel: 0.75, alc: 3, arm: 35, mana: [40, 90], hab: hab('Metrônomo', 'metronomo', [450, 700, 2200], { raio: 1, seg: 1.5, n: 3 }) },
  articuno: { custo: 5, tipos: ['gelo', 'voador'], formas: [[144, 'Articuno'], [144, 'Articuno'], [144, 'Articuno']],
    hp: 1050, dano: 75, vel: 0.7, alc: 4, arm: 35, mana: [40, 110], hab: hab('Nevasca', 'area', [450, 700, 2500], { raio: 2 }) },
  zapdos: { custo: 5, tipos: ['eletrico', 'voador'], formas: [[145, 'Zapdos'], [145, 'Zapdos'], [145, 'Zapdos']],
    hp: 1050, dano: 85, vel: 0.8, alc: 4, arm: 30, mana: [30, 100], hab: hab('Trovão', 'multi', [380, 600, 2200], { n: 3 }) },
  moltres: { custo: 5, tipos: ['fogo', 'voador'], formas: [[146, 'Moltres'], [146, 'Moltres'], [146, 'Moltres']],
    hp: 1100, dano: 85, vel: 0.75, alc: 3, arm: 35, mana: [30, 100], hab: hab('Lança-Chamas', 'area', [450, 700, 2500], { raio: 1 }) },
};
Object.keys(LINHAS).forEach(k => { LINHAS[k].key = k; });
const LINHA_KEYS = Object.keys(LINHAS);

// Pokémon selvagens das rodadas contra o ambiente (não aparecem na loja)
const SELVAGENS = {
  sRattata: { custo: 1, tipos: ['normal'], formas: [[19, 'Rattata'], [20, 'Raticate'], [20, 'Raticate']], hp: 320, dano: 28, vel: 0.6, alc: 1, arm: 10, mana: [0, 0], hab: null },
  sSpearow: { custo: 1, tipos: ['voador'], formas: [[21, 'Spearow'], [22, 'Fearow'], [22, 'Fearow']], hp: 300, dano: 32, vel: 0.65, alc: 1, arm: 10, mana: [0, 0], hab: null },
  sEkans:   { custo: 1, tipos: ['veneno'], formas: [[23, 'Ekans'], [24, 'Arbok'], [24, 'Arbok']], hp: 360, dano: 30, vel: 0.6, alc: 1, arm: 15, mana: [0, 0], hab: null },
  sMagikarp: { custo: 1, tipos: ['agua'], formas: [[129, 'Magikarp'], [129, 'Magikarp'], [129, 'Magikarp']], hp: 300, dano: 10, vel: 0.5, alc: 1, arm: 5, mana: [0, 0], hab: null },
  sGyarados: { custo: 4, tipos: ['agua'], formas: [[130, 'Gyarados'], [130, 'Gyarados'], [130, 'Gyarados']], hp: 1600, dano: 80, vel: 0.65, alc: 1, arm: 40, mana: [0, 90], hab: hab('Hidro Bomba', 'area', [300, 450, 700], { raio: 1 }) },
};
Object.keys(SELVAGENS).forEach(k => { SELVAGENS[k].key = k; SELVAGENS[k].selvagem = true; });
const linhaDe = (k) => LINHAS[k] || SELVAGENS[k];

// ---------- Estrelas ----------
const ESTRELA = { 1: { hp: 1, dano: 1 }, 2: { hp: 1.8, dano: 1.5 }, 3: { hp: 3.24, dano: 2.25 } };
const copiasDe = (star) => Math.pow(3, star - 1);

// ---------- Itens ----------
// Componentes: dois no mesmo Pokémon se combinam num item completo.
const COMPONENTES = {
  colete: { nome: 'Colete de Assalto', cor: '#8a94b8', desc: '+20 de armadura.', st: { arm: 20 } },
  faixa:  { nome: 'Faixa Muscular',    cor: '#e2384e', desc: '+10 de dano.', st: { dano: 10 } },
  garra:  { nome: 'Garra Rápida',      cor: '#ffcf3a', desc: '+15% de velocidade de ataque.', st: { vel: 0.15 } },
  restos: { nome: 'Restos',            cor: '#5fe07a', desc: '+150 de vida.', st: { hp: 150 } },
  sino:   { nome: 'Sino da Concha',    cor: '#4aa8ff', desc: '+15 de mana inicial.', st: { mana: 15 } },
};
const COMPONENTE_KEYS = Object.keys(COMPONENTES);
const chaveItem = (a, b) => [a, b].sort().join('+');
const ITENS = {
  'faixa+faixa':   { nome: 'Banda de Escolha',  st: { dano: 20 },             ef: { danoMul: 0.2 },  desc: 'Causa +20% de dano.' },
  'faixa+garra':   { nome: 'Garra Afiada',      st: { dano: 10, vel: 0.15 },  ef: { acumulaVel: 0.05 }, desc: 'Cada ataque dá +5% de velocidade de ataque (acumula).' },
  'faixa+restos':  { nome: 'Orbe da Vida',      st: { dano: 10, hp: 150 },    ef: { rouboVida: 0.25 }, desc: 'Cura 25% do dano de ataque causado.' },
  'colete+faixa':  { nome: 'Capacete Rochoso',  st: { dano: 10, arm: 20 },    ef: { reflete: 0.3 },  desc: 'Devolve 30% do dano de ataque recebido a quem atacou.' },
  'faixa+sino':    { nome: 'Lente de Mira',     st: { dano: 10, mana: 15 },   ef: { crit: 0.25 },    desc: '25% de chance de acerto crítico (dano dobrado).' },
  'garra+garra':   { nome: 'Presa Afiada',       st: { vel: 0.3 },             ef: { duplo: 0.25 },   desc: '25% de chance de atacar duas vezes seguidas.' },
  'garra+restos':  { nome: 'Fita do Foco',      st: { vel: 0.15, hp: 150 },   ef: { fita: 1 },       desc: 'Sobrevive uma vez a um golpe fatal com 1 de vida.' },
  'colete+garra':  { nome: 'Pó Brilhante',      st: { vel: 0.15, arm: 20 },   ef: { esquiva: 0.25 }, desc: '25% de chance de esquivar de ataques.' },
  'garra+sino':    { nome: 'Erva Mental',       st: { vel: 0.15, mana: 15 },  ef: { manaAtaque: 6 }, desc: 'Ganha +6 de mana a cada ataque.' },
  'restos+restos': { nome: 'Raiz Grande',   st: { hp: 400 },              ef: { regen: 3 },      desc: 'Regenera 3% da vida máxima por segundo.' },
  'colete+restos': { nome: 'Baga Sitrus',       st: { hp: 150, arm: 20 },     ef: { sitrus: 0.35 },  desc: 'Ao cair abaixo de 40% de vida, cura 35% da vida máxima (uma vez).' },
  'restos+sino':   { nome: 'Sino Suave',  st: { hp: 150, mana: 15 },    ef: { rouboHab: 0.3 }, desc: 'Habilidades curam 30% do dano que causam.' },
  'colete+colete': { nome: 'Eviolita',     st: { arm: 40 },              ef: { redHab: 0.3 },   desc: 'Recebe 30% menos dano de habilidades.' },
  'colete+sino':   { nome: 'Argila Luminosa',    st: { arm: 20, mana: 15 },    ef: { escudoIni: 0.3 }, desc: 'Começa o combate com escudo de 30% da vida máxima por 6 s.' },
  'sino+sino':     { nome: 'Óculos Sábios',     st: { mana: 15, pdh: 40 },    ef: { manaVolta: 25 }, desc: '+40 de poder de habilidade. Depois de lançar a habilidade, já começa com 25 de mana.' },
};

// Placas: dão o tipo ao Pokémon que segura (conta para a sinergia e para a vantagem de tipo).
// Não se combinam; vêm dos chefes selvagens (rodada X-7) e do carrossel.
const NOMES_PLACA = {
  fogo: 'Placa da Chama', agua: 'Placa Respingo', planta: 'Placa Prado', eletrico: 'Placa Zap', psiquico: 'Placa Mente',
  voador: 'Placa Céu', veneno: 'Placa Tóxica', pedra: 'Placa Pedra', lutador: 'Placa Punho', normal: 'Lenço de Seda',
  fantasma: 'Placa Assombrada', dragao: 'Placa Draco', gelo: 'Placa Gelo',
};
const tipoDaPlaca = (k) => (typeof k === 'string' && k.startsWith('placa:') ? k.slice(6) : null);
const ehComponente = (k) => !!COMPONENTES[k];
function infoItem(k) {
  const t = tipoDaPlaca(k);
  if (t) return { nome: NOMES_PLACA[t], st: {}, ef: {}, desc: `O Pokémon ganha o tipo ${TIPOS[t].nome} (conta para a sinergia).`, placa: t };
  return COMPONENTES[k] || ITENS[k];
}
const placaAleatoria = () => 'placa:' + TIPO_KEYS[Math.floor(Math.random() * TIPO_KEYS.length)];
const MAX_ITENS = 3;

// ---------- Níveis, XP e chances da loja ----------
// xp: XP necessária para passar DESTE nível para o próximo
const NIVEIS = {
  1: { xp: 2,  odds: [100, 0, 0, 0, 0] },
  2: { xp: 6,  odds: [100, 0, 0, 0, 0] },
  3: { xp: 10, odds: [75, 25, 0, 0, 0] },
  4: { xp: 20, odds: [55, 30, 15, 0, 0] },
  5: { xp: 36, odds: [45, 33, 20, 2, 0] },
  6: { xp: 48, odds: [30, 40, 25, 5, 0] },
  7: { xp: 72, odds: [19, 30, 40, 10, 1] },
  8: { xp: 84, odds: [18, 25, 32, 22, 3] },
  9: { xp: 0,  odds: [10, 20, 25, 35, 10] },
};
const NIVEL_MAX = 9;

// Cópias de cada Pokémon no pool compartilhado, por custo
const POOL_TAMANHO = { 1: 22, 2: 18, 3: 14, 4: 10, 5: 8 };

// ---------- Economia ----------
const VIDA_INICIAL = 100;
const CUSTO_ATUALIZAR = 2;
const CUSTO_XP = 4;
const XP_COMPRA = 4;
const XP_RODADA = 2;
const BANCO_SLOTS = 9;
const ITENS_BANCO = 10;
// Campo de batalha livre (sem grade), em "passos": 10 de largura por 8 de fundo.
// y < 4: lado do adversário · y > 4: seu lado
const MUNDO_L = 10;
const MUNDO_A = 8;
const MEU_LADO = { x0: 0.45, x1: 9.55, y0: 4.45, y1: 7.65 };
const ESPACO_MIN = 0.95;   // distância mínima entre dois Pokémon posicionados
const N_JOGADORES = 8;

// Dano ao perder um PvP: base do estágio + 1 por Pokémon inimigo vivo
const DANO_ESTAGIO = [0, 0, 2, 5, 8, 10, 12, 17, 17, 17];

// Treinadores controlados pelo computador (avatar = id do sprite)
const TREINADORES = [
  { nome: 'Brock',    avatar: 95,  fav: ['pedra', 'lutador'] },
  { nome: 'Misty',    avatar: 121, fav: ['agua', 'psiquico'] },
  { nome: 'Lt. Surge', avatar: 26, fav: ['eletrico', 'normal'] },
  { nome: 'Erika',    avatar: 45,  fav: ['planta', 'veneno'] },
  { nome: 'Koga',     avatar: 94,  fav: ['veneno', 'fantasma'] },
  { nome: 'Sabrina',  avatar: 65,  fav: ['psiquico', 'gelo'] },
  { nome: 'Blaine',   avatar: 59,  fav: ['fogo', 'voador'] },
  { nome: 'Lance',    avatar: 149, fav: ['dragao', 'agua'] },
  { nome: 'Lorelei',  avatar: 131, fav: ['gelo', 'agua'] },
];

// ---------- Estrutura dos estágios ----------
// Estágio 1: 3 rodadas contra selvagens. Estágio 2+: 7 rodadas
//   X-1, X-2, X-3 PvP · X-4 carrossel · X-5, X-6 PvP · X-7 selvagens (chefe)
function tipoRodada(estagio, r) {
  if (estagio === 1) return 'pve';
  if (r === 4) return 'carrossel';
  if (r === 7) return 'pve';
  return 'pvp';
}
function rodadasNoEstagio(estagio) { return estagio === 1 ? 3 : 7; }

// Ondas de Pokémon selvagens: [linha, estrela, coluna 0-6, fileira 0-2 (0 = fundo)]
function ondaSelvagem(estagio, r) {
  if (estagio === 1) {
    if (r === 1) return [['sRattata', 1, 2, 1], ['sRattata', 1, 4, 1]];
    if (r === 2) return [['sRattata', 1, 2, 1], ['sRattata', 1, 4, 1], ['sSpearow', 1, 3, 2]];
    return [['sSpearow', 1, 1, 2], ['sSpearow', 1, 5, 2], ['sEkans', 1, 2, 1], ['sEkans', 1, 4, 1]];
  }
  if (estagio === 2) return [['onix', 2, 3, 2], ['geodude', 2, 2, 1], ['geodude', 2, 4, 1]];
  if (estagio === 3) return [['sGyarados', 1, 3, 2], ['sMagikarp', 2, 1, 2], ['sMagikarp', 2, 5, 2], ['sMagikarp', 2, 3, 0]];
  if (estagio === 4) return [['snorlax', 2, 3, 2], ['meowth', 3, 2, 1], ['meowth', 3, 4, 1], ['pidgey', 3, 3, 0]];
  return [['dratini', 3, 3, 2], ['dratini', 2, 2, 1], ['dratini', 2, 4, 1], ['lapras', 2, 3, 0], ['articuno', 1, 1, 0]];
}

// Recompensa das rodadas contra selvagens: componentes e ouro
function recompensaSelvagem(estagio, r) {
  if (estagio === 1) return { itens: r === 2 ? 2 : 1, ouro: r === 3 ? 2 : 0 };
  return { itens: 2, ouro: 3, placa: estagio >= 3 };
}

// ---------- sprites dos itens (PokéSprite, versão com contorno) ----------
// https://msikma.github.io/pokesprite/ · arquivos em assets/itens/
const SPRITE_ITEM = {
  faixa: 'hold-item_muscle-band', garra: 'hold-item_quick-claw', restos: 'hold-item_leftovers', colete: 'hold-item_assault-vest', sino: 'hold-item_shell-bell',
  'faixa+faixa': 'hold-item_choice-band', 'faixa+garra': 'evo-item_razor-claw', 'faixa+restos': 'hold-item_life-orb', 'colete+faixa': 'hold-item_rocky-helmet',
  'faixa+sino': 'hold-item_scope-lens', 'garra+garra': 'evo-item_razor-fang', 'garra+restos': 'hold-item_focus-sash', 'colete+garra': 'hold-item_bright-powder',
  'garra+sino': 'hold-item_mental-herb', 'restos+restos': 'hold-item_big-root', 'colete+restos': 'berry_sitrus', 'restos+sino': 'other-item_soothe-bell',
  'colete+colete': 'hold-item_eviolite', 'colete+sino': 'hold-item_light-clay', 'sino+sino': 'hold-item_wise-glasses',
  'placa:fogo': 'plate_flame', 'placa:agua': 'plate_splash', 'placa:planta': 'plate_meadow', 'placa:eletrico': 'plate_zap', 'placa:psiquico': 'plate_mind',
  'placa:voador': 'plate_sky', 'placa:veneno': 'plate_toxic', 'placa:pedra': 'plate_stone', 'placa:lutador': 'plate_fist', 'placa:fantasma': 'plate_spooky',
  'placa:dragao': 'plate_draco', 'placa:gelo': 'plate_icicle', 'placa:normal': 'hold-item_silk-scarf',
  ficha: 'hold-item_amulet-coin', 'liga-poke': 'ball_poke', 'liga-grande': 'ball_great', 'liga-ultra': 'ball_ultra', 'liga-mestra': 'ball_master', xp: 'medicine_rare-candy', ouro: 'valuable-item_nugget',
};
// ---------- movimento antes da habilidade (coreografia da batalha) ----------
// teleporte: some e reaparece atrás do alvo · voo: sobe e mergulha no alvo · investida: avança em disparada
const MOVIMENTO = {
  gastly: 'teleporte', abra: 'teleporte', misdreavus: 'teleporte', mew: 'teleporte', mewtwo: 'teleporte',
  charmander: 'voo', pidgey: 'voo', zubat: 'voo', aerodactyl: 'voo', dratini: 'voo', articuno: 'voo', zapdos: 'voo', moltres: 'voo',
  growlithe: 'investida', ponyta: 'investida', machop: 'investida', hitmonchan: 'investida', poliwag: 'investida', elekid: 'investida', pichu: 'investida',
  geodude: 'cavar', onix: 'cavar', swinub: 'cavar',
  squirtle: 'surfar', seel: 'surfar', lapras: 'surfar', horsea: 'surfar',
  staryu: 'giro', meowth: 'giro',
  drowzee: 'levitar', jynx: 'levitar', exeggcute: 'levitar',
};
