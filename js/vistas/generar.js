// Preparar la clase de un grupo en dos pantallas: 1) día, objetivo y quién viene; 2) la clase propuesta, para retocarla.
// El borrador se conserva aunque se cierre la web, pero NO entra en el historial hasta guardarlo.
import { borrarBorrador, getBase, getBorrador, getGrupo, getSesiones, guardarBorrador } from '../datos/repositorio.js';
import { nivelClase, nombrePlaza, porDebajo, presentes, todosVienen } from '../alumnos.js';
import { DIAS, diaSemana, esFecha, proximaFecha } from '../fechas.js';
import { cambiarBloque, paraElegir, ponerElegido, SINGULAR, vecesSeguidas } from '../generador.js';
import { explicar, RAPIDOS } from '../objetivos.js';
import { origenes } from '../plantillas.js';
import { contexto, guardarClase, objetivoDe, proponer } from '../preparar.js';
import { abreviar } from '../texto-clase.js';
import { repartir } from '../tiempos.js';
import { avisar, casillas, casillasAsistencia, dificultad, esc, etiquetaFase, fechaCorta, nivel as nombreNivel, opciones, titulo } from '../ui.js';
import { buscador, nuevoFiltro, resultados } from './lista-ejercicios.js';

let datos = null; // primera pantalla: { fecha, objetivo, propio, asistencia }; propio = objetivo cambiado a mano
let ajustando = false; // se ha vuelto a la primera pantalla teniendo ya una clase propuesta
let editando = null; // parte abierta para editarla a mano
let eligiendo = null; // { i, filtro, lista } al elegir un ejercicio de la lista

const diaLargo = (f) => `${DIAS[diaSemana(f) - 1]} ${fechaCorta(f).slice(0, 5)}`;

// ---------- Pantalla 1 ----------
function pantallaDatos(grupo, borrador) {
  const vienen = presentes(datos.asistencia).length;
  return `
    <a href="#/grupo/${esc(grupo.id)}">← ${esc(grupo.nombre)}</a>
    ${titulo('Preparar clase', `${grupo.nombre}. Di qué toca y te propongo los ejercicios; luego puedes cambiar lo que quieras.`)}
    <label class="campo">Día de la clase<input type="date" name="fecha" value="${esc(datos.fecha)}"></label>
    <section class="columna"><h2>¿Qué vais a trabajar?</h2>
      ${datos.objetivo && !datos.propio ? '<p class="mute">Ya está puesto el objetivo de la semana. Cámbialo si quieres otro solo para esta clase.</p>' : ''}
      ${casillas(RAPIDOS.map((r) => ({ id: r, nombre: r })), datos.objetivo, 'rapido', 140)}
      <label class="campo">O escríbelo con tus palabras<input name="objetivo" maxlength="120" value="${esc(datos.objetivo)}" placeholder="Volea y bandeja"></label>
      <p class="mute">${esc(explicar(datos.objetivo))}</p></section>
    ${datos.asistencia.length ? `<section class="columna"><h2>¿Quién viene?</h2>
      <p class="mute">En blanco, los que vienen. Toca a quien falte.</p>${casillasAsistencia(datos.asistencia)}
      <p>Vienen ${vienen} de ${datos.asistencia.length}. Ejercicios de nivel <strong>${nombreNivel(nivelClase(grupo, datos.asistencia))}</strong>.</p></section>` : ''}
    <button class="btn grande" data-accion="proponer">${borrador ? 'Proponer una clase nueva' : 'Proponer clase'}</button>
    ${borrador ? '<button class="btn secundario" data-accion="volver">Guardar esto y dejar los mismos ejercicios</button>'
    : '<p><a href="#/historial">O repite una clase que ya hiciste</a></p>'}`;
}

// ---------- Pantalla 2 ----------
const botones = (i, b) => `<div class="fila">${b.pestanas.length ? `<button class="btn peq" data-cambiar="${i}">${b.ejercicioId ? 'Cambiar' : 'Buscar'}</button>
  <button class="btn secundario peq" data-lista="${i}">Elegir de la lista</button>` : ''}<button class="btn secundario peq" data-editar="${i}">Editar</button></div>`;

const editorParte = (b, i, minutos) => `
  <label class="campo">Título (opcional)<input name="titulo" data-bloque="${i}" value="${esc(b.titulo)}"></label>
  <label class="campo">Qué se hace<textarea name="texto" data-bloque="${i}" rows="2">${esc(b.texto)}</textarea></label>
  <label class="campo">Minutos (vacío = se reparten solos)<input type="number" inputmode="numeric" min="1" max="180" name="minutos" data-bloque="${i}" value="${b.minutos ?? ''}" placeholder="${minutos}"></label>
  <div class="fila"><button class="btn peq" data-listo="${i}">Listo</button><button class="btn secundario peq" data-subir="${i}" ${i ? '' : 'disabled'}>↑ Subir</button>
    <button class="btn peligro peq" data-quitar="${i}">Quitar</button></div>`;

function parte(b, i, minutos, nivel) {
  return `<div class="bloque" id="parte-${i}"><div class="parte"><h3>${esc(b.titulo || abreviar(b.texto) || `Parte ${i + 1}`)}</h3><span class="mute">${minutos} min</span></div>
    ${editando === i ? editorParte(b, i, minutos) : `
    ${b.texto && b.titulo ? `<p class="clase">${esc(abreviar(b.texto))}</p>` : ''}
    ${b.ejercicioId ? `<div class="fila">${dificultad(b.dificultad)}${etiquetaFase(b.fase)}<span class="mute">${esc(b.motivo)}</span></div>` : ''}
    ${b.notas ? `<p class="mute">Notas: ${esc(b.notas)}</p>` : ''}
    ${b.material.length ? `<p>Material: ${esc(b.material.join(', '))}</p>` : ''}
    ${b.dificultad > nivel ? '<p class="aviso">Es más difícil que el nivel de esta clase: adáptalo o cámbialo.</p>' : ''}
    ${b.aviso ? `<p class="aviso">${esc(b.aviso)}</p>` : ''}
    ${botones(i, b)}`}</div>`;
}

function avisoAlumnos(asistencia, nivel) {
  const bajos = porDebajo(asistencia, nivel);
  if (!bajos.length) return '';
  return `<p class="aviso">${bajos.map((a) => `${nombrePlaza(a)} (${nombreNivel(a.nivel)})`).join(', ')} ${bajos.length === 1 ? 'tiene' : 'tienen'} menos nivel que el resto: piensa una versión más fácil.</p>`;
}

async function pantallaClase(grupo, borrador) {
  const [base, sesiones] = await Promise.all([getBase(), getSesiones(grupo.id)]);
  const nivel = borrador.nivel ?? grupo.nivel;
  const asistencia = borrador.asistencia ?? [];
  const minutos = repartir(borrador.bloques, grupo.duracion);
  const suma = minutos.reduce((a, b) => a + b, 0);
  const seguidas = borrador.objetivo ? vecesSeguidas(borrador.objetivo, sesiones.filter((s) => s.fecha <= borrador.fecha)) : 0;
  const resumen = [diaLargo(borrador.fecha), borrador.objetivo || 'Sin objetivo', asistencia.length ? `vienen ${presentes(asistencia).length} de ${asistencia.length}` : '', `nivel ${nombreNivel(nivel)}`].filter(Boolean).join(' · ');
  return `
    <a href="#/grupo/${esc(grupo.id)}">← ${esc(grupo.nombre)}</a>
    ${titulo(grupo.nombre, resumen)}
    <div class="fila"><button class="btn secundario peq" data-accion="ajustar">Cambiar día, objetivo o alumnos</button></div>
    ${avisoAlumnos(asistencia, nivel)}
    ${seguidas ? `<p class="aviso">${seguidas === 1 ? 'La última clase ya fue' : `Las ${seguidas} últimas clases ya fueron`} de esto: he buscado ejercicios un poco más exigentes.</p>` : ''}
    ${borrador.bloques.length && suma !== grupo.duracion ? `<p class="aviso">Las partes suman ${suma} minutos y la clase dura ${grupo.duracion}. Cambia los minutos en «Editar».</p>` : ''}
    <section class="lista">${borrador.bloques.map((b, i) => parte(b, i, minutos[i], nivel)).join('')}</section>
    <label class="campo">Añadir otra parte<select name="anadir"><option value="-">Elegir…</option>${opciones(origenes(base.pestanas).map((o) => (o.id ? o : { id: '', nombre: 'Algo que escribo yo' })))}</select></label>
    <p class="mute">Aún no está guardada. Al guardarla podrás abrirla en la pista, copiarla o imprimirla.</p>
    <button class="btn grande" data-accion="guardar">Guardar clase</button>
    <div class="fila"><button class="btn peligro" data-accion="descartar">Borrar y empezar de cero</button></div>`;
}

// ---------- Elegir de la lista ----------
const listaElegir = () => resultados(eligiendo.lista, eligiendo.filtro, (c) => `<div class="fila"><button class="btn peq" data-elegir="${esc(c.e.idTexto)}">Poner este</button></div>`);
function pantallaElegir(borrador) {
  const b = borrador.bloques[eligiendo.i];
  return `${titulo('Elegir ejercicio', `Para «${b.titulo || `Parte ${eligiendo.i + 1}`}». Los primeros son los que mejor encajan con el objetivo y el nivel.`)}
    <div class="fila"><button class="btn secundario" data-accion="noelegir">← Volver sin cambiar</button></div>
    ${buscador(eligiendo.filtro)}
    <section id="resultados" class="lista">${listaElegir()}</section>`;
}

export async function vistaGenerar(id) {
  const [grupo, borrador] = await Promise.all([getGrupo(id), getBorrador(id)]);
  if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
  if (borrador && eligiendo && borrador.bloques[eligiendo.i]) return pantallaElegir(borrador);
  if (borrador && !ajustando) return pantallaClase(grupo, borrador);
  if (!datos) {
    const fecha = borrador?.fecha ?? proximaFecha(grupo, (await getSesiones(id)).map((s) => s.fecha));
    datos = { fecha, objetivo: borrador?.objetivo ?? await objetivoDe(fecha), propio: Boolean(borrador), asistencia: structuredClone(borrador?.asistencia ?? todosVienen(grupo)) };
  }
  return pantallaDatos(grupo, borrador);
}

vistaGenerar.entrar = () => { datos = null; ajustando = false; editando = null; eligiendo = null; };

vistaGenerar.escribir = ({ name, value }) => {
  if (name !== 'buscar') return;
  eligiendo.filtro.texto = value;
  document.getElementById('resultados').innerHTML = listaElegir();
};

vistaGenerar.cambio = async ({ name, value, dataset }, id) => {
  if (name === 'buscar') return false;
  if (name === 'objetivo') { datos.objetivo = value.trim(); datos.propio = true; return false; } // sin repintar: se tragaría el toque en Proponer
  if (name === 'fecha') {
    datos.fecha = value;
    if (datos.propio) return false;
    datos.objetivo = await objetivoDe(value);
    return true;
  }
  const [grupo, borrador] = await Promise.all([getGrupo(id), getBorrador(id)]);
  if (name === 'anadir') {
    if (value === '-') return false;
    const pestanas = value ? value.split('+') : [];
    const i = borrador.bloques.length;
    borrador.bloques.push({ titulo: '', pestanas, texto: '', clave: '', ejercicioId: null, ejercicioIdTexto: null, pestana: null, fase: null, dificultad: null, golpes: [], notas: '', material: [], motivo: '', aviso: '', mostrados: [] });
    if (pestanas.length) {
      borrador.bloques[i].titulo = SINGULAR[pestanas[0]] ?? '';
      borrador.bloques[i] = cambiarBloque(borrador.bloques, i, await contexto(grupo, borrador));
    } else editando = i;
    await guardarBorrador(id, borrador);
    return true;
  }
  borrador.bloques[dataset.bloque][name] = name === 'minutos' ? (Number(value) > 0 ? Math.min(180, Math.round(Number(value))) : null) : value.trim();
  await guardarBorrador(id, borrador);
  return false;
};

function comprobarDatos() {
  if (!esFecha(datos.fecha)) throw new Error('Elige el día de la clase.');
  if (datos.asistencia.length && !presentes(datos.asistencia).length) throw new Error('Marca al menos un alumno que venga.');
}
const alPrincipio = () => { datos = null; ajustando = false; editando = null; eligiendo = null; scrollTo(0, 0); };

vistaGenerar.clic = async ({ dataset }, id) => {
  const [grupo, borrador] = await Promise.all([getGrupo(id), getBorrador(id)]);
  if (dataset.dificultad) { eligiendo.filtro.dificultad = Number(dataset.dificultad); return true; }
  if (dataset.alumno) { const a = datos.asistencia.find((x) => x.n === Number(dataset.alumno)); a.vino = !a.vino; return true; }
  if (dataset.rapido) { datos.objetivo = datos.objetivo === dataset.rapido ? '' : dataset.rapido; datos.propio = true; return true; }

  const { bloques } = borrador ?? {};
  switch (dataset.accion) {
    case 'proponer':
      comprobarDatos();
      if (borrador && !confirm('Se cambiarán todos los ejercicios, también los que hayas elegido o escrito tú. ¿Seguir?')) return false;
      await proponer(grupo, { ...datos, vuelta: (borrador?.vuelta ?? 0) + 1 });
      alPrincipio();
      return true;
    case 'volver':
      comprobarDatos();
      await guardarBorrador(id, { ...borrador, fecha: datos.fecha, objetivo: datos.objetivo, asistencia: datos.asistencia, nivel: nivelClase(grupo, datos.asistencia) });
      alPrincipio();
      return true;
    case 'ajustar': alPrincipio(); ajustando = true; return true;
    case 'noelegir': { const { i } = eligiendo; eligiendo = null; return `#parte-${i}`; }
    case 'descartar':
      if (!confirm('¿Borrar esta clase sin guardar y empezar de cero?')) return false;
      await borrarBorrador(id);
      alPrincipio();
      return true;
    case 'guardar': {
      const repetida = (await getSesiones(id)).some((s) => s.fecha === borrador.fecha);
      if (repetida && !confirm('Este grupo ya tiene una clase guardada ese día. ¿Guardar otra?')) return false;
      const sesion = await guardarClase(grupo, borrador);
      avisar('Clase guardada');
      location.hash = `#/sesion/${sesion.id}`;
      return false;
    }
    default:
  }

  if (dataset.lista) {
    const i = Number(dataset.lista);
    eligiendo = { i, filtro: nuevoFiltro(), lista: paraElegir(bloques, i, await contexto(grupo, borrador)) };
    scrollTo(0, 0);
    return true;
  }
  if (dataset.elegir) {
    const { i, lista } = eligiendo;
    bloques[i] = ponerElegido(bloques[i], lista.find((c) => c.e.idTexto === dataset.elegir));
    await guardarBorrador(id, borrador);
    eligiendo = null;
    return `#parte-${i}`;
  }
  if (dataset.editar) { editando = Number(dataset.editar); return `#parte-${editando}`; }
  if (dataset.listo) { editando = null; return `#parte-${dataset.listo}`; }
  if (dataset.cambiar) bloques[dataset.cambiar] = cambiarBloque(bloques, Number(dataset.cambiar), await contexto(grupo, borrador));
  if (dataset.subir) { const i = Number(dataset.subir); bloques.splice(i - 1, 0, ...bloques.splice(i, 1)); editando = i - 1; }
  if (dataset.quitar) { bloques.splice(Number(dataset.quitar), 1); editando = null; }
  await guardarBorrador(id, borrador);
  return dataset.subir ? `#parte-${editando}` : true;
};
