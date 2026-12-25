import { borrarSesion, getGrupo, getSesion } from '../datos/repositorio.js';
import { presentes } from '../alumnos.js';
import { textoClase } from '../texto-clase.js';
import { avisar, copiar, esc, fechaCorta, imprimir, nombreArchivo, titulo } from '../ui.js';

const SIN_GRUPO = { nombre: 'Grupo eliminado', tipo: '' };

export async function vistaSesion(id) {
  const sesion = await getSesion(id);
  if (!sesion) return `${titulo('Clase no encontrada')}<a href="#/historial">Volver al Historial</a>`;
  const grupo = await getGrupo(sesion.grupoId) ?? SIN_GRUPO;
  return `
    <a href="#/grupo/${esc(sesion.grupoId)}">← ${esc(grupo.nombre)}</a>
    ${titulo(`Clase del ${fechaCorta(sesion.fecha)}`, `${grupo.nombre} · ${sesion.objetivo || 'Sin objetivo'}`)}
    <section class="tarjeta imprimir"><p class="clase grande">${esc(textoClase(grupo, sesion))}</p></section>
    ${sesion.asistencia?.length ? `<p class="mute">Asistencia: ${presentes(sesion.asistencia).length} de ${sesion.asistencia.length}. Si al final vino otra gente, corrígelo en Editar.</p>` : ''}
    <a class="btn grande" href="#/pista/${esc(id)}">Abrir en pista</a>
    <div class="fila"><button class="btn secundario" data-accion="copiar">Copiar texto</button>
      <a class="btn secundario" href="#/repetir/${esc(id)}">Repetir esta clase</a>
      <button class="btn secundario" data-accion="pdf">PDF / Imprimir</button>
      <a class="btn secundario" href="#/editar-sesion/${esc(id)}">Editar</a>
      <button class="btn peligro" data-accion="borrar">Borrar</button></div>`;
}

vistaSesion.clic = async ({ dataset: { accion } }, id) => {
  const sesion = await getSesion(id);
  const grupo = await getGrupo(sesion.grupoId) ?? SIN_GRUPO;
  if (accion === 'copiar') await copiar(textoClase(grupo, sesion));
  if (accion === 'pdf') imprimir(`clase-${nombreArchivo(grupo.nombre)}-${sesion.fecha}`);
  if (accion === 'borrar' && confirm(`¿Borrar la clase del ${fechaCorta(sesion.fecha)}? No se puede deshacer.`)) {
    await borrarSesion(id);
    avisar('Clase borrada');
    location.hash = `#/grupo/${sesion.grupoId}`;
  }
  return false;
};
