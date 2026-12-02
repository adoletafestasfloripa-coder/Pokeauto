// Levanta os textos em português que o jogo mostra na tela (para traduzir).
// Lê os .js e o index.html, pega as strings e os trechos de texto dos
// templates (sem as tags HTML), troca ${...} por {1}, {2}... e números por #.
// Saída: tools/idiomas/textos.json (lista ordenada, sem repetidos).
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const pastaJs = path.join(raiz, 'js');
const ignorar = new Set(['i18n.js', 'sprites.js', 'sprites_mega.js', 'online_config.js']);
const arquivos = fs.readdirSync(pastaJs).filter(f => f.endsWith('.js') && !ignorar.has(f)).map(f => path.join(pastaJs, f));
const textos = new Set();
const LETRA = /[A-Za-zÀ-ÿ]/;
const NUM = /\d+(?:[.,]\d+)*/g;

function guardar(t) {
  t = t.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  if (!t || !LETRA.test(t) || t.length > 400) return;
  if (/^[a-z0-9_:.\-\/#]+$/.test(t)) return;                       // chaves, classes, caminhos
  if (/^[a-z][a-zA-Z0-9]*$/.test(t)) return;                        // identificadores
  if (/^(rgba?|hsla?|linear-gradient|radial-gradient|conic-gradient|repeating|url|calc|var|translate|rotate|scale|drop-shadow|cubic-bezier)\(/.test(t)) return;
  if (/[{};]\s*$/.test(t) && /:/.test(t) && !/\{\d\}/.test(t)) return;   // CSS
  if (/^(https?:|assets\/|js\/|css\/|data:)/.test(t)) return;
  if (/^[\w-]+(\s[\w-]+)*$/.test(t) && !/[A-ZÀ-ÿ]/.test(t) && !/\s/.test(t)) return;
  if (/^(\.|#|\[)[\w-]/.test(t) && !/\s[a-zà-ÿ]{3,}\s/.test(t)) return;          // seletores
  if (/^(left|top|right|bottom|width|height|display|position|transform|background|opacity|color|font|margin|padding|border)\b/.test(t)) return;
  if (/=>|===|\(\)|\bconst\b|\bfunction\b|\breturn\b/.test(t)) return;
  if (/^[X.\s]+$/.test(t) || /^[A-Z_]{4,}$/.test(t)) return;           // desenhos em texto e constantes
  t = t.split(/(\{\d+\}|\{[a-z]\})/).map((x, i) => (i % 2 ? x : x.replace(NUM, '#'))).join('');
  textos.add(t);
}
// pega o texto "visível" de um pedaço de HTML (o que fica entre as tags)
function textoDeHtml(s) {
  s.replace(/<[^>]*>/g, '\u0000').split('\u0000').forEach(guardar);
  // atributos que o tradutor também troca
  for (const m of s.matchAll(/\b(title|placeholder|aria-label)="([^"]*)"/g)) guardar(m[2]);
}
function lerTemplate(src, i) {
  // devolve [fim, partes] de um template que começa em src[i] === '`'
  let j = i + 1, txt = '', n = 0;
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') { txt += src[j + 1]; j += 2; continue; }
    if (c === '`') break;
    if (c === '$' && src[j + 1] === '{') {
      let prof = 1, k = j + 2;
      while (k < src.length && prof) {
        if (src[k] === '`') { const [f] = lerTemplate(src, k); k = f + 1; continue; }
        if (src[k] === '{') prof++;
        else if (src[k] === '}') prof--;
        if (prof) k++;
      }
      const dentro = src.slice(j + 2, k);
      // strings dentro da expressão também podem ser texto
      lerStrings(dentro);
      // ícones e retratos viram <img> na tela: quebram o texto como uma tag
      if (/^\s*(ico|retratoURL|spriteHTML|htmlMoldura|avatarMoldura|emblemaCla|medalha|estrelas)\(/.test(dentro)) txt += '<i>';
      else txt += `{${++n}}`;
      j = k + 1;
      continue;
    }
    txt += c; j++;
  }
  return [j, txt];
}
function lerStrings(src) {
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { const f = src.indexOf('\n', i); i = f < 0 ? src.length : f; continue; }
    if (c === '/' && src[i + 1] === '*') { const f = src.indexOf('*/', i + 2); i = f < 0 ? src.length : f + 2; continue; }
    if (c === '`') {
      const [f, txt] = lerTemplate(src, i);
      // cada pedaço entre tags vira um texto; os {n} são renumerados por pedaço
      txt.replace(/<[^>]*>/g, '\u0000').split('\u0000').forEach(p => {
        let k = 0;
        const so = p.replace(/\{\d+\}/g, () => `{${++k}}`).trim();
        if (/^\{\d\}$/.test(so)) return;
        guardar(so);
      });
      for (const m of txt.matchAll(/\b(title|placeholder|aria-label)="([^"]*)"/g)) { let k = 0; guardar(m[2].replace(/\{\d+\}/g, () => `{${++k}}`)); }
      i = f + 1; continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; } s += src[j++]; }
      if (/<[a-z]/i.test(s)) textoDeHtml(s); else guardar(s);
      i = j + 1; continue;
    }
    i++;
  }
}
for (const f of arquivos) lerStrings(fs.readFileSync(f, 'utf8'));
textoDeHtml(fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, ''));
fs.mkdirSync(path.join(raiz, 'tools', 'idiomas'), { recursive: true });
const lista = [...textos].sort((a, b) => a.localeCompare(b, 'pt'));
fs.writeFileSync(path.join(raiz, 'tools', 'idiomas', 'textos.json'), JSON.stringify(lista, null, 1));
console.log(lista.length, 'textos');
