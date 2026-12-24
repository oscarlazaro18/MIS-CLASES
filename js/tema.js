// Tema oscuro / claro / automático. Es una preferencia de este dispositivo, por eso no pasa por el repositorio.
// index.html aplica el tema guardado antes de pintar para que no parpadee (usa la misma clave).
const CLAVE = 'clasesPadel.tema';
export const TEMAS = [
  { id: 'oscuro', nombre: 'Oscuro' },
  { id: 'claro', nombre: 'Claro' },
  { id: 'auto', nombre: 'Automático' },
];

export const getTema = () => document.documentElement.dataset.tema;

export function setTema(tema) {
  document.documentElement.dataset.tema = tema;
  try { localStorage.setItem(CLAVE, tema); } catch { /* modo privado: vale solo para esta visita */ }
  document.dispatchEvent(new Event('tema'));
}

export function siguienteTema() {
  const i = TEMAS.findIndex((t) => t.id === getTema());
  setTema(TEMAS[(i + 1) % TEMAS.length].id);
}
