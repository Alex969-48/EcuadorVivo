/* =========================================================
   ECUADOR VIVO - destinos.js
   1. Filtro por región y búsqueda en tiempo real
   2. Favoritos (se guardan en localStorage)
   3. Lightbox: visor de imágenes con navegación
   ========================================================= */

const tarjetas = Array.from(document.querySelectorAll(".dest-card"));
const chips = document.querySelectorAll(".chip");
const buscador = document.getElementById("searchInput");
const contador = document.getElementById("resultsCount");
const vacio = document.getElementById("emptyState");

let filtroActual = "todos";

/* ---------- 2. FAVORITOS ---------- */
function leerFavoritos() {
  try {
    return JSON.parse(localStorage.getItem("favoritos")) || [];
  } catch (e) {
    return [];
  }
}
let favoritos = leerFavoritos();

function guardarFavoritos() {
  try {
    localStorage.setItem("favoritos", JSON.stringify(favoritos));
  } catch (e) { /* almacenamiento no disponible */ }
}

tarjetas.forEach((tarjeta) => {
  const boton = tarjeta.querySelector(".fav-btn");
  const id = tarjeta.dataset.id;
  const nombre = tarjeta.querySelector("h2").textContent;

  const pintar = () => {
    const esFav = favoritos.includes(id);
    boton.setAttribute("aria-pressed", esFav);
    boton.setAttribute("aria-label", esFav ? `Quitar ${nombre} de favoritos` : `Agregar ${nombre} a favoritos`);
  };
  pintar();

  boton.addEventListener("click", () => {
    favoritos = favoritos.includes(id) ? favoritos.filter((f) => f !== id) : [...favoritos, id];
    guardarFavoritos();
    pintar();
    if (filtroActual === "favoritos") aplicarFiltros();
  });
});

/* ---------- 1. FILTROS Y BÚSQUEDA ---------- */
function normalizar(texto) {
  // Quita tildes y pasa a minúsculas para que "galapagos" encuentre "Galápagos"
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function aplicarFiltros() {
  const termino = normalizar(buscador.value.trim());
  let visibles = 0;

  tarjetas.forEach((tarjeta) => {
    const region = tarjeta.dataset.region;
    const texto = normalizar(tarjeta.textContent);

    const pasaFiltro =
      filtroActual === "todos" ||
      (filtroActual === "favoritos" ? favoritos.includes(tarjeta.dataset.id) : region === filtroActual);
    const pasaBusqueda = texto.includes(termino);
    const mostrar = pasaFiltro && pasaBusqueda;

    tarjeta.classList.toggle("is-hidden", !mostrar);
    if (mostrar) visibles++;
  });

  contador.textContent = `Mostrando ${visibles} de ${tarjetas.length} destinos`;
  vacio.hidden = visibles !== 0;
}

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("is-active"));
    chip.classList.add("is-active");
    filtroActual = chip.dataset.filter;
    aplicarFiltros();
  });
});

buscador.addEventListener("input", aplicarFiltros);

// Si se llega desde el inicio con #sierra, #costa, etc., se activa ese filtro
const regionDesdeUrl = location.hash.replace("#", "");
const chipInicial = document.querySelector(`.chip[data-filter="${regionDesdeUrl}"]`);
if (chipInicial) chipInicial.click();
else aplicarFiltros();

/* ---------- 3. LIGHTBOX ---------- */
const lightbox = document.getElementById("lightbox");
const lbImagen = document.getElementById("lbImage");
const lbTitulo = document.getElementById("lbTitle");
const lbTexto = document.getElementById("lbText");
const lbContador = document.getElementById("lbCounter");
let indiceLb = 0;
let ultimoFoco = null;

const tarjetasVisibles = () => tarjetas.filter((t) => !t.classList.contains("is-hidden"));

function mostrarEnLightbox(indice) {
  const lista = tarjetasVisibles();
  indiceLb = (indice + lista.length) % lista.length;
  const tarjeta = lista[indiceLb];
  const img = tarjeta.querySelector("img");

  lbImagen.src = img.src;
  lbImagen.alt = img.alt;
  lbTitulo.textContent = tarjeta.querySelector("h2").textContent;
  lbTexto.textContent = tarjeta.querySelector("p").textContent;
  lbContador.textContent = `${indiceLb + 1} / ${lista.length}`;

  // Reinicia la animación de zoom en cada cambio
  lbImagen.style.animation = "none";
  void lbImagen.offsetWidth;
  lbImagen.style.animation = "";
}

function abrirLightbox(tarjeta) {
  ultimoFoco = document.activeElement;
  mostrarEnLightbox(tarjetasVisibles().indexOf(tarjeta));
  lightbox.hidden = false;
  document.body.style.overflow = "hidden"; // evita que la página haga scroll detrás
  document.getElementById("lbClose").focus();
}

function cerrarLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = "";
  ultimoFoco?.focus();
}

tarjetas.forEach((tarjeta) => {
  tarjeta.querySelector(".open-lightbox").addEventListener("click", () => abrirLightbox(tarjeta));
  tarjeta.querySelector("img").addEventListener("click", () => abrirLightbox(tarjeta));
});

document.getElementById("lbClose").addEventListener("click", cerrarLightbox);
document.getElementById("lbNext").addEventListener("click", () => mostrarEnLightbox(indiceLb + 1));
document.getElementById("lbPrev").addEventListener("click", () => mostrarEnLightbox(indiceLb - 1));

// Cerrar al hacer clic en el fondo oscuro
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) cerrarLightbox();
});

// Teclado: Escape cierra, flechas cambian de imagen
document.addEventListener("keydown", (e) => {
  if (lightbox.hidden) return;
  if (e.key === "Escape") cerrarLightbox();
  if (e.key === "ArrowRight") mostrarEnLightbox(indiceLb + 1);
  if (e.key === "ArrowLeft") mostrarEnLightbox(indiceLb - 1);
});
