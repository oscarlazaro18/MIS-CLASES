import { getBase, getBorrador, getGrupo, getSesiones, guardarGrupo } from '../datos/repositorio.js';
import { DIAS, horaFin } from '../fechas.js';
import { nombreTipo, origenDe, origenes } from '../plantillas.js';
import { textoClase } from '../texto-clase.js';
import { dificultad, esc, fechaCorta, titulo } from '../ui.js';

export async function vistaGrupo(id) {
  const [grupo, sesiones, base, borrador] = await Promise.all([getGrupo(id), getSesiones(id), getBase(), getBorrador(id)]);
  if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
  const lista = origenes(base.pestanas);
  const bloque = (b) => {
    const origen = lista.find((o) => o.id === origenDe(b))?.nombre ?? origenDe(b);
    return `<li>${esc([b.titulo, b.pestanas.length ? '' : b.texto].filter(Boolean).join(': '))}${
      b.pestanas.length ? ` <span class="mute">(de ${esc(origen)}${b.clave ? `: ${esc(b.clave)}` : ''})</span>` : ''}</li>`;
  };
  return `
    <a href="#/grupos">← Grupos</a>
    ${titulo(grupo.nombre, `${DIAS[grupo.dia - 1]}, ${grupo.hora} – ${horaFin(grupo)}`)}
    <div class="fila"><span class="etiqueta">${esc(nombreTipo(grupo.tipo))}</span>${dificultad(grupo.nivel)}${grupo.archivado ? '<span class="etiqueta ninos">Archivado</span>' : ''}</div>
    ${grupo.notas ? `<p class="clase">${esc(grupo.notas)}</p>` : ''}
    <a class="btn grande" href="#/generar/${esc(id)}">${borrador ? 'Continuar el borrador' : 'Generar clase'}</a>
    <div class="fila"><a class="btn secundario" href="#/editar-grupo/${esc(id)}">Editar</a>
      <button class="btn secundario" data-accion="archivar">${grupo.archivado ? 'Desarchivar' : 'Archivar'}</button></div>
    <section class="tarjeta"><h3>Estructura de la clase</h3><ol style="margin:0;padding-left:22px">${grupo.estructura.map(bloque).join('')}</ol></section>
    <section class="tarjeta"><h3>Historial</h3>${sesiones.length
    ? sesiones.map((s) => `<details><summary>${fechaCorta(s.fecha)} · ${esc(s.objetivo || 'Sin objetivo')}</summary><p class="clase">${esc(textoClase(grupo, s))}</p></details>`).join('')
    : '<p class="mute">Todavía no hay clases guardadas.</p>'}</section>`;
}

vistaGrupo.clic = async (boton, id) => {
  if (boton.dataset.accion !== 'archivar') return;
  const grupo = await getGrupo(id);
  await guardarGrupo({ ...grupo, archivado: !grupo.archivado });
  location.hash = '#/grupos';
  return false;
};
