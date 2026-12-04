// ============================================================
//  Em breve: Segunda Geração (Johto)
//  Uma página de "vem aí" mostrada uma vez para cada treinador,
//  na primeira vez que ele chega ao HUB. Se a nota de novidades
//  também for abrir, esta espera ela fechar.
// ============================================================

function abrirEmBreveJohto() {
  tocar('abrir');
  const p = perfilAtual();
  if (p && !p.viuJohtoBreve) { p.viuJohtoBreve = true; salvarPerfis(); }
  const silh = (id, cls, i) => `<div class="pk-box eb-silh ${cls}" style="--i:${i}">${spriteHTML(id, 'Idle', 0)}</div>`;
  const cards = [
    ['#3d8bfd', 'm-pokedex', 'Novos Pokémon', 'Dezenas de famílias de Johto, com os tipos Sombrio e Aço.'],
    ['#ffb020', 'm-temporada', 'Dia e noite', 'A hora muda a cada rodada e fortalece tipos diferentes.'],
    ['#ff7ab8', 'megapedra', 'Bebês e amizade', 'Bebês que evoluem depois de algumas rodadas em campo.'],
    ['#e2384e', 'liga-poke', 'Liga de Johto', 'Oito novos Líderes de Ginásio para desafiar.'],
  ];
  abrirModal(`
    <div class="eb-ceu">
      <div class="eb-estrelas">${Array.from({ length: 22 }, (_, i) => `<i style="--i:${i};left:${(i * 41) % 100}%;top:${(i * 29) % 70}%"></i>`).join('')}</div>
      <div class="eb-lendario eb-ouro">${silh(250, 'eb-grande', 0)}</div>
      <div class="eb-lendario eb-prata">${silh(249, 'eb-grande', 2)}</div>
      <div class="eb-titulo">
        <span class="eb-pilula">Em breve</span>
        <i>Segunda Geração</i>
        <h2>Johto</h2>
        <p>Uma nova região está chegando ao Poké Auto Chess.</p>
      </div>
      <div class="eb-iniciais">${[152, 155, 158].map((id, i) => silh(id, '', i + 4)).join('')}</div>
      <button class="jm-fechar" id="ebFechar" title="Fechar">✕</button>
    </div>
    <div class="eb-cards">${cards.map(([cor, ic, t, d]) => `<div class="eb-card" style="--cc:${cor}">${ico(ic, 'ico-g')}<b>${t}</b><span>${d}</span></div>`).join('')}</div>
    <div class="eb-rodape"><span class="fraco">Quando chegar, você verá tudo na nota de atualização.</span><button class="btn b-grande" id="ebOk">Mal posso esperar!</button></div>`, 'modal-embreve');
  ativarSprites($('modal'));
  const fechar = () => { tocar('clique'); fecharModal(); };
  $('ebFechar').onclick = fechar;
  $('ebOk').onclick = fechar;
}

// Primeira vez no HUB: mostra uma vez por treinador (some quando Johto for ligado)
const _abrirMenuEmBreve = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuEmBreve.apply(this, arguments);
  const p = perfilAtual();
  if (p && !p.viuJohtoBreve && !(typeof JOHTO !== 'undefined' && JOHTO.ativo)) {
    let tentativas = 0;
    const tentar = () => {
      if (!document.querySelector('.tela-menu4') || p.viuJohtoBreve) return;  // saiu do HUB: tenta na próxima vez
      if (!$('modal').classList.contains('hidden')) { if (++tentativas < 120) setTimeout(tentar, 700); return; } // espera a nota fechar
      abrirEmBreveJohto();
    };
    setTimeout(tentar, 1500);
  }
  return r;
};
