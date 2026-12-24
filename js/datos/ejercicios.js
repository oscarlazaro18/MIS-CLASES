// Convierte el CSV de una pestaña en ejercicios. Funciones puras: no leen archivos ni tocan la pantalla.
import { leerCSV } from './csv.js';

export const FASES = ['Ataque', 'Contraataque', 'Defensa', 'General'];

/** Minúsculas, sin tildes y con los espacios unificados: para comparar textos. */
export const normalizar = (t) =>
  String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Hash corto y estable (cyrb53). */
function hash(texto) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** Etiquetas que importan al generar clases, sacadas de Notas (y del texto en el caso de la chiquita). */
export function leerEtiquetas(texto, notas) {
  const n = normalizar(notas);
  return {
    // "Variante niños…" o "Niños: +1 punto" describen una variante; el ejercicio en sí no es de niños.
    ninos: /(?<!variante (?:de |para )?)\bninos\b(?!:)/.test(n),
    adaptado: /\badaptado\b/.test(n),
    muyIniciacion: /\bmuy iniciacion\b/.test(n),
    muyAvanzado: /\bmuy avanzado\b/.test(n),
    transiciones: /\btransicion(es)?\b/.test(n),
    chiquita: /\bchiquita\b/.test(`${normalizar(texto)} ${n}`),
    preparacionFisica: /\bpreparacion fisica\b/.test(n),
    dudoso: n.endsWith('?'),
  };
}

/** Dificultad como número: 1 (●○○), 2 (●●○), 3 (●●●) o null si no se entiende. */
function leerDificultad(celda) {
  const llenos = (celda.match(/●/g) ?? []).length;
  return llenos >= 1 && llenos <= 3 ? llenos : null;
}

const COLUMNAS = ['ejercicio', 'fase', 'dificultad', 'notas', 'id', 'golpe'];

/**
 * @param {string} csv contenido del archivo
 * @param {{id: string, nombre: string, prefijo?: string}} pestana
 * @returns {{ejercicios: object[], avisos: string[]}}
 */
export function leerPestana(csv, pestana) {
  const filas = leerCSV(csv);
  if (!filas.some((f) => f.some((c) => c.trim()))) return { ejercicios: [], avisos: [] };

  const inicio = filas.findIndex((f) => f.some((c) => normalizar(c) === 'ejercicio'));
  if (inicio < 0) return { ejercicios: [], avisos: ['No encuentro la columna "Ejercicio".'] };

  const cabecera = filas[inicio].map(normalizar);
  const pos = Object.fromEntries(COLUMNAS.map((c) => [c, cabecera.indexOf(c)]));
  const prefijo = pestana.prefijo ?? pestana.id.slice(0, 3).toUpperCase();
  const ejercicios = [];
  const avisos = [];
  const idsUsados = new Set();
  const repeticiones = new Map();

  filas.slice(inicio + 1).forEach((fila, i) => {
    const celda = (col) => (pos[col] < 0 ? '' : (fila[pos[col]] ?? '').trim());
    const texto = celda('ejercicio');
    if (!texto) return;
    const donde = `Fila ${inicio + i + 2}`;

    const veces = (repeticiones.get(normalizar(texto)) ?? 0) + 1;
    repeticiones.set(normalizar(texto), veces);
    if (veces > 1) avisos.push(`${donde}: ejercicio repetido ("${texto}").`);
    const idTexto = `${prefijo}-h${hash(`${pestana.id}|${normalizar(texto)}`)}${veces > 1 ? `-${veces}` : ''}`;

    let id = celda('id') || idTexto;
    if (idsUsados.has(id)) {
      avisos.push(`${donde}: el ID "${id}" está repetido; uso uno automático.`);
      id = idTexto;
    }
    idsUsados.add(id);

    const fase = FASES.find((f) => normalizar(f) === normalizar(celda('fase'))) ?? null;
    if (!fase) avisos.push(`${donde}: fase no reconocida ("${celda('fase')}").`);
    const dificultad = leerDificultad(celda('dificultad'));
    if (!dificultad) avisos.push(`${donde}: dificultad no reconocida ("${celda('dificultad')}").`);

    const notas = celda('notas');
    ejercicios.push({
      id, // el de la hoja si existe; si no, el automático
      idTexto, // siempre el automático: enlaza el historial antiguo cuando se añada la columna ID
      pestana: pestana.id,
      texto,
      fase,
      dificultad,
      notas,
      golpes: celda('golpe').split(/[,;/]/).map((g) => g.trim()).filter(Boolean),
      etiquetas: leerEtiquetas(texto, notas),
    });
  });
  return { ejercicios, avisos };
}
