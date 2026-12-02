'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: tela de resultado da luta (Vitória / Derrota / Empate)
//  · Faixa com o título animado (dourado na vitória, rachado na derrota),
//    contra quem foi e a rodada.
//  · MVP: o Pokémon do seu time que mais causou dano, num pedestal.
//  · Seu time: cada Pokémon com o dano causado em barra e se ficou de pé.
//  · Recompensas: ouro, itens, insígnia, vida perdida (barra animada) e a
//    sequência de vitórias ou derrotas.
//  · Outras lutas da rodada, "Rever a luta" e "Continuar".
// =====================================================================

// conta o dano que cada unidade causa na luta (para o MVP e as barras)
const _aplicarDanoRes = aplicarDano;
aplicarDano = function (estado, alvo, valor, origem, tipo, crit) {
  const d = _aplicarDanoRes(estado, alvo, valor, origem, tipo, crit);
  if (origem && d > 0) origem._causado = (origem._causado || 0) + d;
  return d;
};

function adversarioDaLuta(c) {
  if (c.adversario) return { nome: c.adversario.nome, avatar: c.adversario.avatar, tipo: 'Treinador', copia: c.copia };
  if (c.lider) return { nome: c.lider.nome, avatar: c.lider.avatar, tipo: 'Líder de Ginásio', cor: c.lider.cor };
  const inim = c.estado.unidades.filter(u => u.lado === 'inimigo').sort((a, b) => b.hpMax - a.hpMax)[0];
  return { nome: 'Pokémon selvagens', avatar: inim ? inim.id : 19, tipo: 'Rodada de captura' };
}

mostrarResultado = function () {
  const antes = { ouro: G.eu.ouro, hp: Math.max(0, G.eu.hp), itens: G.eu.itens.length, seq: G.eu.seq || 0 };
  UI.hpAntes = Object.fromEntries(G.jogadores.map(P => [P.id, P.hp]));
  UI.ouroAntes = G.eu.ouro;
  const c = G.combate, e = c.estado, rodada = nomeRodada();
  const { eliminados } = encerrarRodada();
  const v = e.fim.vencedor;
  const classe = v === 'jogador' ? 'vit' : v === 'empate' ? 'emp' : 'der';
  const titulo = v === 'jogador' ? 'VITÓRIA!' : v === 'empate' ? 'EMPATE' : 'DERROTA';
  const adv = adversarioDaLuta(c);

  // o seu time na luta
  const meus = e.unidades.filter(u => u.lado === 'jogador');
  const maxDano = Math.max(1, ...meus.map(u => u._causado || 0));
  const mvp = meus.slice().sort((a, b) => (b._causado || 0) - (a._causado || 0))[0];
  const time = meus.slice().sort((a, b) => (b._causado || 0) - (a._causado || 0)).map((u, i) => `
    <div class="rs-u ${u.vivo ? '' : 'caiu'}" style="--i:${i}">
      <img class="pix" src="${retratoURL(u.id)}" alt="">
      <div class="rs-u-txt"><b>${u.nome} <span class="st st${Math.min(3, u.star)}">${u.star >= 4 ? ico('megapedra') : estrelas(u.star)}</span></b>
        <div class="rs-barra"><i style="--w:${Math.round((u._causado || 0) / maxDano * 100)}%"></i><span>${u._causado || 0} de dano</span></div></div>
      <span class="rs-estado">${u.vivo ? '✓' : '✕'}</span>
    </div>`).join('');

  // recompensas
  const depois = { ouro: G.eu.ouro, hp: Math.max(0, G.eu.hp) };
  const novos = G.eu.itens.slice(antes.itens);
  const chips = [];
  if (depois.ouro > antes.ouro) chips.push(`<div class="rs-chip ouro">${ico('moeda', 'ico-g')}<b class="rs-num" data-v="${depois.ouro - antes.ouro}">+0</b><span>ouro</span></div>`);
  if (novos.length) chips.push(`<div class="rs-chip itens">${novos.map(k => ico(k, 'ico-g')).join('')}<span>${novos.length === 1 ? 'item novo' : `${novos.length} itens novos`}</span></div>`);
  if (G.eu.insigniaNova) { const L = G.eu.insigniaNova; G.eu.insigniaNova = null; chips.push(`<div class="rs-chip ins" style="--cor:${L.cor}">${ico('ins-' + L.id, 'ico-g')}<b>${L.insignia}</b><span>${G.eu.insignias.length} de ${LIDERES.length} insígnias</span></div>`); }
  const seq = G.eu.seq || 0;
  if (Math.abs(seq) >= 2) chips.push(`<div class="rs-chip seq ${seq > 0 ? 'boa' : 'ruim'}"><b>${seq > 0 ? '🔥' : '💧'} ${Math.abs(seq)}</b><span>${seq > 0 ? 'vitórias seguidas' : 'derrotas seguidas'}</span></div>`);
  const perdeu = antes.hp - depois.hp;
  const vida = `<div class="rs-vida ${perdeu > 0 ? 'perdeu' : ''}">${ico('vida', 'ico-g')}
      <div class="rs-vida-barra"><i class="rs-vida-antes" style="--w:${antes.hp}%"></i><i class="rs-vida-agora" style="--w:${depois.hp}%;--wa:${antes.hp}%"></i></div>
      <b>${depois.hp}</b>${perdeu > 0 ? `<span class="rs-menos">−${perdeu}</span>` : '<span class="rs-ok">sem dano</span>'}</div>`;

  const elim = eliminados.filter(P => !P.humano).map(P => `<span>${P.nome} foi eliminado em ${P.colocacao}º</span>`).join('');
  const outras = G.resultados.filter(r => r.adv).map(r => {
    const venc = r.estado.fim.vencedor === 'jogador' ? r.P : r.estado.fim.vencedor === 'inimigo' ? r.adv : null;
    return `<div class="rs-outra"><img class="pix" src="${retratoURL(r.P.avatar)}" alt=""><span class="${venc === r.P ? 'g' : ''}">${r.P.nome}</span><i>×</i><span class="${venc === r.adv ? 'g' : ''}">${r.adv.nome}${r.fantasma ? ' (cópia)' : ''}</span><img class="pix" src="${retratoURL(r.adv.avatar)}" alt=""></div>`;
  }).join('');

  abrirModal(`
    <div class="rs-faixa ${classe}">
      <div class="rs-raios"></div>
      <div class="rs-titulo">${[...titulo].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('')}</div>
      <div class="rs-contra"><span>contra</span><img class="pix" src="${retratoURL(adv.avatar)}" alt=""><b>${adv.nome}</b><i>${adv.tipo}${adv.copia ? ' · cópia' : ''} · rodada ${rodada}</i></div>
    </div>
    <div class="rs-corpo">
      <div class="rs-mvp ${mvp && mvp._causado ? '' : 'vazio'}">
        <div class="rs-rot">${ico('m-temporada')} MVP da luta</div>
        ${mvp ? `<div class="rs-pedestal"><div class="sombra"></div><div class="spr" id="rsMvp"></div></div>
          <b>${mvp.nome}</b><span>${mvp._causado || 0} de dano${mvp.vivo ? '' : ' · desmaiou'}</span>` : '<span>Nenhum Pokémon em campo.</span>'}
      </div>
      <div class="rs-time"><div class="rs-rot">Seu time</div>${time}</div>
    </div>
    <div class="rs-premios">${vida}${chips.join('')}</div>
    ${elim ? `<div class="rs-elim">${elim}</div>` : ''}
    ${outras ? `<details class="rs-outras"><summary>Outras lutas da rodada</summary>${outras}</details>` : ''}
    <div class="rs-botoes"><a class="cafe-btn" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer" title="Gostou? Pague um cafezinho no Ko-fi">${ico('m-kofi')}<span>Cafezinho</span></a><button class="btn b-grande ${v === 'jogador' ? 'b-verde' : ''}" id="bCont">Continuar</button></div>`, `modal-res2 ${classe}`);
  if (mvp) aplicarSprite($('rsMvp'), mvp.id, 'Idle', 0);
  // números contando e a vida descendo
  document.querySelectorAll('.rs-num').forEach(n => contarAte(n, +n.dataset.v, 700, '+'));
  setTimeout(() => document.querySelector('.rs-vida')?.classList.add('anda'), 350);
  if (v === 'jogador') setTimeout(() => efeitoVitoria(document.querySelector('.modal-res2'), cosmeticoEquipado('vitoria')), 250);
  $('bCont').onclick = () => { fecharModal(); depoisDaRodada(); };
  // rever a luta (replay) e as reações dos outros treinadores
  if (G.combate && G.combate.estado.specs && typeof iniciarReplay === 'function') {
    $('bCont').insertAdjacentHTML('beforebegin', '<button class="btn b-peq b-azul" id="bReplay">▶ Rever a luta</button>');
    $('bReplay').onclick = () => { tocar('clique'); iniciarReplay(); };
  }
  if (typeof emoteDosBots === 'function') emoteDosBots();
  renderTudo();
};

// cafezinho fixo ao lado do botão Menu durante a partida: leva direto ao Ko-fi
(() => {
  const menu = document.getElementById('bPausa');
  if (!menu || document.getElementById('bCafe')) return;
  menu.insertAdjacentHTML('afterend', `<a class="cafe-hud" id="bCafe" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer" title="Gostou do jogo? Pague um cafezinho no Ko-fi">${ico('m-kofi')}</a>`);
})();
