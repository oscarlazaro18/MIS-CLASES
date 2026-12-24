// Lectura y escritura en localStorage. Solo se usa dentro de js/datos.
const PREFIJO = 'clasesPadel.';

export function leer(clave, porDefecto) {
  let crudo = null;
  try {
    crudo = localStorage.getItem(PREFIJO + clave);
    return crudo === null ? porDefecto : JSON.parse(crudo);
  } catch (error) {
    console.error(`No se ha podido leer "${clave}"`, error);
    // Si el dato está dañado, se aparta una copia para que la próxima escritura no lo pise.
    try { if (crudo !== null) localStorage.setItem(`${PREFIJO}${clave}.danado`, crudo); } catch { /* sin espacio */ }
    return porDefecto;
  }
}

/** Lanza un Error con mensaje para el usuario si no se puede guardar. */
export function escribir(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
  } catch (error) {
    throw new Error('No se ha podido guardar en este navegador (sin espacio o en modo privado).', { cause: error });
  }
}
