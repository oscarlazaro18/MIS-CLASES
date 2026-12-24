import test from 'node:test';
import assert from 'node:assert/strict';
import { horaFin, lunesDe, proximaFecha, resumenSemanas } from '../js/fechas.js';
import { golpesEn, interpretar } from '../js/objetivos.js';

test('próxima fecha del grupo', () => {
  const g = { dia: 5, hora: '17:00', duracion: 60 };
  const viernes = (h) => new Date(2026, 11, 25, h);
  assert.equal(proximaFecha(g, [], new Date(2026, 11, 24)), '2026-12-25');
  assert.equal(proximaFecha(g, [], viernes(17)), '2026-12-25');
  assert.equal(proximaFecha(g, [], viernes(18)), '2027-01-01');
  assert.equal(proximaFecha(g, ['2026-12-25'], viernes(9)), '2027-01-01');
  assert.equal(lunesDe('2026-12-27'), '2026-12-21');
  assert.equal(horaFin({ hora: '20:15', duracion: 105 }), '22:00');
});

test('clases de la semana y racha', () => {
  const s = (fecha, grupoId = 'a') => ({ fecha, grupoId });
  const r = resumenSemanas([{ id: 'a' }, { id: 'b' }], [s('2026-12-11'), s('2026-12-18')], '2026-12-24');
  assert.deepEqual(r, { clases: 0, hechas: 0, total: 2, racha: 2 });
  assert.equal(resumenSemanas([{ id: 'a' }], [s('2026-12-24'), s('2026-12-11')], '2026-12-24').racha, 1);
});

test('interpreta golpes y fases', () => {
  assert.deepEqual(interpretar('Derecha y revés de fondo').golpes, ['derecha', 'revés']);
  assert.deepEqual(interpretar('Derecha y revés de fondo').fases, ['Defensa']);
  assert.deepEqual(interpretar('contraataque').fases, ['Contraataque']);
  assert.deepEqual(golpesEn('Carro de volea de derecha paralela'), ['volea']);
  assert.deepEqual(golpesEn('Bajada de pared'), ['bajada']);
  assert.deepEqual(golpesEn('Puntos en el cuadro de saque'), []);
  assert.deepEqual(interpretar('direcciones').palabras, ['direcciones']);
});
