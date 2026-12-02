'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: contas com e-mail e senha
//  · Na tela "Quem vai jogar?" aparece o cartão da conta: entrar com
//    e-mail e senha, criar conta e esqueci a senha.
//  · Com a conta, o progresso (Fichas, coleção, molduras, conquistas,
//    histórico, Pokédex...) fica salvo no Supabase (tabela perfis_salvos)
//    e volta em qualquer computador. Cada mudança é enviada sozinha.
//  · Quem já tem um treinador neste navegador pode criar a conta e levar
//    o progresso junto ("Salvar meu progresso").
//  · Sem conta, tudo continua funcionando no modo local de antes.
// =====================================================================

const CONTA = { usuario: null, envio: 0, vincular: null };
const contaLogada = () => !!(CONTA.usuario && !CONTA.usuario.is_anonymous && CONTA.usuario.email);
const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

async function prepararContas() {
  if (!ONLINE_CFG.chave || typeof supabase === 'undefined') return;
  if (!ON.cli) await iniciarOnline();
  if (!ON.cli) return;
  const { data: { user } } = await ON.cli.auth.getUser();
  CONTA.usuario = user;
  ON.cli.auth.onAuthStateChange((ev, sessao) => {
    CONTA.usuario = sessao ? sessao.user : null;
    if (sessao) ON.eu = sessao.user.id;
    if (ev === 'PASSWORD_RECOVERY') setTimeout(() => formularioConta('nova-senha'), 300);
  });
}

// ---------- progresso na nuvem ----------
async function baixarProgresso() {
  const { data, error } = await ON.cli.from('perfis_salvos').select('dados').eq('id', CONTA.usuario.id).maybeSingle();
  if (error) throw error;
  return data ? data.dados : null;
}
async function enviarProgresso(p) {
  if (!contaLogada() || !p || p.conta !== CONTA.usuario.id) return;
  const dados = JSON.parse(JSON.stringify(p));
  const { error } = await ON.cli.from('perfis_salvos').upsert({ id: CONTA.usuario.id, dados, atualizado: new Date().toISOString() });
  if (error) console.warn('[conta] não salvou o progresso:', error.message);
}
// cada vez que o jogo salva o perfil, a conta recebe a versão nova (agrupado em 1,5 s)
const _salvarPerfisConta = salvarPerfis;
salvarPerfis = function () {
  _salvarPerfisConta();
  const p = PERFIS.lista.find(x => x.id === PERFIS.atual);
  if (!p || !p.conta || !contaLogada()) return;
  clearTimeout(CONTA.envio);
  CONTA.envio = setTimeout(() => enviarProgresso(p), 1500);
};
// instala no navegador o treinador que veio da conta (ou liga um local à conta)
function instalarPerfilDaConta(dados) {
  const uid = CONTA.usuario.id;
  const p = { ...dados, id: 'conta-' + uid, conta: uid, email: CONTA.usuario.email };
  PERFIS.lista = PERFIS.lista.filter(x => x.id !== p.id && x.conta !== uid);
  PERFIS.lista.push(p);
  PERFIS.atual = p.id;
  _salvarPerfisConta();
  return p;
}
async function depoisDeEntrar() {
  ON.eu = CONTA.usuario.id;
  let dados = null;
  try { dados = await baixarProgresso(); } catch (e) { return 'Entrou, mas não deu para baixar o progresso: ' + e.message; }
  let p;
  if (dados && dados.nome) p = instalarPerfilDaConta(dados);
  else {
    // conta nova: leva o treinador escolhido (ou o atual) deste navegador
    const local = PERFIS.lista.find(x => x.id === (CONTA.vincular || PERFIS.atual) && !x.conta);
    if (!local) { fecharModal(); avisoMenu('Conta pronta! Agora crie o seu treinador.'); abrirLogin(true); return null; }
    p = instalarPerfilDaConta(local);
    PERFIS.lista = PERFIS.lista.filter(x => x.id !== local.id);
    _salvarPerfisConta();
    await enviarProgresso(p);
  }
  CONTA.vincular = null;
  await sincronizarPerfilOnline();
  carregarClasOnline();
  fecharModal();
  tocar('evolucao');
  entrarComo(p);
  avisoMenu(`Bem-vindo, ${p.nome}! Seu progresso fica salvo na conta.`);
  return null;
}
// treinador criado com a conta já aberta: vai direto para a nuvem
const _entrarComoConta = entrarComo;
entrarComo = function (p) {
  if (contaLogada() && !p.conta && !PERFIS.lista.some(x => x.conta === CONTA.usuario.id)) {
    const antigo = p.id;
    p = instalarPerfilDaConta(p);
    PERFIS.lista = PERFIS.lista.filter(x => x.id !== antigo);
    _salvarPerfisConta();
    enviarProgresso(p);
  }
  return _entrarComoConta(p);
};

async function sairDaConta() {
  const uid = CONTA.usuario && CONTA.usuario.id;
  const p = PERFIS.lista.find(x => x.conta === uid);
  if (p) await enviarProgresso(p);
  await ON.cli.auth.signOut();
  // o treinador da conta sai deste navegador (fica guardado na nuvem)
  PERFIS.lista = PERFIS.lista.filter(x => x.conta !== uid);
  if (PERFIS.atual && !PERFIS.lista.some(x => x.id === PERFIS.atual)) PERFIS.atual = null;
  _salvarPerfisConta();
  const r = await ON.cli.auth.signInAnonymously();
  if (!r.error) { CONTA.usuario = r.data.user; ON.eu = r.data.user.id; }
  tocar('clique');
  abrirLogin(false);
}

// ---------- o formulário (entrar, criar conta, esqueci a senha, nova senha) ----------
function formularioConta(aba = 'entrar') {
  if (!ON.cli) { avisoMenu('O modo online não está disponível agora.'); return; }
  const p = perfilAtual();
  const titulos = { entrar: 'Entrar na conta', criar: 'Criar conta', esqueci: 'Esqueci a senha', 'nova-senha': 'Nova senha' };
  const campos = {
    entrar: `<label>E-mail<input id="ctEmail" type="email" autocomplete="email" placeholder="voce@email.com"></label>
      <label>Senha<input id="ctSenha" type="password" autocomplete="current-password" placeholder="Sua senha"></label>
      <button class="btn b-grande" id="ctOk">Entrar</button>
      <button class="ct-link" data-aba="esqueci">Esqueci a senha</button>`,
    criar: `${p && !p.conta ? `<div class="ct-leva">${avatarMoldura(p, 40)}<span>O treinador <b>${p.nome}</b> e todo o progresso dele vão para a conta.</span></div>` : ''}
      <label>E-mail<input id="ctEmail" type="email" autocomplete="email" placeholder="voce@email.com"></label>
      <label>Senha (mínimo 6)<input id="ctSenha" type="password" autocomplete="new-password" placeholder="Crie uma senha"></label>
      <label>Repita a senha<input id="ctSenha2" type="password" autocomplete="new-password" placeholder="A mesma senha"></label>
      <button class="btn b-grande" id="ctOk">Criar conta</button>`,
    esqueci: `<p class="fraco">Mandamos um link para o seu e-mail. Abra o link e escolha uma senha nova.</p>
      <label>E-mail<input id="ctEmail" type="email" autocomplete="email" placeholder="voce@email.com"></label>
      <button class="btn b-grande" id="ctOk">Mandar o link</button>`,
    'nova-senha': `<label>Nova senha (mínimo 6)<input id="ctSenha" type="password" autocomplete="new-password"></label>
      <button class="btn b-grande" id="ctOk">Salvar senha</button>`,
  };
  abrirModal(`
    <button class="jm-fechar" id="ctFechar" title="Fechar">✕</button>
    <h2 class="fita fita-grande">${titulos[aba]}</h2>
    ${aba === 'entrar' || aba === 'criar' ? `<div class="ct-abas"><button class="lj-aba ${aba === 'entrar' ? 'on' : ''}" data-aba="entrar">Entrar</button><button class="lj-aba ${aba === 'criar' ? 'on' : ''}" data-aba="criar">Criar conta</button></div>` : ''}
    <div class="ct-form">${campos[aba]}<p class="ct-msg" id="ctMsg"></p></div>
    <p class="fraco ct-rodape">Com a conta, o seu progresso fica salvo e você joga de qualquer computador.</p>`, 'modal-conta');
  const msg = (t, ok) => { const m = $('ctMsg'); m.textContent = t; m.className = 'ct-msg ' + (ok ? 'ok' : 'erro'); };
  $('ctFechar').onclick = () => { tocar('clique'); fecharModal(); };
  document.querySelectorAll('.modal-conta [data-aba]').forEach(b => b.onclick = () => { tocar('clique'); formularioConta(b.dataset.aba); });
  const ok = $('ctOk');
  const enviar = async () => {
    const email = ($('ctEmail') ? $('ctEmail').value : '').trim().toLowerCase();
    const senha = $('ctSenha') ? $('ctSenha').value : '';
    if (aba !== 'nova-senha' && !emailValido(email)) { tocar('erro'); return msg('Digite um e-mail válido.'); }
    if ((aba === 'entrar' || aba === 'criar' || aba === 'nova-senha') && senha.length < 6) { tocar('erro'); return msg('A senha precisa ter pelo menos 6 caracteres.'); }
    if (aba === 'criar' && senha !== $('ctSenha2').value) { tocar('erro'); return msg('As duas senhas estão diferentes.'); }
    ok.disabled = true; msg('Um momento…', true);
    try {
      if (aba === 'entrar') {
        const { data, error } = await ON.cli.auth.signInWithPassword({ email, password: senha });
        if (error) throw new Error(/invalid login/i.test(error.message) ? 'E-mail ou senha errados.' : /not confirmed/i.test(error.message) ? 'Confirme o e-mail primeiro: abra o link que mandamos.' : error.message);
        CONTA.usuario = data.user;
        const e = await depoisDeEntrar();
        if (e) throw new Error(e);
      } else if (aba === 'criar') {
        CONTA.vincular = p && !p.conta ? p.id : null;
        const { data, error } = await ON.cli.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) throw new Error(/registered|already/i.test(error.message) ? 'Esse e-mail já tem conta. Use "Entrar".' : /rate limit/i.test(error.message) ? 'Muitas contas criadas agora. Tente de novo em alguns minutos.' : error.message);
        if (data.session) { CONTA.usuario = data.user; const e = await depoisDeEntrar(); if (e) throw new Error(e); }
        else { localStorage.setItem('pac.vincular', CONTA.vincular || ''); msg('Conta criada! Abra o link que mandamos para o seu e-mail e depois entre aqui com o e-mail e a senha.', true); tocar('captura'); }
      } else if (aba === 'esqueci') {
        const { error } = await ON.cli.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        if (error) throw error;
        msg('Pronto! Veja o seu e-mail.', true); tocar('captura');
      } else {
        const { error } = await ON.cli.auth.updateUser({ password: senha });
        if (error) throw error;
        msg('Senha nova salva!', true); tocar('captura');
        setTimeout(async () => { const e = await depoisDeEntrar(); if (e) avisoMenu(e); }, 800);
      }
    } catch (e) { tocar('erro'); msg(e.message || String(e)); }
    ok.disabled = false;
  };
  ok.onclick = enviar;
  document.querySelectorAll('.ct-form input').forEach(i => i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') enviar(); }));
  setTimeout(() => { const i = document.querySelector('.ct-form input'); if (i) i.focus(); }, 60);
}
// quem criou a conta e confirmou o e-mail leva o treinador escolhido na hora de entrar
CONTA.vincular = localStorage.getItem('pac.vincular') || null;

// ---------- o cartão da conta na tela "Quem vai jogar?" e no menu ----------
function cartaoConta() {
  if (!ON.cli) return '';
  if (contaLogada()) return `<div class="ct-cartao logado"><span class="ct-ico">${ico('m-salas')}</span><div><b>Conta conectada</b><i>${CONTA.usuario.email}</i></div><button class="btn b-peq papel" id="ctSair">Sair</button></div>`;
  return `<div class="ct-cartao"><span class="ct-ico">${ico('cadeado')}</span><div><b>Guarde o seu progresso</b><i>Entre com e-mail e senha para jogar de qualquer computador.</i></div>
    <button class="btn b-peq b-azul" id="ctEntrar">Entrar</button><button class="btn b-peq" id="ctCriar">Criar conta</button></div>`;
}
function ligarCartaoConta(raiz) {
  const e = raiz.querySelector('#ctEntrar'), c = raiz.querySelector('#ctCriar'), s = raiz.querySelector('#ctSair');
  if (e) e.onclick = () => { tocar('abrir'); formularioConta('entrar'); };
  if (c) c.onclick = () => { tocar('abrir'); formularioConta('criar'); };
  if (s) s.onclick = () => sairDaConta();
}
const _abrirLoginConta = abrirLogin;
abrirLogin = function (criando) {
  _abrirLoginConta(criando);
  const t = tela();
  const caixa = t && t.querySelector('.lg-caixa');
  if (!caixa) return;
  const pintar = () => {
    caixa.querySelector('.ct-cartao')?.remove();
    caixa.insertAdjacentHTML('beforeend', cartaoConta() + `<div class="ct-autor">Criado por <b>Victor Lobo</b> · ${linkKofi('Apoiar no Ko-fi')}</div>`);
    ligarCartaoConta(caixa);
  };
  if (ON.cli) pintar();
  else prepararContas().then(() => { if (tela() === t) pintar(); });
};
// no menu: um selo "Salvar progresso" para quem ainda joga sem conta
const _abrirMenuConta = abrirMenu;
abrirMenu = function () {
  const r = _abrirMenuConta.apply(this, arguments);
  const t = tela();
  if (t && t.classList.contains('tela-menu4') && ON.cli) {
    const topo = t.querySelector('.mn4-topo');
    if (topo && !topo.querySelector('.ct-selo')) {
      topo.insertAdjacentHTML('afterbegin', contaLogada()
        ? `<span class="ct-selo ok" title="${CONTA.usuario.email}">${ico('m-salas')} Conta salva</span>`
        : `<button class="ct-selo" id="ctSalvar">${ico('cadeado')} Salvar progresso</button>`);
      const b = topo.querySelector('#ctSalvar');
      if (b) b.onclick = () => { tocar('abrir'); formularioConta('criar'); };
    }
  }
  return r;
};
prepararContas();
