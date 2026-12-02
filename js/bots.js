'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: treinadores do computador
//  Usam as mesmas regras do jogador: loja do pool compartilhado,
//  ouro, XP, juros, evolução e itens.
// =====================================================================

// Nível que o bot quer ter em cada estágio
const NIVEL_ALVO = { 1: 3, 2: 5, 3: 6, 4: 7, 5: 8, 6: 9 };

const ranqueada = () => G.modo === 'ranqueada';

function reservaBot(P) {
  if (G.estagio <= 1) return 0;
  if (P.hp <= (ranqueada() ? 40 : 30)) return 0;
  if (P.hp <= (ranqueada() ? 70 : 55)) return 10;
  return Math.min(50, Math.floor(P.ouro / 10) * 10);   // guarda para os juros
}

// Quanto o bot quer um Pokémon da loja
function desejo(P, lk) {
  const L = LINHAS[lk];
  const copias = todasPecas(P).filter(e => e.p.lk === lk).reduce((s, e) => s + copiasDe(e.p.star), 0);
  const tiposTime = new Set(pecasNoTabuleiro(P).flatMap(e => LINHAS[e.p.lk].tipos));
  let d = copias * 3 + L.custo * 0.6;
  if (L.tipos.some(t => P.fav.includes(t))) d += 2.5;
  d += L.tipos.filter(t => tiposTime.has(t)).length;
  // completar um grupo especial (Iniciais, Aves Lendárias, Mew e Mewtwo)
  const meus = new Set(todasPecas(P).map(e => e.p.lk));
  gruposDe(lk).forEach(g => {
    if (meus.has(lk)) return;
    const tenho = GRUPOS[g].membros.filter(m => meus.has(m)).length;
    if (tenho) d += 2 + tenho;
  });
  if (copias >= 9) d = -1;   // já tem o 3★
  return d;
}

function botCompra(P) {
  let comprou = true;
  let guarda = 0;
  while (comprou && guarda++ < 10) {
    comprou = false;
    const opcoes = P.loja.map((lk, i) => ({ lk, i })).filter(e => e.lk)
      .map(e => ({ ...e, d: desejo(P, e.lk) }))
      .sort((a, b) => b.d - a.d);
    for (const o of opcoes) {
      const custo = LINHAS[o.lk].custo;
      const precisaDeTime = todasPecas(P).length < P.nivel + 2;
      if (o.d < 3 && !precisaDeTime) continue;
      if (P.ouro - custo < reservaBot(P) && !(precisaDeTime && P.ouro >= custo)) continue;
      if (P.banco.indexOf(null) < 0 && !podeFundirComprando(P, o.lk)) botLiberaBanco(P);
      if (!comprar(P, o.i).erro) { comprou = true; break; }
    }
  }
}

// Vende o Pokémon de menor valor do banco que não está perto de evoluir
function botLiberaBanco(P) {
  const doBanco = P.banco.map((p, i) => ({ p, i })).filter(e => e.p);
  if (!doBanco.length) return;
  const contar = (lk) => todasPecas(P).filter(e => e.p.lk === lk).length;
  doBanco.sort((a, b) => (valorPeca(a.p) + contar(a.p.lk) * 2) - (valorPeca(b.p) + contar(b.p.lk) * 2));
  vender(P, { onde: 'banco', i: doBanco[0].i });
}

function botNivel(P) {
  const alvo = Math.min(9, (NIVEL_ALVO[Math.min(6, G.estagio)] || 9) + (ranqueada() && G.estagio >= 3 ? 1 : 0));
  let guarda = 0;
  while (P.nivel < alvo && P.ouro - custoXP() >=Math.min(reservaBot(P), 20) && guarda++ < 15) {
    if (comprarXP(P)) break;
  }
}

function botRolar(P) {
  if (G.estagio < 2 || P.hp > (ranqueada() ? 75 : 55)) return;
  let guarda = 0;
  while (P.ouro >= CUSTO_ATUALIZAR + 4 && guarda++ < (ranqueada() ? 14 : 8)) {
    atualizarLoja(P);
    botCompra(P);
  }
}

function botItens(P) {
  let guarda = 0;
  while (P.itens.length && guarda++ < 20) {
    const portadores = todasPecas(P).map(e => e.p).sort((a, b) => valorPeca(b) - valorPeca(a));
    const k = P.itens[0];
    const p = portadores.find(x => equiparItem(x, k));
    if (!p) break;
    P.itens.shift();
  }
}

// Escolhe os melhores para o campo: corpo a corpo na frente, longo alcance atrás
function botMontar(P) {
  const todas = todasPecas(P).map(e => e.p);
  todas.forEach(p => {
    const e = acharPeca(P, p.uid);
    if (e) porEm(P, e.l, null);
  });
  const pontuar = (p) => {
    const L = LINHAS[p.lk];
    return valorPeca(p) + p.itens.length * 2 + (L.tipos.some(t => P.fav.includes(t)) ? 1.5 : 0);
  };
  todas.sort((a, b) => pontuar(b) - pontuar(a));
  const campo = todas.slice(0, P.nivel);
  const resto = todas.slice(P.nivel);
  campo.forEach(p => colocarNoCampo(P, p, posPadrao(P, LINHAS[p.lk].alc <= 1)));
  resto.forEach(p => {
    const i = P.banco.indexOf(null);
    if (i >= 0) P.banco[i] = p; else { P.ouro += valorVenda(p); devolverAoPool(p); }
  });
}

function turnoBot(P) {
  botItens(P);
  botNivel(P);
  botCompra(P);
  botRolar(P);
  fundir(P);
  botItens(P);
  botMontar(P);
}
