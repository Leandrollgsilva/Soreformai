// Copia a base do Leo (bloco KB do index.html) para o Worker da IA ao vivo.
//
// Uso:  node ferramentas/exportar_base_worker.mjs
//
// Gera worker/src/base.json com as mesmas respostas, normas e chaves que a
// página usa. Rode sempre que a base do index.html mudar, antes de publicar o
// Worker: assim a IA só enxerga o que está na base curada da página.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(raiz, 'index.html'), 'utf8');

const ini = html.indexOf('function E(keys');
const fimFallback = html.indexOf('};', html.indexOf('var FALLBACK = {', ini));
if (ini < 0 || fimFallback < 0) {
  console.error('Não achei o bloco KB/FALLBACK no index.html.');
  process.exit(1);
}
const bloco = html.slice(ini, fimFallback + 2);
const { KB, FALLBACK } = vm.runInNewContext(bloco + '\n;({ KB: KB, FALLBACK: FALLBACK })', {});

const versao = (String(FALLBACK.refs).match(/(\d{2}\/\d{2}\/\d{4})/) || [])[1] || 'sem data';
const entradas = KB.map((e, i) => ({
  id: 'T' + (i + 1),
  keys: e.keys,
  a: e.a,
  p: e.p,
  formal: e.formal,
  refs: e.refs,
  tag: e.tag || ''
}));
for (const e of entradas) {
  if (!e.refs || !e.a) {
    console.error(`${e.id}: entrada sem resposta ou sem normas — corrija no index.html.`);
    process.exit(1);
  }
}
const saida = { versao, total: entradas.length, entradas };
writeFileSync(join(raiz, 'worker/src/base.json'), JSON.stringify(saida, null, 1) + '\n');
console.log(`worker/src/base.json: ${entradas.length} respostas, base de ${versao}.`);
