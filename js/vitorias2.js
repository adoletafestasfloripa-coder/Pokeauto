'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: estilos de vitória novos (cosmético "Vitória")
//  Partículas em CSS por cima da arena, no mesmo esquema dos antigos.
// =====================================================================

COSMETICOS.vitoria.push(
  { id: 'petalas', nome: 'Chuva de Pétalas', preco: 200, desc: 'Pétalas de cerejeira girando no vento.' },
  { id: 'bolhas', nome: 'Bolhas', preco: 220, desc: 'Bolhas de sabão subindo e estourando.' },
  { id: 'coracoes', nome: 'Corações', preco: 300, desc: 'Corações subindo da arena.' },
  { id: 'notas', nome: 'Melodia', preco: 320, desc: 'Notas musicais dançando no ar.' },
  { id: 'moedas', nome: 'Chuva de Fichas', preco: 400, desc: 'Fichas douradas caindo e quicando.' },
  { id: 'neve', nome: 'Nevasca Mágica', preco: 420, desc: 'Flocos de neve brilhando.' },
  { id: 'chamas', nome: 'Pilares de Fogo', preco: 500, desc: 'Colunas de fogo sobem pela arena.' },
  { id: 'aurora', nome: 'Aurora', preco: 600, desc: 'Uma aurora boreal ondulando no céu.' },
  { id: 'lendaria', nome: 'Chegada Lendária', preco: 900, desc: 'Um anel de luz e raios dourados no centro.' },
);

const _efeitoVitoria2 = efeitoVitoria;
efeitoVitoria = function (box, tipo, pequeno) {
  const novos = ['petalas', 'bolhas', 'coracoes', 'notas', 'moedas', 'neve', 'chamas', 'aurora', 'lendaria'];
  if (!novos.includes(tipo)) return _efeitoVitoria2(box, tipo, pequeno);
  if (!box) return;
  const camada = document.createElement('div');
  camada.className = 'vit-camada' + (pequeno ? ' pequeno' : '');
  box.appendChild(camada);
  const r = Math.random, n = pequeno ? 16 : 46;
  const add = (cls, estilo, html = '') => {
    const d = document.createElement('i');
    d.className = cls;
    Object.entries(estilo).forEach(([k, v]) => d.style.setProperty(k, v));
    d.innerHTML = html;
    camada.appendChild(d);
  };
  const atraso = (m) => (r() * m).toFixed(2) + 's';
  if (tipo === 'petalas') for (let k = 0; k < n; k++) add('vt2-petala', { left: r() * 100 + '%', 'animation-delay': atraso(1), 'animation-duration': 2 + r() * 1.4 + 's', '--dx': (r() * 160 - 40) + 'px', '--cor': ['#ffc8dc', '#ff9ac0', '#ffe2ee'][k % 3] });
  if (tipo === 'bolhas') for (let k = 0; k < n * 0.7; k++) { const t = 8 + r() * (pequeno ? 10 : 26); add('vt2-bolha', { left: r() * 95 + '%', width: t + 'px', height: t + 'px', 'animation-delay': atraso(1.2), 'animation-duration': 1.8 + r() * 1.2 + 's' }); }
  if (tipo === 'coracoes') for (let k = 0; k < n * 0.6; k++) add('vt2-txt vt2-sobe', { left: r() * 95 + '%', 'font-size': (pequeno ? 12 : 20) + r() * 14 + 'px', color: ['#ff5a8a', '#ff8ab0', '#ffd0e0'][k % 3], 'animation-delay': atraso(1.2) }, '♥');
  if (tipo === 'notas') for (let k = 0; k < n * 0.6; k++) add('vt2-txt vt2-sobe vt2-danca', { left: r() * 95 + '%', 'font-size': (pequeno ? 12 : 22) + r() * 12 + 'px', color: ['#7ad0ff', '#ffe14a', '#c08aff', '#8affb0'][k % 4], 'animation-delay': atraso(1.2) }, ['♪', '♫', '♬'][k % 3]);
  if (tipo === 'moedas') for (let k = 0; k < n * 0.8; k++) add('vt2-moeda', { left: r() * 96 + '%', 'animation-delay': atraso(0.9), 'animation-duration': 1.1 + r() * 0.7 + 's' });
  if (tipo === 'neve') for (let k = 0; k < n; k++) add('vt2-txt vt2-floco', { left: r() * 100 + '%', 'font-size': (pequeno ? 8 : 12) + r() * 12 + 'px', 'animation-delay': atraso(1.2), 'animation-duration': 2.2 + r() * 1.2 + 's', '--dx': (r() * 80 - 40) + 'px' }, '❄');
  if (tipo === 'chamas') for (let k = 0; k < (pequeno ? 4 : 8); k++) add('vt2-chama', { left: 6 + k * (88 / ((pequeno ? 4 : 8) - 1)) + '%', 'animation-delay': (k * 0.12).toFixed(2) + 's' });
  if (tipo === 'aurora') { add('vt2-aurora', {}); add('vt2-aurora b', {}); for (let k = 0; k < n * 0.5; k++) add('vt2-txt vt2-floco', { left: r() * 100 + '%', 'font-size': '8px', color: '#bfffe8', 'animation-delay': atraso(1.5), 'animation-duration': '3s', '--dx': '0px' }, '✦'); }
  if (tipo === 'lendaria') {
    add('vt2-anel', {}); add('vt2-anel b', {});
    for (let k = 0; k < 12; k++) add('vt2-raio', { transform: `rotate(${k * 30}deg)`, 'animation-delay': (k * 0.04).toFixed(2) + 's' });
    for (let k = 0; k < n * 0.5; k++) add('vt-estrela', { left: '50%', top: '50%', '--dx': (r() - 0.5) * (box.clientWidth || 600) + 'px', '--dy': (r() - 0.5) * (box.clientHeight || 400) + 'px', 'animation-delay': 0.3 + r() * 0.4 + 's' });
  }
  setTimeout(() => camada.remove(), 3400);
};
