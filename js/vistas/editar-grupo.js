// Crear o editar un grupo en tres pasos: el grupo, quiénes vienen y cómo son sus clases.
// `edicion` guarda lo escrito mientras se repinta; solo se guarda de verdad al pulsar "Guardar grupo".
import { getAjustes, getBase, getEjercicios, getGrupo, guardarGrupo } from '../datos/repositorio.js';
import { cambiarCuantos, nivelComun, plazasDe } from '../alumnos.js';
import { DIAS } from '../fechas.js';
import { generarBloques } from '../generador.js';
import { bloquesDe, origenDe, origenes, PLANTILLAS, TIPOS } from '../plantillas.js';
import { abreviar } from '../texto-clase.js';
import { casillas, esc, NIVELES, nivel, opciones, titulo } from '../ui.js';

const PASOS = [{ id: 1, nombre: '1. El grupo' }, { id: 2, nombre: '2. Quiénes vienen' }, { id: 3, nombre: '3. Sus clases' }];
let edicion = null; // { ruta, paso, grupo, distintos, partes, ejemplo, guardado }

const NUEVO = () => ({ nombre: '', dia: 1, hora: '17:00', duracion: 60, tipo: 'adultos', nivel: 1, estructura: bloquesDe('adultos'), notas: '', plazas: [], nivelAuto: true, archivado: false });

const pasoGrupo = (g) => `
  <section class="columna campos">
    <label class="campo todo">Nombre del grupo<input name="nombre" maxlength="60" value="${esc(g.nombre)}" placeholder="Viernes niños"></label>
    <label class="campo todo">Día<select name="dia">${opciones(DIAS.map((nombre, i) => ({ id: i + 1, nombre })), g.dia)}</select></label>
    <label class="campo">Hora<input type="time" name="hora" value="${esc(g.hora)}"></label>
    <label class="campo">Duración (min)<input type="number" inputmode="numeric" name="duracion" min="15" max="300" step="5" value="${g.duracion}"></label>
    <div class="campo todo">Tipo de grupo${casillas(TIPOS, g.tipo, 'tipo', 150)}</div>
    <label class="campo todo">Notas para ti (opcional, sin nombres de alumnos)<textarea name="notas">${esc(g.notas)}</textarea></label>
  </section>`;

const casillasNivel = (activo) => `<div class="casillas" style="--ancho:220px">${NIVELES.map((n) =>
  `<button class="casilla" data-nivel="${n.id}" aria-pressed="${n.id === activo}"><b>${n.nombre}</b><br>${n.texto}</button>`).join('')}</div>`;

const filaAlumno = (p, i) => `<div class="plaza"><span>Alumno ${p.n}</span>
  <button class="btn secundario peq" data-borrar="${i}" aria-label="Quitar alumno ${p.n}">Quitar</button>
  ${casillas(NIVELES.map((n) => ({ id: `${i}-${n.id}`, nombre: n.nombre })), `${i}-${p.nivel}`, 'plaza', 90)}</div>`;

function pasoAlumnos(g) {
  const n = g.plazas.length;
  const cuantos = [...Array(Math.max(12, n)).keys()].map((i) => ({ id: i + 1, nombre: String(i + 1) }));
  return `
  <section class="columna"><h2>¿Cuántos son?</h2>
    ${casillas(cuantos, n, 'cuantos', 52)}
    ${casillas([{ id: 0, nombre: 'No lo sé o cambia cada semana' }], n, 'cuantos')}
    <p class="mute">No se guardan nombres: la web los llama Alumno 1, Alumno 2…${n ? ' Cada semana podrás marcar quién ha venido.' : ''}</p></section>
  <section class="columna"><h2>¿Qué nivel tienen?</h2>
    ${n > 1 ? casillas([{ id: 'no', nombre: 'Todos parecido' }, { id: 'si', nombre: 'Niveles distintos' }], edicion.distintos ? 'si' : 'no', 'distintos', 150) : ''}
    ${edicion.distintos && n > 1
    ? `<div class="lista">${g.plazas.map(filaAlumno).join('')}</div><p>Los ejercicios serán de nivel <strong>${nivel(g.nivel)}</strong>, el que más se repite (si hay empate, el más bajo). Si falta alguien, se vuelve a calcular con los que vengan.</p>`
    : `${casillasNivel(g.nivel)}<p class="mute">Los ejercicios que te proponga nunca serán más difíciles que esto.</p>`}</section>`;
}

/** Una clase inventada con la estructura del grupo, para ver cómo saldría. No se guarda. */
async function claseDeEjemplo(g) {
  const [ejercicios, ajustes] = await Promise.all([getEjercicios(), getAjustes()]);
  return generarBloques({ grupo: g, ejercicios, sesiones: [], objetivo: '', incluirDudosos: Boolean(ajustes.incluirDudosos), semilla: `ejemplo|${edicion.ejemplo}` });
}

function editorParte(b, i, lista) {
  const cambia = b.pestanas.length > 0;
  const campo = (nombre, etiqueta, valor, pista = '') =>
    `<label class="campo">${etiqueta}<input name="${nombre}" data-bloque="${i}" value="${esc(valor)}" placeholder="${pista}"></label>`;
  return `<div class="bloque"><h3>Parte ${i + 1}</h3>
    ${casillas([{ id: `${i}-fijo`, nombre: 'Siempre lo mismo' }, { id: `${i}-base`, nombre: 'Un ejercicio distinto cada vez' }], `${i}-${cambia ? 'base' : 'fijo'}`, 'clase', 150)}
    ${cambia
    ? `<label class="campo">Sacar el ejercicio de<select name="origen" data-bloque="${i}">${opciones(lista.filter((o) => o.id), origenDe(b))}</select></label>
      ${campo('titulo', 'Cómo se llama esta parte', b.titulo, 'Carro, Situación…')}
      ${campo('clave', 'Siempre del mismo tema, sea cual sea el objetivo de la semana (opcional)', b.clave, 'volea')}`
    : `${campo('texto', 'Qué se hace', b.texto, 'Partido')}${campo('titulo', 'Título (opcional)', b.titulo)}`}
    <div class="fila"><button class="btn secundario peq" data-subir="${i}" ${i ? '' : 'disabled'}>↑ Subir</button>
      <button class="btn peligro peq" data-quitar="${i}">Quitar</button></div></div>`;
}

async function pasoClases(g) {
  const ejemplo = await claseDeEjemplo(g);
  const fila = (b) => `<div class="ejemplo"><span>${b.titulo ? `<b>${esc(b.titulo)}</b>` : ''}${esc(abreviar(b.texto)) || '<span class="mute">Aún no hay ejercicios de este tipo en tu base</span>'}</span>
    <span class="mute">${b.pestanas.length ? 'Cambia cada clase' : 'Siempre igual'}</span></div>`;
  const editor = !edicion.partes ? '<button class="btn secundario" data-accion="partes">Cambiar las partes</button>' : `
    <section class="columna"><h2>Partes de la clase</h2>
      <div class="campo">Empezar desde la clase típica de<div>${casillas(PLANTILLAS, '', 'tipica', 150)}</div></div>
      ${g.estructura.map((b, i) => editorParte(b, i, origenes(edicion.pestanas))).join('')}
      <button class="btn secundario" data-accion="anadir">+ Añadir otra parte</button></section>`;
  return `
  <section class="columna"><h2>Así sería una clase de este grupo</h2>
    <p class="mute">Es solo un ejemplo. Cada semana, al preparar la clase, la web elige los ejercicios según el objetivo y sin repetir los últimos.</p>
    <div>${ejemplo.map(fila).join('')}</div>
    <div class="fila"><button class="btn secundario peq" data-accion="otro">Ver otro ejemplo</button></div></section>
  ${editor}`;
}

const guardado = ({ id, nombre }) => `
  ${titulo('Grupo guardado', nombre)}
  <p>Ya no tienes que volver a crearlo. Ahora, cada semana, le preparas una clase.</p>
  <a class="btn grande" href="#/generar/${esc(id)}">Preparar su primera clase</a>
  <div class="fila"><button class="btn secundario" data-accion="otroGrupo">Crear otro grupo</button><a class="btn secundario" href="#/grupos">Ver mis grupos</a></div>`;

export async function vistaEditarGrupo(id) {
  if (edicion?.ruta !== id) {
    const grupo = id === 'nuevo' ? NUEVO() : await getGrupo(id);
    if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
    const plazas = structuredClone(plazasDe(grupo));
    edicion = { ruta: id, paso: 1, grupo: { ...structuredClone(grupo), plazas }, distintos: plazas.some((p) => p.nivel !== plazas[0].nivel), partes: false, ejemplo: 1 };
  }
  if (edicion.guardado) return guardado(edicion.guardado);
  edicion.pestanas ??= (await getBase()).pestanas;
  const { grupo: g, paso } = edicion;
  const nuevo = id === 'nuevo';
  const cuerpo = paso === 1 ? pasoGrupo(g) : paso === 2 ? pasoAlumnos(g) : await pasoClases(g);
  return `
    ${titulo(nuevo ? 'Nuevo grupo' : g.nombre || 'Editar grupo', nuevo ? 'Un grupo es a quién das clase. Se crea una vez; después le preparas una clase cada semana.' : 'Cambia lo que necesites y guarda.')}
    ${nuevo ? `<p class="paso" role="status">Paso ${paso} de 3: ${PASOS[paso - 1].nombre.slice(3)}</p>` : casillas(PASOS, paso, 'ir', 100)}
    ${cuerpo}
    ${nuevo && paso < 3 ? `<button class="btn grande" data-ir="${paso + 1}">Siguiente</button>` : '<button class="btn grande" data-accion="guardar">Guardar grupo</button>'}
    <div class="fila">${nuevo && paso > 1 ? `<button class="btn secundario" data-ir="${paso - 1}">Atrás</button>` : ''}<button class="btn secundario" data-accion="cancelar">Cancelar</button></div>`;
}

vistaEditarGrupo.entrar = () => { edicion = null; };

vistaEditarGrupo.cambio = ({ name, value, dataset }) => {
  const g = edicion.grupo;
  if (dataset.bloque !== undefined) {
    const b = g.estructura[dataset.bloque];
    if (name === 'origen') b.pestanas = value.split('+'); else b[name] = value.trim();
    return false; // el ejemplo se actualiza al siguiente toque: repintar aquí se tragaría el toque en Guardar
  }
  g[name] = ['dia', 'duracion'].includes(name) ? Number(value) : value.trim();
  return false;
};

function comprobar(g, paso) {
  const mal = (texto, donde) => { edicion.paso = donde; throw new Error(texto); };
  if (paso >= 1) {
    if (!g.nombre) mal('Ponle un nombre al grupo.', 1);
    if (!g.hora) mal('Falta la hora de inicio.', 1);
    if (!(g.duracion >= 15 && g.duracion <= 300)) mal('La duración tiene que estar entre 15 y 300 minutos.', 1);
  }
  if (paso >= 3 && !g.estructura.length) mal('La clase necesita al menos una parte.', 3);
}

const alNivelComun = (g) => { g.nivel = nivelComun(g.plazas) ?? g.nivel; };

vistaEditarGrupo.clic = async ({ dataset }, id) => {
  const g = edicion.grupo;
  if (dataset.ir) {
    if (Number(dataset.ir) > edicion.paso) comprobar(g, edicion.paso);
    edicion.paso = Number(dataset.ir);
    scrollTo(0, 0);
    return true;
  }
  if (dataset.tipo) {
    // Si no se ha tocado la clase típica del tipo anterior, se pone la del nuevo.
    if (JSON.stringify(g.estructura) === JSON.stringify(bloquesDe(g.tipo))) g.estructura = bloquesDe(dataset.tipo);
    g.tipo = dataset.tipo;
    g.plazas.forEach((p) => { p.nino = g.tipo === 'ninos'; });
    return true;
  }
  if (dataset.cuantos) {
    g.plazas = cambiarCuantos(g.plazas, Number(dataset.cuantos), g.nivel, g.tipo === 'ninos');
    if (g.plazas.length < 2) edicion.distintos = false;
    alNivelComun(g);
    return true;
  }
  if (dataset.distintos) {
    edicion.distintos = dataset.distintos === 'si';
    if (!edicion.distintos) g.plazas.forEach((p) => { p.nivel = g.nivel; });
    return true;
  }
  if (dataset.nivel) { g.nivel = Number(dataset.nivel); g.plazas.forEach((p) => { p.nivel = g.nivel; }); return true; }
  if (dataset.plaza) { const [i, n] = dataset.plaza.split('-').map(Number); g.plazas[i].nivel = n; alNivelComun(g); return true; }
  if (dataset.borrar) { g.plazas.splice(Number(dataset.borrar), 1); alNivelComun(g); return true; }
  if (dataset.tipica) {
    if (!confirm('Se cambiarán todas las partes por las de esa clase típica. ¿Seguir?')) return false;
    g.estructura = bloquesDe(dataset.tipica);
    return true;
  }
  if (dataset.clase) {
    const [i, clase] = dataset.clase.split('-');
    const b = g.estructura[i];
    b.pestanas = clase === 'fijo' ? [] : b.pestanas.length ? b.pestanas : ['controles'];
    return true;
  }
  if (dataset.subir) { const i = Number(dataset.subir); g.estructura.splice(i - 1, 0, ...g.estructura.splice(i, 1)); return true; }
  if (dataset.quitar) { g.estructura.splice(Number(dataset.quitar), 1); return true; }
  if (dataset.accion === 'partes') { edicion.partes = true; return true; }
  if (dataset.accion === 'otro') { edicion.ejemplo += 1; return true; }
  if (dataset.accion === 'anadir') { g.estructura.push({ titulo: '', pestanas: [], texto: '', clave: '' }); return true; }
  if (dataset.accion === 'otroGrupo') { edicion = null; scrollTo(0, 0); return true; }
  if (dataset.accion === 'cancelar') {
    edicion = null;
    location.hash = id === 'nuevo' ? '#/grupos' : `#/grupo/${id}`;
    return false;
  }
  comprobar(g, 3);
  // Una parte en blanco no aporta nada y saldría vacía en cada clase.
  g.estructura = g.estructura.filter((b) => b.pestanas.length || b.texto || b.titulo);
  comprobar(g, 3);
  const hecho = await guardarGrupo({ ...g, nivelAuto: true });
  if (id === 'nuevo') { edicion.guardado = hecho; scrollTo(0, 0); return true; }
  edicion = null;
  location.hash = `#/grupo/${hecho.id}`;
  return false;
};
