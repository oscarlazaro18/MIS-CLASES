// Formulario de grupo. `edicion` guarda lo escrito mientras se repinta; solo se guarda de verdad al pulsar "Guardar".
import { getBase, getGrupo, guardarGrupo } from '../datos/repositorio.js';
import { DIAS } from '../fechas.js';
import { bloquesDe, origenDe, origenes, PLANTILLAS, TIPOS } from '../plantillas.js';
import { esc, NIVELES, opciones, titulo } from '../ui.js';

let edicion = null;

const NUEVO = () => ({ nombre: '', dia: 1, hora: '17:00', duracion: 60, tipo: 'adultos', nivel: 1, estructura: bloquesDe('adultos'), notas: '', archivado: false });

function editorBloque(b, i, lista) {
  const campo = (nombre, etiqueta, valor, pista = '') =>
    `<label class="campo">${etiqueta}<input name="${nombre}" data-bloque="${i}" value="${esc(valor)}" placeholder="${pista}"></label>`;
  return `<div class="bloque">
    <label class="campo">Bloque ${i + 1}<select name="origen" data-bloque="${i}">${opciones(lista, origenDe(b))}</select></label>
    ${b.pestanas.length
    ? `${campo('titulo', 'Título', b.titulo, 'Carro, Situación…')}${campo('clave', 'Buscar siempre (opcional, en vez del objetivo)', b.clave, 'volea, set…')}`
    : `${campo('titulo', 'Título (opcional)', b.titulo)}${campo('texto', 'Texto', b.texto, 'Peloteo FF / FR')}`}
    <div class="fila"><button class="btn secundario peq" data-subir="${i}" ${i ? '' : 'disabled'}>↑ Subir</button>
      <button class="btn peligro peq" data-quitar="${i}">Quitar</button></div></div>`;
}

export async function vistaEditarGrupo(id) {
  if (edicion?.ruta !== id) {
    const grupo = id === 'nuevo' ? NUEVO() : await getGrupo(id);
    if (!grupo) return `${titulo('Grupo no encontrado')}<a href="#/grupos">Volver a Grupos</a>`;
    edicion = { ruta: id, grupo: structuredClone(grupo) };
  }
  const g = edicion.grupo;
  const lista = origenes((await getBase()).pestanas);
  return `
    ${titulo(id === 'nuevo' ? 'Nuevo grupo' : 'Editar grupo')}
    <section class="tarjeta campos">
      <label class="campo todo">Nombre<input name="nombre" maxlength="60" value="${esc(g.nombre)}" placeholder="Viernes niños"></label>
      <label class="campo">Día<select name="dia">${opciones(DIAS.map((nombre, i) => ({ id: i + 1, nombre })), g.dia)}</select></label>
      <label class="campo">Hora<input type="time" name="hora" value="${esc(g.hora)}"></label>
      <label class="campo">Duración (min)<input type="number" inputmode="numeric" name="duracion" min="15" max="300" step="5" value="${g.duracion}"></label>
      <label class="campo">Nivel<select name="nivel">${opciones(NIVELES, g.nivel)}</select></label>
      <label class="campo todo">Tipo de grupo<select name="tipo">${opciones(TIPOS, g.tipo)}</select></label>
      <label class="campo todo">Notas (sin nombres de alumnos)<textarea name="notas">${esc(g.notas)}</textarea></label>
    </section>
    <section class="tarjeta"><h3>Estructura de la clase</h3>
      <label class="campo">Cargar plantilla<select name="plantilla"><option value="">Elegir…</option>${opciones(PLANTILLAS)}</select></label>
      ${g.estructura.map((b, i) => editorBloque(b, i, lista)).join('')}
      <button class="btn secundario" data-accion="anadir">+ Añadir bloque</button></section>
    <button class="btn grande" data-accion="guardar">Guardar grupo</button>
    <button class="btn secundario" data-accion="cancelar">Cancelar</button>`;
}

vistaEditarGrupo.entrar = () => { edicion = null; };
vistaEditarGrupo.cambio = ({ name, value, dataset }) => {
  const g = edicion.grupo;
  if (dataset.bloque !== undefined) {
    const b = g.estructura[dataset.bloque];
    if (name !== 'origen') { b[name] = value.trim(); return false; }
    b.pestanas = value ? value.split('+') : [];
    return true;
  }
  if (name === 'plantilla') {
    if (value && confirm('¿Sustituir la estructura actual por la plantilla?')) g.estructura = bloquesDe(value);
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
