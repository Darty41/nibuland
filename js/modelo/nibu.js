"use strict";

// Mantiene las necesidades de Nibu y limita sus valores al rango de 0 a 100.
class Nibu {
  #estadisticas = { felicidad: 100, energia: 100, alimento: 100, limpieza: 100, hidratacion: 100 };

  constructor(datos) {
    for (const campo of Object.keys(this.#estadisticas)) {
      if (Number.isFinite(datos[campo])) this.#cambiar(campo, datos[campo]);
    }
  }

  get felicidad() { return this.#estadisticas.felicidad; }
  get energia() { return this.#estadisticas.energia; }
  get alimento() { return this.#estadisticas.alimento; }
  get limpieza() { return this.#estadisticas.limpieza; }
  get hidratacion() { return this.#estadisticas.hidratacion; }

  alimentar({ campo, cantidad }) {
    this.#aumentar(campo, cantidad);
  }

  get emocion() {
    return this.felicidad > 70 ? "Alegre" : this.felicidad >= 40 ? "Neutral" : "Enojada";
  }

  limpiar() {
    this.#cambiar("limpieza", 100);
  }

  hidratar() {
    this.#aumentar("hidratacion", 35);
  }

  toJSON() {
    return { ...this.#estadisticas };
  }

  #aumentar(campo, cantidad) {
    this.#cambiar(campo, this.#estadisticas[campo] + cantidad);
  }

  #cambiar(campo, valor) {
    this.#estadisticas[campo] = Math.max(0, Math.min(100, Math.round(valor * 100) / 100));
  }
}
