// Alumnos SIN nombre: cada plaza es { n, nivel, nino }. `n` es su número fijo ("Alumno 3").
// En borradores y sesiones se guarda la lista completa con `vino` en cada plaza (asistencia).

export const plazasDe = (grupo) => grupo.plazas ?? [];
export const presentes = (asistencia) => asistencia.filter((a) => a.vino);
export const nombrePlaza = (p) => `Alumno ${p.n}`;

export function nuevaPlaza(plazas, nivel = 1, nino = false) {
  const ultima = plazas.at(-1);
  return { n: Math.max(0, ...plazas.map((p) => p.n)) + 1, nivel: ultima?.nivel ?? nivel, nino: ultima?.nino ?? nino };
}

/** Deja la lista con `cuantos` alumnos: añade al final o quita los últimos. */
export function cambiarCuantos(plazas, cuantos, nivel = 1, nino = false) {
  const lista = plazas.slice(0, cuantos);
  while (lista.length < cuantos) lista.push(nuevaPlaza(lista, nivel, nino));
  return lista;
}

/** Asistencia inicial de una clase: vienen todos. */
export const todosVienen = (grupo) => plazasDe(grupo).map((p) => ({ ...p, vino: true }));

/** Nivel más común. En caso de empate, el más bajo. Sin alumnos, null. */
export function nivelComun(plazas) {
  const cuenta = [1, 2, 3].map((n) => plazas.filter((p) => p.nivel === n).length);
  const max = Math.max(...cuenta);
  return max ? cuenta.indexOf(max) + 1 : null;
}

/** Nivel con el que se prepara la clase: el más común entre los que vienen o, sin alumnos, el del grupo. */
export const nivelClase = (grupo, asistencia = []) => nivelComun(presentes(asistencia)) ?? grupo.nivel;

export const porDebajo = (asistencia, nivel) => presentes(asistencia).filter((a) => a.nivel < nivel);

/** Cuántas clases (con asistencia apuntada) ha venido cada plaza: Map n → { vino, total } */
export function resumenAsistencia(sesiones) {
  const r = new Map();
  for (const s of sesiones) for (const a of s.asistencia ?? []) {
    const x = r.get(a.n) ?? { vino: 0, total: 0 };
    r.set(a.n, { vino: x.vino + (a.vino ? 1 : 0), total: x.total + 1 });
  }
  return r;
}
