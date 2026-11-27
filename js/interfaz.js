"use strict";

const RECUERDOS_FIGMA = [
  ["El Primer Encuentro", "El día en que conociste a Nibu y empezaron su aventura."],
  ["El Primer Hechizo", "La primera mezcla que salió bien en el caldero de Nibu."],
  ["Noche Serena", "Una noche tranquila en el dormitorio de Nibu."],
  ["El Esplendor", "Nibu dio un nuevo paso en su aprendizaje de la magia."],
  ["El Adiós", "Un recuerdo de la aventura de Nibu."]
];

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
    restauracion = { fase: "lista", segundos: 5, sanados: new Set() },
    pulsos = 0, ingrediente = null, resultadoAlquimia = null,
    visitante = "mefy", regalo = null, recolectados = 0, despertar = ""
  } = {}) {
    this.#mundo.dataset.vista = vista;
    this.#mundo.dataset.gloria = String(partida.gloria);
    this.#arte.dibujarBosque(vista);

    const conIndicadores = !["portada", "historia", "album", "estado", "evolucion", "evolucion-lista"].includes(vista);
    const indicadores = conIndicadores ? this.#hud(partida.nibu) : "";
    this.#interfaz.innerHTML = indicadores + this.#contenido(vista, partida, {
      regreso, mensaje, restauracion, pulsos, ingrediente, resultadoAlquimia, visitante, regalo, recolectados, despertar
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

  cerrarModal() {
    if (this.modalAbierto) this.#ventana.close();
  }

  mostrarRecetario() {
    const recetas = RECETAS.map(([a, b, nombre, producto]) => `<span class="receta">
      ${this.#imagen("ingrediente-" + a, INGREDIENTES[a][1])}
      <span>+</span>
      ${this.#imagen("ingrediente-" + b, INGREDIENTES[b][1])}
      <span>=</span>
      ${producto ? this.#imagenCultivo(producto, nombre) : this.#imagen("ingrediente-rana", nombre)}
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

    for (const [campo] of InterfazNibuland.#indicadores) {
      const valor = this.#interfaz.querySelector(`[data-indicador="${campo}"]`);
      if (valor) valor.textContent = `${Math.round(partida.nibu[campo])}%`;
    }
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

  actualizarRestauracion(partida, { segundos }, { enfocar = false } = {}) {
    const reloj = this.#interfaz.querySelector("[data-segundos-restauracion]");
    if (reloj && reloj.textContent !== String(segundos)) reloj.textContent = String(segundos);
    if (enfocar) {
      this.#interfaz.querySelector(".punto-restauracion:not(:disabled)")?.focus({ preventScroll: true });
    }
  }

  boton(texto, accion) {
    return `<button type="button" class="decorado" data-accion="${accion}"><span class="etiqueta-boton">${texto}</span></button>`;
  }

  #contenido(vista, partida, { regreso, mensaje, restauracion, pulsos, ingrediente, resultadoAlquimia, visitante, regalo, recolectados, despertar }) {
    switch (vista) {
      case "portada": return this.#portada();
      case "historia": return this.#historia();
      case "bosque": return this.#bosque(partida, mensaje);
      case "cultivo": return this.#cultivo(partida);
      case "limpiar": return this.#limpieza(partida);
      case "descanso": return this.#descanso();
      case "alquimia": return this.#alquimia(partida, ingrediente);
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
      case "album": return this.#album(partida.recuerdos, regreso);
      case "restauracion": return this.#restauracion(partida, restauracion);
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
    return `<button type="button" class="visita" aria-label="${partida.visitaRecibida ? "Visitas" : "Visitas: una visita nueva"}" data-accion="visita">
      ${this.#imagen("corazon-figma")}${partida.visitaRecibida ? "" : '<span class="aviso-visita" aria-hidden="true">1</span>'}</button>
      <button type="button" class="pausa decorado" aria-label="Pausa" data-accion="pausa"><span class="etiqueta-boton" aria-hidden="true">Ⅱ</span></button>
      <nav class="acciones centro" aria-label="Actividades">
        ${actividades.map(([texto, accion]) => this.boton(texto, accion)).join("")}
      </nav>
      ${this.#dialogo(mensaje || saludo)}`;
  }

  #cultivo(partida) {
    const opciones = Object.entries(CULTIVOS).map(([id, cultivo]) =>
      `<button class="objeto" type="button" aria-label="Cosechar ${cultivo.nombre}" data-accion="cosechar-${id}">${this.#imagenCultivo(id)}</button>`
    );
    const etapa = partida.cultivo;
    const parcela = etapa === "vacio" ? "" :
      etapa === "planta" ? this.boton("Cosechar planta", "recoger-siembra")
        : this.#imagen("ingrediente-" + etapa, etapa === "hoja" ? "Brote creciendo" : "Semilla plantada");
    const semillas = partida.ingredientes("semilla");
    const desbloqueado = partida.ingredienteDesbloqueado("semilla");
    const listoParaSembrar = etapa === "vacio" && semillas > 0;
    const accionSemillas = listoParaSembrar ? "sembrar" : "recoger-semilla-huerto";
    const etiquetaSemillas = listoParaSembrar ? "Sembrar" : desbloqueado ? "Recoger" : "Nivel 4";
    const puedeActuar = !partida.durmiendo && (listoParaSembrar || desbloqueado);
    return `<div class="centro cosechas">${opciones.join("")}</div><div class="centro parcela-huerto">${parcela}
      <div class="semillas-huerto">${this.#imagen("ingrediente-semilla")}
        <strong aria-live="polite">Semillas ×${semillas}</strong>
        <button type="button" class="decorado" data-accion="${accionSemillas}" ${puedeActuar ? "" : "disabled"}>
          <span class="etiqueta-boton">${etiquetaSemillas}</span>
        </button>
      </div></div>
      ${this.#dialogo(etapa === "vacio" ?
        "Toca un cultivo para cosecharlo o usa una semilla para sembrar una planta." :
        etapa === "planta" ? "¡Tu planta está lista para cosechar!" : "Tu planta está creciendo. Puedes volver más tarde.")}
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

  #alquimia(partida, ingrediente) {
    const opciones = Object.entries(INGREDIENTES).map(([id, [, nombre]]) =>
      `<button class="objeto" type="button" aria-label="${nombre}" aria-pressed="${ingrediente === id}"
        data-accion="ingrediente-${id}" ${partida.ingredienteDesbloqueado(id) && partida.ingredientes(id) ? "" : "disabled"}>
        ${this.#imagen("ingrediente-" + id)}<span class="cantidad-ingrediente">${partida.ingredientes(id)}</span></button>`).join("");
    return `<div class="centro mesa-alquimia">
        <span class="caldero" aria-hidden="true">${this.#imagen("caldero-rosa")}</span>
        <div class="ingredientes">${opciones}</div>
      </div><nav class="centro mandos-alquimia" aria-label="Alquimia">
        ${this.boton("Volver", "bosque")}${this.boton("Recolectar", "recoleccion")}${this.boton("Recetas", "recetas")}</nav>` +
      this.#dialogo(ingrediente ? `${INGREDIENTES[ingrediente][1]} en el caldero. Toca el segundo ingrediente.` :
        "Recoge ingredientes y toca dos para mezclarlos. Abre el recetario para ver las combinaciones.");
  }

  #recoleccion(partida, recolectados) {
    const lugares = { agua: "Estanque", hoja: "Arbustos", polvo: "Noche · Niv. 3" };
    const opciones = Object.entries(lugares).map(([id, lugar]) => `
      <button type="button" class="objeto" data-accion="recolectar-${id}"
        aria-label="Recoger ${INGREDIENTES[id][1]}: ${lugar}" ${recolectados >= 2 || !partida.puedeRecolectar(id) ? "disabled" : ""}>
        ${this.#imagen("ingrediente-" + id)}<small>${lugar}</small></button>`).join("");
    return this.#panel(`<h2>Recolectar ingredientes</h2><p>${recolectados}/2 recogidos</p>
      <div class="recoleccion-objetos">${opciones}</div>${this.#fila(this.boton("Volver", "alquimia"))}`);
  }

  #resultadoAlquimia(receta) {
    if (!receta) return this.#panel(`<h2>La mezcla falló</h2><p>Esos ingredientes no combinan. Revisa el recetario.</p>
      ${this.#fila(this.boton("Recetas", "recetas") + this.boton("Reintentar", "alquimia"))}`);
    const producto = receta[3];
    const icono = producto ? this.#imagenCultivo(producto) : this.#imagen("ingrediente-rana");
    const controles = (producto ? this.boton("Dar a Nibu", `dar-${producto}`) : "") + this.boton("Otra mezcla", "alquimia");
    return `<div class="centro premio-alquimia" aria-hidden="true">${icono}</div>
      <div class="centro mesa-alquimia" aria-hidden="true"><span class="caldero">${this.#imagen("caldero-verde")}</span></div>` +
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
    return this.#imagen(`ingrediente-${({ cerezas: "fruta", flor: "planta", caramelo: "caramelo" })[id]}`, alternativo);
  }

  #visitante(id) {
    return `<img class="mefy-original" src="assets/${id}.png" alt="${VISITANTES[id].nombre}" draggable="false">`;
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
      ${this.#fila(this.boton("Jugar", "jugar-nibu") + this.boton("Restaurar", "restauracion"))}`) +
      `<div class="centro mandos-estado">${partida.puedeEvolucionar ? this.boton("Evolucionar", "evolucionar") : ""}
        ${this.boton("Volver", "bosque")}</div>`;
  }

  #restauracion(partida, { fase, segundos, sanados }) {
    const activa = fase === "activa";
    const bloqueada = !partida.puedeRestaurar;
    const objetivo = partida.adulto
      ? "Etapa adulta"
      : `${partida.restauraciones} de 10 para llegar a la adultez`;
    let aviso = "Tienes 5 segundos para sanar los tres árboles.";
    if (fase === "ganada") aviso = "¡El sector del bosque se recuperó!";
    if (fase === "perdida") aviso = "Se acabó el tiempo. Intenta otra vez.";
    if (fase === "lista" && bloqueada) aviso = "Llena la barra de alimento para empezar.";

    const ayuda = activa
      ? `<p role="timer" aria-live="off"><b data-segundos-restauracion>${segundos}</b> s · ${sanados.size} de 3 árboles recuperados</p>`
      : `<p role="status">${aviso}</p>
        <button type="button" data-accion-principal data-accion="iniciar-restauracion" ${bloqueada ? "disabled" : ""}>
          ${fase === "lista" ? "Iniciar restauración" : "Volver a intentar"}
        </button>`;
    const arboles = ["1", "2", "3"].map(id => {
      const sano = fase === "ganada" || (activa && sanados.has(id));
      const fuego = id === "2" && !sano;
      const descripcion = sano ? "recuperado" : fuego ? "en llamas" : "marchito";
      return `<button type="button" class="punto-restauracion" data-accion-principal data-accion="sanar-${id}"
        data-sano="${sano}" aria-label="Árbol ${id} ${descripcion}" ${activa && !sano ? "" : "disabled"}>
        <span class="arbol-restauracion" aria-hidden="true"></span>
        ${fuego ? '<span class="llama-restauracion" aria-hidden="true"></span>' : ""}
        ${sano ? '<span class="viento-restauracion" aria-hidden="true"></span>' : ""}
      </button>`;
    });
    return `<section class="centro panel actividad-info" aria-label="Restauración">
      <h2>Restauración</h2>
      <p class="progreso-restauracion">${partida.restauraciones} restauraciones · ${objetivo}</p>
      ${ayuda}
      </section>
      <div class="centro sector-restauracion" data-fase="${fase}" role="group" aria-label="Sector del bosque">
        ${arboles.join("")}
      </div>${this.#volver("bosque")}`;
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
      return `<li class="ficha-bolsa">
        ${this.#contenidoFichaBolsa(this.#imagen("ingrediente-" + id), nombre, cantidad)}
      </li>`;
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

  #album(recuerdos, regreso) {
    const contenido = RECUERDOS_FIGMA.map(([nombre], i) => {
      const abierto = recuerdos.includes(nombre) ||
        (i === 0 && recuerdos.includes("El primer día de Nibu")) ||
        (i === 1 && recuerdos.includes("El primer elixir lunar"));
      return `<button type="button" class="entrada-recuerdo" data-accion="recuerdo-${i}"
        data-abierto="${abierto}">${abierto ? "✓" : "◇"} ${nombre}</button>`;
    }).join("");
    return `<h2 class="centro titulo-album">Libro de recuerdos</h2>` +
      this.#panel(`<p>Recuerdos desbloqueados</p>${contenido}<p>Toca un recuerdo para verlo.</p>`) +
      this.#volver(regreso);
  }

  #hud(nibu) {
    const valores = InterfazNibuland.#indicadores.filter(([campo]) => campo !== "limpieza").map(([campo, , nombre]) => {
      const porcentaje = Math.round(nibu[campo]);
      return `<span aria-label="${nombre} ${porcentaje}%"><b aria-hidden="true">${this.#imagen("hud-" + campo)}</b>${porcentaje}%</span>`;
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
      <img class="retrato-original" src="assets/hud-retrato.png" alt="">
      <p class="panel" role="status">${this.#escaparTexto(texto)}</p>
    </div>`;
  }

  #escaparTexto(texto) {
    return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }
}
