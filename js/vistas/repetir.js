// Usar una clase guardada para otro día u otro grupo. Crea un borrador; la original no cambia.
import { getBorrador, getGrupo, getGrupos, getSesion, getSesiones } from '../datos/repositorio.js';
import { esFecha, proximaFecha } from '../fechas.js';
import { repetir } from '../preparar.js';
import { casillas, esc, fechaCorta, nivel, titulo } from '../ui.js';

let datos = null; // { grupoId, fecha }
const proxima = async (grupo) => proximaFecha(grupo, (await getSesiones(grupo.id)).map((s) => s.fecha));

export async function vistaRepetir(id) {
  const [sesion, grupos] = await Promise.all([getSesion(id), getGrupos()]);
  if (!sesion || !grupos.length) return `${titulo('No se puede repetir')}<a href="#/historial">Volver al Historial</a>`;
  if (!datos) {
    const grupo = grupos.find((g) => g.id === sesion.grupoId) ?? grupos[0];
    datos = { grupoId: grupo.id, fecha: await proxima(grupo) };
  }
  return `
    <a href="#/sesion/${esc(id)}">← Clase del ${fechaCorta(sesion.fecha)}</a>
    ${titulo('Repetir esta clase', 'Se copian los ejercicios a una clase nueva, que podrás retocar antes de guardarla.')}
    <section class="columna"><h2>¿Con qué grupo?</h2>${casillas(grupos.map((g) => ({ id: g.id, nombre: g.nombre, extra: nivel(g.nivel) })), datos.grupoId, 'grupo', 160)}</section>
    <label class="campo">Día de la clase<input type="date" name="fecha" value="${esc(datos.fecha)}"></label>
    <button class="btn grande" data-accion="repetir">Crear la clase</button>`;
}

vistaRepetir.entrar = () => { datos = null; };
vistaRepetir.cambio = ({ value }) => { datos.fecha = value; return false; };
vistaRepetir.clic = async ({ dataset }, id) => {
  if (dataset.grupo) { datos = { grupoId: dataset.grupo, fecha: await proxima(await getGrupo(dataset.grupo)) }; return true; }
  if (!esFecha(datos.fecha)) throw new Error('Elige el día de la clase.');
  if (await getBorrador(datos.grupoId) && !confirm('Este grupo tiene una clase a medias, sin guardar. ¿Sustituirla por esta?')) return false;
  await repetir(await getSesion(id), await getGrupo(datos.grupoId), datos.fecha);
  location.hash = `#/generar/${datos.grupoId}`;
  return false;
};
