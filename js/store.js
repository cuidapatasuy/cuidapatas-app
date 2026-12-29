// =========================================================
// CuidaPatas — Capa de datos
// Si Firebase está configurado, lee/escribe en Firestore/Auth.
// Si NO está configurado todavía, funciona en "modo vista previa":
// guarda todo en localStorage del navegador con datos de ejemplo,
// para poder recorrer la app completa antes de conectar el backend.
//
// IMPORTANTE sobre "modo vista previa" y el panel de administración:
// mientras Firebase no esté conectado, lo que cargue el panel de admin
// (promociones/servicios) sólo se guarda en el navegador de quien lo cargó
// — no lo ven otros usuarios todavía. Para que sea realmente compartido
// hay que completar el paso 3 del README (conectar Firebase).
// =========================================================
import { getFirebase, isFirebaseConfigured } from "./firebase.js";

const LS_KEY = "cuidapatas_preview_v1";

// Sólo esta cuenta ve y puede usar el panel de administración (Home).
export const ADMIN_EMAIL = "silvinabetarte_@outlook.com";
export function isAdmin(user) {
  return !!user && !!user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

const SEED = {
  user: null, // se completa al "iniciar sesión" en modo vista previa
  accountPaused: false,
  notifications: { home: true, adoptame: true, encontrame: true, cuenta: false },
  favorites: [],
  misMascotas: [],
  encontramePosts: [],
  reportes: [],
  pets: [
    {
      id: "p1",
      nombre: "Luna",
      edad: "1 año",
      sexo: "Hembra",
      tamano: "Mediano",
      ubicacion: "Montevideo",
      descripcion: "Cariñosa, leal y compañera. Le encanta jugar en el patio y dormir la siesta al sol.",
      refugio: "Refugio Patitas Felices",
      refugioEmail: "contacto@patitasfelices.uy",
      color: "coral",
    },
    {
      id: "p2",
      nombre: "Buddy",
      edad: "2 años",
      sexo: "Macho",
      tamano: "Grande",
      ubicacion: "Canelones",
      descripcion: "Labrador mestizo, muy activo. Ideal para una familia con jardín grande.",
      refugio: "Refugio Patitas Felices",
      refugioEmail: "contacto@patitasfelices.uy",
      color: "mint",
    },
    {
      id: "p3",
      nombre: "Michi",
      edad: "8 meses",
      sexo: "Hembra",
      tamano: "Pequeño",
      ubicacion: "Montevideo",
      descripcion: "Gatita muy jugetona, ya vacunada y esterilizada. Se lleva bien con otros gatos.",
      refugio: "Refugio Huellitas",
      refugioEmail: "adopciones@huellitas.uy",
      color: "navy",
    },
  ],
  // Promociones/campañas del carrusel de Home. A futuro: acuerdos con
  // veterinarias y comercios afines. Editable desde el panel de admin.
  campaigns: [
    { id: "c1", titulo: "Campaña de esterilización", subtitulo: "Noviembre — turnos limitados", color: "mint", activo: true, orden: 1 },
    { id: "c2", titulo: "Doná alimento este invierno", subtitulo: "Todo suma para los refugios", color: "coral", activo: true, orden: 2 },
    { id: "c3", titulo: "Jornada de vacunación gratuita", subtitulo: "Sábado en Parque Rodó", color: "navy", activo: true, orden: 3 },
  ],
  // Fila de servicios de Home. Editable desde el panel de admin.
  services: [
    { id: "s1", titulo: "Veterinarias Cercanas", subtitulo: "Encuentra atención médica", icono: "vet", activo: true, orden: 1 },
    { id: "s2", titulo: "Tiendas de Mascotas", subtitulo: "Todo lo que necesita tu compañero", icono: "shop", activo: true, orden: 2 },
    { id: "s3", titulo: "Peluquería Canina", subtitulo: "Servicios de estética y cuidado", icono: "groom", activo: true, orden: 3 },
    { id: "s4", titulo: "Parques y Espacios", subtitulo: "Lugares pet-friendly cerca de ti", icono: "park", activo: true, orden: 4 },
  ],
};

// Tips de cuidado para perros/gatos que se muestran en el carrusel de Home
// cuando no hay ninguna promoción activa cargada. Contenido curado
// (no se genera en vivo: una página estática sin servidor propio no puede
// llamar a una IA en tiempo real sin exponer una clave de API en el
// navegador de cada usuario, así que esto se arma como una lista fija que
// se puede ampliar fácilmente más adelante, incluso generándola con IA
// y pegándola acá).
const CARE_TIPS = [
  { titulo: "Agua fresca siempre", texto: "Revisá el bebedero de tu perro o gato al menos dos veces al día, sobre todo en días de calor.", color: "mint" },
  { titulo: "Paseos en las horas frescas", texto: "En verano, paseá a tu perro temprano a la mañana o al atardecer para cuidar sus patitas del asfalto caliente.", color: "coral" },
  { titulo: "Control anual al día", texto: "Un chequeo veterinario una vez al año ayuda a detectar a tiempo cualquier problema de salud.", color: "navy" },
  { titulo: "Gatos: arenero limpio", texto: "Limpiar el arenero todos los días evita infecciones urinarias y que tu gato deje de usarlo.", color: "mint" },
  { titulo: "Identificación siempre puesta", texto: "Un collar con chapa de identificación (o chip) multiplica las chances de reencontrar a tu mascota si se pierde.", color: "coral" },
];
export function getCareTips() {
  return CARE_TIPS;
}

function readLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw);
    // Completa con valores por defecto cualquier campo nuevo que se haya
    // agregado a SEED después de que este navegador ya tenía datos guardados.
    let changed = false;
    for (const key of Object.keys(SEED)) {
      if (!(key in parsed)) {
        parsed[key] = structuredClone(SEED[key]);
        changed = true;
      }
    }
    if (changed) writeLocal(parsed);
    return parsed;
  } catch {
    localStorage.setItem(LS_KEY, JSON.stringify(SEED));
    return structuredClone(SEED);
  }
}
function writeLocal(data) {
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}
function newLocalId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ---------- Sesión ----------
export async function getCurrentUser() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    return new Promise((resolve) => {
      const unsub = fb.onAuthStateChanged(fb.auth, (u) => {
        unsub();
        resolve(u ? { uid: u.uid, email: u.email } : null);
      });
    });
  }
  const data = readLocal();
  return data.user;
}

export async function login(email, password) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const cred = await fb.signInWithEmailAndPassword(fb.auth, email, password);
    return { uid: cred.user.uid, email: cred.user.email };
  }
  const data = readLocal();
  data.user = { uid: "demo-user", email };
  writeLocal(data);
  return data.user;
}

export async function signup(email, password) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const cred = await fb.createUserWithEmailAndPassword(fb.auth, email, password);
    return { uid: cred.user.uid, email: cred.user.email };
  }
  return login(email, password);
}

export async function logout() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.signOut(fb.auth);
    return;
  }
  const data = readLocal();
  data.user = null;
  writeLocal(data);
}

// Requisito obligatorio de Apple/Google (no solo cerrar sesión): el usuario
// debe poder eliminar su cuenta y sus datos por completo desde el perfil.
export async function deleteAccount() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (user) {
      // TODO (cuando se implemente el borrado del lado del servidor):
      // además de borrar el usuario de Auth, hay que borrar/anonimizar sus
      // documentos en Firestore (mascotas, publicaciones, mensajes) vía una
      // Cloud Function, no sólo del lado del cliente.
      await user.delete();
    }
    return;
  }
  localStorage.removeItem(LS_KEY);
}

// ---------- Notificaciones (punto rojo por sección) ----------
export async function getNotificationState() {
  const data = readLocal();
  return data.notifications;
}
export async function markSectionVisited(section) {
  const data = readLocal();
  data.notifications[section] = false;
  writeLocal(data);
}

// ---------- Adoptame ----------
export async function getPets(filters = {}) {
  const data = readLocal();
  return data.pets.filter((p) => {
    if (filters.tamano && filters.tamano !== "Todos" && p.tamano !== filters.tamano) return false;
    if (filters.sexo && filters.sexo !== "Todos" && p.sexo !== filters.sexo) return false;
    if (filters.ubicacion && filters.ubicacion !== "Todos" && p.ubicacion !== filters.ubicacion) return false;
    return true;
  });
}
export async function getFavorites() {
  const data = readLocal();
  return data.favorites;
}
export async function toggleFavorite(petId) {
  const data = readLocal();
  const idx = data.favorites.indexOf(petId);
  if (idx >= 0) data.favorites.splice(idx, 1);
  else data.favorites.push(petId);
  writeLocal(data);
  return data.favorites;
}

// ---------- Pausar cuenta ----------
// Distinto de eliminar cuenta: oculta temporalmente el perfil/publicaciones
// del usuario sin borrar sus datos; se puede reactivar en cualquier momento.
export async function isAccountPaused() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return false;
    const snap = await fb.getDoc(fb.doc(fb.db, "usuarios", user.uid));
    return snap.exists() ? !!snap.data().pausado : false;
  }
  const data = readLocal();
  return !!data.accountPaused;
}
export async function setAccountPaused(paused) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (user) {
      await fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { pausado: paused }, { merge: true });
    }
    return;
  }
  const data = readLocal();
  data.accountPaused = paused;
  writeLocal(data);
}

// =========================================================
// Home: promociones (campaigns) y servicios — editables desde admin.html
// =========================================================
function sortByOrden(arr) {
  return [...arr].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
}

export async function getCampaigns() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const q = fb.query(fb.collection(fb.db, "campaigns"), fb.where("activo", "==", true));
    const snap = await fb.getDocs(q);
    return sortByOrden(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  const data = readLocal();
  return sortByOrden(data.campaigns.filter((c) => c.activo));
}
export async function getAllCampaigns() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDocs(fb.collection(fb.db, "campaigns"));
    return sortByOrden(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  const data = readLocal();
  return sortByOrden(data.campaigns);
}
export async function addCampaign(c) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.addDoc(fb.collection(fb.db, "campaigns"), c);
    return;
  }
  const data = readLocal();
  data.campaigns.push({ id: newLocalId("c"), ...c });
  writeLocal(data);
}
export async function updateCampaign(id, patch) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.updateDoc(fb.doc(fb.db, "campaigns", id), patch);
    return;
  }
  const data = readLocal();
  const c = data.campaigns.find((x) => x.id === id);
  if (c) Object.assign(c, patch);
  writeLocal(data);
}
export async function deleteCampaign(id) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.deleteDoc(fb.doc(fb.db, "campaigns", id));
    return;
  }
  const data = readLocal();
  data.campaigns = data.campaigns.filter((x) => x.id !== id);
  writeLocal(data);
}

export async function getServices() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const q = fb.query(fb.collection(fb.db, "servicios"), fb.where("activo", "==", true));
    const snap = await fb.getDocs(q);
    return sortByOrden(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  const data = readLocal();
  return sortByOrden(data.services.filter((s) => s.activo));
}
export async function getAllServices() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDocs(fb.collection(fb.db, "servicios"));
    return sortByOrden(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  const data = readLocal();
  return sortByOrden(data.services);
}
export async function addService(s) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.addDoc(fb.collection(fb.db, "servicios"), s);
    return;
  }
  const data = readLocal();
  data.services.push({ id: newLocalId("s"), ...s });
  writeLocal(data);
}
export async function updateService(id, patch) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.updateDoc(fb.doc(fb.db, "servicios", id), patch);
    return;
  }
  const data = readLocal();
  const s = data.services.find((x) => x.id === id);
  if (s) Object.assign(s, patch);
  writeLocal(data);
}
export async function deleteService(id) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.deleteDoc(fb.doc(fb.db, "servicios", id));
    return;
  }
  const data = readLocal();
  data.services = data.services.filter((x) => x.id !== id);
  writeLocal(data);
}

// =========================================================
// Mis mascotas (perfil) + publicar/despublicar en Encuéntrame
// =========================================================
export async function getMisMascotas() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return [];
    const q = fb.query(fb.collection(fb.db, "mascotas"), fb.where("duenoUid", "==", user.uid));
    const snap = await fb.getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const data = readLocal();
  return data.misMascotas;
}

export async function addMascota(m) {
  const base = { ...m, estado: "en_casa", publicadaPerdida: false };
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    const ref = await fb.addDoc(fb.collection(fb.db, "mascotas"), { ...base, duenoUid: user.uid });
    return ref.id;
  }
  const data = readLocal();
  const id = newLocalId("m");
  data.misMascotas.push({ id, ...base });
  writeLocal(data);
  return id;
}

export async function updateMascota(id, patch) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.updateDoc(fb.doc(fb.db, "mascotas", id), patch);
    return;
  }
  const data = readLocal();
  const m = data.misMascotas.find((x) => x.id === id);
  if (m) Object.assign(m, patch);
  writeLocal(data);
}

export async function deleteMascota(id) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.deleteDoc(fb.doc(fb.db, "mascotas", id));
    return;
  }
  const data = readLocal();
  data.misMascotas = data.misMascotas.filter((x) => x.id !== id);
  writeLocal(data);
}

// Publicar una mascota propia como perdida en Encuéntrame, con un solo
// click/switch desde el perfil (según lo ya definido para el producto).
export async function publishLostPet(mascotaId, { zona, descripcion, caracteristicas, lat, lng } = {}) {
  const user = await getCurrentUser();
  const mascotas = await getMisMascotas();
  const mascota = mascotas.find((m) => m.id === mascotaId);
  if (!mascota) throw new Error("No se encontró la mascota");

  const post = {
    mascotaId,
    nombreMascota: mascota.nombre,
    especie: mascota.especie,
    edad: mascota.edad || "",
    caracteristicas: caracteristicas || mascota.caracteristicas || "",
    descripcion: descripcion || "",
    zona: zona || "",
    // Si el dueño ya registró la última ubicación de la mascota (ej. con su
    // "iTag"/rastreador o actualizándola a mano desde el perfil), la usamos
    // como punto de partida en el mapa en vez del centro de Montevideo.
    lat: typeof lat === "number" ? lat : (mascota.ultimaUbicacion?.lat ?? -34.9011),
    lng: typeof lng === "number" ? lng : (mascota.ultimaUbicacion?.lng ?? -56.1645),
    estado: "perdida",
    duenoUid: user?.uid,
    duenoEmail: user?.email,
    color: mascota.color || "coral",
    historialUbicaciones: [],
    fecha: new Date().toISOString(),
  };

  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    post.fecha = fb.serverTimestamp();
    const ref = await fb.addDoc(fb.collection(fb.db, "publicaciones_perdidas"), post);
    await fb.updateDoc(fb.doc(fb.db, "mascotas", mascotaId), { estado: "perdida", publicadaPerdida: true, publicacionId: ref.id });
    return ref.id;
  }

  const data = readLocal();
  const id = newLocalId("ep");
  data.encontramePosts.push({ id, ...post });
  const m = data.misMascotas.find((x) => x.id === mascotaId);
  if (m) { m.estado = "perdida"; m.publicadaPerdida = true; m.publicacionId = id; }
  writeLocal(data);
  return id;
}

// Cambiar el estado de una publicación (perdida -> encontrada) y de la
// mascota asociada. También sirve para "despublicar" si se decide ocultarla.
export async function setPostStatus(postId, estado) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDoc(fb.doc(fb.db, "publicaciones_perdidas", postId));
    await fb.updateDoc(fb.doc(fb.db, "publicaciones_perdidas", postId), { estado });
    if (snap.exists() && snap.data().mascotaId) {
      await fb.updateDoc(fb.doc(fb.db, "mascotas", snap.data().mascotaId), {
        estado,
        publicadaPerdida: estado === "perdida",
      });
    }
    return;
  }
  const data = readLocal();
  const post = data.encontramePosts.find((p) => p.id === postId);
  if (post) {
    post.estado = estado;
    const m = data.misMascotas.find((x) => x.id === post.mascotaId);
    if (m) { m.estado = estado; m.publicadaPerdida = estado === "perdida"; }
  }
  writeLocal(data);
}

// Agrega una actualización de ubicación aportada por la comunidad (quien
// cree haber visto a la mascota) al historial de la publicación.
export async function addLocationUpdate(postId, { lat, lng, comentario }) {
  const entry = { lat, lng, comentario: comentario || "", fecha: new Date().toISOString() };
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDoc(fb.doc(fb.db, "publicaciones_perdidas", postId));
    const historial = snap.exists() ? (snap.data().historialUbicaciones || []) : [];
    historial.push(entry);
    await fb.updateDoc(fb.doc(fb.db, "publicaciones_perdidas", postId), { historialUbicaciones: historial });
    return;
  }
  const data = readLocal();
  const post = data.encontramePosts.find((p) => p.id === postId);
  if (post) {
    post.historialUbicaciones = post.historialUbicaciones || [];
    post.historialUbicaciones.push(entry);
  }
  writeLocal(data);
}

export async function getEncontramePosts({ estado } = {}) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const col = fb.collection(fb.db, "publicaciones_perdidas");
    const q = estado ? fb.query(col, fb.where("estado", "==", estado)) : col;
    const snap = await fb.getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const data = readLocal();
  return data.encontramePosts.filter((p) => !estado || p.estado === estado);
}

// ---------- Moderación: reportar contenido ----------
// Requisito obligatorio de Apple (ver cuidapatas-plan-mvp.md): tiene que
// existir una forma de reportar una publicación.
export async function reportContent(targetId, motivo, tipo = "publicacion_encontrame") {
  const user = await getCurrentUser();
  const reporte = { tipo, targetId, motivo, reportadoPorUid: user?.uid, reportadoPorEmail: user?.email, fecha: new Date().toISOString() };
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    reporte.fecha = fb.serverTimestamp();
    await fb.addDoc(fb.collection(fb.db, "reportes"), reporte);
    return;
  }
  const data = readLocal();
  data.reportes.push({ id: newLocalId("r"), ...reporte });
  writeLocal(data);
}

export { isFirebaseConfigured };
