"use strict";

// Configuración y datos base
const CONFIG_DEFAULT = {
  duracionTurnoHoras: 1.5,
  duracionTurnoTexto: "1h 30min",
  horariosDisponibles: ["13:30", "15:00", "16:30", "18:00", "19:30", "21:00"],
  horariosPico: ["18:00", "19:30", "21:00"],
  tarifaBasePorHora: 6000,
  recargoHorarioPico: 0.25,
};

const CANCHAS_DISPONIBLES = ["A", "B", "C"];
const STORAGE_JUGADOR = "padel_jugador";
const STORAGE_RESERVA = "padel_reserva";
let config = { ...CONFIG_DEFAULT };

// Estado
let jugador = cargarJugador();
let reserva = cargarReserva();

// Referencias DOM
const formJugador = document.getElementById("form-jugador");
const formReserva = document.getElementById("form-reserva");
const jugadorRegistrado = document.getElementById("jugador-registrado");
const resumen = document.getElementById("resumen");
const btnLimpiarJugador = document.getElementById("btn-limpiar-jugador");
const btnLimpiarReserva = document.getElementById("btn-limpiar-reserva");

// 1) Entrada de datos
function registrarJugador(nombre, categoria) {
  jugador = {
    id: Date.now(),
    nombre: nombre.trim(),
    categoria: Number(categoria),
  };
  guardarJugador();
  renderJugador();
  return jugador;
}

function registrarReserva(fecha, horario) {
  reserva = {
    fecha,
    horario,
    horas: config.duracionTurnoHoras,
    canchaSugerida: sugerirCancha(),
  };
  guardarReserva();
  return reserva;
}

// 2) Procesamiento de datos
function calcularCosto(reservaActual) {
  const esHorarioPico = config.horariosPico.includes(reservaActual.horario);
  const tarifa = esHorarioPico
    ? config.tarifaBasePorHora * (1 + config.recargoHorarioPico)
    : config.tarifaBasePorHora;

  const costoTotal = tarifa * reservaActual.horas;

  return {
    esHorarioPico,
    tarifa,
    costoTotal,
  };
}

function sugerirCancha() {
  if (!jugador) {
    return CANCHAS_DISPONIBLES[0];
  }

  if (jugador.categoria <= 4) {
    return CANCHAS_DISPONIBLES[2];
  }

  if (jugador.categoria <= 6) {
    return CANCHAS_DISPONIBLES[1];
  }

  return CANCHAS_DISPONIBLES[0];
}

// 3) Salida de resultados
function renderJugador() {
  if (!jugador) {
    jugadorRegistrado.className = "text-muted";
    jugadorRegistrado.textContent = "Sin jugador registrado.";
    return;
  }

  jugadorRegistrado.className = "";
  jugadorRegistrado.textContent = `${jugador.nombre} (categoría ${jugador.categoria})`;
}

function renderResumen() {
  if (!reserva || !jugador) {
    resumen.className = "text-muted";
    resumen.textContent = "Completá los datos para ver el resumen.";
    return;
  }

  const costo = calcularCosto(reserva);

  resumen.className = "";
  resumen.innerHTML = `
    <p><strong>Fecha:</strong> ${reserva.fecha}</p>
    <p><strong>Horario:</strong> ${reserva.horario}</p>
    <p><strong>Duración:</strong> ${config.duracionTurnoTexto}</p>
    <p><strong>Cancha sugerida:</strong> ${reserva.canchaSugerida}</p>
    <p><strong>Jugador:</strong> ${jugador.nombre} (categoría ${jugador.categoria})</p>
    <p><strong>Horario pico:</strong> ${costo.esHorarioPico ? "Sí" : "No"}</p>
    <p><strong>Costo total:</strong> $${costo.costoTotal}</p>
  `;
}

// Eventos
function manejarSubmitJugador(evento) {
  evento.preventDefault();

  const formData = new FormData(formJugador);
  const nombre = formData.get("nombre");
  const categoria = formData.get("categoria");

  if (!nombre || !categoria) {
    return;
  }

  registrarJugador(nombre, categoria);
  formJugador.reset();
  renderResumen();
}

function manejarSubmitReserva(evento) {
  evento.preventDefault();

  const formData = new FormData(formReserva);
  const fecha = formData.get("fecha");
  const horario = formData.get("horario");

  if (!fecha || !horario || !config.horariosDisponibles.includes(horario)) {
    return;
  }

  registrarReserva(fecha, horario);
  renderResumen();
}

function limpiarJugador() {
  jugador = null;
  guardarJugador();
  renderJugador();
  renderResumen();
}

function limpiarReserva() {
  reserva = null;
  guardarReserva();
  formReserva.reset();
  renderResumen();
}

// LocalStorage
function guardarJugador() {
  localStorage.setItem(STORAGE_JUGADOR, JSON.stringify(jugador));
}

function guardarReserva() {
  localStorage.setItem(STORAGE_RESERVA, JSON.stringify(reserva));
}

function cargarJugador() {
  const data = localStorage.getItem(STORAGE_JUGADOR);
  return data ? JSON.parse(data) : null;
}

function cargarReserva() {
  const data = localStorage.getItem(STORAGE_RESERVA);
  return data ? JSON.parse(data) : null;
}

// Config JSON
async function cargarConfig() {
  try {
    const response = await fetch("data/config.json");
    if (!response.ok) {
      return;
    }
    const data = await response.json();
    config = { ...CONFIG_DEFAULT, ...data };
  } catch (error) {
    config = { ...CONFIG_DEFAULT };
  }
}

function renderConfigEnFormulario() {
  const horarioSelect = document.getElementById("horario");
  const duracionInput = document.getElementById("duracion");

  if (horarioSelect) {
    horarioSelect.innerHTML = "<option value=\"\">Seleccionar</option>";
    for (let i = 0; i < config.horariosDisponibles.length; i += 1) {
      const horario = config.horariosDisponibles[i];
      const option = document.createElement("option");
      option.value = horario;
      option.textContent = horario;
      horarioSelect.appendChild(option);
    }
  }

  if (duracionInput) {
    duracionInput.value = config.duracionTurnoTexto;
  }
}

// Inicialización
async function iniciarApp() {
  await cargarConfig();
  renderConfigEnFormulario();

  formJugador.addEventListener("submit", manejarSubmitJugador);
  formReserva.addEventListener("submit", manejarSubmitReserva);
  btnLimpiarJugador.addEventListener("click", limpiarJugador);
  btnLimpiarReserva.addEventListener("click", limpiarReserva);

  renderJugador();
  renderResumen();
}

iniciarApp();
