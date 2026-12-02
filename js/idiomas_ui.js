'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: seletor de idioma (🌐)
//  No menu (topo), na tela "Quem vai jogar?" e durante a partida (ao
//  lado do Menu). A lista mostra "Automático" (o idioma do navegador),
//  Português e os outros 10 idiomas; a escolha fica salva.
// =====================================================================
function ligarBotaoIdioma(btn, depois) {
  if (!btn) return;
  btn.onclick = (e) => { e.stopPropagation(); tocar('clique'); abrirIdiomas(btn, depois); };
}
const _abrirMenuIdioma = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuIdioma.apply(this, arguments);
  const t = tela();
  const topo = t && t.querySelector('.mn4-topo');
  if (topo && !topo.querySelector('.idi-btn')) {
    topo.insertAdjacentHTML('beforeend', botaoIdiomaHTML('mIdioma'));
    ligarBotaoIdioma(topo.querySelector('#mIdioma'));
  }
  return r;
};
const _abrirLoginIdioma = abrirLogin;
abrirLogin = function (criando) {
  _abrirLoginIdioma(criando);
  const caixa = tela() && tela().querySelector('.lg-caixa');
  if (caixa && !caixa.querySelector('.idi-btn')) {
    caixa.insertAdjacentHTML('afterbegin', botaoIdiomaHTML('lgIdioma'));
    ligarBotaoIdioma(caixa.querySelector('#lgIdioma'));
  }
};
// durante a partida: ao lado do cafezinho
// Menu, cafezinho e idioma ficam juntos numa fileira (o Menu muda de largura em cada idioma)
(() => {
  const menu = document.getElementById('bPausa');
  if (!menu || document.getElementById('bIdioma')) return;
  const fila = document.createElement('div');
  fila.className = 'hud-botoes';
  menu.parentNode.insertBefore(fila, menu);
  fila.appendChild(menu);
  const cafe = document.getElementById('bCafe');
  if (cafe) fila.appendChild(cafe);
  fila.insertAdjacentHTML('beforeend', botaoIdiomaHTML('bIdioma'));
  ligarBotaoIdioma(document.getElementById('bIdioma'));
})();
// o rótulo do botão (PT, EN, 日本語…) acompanha o idioma em uso
function atualizarRotuloIdioma() {
  const cur = IDIOMAS.find(i => i.k === I18N.atual) || IDIOMAS.find(i => i.k === 'pt');
  document.querySelectorAll('.idi-btn b').forEach(b => { b.textContent = cur.curto; });
}
const _iniciarI18n = I18N.iniciar;
I18N.iniciar = function () { _iniciarI18n(); atualizarRotuloIdioma(); };
const _definirI18n = I18N.definir;
I18N.definir = async function (e) { const r = await _definirI18n(e); atualizarRotuloIdioma(); return r; };

// Habilidades: "Causa <b>240</b>/380/570 de dano ao alvo." vira pedaços na tela.
// Aqui a frase é traduzida inteira e só depois o valor da estrela atual ganha negrito.
const _textoHabIdioma = textoHab;
textoHab = function (L, star) {
  const html = _textoHabIdioma(L, star);
  if (I18N.atual === 'pt' || !L.hab || !I18N.achar) return html;
  const plano = html.replace(/<[^>]+>/g, '');
  const vals = L.hab.v.join('/'), negrito = L.hab.v.map((n, i) => (i === star - 1 ? `<b class="c">${n}</b>` : n)).join('/');
  const ouro = ' Se derrotar o alvo, você ganha 1 de ouro.';
  const partes = plano.endsWith(ouro) ? [plano.slice(0, -ouro.length), ouro.trim()] : [plano];
  const tr = partes.map(p => I18N.achar(p) ?? p).join(' ');
  return `<span class="sem-trad">${tr.replace(vals, negrito)}</span>`;
};
