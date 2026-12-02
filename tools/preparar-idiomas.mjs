// Monta a base de cada idioma com o que o Pokélatro já tem traduzido e a
// lista do que falta traduzir (tools/idiomas/base/<l>.json e faltam/<l>.json).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const ballitro = path.resolve(raiz, '..', 'Ballitro', 'js', 'idiomas');
export const LINGUAS = ['en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'ru', 'zh-Hans', 'zh-Hant'];
const textos = JSON.parse(fs.readFileSync(path.join(raiz, 'tools/idiomas/textos.json'), 'utf8'));
const ctx = { TRAD: {} };
vm.createContext(ctx);
for (const l of LINGUAS) {
  const f = path.join(ballitro, l + '.js');
  if (fs.existsSync(f)) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
}
for (const d of ['base', 'faltam']) fs.mkdirSync(path.join(raiz, 'tools/idiomas', d), { recursive: true });
for (const l of LINGUAS) {
  const D = ctx.TRAD[l] || {};
  const base = {}, faltam = [];
  for (const t of textos) {
    if (typeof D[t] === 'string') base[t] = D[t];
    else faltam.push(t);
  }
  fs.writeFileSync(path.join(raiz, 'tools/idiomas/base', l + '.json'), JSON.stringify(base, null, 1));
  fs.writeFileSync(path.join(raiz, 'tools/idiomas/faltam', l + '.json'), JSON.stringify(faltam, null, 1));
  console.log(l, 'base', Object.keys(base).length, 'faltam', faltam.length);
}
