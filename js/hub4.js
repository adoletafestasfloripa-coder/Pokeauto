'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: HUD do HUB (versão 5)
//  O bosque fica em tela cheia e o HUD se organiza em zonas:
//   · topo: logo, temporada, sino de notificações, idioma, apoio,
//     perfil com nível de conta, Fichas e liga;
//   · barra lateral de ícones à esquerda (Loja, Pokédex, Coleção, Clã…);
//   · coluna direita enxuta: eventos (banner rotativo), clã e missões;
//   · embaixo: Passe sempre à vista, o grande botão JOGAR com o modo ao
//     lado e quantos treinadores estão online agora;
//   · no meio: o parceiro e o seu último time em cima da mesa de toco.
//  Os botões do menu antigo continuam no DOM (escondidos) e o novo HUD só
//  aciona eles, então todas as regras e telas seguem as mesmas.
// =====================================================================

// ---------- nível de conta (sobe com cada partida) ----------
const contaXPNivel = (n) => 300 + 60 * (n - 1);
function nivelConta(p) {
  if (p.contaXP == null) p.contaXP = (p.partidas || 0) * 110 + (p.vitorias || 0) * 60;
  let n = 1, xp = p.contaXP;
  while (xp >= contaXPNivel(n) && n < 200) { xp -= contaXPNivel(n); n++; }
  return { n, xp, meta: contaXPNivel(n) };
}
const _registrarPartidaHub5 = registrarPartida;
registrarPartida = function (lugar, modo) {
  const p = perfilAtual();
  const antes = p ? nivelConta(p).n : 0;
  const r = _registrarPartidaHub5(lugar, modo);
  if (p) {
    p.contaXP = (p.contaXP || 0) + 60 + (9 - lugar) * 15 + (modo === 'ranqueada' ? 30 : 0);
    const depois = nivelConta(p).n;
    if (r && depois > antes) r.contaSubiu = depois;
    salvarPerfis();
  }
  return r;
};

// ---------- vitrine: o parceiro e o seu último time em volta da mesa ----------
const _atoresMesaHub5 = atoresMesa;
atoresMesa = function (p) {
  const ult = p && p.historico && p.historico[0];
  if (!ult || !ult.time || !ult.time.length) return _atoresMesaHub5(p);
  const parceiro = itemCosmetico('parceiro', p.equipado.parceiro).poke;
  const time = ult.time.filter(x => LINHAS[x.lk]).sort((a, b) => b.star - a.star || LINHAS[b.lk].custo - LINHAS[a.lk].custo).slice(0, 4);
  const { x: mx, y: my } = HUB_MESA_PCT;
  const lugares = [[-6.6, 5, 2, 2.6], [6.6, 5, 6, 2.6], [-3.4, -0.6, 0, 2.1], [3.4, -0.6, 0, 2.1]];
  const ator = (id, x, y, row, cls, esc, extra = '') =>
    `<div class="cl-ator ${cls}" style="left:${x}%;top:${y}%;--esc:${esc}" data-id="${id}"><div class="sombra"></div>${spriteHTML(id, 'Idle', row)}${extra}</div>`;
  const forma = (x) => { const L = LINHAS[x.lk]; return L.formas[Math.min(x.star, L.formas.length) - 1][0]; };
  let html = ator(parceiro, mx + lugares[0][0], my + lugares[0][1], lugares[0][2], 'parceiro', lugares[0][3]);
  time.slice(0, 3).forEach((x, i) => {
    const [dx, dy, row, esc] = lugares[i + 1];
    html += ator(forma(x), mx + dx, my + dy, row, 'vitrine' + (x.shiny ? ' shiny' : ''), esc, `<span class="h5-st">${'★'.repeat(Math.min(3, x.star))}</span>`);
  });
  return html;
};

// ---------- online agora (presença no canal "hub") ----------
const HUB5 = { canal: null, online: 0, banner: 0, timer: 0 };
function ligarPresencaHub() {
  if (HUB5.canal || typeof onlineAtivo !== 'function' || !onlineAtivo()) return;
  HUB5.canal = ON.cli.channel('hub', { config: { presence: { key: ON.eu } } });
  HUB5.canal.on('presence', { event: 'sync' }, () => {
    HUB5.online = Object.keys(HUB5.canal.presenceState()).length;
    const el = document.getElementById('h5Online');
    if (el) el.innerHTML = `<span class="on-ponto"></span><b>${HUB5.online}</b> online agora`;
  }).subscribe(async (st) => { if (st === 'SUBSCRIBED') await HUB5.canal.track({ em: Date.now() }); });
}

// ---------- o HUD novo ----------
const POKELATRO_URL = 'https://pokelatro.vercel.app/';
const MODOS_HUB = [
  { id: 'normal', nome: 'Normal', d: 'Contra bots ou jogadores', alvo: '#mBots' },
  { id: 'ranqueada', nome: 'Ranqueada', d: 'Vale pontos de liga', alvo: '#mRank' },
  { id: 'desafio', nome: 'Desafio da semana', d: 'Regras especiais', alvo: '#mDesafio' },
  { id: 'salas', nome: 'Salas', d: 'Lobby com outros treinadores', alvo: '#mSalas' },
];
const lerModoHub = () => { try { return localStorage.getItem('pac.modoHub') || 'normal'; } catch { return 'normal'; } };

const _abrirMenuHub5 = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuHub5.apply(this, arguments);
  const t = tela();
  const p = perfilAtual();
  if (!t || !p || !t.classList.contains('tela-menu4')) return r;
  montarHub5(t, p);
  return r;
};

function montarHub5(t, p) {
  t.classList.add('hub5');
  clearInterval(HUB5.timer);
  const clicar = (sel) => { if (sel === '#mIdeias') return abrirIdeias(); const b = t.querySelector(sel); if (b) b.click(); };
  const bolhaDe = (sel) => { const b = t.querySelector(sel + ' .bolha'); return b ? b.textContent : ''; };
  const liberada = p.partidas >= PARTIDAS_PARA_RANQUEADA;
  const liga = ligaDe(p.pdl || 0), T = temporadaAtual(), D = desafioDaSemana();
  const nv = nivelConta(p);
  const passeN = nivelPasse(p), passePegar = passeParaPegar(p);
  const passeFrac = passeN >= PASSE_NIVEIS ? 100 : (p.passe.xp % PASSE_XP) / PASSE_XP * 100;
  const m = missoesDoDia(p);
  const missoesProntas = MISSOES.filter(ms => (m.prog[ms.id] || 0) >= ms.meta && !m.pegas.includes(ms.id)).length;
  const conqP = typeof conqParaPegar === 'function' ? conqParaPegar(p) : 0;
  const c = typeof meuCla === 'function' ? meuCla(p) : null;
  const avisos = [
    passePegar && { ico: 'm-passe', txt: `Recompensas do Passe: ${passePegar}`, ir: () => clicar('#mPasse') },
    conqP && { ico: 'm-conquistas', txt: `Conquistas para resgatar: ${conqP}`, ir: () => clicar('#mConq') },
    missoesProntas && { ico: 'm-missoes', txt: `Missões prontas: ${missoesProntas}`, ir: () => t.querySelector('.h5-missoes')?.classList.add('destaque') },
  ].filter(Boolean);

  // menu da esquerda (estilo lista de botões grandes) + atalhos pequenos embaixo
  const menu = [
    ['m-loja', 'Loja', '#mLoja', '#ffb020'], ['m-visual', 'Coleção', '#mPerfil', '#b06aff'], ['m-pokedex', 'Pokédex', '#mDex', '#ff5a5a'],
    ['m-cla', 'Clã', '#mCla', '#3d8bfd'], ['m-salas', 'Salas', '#mSalas', '#2fc28a'], ['m-conquistas', 'Conquistas', '#mConq', '#ff8a3a'],
    ['m-ideias', 'Ideias', '#mIdeias', '#2fd0c0'],
  ];
  const atalhos = [
    ['m-historico', 'Histórico', '#mHist'], ['m-fama', 'Hall da Fama', '#mFama'], ['m-como', 'Como jogar', '#mComo'],
    ['m-tutorial', 'Tutorial', '#mTutorial'], ['m-opcoes', 'Opções', '#mSom'], ['m-creditos', 'Créditos', '#mCreditos'],
  ];
  const eventos = [
    { cor: '#2fd0c0', ico: 'm-ideias', rot: `Atualização ${typeof VERSAO_JOGO !== 'undefined' ? VERSAO_JOGO.n : ''}`, t: 'Mural de Ideias!', d: 'Sugira atualizações e curta as melhores. Veja tudo o que entrou.', ir: () => abrirNotas() },
    { cor: '#e2384e', ico: D.ico || 'm-desafio', rot: `Desafio da semana · ${diasFimSemana()}d`, t: D.nome, d: D.desc || 'Top 4 ganha moldura e 150 Fichas', ir: () => clicar('#mDesafio') },
    { cor: '#ffb020', ico: 'm-temporada', rot: `Temporada ${T.n} · termina em ${T.dias}d`, t: liberada ? liga.nome : 'Treinamento', d: liberada ? `${p.pdl || 0} pontos de liga` : `${p.partidas}/${PARTIDAS_PARA_RANQUEADA} partidas para a Ranqueada`, ir: () => clicar('#mRank') },
    { cor: '#c060ff', ico: 'megapedra', rot: 'Novidade', t: 'Mega Evolução', d: 'Dê uma Megapedra a um Pokémon 3★ e veja ele Mega Evoluir.', ir: () => clicar('#mComo') },
    { cor: '#3d8bfd', ico: 'm-salas', rot: 'Online', t: 'Salas e Clãs', d: 'Jogue com outros treinadores e suba o nível do seu clã.', ir: () => clicar('#mSalas') },
  ];
  const modo = MODOS_HUB.find(x => x.id === lerModoHub()) || MODOS_HUB[0];
  const missoesHtml = MISSOES.map(ms => {
    const v = Math.min(ms.meta, m.prog[ms.id] || 0), feita = v >= ms.meta, pega = m.pegas.includes(ms.id);
    return `<div class="h5-mis ${feita ? 'feita' : ''} ${pega ? 'pega' : ''}"><span class="h5-mis-b">${pega ? '✓' : feita ? '!' : ''}</span><div><b>${ms.nome}</b><div class="h5-barra"><i style="width:${v / ms.meta * 100}%"></i></div></div><span>${v}/${ms.meta}</span></div>`;
  }).join('');
  const membros = c ? c.membros || [] : [];
  const agora = Date.now();
  const onlineCla = c ? membros.filter(x => { const j = typeof ON !== 'undefined' && ON.perfis && ON.perfis[x.id]; return j && agora - Date.parse(j.atualizado) < 10 * 60e3; }).length : 0;

  t.insertAdjacentHTML('beforeend', `
    <div class="h5-topo">
      <div class="h5-logo"></div>
      <div class="h5-temp">${ico('m-temporada')}<b>Temporada ${T.n}</b><i>${T.dias}d</i></div>
      <div class="h5-dir-topo">
        <div class="h5-sino-wrap"><button class="h5-sino" id="h5Sino" title="Notificações">🔔${avisos.length ? `<b class="bolha">${avisos.length}</b>` : ''}</button>
          <div class="h5-avisos" id="h5Avisos">${avisos.length ? avisos.map((a, i) => `<button data-i="${i}">${ico(a.ico)}<span>${a.txt}</span></button>`).join('') : '<p>Tudo em dia! Nenhuma notificação.</p>'}</div></div>
        <div class="h5-slot-idioma"></div>
        <a class="h5-irmao" href="${POKELATRO_URL}" target="_blank" rel="noopener" title="Jogue também o Pokélatro"><img src="${POKELATRO_URL}icone/icone-192.png" alt=""><span>Pokélatro</span></a>
        <a class="h5-apoiar" href="${KOFI_URL}" target="_blank" rel="noopener noreferrer" title="Gostou do jogo? Apoie no Ko-fi">${ico('m-kofi')}<span>Apoiar</span></a>
        <div class="h5-slot-selo"></div>
        <button class="h5-perfil" id="h5Perfil" title="Seu perfil">
          ${avatarMoldura(p, 46)}
          <div class="h5-perfil-txt"><b>${p.nome} ${typeof tagCla === 'function' ? tagCla(p) : ''}</b><i>${p.titulo}</i>
            <div class="h5-nv"><span>Nv ${nv.n}</span><div class="h5-nv-barra"><i style="width:${nv.xp / nv.meta * 100}%"></i></div></div></div>
        </button>
        <div class="h5-moedas">
          <span class="h5-moeda" title="Fichas Poké">${ico('m-fichas')}<b id="h5Fichas">${p.fichas}</b></span>
          <span class="h5-moeda" title="${liga.nome}">${ico(liga.ico)}<b>${p.pdl || 0}</b></span>
        </div>
      </div>
    </div>
    <nav class="h5-menu">
      ${menu.map((x, i) => `<button class="h5-mb" data-alvo="${x[2]}" style="--mc:${x[3]};--i:${i}"><span class="h5-mb-ico">${ico(x[0])}</span><span class="h5-mb-n">${x[1]}</span>${bolhaDe(x[2]) ? `<b class="bolha">${bolhaDe(x[2])}</b>` : ''}</button>`).join('')}
      <div class="h5-atalhos">${atalhos.map(x => `<button class="h5-at" data-alvo="${x[2]}" title="${x[1]}">${ico(x[0])}<span class="h5-at-n">${x[1]}</span>${bolhaDe(x[2]) ? `<b class="bolha">${bolhaDe(x[2])}</b>` : ''}</button>`).join('')}</div>
    </nav>
    <aside class="h5-col">
      <div class="h5-eventos">
        <div class="h5-ev-trilho">${eventos.map((e, i) => `<button class="h5-ev ${i ? '' : 'on'}" data-i="${i}" style="--ec:${e.cor}"><div class="h5-ev-ico">${ico(e.ico, 'ico-g')}</div><div class="h5-ev-txt"><i>${e.rot}</i><b>${e.t}</b><span>${e.d}</span></div></button>`).join('')}</div>
        <div class="h5-ev-pontos">${eventos.map((_, i) => `<i class="${i ? '' : 'on'}" data-i="${i}"></i>`).join('')}</div>
      </div>
      <button class="h5-cla" id="h5Cla">
        ${c ? `${emblemaCla(c, 40)}<div><b>${c.nome} <span class="cla-tag" style="--cc:${c.cor}">[${c.tag}]</span></b><i>Nível ${c.nivel} · ${famaDe(c.respeito).nome} · ${membros.length} membros${onlineCla ? `<span> · </span><span class="on-ponto"></span><span>${onlineCla} online</span>` : ''}</i></div>`
          : `<span class="h5-cla-ico">${ico('m-cla')}</span><div><b>Sem clã</b><i>Funde um clã ou entre em um para ganhar bônus.</i></div>`}
      </button>
      <div class="h5-missoes"><div class="h5-rot">${ico('m-missoes')} Missões do dia</div>${missoesHtml}</div>
    </aside>
    <div class="h5-baixo">
      <button class="h5-passe" id="h5Passe">
        <span class="h5-passe-nv"><small>Passe</small><b>${passeN}</b></span>
        <div class="h5-passe-barra"><i style="width:${passeFrac}%"></i><span>${passeN >= PASSE_NIVEIS ? 'Completo!' : `${p.passe.xp % PASSE_XP}/${PASSE_XP} XP`}</span></div>
        ${passePegar ? `<span class="h5-bau" title="Recompensas para resgatar">🎁<b class="bolha">${passePegar}</b></span>` : ''}
      </button>
      <div class="h5-lado-dir">
      <div class="h5-online" id="h5Online">${typeof onlineAtivo === 'function' && onlineAtivo() ? `<span class="on-ponto"></span><b>${HUB5.online || 1}</b> online agora` : '<span class="h5-off"></span>Modo local'}</div>
      <div class="h5-jogar-wrap">
        <button class="h5-jogar" id="h5Jogar"><span class="h5-jogar-t">Jogar</span><span class="h5-jogar-m" id="h5ModoNome">${modo.nome}</span></button>
        <button class="h5-modo" id="h5Modo" title="Escolher o modo">▾</button>
        <div class="h5-modos" id="h5Modos">${MODOS_HUB.map(x => {
          const bloq = x.id === 'ranqueada' && !liberada;
          return `<button data-m="${x.id}" class="${x.id === modo.id ? 'on' : ''} ${bloq ? 'bloq' : ''}"><b>${x.nome}${bloq ? ` ${ico('cadeado')}` : ''}${x.novo ? ' <em class="h5-novo">Novo</em>' : ''}</b><span>${bloq ? `Libera com ${PARTIDAS_PARA_RANQUEADA} partidas (${p.partidas}/${PARTIDAS_PARA_RANQUEADA})` : x.d}</span></button>`;
        }).join('')}</div>
      </div>
      </div>
    </div>`);

  // logo, seletor de idioma e selo da conta vão para o topo novo
  const logo = t.querySelector('.mn3-logo'); if (logo) t.querySelector('.h5-logo').appendChild(logo);
  const idi = t.querySelector('.mn4-topo .idi-btn'); if (idi) t.querySelector('.h5-slot-idioma').appendChild(idi);
  const selo = t.querySelector('.mn4-topo .ct-selo'); if (selo) t.querySelector('.h5-slot-selo').appendChild(selo);

  // ações
  t.querySelectorAll('.h5-mb, .h5-at').forEach(b => b.onclick = () => { tocar('abrir'); clicar(b.dataset.alvo); });
  t.querySelector('#h5Perfil').onclick = () => clicar('#mPerfil');
  t.querySelector('#h5Passe').onclick = () => clicar('#mPasse');
  t.querySelector('#h5Cla').onclick = () => { tocar('abrir'); clicar('#mCla'); };
  const modosEl = t.querySelector('#h5Modos');
  t.querySelector('#h5Modo').onclick = (e) => { e.stopPropagation(); tocar('clique'); modosEl.classList.toggle('aberto'); };
  modosEl.querySelectorAll('button').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    if (b.classList.contains('bloq')) { tocar('erro'); return; }
    try { localStorage.setItem('pac.modoHub', b.dataset.m); } catch {}
    modosEl.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    t.querySelector('#h5ModoNome').textContent = MODOS_HUB.find(x => x.id === b.dataset.m).nome;
    modosEl.classList.remove('aberto');
    tocar('selecionar');
  });
  t.querySelector('#h5Jogar').onclick = () => { const md = MODOS_HUB.find(x => x.id === lerModoHub()) || MODOS_HUB[0]; if (md.ir) { tocar('abrir'); md.ir(p); } else clicar(md.alvo); };
  const avisosEl = t.querySelector('#h5Avisos');
  t.querySelector('#h5Sino').onclick = (e) => { e.stopPropagation(); tocar('clique'); avisosEl.classList.toggle('aberto'); };
  avisosEl.querySelectorAll('button').forEach(b => b.onclick = () => { avisosEl.classList.remove('aberto'); avisos[+b.dataset.i].ir(); });
  t.addEventListener('click', () => { modosEl.classList.remove('aberto'); avisosEl.classList.remove('aberto'); });
  // eventos: troca sozinho a cada 6 s e com os pontinhos
  const evs = [...t.querySelectorAll('.h5-ev')], pts = [...t.querySelectorAll('.h5-ev-pontos i')];
  const mostrar = (i) => { HUB5.banner = (i + evs.length) % evs.length; evs.forEach((e, k) => e.classList.toggle('on', k === HUB5.banner)); pts.forEach((e, k) => e.classList.toggle('on', k === HUB5.banner)); };
  pts.forEach(pt => pt.onclick = (e) => { e.stopPropagation(); mostrar(+pt.dataset.i); });
  evs.forEach((e, i) => e.onclick = () => { tocar('abrir'); eventos[i].ir(); });
  mostrar(HUB5.banner);
  HUB5.timer = setInterval(() => { if (!t.isConnected) { clearInterval(HUB5.timer); return; } mostrar(HUB5.banner + 1); }, 6000);
  // parceiro reage ao clique
  t.querySelectorAll('.cl-ator.parceiro, .cl-ator.vitrine').forEach(a => {
    a.style.pointerEvents = 'auto';
    a.onclick = () => {
      a.classList.remove('h5-pula'); void a.offsetWidth; a.classList.add('h5-pula');
      const cor = document.createElement('i'); cor.className = 'h5-coracao'; cor.textContent = a.classList.contains('parceiro') ? '❤' : '★';
      a.appendChild(cor); setTimeout(() => cor.remove(), 900);
      tocar('selecionar');
    };
  });
  // Fichas novas sobem contando
  const vistas = p._fichasVistas ?? p.fichas;
  if (p.fichas > vistas && typeof contarAte === 'function') {
    const el = t.querySelector('#h5Fichas');
    el.parentNode.classList.add('ganhou');
    const ini = vistas, fim = p.fichas, t0 = performance.now();
    const passo = (now) => { const k = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(ini + (fim - ini) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }
  p._fichasVistas = p.fichas;
  ligarPresencaHub();
}
