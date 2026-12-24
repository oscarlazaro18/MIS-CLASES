// Tipos de grupo y estructuras de clase por defecto.
// Bloque fijo:       { titulo, pestanas: [], texto }
// Bloque de la base: { titulo, pestanas: ['carros', …], clave } — clave (opcional) sustituye al objetivo en ese bloque.

export const TIPOS = [
  { id: 'adultos', nombre: 'Adultos' },
  { id: 'iniciacion', nombre: 'Adultos de iniciación' },
  { id: 'ninos', nombre: 'Niños' },
  { id: 'adaptado', nombre: 'Adaptado' },
  { id: 'equipos', nombre: 'Equipos' },
];
export const nombreTipo = (id) => TIPOS.find((t) => t.id === id)?.nombre ?? id;

const fijo = (texto, titulo = '') => ({ titulo, pestanas: [], texto, clave: '' });
const base = (titulo, pestanas, clave = '') => ({ titulo, pestanas, texto: '', clave });

export const PLANTILLAS = [
  { id: 'adultos', nombre: 'Adultos', bloques: [
    fijo('Peloteo FF / FR'), base('Control', ['controles']), base('Carro', ['carros']), base('Situación', ['situaciones']), fijo('Partido')] },
  { id: 'adultos2', nombre: 'Adultos (2ª plantilla)', bloques: [
    fijo('Peloteo calentamiento en paralelo'), base('Carro', ['controles', 'carros']), base('Sit a 11 o a 15', ['situaciones']), fijo('Partido con saque')] },
  { id: 'iniciacion', nombre: 'Adultos de iniciación', bloques: [
    fijo('Peloteo'), base('Control o carro', ['controles', 'carros']), base('Situación', ['situaciones']), fijo('Partido')] },
  { id: 'ninos', nombre: 'Niños', bloques: [
    fijo('Calentamiento con movilidad articular'), fijo('Mini pádel'), fijo('Peloteo de fondo en paralelo y cruzado'),
    base('Carro o juego', ['carros', 'juegos']), fijo('Portero'), fijo('Partido')] },
  { id: 'adaptado', nombre: 'Adaptado', bloques: [
    fijo('Calentamiento con movilidad articular'), fijo('Coordinación con pelota (toques)'), fijo('Peloteo contra la pared'),
    base('Carro', ['carros'], 'volea'), fijo('Portero'), fijo('Partido')] },
  { id: 'equipos', nombre: 'Equipos', bloques: [
    fijo('____', 'Parejas y pistas'), base('Calentamiento', ['calentamiento']), base('Sit a 15', ['situaciones']),
    base('Set con condición', ['situaciones'], 'set'), fijo('Partido y pozo')] },
];

/** Copia nueva de los bloques de una plantilla. */
export const bloquesDe = (id) => structuredClone(PLANTILLAS.find((p) => p.id === id)?.bloques ?? []);

/** Opciones de origen de un bloque: fijo, cada pestaña y las combinaciones habituales. El valor une ids con '+'. */
export function origenes(pestanas) {
  const nombre = Object.fromEntries(pestanas.map((p) => [p.id, p.nombre]));
  const combos = [['controles', 'carros'], ['carros', 'juegos']].filter((c) => c.every((id) => nombre[id]));
  return [
    { id: '', nombre: 'Texto fijo' },
    ...pestanas.map((p) => ({ id: p.id, nombre: p.nombre })),
    ...combos.map((c) => ({ id: c.join('+'), nombre: c.map((id) => nombre[id]).join(' o ') })),
  ];
}
export const origenDe = (bloque) => bloque.pestanas.join('+');
