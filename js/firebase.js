// =========================================================
// CuidaPatas — Inicialización de Firebase (SDK modular vía CDN,
// sin necesidad de npm/build). Si Firebase todavía no está
// configurado (ver firebase-config.js) esta capa queda inactiva
// y el resto de la app usa el "modo vista previa" (store.js).
// =========================================================
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

let app = null;
let auth = null;
let db = null;
let storage = null;
let functionsInstance = null;
let fns = {}; // funciones puntuales de auth/firestore, cargadas sólo si hace falta

export async function getFirebase() {
  if (!isFirebaseConfigured) return null;
  if (app) return { app, auth, db, storage, functions: functionsInstance, ...fns };

  const [{ initializeApp }, authMod, fsMod, storageMod, functionsMod] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js"),
    // Sólo se usa por ahora para AI Check (ver js/store.js:analizarFotoMascota).
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js"),
  ]);

  app = initializeApp(firebaseConfig);
  auth = authMod.getAuth(app);
  db = fsMod.getFirestore(app);
  storage = storageMod.getStorage(app);
  // Región "southamerica-east1" (São Paulo): la más cercana a Uruguay entre
  // las disponibles para Cloud Functions. Si el proyecto de Firebase se
  // despliega en otra región, hay que actualizar esto para que coincida.
  functionsInstance = functionsMod.getFunctions(app, "southamerica-east1");

  fns = {
    createUserWithEmailAndPassword: authMod.createUserWithEmailAndPassword,
    signInWithEmailAndPassword: authMod.signInWithEmailAndPassword,
    signOut: authMod.signOut,
    onAuthStateChanged: authMod.onAuthStateChanged,
    sendPasswordResetEmail: authMod.sendPasswordResetEmail,
    doc: fsMod.doc,
    getDoc: fsMod.getDoc,
    setDoc: fsMod.setDoc,
    addDoc: fsMod.addDoc,
    updateDoc: fsMod.updateDoc,
    deleteDoc: fsMod.deleteDoc,
    collection: fsMod.collection,
    query: fsMod.query,
    where: fsMod.where,
    orderBy: fsMod.orderBy,
    onSnapshot: fsMod.onSnapshot,
    getDocs: fsMod.getDocs,
    serverTimestamp: fsMod.serverTimestamp,
    arrayUnion: fsMod.arrayUnion,
    arrayRemove: fsMod.arrayRemove,
    ref: storageMod.ref,
    uploadBytes: storageMod.uploadBytes,
    getDownloadURL: storageMod.getDownloadURL,
    deleteObject: storageMod.deleteObject,
    httpsCallable: functionsMod.httpsCallable,
  };

  return { app, auth, db, storage, functions: functionsInstance, ...fns };
}

export { isFirebaseConfigured };
