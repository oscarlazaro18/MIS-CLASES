// Fechas como texto 'aaaa-mm-dd' en hora local. Días: 1 = lunes … 7 = domingo.
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const aTexto = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const aFecha = (t) => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d); };

export const esFecha = (t) => /^\d{4}-\d\d-\d\d$/.test(t ?? '');
export const hoy = (ahora = new Date()) => aTexto(ahora);
export const sumarDias = (t, n) => { const d = aFecha(t); d.setDate(d.getDate() + n); return aTexto(d); };
export const diaSemana = (t) => aFecha(t).getDay() || 7;
export const lunesDe = (t) => sumarDias(t, 1 - diaSemana(t));

export const enMinutos = (hora) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };
export function horaFin({ hora, duracion }) {
  const t = (enMinutos(hora) + duracion) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/** Próxima fecha del grupo: hoy si aún no ha terminado su clase. Salta las fechas ya preparadas. */
export function proximaFecha(grupo, fechasOcupadas = [], ahora = new Date()) {
  let f = sumarDias(hoy(ahora), (grupo.dia - diaSemana(hoy(ahora)) + 7) % 7);
  const minutos = ahora.getHours() * 60 + ahora.getMinutes();
  if (f === hoy(ahora) && minutos >= enMinutos(grupo.hora) + grupo.duracion) f = sumarDias(f, 7);
  while (fechasOcupadas.includes(f)) f = sumarDias(f, 7);
  return f;
}

/** Clases preparadas esta semana y semanas seguidas con alguna clase guardada. */
export function resumenSemanas(grupos, sesiones, hoyTexto = hoy()) {
  const lunes = lunesDe(hoyTexto);
  const semanas = new Set(sesiones.map((s) => lunesDe(s.fecha)));
  const activos = new Set(grupos.map((g) => g.id));
  const deEsta = sesiones.filter((s) => lunesDe(s.fecha) === lunes);
  let racha = 0;
  // La semana en curso suma si ya tiene clases, pero no rompe la racha si todavía no.
  for (let s = semanas.has(lunes) ? lunes : sumarDias(lunes, -7); semanas.has(s); s = sumarDias(s, -7)) racha++;
  return { clases: deEsta.length, hechas: new Set(deEsta.map((s) => s.grupoId).filter((id) => activos.has(id))).size, total: grupos.length, racha };
}

/** Primer día del periodo que contiene la fecha. La temporada empieza el 1 de septiembre. */
export function inicioPeriodo(periodo, t = hoy()) {
  if (periodo === 'semana') return lunesDe(t);
  if (periodo === 'mes') return `${t.slice(0, 7)}-01`;
  const anio = Number(t.slice(0, 4));
  return `${t.slice(5, 7) >= '09' ? anio : anio - 1}-09-01`;
}
