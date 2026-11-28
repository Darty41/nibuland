"use strict";

const RECUERDOS_FIGMA = [
  ["El Primer Encuentro", "El día en que conociste a Nibu y empezaron su aventura."],
  ["El Primer Hechizo", "La primera mezcla que salió bien en el caldero de Nibu."],
  ["Noche Serena", "Una noche tranquila en el dormitorio de Nibu."],
  ["El Esplendor", "Nibu dio un nuevo paso en su aprendizaje de la magia."],
  ["El Adiós", "Un recuerdo de la aventura de Nibu."]
];

// Presenta el estado de la partida y asigna una acción a cada control interactivo.
class InterfazNibuland {
  static #indicadores = [
    ["felicidad", "★", "Felicidad"],
    ["energia", "ϟ", "Energía"],
    ["alimento", "🍒", "Alimento"],
    ["limpieza", "✧", "Limpieza"],
    ["hidratacion", "💧", "Hidratación"]
  ];

  #mundo;
  #interfaz;
  #ventana;
  #arte;

  constructor(mundo, arte) {
    this.#mundo = mundo;
    this.#interfaz = mundo.querySelector("#interfaz");
    this.#ventana = mundo.querySelector("#ventana");
    this.#arte = arte;
    this.#arte.dibujarNibu(mundo.querySelector("#nibu"));
  }

  mostrar(vista, partida, {
    regreso = "portada", mensaje = "", enfocar = false,
    pulsos = 0, ingrediente = null, mezclando = false, calderoVerde = false, resultadoAlquimia = null,
    visitante = "mefy", regalo = null, recolectados = 0, despertar = ""
  } = {}) {
    this.#mundo.dataset.vista = vista;
    this.#mundo.dataset.gloria = String(partida.gloria);
    this.#arte.dibujarBosque(vista === "descanso" && partida.durmiendo ? "dormitorio-noche" : vista);

    const conIndicadores = !["portada", "historia", "album", "estado", "evolucion", "evolucion-lista"].includes(vista);
    const indicadores = conIndicadores ? this.#hud(partida.nibu) : "";
    const mostrarAvisos = partida.iniciada && !["bosque", "historia", "encuentro", "visita-juego", "visita-fin"].includes(vista);
    const aviso = mostrarAvisos ? `<div data-aviso-visita>${this.#botonVisita(partida, true)}</div>` : "";
    this.#interfaz.innerHTML = indicadores + aviso + this.#contenido(vista, partida, {
      regreso, mensaje, pulsos, ingrediente, mezclando, calderoVerde, resultadoAlquimia, visitante, regalo, recolectados, despertar
    });

    this.#actualizarSprite(partida);
    const titulo = this.#interfaz.querySelector("h1");
    if (titulo) this.#arte.mostrarLogo(titulo);
    if (enfocar) {
      const accion = this.#interfaz.querySelector("[data-accion-principal]:not(:disabled)")
        ?? this.#interfaz.querySelector("button:not(:disabled)");
      accion?.focus({ preventScroll: true });
    }
  }

  mostrarModal(titulo, texto, botones, clase = "") {
    this.#ventana.className = clase;
    this.#ventana.innerHTML = `
      <h2 id="titulo-ventana">${titulo}</h2>
      ${texto ? `<p>${texto}</p>` : ""}
      ${this.#fila(botones)}`;
    if (!this.modalAbierto) this.#ventana.showModal();
  }

  mostrarMenu(botones, partida) {
    this.mostrarModal("Pausa", `<span data-aviso-visita-menu>${this.#botonVisitaMenu(partida)}</span>`, botones, "menu-pausa");
  }

  cerrarModal() {
    if (this.modalAbierto) this.#ventana.close();
  }

  mostrarRecetario() {
    const recetas = RECETAS.map(([a, b, nombre, producto]) => `<span class="receta">
      ${this.#imagen("objetos/ingrediente-" + a, INGREDIENTES[a][1])}
      <span>+</span>
      ${this.#imagen("objetos/ingrediente-" + b, INGREDIENTES[b][1])}
      <span>=</span>
      ${producto ? this.#imagenCultivo(producto, nombre) : this.#imagen("objetos/ingrediente-rana", nombre)}
    </span>`).join("");
    this.mostrarModal("Recetario", recetas + "<small>Otras combinaciones no funcionan.</small>",
      this.boton("Cerrar", "cerrar"));
  }

  get modalAbierto() {
    return this.#ventana.open;
  }

  actualizarIndicadores(partida) {
    this.#mundo.dataset.gloria = String(partida.gloria);
    this.#actualizarSprite(partida);
    const panel = this.#interfaz.querySelector(".hud");
    if (panel) panel.outerHTML = this.#hud(partida.nibu);
    const limpieza = this.#interfaz.querySelector("[data-progreso-limpieza]");
    if (limpieza) limpieza.value = partida.nibu.limpieza;
    const aviso = this.#interfaz.querySelector("[data-aviso-visita]");
    if (aviso && (aviso.firstElementChild?.dataset.visitante ?? "") !== (partida.visita ?? "")) {
      aviso.innerHTML = this.#botonVisita(partida, true);
    }
    const avisoMenu = this.#ventana.querySelector("[data-aviso-visita-menu]");
    if (avisoMenu && (avisoMenu.firstElementChild?.dataset.visitante ?? "") !== (partida.visita ?? "")) {
      avisoMenu.innerHTML = this.#botonVisitaMenu(partida);
    }

    for (const [campo] of InterfazNibuland.#indicadores) {
      const valor = this.#interfaz.querySelector(`[data-indicador="${campo}"]`);
      if (valor) valor.textContent = `${Math.round(partida.nibu[campo])}%`;
    }
  }

  actualizarCultivo(porcentaje) {
    // Se actualiza la barra sin volver a crear los botones de Cultivo.
    const barra = this.#interfaz.querySelector("[data-progreso-cultivo]");
    if (!barra || porcentaje === null) return;
    const valor = Math.floor(porcentaje);
    if (barra.value === valor) return;
    barra.value = valor;
    this.#interfaz.querySelector("[data-valor-cultivo]").textContent = `${valor}%`;
  }

  #actualizarSprite(partida) {
    const vista = this.#mundo.dataset.vista;
    const etapa = vista === "portada" ? "adolescente" : vista === "historia" || partida.etapa === "Niño"
      ? "infantil" : partida.etapa.toLowerCase();
    const animo = { Alegre: "alegre", Enojada: "enojado" }[partida.nibu.emocion] ?? "normal";
    let expresion = animo;
    if (vista === "portada" || vista === "historia") expresion = "normal";
    else if (vista === "descanso" && partida.durmiendo) expresion = "dormido";
    else if (vista === "visita-fin" || (vista === "alimentar" && partida.hartazgo)) expresion = "enojado";
    else if (["buenos-dias", "visita-juego", "evolucion-lista"].includes(vista)) expresion = "alegre";

    this.#arte.dibujarNibu(this.#mundo.querySelector("#nibu"), etapa, expresion);
    const retrato = this.#interfaz.querySelector("canvas");
    if (retrato) this.#arte.dibujarNibu(retrato, etapa, expresion);
  }

  boton(texto, accion) {
    return `<button type="button" class="decorado" data-accion="${accion}"><span class="etiqueta-boton">${texto}</span></button>`;
  }

  #contenido(vista, partida, { regreso, mensaje, pulsos, ingrediente, mezclando, calderoVerde, resultadoAlquimia, visitante, regalo, recolectados, despertar }) {
    switch (vista) {
      case "portada": return this.#portada();
      case "historia": return this.#historia();
      case "bosque": return this.#bosque(partida, mensaje);
      case "cultivo": return this.#cultivo(partida);
      case "limpiar": return this.#limpieza(partida);
      case "descanso": return this.#descanso();
      case "alquimia": return this.#alquimia(partida, ingrediente, mensaje, mezclando, calderoVerde);
      case "recoleccion": return this.#recoleccion(partida, recolectados);
      case "resultado-alquimia": return this.#resultadoAlquimia(resultadoAlquimia);
      case "estado": return this.#estado(partida);
      case "encuentro": return this.#visitante(visitante) + this.#panel(`<h2>¡${VISITANTES[visitante].nombre} vino de visita!</h2><p>Juega para ganar +5 XP.</p>
        ${this.#fila(this.boton("Jugar", "jugar-mefy") + this.boton("Ignorar", "ignorar-mefy"))}`);
      case "visita-juego": return this.#visitante(visitante) + this.#panel(`<h2>¡Qué divertido!</h2><p>Felicidad +10 · XP +5.
        ${regalo ? `Recibiste: ${INGREDIENTES[regalo][1]}.` : ""}</p>${this.#fila(this.boton("Gracias", "bosque"))}`);
      case "visita-fin": return this.#escenaDialogo(`${VISITANTES[visitante].nombre} se fue. Quizá juguemos en su próxima visita.`, "Volver");
      case "buenos-dias": return this.#escenaDialogo(despertar);
      case "evolucion": return this.#dialogo("¿Qué está pasando...? ¡Siento una energía mágica muy fuerte!") +
        `<div class="siguiente">${this.boton("Continuar", "confirmar-evolucion")}</div>`;
      case "evolucion-lista": return `<h2 class="centro titulo-evento">¡Nibu evolucionó!</h2>
        <div class="centro opciones-evento">${this.boton("Ver recuerdo", "abrir-album")}
        ${this.boton("Continuar", "bosque")}</div>` +
        this.#dialogo("Vaya, me has cuidado muy bien. ¡Gracias a tu esfuerzo ahora soy un mago poderoso!");
      case "alimentar": return this.#escenaDialogo(mensaje);
      case "libro": return this.#libro(partida);
      case "album": return this.#album(partida, regreso);
      case "energia": return this.#energia(partida, pulsos);
      case "hidratacion": return this.#hidratacion(partida.nibu);
      default: throw new RangeError(`Vista desconocida: ${vista}`);
    }
  }

  #portada() {
    return `<h1><span>Nibuland</span></h1>
      <div class="portada centro">
        ${this.boton("Jugar", "jugar")}
        ${this.boton("Álbum de recuerdos", "abrir-album")}
      </div>`;
  }

  #historia() {
    return this.#dialogo("En el bosque digital de Nibuland, un pequeño aprendiz de brujo sueña con dominar la magia... pero no puede hacerlo solo. ¿Lo acompañas?") +
      `<div class="siguiente">${this.boton("Continuar", "empezar")}</div>`;
  }

  #bosque(partida, mensaje) {
    const actividades = [
      ["Cultivo", "cultivo"], ["Limpiar", "limpiar"], ["Descanso", "descanso"],
      ["Alquimia", "alquimia"], ["Estado", "estado"], ["Libro", "abrir-album"]
    ];
    const saludo = partida.visitaRecibida
      ? "¡Hola! Soy Nibu. ¿Qué haremos hoy?"
      : "¡Hola! Soy Nibu. Tocaron la puerta. ¡Toca el corazón para ver quién vino!";
    return `${this.#botonVisita(partida)}
      <button type="button" class="pausa decorado" aria-label="Pausa" data-accion="pausa"><span class="etiqueta-boton" aria-hidden="true">Ⅱ</span></button>
      <nav class="acciones centro" aria-label="Actividades">
        ${actividades.map(([texto, accion]) => this.boton(texto, accion)).join("")}
      </nav>
      ${this.#dialogo(mensaje || saludo)}`;
  }

  #botonVisita(partida, soloActiva = false) {
    const id = partida.visita;
    if (!id && soloActiva) return "";
    const nombre = id ? VISITANTES[id].nombre : "";
    return `<button type="button" class="visita" data-accion="visita" data-visitante="${id ?? ""}"
      aria-label="${nombre ? `Visita de ${nombre}` : "Visitas"}">
      ${this.#imagen("interfaz/corazon-figma")}${nombre ? '<span class="aviso-visita" aria-hidden="true">1</span>' : ""}</button>`;
  }

  #botonVisitaMenu(partida) {
    if (!partida.visita) return "";
    const { nombre } = VISITANTES[partida.visita];
    return `<button type="button" class="decorado" data-accion="visita" data-visitante="${partida.visita}">
      <span class="etiqueta-boton">Visita de ${nombre}</span></button>`;
  }

  #cultivo(partida) {
    const etapa = partida.cultivo;
    const parcela = etapa === "cerezas" ? this.boton("Cosechar cerezas", "recoger-siembra") : "";
    const semillas = partida.ingredientes("semilla");
    const listoParaSembrar = etapa === "vacio" && semillas > 0;
    const porcentaje = partida.progresoCultivo;
    const progreso = porcentaje === null ? "" : `<div class="centro panel progreso-cultivo">
      <progress aria-label="Crecimiento de las cerezas" data-progreso-cultivo max="100" value="${Math.floor(porcentaje)}"></progress>
      <span data-valor-cultivo>${Math.floor(porcentaje)}%</span></div>`;
    return `${progreso}<div class="centro parcela-huerto">${parcela}
      <div class="semillas-huerto">${this.#imagen("objetos/ingrediente-semilla")}
        <strong aria-live="polite">Semillas ×${semillas}</strong>
        ${listoParaSembrar && !partida.durmiendo ? this.boton("Sembrar", "sembrar") : ""}
      </div></div>
      ${this.#dialogo(etapa === "vacio" ?
        (semillas ? "Siembra una semilla para cultivar cerezas." : "Consigue semillas en Alquimia, en la pantalla Recolectar, desde el nivel 4.") :
        etapa === "cerezas" ? "¡Las cerezas están listas para cosechar!" : "Tu cultivo está creciendo. Puedes volver más tarde.")}
      ${this.#volver("bosque")}<div class="bolsa-huerto">${this.boton("Bolsa", "libro")}</div>`;
  }

  #limpieza(partida) {
    return `<div class="burbujas" aria-hidden="true">
      <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
    </div><div class="siguiente">
      ${partida.banandose ? `<progress aria-label="Higiene" data-progreso-limpieza max="100" value="${partida.nibu.limpieza}"></progress>
        ${this.#valor("limpieza", partida.nibu)}` : this.boton("Continuar", "bosque")}</div>` +
      this.#dialogo(partida.banandose ? "¡Burbujas mágicas! El baño tarda cinco segundos." : "¡Ya estoy limpio y brillante! Higiene al 100%.");
  }

  #descanso() {
    return `<nav class="centro mandos-descanso" aria-label="Descanso">
      ${this.boton("Despertar", "dormir")}${this.boton("Volver", "bosque")}</nav>` +
      this.#dialogo("Zzz… Nibu recupera energía en el dormitorio. Déjala aquí de 22:00 a 06:00 para completar la noche.");
  }

  #alquimia(partida, ingrediente, mensaje, mezclando, calderoVerde) {
    const opciones = Object.entries(INGREDIENTES).map(([id, [, nombre]]) =>
      `<button class="objeto" type="button" aria-label="${nombre}" aria-pressed="${ingrediente === id}"
        data-accion="ingrediente-${id}" ${!mezclando && partida.ingredienteDesbloqueado(id) && partida.ingredientes(id) ? "" : "disabled"}>
        ${this.#imagen("objetos/ingrediente-" + id)}<span class="cantidad-ingrediente">${partida.ingredientes(id)}</span></button>`).join("");
    return `<div class="centro mesa-alquimia">
        <span class="caldero" aria-hidden="true">${this.#imagen(calderoVerde ? "objetos/caldero-verde" : "objetos/caldero-rosa")}</span>
        <div class="ingredientes">${opciones}</div>
      </div><nav class="centro mandos-alquimia" aria-label="Alquimia">
        ${this.boton("Volver", "bosque")}${this.boton("Recolectar", "recoleccion")}${this.boton("Recetas", "recetas")}</nav>` +
      this.#dialogo(mensaje || (ingrediente ? `${INGREDIENTES[ingrediente][1]} en el caldero. Toca el segundo ingrediente.` :
        "Recoge ingredientes y toca dos para mezclarlos. Abre el recetario para ver las combinaciones."));
  }

  #recoleccion(partida, recolectados) {
    const lugares = { agua: "Estanque", hoja: "Arbustos", polvo: "Noche · Niv. 3", semilla: "Semilla · Niv. 4" };
    const opciones = Object.entries(lugares).map(([id, lugar]) => `
      <button type="button" class="objeto" data-accion="recolectar-${id}"
        aria-label="Recoger ${INGREDIENTES[id][1]}: ${lugar}" ${recolectados >= 2 || !partida.puedeRecolectar(id) ? "disabled" : ""}>
        ${this.#imagen("objetos/ingrediente-" + id)}<small>${lugar}</small></button>`).join("");
    return this.#panel(`<h2>Recolectar ingredientes</h2><p>${recolectados}/2 recogidos</p>
      <div class="recoleccion-objetos">${opciones}</div>${this.#fila(this.boton("Volver", "alquimia"))}`);
  }

  #resultadoAlquimia(receta) {
    if (!receta) return this.#panel(`<h2>La mezcla falló</h2><p>Esos ingredientes no combinan. Revisa el recetario.</p>
      ${this.#fila(this.boton("Recetas", "recetas") + this.boton("Reintentar", "alquimia"))}`);
    const producto = receta[3];
    const icono = producto ? this.#imagenCultivo(producto) : this.#imagen("objetos/ingrediente-rana");
    const controles = (producto ? this.boton("Dar a Nibu", `dar-${producto}`) : "") + this.boton("Otra mezcla", "alquimia");
    return `<div class="centro premio-alquimia" aria-hidden="true">${icono}</div>
      <div class="centro mesa-alquimia" aria-hidden="true"><span class="caldero">${this.#imagen("objetos/caldero-verde")}</span></div>` +
      this.#panel(`<h2>${producto ? "¡Hechizo logrado!" : "¡Ups, una rana!"}</h2>
        <p>${producto ? `Creaste: ${receta[2]}. XP +10.` : "Aprendiste de la mezcla. XP +25."}</p>${this.#fila(controles)}`);
  }

  #escenaDialogo(texto, etiqueta = "Continuar") {
    return this.#dialogo(texto) + `<div class="siguiente">${this.boton(etiqueta, "bosque")}</div>`;
  }

  #imagen(nombre, alternativo = "") {
    return `<img src="assets/${nombre}.png" alt="${this.#escaparTexto(alternativo).replaceAll('"', '&quot;')}" draggable="false">`;
  }

  #imagenCultivo(id, alternativo = "") {
    return this.#imagen(`objetos/ingrediente-${({ cerezas: "fruta", flor: "planta", caramelo: "caramelo" })[id]}`, alternativo);
  }

  #visitante(id) {
    return `<img class="mefy-original" src="assets/personajes/${id}.png" alt="${VISITANTES[id].nombre}" draggable="false">`;
  }

  #estado(partida) {
    const valores = [
      ["Alimento", partida.nibu.alimento], ["Energía", partida.nibu.energia],
      ["Higiene", partida.nibu.limpieza], ["Felicidad", partida.nibu.felicidad],
      ["Experiencia", partida.experiencia]
    ].map(([nombre, porcentaje]) => `<label class="barra-estado">${nombre}
      <progress max="100" value="${porcentaje}"></progress><span>${Math.round(porcentaje)}%</span></label>`);
    return this.#panel(`<h2>Estado de Nibu</h2><div class="ficha-estado">
      <canvas width="72" height="96" aria-hidden="true"></canvas>
      <div>Etapa: ${partida.etapa} · Día ${partida.dias}<br>Nivel ${partida.nivel} · XP ${partida.experiencia}/100<br>
      ${partida.durmiendo ? "Dormido" : partida.somnoliento ? "Somnoliento" : partida.nibu.emocion}</div></div>
      ${valores.join("")}<p>Salud ${partida.salud}%${partida.etapa !== "Adulto" ? ` · Evolución ${partida.progresoEvolucion}%` : ""}
      ${partida.gloria ? " · Estado de Gloria" : ""}</p>
      ${this.#fila(this.boton("Jugar", "jugar-nibu"))}`) +
      `<div class="centro mandos-estado">${partida.puedeEvolucionar ? this.boton("Evolucionar", "evolucionar") : ""}
        ${this.boton("Volver", "bosque")}</div>`;
  }

  #energia(partida, pulsos) {
    const pendiente = partida.energiaPendiente;
    const completa = !pendiente && pulsos === 5;
    const instruccion = pendiente
      ? "Toca la piedra cinco veces para devolver la energía."
      : completa ? "La corriente de aire devolvió la energía al bosque." : "Absorbe el qi del bosque para alimentarte.";
    return `<section class="centro panel actividad-info" aria-label="Devolución de energía">
      <h2>Devolución de energía</h2>
      <p role="status">${instruccion}</p>
      <button type="button" data-accion-principal data-accion="absorber-energia" ${pendiente ? "disabled" : ""}>Absorber qi</button>
      </section>
      <div class="centro centro-de-piedra" data-restaurado="${completa}">
        <button type="button" class="piedra-energia" data-accion-principal data-accion="pulsar-piedra" ${pendiente ? "" : "disabled"}>
          <span>Piedra</span>
          <b>${pulsos} / 5</b>
        </button>
        ${completa ? '<span class="viento-energia" aria-hidden="true"></span>' : ""}
      </div>${this.#volver("bosque")}`;
  }

  #hidratacion(nibu) {
    return this.#panel(`<h2>Hidratación</h2>
      <p>Agua · ${this.#valor("hidratacion", nibu)}</p>
      ${this.#fila(this.boton("Dar agua", "dar-agua"))}`) + this.#volver("bosque");
  }

  #libro(partida) {
    const alimentos = Object.entries(CULTIVOS).map(([id, { nombre }]) => {
      const cantidad = partida.cantidad(id);
      return `<li><button type="button" class="ficha-bolsa ficha-bolsa-usable" data-accion="usar-${id}"
        ${cantidad ? "" : "disabled"}
        aria-label="Dar a Nibu: ${nombre}. En la bolsa: ${cantidad}.">
        ${this.#contenidoFichaBolsa(this.#imagenCultivo(id), nombre, cantidad)}
      </button></li>`;
    }).join("");
    const ingredientes = Object.entries(INGREDIENTES).map(([id, [, nombre]]) => {
      const cantidad = partida.ingredientes(id);
      const ficha = this.#contenidoFichaBolsa(this.#imagen("objetos/ingrediente-" + id), nombre, cantidad);
      if (id === "agua") {
        return `<li><button type="button" class="ficha-bolsa ficha-bolsa-usable" data-accion="dar-agua"
          ${cantidad ? "" : "disabled"} aria-label="Dar agua a Nibu. En la bolsa: ${cantidad}.">${ficha}</button></li>`;
      }
      return `<li class="ficha-bolsa">${ficha}</li>`;
    }).join("");
    return this.#panel(`<h2>Bolsa de Nibu</h2>
      <h3 id="alimentos-bolsa">Alimentos</h3>
      <ul class="objetos-bolsa" aria-labelledby="alimentos-bolsa">${alimentos}</ul>
      <h3 id="ingredientes-bolsa">Ingredientes</h3>
      <ul class="objetos-bolsa" aria-labelledby="ingredientes-bolsa">${ingredientes}</ul>
      ${this.#fila(this.boton("Álbum de recuerdos", "abrir-album"))}`) + this.#volver("cultivo");
  }

  #contenidoFichaBolsa(imagen, nombre, cantidad) {
    return `${imagen}<span>${nombre}</span><strong class="contador-bolsa">×${cantidad}</strong>`;
  }

  #album(partida, regreso) {
    const recuerdos = partida.recuerdos;
    const etapas = [["Niño", "Infantil", "infantil"], ["Adolescente", "Adolescente", "adolescente"], ["Adulto", "Adulto", "adulto"]];
    const indiceActual = etapas.findIndex(([etapa]) => etapa === partida.etapa);
    const retratos = etapas.slice(0, indiceActual + 1).map(([, nombre, id], indice) => {
      const actual = indice === indiceActual;
      return `<li class="etapa-album"${actual ? ' aria-current="true"' : ""}>
        ${this.#imagen(`personajes/nibu-${id}-normal`)}<span>${nombre}${actual ? "<small>Etapa actual</small>" : ""}</span></li>`;
    }).join("");
    const contenido = RECUERDOS_FIGMA.map(([nombre], i) => {
      const abierto = recuerdos.includes(nombre) ||
        (i === 0 && recuerdos.includes("El primer día de Nibu")) ||
        (i === 1 && recuerdos.includes("El primer elixir lunar"));
      return `<button type="button" class="entrada-recuerdo" data-accion="recuerdo-${i}"
        data-abierto="${abierto}">${abierto ? "✓" : "◇"} ${nombre}</button>`;
    }).join("");
    return `<h2 class="centro titulo-album">Libro de recuerdos</h2>
      <div class="centro libro-album">
        <section class="pagina-album" aria-labelledby="titulo-etapas">
          <h3 id="titulo-etapas">Etapas de Nibu</h3>
          <p>Día ${partida.dias}</p><ol class="etapas-album">${retratos}</ol>
        </section>
        <section class="pagina-album" aria-labelledby="titulo-recuerdos">
          <h3 id="titulo-recuerdos">Recuerdos</h3>${contenido}
        </section>
      </div>${this.#volver(regreso)}`;
  }

  #hud(nibu) {
    const valores = InterfazNibuland.#indicadores.filter(([campo]) => campo !== "limpieza").map(([campo, , nombre]) => {
      const porcentaje = Math.round(nibu[campo]);
      return `<span aria-label="${nombre} ${porcentaje}%"><b aria-hidden="true">${this.#imagen("interfaz/hud-" + campo)}</b>${porcentaje}%</span>`;
    });
    return `<div class="centro panel hud" aria-label="Estado de Nibu">${valores.join("")}</div>`;
  }

  #valor(campo, nibu) {
    return `<span data-indicador="${campo}">${Math.round(nibu[campo])}%</span>`;
  }

  #panel(contenido) {
    return `<section class="centro tarjeta panel">${contenido}</section>`;
  }

  #fila(contenido) {
    return `<div class="fila">${contenido}</div>`;
  }

  #volver(destino) {
    return `<div class="volver">${this.boton("Volver", destino)}</div>`;
  }

  #dialogo(texto) {
    return `<div class="dialogo centro">
      <img class="retrato-original" src="assets/interfaz/hud-retrato.png" alt="">
      <p class="panel" role="status">${this.#escaparTexto(texto)}</p>
    </div>`;
  }

  #escaparTexto(texto) {
    return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }
}
