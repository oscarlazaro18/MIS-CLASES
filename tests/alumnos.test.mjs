import test from 'node:test';
import assert from 'node:assert/strict';
import { nivelClase, nivelComun, nuevaPlaza, porDebajo, resumenAsistencia } from '../js/alumnos.js';

const p = (n, nivel, vino = true) => ({ n, nivel, nino: false, vino });

test('nivel más común y empate hacia abajo', () => {
  assert.equal(nivelComun([p(1, 2), p(2, 2), p(3, 1)]), 2);
  assert.equal(nivelComun([p(1, 3), p(2, 1)]), 1);
  assert.equal(nivelComun([]), null);
});

test('solo cuentan los que vienen', () => {
  const a = [p(1, 2), p(2, 2), p(3, 1), p(4, 3, false), p(5, 1, false)];
  assert.equal(nivelClase({ nivel: 3 }, a), 2);
  assert.deepEqual(porDebajo(a, 2).map((x) => x.n), [3]);
  assert.equal(nivelClase({ nivel: 3 }, []), 3);
});

test('el número de alumno no se reutiliza mientras quede uno mayor y la asistencia suma', () => {
  assert.equal(nuevaPlaza([p(1, 1), p(4, 2)]).n, 5);
  assert.deepEqual(resumenAsistencia([{ asistencia: [p(1, 1)] }, { asistencia: [p(1, 1, false)] }, {}]).get(1), { vino: 1, total: 2 });
});

test('cambiar cuántos son conserva a los que ya estaban', async () => {
  const { cambiarCuantos } = await import('../js/alumnos.js');
  const antes = [{ n: 2, nivel: 3, nino: false }, { n: 5, nivel: 1, nino: false }];
  assert.deepEqual(cambiarCuantos(antes, 3).map((p) => [p.n, p.nivel]), [[2, 3], [5, 1], [6, 1]]);
  assert.deepEqual(cambiarCuantos(antes, 1), [antes[0]]);
  assert.deepEqual(cambiarCuantos([], 2, 2, true), [{ n: 1, nivel: 2, nino: true }, { n: 2, nivel: 2, nino: true }]);
});
