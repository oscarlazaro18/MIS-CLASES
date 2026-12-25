import { getObjetivos, guardarObjetivo } from '../datos/repositorio.js';
import { hoy, lunesDe, sumarDias } from '../fechas.js';
import { explicar, RAPIDOS } from '../objetivos.js';
import { casillas, esc, fechaCorta, titulo } from '../ui.js';

let semana = null;
let texto = null; // null = lo guardado

export async function vistaObjetivo() {
  semana ??= lunesDe(hoy());
  const objetivos = await getObjetivos();
  const guardado = objetivos.find((o) => o.semana === semana)?.texto ?? '';
  const actual = texto ?? guardado;
  const distinto = actual !== guardado;
  return `
    ${titulo('Objetivo semanal', 'Lo que toca trabajar esa semana en todos los grupos. Al preparar una clase ya saldrá puesto, con ejercicios del nivel de cada grupo.')}
    <section class="tarjeta">
      <h3>${semana === lunesDe(hoy()) ? 'Esta semana' : semana === sumarDias(lunesDe(hoy()), 7) ? 'La semana que viene' : 'Semana'}: del ${fechaCorta(semana).slice(0, 5)} al ${fechaCorta(sumarDias(semana, 6)).slice(0, 5)}</h3>
      <div class="fila"><button class="btn secundario peq" data-mover="-7">← Semana anterior</button><button class="btn secundario peq" data-mover="7">Semana siguiente →</button></div>
      ${casillas(RAPIDOS.map((r) => ({ id: r, nombre: r })), actual, 'rapido', 140)}
      <label class="campo">O escríbelo con tus palabras<input name="objetivo" maxlength="120" value="${esc(actual)}" placeholder="Volea y bandeja"></label>
      <p class="mute">${esc(explicar(actual))}</p>
      <button class="btn grande" data-accion="guardar">${distinto || !guardado ? 'Guardar objetivo' : 'Guardado ✓'}</button>
    </section>
    <section class="tarjeta"><h3>Objetivos guardados</h3>${objetivos.length
    ? `<ul class="lista">${objetivos.map((o) => `<li class="fila"><button class="btn secundario peq" data-semana="${o.semana}">${fechaCorta(o.semana)}</button><span>${esc(o.texto)}</span></li>`).join('')}</ul>`
    : '<p class="mute">Aún no has guardado ningún objetivo.</p>'}</section>`;
}

vistaObjetivo.entrar = () => { semana = null; texto = null; };
vistaObjetivo.cambio = (campo) => { texto = campo.value.trim(); return false; };
vistaObjetivo.clic = async ({ dataset }) => {
  if (dataset.rapido) { texto = dataset.rapido === texto ? '' : dataset.rapido; return; }
  if (dataset.mover) { semana = sumarDias(semana, Number(dataset.mover)); texto = null; return; }
  if (dataset.semana) { semana = dataset.semana; texto = null; return; }
  if (texto !== null) await guardarObjetivo(semana, texto);
  texto = null;
};
