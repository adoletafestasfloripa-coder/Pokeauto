'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: 50 conquistas
//  Cada uma tem medalha própria (símbolo desenhado à mão + moldura de
//  bronze, prata, ouro ou platina), barra de progresso e um prêmio em
//  Fichas para resgatar. Os contadores da carreira ficam em perfil.stats
//  e são somados no fim de cada partida completa.
// =====================================================================
const PREMIO_TIER = { bronze: 20, prata: 50, ouro: 100, platina: 200 };
const CAT = {
  partidas: { nome: 'Partidas', cor: '#3d8bfd' }, vitorias: { nome: 'Vitórias', cor: '#e2384e' }, liga: { nome: 'Liga Pokémon', cor: '#9a5af0' },
  evolucao: { nome: 'Evolução', cor: '#4cb04a' }, brilho: { nome: 'Brilhantes', cor: '#2ab8c8' }, lideres: { nome: 'Líderes de Ginásio', cor: '#c88a10' },
  bencaos: { nome: 'Bênçãos', cor: '#ff9a30' }, economia: { nome: 'Economia', cor: '#d8a020' }, combate: { nome: 'Combate e itens', cor: '#e2502a' },
  colecao: { nome: 'Coleção', cor: '#27a356' },
};
const st = (p, k) => (p.stats && p.stats[k]) || 0;
const temLider = (p, id) => !!(p.stats && p.stats.lideres && p.stats.lideres.includes(id));
const nCosm = (p) => Object.values(p.colecao || {}).reduce((s, l) => s + l.length, 0);
// [id, nome, descrição, categoria, tier, símbolo, progresso(p) → [valor, meta]]
const LISTA_CONQ = [
  ['primeira', 'Primeira partida', 'Complete 1 partida.', 'partidas', 'bronze', 'espadas', p => [p.partidas, 1]],
  ['aquecendo', 'Aquecendo', 'Complete 5 partidas.', 'partidas', 'bronze', 'peao', p => [p.partidas, 5]],
  ['veterano', 'Veterano', 'Complete 25 partidas.', 'partidas', 'prata', 'rei', p => [p.partidas, 25]],
  ['viciado', 'Viciado em xadrez', 'Complete 100 partidas.', 'partidas', 'ouro', 'ampulheta', p => [p.partidas, 100]],
  ['campeao', 'Campeão', 'Termine em 1º lugar.', 'vitorias', 'prata', 'trofeu', p => [p.vitorias, 1]],
  ['tri', 'Tricampeão', 'Vença 3 partidas.', 'vitorias', 'ouro', 'estrelas3', p => [p.vitorias, 3]],
  ['dinastia', 'Dinastia', 'Vença 10 partidas.', 'vitorias', 'platina', 'coroa', p => [p.vitorias, 10]],
  ['podio', 'Sempre no pódio', 'Fique no Top 4 em 5 partidas.', 'vitorias', 'bronze', 'medalha', p => [p.top4, 5]],
  ['constancia', 'Constância', 'Fique no Top 4 em 25 partidas.', 'vitorias', 'ouro', 'escudo', p => [p.top4, 25]],
  ['sobrevivente', 'Por um fio', 'Termine no Top 4 com 10 de vida ou menos.', 'vitorias', 'prata', 'curativo', p => [st(p, 'sobrevivente'), 1]],
  ['liga', 'Pronto para a Liga', 'Libere a Ranqueada (20 partidas).', 'liga', 'prata', 'pokebola', p => [p.partidas, PARTIDAS_PARA_RANQUEADA]],
  ['rank1', 'Estreia na Liga', 'Jogue 1 partida ranqueada.', 'liga', 'bronze', 'alvo', p => [p.ranqueadas || 0, 1]],
  ['grande', 'Grande Bola', 'Chegue à Liga Grande Bola (100 pontos).', 'liga', 'prata', 'grandebola', p => [p.pdl || 0, 100]],
  ['ultra', 'Ultra Bola', 'Chegue à Liga Ultra Bola (200 pontos).', 'liga', 'ouro', 'ultrabola', p => [p.pdl || 0, 200]],
  ['mestre', 'Mestre Pokémon', 'Chegue à Liga Bola Mestra (300 pontos).', 'liga', 'platina', 'mestrabola', p => [p.pdl || 0, 300]],
  ['temporada', 'Fim de temporada', 'Receba um prêmio de fim de temporada.', 'liga', 'ouro', 'calendario', p => [(p.molduras || []).filter(m => ['bronze', 'prata', 'ouro', 'mestra'].includes(m)).length, 1]],
  ['evo1', 'Primeira evolução', 'Evolua 1 Pokémon.', 'evolucao', 'bronze', 'evolucao', p => [st(p, 'evolucoes'), 1]],
  ['evo50', 'Chocadeira', 'Evolua 50 Pokémon no total.', 'evolucao', 'prata', 'ovo', p => [st(p, 'evolucoes'), 50]],
  ['evo200', 'Evolução turbinada', 'Evolua 200 Pokémon no total.', 'evolucao', 'ouro', 'foguete', p => [st(p, 'evolucoes'), 200]],
  ['tres1', 'Três estrelas', 'Leve um Pokémon até 3★.', 'evolucao', 'prata', 'estrela', p => [st(p, 'tres'), 1]],
  ['constelacao', 'Constelação', 'Tenha dois Pokémon 3★ na mesma partida.', 'evolucao', 'ouro', 'cometa', p => [st(p, 'tresMax'), 2]],
  ['lenda', 'Lenda em campo', 'Termine uma partida com um Pokémon de custo 5 no time.', 'evolucao', 'prata', 'gema', p => [st(p, 'lenda'), 1]],
  ['brilho1', 'Brilho raro', 'Consiga um Pokémon brilhante.', 'brilho', 'prata', 'brilho', p => [st(p, 'shinies'), 1]],
  ['brilho10', 'Caçador de brilhantes', 'Consiga 10 Pokémon brilhantes no total.', 'brilho', 'ouro', 'trevo', p => [st(p, 'shinies'), 10]],
  ['brilho3', 'Olho de lince', 'Leve um Pokémon brilhante até 3★.', 'brilho', 'platina', 'olho', p => [st(p, 'shiny3'), 1]],
  ['brock', 'Insígnia da Rocha', 'Vença o Líder Brock.', 'lideres', 'bronze', 'rocha', p => [temLider(p, 'brock') ? 1 : 0, 1]],
  ['misty', 'Insígnia da Cascata', 'Vença a Líder Misty.', 'lideres', 'bronze', 'cascata', p => [temLider(p, 'misty') ? 1 : 0, 1]],
  ['surge', 'Insígnia do Trovão', 'Vença o Líder Lt. Surge.', 'lideres', 'prata', 'trovao', p => [temLider(p, 'surge') ? 1 : 0, 1]],
  ['erika', 'Insígnia do Arco-íris', 'Vença a Líder Erika.', 'lideres', 'prata', 'arcoiris', p => [temLider(p, 'erika') ? 1 : 0, 1]],
  ['sabrina', 'Insígnia do Pântano', 'Vença a Líder Sabrina.', 'lideres', 'ouro', 'pantano', p => [temLider(p, 'sabrina') ? 1 : 0, 1]],
  ['blaine', 'Insígnia do Vulcão', 'Vença o Líder Blaine.', 'lideres', 'ouro', 'vulcao', p => [temLider(p, 'blaine') ? 1 : 0, 1]],
  ['ins3', 'Trilha das insígnias', 'Ganhe 3 insígnias na mesma partida.', 'lideres', 'ouro', 'pergaminho', p => [st(p, 'insigniasMax'), 3]],
  ['ginasios', 'Mestre dos Ginásios', 'Vença os 6 Líderes de Ginásio (em qualquer partida).', 'lideres', 'platina', 'louros', p => [(p.stats && p.stats.lideres || []).length, 6]],
  ['bencao1', 'Abençoado', 'Escolha uma Bênção.', 'bencaos', 'bronze', 'caixaPresente', p => [(p.stats && p.stats.bencaos || []).length, 1]],
  ['bencao10', 'Enciclopédia de Bênçãos', 'Use 10 Bênçãos diferentes.', 'bencaos', 'ouro', 'livro', p => [(p.stats && p.stats.bencaos || []).length, 10]],
  ['bencao3', 'Triplamente abençoado', 'Vença uma partida com 3 Bênçãos.', 'bencaos', 'prata', 'sino', p => [st(p, 'vitoria3bencaos'), 1]],
  ['poupador', 'Poupador', 'Junte 50 de ouro numa partida.', 'economia', 'bronze', 'moedas', p => [st(p, 'ouroMax'), 50]],
  ['magnata', 'Magnata', 'Junte 100 de ouro numa partida.', 'economia', 'ouro', 'moeda', p => [st(p, 'ouroMax'), 100]],
  ['compras', 'Compras compulsivas', 'Compre 500 Pokémon no total.', 'economia', 'prata', 'bolsa', p => [st(p, 'compras'), 500]],
  ['garimpo', 'Garimpeiro', 'Atualize a loja 200 vezes no total.', 'economia', 'prata', 'setas', p => [st(p, 'atualizacoes'), 200]],
  ['negociante', 'Negociante', 'Venda 100 Pokémon no total.', 'economia', 'bronze', 'etiqueta', p => [st(p, 'vendas'), 100]],
  ['embalado', 'Embalado', 'Vença 5 lutas seguidas.', 'combate', 'prata', 'chama', p => [st(p, 'seqMax'), 5]],
  ['imparavel', 'Imparável', 'Vença 8 lutas seguidas.', 'combate', 'ouro', 'raio', p => [st(p, 'seqMax'), 8]],
  ['ferreiro', 'Ferreiro', 'Monte 20 itens completos no total.', 'combate', 'prata', 'martelo', p => [st(p, 'itensFeitos'), 20]],
  ['arsenal', 'Arsenal ambulante', 'Termine com um Pokémon segurando 3 itens completos.', 'combate', 'ouro', 'engrenagem', p => [st(p, 'arsenal'), 1]],
  ['dex10', 'Pesquisador', 'Registre 10 famílias na Pokédex.', 'colecao', 'prata', 'pokedex', p => [(p.dex3 || []).length, 10]],
  ['dexFull', 'Pokédex completa', 'Registre todas as famílias na Pokédex.', 'colecao', 'platina', 'lupa', p => [(p.dex3 || []).length, LINHA_KEYS.length]],
  ['passe10', 'Passe nível 10', 'Chegue ao nível 10 do Passe de Treinador.', 'colecao', 'prata', 'ticket', p => [p.passe ? Math.floor(p.passe.xp / 100) : 0, 10]],
  ['passe30', 'Formatura do Passe', 'Complete o Passe de Treinador (nível 30).', 'colecao', 'platina', 'capelo', p => [p.passe ? Math.floor(p.passe.xp / 100) : 0, 30]],
  ['desafiante', 'Desafiante', 'Fique no Top 4 num Desafio da semana.', 'colecao', 'ouro', 'prancheta', p => [(p.titulos || []).includes('Desafiante') ? 1 : 0, 1]],
];
// substitui a lista antiga (o resto do jogo continua usando CONQUISTAS)
CONQUISTAS.length = 0;
LISTA_CONQ.forEach(([id, nome, desc, cat, tier, sim, prog]) => {
  CONQUISTAS.push({ id, nome, desc, cat, tier, ico: 'cq-' + id, prog, ok: (p) => { const [v, m] = prog(p); return v >= m; } });
  ICO2.registrar(id, sim, tier, CAT[cat].cor);
});
const conqParaPegar = (p) => CONQUISTAS.filter(c => c.ok(p) && !(p.conqPegas || []).includes(c.id)).length;

// ---------- contadores da partida ----------
const novoStat = () => ({ compras: 0, vendas: 0, atualizacoes: 0, itensFeitos: 0, ouroMax: 0, seqMax: 0, shinies: new Set(), shiny3: 0 });
const _novoJogoConq = novoJogo;
novoJogo = function (modo) { G.stat = novoStat(); return _novoJogoConq(modo); };
const olharEu = (P) => {
  if (!P || !P.humano || !G.stat) return;
  G.stat.ouroMax = Math.max(G.stat.ouroMax, P.ouro);
  G.stat.seqMax = Math.max(G.stat.seqMax, P.seq);
  todasPecas(P).forEach(e => { if (e.p.shiny) { G.stat.shinies.add(e.p.uid); if (e.p.star >= 3) G.stat.shiny3 = 1; } });
};
const _comprarConq = comprar;
comprar = function (P, i) { const r = _comprarConq(P, i); if (P.humano && G.stat && !r.erro) { G.stat.compras++; olharEu(P); } return r; };
const _venderConq = vender;
vender = function (P, l) { const v = _venderConq(P, l); if (P.humano && G.stat && v) G.stat.vendas++; return v; };
const _atualizarConq = atualizarLoja;
atualizarLoja = function (P) { const e = _atualizarConq(P); if (P.humano && G.stat && !e) G.stat.atualizacoes++; return e; };
const _equiparConq = equipar;
equipar = function (P, idx, uid) {
  const antes = P.humano && acharPeca(P, uid) ? acharPeca(P, uid).p.itens.filter(k => k.includes('+')).length : 0;
  const e = _equiparConq(P, idx, uid);
  if (P.humano && G.stat && !e) { const a = acharPeca(P, uid); if (a && a.p.itens.filter(k => k.includes('+')).length > antes) G.stat.itensFeitos++; }
  return e;
};
const _encerrarConq = encerrarRodada;
encerrarRodada = function () { const r = _encerrarConq(); olharEu(G.eu); return r; };
const _iniciarRodadaConq = iniciarRodada;
iniciarRodada = function () { _iniciarRodadaConq(); olharEu(G.eu); };

// No fim da partida: soma os contadores na carreira
const _registrarConq = registrarPartida;
registrarPartida = function (lugar, modo) {
  const r = _registrarConq(lugar, modo);
  const p = perfilAtual();
  if (!r || !p || !G.eu) return r;
  olharEu(G.eu);
  const s = p.stats = p.stats || {};
  const S = G.stat || novoStat();
  const soma = (k, v) => { s[k] = (s[k] || 0) + v; };
  const max = (k, v) => { s[k] = Math.max(s[k] || 0, v); };
  soma('evolucoes', G.evolucoesPartida || 0);
  soma('tres', (G.tres && G.tres.size) || 0);
  max('tresMax', (G.tres && G.tres.size) || 0);
  soma('shinies', S.shinies.size); max('shiny3', S.shiny3);
  soma('compras', S.compras); soma('vendas', S.vendas); soma('atualizacoes', S.atualizacoes); soma('itensFeitos', S.itensFeitos);
  max('ouroMax', S.ouroMax); max('seqMax', S.seqMax);
  s.lideres = [...new Set([...(s.lideres || []), ...(G.eu.insignias || [])])];
  max('insigniasMax', (G.eu.insignias || []).length);
  s.bencaos = [...new Set([...(s.bencaos || []), ...(G.eu.aumentos || [])])];
  if (lugar === 1 && (G.eu.aumentos || []).length >= 3) s.vitoria3bencaos = 1;
  if (lugar <= 4 && G.eu.hp > 0 && G.eu.hp <= 10) s.sobrevivente = 1;
  if (G.eu.campo.some(x => LINHAS[x.lk] && LINHAS[x.lk].custo === 5)) s.lenda = 1;
  if (G.eu.campo.some(x => x.itens.filter(k => k.includes('+')).length >= 3)) s.arsenal = 1;
  // conquistas que acabaram de chegar
  p.conqVistas = p.conqVistas || [];
  r.conqNovas = CONQUISTAS.filter(c => c.ok(p) && !p.conqVistas.includes(c.id));
  r.conqNovas.forEach(c => p.conqVistas.push(c.id));
  salvarPerfis();
  return r;
};
const _mostrarFimConq = mostrarFim;
mostrarFim = function () {
  _mostrarFimConq();
  const r = G.ultimoRegistro, box = document.querySelector('#modal .fim-extras') || document.querySelector('#modal .linha-btn');
  if (!r || !r.conqNovas || !r.conqNovas.length || !box) return;
  const html = `<div class="fim-conq"><div class="rot">Conquistas desbloqueadas!</div>${r.conqNovas.map(c => `<span title="${c.desc}">${ico(c.ico)}<b>${c.nome}</b></span>`).join('')}<p class="fraco">Resgate o prêmio em Conquistas, no menu.</p></div>`;
  box.insertAdjacentHTML(box.classList.contains('fim-extras') ? 'beforeend' : 'beforebegin', html);
};

// Perfis de antes desta versão: o que já estava conquistado não aparece como "novo" no fim da próxima partida
const _abrirMenuConq = abrirMenu;
abrirMenu = function () {
  const p = perfilAtual();
  if (p && !p.conqVistas) { p.conqVistas = CONQUISTAS.filter(c => c.ok(p)).map(c => c.id); salvarPerfis(); }
  return _abrirMenuConq();
};

// ---------- a tela de Conquistas ----------
function abrirConquistas() {
  const p = perfilAtual();
  p.conqPegas = p.conqPegas || [];
  const feitas = CONQUISTAS.filter(c => c.ok(p)).length;
  const grupos = Object.entries(CAT).map(([k, c]) => {
    const lista = CONQUISTAS.filter(x => x.cat === k).map((x, i) => {
      const [v, m] = x.prog(p), ok = v >= m, pega = p.conqPegas.includes(x.id);
      return `<div class="cq ${ok ? 'ok' : ''} ${pega ? 'pega' : ''} t-${x.tier}" style="--i:${i}">
        <div class="cq-med">${ico(x.ico)}</div>
        <div class="cq-txt"><b>${x.nome}</b><span>${x.desc}</span>
          <div class="cq-barra"><i style="width:${Math.min(100, v / m * 100)}%"></i><em>${Math.min(v, m)}/${m}</em></div></div>
        ${ok && !pega ? `<button class="btn b-peq b-verde cq-pegar" data-id="${x.id}">${ico('m-fichas')} ${PREMIO_TIER[x.tier]}</button>`
          : pega ? '<span class="cq-check">✓</span>' : `<span class="cq-premio">${ico('m-fichas')} ${PREMIO_TIER[x.tier]}</span>`}
      </div>`;
    }).join('');
    return `<div class="cq-grupo"><div class="cq-cat" style="--cor:${c.cor}">${c.nome}</div><div class="cq-grade">${lista}</div></div>`;
  }).join('');
  const t = telaSecundaria('Conquistas', `
    <div class="cq-topo"><b>${feitas}/${CONQUISTAS.length}</b> conquistas
      <div class="mn4-passe-barra grande"><i style="width:${feitas / CONQUISTAS.length * 100}%"></i><span>${Math.round(feitas / CONQUISTAS.length * 100)}%</span></div>
      ${conqParaPegar(p) > 1 ? '<button class="btn b-verde" id="cqTudo">Resgatar tudo</button>' : ''}</div>
    ${grupos}`, 'sec-conq');
  const pegar = (id) => {
    const c = CONQUISTAS.find(x => x.id === id);
    if (!c || !c.ok(p) || p.conqPegas.includes(id)) return 0;
    p.conqPegas.push(id);
    p.fichas += PREMIO_TIER[c.tier];
    return PREMIO_TIER[c.tier];
  };
  t.querySelectorAll('.cq-pegar').forEach(b => b.onclick = () => { pegar(b.dataset.id); salvarPerfis(); tocar('captura'); abrirConquistas(); });
  const tudo = t.querySelector('#cqTudo');
  if (tudo) tudo.onclick = () => { CONQUISTAS.forEach(c => pegar(c.id)); salvarPerfis(); tocar('fanfarra'); abrirConquistas(); };
}
