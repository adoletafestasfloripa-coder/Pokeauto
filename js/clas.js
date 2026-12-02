'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: Clãs
//  · Fundar um clã custa 500 Fichas (o dinheiro que você ganha jogando).
//  · O clã tem NÍVEL (sobe com XP: partidas dos membros e doações de
//    Fichas) e RESPEITO (sobe com boas colocações, cai com as ruins; a
//    Ranqueada vale 50% a mais). O respeito define a fama do clã e a
//    posição no ranking de clãs.
//  · Cada nível dá +1% de Fichas por partida (até +20%) e mais vagas; os
//    níveis 3, 6, 10, 15 e 20 dão molduras exclusivas.
//  · Enquanto o online não existe, os clãs ficam guardados neste
//    navegador e os outros membros e clãs são treinadores simulados.
// =====================================================================

const CLA_PRECO = 500;
const CLA_NIVEL_MAX = 20;
const claXPNivel = (n) => 300 * n;                       // XP para ir do nível n ao n+1
const claVagas = (n) => 10 + 2 * n;
const claBonus = (n) => Math.min(20, n);                 // % de Fichas a mais por partida
const CLA_PREMIOS = { 3: 'm_bussola', 6: 'm_cavaleiro', 10: 'm_rei', 15: 'm_luxo', 20: 'm_lenda' };
const CLA_FAMA = [
  { min: 0, nome: 'Novato', cor: '#9aa4b8' },
  { min: 500, nome: 'Conhecido', cor: '#4ac06a' },
  { min: 1500, nome: 'Respeitado', cor: '#3a9aff' },
  { min: 3500, nome: 'Temido', cor: '#c060ff' },
  { min: 7000, nome: 'Lendário', cor: '#ffb020' },
];
const famaDe = (r) => CLA_FAMA.slice().reverse().find(f => r >= f.min);
const CLA_RESPEITO = [0, 40, 25, 15, 10, 0, -5, -10, -15];
const CLA_CORES = ['#e2384e', '#3d8bfd', '#27a356', '#ffb020', '#9a5af0', '#ff6aa0', '#2ab8b0', '#5a5470'];
const CLA_EMBLEMAS = [6, 9, 3, 25, 150, 149, 94, 130, 143, 131, 59, 65, 68, 76, 115, 142];

// ---------- jogadores simulados (também usados nas Salas) ----------
const APELIDOS = ['AshDoSertão', 'MistyFã99', 'Ruivo_Ketchum', 'TreinadorZé', 'GiovanniBR', 'Pikachu_Turbo', 'LanceDragão', 'DraJoy', 'Bulba_Raiz',
  'EeveeLover', 'Snorlax.zzz', 'CharizardX', 'PsyduckConfuso', 'GengarNoturno', 'Mewtwo_Oficial', 'JigglyCanta', 'KogaNinja', 'Brockzão', 'SabrinaMental',
  'BlaineQuente', 'OnixDuro', 'Magikarp_Lenda', 'DragoniteVoa', 'EquipeRocketBR', 'Lapras_Mar', 'TogepiFofo', 'MachampForte', 'VaporeonAzul', 'JolteonRápido',
  'FlareonBrasa', 'Mestre_Kanto', 'NinaDasCavernas', 'DittoCopiador', 'CuboneSolitário', 'ScytherCorte', 'KabutoAntigo', 'ArcanineFiel', 'StarmieGira',
  'VulpixSeteCaudas', 'NidokingRei', 'MarowakOsso', 'AlakazamQI', 'GolemRolante', 'TaurosEstouro', 'HypnoPêndulo', 'ZubatChato', 'PoliwrathSoco'];
const hashTxt = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const rndDe = (seed) => hdRnd(seed);
const POOL_AVATAR = () => LINHA_KEYS.map(k => LINHAS[k].formas[LINHAS[k].formas.length - 1][0]).filter(id => id < 10000);
function jogadorSimulado(seed, extra = {}) {
  const r = rndDe(seed);
  const av = POOL_AVATAR();
  const molds = Object.keys(MOLDURAS);
  const pdl = Math.floor(r() * 420);
  return {
    sim: true, id: 'sim' + seed, nome: APELIDOS[Math.floor(r() * APELIDOS.length)] + (r() < 0.35 ? Math.floor(r() * 99) : ''),
    avatar: av[Math.floor(r() * av.length)], moldura: r() < 0.7 ? molds[Math.floor(r() * molds.length)] : 'simples',
    pdl, vitorias: Math.floor(r() * 140), titulo: ['Treinador Novato', 'Ás do Passe', 'Treinador Dedicado', 'Lenda do Passe', 'Campeão'][Math.floor(r() * 5)], ...extra,
  };
}

// ---------- os clãs ----------
const CLAS_NPC_BASE = [
  ['Guardiões de Viridian', 'VDR', 3, '#27a356'], ['Chama Eterna', 'CHM', 6, '#e2384e'], ['Maré Azul', 'MAR', 9, '#3d8bfd'],
  ['Equipe Trovão', 'TRV', 25, '#ffb020'], ['Sombras de Lavender', 'LAV', 94, '#9a5af0'], ['Dragões de Blackthorn', 'DRG', 149, '#2a6ad0'],
  ['Pedra Dura', 'PDR', 76, '#8a7a5a'], ['Clube do Snorlax', 'ZZZ', 143, '#2ab8b0'], ['Psíquicos de Saffron', 'PSY', 65, '#ff6aa0'],
  ['Aves Lendárias', 'AVS', 144, '#9ad0ff'], ['Os Mestres', 'MST', 150, '#5a5470'], ['Brasa Rubra', 'RUB', 59, '#ff6a2a'],
];
function clasNPC() {
  const dias = Math.floor((Date.now() - Date.UTC(2026, 10, 1)) / 864e5);   // os clãs simulados crescem com o tempo
  return CLAS_NPC_BASE.map(([nome, tag, emblema, cor], i) => {
    const r = rndDe(hashTxt(tag));
    const respeito = Math.floor(300 + r() * 6500 + dias * (10 + r() * 30));
    const nivel = Math.min(CLA_NIVEL_MAX, 2 + Math.floor(r() * 12 + dias / 12));
    const n = Math.min(claVagas(nivel) - 1, 6 + Math.floor(r() * 14));
    const membros = Array.from({ length: n }, (_, k) => ({ ...jogadorSimulado(hashTxt(tag) + k * 31), cargo: k === 0 ? 'Líder' : k < 3 ? 'Veterano' : 'Membro', contrib: Math.floor(r() * 3000) }));
    return { id: 'npc-' + tag, npc: true, nome, tag, emblema, cor, nivel, xp: Math.floor(r() * claXPNivel(nivel)), respeito, banco: Math.floor(r() * 8000), membros, log: [], criado: 0 };
  });
}
// os clãs deste navegador (fundados aqui ou simulados em que alguém entrou) ficam no armazenamento
function lerClas() { try { return JSON.parse(localStorage.getItem('pac_clas') || '{}'); } catch { return {}; } }
function gravarClas(m) { try { localStorage.setItem('pac_clas', JSON.stringify(m)); } catch {} }
function todosClas() {
  const salvos = lerClas();
  const lista = clasNPC().map(c => salvos[c.id] ? { ...c, ...salvos[c.id], npc: true } : c);
  Object.values(salvos).filter(c => !c.npc).forEach(c => lista.push(c));
  return lista.sort((a, b) => b.respeito - a.respeito);
}
const claPorId = (id) => todosClas().find(c => c.id === id);
function salvarCla(c) { const m = lerClas(); m[c.id] = c; gravarClas(m); }
const meuCla = (p) => (p && p.cla ? claPorId(p.cla) : null);
const tagCla = (p) => { const c = meuCla(p); return c ? `<span class="cla-tag" style="--cc:${c.cor}">[${c.tag}]</span>` : ''; };
function registrarLog(c, txt) { c.log = [{ t: Date.now(), txt }, ...(c.log || [])].slice(0, 30); }

function ganharXPCla(c, p, xp) {
  const antes = c.nivel;
  c.xp += xp;
  while (c.nivel < CLA_NIVEL_MAX && c.xp >= claXPNivel(c.nivel)) { c.xp -= claXPNivel(c.nivel); c.nivel++; registrarLog(c, `O clã subiu para o nível ${c.nivel}!`); }
  if (c.nivel >= CLA_NIVEL_MAX) c.xp = 0;
  // molduras dos níveis: vão para todos os membros deste navegador
  for (let n = antes + 1; n <= c.nivel; n++) if (CLA_PREMIOS[n]) PERFIS.lista.filter(f => f.cla === c.id).forEach(f => { prepararNovidades(f); ganharMoldura(f, CLA_PREMIOS[n]); });
  return c.nivel - antes;
}

// ---------- ações ----------
function fundarCla(p, nome, tag, emblema, cor) {
  nome = String(nome || '').trim().slice(0, 20); tag = String(tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (nome.length < 3) return 'O nome precisa ter pelo menos 3 letras.';
  if (tag.length < 2) return 'A sigla precisa ter de 2 a 4 letras ou números.';
  if (todosClas().some(c => c.tag === tag)) return 'Essa sigla já é de outro clã.';
  if (p.fichas < CLA_PRECO) return `Fundar um clã custa ${CLA_PRECO} Fichas.`;
  if (p.cla) sairDoCla(p);
  p.fichas -= CLA_PRECO;
  const c = { id: 'cla-' + Date.now().toString(36), nome, tag, emblema, cor, nivel: 1, xp: 0, respeito: 0, banco: 0, criado: Date.now(), dono: p.id,
    membros: [{ id: p.id, nome: p.nome, avatar: p.avatar, moldura: p.moldura, cargo: 'Líder', contrib: 0 }], log: [] };
  registrarLog(c, `${p.nome} fundou o clã.`);
  // alguns treinadores simulados entram logo de cara
  for (let k = 0; k < 3; k++) { const s = jogadorSimulado(hashTxt(c.id) + k); c.membros.push({ ...s, cargo: 'Membro', contrib: 0 }); registrarLog(c, `${s.nome} entrou no clã.`); }
  p.cla = c.id;
  salvarCla(c); salvarPerfis();
  return null;
}
function entrarNoCla(p, id) {
  const c = claPorId(id);
  if (!c) return 'Clã não encontrado.';
  if (c.membros.length >= claVagas(c.nivel)) return 'O clã está cheio.';
  if (p.cla) sairDoCla(p);
  c.membros = c.membros.filter(m => m.id !== p.id);
  c.membros.push({ id: p.id, nome: p.nome, avatar: p.avatar, moldura: p.moldura, cargo: 'Membro', contrib: 0 });
  registrarLog(c, `${p.nome} entrou no clã.`);
  p.cla = c.id;
  salvarCla(c); salvarPerfis();
  return null;
}
function sairDoCla(p) {
  const c = meuCla(p);
  p.cla = null;
  if (c) {
    c.membros = c.membros.filter(m => m.id !== p.id);
    registrarLog(c, `${p.nome} saiu do clã.`);
    if (!c.npc && !c.membros.some(m => !m.sim)) { const m = lerClas(); delete m[c.id]; gravarClas(m); }   // clã sem ninguém de verdade acaba
    else { if (c.dono === p.id && c.membros[0]) { c.membros[0].cargo = 'Líder'; c.dono = c.membros[0].id; } salvarCla(c); }
  }
  salvarPerfis();
}
function doarAoCla(p, v) {
  const c = meuCla(p);
  if (!c) return 'Você não está em um clã.';
  v = Math.floor(v);
  if (!(v > 0) || p.fichas < v) return 'Fichas insuficientes.';
  p.fichas -= v;
  c.banco += v;
  const eu = c.membros.find(m => m.id === p.id); if (eu) eu.contrib += v;
  registrarLog(c, `${p.nome} doou ${v} Fichas.`);
  const subiu = ganharXPCla(c, p, v);
  salvarCla(c); salvarPerfis();
  return subiu ? `O clã subiu para o nível ${c.nivel}!` : null;
}

// ---------- cada partida conta para o clã ----------
const _registrarPartidaCla = registrarPartida;
registrarPartida = function (lugar, modo) {
  const r = _registrarPartidaCla(lugar, modo);
  const p = perfilAtual();
  const c = meuCla(p);
  if (!r || !c) return r;
  const bonus = Math.round((r.fichas || 0) * claBonus(c.nivel) / 100);
  if (bonus) { p.fichas += bonus; r.fichas = (r.fichas || 0) + bonus; }
  const xp = 20 + (9 - lugar) * 10;
  const resp = Math.round(CLA_RESPEITO[lugar] * (modo === 'ranqueada' ? 1.5 : 1));
  c.respeito = Math.max(0, c.respeito + resp);
  const eu = c.membros.find(m => m.id === p.id); if (eu) eu.contrib += xp;
  if (lugar === 1) registrarLog(c, `${p.nome} venceu uma partida${modo === 'ranqueada' ? ' ranqueada' : ''}!`);
  const subiu = ganharXPCla(c, p, xp);
  salvarCla(c); salvarPerfis();
  r.cla = { tag: c.tag, cor: c.cor, xp, resp, bonus, subiu, nivel: c.nivel };
  G.ultimoRegistro = r;
  return r;
};
// linha do clã na tela de fim de partida
const _mostrarFimCla = mostrarFim;
mostrarFim = function () {
  _mostrarFimCla();
  const r = G.ultimoRegistro;
  const box = document.querySelector('.fm-premios');
  if (!r || !r.cla || !box) return;
  const d = document.createElement('div');
  d.className = 'fm-pr ' + (r.cla.resp >= 0 ? 'g' : 'm');
  d.innerHTML = `${ico('m-cla', 'ico-g')}<div><b>Clã [${r.cla.tag}]</b> +${r.cla.xp} XP · ${r.cla.resp >= 0 ? '+' : ''}${r.cla.resp} de respeito<span>${r.cla.subiu ? `o clã subiu para o nível ${r.cla.nivel}!` : r.cla.bonus ? `+${r.cla.bonus} Fichas de bônus do clã` : `nível ${r.cla.nivel}`}</span></div>`;
  box.appendChild(d);
  setTimeout(() => d.classList.add('veio'), 900 + box.children.length * 380);
};

// ---------- telas ----------
const CLA_FORM = { emblema: 6, cor: CLA_CORES[0] };
function emblemaCla(c, tam = 64) {
  return `<span class="cla-escudo" style="--cc:${c.cor};--tam:${tam}px"><img class="pix" src="${retratoURL(c.emblema)}" alt=""></span>`;
}
function abrirCla() {
  const p = prepararNovidades(perfilAtual());
  if (!p) return abrirLogin();
  const c = meuCla(p);
  if (p.cla && !c) { p.cla = null; salvarPerfis(); }
  const todos = todosClas();
  const ranking = todos.slice(0, 10).map((x, i) => `<div class="cla-rk ${c && x.id === c.id ? 'eu' : ''}"><span class="cla-pos p${i + 1}">${i + 1}</span>${emblemaCla(x, 32)}<div><b>${x.nome}</b><i style="color:${famaDe(x.respeito).cor}">${famaDe(x.respeito).nome} · nv ${x.nivel}</i></div><span class="cla-resp">${ico('m-fama')} ${x.respeito}</span></div>`).join('');
  let miolo;
  if (!c) {
    const lista = todos.map(x => {
      const cheio = x.membros.length >= claVagas(x.nivel);
      return `<div class="cla-item">${emblemaCla(x, 50)}<div class="cla-item-txt"><b>${x.nome} <span class="cla-tag" style="--cc:${x.cor}">[${x.tag}]</span></b>
        <i>Nível ${x.nivel} · <span style="color:${famaDe(x.respeito).cor}">${famaDe(x.respeito).nome}</span> · ${x.respeito} de respeito · ${x.membros.length}/${claVagas(x.nivel)} membros</i></div>
        <button class="btn b-peq ${cheio ? '' : 'b-azul'} cla-entrar" data-id="${x.id}" ${cheio ? 'disabled' : ''}>${cheio ? 'Cheio' : 'Entrar'}</button></div>`;
    }).join('');
    miolo = `
      <div class="cla-col cla-fundar">
        <h3>${ico('m-cla')} Fundar um clã</h3>
        <div class="cla-previa" id="claPrevia"></div>
        <label>Nome do clã<input id="claNome" maxlength="20" placeholder="Ex.: Guardiões da Rota 1"></label>
        <label>Sigla (2 a 4)<input id="claTag" maxlength="4" placeholder="ROT1"></label>
        <div class="cla-rot">Emblema</div>
        <div class="cla-emblemas">${CLA_EMBLEMAS.map(id => `<button class="cla-emb ${CLA_FORM.emblema === id ? 'on' : ''}" data-id="${id}"><img class="pix" src="${retratoURL(id)}" alt=""></button>`).join('')}</div>
        <div class="cla-rot">Cor</div>
        <div class="cla-cores">${CLA_CORES.map(cor => `<button class="cla-cor ${CLA_FORM.cor === cor ? 'on' : ''}" data-cor="${cor}" style="--cc:${cor}"></button>`).join('')}</div>
        <button class="btn b-grande" id="claFundar" ${p.fichas < CLA_PRECO ? 'disabled' : ''}>Fundar por ${ico('ficha')} ${CLA_PRECO}</button>
        <p class="fraco cla-msg" id="claMsg">${p.fichas < CLA_PRECO ? `Você tem ${p.fichas} Fichas. Jogue mais para juntar ${CLA_PRECO}.` : 'O clã começa no nível 1, com respeito zero.'}</p>
      </div>
      <div class="cla-col cla-lista"><h3>${ico('m-salas')} Clãs procurando membros</h3><div class="cla-itens">${lista}</div></div>`;
  } else {
    const fama = famaDe(c.respeito), prox = CLA_FAMA.find(f => f.min > c.respeito);
    const frac = c.nivel >= CLA_NIVEL_MAX ? 100 : c.xp / claXPNivel(c.nivel) * 100;
    const membros = c.membros.slice().sort((a, b) => (a.cargo === 'Líder' ? -1 : b.cargo === 'Líder' ? 1 : b.contrib - a.contrib)).map(m => `
      <div class="cla-mb ${m.id === p.id ? 'eu' : ''}">${htmlMoldura(m.moldura || 'simples', 34, `<img class="pix" src="${retratoURL(m.avatar)}" alt="">`)}
        <div><b>${m.id === p.id ? p.nome + ' (você)' : m.nome}</b><i>${m.cargo}</i></div><span>${ico('estrela')} ${m.contrib}</span></div>`).join('');
    const proxPremio = Object.keys(CLA_PREMIOS).map(Number).find(n => n > c.nivel);
    const log = (c.log || []).slice(0, 10).map(l => `<div class="cla-log-l"><i>${new Date(l.t).toLocaleDateString('pt-BR')}</i> ${l.txt}</div>`).join('') || '<p class="fraco">Nada por aqui ainda.</p>';
    miolo = `
      <div class="cla-col cla-meu">
        <div class="cla-banner" style="--cc:${c.cor}">
          ${emblemaCla(c, 96)}
          <div class="cla-banner-txt"><div class="cla-nome">${c.nome} <span class="cla-tag" style="--cc:${c.cor}">[${c.tag}]</span></div>
            <div class="cla-fama" style="--fc:${fama.cor}">${ico('m-fama')} ${fama.nome} · <b>${c.respeito}</b> de respeito${prox ? ` <span>(${prox.min - c.respeito} para ${prox.nome})</span>` : ''}</div>
            <div class="cla-nivel"><b>Nível ${c.nivel}</b><div class="cla-barra"><i style="width:${frac}%"></i><span>${c.nivel >= CLA_NIVEL_MAX ? 'Nível máximo' : `${c.xp}/${claXPNivel(c.nivel)} XP`}</span></div></div>
          </div>
        </div>
        <div class="cla-grade2">
          <div class="cla-box"><h4>Bônus do clã</h4>
            <p>${ico('ficha')} <b>+${claBonus(c.nivel)}%</b> de Fichas em cada partida</p>
            <p>${ico('m-salas')} <b>${c.membros.length}/${claVagas(c.nivel)}</b> vagas</p>
            <p>${ico('m-cla')} Banco do clã: <b>${c.banco}</b> Fichas</p>
            ${proxPremio ? `<div class="cla-premio">${htmlMoldura(CLA_PREMIOS[proxPremio], 46, `<img class="pix" src="${retratoURL(p.avatar)}" alt="">`)}<span>No nível <b>${proxPremio}</b>, todos ganham a moldura <b>${MOLDURAS[CLA_PREMIOS[proxPremio]].nome}</b></span></div>` : '<p>Todas as molduras do clã liberadas!</p>'}
          </div>
          <div class="cla-box"><h4>Doar Fichas</h4><p class="fraco">Cada Ficha doada vira 1 XP para o clã.</p>
            <div class="cla-doar">${[50, 100, 250, 500].map(v => `<button class="btn b-peq cla-doa" data-v="${v}" ${p.fichas < v ? 'disabled' : ''}>${ico('ficha')} ${v}</button>`).join('')}</div>
            <p class="fraco">Você tem ${p.fichas} Fichas.</p>
            <h4>Como ganhar respeito</h4><p class="fraco">1º lugar +40 · 2º +25 · 3º +15 · 4º +10 · 6º −5 · 7º −10 · 8º −15. Ranqueada vale 50% a mais.</p>
          </div>
        </div>
        <div class="cla-box"><h4>Atividade</h4><div class="cla-log">${log}</div></div>
        <button class="btn b-peq papel" id="claSair">Sair do clã</button>
      </div>
      <div class="cla-col cla-membros"><h3>${ico('m-salas')} Membros</h3><div class="cla-mbs">${membros}</div></div>`;
  }
  const t = mostrarTela(`
    <div class="ab-cena escura">${camadasHub(horaReal())}</div>
    <div class="cla-caixa caixa">
      <div class="cla-topo"><button class="btn b-peq papel" id="claVoltar">‹ Voltar</button><h2 class="fita fita-grande">Clãs</h2>
        <div class="lj-carteira">${ico('ficha')} <b>${p.fichas}</b> <span>Fichas Poké</span></div></div>
      <div class="cla-corpo">${miolo}
        <div class="cla-col cla-ranking"><h3>${ico('m-fama')} Ranking de clãs</h3>${ranking}
          <p class="fraco cla-local">Os clãs ficam salvos neste navegador; os outros membros e clãs são treinadores simulados até o modo online chegar.</p></div>
      </div>
    </div>`, 'tela-cla');
  t.querySelector('#claVoltar').onclick = () => { tocar('clique'); abrirMenu(); };
  const msg = (txt, erro) => { const m = t.querySelector('#claMsg'); if (m) { m.textContent = txt; m.classList.toggle('erro', !!erro); } else avisoMenu(txt); };
  if (!c) {
    const previa = () => {
      const nome = t.querySelector('#claNome').value || 'Seu clã', tag = (t.querySelector('#claTag').value || 'TAG').toUpperCase();
      t.querySelector('#claPrevia').innerHTML = `${emblemaCla({ emblema: CLA_FORM.emblema, cor: CLA_FORM.cor }, 72)}<div><b>${nome.replace(/</g, '')}</b><span class="cla-tag" style="--cc:${CLA_FORM.cor}">[${tag.replace(/</g, '')}]</span><i>Nível 1 · Novato</i></div>`;
    };
    previa();
    t.querySelector('#claNome').oninput = previa; t.querySelector('#claTag').oninput = previa;
    t.querySelectorAll('.cla-emb').forEach(b => b.onclick = () => { CLA_FORM.emblema = +b.dataset.id; t.querySelectorAll('.cla-emb').forEach(x => x.classList.toggle('on', x === b)); tocar('clique'); previa(); });
    t.querySelectorAll('.cla-cor').forEach(b => b.onclick = () => { CLA_FORM.cor = b.dataset.cor; t.querySelectorAll('.cla-cor').forEach(x => x.classList.toggle('on', x === b)); tocar('clique'); previa(); });
    t.querySelector('#claFundar').onclick = () => {
      const e = fundarCla(p, t.querySelector('#claNome').value, t.querySelector('#claTag').value, CLA_FORM.emblema, CLA_FORM.cor);
      if (e) { tocar('erro'); msg(e, true); return; }
      tocar('fanfarra'); abrirCla();
      efeitoVitoria(tela().querySelector('.cla-banner'), 'estrelas');
    };
    t.querySelectorAll('.cla-entrar').forEach(b => b.onclick = () => { const e = entrarNoCla(p, b.dataset.id); if (e) { tocar('erro'); msg(e, true); return; } tocar('captura'); abrirCla(); });
  } else {
    t.querySelectorAll('.cla-doa').forEach(b => b.onclick = () => {
      const e = doarAoCla(p, +b.dataset.v);
      tocar(e && e.startsWith('O clã subiu') ? 'fanfarra' : 'captura');
      abrirCla();
      if (e) avisoMenu(e);
    });
    t.querySelector('#claSair').onclick = () => {
      if (!t.querySelector('#claSair').dataset.ok) { t.querySelector('#claSair').dataset.ok = 1; t.querySelector('#claSair').textContent = 'Clique de novo para confirmar'; return; }
      sairDoCla(p); tocar('clique'); abrirCla();
    };
  }
}
