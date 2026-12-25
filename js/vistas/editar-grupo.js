// Formulario de grupo. `edicion` guarda lo escrito mientras se repinta; solo se guarda de verdad al pulsar "Guardar".
import { getBase, getGrupo, guardarGrupo } from '../datos/repositorio.js';
import { nivelComun, nuevaPlaza, plazasDe } from '../alumnos.js';
import { DIAS } from '../fechas.js';
import { bloquesDe, origenDe, origenes, PLANTILLAS, TIPOS } from '../plantillas.js';
import { dificultad, esc, NIVELES, opciones, titulo } from '../ui.js';

let edicion = null;

const NUEVO = () => ({ nombre: '', dia: 1, hora: '17:00', duracion: 60, tipo: 'adultos', nivel: 1, estructura: bloquesDe('adultos'), notas: '', plazas: [], nivelAuto: true, archivado: false });

function editorBloque(b, i, lista) {
  const campo = (nombre, etiqueta, valor, pista = '') =>
    `<label class="campo">${etiqueta}<input name="${nombre}" data-bloque="${i}" value="${esc(valor)}" placeholder="${pista}"></label>`;
  return `<div class="bloque">
    <label class="campo">Bloque ${i + 1}: de dónde sale<select name="origen" data-bloque="${i}">${opciones(lista, origenDe(b))}</select></label>
    ${b.pestanas.length
    ? `${campo('titulo', 'Título', b.titulo, 'Carro, Situación…')}${campo('clave', 'Buscar siempre esto, aunque el objetivo sea otro (opcional)', b.clave, 'volea, set…')}`
    : `${campo('titulo', 'Título (opcional)', b.titulo)}${campo('texto', 'Texto', b.texto, 'Peloteo FF / FR')}`}
    <div class="fila"><button class="btn secundario peq" data-subir="${i}" ${i ? '' : 'disabled'}>↑ Subir</button>
      <button class="btn peligro peq" data-quitar="${i}">Quitar</button></div></div>`;
}

const editorPlaza = (p, i) => `<div class="plaza"><span>Alumno ${p.n}</span>
  <select name="plazaNivel" data-plaza="${i}" aria-label="Nivel del alumno ${p.n}">${opciones(NIVELES.map((n) => ({ ...n, nombre: n.nombre.slice(4) })), p.nivel)}</select>
  <select name="plazaEdad" data-plaza="${i}" aria-label="Edad del alumno ${p.n}">${opciones([{ id: '', nombre: 'Adulto' }, { id: 'nino', nombre: 'Niño' }], p.nino ? 'nino' : '')}</select>
  <button class="btn peligro peq" data-borrar-plaza="${i}" aria-label="Quitar alumno ${p.n}">✕</button></div>`;

const resumenPlantilla = (p) => `<p><strong>${esc(p.nombre)}:</strong> ${p.bloques.map((b) => esc(b.titulo || b.texto)).join(', ')}.</p>`;

export async function vistaEditarGrupo(id) {
  if (edicion?.ruta !== id) {
    const grupo = id === 'nuevo' ? NUEVO() : await getGrupo(id);
    if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
    edicion = { ruta: id, grupo: { ...structuredClone(grupo), plazas: structuredClone(plazasDe(grupo)) } };
  }
  const g = edicion.grupo;
  const auto = g.nivelAuto && g.plazas.length;
  if (auto) g.nivel = nivelComun(g.plazas);
  const lista = origenes((await getBase()).pestanas);
  return `
    ${titulo(id === 'nuevo' ? 'Nuevo grupo' : 'Editar grupo')}
    <section class="tarjeta campos">
      <label class="campo todo">Nombre<input name="nombre" maxlength="60" value="${esc(g.nombre)}" placeholder="Viernes niños"></label>
      <label class="campo">Día<select name="dia">${opciones(DIAS.map((nombre, i) => ({ id: i + 1, nombre })), g.dia)}</select></label>
      <label class="campo">Hora<input type="time" name="hora" value="${esc(g.hora)}"></label>
      <label class="campo">Duración (min)<input type="number" inputmode="numeric" name="duracion" min="15" max="300" step="5" value="${g.duracion}"></label>
      <label class="campo">Nivel<select name="nivel" ${auto ? 'disabled' : ''}>${opciones(NIVELES, g.nivel)}</select></label>
      <label class="campo todo">Tipo de grupo<select name="tipo">${opciones(TIPOS, g.tipo)}</select></label>
      <label class="campo todo">Notas (sin nombres de alumnos)<textarea name="notas">${esc(g.notas)}</textarea></label>
    </section>
    <section class="tarjeta"><h3>Alumnos (${g.plazas.length})</h3>
      <p class="mute">Opcional. Añade una línea por cada alumno del grupo, sin su nombre, con su nivel y si es niño o adulto. Al preparar una clase marcas quién viene y los ejercicios se adaptan a ellos.</p>
      ${g.plazas.map(editorPlaza).join('')}
      <button class="btn secundario" data-accion="alumno">+ Añadir alumno</button>
      ${g.plazas.length ? `<label class="opcion"><input type="checkbox" name="nivelAuto" ${g.nivelAuto ? 'checked' : ''}> <span>Calcular el nivel del grupo con los alumnos${auto ? `: ${NIVELES[g.nivel - 1].nombre.slice(4)} ${dificultad(g.nivel)}` : ''}</span></label>
      <p class="mute">Usa el nivel que más se repite y, si hay empate, el más bajo. Desmárcalo para elegir tú el nivel arriba.</p>` : ''}</section>
    <section class="tarjeta"><h3>Estructura de la clase</h3>
      <p class="mute">Los bloques que tendrán las clases de este grupo, en orden. Los de «Texto fijo» salen siempre igual; los demás se rellenan con ejercicios de tu base, sin repetir los de las últimas clases.</p>
      <label class="campo">Usar una estructura ya hecha (sustituye los bloques de abajo)<select name="plantilla"><option value="">Elegir…</option>${opciones(PLANTILLAS)}</select></label>
      <details class="ayuda"><summary>Qué lleva cada una</summary><div class="lista">${PLANTILLAS.map(resumenPlantilla).join('')}</div></details>
      ${g.estructura.map((b, i) => editorBloque(b, i, lista)).join('')}
      <button class="btn secundario" data-accion="anadir">+ Añadir bloque</button></section>
    <button class="btn grande" data-accion="guardar">Guardar grupo</button>
    <button class="btn secundario" data-accion="cancelar">Cancelar</button>`;
}

vistaEditarGrupo.entrar = () => { edicion = null; };
vistaEditarGrupo.cambio = ({ name, value, checked, dataset }) => {
  const g = edicion.grupo;
  if (name === 'nivelAuto') { g.nivelAuto = checked; return true; }
  if (name === 'plazaNivel') { g.plazas[dataset.plaza].nivel = Number(value); return true; }
  if (name === 'plazaEdad') { g.plazas[dataset.plaza].nino = value === 'nino'; return false; }
  if (dataset.bloque !== undefined) {
    const b = g.estructura[dataset.bloque];
    if (name !== 'origen') { b[name] = value.trim(); return false; }
    b.pestanas = value ? value.split('+') : [];
    return true;
  }
  if (name === 'plantilla') {
    if (value && confirm('¿Sustituir los bloques actuales por los de esta estructura?')) g.estructura = bloquesDe(value);
    return true;
  }
  if (name === 'tipo') {
    // Si no se ha tocado la estructura del tipo anterior, se pone la del nuevo.
    const intacta = JSON.stringify(g.estructura) === JSON.stringify(bloquesDe(g.tipo));
    g.tipo = value;
    if (intacta) g.estructura = bloquesDe(value);
    return intacta;
  }
  g[name] = ['dia', 'duracion', 'nivel'].includes(name) ? Number(value) : value.trim();
  return false;
};

vistaEditarGrupo.clic = async ({ dataset }, id) => {
  const g = edicion.grupo;
  if (dataset.subir) { const i = Number(dataset.subir); g.estructura.splice(i - 1, 0, ...g.estructura.splice(i, 1)); return true; }
  if (dataset.quitar) { g.estructura.splice(Number(dataset.quitar), 1); return true; }
  if (dataset.accion === 'alumno') { g.plazas.push(nuevaPlaza(g.plazas, g.nivel, g.tipo === 'ninos')); return true; }
  if (dataset.borrarPlaza) { g.plazas.splice(Number(dataset.borrarPlaza), 1); return true; }
  if (dataset.accion === 'anadir') { g.estructura.push({ titulo: '', pestanas: [], texto: '', clave: '' }); return true; }
  if (dataset.accion === 'cancelar') {
    edicion = null;
    location.hash = id === 'nuevo' ? '#/grupos' : `#/grupo/${id}`;
    return false;
  }
  if (!g.nombre) throw new Error('Ponle un nombre al grupo.');
  if (!g.hora) throw new Error('Falta la hora de inicio.');
  if (!(g.duracion >= 15 && g.duracion <= 300)) throw new Error('La duración tiene que estar entre 15 y 300 minutos.');
  if (!g.estructura.length) throw new Error('La clase necesita al menos un bloque.');
  const guardado = await guardarGrupo(g);
  edicion = null;
  location.hash = `#/grupo/${guardado.id}`;
  return false;
};
