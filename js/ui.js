// =========================================================
// CuidaPatas — UI compartida: barra superior, nav inferior,
// toast y helpers de popup. Se usa en todas las pantallas para
// no duplicar markup y mantener consistencia visual.
// =========================================================
import { getNotificationState, markSectionVisited } from "./store.js";

const NAV_ITEMS = [
  { key: "home", label: "Inicio", href: "home.html", icon: iconHome },
  { key: "adoptame", label: "Adoptame", href: "adoptame.html", icon: iconHeart },
  { key: "encontrame", label: "Encuéntrame", href: "encontrame.html", icon: iconPin },
  { key: "cuenta", label: "Cuenta", href: "cuenta.html", icon: iconPaw },
];

function iconHome(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="${active ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/></svg>`;
}
function iconHeart(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="${active ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M12.1 20.3 4.6 13c-2-2-2-5.2 0-7.1 2-2 5.2-2 7.1.2 2-2.2 5.2-2.2 7.1-.2 2 2 2 5.1 0 7.1l-7.1 7.3Z"/></svg>`;
}
function iconPin(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 11 7.5-7.5a2 2 0 0 1 2.8 0L21 11l-3 1-2 7-4-4-4 4-2-7-3-1Z" fill="${active ? "currentColor" : "none"}"/></svg>`;
}
function iconPaw() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="7" r="2"/><circle cx="11" cy="4.5" r="2"/><circle cx="16" cy="5.5" r="2"/><circle cx="20" cy="9.5" r="2"/><path d="M12 10c-4 0-7 3-7 6.2 0 2 1.6 3.3 3.5 3.3 1.2 0 1.8-.5 3.5-.5s2.3.5 3.5.5c1.9 0 3.5-1.3 3.5-3.3C19 13 16 10 12 10Z"/></svg>`;
}

export async function renderTopbar({ avatarUrl } = {}) {
  const el = document.getElementById("cp-topbar");
  if (!el) return;
  el.classList.add("cp-topbar");
  el.innerHTML = `
    <button class="cp-topbar__menu-btn" aria-label="Menú">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
    </button>
    <div class="cp-topbar__logo"><span class="navy">Cuida</span><span class="coral">Patas</span></div>
    <div class="cp-topbar__right">
      <a class="cp-bell" href="cuenta.html" aria-label="Notificaciones">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>
        <span class="cp-dot" id="cp-bell-dot"></span>
      </a>
      <a href="cuenta.html">
        <img class="cp-avatar" src="${avatarUrl || "icons/icon-192.png"}" alt="Perfil" />
      </a>
    </div>
  `;
  const notif = await getNotificationState();
  const anyUnread = Object.values(notif).some(Boolean);
  document.getElementById("cp-bell-dot")?.classList.toggle("is-visible", anyUnread);
}

export async function renderBottomNav(activeKey) {
  const el = document.getElementById("cp-nav");
  if (!el) return;
  el.classList.add("cp-nav");

  // activeKey es opcional: en pantallas que no son ninguna de las 4
  // secciones principales (ej. veterinarias.html, parques.html) el nav se
  // muestra igual, como acceso directo, pero sin marcar ninguna como activa.
  const isKnownSection = NAV_ITEMS.some((item) => item.key === activeKey);

  // Al visitar una sección, se apaga su propio punto rojo (regla confirmada:
  // el punto es binario y se resetea al entrar a esa sección). Sólo aplica
  // cuando activeKey es una sección real.
  if (isKnownSection) await markSectionVisited(activeKey);
  const notif = await getNotificationState();

  el.innerHTML = NAV_ITEMS.map((item) => {
    const active = item.key === activeKey;
    const showDot = !!notif[item.key] && !active;
    return `
      <a class="cp-nav__item ${active ? "is-active" : ""}" href="${item.href}">
        ${item.icon(active)}
        <span>${item.label}</span>
        <span class="cp-nav__dot ${showDot ? "is-visible" : ""}"></span>
      </a>`;
  }).join("");
}

export function showToast(message, ms = 2200) {
  let el = document.getElementById("cp-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "cp-toast";
    el.className = "cp-toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("is-visible"), ms);
}

export function openPopup(id) {
  document.getElementById(id)?.classList.add("is-open");
  document.body.style.overflow = "hidden";
}
export function closePopup(id) {
  document.getElementById(id)?.classList.remove("is-open");
  document.body.style.overflow = "";
}

export async function copyToClipboard(text, btnEl) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback para navegadores/contextos sin permiso de portapapeles
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
  if (btnEl) {
    const original = btnEl.textContent;
    btnEl.textContent = "¡Copiado!";
    btnEl.classList.add("is-copied");
    setTimeout(() => {
      btnEl.textContent = original;
      btnEl.classList.remove("is-copied");
    }, 1500);
  }
}
