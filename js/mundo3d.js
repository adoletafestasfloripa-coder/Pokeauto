'use strict';
// =====================================================================
//  POKÉ AUTO CHESS: o mundo 3D atrás de tudo (estilo PokéBonk)
//  - Cena 3D de verdade (three.js), desenhada em baixa resolução e
//    ampliada sem borrar: é isso que dá o "pixel 3D".
//  - Vegetação, árvores e Pokémon são cartazes em pixel art em pé no
//    mundo (sempre virados para a câmera); pedras, portal torii, toco,
//    penhasco e água são formas low-poly com textura em pixel.
//  - Um mundo só: o campo de batalha no meio e a clareira do menu ao lado.
//    Na partida a câmera enquadra o campo dentro da moldura da arena; no
//    menu, ela vai para a clareira. Sem WebGL, o jogo usa os cenários 2D.
//  Coordenadas: campo x 0..10, y 0..8 → mundo X = x - 5, Z = y - 4.
// =====================================================================

const MUNDO = { ativo: false, modo: 'jogo' };

(function () {
  if (typeof THREE === 'undefined') return;
  let renderer;
  try {
    const cv = document.createElement('canvas');
    cv.id = 'mundo3d';
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'low-power' });
    if (!renderer.getContext()) return;
  } catch { return; }

  const PX = 3;                                  // tamanho do "pixel" da cena
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 400);
  const relogio = new THREE.Clock();
  const NEAREST = THREE.NearestFilter;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  // ---------- texturas em pixel ----------
  function tex(w, h, desenhar, rep) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    desenhar(pincelCena(x, w), x);
    const t = new THREE.CanvasTexture(cv);
    t.magFilter = NEAREST; t.minFilter = NEAREST; t.generateMipmaps = false;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }
  const ruido = (cores, pont) => (P) => {
    const r = P.rnd(cores.length * 7 + 3);
    P.ret(0, 0, 32, 32, cores[0]);
    for (let k = 0; k < 230; k++) P.px(r() * 32, r() * 32, cores[1 + Math.floor(r() * (cores.length - 1))]);
    if (pont) for (let k = 0; k < 6; k++) { const c = pont[k % pont.length]; const a = r() * 32, b = r() * 32; P.px(a, b, c); P.px(a + 1, b, c); }
  };

  // cartaz em pixel art (desenhado com o mesmo pincel dos cenários)
  function cartaz(w, h, desenhar, altura, opcoes = {}) {
    const t = tex(w, h, desenhar);
    const m = new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.5, fog: true });
    const s = new THREE.Sprite(m);
    s.scale.set(altura * w / h, altura, 1);
    s.center.set(0.5, opcoes.centroY ?? 0.02);
    return s;
  }

  // ---------- paletas por horário ----------
  const LUZ = {
    dia:   { ceu: ['#4aa8f0', '#8fd0f8', '#d8f0f4'], nevoa: '#c8e4ee', sol: '#fff2d0', solI: 1.0, hemi: ['#dff0ff', '#5a7a3a', 0.75], lamp: 0 },
    tarde: { ceu: ['#5a3a8a', '#d0608a', '#ffb070'], nevoa: '#d88a8a', sol: '#ffb070', solI: 0.95, hemi: ['#ffc8b0', '#5a3a4a', 0.65], lamp: 0.6 },
    noite: { ceu: ['#070a26', '#1a2660', '#3e5698'], nevoa: '#1c2450', sol: '#9ab0ff', solI: 0.35, hemi: ['#5a6ab0', '#10142a', 0.45], lamp: 1 },
  };
  function fundoCeu(L) {
    return tex(4, 128, (P, x) => {
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, L.ceu[0]); g.addColorStop(0.55, L.ceu[1]); g.addColorStop(1, L.ceu[2]);
      x.fillStyle = g; x.fillRect(0, 0, 4, 128);
    });
  }

  // ---------- luzes ----------
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
  const sol = new THREE.DirectionalLight(0xffffff, 1);
  sol.position.set(-18, 26, 14);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  cena.add(hemi, sol, sol.target);
  sol.target.position.set(-4, 0, -2);

  const lamps = [];
  function lampiao(x, z) {
    const g = new THREE.Group();
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), new THREE.MeshLambertMaterial({ color: 0x2a1d4a }));
    poste.position.y = 0.8; poste.castShadow = true;
    const cabeca = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), new THREE.MeshLambertMaterial({ color: 0xffe08a, emissive: 0xffc860, emissiveIntensity: 0.4 }));
    cabeca.position.y = 1.75;
    const luz = new THREE.PointLight(0xffd080, 0, 7);
    luz.position.y = 1.7;
    g.add(poste, cabeca, luz);
    g.position.set(x, 0, z);
    lamps.push({ luz, cabeca });
    return g;
  }

  // ---------- peças do mundo ----------
  const matLambert = (opc) => new THREE.MeshLambertMaterial(Object.assign({ flatShading: true }, opc));
  const TEX = {};
  function texturas() {
    TEX.grama = tex(32, 32, ruido(['#5cb04a', '#4ea83e', '#6cc456', '#7fd068'], ['#ffe060', '#ff6a8a', '#ffffff']), [60, 60]);
    TEX.clareira = tex(32, 32, ruido(['#7fd068', '#6cc456', '#8edc74', '#9be07e'], ['#ffffff', '#ffe060']), [4, 4]);
    TEX.areia = tex(32, 32, ruido(['#ecd08a', '#dcbc70', '#f6e0a0', '#fff0c0'], ['#ff8aa8', '#ffffff']), [60, 60]);
    TEX.areiaC = tex(32, 32, ruido(['#f6e0a0', '#ecd08a', '#fff0c0']), [4, 4]);
    TEX.neve = tex(32, 32, ruido(['#e8f0fa', '#cad8ea', '#f6faff', '#ffffff']), [60, 60]);
    TEX.neveC = tex(32, 32, ruido(['#f6faff', '#e8f0fa', '#ffffff']), [4, 4]);
    TEX.rocha = tex(32, 32, ruido(['#4a3a3e', '#3a2c30', '#5a4a4a', '#2a1e22']), [60, 60]);
    TEX.rochaC = tex(32, 32, (P) => { ruido(['#5a4a4a', '#4a3a3e', '#6a5654'])(P); const r = P.rnd(9); for (let k = 0; k < 5; k++) { let x = r() * 32, y = r() * 32; for (let s = 0; s < 8; s++) { P.px(x, y, s % 2 ? '#ff6a1a' : '#ffb030'); x += r() * 3 - 1; y += r() * 2; } } }, [4, 4]);
    TEX.cristal = tex(32, 32, ruido(['#4a3e7a', '#3e3468', '#5a4c8e', '#6a5aa0'], ['#9ae8ff', '#e0b8ff']), [60, 60]);
    TEX.cristalC = tex(32, 32, ruido(['#5a4c8e', '#4a3e7a', '#6a5aa0'], ['#9ae8ff']), [4, 4]);
    TEX.madeira = tex(32, 32, (P) => { P.ret(0, 0, 32, 32, '#c08a52'); for (let y = 0; y < 32; y += 4) { P.ret(0, y, 32, 1, '#a8743e'); P.ret((y * 5) % 32, y + 1, 1, 3, '#8a5a2a'); } }, [30, 30]);
    TEX.madeiraC = tex(32, 32, (P) => { P.ret(0, 0, 32, 32, '#d49a5e'); for (let y = 0; y < 32; y += 4) { P.ret(0, y, 32, 1, '#b8844a'); P.ret((y * 7) % 32, y + 1, 1, 3, '#9a6a3e'); } }, [5, 5]);
    TEX.pedra = tex(32, 32, ruido(['#8a849c', '#6a6478', '#a8a2bc', '#5a5470']), [1, 1]);
    TEX.casca = tex(16, 16, (P) => { P.ret(0, 0, 16, 16, '#5a3a22'); for (let y = 0; y < 16; y += 2) P.ret((y * 3) % 16, y, 3, 1, '#3a2416'); }, [1, 2]);
    TEX.agua = tex(32, 32, (P) => { P.ret(0, 0, 32, 32, '#3a90d8'); const r = P.rnd(4); for (let k = 0; k < 18; k++) P.ret(r() * 32, r() * 32, 3 + r() * 5, 1, '#7cc8f4'); }, [3, 3]);
    TEX.cachoeira = tex(16, 32, (P) => { P.ret(0, 0, 16, 32, '#6ab4f0'); for (let k = 0; k < 40; k++) P.ret((k * 5) % 16, (k * 7) % 32, 1, 4, k % 3 ? '#ffffff' : '#a8dcff'); }, [1, 2]);
    TEX.lava = tex(32, 32, (P) => { P.ret(0, 0, 32, 32, '#ff6a1a'); const r = P.rnd(5); for (let k = 0; k < 30; k++) P.ret(r() * 32, r() * 32, 2 + r() * 4, 1, k % 2 ? '#ffd040' : '#c8320a'); }, [2, 2]);
    TEX.xadrez = tex(16, 16, (P) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) P.ret(i * 2, j * 2, 2, 2, (i + j) % 2 ? '#2a1d4a' : '#fff1d0'); });
  }

  // cartazes de vegetação (pixel art, sempre de frente para a câmera)
  const FOLHAS = {
    outono: ['#5a1410', '#8a2416', '#c03a1e', '#e85a2c', '#ff8a48', '#ffc07c'],
    laranja: COPAS.fogo, verde: COPAS.planta, rosa: COPAS.psiquico, azul: COPAS.agua,
    neve: ['#5a7a8a', '#8aa8b8', '#c8dcea', '#e8f4ff', '#ffffff', '#ffffff'],
    cinza: ['#1a1414', '#2a1e1e', '#3a2a28', '#4a3430', '#5a4038', '#6a4a40'],
    cristal: ['#1c1840', '#2a2458', '#3e3474', '#5a4ea0', '#8a7ae0', '#c8b8ff'],
  };
  function arvoreCartaz(tons, altura, semente) {
    return cartaz(48, 64, (P) => {
      const r = P.rnd(semente);
      P.ret(21, 34, 6, 30, '#3a2416'); P.ret(22, 34, 3, 30, '#5a3a22'); P.ret(25, 34, 1, 30, '#7a5230');
      P.ret(14, 40, 9, 2, '#3a2416'); P.ret(26, 36, 9, 2, '#3a2416');
      copa(P, r, 16, 26, 13, tons, 170); copa(P, r, 32, 26, 13, tons, 170); copa(P, r, 24, 15, 14, tons, 200);
    }, altura);
  }
  function pinheiroCartaz(tons, altura, semente, neve) {
    return cartaz(32, 64, (P) => {
      P.pinheiro(16, 62, 58, tons[1], tons[2], tons[3], '#3a2416');
      if (neve) for (let k = 0; k < 6; k++) P.ret(16 - k * 1.6, 8 + k * 9, k * 3.2 + 2, 1, '#ffffff');
    }, altura);
  }
  function arbustoCartaz(tons, semente, largura = 1.6) {
    return cartaz(32, 20, (P) => {
      const r = P.rnd(semente);
      copa(P, r, 10, 12, 8, tons, 70); copa(P, r, 22, 11, 9, tons, 80); copa(P, r, 16, 8, 7, tons, 60);
    }, largura * 20 / 32);
  }
  function floresCartaz(cor, semente) {   // lírios vermelhos (como os do PokéBonk)
    return cartaz(16, 12, (P) => {
      const r = P.rnd(semente);
      for (let k = 0; k < 4; k++) {
        const x = 2 + k * 4 + r() * 2, y = 4 + r() * 3;
        P.ret(x, y + 1, 1, 12 - y, '#2f7a3c');
        P.px(x - 1, y, cor); P.px(x + 1, y, cor); P.px(x, y - 1, cor); P.px(x - 2, y - 1, cor); P.px(x + 2, y - 1, cor); P.px(x, y, '#ffe9a0');
      }
    }, 0.42);
  }
  function cogumeloCartaz(cor) {
    return cartaz(8, 8, (P) => { P.ret(3, 4, 2, 4, '#f4f0e0'); P.elipse(4, 3, 3, 2, cor); P.px(3, 2, '#ffffff'); }, 0.32);
  }

  // ---------- montagem: o mundo fixo (montanhas, clareira do menu) ----------
  const fixo = new THREE.Group();
  const campo = new THREE.Group();       // muda com o tema do tabuleiro
  cena.add(fixo, campo);
  const animaveis = [];                  // texturas que andam (água, cachoeira)
  const atoresMenu = [];

  function montarFixo() {
    // montanhas low-poly ao longe
    const cores = [0x7a9ac8, 0x8aa8d0, 0x6a88b8];
    for (let k = 0; k < 14; k++) {
      const h = 14 + (k * 37 % 11), m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 5), matLambert({ color: cores[k % 3] }));
      m.position.set(-90 + k * 14, h / 2 - 1, -70 - (k * 13 % 20));
      fixo.add(m);
      const neve = new THREE.Mesh(new THREE.ConeGeometry(h * 0.26, h * 0.32, 5), matLambert({ color: 0xf4f8ff }));
      neve.position.set(m.position.x, h - h * 0.16 - 1, m.position.z);
      fixo.add(neve);
    }
    // a clareira do menu (à esquerda do campo)
    const MX = -17, MZ = -3;
    // penhasco com cachoeira
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(5 + k % 2, 7 - k, 4), matLambert({ map: TEX.pedra }));
      b.position.set(MX - 9 + k * 3.4, (7 - k) / 2, MZ - 9 - (k % 2));
      b.castShadow = b.receiveShadow = true;
      fixo.add(b);
    }
    const queda = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6.6), new THREE.MeshLambertMaterial({ map: TEX.cachoeira, emissive: 0x4a90d8, emissiveIntensity: 0.3 }));
    queda.position.set(MX - 4.2, 3.3, MZ - 6.9);
    fixo.add(queda);
    animaveis.push({ t: TEX.cachoeira, vy: -1.6 });
    // lago
    const lago = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshLambertMaterial({ map: TEX.agua, emissive: 0x1a4a8a, emissiveIntensity: 0.25 }));
    lago.rotation.x = -Math.PI / 2; lago.scale.set(1.3, 0.8, 1);
    lago.position.set(MX - 3.5, 0.03, MZ - 4.2);
    fixo.add(lago);
    animaveis.push({ t: TEX.agua, vx: 0.05, vy: 0.03 });
    // árvore gigante (cartaz grande em pixel art)
    const gigante = cartaz(160, 170, (P) => arvoreGigante(P, P.rnd(14), 80, 168, 1.15, false), 15);
    gigante.position.set(MX + 4, 0, MZ - 9);
    fixo.add(gigante);
    // portal torii vermelho
    const vermelho = matLambert({ color: 0xd8283c }), preto = matLambert({ color: 0x2a1d4a });
    const torii = new THREE.Group();
    [-1.5, 1.5].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.4, 6), vermelho); p.position.set(x, 1.7, 0); p.castShadow = true; torii.add(p); });
    const topo = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 0.4), preto); topo.position.y = 3.5;
    const viga = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.28), vermelho); viga.position.y = 2.9;
    torii.add(topo, viga);
    torii.position.set(MX - 1, 0, MZ + 1.5);
    torii.rotation.y = 0.35;
    fixo.add(torii);
    // toco com tabuleiro de xadrez e o círculo brilhante embaixo
    const toco = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.9, 10), [matLambert({ map: TEX.casca }), matLambert({ map: TEX.xadrez }), matLambert({ color: 0x5a3a22 })]);
    toco.position.set(MX + 1, 0.45, MZ + 3);
    toco.castShadow = true;
    fixo.add(toco);
    const circulo = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.7, 32), new THREE.MeshBasicMaterial({ color: 0xc07ae8, transparent: true, opacity: 0.55 }));
    circulo.rotation.x = -Math.PI / 2; circulo.position.set(MX + 1, 0.04, MZ + 3);
    fixo.add(circulo);
    animaveis.push({ girar: circulo });
    // vegetação de outono em volta (como no PokéBonk)
    const r = pincelCena(null, 1).rnd(77);
    for (let k = 0; k < 22; k++) {
      const a = r() * Math.PI * 2, d = 6 + r() * 8;
      const x = MX + Math.cos(a) * d, z = MZ + Math.sin(a) * d * 0.7 - 2;
      if (z > MZ + 1) continue;                 // nada na frente da mesa (a câmera fica livre)
      const t = k % 3 === 0 ? arvoreCartaz(FOLHAS.outono, 4 + r() * 2, k + 3) : arbustoCartaz(k % 2 ? FOLHAS.outono : FOLHAS.laranja, k + 9, 1.5 + r());
      t.position.set(x, 0, z);
      fixo.add(t);
    }
    for (let k = 0; k < 34; k++) {
      const f = floresCartaz(k % 4 ? '#e2384e' : '#ff8aa8', k + 40);
      const x = MX - 7 + r() * 16, z = MZ - 2 + r() * 8;
      if (Math.abs(x - (MX + 1)) < 2.6 && z > MZ + 1.5) continue;   // não esconde a mesa
      f.position.set(x, 0, z);
      fixo.add(f);
    }
    for (let k = 0; k < 8; k++) { const c = cogumeloCartaz(k % 2 ? '#e2384e' : '#ffcf3a'); c.position.set(MX - 5 + r() * 10, 0, MZ + r() * 6); fixo.add(c); }
    [[MX - 3.5, MZ + 5], [MX + 5.5, MZ + 5], [MX + 3, MZ - 3]].forEach(([x, z]) => fixo.add(lampiao(x, z)));
    MUNDO.MESA = new THREE.Vector3(MX + 1, 0, MZ + 3);
  }

  // ---------- o campo (muda com o tema) ----------
  const TEMA3D = {
    clareira: { chao: 'grama', centro: 'clareira', arv: 'verde', arv2: 'outono', arbusto: 'outono', flor: '#e2384e' },
    praia:    { chao: 'areia', centro: 'areiaC', arv: 'verde', coqueiro: true, mar: true, arbusto: 'verde', flor: '#ff8aa8' },
    neve:     { chao: 'neve', centro: 'neveC', arv: 'neve', pinheiros: true, neve: true, arbusto: 'neve', flor: '#9ad0ff' },
    vulcao:   { chao: 'rocha', centro: 'rochaC', arv: 'cinza', lava: true, arbusto: 'cinza', flor: '#ff6a1a' },
    caverna:  { chao: 'cristal', centro: 'cristalC', arv: 'cristal', cristais: true, arbusto: 'cristal', flor: '#9ae8ff' },
    ginasio:  { chao: 'madeira', centro: 'madeiraC', arv: 'verde', piso: true, arbusto: 'verde', flor: '#ffcf3a' },
  };
  let temaAtual = '';
  function montarCampo(tema) {
    if (temaAtual === tema) return;
    temaAtual = tema;
    campo.clear();
    const T = TEMA3D[tema] || TEMA3D.clareira;
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ map: TEX[T.chao] }));
    chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true;
    campo.add(chao);
    const centro = new THREE.Mesh(new THREE.CircleGeometry(6.4, 40), new THREE.MeshLambertMaterial({ map: TEX[T.centro] }));
    centro.rotation.x = -Math.PI / 2; centro.scale.set(1.15, 0.9, 1); centro.position.y = 0.02; centro.receiveShadow = true;
    campo.add(centro);
    const r = pincelCena(null, 1).rnd(31);
    // anel de pedras em volta do campo
    for (let k = 0; k < 28; k++) {
      const a = k / 28 * Math.PI * 2, d = 7.4 + r() * 0.4;
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + r() * 0.2, 0), matLambert({ map: TEX.pedra }));
      p.position.set(Math.cos(a) * d * 1.15, 0.1, Math.sin(a) * d * 0.9);
      p.castShadow = true;
      campo.add(p);
    }
    // árvores e arbustos em volta (deixa a frente da câmera aberta)
    for (let k = 0; k < 46; k++) {
      const a = r() * Math.PI * 2, d = 10 + r() * 16;
      const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d * 0.9;
      if (z > 6 && Math.abs(x) < 12) continue;
      if (x < -7 && z > -16) continue;                    // a clareira do menu (e a câmera dela) fica livre
      if (z < 0 && z > -14 && Math.abs(x) < 9) continue;  // nada grande logo atrás do campo (tampava o topo da arena)
      let t;
      if (T.coqueiro && k % 2) t = cartaz(32, 56, (P) => P.coqueiro(16, 54, 44, '#3a8a44', '#5aa850', '#8a5a2a'), 5 + r() * 2);
      else if (T.cristais && k % 3 === 0) t = cartaz(16, 32, (P) => { P.cristal(8, 31, 28, ['#9ae8ff', '#e0b8ff', '#ff9ae0'][k % 3]); }, 2 + r() * 2);
      else if (T.pinheiros || k % 4 === 0) t = pinheiroCartaz(FOLHAS[T.arv], 5 + r() * 3, k, T.neve);
      else t = arvoreCartaz(FOLHAS[k % 3 === 0 && T.arv2 ? T.arv2 : T.arv], 4 + r() * 2.5, k + 11);
      t.position.set(x, 0, z);
      campo.add(t);
    }
    for (let k = 0; k < 30; k++) {
      const a = r() * Math.PI * 2, d = 8.2 + r() * 3;
      const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d * 0.9;
      if (z > 5.5 && Math.abs(x) < 7) continue;
      const t = k % 3 ? arbustoCartaz(FOLHAS[T.arbusto], k + 50, 1.2 + r()) : floresCartaz(T.flor, k + 70);
      t.position.set(x, 0, z);
      campo.add(t);
    }
    if (T.mar) {
      const mar = new THREE.Mesh(new THREE.PlaneGeometry(400, 80), new THREE.MeshLambertMaterial({ map: TEX.agua, emissive: 0x1a5a9a, emissiveIntensity: 0.3 }));
      mar.rotation.x = -Math.PI / 2; mar.position.set(0, 0.05, -60);
      campo.add(mar);
    }
    if (T.lava) {
      [[7.5, -6], [-6, -7.5], [9, 3]].forEach(([x, z], i) => {
        const l = new THREE.Mesh(new THREE.CircleGeometry(1.6 + i * 0.4, 12), new THREE.MeshBasicMaterial({ map: TEX.lava }));
        l.rotation.x = -Math.PI / 2; l.position.set(x * 1.2, 0.04, z);
        campo.add(l);
      });
      animaveis.push({ t: TEX.lava, vx: 0.03, vy: 0.02 });
    }
    if (T.piso) {   // arquibancada atrás do campo
      for (let f = 0; f < 4; f++) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 1.2), matLambert({ color: f % 2 ? 0x5a4a6a : 0x4a3a5a }));
        d.position.set(0, 0.3 + f * 0.6, -9 - f * 1.2);
        campo.add(d);
      }
    }
  }

  // ---------- carrossel: plataforma 3D no meio do campo ----------
  // Base de pedra, trilha de terra, gramado, estátua de Poké Bola no pedestal,
  // postes com corda, lampiões e feixes de luz girando. Só aparece no carrossel.
  const carrossel = new THREE.Group();
  const carGira = new THREE.Group();          // a parte que gira junto com os Pokémon
  carrossel.add(carGira);
  carrossel.visible = false;
  cena.add(carrossel);
  let feixes = null;
  function montarCarrossel() {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.55, 28), matLambert({ map: TEX.pedra }));
    base.position.y = 0.27; base.castShadow = base.receiveShadow = true;
    carrossel.add(base);
    const borda = new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.14, 4, 28), matLambert({ color: 0x5a5470 }));
    borda.rotation.x = Math.PI / 2; borda.position.y = 0.56;
    carrossel.add(borda);
    const trilha = new THREE.Mesh(new THREE.RingGeometry(3.4, 5.2, 32), new THREE.MeshLambertMaterial({ map: tex(32, 32, ruido(['#d8b878', '#c8a868', '#ecd098', '#b89058'])) }));
    trilha.rotation.x = -Math.PI / 2; trilha.position.y = 0.56; trilha.receiveShadow = true;
    carGira.add(trilha);
    const grama = new THREE.Mesh(new THREE.CircleGeometry(3.4, 28), new THREE.MeshLambertMaterial({ map: TEX.clareira }));
    grama.rotation.x = -Math.PI / 2; grama.position.y = 0.57; grama.receiveShadow = true;
    carGira.add(grama);
    // flores no gramado e na beirada (giram junto)
    const r = pincelCena(null, 1).rnd(91);
    for (let k = 0; k < 18; k++) {
      const a = r() * Math.PI * 2, d = 1.6 + r() * 1.6;
      const f = floresCartaz(['#e2384e', '#ffcf3a', '#ff8aa8', '#b08aff'][k % 4], k + 100);
      f.position.set(Math.cos(a) * d, 0.57, Math.sin(a) * d);
      carGira.add(f);
    }
    // pedestal e a Poké Bola gigante
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.8, 12), matLambert({ map: TEX.pedra }));
    pedestal.position.y = 0.95; pedestal.castShadow = true;
    carGira.add(pedestal);
    const bola = new THREE.Group();
    const cima = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), matLambert({ color: 0xe2384e }));
    const baixo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matLambert({ color: 0xf4f0ff }));
    const faixa = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, 0.16, 14), matLambert({ color: 0x2a1d4a }));
    const botao = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), matLambert({ color: 0xffffff, emissive: 0xfff6c0, emissiveIntensity: 0.5 }));
    botao.rotation.x = Math.PI / 2; botao.position.z = 0.92;
    bola.add(cima, baixo, faixa, botao);
    bola.position.y = 2.3; bola.castShadow = true;
    carGira.add(bola);
    MUNDO._bola = bola;
    // postes com corda na beirada (deixa a frente aberta)
    const madeira = matLambert({ color: 0x8a5a2a }), ouro = matLambert({ color: 0xffcf3a, emissive: 0x7a5a00, emissiveIntensity: 0.3 });
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), madeira);
      p.position.set(Math.cos(a) * 5.4, 1, Math.sin(a) * 5.4); p.castShadow = true;
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.22), ouro);
      t.position.set(p.position.x, 1.5, p.position.z);
      carrossel.add(p, t);
    }
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz]) => carrossel.add(lampiao(sx * 4.4, sz * 4.4)));
    // feixes de luz girando sobre a plataforma
    feixes = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.9, 9, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
      const a = k / 6 * Math.PI * 2;
      f.position.set(Math.cos(a) * 2.2, 4.5, Math.sin(a) * 2.2);
      f.rotation.z = Math.cos(a) * 0.35; f.rotation.x = -Math.sin(a) * 0.35;
      feixes.add(f);
    }
    carrossel.add(feixes);
    carrossel.position.set(0, 0, 0);
  }
  // liga/desliga o carrossel 3D (a câmera desce até a plataforma)
  MUNDO.carrossel = (ligado) => {
    carrossel.visible = ligado;
    campo.visible = true;
    MUNDO.irPara(ligado ? 'carrossel' : 'jogo', !ligado);
  };
  MUNDO.carAng = 0;
  MUNDO.RAIO_CARROSSEL = 4.3;
  // posição de um ponto do mundo na tela (em pixels do palco)
  MUNDO.projetarMundo = (X, Y, Z) => {
    const p = projetarPalco3(X, Y, Z);
    const q = projetarPalco3(X + 0.5, Y, Z);
    return { x: p.x, y: p.y, ppu: Math.abs(q.x - p.x) * 2 };
  };

  // ---------- Pokémon na clareira do menu (cartazes animados das folhas de sprite) ----------
  const carregador = new THREE.TextureLoader();
  function pokemon(id, x, z, row, altura) {
    const a = (ANIMS[id] && ANIMS[id].Idle) || [32, 32, 1, 30];
    const t = carregador.load(folhaURL(id, 'Idle'));
    t.magFilter = NEAREST; t.minFilter = NEAREST; t.generateMipmaps = false;
    t.repeat.set(1 / a[2], 1 / 8);
    t.offset.set(0, 1 - (row + 1) / 8);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.4 }));
    const esc = altura / 32;
    s.scale.set(a[0] * esc, a[1] * esc, 1);
    s.center.set(0.5, 0.18);
    s.position.set(x, 0, z);
    s.userData = { t, quadros: a[2], dur: Math.max(0.3, a[3] / 60), row, fase: Math.random() * 3, base: 0 };
    cena.add(s);
    atoresMenu.push(s);
    return s;
  }
  MUNDO.atoresMesa = (ids) => {
    atoresMenu.forEach(s => cena.remove(s));
    atoresMenu.length = 0;
    const M = MUNDO.MESA;
    if (!M) return;
    const [parceiro, rival, p1, p2] = ids;
    pokemon(parceiro, M.x - 1.6, M.z + 0.3, 2, 1.7);
    pokemon(rival, M.x + 1.6, M.z + 0.3, 6, 1.7);
    pokemon(p1, M.x - 0.9, M.z - 1.4, 0, 1.4);
    pokemon(p2, M.x + 0.9, M.z - 1.4, 0, 1.4);
  };
  MUNDO.pularAtor = (i) => { const s = atoresMenu[i]; if (s) s.userData.pulo = 0.001; };

  // ---------- partículas: pétalas de dia, vaga-lumes à noite ----------
  const NP = 140;
  const geoP = new THREE.BufferGeometry();
  const posP = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { posP[i * 3] = -30 + Math.random() * 50; posP[i * 3 + 1] = Math.random() * 8; posP[i * 3 + 2] = -20 + Math.random() * 30; }
  geoP.setAttribute('position', new THREE.BufferAttribute(posP, 3));
  const matP = new THREE.PointsMaterial({ color: 0xff9ab0, size: 0.12, transparent: true, opacity: 0.9 });
  const particulas = new THREE.Points(geoP, matP);
  cena.add(particulas);

  // ---------- horário ----------
  let horaAtual = '';
  function aplicarHora(hora) {
    if (horaAtual === hora) return;
    horaAtual = hora;
    const L = LUZ[hora] || LUZ.dia;
    cena.background = fundoCeu(L);
    cena.fog = new THREE.Fog(L.nevoa, 45, 170);
    sol.color.set(L.sol); sol.intensity = L.solI;
    hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
    lamps.forEach(l => { l.luz.intensity = L.lamp * 1.4; l.cabeca.material.emissiveIntensity = 0.3 + L.lamp; });
    matP.color.set(hora === 'noite' ? 0xeaff8a : hora === 'tarde' ? 0xffc870 : 0xff9ab0);
    matP.size = hora === 'noite' ? 0.18 : 0.12;
  }

  // ---------- câmera ----------
  // Partida: olha o campo e desloca a imagem para o campo cair dentro da moldura da arena.
  const CAMS = {
    jogo: { pos: new THREE.Vector3(0, 9.2, 18.5), alvo: new THREE.Vector3(0, 0, -1.6), fov: 34 },
    // pontos do voo da abertura
    a1: { pos: new THREE.Vector3(30, 30, 60), alvo: new THREE.Vector3(0, 6, -40), fov: 45 },
    a2: { pos: new THREE.Vector3(8, 5, 16), alvo: new THREE.Vector3(-2, 1, -4), fov: 40 },
    a3: { pos: new THREE.Vector3(-8, 2.4, 6), alvo: new THREE.Vector3(-18, 2.5, -2), fov: 42 },
    carrossel: { pos: new THREE.Vector3(0, 7.6, 13.5), alvo: new THREE.Vector3(0, 0.8, 0.4), fov: 38 },
    // abertura: a briga no tabuleiro (começa longe e aproxima)
    introLonge: { pos: new THREE.Vector3(0, 12, 22), alvo: new THREE.Vector3(0, 1, -2), fov: 40 },
    intro: { pos: new THREE.Vector3(0, 4.6, 11), alvo: new THREE.Vector3(0, 1, -0.4), fov: 42 },
    menu: { pos: new THREE.Vector3(-12.5, 5.2, 14.5), alvo: new THREE.Vector3(-19.8, 2.4, -2.5), fov: 40 },
    ceu: { pos: new THREE.Vector3(-14, 26, 30), alvo: new THREE.Vector3(-16, 8, -6), fov: 40 },
  };
  const cam = { pos: CAMS.menu.pos.clone(), alvo: CAMS.menu.alvo.clone(), fov: 38, mx: 0, my: 0 };
  let W = 1600, H = 900, arena = null;
  MUNDO.modo = 'menu';

  function enquadrar() {
    camera.fov = cam.fov;
    camera.aspect = W / H;
    camera.position.copy(cam.pos);
    if (MUNDO.modo !== 'jogo' && MUNDO.modo !== 'carrossel' && MUNDO.modo !== 'intro' && MUNDO.modo !== 'introLonge') {
      camera.position.x += cam.mx * 1.2;
      camera.position.y += cam.my * 0.5;
    }
    camera.lookAt(cam.alvo);
    // na partida, o centro da imagem vai para o centro da arena
    if (MUNDO.modo === 'jogo' && arena) camera.setViewOffset(W, H, W / 2 - arena.cx, H / 2 - arena.cy, W, H);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  // ---------- projeção (o 2D da tela usa isso para pôr os Pokémon no chão) ----------
  const v = new THREE.Vector3();
  function projetarPalco(X, Z) {
    v.set(X, 0, Z).project(camera);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
  }
  function projetarPalco3(X, Y, Z) {
    v.set(X, Y, Z).project(camera);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
  }
  MUNDO.projetar = (x, y) => {
    const p = projetarPalco(x - 5, y - 4);
    const q = projetarPalco(x - 5 + 0.5, y - 4);
    return { x: p.x - arena.x, y: p.y - arena.y, ppu: Math.abs(q.x - p.x) * 2 };
  };
  const ray = new THREE.Raycaster();
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  MUNDO.desprojetar = (px, py) => {
    const ndc = new THREE.Vector2(((px + arena.x) / W) * 2 - 1, -(((py + arena.y) / H) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plano, p)) return { x: 5, y: 6 };
    return { x: p.x + 5, y: p.z + 4 };
  };

  // Chamado quando o palco muda de tamanho: W, H em pixels do palco; caixa da arena no palco
  MUNDO.redimensionar = (largura, altura, caixaArena) => {
    W = largura; H = altura;
    arena = caixaArena ? { ...caixaArena, cx: caixaArena.x + caixaArena.w / 2, cy: caixaArena.y + caixaArena.h * 0.52 } : null;
    renderer.setPixelRatio(1);
    renderer.setSize(Math.ceil(window.innerWidth / PX), Math.ceil(window.innerHeight / PX), false);
    enquadrar();
  };

  // Troca de cena: 'jogo' (campo), 'menu' (clareira) ou 'ceu' (começo da abertura)
  let alvoCam = CAMS.menu, transicao = 0;
  MUNDO.irPara = (modo, instantaneo) => {
    MUNDO.modo = modo;
    alvoCam = CAMS[modo];
    if (instantaneo) { cam.pos.copy(alvoCam.pos); cam.alvo.copy(alvoCam.alvo); cam.fov = alvoCam.fov; transicao = 0; }
    else transicao = 1;
    enquadrar();
  };
  MUNDO.cenario = (hora, tema) => { aplicarHora(hora); montarCampo(tema || 'clareira'); };
  // Voo de câmera por vários pontos (abertura): [['a1', 2.5], ['a2', 2.5], ...] = ponto e segundos
  let trajeto = null;
  MUNDO.trajeto = (pontos) => {
    MUNDO.modo = 'menu';
    const lista = pontos.map(([n, s]) => ({ c: CAMS[n], s }));
    cam.pos.copy(lista[0].c.pos); cam.alvo.copy(lista[0].c.alvo); cam.fov = lista[0].c.fov;
    trajeto = { lista, i: 1, t: 0, de: { pos: cam.pos.clone(), alvo: cam.alvo.clone(), fov: cam.fov } };
    transicao = 0;
  };
  function andarTrajeto(dt) {
    const tr = trajeto, p = tr.lista[tr.i];
    tr.t += dt / p.s;
    const k = Math.min(1, tr.t), e = k * k * (3 - 2 * k);   // suave na entrada e na saída
    cam.pos.lerpVectors(tr.de.pos, p.c.pos, e);
    cam.alvo.lerpVectors(tr.de.alvo, p.c.alvo, e);
    cam.fov = tr.de.fov + (p.c.fov - tr.de.fov) * e;
    if (k >= 1) {
      tr.i++; tr.t = 0;
      tr.de = { pos: cam.pos.clone(), alvo: cam.alvo.clone(), fov: cam.fov };
      if (tr.i >= tr.lista.length) { trajeto = null; alvoCam = CAMS.menu; }
    }
  }

  addEventListener('mousemove', (e) => { MUNDO._mx = e.clientX / innerWidth - 0.5; MUNDO._my = e.clientY / innerHeight - 0.5; }, { passive: true });

  // ---------- laço ----------
  function laco() {
    requestAnimationFrame(laco);
    if (document.hidden) return;
    const bruto = relogio.getDelta();
    const dt = Math.min(0.05, bruto);
    const t = relogio.elapsedTime;
    if (trajeto) andarTrajeto(Math.min(0.5, bruto));   // o voo segue o relógio de verdade, mesmo com poucos quadros
    else if (transicao > 0) {
      const k = Math.min(1, dt * 1.6);
      cam.pos.lerp(alvoCam.pos, k); cam.alvo.lerp(alvoCam.alvo, k); cam.fov += (alvoCam.fov - cam.fov) * k;
      if (cam.pos.distanceTo(alvoCam.pos) < 0.02) { cam.pos.copy(alvoCam.pos); cam.alvo.copy(alvoCam.alvo); cam.fov = alvoCam.fov; transicao = 0; if (MUNDO.aoChegar) MUNDO.aoChegar(); }
    }
    cam.mx += ((MUNDO._mx || 0) + Math.sin(t * 0.23) * 0.3 - cam.mx) * dt * 2;
    cam.my += ((MUNDO._my || 0) * 0.6 + Math.sin(t * 0.31) * 0.1 - cam.my) * dt * 2;
    enquadrar();
    if (carrossel.visible) {
      carGira.rotation.y = -MUNDO.carAng;
      if (feixes) feixes.rotation.y = t * 0.25;
      if (MUNDO._bola) { MUNDO._bola.position.y = 2.3 + Math.sin(t * 2) * 0.12; MUNDO._bola.rotation.y = t * 0.6; }
    }
    animaveis.forEach(a => {
      if (a.girar) { a.girar.rotation.z += dt * 0.4; return; }
      a.t.offset.x = (a.t.offset.x + (a.vx || 0) * dt) % 1;
      a.t.offset.y = (a.t.offset.y + (a.vy || 0) * dt) % 1;
    });
    atoresMenu.forEach(s => {
      const u = s.userData;
      const q = Math.floor(((t + u.fase) / u.dur) * u.quadros) % u.quadros;
      u.t.offset.x = q / u.quadros;
      if (u.pulo) { u.pulo += dt * 3; s.position.y = Math.sin(Math.min(Math.PI, u.pulo * Math.PI)) * 0.6; if (u.pulo >= 1) { u.pulo = 0; s.position.y = 0; } }
    });
    const pos = geoP.attributes.position.array;
    for (let i = 0; i < NP; i++) {
      pos[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.4 + (horaAtual === 'noite' ? 0 : dt * 0.3);
      pos[i * 3 + 1] += horaAtual === 'noite' ? Math.sin(t * 1.3 + i * 2) * dt * 0.3 : -dt * 0.35;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 8;
      if (pos[i * 3] > 22) pos[i * 3] = -30;
    }
    geoP.attributes.position.needsUpdate = true;
    renderer.render(cena, camera);
  }

  try {
    texturas();
    montarFixo();
    montarCarrossel();
    aplicarHora('dia');
    montarCampo('clareira');
  } catch (e) { console.warn('Mundo 3D desligado:', e); return; }
  MUNDO.ativo = true;
  MUNDO.canvas = renderer.domElement;
  MUNDO.iniciar = () => {
    const game = document.getElementById('game');
    game.insertBefore(renderer.domElement, document.getElementById('fundo').nextSibling);
    game.classList.add('com-3d');
    requestAnimationFrame(laco);
  };
})();
