// =========================================================
// CuidaPatas — Configuración de Firebase
// =========================================================
// Reemplazá estos valores por los de TU proyecto de Firebase:
// Firebase Console → ⚙️ Configuración del proyecto → tus apps →
// app web (ícono </>) → "SDK setup and configuration" → "Config".
// Es un copiar y pegar, no hace falta saber programar.
// Instrucciones detalladas con capturas en README.md.
// =========================================================
export const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_PROYECTO.firebaseapp.com",
  projectId: "TU_PROYECTO",
  storageBucket: "TU_PROYECTO.appspot.com",
  messagingSenderId: "TU_SENDER_ID",
  appId: "TU_APP_ID",
};

// Se detecta automáticamente si ya pegaste tus datos reales.
// Mientras diga "TU_API_KEY" la app funciona en "modo vista previa"
// (guarda todo en el propio teléfono/navegador) para que puedas
// ver y probar todas las pantallas aunque Firebase todavía no
// esté conectado.
export const isFirebaseConfigured = firebaseConfig.apiKey !== "TU_API_KEY";
