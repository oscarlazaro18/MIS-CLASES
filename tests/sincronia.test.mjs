import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const caja = new Map();
globalThis.localStorage = { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, String(v)) };
const S = await import('../js/datos/sincronia.js');
const R = await import('../js/datos/repositorio.js');
beforeEach(() => caja.clear());
const g = (id, nombre) => ({ id, nombre });
const de = (clave, id, cambiado, valor) => ({ clave, id, cambiado, borrado: !valor, valor: valor ?? null });

test('solo marca lo que cambia, y los borrados', () => {
  S.guardarDatos('grupos', [g('a', 'A'), g('b', 'B')]);
  S.confirmarSubidas(S.pendientes());
  assert.equal(S.pendientes().length, 0);
  S.guardarDatos('grupos', [g('a', 'A2')]);
  assert.deepEqual(S.pendientes().map((p) => [p.ficha, p.borrado, p.valor?.nombre]), [['grupos/a', false, 'A2'], ['grupos/b', true, undefined]]);
});

test('gana el cambio más reciente, venga de donde venga', () => {
  S.guardarDatos('grupos', [g('a', 'mío')]);
  assert.equal(S.recibir([de('grupos', 'a', 5, g('a', 'viejo'))]), 0);
  assert.equal(S.recibir([de('grupos', 'a', Date.now() + 1000, g('a', 'nuevo')), de('objetivos', 'x', 9, { id: 'x' })]), 2);
  assert.equal(S.leerDatos('grupos')[0].nombre, 'nuevo');
  assert.equal(S.pendientes().length, 0);
  // Aunque el reloj de aquí vaya atrasado, un cambio posterior cuenta como posterior.
  S.guardarDatos('grupos', [g('a', 'después')]);
  assert.ok(S.pendientes()[0].cambiado > Date.now() + 900);
});

test('lo que había antes de la cuenta se junta y no pisa lo de la nube', () => {
  localStorage.setItem('clasesPadel.grupos', JSON.stringify([g('a', 'A de aquí'), g('b', 'B')]));
  S.marcarLoAnterior();
  S.recibir([de('grupos', 'a', 1, g('a', 'A de la nube')), de('grupos', 'c', 1, g('c', 'C'))]);
  assert.deepEqual(S.leerDatos('grupos').map((x) => x.nombre), ['A de la nube', 'B', 'C']);
  assert.deepEqual(S.pendientes().map((p) => p.ficha), ['grupos/b']);
});

test('si algo cambia mientras se sube, sigue pendiente', () => {
  S.guardarDatos('grupos', [g('a', '1')]);
  const lote = S.pendientes();
  S.guardarDatos('grupos', [g('a', '2')]);
  S.confirmarSubidas(lote);
  assert.equal(S.pendientes()[0].valor.nombre, '2');
});

test('borradores, ajustes y claves desconocidas', async () => {
  await R.guardarBorrador('g/1', { fecha: '2026-12-25' });
  await R.guardarAjustes({ nombre: 'X' });
  assert.deepEqual(S.pendientes().map((p) => [p.clave, p.id]), [['borradores', 'g/1'], ['ajustes', 'unica']]);
  S.recibir([de('borradores', 'g/1', Date.now() + 1000), de('futuro', 'z', 1, {})]);
  assert.deepEqual(await R.getBorradores(), {});
});
