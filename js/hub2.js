'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: o menu novo e as novidades de progresso
//   · HUD do menu refeito: barra do treinador no topo (moldura, título,
//     Fichas, nível do passe e avisos com bolinhas), cartões de jogo,
//     quadro da Temporada e das Missões.
//   · Temporadas da Ranqueada (28 dias): moldura, título e Fichas pela
//     maior liga alcançada; no fim, os pontos caem pela metade.
//   · Passe de Treinador gratuito: 30 níveis com Fichas, parceiros
//     exclusivos, molduras e títulos, ganhos jogando.
//   · Desafio da semana: uma regra especial por semana, com prêmio.
//   · Pokédex de coleção: registra as famílias que você levou a 3★.
//   · Tutorial jogável na primeira partida, com o seu parceiro.
//   · Replay da última luta e histórico das partidas.
//   · Emotes e reações do parceiro durante a luta.
//  Carregado depois de tela.js: troca algumas funções por versões
//  que fazem o que faziam e mais um pouco.
// =====================================================================

const DIA_MS = 864e5;
const INICIO_TEMPORADAS = Date.UTC(2026, 10, 1);   // 1º de novembro de 2026
const DIAS_TEMPORADA = 28;

// ---------- molduras e títulos ----------
const MOLDURAS = {
  simples:     { nome: 'Simples', fundo: '#2a1d4a' },
  bronze:      { nome: 'Moldura de Bronze', fundo: 'conic-gradient(#8a4a20, #ffcf9a, #c87a3a, #8a4a20)' },
  prata:       { nome: 'Moldura de Prata', fundo: 'conic-gradient(#6a7a9a, #ffffff, #a8b8d8, #6a7a9a)' },
  ouro:        { nome: 'Moldura de Ouro', fundo: 'conic-gradient(#9a6a18, #fff4b0, #ffd84a, #9a6a18)' },
  mestra:      { nome: 'Moldura Bola Mestra', fundo: 'conic-gradient(#5a2aa8, #f0a0ff, #9a5af0, #e2384e, #5a2aa8)' },
  desafiante:  { nome: 'Moldura do Desafiante', fundo: 'conic-gradient(#e2384e, #ffcf3a, #e2384e, #ffcf3a, #e2384e)' },
  colecionador:{ nome: 'Moldura do Colecionador', fundo: 'conic-gradient(#27a356, #c6ff6a, #27a356, #9ae8ff, #27a356)' },
  pokedex:     { nome: 'Moldura da Pokédex', fundo: 'conic-gradient(#e2384e, #fff, #e2384e, #2a1d4a, #e2384e)' },
  passe1:      { nome: 'Moldura do Passe I', fundo: 'conic-gradient(#3d8bfd, #9ad0ff, #3d8bfd)' },
  passe2:      { nome: 'Moldura do Passe II', fundo: 'conic-gradient(#ff8a3a, #ffe070, #ff8a3a)' },
  passe3:      { nome: 'Moldura do Passe III', fundo: 'conic-gradient(#ffd84a, #ffffff, #9ae8ff, #f0a0ff, #ffd84a)' },
};
function avatarMoldura(p, tam = 48) {
  const m = MOLDURAS[p.moldura] || MOLDURAS.simples;
  return `<span class="av-moldura ${p.moldura && p.moldura !== 'simples' ? 'gira' : ''}" style="--tam:${tam}px;--mold:${m.fundo}"><img class="pix" src="${retratoURL(p.avatar)}" alt=""></span>`;
}

// ---------- perfil: campos novos ----------
function prepararNovidades(p) {
  if (!p) return p;
  p.molduras = p.molduras || ['simples'];
  p.titulos = p.titulos || ['Treinador Novato'];
  p.moldura = p.moldura || 'simples';
  p.titulo = p.titulo || 'Treinador Novato';
  p.passe = p.passe || { xp: 0, pegos: [] };
  p.dex3 = p.dex3 || [];
  p.historico = p.historico || [];
  p.desafio = p.desafio || { semana: -1, premiado: false, melhor: 9 };
  return p;
}
const ganharMoldura = (p, id) => { if (!p.molduras.includes(id)) { p.molduras.push(id); return true; } return false; };
const ganharTitulo = (p, t) => { if (!p.titulos.includes(t)) { p.titulos.push(t); return true; } return false; };

// ---------- temporadas ----------
function temporadaAtual() {
  const n = Math.max(1, Math.floor((Date.now() - INICIO_TEMPORADAS) / DIA_MS / DIAS_TEMPORADA) + 1);
  const fim = INICIO_TEMPORADAS + n * DIAS_TEMPORADA * DIA_MS;
  return { n, id: 'T' + n, fim, dias: Math.max(1, Math.ceil((fim - Date.now()) / DIA_MS)) };
}
const PREMIOS_TEMPORADA = [
  { pdl: 0, liga: 'liga-poke', nome: 'Poké Bola', moldura: 'bronze', fichas: 60 },
  { pdl: 100, liga: 'liga-grande', nome: 'Grande Bola', moldura: 'prata', fichas: 150 },
  { pdl: 200, liga: 'liga-ultra', nome: 'Ultra Bola', moldura: 'ouro', fichas: 300 },
  { pdl: 300, liga: 'liga-mestra', nome: 'Bola Mestra', moldura: 'mestra', fichas: 500 },
];
const premioDaTemporada = (pdlMax) => PREMIOS_TEMPORADA.slice().reverse().find(x => pdlMax >= x.pdl);

// Quando a temporada vira: prêmio pela maior liga e metade dos pontos
function checarTemporada(p) {
  const T = temporadaAtual();
  if (!p.temporada) { p.temporada = { id: T.id, n: T.n, pdlMax: p.pdl || 0, jogou: false }; return null; }
  if (p.temporada.id === T.id) return null;
  const velha = p.temporada;
  let premio = null;
  if (velha.jogou) {
    const pr = premioDaTemporada(velha.pdlMax);
    premio = { ...pr, n: velha.n, titulo: `Temporada ${velha.n}: ${pr.nome}` };
    ganharMoldura(p, pr.moldura);
    ganharTitulo(p, premio.titulo);
    p.fichas += pr.fichas;
  }
  p.pdl = Math.floor((p.pdl || 0) / 2);
  p.temporada = { id: T.id, n: T.n, pdlMax: p.pdl, jogou: false };
  salvarPerfis();
  return premio;
}

// ---------- Passe de Treinador ----------
const PASSE_NIVEIS = 30, PASSE_XP = 100;
const XP_POR_LUGAR = [0, 160, 130, 110, 90, 70, 60, 50, 40];
const PASSE_PARCEIROS = { 5: 'arcanine', 10: 'starmie', 15: 'alakazam', 20: 'lapras', 25: 'charizard', 30: 'mewtwo' };
const PASSE_MOLDURAS = { 8: 'passe1', 18: 'passe2', 28: 'passe3' };
const PASSE_TITULOS = { 12: 'Treinador Dedicado', 22: 'Ás do Passe', 30: 'Lenda do Passe' };
[['arcanine', 'Arcanine', 59, 5], ['starmie', 'Starmie', 121, 10], ['alakazam', 'Alakazam', 65, 15], ['lapras', 'Lapras', 131, 20],
 ['charizard', 'Charizard', 6, 25], ['mewtwo', 'Mewtwo', 150, 30]].forEach(([id, nome, poke, n]) => {
  if (!COSMETICOS.parceiro.find(c => c.id === id)) COSMETICOS.parceiro.push({ id, nome, poke, preco: 99999, passe: n });
});
const nivelPasse = (p) => Math.min(PASSE_NIVEIS, Math.floor(p.passe.xp / PASSE_XP));
function premioPasse(n) {
  const r = { fichas: 20 + n * 3 };
  if (PASSE_PARCEIROS[n]) r.parceiro = PASSE_PARCEIROS[n];
  if (PASSE_MOLDURAS[n]) r.moldura = PASSE_MOLDURAS[n];
  if (PASSE_TITULOS[n]) r.titulo = PASSE_TITULOS[n];
  return r;
}
const passeParaPegar = (p) => { const n = nivelPasse(p); let k = 0; for (let i = 1; i <= n; i++) if (!p.passe.pegos.includes(i)) k++; return k; };
function pegarPasse(p, n) {
  if (n > nivelPasse(p) || p.passe.pegos.includes(n)) return null;
  const r = premioPasse(n);
  p.passe.pegos.push(n);
  p.fichas += r.fichas;
  if (r.parceiro && !p.colecao.parceiro.includes(r.parceiro)) p.colecao.parceiro.push(r.parceiro);
  if (r.moldura) ganharMoldura(p, r.moldura);
  if (r.titulo) ganharTitulo(p, r.titulo);
  salvarPerfis();
  return r;
}

// ---------- Desafio da semana ----------
const DESAFIOS = [
  { id: 'mare', nome: 'Maré Alta', ico: 'agua', tipos: ['agua'], desc: 'Só Pokémon do tipo Água aparecem na loja (se acabarem, vêm outros).' },
  { id: 'bolso', nome: 'Bolso Cheio', ico: 'ouro', desc: 'Todos começam com 10 de ouro e os juros vão até +7 por rodada.' },
  { id: 'fogo', nome: 'Coração de Fogo', ico: 'fogo', tipos: ['fogo', 'dragao', 'voador'], desc: 'Só Pokémon dos tipos Fogo, Dragão e Voador aparecem na loja.' },
  { id: 'itens', nome: 'Chuva de Itens', ico: 'faixa+restos', desc: 'Todos começam com 3 componentes e o carrossel só tem itens completos.' },
  { id: 'turbo', nome: 'Nível Relâmpago', ico: 'xp', desc: 'O XP custa só 2 de ouro: suba de nível muito mais rápido.' },
  { id: 'mente', nome: 'Mente Afiada', ico: 'psiquico', tipos: ['psiquico', 'fantasma', 'veneno'], desc: 'Só Pokémon dos tipos Psíquico, Fantasma e Veneno aparecem na loja.' },
];
const semanaAtual = () => Math.floor((Date.now() - INICIO_TEMPORADAS) / (7 * DIA_MS));
const desafioDaSemana = () => DESAFIOS[((semanaAtual() % DESAFIOS.length) + DESAFIOS.length) % DESAFIOS.length];
const diasFimSemana = () => Math.max(1, Math.ceil((INICIO_TEMPORADAS + (semanaAtual() + 1) * 7 * DIA_MS - Date.now()) / DIA_MS));
function estadoDesafio(p) {
  if (p.desafio.semana !== semanaAtual()) p.desafio = { semana: semanaAtual(), premiado: false, melhor: 9 };
  return p.desafio;
}

// ---------- Pokédex de coleção ----------
const MARCOS_DEX = [
  { n: 3, fichas: 60, txt: '60 Fichas' },
  { n: 8, moldura: 'colecionador', fichas: 100, txt: 'Moldura do Colecionador' },
  { n: 15, titulo: 'Colecionador', fichas: 150, txt: 'Título "Colecionador"' },
  { n: 25, fichas: 300, txt: '300 Fichas' },
  { n: 0, moldura: 'pokedex', titulo: 'Mestre da Pokédex', fichas: 500, txt: 'Moldura e título de Mestre' },   // 0 = todas as famílias
];
const metaMarco = (m) => m.n || LINHA_KEYS.length;

// =====================================================================
//  Ganchos nas regras da partida
// =====================================================================
const _novoJogoBase = novoJogo;
novoJogo = function (modo = 'normal') {
  G.desafio = modo === 'desafio' ? desafioDaSemana() : null;
  G.tres = new Set();
  _novoJogoBase(modo);
  if (G.desafio && G.desafio.id === 'bolso') G.jogadores.forEach(P => { P.ouro = 10; });
  if (G.desafio && G.desafio.id === 'itens') G.jogadores.forEach(P => { for (let k = 0; k < 3; k++) P.itens.push(componenteAleatorio()); });
};

// Desafio de tipos: a loja só sorteia famílias com aqueles tipos
const _tirarDoPoolBase = tirarDoPool;
tirarDoPool = function (tier) {
  const D = G.desafio;
  if (D && D.tipos) {
    const tentar = [tier, tier - 1, tier + 1, tier - 2, tier + 2, 1, 2, 3, 4, 5].filter(t => t >= 1 && t <= 5);
    for (const t of tentar) {
      const cands = LINHA_KEYS.filter(k => LINHAS[k].custo === t && G.pool[k] > 0 && LINHAS[k].tipos.some(x => D.tipos.includes(x)));
      const total = cands.reduce((s, k) => s + G.pool[k], 0);
      if (!total) continue;
      let r = Math.random() * total;
      for (const k of cands) { r -= G.pool[k]; if (r < 0) { G.pool[k]--; return k; } }
    }
  }
  return _tirarDoPoolBase(tier);
};

// Registra as famílias que você levou a 3★ nesta partida
const _fundirBase = fundir;
fundir = function (P, extra) {
  const r = _fundirBase(P, extra);
  if (P && P.humano && G.tres) todasPecas(P).forEach(e => { if (e.p.star >= 3) G.tres.add(e.p.lk); });
  return r;
};

// Fim da partida: passe, coleção, desafio, temporada e histórico
const _registrarPartidaBase = registrarPartida;
registrarPartida = function (lugar, modo) {
  const r = _registrarPartidaBase(lugar, modo);
  const p = perfilAtual();
  if (!r || !p) return r;
  prepararNovidades(p);
  // passe
  const nivelAntes = nivelPasse(p);
  r.passeXP = Math.round(XP_POR_LUGAR[lugar] * (modo === 'ranqueada' ? 1.5 : 1) + (G.evolucoesPartida || 0) * 5);
  p.passe.xp = Math.min(PASSE_NIVEIS * PASSE_XP, p.passe.xp + r.passeXP);
  r.passeNivel = nivelPasse(p); r.passeSubiu = r.passeNivel - nivelAntes;
  // Pokédex de coleção
  r.dexNovos = [...(G.tres || [])].filter(lk => !p.dex3.includes(lk));
  r.dexNovos.forEach(lk => { p.dex3.push(lk); p.fichas += 15; });
  r.marcos = [];
  MARCOS_DEX.forEach(m => {
    const meta = metaMarco(m), chave = 'dex' + meta;
    p.dexMarcos = p.dexMarcos || [];
    if (p.dex3.length >= meta && !p.dexMarcos.includes(chave)) {
      p.dexMarcos.push(chave);
      if (m.fichas) p.fichas += m.fichas;
      if (m.moldura) ganharMoldura(p, m.moldura);
      if (m.titulo) ganharTitulo(p, m.titulo);
      r.marcos.push(m.txt);
    }
  });
  // desafio da semana
  if (modo === 'desafio') {
    const d = estadoDesafio(p);
    d.melhor = Math.min(d.melhor, lugar);
    if (lugar <= 4 && !d.premiado) {
      d.premiado = true;
      p.fichas += 150;
      ganharMoldura(p, 'desafiante');
      ganharTitulo(p, 'Desafiante');
      r.desafio = 'Prêmio do desafio: 150 Fichas, Moldura do Desafiante e o título "Desafiante"!';
    }
    if (lugar === 1 && ganharTitulo(p, `Campeão: ${G.desafio ? G.desafio.nome : 'Desafio'}`)) r.desafio = (r.desafio || '') + ` Título "Campeão: ${G.desafio.nome}"!`;
  }
  // temporada
  if (modo === 'ranqueada') {
    checarTemporada(p);
    p.temporada.jogou = true;
    p.temporada.pdlMax = Math.max(p.temporada.pdlMax, p.pdl || 0);
  }
  // histórico (as 25 últimas)
  p.historico.unshift({
    quando: Date.now(), modo, lugar, nivel: G.eu.nivel, desafio: G.desafio ? G.desafio.nome : null,
    time: G.eu.campo.map(x => ({ lk: x.lk, star: x.star, shiny: !!x.shiny, itens: x.itens.slice() })),
    aumentos: (G.eu.aumentos || []).slice(), insignias: (G.eu.insignias || []).slice(),
  });
  p.historico.length = Math.min(p.historico.length, 25);
  salvarPerfis();
  G.ultimoRegistro = r;
  return r;
};

const _mostrarFimBase = mostrarFim;
mostrarFim = function () {
  G.ultimoRegistro = null;
  _mostrarFimBase();
  const r = G.ultimoRegistro, caixa = document.querySelector('#modal .linha-btn');
  if (!r || !caixa) return;
  const linhas = [];
  if (r.passeXP) linhas.push(`${ico('estrela', 'ico-g')} Passe de Treinador: +${r.passeXP} XP${r.passeSubiu > 0 ? ` · <b>subiu para o nível ${r.passeNivel}!</b>` : ''}`);
  if (r.dexNovos && r.dexNovos.length) linhas.push(`${ico('liga-poke', 'ico-g')} Pokédex: ${r.dexNovos.map(lk => `<b>${LINHAS[lk].formas[2][1]}</b>`).join(', ')} registrado${r.dexNovos.length > 1 ? 's' : ''} (+${15 * r.dexNovos.length} Fichas)`);
  (r.marcos || []).forEach(t => linhas.push(`${ico('ficha', 'ico-g')} Marco da Pokédex: <b>${t}</b>`));
  if (r.desafio) linhas.push(`${ico('insignia', 'ico-g')} ${r.desafio}`);
  caixa.insertAdjacentHTML('beforebegin', `<div class="fim-extras">${linhas.map(l => `<p>${l}</p>`).join('')}</div>`);
};

// =====================================================================
//  MENU (HUD refeito)
// =====================================================================
function abrirMenu() {
  const p = prepararNovidades(perfilAtual());
  if (!p) return abrirLogin();
  clearInterval(UI.timer);
  UI.timer = null;
  musica('menu');
  const premioTemp = checarTemporada(p);
  const T = temporadaAtual();
  const liberada = p.partidas >= PARTIDAS_PARA_RANQUEADA;
  const liga = ligaDe(p.pdl || 0);
  const parc = itemCosmetico('parceiro', p.equipado.parceiro);
  const m = missoesDoDia(p);
  const missoesProntas = MISSOES.filter(ms => (m.prog[ms.id] || 0) >= ms.meta && !m.pegas.includes(ms.id)).length;
  const passeN = nivelPasse(p), passePegar = passeParaPegar(p);
  const passeFrac = passeN >= PASSE_NIVEIS ? 100 : (p.passe.xp % PASSE_XP) / PASSE_XP * 100;
  const D = desafioDaSemana(), dEst = estadoDesafio(p);
  const conq = CONQUISTAS.filter(c => c.ok(p)).length;
  const bolha = (n) => (n > 0 ? `<b class="bolha">${n}</b>` : '');
  const missoesHtml = MISSOES.map(ms => {
    const v = Math.min(ms.meta, m.prog[ms.id] || 0), feita = v >= ms.meta, pega = m.pegas.includes(ms.id);
    return `<div class="mn3-missao ${feita ? 'feita' : ''} ${pega ? 'pega' : ''}">
      <span class="mn3-check">${pega ? '✓' : ''}</span>
      <div class="mn3-mt"><b>${ms.nome}</b><div class="mn3-barra"><i style="width:${v / ms.meta * 100}%"></i></div></div>
      ${feita && !pega ? `<button class="btn b-peq mn3-resgatar" data-id="${ms.id}">${ico('ficha')} ${ms.premio}</button>` : `<span class="mn3-prog">${v}/${ms.meta}</span>`}
    </div>`;
  }).join('');
  // ranking da temporada (perfis deste navegador)
  const ranking = PERFIS.lista.slice().map(prepararCosmeticos).map(prepararNovidades).sort((a, b) => (b.pdl || 0) - (a.pdl || 0) || b.vitorias - a.vitorias).slice(0, 4);
  const rankHtml = ranking.map((f, i) => `<div class="mn4-rank ${f.id === p.id ? 'eu' : ''}"><span class="mn3-pos p${i + 1}">${i + 1}</span>${avatarMoldura(f, 32)}
    <div><b>${f.nome}</b><i>${f.titulo}</i></div><span class="mn4-pts">${ico(ligaDe(f.pdl || 0).ico)} ${f.pdl || 0}</span></div>`).join('');
  const proxLiga = PREMIOS_TEMPORADA.find(x => x.pdl > (p.pdl || 0));
  const fracLiga = proxLiga ? Math.min(100, ((p.pdl || 0) - (proxLiga.pdl - 100)) / 100 * 100) : 100;
  const premiosHtml = PREMIOS_TEMPORADA.map(x => {
    const ok = (p.temporada.pdlMax || 0) >= x.pdl && p.temporada.jogou;
    return `<div class="mn4-premio ${ok ? 'ok' : ''}" title="${MOLDURAS[x.moldura].nome} + ${x.fichas} Fichas"><span class="av-moldura mini" style="--tam:30px;--mold:${MOLDURAS[x.moldura].fundo}">${ico(x.liga)}</span><i>${x.nome}</i></div>`;
  }).join('');
  const t = mostrarTela(`
    <div class="ab-cena">${camadasHub(horaReal(), atoresMesa(p))}</div>
    <div class="mn3-veu"></div>

    <div class="mn3-esq mn4-esq">
      <div class="mn3-logo">
        <img class="pix" src="${EMBLEMA}" alt="">
        <div><div class="logo-txt grande"><span class="l1">POKÉ</span><span class="l2">AUTO CHESS</span></div>
        <div class="fita fita-logo">Batalha automática</div></div>
      </div>

      <div class="mn4-grade">
        <button class="mn3-tile t-jogar mn4-jogar" id="mBots">
          <div class="mn3-medalha"><img class="pix" src="${retratoURL(parc.poke)}" alt=""></div>
          <div class="mn3-txt"><div class="mn3-t">Jogar</div><div class="mn3-d">Contra 7 treinadores de Kanto</div></div>
          <div class="mn3-pokebola"></div>
        </button>
        <button class="mn3-tile t-rank ${liberada ? '' : 'bloq'}" id="mRank">
          <div class="mn3-grande-ico">${ico(liga.ico)}</div>
          <div class="mn3-txt"><div class="mn3-rot">Temporada ${T.n}</div><div class="mn3-t">Ranqueada</div>
          <div class="mn3-d">${liberada ? `${liga.nome} · ${p.pdl || 0} pts` : `Libera com ${PARTIDAS_PARA_RANQUEADA} partidas (${p.partidas}/${PARTIDAS_PARA_RANQUEADA})`}</div></div>
          ${liberada ? '' : `<div class="mn3-cad">${ico('cadeado')}</div>`}
        </button>
        <button class="mn3-tile t-desafio" id="mDesafio">
          <div class="mn3-grande-ico">${ico('m-desafio')}</div>
          <div class="mn3-txt"><div class="mn3-rot">Desafio da semana · ${diasFimSemana()}d</div><div class="mn3-t">${D.nome}</div>
          <div class="mn3-d">${dEst.premiado ? '✓ Prêmio garantido' : 'Top 4 ganha moldura e 150 Fichas'}</div></div>
          ${dEst.premiado ? '' : bolha('!')}
        </button>
        <button class="mn3-tile t-passe" id="mPasse">
          <div class="mn4-passe-nv"><small>nível</small><b>${passeN}</b></div>
          <div class="mn3-txt mn4-passe-txt"><div class="mn3-t">Passe de Treinador</div>
          <div class="mn4-passe-barra"><i style="width:${passeFrac}%"></i><span>${passeN >= PASSE_NIVEIS ? 'Completo!' : `${p.passe.xp % PASSE_XP}/${PASSE_XP} XP`}</span></div>
          <div class="mn3-d">${passePegar ? `${passePegar} recompensa${passePegar > 1 ? 's' : ''} para resgatar!` : `Próximo: ${premioPasse(Math.min(PASSE_NIVEIS, passeN + 1)).parceiro ? 'parceiro exclusivo' : 'Fichas e surpresas'}`}</div></div>
          ${bolha(passePegar)}
        </button>
        <div class="mn4-quadrados">
          <button class="mn3-sq" id="mLoja"><span>${ico('m-loja')}</span><b>Loja</b><i>${p.fichas} Fichas</i></button>
          <button class="mn3-sq" id="mDex"><span>${ico('m-pokedex')}</span><b>Pokédex</b><i>${p.dex3.length}/${LINHA_KEYS.length} 3★</i></button>
          <button class="mn3-sq" id="mMissoes"><span>${ico('m-missoes')}</span><b>Missões</b><i>${MISSOES.filter(ms => m.pegas.includes(ms.id)).length}/${MISSOES.length} hoje</i>${bolha(missoesProntas)}</button>
          <button class="mn3-sq" id="mConq"><span>${ico('m-conquistas')}</span><b>Conquistas</b><i>${conq}/${CONQUISTAS.length}</i>${bolha(typeof conqParaPegar === 'function' ? conqParaPegar(p) : 0)}</button>
          <button class="mn3-sq" id="mHist"><span>${ico('m-historico')}</span><b>Histórico</b><i>${p.historico.length} partidas</i></button>
          <button class="mn3-sq" id="mFama"><span>${ico('m-fama')}</span><b>Hall da Fama</b><i>${PERFIS.lista.length} treinadores</i></button>
        </div>
      </div>

      <div class="mn3-redondos">
        <button class="mn3-red" id="mSom"><span>${ico('m-opcoes')}</span>Opções</button>
        <button class="mn3-red" id="mComo"><span>${ico('m-como')}</span>Como jogar</button>
        <button class="mn3-red" id="mTutorial"><span>${ico('m-tutorial')}</span>Tutorial</button>
        <button class="mn3-red" id="mAbertura"><span>${ico('m-abertura')}</span>Abertura</button>
        <button class="mn3-red" id="mOnline"><span>${ico('m-online')}</span>Online</button>
        <button class="mn3-red" id="mCreditos"><span>${ico('m-creditos')}</span>Créditos</button>
      </div>
    </div>

    <div class="mn4-topo">
      <button class="mn4-perfil" id="mPerfil" title="Moldura e título">
        ${avatarMoldura(p, 50)}
        <div><b>${p.nome}</b><i>${p.titulo}</i></div>
      </button>
      <span class="mn4-chip" title="Fichas Poké">${ico('m-fichas')} <b>${p.fichas}</b></span>
      <span class="mn4-chip" title="${liga.nome}">${ico(liga.ico)} <b>${p.pdl || 0}</b></span>
      <span class="mn4-chip" title="Vitórias">${ico('m-vitorias')} <b>${p.vitorias}</b></span>
      <button class="mn4-aviso" id="mAvPasse" title="Passe de Treinador">${ico('m-passe')}${bolha(passePegar)}</button>
      <button class="mn4-aviso" id="mAvMissoes" title="Conquistas">${ico('m-conquistas')}${bolha(typeof conqParaPegar === 'function' ? conqParaPegar(p) : 0)}</button><button class="mn4-aviso" id="mAvMissoes2" title="Missões do dia">${ico('m-missoes')}${bolha(missoesProntas)}</button>
      <button class="mn4-aviso" id="mTroca" title="Trocar treinador">${ico('m-troca')}</button>
    </div>

    <div class="mn3-dir mn4-dir">
      <div class="mn4-temporada">
        <div class="mn4-temp-topo">${ico('m-temporada')}<div><b>Temporada ${T.n}</b><i>Termina em ${T.dias} dia${T.dias > 1 ? 's' : ''}</i></div></div>
        <div class="mn4-temp-liga">
          ${ico(liga.ico)}<div><b>${liberada ? liga.nome : 'Treinamento'}</b>
          <div class="mn4-temp-barra"><i style="width:${liberada ? fracLiga : Math.min(100, p.partidas / PARTIDAS_PARA_RANQUEADA * 100)}%"></i></div>
          <i>${liberada ? (proxLiga ? `${proxLiga.pdl - (p.pdl || 0)} pts para a ${proxLiga.nome}` : 'Liga máxima!') : `${p.partidas}/${PARTIDAS_PARA_RANQUEADA} partidas para a Ranqueada`}</i></div>
        </div>
        <div class="mn4-premios">${premiosHtml}</div>
        <div class="mn4-temp-rot">Prêmio do fim da temporada pela maior liga alcançada</div>
        <div class="mn4-ranking">${rankHtml}</div>
      </div>
      <div class="mn3-madeira menor">
        <div class="mn3-papel">
          <div class="mn3-pt">${ico('m-missoes')} Missões do dia</div>
          ${missoesHtml}
          <div class="mn3-rodape">Novas missões amanhã</div>
        </div>
      </div>
    </div>

    <div class="mn3-legal">Criado por <b>Victor Lobo</b> · Fan-game não oficial e sem fins lucrativos. Pokémon © Nintendo, Creatures, GAME FREAK. Sprites: PMD SpriteCollab e PokéSprite.</div>`, 'tela-menu tela-menu3 tela-menu4');
  ativarSprites(t);
  const jogar = (modo) => {
    tocar('enviar');
    clearInterval(MENU.vida);
    esconderTelas();
    comecarPartida(modo);
    G.eu.nome = p.nome;
    G.eu.avatar = p.avatar;
    renderTudo();
  };
  const sair = () => clearInterval(MENU.vida);
  const ligar = (id, fn) => { const b = t.querySelector('#' + id); if (b) b.onclick = fn; };
  ligar('mBots', () => jogar('normal'));
  ligar('mRank', () => {
    if (!liberada) { tocar('erro'); avisoMenu(`Jogue mais ${PARTIDAS_PARA_RANQUEADA - p.partidas} partidas completas para liberar a Ranqueada.`); return; }
    jogar('ranqueada');
  });
  ligar('mDesafio', () => { tocar('abrir'); abrirDesafio(jogar); });
  ligar('mPasse', () => { tocar('abrir'); sair(); abrirPasse(); });
  ligar('mAvPasse', () => { tocar('abrir'); sair(); abrirPasse(); });
  ligar('mLoja', () => { tocar('abrir'); sair(); abrirLoja(); });
  ligar('mDex', () => { tocar('abrir'); sair(); abrirPokedex(); });
  ligar('mConq', () => { tocar('abrir'); sair(); abrirConquistas(); });
  ligar('mFama', () => { tocar('abrir'); sair(); abrirHallDaFama(); });
  ligar('mHist', () => { tocar('abrir'); sair(); abrirHistorico(); });
  ligar('mPerfil', () => { tocar('abrir'); abrirVisual(p); });
  const destacarMissoes = () => { tocar('clique'); const b = t.querySelector('.mn4-dir .mn3-papel'); b?.classList.add('destaque'); setTimeout(() => b?.classList.remove('destaque'), 1200); };
  ligar('mMissoes', destacarMissoes);
  ligar('mAvMissoes', () => { tocar('abrir'); sair(); abrirConquistas(); });
  ligar('mAvMissoes2', destacarMissoes);
  ligar('mOnline', () => { tocar('erro'); avisoMenu('Partidas online precisam de um servidor. Ainda não está disponível.'); });
  ligar('mComo', () => { tocar('clique'); mostrarComoJogar(); });
  ligar('mTutorial', () => { tocar('clique'); p.tutorial = false; salvarPerfis(); TUTO.forcar = true; jogar('normal'); });
  ligar('mSom', () => { tocar('clique'); abrirOpcoesSom(); });
  ligar('mCreditos', () => { tocar('clique'); abrirCreditos(); });
  ligar('mTroca', () => { tocar('clique'); sair(); abrirLogin(false); });
  ligar('mAbertura', () => { tocar('clique'); sair(); cinematica(); });
  t.querySelectorAll('.mn3-resgatar').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    const ms = MISSOES.find(x => x.id === b.dataset.id);
    if (!ms || m.pegas.includes(ms.id)) return;
    m.pegas.push(ms.id);
    p.fichas += ms.premio;
    salvarPerfis();
    tocar('captura');
    efeitoVitoria(b.closest('.mn3-missao'), 'estrelas', true);
    setTimeout(abrirMenu, 700);
  });
  clearInterval(MENU.vida);
  MENU.vida = setInterval(() => {
    if (!t.isConnected || !t.classList.contains('tela-menu')) { clearInterval(MENU.vida); return; }
    const a = t.querySelectorAll('.cl-ator');
    if (a.length) pularAtor(a[Math.floor(Math.random() * a.length)]);
  }, 1900);
  if (premioTemp) setTimeout(() => mostrarPremioTemporada(premioTemp), 500);
}

function mostrarPremioTemporada(pr) {
  tocar('fanfarra');
  abrirModal(`
    <h2 class="fita fita-grande f-verde">Temporada ${pr.n} encerrada!</h2>
    <p>Sua maior liga foi a <b>${pr.nome}</b>. Seus prêmios:</p>
    <div class="premio-temp"><span class="av-moldura gira" style="--tam:80px;--mold:${MOLDURAS[pr.moldura].fundo}">${ico(pr.liga, 'ico-g')}</span>
      <div><p><b>${MOLDURAS[pr.moldura].nome}</b></p><p>Título “${pr.titulo}”</p><p>${ico('ficha')} ${pr.fichas} Fichas</p></div></div>
    <p class="fraco">Seus pontos de liga caíram pela metade para a nova temporada.</p>
    <button class="btn b-grande" id="bOkTemp">Que demais!</button>`);
  $('bOkTemp').onclick = () => { fecharModal(); abrirMenu(); };
}

// Moldura e título equipados
function abrirVisual(p) {
  const mold = p.molduras.map(id => `<button class="vis-op ${p.moldura === id ? 'on' : ''}" data-mold="${id}" title="${MOLDURAS[id].nome}">
    ${htmlMoldura(id, 54, `<img class="pix" src="${retratoURL(p.avatar)}" alt="">`)}<i>${MOLDURAS[id].nome}</i></button>`).join('');
  const tit = p.titulos.map(x => `<button class="vis-tit ${p.titulo === x ? 'on' : ''}" data-tit="${x}">${x}</button>`).join('');
  abrirModal(`
    <h2 class="fita fita-grande">Seu visual</h2>
    <div class="rot">Moldura</div><div class="vis-grade">${mold}</div>
    <div class="rot">Título</div><div class="vis-titulos">${tit}</div>
    <p class="fraco">Ganhe molduras e títulos na Temporada, no Passe, no Desafio da semana e na Pokédex.</p>
    <button class="btn b-grande" id="bOkVis">Pronto</button>`, 'modal-largo');
  document.querySelectorAll('.vis-op').forEach(b => b.onclick = () => { p.moldura = b.dataset.mold; salvarPerfis(); tocar('selecionar'); abrirVisual(p); });
  document.querySelectorAll('.vis-tit').forEach(b => b.onclick = () => { p.titulo = b.dataset.tit; salvarPerfis(); tocar('selecionar'); abrirVisual(p); });
  $('bOkVis').onclick = () => { fecharModal(); abrirMenu(); };
}

// ---------- telas: Passe, Desafio, Pokédex, Histórico ----------
function abrirPasse() {
  const p = prepararNovidades(perfilAtual());
  const n = nivelPasse(p);
  const cel = Array.from({ length: PASSE_NIVEIS }, (_, i) => {
    const nv = i + 1, r = premioPasse(nv), pego = p.passe.pegos.includes(nv), pode = nv <= n && !pego;
    const parc = r.parceiro && COSMETICOS.parceiro.find(c => c.id === r.parceiro);
    const destaque = parc ? `<img class="pix" src="${retratoURL(parc.poke)}" alt=""><b>${parc.nome}</b>`
      : r.moldura ? `<span class="av-moldura" style="--tam:40px;--mold:${MOLDURAS[r.moldura].fundo}">${ico('estrela')}</span><b>Moldura</b>`
        : r.titulo ? `${ico('coroa') || ico('estrela', 'ico-g')}<b>Título</b>` : `${ico('ficha', 'ico-g')}<b>${r.fichas}</b>`;
    return `<div class="ps-nivel ${nv <= n ? 'alcancado' : ''} ${pego ? 'pego' : ''} ${parc || r.moldura || r.titulo ? 'especial' : ''}" style="--i:${i}">
      <div class="ps-n">${nv}</div><div class="ps-premio">${destaque}</div>
      <div class="ps-extra">${parc || r.moldura || r.titulo ? `+${r.fichas} Fichas` : 'Fichas'}${r.titulo ? `<br>“${r.titulo}”` : ''}</div>
      ${pode ? `<button class="btn b-peq b-verde ps-pegar" data-n="${nv}">Resgatar</button>` : pego ? '<span class="ps-ok">✓</span>' : `<span class="ps-trava">${ico('cadeado')}</span>`}
    </div>`;
  }).join('');
  const t = telaSecundaria('Passe de Treinador', `
    <div class="ps-topo"><div class="ps-grande"><small>nível</small><b>${n}</b></div>
      <div class="ps-info"><div class="mn4-passe-barra grande"><i style="width:${n >= PASSE_NIVEIS ? 100 : (p.passe.xp % PASSE_XP) / PASSE_XP * 100}%"></i><span>${n >= PASSE_NIVEIS ? 'Passe completo!' : `${p.passe.xp % PASSE_XP}/${PASSE_XP} XP para o nível ${n + 1}`}</span></div>
      <p>Ganhe XP jogando: quanto melhor a colocação, mais XP (a ranqueada vale 50% a mais, e cada evolução dá +5).</p>
      ${passeParaPegar(p) > 1 ? '<button class="btn b-verde" id="psTudo">Resgatar tudo</button>' : ''}</div></div>
    <div class="ps-trilha">${cel}</div>`, 'sec-passe');
  const pegar = (nv) => {
    const r = pegarPasse(p, nv);
    if (!r) return;
    tocar('captura');
    if (r.parceiro) avisoMenu(`Novo parceiro: ${COSMETICOS.parceiro.find(c => c.id === r.parceiro).nome}! Equipe na Loja.`);
  };
  t.querySelectorAll('.ps-pegar').forEach(b => b.onclick = () => { pegar(+b.dataset.n); abrirPasse(); });
  const tudo = t.querySelector('#psTudo');
  if (tudo) tudo.onclick = () => { for (let i = 1; i <= nivelPasse(p); i++) pegar(i); abrirPasse(); };
  const prox = t.querySelector('.ps-nivel.alcancado:not(.pego)') || t.querySelectorAll('.ps-nivel.alcancado')[Math.max(0, n - 2)];
  if (prox) setTimeout(() => prox.scrollIntoView({ block: 'nearest', inline: 'center' }), 50);
}

function abrirDesafio(jogar) {
  const p = prepararNovidades(perfilAtual());
  const D = desafioDaSemana(), d = estadoDesafio(p);
  abrirModal(`
    <h2 class="fita fita-grande">Desafio da semana</h2>
    <div class="des-cab">${ico(D.ico, 'ico-g')}<div><b>${D.nome}</b><i>termina em ${diasFimSemana()} dia${diasFimSemana() > 1 ? 's' : ''}</i></div></div>
    <p class="des-regra">${D.desc}</p>
    <div class="des-premio"><span class="av-moldura gira" style="--tam:56px;--mold:${MOLDURAS.desafiante.fundo}"><img class="pix" src="${retratoURL(p.avatar)}" alt=""></span>
      <div><b>Prêmio (Top 4, uma vez por semana)</b><p>150 Fichas · Moldura do Desafiante · título “Desafiante”</p><p>1º lugar: título “Campeão: ${D.nome}”</p></div></div>
    <p class="fraco">${d.premiado ? '✓ Você já garantiu o prêmio desta semana.' : d.melhor < 9 ? `Sua melhor colocação: ${d.melhor}º.` : 'Você ainda não jogou este desafio.'}</p>
    <div class="linha-btn centro"><button class="btn b-grande" id="bDesJogar">Aceitar desafio!</button><button class="btn b-peq papel" id="bDesVoltar">Voltar</button></div>`);
  $('bDesJogar').onclick = () => { fecharModal(); jogar('desafio'); };
  $('bDesVoltar').onclick = () => fecharModal();
}

function abrirPokedex() {
  const p = prepararNovidades(perfilAtual());
  const cartas = LINHA_KEYS.map((k, i) => {
    const L = LINHAS[k], tem = p.dex3.includes(k);
    const formas = L.formas.filter((f, j) => j === 0 || f[0] !== L.formas[j - 1][0]);
    return `<div class="dex-carta c${L.custo} t-${L.tipos[0]} ${tem ? 'registrado' : 'falta'}" style="--i:${i}">
      <div class="moeda-custo c${L.custo}">${L.custo}</div>
      ${tem ? '<div class="dex-selo">★★★</div>' : ''}
      <div class="dex-formas">${formas.map(f => `<div class="dex-f"><img class="pix" src="${retratoURL(f[0])}" alt=""><span>${f[1]}</span></div>`).join('<i>›</i>')}</div>
      <div class="dex-tipos">${chipsTipos(L.tipos)}</div>
      <div class="dex-hab"><b>${L.hab.nome}</b> ${textoHab(L, 1)}</div>
      ${gruposDe(k).length ? `<div class="dex-grupos">${gruposDe(k).map(g => `<span title="${GRUPOS[g].nome}">${ico('g-' + g)}</span>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
  const total = LINHA_KEYS.length, feitos = p.dex3.length;
  const marcos = MARCOS_DEX.map(m => { const meta = metaMarco(m), ok = feitos >= meta; return `<div class="dex-marco ${ok ? 'ok' : ''}"><b>${meta}</b><span>${m.txt}</span>${ok ? '✓' : ''}</div>`; }).join('');
  telaSecundaria('Pokédex', `
    <div class="dex-topo"><div><b>${feitos}/${total}</b> famílias registradas</div>
      <div class="mn4-passe-barra grande"><i style="width:${feitos / total * 100}%"></i><span>${Math.round(feitos / total * 100)}%</span></div>
      <p class="lj-catdesc">Leve um Pokémon até 3★ numa partida para registrar a família (+15 Fichas cada). Os marcos dão prêmios extras.</p>
      <div class="dex-marcos">${marcos}</div></div>
    <div class="dex-grade">${cartas}</div>`);
}

function abrirHistorico() {
  const p = prepararNovidades(perfilAtual());
  const nomeModo = { normal: 'Contra bots', ranqueada: 'Ranqueada', desafio: 'Desafio', turbo: 'Turbo', liga: 'Liga dos Ginásios', dupla: 'Dupla' };
  const linhas = p.historico.map((h, i) => {
    const d = new Date(h.quando);
    const time = h.time.map(x => `<span class="hi-poke ${x.shiny ? 'shiny' : ''}"><img class="pix" src="${retratoURL(LINHAS[x.lk].formas[x.star - 1][0])}" alt=""><i class="st st${x.star}">${estrelas(x.star)}</i></span>`).join('');
    return `<div class="hi-linha l${h.lugar <= 4 ? 'top' : ''}" style="--i:${i}">
      <div class="hi-lugar p${Math.min(4, h.lugar)}">${h.lugar}º</div>
      <div class="hi-info"><b>${nomeModo[h.modo] || h.modo}${h.desafio ? ` · ${h.desafio}` : ''}</b><i>${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · nível ${h.nivel}</i>
        <div class="hi-extra">${(h.insignias || []).map(id => ico('ins-' + id)).join('')}${(h.aumentos || []).map(id => { const a = aumentoPorId(id); return a ? `<span title="${a.nome}">${ico(a.ico)}</span>` : ''; }).join('')}</div></div>
      <div class="hi-time">${time || '<span class="fraco">sem time</span>'}</div>
    </div>`;
  }).join('');
  telaSecundaria('Histórico', `<p class="lj-catdesc">Suas últimas 25 partidas, com o time final, as insígnias e as Bênçãos.</p><div class="hi-lista">${linhas || '<p>Nenhuma partida ainda. Bora jogar!</p>'}</div>`);
}

// =====================================================================
//  TUTORIAL jogável (primeira partida)
// =====================================================================
const TUTO = { ativo: false, i: 0, timer: 0, forcar: false };
const PASSOS_TUTO = [
  { alvo: '#loja', txt: 'Oi! Eu sou o seu parceiro e vou te ajudar. Clique numa carta da loja para comprar um Pokémon com o seu ouro.', feito: () => todasPecas(G.eu).length > 1 },
  { alvo: '#banco', txt: 'Ele foi para o banco! Arraste um Pokémon do banco para a metade de baixo da arena para ele lutar.', feito: () => G.eu.campo.length >= 1 },
  { alvo: '#bLutar', txt: 'Tudo pronto! Clique em “Enfrentar” para começar. A luta é automática: os Pokémon atacam sozinhos.', feito: () => G.fase !== 'prep' },
  { alvo: '#loja', txt: 'Mandou bem! Dica de ouro: 3 Pokémon iguais se juntam e evoluem (★★). As cartas com “Evolui!” completam o trio.', ok: true, quando: () => G.fase === 'prep' },
  { alvo: '#painelSin', txt: 'Pokémon do mesmo tipo ativam sinergias, como Fogo dando mais dano. Passe o mouse aqui para ver os bônus.', ok: true },
  { alvo: '#painelInfo', txt: 'Cada partida tem o seu elenco: só algumas famílias de Kanto aparecem na loja. Aqui em “Elenco desta partida” você vê quais tipos vieram e quantas famílias de cada. Os tipos em destaque têm famílias de sobra para montar a sinergia completa!', ok: true },
  { alvo: '#ouroBox', txt: 'Cada 10 de ouro guardado rende +1 por rodada (juros). Compre XP para colocar mais Pokémon no campo. Boa sorte, treinador!', ok: true },
];
function iniciarTutorial() {
  TUTO.ativo = true; TUTO.i = 0;
  clearInterval(TUTO.timer);
  TUTO.timer = setInterval(atualizarTutorial, 400);
  atualizarTutorial();
}
function encerrarTutorial() {
  TUTO.ativo = false;
  clearInterval(TUTO.timer);
  document.querySelector('.tuto')?.remove();
  document.querySelectorAll('.tuto-alvo').forEach(e => e.classList.remove('tuto-alvo'));
  const p = perfilAtual();
  if (p) { p.tutorial = true; salvarPerfis(); }
}
function atualizarTutorial() {
  if (!TUTO.ativo || !G.eu) return;
  if (G.fase === 'fim') return encerrarTutorial();
  let P = PASSOS_TUTO[TUTO.i];
  if (!P) return encerrarTutorial();
  if (P.feito && P.feito()) { TUTO.i++; P = PASSOS_TUTO[TUTO.i]; if (!P) return encerrarTutorial(); }
  const visivel = !P.quando || P.quando();
  const modalAberto = !$('modal').classList.contains('hidden');
  let el = document.querySelector('.tuto');
  if (!visivel || modalAberto) { el?.remove(); document.querySelectorAll('.tuto-alvo').forEach(e => e.classList.remove('tuto-alvo')); return; }
  const alvo = document.querySelector(P.alvo);
  if (!alvo) return;
  if (!el || el.dataset.i !== String(TUTO.i)) {
    el?.remove();
    document.querySelectorAll('.tuto-alvo').forEach(e => e.classList.remove('tuto-alvo'));
    alvo.classList.add('tuto-alvo');
    const parc = itemCosmetico('parceiro', cosmeticoEquipado('parceiro')).poke;
    el = document.createElement('div');
    el.className = 'tuto';
    el.dataset.i = TUTO.i;
    el.innerHTML = `<img class="pix" src="${retratoURL(parc)}" alt=""><div><div class="tuto-passo">Tutorial ${TUTO.i + 1}/${PASSOS_TUTO.length}</div><p>${P.txt}</p>
      <div class="tuto-btns">${P.ok ? '<button class="btn b-peq b-verde" id="tutoOk">Entendi!</button>' : ''}<button class="btn b-peq papel" id="tutoPular">Pular tutorial</button></div></div>`;
    $('game').appendChild(el);
    el.querySelector('#tutoPular').onclick = () => { tocar('clique'); encerrarTutorial(); };
    const ok = el.querySelector('#tutoOk');
    if (ok) ok.onclick = () => { tocar('clique'); TUTO.i++; atualizarTutorial(); };
    tocar('selecionar');
    reagirParceiro('nota');
  }
  // fica perto do alvo (acima, ou abaixo se não couber)
  const r = alvo.getBoundingClientRect(), g = $('game').getBoundingClientRect(), s = UI.escala || 1;
  const x = (r.left - g.left) / s, y = (r.top - g.top) / s, w = r.width / s, h = r.height / s;
  const bw = 440, bh = el.offsetHeight || 140;
  const esq = Math.max(10, Math.min(UI.largura - bw - 10, x + w / 2 - bw / 2));
  const cima = y - bh - 18 > 10;
  el.style.left = esq + 'px';
  el.style.top = (cima ? y - bh - 18 : y + h + 18) + 'px';
  el.classList.toggle('embaixo', !cima);
  el.style.setProperty('--seta', Math.max(20, Math.min(bw - 20, x + w / 2 - esq)) + 'px');
}
const _comecarPartidaBase = comecarPartida;
comecarPartida = function (modo) {
  _comecarPartidaBase(modo);
  encerrarTutorialSilencioso();
  const p = perfilAtual();
  if (p && (TUTO.forcar || (!p.tutorial && (p.partidas || 0) === 0 && modo === 'normal'))) { TUTO.forcar = false; setTimeout(iniciarTutorial, 900); }
};
function encerrarTutorialSilencioso() {
  TUTO.ativo = false; clearInterval(TUTO.timer);
  document.querySelector('.tuto')?.remove();
  document.querySelectorAll('.tuto-alvo').forEach(e => e.classList.remove('tuto-alvo'));
}

// =====================================================================
//  REPLAY da última luta (a luta visível usa um sorteio com semente)
// =====================================================================
function rngComSemente(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const _criarBatalhaBase = criarBatalha;
criarBatalha = function (meus, deles, visual) {
  const e = _criarBatalhaBase(meus, deles, visual);
  if (visual) {
    e.semente = (Math.random() * 2 ** 31) | 0;
    e.rng = rngComSemente(e.semente);
    const copia = (l) => l.map(x => ({ ...x, itens: (x.itens || []).slice() }));
    e.specs = { meus: copia(meus), deles: copia(deles) };
  }
  return e;
};
const _passoComLider = passo;
passo = function (estado) {
  if (!estado.rng) return _passoComLider(estado);
  const m = Math.random;
  Math.random = estado.rng;
  try { return _passoComLider(estado); } finally { Math.random = m; }
};

function iniciarReplay() {
  const orig = G.combate;
  if (!orig || !orig.estado.specs) return;
  const e0 = orig.estado;
  const novo = criarBatalha(e0.specs.meus, e0.specs.deles, true);   // a versão atual (com Megas e tudo mais)
  novo.lider = e0.lider;
  novo.semente = e0.semente;
  novo.rng = rngComSemente(e0.semente);
  fecharModal();
  UI.replay = { orig };
  G.combate = { ...orig, estado: novo };
  G.fase = 'batalha';
  limparUnidades();
  renderTudo();
  anunciar('Replay da luta');
  $('tabuleiro').classList.add('em-replay');
  UI.timer = setInterval(tickReplay, TICK_MS);
}
function tickReplay() {
  const e = G.combate.estado;
  passo(e);
  renderTabuleiro();
  if (e.fim) fimReplay();
}
function fimReplay() {
  clearInterval(UI.timer);
  UI.timer = null;
  const { orig } = UI.replay;
  UI.replay = null;
  G.combate = orig;
  G.fase = 'resultado';
  $('tabuleiro').classList.remove('em-replay');
  limparUnidades();
  renderTudo();
  abrirModal(`
    <h2 class="fita fita-grande">Fim do replay</h2>
    <p>Gostou da estratégia? Bora para a próxima rodada.</p>
    <div class="linha-btn centro"><button class="btn b-peq b-azul" id="bReplay2">▶ Ver de novo</button><button class="btn b-verde b-grande" id="bContR">Continuar</button></div>`);
  $('bReplay2').onclick = () => iniciarReplay();
  $('bContR').onclick = () => { fecharModal(); depoisDaRodada(); };
}
const _pularLutaBase = pularLuta;
pularLuta = function () {
  if (UI.replay) { const e = G.combate.estado; e.visual = false; while (!e.fim) passo(e); e.pops = []; return fimReplay(); }
  return _pularLutaBase();
};
const _mostrarResultadoBase = mostrarResultado;
mostrarResultado = function () {
  _mostrarResultadoBase();
  const cont = $('bCont');
  if (cont && G.combate && G.combate.estado.specs) {
    cont.insertAdjacentHTML('beforebegin', '<button class="btn b-peq b-azul" id="bReplay">▶ Rever a luta</button>');
    $('bReplay').onclick = () => { tocar('clique'); iniciarReplay(); };
  }
  emoteDosBots();
};

// =====================================================================
//  EMOTES e reações do parceiro
// =====================================================================
const EMOTES = [
  { id: 'gg', txt: 'GG!' }, { id: 'uau', txt: 'Uau!' }, { id: 'haha', txt: 'Haha!' },
  { id: 'grr', txt: 'Grr!' }, { id: 'amor', txt: '♥' }, { id: 'pensa', txt: '?!' },
];
const RESPOSTAS = { gg: ['GG!', 'Boa luta!'], uau: ['Hehe!', 'Viu só?'], haha: ['Haha!', 'Ei!'], grr: ['Grr!', 'Calma!'], amor: ['♥', 'Que fofo!'], pensa: ['Hmm...', '?!'] };
function balaoEmote(alvo, texto, cls = '') {
  if (!alvo) return;
  alvo.querySelector('.emote-bal')?.remove();
  const b = document.createElement('div');
  b.className = 'emote-bal ' + cls;
  b.textContent = texto;
  alvo.appendChild(b);
  setTimeout(() => b.remove(), 2200);
}
function montarEmotes() {
  if (!$('tabuleiro') || $('emotes')) return;
  const box = document.createElement('div');
  box.id = 'emotes';
  box.innerHTML = `<button class="emote-abrir" title="Emotes">💬</button><div class="emote-menu">${EMOTES.map(e => `<button data-id="${e.id}">${e.txt}</button>`).join('')}</div>`;
  $('tabuleiro').appendChild(box);
  box.querySelector('.emote-abrir').onclick = (ev) => { ev.stopPropagation(); box.classList.toggle('aberto'); tocar('clique'); };
  box.querySelectorAll('.emote-menu button').forEach(b => b.onclick = (ev) => {
    ev.stopPropagation();
    box.classList.remove('aberto');
    const e = EMOTES.find(x => x.id === b.dataset.id);
    balaoEmote($('parceiro'), e.txt, 'meu');
    reagirParceiro(e.id === 'grr' ? 'susto' : e.id === 'amor' ? 'amor' : 'festa');
    tocar('selecionar');
    responderEmote(e.id);
  });
}
// Um treinador responde (de preferência o seu adversário)
function responderEmote(id, chance = 0.7) {
  if (Math.random() > chance || !G.jogadores) return;
  const adv = G.combate && G.combate.adversario;
  const bots = vivosLobby().filter(P => !P.humano);
  const P = adv && !adv.humano ? adv : bots[Math.floor(Math.random() * bots.length)];
  if (!P) return;
  const op = RESPOSTAS[id] || ['!'];
  setTimeout(() => falaBot(P, op[Math.floor(Math.random() * op.length)]), 600 + Math.random() * 900);
}
function falaBot(P, texto) {
  const linha = document.querySelector(`#lobby .tr[data-id="${CSS.escape(P.id)}"]`);
  balaoEmote(linha, texto, 'bot');
  if (G.combate && G.combate.adversario === P && emLuta()) {
    const t = document.createElement('div');
    t.className = 'emote-rival';
    t.innerHTML = `<img class="pix" src="${retratoURL(P.avatar)}" alt=""><b>${P.nome}:</b> ${texto}`;
    $('tabuleiro').appendChild(t);
    setTimeout(() => t.remove(), 2300);
  }
}
// No fim da luta, o adversário às vezes provoca ou cumprimenta
function emoteDosBots() {
  const c = G.combate;
  if (!c || !c.adversario || Math.random() > 0.45) return;
  const v = c.estado.fim.vencedor;
  falaBot(c.adversario, v === 'jogador' ? ['GG!', 'Bem jogado!', 'Na próxima eu ganho!'][Math.floor(Math.random() * 3)] : ['Haha!', 'GG!', 'Fácil, fácil!'][Math.floor(Math.random() * 3)]);
}

// Reações do parceiro durante a luta: torce quando um inimigo cai, se assusta quando você perde um
const REACAO = { ultima: 0, vivosJ: 0, vivosI: 0 };
const _tickLutaBase = tickLuta;
tickLuta = function () {
  const e = G.combate && G.combate.estado;
  _tickLutaBase();
  if (!e) return;
  const j = e.unidades.filter(u => u.vivo && u.lado === 'jogador').length, i = e.unidades.filter(u => u.vivo && u.lado === 'inimigo').length;
  if (e.tick <= 1) { REACAO.vivosJ = j; REACAO.vivosI = i; return; }
  const agora = Date.now();
  if (agora - REACAO.ultima > 1800) {
    if (j < REACAO.vivosJ) { reagirParceiro('susto'); REACAO.ultima = agora; }
    else if (i < REACAO.vivosI) { reagirParceiro(i === 0 ? 'amor' : 'festa'); REACAO.ultima = agora; }
  }
  REACAO.vivosJ = j; REACAO.vivosI = i;
};

const _renderTudoBase = renderTudo;
renderTudo = function () {
  _renderTudoBase();
  montarEmotes();
};
