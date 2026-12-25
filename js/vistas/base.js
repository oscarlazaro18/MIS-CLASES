// Consulta de la base de ejercicios. Solo se lee: se edita en el Google Sheet.
import { getBase } from '../datos/repositorio.js';
import { casillas, esc, fechaCorta, titulo } from '../ui.js';
import { buscador, nuevoFiltro, resultados } from './lista-ejercicios.js';

let activa = 'todas';
let filtro = nuevoFiltro();

function lista({ pestanas }) {
  const elegidas = pestanas.filter((p) => activa === 'todas' || p.id === activa);
  const ejercicios = elegidas.flatMap((p) => p.ejercicios.map((e) => ({ e, motivo: activa === 'todas' ? p.nombre : '' })));
  return ejercicios.length ? resultados(ejercicios, filtro) : '<p class="aviso">Todavía no hay ejercicios de este tipo.</p>';
}

export async function vistaBase() {
  const base = await getBase();
  const avisos = base.pestanas.flatMap((p) => p.avisos.map((a) => `${p.nombre}. ${a}`));
  const tipos = [{ id: 'todas', nombre: 'Todos' }, ...base.pestanas.map((p) => ({ id: p.id, nombre: p.nombre, extra: p.ejercicios.length }))];
  return `
    ${titulo('Ejercicios', `De aquí salen los ejercicios de tus clases. Se añaden y corrigen en el Google Sheet. Última actualización: ${fechaCorta(base.actualizado)}.`)}
    ${buscador(filtro)}
    <div class="campo">Tipo${casillas(tipos, activa, 'pestana')}</div>
    ${avisos.length ? `<details class="tarjeta"><summary>Cosas por revisar en el Sheet (${avisos.length})</summary>${avisos.map((a) => `<p>${esc(a)}</p>`).join('')}</details>` : ''}
    <section id="resultados" class="lista">${lista(base)}</section>`;
}

vistaBase.entrar = () => { activa = 'todas'; filtro = nuevoFiltro(); };
vistaBase.clic = ({ dataset }) => {
  if (dataset.pestana) activa = dataset.pestana;
  if (dataset.dificultad) filtro.dificultad = Number(dataset.dificultad);
};
vistaBase.escribir = async ({ value }) => {
  filtro.texto = value;
  document.getElementById('resultados').innerHTML = lista(await getBase());
};
