import { getAjustes, getBase, getGrupos, getSesiones } from '../datos/repositorio.js';
import { DIAS, hoy, proximaFecha, resumenSemanas, sumarDias } from '../fechas.js';
import { esc, fechaCorta, filaSesion, icono, titulo } from '../ui.js';

const ACCESOS = [
  ['grupos', 'Grupos', 'Tus grupos por día y hora', 'ambar', '#/grupos'],
  ['generar', 'Generar clase', 'Prepara la próxima sesión', 'turquesa', '#/grupos'],
  ['objetivo', 'Objetivo semanal', 'Lo que marca la escuela', 'rojo', '#/objetivo'],
  ['historial', 'Historial', 'Clases ya dadas', 'morado', '#/historial'],
  ['base', 'Base de datos', 'Ejercicios por tipo', 'verde', '#/base'],
  ['resumen', 'Resumen', 'Semana, mes y temporada', 'rosa', '#/historial'],
  ['copia', 'Copia de seguridad', 'Exportar e importar', 'pizarra', '#/ajustes'],
  ['ajustes', 'Ajustes', 'Tema y nombre', 'carmesi', '#/ajustes'],
  ['alumnos', 'Asistencia', 'Quién viene y su nivel', 'ambar', null, 'Fase 2'],
  ['nube', 'Nube y cuenta', 'En todos tus dispositivos', 'morado', null, 'Fase 3'],
];

function acceso([ico, nombre, texto, color, ruta, fase]) {
  const dentro = `${icono(ico)}<b>${nombre}</b><span>${texto}</span>`;
  return ruta
    ? `<a class="acceso" style="--acento:var(--${color})" href="${ruta}">${dentro}<span class="entrar">Entrar →</span></a>`
    : `<div class="acceso" style="--acento:var(--${color})">${dentro}<span class="mute">Más adelante (${fase})</span></div>`;
}

const estadistica = (valor, texto) => `<div class="estadistica"><b>${esc(valor)}</b><span>${texto}</span></div>`;

/** Aviso si hay clases guardadas y la última copia de seguridad tiene más de 30 días. */
const recordatorio = ({ ultimaCopia }, sesiones) => (sesiones.length && !(ultimaCopia >= sumarDias(hoy(), -30))
  ? '<p class="aviso">Tienes clases guardadas sin una copia de seguridad reciente. <a href="#/ajustes">Hacerla ahora</a></p>' : '');

/** El grupo cuya clase sin preparar llega antes. */
export function siguienteClase(grupos, sesiones) {
  return grupos
    .map((g) => ({ grupo: g, fecha: proximaFecha(g, sesiones.filter((s) => s.grupoId === g.id).map((s) => s.fecha)) }))
    .sort((a, b) => (a.fecha + a.grupo.hora).localeCompare(b.fecha + b.grupo.hora))[0];
}

export async function inicio() {
  const [grupos, ajustes, base, sesiones] = await Promise.all([getGrupos(), getAjustes(), getBase(), getSesiones()]);
  const deHoy = sesiones.filter((s) => s.fecha === hoy() && grupos.some((g) => g.id === s.grupoId));
  const proxima = siguienteClase(grupos, sesiones);
  const total = base.pestanas.reduce((n, p) => n + p.ejercicios.length, 0);
  return `
    ${titulo(ajustes.nombre ? `¡Hola, ${ajustes.nombre}!` : '¡Hola!', 'Prepara tus clases de la semana.')}
    ${recordatorio(ajustes, sesiones)}
    ${deHoy.length ? `<section class="lista"><h2>Clases de hoy</h2>${deHoy.map((s) => filaSesion(s, grupos.find((g) => g.id === s.grupoId).nombre)).join('')}</section>` : ''}
    <section class="hero">
      <div class="titulo">${proxima
    ? `<h2>${esc(proxima.grupo.nombre)}</h2><p>Próxima clase por preparar: ${DIAS[proxima.grupo.dia - 1].toLowerCase()} ${fechaCorta(proxima.fecha)}, ${esc(proxima.grupo.hora)}</p></div>
      <a class="btn grande" href="#/generar/${esc(proxima.grupo.id)}">Continuar</a>`
    : `<h2>Tu próxima clase</h2><p>Aparecerá aquí cuando crees tus grupos.</p></div>
      <a class="btn grande" href="#/editar-grupo/nuevo">Crear un grupo</a>`}
    </section>
    <section class="estadisticas" aria-label="Datos">
      ${estadistica(grupos.length, 'grupos activos')}
      ${estadistica(resumenSemanas(grupos, sesiones).clases, 'clases esta semana')}
      ${estadistica(total, 'ejercicios en la base')}
      ${estadistica(fechaCorta(base.actualizado).replace(/\/\d\d(\d\d)$/, '/$1'), 'base actualizada')}
    </section>
    <section class="accesos" aria-label="Secciones">${ACCESOS.map((a) => acceso(a[0] === 'generar' && proxima ? a.with(4, `#/generar/${esc(proxima.grupo.id)}`) : a)).join('')}</section>`;
}
