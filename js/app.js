// Arranque, cabecera y navegación por #/ruta.
import { getAjustes, getGrupos, getSesiones } from './datos/repositorio.js';
import { resumenSemanas } from './fechas.js';
import { getTema, siguienteTema, TEMAS } from './tema.js';
import { esc, icono } from './ui.js';
import { inicio } from './vistas/inicio.js';
import { vistaGrupos } from './vistas/grupos.js';
import { vistaGrupo } from './vistas/grupo.js';
import { vistaEditarGrupo } from './vistas/editar-grupo.js';
import { vistaGenerar } from './vistas/generar.js';
import { vistaHistorial } from './vistas/historial.js';
import { vistaSesion } from './vistas/sesion.js';
import { vistaEditarSesion } from './vistas/editar-sesion.js';
import { vistaObjetivo } from './vistas/objetivo.js';
import { vistaBase } from './vistas/base.js';
import { vistaAjustes } from './vistas/ajustes.js';
import { vistaEstilos } from './vistas/estilos.js';

// Una vista es una función async (parametro) => HTML, donde el parámetro es lo que va tras la ruta: #/grupo/ID.
// Puede tener .entrar(), al llegar a la sección (para empezar de cero), .clic(boton, parametro), que repinta salvo que devuelva false,
// y .cambio(campo, parametro), que solo repinta si devuelve true.
const VISTAS = {
  inicio,
  grupos: vistaGrupos,
  grupo: vistaGrupo,
  'editar-grupo': vistaEditarGrupo,
  generar: vistaGenerar,
  objetivo: vistaObjetivo,
  historial: vistaHistorial,
  sesion: vistaSesion,
  'editar-sesion': vistaEditarSesion,
  base: vistaBase,
  ajustes: vistaAjustes,
  estilos: vistaEstilos,
};
const PADRE = { grupo: 'grupos', 'editar-grupo': 'grupos', generar: 'grupos', sesion: 'historial', 'editar-sesion': 'historial', estilos: 'ajustes' }; // pestaña del menú que se marca
const MENU = [['inicio', 'Inicio'], ['grupos', 'Grupos'], ['objetivo', 'Objetivo semanal'], ['historial', 'Historial'], ['base', 'Base de datos'], ['ajustes', 'Ajustes']];

const $ = (id) => document.getElementById(id);
const partes = () => location.hash.replace(/^#\/?/, '').split('/');
const rutaActual = () => (Object.hasOwn(VISTAS, partes()[0]) ? partes()[0] : 'inicio');
const parametro = () => partes()[1] ?? '';

async function pintarCabecera() {
  const [grupos, { nombre }, sesiones] = await Promise.all([getGrupos(), getAjustes(), getSesiones()]);
  const semana = resumenSemanas(grupos, sesiones);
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
  try { html = await VISTAS[ruta](parametro()); } catch (error) {
    console.error(error);
    html = `<p class="aviso error">${esc(error.message)} Comprueba la conexión y recarga la página.</p>`;
  }
  if (mio !== turno) return; // se ha cambiado de sección mientras cargaba
  $('vista').innerHTML = html;
}

function pintarMenu() {
  const ruta = PADRE[rutaActual()] ?? rutaActual();
  $('menu').innerHTML = MENU.map(([id, nombre]) => `<a href="#/${id}"${id === ruta ? ' aria-current="page"' : ''}>${nombre}</a>`).join('');
  const activo = $('menu').querySelector('[aria-current]');
  if (activo) $('menu').scrollLeft = activo.offsetLeft - ($('menu').clientWidth - activo.offsetWidth) / 2;
}

$('vista').addEventListener('click', async (e) => {
  const boton = e.target.closest('button');
  const { clic } = VISTAS[rutaActual()];
  if (!boton || !clic) return;
  const [[clave, valor] = []] = Object.entries(boton.dataset);
  try { if (await clic(boton, parametro()) === false) return; } catch (error) { alert(error.message); return; }
  await pintarVista();
  if (clave) $('vista').querySelector(`[data-${clave}="${CSS.escape(valor)}"]`)?.focus();
});
$('vista').addEventListener('change', async (e) => {
  const { cambio } = VISTAS[rutaActual()];
  if (!cambio) return;
  try {
    const repintar = await cambio(e.target, parametro());
    await pintarCabecera();
    if (repintar === true) await pintarVista();
  } catch (error) { alert(error.message); }
});
document.addEventListener('tema', () => { pintarCabecera(); if (rutaActual() === 'ajustes') pintarVista(); });
window.addEventListener('hashchange', async () => {
  VISTAS[rutaActual()].entrar?.();
  pintarMenu();
  pintarCabecera();
  await pintarVista();
  scrollTo(0, 0);
  $('principal').focus({ preventScroll: true });
});

pintarCabecera();
pintarMenu();
pintarVista();

// Uso sin conexión, y pedir al navegador que no borre los datos por falta de espacio.
navigator.serviceWorker?.register('sw.js').catch((error) => console.warn('Sin modo sin conexión', error));
navigator.storage?.persist?.();
