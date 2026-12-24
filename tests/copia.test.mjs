import test from 'node:test';
import assert from 'node:assert/strict';

const datos = new Map();
globalThis.localStorage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
const repo = await import('../js/datos/repositorio.js');
const { inicioPeriodo } = await import('../js/fechas.js');

const GRUPO = { nombre: 'A', dia: 4, hora: '19:00', duracion: 60, tipo: 'adultos', nivel: 2, estructura: [] };

test('exportar, importar y deshacer', async () => {
  const g = await repo.guardarGrupo(GRUPO);
  await repo.guardarSesion({ grupoId: g.id, fecha: '2026-12-24', objetivo: 'volea', bloques: [{ titulo: '', texto: 'x' }] });
  const copia = await repo.exportarCopia('2026-12-24');
  assert.deepEqual(await repo.revisarCopia(copia), { grupos: 1, sesiones: 1, objetivos: 0 });
  await repo.guardarGrupo({ ...GRUPO, nombre: 'B' });
  await repo.importarCopia(copia);
  assert.deepEqual((await repo.getGrupos()).map((x) => x.nombre), ['A']);
  await repo.deshacerImportacion();
  assert.deepEqual((await repo.getGrupos()).map((x) => x.nombre), ['A', 'B']);
});

test('una copia mala se rechaza sin tocar nada', async () => {
  const antes = JSON.stringify([...datos]);
  const mala = (d) => JSON.stringify({ app: 'clases-padel', version: 1, datos: d });
  for (const j of ['hola', '{}', 'null', mala({ grupos: [{ id: '1' }] }), mala({ sesiones: [{ id: 'a', grupoId: 'b', fecha: 'ayer', bloques: [] }] }), JSON.stringify({ app: 'clases-padel', version: 99, datos: {} })]) {
    await assert.rejects(repo.importarCopia(j));
  }
  assert.equal(JSON.stringify([...datos]), antes);
});

test('inicio de temporada', () => {
  assert.equal(inicioPeriodo('temporada', '2026-12-24'), '2026-09-01');
  assert.equal(inicioPeriodo('temporada', '2027-08-31'), '2026-09-01');
  assert.equal(inicioPeriodo('mes', '2026-12-24'), '2026-12-01');
});
