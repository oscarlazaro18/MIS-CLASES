import { getGrupos, getSesiones } from '../datos/repositorio.js';
import { inicioPeriodo, lunesDe, hoy, sumarDias } from '../fechas.js';
import { esc, filaSesion, opciones, casillas, titulo } from '../ui.js';

const PERIODOS = [{ id: 'semana', nombre: 'Esta semana' }, { id: 'mes', nombre: 'Este mes' }, { id: 'temporada', nombre: 'Esta temporada' }, { id: 'todo', nombre: 'Todo' }];
let periodo = 'temporada';
let grupoId = '';

/** Los golpes más repetidos: [['volea', 5], …] */
function masTrabajado(sesiones) {
  const cuenta = new Map();
  for (const s of sesiones) for (const g of new Set(s.bloques.flatMap((b) => b.golpes ?? []))) cuenta.set(g, (cuenta.get(g) ?? 0) + 1);
  return [...cuenta].sort((a, b) => b[1] - a[1]).slice(0, 6);
}

export async function vistaHistorial() {
  const [grupos, todas] = await Promise.all([getGrupos({ archivados: true }), getSesiones(grupoId)]);
  const desde = periodo === 'todo' ? '' : inicioPeriodo(periodo);
  // "Semana" es la actual completa; en los demás entra también lo ya preparado para más adelante.
  const hasta = periodo === 'semana' ? sumarDias(lunesDe(hoy()), 6) : '9999';
  const sesiones = todas.filter((s) => s.fecha >= desde && s.fecha <= hasta);
  const nombre = (id) => grupos.find((g) => g.id === id)?.nombre ?? 'Grupo eliminado';
  const ejercicios = new Set(sesiones.flatMap((s) => s.bloques.map((b) => b.ejercicioIdTexto).filter(Boolean)));
  const dato = (n, t) => `<div class="estadistica"><b>${n}</b><span>${t}</span></div>`;
  const golpes = masTrabajado(sesiones);
  return `
    ${titulo('Historial', 'Las clases que has guardado. Toca una para verla, corregirla o repetirla con otro grupo.')}
    ${casillas(PERIODOS, periodo, 'periodo')}
    <label class="campo">Grupo<select name="grupo"><option value="">Todos</option>${opciones(grupos, grupoId)}</select></label>
    <section class="estadisticas">${dato(sesiones.length, 'clases')}${dato(ejercicios.size, 'ejercicios distintos')}</section>
    ${golpes.length ? `<section class="tarjeta"><h3>Lo más trabajado</h3><p class="mute">En cuántas clases ha salido cada golpe.</p><div class="fila">${golpes.map(([g, n]) => `<span class="etiqueta">${esc(g)} · ${n}</span>`).join('')}</div></section>` : ''}
    ${sesiones.length ? `<section class="lista">${sesiones.map((s) => filaSesion(s, nombre(s.grupoId))).join('')}</section>`
    : '<p class="aviso">No hay clases guardadas en estas fechas.</p>'}`;
}

vistaHistorial.clic = ({ dataset }) => { periodo = dataset.periodo ?? periodo; };
vistaHistorial.cambio = ({ value }) => { grupoId = value; return true; };
