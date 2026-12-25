// Arranque, menú y navegación por #/ruta.
import { arrancarNube } from './datos/repositorio.js';
import './tema.js';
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
import { vistaMas } from './vistas/mas.js';
import { vistaPista } from './vistas/pista.js';
import { vistaRepetir } from './vistas/repetir.js';
import { vistaSemana } from './vistas/semana.js';

// Una vista es una función async (parametro) => HTML, donde el parámetro es lo que va tras la ruta: #/grupo/ID.
// Puede tener .entrar(), al llegar a la sección (para empezar de cero), .clic(boton, parametro), que repinta salvo que devuelva false
// (si devuelve un selector, además baja hasta ahí), .cambio(campo, parametro), que solo repinta si devuelve true, y .escribir(campo), a cada tecla.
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
  mas: vistaMas,
  pista: vistaPista,
  repetir: vistaRepetir,
  semana: vistaSemana,
};
const PADRE = { grupo: 'grupos', 'editar-grupo': 'grupos', generar: 'grupos', sesion: 'historial', 'editar-sesion': 'historial', repetir: 'historial', semana: 'inicio' }; // sección del menú que se marca
// En el móvil, Ejercicios y Ajustes van dentro de "Más"; en el ordenador salen en la barra lateral.
const MENU = [['inicio', 'Hoy', 'hoy'], ['grupos', 'Grupos', 'grupos'], ['objetivo', 'Objetivo', 'objetivo'], ['historial', 'Historial', 'historial'],
  ['base', 'Ejercicios', 'base', 'solo-pc'], ['ajustes', 'Ajustes', 'ajustes', 'solo-pc'], ['mas', 'Más', 'mas', 'solo-movil']];

const $ = (id) => document.getElementById(id);
const partes = () => location.hash.replace(/^#\/?/, '').split('/');
const rutaActual = () => (Object.hasOwn(VISTAS, partes()[0]) ? partes()[0] : 'inicio');
const parametro = () => partes()[1] ?? '';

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
  document.body.dataset.ruta = rutaActual();
  const marcada = (id) => id === ruta || (id === 'mas' && ['base', 'ajustes'].includes(ruta));
  $('menu').innerHTML = `<span class="nombre">Clases de pádel</span>${MENU.map(([id, nombre, ico, clase = '']) =>
    `<a class="${clase}" href="#/${id}"${marcada(id) ? ' aria-current="page"' : ''}>${icono(ico)}${nombre}</a>`).join('')}`;
}

$('vista').addEventListener('click', async (e) => {
  const boton = e.target.closest('button');
  const { clic } = VISTAS[rutaActual()];
  if (!boton || !clic) return;
  const [[clave, valor] = []] = Object.entries(boton.dataset);
  let hecho;
  try { hecho = await clic(boton, parametro()); } catch (error) { alert(error.message); return; }
  if (hecho === false) return;
  await pintarVista();
  if (typeof hecho === 'string') { $('vista').querySelector(hecho)?.scrollIntoView({ block: 'center' }); return; }
  if (clave) $('vista').querySelector(`[data-${clave}="${CSS.escape(valor)}"]`)?.focus();
});
$('vista').addEventListener('change', async (e) => {
  const { cambio } = VISTAS[rutaActual()];
  if (!cambio) return;
  try {
    if (await cambio(e.target, parametro()) === true) await pintarVista();
  } catch (error) { alert(error.message); }
});
$('vista').addEventListener('input', (e) => VISTAS[rutaActual()].escribir?.(e.target));
window.addEventListener('hashchange', async () => {
  VISTAS[rutaActual()].entrar?.();
  pintarMenu();
  await pintarVista();
  scrollTo(0, 0);
  $('principal').focus({ preventScroll: true });
});

// Han llegado cambios de otro aparato. No se repinta si se está escribiendo o editando: se perdería lo que hay a medias.
const alLlegar = () => {
  const escribiendo = $('vista').contains(document.activeElement) && document.activeElement.matches('input, textarea, select');
  if (!escribiendo && !rutaActual().startsWith('editar-')) pintarVista();
};
document.addEventListener('datos-recibidos', alLlegar);
document.addEventListener('nube', () => { if (['ajustes', 'inicio'].includes(rutaActual())) alLlegar(); });

pintarMenu();
pintarVista();
arrancarNube();

// Uso sin conexión, y pedir al navegador que no borre los datos por falta de espacio.
navigator.serviceWorker?.register('sw.js').catch((error) => console.warn('Sin modo sin conexión', error));
navigator.storage?.persist?.();
