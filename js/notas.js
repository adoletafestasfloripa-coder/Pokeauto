'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: nota de novidades da atualização
//  Aparece uma vez por versão, quando o jogador entra no HUB depois de
//  uma atualização (quem nunca jogou não vê: o tutorial vem antes).
//  Também abre pelo banner "Atualização" do HUB.
//  Para a próxima versão: troque VERSAO_JOGO e as SECOES_NOTAS.
// =====================================================================

const VERSAO_JOGO = { n: '1.7', id: '1.7.0', nome: 'Comunidade', data: 'Dezembro de 2026' };
const CHAVE_NOTAS = 'pac.versaoVista';

const SECOES_NOTAS = [
  { id: 'ideias', ico: 'm-ideias', cor: '#2fd0c0', titulo: 'Mural de Ideias', resumo: 'Você sugere, a comunidade curte.' },
  { id: 'ranked', ico: 'm-ranqueada', cor: '#ffcf3a', titulo: 'Top 5 da Ranqueada', resumo: 'Os melhores da temporada no HUB.' },
  { id: 'feedback', ico: 'm-creditos', cor: '#3d8bfd', titulo: 'Fale com o dev', resumo: 'Bugs, críticas e elogios direto.' },
  { id: 'extras', ico: 'estrela', cor: '#b06aff', titulo: 'E mais', resumo: 'Pokélatro, abertura e correções.' },
  { id: 'johto', ico: 'liga-poke', cor: '#e2384e', titulo: 'Em breve: Johto', resumo: 'A Geração 2 está a caminho.' },
  { id: 'modos', ico: 'espadas', cor: '#ff8a3a', titulo: 'Da versão 1.6', resumo: 'Turbo, Liga dos Ginásios e Dupla.' },
];

const versaoVista = () => { try { return localStorage.getItem(CHAVE_NOTAS); } catch { return null; } };
const marcarNotasVistas = () => { try { localStorage.setItem(CHAVE_NOTAS, VERSAO_JOGO.id); } catch {} };

function corpoNotas(id) {
  const p = perfilAtual();
  if (id === 'ideias') {
    const exemplo = (pos, curt, on, titulo, cat, cor) => `<div class="id-item"><span class="id-curtir ${on ? 'on' : ''}"><span>❤</span><b>${curt}</b></span><div class="id-corpo"><div class="id-linha1"><span class="id-pos p${pos}">#${pos + 1}</span><b>${titulo}</b></div><div class="id-meta"><span class="id-cat" style="--cc:${cor}">${cat}</span></div></div></div>`;
    return `
      <p class="nt-lead"><b>Agora quem decide as próximas atualizações é você!</b> Abra o botão Ideias no menu do HUB.</p>
      <div class="nt-ideias-ex">${exemplo(0, 42, true, 'Exemplo: Dupla online com amigos', 'Modo de jogo', '#ffb020')}${exemplo(1, 17, false, 'Exemplo: mais Pokémon de Água', 'Pokémon', '#e2384e')}</div>
      <ul class="nt-lista">
        <li>Sugira uma ideia com título, explicação e categoria (até 3 por dia).</li>
        <li>Curta as ideias dos outros jogadores. <b>As mais curtidas entram no jogo!</b></li>
        <li>Acompanhe o que foi planejado e o que já está no jogo, com a resposta do dev.</li>
      </ul>
      <button class="btn b-verde nt-abrir" data-aba="top">Abrir o Mural de Ideias</button>`;
  }
  if (id === 'ranked') {
    return `
      <p class="nt-lead">O HUB agora mostra o Top 5 da Ranqueada da temporada, ao vivo, na coluna da direita.</p>
      <div class="h5-rank nt-rank"><div class="h5-rot">${ico('m-ranqueada')} Top 5 da Ranqueada</div><div class="rk-lista" id="ntRank"><div class="rk-vazio">Carregando...</div></div></div>
      <ul class="nt-lista">
        <li>Medalhas de ouro, prata e bronze para os três primeiros.</li>
        <li>Se você estiver no Top 5, o seu nome aparece em destaque.</li>
        <li>Clique no mural para abrir o Hall da Fama.</li>
      </ul>`;
  }
  if (id === 'feedback') {
    return `
      <p class="nt-lead">Achou um bug? Tem uma crítica ou um elogio? <b>Agora dá para falar direto com o desenvolvedor.</b></p>
      <div class="nt-cards">
        <div class="nt-card" style="--cc:#e2384e"><span class="nt-emo">🐞</span><b>Bug</b><span>Conte o que você fez e o que aconteceu.</span></div>
        <div class="nt-card" style="--cc:#ffb020"><span class="nt-emo">💡</span><b>Sugestão</b><span>Uma ideia só para o dev, sem votação.</span></div>
        <div class="nt-card" style="--cc:#ff7ab8"><span class="nt-emo">💖</span><b>Elogio</b><span>Gostou de algo? Conta pra gente!</span></div>
        <div class="nt-card" style="--cc:#2fc28a"><span class="nt-emo">💬</span><b>Outro</b><span>Qualquer outra coisa.</span></div>
      </div>
      <p class="nt-nota">A mensagem é privada: só o desenvolvedor lê.</p>
      <button class="btn b-verde nt-abrir" data-aba="feedback">Enviar feedback</button>`;
  }
  if (id === 'extras') {
    return `
      <div class="nt-cards">
        <div class="nt-card" style="--cc:#7a5aff"><img class="nt-pokelatro" src="${POKELATRO_URL}icone/icone-192.png" alt=""><b>Conheça o Pokélatro</b><span>O nosso outro jogo! O atalho fica no topo do HUB e abre numa nova aba.</span></div>
        <div class="nt-card" style="--cc:#2fc28a">${ico('m-abertura', 'ico-g')}<b>Abertura sem tremida</b><span>A tela não aparece mais torta por um instante ao abrir o jogo.</span></div>
        <div class="nt-card" style="--cc:#e2384e">${ico('m-pokedex', 'ico-g')}<b>Prévia de Johto</b><span>Uma página nova mostra o que vem na Geração 2.</span></div>
        <div class="nt-card" style="--cc:#ffb020">${ico('m-opcoes', 'ico-g')}<b>Tudo traduzido</b><span>O mural, o ranking e o feedback estão nos 10 idiomas.</span></div>
      </div>`;
  }
  if (id === 'modos') {
    const modo = (m, arte, itens) => `
      <div class="nt-modo" style="--mc:${MODO_INFO[m].cor}">
        <div class="nt-modo-arte">${arte}</div>
        <div class="nt-modo-txt"><b>${MODO_INFO[m].nome}</b><i>${MODO_INFO[m].sub}</i>
          <ul>${itens.map(t => `<li>${t}</li>`).join('')}</ul>
          <button class="btn b-peq nt-ir" data-modo="${m}">Jogar ${MODO_INFO[m].nome}</button></div>
      </div>`;
    return `
      <p class="nt-lead">Chegaram na versão 1.6. Escolha o modo na setinha ao lado do botão JOGAR, no HUB.</p>
      ${modo('turbo', `<div class="nt-turbo"><b>60</b><span>de vida</span><b>5</b><span>rodadas</span></div>`,
        ['Partida pela metade do tempo: estágios de 5 rodadas.', 'Começa no nível 3, com 6 de ouro, e ganha mais ouro e XP por rodada.', 'As derrotas doem 50% a mais. Ótimo para uma partida rápida.'])}
      ${modo('liga', `<div class="nt-ligas">${['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map(id => `<img class="pix" src="${retratoURL(liderPorId(id).avatar)}" alt="">`).join('')}</div>`,
        ['Campanha solo: os 8 Líderes de Kanto, um por ginásio, cada um com uma regra.', 'Perdeu para o líder? Revanche na rodada seguinte.', 'Depois, a Elite dos Quatro e o Campeão. Quem vencer ganha o título e a moldura de Campeão de Kanto.'])}
      ${modo('dupla', `<div class="nt-dupla"><div class="pk-box">${spriteHTML(p ? itemCosmetico('parceiro', p.equipado.parceiro).poke : 25, 'Idle', 2)}</div><span>+</span><div class="pk-box">${spriteHTML(66, 'Idle', 2)}</div></div>`,
        ['Você e um treinador parceiro contra outras 3 duplas.', 'A vida é compartilhada: cada derrota tira vida da dupla.', 'Arraste Pokémon para o painel do parceiro para mandar para ele. Ele também te ajuda!'])}`;
  }
  if (id === 'johto') {
    const ids = [152, 155, 158, 179, 215, 248, 243, 244, 245, 249, 250];
    return `
      <p class="nt-lead">A base da <b>Geração 2</b> já está no jogo. O que vem por aí:</p>
      <div class="nt-johto">${ids.map((n, i) => `<div class="pk-box eb-silh" style="--i:${i}">${spriteHTML(n, 'Idle', 0)}</div>`).join('')}</div>
      <ul class="nt-lista">
        <li>Famílias de Johto, com os <b>tipos Sombrio e Aço</b>.</li>
        <li><b>Dia e noite</b>: alguns tipos ficam mais fortes em cada hora.</li>
        <li><b>Bebês</b> que evoluem por amizade depois de algumas rodadas em campo.</li>
        <li><b>Evolução por item</b>: Steelix, Scizor, Kingdra e Slowking.</li>
        <li>A segunda temporada da Liga, com os 8 Líderes de Johto.</li>
      </ul>`;
  }
  return '';
}

function abrirNotas() {
  tocar('abrir');
  marcarNotasVistas();
  abrirModal(`
    <div class="nt-cab">
      <div class="nt-brilhos">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i};left:${(i * 37) % 100}%;top:${(i * 53) % 100}%"></i>`).join('')}</div>
      <div class="nt-cab-txt"><span class="nt-versao">Atualização ${VERSAO_JOGO.n}</span><h2>${VERSAO_JOGO.nome}</h2><i>${VERSAO_JOGO.data} · veja o que entrou de novo</i></div>
      <div class="nt-cab-arte">${[25, 6, 9, 3].map((id, i) => `<img class="pix" src="${retratoURL(id)}" style="--i:${i}" alt="">`).join('')}</div>
      <button class="jm-fechar" id="ntFechar" title="Fechar">✕</button>
    </div>
    <div class="nt-corpo">
      <nav class="nt-nav">${SECOES_NOTAS.map((s, i) => `<button class="nt-sec ${i ? '' : 'on'}" data-s="${s.id}" style="--sc:${s.cor}"><span class="nt-sec-ico">${ico(s.ico)}</span><span><b>${s.titulo}</b><i>${s.resumo}</i></span></button>`).join('')}</nav>
      <section class="nt-conteudo" id="ntConteudo"></section>
    </div>
    <div class="nt-rodape"><span class="fraco">Obrigado por jogar! Sugestões? Fale com a gente pelo Ko-fi.</span><button class="btn b-grande" id="ntOk">Bora jogar!</button></div>`, 'modal-notas');
  const mostrar = (id) => {
    document.querySelectorAll('.nt-sec').forEach(b => b.classList.toggle('on', b.dataset.s === id));
    const c = $('ntConteudo');
    const s = SECOES_NOTAS.find(x => x.id === id);
    c.style.setProperty('--sc', s.cor);
    c.innerHTML = `<h3>${ico(s.ico)} ${s.titulo}</h3>${corpoNotas(id)}`;
    c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra');
    ativarSprites(c);
    if (typeof pintarPreviasTabuleiro === 'function') pintarPreviasTabuleiro();
    c.querySelectorAll('.nt-ir').forEach(b => b.onclick = () => {
      const p = perfilAtual();
      try { localStorage.setItem('pac.modoHub', b.dataset.modo); } catch {}
      fecharModal();
      if (p) abrirModoIntro(p, b.dataset.modo);
    });
    c.querySelectorAll('.nt-abrir').forEach(b => b.onclick = () => { fecharModal(); abrirIdeias(b.dataset.aba); });
    if (id === 'ranked' && typeof buscarRankHub === 'function') buscarRankHub().then(r => { const el = $('ntRank'); if (el) el.innerHTML = r.lista.length ? linhasRankHub(r.lista, r.euId) : '<div class="rk-vazio">Ninguém pontuou ainda nesta temporada. Jogue a Ranqueada e seja o primeiro!</div>'; });
    c.querySelectorAll('.nt-chip').forEach(b => b.onclick = () => {
      tocar('selecionar');
      c.querySelectorAll('.nt-chip').forEach(x => x.classList.toggle('on', x === b));
      const palco = $('ntVit');
      palco.querySelector('span').textContent = b.firstChild.textContent;
      efeitoVitoria(palco, b.dataset.v, false);
    });
  };
  document.querySelectorAll('.nt-sec').forEach(b => b.onclick = () => { tocar('clique'); mostrar(b.dataset.s); });
  mostrar(SECOES_NOTAS[0].id);
  const fechar = () => { tocar('clique'); fecharModal(); };
  $('ntFechar').onclick = fechar;
  $('ntOk').onclick = fechar;
}

// Mostra sozinha uma vez por versão, quando o HUB abre
const _abrirMenuNotas = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuNotas.apply(this, arguments);
  const p = perfilAtual();
  if (p && versaoVista() !== VERSAO_JOGO.id) {
    if (!p.partidas && !versaoVista()) marcarNotasVistas();          // jogador novo: o tutorial vem primeiro
    else setTimeout(() => { if ($('modal').classList.contains('hidden') && document.querySelector('.tela-menu4')) abrirNotas(); }, 900);
  }
  return r;
};
