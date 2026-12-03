'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: tela (desenho, cliques, arrastar e soltar)
//  Palco fixo de 1600x900 que escala para caber na janela (como no Pokélatro).
// =====================================================================

const $ = (id) => document.getElementById(id);
// Onde o campo (MUNDO_L x MUNDO_A passos) fica dentro do cenário de 930x524
const CAMPO_PX = { x0: 62, x1: 868, y0: 172, y1: 500 };
const SX = (CAMPO_PX.x1 - CAMPO_PX.x0) / MUNDO_L;
const SY = (CAMPO_PX.y1 - CAMPO_PX.y0) / MUNDO_A;
const ESCALA_SPRITE = 2.4;
const PE_Y = 84;                       // altura dos pés dentro do elemento .unidade

const UI = {
  sel: null,            // { tipo: 'peca', uid } | { tipo: 'item', idx }
  hover: null,          // o que o painel de informações mostra ao passar o mouse
  els: new Map(),       // elementos das unidades no tabuleiro
  timer: null,
  press: null,          // clique/arrasto em andamento
  escala: 1,
};

// ---------- sons e música (motor do Pokélatro: js/audio.js) ----------
function tocar(nome, ...a) { try { if (AUDIO.sfx[nome]) AUDIO.sfx[nome](...a); } catch {} }
function musica(nome) { try { AUDIO.musica(nome); } catch {} }

// ---------- utilidades ----------
function aviso(msg) {
  if (!msg) return;
  tocar('erro');
  const el = $('aviso');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => el.classList.remove('on'), 2200);
}

function anunciar(texto, classe) {
  const el = $('anuncio');
  el.className = 'anuncio on ' + (classe || '');
  el.textContent = texto;
  clearTimeout(anunciar.t);
  anunciar.t = setTimeout(() => { el.className = 'anuncio'; }, 1300);
}

// Com o mundo 3D ligado, a posição na tela vem da câmera 3D (os Pokémon pisam no chão de verdade);
// sem ele, vale o mapeamento 2D antigo.
const com3D = () => typeof MUNDO !== 'undefined' && MUNDO.ativo && MUNDO.modo === 'jogo' && MUNDO.projetar;
function telaDe(x, y) {
  if (com3D()) { const p = MUNDO.projetar(x, y); return { x: p.x, y: p.y }; }
  if (typeof PALCO !== 'undefined' && PALCO.ativo) return PALCO.telaDe(x, y);
  return { x: CAMPO_PX.x0 + x * SX, y: CAMPO_PX.y0 + y * SY };
}
function mundoDe(px, py) {
  if (com3D()) return MUNDO.desprojetar(px, py);
  if (typeof PALCO !== 'undefined' && PALCO.ativo) return PALCO.mundoDe(px, py);
  return { x: (px - CAMPO_PX.x0) / SX, y: (py - CAMPO_PX.y0) / SY };
}
// Quem está mais no fundo do campo aparece um pouco menor (perspectiva)
function escalaProf(y) {
  if (com3D()) return Math.max(1.6, Math.min(3.4, MUNDO.projetar(5, y).ppu * 0.037));
  if (typeof PALCO !== 'undefined' && PALCO.ativo) return PALCO.escala(y);
  return 1.95 + 0.6 * Math.max(0, Math.min(1, y / MUNDO_A));
}
// Onde fica a arena dentro do palco (para o mundo 3D enquadrar o campo nela)
function caixaArena() {
  const t = $('tabuleiro').getBoundingClientRect(), g = $('game').getBoundingClientRect();
  return { x: (t.left - g.left) / UI.escala, y: (t.top - g.top) / UI.escala, w: t.width / UI.escala, h: t.height / UI.escala };
}

// Ponto do campo sob o mouse (coordenadas da janela → passos do campo)
function pontoDoCampo(cx, cy) {
  const r = $('tabuleiro').getBoundingClientRect();
  return mundoDe((cx - r.left) / UI.escala, (cy - r.top) / UI.escala);
}
const estrelas = (n) => '★'.repeat(n);
const emPrep = () => G.fase === 'prep';
const emLuta = () => G.fase === 'batalha';
const pecaSel = () => (UI.sel && UI.sel.tipo === 'peca' ? acharPeca(G.eu, UI.sel.uid) : null);

// O palco ocupa a janela inteira (sem barras pretas): a escala vem da menor
// proporção e o lado que sobra vira palco a mais (as colunas vão para as bordas).
function ajustarEscala() {
  const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  UI.escala = s;
  UI.largura = Math.ceil(window.innerWidth / s);
  UI.altura = Math.ceil(window.innerHeight / s);
  const g = $('game');
  g.style.width = UI.largura + 'px';
  g.style.height = UI.altura + 'px';
  g.style.transform = `translate(-50%, -50%) scale(${s})`;
  if (typeof MUNDO !== 'undefined' && MUNDO.ativo) {
    const a = caixaArena();
    MUNDO.redimensionar(UI.largura, UI.altura, a);
    // o cenário 3D só aparece dentro da arena: o resto do palco vira o fundo de mesa (um "buraco" no véu)
    const W = UI.largura, H = UI.altura, x0 = a.x + 3, y0 = a.y + 3, x1 = a.x + a.w - 3, y1 = a.y + a.h - 3;
    $('veuHud').style.clipPath = `polygon(evenodd, 0 0, ${W}px 0, ${W}px ${H}px, 0 ${H}px, 0 0, ${x0}px ${y0}px, ${x0}px ${y1}px, ${x1}px ${y1}px, ${x1}px ${y0}px, ${x0}px ${y0}px)`;
    if (G.eu) { posicionarLadoMeu(); renderTabuleiro(); }
  }
  // o palco da arena se ajusta ao novo tamanho
  if (G.eu && typeof montarCenario === 'function') { atualizarCenario(); renderTabuleiro(); }
}

// Posição do mouse em coordenadas do palco
function noPalco(cx, cy) {
  const r = $('game').getBoundingClientRect();
  return { x: (cx - r.left) / UI.escala, y: (cy - r.top) / UI.escala };
}

// ---------- dica flutuante ----------
function dica(el, html) {
  el.addEventListener('mouseenter', () => {
    if (UI.press && UI.press.drag) return;
    const t = $('tip');
    t.innerHTML = typeof html === 'function' ? html() : html;
    t.classList.add('on');
    const r = el.getBoundingClientRect();
    const p = noPalco(r.left + r.width / 2, r.top);
    const w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.max(8, Math.min((UI.largura || 1600) - w - 8, p.x - w / 2)) + 'px';
    t.style.top = (p.y - h - 10 < 8 ? noPalco(0, r.bottom).y + 10 : p.y - h - 10) + 'px';
  });
  el.addEventListener('mouseleave', () => $('tip').classList.remove('on'));
}
const esconderDica = () => $('tip').classList.remove('on');

// ---------- textos ----------
function textoHab(L, star) {
  const h = L.hab;
  if (!h) return 'Sem habilidade.';
  const v = h.v.map((n, i) => (i === star - 1 ? `<b class="c">${n}</b>` : n)).join('/');
  const t = {
    golpe: `Causa ${v} de dano ao alvo.`,
    area: `Causa ${v} de dano ao alvo e aos inimigos a até ${h.raio || 1} casa(s) dele.`,
    atordoa: `Causa ${v} de dano ${h.raio ? 'ao alvo e aos vizinhos' : 'ao alvo'} e atordoa por ${h.seg} s.`,
    dreno: `Causa ${v} de dano e se cura em ${Math.round((h.cura || 0.5) * 100)}% do dano causado.`,
    escudo: `Ganha um escudo de ${v} por 4 s.`,
    cura: h.si ? `Recupera ${v} de vida.` : `Cura ${v} de vida do aliado mais ferido.`,
    multi: `Causa ${v} de dano em ${h.n} inimigos aleatórios.`,
    metronomo: `Usa um golpe aleatório (dano, área, atordoar ou vários alvos) com força ${v}.`,
  }[h.tipo];
  return t + (h.ouro ? ' Se derrotar o alvo, você ganha 1 de ouro.' : '');
}

function chipsTipos(tipos) {
  return tipos.map(t => `<span class="chip-tipo" style="--tc:${TIPOS[t].cor}">${ico(t)}${TIPOS[t].nome}</span>`).join('');
}

// Contra quem este Pokémon bate forte e de quem ele apanha mais
function htmlTiposForca(tipos) {
  const forte = TIPO_KEYS.filter(t => efetividade(tipos, [t]) > 1.01);
  const fraco = TIPO_KEYS.filter(t => multTipo(t, tipos) > 1.01);
  const lista = (ts) => ts.length ? ts.map(t => `<span title="${TIPOS[t].nome}">${ico(t)}</span>`).join('') : '<span class="fraco">nenhum</span>';
  return `<div class="info-forca">
    <div><span class="rot">Forte contra</span><div class="tl">${lista(forte)}</div></div>
    <div><span class="rot">Fraco contra</span><div class="tl">${lista(fraco)}</div></div>
  </div>`;
}

function htmlItem(k) {
  const it = infoItem(k);
  const comp = ehComponente(k) || tipoDaPlaca(k) || !k.includes('+') || !k.split('+').every(c => COMPONENTES[c]) ? '' : `<div class="fraco mini">${k.split('+').map(c => COMPONENTES[c].nome).join(' + ')}</div>`;
  return `<div class="tip-item">${ico(k, 'ico-g')}<div><b>${it.nome}</b><div>${it.desc}</div>${comp}</div></div>`;
}

// Painel de informações de um Pokémon
function htmlInfo(lk, star, itens, opcoes = {}) {
  const L = linhaDe(lk);
  const [id, nome] = L.formas[star - 1];
  const s = statusDe(lk, star, itens);
  const forma = L.formas.filter((f, i) => i === 0 || f[0] !== L.formas[i - 1][0]);
  const evo = forma.length > 1
    ? `<div class="evo">${forma.map(f => `<img class="pix" src="${retratoURL(f[0])}" alt="" title="${f[1]}">`).join('<span>›</span>')}</div>` : '';
  const vida = opcoes.hp !== undefined ? `${opcoes.hp}/${opcoes.hpMax}` : s.hp;
  return `
    <div class="info-topo t-${L.tipos[0]}">
      <div class="info-arte"><img class="pix" src="${retratoURL(id)}" alt=""></div>
      <div class="info-nome">
        <div class="nm">${nome}</div>
        <div class="st st${star}">${estrelas(star)}</div>
        <div>${chipsTipos(L.tipos)}</div>
      </div>
      ${L.selvagem ? '' : `<div class="moeda-custo c${L.custo}">${L.custo}</div>`}
    </div>
    <div class="info-stats">
      <div><span>Vida</span><b>${vida}</b></div>
      <div><span>Dano</span><b>${s.dano}</b></div>
      <div><span>Vel. ataque</span><b>${s.vel}</b></div>
      <div><span>Alcance</span><b>${s.alc}</b></div>
      <div><span>Armadura</span><b>${s.arm}</b></div>
      <div><span>Mana</span><b class="c">${s.mana}/${s.manaMax}</b></div>
    </div>
    ${L.hab ? `<div class="info-hab"><div class="hab-nome">${L.hab.nome}</div><div>${textoHab(L, star)}</div></div>` : ''}
    ${htmlTiposForca(L.tipos)}
    ${gruposDe(lk).map(g => `<div class="info-grupo" style="--tc:${GRUPOS[g].cor}">${ico('g-' + g)} ${GRUPOS[g].nome}</div>`).join('')}
    ${evo}
    ${itens && itens.length ? `<div class="info-itens">${itens.map(htmlItem).join('')}</div>` : ''}
    ${opcoes.vender ? `<button class="btn b-verm b-peq vender-btn" id="bVenderInfo">Vender por ${opcoes.vender} ${ico('moeda')} <span class="tecla">E</span></button>` : ''}
  `;
}

// ---------- topo ----------
const ICONE_RODADA = { pvp: 'espadas', pve: 'selvagem', carrossel: 'carrossel' };
const NOME_RODADA = { pvp: 'Batalha contra treinador', pve: 'Pokémon selvagens', carrossel: 'Carrossel' };

function renderTopo() {
  let pips = '';
  for (let r = 1; r <= rodadasNoEstagio(G.estagio); r++) {
    const cls = r < G.rodada ? 'passou' : r === G.rodada ? 'atual' : '';
    const lider = ehRodadaLider(G.estagio, r);
    pips += `<span class="pip ${cls}${lider ? ' lider' : ''}">${ico(lider ? 'insignia' : ICONE_RODADA[tipoRodada(G.estagio, r)])}</span>`;
  }
  $('estagio').innerHTML = `
    <div class="est-l"><div class="rot">Estágio</div><div class="est-n">${nomeRodada()}</div></div>
    <div class="est-r"><div class="pips">${pips}</div><div class="est-sub">${liderDaRodada() ? 'Líder de Ginásio' : NOME_RODADA[G.tipo] || ''}</div></div>`;

  const vs = $('vs');
  if (emLuta() || G.fase === 'resultado') {
    const c = G.combate;
    if (c && c.adversario) {
      vs.innerHTML = `<div class="rot">Contra</div><div class="vs-l"><img class="pix av" src="${retratoURL(c.adversario.avatar)}" alt="">
        <b>${c.adversario.nome}</b>${c.fantasma ? '<span class="fraco mini">(cópia)</span>' : ''}</div>`;
    } else if (c && c.lider) {
      vs.innerHTML = `<div class="rot">Líder de Ginásio</div><div class="vs-l"><img class="pix av" src="${retratoURL(c.lider.avatar)}" alt=""><b>${c.lider.nome}</b></div>`;
    } else {
      vs.innerHTML = `<div class="rot">Contra</div><div class="vs-l">${ico('selvagem')}<b>Pokémon selvagens</b></div>`;
    }
  } else {
    vs.innerHTML = `<div class="rot">Sua vida</div><div class="vs-l">${ico('vida')}<b class="vida-n">${G.eu.hp}</b></div>`;
  }
}

// ---------- sinergias ----------
function lksDoCampo() {
  if (G.combate && (emLuta() || G.fase === 'resultado')) {
    return G.combate.estado.unidades.filter(u => u.lado === 'jogador').map(u => u.lk);
  }
  return pecasNoTabuleiro(G.eu).map(e => e.p.lk);
}

function renderSinergias() {
  const lks = lksDoCampo();
  const sin = contarSinergias(lks);
  const el = $('sinergias');
  el.innerHTML = '';
  const lista = Object.entries(sin).sort((a, b) => (b[1].nivel - a[1].nivel) || (b[1].n - a[1].n));
  if (!lista.length) {
    el.innerHTML = '<p class="vazio">Coloque Pokémon no tabuleiro. Pokémon diferentes do mesmo tipo ativam bônus.</p>';
    return;
  }
  // grupos especiais (Iniciais, Aves Lendárias, Mew e Mewtwo) aparecem primeiro
  Object.entries(contarGrupos(lks)).forEach(([g, { n, nivel }]) => {
    const Gr = GRUPOS[g];
    const row = document.createElement('div');
    row.className = 'sin grupo' + (nivel >= 0 ? ' ativa nv2' : '');
    row.style.setProperty('--tc', Gr.cor);
    const marcos = Gr.niveis.map((lim, i) => `<span class="${n >= lim ? 'ok' : ''} ${i === nivel ? 'cur' : ''}">${lim}</span>`).join('<i>›</i>');
    row.innerHTML = `<div class="sin-ico">${ico('g-' + g)}</div><div class="sin-n">${n}</div>
      <div class="sin-txt"><b>${Gr.nome}</b><div class="marcos">${marcos}</div></div>`;
    dica(row, () => `<div class="tip-t">${ico('g-' + g)} ${Gr.nome}</div><p>${textoSinergia(g, nivel)}</p>
      <div class="tip-port">${Gr.membros.map(k => `<img class="pix ${lks.includes(k) ? '' : 'apagado'}" src="${retratoURL(LINHAS[k].formas[0][0])}" title="${LINHAS[k].formas[0][1]}" alt="">`).join('')}</div>`);
    el.appendChild(row);
  });
  lista.forEach(([t, { n, nivel }]) => {
    const T = TIPOS[t];
    const row = document.createElement('div');
    row.className = 'sin' + (nivel >= 0 ? ' ativa nv' + Math.min(2, nivel) : '');
    row.style.setProperty('--tc', T.cor);
    const marcos = T.niveis.map((lim, i) => `<span class="${n >= lim ? 'ok' : ''} ${i === nivel ? 'cur' : ''}">${lim}</span>`).join('<i>›</i>');
    row.innerHTML = `<div class="sin-ico">${ico(t)}</div><div class="sin-n">${n}</div>
      <div class="sin-txt"><b>${T.nome}</b><div class="marcos">${marcos}</div></div>`;
    dica(row, () => {
      const membros = (G.linhas || LINHA_KEYS).filter(k => LINHAS[k].tipos.includes(t));
      return `<div class="tip-t">${ico(t)} ${T.nome}</div><p>${textoSinergia(t, nivel)}</p>
        <div class="tip-port">${membros.map(k => `<img class="pix ${lksDoCampo().includes(k) ? '' : 'apagado'}" src="${retratoURL(LINHAS[k].formas[0][0])}" title="${LINHAS[k].formas[0][1]}" alt="">`).join('')}</div>`;
    });
    el.appendChild(row);
  });
}

// ---------- painel de informações ----------
function renderInfo() {
  const el = $('info');
  const h = UI.hover;
  const sel = pecaSel();
  let html = '';
  if (h && h.tipo === 'loja') {
    html = htmlInfo(h.lk, 1, []);
  } else if (h && h.tipo === 'unidade') {
    const u = h.u;
    html = htmlInfo(u.lk, u.star, u.itens, { hp: Math.max(0, Math.round(u.hp)), hpMax: u.hpMax });
  } else if (h && h.tipo === 'peca' && acharPeca(G.eu, h.uid)) {
    const p = acharPeca(G.eu, h.uid).p;
    html = htmlInfo(p.lk, p.star, p.itens);
  } else if (sel) {
    const pode = emPrep() || (emLuta() && sel.l.onde === 'banco');
    html = htmlInfo(sel.p.lk, sel.p.star, sel.p.itens, { vender: pode ? valorVenda(sel.p) : 0 });
  } else {
    html = `<div class="rot">Informações</div>
      <p class="vazio">Passe o mouse num Pokémon para ver status, habilidade e itens.</p>${typeof htmlElenco === 'function' ? htmlElenco() : ''}
      <div class="atalhos"><div><span class="tecla">D</span> atualizar loja</div><div><span class="tecla">F</span> comprar XP</div><div><span class="tecla">E</span> vender selecionado</div></div>${htmlMeusAumentos()}`;
  }
  el.innerHTML = html;
  const b = $('bVenderInfo');
  if (b) b.onclick = venderSelecionado;
}

// ---------- tabuleiro ----------
// Campo livre: clicar num ponto vazio leva o Pokémon selecionado até lá
// A área do seu lado e a faixa "Adversário" acompanham a câmera (2D ou 3D)
function posicionarLadoMeu() {
  const cantos = [[MEU_LADO.x0 - 0.5, MEU_LADO.y0 - 0.45], [MEU_LADO.x1 + 0.5, MEU_LADO.y0 - 0.45],
    [MEU_LADO.x0 - 0.5, MEU_LADO.y1 + 0.45], [MEU_LADO.x1 + 0.5, MEU_LADO.y1 + 0.45]].map(([x, y]) => telaDe(x, y));
  const x0 = Math.min(...cantos.map(c => c.x)), x1 = Math.max(...cantos.map(c => c.x));
  const y0 = Math.min(...cantos.map(c => c.y)), y1 = Math.max(...cantos.map(c => c.y));
  const lado = $('ladoMeu');
  lado.style.left = x0 + 'px';
  lado.style.top = y0 + 'px';
  lado.style.width = (x1 - x0) + 'px';
  lado.style.height = (y1 - y0) + 'px';
  $('faixaLado').style.top = (telaDe(0, 1.4).y) + 'px';
}

function montarCampo() {
  posicionarLadoMeu();
  $('tabuleiro').addEventListener('click', e => {
    if (e.target.closest('.unidade')) return;
    if (!pecaSel()) return;
    const p = pontoDoCampo(e.clientX, e.clientY);
    clicarLocal({ onde: 'ponto', x: p.x, y: p.y });
  });
}

function atualizarCenario() {
  montarCenario(paletaDoEstagio(G.estagio));
  posicionarLadoMeu();
  if (typeof MUNDO !== 'undefined' && MUNDO.ativo) MUNDO.cenario(paletaDoEstagio(G.estagio), cosmeticoEquipado('tabuleiro'));
}

function limparUnidades() {
  UI.els.forEach(el => el.remove());
  UI.els.clear();
  $('pops').innerHTML = '';
}

function criarElUnidade() {
  const d = document.createElement('div');
  d.innerHTML = `<div class="sombra"></div><div class="spr"></div>
    <div class="topo-u"><div class="estrelas"></div><div class="barra-hp"><i class="hp"></i><i class="esc"></i></div><div class="barra-mana"><i></i></div></div>
    <div class="itens-u"></div>`;
  return d;
}

// Unidades a desenhar: no preparo, as suas peças; na luta, as da simulação.
function unidadesVisiveis() {
  if (G.combate && (emLuta() || G.fase === 'resultado')) {
    return G.combate.estado.unidades.filter(u => u.vivo).map(u => ({ ...u, chave: u.uid, ref: u }));
  }
  return G.eu.campo.map(p => {
    const s = statusDe(p.lk, p.star, p.itens);
    const L = LINHAS[p.lk];
    return {
      chave: p.uid, uid: p.uid, lk: p.lk, star: p.star, id: L.formas[p.star - 1][0], nome: L.formas[p.star - 1][1],
      lado: 'jogador', x: p.x, y: p.y, hp: s.hp, hpMax: s.hp, escudo: 0, mana: s.mana, manaMax: L.hab ? s.manaMax : 0,
      itens: p.itens, dir: 0, atqTick: -99, danoTick: -99, castTick: -99, andouTick: -99, stun: 0, peca: true, shiny: !!p.shiny,
    };
  });
}

// As casas do seu lado, desenhadas no chão (aparecem no preparo; acendem ao arrastar)
function renderCasas(prep, mexendo) {
  let box = $('casas');
  if (!box) {
    box = document.createElement('div');
    box.id = 'casas';
    $('ladoMeu').insertAdjacentElement('afterend', box);
    CASAS.forEach(() => box.appendChild(document.createElement('i')));
  }
  box.classList.toggle('on', prep);
  box.classList.toggle('mexendo', prep && mexendo);
  if (!prep) return;
  const alvo = UI.press && UI.press.drag ? UI.casaAlvo : null;
  [...box.children].forEach((el, k) => {
    const s = CASAS[k], c = telaDe(s.x, s.y);
    const w = telaDe(s.x + 0.58, s.y).x - telaDe(s.x - 0.58, s.y).x;
    el.style.left = c.x + 'px';
    el.style.top = c.y + 'px';
    el.style.width = w + 'px';
    el.style.height = (w * 0.46) + 'px';
    el.className = (ocupanteDaCasa(G.eu, s) ? 'ocupada ' : '') + (s === alvo ? 'alvo' : '') + (s.r === 0 ? ' frente' : '');
  });
}

function renderTabuleiro() {
  const prep = emPrep();
  const sel = pecaSel();
  const arrastandoPeca = UI.press && UI.press.drag && UI.press.tipo === 'peca';
  $('ladoMeu').classList.toggle('on', !!(prep && (sel || arrastandoPeca)));
  $('ladoMeu').classList.toggle('prep', prep);
  $('faixaLado').classList.toggle('on', prep);
  $('unidades').classList.toggle('luta', !prep);

  renderCasas(prep, arrastandoPeca || !!sel);
  const tick = G.combate ? G.combate.estado.tick : 0;
  const vistos = new Set();
  unidadesVisiveis().forEach(u => {
    let el = UI.els.get(u.chave);
    if (!el) {
      el = criarElUnidade();
      UI.els.set(u.chave, el);
      $('unidades').appendChild(el);
      if (u.peca) {
        el.dataset.arrasta = 'peca';
        el.addEventListener('mouseenter', () => { UI.hover = { tipo: 'peca', uid: el.dataset.uid }; renderInfo(); });
      } else {
        el.addEventListener('mouseenter', () => { UI.hover = { tipo: 'unidade', u: el._u }; renderInfo(); });
      }
      el.addEventListener('mouseleave', () => { UI.hover = null; renderInfo(); });
    }
    vistos.add(u.chave);
    el._u = u.ref || u;
    const meu = u.lado === 'jogador';
    el.className = `unidade ${meu ? 'meu' : 'adv'}${u.shiny ? ' shiny' : ''}${u.star >= 4 ? ' mega' + (typeof ehMegaCustom === 'function' && ehMegaCustom(u.lk, u.star) ? ' mega-custom' : '') : ''}`;
    el.dataset.uid = u.uid;
    if (u.peca) el.dataset.alvo = `campo:${u.uid}`; else delete el.dataset.alvo;
    if (sel && sel.p.uid === u.uid) el.classList.add('sel');
    if (UI.brilho && Date.now() - (UI.brilho[u.uid] || 0) < 1500) el.classList.add('recem');
    if (u.stun > 0) el.classList.add('atordoado');
    if (tick - u.danoTick <= 1) el.classList.add('atingido');
    if (tick - u.castTick <= 4) el.classList.add('lancando');
    const c = telaDe(u.x, u.y);
    el.style.left = c.x + 'px';
    el.style.top = c.y + 'px';
    el.style.zIndex = 10 + Math.round(u.y * 20);
    const esc = escalaProf(u.y);
    el.style.setProperty('--esc', esc.toFixed(3));

    // sprite: ataque recém-feito usa a folha Attack; andando, a Walk
    const spr = el.querySelector('.spr');
    const atacando = !u.peca && tick - u.atqTick < 5;
    const andando = !u.peca && !atacando && tick - u.andouTick <= 1;
    const novoAtaque = atacando && el.dataset.atq !== String(u.atqTick);
    if (novoAtaque) el.dataset.atq = String(u.atqTick);
    aplicarSprite(spr, u.id, atacando ? 'Attack' : andando ? 'Walk' : 'Idle', u.dir, novoAtaque);
    // barras logo acima da cabeça (a altura muda de Pokémon para Pokémon)
    const hIdle = (ANIMS[u.id] && ANIMS[u.id].Idle ? ANIMS[u.id].Idle[1] : 40);
    el.querySelector('.topo-u').style.top = Math.round(PE_Y - hIdle * esc * 0.62 - 20) + 'px';

    el.querySelector('.estrelas').innerHTML = `<span class="st${u.star}">${estrelas(u.star)}</span>`;
    el.querySelector('.hp').style.width = Math.max(0, (u.hp / u.hpMax) * 100) + '%';
    el.querySelector('.esc').style.width = Math.min(100, ((u.escudo || 0) / u.hpMax) * 100) + '%';
    const mana = el.querySelector('.barra-mana');
    mana.style.display = u.manaMax ? '' : 'none';
    mana.querySelector('i').style.width = u.manaMax ? (u.mana / u.manaMax) * 100 + '%' : '0';
    const itensHtml = (u.itens || []).map(k => ico(k)).join('');
    const itensEl = el.querySelector('.itens-u');
    if (itensEl.dataset.v !== itensHtml) { itensEl.innerHTML = itensHtml; itensEl.dataset.v = itensHtml; }
  });
  UI.els.forEach((el, k) => { if (!vistos.has(k)) { el.remove(); UI.els.delete(k); } });

  if (G.combate && G.combate.estado.fx && G.combate.estado.fx.length) desenharEfeitos(G.combate.estado);

  // números de dano subindo
  if (G.combate && G.combate.estado.pops.length) {
    const box = $('pops');
    G.combate.estado.pops.forEach(p => {
      const d = document.createElement('div');
      d.className = 'pop ' + p.classe;
      d.textContent = p.texto;
      const c = telaDe(p.x, p.y);
      d.style.left = (c.x + (Math.random() * 30 - 15)) + 'px';
      d.style.top = (c.y - 80) + 'px';
      box.appendChild(d);
      setTimeout(() => d.remove(), p.classe === 'hab-nome' ? 1100 : 800);
    });
    G.combate.estado.pops = [];
  }
}

// ---------- efeitos visuais dos ataques e habilidades ----------
// Cada tipo tem o seu projétil e o seu impacto (bola de fogo, bolha, folha, raio...).
const SOM_TIPO = { fogo: 'fogo', agua: 'agua', planta: 'planta', psiquico: 'psiquico', eletrico: 'critico', gelo: 'agua', veneno: 'sugar',
  pedra: 'impacto', lutador: 'impacto', voador: 'corte', fantasma: 'psiquico', dragao: 'chamas', normal: 'impacto' };
let ultimoSomAtaque = 0;
function somAtaque(nome) {
  const t = performance.now();
  if (t - ultimoSomAtaque < 90) return;      // muitos ataques ao mesmo tempo: não vira barulho
  ultimoSomAtaque = t;
  tocar(nome);
}

function centroUnidade(estado, uid, xy) {
  const u = estado.unidades.find(v => v.uid === uid);
  const x = u ? u.x : xy && xy.x, y = u ? u.y : xy && xy.y;
  if (x === undefined) return null;
  const c = telaDe(x, y);
  return { x: c.x, y: c.y - 34 * escalaProf(y) / 2.2 };
}

function efeitoEm(classe, p, tipo, extra = {}, caixa) {
  const d = document.createElement('div');
  d.className = 'efx ' + classe + ' t-' + tipo;
  d.style.left = p.x + 'px';
  d.style.top = p.y + 'px';
  d.style.setProperty('--tc', TIPOS[tipo] ? TIPOS[tipo].cor : '#fff');
  Object.entries(extra).forEach(([k, v]) => d.style.setProperty(k, v));
  (caixa || $('fx')).appendChild(d);
  setTimeout(() => d.remove(), extra.dur || 700);
  return d;
}

// Projétil voando de a até b; no fim, o impacto
function projetil(a, b, tipo, grande, depois, caixa) {
  const d = efeitoEm('proj' + (grande ? ' grande' : ''), a, tipo, { dur: 600 }, caixa);
  const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  d.style.setProperty('--ang', ang + 'deg');
  const tempo = Math.min(320, 120 + Math.hypot(b.x - a.x, b.y - a.y) * 0.6);
  d.style.transition = `left ${tempo}ms linear, top ${tempo}ms linear`;
  requestAnimationFrame(() => requestAnimationFrame(() => { d.style.left = b.x + 'px'; d.style.top = b.y + 'px'; }));
  setTimeout(() => { d.remove(); efeitoEm('impacto' + (grande ? ' grande' : ''), b, tipo, {}, caixa); if (depois) depois(); }, tempo);
}

function tremer() {
  const t = $('tabuleiro');
  t.classList.remove('treme'); void t.offsetWidth; t.classList.add('treme');
}

function desenharEfeitos(estado) {
  const lista = estado.fx.splice(0);
  if (lista.length > 40) lista.splice(0, lista.length - 40);
  lista.forEach(ev => {
    const a = centroUnidade(estado, ev.de);
    const b = ev.para ? centroUnidade(estado, ev.para, ev) : ev.x !== undefined ? centroUnidade(estado, null, ev) : null;
    if (ev.t === 'tiro' && a && b) { projetil(a, b, ev.tipo, false); somAtaque('carta'); return; }
    if (ev.t === 'golpe' && b) { efeitoEm('corte', b, ev.tipo, { '--rot': (Math.random() * 60 - 30) + 'deg' }); somAtaque('corte'); return; }
    if (ev.t === 'raio' && a && b) {
      const d = efeitoEm('feixe', a, 'eletrico', { dur: 450 });
      d.style.width = Math.hypot(b.x - a.x, b.y - a.y) + 'px';
      d.style.setProperty('--ang', Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 'deg');
      tocar('critico');
      return;
    }
    if (['teleporte', 'voo', 'investida', 'cavar', 'surfar', 'giro', 'levitar'].includes(ev.t)) { coreografia(ev); return; }
    if (ev.t === 'mega') {   // um Mega entra na luta
      const p = a || centroUnidade(estado, ev.de);
      anunciar(ev.nome + '!', 'mega');
      tocar('evolucao');
      if (p) { efeitoEm('onda', p, ev.tipo, { '--r': '170px', dur: 900 }); efeitoEm('explosao', p, 'psiquico', { dur: 600 }); }
      return;
    }
    if (ev.t === 'lider') {   // golpe especial do Líder de Ginásio
      anunciar(ev.nome + '!', 'lider');
      tocar('chefe'); tremer();
      ev.alvos.forEach((uid, k) => setTimeout(() => {
        const p = centroUnidade(estado, uid);
        if (p) { efeitoEm('explosao', p, ev.tipo, { dur: 700 }); efeitoEm('onda', p, ev.tipo, { '--r': '90px', dur: 600 }); }
      }, k * 120));
      return;
    }
    if (ev.t !== 'hab') return;
    tocar(SOM_TIPO[ev.tipo] || 'impacto');
    switch (ev.hab) {
      case 'area':
        if (a && b) projetil(a, b, ev.tipo, true, () => {
          efeitoEm('onda', b, ev.tipo, { '--r': (ev.raio * 1.3 * SX * 2) + 'px', dur: 800 });
          tremer();
        });
        break;
      case 'golpe':
        if (a && b) projetil(a, b, ev.tipo, true, () => efeitoEm('explosao', b, ev.tipo, { dur: 650 }));
        break;
      case 'atordoa':
        if (a && b) projetil(a, b, ev.tipo, true, () => {
          efeitoEm('explosao', b, ev.tipo, { dur: 650 });
          if (ev.raio > 1 || estado.unidades.length) efeitoEm('tonto', { x: b.x, y: b.y - 30 }, ev.tipo, { dur: 1300 });
        });
        break;
      case 'dreno':
        if (a && b) {
          efeitoEm('explosao', b, ev.tipo, { dur: 600 });
          for (let i = 0; i < 3; i++) setTimeout(() => projetil(b, a, 'planta', false), 120 + i * 110);
        }
        break;
      case 'escudo': if (b) efeitoEm('bolha', b, ev.tipo, { dur: 1400 }); break;
      case 'cura': if (b) efeitoEm('brilho-cura', b, 'planta', { dur: 1200 }); break;
      case 'multi':
        (ev.alvos || []).forEach((al, i) => setTimeout(() => {
          const p = centroUnidade(estado, al.uid, al);
          if (p) { efeitoEm('raio-ceu', p, ev.tipo, { dur: 600 }); tremer(); }
        }, i * 140));
        break;
    }
  });
}

// Coreografia antes da habilidade: some e reaparece, voa e mergulha, ou avança em disparada
function coreografia(ev) {
  const el = UI.els.get(ev.de);
  const a = telaDe(ev.x0, ev.y0), b = telaDe(ev.x1, ev.y1);
  const pA = { x: a.x, y: a.y - 30 }, pB = { x: b.x, y: b.y - 30 };
  if (ev.t === 'teleporte') {
    tocar('psiquico');
    efeitoEm('fumaca', pA, ev.tipo, { dur: 700 });
    if (el) {
      el.style.transition = 'none';                       // nada de deslizar: ele some e reaparece
      el.classList.remove('surge'); void el.offsetWidth; el.classList.add('surge');
      requestAnimationFrame(() => { el.style.transition = ''; });
    }
    setTimeout(() => { efeitoEm('fumaca', pB, ev.tipo, { dur: 700 }); efeitoEm('anel-surge', pB, ev.tipo, { dur: 600 }); }, 120);
    return;
  }
  if (ev.t === 'voo') {
    tocar('lancar');
    if (el) {
      el.style.transition = 'left .55s cubic-bezier(.5,0,.3,1), top .55s cubic-bezier(.5,0,.3,1)';
      el.classList.remove('voando'); void el.offsetWidth; el.classList.add('voando');
      setTimeout(() => { el.style.transition = ''; }, 600);
    }
    efeitoEm('rajada', pA, ev.tipo, { dur: 600 });
    setTimeout(() => { efeitoEm('poeira', { x: b.x, y: b.y }, ev.tipo, { dur: 600 }); tremer(); tocar('impacto', true); }, 560);
    return;
  }
  const animar = (classe, transicao, ms) => {
    if (!el) return;
    el.style.transition = transicao;
    el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe);
    setTimeout(() => { el.style.transition = ''; el.classList.remove(classe); }, ms);
  };
  if (ev.t === 'cavar') {
    tocar('rasgar');
    efeitoEm('terra', { x: a.x, y: a.y }, ev.tipo, { dur: 700 });
    animar('cava', 'left .45s linear .2s, top .45s linear .2s', 900);
    setTimeout(() => { efeitoEm('pedras', { x: b.x, y: b.y }, 'pedra', { dur: 700 }); tremer(); tocar('impacto', true); }, 650);
    return;
  }
  if (ev.t === 'surfar') {
    tocar('agua');
    animar('surfa', 'left .4s ease-in-out, top .4s ease-in-out', 500);
    const onda = efeitoEm('onda-surf', pA, 'agua', { dur: 550 });
    onda.style.width = Math.hypot(pB.x - pA.x, pB.y - pA.y) + 40 + 'px';
    onda.style.setProperty('--ang', Math.atan2(pB.y - pA.y, pB.x - pA.x) * 180 / Math.PI + 'deg');
    setTimeout(() => efeitoEm('respingo', pB, 'agua', { dur: 600 }), 380);
    return;
  }
  if (ev.t === 'giro') {
    tocar('corte');
    animar('gira', 'left .3s ease-in, top .3s ease-in', 420);
    setTimeout(() => efeitoEm('impacto grande', pB, ev.tipo, { dur: 400 }), 300);
    return;
  }
  if (ev.t === 'levitar') {
    tocar('psiquico');
    const alvoEl = UI.els.get(ev.para);
    if (alvoEl) { alvoEl.classList.remove('levita'); void alvoEl.offsetWidth; alvoEl.classList.add('levita'); setTimeout(() => alvoEl.classList.remove('levita'), 1500); }
    const pa = telaDe(ev.xa, ev.ya);
    efeitoEm('aura-psi', { x: pa.x, y: pa.y - 30 }, 'psiquico', { dur: 1400 });
    return;
  }
  // investida
  tocar('corte');
  if (el) {
    el.style.transition = 'left .22s ease-in, top .22s ease-in';
    el.classList.remove('dispara'); void el.offsetWidth; el.classList.add('dispara');
    setTimeout(() => { el.style.transition = ''; }, 260);
  }
  const rastro = efeitoEm('rastro', pA, ev.tipo, { dur: 400 });
  rastro.style.width = Math.hypot(pB.x - pA.x, pB.y - pA.y) + 'px';
  rastro.style.setProperty('--ang', Math.atan2(pB.y - pA.y, pB.x - pA.x) * 180 / Math.PI + 'deg');
  setTimeout(() => efeitoEm('poeira', { x: b.x, y: b.y }, ev.tipo, { dur: 500 }), 220);
}

// ---------- banco ----------
function renderBanco() {
  const el = $('banco');
  el.innerHTML = '';
  const sel = pecaSel();
  G.eu.banco.forEach((p, i) => {
    const s = document.createElement('div');
    s.className = 'slot';
    s.dataset.alvo = `banco:${i}`;
    if (sel && sel.l.onde === 'banco' && sel.l.i === i) s.classList.add('sel');
    if (p) {
      const L = LINHAS[p.lk];
      const recem = UI.brilho && Date.now() - (UI.brilho[p.uid] || 0) < 1500 ? ' recem' : '';
      // quem acabou de chegar ao banco entra pulando
      const chegou = UI.bancoVistos && !UI.bancoVistos.has(p.uid) ? ' chegou' : '';
      s.classList.add('ocupado', 't-' + L.tipos[0]);
      s.innerHTML = `<div class="peca-banco t-${L.tipos[0]}${recem}${chegou}${p.shiny ? ' shiny' : ''}${p.star >= 4 ? ' mega' + (typeof ehMegaCustom === 'function' && ehMegaCustom(p.lk, p.star) ? ' mega-custom' : '') : ''}" data-arrasta="peca" data-uid="${p.uid}" data-alvo="banco:${i}" data-id="${L.formas[p.star - 1][0]}">
        <div class="pb-ator"><div class="sombra"></div><div class="spr"></div></div>
        <span class="st st${p.star}">${estrelas(p.star)}</span>
        <div class="itens-u">${p.itens.map(k => ico(k)).join('')}</div></div>`;
      aplicarSprite(s.querySelector('.spr'), L.formas[p.star - 1][0], 'Idle', i % 2 ? 7 : 1);
      const pb = s.querySelector('.peca-banco');
      pb.addEventListener('mouseenter', () => { UI.hover = { tipo: 'peca', uid: p.uid }; renderInfo(); });
      pb.addEventListener('mouseleave', () => { UI.hover = null; renderInfo(); });
    } else {
      s.addEventListener('click', () => clicarLocal({ onde: 'banco', i }));
    }
    el.appendChild(s);
  });
  const n = G.eu.banco.filter(Boolean).length;
  $('bancoInfo').textContent = `${n}/${BANCO_SLOTS}`;
  UI.bancoVistos = new Set(G.eu.banco.filter(Boolean).map(p => p.uid));
}

// ---------- vida no banco (como o acampamento do Pokélatro) ----------
// Os Pokémon do banco dão uns passos, conversam com o vizinho, pulam e cochilam.
const BALOES = { amor: '♥', nota: '♪', susto: '!', duvida: '?', sono: 'Zz', festa: '★' };
function balao(pb, tipo, ms = 1800) {
  pb.querySelector('.bal')?.remove();
  const b = document.createElement('b');
  b.className = 'bal b-' + tipo;
  b.textContent = BALOES[tipo];
  pb.appendChild(b);
  setTimeout(() => b.remove(), ms);
}
function virarNoBanco(pb, row, anim = 'Idle') {
  const spr = pb.querySelector('.spr');
  if (spr) aplicarSprite(spr, +pb.dataset.id, anim, row);
}
function pularNoBanco(pb) {
  const a = pb.querySelector('.pb-ator');
  if (!a) return;
  a.classList.remove('pulo'); void a.offsetWidth; a.classList.add('pulo');
}
const ocupadoBanco = (pb) => +pb.dataset.ate > performance.now();
const ocuparBanco = (pb, ms) => { pb.dataset.ate = performance.now() + ms; };

function vidaBanco() {
  if (document.hidden || (UI.press && UI.press.drag)) return;
  const todos = [...document.querySelectorAll('#banco .peca-banco')];
  const livres = todos.filter(pb => !ocupadoBanco(pb));
  if (!livres.length) return;
  const a = livres[Math.floor(Math.random() * livres.length)];
  const q = Math.random();
  if (q < 0.35) {          // dá uns passos para um lado
    const de = +a.dataset.dx || 0;
    const para = Math.max(-16, Math.min(16, de + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 10)));
    const dir = para > de ? 1 : -1;
    ocuparBanco(a, 1500);
    virarNoBanco(a, dir > 0 ? 2 : 6, 'Walk');
    a.dataset.dx = para;
    a.querySelector('.pb-ator').style.translate = `${para.toFixed(0)}px 0`;
    setTimeout(() => { if (a.isConnected) virarNoBanco(a, dir > 0 ? 1 : 7); }, 1200);
  } else if (q < 0.62) {   // conversa com o vizinho: os dois se viram e trocam balões
    const i = todos.indexOf(a);
    const b = [todos[i + 1], todos[i - 1]].find(x => x && !ocupadoBanco(x));
    if (!b) { pularNoBanco(a); balao(a, 'nota', 1400); return; }
    const [esq, dir] = todos.indexOf(b) > i ? [a, b] : [b, a];
    ocuparBanco(esq, 2600); ocuparBanco(dir, 2600);
    virarNoBanco(esq, 2); virarNoBanco(dir, 6);
    const fala = [['amor', 'amor'], ['nota', 'nota'], ['duvida', 'susto'], ['susto', 'festa']][Math.floor(Math.random() * 4)];
    balao(esq, fala[0], 1500);
    setTimeout(() => { if (dir.isConnected) { balao(dir, fala[1], 1500); pularNoBanco(dir); } }, 700);
    setTimeout(() => { if (esq.isConnected) virarNoBanco(esq, 1); if (dir.isConnected) virarNoBanco(dir, 7); }, 2500);
  } else if (q < 0.85) {   // pulinho de alegria
    ocuparBanco(a, 900); pularNoBanco(a);
    if (Math.random() < 0.5) balao(a, 'nota', 1200);
  } else {                 // cochilo
    ocuparBanco(a, 5000);
    a.classList.add('dorme');
    balao(a, 'sono', 4800);
    setTimeout(() => {
      if (!a.isConnected) return;
      a.classList.remove('dorme');
      if (Math.random() < 0.5) { balao(a, 'susto', 900); pularNoBanco(a); }
    }, 4800);
  }
}
setInterval(vidaBanco, 1300);

// ---------- aviso de evolução ao lado do retrato do treinador ----------
UI.avisoAte = {};
function mostrarAvisos() {
  if (!G.avisos.length) return;
  const lista = G.avisos.splice(0);
  let atraso = 0;
  lista.forEach(av => {
    const agora = performance.now();
    const quando = Math.max(agora + atraso, UI.avisoAte[av.id] || 0);
    UI.avisoAte[av.id] = quando + 2600;
    atraso += 350;
    setTimeout(() => criarAviso(av), quando - agora);
  });
}
function criarAviso(av) {
  const linha = document.querySelector(`#lobby .tr[data-id="${CSS.escape(av.id)}"]`);
  if (!linha) return;
  const r = linha.getBoundingClientRect();
  const p = noPalco(r.left, r.top + r.height / 2);
  const P = G.jogadores.find(j => j.id === av.id);
  const muda = av.de[0] !== av.para[0];
  const d = document.createElement('div');
  d.className = 'aviso-evo' + (P && P.humano ? ' meu' : '');
  d.innerHTML = `
    <div class="ae-arte"><img class="pix" src="${retratoURL(av.para[0])}" alt=""></div>
    <div class="ae-txt"><div class="ae-quem">${P ? P.nome : ''}</div>
      <div><b>${av.para[1]}</b> <span class="st st${av.star}">${estrelas(av.star)}</span></div>
      <div class="ae-sub">${muda ? `evoluiu de ${av.de[1]}!` : 'ficou mais forte!'}</div></div>`;
  d.style.top = p.y + 'px';
  d.style.right = ((UI.largura || 1600) - p.x + 12) + 'px';
  $('notifs').appendChild(d);
  linha.classList.remove('evoluiu'); void linha.offsetWidth; linha.classList.add('evoluiu');
  setTimeout(() => d.classList.add('sai'), 2900);
  setTimeout(() => d.remove(), 3300);
}

// ---------- nível, loja ----------
function renderNivel() {
  const P = G.eu;
  const max = P.nivel >= NIVEL_MAX;
  const need = NIVEIS[P.nivel].xp;
  $('nivelBox').innerHTML = `
    <div class="nv-topo"><div class="ficha f-nivel">${ico('nivel')}</div><div><div class="rot">Nível</div><div class="nv-n">${P.nivel}</div></div>
      <div class="campo"><div class="rot">Campo</div><b class="${contarTabuleiro(P) > P.nivel ? 'm' : ''}">${contarTabuleiro(P)}/${P.nivel}</b></div></div>
    <div class="xp"><i style="width:${max ? 100 : (P.xp / need) * 100}%"></i><span>${max ? 'MÁX' : `${P.xp}/${need} XP`}</span></div>
    <button class="btn b-roxo b-peq" id="bXP" ${max ? 'disabled' : ''}>Comprar XP (${custoXP()}) <span class="tecla">F</span></button>`;
  $('bXP').onclick = acaoXP;
}

function renderLoja() {
  const P = G.eu;
  $('odds').innerHTML = NIVEIS[P.nivel].odds.map((o, i) => `<span class="odd c${i + 1}">${o}%</span>`).join('');
  const el = $('loja');
  el.innerHTML = '';
  P.loja.forEach((lk, i) => {
    const c = document.createElement('button');
    if (!lk) {
      c.className = 'carta-loja vazia';
      c.disabled = true;
      el.appendChild(c);
      return;
    }
    const L = LINHAS[lk];
    const evolui = podeFundirComprando(P, lk);
    const travada = P.travas[i];
    const shiny = P.lojaShiny && P.lojaShiny[i];
    c.className = `carta-loja c${L.custo} t-${L.tipos[0]}${P.ouro < L.custo ? ' cara' : ''}${evolui ? ' evolui' : ''}${travada ? ' travada' : ''}${shiny ? ' shiny' : ''}`;
    c.innerHTML = `
      <div class="cl-arte"><img class="pix" src="${retratoURL(L.formas[0][0])}" alt=""></div>
      <div class="cl-nome">${L.formas[0][1]}</div>
      <div class="cl-tipos">${L.tipos.map(t => `<span>${ico(t)}${TIPOS[t].nome}</span>`).join('')}</div>
      <div class="moeda-custo c${L.custo}">${L.custo}</div>
      <span class="cl-trava" title="${travada ? 'Destravar' : 'Travar: continua na loja ao atualizar'}">${ico('cadeado')}</span>
      ${evolui ? '<div class="cl-evo">Evolui!</div>' : ''}${shiny ? '<div class="cl-shiny">✦ Brilhante</div>' : ''}
      ${ehLenda(lk) ? '<div class="cl-lenda" title="Lendário: já chega com 2★">★★</div>' : ''}`;
    c.addEventListener('click', (e) => {
      if (e.target.closest('.cl-trava')) { travarCarta(P, i); renderLoja(); return; }
      acaoComprar(i);
    });
    c.addEventListener('contextmenu', (e) => { e.preventDefault(); travarCarta(P, i); renderLoja(); });
    c.addEventListener('mouseenter', () => { UI.hover = { tipo: 'loja', lk }; renderInfo(); });
    c.addEventListener('mouseleave', () => { UI.hover = null; renderInfo(); });
    el.appendChild(c);
  });
}

// ---------- lobby ----------
function renderLobby() {
  const el = $('lobby');
  el.innerHTML = '';
  const adv = G.combate && (emLuta() || G.fase === 'resultado') ? G.combate.adversario : null;
  const lista = G.jogadores.slice().sort((a, b) => (b.vivo - a.vivo) || (b.hp - a.hp) || ((a.colocacao || 9) - (b.colocacao || 9)));
  lista.forEach(P => {
    const r = document.createElement('div');
    r.className = 'tr' + (P.humano ? ' eu' : '') + (P === adv ? ' adv' : '') + (P.vivo ? '' : ' fora');
    r.dataset.id = P.id;
    r.addEventListener('click', () => {
      if (!$('modal').classList.contains('hidden')) return;
      tocar('selecionar');
      verTabuleiro(P);
    });
    const seq = P.seq >= 2 ? `<span class="seq v">${ico('espadas')}${P.seq}</span>` : P.seq <= -2 ? `<span class="seq d">${ico('vida')}${-P.seq}</span>` : '';
    r.innerHTML = `<img class="pix av" src="${retratoURL(P.avatar)}" alt="">
      <div class="tr-m"><div class="tr-n"><b>${P.nome}</b>${seq}${P.insignias && P.insignias.length ? `<span class="tr-ins">${ico('insignia')}${P.insignias.length}</span>` : ''}</div>
      <div class="tr-hp"><i style="width:${Math.max(0, P.hp) / (P.hpMax || VIDA_INICIAL) * 100}%"></i></div></div>
      <div class="tr-v">${P.vivo ? P.hp : P.colocacao + 'º'}</div>`;
    dica(r, () => {
      const time = pecasNoTabuleiro(P).map(e => e.p);
      return `<div class="tip-t">${P.nome}</div>
        <p>Nível ${P.nivel} · ${P.vivo ? P.hp + ' de vida' : 'eliminado em ' + P.colocacao + 'º'}${P.ultimo ? '<br>' + P.ultimo : ''}</p>
        <div class="tip-port">${time.map(p => `<img class="pix" src="${retratoURL(LINHAS[p.lk].formas[p.star - 1][0])}" alt=""><span class="st st${p.star}">${estrelas(p.star)}</span>`).join('') || '<span class="fraco">sem time</span>'}</div>`;
    });
    el.appendChild(r);
  });
  $('vivosInfo').textContent = `${vivosLobby().length} vivos`;
}

// ---------- ver o time de outro treinador ----------
// Mostra a "foto" tirada no começo da última luta (não é em tempo real).
function verTabuleiro(P) {
  const f = P.foto;
  const A = artesCena(paletaDoEstagio(G.estagio));
  let corpo;
  if (!f || !f.campo.length) {
    corpo = `<p class="fraco">${P.nome} ainda não lutou nesta partida. O time aparece aqui depois da primeira luta.</p>`;
  } else {
    // o campo inteiro do treinador (o lado de baixo, sem espelhar), em miniatura
    const W = 620, H = 300;
    const px = (x) => 30 + (x / MUNDO_L) * (W - 60);
    const py = (y) => 40 + ((y - MEU_LADO.y0 + 0.5) / (MEU_LADO.y1 - MEU_LADO.y0 + 1)) * (H - 70);
    const unidades = f.campo.slice().sort((a, b) => a.y - b.y).map(p => {
      const L = LINHAS[p.lk];
      const id = L.formas[p.star - 1][0];
      return `<div class="vt-u" style="left:${px(p.x)}px;top:${py(p.y)}px;z-index:${Math.round(p.y * 10)}" data-id="${id}">
        <div class="sombra"></div><div class="spr" data-sid="${id}"></div>
        <div class="vt-st st${p.star}">${estrelas(p.star)}</div>
        <div class="vt-itens">${p.itens.map(k => ico(k)).join('')}</div></div>`;
    }).join('');
    const sin = contarSinergias(f.campo.map(p => ({ lk: p.lk, tipos: tiposCom(p.lk, p.itens) })));
    const gr = contarGrupos(f.campo.map(p => p.lk));
    const chips = [
      ...Object.entries(gr).filter(([, v]) => v.nivel >= 0).map(([g, v]) => `<span class="vt-chip" style="--tc:${GRUPOS[g].cor}">${ico('g-' + g)} ${GRUPOS[g].nome}</span>`),
      ...Object.entries(sin).sort((a, b) => b[1].n - a[1].n).map(([t, v]) => `<span class="vt-chip ${v.nivel >= 0 ? 'on' : ''}" style="--tc:${TIPOS[t].cor}">${ico(t)} ${v.n} ${TIPOS[t].nome}</span>`),
    ].join('');
    corpo = `
      <div class="vt-campo" style="width:${W}px;height:${H}px;background-image:url(${A.fundo})">${unidades}</div>
      <div class="vt-chips">${chips}</div>`;
  }
  abrirModal(`
    <h2 class="fita fita-grande">Time de ${P.nome}</h2>
    <div class="vt-topo"><img class="pix av" src="${retratoURL(P.avatar)}" alt="">
      <div>${ico('vida')} <b>${P.vivo ? P.hp : 0}</b> de vida · Nível ${f ? f.nivel : P.nivel}${P.ultimo ? ' · ' + P.ultimo : ''}</div></div>
    <p class="fraco mini">${f ? `Como estava antes da luta ${f.rodada} (não mostra mudanças feitas depois).` : ''}</p>
    ${corpo}
    <button class="btn b-grande" id="bFecharVt">Fechar</button>`, 'modal-medio');
  document.querySelectorAll('.vt-u .spr').forEach(s => aplicarSprite(s, +s.dataset.sid, 'Idle', 0));
  $('bFecharVt').onclick = () => { tocar('desselecionar'); fecharModal(); };
}

// ---------- itens ----------
function renderItens() {
  const el = $('itens');
  el.innerHTML = '';
  if (!G.eu.itens.length) {
    el.innerHTML = '<p class="vazio">Vença os Pokémon selvagens e o carrossel para ganhar componentes. Dois no mesmo Pokémon viram um item completo.</p>';
    return;
  }
  G.eu.itens.forEach((k, i) => {
    const d = document.createElement('div');
    d.className = 'item' + (UI.sel && UI.sel.tipo === 'item' && UI.sel.idx === i ? ' sel' : '');
    d.dataset.arrasta = 'item';
    d.dataset.idx = i;
    d.innerHTML = ico(k, 'ico-item');
    dica(d, () => {
      let extra = '';
      if (ehComponente(k)) {
        extra = '<div class="tip-rec"><div class="rot">Combina com</div>' + COMPONENTE_KEYS.map(o => {
          const c = chaveItem(k, o);
          return `<div class="rec">${ico(o)} + ${ico(k)} = ${ico(c)} <b>${ITENS[c].nome}</b></div>`;
        }).join('') + '</div>';
      }
      return htmlItem(k) + extra;
    });
    el.appendChild(d);
  });
}

// ---------- ações ----------
function renderAcoes() {
  const P = G.eu;
  const r = renda(P);
  $('ouroBox').innerHTML = `<div class="ficha">${ico('moeda')}</div><div><div class="rot">Ouro</div><div class="ouro-n">${P.ouro}</div></div>
    <div class="renda"><div>Juros <b>+${r.juros}</b></div><div>Sequência <b>+${r.seq}</b></div><div>Próxima renda <b class="g">+${r.total}</b></div></div>`;
  const bA = $('bAtualizar');
  bA.innerHTML = G.eu.gratis > 0 ? `Atualizar (grátis) <span class="tecla">D</span>` : `Atualizar (${CUSTO_ATUALIZAR}) <span class="tecla">D</span>`;
  bA.disabled = !(emPrep() || emLuta());
  const bT = $('bTravar');
  bT.textContent = P.travada ? 'Destravar' : 'Travar loja';
  bT.classList.toggle('b-ouro', P.travada);
  const bL = $('bLutar');
  bL.disabled = !(emPrep() || emLuta());
  bL.textContent = emLuta() ? 'Pular luta' : liderDaRodada() ? `Desafiar ${liderDaRodada().nome}!` : G.tipo === 'pve' ? (G.modo === 'liga' && G.estagio >= 2 ? 'Enfrentar treinador!' : 'Enfrentar selvagens!') : 'Lutar!';
  bL.classList.toggle('pular', emLuta());
}

// ---------- parceiro (cosmético): fica no canto do seu campo e reage às jogadas ----------
function montarParceiro() {
  const el = $('parceiro');
  const id = itemCosmetico('parceiro', cosmeticoEquipado('parceiro')).poke;
  if (el.dataset.id === String(id)) return;
  el.dataset.id = id;
  el.innerHTML = '<div class="sombra"></div><div class="spr"></div>';
  aplicarSprite(el.querySelector('.spr'), id, 'Idle', 3);
  el.onclick = () => { tocar('selecionar'); reagirParceiro('amor'); };
}
function reagirParceiro(tipo) {
  const el = $('parceiro');
  if (!el || !el.firstChild) return;
  el.classList.remove('pula', 'triste'); void el.offsetWidth;
  el.classList.add(tipo === 'susto' ? 'triste' : 'pula');
  balao(el, tipo, 1500);
}

function renderTudo() {
  atualizarCenario();
  montarParceiro();
  renderTopo();
  renderSinergias();
  renderInfo();
  renderTabuleiro();
  renderBanco();
  renderNivel();
  renderLoja();
  renderLobby();
  renderItens();
  renderAcoes();
  if (G.evolucoes.length) tocarEvolucoes();
  mostrarAvisos();
}

// ---------- animação de evolução (como nos jogos de Pokémon) ----------
// A silhueta branca pisca entre a forma antiga e a nova, cada vez mais rápido,
// vem um clarão e a nova forma aparece colorida com brilhos.
function tocarEvolucoes() {
  if (UI.evoluindo) return;
  const ev = G.evolucoes.shift();
  if (!ev) return;
  UI.evoluindo = true;
  UI.brilho = UI.brilho || {};
  const muda = ev.de[0] !== ev.para[0];
  const box = document.createElement('div');
  box.className = 'evo-cena' + (muda ? '' : ' so-estrela') + (ev.mega ? ' mega-evo' + (ev.de[0] === ev.para[0] ? ' mega-custom' : '') : '');
  const raios = '<div class="evo-raios"></div>';
  const brilhos = Array.from({ length: 14 }, (_, k) => `<i class="evo-brilho" style="--a:${k * 360 / 14}deg;--d:${0.05 * (k % 4)}s"></i>`).join('');
  box.innerHTML = `${raios}
    <div class="evo-palco">
      <div class="spr evo-de"></div>
      <div class="spr evo-para"></div>
      ${brilhos}
    </div>
    <div class="evo-flash"></div>
    <div class="evo-txt">${ev.mega ? `<b>${ev.de[1]}</b> Mega Evoluiu para <b>${ev.para[1]}</b>!` : muda
      ? `<b>${ev.de[1]}</b> evoluiu para <b>${ev.para[1]}</b>!`
      : `<b>${ev.para[1]}</b> ficou mais forte!`}<div class="st st${ev.star}">${estrelas(ev.star)}</div></div>`;
  aplicarSprite(box.querySelector('.evo-de'), ev.de[0], 'Idle', 0);
  aplicarSprite(box.querySelector('.evo-para'), ev.para[0], 'Idle', 0);
  $('tabuleiro').appendChild(box);
  const dur = muda ? 3600 : 2000;
  setTimeout(() => {
    UI.brilho[ev.uid] = Date.now();
    box.classList.add('sai');
    setTimeout(() => {
      box.remove();
      UI.evoluindo = false;
      renderTabuleiro();
      renderBanco();
      tocarEvolucoes();
    }, 350);
  }, dur);
}

// ---------- ações do jogador ----------
function podeMexer(l) {
  if (emPrep()) return true;
  if (emLuta()) return l.onde === 'banco';
  return false;
}

function acaoComprar(i) {
  if (!(emPrep() || emLuta())) return;
  const r = comprar(G.eu, i);
  if (r.erro) return aviso(r.erro);
  tocar(r.msgs && r.msgs.length ? 'evolucao' : 'comprar');
  renderTudo();
  reagirParceiro(r.msgs && r.msgs.length ? 'festa' : 'nota');
}

function acaoAtualizar() {
  if (!(emPrep() || emLuta())) return;
  const err = atualizarLoja(G.eu);
  if (err) aviso(err); else tocar('abrir');
  renderTudo();
}

function acaoXP() {
  if (!(emPrep() || emLuta())) return;
  const nivelAntes = G.eu.nivel;
  const err = comprarXP(G.eu);
  if (err) aviso(err); else tocar('fichas');
  if (G.eu.nivel > nivelAntes) { tocar('nivel'); avisoBom(`Nível ${G.eu.nivel}! Agora cabem ${G.eu.nivel} Pokémon em campo.`); }
  renderTudo();
}

function venderSelecionado() {
  const s = pecaSel();
  if (!s) return;
  if (!podeMexer(s.l)) return aviso('Durante a luta, só dá para vender do banco.');
  const v = vender(G.eu, s.l);
  UI.sel = null;
  tocar('moeda');
  avisoBom(`Vendido por ${v} de ouro.`);
  renderTudo();
}

// aviso sem o som de erro
function avisoBom(msg) {
  const el = $('aviso');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => el.classList.remove('on'), 2200);
}

function clicarLocal(l) {
  const s = pecaSel();
  if (!s) return;
  if (!podeMexer(s.l) || !podeMexer(l)) return aviso('Durante a luta, só o banco pode ser mexido.');
  aviso(mover(G.eu, s.l, l));
  UI.sel = null;
  renderTudo();
}

function clicarPeca(uid) {
  const achado = acharPeca(G.eu, uid);
  if (!achado) return;
  if (UI.sel && UI.sel.tipo === 'item') {
    if (!podeMexer(achado.l)) return aviso('Durante a luta, só dá para equipar no banco.');
    aviso(equipar(G.eu, UI.sel.idx, uid));
    UI.sel = null;
    renderTudo();
    return;
  }
  const s = pecaSel();
  if (s && s.p.uid === uid) { UI.sel = null; renderTudo(); return; }
  if (s) { clicarLocal(achado.l); return; }
  UI.sel = { tipo: 'peca', uid };
  renderTudo();
}

// ---------- arrastar e soltar ----------
function alvoSob(cx, cy, attr) {
  return document.elementsFromPoint(cx, cy).find(e => e.dataset && e.dataset[attr] !== undefined && !e.classList.contains('fantasma'));
}

function iniciarArrasto(e) {
  const pr = UI.press;
  let fonte;
  if (pr.tipo === 'peca') {
    const achado = acharPeca(G.eu, pr.uid);
    if (!achado || !podeMexer(achado.l)) return false;
    fonte = pr.el.querySelector('.spr');
    $('zonaVenda').classList.add('on');
    $('zonaVenda').textContent = `Solte aqui para vender por ${valorVenda(achado.p)} de ouro`;
  } else {
    fonte = pr.el.querySelector('img');
  }
  const g = fonte.cloneNode(true);
  g.classList.add('fantasma');
  g.style.position = 'absolute';
  g.style.pointerEvents = 'none';
  g.style.zIndex = 999;
  if (pr.tipo === 'peca') {
    g.style.left = '0'; g.style.top = '0';
    g.style.transform = `translate(-50%, -60%) scale(${ESCALA_SPRITE})`;
  } else {
    g.style.width = '40px'; g.style.height = '40px';
    g.style.transform = 'translate(-50%, -50%)';
  }
  $('game').appendChild(g);
  pr.ghost = g;
  pr.drag = true;
  pr.el.classList.add('arrastando');
  esconderDica();
  moverFantasma(e);
  renderTabuleiro();
  return true;
}

function moverFantasma(e) {
  const p = noPalco(e.clientX, e.clientY);
  UI.press.ghost.style.left = p.x + 'px';
  UI.press.ghost.style.top = p.y + 'px';
  atualizarMira(e);
}

// Mostra no campo onde o Pokémon arrastado vai ficar (já desviando dos outros)
function atualizarMira(e) {
  const mira = $('mira');
  const pr = UI.press;
  mira.classList.remove('on', 'troca');
  if (!pr || !pr.drag || pr.tipo !== 'peca' || !emPrep()) return;
  const sob = alvoSob(e.clientX, e.clientY, 'alvo');
  if (!sob || !sob.dataset.alvo.startsWith('campo')) return;
  const achado = acharPeca(G.eu, pr.uid);
  if (!achado) return;
  let pos;
  if (sob.dataset.alvo !== 'campo') {
    const outro = acharPeca(G.eu, sob.dataset.alvo.split(':')[1]);
    if (!outro || outro.p === achado.p) return;
    pos = { x: outro.p.x, y: outro.p.y };
    mira.classList.add('troca');
  } else {
    const p = pontoDoCampo(e.clientX, e.clientY);
    if (p.y < MEU_LADO.y0 - 0.9) return;
    const s = casaMaisPerto(p.x, p.y);
    pos = { x: s.x, y: s.y };
    if (ocupanteDaCasa(G.eu, s, achado.p)) mira.classList.add('troca');   // vai trocar de lugar com quem está lá
    UI.casaAlvo = s;
  }
  const c = telaDe(pos.x, pos.y);
  mira.style.left = c.x + 'px';
  mira.style.top = c.y + 'px';
  mira.style.setProperty('--esc', escalaProf(pos.y));
  mira.classList.add('on');
}

function soltar(e) {
  const pr = UI.press;
  if (pr.tipo === 'peca') {
    const achado = acharPeca(G.eu, pr.uid);
    const alvo = alvoSob(e.clientX, e.clientY, 'alvo');
    if (achado && alvo) {
      if (alvo.dataset.alvo === 'vender') {
        UI.sel = { tipo: 'peca', uid: pr.uid };
        venderSelecionado();
      } else {
        const [onde, a] = alvo.dataset.alvo.split(':');
        let l;
        if (onde === 'banco') l = { onde, i: +a };
        else if (a) l = { onde: 'campo', uid: a };
        else { const p = pontoDoCampo(e.clientX, e.clientY); l = { onde: 'ponto', x: p.x, y: p.y }; }
        if (!podeMexer(l)) aviso('Durante a luta, só o banco pode ser mexido.');
        else aviso(mover(G.eu, achado.l, l));
      }
    }
  } else {
    const alvo = alvoSob(e.clientX, e.clientY, 'uid');
    if (alvo) {
      const achado = acharPeca(G.eu, alvo.dataset.uid);
      if (achado && podeMexer(achado.l)) aviso(equipar(G.eu, +pr.idx, alvo.dataset.uid));
      else if (achado) aviso('Durante a luta, só dá para equipar no banco.');
    }
  }
  UI.sel = null;
}

function instalarEntrada() {
  const game = $('game');
  game.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const el = e.target.closest('[data-arrasta]');
    if (!el) return;
    UI.press = { el, tipo: el.dataset.arrasta, uid: el.dataset.uid, idx: el.dataset.idx, x0: e.clientX, y0: e.clientY, drag: false };
  });
  window.addEventListener('pointermove', e => {
    const pr = UI.press;
    if (!pr) return;
    if (!pr.drag) {
      if (Math.hypot(e.clientX - pr.x0, e.clientY - pr.y0) < 6) return;
      if (!iniciarArrasto(e)) { UI.press = null; return; }
    }
    moverFantasma(e);
  });
  window.addEventListener('pointerup', e => {
    const pr = UI.press;
    if (!pr) return;
    UI.press = null;
    if (pr.drag) {
      pr.ghost.remove();
      pr.el.classList.remove('arrastando');
      // primeiro descobre onde soltou (a área de venda ainda precisa estar visível)
      UI.press = pr;           // soltar() ainda precisa dos dados
      try { soltar(e); } finally {
        UI.press = null;
        $('zonaVenda').classList.remove('on');
        $('mira').classList.remove('on', 'troca');
      }
      tocar('carta');
      renderTudo();
      return;
    }
    // clique simples
    if (pr.tipo === 'peca') clicarPeca(pr.uid);
    else {
      const i = +pr.idx;
      UI.sel = UI.sel && UI.sel.tipo === 'item' && UI.sel.idx === i ? null : { tipo: 'item', idx: i };
      renderTudo();
    }
  });
  window.addEventListener('keydown', e => {
    if (e.repeat || !$('modal').classList.contains('hidden') || !$('telas').classList.contains('hidden')) return;
    const k = e.key.toLowerCase();
    if (k === 'd') acaoAtualizar();
    else if (k === 'f') acaoXP();
    else if (k === 'e') {
      if (UI.hover && UI.hover.tipo === 'peca') UI.sel = { tipo: 'peca', uid: UI.hover.uid };
      venderSelecionado();
    } else if (k === 'escape') { if (UI.sel) { UI.sel = null; renderTudo(); } else abrirPausa(); }
  });
  $('bAtualizar').onclick = acaoAtualizar;
  $('bTravar').onclick = () => { G.eu.travada = !G.eu.travada; renderAcoes(); };
  $('bLutar').onclick = () => (emLuta() ? pularLuta() : comecarLuta());
  window.addEventListener('resize', ajustarEscala);
}

// ---------- luta ----------
function comecarLuta() {
  if (!emPrep()) return;
  if (G.escolhaAumento) return mostrarAumentos();   // escolha a Bênção antes de lutar
  const err = comecarCombate();
  if (err) return aviso(err);
  UI.sel = null;
  UI.hover = null;
  limparUnidades();
  renderTudo();
  const lider = G.combate.lider;
  if (lider) apresentarLider(lider);
  else anunciar(G.tipo === 'pve' ? 'Pokémon selvagens!' : `Contra ${G.combate.adversario.nome}!`);
  musica(G.tipo === 'pve' && G.rodada === 7 ? 'lider' : 'batalha');
  reagirParceiro('festa');
  tocar(G.tipo === 'pve' && G.rodada === 7 ? 'chefe' : 'enviar');
  UI.timer = setInterval(tickLuta, TICK_MS);
}

function tickLuta() {
  const e = G.combate.estado;
  passo(e);
  renderTabuleiro();
  if (UI.hover && UI.hover.tipo === 'unidade') renderInfo();
  if (e.fim) terminarLuta();
}

function pularLuta() {
  if (!emLuta()) return;
  const e = G.combate.estado;
  e.visual = false;
  while (!e.fim) passo(e);
  e.pops = [];
  renderTabuleiro();
  terminarLuta();
}

function terminarLuta() {
  clearInterval(UI.timer);
  UI.timer = null;
  const v = G.combate.estado.fim.vencedor;
  anunciar(v === 'jogador' ? 'Vitória!' : v === 'empate' ? 'Empate' : 'Derrota', v === 'jogador' ? 'vit' : 'der');
  tocar(v === 'jogador' ? 'vitoria' : 'derrota');
  if (v === 'jogador') { efeitoVitoria($('tabuleiro'), cosmeticoEquipado('vitoria')); reagirParceiro('amor'); }
  else reagirParceiro('susto');
  G.fase = 'resultado';
  renderAcoes();
  setTimeout(mostrarResultado, 1100);
}

function mostrarResultado() {
  const antes = { ouro: G.eu.ouro, hp: G.eu.hp, itens: G.eu.itens.length };
  UI.hpAntes = Object.fromEntries(G.jogadores.map(P => [P.id, P.hp]));   // para animar a perda de vida depois
  UI.ouroAntes = G.eu.ouro;
  const c = G.combate;
  const { eliminados } = encerrarRodada();
  const v = c.estado.fim.vencedor;
  const linhas = [];
  linhas.push(G.eu.ultimo);
  if (G.eu.insigniaNova) { const L = G.eu.insigniaNova; G.eu.insigniaNova = null; linhas.push(`<span class="ins-nova" style="--cor:${L.cor}">${ico('ins-' + L.id, 'ico-g')} Você ganhou a <b>${L.insignia}</b>! (${G.eu.insignias.length} de ${LIDERES.length})</span>`); }
  if (G.eu.hp < antes.hp) linhas.push(`${ico('vida')} Você perdeu <b class="m">${antes.hp - Math.max(0, G.eu.hp)}</b> de vida.`);
  if (G.eu.ouro > antes.ouro) linhas.push(`${ico('moeda')} +${G.eu.ouro - antes.ouro} de ouro.`);
  const novos = G.eu.itens.slice(antes.itens);
  if (novos.length) linhas.push(`Itens: ${novos.map(k => ico(k, 'ico-g')).join(' ')}`);
  eliminados.filter(P => !P.humano).forEach(P => linhas.push(`<span class="fraco">${P.nome} foi eliminado em ${P.colocacao}º.</span>`));

  // resumo das outras lutas
  const outras = G.resultados.filter(r => r.adv).map(r => {
    const venc = r.estado.fim.vencedor === 'jogador' ? r.P : r.estado.fim.vencedor === 'inimigo' ? r.adv : null;
    return `<div class="outra">${r.P.nome} × ${r.adv.nome}${r.fantasma ? ' (cópia)' : ''}: <b>${venc ? venc.nome : 'empate'}</b></div>`;
  }).join('');

  const titulo = v === 'jogador' ? 'Vitória!' : v === 'empate' ? 'Empate' : 'Derrota';
  abrirModal(`
    <h2 class="fita fita-grande ${v === 'jogador' ? 'f-verde' : ''}">${titulo}</h2>
    <div class="res">${linhas.map(l => `<p>${l}</p>`).join('')}</div>
    ${outras ? `<div class="outras"><div class="rot">Outras lutas</div>${outras}</div>` : ''}
    <button class="btn b-verde b-grande" id="bCont">Continuar</button>`);
  $('bCont').onclick = () => { fecharModal(); depoisDaRodada(); };
  renderTudo();
}

function depoisDaRodada() {
  avancarRodada();
  G.combate = null;
  limparUnidades();
  if (G.fase === 'fim') return mostrarFim();
  if (G.fase === 'carrossel') { renderTudo(); return mostrarCarrossel(); }
  renderTudo();
  anunciar(`Rodada ${nomeRodada()}`);
}

// ---------- carrossel (como o do TFT) ----------
// Os Pokémon andam em círculo numa plataforma, cada um com o item que carrega.
// Ordem justa: quem está atrás (menos vida) escolhe primeiro. Um treinador por vez.
const CAR = { raf: 0, ang: 0, ultimo: 0, timer: 0 };

// Plataforma do carrossel em pixel art (300x100, ampliada 3x)
let PLATAFORMA = '';
function desenharPlataforma() {
  if (PLATAFORMA) return PLATAFORMA;
  PLATAFORMA = canvasCena(300, 100, (P) => {
    const cx = 150, cy = 52, T = '#2a1d4a';
    const r = P.rnd(17);
    P.elipse(cx, cy + 8, 148, 44, 'rgba(10,6,28,.45)');                        // sombra
    P.elipse(cx, cy, 147, 47, T);                                               // contorno
    P.elipse(cx, cy, 145, 45, '#5a5470');                                       // pedra (lado)
    P.elipse(cx, cy - 2, 144, 43, '#8a849c');                                   // pedra (topo)
    for (let k = 0; k < 64; k++) {                                              // blocos da borda
      const a = k / 64 * Math.PI * 2;
      P.ret(cx + Math.cos(a) * 140, cy - 2 + Math.sin(a) * 41, 1, 2, '#5a5470');
      if (k % 3 === 0) P.px(cx + Math.cos(a) * 137, cy - 2 + Math.sin(a) * 39, '#a8a2bc');
    }
    P.elipse(cx, cy - 2, 135, 39, '#3e8a3a');                                   // grama (borda escura)
    P.elipse(cx, cy - 2, 133, 38, '#5cb04a');
    for (let k = 0; k < 140; k++) {                                             // flores no anel de grama
      const a = r() * Math.PI * 2, d = 0.9 + r() * 0.08;
      P.flor(cx + Math.cos(a) * 133 * d, cy - 2 + Math.sin(a) * 38 * d, ['#ff6a8a', '#ffe060', '#ffffff', '#b08aff'][k % 4]);
    }
    P.elipse(cx, cy - 1, 128, 36, '#b89058');                                   // trilha de terra
    P.elipse(cx, cy - 1, 126, 35, '#d8b878');
    for (let k = 0; k < 90; k++) {
      const a = r() * Math.PI * 2, d = 0.88 + r() * 0.1;
      P.px(cx + Math.cos(a) * 126 * d, cy - 1 + Math.sin(a) * 35 * d, r() < 0.5 ? '#c8a868' : '#ecd098');
    }
    P.elipse(cx, cy, 108, 29, '#4ea83e');                                       // gramado de dentro
    P.elipse(cx, cy, 106, 28, '#6cc456');
    for (let y = -26; y < 28; y += 3) {
      const w = 104 * Math.sqrt(Math.max(0, 1 - (y * y) / (28 * 28)));
      for (let X = -w + ((y + 30) % 6); X < w; X += 9) P.ret(cx + X, cy + y, 3, 1, '#5cb04a');
    }
    for (let k = 0; k < 40; k++) { const a = r() * Math.PI * 2, d = r() * 0.85; P.tufo(cx + Math.cos(a) * 100 * d, cy + Math.sin(a) * 26 * d, '#4ea83e', '#8ad870'); }
    // pedestal com a Poké Bola gigante no meio
    P.elipse(cx, cy + 3, 30, 10, T); P.elipse(cx, cy + 2, 28, 9, '#a29cb4'); P.elipse(cx, cy, 26, 8, '#c8c2d8');
    P.ret(cx - 14, cy - 10, 28, 10, T); P.ret(cx - 13, cy - 10, 26, 9, '#8a849c'); P.ret(cx - 13, cy - 10, 26, 2, '#c8c2d8');
    P.circ(cx, cy - 22, 14, T); P.circ(cx, cy - 22, 13, '#f4f0ff');
    for (let y = -13; y <= 0; y++) { const w = Math.round(Math.sqrt(169 - y * y)); P.ret(cx - w, cy - 22 + y, w * 2, 1, y < -9 ? '#ff6a7a' : '#e2384e'); }
    P.ret(cx - 13, cy - 23, 26, 3, T); P.circ(cx, cy - 22, 4, T); P.circ(cx, cy - 22, 2.5, '#ffffff');
    P.circ(cx - 5, cy - 29, 2, 'rgba(255,255,255,.7)');
    // postes com corda na borda e lampiões
    const postes = 16;
    for (let k = 0; k < postes; k++) {
      const a = k / postes * Math.PI * 2, x = cx + Math.cos(a) * 140, y = cy - 2 + Math.sin(a) * 41;
      if (Math.sin(a) > 0.2 && Math.abs(Math.cos(a)) < 0.4) continue;   // deixa a frente aberta
      P.ret(x - 1, y - 9, 3, 10, T); P.ret(x, y - 9, 1, 9, '#8a5a2a'); P.ret(x - 1, y - 10, 3, 2, '#ffcf3a');
      const a2 = (k + 1) / postes * Math.PI * 2, x2 = cx + Math.cos(a2) * 140, y2 = cy - 2 + Math.sin(a2) * 41;
      if (Math.sin(a2) > 0.2 && Math.abs(Math.cos(a2)) < 0.4) continue;
      for (let s = 1; s < 8; s++) { const t = s / 8; P.px(x + (x2 - x) * t, y - 7 + (y2 - y) * t + Math.sin(t * Math.PI) * 2, '#e8d8a8'); }
    }
    [[0.15, 1], [0.85, 1], [0.35, -1], [0.65, -1]].forEach(([fx]) => {
      const a = fx * Math.PI * 2, x = cx + Math.cos(a) * 146, y = cy + Math.sin(a) * 44;
      P.ret(x, y - 18, 2, 18, T); P.ret(x - 3, y - 24, 8, 7, T); P.ret(x - 2, y - 23, 6, 5, '#ffe08a');
    });
  });
  return PLATAFORMA;
}

const carrossel3D = () => typeof MUNDO !== 'undefined' && MUNDO.ativo && MUNDO.carrossel;

function iniciarCarrossel() {
  musica('captura');
  tocar('abrir');
  CAR.em3d = carrossel3D();
  if (CAR.em3d) {
    // a câmera desce até a plataforma 3D no meio do campo; o HUD some por trás
    MUNDO.carrossel(true);
    $('game').classList.add('no-hub');
    $('modal').classList.add('sem-fundo');
    abrirModal(`
      <div class="car3d-topo">
        <h2 class="fita fita-grande">Carrossel</h2>
        <p class="car-sub">Cada treinador leva um Pokémon e o item que ele carrega. <b>Quem está atrás escolhe primeiro</b>: menos vida, mais cedo.</p>
        <div class="car-ordem" id="carOrdem"></div>
      </div>
      <div id="carAnel" class="car-anel-3d"></div>
      <div class="car-rodape car3d-rodape" id="carRodape"></div>`, 'modal-carrossel em3d');
  } else {
    abrirModal(`
      <h2 class="fita fita-grande">Carrossel</h2>
      <p class="car-sub">Cada treinador leva um Pokémon e o item que ele carrega. <b>Quem está atrás escolhe primeiro</b>: menos vida, mais cedo.</p>
      <div class="car-ordem" id="carOrdem"></div>
      <div class="car-plataforma" id="carPlat">
        <div class="car-raios"></div>
        <div class="car-chao" style="background-image:url(${desenharPlataforma()})"></div>
        <div class="car-brilhos">${Array.from({ length: 16 }, (_, k) => `<i style="--i:${k};left:${8 + (k * 53) % 84}%"></i>`).join('')}</div>
        <div id="carAnel"></div>
      </div>
      <div class="car-rodape" id="carRodape"></div>`, 'modal-largo modal-carrossel');
  }
  const anel = $('carAnel');
  G.carrossel.opcoes.forEach((o, i) => {
    const L = LINHAS[o.lk];
    const d = document.createElement('button');
    d.className = 'car-poke';
    d.dataset.i = i;
    d.innerHTML = `<div class="car-item-flut">${ico(o.item, 'ico-g')}</div><div class="sombra"></div><div class="spr"></div>
      <div class="car-nome c${L.custo}">${L.formas[0][1]}</div><div class="car-dono"></div>`;
    d.onclick = () => escolherNoCarrossel(i);
    dica(d, () => `<div class="tip-t">${L.formas[0][1]}</div>${chipsTipos(L.tipos)}<div style="margin-top:6px">${htmlItem(o.item)}</div>`);
    anel.appendChild(d);
  });
  desenharCarrossel();
  cancelAnimationFrame(CAR.raf);
  CAR.ultimo = performance.now();
  CAR.raf = requestAnimationFrame(girarCarrossel);
  proximoNoCarrossel();
}

// Gira a plataforma: cada Pokémon anda no seu lugar do círculo
function girarCarrossel(t) {
  const anel = $('carAnel');
  if (!anel || $('modal').classList.contains('hidden')) return;
  CAR.raf = requestAnimationFrame(girarCarrossel);
  const dt = Math.min(50, t - CAR.ultimo);
  CAR.ultimo = t;
  CAR.ang += dt * (minhaVezCarrossel() ? 0.00012 : 0.00028);
  const n = anel.children.length;
  if (CAR.em3d) {
    // no 3D: cada Pokémon anda na trilha da plataforma; a tela vem da câmera
    MUNDO.carAng = CAR.ang;
    const R = MUNDO.RAIO_CARROSSEL;
    [...anel.children].forEach((d, i) => {
      const a = CAR.ang + (i / n) * Math.PI * 2;
      const X = Math.cos(a) * R, Z = Math.sin(a) * R;
      const p = MUNDO.projetarMundo(X, 0.56, Z);
      const q = MUNDO.projetarMundo(Math.cos(a + 0.05) * R, 0.56, Math.sin(a + 0.05) * R);
      d.style.left = p.x + 'px';
      d.style.top = p.y + 'px';
      d.style.zIndex = Math.round((Z + R) * 20);
      d.style.setProperty('--esc', Math.max(1.4, Math.min(3.6, p.ppu * 0.04)).toFixed(2));
      const o = G.carrossel && G.carrossel.opcoes[i];
      if (o) aplicarSprite(d.querySelector('.spr'), LINHAS[o.lk].formas[0][0], o.dono ? 'Idle' : 'Walk', o.dono ? 0 : direcaoPara(q.x - p.x, q.y - p.y));
    });
    return;
  }
  [...anel.children].forEach((d, i) => {
    const a = CAR.ang + (i / n) * Math.PI * 2;
    const x = Math.cos(a) * 380, y = Math.sin(a) * 118;
    const prof = (y + 118) / 236;              // 0 = fundo, 1 = frente
    d.style.left = (470 + x) + 'px';
    d.style.top = (150 + y) + 'px';
    d.style.zIndex = Math.round(prof * 100);
    d.style.setProperty('--esc', (1.5 + prof * 0.9).toFixed(2));
    // anda na direção do movimento do círculo
    const vx = -Math.sin(a), vy = Math.cos(a);
    const row = direcaoPara(vx, vy * 0.6);
    const o = G.carrossel && G.carrossel.opcoes[i];
    if (o) aplicarSprite(d.querySelector('.spr'), LINHAS[o.lk].formas[0][0], o.dono ? 'Idle' : 'Walk', o.dono ? 0 : row);
  });
}

function desenharCarrossel() {
  const c = G.carrossel;
  if (!c) return;
  $('carOrdem').innerHTML = c.ordem.map((P, i) => {
    const pego = c.opcoes.find(o => o.dono === P);
    return `<div class="car-tr ${i < c.vez ? 'foi' : i === c.vez ? 'agora' : ''} ${P.humano ? 'eu' : ''}">
      <span class="car-pos">${i + 1}º</span><img class="pix av" src="${retratoURL(P.avatar)}" alt="">
      <div><b>${P.nome}</b><div class="mini">${ico('vida')} ${P.hp}</div></div>
      ${pego ? `<img class="pix car-pegou" src="${retratoURL(LINHAS[pego.lk].formas[0][0])}" alt="">` : ''}</div>`;
  }).join('');
  [...$('carAnel').children].forEach((d, i) => {
    const o = c.opcoes[i];
    d.classList.toggle('pego', !!o.dono);
    d.disabled = !!o.dono || !minhaVezCarrossel();
    d.classList.toggle('escolhivel', !o.dono && minhaVezCarrossel());
    d.querySelector('.car-dono').innerHTML = o.dono ? `<img class="pix" src="${retratoURL(o.dono.avatar)}" alt="">${o.dono.nome}` : '';
  });
  const rod = $('carRodape');
  if (carrosselAcabou()) {
    rod.innerHTML = '<button class="btn b-grande" id="bCont">Continuar</button>';
    $('bCont').onclick = () => { cancelAnimationFrame(CAR.raf); fecharModal(); sairCarrossel3D(); depoisDaRodada(); };
  } else if (minhaVezCarrossel()) {
    rod.innerHTML = '<div class="car-vez">Sua vez! Clique no Pokémon que você quer.</div>';
  } else {
    rod.innerHTML = `<div class="car-vez fraco">${G.carrossel.ordem[G.carrossel.vez].nome} está escolhendo…</div>`;
  }
}

// Volta da plataforma 3D para o campo da partida
function sairCarrossel3D() {
  if (!CAR.em3d) return;
  CAR.em3d = false;
  MUNDO.carrossel(false);
  $('game').classList.remove('no-hub');
  $('modal').classList.remove('sem-fundo');
  ajustarEscala();
}

// Os bots escolhem um de cada vez, com uma pausa para dar para ver
function proximoNoCarrossel() {
  clearTimeout(CAR.timer);
  if (carrosselAcabou() || minhaVezCarrossel()) { fecharCarrossel(); desenharCarrossel(); return; }
  CAR.timer = setTimeout(() => {
    const r = passoBotCarrossel();
    if (r && r.i >= 0) { tocar('selecionar'); pularNoCarrossel(r.i); }
    desenharCarrossel();
    renderLobby();
    proximoNoCarrossel();
  }, 750);
}

function pularNoCarrossel(i) {
  const d = $('carAnel') && $('carAnel').children[i];
  if (!d) return;
  d.classList.remove('pulou'); void d.offsetWidth; d.classList.add('pulou');
  efeitoVitoria(d, 'estrelas', true);
}

function escolherNoCarrossel(i) {
  if (!minhaVezCarrossel()) return;
  if (!escolherCarrossel(i)) return;
  tocar('captura');
  pularNoCarrossel(i);
  desenharCarrossel();
  renderTudo();
  proximoNoCarrossel();
}

function depoisDaRodada() {
  avancarRodada();
  G.combate = null;
  limparUnidades();
  if (G.fase === 'fim') return mostrarFim();
  if (G.fase === 'carrossel') { renderTudo(); return iniciarCarrossel(); }
  musica('jornada');
  renderTudo();
  anunciar(liderDaRodada() ? `Líder de Ginásio: ${liderDaRodada().nome}!` : `Rodada ${nomeRodada()}`);
  animarMudancas();
  if (G.escolhaAumento) setTimeout(mostrarAumentos, 900);
}

// Depois da luta: quem perdeu vida mostra "−X" e treme; o ouro ganho voa até a sua ficha
function animarMudancas() {
  const hpAntes = UI.hpAntes || {};
  UI.hpAntes = null;
  G.jogadores.forEach((P, i) => {
    const d = Math.max(0, P.hp) - (hpAntes[P.id] ?? P.hp);
    if (!d) return;
    setTimeout(() => {
      const linha = document.querySelector(`#lobby .tr[data-id="${CSS.escape(P.id)}"]`);
      if (!linha) return;
      linha.classList.remove('levou'); void linha.offsetWidth; linha.classList.add('levou');
      const r = linha.getBoundingClientRect();
      const p = noPalco(r.left, r.top + r.height / 2);
      const f = document.createElement('div');
      f.className = 'flut-hp' + (d > 0 ? ' ganho' : '');
      f.innerHTML = `${ico('vida')} ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
      f.style.left = (p.x - 70) + 'px';
      f.style.top = p.y + 'px';
      $('notifs').appendChild(f);
      setTimeout(() => f.remove(), 1600);
    }, 250 + i * 120);
  });
  // você: tela pisca em vermelho e o número da vida desce contando
  const meu = Math.max(0, G.eu.hp) - (hpAntes[G.eu.id] ?? G.eu.hp);
  if (meu < 0) {
    tocar('impacto', true);
    const flash = document.createElement('div');
    flash.className = 'flash-dano';
    $('game').appendChild(flash);
    setTimeout(() => flash.remove(), 900);
    const vs = $('vs');
    vs.classList.remove('treme-hp'); void vs.offsetWidth; vs.classList.add('treme-hp');
    contarNumero(vs.querySelector('.vida-n'), hpAntes[G.eu.id], Math.max(0, G.eu.hp));
  }
  // ouro: moedas voando da arena até a ficha de ouro
  const ganho = G.eu.ouro - (UI.ouroAntes ?? G.eu.ouro);
  UI.ouroAntes = null;
  if (ganho > 0) chuvaDeMoedas(ganho);
}

function contarNumero(el, de, ate) {
  if (!el || de === undefined) return;
  const ini = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - ini) / 700);
    el.textContent = Math.round(de + (ate - de) * k);
    if (k < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

function chuvaDeMoedas(ganho) {
  const alvo = document.querySelector('#ouroBox .ficha');
  if (!alvo) return;
  const ra = alvo.getBoundingClientRect(), rt = $('tabuleiro').getBoundingClientRect();
  const fim = noPalco(ra.left + ra.width / 2, ra.top + ra.height / 2);
  const ini = noPalco(rt.left + rt.width / 2, rt.top + rt.height * 0.6);
  const n = Math.min(12, 3 + ganho);
  for (let k = 0; k < n; k++) {
    const m = document.createElement('div');
    m.className = 'moeda-voa';
    m.innerHTML = ico('moeda');
    m.style.left = (ini.x + (Math.random() - 0.5) * 200) + 'px';
    m.style.top = (ini.y + (Math.random() - 0.5) * 80) + 'px';
    $('notifs').appendChild(m);
    setTimeout(() => { m.style.left = fim.x + 'px'; m.style.top = fim.y + 'px'; m.style.opacity = '0.2'; }, 60 + k * 70);
    setTimeout(() => { m.remove(); tocar('fichas'); }, 760 + k * 70);
  }
  setTimeout(() => {
    const f = document.createElement('div');
    f.className = 'flut-ouro';
    f.textContent = `+${ganho}`;
    f.style.left = fim.x + 'px';
    f.style.top = (fim.y - 20) + 'px';
    $('notifs').appendChild(f);
    alvo.classList.remove('pulsa'); void alvo.offsetWidth; alvo.classList.add('pulsa');
    setTimeout(() => f.remove(), 1400);
  }, 760 + n * 70);
}

// ---------- janelas ----------
function abrirModal(html, classe) {
  const m = $('modal');
  m.innerHTML = `<div class="caixa modal-caixa ${classe || ''}">${html}</div>`;
  m.classList.remove('hidden');
  esconderDica();
}
function fecharModal() { $('modal').classList.add('hidden'); }

// ---------- fim da partida: registra no perfil e volta ao menu ----------
function mostrarFim() {
  renderTudo();
  musica('menu');
  const lugar = G.eu.colocacao || 1;
  tocar(lugar === 1 ? 'fanfarra' : lugar <= 4 ? 'vitoria' : 'derrota');
  const reg = typeof registrarPartida === 'function' ? registrarPartida(lugar, G.modo) : null;
  const pdl = reg && reg.pdl !== undefined
    ? `<p class="fim-pdl ${reg.pdl >= 0 ? 'g' : 'm'}">${reg.pdl >= 0 ? '+' : ''}${reg.pdl} pontos de liga · ${ico(reg.liga.ico, 'ico-g')} ${reg.liga.nome}</p>` : '';
  const prog = reg && reg.faltam > 0 ? `<p class="fraco">Faltam ${reg.faltam} partidas completas para liberar a Ranqueada.</p>`
    : reg && reg.liberou ? '<p class="g"><b>Ranqueada liberada!</b> Agora você pode subir de liga.</p>' : '';
  abrirModal(`
    <h2 class="fita fita-grande ${lugar === 1 ? 'f-verde' : ''}">${lugar === 1 ? 'Campeão!' : 'Fim de jogo'}</h2>
    <div class="lugar">${lugar}º</div>
    <p>${lugar === 1 ? 'Você foi o último treinador de pé!' : lugar <= 4 ? 'Ficou entre os quatro primeiros. Boa!' : 'Não foi dessa vez. Tente outra composição!'}</p>
    ${pdl}${prog}
    ${reg ? `<p class="fim-fichas">${ico('ficha', 'ico-g')} +${reg.fichas} Fichas Poké <span class="fraco">(use na Loja do menu)</span></p>` : ''}
    <div class="linha-btn centro"><button class="btn b-grande" id="bNovo">Jogar de novo</button><button class="btn b-peq papel" id="bMenu">Voltar ao menu</button></div>`);
  if (lugar === 1) efeitoVitoria(document.querySelector('.modal-caixa'), cosmeticoEquipado('vitoria'));
  $('bNovo').onclick = () => { fecharModal(); comecarPartida(G.modo); };
  $('bMenu').onclick = () => { fecharModal(); abrirMenu(); };
}

// Começa uma partida nova (chamado pelo menu)
function comecarPartida(modo) {
  clearInterval(UI.timer);
  UI.timer = null;
  novoJogo(modo);
  UI.sel = null;
  UI.hover = null;
  UI.bancoVistos = null;
  if (typeof MUNDO !== 'undefined' && MUNDO.ativo) { MUNDO.irPara('jogo', true); ajustarEscala(); }
  limparUnidades();
  musica('jornada');
  renderTudo();
  anunciar(modo === 'ranqueada' ? 'Ranqueada!' : `Rodada ${nomeRodada()}`);
}

// Pausa: continuar, sons, ou desistir (volta ao menu; não conta como partida completa)
function abrirPausa() {
  if (!$('modal').classList.contains('hidden')) return;
  tocar('clique');
  abrirModal(`
    <h2 class="fita fita-grande">Pausa</h2>
    <div class="pausa-btns">
      <button class="btn b-grande" id="bVoltar">Continuar</button>
      <button class="btn b-azul" id="bSons">Sons e música</button>
      <button class="btn b-peq papel" id="bComo">Como jogar</button>
      <button class="btn b-verm" id="bDesistir">Desistir e voltar ao menu</button>
    </div>
    <p class="fraco mini">Desistir não conta como partida completa.</p>`);
  $('bVoltar').onclick = () => { tocar('clique'); fecharModal(); };
  $('bSons').onclick = () => abrirOpcoesSom(abrirPausa);
  $('bComo').onclick = () => mostrarComoJogar(abrirPausa);
  $('bDesistir').onclick = () => { clearInterval(UI.timer); UI.timer = null; fecharModal(); abrirMenu(); };
}

function abrirOpcoesSom(voltar) {
  const c = AUDIO.cfg;
  abrirModal(`
    <h2 class="fita fita-grande">Sons e música</h2>
    <div class="opc">
      <label><input type="checkbox" id="oMus" ${c.musica ? 'checked' : ''}> Música</label>
      <input type="range" id="oVolMus" min="0" max="1" step="0.05" value="${c.volMus}">
      <label><input type="checkbox" id="oSom" ${c.som ? 'checked' : ''}> Efeitos sonoros</label>
      <input type="range" id="oVolSom" min="0" max="1" step="0.05" value="${c.volSom}">
    </div>
    <button class="btn b-grande" id="bOk">Pronto</button>`);
  const salvar = () => {
    AUDIO.config({ musica: $('oMus').checked, som: $('oSom').checked, volMus: +$('oVolMus').value, volSom: +$('oVolSom').value });
    try { localStorage.setItem('pac.audio', JSON.stringify(AUDIO.cfg)); } catch {}
  };
  ['oMus', 'oSom', 'oVolMus', 'oVolSom'].forEach(id => $(id).addEventListener('input', () => { salvar(); tocar('clique'); }));
  $('bOk').onclick = () => { fecharModal(); if (voltar) voltar(); };
}

function mostrarComoJogar(voltar) {
  abrirModal(`
    <h2 class="fita fita-grande">Como jogar</h2>
    <div class="como">
      <p>${ico('espadas')} Você e mais 7 treinadores começam com <b>100 de vida</b>. Quem perde uma luta perde vida; o último de pé vence.</p>
      <p>${ico('moeda')} Compre Pokémon na loja e <b>arraste</b> para a sua metade do campo. O nível diz quantos cabem em campo.</p>
      <p>${ico('estrela')} <b>3 iguais evoluem</b>: 3 Charmander viram Charmeleon ★★, 3 Charmeleon viram Charizard ★★★.</p>
      <p>${ico('fogo')} Pokémon <b>diferentes do mesmo tipo</b> ativam sinergias. Times famosos também: ${ico('g-aves')} Aves Lendárias, ${ico('g-brock')} times dos líderes de ginásio, ${ico('g-lance')} Elite Four…</p>
      <p>${ico('agua')} <b>Vantagem de tipo</b> como nos jogos: Água apaga Fogo, Fogo queima Planta… Golpe super efetivo causa +40%.</p>
      <p>${ico('placa:fogo')} <b>Placas</b> dão um tipo ao Pokémon que segura. ${ico('sino')} Dois componentes no mesmo Pokémon viram um item completo.</p>
      <p>${ico('carrossel')} No <b>carrossel</b>, quem está com menos vida escolhe primeiro.</p>
      <p>${ico('cadeado')} Trave cartas da loja. ${ico('nivel')} A cada 10 de ouro guardado você ganha 1 de juros (até 5).</p>
      <p>Clique num treinador da lista para ver o time dele <b>como estava antes da última luta</b>.</p>
    </div>
    <button class="btn b-grande" id="bComecar">Entendi</button>`);
  $('bComecar').onclick = () => { fecharModal(); if (voltar) voltar(); };
}

// ---------- início ----------
function iniciarTela() {
  if (typeof MUNDO !== 'undefined' && MUNDO.ativo) MUNDO.iniciar();
  ajustarEscala();
  montarCampo();
  instalarEntrada();
  $('zonaVenda').dataset.alvo = 'vender';
  document.querySelectorAll('[data-ico]').forEach(el => { el.innerHTML = ico(el.dataset.ico); });
  try { const a = JSON.parse(localStorage.getItem('pac.audio') || 'null'); if (a) AUDIO.config(a); } catch {}
  $('bPausa').onclick = abrirPausa;
  novoJogo();
  renderTudo();
  abrirAbertura();
}

iniciarTela();
