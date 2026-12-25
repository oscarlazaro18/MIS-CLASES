// Preparar de una vez la próxima clase de todos los grupos. Después se revisa cada una.
import { porPreparar } from '../agenda.js';
import { getBorradores, getGrupos, getSesiones } from '../datos/repositorio.js';
import { DIAS, diaSemana } from '../fechas.js';
import { guardarClase, objetivoDe, proponer } from '../preparar.js';
import { avisar, esc, fechaCorta, titulo } from '../ui.js';

async function cargar() {
  const [grupos, sesiones, borradores] = await Promise.all([getGrupos(), getSesiones(), getBorradores()]);
  const clases = porPreparar(grupos, sesiones, borradores).map((c) => ({ ...c, propuesta: borradores[c.grupo.id] ?? null }));
  return { hechas: clases.filter((c) => c.propuesta), faltan: clases.filter((c) => !c.propuesta), hayGrupos: grupos.length > 0 };
}

const dia = (f) => `${DIAS[diaSemana(f) - 1]} ${fechaCorta(f).slice(0, 5)}`;
const linea = (c, texto, boton) => `<a class="linea" href="#/generar/${esc(c.grupo.id)}"><span class="hora">${esc(c.grupo.hora)}<small>${dia(c.propuesta?.fecha ?? c.fecha)}</small></span>
  <span class="titulo"><b>${esc(c.grupo.nombre)}</b><span class="mute">${esc(texto)}</span></span><span>${boton}</span></a>`;

export async function vistaSemana() {
  const { hechas, faltan, hayGrupos } = await cargar();
  const objetivos = await Promise.all(faltan.map((c) => objetivoDe(c.fecha)));
  return `
    <a href="#/inicio">← Hoy</a>
    ${titulo('Preparar la semana', 'Te propongo de una vez la próxima clase de cada grupo. Después las repasas y las guardas.')}
    ${faltan.length ? `<section class="lista"><h2>Sin preparar</h2><div class="lista">${faltan.map((c, i) => linea(c, objetivos[i] || 'Sin objetivo de la semana', '')).join('')}</div>
      ${objetivos.some((o) => !o) ? '<p class="aviso">Alguna clase no tiene objetivo de la semana, y los ejercicios se elegirían solo por nivel. <a href="#/objetivo">Poner el objetivo</a></p>' : ''}
      <button class="btn grande" data-accion="proponer">${faltan.length === 1 ? 'Proponer la clase que falta' : `Proponer las ${faltan.length} clases`}</button></section>` : ''}
    ${hechas.length ? `<section class="lista"><h2>Propuestas, sin guardar</h2><div class="lista">${hechas.map((c) => linea(c, c.propuesta.objetivo || 'Sin objetivo', 'Revisar')).join('')}</div>
      <button class="btn ${faltan.length ? 'secundario' : 'grande'}" data-accion="guardar">${hechas.length === 1 ? 'Guardar esta clase' : `Guardar las ${hechas.length} como están`}</button></section>` : ''}
    ${faltan.length || hechas.length ? '' : `<p class="aviso">${hayGrupos ? 'Todas las clases de los próximos días están guardadas.' : 'Primero crea tus grupos. <a href="#/editar-grupo/nuevo">Crear un grupo</a>'}</p>`}`;
}

vistaSemana.clic = async ({ dataset }) => {
  const { hechas, faltan } = await cargar();
  if (dataset.accion === 'proponer') {
    for (const c of faltan) await proponer(c.grupo, { fecha: c.fecha, objetivo: await objetivoDe(c.fecha) });
    avisar(faltan.length === 1 ? 'Clase propuesta' : `${faltan.length} clases propuestas`);
  }
  if (dataset.accion === 'guardar') {
    // Una propuesta a la que le falta algún ejercicio hay que verla antes.
    const listas = hechas.filter((c) => c.propuesta.bloques.every((b) => b.texto.trim()));
    if (listas.length < hechas.length) alert(`A ${hechas.length - listas.length === 1 ? 'una clase le falta' : 'algunas clases les falta'} algún ejercicio. Se queda sin guardar para que la revises.`);
    for (const c of listas) await guardarClase(c.grupo, c.propuesta);
    if (listas.length) avisar(listas.length === 1 ? 'Clase guardada' : `${listas.length} clases guardadas`);
  }
};
