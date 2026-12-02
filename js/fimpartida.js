'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: tela de fim de partida
//  Tela cheia em três colunas:
//   · esquerda: medalha da colocação e a classificação dos 8 treinadores;
//   · meio: o seu time final num palco (sprites animados), sinergias,
//     Bênçãos e insígnias, e os números da partida;
//   · direita: prêmios contando um por um (pontos de liga, Fichas, Passe,
//     Pokédex, desafio, conquistas).
//  Substitui o mostrarFim antigo (e os extras que o hub2 e as conquistas
//  colocavam nele); o registro da partida continua em registrarPartida.
// =====================================================================

// classificação final: quem caiu tem colocação; quem sobrou é ordenado pela vida
function classificacaoFinal() {
  const js = G.jogadores.slice();
  const usados = new Set(js.filter(P => P.colocacao).map(P => P.colocacao));
  js.filter(P => P.colocacao).forEach(P => { P._lugarFim = P.colocacao; });
  let lugar = 1;
  js.filter(P => !P.colocacao).sort((a, b) => b.hp - a.hp).forEach(P => {
    while (usados.has(lugar)) lugar++;
    P._lugarFim = lugar; usados.add(lugar);
  });
  return js.sort((a, b) => a._lugarFim - b._lugarFim);
}

function medalhaFim(lugar) {
  const tom = lugar === 1 ? 'ouro' : lugar === 2 ? 'prata' : lugar <= 4 ? 'bronze' : 'pedra';
  return `<div class="fm-medalha ${tom}">
    <div class="fm-fitas"><i></i><i></i></div>
    <div class="fm-disco"><div class="fm-brilho"></div><span>${lugar}º</span></div>
  </div>`;
}

function contarAte(el, alvo, dur = 900, prefixo = '') {
  if (!el) return;
  const t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / dur), v = Math.round(alvo * (1 - Math.pow(1 - k, 3)));
    el.textContent = prefixo + v;
    if (k < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

mostrarFim = function () {
  renderTudo();
  musica('menu');
  const lugar = G.eu.colocacao || 1;
  tocar(lugar === 1 ? 'fanfarra' : lugar <= 4 ? 'vitoria' : 'derrota');
  G.ultimoRegistro = null;
  const reg = typeof registrarPartida === 'function' ? registrarPartida(lugar, G.modo) : null;
  const r = G.ultimoRegistro || reg || {};
  const P = G.eu;
  const classe = lugar === 1 ? 'campeao' : lugar <= 4 ? 'top4' : 'fora';
  const titulo = lugar === 1 ? 'Campeão!' : lugar <= 4 ? 'Top 4!' : 'Fim de jogo';
  const frase = lugar === 1 ? 'Você foi o último treinador de pé!' : lugar <= 4 ? 'Ficou entre os quatro primeiros. Boa!' : 'Não foi dessa vez. Tente outra composição!';

  // ----- classificação -----
  const ranking = classificacaoFinal().map(J => `
    <div class="fm-tr ${J.humano ? 'eu' : ''} l${Math.min(J._lugarFim, 5)}">
      <span class="fm-pos">${J._lugarFim}º</span>
      <img class="pix fm-av" src="${retratoURL(J.avatar)}" alt="">
      <b>${J.humano ? 'Você' : J.nome}</b>
      <span class="fm-hp">${ico('vida')} ${Math.max(0, J.hp)}</span>
    </div>`).join('');

  // ----- time final -----
  const time = (P.campo || []).slice().sort((a, b) => (b.star - a.star) || (LINHAS[b.lk].custo - LINHAS[a.lk].custo));
  const lks = [...new Set(time.map(x => x.lk))];
  const sin = Object.entries(contarSinergias(lks)).filter(([, s]) => s.nivel >= 0).sort((a, b) => b[1].nivel - a[1].nivel || b[1].n - a[1].n);
  const bencaos = (P.aumentos || []).map(id => aumentoPorId(id)).filter(Boolean);
  const insignias = (P.insignias || []).map(id => LIDERES.find(L => L.id === id)).filter(Boolean);

  // ----- prêmios -----
  const premios = [];
  if (r.pdl !== undefined && r.liga) premios.push(`<div class="fm-pr ${r.pdl >= 0 ? 'g' : 'm'}">${ico(r.liga.ico, 'ico-g')}<div><b class="fm-num" data-v="${Math.abs(r.pdl)}" data-p="${r.pdl >= 0 ? '+' : '−'}">${r.pdl >= 0 ? '+' : '−'}0</b> pontos de liga<span>${r.liga.nome}</span></div></div>`);
  if (r.fichas) premios.push(`<div class="fm-pr">${ico('ficha', 'ico-g')}<div><b class="fm-num" data-v="${r.fichas}" data-p="+">+0</b> Fichas Poké<span>use na Loja do menu</span></div></div>`);
  if (r.passeXP) premios.push(`<div class="fm-pr">${ico('estrela', 'ico-g')}<div><b class="fm-num" data-v="${r.passeXP}" data-p="+">+0</b> XP do Passe<span>${r.passeSubiu > 0 ? `subiu para o nível ${r.passeNivel}!` : 'Passe de Treinador'}</span></div></div>`);
  if (r.dexNovos && r.dexNovos.length) premios.push(`<div class="fm-pr">${ico('liga-poke', 'ico-g')}<div><b>Pokédex</b> +${r.dexNovos.length}<span class="fm-dex">${r.dexNovos.map(lk => `<img class="pix" src="${retratoURL(LINHAS[lk].formas[2][0])}" title="${LINHAS[lk].formas[2][1]}" alt="">`).join('')}</span></div></div>`);
  (r.marcos || []).forEach(t => premios.push(`<div class="fm-pr">${ico('ficha', 'ico-g')}<div><b>Marco da Pokédex</b><span>${t}</span></div></div>`));
  if (r.desafio) premios.push(`<div class="fm-pr">${ico('insignia', 'ico-g')}<div><b>Desafio da semana</b><span>${r.desafio}</span></div></div>`);
  if (r.faltam > 0) premios.push(`<div class="fm-pr fraco">${ico('liga-poke', 'ico-g')}<div><b>Ranqueada</b><span>faltam ${r.faltam} partidas completas</span></div></div>`);
  else if (r.liberou) premios.push(`<div class="fm-pr g">${ico('liga-poke', 'ico-g')}<div><b>Ranqueada liberada!</b><span>agora você pode subir de liga</span></div></div>`);
  const conq = (r.conqNovas || []).map(c => `<span class="fm-conq" title="${c.desc}">${ico(c.ico)}${c.nome}</span>`).join('');

  const numeros = [
    ['Rodada', typeof nomeRodada === 'function' ? nomeRodada() : `${G.estagio}-${G.rodada}`],
    ['Nível', P.nivel],
    ['Evoluções', G.evolucoesPartida || 0],
    ['Megas', (G.stat && G.stat.megas) || 0],
  ];

  $('modal').classList.add('fim-on');
  abrirModal(`
    <div class="fm-fundo ${classe}"></div>
    <div class="fm-raios ${classe}"></div>
    <div class="fm-col fm-esq">
      ${medalhaFim(lugar)}
      <h2 class="fita fita-grande ${lugar === 1 ? 'f-verde' : ''}">${titulo}</h2>
      <p class="fm-frase">${frase}</p>
      <div class="fm-rank">${ranking}</div>
    </div>
    <div class="fm-col fm-meio">
      <div class="fm-rot">Seu time final</div>
      <div class="fm-palco" id="fmPalco">${time.length ? '' : '<p class="fraco">Nenhum Pokémon no campo.</p>'}</div>
      <div class="fm-sin">${sin.map(([t, s]) => `<span style="--tc:${TIPOS[t].cor}">${ico(t)}${s.n} ${TIPOS[t].nome}</span>`).join('') || '<span class="fraco">Nenhuma sinergia ativa</span>'}</div>
      <div class="fm-extras">
        ${bencaos.map(a => `<span class="fm-ben" title="${a.desc}">${ico(a.ico)}${a.nome}</span>`).join('')}
        ${insignias.map(L => `<span class="fm-ins" style="--bc:${L.cor}" title="${L.insignia}">${ico('ins-' + L.id)}${L.insignia}</span>`).join('')}
      </div>
      <div class="fm-numeros">${numeros.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    </div>
    <div class="fm-col fm-dir">
      <div class="fm-rot">Prêmios</div>
      <div class="fm-premios">${premios.join('') || '<p class="fraco">Sem prêmios nesta partida.</p>'}</div>
      ${conq ? `<div class="fm-rot fm-rot2">Conquistas desbloqueadas!</div><div class="fm-conqs">${conq}</div><p class="fraco fm-dica">Resgate o prêmio em Conquistas, no menu.</p>` : ''}
      <div class="fm-botoes">
        <button class="btn b-grande" id="bNovo">Jogar de novo</button>
        <button class="btn b-peq papel" id="bMenu">Voltar ao menu</button>
      </div>
    </div>`, 'modal-fim');

  // time final animado no palco
  const palco = $('fmPalco');
  time.forEach((x, i) => {
    const L = LINHAS[x.lk];
    const d = document.createElement('div');
    d.className = `fm-poke${x.shiny ? ' shiny' : ''}${x.star >= 4 ? ' mega' + (typeof ehMegaCustom === 'function' && ehMegaCustom(x.lk, x.star) ? ' mega-custom' : '') : ''}`;
    d.style.setProperty('--i', i);
    d.innerHTML = `<div class="sombra"></div><div class="spr"></div>
      <div class="fm-st st${Math.min(3, x.star)}">${x.star >= 4 ? ico('megapedra') : estrelas(x.star)}</div>
      <div class="fm-itens">${x.itens.map(k => ico(k)).join('')}</div>`;
    palco.appendChild(d);
    aplicarSprite(d.querySelector('.spr'), L.formas[Math.min(x.star, L.formas.length) - 1][0], 'Idle', 0);
    dica(d, () => `<div class="tip-t">${L.formas[Math.min(x.star, L.formas.length) - 1][1]} ${estrelas(Math.min(3, x.star))}</div>${chipsTipos(L.tipos)}${x.itens.length ? `<div style="margin-top:6px">${x.itens.map(htmlItem).join('')}</div>` : ''}`);
  });

  // prêmios entram um por um e os números contam
  document.querySelectorAll('.fm-pr').forEach((el, k) => {
    setTimeout(() => {
      el.classList.add('veio');
      const n = el.querySelector('.fm-num');
      if (n) contarAte(n, +n.dataset.v, 800, n.dataset.p);
      tocar('selecionar');
    }, 900 + k * 380);
  });
  if (lugar === 1) setTimeout(() => efeitoVitoria(document.querySelector('.modal-fim'), cosmeticoEquipado('vitoria')), 400);
  $('bNovo').onclick = () => { fecharModal(); comecarPartida(G.modo); };
  $('bMenu').onclick = () => { fecharModal(); abrirMenu(); };
};

const _fecharModalFim = fecharModal;
fecharModal = function () {
  $('modal').classList.remove('fim-on');
  return _fecharModalFim();
};
