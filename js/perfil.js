'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: perfil do treinador (clique na foto do canto
//  superior direito do menu)
//  Abas: Resumo (liga, números da carreira, gráfico das últimas
//  colocações, Pokémon e Bênçãos favoritos) · Histórico · Visual
//  (avatar, moldura, título e nome) · Coleção (insígnias, parceiros,
//  molduras e títulos).
// =====================================================================
const PERFIL = { aba: 'resumo' };

const _abrirMenuPerfil = abrirMenu;
abrirMenu = function () {
  _abrirMenuPerfil();
  const b = document.getElementById('mPerfil');
  if (b) b.onclick = () => { tocar('abrir'); clearInterval(MENU.vida); abrirPerfil('resumo'); };
};

function abrirPerfil(aba = PERFIL.aba) {
  PERFIL.aba = aba;
  const p = prepararNovidades(perfilAtual());
  if (!p) return abrirLogin();
  const s = p.stats || {};
  const liga = ligaDe(p.pdl || 0);
  const T = temporadaAtual();
  const hist = p.historico || [];
  const conqOk = CONQUISTAS.filter(c => c.ok(p)).length;
  const lideres = (s.lideres || []).length;
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const media = hist.length ? (hist.reduce((t, h) => t + h.lugar, 0) / hist.length).toFixed(1) : '—';

  const cab = `
    <div class="pf-cab">
      ${avatarMoldura(p, 112)}
      <div class="pf-nome"><b>${p.nome}</b><i>${p.titulo}</i>
        <div class="pf-chips">
          <span>${ico(liga.ico)} ${liga.nome} · ${p.pdl || 0} pts</span>
          <span>${ico('m-temporada')} Temporada ${T.n}</span>
          <span>${ico('m-passe')} Passe nível ${nivelPasse(p)}</span>
          <span>${ico('m-fichas')} ${p.fichas} Fichas</span>
        </div>
      </div>
      <div class="pf-resumo">
        <div><b>${p.dex3.length}/${LINHA_KEYS.length}</b><i>Pokédex 3★</i></div>
        <div><b>${conqOk}/${CONQUISTAS.length}</b><i>Conquistas</i></div>
        <div><b>${lideres}/${LIDERES.length}</b><i>Insígnias</i></div>
      </div>
    </div>`;
  const abas = [['resumo', 'Resumo', 'm-vitorias'], ['historico', 'Histórico', 'm-historico'], ['visual', 'Visual', 'm-visual'], ['colecao', 'Coleção', 'm-conquistas']]
    .map(([id, nome, ic]) => `<button class="pf-aba ${aba === id ? 'on' : ''}" data-aba="${id}">${ico(ic)}${nome}</button>`).join('');

  let corpo = '';
  if (aba === 'resumo') {
    const caixa = (ic, v, n) => `<div class="pf-stat">${ico(ic)}<b>${v}</b><i>${n}</i></div>`;
    const stats = [
      caixa('m-jogar', p.partidas, 'partidas'), caixa('m-ranqueada', p.vitorias, 'vitórias'), caixa('m-conquistas', p.top4, 'Top 4'),
      caixa('m-vitorias', pct(p.vitorias, p.partidas) + '%', 'taxa de vitória'), caixa('m-desafio', pct(p.top4, p.partidas) + '%', 'taxa de Top 4'),
      caixa('m-fama', p.partidas ? (p.melhor || '—') + 'º' : '—', 'melhor colocação'), caixa('m-historico', media === '—' ? '—' : media + 'º', 'colocação média'),
      caixa('m-temporada', p.ranqueadas || 0, 'ranqueadas'), caixa('m-tutorial', s.evolucoes || 0, 'evoluções'), caixa('m-pokedex', s.tres || 0, 'Pokémon 3★'),
      caixa('m-presente', s.shinies || 0, 'brilhantes'), caixa('m-loja', s.compras || 0, 'compras'), caixa('m-troca', s.atualizacoes || 0, 'atualizações'),
      caixa('m-fichas', s.ouroMax || 0, 'maior ouro'), caixa('m-abertura', s.seqMax || 0, 'maior sequência'), caixa('m-opcoes', s.itensFeitos || 0, 'itens montados'),
    ].join('');
    // gráfico das últimas colocações (barra alta = colocação boa)
    const ult = hist.slice(0, 20).reverse();
    const grafico = ult.length ? ult.map(h => `<div class="pf-barra p${Math.min(5, h.lugar)}" style="--h:${(9 - h.lugar) / 8 * 100}%" title="${h.lugar}º · ${new Date(h.quando).toLocaleDateString('pt-BR')}"><span>${h.lugar}</span></div>`).join('')
      : '<p class="fraco">Jogue algumas partidas para ver o gráfico.</p>';
    // favoritos
    const usos = {}, bencaos = {};
    hist.forEach(h => { (h.time || []).forEach(x => { usos[x.lk] = (usos[x.lk] || 0) + 1; }); (h.aumentos || []).forEach(a => { bencaos[a] = (bencaos[a] || 0) + 1; }); });
    const favs = Object.entries(usos).filter(([k]) => LINHAS[k]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const favHtml = favs.length ? favs.map(([k, n], i) => { const L = LINHAS[k], f = L.formas[L.formas.length - 1]; return `<div class="pf-fav" style="--i:${i}"><img class="pix" src="${retratoURL(f[0])}" alt=""><b>${f[1]}</b><i>${n} partida${n > 1 ? 's' : ''}</i><span class="pf-tipos">${L.tipos.map(t => ico(t)).join('')}</span></div>`; }).join('')
      : '<p class="fraco">Ainda sem favoritos.</p>';
    const bHtml = Object.entries(bencaos).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => { const a = aumentoPorId(id); return a ? `<div class="pf-ben">${ico(a.ico)}<b>${a.nome}</b><i>${n}x</i></div>` : ''; }).join('') || '<p class="fraco">Nenhuma Bênção ainda.</p>';
    corpo = `
      <div class="pf-grade-stats">${stats}</div>
      <div class="pf-duas">
        <div class="pf-bloco"><div class="pf-tit">${ico('m-historico')} Últimas colocações</div><div class="pf-grafico">${grafico}</div></div>
        <div class="pf-bloco"><div class="pf-tit">${ico('m-presente')} Bênçãos favoritas</div><div class="pf-bens">${bHtml}</div></div>
      </div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-pokedex')} Pokémon favoritos</div><div class="pf-favs">${favHtml}</div></div>`;
  } else if (aba === 'historico') {
    const nomeModo = { normal: 'Contra bots', ranqueada: 'Ranqueada', desafio: 'Desafio' };
    corpo = `<div class="hi-lista">${hist.map((h, i) => {
      const d = new Date(h.quando);
      const time = (h.time || []).map(x => `<span class="hi-poke ${x.shiny ? 'shiny' : ''}" title="${LINHAS[x.lk] ? LINHAS[x.lk].formas[x.star - 1][1] : ''}"><img class="pix" src="${retratoURL(LINHAS[x.lk] ? LINHAS[x.lk].formas[x.star - 1][0] : 25)}" alt=""><i class="st st${x.star}">${estrelas(x.star)}</i></span>`).join('');
      return `<div class="hi-linha l${h.lugar <= 4 ? 'top' : ''}" style="--i:${i}">
        <div class="hi-lugar p${Math.min(4, h.lugar)}">${h.lugar}º</div>
        <div class="hi-info"><b>${nomeModo[h.modo] || h.modo}${h.desafio ? ` · ${h.desafio}` : ''}</b><i>${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · nível ${h.nivel}</i>
          <div class="hi-extra">${(h.insignias || []).map(id => ico('ins-' + id)).join('')}${(h.aumentos || []).map(id => { const a = aumentoPorId(id); return a ? `<span title="${a.nome}">${ico(a.ico)}</span>` : ''; }).join('')}</div></div>
        <div class="hi-time">${time || '<span class="fraco">sem time</span>'}</div></div>`;
    }).join('') || '<p>Nenhuma partida ainda. Bora jogar!</p>'}</div>`;
  } else if (aba === 'visual') {
    const avs = [...new Set([...AVATARES, ...COSMETICOS.parceiro.filter(c => p.colecao.parceiro.includes(c.id)).map(c => c.poke)])];
    corpo = `
      <div class="pf-bloco"><div class="pf-tit">${ico('m-visual')} Nome do treinador</div>
        <div class="pf-nomebox"><input id="pfNome" maxlength="14" value="${p.nome.replace(/"/g, '&quot;')}"><button class="btn b-peq b-verde" id="pfSalvarNome">Salvar</button></div></div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-jogar')} Avatar</div>
        <div class="pf-avs">${avs.map(id => `<button class="pf-av ${p.avatar === id ? 'on' : ''}" data-av="${id}"><img class="pix" src="${retratoURL(id)}" alt=""></button>`).join('')}</div></div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-conquistas')} Moldura</div>
        <div class="vis-grade">${p.molduras.map(id => `<button class="vis-op ${p.moldura === id ? 'on' : ''}" data-mold="${id}">
          ${htmlMoldura(id, 54, `<img class="pix" src="${retratoURL(p.avatar)}" alt="">`)}<i>${MOLDURAS[id].nome}</i></button>`).join('')}</div></div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-fama')} Título</div>
        <div class="vis-titulos">${p.titulos.map(x => `<button class="vis-tit ${p.titulo === x ? 'on' : ''}" data-tit="${x}">${x}</button>`).join('')}</div></div>`;
  } else {
    const ins = LIDERES.map(L => { const ok = (s.lideres || []).includes(L.id); return `<div class="pf-ins ${ok ? 'ok' : ''}"><img class="pix" src="${ICONES['ins-' + L.id]}" alt=""><b>${L.insignia}</b><i>${L.nome}</i></div>`; }).join('');
    const parcs = COSMETICOS.parceiro.map(c => { const tem = p.colecao.parceiro.includes(c.id); return `<div class="pf-parc ${tem ? 'ok' : ''}" title="${c.nome}${c.passe ? ' (Passe nível ' + c.passe + ')' : ''}"><img class="pix" src="${retratoURL(c.poke)}" alt=""><i>${c.nome}</i></div>`; }).join('');
    const molds = Object.keys(MOLDURAS).map(id => { const tem = p.molduras.includes(id); return `<div class="pf-mold ${tem ? 'ok' : ''}" title="${MOLDURAS[id].nome}">${htmlMoldura(id, 44, ico(tem ? 'm-vitorias' : 'cadeado'), MOLDURAS[id].hd && !tem ? 'bloq' : '')}<i>${MOLDURAS[id].nome.replace('Moldura ', '')}</i></div>`; }).join('');
    corpo = `
      <div class="pf-bloco"><div class="pf-tit">${ico('m-fama')} Insígnias de Kanto · ${lideres}/${LIDERES.length}</div><div class="pf-insignias">${ins}</div></div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-loja')} Parceiros · ${p.colecao.parceiro.length}/${COSMETICOS.parceiro.length}</div><div class="pf-parcs">${parcs}</div></div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-conquistas')} Molduras · ${p.molduras.length}/${Object.keys(MOLDURAS).length}</div><div class="pf-molds">${molds}</div></div>
      <div class="pf-bloco"><div class="pf-tit">${ico('m-visual')} Títulos · ${p.titulos.length}</div><div class="vis-titulos">${p.titulos.map(x => `<span class="vis-tit">${x}</span>`).join('')}</div></div>`;
  }

  const t = telaSecundaria('Perfil do treinador', `${cab}<div class="pf-abas">${abas}</div><div class="pf-corpo">${corpo}</div>`, 'sec-perfil');
  t.querySelectorAll('.pf-aba').forEach(b => b.onclick = () => { tocar('carta'); abrirPerfil(b.dataset.aba); });
  t.querySelectorAll('.pf-av').forEach(b => b.onclick = () => { p.avatar = +b.dataset.av; salvarPerfis(); tocar('selecionar'); abrirPerfil('visual'); });
  t.querySelectorAll('.vis-op').forEach(b => b.onclick = () => { p.moldura = b.dataset.mold; salvarPerfis(); tocar('selecionar'); abrirPerfil('visual'); });
  t.querySelectorAll('button.vis-tit').forEach(b => b.onclick = () => { p.titulo = b.dataset.tit; salvarPerfis(); tocar('selecionar'); abrirPerfil('visual'); });
  const sn = t.querySelector('#pfSalvarNome');
  if (sn) sn.onclick = () => {
    const v = t.querySelector('#pfNome').value.trim();
    if (!v) { tocar('erro'); return; }
    p.nome = v.slice(0, 14); salvarPerfis(); tocar('captura'); abrirPerfil('visual');
  };
}
