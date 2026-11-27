"use strict";

class JuegoNibuland {
  #mundo;
  #partida;
  #arte;
  #interfaz;
  #vista = "portada";
  #regreso = "portada";
  #mensaje = "";
  #pausaDesde = null;
  #disparadorModal = "";
  #faseRestauracion = "lista";
  #finRestauracion = null;
  #temporizadorRestauracion = null;
  #arbolesSanados = new Set();
  #pulsosPiedra = 0;
  #ingrediente = null;
  #resultadoAlquimia = null;
  #visitante = "mefy";
  #regalo = null;
  #recolectados = 0;
  #despertar = "";
  #estadoMostrado = "";
  #cultivoMostrado = "vacio";
  #pantallas = new Set([
    "portada", "historia", "bosque", "cultivo", "limpiar", "descanso",
    "alquimia", "estado", "libro", "album", "restauracion", "energia", "hidratacion",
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
      else if (!this.#partida.sembrar()) this.#aviso("Necesitas una semilla", "Recógela aquí en Cultivo a partir del nivel 4.");
    },
    "recoger-semilla-huerto": () => {
      if (this.#vista === "cultivo") this.#partida.recogerSemillaHuerto();
    },
    "recoger-siembra": () => {
      if (this.#vista === "cultivo" && this.#partida.recogerSiembra()) {
        this.#aviso("¡La planta creció!", "Guardaste la planta cosechada en la bolsa.");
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
      this.#partida.hidratar();
      this.#aviso("¡Gracias por el agua!", `Hidratación actual · ${this.#partida.nibu.hidratacion}%`);
    },
    "iniciar-restauracion": () => this.#iniciarRestauracion(),
    "sanar-1": () => this.#sanarArbol("1"),
    "sanar-2": () => this.#sanarArbol("2"),
    "sanar-3": () => this.#sanarArbol("3"),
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
    window.addEventListener("resize", () => this.#arte.dibujarBosque(this.#vista));
    window.addEventListener("pagehide", () => {
      if (this.#pausaDesde !== null) this.#compensarPausa();
      this.#partida.guardar();
    });
    setInterval(() => this.#actualizarTiempo(), 1000);
  }

  #procesar(accion) {
    const vistaAnterior = this.#vista;
    const modalAbierto = this.#interfaz.modalAbierto;

    if (modalAbierto) {
      this.#interfaz.cerrarModal();
      if (this.#pausaDesde !== null) {
        this.#compensarPausa();
        this.#pausaDesde = null;
      }
    }

    if (this.#pausaDesde === null && this.#partida.avanzarTiempo()) this.#partida.guardar();

    if (this.#pantallas.has(accion)) {
      if (this.#vista === "restauracion" && accion !== this.#vista) {
        this.#terminarRestauracion("lista");
      }
      const activa = ["alquimia", "recoleccion", "restauracion"].includes(accion);
      if (activa && !this.#puedeHacerActividad()) {
        this.#aviso("Nibu tiene sueño", "Visita el dormitorio para recuperar energía.");
      } else {
        this.#vista = accion;
        if (accion === "bosque") this.#mensaje = "";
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
    this.#partida.guardar();
    if (this.#interfaz.modalAbierto) {
      if (!modalAbierto) this.#disparadorModal = accion;
      this.#interfaz.actualizarIndicadores(this.#partida);
      return;
    }

    const cambioDeVista = vistaAnterior !== this.#vista;
    const cambioDeControl = accion === "iniciar-restauracion" || accion.startsWith("sanar-") ||
      accion === "absorber-energia" || (accion === "pulsar-piedra" && this.#pulsosPiedra === 5);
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
      restauracion: this.#estadoRestauracion(),
      pulsos: this.#pulsosPiedra,
      ingrediente: this.#ingrediente,
      resultadoAlquimia: this.#resultadoAlquimia,
      visitante: this.#visitante,
      regalo: this.#regalo,
      recolectados: this.#recolectados,
      despertar: this.#despertar
    });
  }

  #estadoRestauracion() {
    const segundos = this.#finRestauracion === null
      ? 5
      : Math.max(0, Math.ceil((this.#finRestauracion - Date.now()) / 1000));
    return { fase: this.#faseRestauracion, segundos, sanados: this.#arbolesSanados };
  }

  #iniciarRestauracion() {
    if (this.#vista !== "restauracion" || this.#faseRestauracion === "activa" || !this.#partida.puedeRestaurar) return;
    this.#arbolesSanados.clear();
    this.#faseRestauracion = "activa";
    this.#finRestauracion = Date.now() + 5000;
    this.#temporizadorRestauracion = setTimeout(() => {
      this.#terminarRestauracion("perdida");
      this.#mostrarVista(true);
    }, 5000);
  }

  #sanarArbol(id) {
    if (this.#faseRestauracion !== "activa") return;
    if (Date.now() >= this.#finRestauracion) {
      this.#terminarRestauracion("perdida");
      return;
    }
    this.#arbolesSanados.add(id);
    if (this.#arbolesSanados.size === 3) {
      this.#partida.completarRestauracion();
      this.#terminarRestauracion("ganada");
    }
  }

  #terminarRestauracion(fase) {
    if (this.#temporizadorRestauracion !== null) clearTimeout(this.#temporizadorRestauracion);
    this.#temporizadorRestauracion = null;
    this.#finRestauracion = null;
    this.#arbolesSanados.clear();
    this.#faseRestauracion = fase;
  }

  #abrirPausa() {
    this.#actualizarTiempo();
    this.#pausaDesde = Date.now();
    this.#interfaz.mostrarModal("Pausa", "",
      this.#interfaz.boton("Continuar", "cerrar") +
      this.#interfaz.boton("Libro de recuerdos", "abrir-album") +
      this.#interfaz.boton("Cómo jugar", "como-jugar") +
      this.#interfaz.boton("Salir al inicio", "portada"), "menu-pausa");
  }

  #compensarPausa() {
    const ahora = Date.now();
    this.#partida.aplazarTiempo(ahora - this.#pausaDesde);
    this.#pausaDesde = ahora;
  }

  #mostrarVisita() {
    if (!this.#partida.visita) {
      this.#aviso("Visitas", "El bosque está tranquilo. Una visita puede llegar cada 15 a 20 minutos.", "Cerrar");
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
    if (!this.#puedeHacerActividad() || !this.#partida.ingredienteDesbloqueado(id) || !this.#partida.ingredientes(id)) return;
    if (!this.#ingrediente || this.#ingrediente === id) {
      this.#ingrediente = this.#ingrediente === id ? null : id;
      return;
    }
    const receta = this.#partida.invocar(this.#ingrediente, id);
    this.#ingrediente = null;
    if (receta === undefined) return;
    this.#resultadoAlquimia = receta;
    this.#vista = "resultado-alquimia";
  }

  #aviso(titulo, mensaje, etiqueta = "Continuar") {
    this.#interfaz.mostrarModal(titulo, mensaje, this.#interfaz.boton(etiqueta, "cerrar"));
  }

  #procesarCultivo(accion) {
    const [operacion, id] = accion.split("-");
    if (!Object.hasOwn(CULTIVOS, id)) return;

    const cultivo = CULTIVOS[id];
    switch (operacion) {
      case "cosechar":
        this.#interfaz.mostrarModal(`¡Cosechaste ${cultivo.nombre}!`, `Alimento +${cultivo.cantidad}% · ¿Se lo das a Nibu?`,
          this.#interfaz.boton("Dar a Nibu", `dar-${id}`) + this.#interfaz.boton("Guardar", `guardar-${id}`));
        break;
      case "guardar":
        this.#partida.guardarCosecha(id);
        break;
      case "dar":
        if (this.#vista === "resultado-alquimia" && this.#resultadoAlquimia?.[3] === id) {
          const hartazgo = this.#partida.aplicarHechizo(this.#resultadoAlquimia);
          this.#agradecerComida(hartazgo, "¡Funcionó el hechizo! Gracias por cuidarme.");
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

  #agradecerComida(hartazgo, agradecimiento = "¡Ñam, ñam! Gracias por cuidarme.") {
    this.#mensaje = hartazgo ? "¡Estoy llenísimo! Me recuperaré del hartazgo en 15 minutos." : agradecimiento;
    this.#vista = "alimentar";
  }

  #puedeHacerActividad() {
    return !this.#partida.durmiendo && !this.#partida.somnoliento;
  }

  #actualizarTiempo() {
    if (this.#faseRestauracion === "activa") {
      this.#interfaz.actualizarRestauracion(this.#partida, this.#estadoRestauracion());
    }
    const podiaRestaurar = this.#partida.puedeRestaurar;
    const visita = this.#partida.visita;
    const banandose = this.#partida.banandose;
    if (this.#pausaDesde === null && this.#vista === "cultivo" && !this.#interfaz.modalAbierto &&
        this.#cultivoMostrado !== this.#partida.cultivo) this.#mostrarVista();
    if (this.#pausaDesde !== null || !this.#partida.avanzarTiempo()) return;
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
    if (this.#vista === "restauracion" && this.#faseRestauracion !== "activa" &&
        podiaRestaurar !== this.#partida.puedeRestaurar) {
      this.#mostrarVista();
      return;
    }
    this.#interfaz.actualizarIndicadores(this.#partida);
  }
}

new JuegoNibuland(document.querySelector("#mundo")).iniciar();
