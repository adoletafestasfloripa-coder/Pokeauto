'use strict';
// =====================================================================
//  Tradução: o jogo é escrito em português e cada texto que aparece na
//  tela é trocado pela versão do idioma escolhido (js/idiomas/<idioma>.js).
//  Números viram '#' na chave: "52 cartas" procura "# cartas".
//  Só o idioma em uso é carregado; os outros vêm na hora da troca.
//  São <script> e não fetch() porque o atalho abre o jogo por file://.
//  js/idiomas/ é gerado por tools/gerar-idiomas.mjs (Poké Auto Chess).
// =====================================================================
const IDIOMAS = [
  { k: 'es', nome: 'Español', curto: 'ES' }, { k: 'en', nome: 'English', curto: 'EN' }, { k: 'pt', nome: 'Português', curto: 'PT' },
  { k: 'fr', nome: 'Français', curto: 'FR' }, { k: 'ja', nome: '日本語', curto: 'JA' }, { k: 'zh-Hans', nome: '简体中文', curto: '简' },
  { k: 'zh-Hant', nome: '繁體中文', curto: '繁' }, { k: 'ko', nome: '한국어', curto: 'KO' }, { k: 'ru', nome: 'Русский', curto: 'RU' },
  { k: 'de', nome: 'Deutsch', curto: 'DE' }, { k: 'it', nome: 'Italiano', curto: 'IT' },
];
const TRAD = {}; // TRAD[idioma][textoEmPortugues] = tradução (só os idiomas já carregados)
const I18N = {
  escolha: 'auto', // 'auto' ou um código de IDIOMAS
  atual: 'pt',
  coleta: null, // Set para coletar textos (só em teste)
};
(() => {
  const CHAVE = 'pac.idioma.v1';
  const NUM = /\d+(?:[.,]\d+)*/g;
  const LETRA = /[A-Za-zÀ-ÿ]/;
  const ATRIBS = ['title', 'placeholder', 'aria-label'];
  // (INPUT não fica de fora: só o placeholder/title dele é traduzido, nunca o valor digitado)
  const IGNORAR = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'svg', 'use', 'CANVAS']);
  const original = new WeakMap(); // texto em português de cada nó
  function detectar() {
    const ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'pt']).map((l) => l.toLowerCase());
    for (const l of ls) {
      if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-Hant' : 'zh-Hans';
      const base = l.split('-')[0];
      if (IDIOMAS.some((i) => i.k === base)) return base;
    }
    return 'en';
  }
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Modelos: "Líder de {1}" casa com "Líder de Violet". Cada {n} é traduzido
  // sozinho e pode mudar de lugar na frase; os # voltam na ordem.
  function modelos(D) {
    if (D.__modelos) return D.__modelos;
    const lista = Object.keys(D).filter((k) => k.includes('{1}')).map((k) => {
      const partes = k.match(/\{\d\}|#|[^{#]+/g);
      return { alvo: D[k], partes: partes.filter((x) => x === '#' || x[0] === '{'), fixo: k.replace(/\{\d\}|#/g, '').length,
        re: new RegExp('^' + partes.map((x) => (x === '#' ? '(\\d+(?:[.,]\\d+)*)' : x[0] === '{' ? '(.+?)' : esc(x))).join('') + '$') };
    });
    Object.defineProperty(D, '__modelos', { value: lista.sort((x, y) => y.fixo - x.fixo) }); // o mais específico primeiro
    return D.__modelos;
  }
  // Devolve a tradução de um texto já sem espaços sobrando, ou null.
  function achar(limpo, D) {
    const nums = limpo.match(NUM) || [], chave = limpo.replace(NUM, '#');
    if (chave[0] !== '_' && typeof D[chave] === 'string') { let i = 0; return D[chave].replace(/#/g, () => (i < nums.length ? nums[i++] : '#')); }
    if (limpo.startsWith('· ') && limpo.length > 2) { const r = achar(limpo.slice(2), D); return r == null ? null : '· ' + r; }
    for (const M of modelos(D)) {
      const m = limpo.match(M.re);
      if (!m) continue;
      const v = {}, ns = [];
      M.partes.forEach((x, i) => { if (x === '#') ns.push(m[i + 1]); else v[x] = achar(m[i + 1], D) ?? m[i + 1]; });
      let j = 0;
      return M.alvo.replace(/\{\d\}|#/g, (x) => (x === '#' ? (j < ns.length ? ns[j++] : '#') : v[x] ?? x));
    }
    // Curingas: "% selvagem" casa com "Slowpoke selvagem" (o % é um nome).
    if (!D.__curingas) Object.defineProperty(D, '__curingas', { value: Object.keys(D).filter((k) => k.includes('%') && !k.includes('{1}')).map((k) => [new RegExp('^' + esc(k).replace('%', '(.+?)') + '$'), D[k], (k.split('%')[0].match(/#/g) || []).length]) });
    for (const [re, alvo, antes] of D.__curingas) {
      const m = chave.match(re);
      if (!m) continue;
      // o nome pode ter número ("Porygon2"): esses números ficam com ele
      const seus = nums.slice(antes, antes + (m[1].match(/#/g) || []).length), resto = nums.slice(0, antes).concat(nums.slice(antes + seus.length));
      let i = 0, j = 0;
      const pt = m[1].replace(/#/g, () => seus[i++]), nome = achar(pt, D) ?? pt;
      return alvo.replace(/%|#/g, (x) => (x === '#' ? (j < resto.length ? resto[j++] : '#') : i >= 0 ? (i = -1, nome) : x));
    }
    // Partes: "Surfe: Ganha", "Habilidade · Surfe", "Fogo / Água" e "Surfe:".
    let partes = null, inteiro = true;
    if (/: | · | \/ |:$| ·$/.test(limpo)) {
      let mudou = false;
      const dp = (I18N.atual === 'fr' ? ' :' : /^(ja|zh)/.test(I18N.atual) ? '：' : ':');
      const out = limpo.split(/(: | · | \/ |:$| ·$)/).map((x, i) => {
        if (i % 2) return x[0] === ':' ? dp + (x.length > 1 && dp !== '：' ? ' ' : '') : x;
        if (!LETRA.test(x) || /^[AJQK]$/.test(x)) return x;
        const t = achar(x, D);
        if (t == null) { inteiro = false; return x; }
        mudou = true;
        return t;
      }).join('');
      if (mudou) partes = out;
      if (partes && inteiro) return partes;
    }
    // Batalha dupla: "Shieldon e Abra" (os dois precisam ser Pokémon)
    const dupla = typeof ID_POR_NOME === 'object' && limpo.match(/^(.+) e (.+)$/);
    if (dupla && ID_POR_NOME[dupla[1]] && ID_POR_NOME[dupla[2]]) return `${achar(dupla[1], D) ?? dupla[1]} ${D.e || '+'} ${achar(dupla[2], D) ?? dupla[2]}`;
    // Listas: "Gastly, Haunter" e "Bronzor K, Bidoof 3" (um nome igual nos dois idiomas fica como está)
    if (limpo.includes(', ')) {
      let achou = false;
      const l = limpo.split(', ').map((x) => {
        const m = x.match(/^(.+?)( (?:[AJQK]|\d+))?$/), t = achar(m[1], D);
        if (t != null) { achou = true; return t + (m[2] || ''); }
        return /^[A-Z]\S*( \S+)?$/.test(x) ? x : null;
      });
      if (achou && l.every((x) => x != null)) return l.join(/^(ja|zh)/.test(I18N.atual) ? '、' : ', ');
    }
    // Plano B: traduz cada trecho entre os números ("1/7 liberados" → "liberados").
    if (!nums.length) return partes;
    let mudou = false;
    const out = limpo.replace(/[^\d]+/g, (seg) => {
      const s = seg.trim();
      if (!LETRA.test(s)) return seg;
      let alvo = s, pre = '', pos = '';
      if (D[alvo] == null) { const m = s.match(/^([^A-Za-zÀ-ÿ]*)(.*?)([^A-Za-zÀ-ÿ]*)$/); if (m) { pre = m[1]; alvo = m[2]; pos = m[3]; } }
      const t = D[alvo];
      if (typeof t !== 'string' || t.includes('#')) return seg;
      mudou = true;
      return seg.match(/^\s*/)[0] + pre + t + pos + seg.match(/\s*$/)[0];
    });
    return mudou ? out : partes;
  }
  function traduzirTexto(txt) {
    if (I18N.atual === 'pt' && !I18N.coleta) return txt;
    const limpo = txt.trim().replace(/\s+/g, ' ');
    if (!limpo || !LETRA.test(limpo)) return txt;
    if (I18N.coleta) I18N.coleta.add(limpo.replace(NUM, '#'));
    const D = TRAD[I18N.atual];
    const tr = D && achar(limpo, D);
    return tr == null ? txt : txt.match(/^\s*/)[0] + tr + txt.match(/\s*$/)[0];
  }
  function noTexto(n) {
    let pt = original.get(n);
    if (pt === undefined || (n.nodeValue !== pt && n.nodeValue !== n.__trad)) { pt = n.nodeValue; original.set(n, pt); }
    const novo = traduzirTexto(pt);
    n.__trad = novo;
    if (n.nodeValue !== novo) n.nodeValue = novo;
  }
  function elemento(el) {
    for (const a of ATRIBS) {
      if (!el.hasAttribute || !el.hasAttribute(a)) continue;
      const k = '__pt_' + a;
      const v = el.getAttribute(a);
      if (el[k] === undefined || (v !== el[k] && v !== el['__tr_' + a])) el[k] = v;
      const novo = traduzirTexto(el[k]);
      el['__tr_' + a] = novo;
      if (v !== novo) el.setAttribute(a, novo);
    }
  }
  function varrer(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { const p = raiz.parentNode; if (p && !IGNORAR.has(p.nodeName) && !(p.closest && p.closest('.sem-trad'))) noTexto(raiz); return; }
    if (raiz.nodeType !== 1 || IGNORAR.has(raiz.nodeName) || (raiz.classList && raiz.classList.contains('sem-trad'))) return;
    elemento(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.nodeType === 1 && (IGNORAR.has(n.nodeName) || (n.classList && n.classList.contains('sem-trad'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) noTexto(n); else elemento(n); }
  }
  let ocupado = false;
  const obs = new MutationObserver((lista) => {
    if (ocupado) return;
    ocupado = true;
    for (const m of lista) {
      if (m.type === 'characterData') { const p = m.target.parentNode; if (p && !(p.closest && p.closest('.sem-trad'))) noTexto(m.target); }
      else if (m.type === 'attributes') elemento(m.target);
      else m.addedNodes.forEach(varrer);
    }
    obs.takeRecords();
    ocupado = false;
  });
  I18N.achar = (t) => (TRAD[I18N.atual] ? achar(t.trim().replace(/\s+/g, ' '), TRAD[I18N.atual]) : null); // null = sem tradução (testes)
  I18N.t = traduzirTexto; // para textos fora do DOM (ex.: canvas)
  // ---------- Carregamento sob demanda ----------
  const resolver = (e) => (e === 'auto' ? detectar() : IDIOMAS.some((i) => i.k === e) ? e : 'pt');
  const salvo = () => { try { return localStorage.getItem(CHAVE) || 'auto'; } catch { return 'auto'; } };
  const pronto = (l) => l === 'pt' || !!TRAD[l];
  const baixando = {}; // idioma -> promessa em andamento
  I18N.arquivo = (l) => (l === 'pt' ? null : `js/idiomas/${l}.js`);
  // Promessa: true se o idioma está pronto, false se não deu para carregar (pode tentar de novo).
  I18N.carregar = (l) => {
    if (pronto(l)) return Promise.resolve(true);
    return baixando[l] || (baixando[l] = new Promise((ok) => {
      const s = document.createElement('script');
      const fim = () => { delete baixando[l]; s.remove(); ok(pronto(l)); };
      s.onload = fim;
      s.onerror = fim;
      s.fetchPriority = 'high'; // sem isto, o navegador deixa para depois dos outros scripts
      s.src = I18N.arquivo(l);
      document.head.appendChild(s);
    }));
  };
  // O idioma inicial é pedido já aqui e baixa junto com os outros scripts. O jogo
  // só começa depois dele (não pisca em português); em português, começa na hora.
  const inicial = resolver(salvo());
  if (!pronto(inicial)) I18N.carregar(inicial);
  I18N.comecar = (jogo) => {
    const ir = () => { I18N.iniciar(); jogo(); };
    if (pronto(inicial)) ir(); else I18N.carregar(inicial).then(ir);
  };
  let pedido = 0; // se trocar várias vezes seguidas, vale a última escolha
  // Promessa: true se trocou, false se falhou, null se outra escolha veio depois.
  I18N.definir = async (escolha) => {
    const meu = ++pedido, novo = resolver(escolha);
    if (!pronto(novo)) {
      const ok = await I18N.carregar(novo);
      if (meu !== pedido) return null;
      if (!ok) return false; // continua no idioma de antes, sem salvar a escolha
    }
    I18N.escolha = escolha;
    I18N.atual = novo;
    try { localStorage.setItem(CHAVE, escolha); } catch {}
    document.documentElement.lang = I18N.atual;
    ocupado = true; varrer(document.body); obs.takeRecords(); ocupado = false;
    return true;
  };
  I18N.detectado = detectar;
  I18N.iniciar = () => {
    I18N.escolha = salvo();
    I18N.atual = resolver(I18N.escolha);
    if (!pronto(I18N.atual)) I18N.atual = 'pt'; // não carregou: joga em português e mantém a escolha salva
    document.documentElement.lang = I18N.atual;
    varrer(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBS });
  };
})();

// ---------- Botão de idioma (globo + lista) ----------
function nomeIdioma(k) { const i = IDIOMAS.find((x) => x.k === k); return i ? i.nome : k; }
function botaoIdiomaHTML(id = 'btnIdioma') {
  const cur = IDIOMAS.find((x) => x.k === I18N.atual) || IDIOMAS[2];
  return `<button class="idi-btn" id="${id}" title="Idioma"><span class="idi-globo">🌐</span><b class="sem-trad">${cur.curto}</b></button>`;
}
function abrirIdiomas(ancora, depois) {
  document.querySelectorAll('.idi-lista').forEach((e) => e.remove());
  const lista = document.createElement('div');
  lista.className = 'idi-lista sem-trad';
  const linha = (k, rot, extra = '') => `<button data-k="${k}" class="${I18N.escolha === k ? 'on' : ''}"><span>${rot}</span>${extra}${I18N.escolha === k ? `<i class="idi-ok">✓</i>` : ''}</button>`;
  lista.innerHTML = linha('auto', I18N.t('Automático'), `<em>${nomeIdioma(I18N.detectado())}</em>`) + IDIOMAS.map((i) => linha(i.k, i.nome)).join('');
  const jogo = document.querySelector('#game') || document.body;
  jogo.appendChild(lista);
  const r = ancora.getBoundingClientRect(), g = jogo.getBoundingClientRect();
  const esc = g.width / (jogo.offsetWidth || g.width);
  // abre embaixo do botão, mas sobe ou anda para o lado para caber inteira no jogo
  const caber = (pos, tam, total) => Math.max(8, Math.min(pos, total - tam - 8)) + 'px';
  lista.style.maxHeight = jogo.offsetHeight - 16 + 'px';
  lista.style.left = caber((r.left - g.left) / esc, lista.offsetWidth, jogo.offsetWidth);
  lista.style.top = caber((r.bottom - g.top) / esc + 8, lista.offsetHeight, jogo.offsetHeight);
  lista.querySelectorAll('button').forEach((b) => {
    b.onclick = async (ev) => {
      ev.stopPropagation();
      try { tocar('selecionar'); } catch {}
      lista.remove();
      const ok = await I18N.definir(b.dataset.k);
      if (ok === false) (typeof avisoMenu === 'function' ? avisoMenu : alert)('Não foi possível carregar o idioma. Verifique a internet e tente de novo.');
      if (!ok) return;
      if (depois && ancora.getClientRects().length) depois(); // não reabre a janela se ela foi fechada enquanto carregava
      document.querySelectorAll('.idi-btn b').forEach((x) => { x.textContent = (IDIOMAS.find((i) => i.k === I18N.atual) || IDIOMAS[2]).curto; });
    };
  });
  setTimeout(() => document.addEventListener('pointerdown', function fora(e) { if (!lista.contains(e.target)) { lista.remove(); document.removeEventListener('pointerdown', fora); } }), 0);
}

// Poké Auto Chess: o idioma começa assim que a página termina de montar
document.addEventListener('DOMContentLoaded', () => I18N.comecar(() => {}));
