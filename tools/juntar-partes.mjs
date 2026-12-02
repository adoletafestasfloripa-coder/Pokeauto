// Junta tools/idiomas/traduzido/<lingua>.parte*.json em <lingua>.json
// uso: node tools/juntar-partes.mjs <lingua>
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const l = process.argv[2];
const pasta = path.join(raiz, 'tools/idiomas/traduzido');
const partes = fs.readdirSync(pasta).filter(f => f.startsWith(l + '.parte') && f.endsWith('.json')).sort();
const tudo = {};
for (const f of partes) Object.assign(tudo, JSON.parse(fs.readFileSync(path.join(pasta, f), 'utf8')));
fs.writeFileSync(path.join(pasta, l + '.json'), JSON.stringify(tudo, null, 1));
console.log(l, partes.length, 'partes,', Object.keys(tudo).length, 'textos');
