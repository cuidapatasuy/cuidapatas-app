// =========================================================
// CuidaPatas — UI compartida: barra superior, nav inferior,
// toast y helpers de popup. Se usa en todas las pantallas para
// no duplicar markup y mantener consistencia visual.
// =========================================================
import {
  getNotificationState, markSectionVisited, getEncontrameNotificationItems,
  getCurrentUser, isAdmin, logout, getNotifPrefs, setNotifPrefs,
} from "./store.js";

// Contactos de emergencia veterinaria (Montevideo) investigados a partir de
// las webs de cada clínica (dic. 2026) — no son un servicio oficial ni
// verificado por llamada, así que conviene confirmarlos antes de depender
// de ellos en una emergencia real. Ver nota en evaluacion-v1.md.
const EMERGENCY_VETS = [
  {
    nombre: "Laika — Urgencias 24hs",
    desc: "Atiende perros y gatos, sólo Montevideo. \"Llamanos las 24 horas\" según su web.",
    tel: "+59893300089",
    telTxt: "093 300 089",
  },
  {
    nombre: "Puntovet — Emergencias",
    desc: "Servicio de emergencia 24 horas, los 365 días, según su web (no especifica si es sólo telefónico).",
    tel: "+59899357237",
    telTxt: "099 357 237",
  },
];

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
    <button class="cp-topbar__menu-btn" id="cp-topbar__menu-btn" aria-label="Menú">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
    </button>
    <div class="cp-topbar__logo"><span class="navy">Cuida</span><span class="coral">Patas</span></div>
    <div class="cp-topbar__right">
      <button type="button" class="cp-bell" id="cp-bell-btn" aria-label="Notificaciones">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>
        <span class="cp-dot" id="cp-bell-dot"></span>
      </button>
      <a href="cuenta.html">
        <img class="cp-avatar" src="${avatarUrl || "icons/icon-192.png"}" alt="Perfil" />
      </a>
    </div>
  `;
  const notif = await getNotificationState();
  const anyUnread = Object.values(notif).some(Boolean);
  document.getElementById("cp-bell-dot")?.classList.toggle("is-visible", anyUnread);

  await renderDrawer();
  document.getElementById("cp-topbar__menu-btn")?.addEventListener("click", () => toggleDrawer());
  setupNotifDropdown();
}

// ---------- Desplegable de la campanita ----------
// Hoy sólo lista avistamientos nuevos de Encuéntrame (ver nota en
// store.js, getEncontrameNotificationItems): es lo único con un disparador
// real conectado a Firebase. Tocar un ítem lleva directo a esa publicación.
function notifHaceCuanto(value) {
  try {
    const d = new Date(value);
    const horas = (Date.now() - d.getTime()) / (1000 * 60 * 60);
    if (!isFinite(horas) || horas < 0) return "";
    if (horas < 1) return "Hace unos minutos";
    if (horas < 24) return `Hace ${Math.round(horas)} hora${Math.round(horas) === 1 ? "" : "s"}`;
    const dias = Math.round(horas / 24);
    return `Hace ${dias} día${dias === 1 ? "" : "s"}`;
  } catch { return ""; }
}

function setupNotifDropdown() {
  const btn = document.getElementById("cp-bell-btn");
  if (!btn || btn.dataset.wired) return; // evita enganchar los listeners dos veces
  btn.dataset.wired = "1";
  let dd = document.getElementById("cp-notif-dropdown");
  if (!dd) {
    dd = document.createElement("div");
    dd.className = "cp-notif-dropdown";
    dd.id = "cp-notif-dropdown";
    document.body.appendChild(dd);
  }

  function positionDropdown() {
    const rect = btn.getBoundingClientRect();
    const ddWidth = Math.max(dd.offsetWidth, 280);
    const maxLeft = window.innerWidth - ddWidth - 16;
    dd.style.top = rect.bottom + 8 + "px";
    dd.style.left = Math.max(16, Math.min(rect.right - ddWidth, maxLeft)) + "px";
  }

  async function openDropdown() {
    dd.innerHTML = `<div class="cp-notif-dropdown__empty">Buscando novedades...</div>`;
    dd.classList.add("is-open");
    positionDropdown();
    const items = await getEncontrameNotificationItems();
    if (!items.length) {
      dd.innerHTML = `<div class="cp-notif-dropdown__empty">No tenés notificaciones nuevas.</div>`;
      return;
    }
    dd.innerHTML = items.map((it) => `
      <button type="button" class="cp-notif-item" data-post="${it.postId}">
        <div class="cp-notif-item__title">📍 ${it.nombreMascota}</div>
        <div class="cp-notif-item__meta">${it.comentario}</div>
        <div class="cp-notif-item__time">${notifHaceCuanto(it.fecha)}</div>
      </button>`).join("");
    dd.querySelectorAll("[data-post]").forEach((row) => {
      row.addEventListener("click", () => {
        window.location.href = `encontrame.html?post=${encodeURIComponent(row.dataset.post)}`;
      });
    });
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (dd.classList.contains("is-open")) {
      dd.classList.remove("is-open");
    } else {
      openDropdown();
    }
  });
  document.addEventListener("click", (e) => {
    if (dd.classList.contains("is-open") && !dd.contains(e.target) && e.target !== btn) {
      dd.classList.remove("is-open");
    }
  });
  window.addEventListener("resize", () => {
    if (dd.classList.contains("is-open")) positionDropdown();
  });
}

// ---------- Menú lateral (ícono de hamburguesa) ----------
// Se arma una sola vez por página, inyectado directo en <body>, así que
// cualquier pantalla que ya llame a renderTopbar() lo recibe gratis sin
// tener que tocar su HTML.
function drawerRowIcon(svgInner) {
  return `<span class="cp-drawer__row-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${svgInner}</svg></span>`;
}
function chevronIcon() {
  return `<svg class="cp-drawer__row-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>`;
}

async function renderDrawer() {
  if (document.getElementById("cp-drawer-overlay")) return; // ya inyectado en esta página
  const user = await getCurrentUser();
  const admin = isAdmin(user);
  const prefs = await getNotifPrefs();

  const overlay = document.createElement("div");
  overlay.className = "cp-drawer-overlay";
  overlay.id = "cp-drawer-overlay";
  overlay.innerHTML = `
    <div class="cp-drawer" id="cp-drawer">
      <div class="cp-drawer__header">
        <div class="cp-drawer__title">Menú</div>
        <button type="button" class="cp-drawer__close" id="cp-drawer-close" aria-label="Cerrar menú">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>

      ${admin ? `
      <div class="cp-drawer__section">
        <div class="cp-drawer__label">Administración</div>
        <a class="cp-drawer__row" href="admin.html">
          ${drawerRowIcon('<path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5l-8-3Z"/>')}
          Panel de administración
          ${chevronIcon()}
        </a>
      </div>` : ""}

      <div class="cp-drawer__section">
        <div class="cp-drawer__label">Soporte y ayuda</div>
        <button type="button" class="cp-drawer__row" id="drawer-support-btn">
          ${drawerRowIcon('<path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 8.6 8.6 0 0 1-3.6-.8L3 20l1.1-5.1A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 11.9 3a8.4 8.4 0 0 1 9.1 8.5Z"/>')}
          Chatear con soporte
          ${chevronIcon()}
        </button>
        <a class="cp-drawer__row" href="faq.html">
          ${drawerRowIcon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.3 2.4c-.9.3-1.3 1-1.3 1.9"/><path d="M12 17h.01"/>')}
          Preguntas frecuentes
          ${chevronIcon()}
        </a>
        <button type="button" class="cp-drawer__row" id="drawer-emergency-btn">
          ${drawerRowIcon('<path d="M10.3 3.9 2.6 17a1.8 1.8 0 0 0 1.5 2.7h15.8a1.8 1.8 0 0 0 1.5-2.7L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"/><path d="M12 9v4M12 16.5h.01"/>')}
          Emergencia veterinaria
          ${chevronIcon()}
        </button>
      </div>

      <div class="cp-drawer__section">
        <div class="cp-drawer__label">Preferencias</div>
        <div class="cp-drawer__switch-row">
          <span class="cp-drawer__switch-row-label">${drawerRowIcon('<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>')} Notificaciones</span>
          <label class="cp-switch">
            <input type="checkbox" id="pref-notif" ${prefs.notificaciones ? "checked" : ""} />
            <span class="cp-switch__track"></span>
          </label>
        </div>
        <div class="cp-drawer__switch-row">
          <span class="cp-drawer__switch-row-label">${drawerRowIcon('<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M16 9a4 4 0 0 1 0 6"/>')} Sonido</span>
          <label class="cp-switch">
            <input type="checkbox" id="pref-sonido" ${prefs.sonido ? "checked" : ""} />
            <span class="cp-switch__track"></span>
          </label>
        </div>
      </div>

      <div class="cp-drawer__section">
        <div class="cp-drawer__label">Cuenta</div>
        <a class="cp-drawer__row" href="cuenta.html">
          ${drawerRowIcon('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')}
          Mi perfil
          ${chevronIcon()}
        </a>
        <a class="cp-drawer__row" href="privacy.html">
          ${drawerRowIcon('<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>')}
          Privacidad
          ${chevronIcon()}
        </a>
        <a class="cp-drawer__row" href="terms.html">
          ${drawerRowIcon('<path d="M7 3h7l5 5v13H7Z"/><path d="M14 3v5h5"/>')}
          Términos y condiciones
          ${chevronIcon()}
        </a>
        <button type="button" class="cp-drawer__row cp-drawer__row--danger" id="drawer-logout-btn">
          ${drawerRowIcon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>')}
          Cerrar sesión
        </button>
      </div>

      <div class="cp-drawer__footer">CuidaPatas · versión de prueba (MVP)</div>
    </div>
  `;
  document.body.appendChild(overlay);

  // Modal de emergencia veterinaria (reutiliza el mismo patrón de hoja
  // inferior que el resto de la app, ver css/components.css).
  const emgModal = document.createElement("div");
  emgModal.className = "cp-modal-overlay";
  emgModal.id = "cp-emergency-modal";
  emgModal.innerHTML = `
    <div class="cp-modal">
      <div class="cp-modal__title">Emergencia veterinaria</div>
      <div class="cp-modal__subtitle">
        Contactos de referencia en Montevideo. CuidaPatas no los verificó por teléfono: si es una urgencia real, confirmá que siguen activos antes de confiar sólo en esto.
      </div>
      ${EMERGENCY_VETS.map((v) => `
        <div class="cp-emg-card">
          <div class="cp-emg-card__name">${v.nombre}</div>
          <div class="cp-emg-card__desc">${v.desc}</div>
          <div class="cp-emg-card__actions">
            <a class="cp-btn cp-btn--mint cp-btn--sm" style="width:auto;flex:1;" href="tel:${v.tel}">📞 Llamar ${v.telTxt}</a>
          </div>
        </div>
      `).join("")}
      <a href="veterinarias.html" class="cp-btn cp-btn--outline-navy" style="margin-top:4px;text-decoration:none;text-align:center;">Ver todas las veterinarias</a>
      <button type="button" class="cp-btn cp-btn--outline-navy" id="cp-emergency-close" style="margin-top:10px;">Cerrar</button>
    </div>
  `;
  document.body.appendChild(emgModal);

  document.getElementById("cp-drawer-close").addEventListener("click", closeDrawer);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeDrawer(); // tap afuera del panel
  });
  document.getElementById("drawer-support-btn").addEventListener("click", () => {
    window.location.href = "mailto:cuidapatasuy@gmail.com?subject=" + encodeURIComponent("Ayuda con CuidaPatas");
  });
  document.getElementById("drawer-emergency-btn").addEventListener("click", () => {
    closeDrawer();
    openPopup("cp-emergency-modal");
  });
  document.getElementById("cp-emergency-close").addEventListener("click", () => closePopup("cp-emergency-modal"));
  emgModal.addEventListener("click", (e) => {
    if (e.target === emgModal) closePopup("cp-emergency-modal");
  });
  document.getElementById("drawer-logout-btn").addEventListener("click", async () => {
    await logout();
    window.location.href = "index.html";
  });
  document.getElementById("pref-notif").addEventListener("change", async (e) => {
    await setNotifPrefs({ notificaciones: e.target.checked, sonido: document.getElementById("pref-sonido").checked });
  });
  document.getElementById("pref-sonido").addEventListener("change", async (e) => {
    await setNotifPrefs({ notificaciones: document.getElementById("pref-notif").checked, sonido: e.target.checked });
  });
}

function toggleDrawer() {
  const overlay = document.getElementById("cp-drawer-overlay");
  if (!overlay) return;
  if (overlay.classList.contains("is-open")) closeDrawer();
  else openPopup("cp-drawer-overlay");
}
function closeDrawer() {
  closePopup("cp-drawer-overlay");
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
