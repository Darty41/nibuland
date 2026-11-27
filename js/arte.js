"use strict";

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

class ArteNibuland {
  static #escenas = new Map([
    ["cultivo", "huerto"],
    ["descanso", "dormitorio"],
    ["buenos-dias", "dormitorio"],
    ["alquimia", "laboratorio"],
    ["resultado-alquimia", "laboratorio"],
    ["album", "libro"]
  ]);
  #canvasBosque;
  #bosque;
  #formatoMovil;
  #semilla;
  #vistaBosque = "portada";
  #fondos = new Map();
  #sprite;
  #sprites = new Map();
  #logo;
  #spritesPorLienzo = new WeakMap();
  #titulo;

  constructor(canvasBosque) {
    this.#canvasBosque = canvasBosque;
    this.#bosque = new LienzoPixel(canvasBosque);
    this.#formatoMovil = matchMedia("(max-aspect-ratio: 3/4)");
    this.#sprite = this.#cargarImagen("nibu.png", () => {});
    this.#logo = this.#cargarImagen("logo.png", () => {
      if (this.#titulo?.isConnected) this.mostrarLogo(this.#titulo);
    });
  }

  mostrarLogo(titulo) {
    this.#titulo = titulo;
    if (!this.#logo.complete || !this.#logo.naturalWidth) return;
    this.#logo.alt = "";
    titulo.append(this.#logo);
    titulo.classList.add("con-logo");
  }

  dibujarNibu(canvas, etapa = "adolescente", expresion = "normal") {
    const archivo = `nibu-${etapa}-${expresion}.png`;
    if (!this.#sprites.has(archivo)) {
      const lienzos = new Set();
      const imagen = this.#cargarImagen(archivo, () => {
        for (const destino of lienzos) {
          if (destino.isConnected && this.#spritesPorLienzo.get(destino) === archivo) this.#dibujarSprite(destino, imagen);
        }
        lienzos.clear();
      });
      this.#sprites.set(archivo, { imagen, lienzos });
    }
    this.#spritesPorLienzo.set(canvas, archivo);
    const { imagen, lienzos } = this.#sprites.get(archivo);
    if (imagen.complete && imagen.naturalWidth) {
      this.#dibujarSprite(canvas, imagen);
      return;
    }
    if (!imagen.complete) lienzos.add(canvas);
    if (this.#sprite.complete && this.#sprite.naturalWidth) {
      this.#dibujarSprite(canvas, this.#sprite);
      return;
    }
    canvas.width = 72;
    canvas.height = 96;

    const lienzo = new LienzoPixel(canvas);
    const contexto = lienzo.contexto;
    const forma = (color, puntos) => lienzo.poligono(color, puntos, "#29182a");
    const rect = (color, x, y, ancho, alto) => lienzo.rectangulo(color, x, y, ancho, alto);

    forma("#4a3b56", [[13,31],[18,24],[25,20],[30,11],[35,2],[38,5],[44,18],[49,23],[56,28],[59,33]]);
    forma("#98223f", [[25,22],[30,16],[43,16],[47,22]]);
    forma("#7d0d30", [
      [3,30],[19,30],[26,24],[46,24],[53,30],[69,30],[69,38],[65,44],[59,46],[63,53],
      [69,56],[69,62],[63,66],[52,65],[44,70],[29,70],[19,65],[10,66],[3,62],[2,57],
      [8,53],[13,46],[6,42]
    ]);

    forma("#43374d", [[29,82],[43,82],[44,89],[41,94],[32,94],[28,89]]);
    rect("#df8da3", 30, 86, 12, 4);
    forma("#f8e6de", [
      [24,62],[47,62],[53,77],[54,83],[49,84],[47,87],[42,87],[40,89],[32,89],
      [29,87],[24,87],[22,84],[17,83],[18,77]
    ]);
    forma("#52435f", [
      [25,59],[46,59],[48,67],[50,71],[49,75],[53,79],[45,82],[40,82],[37,84],[30,82],[25,83],[18,79],[22,72]
    ]);
    forma("#332938", [[23,63],[29,60],[44,60],[49,65],[45,71],[36,76],[27,72]]);

    forma("#f0a0b4", [
      [23,40],[28,41],[31,36],[34,42],[39,43],[43,37],[46,42],[51,43],[51,48],[61,48],
      [61,52],[58,55],[50,54],[47,60],[41,65],[31,65],[24,60],[21,54],[13,54],[11,51],[13,48],[22,49]
    ]);
    rect("#a64064", 15, 50, 7, 1);
    rect("#a64064", 51, 50, 7, 1);
    rect("#562137", 25, 45, 5, 1);
    rect("#562137", 43, 45, 5, 1);
    rect("#fff0e0", 24, 49, 7, 5);
    rect("#fff0e0", 42, 49, 7, 5);
    rect("#442036", 26, 49, 3, 5);
    rect("#442036", 43, 49, 3, 5);
    rect("#da6588", 23, 55, 6, 2);
    rect("#da6588", 44, 55, 6, 2);
    rect("#712543", 35, 55, 2, 2);
    rect("#712543", 32, 59, 2, 1);
    rect("#712543", 34, 60, 4, 1);
    rect("#712543", 38, 59, 2, 1);
    rect("#a49ab4", 33, 68, 7, 2);
    rect("#26202e", 35, 66, 2, 8);
    contexto.strokeStyle = "#3d1529";
    for (const x of [12, 21, 51, 60]) {
      contexto.strokeRect(x - 3, 34, 6, 5);
      rect("#3d1529", x, 36, 2, 2);
    }
  }

  dibujarBosque(vista) {
    this.#vistaBosque = vista;
    const movil = this.#formatoMovil.matches;
    const ancho = movil ? 195 : 480;
    const alto = movil ? 422 : 270;
    const horizonte = Math.round(alto * (movil ? .38 : .26));
    const noche = vista === "descanso";
    const nombre = ArteNibuland.#escenas.get(vista) ?? "fondo";
    const fondo = this.#obtenerFondo(nombre, movil);

    if (fondo.complete && fondo.naturalWidth) {
      this.#dibujarFondo(fondo, ancho, alto);
      return;
    }

    this.#canvasBosque.width = ancho;
    this.#canvasBosque.height = alto;
    // Cada escena conserva la ubicación de las texturas al volver a dibujarse.
    this.#semilla = 274;
    this.#dibujarCielo(ancho, alto, horizonte, noche);
    this.#dibujarPastizal(ancho, alto, horizonte, noche);

    const arboles = movil
      ? [[26,122,.72],[-10,167,.62],[2,218,.8],[27,248,.8],[19,316,.68]]
      : [[44,22,1.02],[135,12,1.07],[83,79,.94],[44,105,1.05],[98,151,1.08]];
    arboles.forEach(([x, y, escala], indice) => {
      const color = noche ? "#404039" : (indice < 3 ? "#504b26" : "#63771d");
      this.#dibujarArbol(x, y, escala, color);
      this.#dibujarArbol(ancho - x, y, escala, color);
    });

    if (vista === "cultivo") this.#dibujarHuerto(ancho, alto, movil);
    this.#dibujarDestellos(ancho, alto);
  }

  #cargarImagen(nombre, alCargar) {
    const imagen = new Image();
    imagen.addEventListener("load", alCargar, { once: true });
    imagen.src = `assets/${nombre}`;
    return imagen;
  }

  #obtenerFondo(nombre, movil) {
    const formato = movil ? "movil" : "escritorio";
    const archivo = `${nombre}-${formato}.png`;
    if (!this.#fondos.has(archivo)) {
      const fondo = this.#cargarImagen(archivo, () => {
        if (this.#formatoMovil.matches === movil) this.dibujarBosque(this.#vistaBosque);
      });
      this.#fondos.set(archivo, fondo);
    }
    return this.#fondos.get(archivo);
  }

  #dibujarSprite(canvas, sprite) {
    canvas.width = sprite.naturalWidth;
    canvas.height = sprite.naturalHeight;
    const contexto = canvas.getContext("2d");
    contexto.imageSmoothingEnabled = false;
    contexto.drawImage(sprite, 0, 0);
  }

  #dibujarFondo(imagen, ancho, alto) {
    const escala = Math.min(imagen.naturalWidth / ancho, imagen.naturalHeight / alto);
    const anchoLienzo = Math.round(ancho * escala);
    const altoLienzo = Math.round(alto * escala);
    this.#canvasBosque.width = anchoLienzo;
    this.#canvasBosque.height = altoLienzo;

    const contexto = this.#bosque.contexto;
    const x = Math.round((anchoLienzo - imagen.naturalWidth) / 2);
    const y = Math.round((altoLienzo - imagen.naturalHeight) / 2);
    contexto.imageSmoothingEnabled = false;
    contexto.drawImage(imagen, x, y);
  }

  #azar() {
    this.#semilla = (this.#semilla * 16807) % 2147483647;
    return this.#semilla / 2147483647;
  }

  #dibujarCielo(ancho, alto, horizonte, noche) {
    const contexto = this.#bosque.contexto;
    const cielo = contexto.createLinearGradient(0, 0, 0, horizonte);
    cielo.addColorStop(0, noche ? "#262146" : "#80c8f3");
    cielo.addColorStop(1, noche ? "#62547b" : "#a5d9fa");
    this.#bosque.rectangulo(cielo, 0, 0, ancho, alto);

    const colorNube = noche ? "#8a7da3" : "#ffe5a8";
    for (let i = 0; i < 18; i++) {
      const x = this.#azar() * ancho;
      const y = this.#azar() * horizonte;
      for (let k = 0; k < 13; k++) {
        const dx = (this.#azar() - .5) * 55;
        const dy = (this.#azar() - .5) * 18;
        this.#bosque.rectangulo(colorNube, x + dx, y + dy, 8 + this.#azar() * 14, 4 + this.#azar() * 7);
      }
    }
  }

  #dibujarPastizal(ancho, alto, horizonte, noche) {
    const lienzo = this.#bosque;
    lienzo.rectangulo(noche ? "#484954" : "#878d48", 0, horizonte, ancho, alto - horizonte);
    for (let x = 0; x < ancho; x += 3) {
      lienzo.rectangulo(noche ? "#343548" : "#535526", x, horizonte + this.#azar() * 6 - 4, 3, 3);
    }
    for (let i = 0; i < 400; i++) {
      const x = this.#azar() * ancho;
      const y = horizonte + this.#azar() * (alto - horizonte);
      const color = this.#azar() < .5 ? "#999d56" : "#777c3f";
      lienzo.rectangulo(color, x, y, 1 + Math.floor(this.#azar() * 4), 1);
      if (i % 8 === 0) {
        lienzo.rectangulo("#5b6034", x, y, 1, 4);
        lienzo.rectangulo("#5b6034", x - 2, y - 1, 1, 3);
        lienzo.rectangulo("#5b6034", x + 2, y - 2, 1, 4);
      }
    }
  }

  #dibujarArbol(x, y, escala, color) {
    const lienzo = this.#bosque;
    const contexto = lienzo.contexto;
    contexto.save();
    contexto.translate(Math.round(x), Math.round(y));
    contexto.scale(escala, escala);
    lienzo.rectangulo("#302126", -4, 40, 8, 32);
    lienzo.rectangulo("#9e6350", -2, 44, 3, 27);
    lienzo.rectangulo("#e397b6", -13, 67, 5, 4);
    lienzo.rectangulo("#e397b6", 7, 68, 5, 4);
    lienzo.poligono(color, [
      [-40,48],[-40,38],[-35,33],[-42,26],[-42,18],[-36,12],[-29,10],[-29,3],[-21,-2],[-14,-2],
      [-12,-8],[-4,-11],[7,-11],[13,-8],[16,-3],[25,-3],[30,2],[31,9],[39,12],[43,18],[43,25],
      [37,32],[42,38],[42,49],[34,53],[23,51],[18,57],[10,57],[7,62],[-9,62],[-15,57],[-24,56],[-26,51],[-36,53]
    ], "#292126");
    for (const [a, b] of [[-15,4],[7,4],[-29,20],[24,16],[-9,24],[5,24],[-22,39],[21,40],[-2,49]]) {
      lienzo.rectangulo("#392534", a, b, 7, 6);
      lienzo.rectangulo("#e396b8", a + 1, b + 1, 5, 4);
      lienzo.rectangulo("#f4bfd3", a + 1, b + 1, 2, 2);
    }
    contexto.restore();
  }

  #dibujarHuerto(ancho, alto, movil) {
    const lienzo = this.#bosque;
    const anchoHuerto = movil ? 100 : 156;
    const altoHuerto = movil ? 96 : 132;
    const x = (ancho - anchoHuerto) / 2;
    const y = alto * .35;
    lienzo.rectangulo("#473129", x - 2, y - 2, anchoHuerto + 4, altoHuerto + 4);
    lienzo.rectangulo("#73503b", x, y, anchoHuerto, altoHuerto);
    for (let fila = 0; fila < 5; fila++) {
      const yFila = y + altoHuerto * fila / 5;
      lienzo.rectangulo("#5d3e32", x, yFila + 5, anchoHuerto, 3);
      for (let columna = 0; columna < 5; columna++) {
        const px = x + anchoHuerto * (columna + .5) / 5;
        const py = yFila + 11;
        lienzo.rectangulo("#9ca847", px, py, 2, 7);
        lienzo.rectangulo("#788937", px - 3, py - 2, 3, 4);
        lienzo.rectangulo("#b1bd5b", px + 2, py - 3, 3, 4);
      }
    }
  }

  #dibujarDestellos(ancho, alto) {
    const lienzo = this.#bosque;
    for (let i = 0; i < 47; i++) {
      const x = this.#azar() * ancho;
      const y = this.#azar() * alto;
      lienzo.rectangulo("#fff4ab", x, y, 2, 2);
      if (i % 5 === 0) {
        lienzo.rectangulo("#fff9ca", x - 2, y, 6, 2);
        lienzo.rectangulo("#fff9ca", x, y - 2, 2, 6);
      }
    }
  }
}
