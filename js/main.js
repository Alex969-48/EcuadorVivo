/* =========================================================
   ECUADOR VIVO - main.js
   Funciones comunes a todas las páginas:
   1. Cambio de tema claro/oscuro (se guarda en localStorage)
   2. Menú de navegación desplegable en móviles
   3. Sombra del encabezado al hacer scroll y botón "volver arriba"
   4. Slideshow del inicio (automático, flechas, puntos, teclado, gestos)
   5. Acordeón de preguntas frecuentes
   6. Animación de aparición al hacer scroll (IntersectionObserver)
   7. Contadores animados
   8. Año actual en el pie de página
   ========================================================= */

const root = document.documentElement;

/* ---------- 1. TEMA CLARO / OSCURO ---------- */
const themeToggle = document.getElementById("themeToggle");

function leerTemaGuardado() {
  try {
    return localStorage.getItem("tema");
  } catch (e) {
    return null; // Si el navegador bloquea el almacenamiento, se usa el tema por defecto
  }
}

function aplicarTema(tema) {
  root.classList.toggle("dark", tema === "oscuro");
  if (themeToggle) {
    themeToggle.setAttribute(
      "aria-label",
      tema === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
    );
  }
}

// Al cargar: tema guardado o, si no hay, el del sistema operativo
const temaInicial =
  leerTemaGuardado() ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro");
aplicarTema(temaInicial);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const nuevoTema = root.classList.contains("dark") ? "claro" : "oscuro";
    aplicarTema(nuevoTema);
    try {
      localStorage.setItem("tema", nuevoTema);
    } catch (e) { /* sin almacenamiento disponible */ }
  });
}

/* ---------- 2. MENÚ DESPLEGABLE (MÓVIL) ---------- */
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");

if (navToggle && navMenu) {
  navToggle.addEventListener("click", () => {
    const abierto = navMenu.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", abierto);
    navToggle.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });

  // Cerrar el menú al elegir un enlace
  navMenu.querySelectorAll("a").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      navMenu.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  // Cerrar con la tecla Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navMenu.classList.contains("open")) {
      navMenu.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.focus();
    }
  });
}

/* ---------- 3. SCROLL: ENCABEZADO Y BOTÓN "VOLVER ARRIBA" ---------- */
const header = document.querySelector(".site-header");
const toTop = document.getElementById("toTop");

function alHacerScroll() {
  const y = window.scrollY;
  header?.classList.toggle("scrolled", y > 10);
  toTop?.classList.toggle("show", y > 500);
}
window.addEventListener("scroll", alHacerScroll, { passive: true });
alHacerScroll();

toTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* ---------- 4. SLIDESHOW ---------- */
const slideshow = document.getElementById("slideshow");

if (slideshow) {
  const slides = slideshow.querySelectorAll(".slide");
  const dotsBox = document.getElementById("slideDots");
  const INTERVALO = 5500; // milisegundos entre diapositivas
  let actual = 0;
  let temporizador = null;

  // Crear un punto por cada diapositiva
  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `Ir a la diapositiva ${i + 1}`);
    dot.addEventListener("click", () => {
      irA(i);
      reiniciar();
    });
    dotsBox.appendChild(dot);
  });
  const dots = dotsBox.querySelectorAll("button");

  function irA(indice) {
    // El operador % permite dar la vuelta al llegar al final o al inicio
    actual = (indice + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("is-active", i === actual));
    dots.forEach((d, i) => d.setAttribute("aria-selected", i === actual));
  }

  const siguiente = () => irA(actual + 1);
  const anterior = () => irA(actual - 1);

  function iniciar() {
    temporizador = setInterval(siguiente, INTERVALO);
  }
  function detener() {
    clearInterval(temporizador);
  }
  function reiniciar() {
    detener();
    iniciar();
  }

  document.getElementById("slideNext").addEventListener("click", () => { siguiente(); reiniciar(); });
  document.getElementById("slidePrev").addEventListener("click", () => { anterior(); reiniciar(); });

  // Pausa cuando el usuario pasa el mouse por encima
  slideshow.addEventListener("mouseenter", detener);
  slideshow.addEventListener("mouseleave", iniciar);

  // Navegación con las flechas del teclado
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { siguiente(); reiniciar(); }
    if (e.key === "ArrowLeft") { anterior(); reiniciar(); }
  });

  // Gestos de deslizar en pantallas táctiles
  let inicioX = 0;
  slideshow.addEventListener("touchstart", (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
  slideshow.addEventListener("touchend", (e) => {
    const diferencia = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(diferencia) > 50) {
      diferencia < 0 ? siguiente() : anterior();
      reiniciar();
    }
  });

  irA(0);
  iniciar();
}

/* ---------- 5. ACORDEÓN ---------- */
const triggers = document.querySelectorAll(".acc-trigger");

triggers.forEach((boton) => {
  boton.addEventListener("click", () => {
    const abierto = boton.getAttribute("aria-expanded") === "true";

    // Cerrar todos los paneles (solo uno abierto a la vez)
    triggers.forEach((otro) => {
      otro.setAttribute("aria-expanded", "false");
      document.getElementById(otro.getAttribute("aria-controls")).style.maxHeight = null;
    });

    // Abrir el panel elegido si estaba cerrado
    if (!abierto) {
      const panel = document.getElementById(boton.getAttribute("aria-controls"));
      boton.setAttribute("aria-expanded", "true");
      panel.style.maxHeight = panel.scrollHeight + "px";
    }
  });
});

/* ---------- 6 y 7. APARICIÓN AL HACER SCROLL Y CONTADORES ---------- */
function animarContador(elemento) {
  const objetivo = Number(elemento.dataset.target);
  const duracion = 1600;
  const inicio = performance.now();

  function paso(ahora) {
    const progreso = Math.min((ahora - inicio) / duracion, 1);
    const suavizado = 1 - Math.pow(1 - progreso, 3); // easing "ease-out"
    elemento.textContent = Math.round(objetivo * suavizado).toLocaleString("es-EC");
    if (progreso < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

const observador = new IntersectionObserver(
  (entradas, obs) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add("visible");
      const numero = entrada.target.querySelector(".stat-number");
      if (numero) animarContador(numero);
      obs.unobserve(entrada.target); // animar solo una vez
    });
  },
  { threshold: 0.2 }
);

document.querySelectorAll(".reveal").forEach((el) => observador.observe(el));

/* ---------- 8. AÑO ACTUAL ---------- */
document.querySelectorAll("#year").forEach((el) => (el.textContent = new Date().getFullYear()));
