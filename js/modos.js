'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: modos de jogo novos
//   · Turbo: partida curta (menos vida, mais ouro e XP, estágios de 5 rodadas)
//   · Liga dos Ginásios: campanha solo contra os 8 líderes de Kanto, a
//     Elite dos Quatro e o Campeão. Perdeu para um líder? Revanche.
//   · Dupla: 4 duplas (você + um bot parceiro), vida compartilhada,
//     dá para mandar Pokémon para o parceiro.
//  Tudo por cima do motor (jogo.js) com ganchos, como o resto do jogo.
// =====================================================================

const MODO_INFO = {
  turbo: { nome: 'Turbo', cor: '#ff8a3a', ico: 'xp', sub: 'Partida rápida · ~12 min',
    regras: ['Todos começam com 60 de vida, nível 3 e 6 de ouro.', 'Estágios de 5 rodadas: o jogo acaba em metade do tempo.', '+2 de ouro e +2 de XP por rodada, mas no máximo 3 de juros.', 'As derrotas doem 50% a mais. Arrisque cedo!'] },
  liga: { nome: 'Liga dos Ginásios', cor: '#ffcf3a', ico: 'insignia', sub: 'Campanha solo · 8 ginásios',
    regras: ['Enfrente os 8 Líderes de Kanto, um por ginásio, cada um com uma regra própria.', 'Antes de cada líder, um treinador do ginásio testa o seu time.', 'Perdeu para o líder? Revanche na rodada seguinte (custa vida).', 'Com as 8 insígnias, encare a Elite dos Quatro e o Campeão.'] },
  dupla: { nome: 'Dupla', cor: '#3d8bfd', ico: 'dupla', sub: '4 duplas · vida compartilhada',
    regras: ['Você joga em dupla com um treinador bot. As duplas dividem a mesma vida.', 'Cada derrota tira vida da dupla (60% do dano normal).', 'Arraste um Pokémon para o painel do parceiro para mandar para ele.', 'Seu parceiro também manda Pokémon que ajudam você a evoluir.'] },
};
const emModo = (m) => G.modo === m;

// =====================================================================
//  Liga dos Ginásios: líderes novos, Elite dos Quatro e Campeão
// =====================================================================
LIDERES.push(
  { id: 'koga', nome: 'Koga', avatar: 110, tipo: 'veneno', cor: '#a65ad0', insignia: 'Insígnia da Alma', golpe: 'Nuvem Tóxica',
    frase: 'Um ninja não teme veneno: ele o usa!', time: ['koffing', 'grimer', 'venonat', 'zubat', 'weedle', 'koffing'] },
  { id: 'giovanni', nome: 'Giovanni', avatar: 112, tipo: 'pedra', cor: '#8a7a4a', insignia: 'Insígnia da Terra', golpe: 'Terremoto',
    frase: 'Este ginásio é meu. A Liga também será.', time: ['rhyhorn', 'nidoranm', 'nidoranf', 'diglett', 'sandshrew', 'snorlax'] },
  { id: 'lorelei', nome: 'Lorelei', avatar: 131, tipo: 'gelo', cor: '#5cc8c0', insignia: 'Selo de Lorelei', golpe: 'Nevasca', elite: true,
    frase: 'Ninguém aguenta o meu gelo por muito tempo.', time: ['seel', 'lapras', 'jynx', 'swinub', 'shellder', 'lapras'] },
  { id: 'bruno', nome: 'Bruno', avatar: 68, tipo: 'lutador', cor: '#d03a62', insignia: 'Selo de Bruno', golpe: 'Soco Dinâmico', elite: true,
    frase: 'Treino o corpo todo dia. Mostre a sua força!', time: ['machop', 'hitmonchan', 'onix', 'hitmonlee', 'geodude', 'machop'] },
  { id: 'agatha', nome: 'Agatha', avatar: 94, tipo: 'fantasma', cor: '#5466b0', insignia: 'Selo de Agatha', golpe: 'Bola Sombria', elite: true,
    frase: 'Heh heh... você vai ver o que é medo.', time: ['gastly', 'misdreavus', 'zubat', 'koffing', 'gastly', 'ekans'] },
  { id: 'lance', nome: 'Lance', avatar: 149, tipo: 'dragao', cor: '#2a6ad0', insignia: 'Selo de Lance', golpe: 'Hiper Raio', elite: true,
    frase: 'Dragões são criaturas lendárias. Prove que é digno!', time: ['dratini', 'aerodactyl', 'horsea', 'dratini', 'charmander', 'zapdos'] },
  { id: 'azul', nome: 'Azul', avatar: 18, tipo: 'normal', cor: '#ffcf3a', insignia: 'Troféu do Campeão', golpe: 'Ataque Final', elite: true,
    frase: 'Eu sou o Campeão! O melhor treinador do mundo!', time: ['pidgey', 'abra', 'growlithe', 'exeggcute', 'rhyhorn', 'charmander'] },
);
LIDERES.slice(6).forEach(L => { if (!ICONES['ins-' + L.id]) ICONES['ins-' + L.id] = desenharIcone([L.cor], SIMBOLOS.insignia); });
const liderPorId = (id) => LIDERES.find(L => L.id === id);

// 8 ginásios + Elite dos Quatro + Campeão. eq = estágio equivalente (força do time)
const LIGA_GINASIOS = [
  { id: 'brock', cidade: 'Pewter', eq: 2, regra: { hp: 0.15 }, txt: 'Os Pokémon do ginásio têm +15% de vida.' },
  { id: 'misty', cidade: 'Cerulean', eq: 2, regra: { mana: 20 }, txt: 'Os Pokémon do ginásio começam com +20 de mana.' },
  { id: 'surge', cidade: 'Vermilion', eq: 3, regra: { vel: 0.15 }, txt: 'Os Pokémon do ginásio atacam 15% mais rápido.' },
  { id: 'erika', cidade: 'Celadon', eq: 3, regra: { escudo: 0.15 }, txt: 'Os Pokémon do ginásio começam com escudo.' },
  { id: 'koga', cidade: 'Fuchsia', eq: 4, regra: { dano: 0.1, vel: 0.1 }, txt: '+10% de dano e de velocidade. A Nuvem Tóxica envenena todos.' },
  { id: 'sabrina', cidade: 'Saffron', eq: 4, regra: { mana: 35 }, txt: 'Os Pokémon do ginásio começam com +35 de mana.' },
  { id: 'blaine', cidade: 'Cinnabar', eq: 5, regra: { dano: 0.2 }, txt: 'Os Pokémon do ginásio causam +20% de dano.' },
  { id: 'giovanni', cidade: 'Viridian', eq: 5, regra: { hp: 0.2, dano: 0.1 }, txt: '+20% de vida e +10% de dano. O Terremoto atordoa.' },
];
const LIGA_ELITE = [
  { id: 'lorelei', eq: 5, regra: { hp: 0.15, mana: 20 }, txt: '+15% de vida e +20 de mana. A Nevasca deixa todos lentos.' },
  { id: 'bruno', eq: 5, regra: { hp: 0.25, dano: 0.1 }, txt: '+25% de vida e +10% de dano.' },
  { id: 'agatha', eq: 5, regra: { mana: 30, dano: 0.1 }, txt: '+30 de mana e +10% de dano. A Bola Sombria rouba mana.' },
  { id: 'lance', eq: 6, regra: { dano: 0.2, vel: 0.1 }, txt: '+20% de dano e +10% de velocidade.' },
];
const LIGA_CAMPEAO = { id: 'azul', eq: 6, regra: { hp: 0.2, dano: 0.15, vel: 0.1 }, txt: 'O Campeão: +20% de vida, +15% de dano e +10% de velocidade.' };
const LIGA_TODOS = [...LIGA_GINASIOS, ...LIGA_ELITE, LIGA_CAMPEAO];

// estágio 1: 2 rodadas de selvagens · 2-9: ginásios (treinador + líder) · 10: Elite (4) · 11: Campeão
function etapaLiga(estagio = G.estagio, r = G.rodada) {
  if (estagio >= 2 && estagio <= 9) return LIGA_GINASIOS[estagio - 2];
  if (estagio === 10) return LIGA_ELITE[Math.min(3, r - 1)];
  if (estagio >= 11) return LIGA_CAMPEAO;
  return null;
}

// =====================================================================
//  Estrutura das rodadas por modo
// =====================================================================
const _rodadasNoEstagioModo = rodadasNoEstagio;
rodadasNoEstagio = function (e) {
  if (emModo('turbo')) return e === 1 ? 2 : 5;
  if (emModo('liga')) return e === 1 ? 2 : e <= 9 ? 2 : e === 10 ? 4 : 1;
  return _rodadasNoEstagioModo(e);
};
const _tipoRodadaModo = tipoRodada;
tipoRodada = function (e, r) {
  if (emModo('liga')) return 'pve';
  if (emModo('turbo')) {
    if (e === 1) return 'pve';
    if (r === 5) return 'pve';
    if (r === 3 && e % 2 === 0) return 'carrossel';
    return 'pvp';
  }
  return _tipoRodadaModo(e, r);
};
const _ehRodadaLiderModo = ehRodadaLider;
ehRodadaLider = function (e, r) {
  if (emModo('liga')) return e >= 2 && (e >= 10 || r === 2);
  if (emModo('turbo')) return e >= 2 && r === 5;
  return _ehRodadaLiderModo(e, r);
};
const _liderDaRodadaModo = liderDaRodada;
liderDaRodada = function () {
  if (emModo('liga')) {
    if (!ehRodadaLider(G.estagio, G.rodada)) return null;
    const et = etapaLiga();
    return et ? liderPorId(et.id) : null;
  }
  return _liderDaRodadaModo();
};

// Liga: o time do líder usa a força do ginásio + a regra; o treinador do ginásio é uma versão mais fraca
const _ondaComoListaModo = ondaComoLista;
ondaComoLista = function () {
  if (!emModo('liga') || G.estagio < 2) return _ondaComoListaModo();
  const et = etapaLiga(), L = liderPorId(et.id);
  const lider = ehRodadaLider(G.estagio, G.rodada);
  const base = lider ? L : { ...L, time: L.time.slice().reverse() };
  const lista = timeDoLider(base, lider ? et.eq : Math.max(2, et.eq - 1));
  if (lider) lista.forEach(u => { u.mods = { ...(u.mods || {}), ...et.regra }; });
  return lista;
};
const _recompensaSelvagemModo = recompensaSelvagem;
recompensaSelvagem = function (e, r) {
  if (emModo('liga') && e >= 2) return { itens: 1, ouro: 2, placa: e >= 5 && e % 2 === 1 };
  return _recompensaSelvagemModo(e, r);
};

// golpes dos líderes novos (os antigos continuam no novidades.js)
const _golpeLiderModo = golpeLider;
golpeLider = function (estado) {
  const L = estado.lider;
  const novos = ['koga', 'giovanni', 'lorelei', 'bruno', 'agatha', 'lance', 'azul'];
  if (!L || estado.fim || !novos.includes(L.id)) return _golpeLiderModo(estado);
  const t = estado.tick + 1;
  if (t < 4 * TPS || (t - 4 * TPS) % (8 * TPS) !== 0) return;
  const alvos = vivos(estado, 'jogador');
  if (!alvos.length) return;
  const E = L.E;
  const sortear = (n) => alvos.slice().sort(() => Math.random() - 0.5).slice(0, n);
  let at = [];
  if (L.id === 'koga') { at = alvos; at.forEach(u => { aplicarDano(estado, u, 10 + 6 * E, null, 'hab'); u.venT = 4 * TPS; u.venDps = Math.round(u.hpMax * 0.025); }); }
  else if (L.id === 'giovanni') { at = sortear(3); at.forEach(u => { aplicarDano(estado, u, 55 + 32 * E, null, 'hab'); if (!u.imuneStun) u.stun = Math.max(u.stun, TPS); }); }
  else if (L.id === 'lorelei') { at = alvos; at.forEach(u => { aplicarDano(estado, u, 18 + 10 * E, null, 'hab'); u.slowT = 3 * TPS; u.slowV = Math.max(u.slowV, 40); }); }
  else if (L.id === 'bruno') { at = alvos.slice().sort((a, b) => b.hpMax - a.hpMax).slice(0, 1); at.forEach(u => aplicarDano(estado, u, 120 + 60 * E, null, 'hab')); }
  else if (L.id === 'agatha') { at = sortear(2); at.forEach(u => { u.mana = Math.max(0, u.mana - 40); aplicarDano(estado, u, 40 + 20 * E, null, 'hab'); }); }
  else if (L.id === 'lance') { at = sortear(3); at.forEach(u => aplicarDano(estado, u, 70 + 40 * E, null, 'hab')); }
  else { at = alvos; at.forEach(u => aplicarDano(estado, u, 28 + 15 * E, null, 'hab')); }
  fx(estado, { t: 'lider', nome: L.golpe, tipo: L.tipo, alvos: at.map(u => u.uid) });
  verificarFim(estado);
};

// =====================================================================
//  Começo da partida
// =====================================================================
const _novoJogoModo = novoJogo;
novoJogo = function (modo = 'normal') {
  G.ligaVenceu = false; G.ligaRevanches = 0; G.ligaDerrotas = 0;
  _novoJogoModo(modo);
  G.jogadores.forEach(P => { P.hpMax = VIDA_INICIAL; P.time = null; P.parc = null; });
  if (modo === 'turbo') {
    G.jogadores.forEach(P => { P.hp = P.hpMax = 60; P.ouro = 6; ganharXP(P, 8); });
  } else if (modo === 'liga') {
    // só você: os bots saem e devolvem tudo ao pool
    G.jogadores.filter(P => !P.humano).forEach(P => {
      todasPecas(P).forEach(e => devolverAoPool(e.p));
      P.loja.forEach(k => { if (k) G.pool[k]++; });
    });
    G.jogadores = [G.eu];
    G.eu.ouro = 3;
  } else if (modo === 'dupla') {
    G.jogadores.forEach((P, i) => { P.time = Math.floor(i / 2); });
    for (let i = 0; i < G.jogadores.length; i += 2) {
      const A = G.jogadores[i], B = G.jogadores[i + 1];
      if (A && B) { A.parc = B; B.parc = A; }
    }
    G.duplaEnviados = 0;
  }
};

// renda, XP e começo de rodada
const _rendaModo = renda;
renda = function (P) {
  const r = _rendaModo(P);
  if (emModo('turbo')) { r.base += 2; r.juros = Math.min(3, r.juros); }
  if (emModo('liga')) r.base += 1;
  r.total = r.base + r.juros + r.seq;
  return r;
};
const _iniciarRodadaModo = iniciarRodada;
iniciarRodada = function () {
  const primeira = G.primeira;
  _iniciarRodadaModo();
  const tipo = G.tipo;
  if (!primeira && tipo !== 'carrossel' && (emModo('turbo') || emModo('liga'))) vivosLobby().forEach(P => ganharXP(P, 2));
  if (emModo('dupla') && !primeira && tipo !== 'carrossel') presenteDoParceiro();
};

// =====================================================================
//  Resultados: dano por modo, vida da dupla, revanche da Liga
// =====================================================================
const _aplicarLadoModo = aplicarLado;
aplicarLado = function (P, adv, estado, lado, tipo, fantasma) {
  if (!P || !P.vivo) return;
  const antes = P.hp, itensAntes = P.itens.length;
  _aplicarLadoModo(P, adv, estado, lado, tipo, fantasma);
  const dano = antes - P.hp;
  if (emModo('turbo') && dano > 0) P.hp = antes - Math.round(dano * 1.5);
  if (emModo('dupla') && dano > 0 && P.parc) {
    P.hp = antes - Math.max(1, Math.round(dano * 0.6));
    P.parc.hp = P.hp;
  }
  if (emModo('liga') && tipo === 'pve' && estado.lider) {
    const venceu = estado.fim.vencedor === lado;
    G.ligaVenceu = venceu;
    if (!venceu) G.ligaDerrotas++;
    // na Liga as Megapedras vêm só no 4º e no 8º ginásio, no fim da Elite e do Campeão
    const mega = G.estagio === 5 || G.estagio === 9 || (G.estagio === 10 && G.rodada === 4) || G.estagio === 11;
    if (venceu && !mega) {
      const i = P.itens.lastIndexOf('megapedra');
      if (i >= itensAntes) P.itens.splice(i, 1);
    }
  }
};

const _encerrarRodadaModo = encerrarRodada;
encerrarRodada = function () {
  if (emModo('dupla')) {
    // a vida da dupla é uma só (a Poção de uma Bênção vale para os dois)
    G.jogadores.forEach(P => { if (P.parc && P.vivo) P.hp = P.parc.hp = Math.max(P.hp, P.parc.hp); });
  }
  const r = _encerrarRodadaModo();
  if (emModo('dupla')) (r.eliminados || []).forEach(P => { P.colocacao = Math.ceil(P.colocacao / 2); });
  return r;
};

// lugar na Liga, pelo quanto você avançou
function lugarLiga() {
  const ins = G.eu.insignias || [];
  if (ins.includes('azul')) return 1;
  const elite = LIGA_ELITE.filter(e => ins.includes(e.id)).length;
  if (elite >= 1 || G.estagio >= 10) return 2;
  const n = LIGA_GINASIOS.filter(g => ins.includes(g.id)).length;
  return n >= 8 ? 3 : n >= 6 ? 4 : n >= 4 ? 5 : n >= 2 ? 6 : n >= 1 ? 7 : 8;
}

const _avancarRodadaModo = avancarRodada;
avancarRodada = function () {
  if (emModo('liga')) {
    if (!G.eu.vivo) { G.eu.colocacao = lugarLiga(); G.fase = 'fim'; return; }
    const eraLider = ehRodadaLider(G.estagio, G.rodada);
    if (eraLider && !G.ligaVenceu) {      // revanche: a mesma rodada de novo
      G.ligaRevanches++;
      G.revanche = true;
      iniciarRodada();
      return;
    }
    G.revanche = false;
    G.ligaVenceu = false;
    if (G.estagio >= 11) { G.eu.colocacao = 1; G.fase = 'fim'; return; }
    G.rodada++;
    if (G.rodada > rodadasNoEstagio(G.estagio)) { G.estagio++; G.rodada = 1; }
    iniciarRodada();
    return;
  }
  if (emModo('dupla')) {
    const vv = vivosLobby();
    const umaDupla = new Set(vv.map(P => P.time)).size <= 1;
    if (!G.eu.vivo || umaDupla) {
      if (umaDupla) vv.forEach(P => { P.colocacao = 1; });
      G.fase = 'fim';
      return;
    }
  }
  return _avancarRodadaModo();
};

// Dupla: as lutas são sempre entre duplas diferentes
const _comecarCombateModo = comecarCombate;
comecarCombate = function () {
  if (!emModo('dupla') || G.tipo !== 'pvp') return _comecarCombateModo();
  preencherAutomatico(G.eu);
  if (!contarTabuleiro(G.eu)) return 'Coloque pelo menos um Pokémon no tabuleiro.';
  const vv = vivosLobby();
  G.resultados = [];
  vv.forEach(P => { P.foto = { rodada: nomeRodada(), nivel: P.nivel, campo: P.campo.map(p => ({ lk: p.lk, star: p.star, itens: p.itens.slice(), x: p.x, y: p.y })) }; });
  const grupos = {};
  vv.forEach(P => { (grupos[P.time] = grupos[P.time] || []).push(P); });
  const times = embaralhar(Object.values(grupos));
  const pares = [];
  while (times.length >= 2) {
    const A = embaralhar(times.pop().slice()), B = embaralhar(times.pop().slice());
    for (let i = 0; i < Math.max(A.length, B.length); i++) {
      if (A[i] && B[i]) pares.push([A[i], B[i]]);
      else { const s = A[i] || B[i], o = A[i] ? B : A; pares.push([s, o[aleat(o.length)], true]); }
    }
  }
  if (times.length) {
    const T = times.pop(), outros = vv.filter(p => p.time !== T[0].time);
    T.forEach(s => pares.push([s, outros[aleat(outros.length)], true]));
  }
  G.combate = null;
  pares.forEach(([A, B, fantasma]) => {
    const meuLado = A.humano ? A : B.humano && !fantasma ? B : null;
    if (meuLado) {
      const adv = meuLado === A ? B : A;
      G.combate = { tipo: 'pvp', adversario: adv, fantasma: !!fantasma && meuLado === A,
        estado: criarBatalha(listaCombate(meuLado, false), listaCombate(adv, true), true) };
      return;
    }
    G.resultados.push({ P: A, adv: B, estado: simular(listaCombate(A, false), listaCombate(B, true)), fantasma: !!fantasma });
  });
  G.fase = 'batalha';
  return null;
};

// =====================================================================
//  Dupla: mandar Pokémon para o parceiro (e receber)
// =====================================================================
function enviarAoParceiro(uid) {
  const P = G.eu, Q = P.parc;
  if (!Q || !Q.vivo) return 'Seu parceiro não está mais na partida.';
  if (!emPrep()) return 'Só dá para mandar Pokémon na preparação.';
  const achado = acharPeca(P, uid);
  if (!achado) return null;
  const vaga = Q.banco.indexOf(null);
  if (vaga < 0) return `O banco de ${Q.nome} está cheio.`;
  const p = achado.p;
  if (achado.l.onde === 'banco') P.banco[achado.l.i] = null;
  else P.campo = P.campo.filter(x => x.uid !== p.uid);
  P.itens.push(...p.itens);
  p.itens = [];
  delete p.x; delete p.y;
  Q.banco[vaga] = p;
  fundir(Q);
  G.duplaEnviados = (G.duplaEnviados || 0) + 1;
  tocar('enviar');
  avisoBom(`${LINHAS[p.lk].formas[Math.min(3, p.star) - 1][1]} foi para ${Q.nome}!`);
  return null;
}
// o parceiro bot às vezes manda um Pokémon que você já tem (ajuda a evoluir)
function presenteDoParceiro() {
  const P = G.eu, Q = P.parc;
  if (!Q || !Q.vivo || !P.vivo || Math.random() > 0.4) return;
  const meus = new Set(todasPecas(P).map(e => e.p.lk));
  const vaga = P.banco.indexOf(null);
  if (vaga < 0) return;
  const i = Q.banco.findIndex(p => p && meus.has(p.lk) && p.star === 1);
  if (i < 0) return;
  const p = Q.banco[i];
  Q.banco[i] = null;
  P.banco[vaga] = p;
  G.duplaPresente = `${Q.nome} mandou ${LINHAS[p.lk].formas[0][1]} para você!`;
  fundir(P);
}

// soltar um Pokémon em cima do painel do parceiro
const _soltarModo = soltar;
soltar = function (e) {
  const pr = UI.press;
  if (emModo('dupla') && pr && pr.tipo === 'peca') {
    const z = document.getElementById('dpZona');
    if (z) {
      const r = z.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        const msg = enviarAoParceiro(pr.uid);
        if (msg) aviso(msg);
        UI.sel = null;
        return;
      }
    }
  }
  return _soltarModo(e);
};

// =====================================================================
//  Tela da partida: painel do modo, lista da Liga e cores das duplas
// =====================================================================
const _renderLobbyModo = renderLobby;
renderLobby = function () {
  _renderLobbyModo();
  if (emModo('liga')) return renderLadoLiga();
  if (emModo('dupla')) {
    const cores = ['#3d8bfd', '#e2384e', '#2fc28a', '#ffb020'];
    document.querySelectorAll('#lobby .tr').forEach(r => {
      const P = G.jogadores.find(x => x.id === r.dataset.id);
      if (!P || P.time == null) return;
      r.classList.add('dp-tr');
      r.style.setProperty('--dc', cores[P.time % 4]);
      if (P === G.eu.parc) { r.classList.add('dp-parc'); r.querySelector('.tr-n b')?.insertAdjacentHTML('afterend', '<i class="dp-tag">parceiro</i>'); }
    });
    $('vivosInfo').textContent = `${new Set(vivosLobby().map(P => P.time)).size} duplas`;
  }
};

function renderLadoLiga() {
  const ins = G.eu.insignias || [];
  const atual = etapaLiga();
  const linha = (et, rot) => {
    const L = liderPorId(et.id), tem = ins.includes(et.id), agora = atual === et;
    return `<div class="lg-l ${tem ? 'ok' : ''} ${agora ? 'agora' : ''}" style="--lc:${L.cor}">
      <img class="pix" src="${retratoURL(L.avatar)}" alt=""><div><b>${L.nome}</b><i>${rot}</i></div>
      <span class="lg-ins">${tem ? ico('ins-' + L.id) : agora ? '⚔' : ''}</span></div>`;
  };
  $('lobby').innerHTML = `<div class="lg-lista">
    ${LIGA_GINASIOS.map((g, i) => linha(g, `Ginásio ${i + 1} · ${g.cidade}`)).join('')}
    <div class="lg-sep">Elite dos Quatro</div>
    ${LIGA_ELITE.map(e => linha(e, 'Elite')).join('')}
    ${linha(LIGA_CAMPEAO, 'Campeão')}
  </div>`;
  $('vivosInfo').textContent = `${LIGA_TODOS.filter(e => ins.includes(e.id)).length}/${LIGA_TODOS.length}`;
}

function htmlPainelModo() {
  if (emModo('turbo')) {
    return `<div class="mp-cab" style="--mc:${MODO_INFO.turbo.cor}">${ico('xp')}<b>Turbo</b></div><p>Estágios de 5 rodadas · dano ×1,5</p>`;
  }
  if (emModo('liga')) {
    const et = etapaLiga();
    if (!et) return `<div class="mp-cab" style="--mc:#ffcf3a">${ico('insignia')}<b>Liga dos Ginásios</b></div><p>Aqueça o time contra os selvagens da Rota 1.</p>`;
    const L = liderPorId(et.id);
    const gi = LIGA_GINASIOS.indexOf(et);
    const rot = gi >= 0 ? `Ginásio ${gi + 1} de 8 · ${et.cidade}` : et === LIGA_CAMPEAO ? 'Campeão da Liga' : `Elite dos Quatro · ${LIGA_ELITE.indexOf(et) + 1} de 4`;
    const lider = ehRodadaLider(G.estagio, G.rodada);
    return `<div class="mp-cab" style="--mc:${L.cor}"><img class="pix" src="${retratoURL(L.avatar)}" alt=""><div><i>${rot}</i><b>${L.nome}</b></div></div>
      <p class="mp-regra">${ico(L.tipo)} ${et.txt}</p>
      <p class="mp-vez">${G.revanche ? `<span class="mp-rev">Revanche!</span> ` : ''}${lider ? `Agora: ${L.nome} (${L.golpe})` : 'Agora: treinador do ginásio'}</p>`;
  }
  if (emModo('dupla')) {
    const Q = G.eu.parc;
    if (!Q) return '';
    return `<div class="mp-cab" style="--mc:#3d8bfd"><img class="pix" src="${retratoURL(Q.avatar)}" alt=""><div><i>Seu parceiro</i><b>${Q.nome}</b></div><span class="mp-hp">${ico('vida')}${Math.max(0, G.eu.hp)}</span></div>
      <div class="dp-zona" id="dpZona">Solte um Pokémon aqui para mandar para ${Q.nome}</div>
      <p class="mp-vez">Nível ${Q.nivel} · ${pecasNoTabuleiro(Q).length} em campo · banco ${Q.banco.filter(Boolean).length}/${BANCO_SLOTS}</p>`;
  }
  return '';
}

const _renderTudoModo = renderTudo;
renderTudo = function () {
  const r = _renderTudoModo.apply(this, arguments);
  const arena = document.querySelector('#centro .arena');
  if (arena) {
    let el = document.getElementById('modoPainel');
    const html = ['turbo', 'liga', 'dupla'].includes(G.modo) ? htmlPainelModo() : '';
    if (html) {
      if (!el) { el = document.createElement('div'); el.id = 'modoPainel'; arena.appendChild(el); }
      el.className = 'modo-painel mp-' + G.modo;
      el.innerHTML = html;
    } else if (el) el.remove();
  }
  if (G.duplaPresente) { const t = G.duplaPresente; G.duplaPresente = null; setTimeout(() => avisoBom(t), 300); }
  return r;
};

// =====================================================================
//  Fim da partida e prêmios
// =====================================================================
MOLDURAS.campeao = { nome: 'Moldura do Campeão de Kanto', fundo: 'conic-gradient(#ffd84a, #e2384e, #ffd84a, #3d8bfd, #ffd84a)' };

const _registrarPartidaModo = registrarPartida;
registrarPartida = function (lugar, modo) {
  const p = perfilAtual();
  if (modo === 'dupla') lugar = Math.min(8, lugar * 2 - 1);        // duplas 1º-4º valem como 1º, 3º, 5º e 7º
  const r = _registrarPartidaModo(lugar, modo);
  if (!p || !r) return r;
  p.modos = p.modos || {};
  const m = p.modos[modo] = p.modos[modo] || { partidas: 0, melhor: 9 };
  m.partidas++;
  m.melhor = Math.min(m.melhor, lugar);
  if (modo === 'liga') {
    const ins = (G.eu.insignias || []).filter(id => LIGA_TODOS.some(e => e.id === id));
    p.liga = p.liga || { insignias: [], campeao: 0 };
    const novas = ins.filter(id => !p.liga.insignias.includes(id));
    let fichas = 0;
    novas.forEach(id => { fichas += LIGA_GINASIOS.some(g => g.id === id) ? 25 : id === 'azul' ? 300 : 60; });
    fichas += ins.length * 5;
    const campeao = ins.includes('azul');
    if (campeao) {
      p.liga.campeao++;
      if (p.liga.campeao > 1) fichas += 100;
      ganharTitulo(p, 'Campeão de Kanto');
      ganharMoldura(p, 'campeao');
    }
    p.liga.insignias = [...new Set([...p.liga.insignias, ...ins])];
    p.fichas += fichas;
    r.fichas = (r.fichas || 0) + fichas;
    r.ligaGin = { ins, novas, campeao, primeiroTitulo: campeao && p.liga.campeao === 1 };
  }
  salvarPerfis();
  G.ultimoRegistroModo = r;
  return r;
};

const _mostrarFimModo = mostrarFim;
mostrarFim = function () {
  G.ultimoRegistroModo = null;
  _mostrarFimModo.apply(this, arguments);
  if (!['turbo', 'liga', 'dupla'].includes(G.modo)) return;
  const caixa = document.querySelector('.modal-fim');
  if (!caixa) return;
  const lugar = G.eu.colocacao || 1;
  const h = caixa.querySelector('.fm-esq h2'), fr = caixa.querySelector('.fm-frase');
  const tag = `<div class="fm-modo" style="--mc:${MODO_INFO[G.modo].cor}">${ico(MODO_INFO[G.modo].ico)} ${MODO_INFO[G.modo].nome}</div>`;
  if (h) h.insertAdjacentHTML('beforebegin', tag);
  if (G.modo === 'dupla' && fr) {
    if (h) h.textContent = lugar === 1 ? 'Dupla campeã!' : `${lugar}º lugar da dupla`;
    fr.textContent = lugar === 1 ? `Você e ${G.eu.parc ? G.eu.parc.nome : 'seu parceiro'} foram a última dupla de pé!` : lugar === 2 ? 'Quase! Segunda melhor dupla da partida.' : 'Não foi dessa vez. Tentem outra combinação!';
  }
  if (G.modo === 'liga') {
    const lg = (G.ultimoRegistroModo || {}).ligaGin || { ins: G.eu.insignias || [], novas: [] };
    const n = LIGA_GINASIOS.filter(g => lg.ins.includes(g.id)).length;
    if (h) h.textContent = lg.campeao ? 'Campeão de Kanto!' : 'Fim da jornada';
    if (fr) fr.textContent = lg.campeao ? 'Você venceu a Elite dos Quatro e o Campeão. Seu nome está no Hall da Fama!'
      : n >= 8 ? 'Oito insígnias! A Elite dos Quatro foi demais desta vez.' : `Você conquistou ${n} de 8 insígnias. Tente de novo!`;
    const rank = caixa.querySelector('.fm-rank');
    if (rank) rank.innerHTML = `<div class="fm-ligains">${LIGA_TODOS.map(e => { const L = liderPorId(e.id), tem = lg.ins.includes(e.id); return `<span class="${tem ? 'ok' : ''} ${lg.novas.includes(e.id) ? 'nova' : ''}" style="--lc:${L.cor}" title="${L.insignia}">${tem ? ico('ins-' + L.id) : `<img class="pix" src="${retratoURL(L.avatar)}" alt="">`}</span>`; }).join('')}</div>`;
    const pr = caixa.querySelector('.fm-premios');
    if (pr && lg.novas.length) {
      pr.insertAdjacentHTML('beforeend', `<div class="fm-pr g fm-pr-modo">${ico('insignia', 'ico-g')}<div><b>${lg.novas.length} insígnia${lg.novas.length > 1 ? 's' : ''} nova${lg.novas.length > 1 ? 's' : ''}</b><span>${lg.novas.map(id => liderPorId(id).insignia).join(', ')}</span></div></div>`);
    }
    if (pr && lg.primeiroTitulo) pr.insertAdjacentHTML('beforeend', `<div class="fm-pr g fm-pr-modo">${ico('coroa', 'ico-g')}<div><b>Título e moldura</b><span>Campeão de Kanto</span></div></div>`);
    caixa.querySelectorAll('.fm-pr-modo').forEach((el, k) => setTimeout(() => { el.classList.add('veio'); tocar('captura'); }, 2000 + k * 400));
  }
};

// =====================================================================
//  HUB: os modos novos no seletor do JOGAR, com uma tela de entrada
// =====================================================================
MODOS_HUB.splice(1, 0,
  { id: 'turbo', nome: 'Turbo', d: 'Partida rápida, metade do tempo', ir: (p) => abrirModoIntro(p, 'turbo'), novo: true },
  { id: 'liga', nome: 'Liga dos Ginásios', d: 'Campanha solo pelos 8 ginásios', ir: (p) => abrirModoIntro(p, 'liga'), novo: true },
  { id: 'dupla', nome: 'Dupla', d: 'Você e um parceiro contra 3 duplas', ir: (p) => abrirModoIntro(p, 'dupla'), novo: true },
);

function abrirModoIntro(p, modo) {
  const M = MODO_INFO[modo];
  const parc = itemCosmetico('parceiro', p.equipado.parceiro);
  let extra = '';
  if (modo === 'liga') {
    const ins = (p.liga && p.liga.insignias) || [];
    extra = `<div class="mi-liga">${LIGA_TODOS.map((e, i) => {
      const L = liderPorId(e.id), tem = ins.includes(e.id);
      return `<div class="mi-gin ${tem ? 'ok' : ''} ${i >= 8 ? 'elite' : ''}" style="--lc:${L.cor}" title="${L.nome} · ${L.insignia}">
        <img class="pix" src="${retratoURL(L.avatar)}" alt=""><span>${tem ? ico('ins-' + L.id) : ''}</span><i>${L.nome}</i></div>`;
    }).join('')}</div>
    <p class="mi-prog">${ico('insignia')} Melhor jornada: <b>${ins.length}/${LIGA_TODOS.length}</b>${p.liga && p.liga.campeao ? ` · Campeão ${p.liga.campeao}×` : ''} · Prêmio do Campeão: título, moldura exclusiva e 300 Fichas</p>`;
  } else if (modo === 'dupla') {
    extra = `<div class="mi-dupla"><div class="mi-par"><div class="pk-box">${spriteHTML(parc.poke, 'Idle', 2)}</div><i>Você</i></div><span class="mi-mais">+</span><div class="mi-par"><div class="pk-box">${spriteHTML(66, 'Idle', 2)}</div><i>Parceiro bot</i></div><span class="mi-vs">vs</span><div class="mi-duplas">${[[94, 110], [121, 131], [26, 45]].map(d => `<div>${d.map(id => `<img class="pix" src="${retratoURL(id)}" alt="">`).join('')}</div>`).join('')}</div></div>`;
  } else {
    extra = `<div class="mi-turbo"><div class="mi-rel">${[['60', 'de vida'], ['5', 'rodadas por estágio'], ['×1,5', 'dano'], ['Nv 3', 'para começar']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div></div>`;
  }
  abrirModal(`
    <button class="jm-fechar" id="miFechar" title="Fechar">✕</button>
    <div class="mi-cab" style="--mc:${M.cor}"><span class="mi-ico">${ico(M.ico, 'ico-g')}</span><div><h2 class="fita fita-grande">${M.nome}</h2><p class="mi-sub">${M.sub}</p></div></div>
    ${extra}
    <ul class="mi-regras">${M.regras.map(t => `<li>${t}</li>`).join('')}</ul>
    <div class="linha-btn centro"><button class="btn b-grande" id="miJogar">Começar</button></div>`, 'modal-largo modal-modo mm-' + modo);
  ativarSprites($('modal'));
  $('miFechar').onclick = () => { tocar('clique'); fecharModal(); };
  $('miJogar').onclick = () => carregarContraBots(p, parc, modo);
}
