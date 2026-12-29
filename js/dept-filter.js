// =========================================================
// CuidaPatas — Filtro de departamento reutilizable (veterinarias.html,
// parques.html). Con pocas opciones un <select> simple alcanza; apenas
// hay más de 4 (zoom: 19 departamentos posibles) un desplegable nativo se
// vuelve incómodo para elegir, sobre todo en celular — ahí se muestra en
// cambio un combobox con búsqueda: un campo de texto que al escribir
// filtra la lista, y al tocar una opción la selecciona.
// =========================================================

const SEARCH_THRESHOLD = 4;

function label(o) {
  return o === "Todos" ? "Todos los departamentos" : o;
}

export function renderDeptFilter(container, { options, value, onChange }) {
  if (options.length <= SEARCH_THRESHOLD) {
    container.innerHTML = `<select class="cp-field" id="${container.id}-select"></select>`;
    const select = container.querySelector("select");
    select.innerHTML = options.map((o) => `<option value="${o}">${label(o)}</option>`).join("");
    select.value = value;
    select.addEventListener("change", () => onChange(select.value));
    return;
  }

  container.innerHTML = `
    <div class="cp-combobox">
      <input class="cp-field" type="text" autocomplete="off" placeholder="Buscar departamento..." />
      <div class="cp-combobox__list"></div>
    </div>
  `;
  const input = container.querySelector("input");
  const list = container.querySelector(".cp-combobox__list");
  let current = value;

  function renderList(filterText) {
    const text = (filterText || "").trim().toLowerCase();
    const filtered = options.filter((o) => label(o).toLowerCase().includes(text));
    list.innerHTML = filtered.length
      ? filtered.map((o) => `<button type="button" class="cp-combobox__item ${o === current ? "is-active" : ""}" data-val="${o}">${label(o)}</button>`).join("")
      : `<div class="cp-combobox__empty">Sin resultados</div>`;
    list.querySelectorAll("[data-val]").forEach((btn) => {
      // mousedown (no click) para que dispare antes del blur del input
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        current = btn.dataset.val;
        input.value = label(current);
        list.classList.remove("is-open");
        onChange(current);
      });
    });
  }

  input.value = label(current);
  input.addEventListener("focus", () => {
    input.select();
    renderList(current === "Todos" ? "" : input.value);
    list.classList.add("is-open");
  });
  input.addEventListener("input", () => {
    renderList(input.value);
    list.classList.add("is-open");
  });
  input.addEventListener("blur", () => {
    setTimeout(() => {
      list.classList.remove("is-open");
      input.value = label(current);
    }, 150);
  });
}
