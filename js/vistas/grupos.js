import { getGrupos } from '../datos/repositorio.js';
import { DIAS, diaSemana, horaFin, hoy } from '../fechas.js';
import { nombreTipo } from '../plantillas.js';
import { dificultad, esc, pildoras, titulo } from '../ui.js';

let diaActivo = null;

const franja = (g) => `
  <a class="franja" href="#/grupo/${esc(g.id)}"><span class="hora">${esc(g.hora)}<small>${horaFin(g)}</small></span>
    <span class="titulo"><b>${esc(g.nombre)}</b><span class="mute">${esc(nombreTipo(g.tipo))} · ${dificultad(g.nivel)}</span></span></a>`;

export async function vistaGrupos() {
  const todos = await getGrupos({ archivados: true });
  const activos = todos.filter((g) => !g.archivado).sort((a, b) => a.hora.localeCompare(b.hora));
  const archivados = todos.filter((g) => g.archivado);
  const dias = [...new Set(activos.map((g) => g.dia))].sort();
  // Por defecto, hoy o el siguiente día con clase.
  if (!dias.includes(diaActivo)) diaActivo = dias.find((d) => d >= diaSemana(hoy())) ?? dias[0] ?? null;

  return `
    ${titulo('Grupos', activos.length ? '' : 'Crea tu primer grupo para empezar a preparar clases.')}
    ${dias.length ? `<div class="fila">${pildoras(dias.map((d) => ({ id: d, nombre: DIAS[d - 1] })), diaActivo, 'dia')}</div>
      <section class="lista">${activos.filter((g) => g.dia === diaActivo).map(franja).join('')}</section>` : ''}
    <a class="btn grande" href="#/editar-grupo/nuevo">+ Nuevo grupo</a>
    ${archivados.length ? `<details><summary>Archivados (${archivados.length})</summary><div class="lista">${archivados.map(franja).join('')}</div></details>` : ''}`;
}

vistaGrupos.clic = (boton) => { diaActivo = Number(boton.dataset.dia) || diaActivo; };
