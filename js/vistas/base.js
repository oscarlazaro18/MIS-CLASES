import { getBase } from '../datos/repositorio.js';
import { dificultad, esc, etiquetaFase, fechaCorta, pildoras, titulo } from '../ui.js';

let activa = null;

function ejercicio(e) {
  return `<li class="ejercicio"><b>${esc(e.texto)}</b><div class="fila">${dificultad(e.dificultad)}${etiquetaFase(e.fase)}${
    e.etiquetas.ninos ? '<span class="etiqueta ninos">Niños</span>' : ''}</div>${
    e.notas ? `<p class="mute">${esc(e.notas)}</p>` : ''}</li>`;
}

function contenido(p) {
  const avisos = p.avisos.length
    ? `<div class="aviso">${p.avisos.map((a) => `<p>${esc(a)}</p>`).join('')}</div>` : '';
  if (p.ejercicios.length) return `${avisos}<ul class="lista">${p.ejercicios.map(ejercicio).join('')}</ul>`;
  const vacio = p.estado === 'sin-archivo' ? `Falta el archivo data/${p.archivo}.` : 'Esta pestaña no tiene ejercicios.';
  return avisos || `<p class="aviso">${esc(vacio)}</p>`;
}

export async function vistaBase() {
  const base = await getBase();
  const pestana = base.pestanas.find((p) => p.id === activa) ?? base.pestanas[0];
  return `
    ${titulo('Base de datos', `Base de datos actualizada el ${fechaCorta(base.actualizado)}. Se edita en tu Google Sheet; aquí solo se consulta.`)}
    <div class="fila">${pildoras(base.pestanas.map((p) => ({ id: p.id, nombre: p.nombre, extra: p.ejercicios.length })), pestana.id, 'pestana')}</div>
    <section class="lista">${contenido(pestana)}</section>`;
}

vistaBase.clic = (boton) => { activa = boton.dataset.pestana ?? activa; };
