// Reparte la duración de la clase entre sus partes. Función pura.
import { normalizar } from './datos/ejercicios.js';

const PESO = { calentamiento: 1, controles: 1.5, carros: 1.5, juegos: 1.5, situaciones: 2 };
function peso(b) {
  const pestana = b.pestana ?? b.pestanas?.[0];
  if (pestana) return PESO[pestana] ?? 1.5;
  const t = normalizar(`${b.titulo} ${b.texto}`);
  if (/\bparejas\b/.test(t)) return 0.5;
  return /\b(partido|pozo|set)\b/.test(t) ? 2 : 1;
}

/** Minutos de cada parte. Se respetan los que ya tienen `minutos`; el resto se reparte, de 5 en 5 si se puede. */
export function repartir(bloques, duracion) {
  const libres = bloques.map((b, i) => i).filter((i) => !(bloques[i].minutos > 0));
  const minutos = bloques.map((b) => (b.minutos > 0 ? b.minutos : 5));
  const resto = duracion - bloques.reduce((n, b) => n + (b.minutos > 0 ? b.minutos : 0), 0);
  if (!libres.length || resto < libres.length) return minutos; // no cabe: 5 minutos por parte, y se avisa
  const unidad = resto % 5 === 0 && resto >= libres.length * 5 ? 5 : 1;
  const total = resto / unidad;
  const suma = libres.reduce((n, i) => n + peso(bloques[i]), 0);
  const partes = libres.map((i) => ({ i, ideal: (peso(bloques[i]) / suma) * total }));
  partes.forEach((p) => { p.n = Math.max(1, Math.floor(p.ideal)); });
  for (let falta = total - partes.reduce((n, p) => n + p.n, 0); falta; falta -= Math.sign(falta)) {
    const orden = [...partes].sort((a, b) => (b.ideal - b.n) - (a.ideal - a.n));
    if (falta > 0) orden[0].n += 1; else orden.filter((p) => p.n > 1).at(-1).n -= 1;
  }
  partes.forEach((p) => { minutos[p.i] = p.n * unidad; });
  return minutos;
}
