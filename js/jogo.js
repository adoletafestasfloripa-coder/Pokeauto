'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: regras da partida (sem tela)
//  Lobby de 8 treinadores, pool compartilhado, loja, XP, economia,
//  fusão (evolução), itens, estágios, carrossel e resultados.
//  A tela (tela.js) só lê este estado e chama estas funções.
// =====================================================================

let _seqPeca = 0;
// Lendários (custo 5) já chegam com 2★: são raros demais para juntar 3 cópias.
// Uma cópia comprada vale um 2★; três 2★ viram o 3★.
const ehLenda = (lk) => !!(LINHAS[lk] && LINHAS[lk].custo >= 5);
const estrelaInicial = (lk) => (ehLenda(lk) ? 2 : 1);
const novaPeca = (lk, star = estrelaInicial(lk), itens = []) => ({ uid: 'p' + (++_seqPeca), lk, star, itens });

const G = {
  jogadores: [],
  pool: {},
  estagio: 1,
  rodada: 1,
  fase: 'prep',          // 'prep' | 'batalha' | 'carrossel' | 'resultado' | 'fim'
  eu: null,
  combate: null,         // { estado, adversario, tipo } da sua luta (com tela)
  resultados: [],        // resultados da rodada (todas as lutas)
  carrossel: null,
  primeira: true,
  evolucoes: [],         // evoluções suas esperando a animação
  avisos: [],            // evoluções de todos os treinadores (balão na lista)
};

const aleat = (n) => Math.floor(Math.random() * n);
const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = aleat(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const vivosLobby = () => G.jogadores.filter(p => p.vivo);
const nomeRodada = () => `${G.estagio}-${G.rodada}`;

// ---------- jogador ----------
function novoJogador(dados, humano) {
  return {
    id: humano ? 'eu' : dados.nome,
    nome: dados.nome,
    avatar: dados.avatar,
    fav: dados.fav || [],
    humano: !!humano,
    hp: VIDA_INICIAL,
    ouro: 0,
    nivel: 1,
    xp: 0,
    campo: [],             // peças em campo, cada uma com x, y livres
    banco: Array(BANCO_SLOTS).fill(null),
    itens: [],
    loja: [],
    travas: [false, false, false, false, false],   // cartas da loja travadas uma a uma
    lojaShiny: [false, false, false, false, false], // cartas brilhantes da loja
    aumentos: [],          // Bênçãos escolhidas
    insignias: [],         // insígnias dos líderes vencidos
    gratis: 0,             // atualizações grátis da loja nesta rodada
    travada: false,
    seq: 0,                // >0 vitórias seguidas, <0 derrotas seguidas
    vivo: true,
    colocacao: null,
    ultimo: null,          // texto do último resultado
  };
}

// Locais: { onde: 'campo', uid } (peça em campo), { onde: 'banco', i }
//         ou, só como destino, { onde: 'ponto', x, y } (um lugar livre do campo)
function pecaEm(P, l) {
  if (l.onde === 'banco') return P.banco[l.i];
  if (l.onde === 'campo') return P.campo.find(p => p.uid === l.uid) || null;
  return null;
}
// Troca a peça de um local. No campo, a nova peça herda a posição da antiga.
function porEm(P, l, peca) {
  if (l.onde === 'banco') { P.banco[l.i] = peca; return; }
  const i = P.campo.findIndex(p => p.uid === l.uid);
  if (i < 0) return;
  if (!peca) { P.campo.splice(i, 1); return; }
  peca.x = P.campo[i].x;
  peca.y = P.campo[i].y;
  P.campo[i] = peca;
}
const mesmoLocal = (a, b) => a && b && a.onde === b.onde && (a.onde === 'banco' ? a.i === b.i : a.uid === b.uid);

function todasPecas(P) {
  const r = P.campo.map(p => ({ l: { onde: 'campo', uid: p.uid }, p }));
  P.banco.forEach((p, i) => { if (p) r.push({ l: { onde: 'banco', i }, p }); });
  return r;
}
const pecasNoTabuleiro = (P) => todasPecas(P).filter(e => e.l.onde === 'campo');
const contarTabuleiro = (P) => P.campo.length;

// ---------- casas do campo (como os hexágonos do TFT) ----------
// 4 fileiras de 7 casas em colmeia no seu lado. A fileira 0 é a da frente
// (mais perto do adversário). Todo Pokémon em campo fica numa casa.
const CASAS_COLUNAS = 7, CASAS_FILEIRAS = 4;
const CASAS = [];
for (let r = 0; r < CASAS_FILEIRAS; r++) for (let c = 0; c < CASAS_COLUNAS; c++) {
  CASAS.push({ r, c, x: 1.25 + c * 1.25 + (r % 2 ? 0.625 : 0), y: 4.75 + r * 0.9 });
}
const ocupanteDaCasa = (P, s, ignorar) => P.campo.find(o => o !== ignorar && Math.hypot(o.x - s.x, o.y - s.y) < 0.35);
const distCasa = (s, x, y) => Math.hypot(s.x - x, (s.y - y) * 1.3);
function casaMaisPerto(x, y) {
  let m = CASAS[0];
  CASAS.forEach(s => { if (distCasa(s, x, y) < distCasa(m, x, y)) m = s; });
  return m;
}
// A casa livre mais perto de (x, y)
function posLivre(P, x, y, ignorar) {
  const livres = CASAS.filter(s => !ocupanteDaCasa(P, s, ignorar));
  if (!livres.length) return { x, y };
  let m = livres[0];
  livres.forEach(s => { if (distCasa(s, x, y) < distCasa(m, x, y)) m = s; });
  return { x: m.x, y: m.y };
}

// Lugar padrão: corpo a corpo na frente, longo alcance atrás, do centro para fora
const ORDEM_COLUNAS = [3, 2, 4, 1, 5, 0, 6];
function posPadrao(P, corpoACorpo) {
  const fileiras = corpoACorpo ? [0, 1, 2, 3] : [3, 2, 1, 0];
  for (const r of fileiras) for (const c of ORDEM_COLUNAS) {
    const s = CASAS[r * CASAS_COLUNAS + c];
    if (!ocupanteDaCasa(P, s)) return { x: s.x, y: s.y };
  }
  return posLivre(P, 5, 6);
}
function colocarNoCampo(P, peca, pos) {
  peca.x = pos.x;
  peca.y = pos.y;
  P.campo.push(peca);
}
const acharPeca = (P, uid) => todasPecas(P).find(e => e.p.uid === uid);
// um Mega (4★) vale como um 3★ (ele nasce de um 3★ com a Megapedra)
const copiasReais = (star) => copiasDe(Math.min(3, star));
// quantas cópias compradas a peça representa (o lendário 2★ é uma cópia só)
const copiasPeca = (p) => (ehLenda(p.lk) ? copiasDe(Math.min(3, p.star) - 1) : copiasReais(p.star));
const valorPeca = (p) => LINHAS[p.lk].custo * copiasPeca(p) + (p.star >= 4 ? 6 : 0);
const valorVenda = (p) => LINHAS[p.lk].custo * copiasPeca(p) - (copiasPeca(p) > 1 && LINHAS[p.lk].custo > 1 ? 1 : 0) + (p.star >= 4 ? 5 : 0);

// ---------- pool e loja ----------
function iniciarPool() {
  G.pool = {};
  // só as famílias sorteadas para esta partida entram no pool
  LINHA_KEYS.forEach(k => { G.pool[k] = 0; });
  (G.linhas || LINHA_KEYS).forEach(k => { G.pool[k] = POOL_TAMANHO[LINHAS[k].custo]; });
}

function sortearTier(nivel) {
  const odds = NIVEIS[nivel].odds;
  let r = Math.random() * 100;
  for (let i = 0; i < odds.length; i++) {
    if (r < odds[i]) return i + 1;
    r -= odds[i];
  }
  return 1;
}

function tirarDoPool(tier) {
  const tentar = [tier, tier - 1, tier + 1, tier - 2, tier + 2, 1, 2, 3, 4, 5].filter(t => t >= 1 && t <= 5);
  for (const t of tentar) {
    const cands = LINHA_KEYS.filter(k => LINHAS[k].custo === t && G.pool[k] > 0);
    const total = cands.reduce((s, k) => s + G.pool[k], 0);
    if (!total) continue;
    let r = Math.random() * total;
    for (const k of cands) {
      r -= G.pool[k];
      if (r < 0) { G.pool[k]--; return k; }
    }
  }
  return null;
}

// Cartas travadas ficam; as outras voltam ao pool e são sorteadas de novo
function sortearLoja(P) {
  const nova = [];
  P.lojaShiny = P.lojaShiny || [];
  for (let i = 0; i < 5; i++) {
    const k = P.loja[i];
    if (k && P.travas[i]) { nova.push(k); continue; }
    if (k) G.pool[k]++;
    P.travas[i] = false;
    nova.push(null);
  }
  P.loja = nova.map((k, i) => {
    if (k) return k;
    P.lojaShiny[i] = typeof sortearShiny === 'function' && sortearShiny(P);
    return tirarDoPool(sortearTier(P.nivel));
  });
}

function travarCarta(P, i) {
  if (!P.loja[i]) return;
  P.travas[i] = !P.travas[i];
}

function devolverAoPool(p) {
  if (LINHAS[p.lk]) G.pool[p.lk] += copiasPeca(p);
}

// ---------- XP e nível ----------
function ganharXP(P, n) {
  if (P.nivel >= NIVEL_MAX) return;
  P.xp += n;
  while (P.nivel < NIVEL_MAX && P.xp >= NIVEIS[P.nivel].xp) {
    P.xp -= NIVEIS[P.nivel].xp;
    P.nivel++;
  }
  if (P.nivel >= NIVEL_MAX) P.xp = 0;
}

// Desafio da semana "Turbo": o XP fica mais barato
const custoXP = () => (G.desafio && G.desafio.id === 'turbo' ? 2 : CUSTO_XP);

function comprarXP(P) {
  if (P.nivel >= NIVEL_MAX) return 'Nível máximo.';
  const custo = custoXP();
  if (P.ouro < custo) return `Precisa de ${custo} de ouro.`;
  P.ouro -= custo;
  ganharXP(P, XP_COMPRA);
  return null;
}

function atualizarLoja(P) {
  if (P.gratis > 0) { P.gratis--; sortearLoja(P); return null; }   // Bênção do Mapa do Explorador
  if (P.ouro < CUSTO_ATUALIZAR) return 'Ouro insuficiente para atualizar.';
  P.ouro -= CUSTO_ATUALIZAR;
  sortearLoja(P);
  return null;
}

// ---------- fusão (3 iguais evoluem) ----------
// extra: peça recém-comprada que ainda não tem lugar (banco cheio)
function fundir(P, extra) {
  const msgs = [];
  let mudou = true;
  while (mudou) {
    mudou = false;
    const lista = todasPecas(P);
    if (extra) lista.push({ l: null, p: extra });
    for (const a of lista) {
      if (a.p.star >= 3) continue;
      const iguais = lista.filter(b => b.p.lk === a.p.lk && b.p.star === a.p.star);
      if (iguais.length < 3) continue;
      // fica a do tabuleiro (se houver); as outras somem
      iguais.sort((m, n) => (m.l && m.l.onde === 'campo' ? 0 : m.l ? 1 : 2) - (n.l && n.l.onde === 'campo' ? 0 : n.l ? 1 : 2));
      const [fica, ...sai] = iguais.slice(0, 3);
      let itens = fica.p.itens.slice();
      sai.forEach(s => {
        itens = itens.concat(s.p.itens);
        if (s.l) porEm(P, s.l, null); else if (s.p === extra) extra = null;
      });
      if (!fica.l) {
        const vaga = P.banco.indexOf(null);
        if (vaga >= 0) { P.banco[vaga] = fica.p; extra = null; }
      }
      const antes = LINHAS[fica.p.lk].formas[fica.p.star - 1];
      fica.p.star++;
      if (sai.some(s => s.p.shiny)) fica.p.shiny = true;   // o brilho passa para a forma nova
      fica.p.itens = [];
      itens.forEach(k => { if (!equiparItem(fica.p, k)) P.itens.push(k); });
      const depois = LINHAS[fica.p.lk].formas[fica.p.star - 1];
      msgs.push(`${depois[1]} ${'★'.repeat(fica.p.star)}`);
      // a tela anima as evoluções do jogador
      if (P.humano) {
        G.evolucoes.push({ uid: fica.p.uid, de: antes, para: depois, star: fica.p.star });
        G.evolucoesPartida = (G.evolucoesPartida || 0) + 1;   // conta para a missão diária
      }
      // aviso ao lado do retrato do treinador (todo mundo vê quem evoluiu)
      G.avisos.push({ id: P.id, de: antes, para: depois, star: fica.p.star });
      mudou = true;
      break;
    }
  }
  return { msgs, sobrou: extra };
}

function podeFundirComprando(P, lk) {
  return todasPecas(P).filter(e => e.p.lk === lk && e.p.star === estrelaInicial(lk)).length >= 2;
}

function comprar(P, i) {
  const lk = P.loja[i];
  if (!lk) return { erro: 'Vazio.' };
  const custo = LINHAS[lk].custo;
  if (P.ouro < custo) return { erro: 'Ouro insuficiente.' };
  const vaga = P.banco.indexOf(null);
  if (vaga < 0 && !podeFundirComprando(P, lk)) return { erro: 'O banco está cheio.' };
  P.ouro -= custo;
  P.loja[i] = null;
  P.travas[i] = false;
  const peca = novaPeca(lk);
  peca.shiny = !!(P.lojaShiny && P.lojaShiny[i]);
  if (P.lojaShiny) P.lojaShiny[i] = false;
  if (vaga >= 0) {
    P.banco[vaga] = peca;
    return fundir(P);
  }
  return fundir(P, peca);
}

function vender(P, l) {
  const p = pecaEm(P, l);
  if (!p) return 0;
  porEm(P, l, null);
  const v = valorVenda(p);
  P.ouro += v;
  devolverAoPool(p);
  p.itens.forEach(k => P.itens.push(k));
  return v;
}

// Move/troca. Destinos: um ponto livre do campo, uma peça (troca) ou o banco.
// Retorna texto de erro ou null.
function mover(P, de, para) {
  if (mesmoLocal(de, para)) return null;
  const a = pecaEm(P, de);
  if (!a) return null;

  if (para.onde === 'ponto') {
    if (para.y < MEU_LADO.y0 - 0.9) return 'Posicione na sua metade do campo (embaixo).';
    // encaixa na casa mais perto; se tiver alguém lá, os dois trocam de lugar
    const s = casaMaisPerto(para.x, para.y);
    const outro = ocupanteDaCasa(P, s, a);
    if (de.onde === 'banco') {
      if (outro) {
        P.campo[P.campo.indexOf(outro)] = a;
        a.x = s.x; a.y = s.y;
        P.banco[de.i] = outro;
        return null;
      }
      if (contarTabuleiro(P) >= P.nivel) return `Nível ${P.nivel}: no máximo ${P.nivel} Pokémon em campo.`;
      P.banco[de.i] = null;
      colocarNoCampo(P, a, { x: s.x, y: s.y });
    } else {
      if (outro) { outro.x = a.x; outro.y = a.y; }
      a.x = s.x;
      a.y = s.y;
    }
    return null;
  }

  const b = pecaEm(P, para);
  if (para.onde === 'banco') {
    if (de.onde === 'banco') { P.banco[de.i] = b; P.banco[para.i] = a; return null; }
    if (b) porEm(P, de, b); else porEm(P, de, null);   // b assume o lugar de a no campo
    P.banco[para.i] = a;
    return null;
  }

  // para.onde === 'campo': troca com a peça que está lá
  if (!b) return null;
  if (de.onde === 'campo') {
    [a.x, b.x] = [b.x, a.x];
    [a.y, b.y] = [b.y, a.y];
  } else {
    porEm(P, para, a);
    P.banco[de.i] = b;
  }
  return null;
}

// ---------- itens ----------
// Coloca o item na peça. Componente + componente viram item completo.
function equiparItem(p, k) {
  if (!LINHAS[p.lk]) return false;
  const placa = tipoDaPlaca(k);
  if (placa && tiposCom(p.lk, p.itens).includes(placa)) return false;   // já é desse tipo
  if (ehComponente(k)) {
    const i = p.itens.findIndex(ehComponente);
    if (i >= 0) { p.itens[i] = chaveItem(p.itens[i], k); return true; }
  }
  if (p.itens.length >= MAX_ITENS) return false;
  p.itens.push(k);
  return true;
}

function equipar(P, idxItem, uid) {
  const achado = acharPeca(P, uid);
  if (!achado) return 'Pokémon não encontrado.';
  const k = P.itens[idxItem];
  if (!k) return null;
  if (!equiparItem(achado.p, k)) {
    const t = tipoDaPlaca(k);
    return t && tiposCom(achado.p.lk, achado.p.itens).includes(t) ? `Ele já é do tipo ${TIPOS[t].nome}.` : 'Este Pokémon já tem 3 itens.';
  }
  P.itens.splice(idxItem, 1);
  return null;
}

function componenteAleatorio() { return COMPONENTE_KEYS[aleat(COMPONENTE_KEYS.length)]; }

// ---------- economia ----------
function renda(P) {
  const base = G.estagio === 1 ? 3 : 5;
  const juros = Math.min(temAumento(P, 'amuleto') ? 8 : G.desafio && G.desafio.id === 'bolso' ? 7 : 5, Math.floor(P.ouro / 10));
  const s = Math.abs(P.seq);
  const seq = s >= 5 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0;
  return { base, juros, seq, total: base + juros + seq };
}

// ---------- montagem para o combate ----------
// O adversário vem "girado": ocupa a metade de cima, de frente para você
function listaCombate(P, espelhar) {
  const mods = modsDe(P);
  return P.campo.map(p => ({
    lk: p.lk, star: p.star, itens: p.itens, shiny: !!p.shiny, mods,
    x: espelhar ? MUNDO_L - p.x : p.x,
    y: espelhar ? MUNDO_A - p.y : p.y,
  }));
}

function ondaComoLista() {
  const L = liderDaRodada();
  if (L) return timeDoLider(L, G.estagio);
  return ondaSelvagem(G.estagio, G.rodada).map(([lk, star, c, f]) => ({
    lk, star, itens: [], x: 1 + c * (8 / 6), y: 1.2 + f * 1.05,
  }));
}

// Se sobrar vaga em campo, o jogo coloca os melhores do banco (como no TFT)
function preencherAutomatico(P) {
  let n = 0;
  while (contarTabuleiro(P) < P.nivel) {
    const doBanco = P.banco.map((p, i) => ({ p, i })).filter(e => e.p).sort((a, b) => valorPeca(b.p) - valorPeca(a.p))[0];
    if (!doBanco) break;
    P.banco[doBanco.i] = null;
    colocarNoCampo(P, doBanco.p, posPadrao(P, LINHAS[doBanco.p.lk].alc <= 1));
    n++;
  }
  return n;
}

// ---------- ciclo da partida ----------
// modo: 'normal' (contra bots) ou 'ranqueada' (bots mais fortes, vale pontos de liga)
function novoJogo(modo = 'normal') {
  G.modo = modo;
  _seqPeca = 0;
  // cada partida tem o seu elenco (famílias sorteadas com tipos em destaque)
  if (typeof sortearElenco === 'function') { const el = sortearElenco(); G.linhas = el.linhas; G.destaque = el.destaque; }
  iniciarPool();
  const bots = embaralhar(TREINADORES.slice()).slice(0, N_JOGADORES - 1);
  G.eu = novoJogador({ nome: 'Você', avatar: 25 }, true);
  G.jogadores = [G.eu, ...bots.map(b => novoJogador(b, false))];
  G.estagio = 1;
  G.rodada = 1;
  G.primeira = true;
  G.combate = null;
  G.resultados = [];
  G.carrossel = null;
  G.evolucoes = [];
  G.avisos = [];
  G.evolucoesPartida = 0;
  // cada treinador começa com um Pokémon de custo 1 e 2 de ouro
  G.jogadores.forEach(P => {
    const lk = tirarDoPool(1);
    if (lk) P.banco[0] = novaPeca(lk);
    P.ouro = 2;
  });
  iniciarRodada();
}

function iniciarRodada() {
  const tipo = tipoRodada(G.estagio, G.rodada);
  G.tipo = tipo;
  G.resultados = [];
  vivosLobby().forEach(P => {
    if (!G.primeira && tipo !== 'carrossel') {
      P.ouro += renda(P).total;
      ganharXP(P, XP_RODADA);
      bonusDeRodada(P);
    }
    if (tipo !== 'carrossel') {
      if (!P.travada) sortearLoja(P);
      P.travada = false;
    }
  });
  G.primeira = false;
  prepararAumentos();
  if (tipo === 'carrossel') {
    abrirCarrossel();
    return;
  }
  vivosLobby().forEach(P => { if (!P.humano) turnoBot(P); });
  fundir(G.eu);
  G.fase = 'prep';
}

// Monta as lutas da rodada. Sua luta fica em G.combate (com tela); as dos bots já são simuladas.
function comecarCombate() {
  preencherAutomatico(G.eu);
  if (!contarTabuleiro(G.eu)) return 'Coloque pelo menos um Pokémon no tabuleiro.';
  const vivos = vivosLobby();
  G.resultados = [];
  // "foto" de cada time antes da luta: é o que os outros veem ao clicar no treinador
  vivos.forEach(P => {
    P.foto = { rodada: nomeRodada(), nivel: P.nivel, campo: P.campo.map(p => ({ lk: p.lk, star: p.star, itens: p.itens.slice(), x: p.x, y: p.y })) };
  });

  if (G.tipo === 'pve') {
    const onda = ondaComoLista();
    const lider = dadosLider(liderDaRodada());
    vivos.forEach(P => {
      if (P.humano) return;
      const e = simular(listaCombate(P, false), onda, { lider });
      G.resultados.push({ P, adv: null, estado: e });
    });
    const estado = criarBatalha(listaCombate(G.eu, false), onda, true);
    estado.lider = lider;
    G.combate = { tipo: 'pve', adversario: null, lider: liderDaRodada(), estado };
  } else {
    const ordem = embaralhar(vivos.slice());
    const pares = [];
    while (ordem.length >= 2) pares.push([ordem.pop(), ordem.pop()]);
    if (ordem.length) {
      // número ímpar: luta contra a cópia (fantasma) de outro treinador
      const sozinho = ordem.pop();
      const outros = vivos.filter(p => p !== sozinho);
      pares.push([sozinho, outros[aleat(outros.length)], true]);
    }
    G.combate = null;
    pares.forEach(([A, B, fantasma]) => {
      const meuLado = A.humano ? A : B.humano && !fantasma ? B : null;
      if (meuLado) {
        const adv = meuLado === A ? B : A;
        G.combate = {
          tipo: 'pvp', adversario: adv, fantasma: !!fantasma && meuLado === A,
          estado: criarBatalha(listaCombate(meuLado, false), listaCombate(adv, true), true),
        };
        return;
      }
      const e = simular(listaCombate(A, false), listaCombate(B, true));
      G.resultados.push({ P: A, adv: B, estado: e, fantasma: !!fantasma });
    });
  }
  G.fase = 'batalha';
  return null;
}

// Aplica vitória/derrota de um lado. lado: 'jogador' (A) ou 'inimigo' (B).
function aplicarLado(P, adv, estado, lado, tipo, fantasma) {
  if (!P || !P.vivo) return;
  const fim = estado.fim;
  const venceu = fim.vencedor === lado;
  const vivosAdv = lado === 'jogador' ? fim.vivosI : fim.vivosJ;
  P.ouro += estado.ouro[lado] || 0;
  if (tipo === 'pve' && estado.lider) {   // Líder de Ginásio
    const L = LIDERES.find(l => l.id === estado.lider.id);
    if (venceu) {
      if (!P.insignias.includes(L.id)) P.insignias.push(L.id);
      P.itens.push(itemCompletoAleatorio());
      if (G.estagio >= 3) P.itens.push(placaAleatoria());
      if (G.estagio >= 4) P.itens.push('megapedra');   // a partir do 4º líder, uma Megapedra
      P.ouro += 4;
      P.ultimo = `Venceu o Líder ${L.nome}: ${L.insignia}!`;
      P.insigniaNova = L;
    } else {
      P.hp -= 5 + G.estagio + vivosAdv;
      P.itens.push(componenteAleatorio());
      P.ultimo = `Perdeu para o Líder ${L.nome}`;
    }
    return;
  }
  if (tipo === 'pve') {
    const rec = recompensaSelvagem(G.estagio, G.rodada);
    for (let i = 0; i < rec.itens; i++) P.itens.push(componenteAleatorio());
    if (rec.placa) P.itens.push(placaAleatoria());
    P.ouro += rec.ouro;
    if (!venceu) P.hp -= G.estagio === 1 ? 2 : 5 + vivosAdv;
    P.ultimo = venceu ? 'Venceu os selvagens' : 'Perdeu para os selvagens';
    return;
  }
  if (venceu) {
    P.ouro += 1;
    P.seq = P.seq > 0 ? P.seq + 1 : 1;
    P.ultimo = `Venceu ${adv ? adv.nome : ''}`;
  } else {
    const dano = DANO_ESTAGIO[Math.min(G.estagio, DANO_ESTAGIO.length - 1)] + vivosAdv;
    P.hp -= dano;
    P.seq = P.seq < 0 ? P.seq - 1 : -1;
    P.ultimo = `${fim.vencedor === 'empate' ? 'Empatou com' : 'Perdeu para'} ${adv ? adv.nome : ''} (-${dano})`;
  }
}

// Chamado quando a sua luta termina: aplica todos os resultados da rodada
function encerrarRodada() {
  const c = G.combate;
  if (c) {
    aplicarLado(G.eu, c.adversario, c.estado, 'jogador', c.tipo);
    if (c.adversario && !c.fantasma) aplicarLado(c.adversario, G.eu, c.estado, 'inimigo', c.tipo);
  }
  G.resultados.forEach(r => {
    aplicarLado(r.P, r.adv, r.estado, 'jogador', r.adv ? 'pvp' : 'pve');
    if (r.adv && !r.fantasma) aplicarLado(r.adv, r.P, r.estado, 'inimigo', 'pvp');
  });
  // eliminações (empates de vida: quem tem menos vida sai em pior lugar)
  const caidos = vivosLobby().filter(P => P.hp <= 0).sort((a, b) => a.hp - b.hp);
  let lugar = vivosLobby().length;
  const eliminados = [];
  caidos.forEach(P => {
    P.vivo = false;
    P.hp = 0;
    P.colocacao = lugar--;
    todasPecas(P).forEach(e => devolverAoPool(e.p));
    P.loja.forEach(k => { if (k) G.pool[k]++; });
    P.loja = [];
    eliminados.push(P);
  });
  G.fase = 'resultado';
  return { eliminados };
}

function avancarRodada() {
  if (!G.eu.vivo || vivosLobby().length <= 1) {
    if (G.eu.vivo) G.eu.colocacao = 1;
    G.fase = 'fim';
    return;
  }
  G.rodada++;
  if (G.rodada > rodadasNoEstagio(G.estagio)) {
    G.estagio++;
    G.rodada = 1;
  }
  iniciarRodada();
}

// ---------- carrossel ----------
function abrirCarrossel() {
  const tiers = G.estagio <= 2 ? [1, 2] : G.estagio === 3 ? [2, 3] : G.estagio === 4 ? [3, 4] : [4, 5];
  const opcoes = [];
  // os Pokémon do carrossel saem do pool (o que ninguém pegar volta no fim)
  for (let i = 0; i < 9; i++) {
    let cands = LINHA_KEYS.filter(k => tiers.includes(LINHAS[k].custo) && G.pool[k] > 0);
    if (!cands.length) cands = LINHA_KEYS.filter(k => G.pool[k] > 0);
    if (!cands.length) break;
    const lk = cands[aleat(cands.length)];
    G.pool[lk]--;
    // a partir do estágio 4, algumas opções vêm com uma Placa no lugar do componente
    const item = G.desafio && G.desafio.id === 'itens' ? itemCompletoAleatorio()
      : G.estagio >= 4 && Math.random() < 0.3 ? placaAleatoria() : componenteAleatorio();
    // do estágio 5 em diante, uma das opções do carrossel leva uma Megapedra
    opcoes.push({ lk, item: G.estagio >= 5 && i === 0 ? 'megapedra' : item, dono: null });
  }
  // Ordem justa: quem está atrás escolhe primeiro (menos vida; empate: pior sequência)
  const ordem = vivosLobby().slice().sort((a, b) => a.hp - b.hp || a.seq - b.seq || Math.random() - 0.5);
  G.carrossel = { opcoes, ordem, vez: 0 };
  G.fase = 'carrossel';
}

// Um bot escolhe (a tela chama isso com pausas, para dar para ver cada escolha).
// Retorna { P, i } ou null quando é a sua vez ou acabou.
function passoBotCarrossel() {
  const c = G.carrossel;
  if (!c || c.vez >= c.ordem.length || c.ordem[c.vez].humano) { fecharCarrossel(); return null; }
  const P = c.ordem[c.vez];
  const livres = c.opcoes.map((o, i) => ({ o, i })).filter(e => !e.o.dono);
  const fav = livres.filter(e => LINHAS[e.o.lk].tipos.some(t => P.fav.includes(t)));
  const esc = (fav.length ? fav : livres)[aleat((fav.length ? fav : livres).length)];
  if (esc) pegarDoCarrossel(P, esc.i);
  c.vez++;
  return esc ? { P, i: esc.i } : { P, i: -1 };
}
function fecharCarrossel() {
  const c = G.carrossel;
  if (c && c.vez >= c.ordem.length && !c.devolvido) {
    c.devolvido = true;
    c.opcoes.forEach(o => { if (!o.dono) G.pool[o.lk]++; });
  }
}
const carrosselAcabou = () => !G.carrossel || G.carrossel.vez >= G.carrossel.ordem.length;
const minhaVezCarrossel = () => G.carrossel && G.carrossel.ordem[G.carrossel.vez] === G.eu;

function pegarDoCarrossel(P, i) {
  const o = G.carrossel.opcoes[i];
  if (!o || o.dono) return false;
  o.dono = P;
  const vaga = P.banco.indexOf(null);
  if (vaga >= 0) P.banco[vaga] = novaPeca(o.lk);
  else { P.ouro += LINHAS[o.lk].custo; G.pool[o.lk]++; }
  P.itens.push(o.item);
  fundir(P);
  return true;
}

// Bots escolhem até chegar a sua vez (ou ao fim), sem pausas (usado nos testes)
function avancarCarrossel() {
  while (passoBotCarrossel());
}

function escolherCarrossel(i) {
  const c = G.carrossel;
  if (!c || c.ordem[c.vez] !== G.eu) return false;
  if (!pegarDoCarrossel(G.eu, i)) return false;
  c.vez++;
  fecharCarrossel();
  return true;
}
