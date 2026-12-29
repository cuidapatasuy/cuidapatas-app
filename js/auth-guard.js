// Protege páginas internas: si no hay sesión, vuelve al login.
import { getCurrentUser } from "./store.js";

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    window.location.replace("index.html");
    return null;
  }
  return user;
}
