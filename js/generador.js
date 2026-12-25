// Generador de clases: reglas + azar con semilla. Funciones puras, sin red ni pantalla.
// Misma semilla y mismos datos = misma clase.
//
// 1) Filtros (apto): un ejercicio que no los pasa no sale nunca.
// 2) Puntos (puntuar): de los que quedan, gana el de más puntos (con un poco de azar, máx. AZAR).
import { normalizar } from './datos/ejercicios.js';
import { golpesEn, interpretar } from './objetivos.js';

const AZAR = 12;
const SESIONES_SIN_REPETIR = 2;
export const SINGULAR = { calentamiento: 'Calentamiento', controles: 'Control', carros: 'Carro', situaciones: 'Situación', juegos: 'Juego' };

/** Azar repetible entre 0 y 1 a partir de un texto. */
function azar(semilla) {
  let h = 2166136261;
  for (const c of semilla) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const golpesDe = (e) => [...new Set([...e.golpes.flatMap((g) => (golpesEn(g).length ? golpesEn(g) : [normalizar(g)])), ...golpesEn(e.texto)])];

/** ¿Es el mismo ejercicio que el de un bloque guardado? Por ID, por ID automático o por texto. */
const esEl = (e, b) => Boolean(b.ejercicioId) && (b.ejercicioId === e.id || b.ejercicioIdTexto === e.idTexto || normalizar(b.texto) === normalizar(e.texto));

/** Material que se nombra en el ejercicio (no el de las variantes). "Valla" no cuenta: en la base es la valla de la pista. */
export function materialDe(e) {
  const t = normalizar(`${e.texto} ${e.notas.split(/variante/i)[0]}`);
  return Object.entries({ conos: /\bconos?\b/, escalera: /\bescaleras?\b/, tubos: /\btubos?\b/, aros: /\baros?\b/, 'marcas o rayas': /\bmarcas\b|\brayas\b/, 'pala del agujero': /\bagujer/, 'palas huecas': /\bpalas? huecas?\b/ })
    .filter(([, r]) => r.test(t)).map(([m]) => m);
}

/** ¿Se puede poner a este grupo? (nivel y etiquetas, sin mirar el objetivo) */
export function apto(e, grupo, incluirDudosos = false) {
  const { etiquetas: et } = e;
  const n = normalizar(e.notas);
  if (et.dudoso && !incluirDudosos) return false;
  if (e.dificultad && e.dificultad > grupo.nivel) return false;
  if ((et.muyAvanzado || et.chiquita) && grupo.nivel < 3) return false;
  if (grupo.tipo === 'adaptado' || grupo.tipo === 'ninos') return true;
  if (et.muyIniciacion && grupo.nivel > 1) return false;
  // Adultos: lo de niños solo si las notas dicen que también vale para ellos.
  if (et.ninos && !/\badultos\b/.test(n) && !(grupo.nivel === 1 && /\biniciacion\b/.test(n))) return false;
  if (et.adaptado && !et.ninos && !et.muyIniciacion) return false;
  return true;
}

/** Cómo encaja con lo buscado: { puntos, motivo } o null si no encaja. */
function encaje(e, buscado, grupo) {
  const { golpes, fases, fasesProbables, palabras } = buscado;
  if (!golpes.length && !fases.length && !palabras.length) return { puntos: 0, motivo: 'por nivel' };
  if (palabras.length) {
    const t = normalizar(`${e.texto} ${e.notas}`);
    const vistas = palabras.filter((p) => (p.length > 6 ? new RegExp(`\\b${p.slice(0, 6)}`) : new RegExp(`\\b${p}\\b`)).test(t));
    if (vistas.length) return { puntos: 40 + (normalizar(e.texto).startsWith(vistas[0]) ? 20 : 0), motivo: vistas.join(', ') };
  }
  const comunes = golpesDe(e).filter((g) => golpes.includes(g));
  const fase = fases.includes(e.fase) || (e.etiquetas.transiciones && fases.includes('Contraataque'));
  const probable = !fase && fasesProbables.includes(e.fase);
  if (comunes.length || fase || probable) {
    return {
      puntos: (comunes.length ? 40 + 10 * comunes.length : 0) + (fase ? 25 : 0) + (probable ? 12 : 0)
        // Mismo golpe pero en otra fase que la pedida ("revés de fondo" en un ejercicio de red).
        - (fases.length && !fase && e.fase !== 'General' ? 25 : 0),
      motivo: [...comunes, fase || probable ? `fase ${e.fase}` : ''].filter(Boolean).join(', '),
    };
  }
  // Los formatos generales de juego valen con cualquier objetivo, pero siempre por detrás de lo que encaja.
  const neutro = e.fase === 'General' && (['situaciones', 'calentamiento', 'juegos'].includes(e.pestana) || ((grupo.tipo === 'ninos' || grupo.tipo === 'adaptado') && (e.etiquetas.ninos || e.etiquetas.adaptado)));
  if (neutro || ['calentamiento', 'juegos'].includes(e.pestana)) return { puntos: 0, motivo: 'general, vale con cualquier objetivo' };
  return null;
}

/** Cuántas de las últimas sesiones seguidas trabajaron este mismo objetivo. */
export function vecesSeguidas(objetivo, sesiones) {
  const a = interpretar(objetivo);
  const comparten = (s) => {
    const b = interpretar(s.objetivo);
    const [x, y] = a.golpes.length && b.golpes.length ? [a.golpes, b.golpes] : a.palabras.length ? [a.palabras, b.palabras] : [[...a.fases, ...a.fasesProbables], [...b.fases, ...b.fasesProbables]];
    return x.some((g) => y.includes(g));
  };
  const i = sesiones.findIndex((s) => !comparten(s));
  return i < 0 ? sesiones.length : i;
}

function puntuar(e, ctx, hilo) {
  const { grupo, seguidas } = ctx;
  const { etiquetas: et } = e;
  let p = 0;
  // Nivel y progresión: la primera vez vale también un paso por debajo; si se repite el objetivo, se busca el nivel del grupo.
  const pasos = grupo.nivel - (e.dificultad ?? grupo.nivel);
  p += pasos === 0 ? (seguidas ? 26 : 16) : pasos === 1 ? (seguidas ? 2 : 12) : -20;
  if (et.muyAvanzado) p -= 15;
  if (grupo.tipo === 'adaptado') p += et.adaptado ? 40 : et.muyIniciacion ? 30 : et.ninos ? 20 : 0;
  if (grupo.tipo === 'ninos') p += et.ninos ? 25 : 0;
  // Carros: mejor de un golpe concreto que secuencias largas.
  const golpes = golpesDe(e);
  if (e.pestana === 'carros') p -= 7 * Math.max(0, golpes.length - 1);
  // Hilo de la clase: mismo golpe que los bloques ya elegidos.
  if (golpes.some((g) => hilo.includes(g))) p += 12;
  return p;
}

/** Candidatos válidos para un bloque, de mejor a peor. */
function candidatos(bloque, i, bloques, ctx) {
  const { grupo, sesiones, ejercicios, incluirDudosos, objetivo, semilla } = ctx;
  const buscado = interpretar(bloque.sinObjetivo ? '' : bloque.clave || objetivo);
  const recientes = sesiones.slice(0, SESIONES_SIN_REPETIR).flatMap((s) => s.bloques);
  const otros = bloques.filter((_, j) => j !== i);
  const fijos = otros.filter((b) => !b.pestanas.length).map((b) => normalizar(b.texto)).filter(Boolean);
  const hilo = otros.flatMap((b) => b.golpes ?? []);
  const buscaFormato = /\b(set|partido)\b/.test(normalizar(bloque.clave));
  return ejercicios
    .filter((e) => bloque.pestanas.includes(e.pestana) && apto(e, grupo, incluirDudosos))
    .filter((e) => !recientes.some((b) => esEl(e, b)) && !otros.some((b) => esEl(e, b)))
    .filter((e) => !fijos.includes(normalizar(e.texto.split(/[/(:,]/)[0])))
    .filter((e) => buscaFormato || e.pestana !== 'situaciones' || !/^(set|partido)\b/.test(normalizar(e.texto)))
    .map((e) => ({ e, encaja: encaje(e, buscado, grupo) }))
    // Con palabra fija en el bloque ("set") no valen los generales de relleno.
    .filter((c) => c.encaja && (c.encaja.puntos > 0 || !bloque.clave || bloque.sinObjetivo))
    .map((c) => ({ ...c, puntos: c.encaja.puntos + puntuar(c.e, ctx, hilo) + AZAR * azar(`${semilla}|${i}|${c.e.idTexto}`) }))
    .sort((a, b) => b.puntos - a.puntos);
}

const VACIO = { texto: '', ejercicioId: null, ejercicioIdTexto: null, pestana: null, fase: null, dificultad: null, golpes: [], notas: '', material: [], motivo: '' };

function poner(bloque, { e, encaja }) {
  return {
    ...bloque,
    titulo: bloque.pestanas.length > 1 ? SINGULAR[e.pestana] ?? bloque.titulo : bloque.titulo,
    texto: e.texto, ejercicioId: e.id, ejercicioIdTexto: e.idTexto, pestana: e.pestana, fase: e.fase, dificultad: e.dificultad,
    golpes: golpesDe(e), notas: e.notas, material: materialDe(e), motivo: encaja.motivo, aviso: '',
    mostrados: [...new Set([...(bloque.mostrados ?? []), e.idTexto])],
  };
}

function rellenar(bloques, i, ctx) {
  const bloque = bloques[i];
  const lista = candidatos(bloque, i, bloques, ctx);
  if (lista.length) return poner(bloque, lista[0]);
  const que = bloque.sinObjetivo ? '' : bloque.clave || ctx.objetivo;
  return { ...bloque, ...VACIO, aviso: `No hay ningún ejercicio${que ? ` de "${que}"` : ''} para este nivel sin repetir los de las últimas clases. Puedes elegir uno de la lista o escribirlo tú.` };
}

/**
 * ctx: { grupo, objetivo, sesiones, ejercicios, incluirDudosos, semilla }
 * sesiones: las del grupo anteriores a la fecha de la clase, de la más reciente a la más antigua.
 */
export function generarBloques(contexto) {
  const ctx = { ...contexto, seguidas: vecesSeguidas(contexto.objetivo, contexto.sesiones) };
  const bloques = ctx.grupo.estructura.map((b) => ({ ...VACIO, ...structuredClone(b), texto: b.pestanas.length ? '' : b.texto, aviso: '', mostrados: [] }));
  bloques.forEach((b, i) => { if (b.pestanas.length) bloques[i] = rellenar(bloques, i, ctx); });
  return bloques;
}

/** Devuelve el bloque i con otro ejercicio válido, evitando los ya mostrados mientras queden. */
export function cambiarBloque(bloques, i, contexto) {
  const ctx = { ...contexto, seguidas: vecesSeguidas(contexto.objetivo, contexto.sesiones) };
  const bloque = bloques[i];
  if (!bloque.ejercicioIdTexto) return rellenar(bloques, i, ctx);
  const lista = candidatos(bloque, i, bloques, ctx).filter((c) => c.e.idTexto !== bloque.ejercicioIdTexto);
  if (!lista.length) return { ...bloque, aviso: 'No hay otro ejercicio que encaje aquí. Prueba con «Elegir de la lista».' };
  const nuevos = lista.filter((c) => !bloque.mostrados.includes(c.e.idTexto));
  if (nuevos.length) return poner(bloque, nuevos[0]);
  return { ...poner({ ...bloque, mostrados: [bloque.ejercicioIdTexto] }, lista[0]), aviso: 'Ya has visto todos los que encajan; vuelvo a empezar.' };
}

/** Todos los ejercicios que se pueden elegir a mano para el bloque i: primero los recomendados y luego el resto, con el motivo. */
export function paraElegir(bloques, i, contexto) {
  const ctx = { ...contexto, seguidas: vecesSeguidas(contexto.objetivo, contexto.sesiones) };
  const bloque = bloques[i];
  const buenos = candidatos(bloque, i, bloques, ctx).map(({ e, encaja }) => ({ e, encaja, recomendado: true, motivo: encaja.motivo }));
  const vistos = new Set(buenos.map((c) => c.e));
  const recientes = ctx.sesiones.slice(0, SESIONES_SIN_REPETIR).flatMap((s) => s.bloques);
  const motivo = (e) => {
    if (bloques.some((b, j) => j !== i && esEl(e, b))) return 'Ya está en esta clase';
    if (recientes.some((b) => esEl(e, b))) return 'Lo hicisteis hace poco';
    if (e.dificultad > ctx.grupo.nivel) return 'Más difícil que el nivel de la clase';
    if (e.etiquetas.dudoso && !ctx.incluirDudosos) return 'Marcado con «?» en tus notas';
    return apto(e, ctx.grupo, true) ? 'De otro tema' : 'Puede no ir bien a este grupo';
  };
  const resto = ctx.ejercicios.filter((e) => bloque.pestanas.includes(e.pestana) && !vistos.has(e))
    .map((e) => ({ e, encaja: { motivo: 'elegido por ti' }, recomendado: false, motivo: motivo(e) }));
  return [...buenos, ...resto];
}
export const ponerElegido = (bloque, { e }) => poner(bloque, { e, encaja: { motivo: 'elegido por ti' } });

/** Bloque de borrador a partir de uno guardado. Si el ejercicio sigue en la base, recupera sus notas. */
export function bloqueDe(guardado, ejercicios) {
  const e = ejercicios.find((x) => esEl(x, guardado));
  const { minutos: _, ...b } = guardado; // los tiempos se vuelven a repartir
  return { ...VACIO, ...structuredClone(b), pestanas: b.pestana ? [b.pestana] : [], clave: '', aviso: '', notas: e?.notas ?? '', motivo: b.ejercicioId ? 'de la clase que repites' : '', mostrados: b.ejercicioIdTexto ? [b.ejercicioIdTexto] : [] };
}
