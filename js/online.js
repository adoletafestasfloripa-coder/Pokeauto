'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: modo online (Supabase)
//  · Login anônimo: cada navegador vira um jogador; o nome, avatar e
//    moldura do seu perfil vão para a tabela "jogadores".
//  · Salas de verdade: lista, criar, entrar, código, partida rápida;
//    lobby com as vagas do banco, presença (quem está conectado), chat
//    em tempo real e "pronto". O dono começa a partida.
//  · Partida: todos jogam o mesmo elenco (semente da sala). A cada
//    rodada cada um grava o seu time; o jogo espera os outros (até
//    40 s), luta contra o time do adversário da rodada (pares iguais
//    para todos) e grava a vida depois da luta. Quem chega a 0 sai.
//  · Clãs: guardados no servidor (nível, XP, respeito, membros, log).
//  Sem chave configurada (js/online_config.js) tudo continua no modo
//  local com jogadores simulados.
// =====================================================================

const ON = {
  cli: null, eu: null, pronto: false, erro: null,
  clas: [], membros: [], meuCla: null,        // cache dos clãs
  sala: null, canal: null, vagas: [], perfis: {}, presentes: new Set(), chat: [],
  partida: null,                              // estado da partida online
};
const onlineAtivo = () => !!(ON.cli && ON.eu && ON.pronto);

async function iniciarOnline() {
  if (ON.cli || !ONLINE_CFG.chave || typeof supabase === 'undefined') return false;
  try {
    ON.cli = supabase.createClient(ONLINE_CFG.url, ONLINE_CFG.chave, { auth: { persistSession: true, storageKey: 'pac-online' } });
    let { data: { session } } = await ON.cli.auth.getSession();
    if (!session) {
      const r = await ON.cli.auth.signInAnonymously();
      if (r.error) throw r.error;
      session = r.data.session;
    }
    ON.eu = session.user.id;
    await sincronizarPerfilOnline();
    ON.pronto = true;
    carregarClasOnline();
    return true;
  } catch (e) {
    ON.erro = e.message || String(e);
    console.warn('[online]', ON.erro);
    return false;
  }
}
async function sincronizarPerfilOnline() {
  const p = perfilAtual();
  if (!ON.cli || !ON.eu || !p) return;
  const linha = { id: ON.eu, nome: String(p.nome).slice(0, 24), avatar: p.avatar, moldura: p.moldura || 'simples', titulo: p.titulo || 'Treinador Novato',
    pdl: p.pdl || 0, vitorias: p.vitorias || 0, atualizado: new Date().toISOString() };
  const { error } = await ON.cli.from('jogadores').upsert(linha);
  if (error) console.warn('[online] perfil', error.message);
}
async function perfisOnline(ids) {
  const faltam = ids.filter(id => !ON.perfis[id]);
  if (faltam.length) {
    const { data } = await ON.cli.from('jogadores').select('*').in('id', faltam);
    (data || []).forEach(j => { ON.perfis[j.id] = j; });
  }
  return ids.map(id => ON.perfis[id]).filter(Boolean);
}

// =====================================================================
//  CLÃS NO SERVIDOR (as funções do clas.js passam a ler este cache)
// =====================================================================
async function carregarClasOnline() {
  if (!onlineAtivo()) return;
  const [{ data: clas }, { data: membros }] = await Promise.all([
    ON.cli.from('clas').select('*').order('respeito', { ascending: false }).limit(60),
    ON.cli.from('cla_membros').select('*'),
  ]);
  ON.membros = membros || [];
  await perfisOnline([...new Set(ON.membros.map(m => m.jogador_id))]);
  ON.clas = (clas || []).map(c => ({
    ...c, online: true,
    membros: ON.membros.filter(m => m.cla_id === c.id).map(m => {
      const j = ON.perfis[m.jogador_id] || {};
      return { id: m.jogador_id, nome: j.nome || 'Treinador', avatar: j.avatar || 25, moldura: j.moldura || 'simples', cargo: m.cargo, contrib: m.contrib };
    }),
    log: [],
  }));
  const meu = ON.membros.find(m => m.jogador_id === ON.eu);
  ON.meuCla = meu ? meu.cla_id : null;
  const p = perfilAtual();
  if (p) { p.cla = ON.meuCla; salvarPerfis(); }
  if (ON.meuCla) {
    const { data: log } = await ON.cli.from('cla_log').select('*').eq('cla_id', ON.meuCla).order('criado', { ascending: false }).limit(20);
    const c = ON.clas.find(x => x.id === ON.meuCla);
    if (c) c.log = (log || []).map(l => ({ t: Date.parse(l.criado), txt: l.txt }));
  }
}
const _todosClasLocal = todosClas;
todosClas = function () { return onlineAtivo() ? ON.clas : _todosClasLocal(); };
const _claPorIdLocal = claPorId;
claPorId = function (id) { return onlineAtivo() ? ON.clas.find(c => c.id === id) : _claPorIdLocal(id); };
const _meuClaLocal = meuCla;
meuCla = function (p) { if (!onlineAtivo()) return _meuClaLocal(p); if (p && p.cla === null) return null; return ON.clas.find(c => c.id === ON.meuCla) || null; };
const logOnline = (cla, txt) => ON.cli.from('cla_log').insert({ cla_id: cla, txt: txt.slice(0, 120) });

async function fundarClaOnline(p, nome, tag, emblema, cor) {
  nome = String(nome || '').trim().slice(0, 20); tag = String(tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (nome.length < 3) return 'O nome precisa ter pelo menos 3 letras.';
  if (tag.length < 2) return 'A sigla precisa ter de 2 a 4 letras ou números.';
  if (p.fichas < CLA_PRECO) return `Fundar um clã custa ${CLA_PRECO} Fichas.`;
  if (ON.meuCla) await sairDoClaOnline(p);
  const { data, error } = await ON.cli.from('clas').insert({ nome, tag, emblema, cor, dono: ON.eu }).select().single();
  if (error) return /duplicate|unique/i.test(error.message) ? 'Essa sigla já é de outro clã.' : 'Não deu para fundar o clã: ' + error.message;
  const m = await ON.cli.from('cla_membros').insert({ jogador_id: ON.eu, cla_id: data.id, cargo: 'Líder' });
  if (m.error) return 'Não deu para entrar no clã: ' + m.error.message;
  p.fichas -= CLA_PRECO; salvarPerfis();
  await logOnline(data.id, `${p.nome} fundou o clã.`);
  await carregarClasOnline();
  return null;
}
async function entrarNoClaOnline(p, id) {
  if (ON.meuCla) await sairDoClaOnline(p);
  const { error } = await ON.cli.from('cla_membros').insert({ jogador_id: ON.eu, cla_id: id });
  if (error) return /cheio/i.test(error.message) ? 'O clã está cheio.' : 'Não deu para entrar: ' + error.message;
  await logOnline(id, `${p.nome} entrou no clã.`);
  await carregarClasOnline();
  return null;
}
async function sairDoClaOnline(p) {
  const id = ON.meuCla;
  if (!id) return;
  await logOnline(id, `${p.nome} saiu do clã.`);
  await ON.cli.from('cla_membros').delete().eq('jogador_id', ON.eu);
  await carregarClasOnline();
}
async function ganharXPClaOnline(c, xp, resp) {
  let nivel = c.nivel, total = c.xp + xp;
  const antes = nivel;
  while (nivel < CLA_NIVEL_MAX && total >= claXPNivel(nivel)) { total -= claXPNivel(nivel); nivel++; }
  if (nivel >= CLA_NIVEL_MAX) total = 0;
  const upd = { xp: total, nivel, respeito: Math.max(0, c.respeito + (resp || 0)) };
  await ON.cli.from('clas').update(upd).eq('id', c.id);
  Object.assign(c, upd);
  if (nivel > antes) {
    await logOnline(c.id, `O clã subiu para o nível ${nivel}!`);
    const p = perfilAtual();
    for (let n = antes + 1; n <= nivel; n++) if (CLA_PREMIOS[n] && p) { prepararNovidades(p); ganharMoldura(p, CLA_PREMIOS[n]); }
    salvarPerfis();
  }
  return nivel - antes;
}
async function doarAoClaOnline(p, v) {
  const c = meuCla(p);
  if (!c) return 'Você não está em um clã.';
  if (!(v > 0) || p.fichas < v) return 'Fichas insuficientes.';
  p.fichas -= v; salvarPerfis();
  await ON.cli.from('clas').update({ banco: c.banco + v }).eq('id', c.id);
  const eu = ON.membros.find(m => m.jogador_id === ON.eu);
  await ON.cli.from('cla_membros').update({ contrib: (eu ? eu.contrib : 0) + v }).eq('jogador_id', ON.eu);
  await logOnline(c.id, `${p.nome} doou ${v} Fichas.`);
  const subiu = await ganharXPClaOnline(c, v, 0);
  await carregarClasOnline();
  return subiu ? `O clã subiu para o nível ${c.nivel}!` : null;
}
// as ações da tela do clã viram chamadas ao servidor (a tela redesenha quando terminam)
const _fundarLocal = fundarCla, _entrarLocal = entrarNoCla, _sairLocal = sairDoCla, _doarLocal = doarAoCla;
const comEspera = (prom) => { prom.then(e => { if (e) { tocar('erro'); avisoMenu(e); } else tocar('captura'); abrirCla(); }); return null; };
fundarCla = function (p, ...a) { return onlineAtivo() ? comEspera(fundarClaOnline(p, ...a)) : _fundarLocal(p, ...a); };
entrarNoCla = function (p, id) { return onlineAtivo() ? comEspera(entrarNoClaOnline(p, id)) : _entrarLocal(p, id); };
sairDoCla = function (p) { if (onlineAtivo()) { sairDoClaOnline(p).then(() => abrirCla()); return; } return _sairLocal(p); };
doarAoCla = function (p, v) { if (onlineAtivo()) { doarAoClaOnline(p, v).then(m => { if (m) avisoMenu(m); abrirCla(); }); return null; } return _doarLocal(p, v); };
// a tela do clã busca os dados novos antes de abrir
const _abrirClaLocal = abrirCla;
abrirCla = function () {
  if (onlineAtivo() && !abrirCla.carregando) {
    abrirCla.carregando = true;
    carregarClasOnline().finally(() => { abrirCla.carregando = false; _abrirClaLocal(); trocarAvisoLocal(); });
    return;
  }
  _abrirClaLocal();
  trocarAvisoLocal();
};
function trocarAvisoLocal() {
  const n = document.querySelector('.tela-cla .cla-local, .tela-salas .cla-local');
  if (n && onlineAtivo()) n.innerHTML = '<span class="on-ponto"></span> Online: clãs, salas e partidas são com jogadores de verdade.';
}
// partidas contam para o clã no servidor
const _registrarPartidaOnline = registrarPartida;
registrarPartida = function (lugar, modo) {
  if (!onlineAtivo()) return _registrarPartidaOnline(lugar, modo);
  const p = perfilAtual();
  const salvo = p ? p.cla : null;
  if (p) p.cla = null;                       // o clas.js não mexe no clã local
  const r = _registrarPartidaOnline(lugar, modo);
  if (p) p.cla = salvo;
  const c = meuCla(p);
  if (r && c) {
    const bonus = Math.round((r.fichas || 0) * claBonus(c.nivel) / 100);
    if (bonus) { p.fichas += bonus; r.fichas = (r.fichas || 0) + bonus; salvarPerfis(); }
    const xp = 20 + (9 - lugar) * 10, resp = Math.round(CLA_RESPEITO[lugar] * (modo === 'ranqueada' ? 1.5 : 1));
    r.cla = { tag: c.tag, cor: c.cor, xp, resp, bonus, subiu: 0, nivel: c.nivel };
    ganharXPClaOnline(c, xp, resp).then(s => { r.cla.subiu = s; r.cla.nivel = c.nivel; });
    const eu = ON.membros.find(m => m.jogador_id === ON.eu);
    ON.cli.from('cla_membros').update({ contrib: (eu ? eu.contrib : 0) + xp }).eq('jogador_id', ON.eu);
    if (lugar === 1) logOnline(c.id, `${p.nome} venceu uma partida${modo === 'ranqueada' ? ' ranqueada' : ''}!`);
    G.ultimoRegistro = r;
  }
  sincronizarPerfilOnline();
  return r;
};

// =====================================================================
//  SALAS DE VERDADE
// =====================================================================
async function listarSalasOnline() {
  const { data: salas, error } = await ON.cli.from('salas').select('*').in('estado', ['espera', 'jogo']).order('atualizada', { ascending: false }).limit(40);
  if (error) throw error;
  const ids = (salas || []).map(s => s.id);
  const { data: vagas } = ids.length ? await ON.cli.from('sala_jogadores').select('sala_id,jogador_id').in('sala_id', ids) : { data: [] };
  await perfisOnline([...new Set((salas || []).map(s => s.dono))]);
  const agora = Date.now();
  return (salas || []).map(s => {
    const dono = ON.perfis[s.dono] || { nome: 'Treinador', avatar: 25, moldura: 'simples', pdl: 0 };
    const cla = ON.clas.find(c => c.membros.some(m => m.id === s.dono)) || null;
    return { id: s.id, online: true, nome: s.nome, modo: s.modo, privada: s.privada, codigo: s.codigo, emJogo: s.estado === 'jogo',
      n: (vagas || []).filter(v => v.sala_id === s.id).length, dono: { ...dono, cla }, velha: agora - Date.parse(s.atualizada) > 30 * 60e3 };
  }).filter(s => s.n > 0 && !s.velha && !s.privada);
}
const _abrirSalasLocal = abrirSalas;
abrirSalas = function () {
  if (!onlineAtivo()) return _abrirSalasLocal();
  pararSalaOnline();
  listarSalasOnline().then(lista => {
    SALA.lista = Object.assign(lista, { base: Math.floor(Date.now() / 60000) });
    const gerar = gerarSalas;
    gerarSalas = () => SALA.lista;          // a tela usa a lista do servidor
    try { _abrirSalasLocal(); } finally { gerarSalas = gerar; }
    ligarSalasOnline();
  }).catch(e => { console.warn('[online] salas', e); _abrirSalasLocal(); });
};
function ligarSalasOnline() {
  const t = tela();
  if (!t || !t.classList.contains('tela-salas')) return;
  trocarAvisoLocal();
  if (!SALA.lista.length) t.querySelector('.sl-lista').innerHTML = '<p class="sl-vazio">Nenhuma sala aberta agora. Crie a sua e chame os amigos com o código!</p>';
  const p = perfilAtual();
  t.querySelector('#slAtualizar').onclick = () => { tocar('carta'); abrirSalas(); };
  t.querySelectorAll('.sl-entrar').forEach(b => b.onclick = () => { tocar('enviar'); entrarSalaOnline(b.dataset.id); });
  t.querySelector('#slRapida').onclick = () => {
    const s = SALA.lista.filter(x => !x.emJogo && x.n < 8).sort((a, b) => b.n - a.n)[0];
    if (!s) { tocar('erro'); t.querySelector('#slMsg').textContent = 'Nenhuma sala com vaga agora. Crie uma!'; return; }
    tocar('enviar'); entrarSalaOnline(s.id);
  };
  t.querySelector('#slCriar').onclick = async () => {
    const modoB = t.querySelector('.sl-opcoes .lj-aba.on');
    const modo = modoB ? modoB.dataset.modo : 'normal';
    const nome = (t.querySelector('#slNome').value || `Sala de ${p.nome}`).slice(0, 40);
    tocar('enviar');
    await sincronizarPerfilOnline();
    const { data, error } = await ON.cli.from('salas').insert({ nome, dono: ON.eu, modo, privada: t.querySelector('#slPriv').checked }).select().single();
    if (error) { tocar('erro'); t.querySelector('#slMsg').textContent = 'Não deu para criar: ' + error.message; return; }
    entrarSalaOnline(data.id);
  };
  t.querySelector('#slEntrarCod').onclick = async () => {
    const cod = t.querySelector('#slCod').value.trim().toUpperCase();
    const { data } = await ON.cli.from('salas').select('id').eq('codigo', cod).eq('estado', 'espera').limit(1);
    if (!data || !data.length) { tocar('erro'); t.querySelector('#slMsg').textContent = 'Nenhuma sala esperando com esse código.'; return; }
    tocar('enviar'); entrarSalaOnline(data[0].id);
  };
}

async function entrarSalaOnline(id) {
  await sincronizarPerfilOnline();
  const { data: s } = await ON.cli.from('salas').select('*').eq('id', id).single();
  if (!s) { avisoMenu('Essa sala não existe mais.'); return abrirSalas(); }
  const ja = await ON.cli.from('sala_jogadores').select('jogador_id').eq('sala_id', id).eq('jogador_id', ON.eu);
  if (!ja.data || !ja.data.length) {
    const { error } = await ON.cli.from('sala_jogadores').insert({ sala_id: id, jogador_id: ON.eu });
    if (error) { tocar('erro'); avisoMenu(/cheia/i.test(error.message) ? 'A sala está cheia.' : /começou/i.test(error.message) ? 'A partida dessa sala já começou.' : error.message); return abrirSalas(); }
  }
  ON.sala = s; ON.chat = []; ON.presentes = new Set();
  await recarregarVagas();
  ON.canal = ON.cli.channel('sala:' + id, { config: { presence: { key: ON.eu }, broadcast: { self: true } } });
  ON.canal
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sala_jogadores', filter: `sala_id=eq.${id}` }, () => recarregarVagas().then(desenharLobbyOnline))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'salas', filter: `id=eq.${id}` }, (ev) => {
      if (ev.eventType === 'DELETE') { pararSalaOnline(); avisoMenu('O dono fechou a sala.'); return abrirSalas(); }
      ON.sala = ev.new;
      if (ev.new.estado === 'jogo' && !ON.partida) comecarPartidaOnline();
    })
    .on('broadcast', { event: 'chat' }, ({ payload }) => { ON.chat.push(payload); desenharChatOnline(); const s = document.querySelector(`.se-slot[data-id="${payload.id}"]`); if (s && payload.id !== ON.eu) { const b = document.createElement('div'); b.className = 'se-balao'; b.textContent = payload.txt; s.appendChild(b); setTimeout(() => b.remove(), 2600); } })
    .on('presence', { event: 'sync' }, () => { ON.presentes = new Set(Object.keys(ON.canal.presenceState())); desenharLobbyOnline(); })
    .subscribe(async (st) => { if (st === 'SUBSCRIBED') await ON.canal.track({ em: Date.now() }); });
  ON.chat.push({ sis: true, txt: `Você entrou na sala “${s.nome}”. Código: ${s.codigo}` });
  desenharLobbyOnline(true);
}
async function recarregarVagas() {
  if (!ON.sala) return;
  const { data } = await ON.cli.from('sala_jogadores').select('*').eq('sala_id', ON.sala.id).order('entrou');
  ON.vagas = data || [];
  ON.perfis = Object.fromEntries(Object.entries(ON.perfis).filter(([k]) => !ON.vagas.some(v => v.jogador_id === k)));   // atualiza quem está na sala
  await perfisOnline(ON.vagas.map(v => v.jogador_id));
}
function pararSalaOnline() {
  if (ON.canal) { ON.cli.removeChannel(ON.canal); ON.canal = null; }
  ON.sala = null;
}
async function sairSalaOnline() {
  const s = ON.sala;
  pararSalaOnline();
  if (!s) return;
  if (s.dono === ON.eu) await ON.cli.from('salas').delete().eq('id', s.id);
  else await ON.cli.from('sala_jogadores').delete().eq('sala_id', s.id).eq('jogador_id', ON.eu);
}
window.addEventListener('beforeunload', () => { if (ON.sala && !ON.partida) sairSalaOnline(); });

function desenharChatOnline() {
  const el = document.getElementById('seChat');
  if (!el) return;
  el.innerHTML = ON.chat.slice(-50).map(m => m.sis ? `<div class="se-msg sis">${m.txt}</div>`
    : `<div class="se-msg ${m.id === ON.eu ? 'eu' : ''}"><img class="pix" src="${retratoURL(m.avatar)}" alt=""><b>${m.id === ON.eu ? 'Você' : String(m.nome).replace(/</g, '&lt;')}:</b> ${String(m.txt).replace(/</g, '&lt;')}</div>`).join('');
  el.scrollTop = el.scrollHeight;
}
function desenharLobbyOnline(cheio) {
  const s = ON.sala;
  if (!s) return;
  const souDono = s.dono === ON.eu;
  const vagas = ON.vagas.map(v => ({ v, j: ON.perfis[v.jogador_id] })).filter(x => x.j);
  const meu = ON.vagas.find(v => v.jogador_id === ON.eu);
  const todosProntos = vagas.length >= 2 && vagas.every(x => x.v.pronto || x.v.jogador_id === s.dono);
  const slots = Array.from({ length: 8 }, (_, i) => {
    const x = vagas[i];
    if (!x) return `<div class="se-slot vazio sem-anim"><div class="se-vazio-ico">${ico('m-salas')}</div><span>Esperando treinador…</span><span class="se-cod-mini">Código <b>${s.codigo}</b></span></div>`;
    const { v, j } = x, eu = v.jogador_id === ON.eu, dono = v.jogador_id === s.dono;
    const liga = ligaDe(j.pdl || 0), cla = ON.clas.find(c => c.membros.some(m => m.id === v.jogador_id));
    const on = ON.presentes.has(v.jogador_id) || eu;
    return `<div class="se-slot sem-anim ${eu ? 'eu' : ''} ${v.pronto || dono ? 'pronto' : ''} ${on ? '' : 'off'}" data-id="${v.jogador_id}">
      ${dono ? `<span class="se-coroa" title="Dono da sala">${ico('m-temporada')}</span>` : ''}
      ${souDono && !eu ? `<button class="se-tirar" data-id="${v.jogador_id}" title="Tirar da sala">✕</button>` : ''}
      ${htmlMoldura(j.moldura || 'simples', 74, `<img class="pix" src="${retratoURL(j.avatar)}" alt="">`)}
      <b>${eu ? 'Você' : String(j.nome).replace(/</g, '')}</b>
      ${cla ? `<span class="cla-tag" style="--cc:${cla.cor}">[${cla.tag}]</span>` : '<span class="se-semcla">sem clã</span>'}
      <i>${ico(liga.ico)} ${liga.nome} · ${j.pdl || 0}</i>
      <div class="se-estado">${dono ? '👑 Dono' : v.pronto ? '✓ Pronto' : on ? 'Escolhendo…' : 'Desconectado'}</div>
    </div>`;
  }).join('');
  const acoes = souDono
    ? `<button class="btn b-grande se-comecar" id="seComecar" ${todosProntos ? '' : 'disabled'}>${todosProntos ? 'Começar partida' : vagas.length < 2 ? 'Esperando treinadores…' : 'Esperando todos ficarem prontos'}</button>`
    : `<button class="btn b-grande ${meu && meu.pronto ? 'b-azul' : ''}" id="sePronto">${meu && meu.pronto ? '✓ Pronto (clique para cancelar)' : 'Estou pronto'}</button><p class="fraco se-dica">Quem começa a partida é o dono da sala.</p>`;
  const info = `<span class="sl-modo m-${s.modo}">${s.modo === 'ranqueada' ? 'Ranqueada' : 'Normal'}</span><span class="se-cod">${ico('cadeado')} Código <b>${s.codigo}</b></span><span>${vagas.length}/8 treinadores</span><span class="on-tag"><span class="on-ponto"></span> Online</span>`;
  let t = tela();
  const aberta = !cheio && t && t.classList.contains('tela-sala-espera') && t.dataset.sala === s.id;
  if (aberta) {
    t.querySelector('#seSlots').innerHTML = slots;
    t.querySelector('#seAcoes').innerHTML = acoes;
    t.querySelector('.se-info').innerHTML = info;
  } else {
    t = mostrarTela(`
      <div class="ab-cena escura">${camadasHub(horaReal())}</div>
      <div class="se-caixa caixa">
        <div class="cla-topo"><button class="btn b-peq papel" id="seSair">‹ Sair da sala</button>
          <div class="se-titulo"><h2 class="fita fita-grande">${String(s.nome).replace(/</g, '')}</h2><div class="se-info">${info}</div></div>
          <div class="se-conta" id="seConta"></div></div>
        <div class="se-corpo">
          <div class="se-slots" id="seSlots">${slots}</div>
          <div class="se-lado">
            <div class="se-chat-box"><h4>${ico('m-missoes')} Chat da sala</h4><div class="se-chat" id="seChat"></div>
              <div class="se-enviar"><input id="seTexto" maxlength="120" placeholder="Escreva uma mensagem…"><button class="btn b-peq b-azul" id="seMandar">Enviar</button></div>
              <div class="se-emotes">${['Bora!', 'gl hf', 'kkkk', 'Pronto!', 'Boa!'].map(e => `<button class="se-emote">${e}</button>`).join('')}</div></div>
            <div class="se-acoes" id="seAcoes">${acoes}</div>
            <p class="fraco se-dica">Passe o código <b>${s.codigo}</b> para os amigos entrarem.</p>
          </div>
        </div>
      </div>`, 'tela-sala-espera');
    t.dataset.sala = s.id;
    const p = perfilAtual();
    const mandar = (txt) => {
      txt = String(txt || '').trim().slice(0, 120); if (!txt || !ON.canal) return;
      ON.canal.send({ type: 'broadcast', event: 'chat', payload: { id: ON.eu, nome: p.nome, avatar: p.avatar, txt } });
      tocar('clique');
    };
    t.querySelector('#seMandar').onclick = () => { mandar(t.querySelector('#seTexto').value); t.querySelector('#seTexto').value = ''; };
    t.querySelector('#seTexto').onkeydown = (e) => { if (e.key === 'Enter') { mandar(e.target.value); e.target.value = ''; } e.stopPropagation(); };
    t.querySelectorAll('.se-emote').forEach(b => b.onclick = () => mandar(b.textContent));
    t.querySelector('#seSair').onclick = async () => { tocar('clique'); await sairSalaOnline(); abrirSalas(); };
  }
  desenharChatOnline();
  const bp = t.querySelector('#sePronto');
  if (bp) bp.onclick = async () => { tocar('selecionar'); await ON.cli.from('sala_jogadores').update({ pronto: !(meu && meu.pronto) }).eq('sala_id', s.id).eq('jogador_id', ON.eu); };
  const bc = t.querySelector('#seComecar');
  if (bc) bc.onclick = async () => { if (bc.disabled) return; bc.disabled = true; tocar('abrir'); await ON.cli.from('salas').update({ estado: 'jogo', atualizada: new Date().toISOString() }).eq('id', s.id); };
  t.querySelectorAll('.se-tirar').forEach(b => b.onclick = async () => { tocar('clique'); await ON.cli.from('sala_jogadores').delete().eq('sala_id', s.id).eq('jogador_id', b.dataset.id); });
  if (ON.vagas.length && !ON.vagas.some(v => v.jogador_id === ON.eu)) { pararSalaOnline(); avisoMenu('Você saiu da sala.'); abrirSalas(); }
}

// =====================================================================
//  A PARTIDA ONLINE
// =====================================================================
const RODADA_ESPERA_MS = 40000;
const chaveRodada = () => G.estagio * 100 + G.rodada;

function comecarPartidaOnline() {
  const s = ON.sala, p = perfilAtual();
  const ids = ON.vagas.map(v => v.jogador_id).filter(id => ON.perfis[id]).sort();
  if (ids.length < 2) return;
  ON.partida = { sala: s.id, semente: s.semente, modo: s.modo, ids, ultimos: {}, esperando: false, liberado: false, faltas: {} };
  // conta regressiva curta e começa (todos começam juntos pelo aviso do banco)
  const el = document.getElementById('seConta');
  let n = 3;
  const passo = () => {
    if (el) { el.textContent = n; el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
    tocar('selecionar');
    if (n-- > 0) return setTimeout(passo, 800);
    // o mesmo elenco para todos: o sorteio usa a semente da sala
    G.semearElenco = s.semente;
    clearInterval(MENU.vida);
    esconderTelas();
    comecarPartida(s.modo);
    G.semearElenco = null;
    G.eu.nome = p.nome; G.eu.avatar = p.avatar; G.eu.id = ON.eu; G.eu.uid = ON.eu;
    // os outros treinadores da sala entram no lugar dos bots (sem bots extras)
    const outros = ids.filter(id => id !== ON.eu).map(id => {
      const j = ON.perfis[id];
      const P = novoJogador({ nome: String(j.nome).slice(0, 14), avatar: j.avatar }, false);
      P.id = id; P.remoto = true; P.moldura = j.moldura;
      return P;
    });
    G.jogadores.filter(P => !P.humano).forEach(P => { todasPecas(P).forEach(e => devolverAoPool(e.p)); });
    G.jogadores = [G.eu, ...outros];
    G.online = ON.partida;
    assinarRodadas();
    renderTudo();
    anunciar('Partida online!');
  };
  passo();
}
// sorteio do elenco com a semente da sala
const _sortearElencoOn = sortearElenco;
sortearElenco = function () {
  if (G.semearElenco == null) return _sortearElencoOn();
  const real = Math.random; Math.random = hdRnd(G.semearElenco);
  try { return _sortearElencoOn(); } finally { Math.random = real; }
};
// os jogadores de verdade não são controlados pela máquina
const _turnoBotOn = turnoBot;
turnoBot = function (P) { if (P.remoto) return; return _turnoBotOn(P); };

function assinarRodadas() {
  const O = G.online;
  O.canal = ON.cli.channel('partida:' + O.sala)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rodadas', filter: `sala_id=eq.${O.sala}` }, (ev) => {
      const r = ev.new; if (!r || !r.jogador_id) return;
      const u = O.ultimos[r.jogador_id];
      if (!u || r.rodada >= u.rodada) O.ultimos[r.jogador_id] = r;
      if (O.esperando) atualizarEspera();
    })
    .subscribe();
}
const meuTime = () => G.eu.campo.map(p => ({ lk: p.lk, star: p.star, itens: p.itens.slice(), x: p.x, y: p.y, shiny: !!p.shiny }));
async function gravarRodada(extra = {}) {
  const O = G.online;
  const linha = { sala_id: O.sala, rodada: chaveRodada(), jogador_id: ON.eu, time: { campo: meuTime(), aumentos: (G.eu.aumentos || []).slice() }, nivel: G.eu.nivel, hp: Math.max(0, G.eu.hp), ...extra };
  const { error } = await ON.cli.from('rodadas').upsert(linha);
  if (error) console.warn('[online] rodada', error.message);
  O.ultimos[ON.eu] = { ...(O.ultimos[ON.eu] || {}), ...linha };
}
async function buscarRodada() {
  const O = G.online;
  const { data } = await ON.cli.from('rodadas').select('*').eq('sala_id', O.sala).eq('rodada', chaveRodada());
  (data || []).forEach(r => { O.ultimos[r.jogador_id] = r; });
}
// aplica nos treinadores remotos o último time e a vida que eles gravaram
function aplicarRemotos(final) {
  const O = G.online, k = chaveRodada();
  G.jogadores.filter(P => P.remoto && P.vivo).forEach(P => {
    const r = O.ultimos[P.id];
    if (!r) return;
    const hp = final && r.rodada === k && r.hp_final != null ? r.hp_final : r.hp;
    P.hp = hp; P.nivel = r.nivel || P.nivel;
    const t = r.time || {};
    if (t.campo) P.campo = t.campo.map(x => ({ ...novaPeca(x.lk, x.star, x.itens || []), x: x.x, y: x.y, shiny: !!x.shiny }));
    P.aumentos = t.aumentos || [];
  });
}
function eliminarRemotos() {
  const caidos = G.jogadores.filter(P => P.remoto && P.vivo && P.hp <= 0).sort((a, b) => a.hp - b.hp);
  let lugar = vivosLobby().length;
  caidos.forEach(P => { P.vivo = false; P.hp = 0; P.colocacao = lugar--; });
}

// Antes de lutar: grava o seu time e espera os outros
const _comecarLutaOn = comecarLuta;
comecarLuta = function () {
  const O = G.online;
  if (!O || O.liberado) return _comecarLutaOn();
  if (!emPrep() || O.esperando) return;
  if (G.escolhaAumento) return mostrarAumentos();
  preencherAutomatico(G.eu);
  if (!contarTabuleiro(G.eu)) return aviso('Coloque pelo menos um Pokémon no tabuleiro.');
  O.esperando = true;
  O.inicioEspera = Date.now();
  renderTudo();
  mostrarEspera();
  gravarRodada().then(buscarRodada).then(atualizarEspera);
  O.relogio = setInterval(() => { buscarRodada().then(atualizarEspera); }, 3000);
};
function quemFalta() {
  const O = G.online, k = chaveRodada();
  return G.jogadores.filter(P => P.remoto && P.vivo && !(O.ultimos[P.id] && O.ultimos[P.id].rodada >= k));
}
function mostrarEspera() {
  let d = document.getElementById('onEspera');
  if (!d) { d = document.createElement('div'); d.id = 'onEspera'; d.className = 'on-espera'; $('tabuleiro').appendChild(d); }
  atualizarEspera();
}
function atualizarEspera() {
  const O = G.online;
  if (!O || !O.esperando) return;
  const faltam = quemFalta();
  const resta = Math.max(0, Math.ceil((RODADA_ESPERA_MS - (Date.now() - O.inicioEspera)) / 1000));
  const d = document.getElementById('onEspera');
  if (d) d.innerHTML = `<div class="on-espera-caixa"><div class="on-pokebola"></div><b>Esperando os outros treinadores</b>
    <div class="on-lista">${G.jogadores.filter(P => P.vivo).map(P => `<span class="${faltam.includes(P) ? '' : 'ok'}"><img class="pix" src="${retratoURL(P.avatar)}" alt="">${P.humano ? 'Você' : P.nome}${faltam.includes(P) ? '…' : ' ✓'}</span>`).join('')}</div>
    <i>${faltam.length ? `A luta começa quando todos estiverem prontos (no máximo ${resta}s).` : 'Todos prontos!'}</i></div>`;
  if (!faltam.length || resta <= 0) liberarLuta(faltam);
}
function liberarLuta(faltam) {
  const O = G.online;
  if (!O.esperando) return;
  O.esperando = false;
  clearInterval(O.relogio);
  document.getElementById('onEspera')?.remove();
  // quem não apareceu 3 rodadas seguidas sai da partida
  G.jogadores.filter(P => P.remoto && P.vivo).forEach(P => {
    O.faltas[P.id] = faltam.includes(P) ? (O.faltas[P.id] || 0) + 1 : 0;
    if (O.faltas[P.id] >= 3) P.hp = 0;
  });
  aplicarRemotos(false);
  eliminarRemotos();
  O.liberado = true;
  try { _comecarLutaOn(); } finally { O.liberado = false; }
}

// Pares iguais para todos: ordem sorteada com a semente da sala e da rodada
const _comecarCombateOn = comecarCombate;
comecarCombate = function () {
  const O = G.online;
  if (!O || G.tipo === 'pve') return _comecarCombateOn();
  preencherAutomatico(G.eu);
  if (!contarTabuleiro(G.eu)) return 'Coloque pelo menos um Pokémon no tabuleiro.';
  const vivos = vivosLobby().slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
  vivos.forEach(P => { P.foto = { rodada: nomeRodada(), nivel: P.nivel, campo: P.campo.map(p => ({ lk: p.lk, star: p.star, itens: p.itens.slice(), x: p.x, y: p.y })) }; });
  const r = hdRnd(O.semente + chaveRodada() * 7919);
  for (let i = vivos.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [vivos[i], vivos[j]] = [vivos[j], vivos[i]]; }
  let adv = null, fantasma = false;
  for (let i = 0; i + 1 < vivos.length; i += 2) {
    if (vivos[i] === G.eu) adv = vivos[i + 1];
    if (vivos[i + 1] === G.eu) adv = vivos[i];
  }
  if (!adv) { const outros = vivos.filter(P => P !== G.eu); adv = outros[Math.floor(r() * outros.length)]; fantasma = true; }
  G.resultados = [];
  // a vida dos outros vem do que eles gravarem: a luta só tira vida de você
  G.combate = { tipo: 'pvp', adversario: adv, fantasma: true, copia: fantasma, estado: criarBatalha(listaCombate(G.eu, false), listaCombate(adv, true), true) };
  G.fase = 'batalha';
  return null;
};
// Depois da luta: grava a vida final e lê a dos outros
const _encerrarRodadaOn = encerrarRodada;
encerrarRodada = function () {
  const O = G.online;
  if (!O) return _encerrarRodadaOn();
  G.resultados = [];   // nada de lutas simuladas entre os outros: cada um luta a sua
  const r = _encerrarRodadaOn();
  gravarRodada({ hp_final: Math.max(0, G.eu.hp) });
  return r;
};
const _avancarRodadaOn = avancarRodada;
avancarRodada = function () {
  const O = G.online;
  if (O) { aplicarRemotos(true); eliminarRemotos(); }
  const r = _avancarRodadaOn();
  if (O && G.fase === 'fim') encerrarPartidaOnline();
  return r;
};
function encerrarPartidaOnline() {
  const O = G.online;
  if (!O) return;
  if (O.canal) ON.cli.removeChannel(O.canal);
  if (ON.sala && ON.sala.dono === ON.eu) ON.cli.from('salas').update({ estado: 'fim', atualizada: new Date().toISOString() }).eq('id', O.sala);
  pararSalaOnline();
  G.online = null;
  ON.partida = null;
}
// os treinadores da partida online aparecem com a moldura deles no lobby lateral

// liga ao abrir o menu
const _abrirMenuOn = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuOn.apply(this, arguments);
  if (G.online) encerrarPartidaOnline();
  if (ONLINE_CFG.chave && !ON.cli) iniciarOnline().then(ok => { if (ok) marcarMenuOnline(); });
  else marcarMenuOnline();
  return r;
};
function marcarMenuOnline() {
  const t = tela();
  if (!t || !t.classList.contains('tela-menu4')) return;
  const b = t.querySelector('#mSalas i');
  if (b) b.innerHTML = onlineAtivo() ? '<span class="on-ponto"></span>Online' : 'Lobby e partidas';
  sincronizarPerfilOnline();
}
