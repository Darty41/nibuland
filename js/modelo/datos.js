"use strict";

// Catálogos compartidos por la partida, la bolsa y el recetario.
const CULTIVOS = {
  caramelo: { nombre: "caramelo", icono: "🍬", cantidad: 30 },
  cerezas: { nombre: "fruta", icono: "🍒", cantidad: 25 },
  flor: { nombre: "planta", icono: "🌸", cantidad: 15 }
};

const INGREDIENTES = {
  agua: ["💧", "Agua"], hoja: ["🌿", "Hoja"],
  polvo: ["✦", "Polvo estelar"], semilla: ["🌱", "Semilla"]
};
// Cada receta define dos ingredientes, el resultado y su efecto al aplicarlo.
const RECETAS = [
  ["agua", "semilla", "Fruta", "cerezas", ["alimento", 25]],
  ["agua", "hoja", "Planta", "flor", ["felicidad", 20]],
  ["polvo", "semilla", "Caramelo", "caramelo", ["energia", 30]],
  ["polvo", "hoja", "Rana (¡ups!)", null]
];
const MINUTO = 60000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
const CRECIMIENTO = 90000;
const VISITANTES = {
  mefy: { nombre: "Mefy", regalo: "polvo" },
  momoy: { nombre: "Momoy", regalo: "semilla" }
};
