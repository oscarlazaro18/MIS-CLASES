// Arranque, cabecera y navegación por #/ruta.
import { getAjustes, getGrupos } from './datos/repositorio.js';
import { getTema, siguienteTema, TEMAS } from './tema.js';
import { esc, icono, titulo } from './ui.js';
import { inicio } from './vistas/inicio.js';
import { vistaBase } from './vistas/base.js';
import { vistaAjustes } from './vistas/ajustes.js';
import { vistaEstilos } from './vistas/estilos.js';

const pendiente = (nombre, paso) => async () =>
  `${titulo(nombre)}<p class="aviso">Esta sección llegará en el paso ${paso}.</p>`;

// Una vista es una función async que devuelve HTML; puede tener .clic(boton) y .cambio(campo).
const VISTAS = {
  inicio,
  grupos: pendiente('Grupos', '1c'),
  objetivo: pendiente('Objetivo semanal', '1d'),
  historial: pendiente('Historial', '1f'),
  base: vistaBase,
  ajustes: vistaAjustes,
  estilos: vistaEstilos,
};
const MENU = [['inicio', 'Inicio'], ['grupos', 'Grupos'], ['objetivo', 'Objetivo semanal'], ['historial', 'Historial'], ['base', 'Base de datos'], ['ajustes', 'Ajustes']];

const $ = (id) => document.getElementById(id);
const rutaActual = () => {
  const ruta = location.hash.replace(/^#\/?/, '');
  return Object.hasOwn(VISTAS, ruta) ? ruta : 'inicio';
};

async function pintarCabecera() {
  const [grupos, { nombre }] = await Promise.all([getGrupos(), getAjustes()]);
  const semana = { hechas: 0, total: grupos.length, racha: 0 }; // hechas y racha se calculan en 1f
  const vuelta = 2 * Math.PI * 16;
  const tema = TEMAS.find((t) => t.id === getTema());
  $('cabecera').innerHTML = `
    <a class="marca" href="#/inicio" aria-label="Clases de pádel, inicio"><span class="logo">${icono('pala')}</span><span><b>Clases de pádel</b><small>${nombre ? `¡Hola, ${esc(nombre)}!` : 'Prepara, guarda y repite menos'}</small></span></a>
    <div class="dato semana" title="Clases preparadas esta semana">
      <svg class="anillo" viewBox="0 0 40 40" aria-hidden="true"><circle class="pista" cx="20" cy="20" r="16"/><circle class="valor" cx="20" cy="20" r="16" stroke-dasharray="${(vuelta * semana.hechas) / (semana.total || 1)} ${vuelta}"/></svg>
      <span><b>${semana.hechas}/${semana.total}</b><small>esta semana</small></span></div>
    <div class="dato racha" title="Semanas seguidas con clases guardadas">${icono('llama')}<span><b>${semana.racha}</b><small>semanas</small></span></div>
    <button class="redondo" id="botonTema" aria-label="Tema: ${tema.nombre}. Cambiar" title="Tema: ${tema.nombre}">${icono(tema.id)}</button>
    <a class="usuario" href="#/ajustes" aria-label="Ajustes de usuario"><span class="avatar">${esc((nombre || 'E')[0].toUpperCase())}</span><span>${esc(nombre || 'Entrenador')}</span></a>`;
  $('botonTema').onclick = () => { siguienteTema(); $('botonTema').focus(); };
}

let turno = 0;
async function pintarVista() {
  const mio = ++turno;
  const ruta = rutaActual();
  let html;
  try { html = await VISTAS[ruta](); } catch (error) {
    console.error(error);
    html = `<p class="aviso error">${esc(error.message)} Comprueba la conexión y recarga la página.</p>`;
  }
  if (mio !== turno) return; // se ha cambiado de sección mientras cargaba
  $('vista').innerHTML = html;
}

function pintarMenu() {
  const ruta = rutaActual();
  $('menu').innerHTML = MENU.map(([id, nombre]) => `<a href="#/${id}"${id === ruta ? ' aria-current="page"' : ''}>${nombre}</a>`).join('');
  const activo = $('menu').querySelector('[aria-current]');
  if (activo) $('menu').scrollLeft = activo.offsetLeft - ($('menu').clientWidth - activo.offsetWidth) / 2;
}

$('vista').addEventListener('click', async (e) => {
  const boton = e.target.closest('button');
  const { clic } = VISTAS[rutaActual()];
  if (!boton || !clic) return;
  const [[clave, valor] = []] = Object.entries(boton.dataset);
  await clic(boton);
  await pintarVista();
  if (clave) $('vista').querySelector(`[data-${clave}="${CSS.escape(valor)}"]`)?.focus();
});
$('vista').addEventListener('change', async (e) => {
  const { cambio } = VISTAS[rutaActual()];
  if (!cambio) return;
  try { await cambio(e.target); await pintarCabecera(); } catch (error) { alert(error.message); }
});
document.addEventListener('tema', () => { pintarCabecera(); if (rutaActual() === 'ajustes') pintarVista(); });
window.addEventListener('hashchange', async () => {
  pintarMenu();
  await pintarVista();
  scrollTo(0, 0);
  $('principal').focus({ preventScroll: true });
});

pintarCabecera();
pintarMenu();
pintarVista();
