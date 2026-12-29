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
export const ADMIN_EMAIL = "cuidapatasuy@gmail.com";
export function isAdmin(user) {
  return !!user && !!user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

const SEED = {
  user: null, // se completa al "iniciar sesión" en modo vista previa
  accountPaused: false,
  // Requisito obligatorio de Apple/Google: poder bloquear a otro usuario
  // para dejar de ver su contenido (ver reglas en cuidapatas-plan-mvp.md).
  // Se guarda {uid, email} de cada bloqueado (el email es sólo para poder
  // mostrar la lista en "Cuenta"; no se usa para nada más).
  bloqueados: [],
  notifications: { home: true, adoptame: true, encontrame: true, cuenta: false },
  // Preferencias del usuario (menú hamburguesa → "Notificaciones y sonido").
  // Distinto de "notifications" de arriba (que es el punto rojo por
  // sección): esto es si la persona quiere recibir notificaciones/sonido
  // en general. Hoy no hay push ni sonido real conectado todavía (ver
  // evaluacion-v1.md), así que por ahora sólo se guarda la preferencia
  // para aplicarla cuando se conecte.
  notifPrefs: { notificaciones: true, sonido: true },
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
  // Directorio de veterinarias (sección "Veterinarias Cercanas" de Home).
  // Datos reales relevados de directorios públicos (patas.com.uy, 1122.com.uy,
  // guiavet.uy y sitios propios de cada clínica) a noviembre/diciembre 2026.
  // Es un punto de partida: no es exhaustivo para las 19 departamentos
  // todavía. La fundadora puede agregar, corregir o borrar entradas desde
  // el panel de administración (admin.html) sin tocar código.
  veterinarias: [
    { id: "v1", nombre: "Agroveterinaria San Roque", departamento: "Montevideo", direccion: "Bulevar Aparicio Saravia 4638", telefono: "", sitioWeb: "", horario: "" },
    { id: "v2", nombre: "Arambillete Dos Santos", departamento: "Montevideo", direccion: "Perú 601", telefono: "+598 2682 0225", sitioWeb: "", horario: "" },
    { id: "v3", nombre: "Veterinaria Capurro", departamento: "Montevideo", direccion: "Uruguayana 3487", telefono: "+598 99 028 228", sitioWeb: "", horario: "" },
    { id: "v4", nombre: "Ciudad Aventura Pet Shop", departamento: "Montevideo", direccion: "Av. José Pedro Varela 3237", telefono: "+598 2486 1339", sitioWeb: "", horario: "" },
    { id: "v5", nombre: "Clínica Veterinaria Agatha", departamento: "Montevideo", direccion: "Paysandú 1075", telefono: "+598 2902 6495", sitioWeb: "", horario: "" },
    { id: "v6", nombre: "Clínica Veterinaria Millán", departamento: "Montevideo", direccion: "Av. Millán 3396", telefono: "+598 2200 2912", sitioWeb: "", horario: "" },
    { id: "v7", nombre: "Veterinaria Concepción", departamento: "Montevideo", direccion: "Av. General Rivera 4721", telefono: "+598 2619 1517", sitioWeb: "", horario: "" },
    { id: "v8", nombre: "Corazón Azul", departamento: "Montevideo", direccion: "Alicante 2000", telefono: "+598 2480 5356", sitioWeb: "", horario: "" },
    { id: "v9", nombre: "D+Cotas", departamento: "Montevideo", direccion: "25 de Mayo", telefono: "+598 2916 6921", sitioWeb: "", horario: "" },
    { id: "v10", nombre: "Dr. Daniel Rossi", departamento: "Montevideo", direccion: "Luis de la Torre 880", telefono: "+598 2710 0077", sitioWeb: "", horario: "" },
    { id: "v11", nombre: "Dra. Patricia Infante", departamento: "Montevideo", direccion: "Av. Luis Alberto de Herrera 1611", telefono: "+598 99 884 216", sitioWeb: "", horario: "" },
    { id: "v12", nombre: "Veterinaria Encina", departamento: "Montevideo", direccion: "Durazno 1650", telefono: "+598 2411 0979", sitioWeb: "", horario: "" },
    { id: "v13", nombre: "La Clínica", departamento: "Montevideo", direccion: "", telefono: "+598 2628 7135", sitioWeb: "", horario: "" },
    { id: "v14", nombre: "Veterinaria La Hacienda", departamento: "Montevideo", direccion: "Av. Luis Alberto de Herrera 1557", telefono: "+598 2622 6219", sitioWeb: "", horario: "" },
    { id: "v15", nombre: "La Mascota", departamento: "Montevideo", direccion: "Simón Bolívar 1161", telefono: "+598 2709 3002", sitioWeb: "", horario: "" },
    { id: "v16", nombre: "La Mascota y su Contexto", departamento: "Montevideo", direccion: "Av. Brasil 2807", telefono: "+598 2707 6252", sitioWeb: "", horario: "" },
    { id: "v17", nombre: "Latidos", departamento: "Montevideo", direccion: "Ruperto Pérez Martínez 1099", telefono: "+598 2307 5331", sitioWeb: "", horario: "" },
    { id: "v18", nombre: "Veterinaria Lola", departamento: "Montevideo", direccion: "Mercedes 908", telefono: "+598 2900 8761", sitioWeb: "", horario: "" },
    { id: "v19", nombre: "Perro Berro", departamento: "Montevideo", direccion: "Pedro Francisco Berro 1339", telefono: "+598 2706 4643", sitioWeb: "", horario: "" },
    { id: "v20", nombre: "Pet Móvil", departamento: "Montevideo", direccion: "Magariños Cervantes 2154", telefono: "+598 2486 6789", sitioWeb: "", horario: "" },
    { id: "v21", nombre: "Veterinaria Piccioli", departamento: "Montevideo", direccion: "Av. 8 de Octubre 4720", telefono: "+598 2513 2836", sitioWeb: "", horario: "" },
    { id: "v22", nombre: "Quirón II", departamento: "Montevideo", direccion: "Av. Mariscal Francisco Solano López 1428", telefono: "+598 2613 0443", sitioWeb: "", horario: "" },
    { id: "v23", nombre: "Shopping Vet", departamento: "Montevideo", direccion: "Av. Luis Alberto de Herrera 3303", telefono: "+598 2628 4111", sitioWeb: "", horario: "" },
    { id: "v24", nombre: "SIPET", departamento: "Montevideo", direccion: "Av. General San Martín 3153", telefono: "+598 2204 0607", sitioWeb: "", horario: "" },
    { id: "v25", nombre: "Veterinaria Totoral", departamento: "Montevideo", direccion: "Av. Agraciada 3641", telefono: "+598 2306 0524", sitioWeb: "", horario: "" },
    { id: "v26", nombre: "Veterinaria Azul", departamento: "Montevideo", direccion: "Av. Millán 4317", telefono: "+598 2309 9634", sitioWeb: "", horario: "" },
    { id: "v27", nombre: "Veterinaria Carapé", departamento: "Montevideo", direccion: "Ana Monterroso de Lavalleja 2050", telefono: "+598 2400 9851", sitioWeb: "", horario: "" },
    { id: "v28", nombre: "Veterinaria Colas y Patas", departamento: "Montevideo", direccion: "Bulevar José Batlle y Ordóñez", telefono: "+598 91 239 328", sitioWeb: "", horario: "" },
    { id: "v29", nombre: "Veterinaria La Choza", departamento: "Montevideo", direccion: "Av. Millán", telefono: "+598 2202 6931", sitioWeb: "", horario: "" },
    { id: "v30", nombre: "Veterinaria Las Garzas", departamento: "Montevideo", direccion: "Goes 2403", telefono: "+598 2401 4343", sitioWeb: "", horario: "" },
    { id: "v31", nombre: "Veterinaria Nueva Italia", departamento: "Montevideo", direccion: "Av. Italia", telefono: "+598 2507 9000", sitioWeb: "", horario: "" },
    { id: "v32", nombre: "Veterinaria Río", departamento: "Montevideo", direccion: "Av. General Eugenio Garzón", telefono: "+598 2320 9826", sitioWeb: "", horario: "" },
    { id: "v33", nombre: "Clínica Veterinaria El Rastro", departamento: "Montevideo", direccion: "Av. Libertador Brigadier Gral. Lavalleja 1630", telefono: "", sitioWeb: "", horario: "" },
    { id: "v34", nombre: "Clínica Veterinaria Pocitos", departamento: "Montevideo", direccion: "Ramón Masini 3340", telefono: "", sitioWeb: "", horario: "" },
    { id: "v35", nombre: "Puntovet", departamento: "Montevideo", direccion: "Juan María Pérez 2906", telefono: "", sitioWeb: "", horario: "" },
    { id: "v36", nombre: "Veterinaria La Pastora", departamento: "Maldonado", direccion: "Av. Italia esq. Rimas, Punta del Este", telefono: "+598 4249 5599", sitioWeb: "https://veterinarialapastora.com.uy/", horario: "Lunes a sábado 10:00–19:00 (domingo solo emergencias)" },
    { id: "v37", nombre: "Veterinaria Maldonado", departamento: "Maldonado", direccion: "Maldonado", telefono: "+598 4223 1017", sitioWeb: "", horario: "" },
    { id: "v38", nombre: "Veterinaria Aiguá", departamento: "Maldonado", direccion: "Av. Aiguá", telefono: "", sitioWeb: "", horario: "" },
    { id: "v39", nombre: "Consultorio Veterinario Dr. Monterroso", departamento: "Maldonado", direccion: "", telefono: "", sitioWeb: "", horario: "" },
    { id: "v40", nombre: "Veterinaria Parada 5", departamento: "Maldonado", direccion: "", telefono: "", sitioWeb: "", horario: "" },
    { id: "v41", nombre: "Agro Barraca Los Orientales", departamento: "Tacuarembó", direccion: "José Pedro Varela 278, Tacuarembó", telefono: "", sitioWeb: "", horario: "" },
    { id: "v42", nombre: "Clínica y Acuario Mundo de Mascotas", departamento: "Tacuarembó", direccion: "Varela 278 esq. 25 de Agosto, Tacuarembó", telefono: "+598 99 955 445", sitioWeb: "", horario: "Urgencias las 24 hs" },
    { id: "v43", nombre: "Veterinaria Meirelles", departamento: "Tacuarembó", direccion: "18 de Julio 355 bis, Tacuarembó", telefono: "", sitioWeb: "", horario: "" },
    { id: "v44", nombre: "Veterinaria Artigas", departamento: "Salto", direccion: "Artigas 1599, Salto", telefono: "+598 92 505 154", sitioWeb: "", horario: "Urgencias" },
    { id: "v45", nombre: "Veterinaria Amancia", departamento: "Salto", direccion: "Intendente Orestes Lanza 619, Salto", telefono: "", sitioWeb: "", horario: "Emergencias las 24 hs" },
    { id: "v46", nombre: "Clínica Veterinaria El Nogal", departamento: "Salto", direccion: "Joaquín Suárez 1481, Salto", telefono: "+598 99 059 252", sitioWeb: "", horario: "Urgencias en atención clínica" },
    { id: "v47", nombre: "Huellitas Clínica Veterinaria", departamento: "Paysandú", direccion: "José Pedro Varela 675, Paysandú", telefono: "+598 99 800 170", sitioWeb: "", horario: "Urgencias las 24 hs" },
    { id: "v48", nombre: "Agroveterinaria Animalitos", departamento: "Paysandú", direccion: "Sarandí 1583, Paysandú", telefono: "", sitioWeb: "", horario: "Servicio mutual y urgencias" },
    { id: "v49", nombre: "Veterinaria Mi Mascota", departamento: "Paysandú", direccion: "Leandro Gómez 1163, Paysandú", telefono: "", sitioWeb: "", horario: "" },
    { id: "v50", nombre: "Clínica Veterinaria La Pituca", departamento: "Rivera", direccion: "Faustino Carámbula 1071, Rivera", telefono: "", sitioWeb: "", horario: "Peluquería canina con transporte" },
    { id: "v51", nombre: "Veterinaria El Rastro", departamento: "Rivera", direccion: "Guido Machado Brum 2476 esq. José Serafín García, Rivera", telefono: "", sitioWeb: "", horario: "" },
    { id: "v52", nombre: "Servicio Veterinario Fernando de los Santos", departamento: "Artigas", direccion: "Prof. Aníbal Alvez, Artigas", telefono: "", sitioWeb: "", horario: "Urgencias las 24 hs" },
    { id: "v53", nombre: "Guazunambí", departamento: "Cerro Largo", direccion: "Colón 629, Melo", telefono: "", sitioWeb: "", horario: "" },
    { id: "v54", nombre: "Veterinaria La Plaza", departamento: "Treinta y Tres", direccion: "Lavalleja esq. Juan A. 1464, Treinta y Tres", telefono: "", sitioWeb: "", horario: "" },
  ],
  // Mapa de parques, plazas y playas pet-friendly (sección "Parques y
  // Espacios" de Home). Relevado de fuentes públicas (Intendencia de
  // Montevideo, entrepatas.uy, notas de prensa sobre playas habilitadas
  // para mascotas). Las coordenadas son aproximadas (centro de la zona, no
  // un punto exacto): sirven para ubicar el pin en el mapa y se pueden
  // afinar más adelante desde el panel de administración.
  espacios: [
    { id: "e1", nombre: "Parque Rodó", tipo: "parque", departamento: "Montevideo", zona: "Barrio Parque Rodó", lat: -34.9113, lng: -56.1627, descripcion: "Parque histórico junto a la rambla, con lago y espacios verdes amplios para pasear." },
    { id: "e2", nombre: "Parque Batlle", tipo: "parque", departamento: "Montevideo", zona: "Barrio Parque Batlle, frente al Estadio Centenario", lat: -34.8958, lng: -56.1517, descripcion: "Uno de los parques más grandes de Montevideo, con grandes extensiones de césped." },
    { id: "e3", nombre: "Parque Capurro", zona: "Barrio Capurro", tipo: "parque", departamento: "Montevideo", lat: -34.8958, lng: -56.2068, descripcion: "Parque costero sobre la bahía, con área de juegos y caminerías." },
    { id: "e4", nombre: "Parque del Prado", tipo: "parque", departamento: "Montevideo", zona: "Barrio Prado", lat: -34.8733, lng: -56.1963, descripcion: "Uno de los pulmones verdes más grandes de la ciudad, con el Rosedal y amplias zonas arboladas." },
    { id: "e5", nombre: "Parque Rivera", tipo: "parque", departamento: "Montevideo", zona: "Malvín Norte", lat: -34.8711, lng: -56.1264, descripcion: "Parque de barrio con espacios abiertos, ideal para paseos cortos." },
    { id: "e6", nombre: "Parque Canino Rambla de Punta Carretas", tipo: "parque", departamento: "Montevideo", zona: "Rambla de Punta Carretas", lat: -34.9173, lng: -56.1538, descripcion: "Espacio habilitado por la Intendencia de Montevideo para que los perros puedan estar sueltos." },
    { id: "e7", nombre: "Playa Miramar", tipo: "playa", departamento: "Montevideo", zona: "Acceso por Rambla hacia el Arroyo Carrasco", lat: -34.9020, lng: -56.0730, descripcion: "Playa habilitada para pasear con mascotas (fuera de las zonas de baño)." },
    { id: "e8", nombre: "Puerto del Buceo", tipo: "playa", departamento: "Montevideo", zona: "Barrio Buceo", lat: -34.9115, lng: -56.1304, descripcion: "Zona costera pet-friendly cerca del puerto deportivo." },
    { id: "e9", nombre: "Playa Mansa", tipo: "playa", departamento: "Maldonado", zona: "Punta del Este, entre paradas 39 y 40", lat: -34.9608, lng: -54.9500, descripcion: "Sector habilitado para mascotas en la Playa Mansa de Punta del Este." },
    { id: "e10", nombre: "Playa Brava", tipo: "playa", departamento: "Maldonado", zona: "Punta del Este, entre paradas 25, 26 y 27", lat: -34.9679, lng: -54.9333, descripcion: "Sector habilitado para mascotas en la Playa Brava de Punta del Este." },
    { id: "e11", nombre: "Balneario Buenos Aires", tipo: "playa", departamento: "Maldonado", zona: "Entre calle 13 y calle 20", lat: -34.8167, lng: -55.0167, descripcion: "Playa pet-friendly sobre la costa de Maldonado." },
    { id: "e12", nombre: "Piriápolis", tipo: "playa", departamento: "Maldonado", zona: "Rambla de los Argentinos, entre Av. Artigas y Julián Laguna", lat: -34.8669, lng: -55.2535, descripcion: "Tramo de playa habilitado para mascotas en Piriápolis." },
    { id: "e13", nombre: "La Paloma — Playa del Faro", tipo: "playa", departamento: "Rocha", zona: "Sector del faro y frente a Plaza España", lat: -34.6333, lng: -54.1667, descripcion: "Playa pet-friendly en La Paloma." },
    { id: "e14", nombre: "La Pedrera", tipo: "playa", departamento: "Rocha", zona: "Playa de rocas entre Playa del Barco y el desplayado", lat: -34.6167, lng: -54.1167, descripcion: "Playa rocosa habilitada para mascotas." },
    { id: "e15", nombre: "Playa La Aguada", tipo: "playa", departamento: "Rocha", zona: "Zona conocida como El Muralloncito", lat: -34.5700, lng: -54.2300, descripcion: "Playa pet-friendly en la zona de La Aguada." },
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

// Etiquetas precargadas para promociones/campañas (carrusel de Home), igual
// a la etiqueta "💡 Tip de cuidado" que ya mostraban los tips de cuidado.
// Única fuente: admin.html las usa para armar el desplegable y home.html
// para mostrar el texto correcto en cada tarjeta del carrusel.
export const CAMPAIGN_TAGS = [
  { value: "", label: "Sin etiqueta" },
  { value: "tips", label: "💡 Tip" },
  { value: "info", label: "ℹ️ Info" },
  { value: "promo", label: "🏷️ Promo" },
  { value: "novedad", label: "📣 Novedad" },
];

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
// Alcance acotado a propósito (ver evaluacion-v1.md): hoy sólo Encuéntrame
// tiene un disparador real y conectado a Firebase — se enciende cuando
// alguien más suma un avistamiento ("Creo que la vi") a una publicación tuya
// desde la última vez que entraste a Encuéntrame. Home, Adoptame y Cuenta
// todavía no tienen definido qué cuenta como "novedad", así que quedan
// apagados en vez de mostrar un punto rojo que no significa nada real.
// Devuelve la lista concreta de avistamientos nuevos (no sólo si hay o no
// hay): uno por cada aporte de la comunidad a una publicación tuya desde tu
// última visita a Encuéntrame. La usa tanto el punto rojo (le alcanza con
// el largo de la lista) como el desplegable de la campanita (necesita el
// detalle de cada uno: de qué mascota, qué dice, cuándo).
export async function getEncontrameNotificationItems() {
  if (!isFirebaseConfigured) return [];
  const fb = await getFirebase();
  const user = fb.auth.currentUser;
  if (!user) return [];
  const userSnap = await fb.getDoc(fb.doc(fb.db, "usuarios", user.uid));
  const ultimaVisita = userSnap.exists() ? userSnap.data().ultimaVisitaEncontrame : null;
  const q = fb.query(fb.collection(fb.db, "publicaciones_perdidas"), fb.where("duenoUid", "==", user.uid));
  const postsSnap = await fb.getDocs(q);
  const items = [];
  postsSnap.forEach((d) => {
    const post = d.data();
    const historial = post.historialUbicaciones || [];
    historial.forEach((h) => {
      if (h.autorUid !== user.uid && (!ultimaVisita || new Date(h.fecha) > new Date(ultimaVisita))) {
        items.push({
          postId: d.id,
          nombreMascota: post.nombreMascota || "tu mascota",
          comentario: h.comentario || "Nuevo avistamiento",
          fecha: h.fecha,
        });
      }
    });
  });
  items.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  return items;
}

export async function getNotificationState() {
  if (isFirebaseConfigured) {
    const items = await getEncontrameNotificationItems();
    return { home: false, adoptame: false, encontrame: items.length > 0, cuenta: false };
  }
  const data = readLocal();
  return data.notifications;
}
export async function markSectionVisited(section) {
  if (isFirebaseConfigured) {
    if (section === "encontrame") {
      const fb = await getFirebase();
      const user = fb.auth.currentUser;
      if (user) {
        await fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { ultimaVisitaEncontrame: new Date().toISOString() }, { merge: true });
      }
    }
    // Home, Adoptame y Cuenta: sin disparador real todavía, nada que marcar.
    return;
  }
  const data = readLocal();
  data.notifications[section] = false;
  writeLocal(data);
}

// ---------- Preferencias: notificaciones y sonido (menú hamburguesa) ----------
export async function getNotifPrefs() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return { notificaciones: true, sonido: true };
    const snap = await fb.getDoc(fb.doc(fb.db, "usuarios", user.uid));
    const data = snap.exists() ? snap.data() : {};
    return { notificaciones: data.notifPrefs?.notificaciones ?? true, sonido: data.notifPrefs?.sonido ?? true };
  }
  const data = readLocal();
  return data.notifPrefs || { notificaciones: true, sonido: true };
}
export async function setNotifPrefs(prefs) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (user) {
      await fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { notifPrefs: prefs }, { merge: true });
    }
    return;
  }
  const data = readLocal();
  data.notifPrefs = prefs;
  writeLocal(data);
}

// ---------- Fotos de mascotas (Storage) ----------
// Redimensiona y comprime una foto en el navegador ANTES de subirla, para
// que tanto la subida como la carga posterior sean rápidas incluso con
// muchos usuarios: máximo 1200px de lado más largo y calidad JPEG ~0.8
// (una foto de celular que pesa varios MB suele quedar en 150-300 KB).
export function comprimirFoto(file, { maxDim = 1200, calidad = 0.8 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo procesar la imagen"))),
        "image/jpeg",
        calidad
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer el archivo como imagen"));
    };
    img.src = url;
  });
}

// Sube una foto ya comprimida a Firebase Storage y devuelve su URL pública
// de descarga. `path` es la ruta completa dentro del bucket, ej:
// `mascotas/${uid}/${mascotaId}/0.jpg` o `mascotas_adopcion/${id}/0.jpg`
// (ver storage.rules: cada carpeta tiene sus propios permisos).
export async function subirFotoMascota(path, blob) {
  const fb = await getFirebase();
  const ref = fb.ref(fb.storage, path);
  await fb.uploadBytes(ref, blob, { contentType: "image/jpeg" });
  return fb.getDownloadURL(ref);
}

// Borra una foto de Storage a partir de su URL de descarga. Si ya no existe
// (por ejemplo, se borró dos veces) no corta el flujo: no había nada que
// borrar.
export async function borrarFotoMascota(url) {
  if (!url) return;
  try {
    const fb = await getFirebase();
    const ref = fb.ref(fb.storage, url);
    await fb.deleteObject(ref);
  } catch (err) {
    console.warn("No se pudo borrar una foto anterior (puede que ya no exista):", err);
  }
}

// ---------- Adoptame ----------
// Antes esto era 100% de ejemplo (SEED.pets), sin ninguna base de datos
// real: ahora, con Firebase conectado, lee/escribe en la colección
// "mascotas_adopcion" (las carga la fundadora desde admin.html, igual que
// veterinarias y espacios — los refugios todavía no tienen login propio).
export async function getPets(filters = {}) {
  let list;
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const q = fb.query(fb.collection(fb.db, "mascotas_adopcion"), fb.where("activo", "==", true));
    const snap = await fb.getDocs(q);
    list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    list = readLocal().pets;
  }
  return list.filter((p) => {
    if (filters.tamano && filters.tamano !== "Todos" && p.tamano !== filters.tamano) return false;
    if (filters.sexo && filters.sexo !== "Todos" && p.sexo !== filters.sexo) return false;
    if (filters.ubicacion && filters.ubicacion !== "Todos" && p.ubicacion !== filters.ubicacion) return false;
    return true;
  });
}
// Para admin.html: trae también las inactivas, para poder reactivarlas.
export async function getAllPets() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDocs(fb.collection(fb.db, "mascotas_adopcion"));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return readLocal().pets;
}
export async function addPet(p) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const ref = await fb.addDoc(fb.collection(fb.db, "mascotas_adopcion"), p);
    return ref.id;
  }
  const data = readLocal();
  const id = newLocalId("ap");
  data.pets.push({ id, ...p });
  writeLocal(data);
  return id;
}
export async function updatePet(id, patch) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.updateDoc(fb.doc(fb.db, "mascotas_adopcion", id), patch);
    return;
  }
  const data = readLocal();
  const p = data.pets.find((x) => x.id === id);
  if (p) Object.assign(p, patch);
  writeLocal(data);
}
export async function deletePet(id) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.deleteDoc(fb.doc(fb.db, "mascotas_adopcion", id));
    return;
  }
  const data = readLocal();
  data.pets = data.pets.filter((x) => x.id !== id);
  writeLocal(data);
}

// Favoritos de Adoptame: antes sólo en localStorage (se perdían al cambiar
// de dispositivo). Ahora, con Firebase conectado, se guardan en el perfil
// del usuario para que lo acompañen donde inicie sesión.
export async function getFavorites() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return [];
    const snap = await fb.getDoc(fb.doc(fb.db, "usuarios", user.uid));
    return snap.exists() ? snap.data().favoritos || [] : [];
  }
  const data = readLocal();
  return data.favorites;
}
export async function toggleFavorite(petId) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return [];
    const actuales = await getFavorites();
    const yaEsta = actuales.includes(petId);
    await fb.setDoc(
      fb.doc(fb.db, "usuarios", user.uid),
      { favoritos: yaEsta ? fb.arrayRemove(petId) : fb.arrayUnion(petId) },
      { merge: true }
    );
    return yaEsta ? actuales.filter((x) => x !== petId) : [...actuales, petId];
  }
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

// ---------- Bloquear usuarios ----------
// Requisito obligatorio de Apple/Google para apps con contenido/contacto
// entre usuarios (ver "Requisito no negociable" en cuidapatas-plan-mvp.md).
// Hoy se puede bloquear a quien sumó una actualización de ubicación
// ("Mis pasos") en una publicación de Encuéntrame; una vez bloqueado, sus
// aportes dejan de verse para quien lo bloqueó (no se le avisa al
// bloqueado, y puede seguir usando la app con normalidad).
export async function getBlockedUsers() {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return [];
    const snap = await fb.getDoc(fb.doc(fb.db, "usuarios", user.uid));
    return snap.exists() ? snap.data().bloqueados || [] : [];
  }
  const data = readLocal();
  return data.bloqueados || [];
}
export async function isUserBlocked(uid) {
  if (!uid) return false;
  const blocked = await getBlockedUsers();
  return blocked.some((b) => b.uid === uid);
}
export async function blockUser({ uid, email }) {
  if (!uid) return;
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return;
    await fb.setDoc(
      fb.doc(fb.db, "usuarios", user.uid),
      { bloqueados: fb.arrayUnion({ uid, email: email || "" }) },
      { merge: true }
    );
    return;
  }
  const data = readLocal();
  data.bloqueados = data.bloqueados || [];
  if (!data.bloqueados.some((b) => b.uid === uid)) {
    data.bloqueados.push({ uid, email: email || "" });
  }
  writeLocal(data);
}
export async function unblockUser(uid) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const user = fb.auth.currentUser;
    if (!user) return;
    const blocked = await getBlockedUsers();
    const entry = blocked.find((b) => b.uid === uid);
    if (entry) {
      await fb.setDoc(
        fb.doc(fb.db, "usuarios", user.uid),
        { bloqueados: fb.arrayRemove(entry) },
        { merge: true }
      );
    }
    return;
  }
  const data = readLocal();
  data.bloqueados = (data.bloqueados || []).filter((b) => b.uid !== uid);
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
// Directorio de veterinarias (página veterinarias.html, accesible desde
// Home > "Veterinarias Cercanas") y mapa de espacios pet-friendly (página
// parques.html, accesible desde Home > "Parques y Espacios"). Mismo
// patrón que campaigns/servicios: editable desde admin.html.
// =========================================================
function sortByNombre(arr) {
  return [...arr].sort((a, b) => (a.nombre || "").localeCompare(b.nombre || "", "es"));
}

export async function getVeterinarias({ departamento } = {}) {
  let list;
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDocs(fb.collection(fb.db, "veterinarias"));
    list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    list = readLocal().veterinarias;
  }
  if (departamento && departamento !== "Todos") {
    list = list.filter((v) => v.departamento === departamento);
  }
  return sortByNombre(list);
}
export async function addVeterinaria(v) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.addDoc(fb.collection(fb.db, "veterinarias"), v);
    return;
  }
  const data = readLocal();
  data.veterinarias.push({ id: newLocalId("v"), ...v });
  writeLocal(data);
}
export async function updateVeterinaria(id, patch) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.updateDoc(fb.doc(fb.db, "veterinarias", id), patch);
    return;
  }
  const data = readLocal();
  const v = data.veterinarias.find((x) => x.id === id);
  if (v) Object.assign(v, patch);
  writeLocal(data);
}
export async function deleteVeterinaria(id) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.deleteDoc(fb.doc(fb.db, "veterinarias", id));
    return;
  }
  const data = readLocal();
  data.veterinarias = data.veterinarias.filter((x) => x.id !== id);
  writeLocal(data);
}

export async function getEspacios({ departamento } = {}) {
  let list;
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const snap = await fb.getDocs(fb.collection(fb.db, "espacios"));
    list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    list = readLocal().espacios;
  }
  if (departamento && departamento !== "Todos") {
    list = list.filter((e) => e.departamento === departamento);
  }
  return sortByNombre(list);
}
export async function addEspacio(e) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.addDoc(fb.collection(fb.db, "espacios"), e);
    return;
  }
  const data = readLocal();
  data.espacios.push({ id: newLocalId("e"), ...e });
  writeLocal(data);
}
export async function updateEspacio(id, patch) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.updateDoc(fb.doc(fb.db, "espacios", id), patch);
    return;
  }
  const data = readLocal();
  const e = data.espacios.find((x) => x.id === id);
  if (e) Object.assign(e, patch);
  writeLocal(data);
}
export async function deleteEspacio(id) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    await fb.deleteDoc(fb.doc(fb.db, "espacios", id));
    return;
  }
  const data = readLocal();
  data.espacios = data.espacios.filter((x) => x.id !== id);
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
    color: mascota.color || "navy",
    // Se copian las fotos ya cargadas en el perfil de la mascota (ver
    // cuenta.html): así la publicación muestra foto real aunque el dueño
    // después edite o borre fotos de su perfil.
    fotos: mascota.fotos || [],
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
  // Se guarda quién hizo el aporte (autorUid/autorEmail) para poder
  // bloquearlo más adelante si hace falta (ver "Bloquear usuarios" más
  // abajo) y para que el dueño de la publicación sepa quién escribió qué.
  const user = await getCurrentUser();
  const entry = {
    lat,
    lng,
    comentario: comentario || "",
    fecha: new Date().toISOString(),
    autorUid: user?.uid || null,
    autorEmail: user?.email || "",
  };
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

// ---------- AI Check: análisis preventivo de fotos ----------
// Nunca sustituye una visita veterinaria (ver disclaimer en ai-check.html).
// Por privacidad, la foto NO se guarda en ningún lado: se manda a la
// función de backend (Cloud Function "analizarMascota", ver
// functions/index.js), se analiza, y sólo el texto del resultado vuelve
// al navegador. Nada queda persistido en Firestore/Storage.
export async function analizarFotoMascota({ fotoBase64, mascotaNombre, mascotaEspecie }) {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const callable = fb.httpsCallable(fb.functions, "analizarMascota");
    const res = await callable({ fotoBase64, mascotaNombre: mascotaNombre || "", mascotaEspecie: mascotaEspecie || "" });
    return res.data; // { resultado: string }
  }
  // Modo vista previa (sin Firebase conectado todavía): no hay backend real
  // que llame a la IA, así que mostramos un resultado de ejemplo para que
  // se pueda probar la pantalla — se marca claramente como demo en la UI.
  await new Promise((r) => setTimeout(r, 1400));
  return {
    resultado:
      "Resultado de ejemplo (demo): no se detectaron irregularidades evidentes en la imagen. " +
      "Este es un resultado de prueba — cuando conectemos Firebase y la función de IA, acá vas a ver el análisis real.",
    demo: true,
  };
}

export { isFirebaseConfigured };
