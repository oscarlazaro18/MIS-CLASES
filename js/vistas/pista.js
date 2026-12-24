// "En pista": la clase a pantalla completa. Se toca cada bloque al terminarlo y la pantalla no se apaga.
import { getGrupo, getHechos, getSesion, guardarHechos } from '../datos/repositorio.js';
import { abreviar } from '../texto-clase.js';
import { esc, titulo } from '../ui.js';

let bloqueo = null;
const enPista = () => location.hash.startsWith('#/pista/');
async function mantenerEncendida() {
  if (!enPista() || document.visibilityState !== 'visible' || (bloqueo && !bloqueo.released)) return;
  try {
    bloqueo = await navigator.wakeLock?.request('screen');
    if (!enPista()) bloqueo?.release();
  } catch { /* batería baja o navegador sin soporte */ }
}
document.addEventListener('visibilitychange', mantenerEncendida);
window.addEventListener('hashchange', () => { if (!enPista()) { bloqueo?.release(); bloqueo = null; } });

export async function vistaPista(id) {
  const [sesion, hechos] = await Promise.all([getSesion(id), getHechos(id)]);
  if (!sesion) return `${titulo('Clase no encontrada')}<a href="#/inicio">Volver a Hoy</a>`;
  const grupo = await getGrupo(sesion.grupoId);
  const ahora = sesion.bloques.findIndex((_, i) => !hechos.includes(i));
  mantenerEncendida();
  return `<div class="pista"><header><h2>${esc(grupo?.nombre ?? 'Clase')}</h2><a class="btn secundario peq" href="#/sesion/${esc(id)}">Salir</a></header>
    <ol>${sesion.bloques.map((b, i) => `<li class="${i === ahora ? 'ahora' : ''}"><button data-hecho="${i}" aria-pressed="${hechos.includes(i)}">
      ${b.titulo ? `<b>${esc(b.titulo)}</b>` : ''}<span>${esc(abreviar(b.texto))}</span>${b.material?.length ? `<small>Material: ${esc(b.material.join(', '))}</small>` : ''}</button></li>`).join('')}</ol></div>`;
}

vistaPista.clic = async ({ dataset }, id) => {
  const i = Number(dataset.hecho);
  const hechos = await getHechos(id);
  await guardarHechos(id, hechos.includes(i) ? hechos.filter((h) => h !== i) : [...hechos, i]);
};
