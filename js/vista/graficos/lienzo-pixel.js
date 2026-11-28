"use strict";

// Operaciones básicas de dibujo para los gráficos de respaldo del juego.
class LienzoPixel {
  constructor(canvas) {
    this.contexto = canvas.getContext("2d");
  }

  rectangulo(color, x, y, ancho, alto) {
    this.contexto.fillStyle = color;
    this.contexto.fillRect(Math.round(x), Math.round(y), ancho, alto);
  }

  poligono(color, puntos, borde) {
    const contexto = this.contexto;
    const [[x, y], ...resto] = puntos;
    contexto.beginPath();
    contexto.moveTo(x, y);
    for (const [px, py] of resto) contexto.lineTo(px, py);
    contexto.closePath();
    contexto.fillStyle = color;
    contexto.fill();
    contexto.strokeStyle = borde;
    contexto.lineWidth = 2;
    contexto.stroke();
  }
}
