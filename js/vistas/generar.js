// Generar la clase de un grupo. El borrador se conserva aunque se cierre la web, pero NO entra en el historial hasta guardarlo.
import { borrarBorrador, getAjustes, getBase, getBorrador, getEjercicios, getGrupo, getObjetivos, getSesiones, guardarAjustes, guardarBorrador, guardarSesion } from '../datos/repositorio.js';
import { nivelClase, nombrePlaza, porDebajo, presentes, todosVienen } from '../alumnos.js';
import { esFecha, lunesDe, proximaFecha } from '../fechas.js';
import { cambiarBloque, generarBloques, vecesSeguidas } from '../generador.js';
import { explicar, RAPIDOS } from '../objetivos.js';
import { origenes } from '../plantillas.js';
import { textoClase } from '../texto-clase.js';
import { casillas, dificultad, esc, nivel as nombreNivel, etiquetaFase, fechaCorta, opciones, casillasAsistencia, titulo } from '../ui.js';

let abierto = false; // el formulario se pliega al tener borrador, salvo que se esté tocando
let datos = null; // { fecha, objetivo, propio, asistencia } del formulario; propio = objetivo cambiado a mano

const objetivoDe = async (fecha) =>
  (esFecha(fecha) ? (await getObjetivos()).find((o) => o.semana === lunesDe(fecha))?.texto : '') ?? '';

async function contexto(grupo, borrador) {
  const [sesiones, ejercicios, ajustes] = await Promise.all([getSesiones(grupo.id), getEjercicios(), getAjustes()]);
  return {
    // La clase se prepara para el nivel más común entre los que vienen.
    grupo: { ...grupo, nivel: borrador.nivel ?? grupo.nivel }, ejercicios, objetivo: borrador.objetivo, incluirDudosos: Boolean(ajustes.incluirDudosos),
    sesiones: sesiones.filter((s) => s.fecha <= borrador.fecha),
    semilla: `${grupo.id}|${borrador.fecha}|${borrador.objetivo}|${borrador.vuelta}`,
  };
}

function editorBloque(b, i) {
  const deBase = b.pestanas.length > 0;
  return `<div class="bloque">
    <div class="campo"><input class="titulo-bloque" name="titulo" data-bloque="${i}" value="${esc(b.titulo)}" placeholder="Sin título" aria-label="Título del bloque ${i + 1}">
      <textarea name="texto" data-bloque="${i}" rows="2" aria-label="Ejercicio del bloque ${i + 1}">${esc(b.texto)}</textarea></div>
    ${b.ejercicioId ? `<div class="fila">${dificultad(b.dificultad)}${etiquetaFase(b.fase)}<span class="mute">${esc(b.motivo)}</span></div>` : ''}
    ${b.notas ? `<p class="mute">Notas: ${esc(b.notas)}</p>` : ''}
    ${b.material.length ? `<p>Material: ${esc(b.material.join(', '))}</p>` : ''}
    ${b.aviso ? `<p class="aviso">${esc(b.aviso)}</p>` : ''}
    <div class="fila">${deBase ? `<button class="btn peq" data-cambiar="${i}">Cambiar</button>` : ''}
      ${deBase && !b.ejercicioId && !b.sinObjetivo ? `<button class="btn secundario peq" data-libre="${i}">Buscar sin filtro</button>` : ''}
      <button class="btn secundario peq" data-subir="${i}" aria-label="Subir bloque" ${i ? '' : 'disabled'}>↑</button>
      <button class="btn peligro peq" data-quitar="${i}">Quitar</button></div></div>`;
}

function avisoNiveles(asistencia, nivel) {
  const bajos = porDebajo(asistencia, nivel);
  if (!bajos.length) return '';
  return `<p class="aviso">${bajos.map((a) => `${nombrePlaza(a)} (${nombreNivel(a.nivel)})`).join(', ')} ${bajos.length === 1 ? 'está' : 'están'} por debajo del nivel de la clase: prepara una versión más fácil.</p>`;
}

export async function vistaGenerar(id) {
  const [grupo, borrador, ajustes, base, sesiones] = await Promise.all([getGrupo(id), getBorrador(id), getAjustes(), getBase(), getSesiones(id)]);
  if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
  if (!datos) {
    const fecha = borrador?.fecha ?? proximaFecha(grupo, sesiones.map((s) => s.fecha));
    datos = { fecha, objetivo: borrador?.objetivo ?? await objetivoDe(fecha), propio: Boolean(borrador), asistencia: borrador?.asistencia ?? todosVienen(grupo) };
  }
  const nivel = nivelClase(grupo, datos.asistencia);
  const seguidas = borrador ? vecesSeguidas(borrador.objetivo, sesiones.filter((s) => s.fecha <= borrador.fecha)) : 0;
  return `
    <a href="#/grupo/${esc(id)}">← ${esc(grupo.nombre)}</a>
    ${titulo(borrador ? 'Tu clase, sin guardar' : 'Preparar clase', borrador ? `${grupo.nombre} · ${fechaCorta(borrador.fecha)}` : grupo.nombre)}
    <div class="${borrador ? 'doble' : 'columna'}"><div class="columna">
    <details class="tarjeta" ${borrador && !abierto && !matchMedia('(min-width: 860px)').matches ? '' : 'open'}><summary>Fecha, objetivo y asistencia</summary>
      <label class="campo">Fecha<input type="date" name="fecha" value="${esc(datos.fecha)}"></label>
      <label class="campo">Objetivo (por defecto, el de la semana)<input name="objetivo" maxlength="120" value="${esc(datos.objetivo)}" placeholder="Volea, defensa…"></label>
      ${casillas(RAPIDOS.map((r) => ({ id: r, nombre: r })), datos.objetivo, 'rapido', 140)}
      <p class="mute">${esc(explicar(datos.objetivo))}</p>
      ${borrador && datos.objetivo !== borrador.objetivo ? '<p class="aviso">Has cambiado el objetivo: pulsa «Proponer otra clase entera» para aplicarlo.</p>' : ''}
      ${datos.asistencia.length ? `<div class="campo">Toca a quien no venga (vienen ${presentes(datos.asistencia).length} de ${datos.asistencia.length})${casillasAsistencia(datos.asistencia)}</div>` : ''}
      <p>Nivel de la clase: ${nombreNivel(nivel)}</p>
      <label class="opcion"><input type="checkbox" name="dudosos" ${ajustes.incluirDudosos ? 'checked' : ''}> Incluir ejercicios dudosos (?)</label>
      <button class="btn ${borrador ? 'secundario' : 'grande'}" data-accion="generar">${borrador ? 'Proponer otra clase entera' : 'Proponer clase'}</button>
    </details>
    ${avisoNiveles(datos.asistencia, nivel)}
    ${borrador && nivel !== (borrador.nivel ?? grupo.nivel) ? `<p class="aviso">Este borrador se hizo para nivel ${nombreNivel(borrador.nivel ?? grupo.nivel)}. Pulsa «Proponer otra clase entera» para adaptarlo a quien viene.</p>` : ''}
    ${borrador ? `
    ${seguidas ? `<p class="aviso">Objetivo ya trabajado en ${seguidas === 1 ? 'la última clase' : `las ${seguidas} últimas clases`}: priorizo ejercicios del nivel del grupo antes que los más fáciles.</p>` : ''}
    </div><div class="columna"><section class="lista">${borrador.bloques.map(editorBloque).join('')}
      <label class="campo">Añadir bloque<select name="anadir"><option value="-">Elegir…</option>${opciones(origenes(base.pestanas))}</select></label></section>
    <section class="tarjeta"><h3>Así queda</h3><p class="clase" id="previa">${esc(textoClase(grupo, borrador))}</p></section>
    <button class="btn grande" data-accion="guardar">Guardar en el historial</button>
    <button class="btn peligro" data-accion="descartar">Descartar borrador</button>` : ''}
    </div></div>`;
}

vistaGenerar.entrar = () => { datos = null; abierto = false; };

vistaGenerar.cambio = async ({ name, value, checked, dataset }, id) => {
  if (name === 'dudosos') { await guardarAjustes({ incluirDudosos: checked }); return false; }
  if (name === 'objetivo') { datos.objetivo = value.trim(); datos.propio = true; return false; } // sin repintar: se tragaría el toque en Generar
  const borrador = await getBorrador(id);
  if (name === 'fecha') {
    abierto = true;
    datos.fecha = value;
    if (!datos.propio) datos.objetivo = await objetivoDe(value);
    if (borrador && esFecha(value)) await guardarBorrador(id, { ...borrador, fecha: value });
    return true;
  }
  if (name === 'anadir') {
    if (value === '-') return false;
    const pestanas = value ? value.split('+') : [];
    const estructura = [{ titulo: pestanas.length ? 'Extra' : '', pestanas, texto: '', clave: '' }];
    const [nuevo] = generarBloques({ ...await contexto(await getGrupo(id), borrador), grupo: { ...await getGrupo(id), estructura }, ejercicios: [] });
    borrador.bloques.push({ ...nuevo, aviso: '' });
    const i = borrador.bloques.length - 1;
    if (pestanas.length) borrador.bloques[i] = cambiarBloque(borrador.bloques, i, await contexto(await getGrupo(id), borrador));
    await guardarBorrador(id, borrador);
    return true;
  }
  borrador.bloques[dataset.bloque][name] = value.trim();
  await guardarBorrador(id, borrador);
  document.getElementById('previa').textContent = textoClase(await getGrupo(id), borrador);
  return false;
};

vistaGenerar.clic = async ({ dataset }, id) => {
  const [grupo, borrador] = await Promise.all([getGrupo(id), getBorrador(id)]);
  if (dataset.alumno) {
    abierto = true;
    const plaza = datos.asistencia.find((a) => a.n === Number(dataset.alumno));
    plaza.vino = !plaza.vino;
    if (borrador) await guardarBorrador(id, { ...borrador, asistencia: datos.asistencia });
    return true;
  }
  if (dataset.rapido) { abierto = true; datos.objetivo = dataset.rapido; datos.propio = true; return true; }
  if (dataset.accion === 'generar') {
    if (datos.asistencia.length && !presentes(datos.asistencia).length) throw new Error('Marca al menos un alumno que venga.');
    if (!esFecha(datos.fecha)) throw new Error('Elige la fecha de la clase.');
    if (borrador && !confirm('Se sustituirá el borrador actual, incluidos tus cambios. ¿Seguir?')) return false;
    const nuevo = { fecha: datos.fecha, objetivo: datos.objetivo, vuelta: (borrador?.vuelta ?? 0) + 1, asistencia: datos.asistencia, nivel: nivelClase(grupo, datos.asistencia) };
    nuevo.bloques = generarBloques(await contexto(grupo, nuevo));
    await guardarBorrador(id, nuevo);
    abierto = false;
    return true;
  }
  if (dataset.accion === 'descartar') {
    if (!confirm('¿Descartar el borrador? No quedará nada guardado.')) return false;
    await borrarBorrador(id);
    location.hash = `#/grupo/${id}`;
    return false;
  }
  if (dataset.accion === 'guardar') {
    const bloques = borrador.bloques.filter((b) => b.texto.trim());
    if (!bloques.length) throw new Error('La clase está vacía.');
    const repetida = (await getSesiones(id)).some((s) => s.fecha === borrador.fecha);
    if (repetida && !confirm('Este grupo ya tiene una clase guardada ese día. ¿Guardar otra?')) return false;
    const sesion = await guardarSesion({
      grupoId: id, fecha: borrador.fecha, objetivo: borrador.objetivo, nivel: borrador.nivel ?? grupo.nivel, asistencia: borrador.asistencia ?? [],
      bloques: bloques.map(({ titulo: t, texto, ejercicioId, ejercicioIdTexto, pestana, fase, dificultad: d, golpes, material }) =>
        ({ titulo: t, texto, ejercicioId, ejercicioIdTexto, pestana, fase, dificultad: d, golpes, material })),
    });
    await borrarBorrador(id);
    location.hash = `#/sesion/${sesion.id}`;
    return false;
  }
  const { bloques } = borrador;
  if (dataset.cambiar) bloques[dataset.cambiar] = cambiarBloque(bloques, Number(dataset.cambiar), await contexto(grupo, borrador));
  if (dataset.libre) {
    bloques[dataset.libre].sinObjetivo = true;
    bloques[dataset.libre] = cambiarBloque(bloques, Number(dataset.libre), await contexto(grupo, borrador));
  }
  if (dataset.subir) { const i = Number(dataset.subir); bloques.splice(i - 1, 0, ...bloques.splice(i, 1)); }
  if (dataset.quitar) bloques.splice(Number(dataset.quitar), 1);
  await guardarBorrador(id, borrador);
  return true;
};
