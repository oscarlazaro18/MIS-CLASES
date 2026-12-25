// Qué clases tocan cada día y en qué estado están. Funciones puras.
import { diaSemana, enMinutos, hoy, sumarDias } from './fechas.js';

/** Clases de una fecha, por hora: [{ grupo, fecha, sesion, borrador }]. Incluye las guardadas en un día distinto al habitual. */
export function clasesDe(fecha, grupos, sesiones, borradores = {}) {
  return grupos.map((grupo) => ({
    grupo, fecha,
    sesion: sesiones.find((s) => s.grupoId === grupo.id && s.fecha === fecha) ?? null,
    borrador: borradores[grupo.id]?.fecha === fecha,
  })).filter((c) => c.sesion || c.grupo.dia === diaSemana(fecha)).sort((a, b) => a.grupo.hora.localeCompare(b.grupo.hora));
}

/** Clases que quedan desde ahora y durante una semana entera. Las de hoy ya terminadas no cuentan. */
export function proximasClases(grupos, sesiones, borradores, ahora = new Date()) {
  const dia = hoy(ahora);
  const minutos = ahora.getHours() * 60 + ahora.getMinutes();
  return Array.from({ length: 8 }, (_, i) => clasesDe(sumarDias(dia, i), grupos, sesiones, borradores)).flat()
    .filter((c) => c.fecha !== dia || minutos < enMinutos(c.grupo.hora) + c.grupo.duracion);
}

/** La próxima clase de cada grupo que aún no está guardada, para prepararlas todas juntas. */
export function porPreparar(grupos, sesiones, borradores, ahora = new Date()) {
  const vistos = new Set();
  return proximasClases(grupos, sesiones, borradores, ahora).filter((c) => {
    if (vistos.has(c.grupo.id)) return false;
    vistos.add(c.grupo.id);
    return !c.sesion;
  });
}
