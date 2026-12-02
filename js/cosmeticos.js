'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: cosméticos e Fichas Poké (moeda própria do jogo)
//  Só aparência: nada aqui muda as regras ou a força dos Pokémon.
//   · Parceiro: um Pokémon que fica ao lado do seu campo e reage às jogadas
//   · Tabuleiro: o tema da arena (clareira, praia, neve, vulcão...)
//   · Banco: o cenário da faixa do banco
//   · Vitória: o efeito que aparece quando você vence uma luta
//  Fichas: ganha no fim de cada partida completa (mais na ranqueada).
// =====================================================================

const FICHAS_INICIAIS = 150;
const FICHAS_POR_LUGAR = [0, 60, 45, 35, 28, 20, 15, 10, 8];

// ---------- temas do tabuleiro (cores do chão e enfeites) ----------
// As cores do céu continuam vindo do horário (dia, entardecer, noite).
const TEMAS = {
  clareira: { nome: 'Clareira', desc: 'O campo verde de sempre, com lagoa e pinheiros.', cores: {} },
  praia: { nome: 'Praia', desc: 'Areia clara, mar no horizonte e coqueiros.', mar: true, coqueiros: true,
    cores: { chao: '#ecd08a', chao2: '#dcbc70', clareira: '#f6e0a0', clareira2: '#fff0c0', borda: '#d0a85a', agua: '#2a90d8', agua2: '#9ae0ff', flores: ['#ff8aa8', '#ffffff', '#ffb070', '#8ad8ff'], frente: ['#2a6a3a', '#3a8a44', '#5aa850'] } },
  neve: { nome: 'Montanha Nevada', desc: 'Chão de neve, pinheiros brancos e lago congelado.', neve: true,
    cores: { chao: '#e8f0fa', chao2: '#cad8ea', clareira: '#f6faff', clareira2: '#ffffff', borda: '#b8c8de', agua: '#9ad0f0', agua2: '#e8f8ff', arv: ['#2a5a5a', '#3a7a74', '#e8f4ff'], flores: ['#9ad0ff', '#ffffff', '#c8b8ff', '#ffffff'], frente: ['#3a5a6a', '#5a8090', '#e8f4ff'] } },
  vulcao: { nome: 'Vulcão', desc: 'Rocha escura, rachaduras de lava e brasas no ar.', lava: true,
    cores: { chao: '#4a3a3e', chao2: '#3a2c30', clareira: '#5a4a4a', clareira2: '#6a5654', borda: '#2a1e22', agua: '#ff6a1a', agua2: '#ffd040', arv: ['#2a1a1a', '#4a2a22', '#6a3a2a'], flores: ['#ff6a1a', '#ffb030', '#ff8a3a', '#ffd040'], frente: ['#1e1416', '#2e1e1e', '#4a2a22'], tronco: '#1a1010' } },
  caverna: { nome: 'Caverna de Cristal', desc: 'Pedra roxa e cristais brilhando.', cristais: true,
    cores: { chao: '#4a3e7a', chao2: '#3e3468', clareira: '#5a4c8e', clareira2: '#6a5aa0', borda: '#2e2658', agua: '#3a5ad0', agua2: '#9ae8ff', arv: ['#2a2458', '#3a3474', '#5a4ea0'], flores: ['#9ae8ff', '#e0b8ff', '#ff9ae0', '#ffffff'], frente: ['#1c1840', '#2a2458', '#3e3474'] } },
  ginasio: { nome: 'Ginásio', desc: 'Piso de madeira com a marcação da arena.', piso: true,
    cores: { chao: '#c08a52', chao2: '#a8743e', clareira: '#d49a5e', clareira2: '#e4ae70', borda: '#ffffff', agua: '#3d8bfd', agua2: '#9ad0ff' } },
};

// ---------- catálogo ----------
const COSMETICOS = {
  parceiro: [
    { id: 'pikachu', nome: 'Pikachu', poke: 25, preco: 0 },
    { id: 'eevee', nome: 'Eevee', poke: 133, preco: 0 },
    { id: 'charmander', nome: 'Charmander', poke: 4, preco: 120 },
    { id: 'squirtle', nome: 'Squirtle', poke: 7, preco: 120 },
    { id: 'bulbasaur', nome: 'Bulbasaur', poke: 1, preco: 120 },
    { id: 'jigglypuff', nome: 'Jigglypuff', poke: 39, preco: 180 },
    { id: 'psyduck', nome: 'Psyduck', poke: 54, preco: 180 },
    { id: 'togepi', nome: 'Togepi', poke: 175, preco: 220 },
    { id: 'snorlax', nome: 'Snorlax', poke: 143, preco: 320 },
    { id: 'gengar', nome: 'Gengar', poke: 94, preco: 400 },
    { id: 'lucario', nome: 'Lucario', poke: 448, preco: 500 },
    { id: 'dragonite', nome: 'Dragonite', poke: 149, preco: 650 },
    { id: 'mew', nome: 'Mew', poke: 151, preco: 900 },
  ],
  tabuleiro: [
    { id: 'clareira', nome: 'Clareira', preco: 0 },
    { id: 'praia', nome: 'Praia', preco: 250 },
    { id: 'neve', nome: 'Montanha Nevada', preco: 300 },
    { id: 'caverna', nome: 'Caverna de Cristal', preco: 350 },
    { id: 'ginasio', nome: 'Ginásio', preco: 400 },
    { id: 'vulcao', nome: 'Vulcão', preco: 500 },
  ],
  banco: [
    { id: 'clareira', nome: 'Campo', preco: 0 },
    { id: 'praia', nome: 'Beira-mar', preco: 120 },
    { id: 'neve', nome: 'Neve', preco: 150 },
    { id: 'caverna', nome: 'Cristais', preco: 180 },
    { id: 'ginasio', nome: 'Arquibancada', preco: 200 },
    { id: 'vulcao', nome: 'Lava', preco: 240 },
  ],
  vitoria: [
    { id: 'confete', nome: 'Confete', preco: 0, desc: 'Papel colorido caindo.' },
    { id: 'estrelas', nome: 'Chuva de Estrelas', preco: 150, desc: 'Estrelas douradas explodindo.' },
    { id: 'pokebolas', nome: 'Chuva de Poké Bolas', preco: 250, desc: 'Poké Bolas caindo do céu.' },
    { id: 'fogos', nome: 'Fogos de Artifício', preco: 350, desc: 'Fogos estourando no céu da arena.' },
    { id: 'arcoiris', nome: 'Arco-íris', preco: 450, desc: 'Um arco-íris atravessa a arena.' },
    { id: 'raios', nome: 'Tempestade de Raios', preco: 550, desc: 'Raios dourados por toda a arena.' },
  ],
};
const CATEGORIAS = [
  { id: 'parceiro', nome: 'Parceiros', desc: 'Fica ao lado do seu campo e reage às jogadas.' },
  { id: 'tabuleiro', nome: 'Tabuleiros', desc: 'O tema da arena onde as lutas acontecem.' },
  { id: 'banco', nome: 'Bancos', desc: 'O cenário da faixa do banco.' },
  { id: 'vitoria', nome: 'Vitória', desc: 'O efeito que aparece quando você vence uma luta.' },
];
const itemCosmetico = (cat, id) => COSMETICOS[cat].find(c => c.id === id) || COSMETICOS[cat][0];

// Garante que o perfil tem carteira e coleção (perfis antigos não tinham)
function prepararCosmeticos(p) {
  if (!p) return p;
  if (p.fichas === undefined) p.fichas = FICHAS_INICIAIS;
  p.colecao = p.colecao || {};
  p.equipado = p.equipado || {};
  CATEGORIAS.forEach(({ id }) => {
    p.colecao[id] = p.colecao[id] || COSMETICOS[id].filter(c => !c.preco).map(c => c.id);
    if (!p.equipado[id]) p.equipado[id] = COSMETICOS[id][0].id;
  });
  return p;
}

// Equipados do perfil atual (com padrão se não houver perfil)
function cosmeticoEquipado(cat) {
  const p = typeof perfilAtual === 'function' ? perfilAtual() : null;
  return (p && p.equipado && p.equipado[cat]) || COSMETICOS[cat][0].id;
}
