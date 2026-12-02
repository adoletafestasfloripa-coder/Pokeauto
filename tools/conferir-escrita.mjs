// Confere se cada tradução está mesmo no idioma certo (pela escrita):
// japonês tem kana, coreano hangul, chinês ideogramas sem kana/hangul,
// russo cirílico; e os de alfabeto latino não podem ser iguais entre si.
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const pasta = path.join(raiz, 'tools/idiomas/traduzido');
const R = { kana: /[぀-ヿ]/, hangul: /[가-힯]/, han: /[一-鿿]/, cir: /[Ѐ-ӿ]/ };
const espera = {
  ja: v => R.kana.test(v) || R.han.test(v), ko: v => R.hangul.test(v), ru: v => R.cir.test(v),
  'zh-Hans': v => R.han.test(v) && !R.kana.test(v) && !R.hangul.test(v), 'zh-Hant': v => R.han.test(v) && !R.kana.test(v) && !R.hangul.test(v),
};
const proibido = { en: v => R.han.test(v) || R.cir.test(v) || R.hangul.test(v) || R.kana.test(v) };
['es', 'fr', 'de', 'it'].forEach(l => { proibido[l] = proibido.en; });
const latin = {};
for (const f of fs.readdirSync(pasta).filter(f => /^[a-zA-Z-]+\.json$/.test(f))) {
  const l = f.replace('.json', '');
  const T = JSON.parse(fs.readFileSync(path.join(pasta, f), 'utf8'));
  const vals = Object.entries(T).filter(([k, v]) => v !== k && /[A-Za-zÀ-ÿ぀-￿Ѐ-ӿ]{4,}/.test(v));
  let ruins = 0;
  if (espera[l]) ruins = vals.filter(([, v]) => !espera[l](v) && /[a-z]{4,}/i.test(v)).length;
  else if (proibido[l]) ruins = vals.filter(([, v]) => proibido[l](v)).length;
  if (!espera[l]) latin[l] = T;
  console.log(l.padEnd(8), Object.keys(T).length, 'textos,', ruins, 'na escrita errada');
}
// alfabeto latino: amostra de textos longos não pode ser idêntica entre idiomas
const ls = Object.keys(latin);
for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
  const A = latin[ls[i]], B = latin[ls[j]];
  const comuns = Object.keys(A).filter(k => k.length > 40 && B[k] && A[k] === B[k] && A[k] !== k).length;
  if (comuns > 5) console.log('ATENÇÃO:', ls[i], 'e', ls[j], 'têm', comuns, 'textos longos iguais');
}
