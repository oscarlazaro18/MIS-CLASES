// "Hoy": la próxima clase en grande y lo que viene después.
import { porPreparar, proximasClases } from '../agenda.js';
import { estadoNube, estaVinculada, getAjustes, getBorradores, getGrupos, getObjetivos, getSesiones } from '../datos/repositorio.js';
import { DIAS, diaSemana, hoy, lunesDe, resumenSemanas, sumarDias } from '../fechas.js';
import { esc, fechaCorta } from '../ui.js';

const PISTA = '<svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M262-10V210M345-10V210M262 100H345"/></svg>';

/** Aviso si hay clases guardadas y la última copia de seguridad tiene más de 30 días. */
const recordatorio = ({ ultimaCopia }, sesiones) => (!estaVinculada() && sesiones.length && !(ultimaCopia >= sumarDias(hoy(), -30))
  ? '<p class="aviso">Tienes clases guardadas sin una copia de seguridad reciente. <a href="#/ajustes">Hacerla ahora</a></p>' : '');

/** Con cuenta: avisa solo si los cambios no están llegando a los demás aparatos. */
function avisoNube() {
  if (!estaVinculada()) return '';
  const { estado, error } = estadoNube();
  if (estado === 'error') return `<p class="aviso error">${esc(error)} <a href="#/ajustes">Ver</a></p>`;
  return '';
}

const cuando = (f) => (f === hoy() ? 'Hoy' : f === sumarDias(hoy(), 1) ? 'Mañana' : `${DIAS[diaSemana(f) - 1]} ${fechaCorta(f).slice(0, 5)}`);

function portada({ grupo, fecha, sesion, borrador }) {
  const [texto, ruta] = sesion ? ['Empezar clase', `pista/${sesion.id}`] : [borrador ? 'Seguir preparándola' : 'Preparar clase', `generar/${grupo.id}`];
  return `<section class="portada">${PISTA}
    <div class="titulo"><p>${cuando(fecha)} a las ${esc(grupo.hora)}</p><h1>${esc(grupo.nombre)}</h1>
      <p>${sesion ? esc(sesion.objetivo || 'Clase lista') : 'Clase por preparar'}</p></div>
    <a class="btn grande" href="#/${esc(ruta)}">${texto}</a></section>`;
}

const linea = ({ grupo, sesion, borrador }) => `<a class="linea" href="#/${esc(sesion ? `sesion/${sesion.id}` : `generar/${grupo.id}`)}">
  <span class="hora">${esc(grupo.hora)}</span><b>${esc(grupo.nombre)}</b><span>${sesion ? 'Lista' : borrador ? 'A medias' : 'Preparar'}</span></a>`;

export async function inicio() {
  const [grupos, ajustes, sesiones, borradores, objetivos] = await Promise.all([getGrupos(), getAjustes(), getSesiones(), getBorradores(), getObjetivos()]);
  if (!grupos.length) {
    return `<section class="portada">${PISTA}<div class="titulo"><h1>${ajustes.nombre ? `Hola, ${esc(ajustes.nombre)}` : 'Tus clases'}</h1><p>Crea tu primer grupo y aquí verás tu próxima clase.</p></div>
      <a class="btn grande" href="#/editar-grupo/nuevo">Crear un grupo</a></section>`;
  }
  const [primera, ...resto] = proximasClases(grupos, sesiones, borradores);
  const dias = [...new Set(resto.map((c) => c.fecha))];
  const semana = resumenSemanas(grupos, sesiones);
  const objetivo = objetivos.find((o) => o.semana === lunesDe(hoy()))?.texto;
  const sinPreparar = porPreparar(grupos, sesiones, borradores).length;
  const dato = (n, t) => `<div class="estadistica"><b>${n}</b><span>${t}</span></div>`;
  return `
    ${portada(primera)}
    ${avisoNube()}${recordatorio(ajustes, sesiones)}
    <p>Objetivo de la semana: ${objetivo ? `<strong>${esc(objetivo)}</strong>. <a href="#/objetivo">Cambiar</a>` : '<a href="#/objetivo">ponlo aquí</a>'}</p>
    ${sinPreparar > 1 ? `<div class="fila"><a class="btn secundario" href="#/semana">Preparar las ${sinPreparar} clases que faltan</a></div>` : ''}
    ${dias.map((d) => `<section class="lista"><h2>${cuando(d)}</h2><div class="lista">${resto.filter((c) => c.fecha === d).map(linea).join('')}</div></section>`).join('')}
    <section class="estadisticas" aria-label="Resumen">${dato(`${semana.hechas}/${semana.total}`, 'grupos con clase esta semana')}${dato(semana.racha, semana.racha === 1 ? 'semana seguida' : 'semanas seguidas')}</section>`;
}
