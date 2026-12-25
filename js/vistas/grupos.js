import { getGrupos } from '../datos/repositorio.js';
import { DIAS, diaSemana, horaFin, hoy } from '../fechas.js';
import { nombreTipo } from '../plantillas.js';
import { casillas, esc, nivel, titulo } from '../ui.js';

let diaActivo = null;

const fila = (g) => `
  <a class="linea" href="#/grupo/${esc(g.id)}"><span class="hora">${esc(g.hora)}<small>${horaFin(g)}</small></span>
    <span class="titulo"><b>${esc(g.nombre)}</b><span class="mute">${esc(nombreTipo(g.tipo))} · ${nivel(g.nivel)}</span></span></a>`;

export async function vistaGrupos() {
  const todos = await getGrupos({ archivados: true });
  const activos = todos.filter((g) => !g.archivado).sort((a, b) => a.hora.localeCompare(b.hora));
  const archivados = todos.filter((g) => g.archivado);
  const dias = [...new Set(activos.map((g) => g.dia))].sort();
  // Por defecto, hoy o el siguiente día con clase.
  if (!dias.includes(diaActivo)) diaActivo = dias.find((d) => d >= diaSemana(hoy())) ?? dias[0] ?? null;

  return `
    ${titulo('Grupos', 'Las personas a las que das clase. Cada grupo se crea una vez; toca uno para preparar su clase de la semana.')}
    ${dias.length ? `${casillas(dias.map((d) => ({ id: d, nombre: DIAS[d - 1] })), diaActivo, 'dia')}
      <section class="lista">${activos.filter((g) => g.dia === diaActivo).map(fila).join('')}</section>` : ''}
    <a class="btn grande" href="#/editar-grupo/nuevo">+ Nuevo grupo</a>
    ${archivados.length ? `<details><summary>Archivados (${archivados.length})</summary><div class="lista">${archivados.map(fila).join('')}</div></details>` : ''}`;
}

vistaGrupos.clic = (boton) => { diaActivo = Number(boton.dataset.dia) || diaActivo; };
