"use strict";

// Conecta los controles de cada pantalla con las acciones de la partida.
class JuegoNibuland {
  #mundo;
  #partida;
  #arte;
  #interfaz;
  #vista = "portada";
  #regreso = "portada";
  #mensaje = "";
  #disparadorModal = "";
  #pulsosPiedra = 0;
  #ingrediente = null;
  #mezclaPendiente = null;
  #calderoVerde = false;
  #resultadoAlquimia = null;
  #visitante = "mefy";
  #regalo = null;
  #recolectados = 0;
  #despertar = "";
  #estadoMostrado = "";
  #cultivoMostrado = "vacio";
  #pantallas = new Set([
    "portada", "historia", "bosque", "cultivo", "limpiar", "descanso",
    "alquimia", "estado", "libro", "album", "energia", "hidratacion",
    "encuentro", "evolucion", "alimentar", "buenos-dias", "visita-juego", "visita-fin", "evolucion-lista",
    "resultado-alquimia", "recoleccion"
  ]);
  #acciones = {
    jugar: () => {
      this.#vista = !this.#partida.iniciada ? "historia" :
        this.#partida.enDormitorio ? "descanso" : "bosque";
    },
    empezar: () => {
      this.#partida.iniciar();
      this.#vista = "bosque";
    },
    "abrir-album": () => {
      this.#regreso = this.#vista;
      this.#vista = "album";
    },
    pausa: () => this.#abrirPausa(),
    visita: () => this.#mostrarVisita(),
    "jugar-mefy": () => this.#despedirVisita(true),
    "ignorar-mefy": () => this.#despedirVisita(false),
    "jugar-nibu": () => {
      if (this.#partida.jugar()) this.#aviso("¡Vamos a jugar!", "Felicidad +5 · Energía −5 · Higiene −15.");
      else this.#aviso("Nibu necesita una pausa", "Déjalo descansar o espera un minuto antes de volver a jugar.");
    },
    "como-jugar": () => this.#interfaz.mostrarModal("Cómo jugar", "Cosecha en el huerto y alimenta a Nibu.<br>Recolecta dos ingredientes para mezclarlos en el caldero y ganar XP.<br>Nibu duerme de 22:00 a 06:00. Respeta su sueño y atiende sus visitas.<br>Consulta Estado para ver cómo progresa su evolución.",
      this.#interfaz.boton("Entendido", "pausa")),
    evolucionar: () => {
      if (this.#partida.puedeEvolucionar) this.#vista = "evolucion";
    },
    "confirmar-evolucion": () => {
      if (this.#vista !== "evolucion" || !this.#partida.puedeEvolucionar) return;
      this.#partida.evolucionar();
      this.#vista = "evolucion-lista";
    },
    sembrar: () => {
      if (this.#vista !== "cultivo") return;
      if (this.#partida.durmiendo) this.#aviso("Nibu está dormido", "Podrá sembrar al despertar.");
      else if (!this.#partida.sembrar()) this.#aviso("Necesitas una semilla", "Ve a Alquimia y elige Recolectar a partir del nivel 4.");
    },
    "recoger-siembra": () => {
      if (this.#vista === "cultivo" && this.#partida.recogerSiembra()) {
        this.#aviso("¡Cosechaste 2 cerezas!", "Guardaste las cerezas en la Bolsa.");
      }
    },
    dormir: () => {
      if (this.#vista !== "descanso") return;
      const desvelo = this.#partida.descansar();
      this.#despertar = desvelo
        ? "Me despertaste antes de las 06:00. Al amanecer perderé 25% de energía."
        : `¡Ya desperté! Mi energía está al ${Math.round(this.#partida.nibu.energia)}%.`;
      this.#vista = "buenos-dias";
    },
    "dar-agua": () => {
      if (this.#partida.hidratar()) {
        this.#aviso("¡Gracias por el agua!", `Hidratación actual · ${this.#partida.nibu.hidratacion}%`);
      } else if (this.#partida.nibu.hidratacion >= 100) {
        this.#aviso("Nibu ya está hidratado", "El agua sigue en la Bolsa.");
      } else {
        this.#aviso("Necesitas agua", "Puedes recogerla en Alquimia → Recolectar.");
      }
    },
    "absorber-energia": () => {
      if (this.#partida.absorberEnergia()) this.#pulsosPiedra = 0;
    },
    "pulsar-piedra": () => {
      if (!this.#partida.energiaPendiente) return;
      this.#pulsosPiedra++;
      if (this.#pulsosPiedra === 5) this.#partida.devolverEnergia();
    },
    recetas: () => this.#interfaz.mostrarRecetario()
  };

  constructor(mundo) {
    this.#mundo = mundo;
    this.#partida = Partida.cargar();
    this.#arte = new ArteNibuland(mundo.querySelector("#bosque"));
    this.#interfaz = new InterfazNibuland(mundo, this.#arte);
  }

  iniciar() {
    this.#actualizarTiempo();
    this.#mostrarVista();

    this.#mundo.addEventListener("click", evento => {
      const control = evento.target.closest("button[data-accion]");
      if (control && !control.disabled) this.#procesar(control.dataset.accion);
    });
    this.#mundo.querySelector("#ventana").addEventListener("cancel", evento => {
      evento.preventDefault();
      this.#procesar("cerrar");
    });
    window.addEventListener("resize", () => this.#arte.dibujarBosque());
    window.addEventListener("pagehide", () => {
      this.#partida.avanzarTiempo();
      this.#partida.guardar();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) this.#actualizarTiempo();
    });
    setInterval(() => this.#actualizarTiempo(), 1000);
  }

  #procesar(accion) {
    const vistaAnterior = this.#vista;
    const modalAbierto = this.#interfaz.modalAbierto;

    if (modalAbierto) this.#interfaz.cerrarModal();

    if (this.#partida.avanzarTiempo()) this.#partida.guardar();

    if (this.#pantallas.has(accion)) {
      const activa = ["alquimia", "recoleccion"].includes(accion);
      if (activa && !this.#puedeHacerActividad()) {
        this.#aviso("Nibu tiene sueño", "Visita el dormitorio para recuperar energía.");
      } else {
        this.#vista = accion;
        if (accion === "bosque" || accion === "alquimia") this.#mensaje = "";
        if (accion === "limpiar") this.#partida.limpiar();
        if (accion === "descanso") this.#partida.comenzarDescanso();
        if (accion === "recoleccion" && vistaAnterior !== accion) this.#recolectados = 0;
        if (accion !== "alquimia") this.#ingrediente = null;
      }
    } else if (Object.hasOwn(this.#acciones, accion)) {
      this.#acciones[accion]();
    } else if (accion.startsWith("ingrediente-") && this.#vista === "alquimia") {
      this.#mezclar(accion.slice("ingrediente-".length));
    } else if (accion.startsWith("recolectar-") && this.#vista === "recoleccion") {
      const id = accion.slice("recolectar-".length);
      if (this.#recolectados < 2 && this.#puedeHacerActividad() &&
          this.#partida.recolectar(id, this.#recolectados === 0)) this.#recolectados++;
    } else if (accion.startsWith("recuerdo-") && this.#vista === "album") {
      const indice = Number(accion.slice("recuerdo-".length));
      const recuerdo = RECUERDOS_FIGMA[indice];
      if (recuerdo) {
        const [nombre, historia] = recuerdo;
        const recuerdos = this.#partida.recuerdos;
        const abierto = recuerdos.includes(nombre) ||
          (indice === 0 && recuerdos.includes("El primer día de Nibu")) ||
          (indice === 1 && recuerdos.includes("El primer elixir lunar"));
        this.#aviso(nombre, abierto ? historia : "Recuerdo bloqueado.", "Cerrar");
      }
    } else {
      this.#procesarCultivo(accion);
    }

    if (vistaAnterior === "descanso" && this.#vista !== vistaAnterior) this.#partida.salirDormitorio();
    if (vistaAnterior === "alquimia" && this.#vista !== vistaAnterior && this.#mezclaPendiente !== null) {
      clearTimeout(this.#mezclaPendiente);
      this.#mezclaPendiente = null;
      this.#mensaje = "";
    }
    this.#partida.guardar();
    if (this.#interfaz.modalAbierto) {
      if (!modalAbierto) this.#disparadorModal = accion;
      this.#interfaz.actualizarIndicadores(this.#partida);
      return;
    }

    const cambioDeVista = vistaAnterior !== this.#vista;
    const cambioDeControl = accion === "absorber-energia" || (accion === "pulsar-piedra" && this.#pulsosPiedra === 5);
    this.#mostrarVista(cambioDeVista || cambioDeControl);
    if (!cambioDeVista) {
      const destino = modalAbierto ? this.#disparadorModal : accion;
      this.#mundo.querySelector(`#interfaz [data-accion="${destino}"]`)?.focus({ preventScroll: true });
    }
  }

  #mostrarVista(enfocar = false) {
    this.#estadoMostrado = this.#partida.durmiendo ? "dormido" : this.#partida.nibu.emocion;
    this.#cultivoMostrado = this.#partida.cultivo;
    this.#interfaz.mostrar(this.#vista, this.#partida, {
      regreso: this.#regreso,
      mensaje: this.#mensaje,
      enfocar,
      pulsos: this.#pulsosPiedra,
      ingrediente: this.#ingrediente,
      mezclando: this.#mezclaPendiente !== null,
      calderoVerde: this.#calderoVerde,
      resultadoAlquimia: this.#resultadoAlquimia,
      visitante: this.#visitante,
      regalo: this.#regalo,
      recolectados: this.#recolectados,
      despertar: this.#despertar
    });
  }

  #abrirPausa() {
    this.#actualizarTiempo();
    this.#interfaz.mostrarMenu(
      this.#interfaz.boton("Continuar", "cerrar") +
      this.#interfaz.boton("Libro de recuerdos", "abrir-album") +
      this.#interfaz.boton("Cómo jugar", "como-jugar") +
      this.#interfaz.boton("Salir al inicio", "portada"), this.#partida);
  }

  #mostrarVisita() {
    if (!this.#partida.visita) {
      this.#aviso("Visitas", "El bosque está tranquilo. Las visitas llegan cada 15 minutos mientras Nibu está despierto.", "Cerrar");
    } else if (!this.#puedeHacerActividad()) {
      this.#aviso("Nibu tiene sueño", "Descansa antes de jugar con la visita.");
    } else {
      this.#visitante = this.#partida.visita;
      this.#vista = "encuentro";
    }
  }

  #despedirVisita(jugar) {
    if (this.#vista !== "encuentro" || (jugar && !this.#puedeHacerActividad())) return;
    const resultado = this.#partida.recibirVisita(jugar);
    if (!resultado) {
      this.#vista = "visita-fin";
      return;
    }
    this.#visitante = resultado.id;
    this.#regalo = resultado.regalo;
    this.#mensaje = "";
    this.#vista = jugar ? "visita-juego" : "visita-fin";
  }

  #mezclar(id) {
    if (this.#mezclaPendiente !== null || !this.#puedeHacerActividad() ||
        !this.#partida.ingredienteDesbloqueado(id) || !this.#partida.ingredientes(id)) return;
    this.#mensaje = "";
    this.#calderoVerde = false;
    if (!this.#ingrediente || this.#ingrediente === id) {
      this.#ingrediente = this.#ingrediente === id ? null : id;
      return;
    }
    const primero = this.#ingrediente;
    this.#ingrediente = null;
    this.#mensaje = "El hechizo se está preparando…";
    // Los ingredientes se gastan al finalizar. Salir antes cancela la mezcla sin consumirlos.
    this.#mezclaPendiente = setTimeout(() => {
      this.#mezclaPendiente = null;
      this.#mensaje = "";
      const receta = this.#partida.invocar(primero, id);
      if (receta !== undefined) {
        this.#resultadoAlquimia = receta;
        this.#calderoVerde = receta !== null;
        this.#vista = "resultado-alquimia";
        this.#partida.guardar();
      }
      this.#mostrarVista(!this.#interfaz.modalAbierto);
    }, 3000);
  }

  #aviso(titulo, mensaje, etiqueta = "Continuar") {
    this.#interfaz.mostrarModal(titulo, mensaje, this.#interfaz.boton(etiqueta, "cerrar"));
  }

  #procesarCultivo(accion) {
    const [operacion, id] = accion.split("-");
    if (!Object.hasOwn(CULTIVOS, id)) return;

    switch (operacion) {
      case "guardar":
        this.#partida.guardarCosecha(id);
        break;
      case "dar":
        if (this.#vista === "resultado-alquimia" && this.#resultadoAlquimia?.[3] === id) {
          const hartazgo = this.#partida.aplicarHechizo(this.#resultadoAlquimia);
          this.#resultadoAlquimia = null;
          this.#agradecerComida(hartazgo, "¡Funcionó el hechizo! Puedes preparar otra mezcla.", "alquimia");
        } else {
          this.#agradecerComida(this.#partida.darCosecha(id));
        }
        break;
      case "usar": {
        const resultado = this.#partida.usarObjeto(id);
        if (resultado) this.#agradecerComida(resultado.hartazgo);
        break;
      }
    }
  }

  #agradecerComida(hartazgo, agradecimiento = "¡Ñam, ñam! Gracias por cuidarme.", destino = "alimentar") {
    this.#mensaje = hartazgo ? "¡Estoy llenísimo! Me recuperaré del hartazgo en 15 minutos." : agradecimiento;
    this.#vista = destino;
  }

  #puedeHacerActividad() {
    return !this.#partida.durmiendo && !this.#partida.somnoliento;
  }

  #actualizarTiempo() {
    // El reloj de la partida avanza en cualquier pantalla, incluso con el menú abierto.
    const visita = this.#partida.visita;
    const banandose = this.#partida.banandose;
    if (this.#vista === "cultivo" && !this.#interfaz.modalAbierto) {
      if (this.#cultivoMostrado !== this.#partida.cultivo) this.#mostrarVista();
      else this.#interfaz.actualizarCultivo(this.#partida.progresoCultivo);
    }
    if (!this.#partida.avanzarTiempo()) return;
    this.#partida.guardar();
    if (!this.#interfaz.modalAbierto && this.#vista === "descanso" && !this.#partida.durmiendo) {
      this.#partida.salirDormitorio();
      this.#partida.guardar();
      this.#despertar = `¡Buenos días! Mi energía está al ${Math.round(this.#partida.nibu.energia)}%.`;
      this.#vista = "buenos-dias";
      this.#mostrarVista();
      return;
    }
    if (this.#vista === "encuentro" && !this.#partida.visita) {
      this.#vista = "visita-fin";
      this.#mostrarVista();
      return;
    }
    const estado = this.#partida.durmiendo ? "dormido" : this.#partida.nibu.emocion;
    if (!this.#interfaz.modalAbierto && ((this.#vista === "bosque" &&
        (visita !== this.#partida.visita || estado !== this.#estadoMostrado)) ||
        (this.#vista === "limpiar" && banandose !== this.#partida.banandose) || this.#vista === "estado")) {
      const accion = document.activeElement?.dataset.accion;
      this.#mostrarVista();
      if (accion) this.#mundo.querySelector(`#interfaz [data-accion="${accion}"]`)?.focus({ preventScroll: true });
      return;
    }
    this.#interfaz.actualizarIndicadores(this.#partida);
  }
}
