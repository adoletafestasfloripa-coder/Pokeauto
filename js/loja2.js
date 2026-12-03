// Loja de cosméticos v2: vitrine grande à esquerda, cartas com raridade,
// contagem da coleção em cada aba e enquadramento dos sprites corrigido.
// Funciona por cima da loja antiga (compra e equipar continuam os mesmos).

const LOJA2 = { sel: {} };

function raridadeCosm(cat, c) {
  if (c.passe) return 'passe';
  if (c.raridade) return c.raridade;
  const pr = c.preco || 0;
  if (pr <= 0) return 'comum';
  if (pr <= 150) return 'comum';
  if (pr <= 320) return 'rara';
  if (pr <= 650) return 'epica';
  return 'lendaria';
}
const NOME_RAR = { comum: 'Comum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária', passe: 'Do Passe' };

const _abrirLoja2 = abrirLoja;
abrirLoja = function () {
  const r = _abrirLoja2.apply(this, arguments);
  try { decorarLoja2(); } catch (e) { console.warn('loja2', e); }
  return r;
};

function decorarLoja2() {
  const t = tela();
  if (!t || !t.classList.contains('tela-loja')) return;
  const p = perfilAtual();
  const cat = LOJA.cat;
  const lista = COSMETICOS[cat];
  const caixa = t.querySelector('.lj-caixa');
  caixa.classList.add('lj2');

  // abas com "tenho / total"
  t.querySelectorAll('.lj-aba').forEach(b => {
    const c = b.dataset.cat, todos = COSMETICOS[c] || [];
    const tem = todos.filter(x => (p.colecao[c] || []).includes(x.id)).length;
    b.insertAdjacentHTML('beforeend', ` <small class="lj2-cont">${tem}/${todos.length}</small>`);
  });

  // dica das Fichas sai da linha de descrição (vai para o rodapé da vitrine)
  const dica = t.querySelector('.lj-catdesc .fraco');
  const dicaTxt = dica ? dica.textContent : '';
  if (dica) dica.remove();

  // cartas: raridade, selo de coleção e seleção
  const grade = t.querySelector('.lj-grade');
  const cartas = [...grade.querySelectorAll('.lj-item')];
  cartas.forEach((card, i) => {
    const c = lista[i];
    if (!c) return;
    const rar = raridadeCosm(cat, c);
    card.classList.add('r-' + rar);
    card.dataset.idx = i;
    const tem = (p.colecao[cat] || []).includes(c.id);
    if (tem) card.insertAdjacentHTML('afterbegin', '<span class="lj2-selo" title="Na coleção">✔</span>');
    else card.insertAdjacentHTML('afterbegin', `<span class="lj2-rar">${NOME_RAR[rar]}</span>`);
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      tocar('clique');
      LOJA2.sel[cat] = c.id;
      mostrarVitrine2(t, i);
    });
  });

  // monta o corpo: vitrine + grade
  const corpo = document.createElement('div');
  corpo.className = 'lj2-corpo';
  grade.parentNode.insertBefore(corpo, grade);
  const vit = document.createElement('aside');
  vit.className = 'lj2-vitrine';
  corpo.appendChild(vit);
  corpo.appendChild(grade);
  t._lj2Dica = dicaTxt;

  let idx = lista.findIndex(x => x.id === LOJA2.sel[cat]);
  if (idx < 0) idx = lista.findIndex(x => x.id === p.equipado[cat]);
  if (idx < 0) idx = 0;
  mostrarVitrine2(t, idx);
}

function mostrarVitrine2(t, i) {
  const p = perfilAtual();
  const cat = LOJA.cat;
  const c = COSMETICOS[cat][i];
  const vit = t.querySelector('.lj2-vitrine');
  if (!c || !vit) return;
  const card = t.querySelector(`.lj-item[data-idx="${i}"]`);
  t.querySelectorAll('.lj-item.sel').forEach(x => x.classList.remove('sel'));
  if (card) card.classList.add('sel');
  const rar = raridadeCosm(cat, c);
  const tem = (p.colecao[cat] || []).includes(c.id);
  const eq = p.equipado[cat] === c.id;
  const desc = c.desc || (cat === 'tabuleiro' && TEMAS[c.id] ? TEMAS[c.id].desc : '') || (CATEGORIAS.find(x => x.id === cat) || {}).desc || '';
  const estado = eq ? '<b class="lj2-est eq">Equipado</b>' : tem ? '<b class="lj2-est tem">Na coleção</b>'
    : c.passe ? `<b class="lj2-est passe">Passe · nível ${c.passe}</b>` : '';
  const botao = card ? card.querySelector('button') : null;
  vit.className = 'lj2-vitrine r-' + rar;
  vit.innerHTML = `
    <div class="lj2-palco">
      <div class="lj2-raios"></div>
      ${previaCosmetico(cat, c)}
      <div class="lj2-pedestal"></div>
    </div>
    <div class="lj2-info">
      <div class="lj2-tag">${NOME_RAR[rar]}</div>
      <div class="lj2-nome">${c.nome}</div>
      ${estado}
      <p class="lj2-desc">${desc}</p>
      <div class="lj2-acao"></div>
    </div>
    ${t._lj2Dica ? `<p class="lj2-dica">${ico('ficha')} <span>${t._lj2Dica}</span></p>` : ''}`;
  const prev = vit.querySelector('.lj-prev');
  if (prev) prev.classList.add('lj2-grande');
  ativarSprites(vit);
  if (botao) {
    const b = botao.cloneNode(true);
    b.classList.remove('b-peq');
    b.classList.add('lj2-btn');
    if (!botao.disabled) b.onclick = () => botao.click();
    vit.querySelector('.lj2-acao').appendChild(b);
  }
  const v = vit.querySelector('.lj-vit');
  if (v) {
    v.querySelector('span').textContent = 'Clique para ver de novo';
    const tocarEfeito = () => efeitoVitoria(v, v.dataset.efeito, false);
    v.addEventListener('click', tocarEfeito);
    setTimeout(tocarEfeito, 150);
  }
}
