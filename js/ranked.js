'use strict';
// =====================================================================
//  MURAL DE RANKED NO HUB: os 5 melhores da temporada por pontos de liga.
//  Online: lê a tabela "jogadores" (pdl). Sem conexão: usa os perfis
//  deste navegador. Fica na coluna da direita do HUB.
// =====================================================================

const RANK_HUB = { lista: null, quando: 0 };

function linhasRankHub(lista, euId) {
  return lista.map((f, i) => `<div class="rk-linha ${f.id === euId ? 'eu' : ''}">
    <span class="rk-pos p${i + 1}">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
    ${avatarMoldura({ avatar: f.avatar || 25, moldura: f.moldura || 'simples' }, 30)}
    <div class="rk-nome"><b class="sem-trad">${escHtml(f.nome || 'Treinador')}</b><i>${ligaDe(f.pdl || 0).nome}</i></div>
    <span class="rk-pts">${ico(ligaDe(f.pdl || 0).ico)}<b>${f.pdl || 0}</b></span>
  </div>`).join('');
}

async function buscarRankHub() {
  if (typeof onlineAtivo === 'function' && onlineAtivo()) {
    const { data, error } = await ON.cli.from('jogadores').select('id,nome,avatar,moldura,pdl,vitorias').gt('pdl', 0)
      .order('pdl', { ascending: false }).order('vitorias', { ascending: false }).limit(5);
    if (!error && data) return { lista: data, euId: ON.eu, online: true };
  }
  const p = perfilAtual();
  const lista = PERFIS.lista.slice().sort((a, b) => (b.pdl || 0) - (a.pdl || 0) || (b.vitorias || 0) - (a.vitorias || 0)).slice(0, 5);
  return { lista, euId: p && p.id, online: false };
}

async function montarRankHub() {
  const col = document.querySelector('.tela-menu4 .h5-col');
  if (!col || col.querySelector('.h5-rank')) return;
  const caixa = document.createElement('button');
  caixa.className = 'h5-rank';
  caixa.title = 'Ver o Hall da Fama';
  caixa.innerHTML = `<div class="h5-rot">${ico('m-ranqueada')} Top 5 da Ranqueada</div><div class="rk-lista"><div class="rk-vazio">Carregando...</div></div>`;
  const missoes = col.querySelector('.h5-missoes');
  col.insertBefore(caixa, missoes || null);
  caixa.onclick = () => { tocar('abrir'); const b = document.querySelector('#mFama'); if (b) b.click(); };
  // guarda por 1 minuto para não pedir de novo a cada volta ao HUB
  let r = RANK_HUB.lista && Date.now() - RANK_HUB.quando < 60e3 ? RANK_HUB.lista : null;
  if (!r) { r = await buscarRankHub(); if (r.online) { RANK_HUB.lista = r; RANK_HUB.quando = Date.now(); } }
  const alvo = caixa.querySelector('.rk-lista');
  if (!caixa.isConnected) return;
  alvo.innerHTML = r.lista.length ? linhasRankHub(r.lista, r.euId)
    : '<div class="rk-vazio">Ninguém pontuou ainda nesta temporada. Jogue a Ranqueada e seja o primeiro!</div>';
  if (!r.online) caixa.querySelector('.h5-rot').insertAdjacentHTML('beforeend', '<em class="rk-local">neste aparelho</em>');
}

const _abrirMenuRank = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuRank.apply(this, arguments);
  montarRankHub();
  // o online pode ficar pronto depois: tenta de novo uma vez
  setTimeout(() => { const c = document.querySelector('.h5-rank'); if (c && c.querySelector('.rk-local') && onlineAtivo()) { c.remove(); montarRankHub(); } }, 3000);
  return r;
};
