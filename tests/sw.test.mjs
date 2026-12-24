import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);

test('sw.js guarda todos los archivos de la web y ninguno que no exista', () => {
  const lista = [...readFileSync(new URL('sw.js', raiz), 'utf8').match(/ARCHIVOS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const a of lista) assert.ok(existsSync(new URL(a, raiz)), `no existe ${a}`);
  for (const carpeta of ['js', 'css', 'fonts', 'img']) {
    for (const a of readdirSync(new URL(carpeta, raiz), { recursive: true })) {
      if (/\.(js|css|woff2|png)$/.test(a)) assert.ok(lista.includes(`${carpeta}/${a}`), `falta en sw.js: ${carpeta}/${a}`);
    }
  }
});
