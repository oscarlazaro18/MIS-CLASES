// "En pista": la clase a pantalla completa. Se toca cada parte al terminarla, el reloj dice cuánto le queda a la actual y la pantalla no se apaga.
import { getGrupo, getPista, getSesion, guardarPista } from '../datos/repositorio.js';
import { abreviar } from '../texto-clase.js';
import { repartir } from '../tiempos.js';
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
window.addEventListener('hashchange', () => { if (!enPista()) { bloqueo?.release(); bloqueo = null; clearInterval(tictac); } });

let tictac = 0;
let avisado = null; // para vibrar una sola vez por parte

function reloj(desde, minutos) {
  const caja = document.getElementById('reloj');
  if (!caja) return;
  const quedan = Math.round(minutos * 60 - (Date.now() - desde) / 1000);
  const s = Math.abs(quedan);
  const texto = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  caja.textContent = quedan >= 0 ? `Quedan ${texto}` : `Te pasas ${texto}`;
  caja.classList.toggle('tarde', quedan < 0);
  if (quedan <= 0 && quedan > -5 && avisado !== desde) { avisado = desde; navigator.vibrate?.([300, 150, 300]); }
}

export async function vistaPista(id) {
  const [sesion, { hechos, desde }] = await Promise.all([getSesion(id), getPista(id)]);
  if (!sesion) return `${titulo('Clase no encontrada')}<a href="#/inicio">Volver a Hoy</a>`;
  const grupo = await getGrupo(sesion.grupoId);
  const minutos = repartir(sesion.bloques, grupo?.duracion ?? 60);
  const ahora = sesion.bloques.findIndex((_, i) => !hechos.includes(i));
  mantenerEncendida();
  clearInterval(tictac);
  if (ahora >= 0 && desde) {
    const tic = () => reloj(desde, minutos[ahora]);
    setTimeout(tic); // cuando ya esté pintado
    tictac = setInterval(tic, 1000);
  }
  const cabeza = (b, i) => `<b>${esc(b.titulo)}${b.titulo ? ' · ' : ''}${minutos[i]} min</b>`;
  return `<div class="pista"><header><h2>${esc(grupo?.nombre ?? 'Clase')}</h2><a class="btn secundario peq" href="#/sesion/${esc(id)}">Salir</a></header>
    <ol>${sesion.bloques.map((b, i) => `<li class="${i === ahora ? 'ahora' : ''}"><button data-hecho="${i}" aria-pressed="${hechos.includes(i)}">
      ${cabeza(b, i)}<span>${esc(abreviar(b.texto))}</span>${b.material?.length ? `<small>Material: ${esc(b.material.join(', '))}</small>` : ''}</button>${
      i !== ahora ? '' : desde ? '<p class="reloj" id="reloj" role="timer"></p>' : '<div class="reloj"><button class="btn oscuro" data-accion="empezar">Poner el reloj</button></div>'}</li>`).join('')}</ol>
    ${ahora < 0 ? '<p class="fin">Clase terminada.</p>' : '<p class="fin mute">Toca cada parte cuando la acabéis.</p>'}</div>`;
}

vistaPista.clic = async ({ dataset }, id) => {
  const { hechos, desde } = await getPista(id);
  if (dataset.accion === 'empezar') { await guardarPista(id, { hechos, desde: Date.now() }); return; }
  const i = Number(dataset.hecho);
  // Al pasar de parte, el reloj vuelve a empezar para la siguiente.
  const { bloques } = await getSesion(id);
  const primera = (h) => bloques.findIndex((_, j) => !h.includes(j));
  const nuevos = hechos.includes(i) ? hechos.filter((h) => h !== i) : [...hechos, i];
  await guardarPista(id, { hechos: nuevos, desde: desde && primera(nuevos) !== primera(hechos) ? Date.now() : desde });
};
