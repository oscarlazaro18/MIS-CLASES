import test from 'node:test';
import assert from 'node:assert/strict';
import { proximasClases } from '../js/agenda.js';

const g = (id, dia, hora) => ({ id, dia, hora, duracion: 60 });
const ver = (lista) => lista.map((c) => `${c.grupo.id} ${c.fecha} ${c.sesion ? 'lista' : c.borrador ? 'borrador' : '-'}`);

test('ordena desde ahora, salta lo terminado y marca el estado', () => {
  const grupos = [g('b', 5, '18:00'), g('a', 5, '17:00'), g('c', 4, '19:00')];
  const viernes = (h, m = 0) => new Date(2026, 11, 25, h, m);
  const sesiones = [{ grupoId: 'b', fecha: '2026-12-25' }];
  assert.deepEqual(ver(proximasClases(grupos, sesiones, { c: { fecha: '2026-12-31' } }, viernes(17, 30))),
    ['a 2026-12-25 -', 'b 2026-12-25 lista', 'c 2026-12-31 borrador', 'a 2027-01-01 -', 'b 2027-01-01 -']);
  assert.equal(ver(proximasClases(grupos, sesiones, {}, viernes(18, 5)))[0], 'b 2026-12-25 lista');
});

test('una clase guardada en otro día también sale', () => {
  const lista = proximasClases([g('a', 5, '17:00')], [{ grupoId: 'a', fecha: '2026-12-23' }], {}, new Date(2026, 11, 23, 9));
  assert.equal(ver(lista)[0], 'a 2026-12-23 lista');
});
