// ÚNICA puerta de acceso a los datos. Las vistas no usan fetch ni localStorage directamente.
// Los datos están siempre en el aparato; si hay cuenta, nube.js los mantiene iguales en todos.
import { leer, escribir } from './almacen.js';
import { validarCopia, VERSION } from './copia.js';
import { leerPestana } from './ejercicios.js';
import { guardarDatos, leerDatos } from './sincronia.js';

export { arrancarNube, entrar, estadoNube, estaVinculada, hayNube, prepararNube, salir } from './nube.js';

// ---------- Ejercicios (solo lectura, desde /data) ----------
let base = null;

async function cargarPestana(pestana) {
  try {
    const r = await fetch(`data/${pestana.archivo}`, { cache: 'no-cache' });
    if (r.status === 404) return { ...pestana, estado: 'sin-archivo', ejercicios: [], avisos: [] };
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { ...pestana, estado: 'ok', ...leerPestana(await r.text(), pestana) };
  } catch (error) {
    console.error(`Error al cargar ${pestana.archivo}`, error);
    return { ...pestana, estado: 'error', ejercicios: [], avisos: ['No se ha podido cargar el archivo.'] };
  }
}

async function cargarBase() {
  const r = await fetch('data/indice.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('No se ha podido cargar la base de ejercicios.');
  const { actualizado, pestanas } = await r.json();
  return { actualizado, pestanas: await Promise.all(pestanas.map(cargarPestana)) };
}

/** { actualizado: 'aaaa-mm-dd', pestanas: [{ id, nombre, estado, ejercicios, avisos }] } */
export function getBase() {
  base ??= cargarBase().catch((error) => { base = null; throw error; });
  return base;
}

export async function getEjercicios(pestanaId) {
  const { pestanas } = await getBase();
  return pestanas.filter((p) => !pestanaId || p.id === pestanaId).flatMap((p) => p.ejercicios);
}

// ---------- Datos del usuario ----------
/** Añade o sustituye (por id) un elemento de una colección y lo devuelve. */
function guardarEn(coleccion, elemento) {
  const lista = leerDatos(coleccion);
  const nuevo = { ...elemento, id: elemento.id ?? crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  const i = lista.findIndex((e) => e.id === nuevo.id);
  if (i < 0) lista.push(nuevo); else lista[i] = nuevo;
  guardarDatos(coleccion, lista);
  return nuevo;
}

// Un grupo no se borra: se guarda con archivado: true.
export async function getGrupos({ archivados = false } = {}) {
  return leerDatos('grupos').filter((g) => archivados || !g.archivado);
}
export async function getGrupo(id) { return leerDatos('grupos').find((g) => g.id === id) ?? null; }
export async function guardarGrupo(grupo) { return guardarEn('grupos', grupo); }

// Sesión: { id, grupoId, fecha, objetivo, bloques: [{ titulo, texto, ejercicioId, ejercicioIdTexto }] }
// El texto es una copia: las clases guardadas no cambian aunque cambie la base.
export async function getSesiones(grupoId) {
  return leerDatos('sesiones')
    .filter((s) => !grupoId || s.grupoId === grupoId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}
export async function getSesion(id) { return leerDatos('sesiones').find((s) => s.id === id) ?? null; }
export async function guardarSesion(sesion) { return guardarEn('sesiones', sesion); }
export async function borrarSesion(id) {
  guardarDatos('sesiones', leerDatos('sesiones').filter((s) => s.id !== id));
}

// Borrador de clase: uno por grupo, separado del historial. { fecha, objetivo, vuelta, bloques }
export async function getBorradores() { return leerDatos('borradores'); }
export async function getBorrador(grupoId) { return leerDatos('borradores')[grupoId] ?? null; }
export async function guardarBorrador(grupoId, borrador) {
  guardarDatos('borradores', { ...leerDatos('borradores'), [grupoId]: borrador });
}
export async function borrarBorrador(grupoId) {
  const { [grupoId]: _, ...resto } = leerDatos('borradores');
  guardarDatos('borradores', resto);
}

// La clase abierta en pista: partes hechas y cuándo empezó la actual (null = sin reloj). Solo se recuerda la última.
export async function getPista(sesionId) {
  const p = leerDatos('enPista');
  return p.sesionId === sesionId ? { hechos: p.hechos, desde: p.desde ?? null } : { hechos: [], desde: null };
}
export async function guardarPista(sesionId, { hechos, desde }) { guardarDatos('enPista', { sesionId, hechos, desde }); }

// Objetivo semanal: { id, semana, texto }. Uno por semana: el id es la fecha del lunes. Texto vacío = quitarlo.
export async function getObjetivos() {
  return leerDatos('objetivos').sort((a, b) => b.semana.localeCompare(a.semana));
}
export async function guardarObjetivo(semana, texto) {
  if (texto) return guardarEn('objetivos', { id: semana, semana, texto });
  return guardarDatos('objetivos', leerDatos('objetivos').filter((o) => o.semana !== semana));
}

export async function getAjustes() { return leerDatos('ajustes'); }
export async function guardarAjustes(cambios) {
  const ajustes = { ...leerDatos('ajustes'), ...cambios };
  guardarDatos('ajustes', ajustes);
  return ajustes;
}

// ---------- Copia de seguridad ----------
const EN_COPIA = ['grupos', 'sesiones', 'objetivos', 'ajustes', 'borradores'];
const leerTodo = () => Object.fromEntries(EN_COPIA.map((clave) => [clave, leerDatos(clave)]));
const escribirTodo = (datos) => EN_COPIA.forEach((clave) => guardarDatos(clave, datos[clave]));

/** Texto JSON con todos los datos del usuario. */
export async function exportarCopia(fecha) {
  await guardarAjustes({ ultimaCopia: fecha });
  return JSON.stringify({ app: 'clases-padel', version: VERSION, fecha, datos: leerTodo() }, null, 1);
}

/** Qué contiene una copia, sin importarla. Lanza un Error si no es válida. */
export async function revisarCopia(json) {
  const { grupos, sesiones, objetivos } = validarCopia(json);
  return { grupos: grupos.length, sesiones: sesiones.length, objetivos: objetivos.length };
}

/** Sustituye todos los datos por los de la copia. Guarda los anteriores para poder deshacerlo. */
export async function importarCopia(json) {
  const nuevos = validarCopia(json);
  const antes = leerTodo();
  escribir('antesDeImportar', antes);
  try { escribirTodo(nuevos); } catch (error) { escribirTodo(antes); throw error; }
}
export async function hayImportacion() { return leer('antesDeImportar', null) !== null; }
export async function deshacerImportacion() {
  const antes = leer('antesDeImportar', null);
  if (!antes) return;
  escribirTodo(antes);
  escribir('antesDeImportar', null);
}
