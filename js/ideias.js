'use strict';
// =====================================================================
//  MURAL DE IDEIAS + FEEDBACK
//  · Mural: os jogadores sugerem atualizações e curtem as dos outros.
//    As mais curtidas entram no jogo. O dev marca "Planejada" ou
//    "Feita" (e escreve uma resposta) direto no painel do Supabase.
//  · Feedback: mensagem privada para o dev (bug, sugestão, elogio).
//  Tabelas e regras: supabase/migrations/20261204120000_ideias_feedback.sql
// =====================================================================

const IDEIAS = { aba: 'top', lista: [], curti: new Set(), carregando: false, erro: null, cat: 'todas' };
const CATS_IDEIA = [
  { id: 'modo', nome: 'Modo de jogo', cor: '#ffb020' },
  { id: 'pokemon', nome: 'Pokémon', cor: '#e2384e' },
  { id: 'visual', nome: 'Visual', cor: '#b06aff' },
  { id: 'balanceamento', nome: 'Balanceamento', cor: '#3d8bfd' },
  { id: 'outro', nome: 'Outro', cor: '#2fc28a' },
];
const ESTADOS_IDEIA = { aberta: 'Em votação', planejada: 'Planejada', feita: 'Já no jogo!' };
const TIPOS_FB = [
  { id: 'bug', nome: 'Bug', ico: '🐞' }, { id: 'sugestao', nome: 'Sugestão', ico: '💡' },
  { id: 'elogio', nome: 'Elogio', ico: '💖' }, { id: 'outro', nome: 'Outro', ico: '💬' },
];

// ícone de lâmpada para o menu (pixel art 24x24)
(function () {
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const g = c.getContext('2d');
  const px = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  px(8, 2, 8, 1, '#3a2a10'); px(6, 3, 12, 1, '#3a2a10'); px(5, 4, 1, 8, '#3a2a10'); px(18, 4, 1, 8, '#3a2a10');
  px(6, 4, 12, 8, '#ffcf3a'); px(8, 3, 8, 1, '#ffcf3a'); px(6, 12, 12, 2, '#ffb020'); px(5, 12, 1, 2, '#3a2a10'); px(18, 12, 1, 2, '#3a2a10');
  px(7, 14, 10, 1, '#3a2a10'); px(8, 15, 8, 2, '#c8c8d8'); px(8, 17, 8, 1, '#8a8aa0'); px(8, 18, 8, 2, '#c8c8d8'); px(9, 20, 6, 1, '#3a2a10');
  px(8, 5, 2, 3, '#fff6d0'); px(10, 5, 1, 1, '#fff6d0'); px(11, 8, 2, 4, '#ff8a20');
  px(2, 6, 2, 1, '#fff2a0'); px(20, 6, 2, 1, '#fff2a0'); px(11, 0, 2, 1, '#fff2a0'); px(3, 2, 1, 1, '#fff2a0'); px(20, 2, 1, 1, '#fff2a0');
  ICONES['m-ideias'] = c.toDataURL();
})();

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const quandoIdeia = (iso) => {
  const d = (Date.now() - Date.parse(iso)) / 1000;
  if (d < 3600) return `há ${Math.max(1, Math.round(d / 60))} min`;
  if (d < 86400) return `há ${Math.round(d / 3600)} h`;
  return `há ${Math.round(d / 86400)} d`;
};
function erroIdeia(e) {
  const m = (e && (e.message || e)) + '';
  if (m.includes('limite_ideias')) return 'Você já enviou 3 ideias hoje. Volte amanhã!';
  if (m.includes('limite_feedback')) return 'Você já enviou 5 feedbacks hoje. Obrigado! Volte amanhã.';
  if (m.includes('does not exist') || m.includes('schema cache')) return 'O mural está em manutenção. Tente mais tarde.';
  return 'Não foi possível falar com o servidor. Tente de novo.';
}

async function garantirOnlineIdeias() {
  if (onlineAtivo()) return true;
  if (typeof iniciarOnline === 'function') await iniciarOnline();
  return onlineAtivo();
}

async function carregarIdeias() {
  IDEIAS.carregando = true; IDEIAS.erro = null; desenharIdeias();
  try {
    let q = ON.cli.from('ideias').select('*').limit(60);
    if (IDEIAS.aba === 'top') q = q.eq('estado', 'aberta').order('curtidas', { ascending: false }).order('criada', { ascending: false });
    else if (IDEIAS.aba === 'novas') q = q.eq('estado', 'aberta').order('criada', { ascending: false });
    else if (IDEIAS.aba === 'feitas') q = q.in('estado', ['planejada', 'feita']).order('estado').order('curtidas', { ascending: false });
    else if (IDEIAS.aba === 'minhas') q = q.eq('autor', ON.eu).order('criada', { ascending: false });
    const [{ data, error }, { data: minhas }] = await Promise.all([q, ON.cli.from('ideia_curtidas').select('ideia_id').eq('jogador_id', ON.eu)]);
    if (error) throw error;
    IDEIAS.lista = data || [];
    IDEIAS.curti = new Set((minhas || []).map(x => x.ideia_id));
  } catch (e) { IDEIAS.erro = erroIdeia(e); IDEIAS.lista = []; }
  IDEIAS.carregando = false;
  desenharIdeias();
}

function cartaoIdeia(x, pos) {
  const cat = CATS_IDEIA.find(c => c.id === x.categoria) || CATS_IDEIA[4];
  const curti = IDEIAS.curti.has(x.id), minha = x.autor === ON.eu;
  return `<div class="id-item ${x.estado}" data-id="${x.id}">
    <button class="id-curtir ${curti ? 'on' : ''}" data-id="${x.id}" title="${curti ? 'Tirar curtida' : 'Curtir'}" ${x.estado !== 'aberta' ? 'disabled' : ''}><span>❤</span><b>${x.curtidas}</b></button>
    <div class="id-corpo">
      <div class="id-linha1">${IDEIAS.aba === 'top' && pos < 3 ? `<span class="id-pos p${pos}">#${pos + 1}</span>` : ''}<b class="sem-trad">${escHtml(x.titulo)}</b></div>
      ${x.texto ? `<p class="sem-trad">${escHtml(x.texto)}</p>` : ''}
      ${x.resposta ? `<div class="id-resp"><b>Resposta do dev:</b> <span class="sem-trad">${escHtml(x.resposta)}</span></div>` : ''}
      <div class="id-meta"><span class="id-cat" style="--cc:${cat.cor}">${cat.nome}</span>${x.estado !== 'aberta' ? `<span class="id-est ${x.estado}">${ESTADOS_IDEIA[x.estado]}</span>` : ''}<span class="fraco">por <i class="sem-trad">${escHtml(x.autor_nome)}</i></span><span class="fraco">${quandoIdeia(x.criada)}</span>${minha ? '<button class="id-apagar" title="Apagar minha ideia">🗑</button>' : ''}</div>
    </div>
  </div>`;
}

function desenharIdeias() {
  const c = $('idConteudo'); if (!c) return;
  document.querySelectorAll('.id-aba').forEach(b => b.classList.toggle('on', b.dataset.a === IDEIAS.aba));
  if (IDEIAS.aba === 'nova') return formNovaIdeia(c);
  if (IDEIAS.aba === 'feedback') return formFeedback(c);
  if (IDEIAS.carregando) { c.innerHTML = '<div class="id-vazio"><div class="id-girando">💡</div><span>Carregando ideias...</span></div>'; return; }
  if (IDEIAS.erro) { c.innerHTML = `<div class="id-vazio"><span>⚠️</span><br>${IDEIAS.erro}<br><button class="btn b-peq" id="idTentar">Tentar de novo</button></div>`; $('idTentar').onclick = carregarIdeias; return; }
  const lista = IDEIAS.cat === 'todas' ? IDEIAS.lista : IDEIAS.lista.filter(x => x.categoria === IDEIAS.cat);
  c.innerHTML = `
    <div class="id-filtros"><button class="id-f ${IDEIAS.cat === 'todas' ? 'on' : ''}" data-c="todas">Todas</button>${CATS_IDEIA.map(k => `<button class="id-f ${IDEIAS.cat === k.id ? 'on' : ''}" data-c="${k.id}" style="--cc:${k.cor}">${k.nome}</button>`).join('')}</div>
    <div class="id-lista">${lista.length ? lista.map(cartaoIdeia).join('') : `<div class="id-vazio">${IDEIAS.aba === 'minhas' ? 'Você ainda não sugeriu nada.' : IDEIAS.aba === 'feitas' ? 'Nenhuma ideia planejada ainda. Curta as suas favoritas!' : 'Nenhuma ideia aqui ainda. Seja o primeiro!'}<br><button class="btn b-peq b-verde" id="idPrimeira">Sugerir uma ideia</button></div>`}</div>`;
  c.querySelectorAll('.id-f').forEach(b => b.onclick = () => { tocar('clique'); IDEIAS.cat = b.dataset.c; desenharIdeias(); });
  const pri = $('idPrimeira'); if (pri) pri.onclick = () => { tocar('clique'); IDEIAS.aba = 'nova'; desenharIdeias(); };
  c.querySelectorAll('.id-curtir').forEach(b => b.onclick = () => curtirIdeia(b.dataset.id, b));
  c.querySelectorAll('.id-apagar').forEach(b => b.onclick = async () => {
    const id = b.closest('.id-item').dataset.id;
    if (!confirm('Apagar esta ideia? As curtidas dela também somem.')) return;
    const { error } = await ON.cli.from('ideias').delete().eq('id', id);
    if (error) return avisoIdeias(erroIdeia(error), true);
    tocar('clique'); IDEIAS.lista = IDEIAS.lista.filter(x => x.id !== id); desenharIdeias();
  });
}

async function curtirIdeia(id, b) {
  if (b.dataset.ocupado) return;
  b.dataset.ocupado = '1';
  const x = IDEIAS.lista.find(i => i.id === id); if (!x) return;
  const tinha = IDEIAS.curti.has(id);
  // muda na hora e confirma com o servidor
  if (tinha) { IDEIAS.curti.delete(id); x.curtidas = Math.max(0, x.curtidas - 1); } else { IDEIAS.curti.add(id); x.curtidas++; }
  b.classList.toggle('on', !tinha); b.querySelector('b').textContent = x.curtidas;
  if (!tinha) { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); tocar('selecionar'); } else tocar('clique');
  const r = tinha ? await ON.cli.from('ideia_curtidas').delete().eq('ideia_id', id).eq('jogador_id', ON.eu)
    : await ON.cli.from('ideia_curtidas').insert({ ideia_id: id, jogador_id: ON.eu });
  delete b.dataset.ocupado;
  if (r.error && !(r.error.code === '23505')) {   // 23505 = já curtido
    if (tinha) { IDEIAS.curti.add(id); x.curtidas++; } else { IDEIAS.curti.delete(id); x.curtidas--; }
    b.classList.toggle('on', tinha); b.querySelector('b').textContent = x.curtidas;
    avisoIdeias(erroIdeia(r.error), true);
  }
}

function formNovaIdeia(c) {
  let cat = 'modo';
  c.innerHTML = `
    <div class="id-form">
      <p class="id-dica"><span>💡</span> Conte sua ideia para uma próxima atualização. <b>As mais curtidas entram no jogo!</b></p>
      <label>Título da ideia<input id="idTitulo" maxlength="80" placeholder="Ex.: Modo com 2 Pokémon iniciais"></label>
      <label>Explique melhor (opcional)<textarea id="idTexto" maxlength="400" rows="4" placeholder="Como funcionaria? Por que seria legal?"></textarea><i class="id-cont" id="idCont">0/400</i></label>
      <div class="id-rot">Categoria</div>
      <div class="id-cats">${CATS_IDEIA.map(k => `<button class="id-f ${k.id === cat ? 'on' : ''}" data-c="${k.id}" style="--cc:${k.cor}">${k.nome}</button>`).join('')}</div>
      <div class="id-acoes"><span class="fraco">Seja gentil: ideias ofensivas são apagadas. Máximo de 3 por dia.</span><button class="btn b-verde" id="idEnviar">Publicar ideia</button></div>
    </div>`;
  c.querySelectorAll('.id-cats .id-f').forEach(b => b.onclick = () => { tocar('clique'); cat = b.dataset.c; c.querySelectorAll('.id-cats .id-f').forEach(x => x.classList.toggle('on', x === b)); });
  $('idTexto').oninput = () => { $('idCont').textContent = `${$('idTexto').value.length}/400`; };
  $('idEnviar').onclick = async () => {
    const titulo = $('idTitulo').value.trim(), texto = $('idTexto').value.trim();
    if (titulo.length < 4) { tocar('erro'); return avisoIdeias('Escreva um título com pelo menos 4 letras.', true); }
    const bt = $('idEnviar'); bt.disabled = true;
    const p = perfilAtual();
    const { error } = await ON.cli.from('ideias').insert({ autor: ON.eu, autor_nome: String(p ? p.nome : 'Treinador').slice(0, 24), titulo, texto, categoria: cat });
    bt.disabled = false;
    if (error) { tocar('erro'); return avisoIdeias(erroIdeia(error), true); }
    tocar('vitoria'); avisoIdeias('Ideia publicada! Chame os amigos para curtir.');
    IDEIAS.aba = 'novas'; IDEIAS.cat = 'todas'; carregarIdeias();
  };
}

function formFeedback(c) {
  let tipo = 'sugestao';
  c.innerHTML = `
    <div class="id-form">
      <p class="id-dica"><span>✉️</span> Esta mensagem vai só para o desenvolvedor. <b>Achou um bug? Tem uma crítica ou um elogio? Conte aqui!</b></p>
      <div class="id-rot">Tipo</div>
      <div class="id-cats">${TIPOS_FB.map(k => `<button class="id-f ${k.id === tipo ? 'on' : ''}" data-t="${k.id}"><span>${k.ico}</span> ${k.nome}</button>`).join('')}</div>
      <label>Sua mensagem<textarea id="fbTexto" maxlength="600" rows="6" placeholder="Se for um bug, conte o que você fez e o que aconteceu."></textarea><i class="id-cont" id="fbCont">0/600</i></label>
      <div class="id-acoes"><span class="fraco">Obrigado por ajudar a melhorar o jogo!</span><button class="btn b-verde" id="fbEnviar">Enviar feedback</button></div>
    </div>`;
  c.querySelectorAll('.id-cats .id-f').forEach(b => b.onclick = () => { tocar('clique'); tipo = b.dataset.t; c.querySelectorAll('.id-cats .id-f').forEach(x => x.classList.toggle('on', x === b)); });
  $('fbTexto').oninput = () => { $('fbCont').textContent = `${$('fbTexto').value.length}/600`; };
  $('fbEnviar').onclick = async () => {
    const texto = $('fbTexto').value.trim();
    if (texto.length < 3) { tocar('erro'); return avisoIdeias('Escreva sua mensagem antes de enviar.', true); }
    const bt = $('fbEnviar'); bt.disabled = true;
    const p = perfilAtual();
    const { error } = await ON.cli.from('feedbacks').insert({ autor: ON.eu, autor_nome: String(p ? p.nome : 'Treinador').slice(0, 24), tipo, texto, versao: VERSAO_JOGO.id, idioma: (typeof I18N !== 'undefined' && I18N.atual) || 'pt' });
    bt.disabled = false;
    if (error) { tocar('erro'); return avisoIdeias(erroIdeia(error), true); }
    tocar('vitoria'); $('fbTexto').value = ''; $('fbCont').textContent = '0/600';
    avisoIdeias('Feedback enviado. Valeu, treinador!');
  };
}

function avisoIdeias(msg, ruim) {
  const caixa = document.querySelector('.modal-ideias'); if (!caixa) return;
  caixa.querySelector('.id-aviso')?.remove();
  const d = document.createElement('div');
  d.className = 'id-aviso' + (ruim ? ' ruim' : '');
  d.textContent = msg;
  caixa.appendChild(d);
  setTimeout(() => d.remove(), 3200);
}

async function abrirIdeias(aba) {
  tocar('abrir');
  IDEIAS.aba = aba || 'top'; IDEIAS.cat = 'todas';
  abrirModal(`
    <div class="id-cab">
      <div class="id-cab-ico">${ico('m-ideias')}</div>
      <div><h2>Mural de Ideias</h2><i>Sugira atualizações e curta as melhores. <b>As mais curtidas entram no jogo!</b></i></div>
      <button class="jm-fechar" id="idFechar" title="Fechar">✕</button>
    </div>
    <div class="id-abas">
      <button class="id-aba" data-a="top"><span>🔥</span> Mais curtidas</button>
      <button class="id-aba" data-a="novas"><span>🆕</span> Novas</button>
      <button class="id-aba" data-a="feitas"><span>✅</span> Planejadas e feitas</button>
      <button class="id-aba" data-a="minhas"><span>👤</span> Minhas</button>
      <span class="id-esp"></span>
      <button class="id-aba id-nova" data-a="nova"><span>＋</span> Nova ideia</button>
      <button class="id-aba id-fb" data-a="feedback"><span>✉️</span> Feedback</button>
    </div>
    <section class="id-conteudo" id="idConteudo"></section>`, 'modal-ideias');
  $('idFechar').onclick = () => { tocar('clique'); fecharModal(); };
  document.querySelectorAll('.id-aba').forEach(b => b.onclick = () => {
    tocar('clique'); IDEIAS.aba = b.dataset.a; IDEIAS.cat = 'todas';
    if (['nova', 'feedback'].includes(IDEIAS.aba)) desenharIdeias(); else carregarIdeias();
  });
  IDEIAS.carregando = true; desenharIdeias();
  if (!(await garantirOnlineIdeias())) {
    IDEIAS.carregando = false; IDEIAS.erro = 'O mural precisa de internet. Verifique a conexão e tente de novo.';
    desenharIdeias(); return;
  }
  if (['nova', 'feedback'].includes(IDEIAS.aba)) { IDEIAS.carregando = false; desenharIdeias(); } else carregarIdeias();
}
