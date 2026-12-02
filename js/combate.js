'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: motor de combate (estilo TFT)
//  - Campo livre (sem grade): posições contínuas em "passos" (10 x 8).
//  - Roda em ticks de 100 ms. Cada Pokémon escolhe alvo, anda em linha
//    até ele, ataca, acumula mana e lança a própria habilidade sozinho.
//  - O mesmo motor roda com tela (sua luta) ou "às cegas" (bots).
// =====================================================================

const TICK_MS = 100;
const TPS = 1000 / TICK_MS;          // ticks por segundo
const MAX_TICKS = 30 * TPS;          // 30 s: depois disso, empate (os dois perdem)
const VEL_ANDAR = 0.16;              // passos por tick (1,6 por segundo)
const RAIO_CORPO = 0.42;             // dois Pokémon não ficam mais perto que 2x isso
const FOLGA_ALCANCE = 0.25;          // alcance 1 = corpo a corpo encostado

// ---------- geometria livre ----------
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const noAlcance = (u, alvo) => dist(u, alvo) <= u.alc + FOLGA_ALCANCE;
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- montar unidades ----------
let _seqUid = 0;

// Soma os status e efeitos dos itens de um Pokémon
function somarItens(itens) {
  const st = { hp: 0, dano: 0, vel: 0, arm: 0, mana: 0, pdh: 0 };
  const ef = {};
  (itens || []).forEach(k => {
    const it = infoItem(k);
    if (!it) return;
    Object.entries(it.st || {}).forEach(([a, v]) => { st[a] = (st[a] || 0) + v; });
    Object.entries(it.ef || {}).forEach(([a, v]) => { ef[a] = (ef[a] || 0) + v; });
  });
  return { st, ef };
}

// Status de exibição (painel de informações), sem sinergias
function statusDe(lk, star, itens) {
  const L = linhaDe(lk);
  const m = ESTRELA[star];
  const { st, ef } = somarItens(itens);
  return {
    hp: Math.round(L.hp * m.hp + st.hp),
    dano: Math.round(L.dano * m.dano + st.dano),
    vel: +(L.vel * (1 + st.vel)).toFixed(2),
    alc: L.alc,
    arm: L.arm + st.arm,
    mana: Math.min(L.mana[1], L.mana[0] + st.mana),
    manaMax: L.mana[1],
    pdh: st.pdh,
    ef,
  };
}

// Tipos do Pokémon somando os das Placas que ele segura (Placa da Chama → Fogo...)
function tiposCom(lk, itens) {
  const t = linhaDe(lk).tipos.slice();
  (itens || []).forEach(k => { const p = tipoDaPlaca(k); if (p && !t.includes(p)) t.push(p); });
  return t;
}

function criarUnidade(lk, star, itens, lado, x, y) {
  const L = linhaDe(lk);
  const s = statusDe(lk, star, itens);
  const [id, nome] = L.formas[star - 1];
  return {
    uid: 'u' + (++_seqUid),
    lk, linha: L, star, id, nome, tipos: tiposCom(lk, itens), lado, x, y,
    itens: (itens || []).slice(),
    hpMax: s.hp, hp: s.hp, dano: s.dano, vel: s.vel, alc: s.alc, arm: s.arm,
    mana: s.mana, manaMax: L.hab ? s.manaMax : 0, pdh: s.pdh,
    ef: s.ef,
    esquiva: s.ef.esquiva || 0, crit: s.ef.crit || 0,
    danoMul: 1 + (s.ef.danoMul || 0), recebeMul: 1, velMul: 1, acumulado: 0,
    manaAtaque: s.ef.manaAtaque || 0, regen: s.ef.regen || 0,
    choque: 0, veneno: 0, gelo: 0,
    cdT: 0, moveT: 0, stun: 0, escudo: 0, escudoT: 0,
    slowT: 0, slowV: 0, venT: 0, venDps: 0,
    fitaUsada: false, sitrusUsado: false,
    alvo: null, vivo: true,
    dir: lado === 'jogador' ? 4 : 0,
    atqTick: -99, danoTick: -99, castTick: -99, andouTick: -99,
  };
}

// ---------- sinergias ----------
// Conta Pokémon DIFERENTES (por família) de cada tipo e diz o patamar ativo (-1 = nenhum).
// Aceita a família ('charmander') ou { lk, tipos } (quando há Placa dando tipo extra).
function contarSinergias(lista) {
  const porTipo = {};
  lista.forEach(e => {
    const lk = typeof e === 'string' ? e : e.lk;
    const tipos = typeof e === 'string' ? linhaDe(e).tipos : e.tipos;
    tipos.forEach(t => { (porTipo[t] = porTipo[t] || new Set()).add(lk); });
  });
  const r = {};
  TIPO_KEYS.forEach(t => {
    const n = porTipo[t] ? porTipo[t].size : 0;
    if (!n) return;
    let nivel = -1;
    TIPOS[t].niveis.forEach((lim, i) => { if (n >= lim) nivel = i; });
    r[t] = { n, nivel };
  });
  return r;
}

// Mesma contagem para os grupos especiais (Iniciais, Aves Lendárias, Mew e Mewtwo)
function contarGrupos(lista) {
  const unicos = [...new Set(lista.map(e => (typeof e === 'string' ? e : e.lk)))];
  const r = {};
  GRUPO_KEYS.forEach(g => {
    const n = unicos.filter(k => GRUPOS[g].membros.includes(k)).length;
    if (!n) return;
    let nivel = -1;
    GRUPOS[g].niveis.forEach((lim, i) => { if (n >= lim) nivel = i; });
    r[g] = { n, nivel };
  });
  return r;
}

function aplicarGrupos(meus, inimigos, estado) {
  const gr = contarGrupos(meus.map(u => u.lk));
  Object.entries(gr).forEach(([g, { nivel }]) => {
    if (nivel < 0) return;
    const v = GRUPOS[g].v[nivel];
    const membros = meus.filter(u => GRUPOS[g].membros.includes(u.lk));
    if (g === 'iniciais') membros.forEach(u => {
      u.hpMax = Math.round(u.hpMax * (1 + v / 100)); u.hp = u.hpMax; u.danoMul += v / 100;
      u.mana = Math.min(u.manaMax, u.mana + (nivel ? 30 : 10));
    });
    if (g === 'aves') {
      meus.forEach(u => { u.danoMul += v / 100; });
      membros.forEach(u => { u.mana = u.manaMax; });
    }
    if (g === 'mews') membros.forEach(u => { u.pdh += v; u.imuneStun = true; });
    // líderes de ginásio
    if (g === 'brock') membros.forEach(u => { u.escudo += v; u.escudoT = 8 * TPS; });
    if (g === 'misty') membros.forEach(u => { u.velMul += v / 100; });
    if (g === 'surge') membros.forEach(u => { u.choqueInicial = v; });
    if (g === 'erika') meus.forEach(u => { u.regen += v; });
    if (g === 'sabrina') membros.forEach(u => { u.pdh += v; });
    if (g === 'blaine') membros.forEach(u => { u.veneno = Math.max(u.veneno, v); u.queima = true; });
    // Elite Four
    if (g === 'lorelei') inimigos.forEach(u => { u.slowT = 6 * TPS; u.slowV = Math.max(u.slowV, v); });
    if (g === 'bruno') membros.forEach(u => { u.hpMax += v; u.hp += v; });
    if (g === 'agatha') membros.forEach(u => { u.ef.rouboVida = (u.ef.rouboVida || 0) + v / 100; });
    if (g === 'lance') membros.forEach(u => { u.danoMul += v / 100; });
    if (g === 'bebes') membros.forEach(u => { u.esquiva += v / 100; });
    // grupos de Kanto (js/kanto.js)
    if (g === 'fosseis') membros.forEach(u => { u.arm += v; });
    if (g === 'eeveelutions') membros.forEach(u => { u.hpMax = Math.round(u.hpMax * (1 + v / 100)); u.hp = u.hpMax; u.danoMul += v / 100; });
    if (g === 'nidos') membros.forEach(u => { u.danoMul += v / 100; });
    if (g === 'koga') membros.forEach(u => { u.veneno = Math.max(u.veneno, v); });
    if (g === 'giovanni') membros.forEach(u => { u.arm += v; u.danoMul += v / 100; });
  });
  return gr;
}

// Lt. Surge: no primeiro instante da luta, cada membro dá um choque no inimigo mais perto
function choquesIniciais(estado) {
  estado.unidades.forEach(u => {
    if (!u.choqueInicial || !u.vivo) return;
    const alvo = maisProximo(estado, u);
    if (!alvo) return;
    fx(estado, { t: 'raio', de: u.uid, para: alvo.uid, tipo: 'eletrico' });
    aplicarDano(estado, alvo, u.choqueInicial, u, 'hab');
    if (!alvo.imuneStun) alvo.stun = Math.max(alvo.stun, TPS);
  });
}

function aplicarSinergias(estado, lado) {
  const meus = estado.unidades.filter(u => u.lado === lado);
  const inimigos = estado.unidades.filter(u => u.lado !== lado);
  aplicarGrupos(meus, inimigos, estado);
  const sin = contarSinergias(meus.map(u => ({ lk: u.lk, tipos: u.tipos })));
  Object.entries(sin).forEach(([t, { nivel }]) => {
    if (nivel < 0) return;
    const v = TIPOS[t].v[nivel];
    const membros = meus.filter(u => u.tipos.includes(t));
    switch (t) {
      case 'fogo': membros.forEach(u => { u.danoMul += v / 100; }); break;
      case 'agua': membros.forEach(u => { u.manaAtaque += v; }); break;
      case 'planta': membros.forEach(u => { u.regen += v; }); break;
      case 'eletrico': membros.forEach(u => { u.choque = v; }); break;
      case 'psiquico': meus.forEach(u => { u.pdh += v; }); break;
      case 'voador': membros.forEach(u => { u.esquiva += v / 100; }); break;
      case 'veneno': membros.forEach(u => { u.veneno = v; }); break;
      case 'pedra': membros.forEach(u => { u.arm += v; }); break;
      case 'lutador': membros.forEach(u => { u.velMul += v / 100; }); break;
      case 'normal': meus.forEach(u => { u.hpMax += v; u.hp += v; }); break;
      case 'dragao': membros.forEach(u => {
        u.hpMax = Math.round(u.hpMax * (1 + v / 100)); u.hp = u.hpMax; u.danoMul += v / 100;
      }); break;
      case 'gelo': membros.forEach(u => { u.gelo = v; }); break;
      case 'inseto': membros.forEach(u => { u.danoMul += v / 100; u.velMul += v / 100; }); break;
      case 'fantasma':
        inimigos.slice()
          .sort((a, b) => b.linha.custo * copiasDe(b.star) - a.linha.custo * copiasDe(a.star))
          .slice(0, 2)
          .forEach(u => { u.recebeMul *= 1 + v / 100; u.maldito = true; });
        break;
    }
  });
  return sin;
}

// ---------- batalha ----------
// meus / deles: [{ lk, star, itens, x, y }] já nas coordenadas do tabuleiro de 8 linhas
function criarBatalha(meus, deles, visual) {
  const unidades = [];
  meus.forEach(p => unidades.push(criarUnidade(p.lk, p.star, p.itens, 'jogador', p.x, p.y)));
  deles.forEach(p => unidades.push(criarUnidade(p.lk, p.star, p.itens, 'inimigo', p.x, p.y)));
  const estado = { unidades, tick: 0, fim: null, visual: !!visual, pops: [], ouro: { jogador: 0, inimigo: 0 } };
  estado.sinergias = { jogador: aplicarSinergias(estado, 'jogador'), inimigo: aplicarSinergias(estado, 'inimigo') };
  // brilho (shiny) e Bênçãos do treinador
  if (typeof aplicarExtras === 'function') [...meus, ...deles].forEach((p, i) => aplicarExtras(unidades[i], p));
  unidades.forEach(u => { u.mana = Math.min(u.mana, u.manaMax || 0); });
  unidades.forEach(u => {
    if (u.ef.escudoIni) { u.escudo = Math.round(u.hpMax * u.ef.escudoIni); u.escudoT = 6 * TPS; }
    u.mana = Math.min(u.mana, u.manaMax || u.mana);
  });
  return estado;
}

const vivos = (estado, lado) => estado.unidades.filter(u => u.vivo && (!lado || u.lado === lado));
const ocupado = (estado, x, y) => estado.unidades.some(u => u.vivo && u.x === x && u.y === y);

function pop(estado, u, texto, classe) {
  if (estado.visual) estado.pops.push({ uid: u.uid, x: u.x, y: u.y, texto, classe });
}
// Efeitos visuais (projéteis, cortes, explosões). A tela desenha e esvazia a lista.
function fx(estado, ev) {
  if (estado.visual) (estado.fx = estado.fx || []).push(ev);
}

function maisProximo(estado, u) {
  let melhor = null;
  let md = Infinity;
  estado.unidades.forEach(v => {
    if (!v.vivo || v.lado === u.lado) return;
    const d = dist(u, v);
    if (d < md) { md = d; melhor = v; }
  });
  return melhor;
}

// Vira o sprite na direção de (dx, dy). O campo é visto meio de cima,
// então o vertical pesa menos na hora de escolher a direção.
function virar(u, dx, dy) {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
  u.dir = direcaoPara(dx, dy * 0.6);
}
const virarPara = (u, alvo) => virar(u, alvo.x - u.x, alvo.y - u.y);

function curar(estado, u, v) {
  if (!u.vivo || v <= 0) return;
  const antes = u.hp;
  u.hp = Math.min(u.hpMax, u.hp + Math.round(v));
  const ganho = u.hp - antes;
  if (ganho >= 8) pop(estado, u, '+' + ganho, 'cura');
}

// tipo: 'ataque' (pode ser esquivado), 'hab' (habilidade) ou 'verdadeiro' (ignora armadura)
function aplicarDano(estado, alvo, valor, origem, tipo, crit) {
  if (!alvo.vivo) return 0;
  if (tipo === 'ataque' && alvo.esquiva > 0 && Math.random() < alvo.esquiva) {
    pop(estado, alvo, 'Esquiva!', 'esquiva');
    return 0;
  }
  let d = valor;
  let efeito = '';
  if (tipo === 'hab' && alvo.ef.redHab) d *= 1 - alvo.ef.redHab;
  if (tipo !== 'verdadeiro') {
    d = d * 100 / (100 + Math.max(0, alvo.arm));
    // vantagem de tipo: Fogo queima Planta, Água apaga Fogo...
    if (origem && origem.tipos) {
      const m = efetividade(origem.tipos, alvo.tipos);
      d *= m;
      efeito = m > 1.01 ? ' sup' : m < 0.99 ? ' res' : '';
      if (m > 1.01 && tipo === 'hab' && !origem._avisouSuper) {
        origem._avisouSuper = true;
        pop(estado, alvo, 'É super efetivo!', 'efetivo');
      }
    }
  }
  d = Math.max(1, Math.round(d * alvo.recebeMul));
  if (alvo.escudo > 0) {
    const abs = Math.min(alvo.escudo, d);
    alvo.escudo -= abs;
    d -= abs;
    if (abs) pop(estado, alvo, String(abs), 'escudo');
  }
  if (d > 0) {
    alvo.hp -= d;
    alvo.danoTick = estado.tick;
    pop(estado, alvo, String(d), (tipo === 'hab' ? 'hab' : tipo === 'verdadeiro' ? 'verd' : crit ? 'crit' : 'ataque') + efeito);
  }
  if (alvo.manaMax > 0 && tipo !== 'verdadeiro') alvo.mana = Math.min(alvo.manaMax, alvo.mana + 3);

  if (alvo.hp <= 0 && alvo.ef.fita && !alvo.fitaUsada) {
    alvo.hp = 1;
    alvo.fitaUsada = true;
    pop(estado, alvo, 'Fita do Foco!', 'esquiva');
  }
  if (alvo.hp > 0 && alvo.ef.sitrus && !alvo.sitrusUsado && alvo.hp < alvo.hpMax * 0.4) {
    alvo.sitrusUsado = true;
    curar(estado, alvo, alvo.hpMax * alvo.ef.sitrus);
  }
  if (alvo.hp <= 0) {
    alvo.hp = 0;
    alvo.vivo = false;
    if (origem && tipo === 'hab' && origem.linha.hab && origem.linha.hab.ouro) {
      estado.ouro[origem.lado]++;
      pop(estado, origem, '+1 ouro', 'ouro');
    }
  }
  if (tipo === 'ataque' && alvo.ef.reflete && origem && origem.vivo && d > 0) {
    aplicarDano(estado, origem, d * alvo.ef.reflete, alvo, 'verdadeiro');
  }
  return d;
}

function intervaloAtaque(u) {
  let v = u.vel * u.velMul * (1 + u.acumulado);
  if (u.slowT > 0) v *= 1 - u.slowV / 100;
  return Math.max(2, Math.round(TPS / Math.max(0.1, v)));
}

function atacar(estado, u, alvo, segundo) {
  u.atqTick = estado.tick;
  fx(estado, { t: u.alc > 1 ? 'tiro' : 'golpe', de: u.uid, para: alvo.uid, tipo: u.tipos[0] });
  const crit = u.crit > 0 && Math.random() < u.crit;
  const bruto = u.dano * u.danoMul * (crit ? 2 : 1);
  const d = aplicarDano(estado, alvo, bruto, u, 'ataque', crit);
  if (u.manaMax > 0) u.mana = Math.min(u.manaMax, u.mana + 10 + u.manaAtaque);
  if (u.ef.acumulaVel) u.acumulado += u.ef.acumulaVel;
  if (d > 0) {
    if (u.ef.rouboVida) curar(estado, u, d * u.ef.rouboVida);
    if (u.choque && Math.random() < 0.3) {
      pop(estado, alvo, 'Choque!', 'hab-nome');
      [alvo, ...vivos(estado).filter(v => v.lado === alvo.lado && v !== alvo && dist(v, alvo) <= 1.3)]
        .forEach(v => aplicarDano(estado, v, u.choque, u, 'hab'));
    }
    if (u.veneno && alvo.vivo) {
      alvo.venT = 4 * TPS;
      alvo.venDps = Math.max(alvo.venDps, Math.round(alvo.hpMax * u.veneno / 100));
    }
    if (u.gelo && alvo.vivo) {
      alvo.slowT = 3 * TPS;
      alvo.slowV = Math.max(alvo.slowV, u.gelo);
    }
  }
  if (u.vivo && u.manaMax > 0 && u.mana >= u.manaMax) {
    lancar(estado, u);
    u.mana = Math.min(u.manaMax - 1, u.ef.manaVolta || 0);
  }
  // Garra Veloz: chance de atacar de novo na hora
  if (!segundo && u.ef.duplo && alvo.vivo && u.vivo && Math.random() < u.ef.duplo) {
    pop(estado, u, 'De novo!', 'esquiva');
    atacar(estado, u, alvo, true);
  }
}

const TIPOS_METRONOMO = ['golpe', 'area', 'atordoa', 'multi'];

function lancar(estado, u) {
  const h = u.linha.hab;
  if (!h) return;
  const alvo = (u.alvo && u.alvo.vivo) ? u.alvo : maisProximo(estado, u);
  const v = h.v[u.star - 1] * (1 + u.pdh / 100) * u.danoMul;
  u.castTick = estado.tick;
  u._avisouSuper = false;
  pop(estado, u, h.nome, 'hab-nome');
  // coreografia: teleporta para trás do alvo, voa e mergulha nele, ou avança em disparada
  const mov = MOVIMENTO[u.lk];
  if (mov && alvo && !u.linha.selvagem) {
    const de = { x: u.x, y: u.y };
    const dx = alvo.x - u.x, dy = alvo.y - u.y, d = Math.hypot(dx, dy) || 1;
    let nx = u.x, ny = u.y;
    if (mov === 'teleporte') { nx = alvo.x + dx / d * 0.95; ny = alvo.y + dy / d * 0.95; }
    else if (['investida', 'cavar', 'surfar', 'giro'].includes(mov) || (mov === 'voo' && u.alc <= 1)) { nx = alvo.x - dx / d * 0.9; ny = alvo.y - dy / d * 0.9; }
    if (mov === 'voo' && u.alc > 1) { nx = u.x; ny = u.y; }
    u.x = limitar(nx, 0.3, MUNDO_L - 0.3);
    u.y = limitar(ny, 0.3, MUNDO_A - 0.3);
    virarPara(u, alvo);
    fx(estado, { t: mov, de: u.uid, para: alvo.uid, x0: de.x, y0: de.y, x1: u.x, y1: u.y, xa: alvo.x, ya: alvo.y, tipo: u.tipos[0] });
  }
  const tipo = h.tipo === 'metronomo' ? TIPOS_METRONOMO[Math.floor(Math.random() * TIPOS_METRONOMO.length)] : h.tipo;
  let causado = 0;
  const bater = (alv, val) => { causado += aplicarDano(estado, alv, val, u, 'hab'); };
  const naArea = (centro, raio) => vivos(estado).filter(i => i.lado !== u.lado && dist(i, centro) <= raio * 1.3);
  // efeito visual da habilidade (a tela escolhe o desenho pelo tipo de golpe e de Pokémon)
  const ev = { t: 'hab', hab: tipo, de: u.uid, tipo: u.tipos[0], raio: h.raio || 1 };
  if (alvo) { ev.para = alvo.uid; ev.x = alvo.x; ev.y = alvo.y; }

  switch (tipo) {
    case 'golpe': if (alvo) bater(alvo, v); break;
    case 'area': if (alvo) naArea(alvo, h.raio || 1).forEach(i => bater(i, v)); break;
    case 'atordoa': {
      if (!alvo) break;
      const alvos = h.raio ? naArea(alvo, h.raio) : [alvo];
      alvos.forEach(i => {
        bater(i, v);
        if (i.imuneStun) pop(estado, i, 'Imune!', 'esquiva');
        else i.stun = Math.max(i.stun, Math.round((h.seg || 1) * TPS));
      });
      break;
    }
    case 'dreno':
      if (alvo) { const d = aplicarDano(estado, alvo, v, u, 'hab'); causado += d; curar(estado, u, d * (h.cura || 0.5)); }
      break;
    case 'escudo': u.escudo += Math.round(v); u.escudoT = 4 * TPS; pop(estado, u, 'Escudo', 'escudo'); break;
    case 'cura': {
      let a = u;
      if (!h.si) {
        a = vivos(estado, u.lado).sort((p, q) => p.hp / p.hpMax - q.hp / q.hpMax)[0] || u;
      }
      curar(estado, a, v);
      break;
    }
    case 'multi': {
      const lista = vivos(estado).filter(i => i.lado !== u.lado).sort(() => Math.random() - 0.5).slice(0, h.n || 3);
      ev.alvos = lista.map(i => ({ uid: i.uid, x: i.x, y: i.y }));
      lista.forEach(i => bater(i, v));
      break;
    }
  }
  if (tipo === 'cura' && !h.si) {
    const a = vivos(estado, u.lado).sort((p, q) => p.hp / p.hpMax - q.hp / q.hpMax)[0];
    if (a) { ev.para = a.uid; ev.x = a.x; ev.y = a.y; }
  }
  if (tipo === 'cura' && h.si || tipo === 'escudo') { ev.para = u.uid; ev.x = u.x; ev.y = u.y; }
  fx(estado, ev);
  if (u.ef.rouboHab && causado > 0) curar(estado, u, causado * u.ef.rouboHab);
}

// Anda em linha reta até ficar no alcance do alvo
function andar(estado, u, alvo) {
  const d = dist(u, alvo);
  const falta = d - (u.alc + FOLGA_ALCANCE * 0.6);
  if (falta <= 0) return;
  const p = Math.min(VEL_ANDAR, falta) / d;
  const dx = (alvo.x - u.x) * p, dy = (alvo.y - u.y) * p;
  u.x = limitar(u.x + dx, 0.3, MUNDO_L - 0.3);
  u.y = limitar(u.y + dy, 0.3, MUNDO_A - 0.3);
  u.andouTick = estado.tick;
  virar(u, dx, dy);
}

// Empurra de leve quem ficou colado em outro (ninguém atravessa ninguém)
function separar(estado) {
  const vs = vivos(estado);
  const min = RAIO_CORPO * 2;
  for (let i = 0; i < vs.length; i++) {
    for (let j = i + 1; j < vs.length; j++) {
      const a = vs[i], b = vs[j];
      let dx = b.x - a.x, dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= min) continue;
      if (d < 0.001) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d = Math.hypot(dx, dy); }
      const emp = (min - d) / 2 / d;
      a.x = limitar(a.x - dx * emp, 0.3, MUNDO_L - 0.3); a.y = limitar(a.y - dy * emp, 0.3, MUNDO_A - 0.3);
      b.x = limitar(b.x + dx * emp, 0.3, MUNDO_L - 0.3); b.y = limitar(b.y + dy * emp, 0.3, MUNDO_A - 0.3);
    }
  }
}

function passo(estado) {
  if (estado.fim) return;
  estado.tick++;
  if (estado.tick === 1) choquesIniciais(estado);
  const t = estado.tick;
  for (const u of estado.unidades) {
    if (!u.vivo) continue;

    // efeitos por segundo
    if (t % TPS === 0) {
      if (u.regen) curar(estado, u, u.hpMax * u.regen / 100);
      if (u.venT > 0) aplicarDano(estado, u, u.venDps, null, 'verdadeiro');
      if (!u.vivo) continue;
    }
    if (u.venT > 0) u.venT--;
    if (u.slowT > 0) u.slowT--; else u.slowV = 0;
    if (u.escudoT > 0) { u.escudoT--; if (!u.escudoT) u.escudo = 0; }
    if (u.stun > 0) { u.stun--; continue; }
    if (u.cdT > 0) u.cdT--;
    if (u.moveT > 0) u.moveT--;

    if (!u.alvo || !u.alvo.vivo || !noAlcance(u, u.alvo)) u.alvo = maisProximo(estado, u);
    const alvo = u.alvo;
    if (!alvo) continue;

    if (noAlcance(u, alvo)) {
      virarPara(u, alvo);
      if (u.cdT <= 0) {
        atacar(estado, u, alvo);
        u.cdT = intervaloAtaque(u);
      }
    } else {
      andar(estado, u, alvo);
    }
  }
  separar(estado);
  verificarFim(estado);
}

function verificarFim(estado) {
  if (estado.fim) return;
  const j = vivos(estado, 'jogador');
  const i = vivos(estado, 'inimigo');
  if (!i.length && !j.length) estado.fim = { vencedor: 'empate' };
  else if (!i.length) estado.fim = { vencedor: 'jogador' };
  else if (!j.length) estado.fim = { vencedor: 'inimigo' };
  else if (estado.tick >= MAX_TICKS) estado.fim = { vencedor: 'empate' };
  if (estado.fim) {
    estado.fim.vivosJ = j.length;
    estado.fim.vivosI = i.length;
  }
}

// Roda a batalha inteira sem tela (lutas entre bots)
function simular(meus, deles, extra) {
  const e = criarBatalha(meus, deles, false);
  if (extra) Object.assign(e, extra);
  while (!e.fim) passo(e);
  return e;
}
