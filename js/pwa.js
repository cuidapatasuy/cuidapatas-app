// Registro del service worker (instalable + shell offline).
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js").catch(() => {});
  });
}

// =========================================================
// Mobile: evitar que el teclado nativo tape el campo que se está
// completando (bug reportado: "el teclado se sobrepone a la pantalla y
// no se pueden ingresar algunos datos"). Esto pasa sobre todo dentro de
// modales tipo "hoja inferior", donde el campo enfocado puede quedar
// justo en la franja que el teclado cubre.
// Se carga una sola vez acá (pwa.js está incluido en todas las páginas)
// para que funcione en cualquier formulario sin tener que repetirlo.
// =========================================================
function scrollFieldIntoView(el) {
  if (el && typeof el.scrollIntoView === "function") {
    el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}
document.addEventListener(
  "focusin",
  (e) => {
    const el = e.target;
    if (!el.matches || !el.matches("input, textarea, select")) return;
    // 1) Reintento con demora: cubre navegadores donde el teclado tarda
    //    en animarse y el campo queda tapado si se mide la posición antes.
    setTimeout(() => scrollFieldIntoView(el), 300);
    // 2) visualViewport (cuando está disponible) avisa el momento exacto
    //    en que el teclado terminó de abrirse/achicar la ventana visible,
    //    así que repetimos el ajuste justo ahí (más preciso que el timeout).
    if (window.visualViewport) {
      const onResize = () => {
        scrollFieldIntoView(document.activeElement);
        window.visualViewport.removeEventListener("resize", onResize);
      };
      window.visualViewport.addEventListener("resize", onResize);
    }
  },
  true
);
