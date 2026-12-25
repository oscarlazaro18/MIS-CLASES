// Buscar ejercicios por palabras, golpe, fase y dificultad. Función pura.
import { normalizar } from './datos/ejercicios.js';
import { golpesDe } from './generador.js';
import { golpesEn } from './objetivos.js';

/** Tienen que cumplirse todas las palabras. "vr" o "voleas" encuentran también los que son de volea. */
export function buscar(ejercicios, { texto = '', dificultad = 0 } = {}) {
  const palabras = normalizar(texto).split(' ').filter(Boolean).map((p) => ({ p, golpes: golpesEn(p) }));
  return ejercicios.filter((e) => {
    if (dificultad && e.dificultad !== dificultad) return false;
    if (!palabras.length) return true;
    const t = normalizar(`${e.texto} ${e.notas} ${e.fase ?? ''}`);
    const suyos = golpesDe(e);
    return palabras.every(({ p, golpes }) => t.includes(p) || golpes.some((g) => suyos.includes(g)));
  });
}
