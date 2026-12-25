// Edición de una clase guardada. Los cambios solo se guardan al pulsar "Guardar cambios".
import { getSesion, guardarSesion } from '../datos/repositorio.js';
import { esFecha } from '../fechas.js';
import { esc, casillasAsistencia, titulo } from '../ui.js';

let edicion = null;

const editorBloque = (b, i) => `<div class="bloque">
  <label class="campo">Título (opcional)<input name="titulo" data-bloque="${i}" value="${esc(b.titulo)}"></label>
  <label class="campo">Qué se hace<textarea name="texto" data-bloque="${i}">${esc(b.texto)}</textarea></label>
  <label class="campo">Minutos<input type="number" inputmode="numeric" min="1" max="180" name="minutos" data-bloque="${i}" value="${b.minutos ?? ''}"></label>
  <div class="fila"><button class="btn secundario peq" data-subir="${i}" ${i ? '' : 'disabled'}>↑ Subir</button>
    <button class="btn peligro peq" data-quitar="${i}">Quitar</button></div></div>`;

export async function vistaEditarSesion(id) {
  edicion ??= structuredClone(await getSesion(id));
  if (!edicion) return `${titulo('Clase no encontrada')}<a href="#/historial">Volver al Historial</a>`;
  return `
    ${titulo('Editar clase')}
    <section class="tarjeta">
      <label class="campo">Fecha<input type="date" name="fecha" value="${esc(edicion.fecha)}"></label>
      <label class="campo">Objetivo<input name="objetivo" maxlength="120" value="${esc(edicion.objetivo)}"></label>
      ${edicion.asistencia?.length ? `<div class="campo">¿Quién vino? Toca a quien faltó${casillasAsistencia(edicion.asistencia)}</div>` : ''}</section>
    <section class="lista">${edicion.bloques.map(editorBloque).join('')}
      <button class="btn secundario" data-accion="anadir">+ Añadir otra parte</button></section>
    <button class="btn grande" data-accion="guardar">Guardar cambios</button>
    <a class="btn secundario" href="#/sesion/${esc(id)}">Cancelar</a>`;
}

vistaEditarSesion.entrar = () => { edicion = null; };
vistaEditarSesion.cambio = ({ name, value, dataset }) => {
  if (dataset.bloque === undefined) edicion[name] = value.trim();
  else edicion.bloques[dataset.bloque][name] = name === 'minutos' ? (Number(value) > 0 ? Math.min(180, Math.round(Number(value))) : null) : value.trim();
  return false;
};
vistaEditarSesion.clic = async ({ dataset }, id) => {
  const { bloques } = edicion;
  if (dataset.alumno) { const a = edicion.asistencia.find((x) => x.n === Number(dataset.alumno)); a.vino = !a.vino; return true; }
  if (dataset.subir) { const i = Number(dataset.subir); bloques.splice(i - 1, 0, ...bloques.splice(i, 1)); return true; }
  if (dataset.quitar) { bloques.splice(Number(dataset.quitar), 1); return true; }
  if (dataset.accion === 'anadir') { bloques.push({ titulo: '', texto: '' }); return true; }
  if (dataset.accion !== 'guardar') return true;
  if (!esFecha(edicion.fecha)) throw new Error('Falta la fecha de la clase.');
  const llenos = bloques.filter((b) => b.texto);
  if (!llenos.length) throw new Error('La clase está vacía. Si ya no la quieres, bórrala.');
  await guardarSesion({ ...edicion, bloques: llenos });
  location.hash = `#/sesion/${id}`;
  return false;
};
