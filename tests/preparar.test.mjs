import test from 'node:test';
import assert from 'node:assert/strict';
import { porPreparar } from '../js/agenda.js';
import { buscar } from '../js/buscador.js';
import { leerPestana } from '../js/datos/ejercicios.js';
import { bloqueDe, generarBloques, paraElegir, ponerElegido } from '../js/generador.js';
import { bloquesDe, PLANTILLAS } from '../js/plantillas.js';
import { repartir } from '../js/tiempos.js';

const cargar = (id, filas) => leerPestana(`Ejercicio,Fase,Dificultad,Notas\n${filas}`, { id, nombre: id }).ejercicios;
const ejercicios = cargar('carros', 'Carro de voleas,Ataque,●○○,con conos\nCarro de bandejas,Ataque,●●○,\nCarro defensa,Defensa,●○○,\nCarro dudoso de volea,Ataque,●○○,¿Vale?');
const suma = (l) => l.reduce((a, b) => a + b, 0);

test('los tiempos suman siempre la duración', () => {
  for (const p of PLANTILLAS) for (const d of [45, 60, 75, 90, 62]) {
    const m = repartir(p.bloques, d);
    assert.equal(suma(m), d, `${p.id} ${d}`);
    assert.ok(m.every((x) => x >= 1));
  }
  assert.deepEqual(repartir(bloquesDe('adultos'), 60), [10, 10, 10, 15, 15]);
});

test('respeta los minutos puestos a mano, aunque no quepan', () => {
  const b = bloquesDe('adultos');
  b[4].minutos = 30;
  const m = repartir(b, 60);
  assert.equal(m[4], 30);
  assert.equal(suma(m), 60);
  b[0].minutos = 40;
  assert.ok(suma(repartir(b, 60)) > 60);
});

test('buscador: palabras, golpes abreviados y dificultad', () => {
  const ver = (f) => buscar(ejercicios, f).map((e) => e.texto);
  assert.deepEqual(ver({ texto: 'VR conos' }), ['Carro de voleas']);
  assert.deepEqual(ver({ texto: 'defen' }), ['Carro defensa']);
  assert.deepEqual(ver({ dificultad: 2 }), ['Carro de bandejas']);
  assert.equal(ver({}).length, 4);
});

test('elegir a mano: recomendados primero y todos con su motivo', () => {
  const grupo = { id: 'g', tipo: 'adultos', nivel: 1, estructura: [{ titulo: 'Carro', pestanas: ['carros'], texto: '', clave: '' }] };
  const ctx = { grupo, objetivo: 'volea', sesiones: [], ejercicios, incluirDudosos: false, semilla: 's' };
  const bloques = generarBloques(ctx);
  const lista = paraElegir(bloques, 0, ctx);
  assert.equal(lista.length, 4);
  assert.equal(lista[0].recomendado, true);
  const motivo = Object.fromEntries(lista.map((c) => [c.e.texto, c.motivo]));
  assert.match(motivo['Carro de bandejas'], /difícil/);
  assert.match(motivo['Carro dudoso de volea'], /\?/);
  assert.equal(ponerElegido(bloques[0], lista.find((c) => c.e.texto === 'Carro defensa')).texto, 'Carro defensa');
});

test('repetir: recupera notas y se puede volver a cambiar', () => {
  const e = ejercicios[0];
  const b = bloqueDe({ titulo: 'Carro', texto: e.texto, ejercicioId: e.id, ejercicioIdTexto: e.idTexto, pestana: 'carros', minutos: 40 }, ejercicios);
  assert.equal(b.notas, 'con conos');
  assert.deepEqual(b.pestanas, ['carros']);
  assert.equal(b.minutos, undefined);
  assert.deepEqual(bloqueDe({ titulo: '', texto: 'Partido' }, ejercicios).pestanas, []);
});

test('por preparar: una por grupo y sin las ya guardadas', () => {
  const g = (id, dia) => ({ id, dia, hora: '17:00', duracion: 60 });
  const lista = porPreparar([g('a', 5), g('b', 5), g('c', 1)], [{ grupoId: 'b', fecha: '2026-12-25' }], {}, new Date(2026, 11, 25, 9));
  assert.deepEqual(lista.map((c) => `${c.grupo.id} ${c.fecha}`), ['a 2026-12-25', 'c 2026-12-28']);
});
