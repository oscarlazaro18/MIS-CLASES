// Traduce un texto ("derecha y revés de fondo") a golpes y fases que se pueden buscar en los ejercicios.
import { normalizar } from './datos/ejercicios.js';

// patrón de cada golpe y fase en la que suele aparecer
const GOLPES = {
  volea: [/\bvoleas?\b|\bvolear\b|\bvd\b|\bvr\b/, 'Ataque'],
  bandeja: [/\bbandejas?\b/, 'Ataque'],
  víbora: [/\bviboras?\b/, 'Ataque'],
  remate: [/\bremat\w*|\bsmash\b/, 'Ataque'],
  derecha: [/\bderechas?\b|\bdchas?\b|\bdrive\b/, 'Defensa'],
  revés: [/\breves(es)?\b/, 'Defensa'],
  globo: [/\bglobos?\b/, 'Defensa'],
  pared: [/\bpared(es)?\b|\brebotes?\b/, 'Defensa'],
  bajada: [/\bbajadas?\b/, 'Contraataque'],
  bloqueo: [/\bbloque\w*/, 'Contraataque'],
  chiquita: [/\bchiquitas?\b/, 'Contraataque'],
  dejada: [/\bdejadas?\b/, null],
  saque: [/\bsaques?\b|\bsacar\b|\bsacan?\b/, null],
  resto: [/\bresto\b(?! de)|\brestador(es)?\b/, null],
};
const FASES = {
  Contraataque: /\bcontra ?ataques?\b|\bcontraatacar\b|\btransicion(es)?\b/,
  Ataque: /(?<!contra )\bataques?\b|\batacar\b|\bred\b/,
  Defensa: /\bdefensas?\b|\bdefender\b|\bfondo\b/,
};
const VACIAS = new Set(['para', 'desde', 'sobre', 'como', 'todo', 'toda', 'todos', 'golpe', 'golpes', 'trabajar', 'trabajo', 'semana', 'clase', 'juego']);

/** Objetivos habituales, para elegirlos de un toque. */
export const RAPIDOS = ['Derecha y revés de fondo', 'Salida de pared', 'Globo', 'Volea', 'Bandeja', 'Remate', 'Saque y resto', 'Bajada de pared', 'Ataque', 'Defensa', 'Contraataque'];

/** Golpes que nombra un texto. Quita antes expresiones que engañan ("cuadro de saque", "sin pared"…). */
export function golpesEn(texto) {
  const t = normalizar(texto)
    .replace(/\b(cuadros?|lineas?) de saque\b|\bsin (saque|pared)\b|\ba la derecha\b|\bal reves\b|\b(lado|parte) (de la )?derecha\b/g, ' ')
    .replace(/\b(voleas?|bandejas?|bajadas?) (de |por )?(derecha|dcha|reves|pared)( y (de )?(derecha|reves))?/g, '$1');
  return Object.keys(GOLPES).filter((g) => GOLPES[g][0].test(t));
}

/** { golpes, fases, fasesProbables, palabras }. `palabras` solo se usa si no se reconoce ningún golpe ni fase. */
export function interpretar(texto) {
  const t = normalizar(texto);
  const golpes = golpesEn(texto);
  const fases = Object.keys(FASES).filter((f) => FASES[f].test(t));
  const fasesProbables = [...new Set(golpes.map((g) => GOLPES[g][1]).filter(Boolean))];
  const palabras = golpes.length || fases.length ? [] : t.split(/[^a-z0-9]+/).filter((p) => p.length >= 3 && !VACIAS.has(p) && !/^(los|las|del|con|una|por|que)$/.test(p));
  return { golpes, fases, fasesProbables, palabras };
}

const enLista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]);

/** Frase corta para enseñar qué ejercicios se van a buscar. */
export function explicar(texto) {
  if (!texto) return 'Sin objetivo: los ejercicios se eligen solo por el nivel.';
  const { golpes, fases, fasesProbables, palabras } = interpretar(texto);
  if (palabras.length) return `Se buscarán ejercicios donde ponga: ${palabras.join(', ')}.`;
  const cosas = [...golpes, ...new Set([...fases, ...fasesProbables].map((f) => f.toLowerCase()))];
  return cosas.length ? `Se buscarán ejercicios de ${enLista(cosas)}.` : 'No entiendo este objetivo: los ejercicios se elegirán solo por el nivel.';
}
