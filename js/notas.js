'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: nota de novidades da atualização
//  Aparece uma vez por versão, quando o jogador entra no HUB depois de
//  uma atualização (quem nunca jogou não vê: o tutorial vem antes).
//  Também abre pelo banner "Atualização" do HUB.
//  Para a próxima versão: troque VERSAO_JOGO e as SECOES_NOTAS.
// =====================================================================

const VERSAO_JOGO = { n: '1.6', id: '1.6.0', nome: 'Modos de Jogo', data: 'Dezembro de 2026' };
const CHAVE_NOTAS = 'pac.versaoVista';

const SECOES_NOTAS = [
  { id: 'modos', ico: 'espadas', cor: '#ff8a3a', titulo: 'Três modos novos', resumo: 'Para variar a partida e não enjoar.' },
  { id: 'arenas', ico: 'm-visual', cor: '#2fc28a', titulo: 'Arenas com profundidade', resumo: 'Terraços, copas e 4 tabuleiros novos.' },
  { id: 'pedestais', ico: 'm-pokedex', cor: '#b06aff', titulo: '12 pedestais', resumo: 'O banco do parceiro virou pedestal.' },
  { id: 'vitorias', ico: 'estrela', cor: '#ffcf3a', titulo: '9 estilos de vitória', resumo: 'Comemore do seu jeito.' },
  { id: 'hub', ico: 'm-loja', cor: '#3d8bfd', titulo: 'Menu, Loja e idiomas', resumo: 'HUB novo, Loja com vitrine, 10 idiomas.' },
  { id: 'johto', ico: 'liga-poke', cor: '#e2384e', titulo: 'Em breve: Johto', resumo: 'A Geração 2 está a caminho.' },
];

const versaoVista = () => { try { return localStorage.getItem(CHAVE_NOTAS); } catch { return null; } };
const marcarNotasVistas = () => { try { localStorage.setItem(CHAVE_NOTAS, VERSAO_JOGO.id); } catch {} };

function corpoNotas(id) {
  const p = perfilAtual();
  if (id === 'modos') {
    const modo = (m, arte, itens) => `
      <div class="nt-modo" style="--mc:${MODO_INFO[m].cor}">
        <div class="nt-modo-arte">${arte}</div>
        <div class="nt-modo-txt"><b>${MODO_INFO[m].nome}</b><i>${MODO_INFO[m].sub}</i>
          <ul>${itens.map(t => `<li>${t}</li>`).join('')}</ul>
          <button class="btn b-peq nt-ir" data-modo="${m}">Jogar ${MODO_INFO[m].nome}</button></div>
      </div>`;
    return `
      <p class="nt-lead">Escolha o modo na setinha ao lado do botão <b>JOGAR</b>, no HUB.</p>
      ${modo('turbo', `<div class="nt-turbo"><b>60</b><span>de vida</span><b>5</b><span>rodadas</span></div>`,
        ['Partida pela metade do tempo: estágios de 5 rodadas.', 'Começa no nível 3, com 6 de ouro, e ganha mais ouro e XP por rodada.', 'As derrotas doem 50% a mais. Ótimo para uma partida rápida.'])}
      ${modo('liga', `<div class="nt-ligas">${['brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni'].map(id => `<img class="pix" src="${retratoURL(liderPorId(id).avatar)}" alt="">`).join('')}</div>`,
        ['Campanha solo: os 8 Líderes de Kanto, um por ginásio, cada um com uma regra.', 'Perdeu para o líder? Revanche na rodada seguinte.', 'Depois, a Elite dos Quatro e o Campeão. Quem vencer ganha o título e a moldura de Campeão de Kanto.'])}
      ${modo('dupla', `<div class="nt-dupla"><div class="pk-box">${spriteHTML(p ? itemCosmetico('parceiro', p.equipado.parceiro).poke : 25, 'Idle', 2)}</div><span>+</span><div class="pk-box">${spriteHTML(66, 'Idle', 2)}</div></div>`,
        ['Você e um treinador parceiro contra outras 3 duplas.', 'A vida é compartilhada: cada derrota tira vida da dupla.', 'Arraste Pokémon para o painel do parceiro para mandar para ele. Ele também te ajuda!'])}`;
  }
  if (id === 'arenas') {
    const novos = ['sakura', 'deserto', 'pantano', 'ceu'].map(k => COSMETICOS.tabuleiro.find(c => c.id === k)).filter(Boolean);
    return `
      <p class="nt-lead">As arenas e o menu ganharam um <b>falso 3D</b>: o fundo sobe em terraços de pedra, com escadas, lanternas e árvores que balançam na frente da câmera.</p>
      <div class="nt-grade4">${novos.map(c => `<div class="nt-tab">${previaCosmetico('tabuleiro', c)}<b>${c.nome}</b><span>${c.preco} Fichas</span></div>`).join('')}</div>
      <ul class="nt-lista">
        <li><b>4 tabuleiros novos</b> na Loja, com prévia em cada carta. No Pântano Sombrio é sempre noite!</li>
        <li>Partículas novas: pétalas, areia ao vento e nuvens passando.</li>
        <li>O banco do parceiro acompanha o tabuleiro que você equipou.</li>
        <li>A aba de tabuleiros da Loja abre na hora, sem travadinha.</li>
      </ul>`;
  }
  if (id === 'pedestais') {
    const lista = ['folha', 'pokebola', 'nuvem', 'runas', 'trono', 'celeste'].map(k => COSMETICOS.banco.find(c => c.id === k)).filter(Boolean);
    return `
      <p class="nt-lead">O banco onde o seu parceiro fica virou um <b>pedestal</b>, com brilho e efeitos próprios. São 12 no total, 6 deles novos.</p>
      <div class="nt-grade3">${lista.map(c => `<div class="nt-ped">${previaCosmetico('banco', c)}<b>${c.nome}</b><span>${c.desc || ''}</span></div>`).join('')}</div>
      <p class="nt-nota">Quem já tinha um banco ganhou o pedestal equivalente. Nada foi perdido.</p>`;
  }
  if (id === 'vitorias') {
    const novas = ['petalas', 'bolhas', 'coracoes', 'notas', 'moedas', 'neve', 'chamas', 'aurora', 'lendaria'].map(k => COSMETICOS.vitoria.find(c => c.id === k)).filter(Boolean);
    return `
      <p class="nt-lead">Clique num estilo para ver como fica. Eles aparecem quando você vence uma partida.</p>
      <div class="nt-vit-palco" id="ntVit"><span>Clique num estilo abaixo</span></div>
      <div class="nt-chips">${novas.map(c => `<button class="nt-chip" data-v="${c.id}">${c.nome}<small>${c.preco}</small></button>`).join('')}</div>`;
  }
  if (id === 'hub') {
    return `
      <div class="nt-cards">
        <div class="nt-card" style="--cc:#ffb020">${ico('m-loja', 'ico-g')}<b>HUB novo</b><span>Botões grandes à esquerda, eventos e missões à direita e o JOGAR com seletor de modo.</span></div>
        <div class="nt-card" style="--cc:#b06aff">${ico('m-visual', 'ico-g')}<b>Loja com vitrine</b><span>Item em destaque, raridade em cada carta e contagem da coleção em cada aba.</span></div>
        <div class="nt-card" style="--cc:#3d8bfd">${ico('m-opcoes', 'ico-g')}<b>10 idiomas</b><span>Português, inglês, espanhol, francês, alemão, italiano, japonês, coreano, russo e chinês.</span></div>
        <div class="nt-card" style="--cc:#2fc28a">${ico('m-pokedex', 'ico-g')}<b>Pokédex por região</b><span>Abas de Kanto e Johto para achar as famílias mais rápido.</span></div>
      </div>
      <p class="nt-nota">Também corrigimos sprites cortados na Loja e elementos que se sobrepunham no topo do HUB.</p>`;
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
