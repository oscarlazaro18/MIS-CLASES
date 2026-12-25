// Buscador de ejercicios con su lista. Lo usan la base de datos y "Elegir de la lista".
import { buscar } from '../buscador.js';
import { casillas, dificultad, esc, etiquetaFase } from '../ui.js';

const DIFICULTADES = [{ id: 0, nombre: 'Todas' }, { id: 1, nombre: '●○○ Fácil' }, { id: 2, nombre: '●●○ Media' }, { id: 3, nombre: '●●● Difícil' }];

export const nuevoFiltro = () => ({ texto: '', dificultad: 0 });

export const buscador = (filtro) => `
  <label class="campo">Buscar<input type="search" name="buscar" value="${esc(filtro.texto)}" placeholder="volea, conos, globo…" autocomplete="off"></label>
  <div class="campo">Dificultad${casillas(DIFICULTADES, filtro.dificultad, 'dificultad', 145)}</div>`;

/** candidatos: [{ e, motivo?, extra? }]; extra = HTML debajo (botón de elegir…). */
export function resultados(candidatos, filtro, extra = () => '') {
  const pasan = new Set(buscar(candidatos.map((c) => c.e), filtro));
  const lista = candidatos.filter((c) => pasan.has(c.e));
  if (!lista.length) return '<p class="aviso">No hay ningún ejercicio así. Prueba con otra palabra o con otra dificultad.</p>';
  return `<p class="mute" role="status">${lista.length === 1 ? '1 ejercicio' : `${lista.length} ejercicios`}</p><ul class="lista">${lista.map((c) => `<li class="ejercicio"><b>${esc(c.e.texto)}</b>
    <div class="fila">${dificultad(c.e.dificultad)}${etiquetaFase(c.e.fase)}${c.e.etiquetas.ninos ? '<span class="etiqueta ninos">Niños</span>' : ''}${c.motivo ? `<span class="mute">${esc(c.motivo)}</span>` : ''}</div>${
    c.e.notas ? `<p class="mute">${esc(c.e.notas)}</p>` : ''}${extra(c)}</li>`).join('')}</ul>`;
}
