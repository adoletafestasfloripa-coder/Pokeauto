'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: peças visuais no estilo do Pokélatro
//  - Ícones em pixel art (círculo na cor + símbolo branco 12x12),
//    mesmo desenho dos ícones de tipo do Pokélatro.
//  - Sprites animados: recorte das folhas Idle/Attack (8 direções).
// =====================================================================

// ---------- símbolos 12x12 ----------
const SIMBOLOS = {
  // tipos (iguais aos do Pokélatro)
  normal: ['....XXXX....', '..XXXXXXXX..', '.XXX....XXX.', '.XX......XX.', 'XX........XX', 'XX........XX',
    'XX........XX', 'XX........XX', '.XX......XX.', '.XXX....XXX.', '..XXXXXXXX..', '....XXXX....'],
  fogo: ['.....X......', '....XX......', '....XXX.....', '...XXXX..X..', '...XXXXX.X..', '..XXXXXXXX..',
    '..XXX.XXXX..', '.XXX...XXXX.', '.XX.....XXX.', '.XX.....XXX.', '..XX...XXX..', '...XXXXXX...'],
  agua: ['.....XX.....', '.....XX.....', '....XXXX....', '....XXXX....', '...XXXXXX...', '..XXXXXXXX..',
    '..XXXXXXXX..', '.XX.XXXXXXX.', '.XX.XXXXXXX.', '.XXX..XXXXX.', '..XXXXXXXX..', '...XXXXXX...'],
  planta: ['.........XXX', '......XXXXXX', '....XXXXXXXX', '...XXXXXXX.X', '..XXXXXXX.XX', '..XXXXXX.XXX',
    '.XXXXX..XXXX', '.XXXX.XXXXX.', '.XX..XXXXX..', '.X.XXXXXX...', 'X..XXXX.....', 'X...........'],
  eletrico: ['......XXXXX.', '.....XXXXX..', '....XXXXX...', '...XXXXX....', '..XXXXXXXXX.', '.XXXXXXXXX..',
    '.....XXXX...', '....XXXX....', '...XXXX.....', '..XXX.......', '.XX.........', 'X...........'],
  gelo: ['.....XX.....', '..X..XX..X..', '...X.XX.X...', '....XXXX....', 'X..XXXXXX..X', 'XXXXX..XXXXX',
    'XXXXX..XXXXX', 'X..XXXXXX..X', '....XXXX....', '...X.XX.X...', '..X..XX..X..', '.....XX.....'],
  inseto: ['..X......X..', '...X....X...', '....XXXX....', '...XXXXXX...', 'X.XX.XX.XX.X', '.XXXXXXXXXX.',
    '..XXXXXXXX..', 'X.XXXXXXXX.X', '.XXXXXXXXXX.', '..XXXXXXXX..', '.X..XXXX..X.', 'X....XX....X'],
  lutador: ['............', '..XXXXXXX...', '.XX.X.X.XX..', '.XX.X.X.XXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.',
    '.XX.XXXXXXX.', '.XXX.XXXXXX.', '..XXXXXXXX..', '..XXXXXXXX..', '..XXXXXXXX..', '............'],
  veneno: ['.......XXX..', '......XXXXX.', '......XX.XX.', '......XXXXX.', '..XXX..XXX..', '.XXXXX......',
    '.XX.XXX.....', '.XXXXXX.....', '..XXXX..XX..', '.......XXXX.', '.......XXXX.', '........XX..'],
  voador: ['............', '.........XXX', '.......XXXX.', '.....XXXXXX.', '....XXXXXX..', '..XXXXXXXX..',
    '.XXXXXXXX...', 'XXXXX.XXX...', 'XXXX.XXX....', 'XXX.XXX.....', '.XXXX.......', '............'],
  psiquico: ['...XXXXXX...', '..XX....XX..', '.XX.XXXX.XX.', '.X.XX..XX.X.', 'XX.X.XX.X.XX', 'X..X.X.XX..X',
    'X..X.X....X.', 'X..X.XXXXX..', 'XX..X.......', '.XX..XXXXX..', '..XXX....XX.', '....XXXXXX..'],
  pedra: ['............', '....XXXXX...', '...XXXXXXX..', '..XXXXXXXXX.', '..XXXXX.XXX.', '.XXXXX.XXXX.',
    '.XXXX.XXXXX.', 'XXXXXXXXXXX.', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '............', '............'],
  fantasma: ['...XXXXXX...', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XX..XX..XX.', '.XX..XX..XX.', '.XXXXXXXXXX.',
    '.XXXX..XXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.XX.XX.XX.X.', '.X..X..X..X.'],
  dragao: ['XXX.........', '.XXXX.......', '..XXXXX.....', '..XXXXXXX...', '...XXXXXXX..', '...XXX.XXXX.',
    '....XX..XXXX', '....XXX..XXX', '.....XXX..XX', '......XXX..X', '.......XXX..', '........XX..'],
  // itens
  faixa: ['..........XX', '.........XXX', '........XXX.', '.......XXX..', '......XXX...', '.X...XXX....',
    '.XX.XXX.....', '..XXXX......', '...XX.......', '..XXXX......', '.XX..XX.....', 'XX..........'],
  garra: ['X...X...X...', 'XX..XX..XX..', '.X...X...X..', '.XX..XX..XX.', '..X...X...X.', '..XX..XX..XX',
    '...X...X...X', '...X...X...X', '..XX..XX..XX', '............', '............', '............'],
  restos: ['.....X......', '....X.XX....', '..XXXXXXXX..', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX',
    'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '..XXX..XXX..', '............'],
  colete: ['XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XX.XXXXXX.XX', 'XX.XXXXXX.XX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX',
    '.XXXXXXXXXX.', '.XXXXXXXXXX.', '..XXXXXXXX..', '...XXXXXX...', '....XXXX....', '.....XX.....'],
  sino: ['.....XX.....', '....XXXX....', '...XXXXXX...', '...XXXXXX...', '..XXXXXXXX..', '..XXXXXXXX..',
    '..XXXXXXXX..', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.....XX.....', '.....XX.....'],
  estrela: ['.....XX.....', '.....XX.....', '....XXXX....', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '..XXXXXXXX..',
    '...XXXXXX...', '...XXXXXX...', '..XXX..XXX..', '..XX....XX..', '.XX......XX.', '............'],
  // grupos especiais e cadeado
  pokebola: ['...XXXXXX...', '.XXXXXXXXXX.', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXXX....XXXX', 'X...X..X...X',
    'X...X..X...X', 'XXXX....XXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '...XXXXXX...'],
  aves: ['............', 'X..........X', 'XX........XX', 'XXX......XXX', '.XXX.XX.XXX.', '..XXXXXXXX..',
    '...XXXXXX...', '....XXXX....', '....XXXX....', '...XX..XX...', '..XX....XX..', '............'],
  dupla: ['............', '.XXX....XXX.', 'XXXXX..XXXXX', 'XX.XX..XX.XX', 'XXXXX..XXXXX', '.XXX....XXX.',
    '..X......X..', '.XXX....XXX.', 'X.X.X..X.X.X', '..X......X..', '.X.X....X.X.', 'X...X..X...X'],
  insignia: ['...XXXXXX...', '..XXXXXXXX..', '.XXX....XXX.', 'XXX.XXXX.XXX', 'XX.XXXXXX.XX', 'XX.XX..XX.XX',
    'XX.XX..XX.XX', 'XX.XXXXXX.XX', 'XXX.XXXX.XXX', '.XXX....XXX.', '..XXXXXXXX..', '...XXXXXX...'],
  coroa: ['............', 'X....XX....X', 'XX..XXXX..XX', 'XXX.XXXX.XXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX',
    'XX.XXXXXX.XX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '............', '............', '............'],
  bebe: ['............', '....XXXX....', '...X....X...', '...X....X...', '....XXXX....', '.XXXXXXXXXX.',
    'XXXXXXXXXXXX', 'XXXXX..XXXXX', '.XXXX..XXXX.', '..XXXXXXXX..', '............', '............'],
  cadeado: ['...XXXXXX...', '..XX....XX..', '..X......X..', '..X......X..', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX',
    'XXXXX..XXXXX', 'XXXXX..XXXXX', 'XXXXXX.XXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.'],
  // status
  moeda: ['....XXXX....', '...XX..XX...', '..XX......X.', '..XX........', '...XXXX.....', '.....XXXX...',
    '........XX..', '........XX..', '.X......XX..', '..XX..XX....', '...XXXX.....', '............'],
  vida: ['............', '..XX....XX..', '.XXXX..XXXX.', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX',
    '.XXXXXXXXXX.', '..XXXXXXXX..', '...XXXXXX...', '....XXXX....', '.....XX.....', '............'],
  nivel: ['.....XX.....', '....XXXX....', '...XXXXXX...', '..XXXXXXXX..', '.XXXXXXXXXX.', '....XXXX....',
    '....XXXX....', '....XXXX....', '....XXXX....', '....XXXX....', '............', '............'],
  rodada: ['.X..........', '.XXXXXXXX...', '.XXXXXXXXX..', '.XXXXXXXX...', '.XXXXXXX....', '.X..........',
    '.X..........', '.X..........', '.X..........', '.X..........', 'XXX.........', '............'],
  espadas: ['X..........X', 'XX........XX', '.XX......XX.', '..XX....XX..', '...XX..XX...', '....XXXX....',
    '....XXXX....', '...XX..XX...', '.XXX....XXX.', '.XX......XX.', 'X.X......X.X', '............'],
  carrossel: ['....XXXX....', '..XX....XX..', '.X..XXXX..X.', '.X.X....X.X.', 'X.X......X.X', 'XXXXXXXXXXXX',
    'XXXXXXXXXXXX', 'X.X......X.X', '.X.X....X.X.', '.X..XXXX..X.', '..XX....XX..', '....XXXX....'],
  selvagem: ['............', '.XX......XX.', 'XXXX....XXXX', 'XXXX....XXXX', '.XX......XX.', '............',
    '....XXXX....', '...XXXXXX...', '..XXXXXXXX..', '..XXXXXXXX..', '...XXXXXX...', '............'],
};

const CORES_ICONE = {
  moeda: '#e0a400', vida: '#e2384e', nivel: '#27a356', rodada: '#2f7de1',
  espadas: '#d03a62', carrossel: '#e0a400', selvagem: '#4cb04a',
};

function escurecer(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
}

// Desenha o ícone 18x18: círculo (uma ou duas cores), contorno, brilho e símbolo.
function desenharIcone(cores, mapa) {
  const cv = document.createElement('canvas');
  cv.width = 18; cv.height = 18;
  const x = cv.getContext('2d');
  const px = (a, b, c) => { x.fillStyle = c; x.fillRect(a, b, 1, 1); };
  for (let j = 0; j < 18; j++) {
    for (let i = 0; i < 18; i++) {
      const d = Math.hypot(i - 8.5, j - 8.5);
      if (d > 8.7) continue;
      const cor = cores.length > 1 && i + j > 17 ? cores[1] : cores[0];
      if (d > 7.7) { px(i, j, escurecer(cor, 0.55)); continue; }
      const luz = -(i - 8.5) - (j - 8.5);
      px(i, j, luz > 7 ? escurecer(cor, 1.18) : luz < -8 ? escurecer(cor, 0.82) : cor);
    }
  }
  const sombra = escurecer(cores[0], 0.5);
  mapa.forEach((linha, j) => [...linha].forEach((ch, i) => { if (ch === 'X') px(i + 3, j + 4, sombra); }));
  mapa.forEach((linha, j) => [...linha].forEach((ch, i) => { if (ch === 'X') px(i + 3, j + 3, '#ffffff'); }));
  return cv.toDataURL();
}

// ---------- itens: cada um com o seu desenho em pixel (contorno automático) ----------
// Letras = cores da paleta do item; w = branco; '.' = vazio.
const DESENHO_ITEM = {
  colete: [{ a: '#6a78c8', b: '#d8d0f0' }, ['..aa....aa..', '.aaaa..aaaa.', '.aaab..baaa.', 'aaaabbbbaaaa', 'aaaab..baaaa', 'aaaab..baaaa',
    'aaaabbbbaaaa', 'aaaab..baaaa', 'aaaab..baaaa', 'aaaabbbbaaaa', '.aaa....aaa.', '............']],
  faixa: [{ a: '#e2384e', b: '#ff8a3a' }, ['............', '...aaaaaa...', '..aa....aa..', '.aa......aa.', '.aw.......a.', '.a........a.',
    '.a........a.', '.aa......aab', '..aa....aabb', '...aaaaaa.b.', '..........b.', '............']],
  garra: [{ a: '#ffcf3a', b: '#4a6ac8' }, ['.........aa.', '........aaa.', '.......aaa..', '..b...aaa...', '.bbb.aaa....', 'bbbbbaa.....',
    'bbbbbbb.....', '.bbbbbbb....', '..bbbbbbb...', '...bbb.bbb..', '....b...bb..', '............']],
  restos: [{ a: '#e2384e', y: '#ffe9b8', b: '#8a5a2a', c: '#6a4020', g: '#5fe07a' }, ['.....c......', '....cg......', '..aaaaaa....', '.aawaaaaa...',
    '.aaaaaaaaa..', '..ybyyyyy...', '...yyyyy....', '...yyyyy....', '..aaaaaaa...', '.aaaaaaaaa..', '..aaaaaaa...', '............']],
  sino: [{ a: '#4aa8ff', b: '#2a6ad8', c: '#ffcf3a' }, ['.....aa.....', '....awaa....', '...aaaaaa...', '...aaaaaa...', '..aaaaaaaa..', '..aaaaaaaa..',
    '.aaaaaaaaaa.', 'bbbbbbbbbbbb', '.bbbbbbbbbb.', '.....cc.....', '.....cc.....', '............']],
  'faixa+faixa': [{ a: '#e2384e', c: '#ffcf3a' }, ['............', '............', '..aaaaaaaa..', '.aaaaaaaaaa.', 'aaaacccaaaaa', 'aaacwccaaaaa',
    'aaaacccaaaaa', '.aaaaaaaaaa.', '..aaaaaaaa..', '............', '............', '............']],
  'faixa+garra': [{ a: '#c8d0f0', b: '#8a5a2a' }, ['..........ww', '.........waw', '........aaw.', '.......aaa..', '......aaa...', '.....aaa....',
    '..b.aaa.....', '...bba......', '...bb.......', '..b..b......', '.b..........', '............']],
  'faixa+restos': [{ a: '#a8102a', b: '#ff6a8a' }, ['....aaaa....', '..aaaaaaaa..', '.aawwaaaaaa.', '.awwaaaaaaa.', 'aaaaaaaaaaaa', 'aaaaaabaaaaa',
    'aaaaabbbaaaa', 'aaaaaabaaaaa', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '..aaaaaaaa..', '....aaaa....']],
  'colete+faixa': [{ a: '#8a7a5a', b: '#c8b888', c: '#5a4a3a' }, ['............', '....aaaa....', '..aabaabaa..', '.aaaaaaaaaa.', '.abaaabaaba.', 'aaaaaaaaaaaa',
    'aabaaaabaaaa', 'aaaaaaaaaaaa', 'cccccccccccc', 'c..........c', '............', '............']],
  'faixa+sino': [{ a: '#e2384e', b: '#4aa8ff' }, ['....aaaa....', '..aa....aa..', '.a..wwbb..a.', '.a.wbbbbb.a.', 'a..bbbbbb..a', 'a..bbbbbb..a',
    'a..bbbbbb..a', '.a..bbbb..a.', '.a........a.', '..aa....aa..', '....aaaa....', '............']],
  'garra+garra': [{ a: '#ffcf3a', b: '#4a6ac8' }, ['..aa....aa..', '.aaa...aaa..', 'aaa...aaa...', 'aa...aaa....', 'a...aaa.....', '...bbbbb....',
    '..bbbbbbb...', '.bbbbbbbbb..', '.bbb.bbbbb..', '..b...bb....', '............', '............']],
  'garra+restos': [{ a: '#ff8a3a', c: '#ffcf3a' }, ['.aa......aa.', 'aaaa....aaaa', 'aaaaa..aaaaa', '.aaaaaaaaaa.', '...aaccaa...', '...aaccaa...',
    '..aa....aa..', '.aa......aa.', 'aa........aa', 'a..........a', '............', '............']],
  'colete+garra': [{ a: '#ffe9a0' }, ['.....w......', '....waw.....', '.....w...w..', '..w.....waw.', '.waw.....w..', '..w..aa.....',
    '....aaaa....', '...aaaaaa...', '..aawaaaaa..', '.aaaaaaaaaa.', 'aaaaaaaaaaaa', '............']],
  'garra+sino': [{ a: '#ff7ac8', b: '#2a8a40', c: '#5fe07a' }, ['.....a......', '....aaa.....', '...aaaaa....', '..aaabaaa...', '.aaaabaaaa..', 'aaaa.b.aaaa.',
    '.aa..b..aa..', '.....b......', '....cbc.....', '...ccccc....', '............', '............']],
  'restos+restos': [{ a: '#ffcf3a', y: '#fff6c8', b: '#b47a00', c: '#6a4020', g: '#5fe07a' }, ['.....c......', '....cg......', '..aaaaaa....', '.aawaaaaa...',
    '.aaaaaaaaa..', '..ybyyyyy...', '...yyyyy....', '...yyyyy....', '..aaaaaaa...', '.aaaaaaaaa..', '..aaaaaaa...', '............']],
  'colete+restos': [{ a: '#f0d040', b: '#4cb04a' }, ['.....bb.....', '....b.b.....', '..aaaaaaa...', '.aaaaaaaaa..', 'aawaaaaaaaa.', 'aaaaaaaaaaa.',
    'aaaaaaaaaaa.', 'aaaaaaaaaaa.', '.aaaaaaaaa..', '..aaaaaaa...', '............', '............']],
  'restos+sino': [{ a: '#ffb8cc', b: '#e87aa8', c: '#ffcf3a' }, ['............', '....aaaa....', '..aabaabaa..', '.aabaabaabaa', 'aabaabaabaab', 'aabaabaabaab',
    '.aabaabaabaa', '..aaaaaaaa..', '....cccc....', '.....cc.....', '............', '............']],
  'colete+colete': [{ a: '#3a90d8', b: '#5cc8c0', c: '#ffb8cc' }, ['.....a......', '....aaa.....', '...aabaa....', '..aabbbaa...', '.aabbcbbaa..', 'aabbcccbbaa.',
    '.aabbcbbaa..', '..aabbbaa...', '...aabaa....', '....aaa.....', '.....a......', '............']],
  'colete+sino': [{ a: '#2a6ad8', b: '#5aa0ff' }, ['..aaaaaaaa..', '..abbbbbba..', '.aabbbbbbaa.', '.abbbbbbbba.', '.abbbbbbbba.', 'aabbbbbbbbaa',
    'abbbbbbbbbba', 'abbbbbbbbbba', 'abbbabbabbba', 'aaa.aa.aa.aa', '............', '............']],
  'sino+sino': [{ a: '#a65ad0', b: '#f4d8ff' }, ['....aaaa....', '..aaaaaaaa..', '.aawaaaaaaa.', '.awaabbbaaa.', 'aaaabaaabaaa', 'aaaabaabbaaa',
    'aaaabaaaaaaa', 'aaaaabbbbaaa', '.aaaaaaaaaa.', '.aaaaaaaaaa.', '..aaaaaaaa..', '....aaaa....']],
};

function desenharItemPx([pal, mapa]) {
  const cv = document.createElement('canvas');
  cv.width = 18; cv.height = 18;
  const x = cv.getContext('2d');
  const cor = (ch) => (ch === 'w' ? '#ffffff' : pal[ch]);
  const cheio = (i, j) => mapa[j] && mapa[j][i] && mapa[j][i] !== '.';
  // contorno escuro em volta de tudo
  x.fillStyle = '#2a1d4a';
  for (let j = -1; j <= 12; j++) for (let i = -1; i <= 12; i++) {
    if (cheio(i, j)) continue;
    if (cheio(i - 1, j) || cheio(i + 1, j) || cheio(i, j - 1) || cheio(i, j + 1)) x.fillRect(i + 3, j + 3, 1, 1);
  }
  mapa.forEach((linha, j) => [...linha].forEach((ch, i) => {
    if (ch === '.') return;
    x.fillStyle = cor(ch) || '#ff00ff';
    x.fillRect(i + 3, j + 3, 1, 1);
  }));
  // sombra embaixo de cada pixel de cor (dá volume)
  return cv.toDataURL();
}

// Placa: uma placa de pedra na cor do tipo com o símbolo branco no meio
function desenharPlaca(t) {
  const cv = document.createElement('canvas');
  cv.width = 18; cv.height = 18;
  const x = cv.getContext('2d');
  const c = TIPOS[t].cor;
  x.fillStyle = '#2a1d4a'; x.fillRect(2, 0, 14, 18); x.fillRect(1, 1, 16, 16);
  x.fillStyle = escurecer(c, 0.7); x.fillRect(2, 1, 14, 16);
  x.fillStyle = c; x.fillRect(3, 2, 12, 14);
  x.fillStyle = escurecer(c, 1.25); x.fillRect(3, 2, 12, 2);
  SIMBOLOS[t].forEach((linha, j) => [...linha].forEach((ch, i) => {
    if (ch !== 'X' || i % 1) return;
    x.fillStyle = '#ffffff';
    x.fillRect(3 + Math.floor(i * 12 / 12), 3 + Math.floor(j * 12 / 12), 1, 1);
  }));
  return cv.toDataURL();
}

const ICONES = {};
TIPO_KEYS.forEach(k => { ICONES[k] = desenharIcone([TIPOS[k].cor], SIMBOLOS[k]); });
Object.keys(DESENHO_ITEM).forEach(k => { ICONES[k] = desenharItemPx(DESENHO_ITEM[k]); });
TIPO_KEYS.forEach(t => { ICONES['placa:' + t] = desenharPlaca(t); });
Object.keys(CORES_ICONE).forEach(k => { ICONES[k] = desenharIcone([CORES_ICONE[k]], SIMBOLOS[k]); });
GRUPO_KEYS.forEach(g => { ICONES['g-' + g] = desenharIcone([GRUPOS[g].cor], SIMBOLOS[GRUPOS[g].ico]); });
ICONES.cadeado = desenharIcone(['#e0a400'], SIMBOLOS.cadeado);
ICONES.estrela = desenharIcone(['#e0a020'], SIMBOLOS.estrela);
// Ficha Poké (moeda da loja): ficha roxa com estrela
ICONES.ficha = desenharIcone(['#7a4bd1', '#b48aff'], SIMBOLOS.estrela);
// bolas das ligas ranqueadas
ICONES['liga-poke'] = desenharIcone(['#e2384e'], SIMBOLOS.pokebola);
ICONES['liga-grande'] = desenharIcone(['#2f7de1'], SIMBOLOS.pokebola);
ICONES['liga-ultra'] = desenharIcone(['#3a3a48'], SIMBOLOS.pokebola);
ICONES['liga-mestra'] = desenharIcone(['#9a5af0'], SIMBOLOS.pokebola);
// Sprites oficiais dos itens (PokéSprite) no lugar dos desenhos, quando existem
Object.entries(SPRITE_ITEM).forEach(([k, arq]) => { ICONES[k] = `assets/itens/${arq}.png`; });

function ico(nome, cls = '') {
  return ICONES[nome] ? `<img class="ico icopx ${cls}" src="${ICONES[nome]}" alt="" draggable="false">` : '';
}

// ---------- sprites ----------
const pad4 = (id) => String(id).padStart(4, '0');
const retratoURL = (id) => `assets/sprites/${pad4(id)}/Normal.png`;
const folhaURL = (id, anim) => `assets/sprites/${pad4(id)}/${anim}.png`;

// Direções das folhas: 0 baixo, 1 baixo-dir, 2 dir, 3 cima-dir, 4 cima, 5 cima-esq, 6 esq, 7 baixo-esq
function direcaoPara(dx, dy) {
  if (!dx && !dy) return 0;
  const oct = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return { 0: 2, 1: 1, 2: 0, 3: 7, 4: 6, '-4': 6, '-3': 5, '-2': 4, '-1': 3 }[oct];
}

// Aplica (ou troca) a animação de um elemento .spr. Só mexe no estilo quando muda,
// para não reiniciar a animação a cada quadro. reiniciar=true força recomeçar (ataque).
function aplicarSprite(el, id, anim, dir, reiniciar) {
  const a = (ANIMS[id] && (ANIMS[id][anim] || ANIMS[id].Idle)) || [40, 40, 1, 60];
  const chave = `${id}|${anim}|${dir}`;
  if (el.dataset.chave === chave && !reiniciar) return;
  const [w, h, f, ticks] = a;
  el.dataset.chave = chave;
  el.style.setProperty('--w', w);
  el.style.setProperty('--h', h);
  el.style.setProperty('--f', f);
  el.style.setProperty('--row', dir);
  el.style.setProperty('--dur', Math.max(0.2, ticks / 60) + 's');
  el.style.backgroundImage = `url(${folhaURL(id, anim)})`;
  el.classList.toggle('uma-vez', anim === 'Attack');
  if (reiniciar || anim === 'Attack') {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }
}

// Texto da sinergia com os valores do patamar ativo destacados
function textoSinergia(k, ativo) {
  const t = TIPOS[k] || GRUPOS[k];
  const vals = t.v.map((v, i) => (i === ativo ? `<b>${v}</b>` : v)).join('/');
  return t.desc.replace('{v}', vals);
}
