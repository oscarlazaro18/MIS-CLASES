// Tema azul / noche / automático (noche si el sistema está en oscuro). Es una preferencia de este dispositivo, por eso no pasa por el repositorio.
// index.html aplica el tema guardado antes de pintar para que no parpadee (usa la misma clave).
const CLAVE = 'clasesPadel.tema';
export const TEMAS = [
  { id: 'azul', nombre: 'Azul' },
  { id: 'noche', nombre: 'Noche' },
  { id: 'auto', nombre: 'Automático' },
];

const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');
let tema = 'azul';
try { tema = TEMAS.find((t) => t.id === localStorage.getItem(CLAVE))?.id ?? 'azul'; } catch { /* sin almacenamiento */ }

const aplicar = () => { document.documentElement.dataset.tema = tema === 'auto' ? (sistemaOscuro.matches ? 'noche' : 'azul') : tema; };
sistemaOscuro.addEventListener('change', aplicar);

export const getTema = () => tema;
export function setTema(nuevo) {
  tema = nuevo;
  aplicar();
  try { localStorage.setItem(CLAVE, tema); } catch { /* modo privado: vale solo para esta visita */ }
}
