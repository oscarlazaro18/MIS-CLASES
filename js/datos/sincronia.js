// Qué ha cambiado en este aparato y cómo se mezcla con lo que llega de la nube. No sabe nada de Firebase.
// Cada elemento es una ficha "clave/id" con una marca { t: cuándo cambió, p: pendiente de subir, b: borrado }. Gana el cambio más reciente.
import { escribir, leer } from './almacen.js';

const LISTAS = ['grupos', 'sesiones', 'objetivos'];
const VACIOS = { grupos: [], sesiones: [], objetivos: [], borradores: {}, ajustes: {}, enPista: {} };
export const CLAVES = Object.keys(VACIOS);
const UNICA = 'unica'; // ajustes y enPista son una sola ficha

const separar = (ficha) => { const i = ficha.indexOf('/'); return [ficha.slice(0, i), ficha.slice(i + 1)]; };
const vacio = (valor) => Object.keys(valor).length === 0;

function aFichas(clave, valor) {
  if (LISTAS.includes(clave)) return new Map(valor.map((e) => [e.id, e]));
  if (clave === 'borradores') return new Map(Object.entries(valor));
  return new Map(vacio(valor) ? [] : [[UNICA, valor]]);
}
function deFichas(clave, fichas) {
  if (LISTAS.includes(clave)) return [...fichas.values()];
  if (clave === 'borradores') return Object.fromEntries(fichas);
  return fichas.get(UNICA) ?? {};
}

export const leerDatos = (clave) => leer(clave, structuredClone(VACIOS[clave]));
const leerMarcas = () => leer('marcas', {});
const avisar = (evento) => globalThis.document?.dispatchEvent(new Event(evento));

/** Guarda una colección entera y marca solo lo que cambia. */
export function guardarDatos(clave, valor) {
  const antes = aFichas(clave, leerDatos(clave));
  const despues = aFichas(clave, valor);
  const marcas = leerMarcas();
  const marcar = (id, borrado) => {
    const ficha = `${clave}/${id}`;
    marcas[ficha] = { t: Math.max(Date.now(), (marcas[ficha]?.t ?? 0) + 1), p: 1, ...(borrado && { b: 1 }) };
  };
  for (const [id, e] of despues) if (JSON.stringify(e) !== JSON.stringify(antes.get(id))) marcar(id, false);
  for (const id of antes.keys()) if (!despues.has(id)) marcar(id, true);
  escribir(clave, valor);
  escribir('marcas', marcas);
  avisar('cambio-local');
}

/** Lo que ya había antes de tener marcas se sube como lo más antiguo: nunca pisa a lo que esté en la nube. */
export function marcarLoAnterior() {
  const marcas = leerMarcas();
  for (const clave of CLAVES) for (const id of aFichas(clave, leerDatos(clave)).keys()) marcas[`${clave}/${id}`] ??= { t: 1, p: 1 };
  escribir('marcas', marcas);
}

/** Fichas por subir: [{ ficha, clave, id, cambiado, borrado, valor }] */
export function pendientes() {
  const cache = {};
  return Object.entries(leerMarcas()).filter(([, m]) => m.p).map(([ficha, m]) => {
    const [clave, id] = separar(ficha);
    cache[clave] ??= aFichas(clave, leerDatos(clave));
    return { ficha, clave, id, cambiado: m.t, borrado: Boolean(m.b), valor: m.b ? null : cache[clave].get(id) ?? null };
  });
}

/** Marca como subidas, salvo las que hayan vuelto a cambiar mientras se subían. */
export function confirmarSubidas(fichas) {
  const marcas = leerMarcas();
  for (const { ficha, cambiado } of fichas) if (marcas[ficha]?.t === cambiado) delete marcas[ficha].p;
  escribir('marcas', marcas);
}

/** Aplica lo que llega de la nube si no hay aquí algo más reciente. Devuelve cuántas fichas han cambiado. */
export function recibir(remotas) {
  const marcas = leerMarcas();
  const tocadas = {};
  let n = 0;
  for (const { clave, id, cambiado, borrado, valor } of remotas) {
    if (!CLAVES.includes(clave)) continue; // de una versión más nueva de la web
    const ficha = `${clave}/${id}`;
    const mia = marcas[ficha];
    // A igualdad manda la nube, salvo que ya esté sincronizada.
    if (mia && (mia.t > cambiado || (mia.t === cambiado && !mia.p))) continue;
    tocadas[clave] ??= aFichas(clave, leerDatos(clave));
    if (borrado) tocadas[clave].delete(id); else tocadas[clave].set(id, valor);
    marcas[ficha] = { t: cambiado, ...(borrado && { b: 1 }) };
    n += 1;
  }
  if (!n) return 0;
  for (const [clave, fichas] of Object.entries(tocadas)) escribir(clave, deFichas(clave, fichas));
  escribir('marcas', marcas);
  avisar('datos-recibidos');
  return n;
}

/** Deja el aparato sin datos ni marcas (al entrar con otra cuenta). */
export function vaciar() {
  for (const clave of CLAVES) escribir(clave, VACIOS[clave]);
  escribir('marcas', {});
  escribir('antesDeImportar', null);
}
