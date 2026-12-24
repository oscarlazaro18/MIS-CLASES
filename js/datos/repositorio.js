// ÚNICA puerta de acceso a los datos. Las vistas no usan fetch ni localStorage directamente.
// Todo es asíncrono para poder cambiarlo por la nube (Fase 3) sin tocar el resto de la app.
import { leer, escribir } from './almacen.js';
import { leerPestana } from './ejercicios.js';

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
  const lista = leer(coleccion, []);
  const nuevo = { ...elemento, id: elemento.id ?? crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  const i = lista.findIndex((e) => e.id === nuevo.id);
  if (i < 0) lista.push(nuevo); else lista[i] = nuevo;
  escribir(coleccion, lista);
  return nuevo;
}

// Un grupo no se borra: se guarda con archivado: true.
export async function getGrupos({ archivados = false } = {}) {
  return leer('grupos', []).filter((g) => archivados || !g.archivado);
}
export async function getGrupo(id) { return leer('grupos', []).find((g) => g.id === id) ?? null; }
export async function guardarGrupo(grupo) { return guardarEn('grupos', grupo); }

// Sesión: { id, grupoId, fecha, objetivo, bloques: [{ titulo, texto, ejercicioId, ejercicioIdTexto }] }
// El texto es una copia: las clases guardadas no cambian aunque cambie la base.
export async function getSesiones(grupoId) {
  return leer('sesiones', [])
    .filter((s) => !grupoId || s.grupoId === grupoId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}
export async function guardarSesion(sesion) { return guardarEn('sesiones', sesion); }
export async function borrarSesion(id) {
  escribir('sesiones', leer('sesiones', []).filter((s) => s.id !== id));
}

// Borrador de clase: uno por grupo, separado del historial. { fecha, objetivo, vuelta, bloques }
export async function getBorrador(grupoId) { return leer('borradores', {})[grupoId] ?? null; }
export async function guardarBorrador(grupoId, borrador) {
  escribir('borradores', { ...leer('borradores', {}), [grupoId]: borrador });
}
export async function borrarBorrador(grupoId) {
  const { [grupoId]: _, ...resto } = leer('borradores', {});
  escribir('borradores', resto);
}

// Objetivo semanal: { id, semana, texto }. Uno por semana: el id es la fecha del lunes. Texto vacío = quitarlo.
export async function getObjetivos() {
  return leer('objetivos', []).sort((a, b) => b.semana.localeCompare(a.semana));
}
export async function guardarObjetivo(semana, texto) {
  if (texto) return guardarEn('objetivos', { id: semana, semana, texto });
  return escribir('objetivos', leer('objetivos', []).filter((o) => o.semana !== semana));
}

export async function getAjustes() { return leer('ajustes', {}); }
export async function guardarAjustes(cambios) {
  const ajustes = { ...leer('ajustes', {}), ...cambios };
  escribir('ajustes', ajustes);
  return ajustes;
}
