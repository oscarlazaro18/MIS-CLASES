// Sincronización con Firebase. Los datos viven siempre en el aparato (sincronia.js); esto solo los sube y los baja.
// En la nube: usuarios/{uid}/datos/{ficha} = { clave, id, cambiado, borrado, valor, subido }.
import { escribir, leer } from './almacen.js';
import { CONFIG } from './nube-config.js';
import { confirmarSubidas, marcarLoAnterior, pendientes, recibir, vaciar } from './sincronia.js';

const LOTE = 100; // fichas por transacción
const MARGEN = 10 * 60 * 1000; // se repasan los últimos minutos, por si algo se subió a la vez
const REINTENTO = 30000;

let sdk = null; // promesa con { auth, db, A, F }
let usuario = null;
let dejarDeEscuchar = null;
let estado = 'fuera'; // fuera | conectando | al-dia | error
let error = '';
let subiendo = false;
let temporizador = 0;

export const hayNube = () => CONFIG !== null;
export const estaVinculada = () => hayNube() && leer('cuenta', null) !== null;
/** { estado, correo, error, pendientes } */
export const estadoNube = () => ({ estado, correo: usuario?.email ?? '', error, pendientes: pendientes().length });

function poner(nuevo, texto = '') {
  if (estado === nuevo && error === texto) return;
  estado = nuevo;
  error = texto;
  document.dispatchEvent(new Event('nube'));
}

function mensaje(e) {
  if (e.code === 'permission-denied') return 'Esta cuenta no tiene permiso para usar la nube.';
  if (e.code === 'resource-exhausted') return 'Se ha llegado al límite diario de la nube. Se pondrá al día más tarde.';
  if (['auth/configuration-not-found', 'auth/operation-not-allowed'].includes(e.code)) return 'Falta activar la entrada con Google en la consola de Firebase.';
  if (e.code === 'auth/unauthorized-domain') return `Falta autorizar ${location.hostname} en la consola de Firebase.`;
  if (e.code === 'auth/popup-blocked') return 'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes e inténtalo otra vez.';
  if (e.code === 'auth/network-request-failed') return 'No hay conexión.';
  return e.message;
}

async function cargar() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import('../vendor/firebase-app.js'), import('../vendor/firebase-auth.js'), import('../vendor/firebase-firestore.js'),
  ]);
  const app = initializeApp(CONFIG);
  const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
  auth.languageCode = 'es';
  const db = F.getFirestore(app);
  if (CONFIG.simulador) { // solo en las pruebas
    A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  A.onAuthStateChanged(auth, (u) => (u ? empezar(u) : parar()));
  return { auth, db, A, F };
}

/** Carga Firebase. Hay que llamarla antes de entrar(): si no, el navegador puede bloquear la ventana de Google. */
export function prepararNube() {
  sdk ??= cargar().catch((e) => { sdk = null; throw e; });
  return sdk;
}

export async function entrar() {
  const { auth, A } = await prepararNube();
  const proveedor = new A.GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: 'select_account' });
  try { await A.signInWithPopup(auth, proveedor, A.browserPopupRedirectResolver); } catch (e) {
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return;
    throw new Error(mensaje(e), { cause: e });
  }
}

export async function salir() {
  const { auth, A } = await prepararNube();
  await A.signOut(auth);
}

function parar() {
  dejarDeEscuchar?.();
  dejarDeEscuchar = null;
  clearTimeout(temporizador);
  usuario = null;
  poner('fuera');
}

async function empezar(u) {
  const cuenta = leer('cuenta', null);
  if (cuenta && cuenta !== u.uid) {
    const sinSubir = pendientes().length;
    if (!confirm(`En este aparato hay datos de otra cuenta. Se quitarán de aquí para enseñar los tuyos${sinSubir ? `, y ${sinSubir} cambios que no llegaron a subirse SE PERDERÁN` : '; siguen guardados en su cuenta'}. ¿Seguir?`)) { await salir(); return; }
    vaciar();
    escribir('bajadoHasta', 0);
    document.dispatchEvent(new Event('datos-recibidos'));
  }
  usuario = u;
  escribir('cuenta', u.uid);
  marcarLoAnterior();
  poner('conectando');
  await escuchar();
}

const coleccion = ({ F, db }) => F.collection(db, 'usuarios', usuario.uid, 'datos');

async function escuchar() {
  const s = await sdk;
  if (!usuario) return;
  const { F } = s;
  dejarDeEscuchar?.();
  const desde = F.Timestamp.fromMillis(Math.max(0, leer('bajadoHasta', 0) - MARGEN));
  dejarDeEscuchar = F.onSnapshot(F.query(coleccion(s), F.where('subido', '>', desde)), { includeMetadataChanges: true }, (foto) => {
    try {
      const nuevas = foto.docChanges().filter((c) => c.type !== 'removed').map((c) => c.doc.data());
      if (nuevas.length) {
        recibir(nuevas);
        escribir('bajadoHasta', Math.max(leer('bajadoHasta', 0), ...nuevas.map((d) => d.subido?.toMillis() ?? 0)));
      }
      if (foto.metadata.fromCache) poner('conectando'); else { poner('al-dia'); subir(); }
    } catch (e) { console.error(e); poner('error', e.message); }
  }, (e) => { // Firebase deja de escuchar tras un error
    console.error(e);
    dejarDeEscuchar = null;
    poner('error', mensaje(e));
    if (e.code !== 'permission-denied') programar(REINTENTO);
  });
}

function programar(espera) {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => (dejarDeEscuchar ? subir() : usuario && escuchar()), espera);
}

async function subir() {
  if (subiendo || !usuario || estado !== 'al-dia') return;
  const lote = pendientes().slice(0, LOTE);
  if (!lote.length) return;
  subiendo = true;
  let espera = 0;
  try {
    const s = await sdk;
    const { F, db } = s;
    const uid = usuario.uid;
    const refs = lote.map((f) => F.doc(coleccion(s), encodeURIComponent(f.ficha)));
    const masNuevas = await F.runTransaction(db, async (t) => {
      const fotos = await Promise.all(refs.map((r) => t.get(r)));
      const ganan = [];
      lote.forEach(({ clave, id, cambiado, borrado, valor }, i) => {
        if (fotos[i].exists() && fotos[i].data().cambiado >= cambiado) { ganan.push(fotos[i].data()); return; }
        // JSON quita los undefined, que Firestore no admite.
        t.set(refs[i], { clave, id, cambiado, borrado, valor: JSON.parse(JSON.stringify(valor)), subido: F.serverTimestamp() });
      });
      return ganan;
    });
    if (usuario?.uid !== uid) return; // se ha cambiado de cuenta mientras subía
    recibir(masNuevas);
    confirmarSubidas(lote);
    if (estado === 'al-dia') document.dispatchEvent(new Event('nube'));
  } catch (e) {
    console.warn('No se ha podido subir', e);
    espera = REINTENTO;
    if (['permission-denied', 'resource-exhausted', 'invalid-argument'].includes(e.code)) poner('error', mensaje(e));
  } finally { subiendo = false; }
  if (pendientes().length) programar(espera);
}

/** Al abrir la web: solo carga Firebase si este aparato ya tiene cuenta. */
export function arrancarNube() {
  if (!hayNube()) return;
  document.addEventListener('cambio-local', () => { if (usuario) programar(800); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') subir(); });
  window.addEventListener('online', () => { if (usuario) programar(500); });
  if (estaVinculada()) prepararNube().catch((e) => { console.error(e); poner('error', 'No se ha podido conectar con la nube.'); });
}
