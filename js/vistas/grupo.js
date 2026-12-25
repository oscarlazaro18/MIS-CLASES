import { getBase, getBorrador, getGrupo, getSesiones, guardarGrupo } from '../datos/repositorio.js';
import { nombrePlaza, plazasDe, resumenAsistencia } from '../alumnos.js';
import { DIAS, horaFin } from '../fechas.js';
import { nombreTipo, origenDe, origenes } from '../plantillas.js';
import { textoClase } from '../texto-clase.js';
import { copiar, descargar, esc, fechaCorta, filaSesion, nivel, nombreArchivo, titulo } from '../ui.js';

export async function vistaGrupo(id) {
  const [grupo, sesiones, base, borrador] = await Promise.all([getGrupo(id), getSesiones(id), getBase(), getBorrador(id)]);
  if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
  const lista = origenes(base.pestanas);
  const bloque = (b) => {
    const origen = lista.find((o) => o.id === origenDe(b))?.nombre ?? origenDe(b);
    return `<li>${esc([b.titulo, b.pestanas.length ? '' : b.texto].filter(Boolean).join(': '))}${
      b.pestanas.length ? ` <span class="mute">(un ejercicio de ${esc(origen)}${b.clave ? ` sobre ${esc(b.clave)}` : ''})</span>` : ''}</li>`;
  };
  const asistencia = resumenAsistencia(sesiones);
  const plaza = (p) => {
    const a = asistencia.get(p.n);
    return `<li>${nombrePlaza(p)}: ${nivel(p.nivel)}${a ? ` <span class="mute">· ha venido ${a.vino} de ${a.total}</span>` : ''}</li>`;
  };
  return `
    <a href="#/grupos">← Grupos</a>
    ${titulo(grupo.nombre, `${DIAS[grupo.dia - 1]}, ${grupo.hora} – ${horaFin(grupo)}`)}
    <div class="fila"><span class="etiqueta">${esc(nombreTipo(grupo.tipo))}</span><span class="etiqueta">${nivel(grupo.nivel)}</span>${grupo.archivado ? '<span class="etiqueta ninos">Archivado</span>' : ''}</div>
    ${grupo.notas ? `<p class="clase">${esc(grupo.notas)}</p>` : ''}
    <a class="btn grande" href="#/generar/${esc(id)}">${borrador ? 'Seguir preparando la clase' : sesiones.length ? 'Preparar clase' : 'Preparar su primera clase'}</a>
    <div class="fila"><a class="btn secundario" href="#/editar-grupo/${esc(id)}">Editar grupo</a>
      <button class="btn secundario" data-accion="archivar">${grupo.archivado ? 'Volver a activar' : 'Archivar (ya no le doy clase)'}</button></div>
    ${plazasDe(grupo).length ? `<section class="tarjeta"><h3>Alumnos</h3><ul class="lista">${plazasDe(grupo).map(plaza).join('')}</ul></section>` : ''}
    <section class="tarjeta"><h3>Cómo son sus clases</h3><ol>${grupo.estructura.map(bloque).join('')}</ol></section>
    <section class="tarjeta"><h3>Clases guardadas (${sesiones.length})</h3>${sesiones.length
    ? `<div class="lista">${sesiones.map((s) => filaSesion(s)).join('')}</div>
      <div class="fila"><button class="btn secundario peq" data-accion="copiar">Copiar todo</button><button class="btn secundario peq" data-accion="descargar">Descargar .txt</button></div>`
    : '<p class="mute">Todavía no hay clases guardadas.</p>'}</section>`;
}

vistaGrupo.clic = async (boton, id) => {
  const { accion } = boton.dataset;
  const grupo = await getGrupo(id);
  if (accion === 'copiar' || accion === 'descargar') {
    const texto = (await getSesiones(id)).map((s) => `${fechaCorta(s.fecha)}${s.objetivo ? ` · ${s.objetivo}` : ''}\n${textoClase(grupo, s)}`).join('\n\n');
    if (accion === 'copiar') await copiar(texto);
    else descargar(`historial-${nombreArchivo(grupo.nombre)}.txt`, texto);
    return false;
  }
  await guardarGrupo({ ...grupo, archivado: !grupo.archivado });
  location.hash = '#/grupos';
  return false;
};
