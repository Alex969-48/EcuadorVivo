/* =========================================================
   ECUADOR VIVO - formulario.js
   Validación del formulario de contacto en el cliente:
   - Valida cada campo al salir de él (blur) y mientras se escribe
   - Muestra mensajes de error personalizados
   - Contador de caracteres del mensaje
   - Envío real con Netlify Forms y modal de confirmación
   ========================================================= */

const form = document.getElementById("contactForm");
const modal = document.getElementById("successModal");
const btnEnviar = document.getElementById("submitBtn");
const mensaje = document.getElementById("mensaje");
const contadorMsg = document.getElementById("mensajeCounter");
const fecha = document.getElementById("fecha");

// La fecha mínima del viaje es hoy
const hoy = new Date();
const hoyISO = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().split("T")[0];
fecha.min = hoyISO;

/* ---------- REGLAS DE VALIDACIÓN ----------
   Cada regla recibe el valor del campo y devuelve
   un texto de error, o una cadena vacía si es válido. */
const reglas = {
  nombre(valor) {
    if (!valor.trim()) return "Escribe tu nombre.";
    if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/.test(valor)) return "Usa solo letras y espacios.";
    if (valor.trim().split(/\s+/).length < 2) return "Escribe tu nombre y apellido.";
    return "";
  },
  correo(valor) {
    if (!valor.trim()) return "Escribe tu correo electrónico.";
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(valor)) return "El correo no tiene un formato válido (ej. nombre@correo.com).";
    return "";
  },
  telefono(valor) {
    if (!valor.trim()) return "Escribe tu número de celular.";
    if (!/^09\d{8}$/.test(valor)) return "Debe tener 10 dígitos y empezar con 09.";
    return "";
  },
  region(valor) {
    return valor ? "" : "Selecciona la región que te interesa.";
  },
  fecha(valor) {
    if (!valor) return "Elige una fecha tentativa.";
    if (valor < hoyISO) return "La fecha no puede ser anterior a hoy.";
    return "";
  },
  personas(valor) {
    const n = Number(valor);
    if (!valor) return "Indica cuántas personas viajan.";
    if (!Number.isInteger(n) || n < 1 || n > 20) return "Debe ser un número entero entre 1 y 20.";
    return "";
  },
  mensaje(valor) {
    const largo = valor.trim().length;
    if (!largo) return "Cuéntanos un poco sobre tu viaje.";
    if (largo < 20) return `Faltan ${20 - largo} caracteres (mínimo 20).`;
    return "";
  },
  terminos(_, campo) {
    return campo.checked ? "" : "Debes aceptar el uso de tus datos para continuar.";
  },
};

/* Valida un campo, pinta su estado y devuelve true/false */
function validarCampo(campo) {
  const error = reglas[campo.name](campo.value, campo);
  const contenedor = campo.closest(".field");
  const mensajeError = document.getElementById(`${campo.name}-error`);

  mensajeError.textContent = error;
  contenedor.classList.toggle("invalid", Boolean(error));
  contenedor.classList.toggle("valid", !error);
  campo.setAttribute("aria-invalid", Boolean(error));
  campo.setAttribute("aria-describedby", `${campo.name}-error`);
  return !error;
}

const campos = Object.keys(reglas).map((nombre) => form.elements[nombre]);

campos.forEach((campo) => {
  // Valida al salir del campo
  campo.addEventListener("blur", () => validarCampo(campo));
  // Si ya tenía error, vuelve a validar mientras escribe para quitarlo al corregir
  campo.addEventListener("input", () => {
    if (campo.closest(".field").classList.contains("invalid")) validarCampo(campo);
  });
  campo.addEventListener("change", () => validarCampo(campo));
});

// El teléfono solo acepta números
document.getElementById("telefono").addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/\D/g, "");
});

// Contador de caracteres del mensaje
function actualizarContador() {
  const largo = mensaje.value.length;
  contadorMsg.textContent = `${largo} / ${mensaje.maxLength}`;
  contadorMsg.classList.toggle("limit", largo >= mensaje.maxLength - 20);
}
mensaje.addEventListener("input", actualizarContador);

/* ---------- ENVÍO DEL FORMULARIO ---------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault(); // Se detiene el envío normal para validar primero

  const resultados = campos.map(validarCampo);
  const todoValido = resultados.every(Boolean);

  if (!todoValido) {
    // Lleva el foco al primer campo con error
    const primerError = campos[resultados.indexOf(false)];
    primerError.focus();
    return;
  }

  const datos = new FormData(form);
  btnEnviar.disabled = true;
  btnEnviar.textContent = "Enviando…";

  try {
    // En Netlify el formulario se envía de verdad; abierto como archivo local solo se simula
    if (location.protocol !== "file:") {
      const respuesta = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(datos).toString(),
      });
      if (!respuesta.ok) throw new Error("Error " + respuesta.status);
    }
    mostrarModal(datos);
    form.reset();
    limpiarEstados();
  } catch (error) {
    alert("No se pudo enviar la solicitud. Inténtalo nuevamente.");
  } finally {
    btnEnviar.disabled = false;
    btnEnviar.textContent = "Enviar solicitud";
  }
});

function limpiarEstados() {
  form.querySelectorAll(".field").forEach((f) => f.classList.remove("valid", "invalid"));
  form.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
  actualizarContador();
}
form.addEventListener("reset", () => setTimeout(limpiarEstados, 0));

/* ---------- MODAL DE CONFIRMACIÓN ---------- */
function mostrarModal(datos) {
  const primerNombre = datos.get("nombre").trim().split(" ")[0];
  const fechaBonita = new Date(datos.get("fecha") + "T00:00").toLocaleDateString("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  document.getElementById("modalText").textContent =
    `Gracias, ${primerNombre}. Te escribiremos a ${datos.get("correo")} en menos de 48 horas.`;

  const resumen = document.getElementById("modalSummary");
  resumen.innerHTML = "";
  [
    ["Región", datos.get("region")],
    ["Fecha", fechaBonita],
    ["Viajeros", datos.get("personas")],
  ].forEach(([etiqueta, valor]) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${etiqueta}:</strong> `;
    li.append(valor); // append evita inyectar HTML desde los datos del usuario
    resumen.appendChild(li);
  });

  modal.hidden = false;
  document.getElementById("modalClose").focus();
}

function cerrarModal() {
  modal.hidden = true;
  btnEnviar.focus();
}
document.getElementById("modalClose").addEventListener("click", cerrarModal);
modal.addEventListener("click", (e) => { if (e.target === modal) cerrarModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) cerrarModal(); });
