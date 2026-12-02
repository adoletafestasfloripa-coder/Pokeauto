'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: Salas e lobby de espera
//  · Lista de salas: filtros, partida rápida, criar sala (pública ou
//    privada com código) e entrar com código.
//  · Lobby: 8 vagas, cada treinador com moldura, liga e clã; os outros
//    entram aos poucos, ficam prontos e conversam no chat. Quem criou a
//    sala pode adicionar ou tirar treinadores e começa a partida; nas
//    salas dos outros, a partida começa sozinha quando todos estão
//    prontos. Os treinadores da sala viram os oponentes da partida.
//  · Enquanto o online não existe, os outros jogadores são simulados.
// =====================================================================

const SALA_NOMES = ['Partida rápida', 'Só os fortes', 'Treino de sinergias', 'Noite de ranqueada', 'Caçadores de lendas', 'Sem choro, só jogo', 'Rumo à Bola Mestra',
  'Galera de Kanto', 'Desafio dos Megas', 'Iniciantes bem-vindos', 'Torneio da Rota 1', 'Liga Pokémon', 'Carrossel ou nada', 'Dragões only', 'Café e auto chess'];
const FALAS_BOT = ['Bora!', 'gl hf', 'Alguém vai de Dragão?', 'Hoje eu pego o Mewtwo', 'Pronto!', 'Boa sorte a todos', 'Essa sala tá forte hein', 'Vou de Água essa',
  'Quem perder paga o próximo café kkk', 'Primeira vez na ranqueada', 'Meu clã tá recrutando!', 'Só falta um', 'Vamos começar?', 'Bora que bora', 'Tô pronto faz tempo',
  'Alguém já fez Mega hoje?', 'Carrossel é tudo', 'Hoje vai ser top 1', 'eae galera', 'Fogo é roubado nessa versão'];
const RESPOSTAS_BOT = ['kkkk', 'Boa!', 'Verdade', 'Pode crer', 'Vamos ver', 'Concordo', 'Haha', 'Bora!'];

const SALA = { lista: [], filtro: 'todas', atual: null, timers: [] };

function gerarSalas() {
  const base = Math.floor(Date.now() / 60000);                // a lista muda a cada minuto
  const r = rndDe(base);
  return Array.from({ length: 12 }, (_, i) => {
    const dono = jogadorSimulado(base * 13 + i);
    const ranq = r() < 0.35;
    const n = 2 + Math.floor(r() * 6);
    const emJogo = r() < 0.2;
    const clas = todosClas();
    const cla = r() < 0.4 ? clas[Math.floor(r() * clas.length)] : null;
    return { id: 's' + base + i, nome: cla && r() < 0.5 ? `Clã [${cla.tag}] recrutando` : SALA_NOMES[Math.floor(r() * SALA_NOMES.length)], dono: { ...dono, cla },
      modo: ranq ? 'ranqueada' : 'normal', n, emJogo, privada: r() < 0.15, ligaMin: ranq && r() < 0.5 ? 100 * (1 + Math.floor(r() * 2)) : 0, seed: base * 97 + i };
  }).sort((a, b) => a.emJogo - b.emJogo || b.n - a.n);
}
const ligaNome = (pdl) => ligaDe(pdl).nome;

function abrirSalas() {
  const p = prepararNovidades(perfilAtual());
  if (!p) return abrirLogin();
  pararSala();
  if (!SALA.lista.length || SALA.lista.base !== Math.floor(Date.now() / 60000)) { SALA.lista = gerarSalas(); SALA.lista.base = Math.floor(Date.now() / 60000); }
  const liberada = p.partidas >= PARTIDAS_PARA_RANQUEADA;
  const filtradas = SALA.lista.filter(s => SALA.filtro === 'todas' || (SALA.filtro === 'vaga' ? !s.emJogo && s.n < 8 : s.modo === SALA.filtro));
  const linhas = filtradas.map(s => {
    const bloq = s.emJogo || s.n >= 8 || (s.modo === 'ranqueada' && !liberada) || (s.ligaMin && (p.pdl || 0) < s.ligaMin);
    const motivo = s.emJogo ? 'Em partida' : s.n >= 8 ? 'Cheia' : s.modo === 'ranqueada' && !liberada ? 'Ranqueada bloqueada' : s.ligaMin && (p.pdl || 0) < s.ligaMin ? `Precisa de ${ligaNome(s.ligaMin)}` : '';
    return `<div class="sl-item ${s.emJogo ? 'jogo' : ''}">
      <div class="sl-dono">${htmlMoldura(s.dono.moldura, 46, `<img class="pix" src="${retratoURL(s.dono.avatar)}" alt="">`)}</div>
      <div class="sl-txt"><b>${s.privada ? ico('cadeado') : ''}${s.nome}</b>
        <i>${s.dono.cla ? `<span class="cla-tag" style="--cc:${s.dono.cla.cor}">[${s.dono.cla.tag}]</span> ` : ''}${s.dono.nome} · ${ico(ligaDe(s.dono.pdl).ico)} ${ligaNome(s.dono.pdl)}</i></div>
      <span class="sl-modo m-${s.modo}">${s.modo === 'ranqueada' ? 'Ranqueada' : 'Normal'}${s.ligaMin ? ` · ${ligaNome(s.ligaMin)}+` : ''}</span>
      <div class="sl-vagas">${Array.from({ length: 8 }, (_, k) => `<i class="${k < s.n ? 'on' : ''}"></i>`).join('')}<span>${s.n}/8</span></div>
      <button class="btn b-peq ${bloq ? '' : 'b-azul'} sl-entrar" data-id="${s.id}" ${bloq ? 'disabled' : ''}>${bloq ? motivo : 'Entrar'}</button>
    </div>`;
  }).join('') || '<p class="fraco">Nenhuma sala com esse filtro.</p>';
  const t = mostrarTela(`
    <div class="ab-cena escura">${camadasHub(horaReal())}</div>
    <div class="sl-caixa caixa">
      <div class="cla-topo"><button class="btn b-peq papel" id="slVoltar">‹ Voltar</button><h2 class="fita fita-grande">Salas</h2>
        <div class="sl-eu">${avatarMoldura(p, 40)}<div><b>${p.nome} ${tagCla(p)}</b><i>${ico(ligaDe(p.pdl || 0).ico)} ${ligaNome(p.pdl || 0)}</i></div></div></div>
      <div class="sl-corpo">
        <div class="sl-esq">
          <div class="sl-filtros">${[['todas', 'Todas'], ['vaga', 'Com vaga'], ['normal', 'Normal'], ['ranqueada', 'Ranqueada']].map(([k, n]) => `<button class="lj-aba ${SALA.filtro === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('')}
            <button class="btn b-peq sl-atualizar" id="slAtualizar">↻ Atualizar</button></div>
          <div class="sl-lista">${linhas}</div>
        </div>
        <div class="sl-dir">
          <button class="mn3-tile t-jogar sl-rapida" id="slRapida"><div class="mn3-grande-ico">${ico('m-jogar')}</div><div class="mn3-txt"><div class="mn3-t">Partida rápida</div><div class="mn3-d">Entra na sala com mais gente</div></div></button>
          <div class="sl-box"><h4>${ico('m-salas')} Criar sala</h4>
            <label>Nome<input id="slNome" maxlength="28" value="Sala de ${p.nome.replace(/"/g, '')}"></label>
            <div class="sl-opcoes"><button class="lj-aba on" data-modo="normal">Normal</button><button class="lj-aba ${liberada ? '' : 'bloq'}" data-modo="ranqueada">Ranqueada</button></div>
            <label class="sl-check"><input type="checkbox" id="slPriv"> Sala privada (entra só com o código)</label>
            <button class="btn b-grande" id="slCriar">Criar sala</button></div>
          <div class="sl-box"><h4>${ico('cadeado')} Entrar com código</h4>
            <div class="sl-codigo"><input id="slCod" maxlength="5" placeholder="ABC12"><button class="btn b-peq b-azul" id="slEntrarCod">Entrar</button></div>
            <p class="fraco cla-msg" id="slMsg"></p></div>
          <p class="fraco cla-local">Modo local: os outros treinadores das salas são simulados até o modo online chegar.</p>
        </div>
      </div>
    </div>`, 'tela-salas');
  let modo = 'normal';
  t.querySelector('#slVoltar').onclick = () => { tocar('clique'); abrirMenu(); };
  t.querySelector('#slAtualizar').onclick = () => { tocar('carta'); SALA.lista = Object.assign(gerarSalas().map(s => ({ ...s, n: Math.max(1, Math.min(8, s.n + Math.floor(Math.random() * 3) - 1)) })), { base: Math.floor(Date.now() / 60000) }); abrirSalas(); };
  t.querySelectorAll('.sl-filtros .lj-aba').forEach(b => b.onclick = () => { tocar('carta'); SALA.filtro = b.dataset.f; abrirSalas(); });
  t.querySelectorAll('.sl-opcoes .lj-aba').forEach(b => b.onclick = () => {
    if (b.dataset.modo === 'ranqueada' && !liberada) { tocar('erro'); t.querySelector('#slMsg').textContent = `A Ranqueada libera com ${PARTIDAS_PARA_RANQUEADA} partidas.`; return; }
    modo = b.dataset.modo; t.querySelectorAll('.sl-opcoes .lj-aba').forEach(x => x.classList.toggle('on', x === b)); tocar('clique');
  });
  t.querySelectorAll('.sl-entrar').forEach(b => b.onclick = () => { const s = SALA.lista.find(x => x.id === b.dataset.id); if (s) { tocar('enviar'); abrirSalaEspera(s, false); } });
  t.querySelector('#slRapida').onclick = () => {
    const s = SALA.lista.filter(x => !x.emJogo && x.n < 8 && (x.modo === 'normal' || liberada) && !(x.ligaMin && (p.pdl || 0) < x.ligaMin) && !x.privada).sort((a, b) => b.n - a.n)[0];
    if (!s) { tocar('erro'); return; }
    tocar('enviar'); abrirSalaEspera(s, false);
  };
  t.querySelector('#slCriar').onclick = () => {
    const priv = t.querySelector('#slPriv').checked;
    const cod = Math.random().toString(36).slice(2, 7).toUpperCase();
    tocar('enviar');
    abrirSalaEspera({ id: 'minha' + Date.now(), nome: (t.querySelector('#slNome').value || 'Minha sala').slice(0, 28), dono: { id: p.id, nome: p.nome }, modo, n: 0, privada: priv, codigo: cod, seed: Date.now() % 100000 }, true);
  };
  t.querySelector('#slEntrarCod').onclick = () => {
    const cod = t.querySelector('#slCod').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(cod)) { tocar('erro'); t.querySelector('#slMsg').textContent = 'O código tem 5 letras ou números.'; return; }
    const r = rndDe(hashTxt(cod));
    const dono = jogadorSimulado(hashTxt(cod));
    tocar('enviar');
    abrirSalaEspera({ id: 'cod' + cod, nome: `Sala privada de ${dono.nome}`, dono, modo: 'normal', n: 2 + Math.floor(r() * 4), privada: true, codigo: cod, seed: hashTxt(cod) }, false);
  };
}

// ---------- o lobby de espera ----------
function pararSala() { SALA.timers.forEach(clearTimeout); SALA.timers = []; clearInterval(SALA.intervalo); SALA.atual = null; }
function agendar(fn, ms) { const id = setTimeout(() => { if (SALA.atual) fn(); }, ms); SALA.timers.push(id); return id; }

function abrirSalaEspera(s, souDono) {
  const p = perfilAtual();
  pararSala();
  const eu = { id: p.id, nome: p.nome, avatar: p.avatar, moldura: p.moldura, pdl: p.pdl || 0, titulo: p.titulo, cla: meuCla(p), eu: true, pronto: false };
  const outros = [];
  if (!souDono) outros.push({ ...s.dono, dono: true, pronto: true });
  for (let k = outros.length; k < s.n; k++) outros.push({ ...jogadorSimulado(s.seed * 7 + k), pronto: Math.random() < 0.5 });
  outros.forEach(o => { if (o.cla === undefined) { const cs = todosClas(); o.cla = Math.random() < 0.35 ? cs[Math.floor(Math.random() * cs.length)] : null; } });
  SALA.atual = { s, souDono, vagas: souDono ? [{ ...eu, dono: true }, ...outros] : [...outros, eu], chat: [], contagem: 0 };
  sistemaChat(`${souDono ? 'Você criou a sala' : 'Você entrou na sala'} “${s.nome}”.`);
  if (s.privada && s.codigo) sistemaChat(`Código da sala: ${s.codigo}`);
  desenharSalaEspera();
  // os outros treinadores vão chegando, ficando prontos e conversando
  const chegar = () => {
    const A = SALA.atual;
    if (!A || A.vagas.length >= 8 || A.contagem) return;
    if (!A.souDono || A.vagas.length < 2 + Math.floor(Math.random() * 6) || Math.random() < 0.6) {
      const novo = { ...jogadorSimulado(Math.floor(Math.random() * 1e9)), pronto: false };
      const cs = todosClas(); novo.cla = Math.random() < 0.35 ? cs[Math.floor(Math.random() * cs.length)] : null;
      A.vagas.push(novo);
      sistemaChat(`${novo.nome} entrou na sala.`);
      tocar('carta');
      agendar(() => { novo.pronto = true; desenharSalaEspera(); conferirInicio(); }, 1500 + Math.random() * 4000);
      if (Math.random() < 0.5) agendar(() => falaSala(novo, FALAS_BOT[Math.floor(Math.random() * FALAS_BOT.length)]), 1200 + Math.random() * 3000);
      desenharSalaEspera();
    }
    agendar(chegar, 1400 + Math.random() * 2600);
  };
  agendar(chegar, 1200);
  SALA.atual.vagas.filter(v => !v.eu && !v.pronto).forEach(v => agendar(() => { v.pronto = true; desenharSalaEspera(); conferirInicio(); }, 2000 + Math.random() * 5000));
  agendar(() => { const v = SALA.atual.vagas.find(x => !x.eu); if (v) falaSala(v, FALAS_BOT[Math.floor(Math.random() * FALAS_BOT.length)]); }, 1800);
}

function sistemaChat(txt) { if (SALA.atual) { SALA.atual.chat.push({ sis: true, txt }); desenharChat(); } }
function falaSala(v, txt) {
  if (!SALA.atual || !SALA.atual.vagas.includes(v)) return;
  SALA.atual.chat.push({ v, txt });
  desenharChat();
  const slot = document.querySelector(`.se-slot[data-id="${CSS.escape(String(v.id))}"]`);
  if (slot) { const b = document.createElement('div'); b.className = 'se-balao'; b.textContent = txt; slot.appendChild(b); setTimeout(() => b.remove(), 2600); }
}
function desenharChat() {
  const el = document.getElementById('seChat');
  if (!el || !SALA.atual) return;
  el.innerHTML = SALA.atual.chat.slice(-40).map(m => m.sis ? `<div class="se-msg sis">${m.txt}</div>`
    : `<div class="se-msg ${m.v.eu ? 'eu' : ''}"><img class="pix" src="${retratoURL(m.v.avatar)}" alt=""><b>${m.v.cla ? `<span class="cla-tag" style="--cc:${m.v.cla.cor}">[${m.v.cla.tag}]</span>` : ''}${m.v.eu ? 'Você' : m.v.nome}:</b> ${m.txt.replace(/</g, '&lt;')}</div>`).join('');
  el.scrollTop = el.scrollHeight;
}

function desenharSalaEspera() {
  const A = SALA.atual;
  if (!A) return;
  const { s, souDono } = A;
  const todosProntos = A.vagas.every(v => v.pronto);
  const slots = Array.from({ length: 8 }, (_, i) => {
    const v = A.vagas[i];
    if (!v) return `<div class="se-slot vazio" style="--i:${i}"><div class="se-vazio-ico">${ico('m-salas')}</div><span>Esperando treinador…</span>${souDono ? '<button class="btn b-peq se-bot">+ Adicionar treinador</button>' : ''}</div>`;
    const liga = ligaDe(v.pdl || 0);
    return `<div class="se-slot ${v.eu ? 'eu' : ''} ${v.pronto ? 'pronto' : ''}" data-id="${v.id}" style="--i:${i}">
      ${v.dono ? `<span class="se-coroa" title="Dono da sala">${ico('m-temporada')}</span>` : ''}
      ${souDono && !v.eu ? `<button class="se-tirar" data-id="${v.id}" title="Tirar da sala">✕</button>` : ''}
      ${htmlMoldura(v.moldura || 'simples', 74, `<img class="pix" src="${retratoURL(v.avatar)}" alt="">`)}
      <b>${v.eu ? 'Você' : v.nome}</b>
      ${v.cla ? `<span class="cla-tag" style="--cc:${v.cla.cor}">[${v.cla.tag}]</span>` : '<span class="se-semcla">sem clã</span>'}
      <i>${ico(liga.ico)} ${liga.nome} · ${v.pdl || 0}</i>
      <div class="se-estado">${v.pronto ? '✓ Pronto' : 'Escolhendo…'}</div>
    </div>`;
  }).join('');
  const meu = A.vagas.find(v => v.eu);
  const podeComecar = souDono && A.vagas.length >= 2 && todosProntos;
  const acoes = `<button class="btn b-grande ${meu.pronto ? 'b-azul' : ''}" id="sePronto">${meu.pronto ? '✓ Pronto (clique para cancelar)' : 'Estou pronto'}</button>
    ${souDono ? `<button class="btn b-grande se-comecar" id="seComecar" ${podeComecar ? '' : 'disabled'}>${podeComecar ? 'Começar partida' : A.vagas.length < 2 ? 'Esperando treinadores…' : 'Esperando todos ficarem prontos'}</button>`
      : `<p class="fraco se-dica">${A.vagas.length >= 8 && todosProntos ? 'Todos prontos! A partida vai começar.' : 'A partida começa quando a sala encher e todos estiverem prontos.'}</p>`}`;
  const info = `<span class="sl-modo m-${s.modo}">${s.modo === 'ranqueada' ? 'Ranqueada' : 'Normal'}</span>${s.privada && s.codigo ? `<span class="se-cod">${ico('cadeado')} Código <b>${s.codigo}</b></span>` : ''}<span>${A.vagas.length}/8 treinadores</span>`;
  // a tela já está aberta: troca só as vagas, os botões e a contagem (o chat e o que você digita ficam)
  let t = tela();
  const aberta = t && t.classList.contains('tela-sala-espera') && t.dataset.sala === s.id;
  if (aberta) {
    t.querySelector('#seSlots').innerHTML = slots;
    t.querySelector('#seAcoes').innerHTML = acoes;
    t.querySelector('.se-info').innerHTML = info;
  } else {
    t = mostrarTela(`
    <div class="ab-cena escura">${camadasHub(horaReal())}</div>
    <div class="se-caixa caixa">
      <div class="cla-topo"><button class="btn b-peq papel" id="seSair">‹ Sair da sala</button>
        <div class="se-titulo"><h2 class="fita fita-grande">${s.nome.replace(/</g, '')}</h2>
          <div class="se-info">${info}</div></div>
        <div class="se-conta" id="seConta">${A.contagem ? A.contagem : ''}</div></div>
      <div class="se-corpo">
        <div class="se-slots" id="seSlots">${slots}</div>
        <div class="se-lado">
          <div class="se-chat-box"><h4>${ico('m-missoes')} Chat da sala</h4><div class="se-chat" id="seChat"></div>
            <div class="se-enviar"><input id="seTexto" maxlength="80" placeholder="Escreva uma mensagem…"><button class="btn b-peq b-azul" id="seMandar">Enviar</button></div>
            <div class="se-emotes">${['Bora!', 'gl hf', 'kkkk', 'Pronto!', 'Boa!'].map(e => `<button class="se-emote">${e}</button>`).join('')}</div></div>
          <div class="se-acoes" id="seAcoes">${acoes}</div>
          <p class="fraco se-dica">As vagas que sobrarem na partida são preenchidas por treinadores de Kanto.</p>
        </div>
      </div>
    </div>`, 'tela-sala-espera');
    t.dataset.sala = s.id;
    desenharChat();
    t.querySelector('#seSair').onclick = () => { tocar('clique'); pararSala(); abrirSalas(); };
    const mandar = (txt) => {
      txt = String(txt || '').trim(); if (!txt) return;
      A.chat.push({ v: meu, txt }); desenharChat(); tocar('clique');
      const quem = A.vagas.filter(v => !v.eu);
      if (quem.length && Math.random() < 0.7) { const v = quem[Math.floor(Math.random() * quem.length)]; agendar(() => falaSala(v, RESPOSTAS_BOT[Math.floor(Math.random() * RESPOSTAS_BOT.length)]), 800 + Math.random() * 1500); }
    };
    t.querySelector('#seMandar').onclick = () => { mandar(t.querySelector('#seTexto').value); t.querySelector('#seTexto').value = ''; };
    t.querySelector('#seTexto').onkeydown = (e) => { if (e.key === 'Enter') { mandar(e.target.value); e.target.value = ''; } e.stopPropagation(); };
    t.querySelectorAll('.se-emote').forEach(b => b.onclick = () => mandar(b.textContent));
  }
  A.vistos = A.vistos || new Set();
  t.querySelectorAll('.se-slot').forEach(el => { const id = el.dataset.id || ''; if (aberta && A.vistos.has(id)) el.classList.add('sem-anim'); A.vistos.add(id); });
  t.querySelector('#sePronto').onclick = () => { meu.pronto = !meu.pronto; tocar('selecionar'); if (!meu.pronto) cancelarContagem(); desenharSalaEspera(); conferirInicio(); };
  t.querySelectorAll('.se-bot').forEach(b => b.onclick = () => {
    const novo = { ...jogadorSimulado(Math.floor(Math.random() * 1e9)), pronto: false }; novo.cla = null;
    A.vagas.push(novo); sistemaChat(`${novo.nome} entrou na sala.`); tocar('carta');
    agendar(() => { novo.pronto = true; desenharSalaEspera(); conferirInicio(); }, 800 + Math.random() * 2000);
    desenharSalaEspera();
  });
  t.querySelectorAll('.se-tirar').forEach(b => b.onclick = () => {
    const v = A.vagas.find(x => String(x.id) === b.dataset.id); if (!v) return;
    A.vagas.splice(A.vagas.indexOf(v), 1); sistemaChat(`${v.nome} foi tirado da sala.`); tocar('clique'); cancelarContagem(); desenharSalaEspera();
  });
  const bc = t.querySelector('#seComecar');
  if (bc) bc.onclick = () => { if (!bc.disabled) iniciarContagem(); };
}
function conferirInicio() {
  const A = SALA.atual;
  if (!A || A.souDono || A.contagem) return;
  if (A.vagas.length >= 8 && A.vagas.every(v => v.pronto)) iniciarContagem();
}
function iniciarContagem() {
  const A = SALA.atual;
  if (!A || A.contagem) return;
  A.contagem = 5;
  sistemaChat('Todos prontos! A partida começa em 5 segundos.');
  tocar('abrir');
  let n = 5;
  const passo = () => {
    if (!SALA.atual || !A.contagem) return;          // contagem cancelada
    if (n <= 0) return comecarDaSala();
    const el = document.getElementById('seConta');
    if (el) { el.textContent = n; el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
    tocar('selecionar');
    n--;
    agendar(passo, 1000);
  };
  passo();
}
function cancelarContagem() {
  const A = SALA.atual;
  if (A && A.contagem) { A.contagem = 0; sistemaChat('Contagem cancelada.'); const el = document.getElementById('seConta'); if (el) el.textContent = ''; }
}

function comecarDaSala() {
  const A = SALA.atual;
  const p = perfilAtual();
  const rivais = A.vagas.filter(v => !v.eu);
  const modo = A.s.modo;
  pararSala();
  tocar('enviar');
  clearInterval(MENU.vida);
  esconderTelas();
  comecarPartida(modo);
  G.eu.nome = p.nome;
  G.eu.avatar = p.avatar;
  // os treinadores da sala viram os oponentes (o resto continua sendo treinadores de Kanto)
  G.jogadores.filter(J => !J.humano).forEach((J, i) => {
    const v = rivais[i];
    if (!v) return;
    J.nome = v.nome.slice(0, 14);
    J.avatar = v.avatar;
    J.moldura = v.moldura;
  });
  renderTudo();
  anunciar(modo === 'ranqueada' ? 'Ranqueada!' : 'Partida da sala!');
}
