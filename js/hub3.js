'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: menu com Salas e Clã
//  Acrescenta ao HUB os botões das Salas (lista de salas e lobby) e do
//  Clã, mostra a sigla do clã ao lado do nome e faz o botão "Online"
//  abrir as Salas.
// =====================================================================
// Ko-fi do Victor: quem quiser apoiar o jogo
const KOFI_URL = 'https://ko-fi.com/victorlobo';
const linkKofi = (txt = 'Apoie no Ko-fi') => `<a class="kofi-link" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer">${ico('m-kofi')} ${txt}</a>`;
const _abrirMenuSalas = abrirMenu;
abrirMenu = function () {
  if (typeof pararSala === 'function') pararSala();
  const r = _abrirMenuSalas.apply(this, arguments);
  const t = tela();
  const p = perfilAtual();
  if (!t || !p || !t.classList.contains('tela-menu4')) return r;
  const c = meuCla(p);
  const quad = t.querySelector('.mn4-quadrados');
  if (quad && !quad.querySelector('#mSalas')) {
    quad.insertAdjacentHTML('afterbegin', `
      <button class="mn3-sq sq-novo" id="mSalas"><span>${ico('m-salas')}</span><b>Salas</b><i>Lobby e partidas</i></button>
      <button class="mn3-sq sq-novo" id="mCla"><span>${ico('m-cla')}</span><b>Clã</b><i>${c ? `[${c.tag}] nv ${c.nivel}` : 'Fundar ou entrar'}</i></button>`);
  }
  const nome = t.querySelector('.mn4-perfil b');
  if (nome && c) nome.insertAdjacentHTML('afterend', ` ${tagCla(p)}`);
  const on = t.querySelector('#mOnline');
  if (on) { on.innerHTML = `<span>${ico('m-salas')}</span>Salas`; on.onclick = () => { tocar('abrir'); clearInterval(MENU.vida); abrirSalas(); }; }
  const s = t.querySelector('#mSalas'); if (s) s.onclick = () => { tocar('abrir'); clearInterval(MENU.vida); abrirSalas(); };
  const k = t.querySelector('#mCla'); if (k) k.onclick = () => { tocar('abrir'); clearInterval(MENU.vida); abrirCla(); };
  const red = t.querySelector('.mn3-redondos');
  if (red && !red.querySelector('#mKofi')) {
    red.insertAdjacentHTML('beforeend', `<a class="mn3-red mn3-kofi" id="mKofi" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer" title="Apoie o Poké Auto Chess no Ko-fi"><span>${ico('m-kofi')}</span>Apoiar</a>`);
    red.querySelector('#mKofi').addEventListener('click', () => tocar('captura'));
  }
  const jg = t.querySelector('#mBots');
  if (jg) jg.onclick = () => { tocar('abrir'); escolherModoJogo(p); };
  ativarSprites(t);
  return r;
};

// ---------- Jogar: contra bots (carrega e começa) ou contra jogadores (vai para as Salas) ----------
function escolherModoJogo(p) {
  const parc = itemCosmetico('parceiro', p.equipado.parceiro);
  abrirModal(`
    <button class="jm-fechar" id="jmFechar" title="Fechar">✕</button>
    <h2 class="fita fita-grande">Jogar</h2>
    <p class="jm-sub">Como você quer jogar?</p>
    <div class="jm-opcoes">
      <button class="jm-op jm-bots" id="jmBots">
        <div class="jm-arte"><div class="jm-luz"></div>${[94, 59, 131].map((id, i) => `<img class="pix jm-av a${i}" src="${retratoURL(id)}" alt="">`).join('')}</div>
        <div class="jm-t">Contra bots</div>
        <div class="jm-d">7 treinadores de Kanto. A partida começa na hora.</div>
        <span class="jm-tag">Partida rápida</span>
      </button>
      <button class="jm-op jm-players" id="jmPlayers">
        <div class="jm-arte"><div class="jm-luz"></div>${ico('m-salas', 'jm-ico')}</div>
        <div class="jm-t">Contra jogadores</div>
        <div class="jm-d">Escolha uma sala, espere os treinadores e jogue junto.</div>
        <span class="jm-tag">Salas e lobby</span>
      </button>
    </div>`, 'modal-jogo');
  $('jmFechar').onclick = () => { tocar('clique'); fecharModal(); };
  $('jmPlayers').onclick = () => { tocar('enviar'); fecharModal(); clearInterval(MENU.vida); abrirSalas(); };
  $('jmBots').onclick = () => carregarContraBots(p, parc);
}
const DICAS_CARREGAR = ['Pokémon diferentes do mesmo tipo ativam sinergias.', 'Três cópias iguais evoluem: 1★ → 2★ → 3★.', 'Guarde ouro: cada 10 rende 1 de juros por rodada.',
  'No carrossel, quem tem menos vida escolhe primeiro.', 'Dê uma Megapedra a um 3★ para ele Mega Evoluir.', 'Lendários já chegam com 2★.', 'Os Líderes de Ginásio aparecem na rodada X-7.'];
function carregarContraBots(p, parc, modo = 'normal') {
  tocar('enviar');
  abrirModal(`
    <div class="jm-carregando">
      <div class="jm-parceiro"><div class="sombra"></div>${spriteHTML(parc.poke, 'Walk', 2)}</div>
      <h2 class="fita fita-grande">Preparando a partida</h2>
      <div class="jm-barra"><i id="jmBarra"></i></div>
      <p class="jm-etapa" id="jmEtapa">Sorteando o elenco da partida…</p>
      <p class="fraco jm-dica">Dica: ${DICAS_CARREGAR[Math.floor(Math.random() * DICAS_CARREGAR.length)]}</p>
    </div>`, 'modal-jogo carregando');
  ativarSprites($('modal'));
  const etapas = ['Sorteando o elenco da partida…', 'Chamando os treinadores de Kanto…', 'Montando a arena…', 'Tudo pronto!'];
  let k = 0;
  const passo = () => {
    k++;
    const b = $('jmBarra'), e = $('jmEtapa');
    if (b) b.style.width = Math.min(100, k * 26) + '%';
    if (e && etapas[k]) e.textContent = etapas[k];
    if (k < 4) return setTimeout(passo, 380);
    setTimeout(() => {
      fecharModal();
      clearInterval(MENU.vida);
      esconderTelas();
      comecarPartida(modo);
      G.eu.nome = p.nome;
      G.eu.avatar = p.avatar;
      renderTudo();
    }, 250);
  };
  setTimeout(passo, 200);
}
// as telas novas também têm Pokémon no cenário (as Butterfree do bosque)
const _mostrarTelaVir = mostrarTela;
mostrarTela = function (html, classe) {
  const t = _mostrarTelaVir(html, classe);
  if (/tela-(cla|salas|sala-espera)/.test(classe || '')) ativarSprites(t);
  return t;
};
