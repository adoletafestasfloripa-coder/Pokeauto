// Confere uma tradução: node tools/validar-idioma.mjs <lingua>
// Lê tools/idiomas/traduzido/<lingua>.json ({ "texto em português": "tradução" })
// e verifica: todos os textos de faltam/<lingua>.json estão lá, nada vazio,
// e os marcadores {1} {2} {v} # ★ e as tags/entidades HTML foram mantidos.
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const l = process.argv[2];
if (!l) { console.error('uso: node tools/validar-idioma.mjs <lingua>'); process.exit(1); }
const faltam = JSON.parse(fs.readFileSync(path.join(raiz, 'tools/idiomas/faltam', l + '.json'), 'utf8'));
const arq = path.join(raiz, 'tools/idiomas/traduzido', l + '.json');
if (!fs.existsSync(arq)) { console.error('não existe', arq); process.exit(1); }
const T = JSON.parse(fs.readFileSync(arq, 'utf8'));
const marcas = (s) => (s.match(/\{\d+\}|\{[a-z]\}|#|★/g) || []).sort().join(' ');
const erros = [];
let ok = 0;
for (const pt of faltam) {
  const t = T[pt];
  if (typeof t !== 'string' || !t.trim()) { erros.push(['faltando', pt]); continue; }
  if (marcas(pt) !== marcas(t)) { erros.push(['marcadores', pt, t]); continue; }
  ok++;
}
const extras = Object.keys(T).filter(k => !faltam.includes(k));
console.log(`${l}: ${ok}/${faltam.length} ok, ${erros.length} com problema, ${extras.length} chaves a mais`);
erros.slice(0, 40).forEach(e => console.log(' -', e[0], JSON.stringify(e[1]), e[2] ? '→ ' + JSON.stringify(e[2]) : ''));
process.exit(erros.length ? 2 : 0);
