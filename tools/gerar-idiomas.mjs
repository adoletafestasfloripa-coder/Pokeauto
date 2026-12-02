// Gera js/idiomas/<lingua>.js juntando a base (vinda do Pokélatro) com a
// tradução nova (tools/idiomas/traduzido/<lingua>.json).
// uso: node tools/gerar-idiomas.mjs
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const LINGUAS = ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'ru', 'zh-Hans', 'zh-Hant'];
const ler = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
fs.mkdirSync(path.join(raiz, 'js/idiomas'), { recursive: true });
for (const l of LINGUAS) {
  const D = { ...ler(path.join(raiz, 'tools/idiomas/base', l + '.json')), ...ler(path.join(raiz, 'tools/idiomas/traduzido', l + '.json')) };
  // textos que entraram depois (tools/idiomas/extra.json: { "pt": { "en": "...", ... } })
  for (const [pt, tr] of Object.entries(ler(path.join(raiz, 'tools/idiomas/extra.json')))) if (tr[l]) D[pt] = tr[l];
  // Plurais: o código monta "3 recompensas" com o "s" separado; aqui viram duas
  // chaves prontas (singular e plural) para cada idioma, sem "s" solto.
  const PLURAIS = [
    ['{1} recompensa{2} para resgatar!', '# recompensa para resgatar!', '# recompensas para resgatar!'],
    ['termina em {1} dia{2}', 'termina em # dia', 'termina em # dias'],
    ['Termina em {1} dia{2}', 'Termina em # dia', 'Termina em # dias'],
    ['{1} partida{2}', '# partida', '# partidas'],
  ];
  const comS = ['en', 'es', 'fr'].includes(l);
  for (const [modelo, sing, plur] of PLURAIS) {
    const t = D[modelo];
    if (typeof t !== 'string') continue;
    const base = t.replace('{1}', '#');
    D[sing] = base.replace(/\{2\}/, '');
    D[plur] = base.replace(/\{2\}/, comS ? 's' : '');
    delete D[modelo];
  }
  // onde o plural não é só um "s" no fim, a forma certa vai escrita à mão
  const PLURAL_MAO = {
    en: { '# partidas': '# matches' },
    de: { '# recompensas para resgatar!': '# Belohnungen zum Abholen!', 'termina em # dias': 'endet in # Tagen', 'Termina em # dias': 'Endet in # Tagen', '# partidas': '# Partien' },
    it: { '# recompensa para resgatar!': '# ricompensa da riscattare!', '# recompensas para resgatar!': '# ricompense da riscattare!',
      'termina em # dia': 'manca # giorno', 'termina em # dias': 'mancano # giorni', 'Termina em # dia': 'Manca # giorno', 'Termina em # dias': 'Mancano # giorni',
      '# partida': '# partita', '# partidas': '# partite' },
  };
  Object.assign(D, PLURAL_MAO[l] || {});
  // "256 de dano · desmaiou": cada parte da tela é traduzida sozinha
  if (typeof D['{1} de dano{2}'] === 'string') { D['# de dano'] = D['{1} de dano{2}'].replace('{1}', '#').replace('{2}', ''); delete D['{1} de dano{2}']; }
  if (typeof D['· desmaiou'] === 'string') D['desmaiou'] = D['· desmaiou'].replace(/^·\s*/, '');
  // ícone na frente ("{1} Entrar com código"): na tela o ícone é outra tag, então
  // o texto aparece sozinho; e títulos aparecem entre aspas (“Lenda do Passe”)
  for (const k of Object.keys(D)) {
    const t = D[k];
    if (typeof t !== 'string') continue;
    const m = k.match(/^\{1\} (.+)$/);
    if (m && !/\{\d\}/.test(m[1]) && t.includes('{1}') && D[m[1]] === undefined) D[m[1]] = t.replace(/\s*\{1\}\s*/, ' ').trim();
    if (/^[A-ZÀ-Ý][^.!?{}#]{2,28}$/.test(k) && D['“' + k + '”'] === undefined) D['“' + k + '”'] = '“' + t + '”';
  }
  // texto igual ao original não precisa entrar
  for (const k of Object.keys(D)) if (D[k] === k) delete D[k];
  const ordenado = Object.fromEntries(Object.keys(D).sort().map(k => [k, D[k]]));
  fs.writeFileSync(path.join(raiz, 'js/idiomas', l + '.js'),
    `'use strict';\n// GERADO por tools/gerar-idiomas.mjs. Não editar à mão.\nTRAD[${JSON.stringify(l)}] = ${JSON.stringify(ordenado)};\n`);
  console.log(l, Object.keys(ordenado).length, 'textos');
}
