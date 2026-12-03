'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: novidades da partida
//   · Bênçãos (como os aumentos do TFT): em 2-1, 3-2 e 4-2 cada
//     treinador escolhe 1 de 3 bônus que valem até o fim da partida.
//   · Líderes de Ginásio: a rodada X-7 (do estágio 2 em diante) é contra
//     um líder com time temático e um golpe especial no meio da luta.
//     Quem vence ganha a insígnia e um item completo.
//   · Pokémon brilhantes: cada carta da loja tem uma chance pequena de
//     vir brilhante (+10% de vida e de dano). Ao evoluir, o brilho passa
//     adiante para a forma nova.
// =====================================================================

// ---------- Bênçãos ----------
const AUMENTOS = [
  { id: 'tesouro', nome: 'Tesouro de Meowth', ico: 'ouro', desc: 'Ganhe 14 de ouro agora.' },
  { id: 'amuleto', nome: 'Amuleto da Sorte', ico: 'ficha', desc: 'Os juros podem render até +8 de ouro por rodada (em vez de +5).' },
  { id: 'doce', nome: 'Doce Raro', ico: 'xp', desc: 'Ganhe 6 de XP agora e +2 de XP em toda rodada.' },
  { id: 'mapa', nome: 'Mapa do Explorador', ico: 'liga-poke', desc: '1 atualização grátis da loja em toda rodada.' },
  { id: 'mochila', nome: 'Mochila de Itens', ico: 'faixa', desc: 'Receba 3 componentes aleatórios.' },
  { id: 'placas', nome: 'Coleção de Placas', ico: 'placa:fogo', desc: 'Receba 2 Placas de tipo aleatórias.' },
  { id: 'presente', nome: 'Presente do Professor', ico: 'faixa+restos', desc: 'Receba 1 item completo aleatório.' },
  { id: 'ervas', nome: 'Ervas Medicinais', ico: 'restos', desc: 'Todo o seu time tem +15% de vida.' },
  { id: 'bandana', nome: 'Bandana do Treinador', ico: 'faixa+faixa', desc: 'Todo o seu time causa +12% de dano.' },
  { id: 'meditacao', nome: 'Meditação', ico: 'sino', desc: 'Todo o time começa a luta com +25 de mana.' },
  { id: 'pena', nome: 'Pena Veloz', ico: 'garra', desc: 'Todo o time ataca 15% mais rápido.' },
  { id: 'barreira', nome: 'Barreira', ico: 'colete', desc: 'No início da luta, todo o time ganha um escudo de 20% da vida por 5 s.' },
  { id: 'pocao', nome: 'Poção Máxima', ico: 'restos+restos', desc: 'Recupere 25 de vida agora (até 100).' },
  { id: 'brilho', nome: 'Amuleto Brilhante', ico: 'liga-mestra', desc: 'Pokémon brilhantes aparecem 5x mais na sua loja. Ganhe um brilhante agora.' },
  { id: 'ovo', nome: 'Ovo Misterioso', ico: 'liga-ultra', desc: 'Receba um Pokémon aleatório de custo 4 no banco.' },
];
const aumentoPorId = (id) => AUMENTOS.find(a => a.id === id);
const temAumento = (P, id) => !!(P && P.aumentos && P.aumentos.includes(id));
const rodadaDeAumento = () => (G.estagio === 2 && G.rodada === 1) || (G.estagio === 3 && G.rodada === 2) || (G.estagio === 4 && G.rodada === 2);

function opcoesDeAumento(P) {
  const livres = AUMENTOS.filter(a => !temAumento(P, a.id));
  return embaralhar(livres.slice()).slice(0, 3).map(a => a.id);
}

// Coloca um Pokémon no banco (se couber); devolve a peça ou null
function darPokemon(P, lk, shiny) {
  const vaga = P.banco.indexOf(null);
  if (vaga < 0 || !lk) return null;
  if (G.pool[lk] > 0) G.pool[lk]--;
  const p = novaPeca(lk);
  p.shiny = !!shiny;
  P.banco[vaga] = p;
  fundir(P);
  return p;
}
function itemCompletoAleatorio() { return chaveItem(componenteAleatorio(), componenteAleatorio()); }

function escolherAumento(P, id) {
  if (!id || temAumento(P, id)) return;
  P.aumentos.push(id);
  if (id === 'tesouro') P.ouro += 14;
  if (id === 'doce') ganharXP(P, 6);
  if (id === 'mochila') for (let k = 0; k < 3; k++) P.itens.push(componenteAleatorio());
  if (id === 'placas') { P.itens.push(placaAleatoria()); P.itens.push(placaAleatoria()); }
  if (id === 'presente') P.itens.push(itemCompletoAleatorio());
  if (id === 'pocao') P.hp = Math.min(P.hpMax || VIDA_INICIAL, P.hp + 25);
  if (id === 'mapa') P.gratis = 1;
  if (id === 'brilho') {
    const cands = LINHA_KEYS.filter(k => [2, 3].includes(LINHAS[k].custo) && G.pool[k] > 0);
    darPokemon(P, cands[aleat(cands.length)], true);
  }
  if (id === 'ovo') {
    const cands = LINHA_KEYS.filter(k => LINHAS[k].custo === 4 && G.pool[k] > 0);
    darPokemon(P, cands[aleat(cands.length)], false);
  }
}

// No começo de cada rodada (junto com a renda)
function bonusDeRodada(P) {
  if (temAumento(P, 'doce')) ganharXP(P, 2);
  P.gratis = temAumento(P, 'mapa') ? 1 : 0;
}

// Os bots escolhem na hora; você recebe as 3 opções na tela
function prepararAumentos() {
  G.escolhaAumento = null;
  if (!rodadaDeAumento()) return;
  vivosLobby().forEach(P => {
    const op = opcoesDeAumento(P);
    if (P.humano) G.escolhaAumento = op;
    else escolherAumento(P, op[aleat(op.length)]);
  });
}

// Bônus de combate do time (vale para todos os Pokémon do treinador)
function modsDe(P) {
  const m = {};
  if (temAumento(P, 'ervas')) m.hp = 0.15;
  if (temAumento(P, 'bandana')) m.dano = 0.12;
  if (temAumento(P, 'meditacao')) m.mana = 25;
  if (temAumento(P, 'pena')) m.vel = 0.15;
  if (temAumento(P, 'barreira')) m.escudo = 0.2;
  return m;
}

// ---------- Pokémon brilhantes ----------
const CHANCE_SHINY = 1 / 60;
const sortearShiny = (P) => Math.random() < CHANCE_SHINY * (temAumento(P, 'brilho') ? 5 : 1);

// Aplica o brilho e as Bênçãos numa unidade recém-criada (chamado pelo combate)
function aplicarExtras(u, p) {
  if (p.shiny) {
    u.shiny = true;
    u.hpMax = Math.round(u.hpMax * 1.1); u.hp = u.hpMax; u.danoMul += 0.1;
  }
  const m = p.mods;
  if (!m) return;
  if (m.hp) { u.hpMax = Math.round(u.hpMax * (1 + m.hp)); u.hp = u.hpMax; }
  if (m.dano) u.danoMul += m.dano;
  if (m.mana && u.manaMax) u.mana = Math.min(u.manaMax, u.mana + m.mana);
  if (m.vel) u.velMul += m.vel;
  if (m.escudo) { u.escudo += Math.round(u.hpMax * m.escudo); u.escudoT = Math.max(u.escudoT, 5 * TPS); }
}

// ---------- Líderes de Ginásio ----------
const LIDERES = [
  { id: 'brock', nome: 'Brock', avatar: 95, tipo: 'pedra', cor: '#a89a70', insignia: 'Insígnia da Rocha', golpe: 'Tumba de Rochas',
    frase: 'Minha defesa é dura como pedra!', time: ['onix', 'geodude', 'geodude', 'aerodactyl', 'machop', 'hitmonchan'] },
  { id: 'misty', nome: 'Misty', avatar: 121, tipo: 'agua', cor: '#3d8bdd', insignia: 'Insígnia da Cascata', golpe: 'Surfar',
    frase: 'Prepare-se para ser levado pela correnteza!', time: ['staryu', 'horsea', 'poliwag', 'lapras', 'seel', 'squirtle'] },
  { id: 'surge', nome: 'Lt. Surge', avatar: 26, tipo: 'eletrico', cor: '#f0c418', insignia: 'Insígnia do Trovão', golpe: 'Trovão',
    frase: 'Eletricidade é a arma mais rápida da guerra!', time: ['magnemite', 'elekid', 'pichu', 'zapdos', 'magnemite', 'elekid'] },
  { id: 'erika', nome: 'Erika', avatar: 45, tipo: 'planta', cor: '#4cb04a', insignia: 'Insígnia do Arco-íris', golpe: 'Pó do Sono',
    frase: 'As flores também sabem lutar.', time: ['oddish', 'bellsprout', 'exeggcute', 'bulbasaur', 'oddish', 'exeggcute'] },
  { id: 'sabrina', nome: 'Sabrina', avatar: 65, tipo: 'psiquico', cor: '#f2607e', insignia: 'Insígnia do Pântano', golpe: 'Psíquico',
    frase: 'Eu já vi esta luta. Você perde.', time: ['abra', 'drowzee', 'jynx', 'misdreavus', 'mew', 'abra'] },
  { id: 'blaine', nome: 'Blaine', avatar: 59, tipo: 'fogo', cor: '#ff8a3a', insignia: 'Insígnia do Vulcão', golpe: 'Explosão de Fogo',
    frase: 'Hah! Espero que você tenha trazido Queimadura Cura!', time: ['growlithe', 'ponyta', 'charmander', 'moltres', 'growlithe', 'ponyta'] },
];
// ícones das insígnias (uma cor por líder) e o genérico dourado
ICONES.insignia = desenharIcone(['#ffd84a'], SIMBOLOS.insignia);
LIDERES.forEach(L => { ICONES['ins-' + L.id] = desenharIcone([L.cor], SIMBOLOS.insignia); });
// rodada do líder: a última do estágio (os modos novos trocam estas duas funções)
function ehRodadaLider(estagio, r) { return estagio >= 2 && r === 7; }
function liderDaRodada() { return ehRodadaLider(G.estagio, G.rodada) ? LIDERES[Math.min(G.estagio - 2, 5)] : null; }

// Time do líder: cresce e fica mais forte a cada estágio
function timeDoLider(L, estagio) {
  const n = Math.min(6, estagio + 2);
  const lista = L.time.slice(0, n).filter(k => LINHAS[k]).map((lk, k) => ({ lk, star: k < estagio - 4 ? 3 : k < estagio - 2 + (estagio >= 4 ? 1 : 0) ? 2 : 1 }));
  const perto = lista.filter(e => LINHAS[e.lk].alc <= 1), longe = lista.filter(e => LINHAS[e.lk].alc > 1);
  const forca = estagio >= 4 ? { hp: 0.05 * (estagio - 3), dano: 0.05 * (estagio - 3) } : null;
  const pos = (arr, y) => arr.map((e, i) => ({ ...e, itens: estagio >= 5 ? [itemCompletoAleatorio()] : [], x: 5 + (i - (arr.length - 1) / 2) * 1.6, y, mods: forca }));
  return [...pos(perto, 3.1), ...pos(longe, 1.4)];
}

// Golpe do líder: a cada 8 s (começando aos 4 s) atinge o seu time
function golpeLider(estado) {
  const L = estado.lider;
  if (!L || estado.fim) return;
  const t = estado.tick + 1;
  if (t < 4 * TPS || (t - 4 * TPS) % (8 * TPS) !== 0) return;
  const alvos = vivos(estado, 'jogador');
  if (!alvos.length) return;
  const E = L.E;
  const sortear = (n) => alvos.slice().sort(() => Math.random() - 0.5).slice(0, n);
  let at = [];
  if (L.id === 'brock') { at = sortear(2); at.forEach(u => { aplicarDano(estado, u, 50 + 30 * E, null, 'hab'); u.slowT = 3 * TPS; u.slowV = Math.max(u.slowV, 30); }); }
  else if (L.id === 'misty') { at = alvos; at.forEach(u => aplicarDano(estado, u, 20 + 12 * E, null, 'hab')); }
  else if (L.id === 'surge') { at = alvos.slice().sort((a, b) => b.hpMax - a.hpMax).slice(0, 1); at.forEach(u => { aplicarDano(estado, u, 90 + 50 * E, null, 'hab'); if (!u.imuneStun) u.stun = Math.max(u.stun, Math.round(1.5 * TPS)); }); }
  else if (L.id === 'erika') { at = sortear(2); at.forEach(u => { aplicarDano(estado, u, 15 * E, null, 'hab'); if (!u.imuneStun) u.stun = Math.max(u.stun, 2 * TPS); }); }
  else if (L.id === 'sabrina') { at = alvos; at.forEach(u => { u.mana = Math.max(0, u.mana - 30); aplicarDano(estado, u, 18 + 10 * E, null, 'hab'); }); }
  else { at = sortear(3); at.forEach(u => { aplicarDano(estado, u, 60 + 35 * E, null, 'hab'); u.venT = 3 * TPS; u.venDps = Math.round(u.hpMax * 0.02); }); }
  fx(estado, { t: 'lider', nome: L.golpe, tipo: L.tipo, alvos: at.map(u => u.uid) });
  verificarFim(estado);
}
// o golpe entra antes de cada passo da luta (vale para a sua luta e para as dos bots)
const _passoSemLider = passo;
passo = function (estado) { golpeLider(estado); return _passoSemLider(estado); };

const dadosLider = (L) => (L ? { id: L.id, nome: L.nome, golpe: L.golpe, tipo: L.tipo, E: G.estagio } : null);

// ---------- telas ----------
function mostrarAumentos() {
  const op = G.escolhaAumento;
  if (!op || !$('modal').classList.contains('hidden')) return;
  tocar('abrir');
  const n = G.eu.aumentos.length + 1;
  abrirModal(`
    <h2 class="fita fita-grande">Bênção ${n} de 3</h2>
    <p class="car-sub">Escolha um bônus. Ele vale até o fim da partida.</p>
    <div class="aum-lista">${op.map(id => {
      const a = aumentoPorId(id);
      return `<button class="aum-carta" data-id="${id}"><div class="aum-ico">${ico(a.ico, 'ico-g')}</div><div class="aum-nome">${a.nome}</div><div class="aum-desc">${a.desc}</div></button>`;
    }).join('')}</div>`, 'modal-largo modal-aumento');
  document.querySelectorAll('.aum-carta').forEach(b => b.onclick = () => {
    escolherAumento(G.eu, b.dataset.id);
    G.escolhaAumento = null;
    tocar('captura');
    fecharModal();
    renderTudo();
    anunciar(aumentoPorId(b.dataset.id).nome + '!');
  });
}

function htmlMeusAumentos() {
  const P = G.eu;
  if (!P || !P.aumentos || !P.aumentos.length) return '';
  return `<div class="aum-meus"><div class="rot">Suas Bênçãos</div>${P.aumentos.map(id => { const a = aumentoPorId(id); return `<div class="aum-mini" title="${a.desc}">${ico(a.ico)}<b>${a.nome}</b></div>`; }).join('')}</div>`;
}

// Faixa com o líder antes da luta
function apresentarLider(L) {
  const tab = $('tabuleiro');
  const d = document.createElement('div');
  d.className = 'lider-banner';
  d.style.setProperty('--cor', L.cor);
  d.innerHTML = `<img class="pix" src="${retratoURL(L.avatar)}" alt=""><div><div class="rot">Líder de Ginásio</div><b>${L.nome}</b><p>“${L.frase}”</p></div>`;
  tab.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}
