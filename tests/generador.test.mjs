import test from 'node:test';
import assert from 'node:assert/strict';
import { leerPestana } from '../js/datos/ejercicios.js';
import { apto, cambiarBloque, generarBloques, vecesSeguidas } from '../js/generador.js';
import { bloquesDe } from '../js/plantillas.js';
import { textoClase } from '../js/texto-clase.js';

// Ejercicios inventados, para no depender de la base real.
const cargar = (id, filas) => leerPestana(`Ejercicio,Fase,Dificultad,Notas\n${filas}`, { id, nombre: id }).ejercicios;
const ejercicios = [
  ...cargar('carros', 'Carro de voleas,Ataque,●○○,\nCarro de bandejas,Ataque,●○○,\nCarro de volea cortada,Ataque,●●○,\nCarro de volea y bandeja,Ataque,●●○,\nCarro dudoso de volea,Ataque,●○○,¿Vale?\nCarro defensa,Defensa,●○○,\nCarro patos volea,Ataque,●○○,Niños\nCarro blando de volea,Ataque,●○○,ADAPTADO'),
  ...cargar('controles', 'Control de volea,Ataque,●○○,\nControl de fondo,Defensa,●○○,\nControl con chiquita,Contraataque,●●○,'),
  ...cargar('situaciones', 'Si gano de volea vale doble,Ataque,●○○,\nSet: empezamos 15-0,General,●○○,\nPunto de oro,General,●○○,\nDefiendo y libre,Defensa,●○○,'),
];
const grupo = (tipo, nivel, plantilla = tipo) => ({ id: 'g', nombre: 'Jueves adultos', tipo, nivel, estructura: bloquesDe(plantilla) });
const ctx = (g, objetivo, sesiones = [], mas = {}) => ({ grupo: g, objetivo, sesiones, ejercicios, incluirDudosos: false, semilla: 's', ...mas });
const sesion = (objetivo, textos = []) => ({ objetivo, bloques: textos.map((t) => { const e = ejercicios.find((x) => x.texto === t); return { texto: t, ejercicioId: e.id, ejercicioIdTexto: e.idTexto }; }) });

test('es repetible y sigue el objetivo en cada bloque', () => {
  const c = ctx(grupo('adultos', 1), 'volea');
  const a = generarBloques(c);
  assert.deepEqual(a, generarBloques(c));
  assert.deepEqual(a.map((b) => b.texto), ['Peloteo FF / FR', 'Control de volea', 'Carro de voleas', 'Si gano de volea vale doble', 'Partido']);
});

test('no repite las 2 últimas sesiones, aunque hayan cambiado los ID', () => {
  const s = sesion('volea', ['Carro de voleas']);
  s.bloques[0].ejercicioId = 'ID-VIEJO';
  assert.notEqual(generarBloques(ctx(grupo('adultos', 1), 'volea', [s]))[2].texto, 'Carro de voleas');
  assert.equal(generarBloques(ctx(grupo('adultos', 1), 'volea', [sesion(''), sesion(''), s]))[2].texto, 'Carro de voleas');
});

test('si nada encaja lo dice y no inventa', () => {
  const b = generarBloques(ctx(grupo('adultos', 1), 'saque'))[2];
  assert.equal(b.texto, '');
  assert.match(b.aviso, /saque/);
});

test('respeta nivel y etiquetas', () => {
  const pasa = (texto, tipo, nivel, dudosos) => apto(ejercicios.find((e) => e.texto === texto), grupo(tipo, nivel), dudosos);
  assert.equal(pasa('Carro de volea cortada', 'adultos', 1), false);
  assert.equal(pasa('Carro patos volea', 'adultos', 1), false);
  assert.equal(pasa('Carro patos volea', 'ninos', 1), true);
  assert.equal(pasa('Carro blando de volea', 'adultos', 1), false);
  assert.equal(pasa('Control con chiquita', 'adultos', 2), false);
  assert.equal(pasa('Control con chiquita', 'adultos', 3), true);
  assert.equal(pasa('Carro dudoso de volea', 'adultos', 1), false);
  assert.equal(pasa('Carro dudoso de volea', 'adultos', 1, true), true);
});

test('adaptado prefiere lo suyo y los formatos Set no salen como situación', () => {
  assert.equal(generarBloques(ctx(grupo('adaptado', 1), 'defensa'))[3].texto, 'Carro blando de volea');
  const equipos = generarBloques(ctx(grupo('equipos', 1), 'defensa'));
  assert.equal(equipos[2].texto, 'Defiendo y libre');
  assert.equal(equipos[3].texto, 'Set: empezamos 15-0');
});

test('un bloque con palabra fija no se rellena con otra cosa', () => {
  const sinSets = ejercicios.filter((e) => !e.texto.startsWith('Set'));
  const c = ctx(grupo('equipos', 1), 'defensa', [], { ejercicios: sinSets });
  const bloques = generarBloques(c);
  assert.match(bloques[3].aviso, /"set"/);
  assert.notEqual(cambiarBloque(bloques.with(3, { ...bloques[3], sinObjetivo: true }), 3, c).texto, '');
});

test('progresión: al repetir objetivo sube al nivel del grupo', () => {
  assert.equal(vecesSeguidas('volea', [sesion('Voleas y bandeja'), sesion('globo'), sesion('volea')]), 1);
  for (const semilla of ['a', 'b', 'c', 'd']) {
    assert.equal(generarBloques(ctx(grupo('adultos', 2), 'volea', [sesion('volea')], { semilla }))[2].dificultad, 2);
  }
});

test('Cambiar recorre los válidos sin repetir y avisa al dar la vuelta', () => {
  const c = ctx(grupo('adultos', 1), 'ataque');
  const bloques = generarBloques(c);
  const vistos = [bloques[2].texto];
  bloques[2] = cambiarBloque(bloques, 2, c);
  vistos.push(bloques[2].texto);
  assert.deepEqual(vistos.sort(), ['Carro de bandejas', 'Carro de voleas']);
  bloques[2] = cambiarBloque(bloques, 2, c);
  assert.match(bloques[2].aviso, /vuelvo a empezar/);
});

test('texto de la clase', () => {
  const g = grupo('adultos', 1);
  const bloques = [{ titulo: '', texto: 'Fondo a fondo' }, { titulo: 'Carro', texto: 'Carro de volea de revés', material: ['conos'] }, { titulo: 'Control', texto: '2 abajo' }, { titulo: 'X', texto: '' }];
  assert.equal(textoClase(g, { fecha: '2026-12-24', bloques }), 'CLASE JUEVES ADULTOS:\n- FF\n- Carro de vr (material: conos)\n- Control: 2 abajo');
  assert.match(textoClase({ ...g, tipo: 'equipos' }, { fecha: '2026-12-24', bloques }), /^ENTRENO 24\/12\/2026\n/);
});
