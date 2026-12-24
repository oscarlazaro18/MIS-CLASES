import { getObjetivos, guardarObjetivo } from '../datos/repositorio.js';
import { hoy, lunesDe, sumarDias } from '../fechas.js';
import { explicar } from '../objetivos.js';
import { esc, fechaCorta, titulo } from '../ui.js';

const RAPIDOS = ['Derecha y revés de fondo', 'Salida de pared', 'Globo', 'Volea', 'Bandeja', 'Remate', 'Saque y resto', 'Bajada de pared', 'Ataque', 'Defensa', 'Contraataque'];
let semana = null;
let texto = null; // null = lo guardado

export async function vistaObjetivo() {
  semana ??= lunesDe(hoy());
  const objetivos = await getObjetivos();
  const guardado = objetivos.find((o) => o.semana === semana)?.texto ?? '';
  const actual = texto ?? guardado;
  const distinto = actual !== guardado;
  return `
    ${titulo('Objetivo semanal', 'Lo que marca la escuela. Se aplica a todos los grupos, cada uno a su nivel.')}
    <section class="tarjeta">
      <h3>${semana === lunesDe(hoy()) ? 'Esta semana' : 'Semana'}: ${fechaCorta(semana)} – ${fechaCorta(sumarDias(semana, 6))}</h3>
      <div class="fila"><button class="btn secundario peq" data-mover="-7">← Anterior</button><button class="btn secundario peq" data-mover="7">Siguiente →</button></div>
      <label class="campo">Objetivo<input name="objetivo" maxlength="120" value="${esc(actual)}" placeholder="Derecha y revés de fondo"></label>
      <div class="fila">${RAPIDOS.map((r) => `<button class="pildora" data-rapido="${r}" aria-pressed="${r === actual}">${r}</button>`).join('')}</div>
      <p class="mute">${esc(explicar(actual))}</p>
      <button class="btn grande" data-accion="guardar">${distinto || !guardado ? 'Guardar objetivo' : 'Guardado ✓'}</button>
    </section>
    <section class="tarjeta"><h3>Semanas anteriores y próximas</h3>${objetivos.length
    ? `<ul class="lista">${objetivos.map((o) => `<li class="fila"><button class="btn secundario peq" data-semana="${o.semana}">${fechaCorta(o.semana)}</button><span>${esc(o.texto)}</span></li>`).join('')}</ul>`
    : '<p class="mute">Aún no has guardado ningún objetivo.</p>'}</section>`;
}

vistaObjetivo.entrar = () => { semana = null; texto = null; };
vistaObjetivo.cambio = (campo) => { texto = campo.value.trim(); return false; };
vistaObjetivo.clic = async ({ dataset }) => {
  if (dataset.rapido) { texto = dataset.rapido; return; }
  if (dataset.mover) { semana = sumarDias(semana, Number(dataset.mover)); texto = null; return; }
  if (dataset.semana) { semana = dataset.semana; texto = null; return; }
  if (texto !== null) await guardarObjetivo(semana, texto);
  texto = null;
};
