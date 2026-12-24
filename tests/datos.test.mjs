// Ejecutar con: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerPestana } from '../js/datos/ejercicios.js';

const P = { id: 'carros', nombre: 'Carros', prefijo: 'CAR' };
const leer = (csv) => leerPestana(csv, P);

test('lee todos los CSV incluidos sin avisos', () => {
  const { pestanas } = JSON.parse(readFileSync(new URL('../data/indice.json', import.meta.url)));
  for (const p of pestanas) {
    let csv;
    try { csv = readFileSync(new URL(`../data/${p.archivo}`, import.meta.url), 'utf8'); } catch { continue; }
    const { ejercicios, avisos } = leerPestana(csv, p);
    assert.deepEqual(avisos, [], p.nombre);
    assert.equal(new Set(ejercicios.map((e) => e.id)).size, ejercicios.length);
  }
});

test('tolera espacios, BOM, CRLF, saltos entre comillas, celdas vacías y columnas de más o de menos', () => {
  const { ejercicios } = leer('\uFEFF Ejercicio , FASE,Color,Dificultad \r\n"Volea ""x2""\ny bandeja", ataque ,azul,●●○\r\n,,,\r\nRemate\r\n');
  assert.equal(ejercicios.length, 2);
  assert.equal(ejercicios[0].texto, 'Volea "x2"\ny bandeja');
  assert.equal(ejercicios[0].fase, 'Ataque');
  assert.equal(ejercicios[0].dificultad, 2);
  assert.equal(ejercicios[1].fase, null);
  assert.equal(leer('Ejercicio;Fase;Dificultad\nGlobo;Defensa;●○○').ejercicios[0].fase, 'Defensa');
});

test('pestaña vacía o sin cabecera no falla', () => {
  assert.deepEqual(leer(''), { ejercicios: [], avisos: [] });
  assert.deepEqual(leer('Ejercicio,Fase,Dificultad,Notas\n').ejercicios, []);
  assert.equal(leer('a,b\n1,2').avisos.length, 1);
});

test('el ID automático es estable y sobrevive a la llegada de la columna ID', () => {
  const [antes] = leer('Ejercicio,Fase\nCarro de volea,Ataque').ejercicios;
  const [despues] = leer('ID,Ejercicio,Fase,Golpe\nCAR-0001,Carro de  VOLEA,Ataque,"volea, bandeja"').ejercicios;
  assert.equal(antes.id, antes.idTexto);
  assert.equal(despues.id, 'CAR-0001');
  assert.equal(despues.idTexto, antes.id);
  assert.deepEqual(despues.golpes, ['volea', 'bandeja']);
});

test('los ID repetidos avisan y siguen siendo únicos', () => {
  const { ejercicios, avisos } = leer('ID,Ejercicio,Fase,Dificultad\nA,Uno,Ataque,●○○\nA,Dos,Ataque,●○○\n,Dos,Ataque,●○○');
  assert.equal(new Set(ejercicios.map((e) => e.id)).size, 3);
  assert.equal(avisos.length, 2);
});

test('etiquetas de Notas', () => {
  const et = (notas) => {
    const [e] = leer(`Ejercicio,Notas\nX,"${notas}"`).ejercicios;
    return Object.keys(e.etiquetas).filter((k) => e.etiquetas[k]);
  };
  assert.deepEqual(et('EJERCICIO DE NIÑOS'), ['ninos']);
  assert.deepEqual(et('Niños o adaptado'), ['ninos', 'adaptado']);
  assert.deepEqual(et('Variante niños: 2 botes'), []);
  assert.deepEqual(et('MUY INICIACIÓN'), ['muyIniciacion']);
  assert.deepEqual(et('NIVEL MUY AVANZADO ?'), ['muyAvanzado', 'dudoso']);
  assert.deepEqual(et('Algo de preparación física'), ['preparacionFisica']);
  assert.deepEqual(et('Trabajamos transiciones'), ['transiciones']);
  assert.deepEqual(et('Chiquita solo con nivel elevado'), ['chiquita']);
});
