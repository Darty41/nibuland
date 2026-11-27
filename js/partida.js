"use strict";

const CULTIVOS = {
  caramelo: { nombre: "caramelo", icono: "🍬", cantidad: 30 },
  cerezas: { nombre: "fruta", icono: "🍒", cantidad: 25 },
  flor: { nombre: "planta", icono: "🌸", cantidad: 15 }
};

const INGREDIENTES = {
  agua: ["💧", "Agua"], hoja: ["🌿", "Hoja"],
  polvo: ["✦", "Polvo estelar"], semilla: ["🌱", "Semilla"]
};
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

class Nibu {
  #estadisticas = { felicidad: 6, energia: 100, alimento: 100, limpieza: 100, hidratacion: 100 };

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

class Partida {
  static #clave = "nibuland.partida.v1";
  #nibu;
  #iniciada;
  #bolsa;
  #ingredientes;
  #recuerdos;
  #tiempo;
  #restauraciones;
  #energiaPendiente;
  #experiencia;
  #etapa;
  #eventos;

  constructor(datos = {}, ahora = Date.now()) {
    this.#nibu = new Nibu(datos);
    this.#iniciada = datos.inicio === true;
    this.#bolsa = Object.fromEntries(Object.keys(CULTIVOS).map(id => {
      const cantidad = datos.bolsa?.[id];
      return [id, Number.isSafeInteger(cantidad) && cantidad >= 0 ? cantidad : 0];
    }));
    this.#recuerdos = Array.isArray(datos.recuerdos)
      ? [...new Set(datos.recuerdos.filter(texto => typeof texto === "string"))]
      : [];
    this.#tiempo = Number.isFinite(datos.tiempo) ? Math.min(datos.tiempo, ahora) : ahora;
    this.#restauraciones = Number.isSafeInteger(datos.restauraciones) && datos.restauraciones >= 0
      ? datos.restauraciones
      : 0;
    this.#energiaPendiente = datos.energiaPendiente === true;
    this.#experiencia = Number.isInteger(datos.experiencia) ? Math.max(0, datos.experiencia) : 0;
    this.#etapa = Number.isInteger(datos.etapa) ? Math.min(2, Math.max(0, datos.etapa)) : 0;
    this.#ingredientes = Object.fromEntries(Object.keys(INGREDIENTES).map(id => {
      const cantidad = datos.ingredientes?.[id];
      return [id, Number.isSafeInteger(cantidad) && cantidad >= 0 ? cantidad : 0];
    }));
    const eventos = datos.eventos ?? {};
    const fecha = (valor, porDefecto) => Number.isFinite(valor) && valor > 0 ? valor : porDefecto;
    const visita = eventos.visita === null || Object.hasOwn(VISITANTES, eventos.visita)
      ? eventos.visita : datos.visita === true ? null : "mefy";
    this.#eventos = {
      nacimiento: fecha(eventos.nacimiento, this.#tiempo),
      ultimaComida: fecha(eventos.ultimaComida, this.#tiempo),
      ultimaLimpieza: fecha(eventos.ultimaLimpieza, this.#tiempo),
      ultimaActividad: fecha(eventos.ultimaActividad, this.#tiempo),
      comidaPenalizada: eventos.comidaPenalizada === true,
      limpiezaPenalizada: eventos.limpiezaPenalizada === true,
      malaHigiene: eventos.malaHigiene === true,
      hartazgoHasta: fecha(eventos.hartazgoHasta, 0),
      hartazgoPerdido: Number.isFinite(eventos.hartazgoPerdido) ? Math.max(0, Math.min(5, eventos.hartazgoPerdido)) : 0,
      limpiezaHasta: fecha(eventos.limpiezaHasta, 0),
      higieneInicial: Number.isFinite(eventos.higieneInicial) ? Math.max(0, Math.min(100, eventos.higieneInicial)) : this.#nibu.limpieza,
      enDormitorio: eventos.enDormitorio === true,
      siesta: eventos.enDormitorio === true && eventos.siesta === true,
      nocheEnCuarto: fecha(eventos.nocheEnCuarto, 0),
      desvelo: fecha(eventos.desvelo, 0),
      nocheSerena: fecha(eventos.nocheSerena, 0),
      gloriaHasta: fecha(eventos.gloriaHasta, 0),
      ultimaGloria: fecha(eventos.ultimaGloria, 0),
      visita,
      finVisita: fecha(eventos.finVisita, ahora + 3 * MINUTO),
      proximaVisita: fecha(eventos.proximaVisita, ahora + 15 * MINUTO),
      jugandoHasta: fecha(eventos.jugandoHasta, 0),
      siembra: fecha(eventos.siembra, 0)
    };
  }

  static cargar() {
    try {
      const datos = JSON.parse(localStorage.getItem(Partida.#clave));
      if (datos && typeof datos === "object") return new Partida(datos);
    } catch {
    }
    return new Partida();
  }

  get nibu() { return this.#nibu; }
  get iniciada() { return this.#iniciada; }
  get visita() { return this.#eventos.visita; }
  get visitaRecibida() { return this.visita === null; }
  get recuerdos() { return [...this.#recuerdos]; }
  get restauraciones() { return this.#restauraciones; }
  get adulto() { return this.#restauraciones >= 10; }
  get puedeRestaurar() { return this.#iniciada && this.#nibu.alimento === 100; }
  get energiaPendiente() { return this.#energiaPendiente; }
  get energiaBosque() { return this.#energiaPendiente ? 75 : 100; }
  get experiencia() { return Math.min(100, this.#experiencia); }
  get etapa() { return ["Niño", "Adolescente", "Adulto"][this.#etapa]; }
  get nivel() { return 1 + this.#etapa * 4 + Math.floor(this.experiencia / 25); }
  get dias() { return 1 + Math.floor(Math.max(0, this.#tiempo - this.#eventos.nacimiento) / DIA); }
  get salud() { return Math.round((this.#nibu.alimento + this.#nibu.limpieza + this.#nibu.energia + this.#nibu.felicidad) / 4); }
  get progresoEvolucion() {
    const dias = this.#etapa === 0 ? 8 : 22;
    const edad = Math.min(100, (this.dias - 1) * 100 / (dias - 1));
    return Math.round(edad * .4 + this.#nibu.felicidad * .25 + this.experiencia * .2 + this.salud * .15);
  }
  get puedeEvolucionar() {
    return this.#etapa < 2 && this.dias >= (this.#etapa === 0 ? 8 : 22) && this.progresoEvolucion >= 75;
  }
  get durmiendo() { return this.#estaDurmiendo(Date.now()); }
  get enDormitorio() { return this.#eventos.enDormitorio; }
  get esNoche() { return Boolean(this.#noche(Date.now())); }
  get somnoliento() { return this.#nibu.energia < 20; }
  get gloria() { return this.#eventos.gloriaHasta > Date.now(); }
  get banandose() { return this.#eventos.limpiezaHasta > 0; }
  get cultivo() {
    if (!this.#eventos.siembra) return "vacio";
    const transcurrido = Date.now() - this.#eventos.siembra;
    if (transcurrido >= CRECIMIENTO) return "planta";
    return transcurrido >= CRECIMIENTO / 3 ? "hoja" : "semilla";
  }
  get hartazgo() { return this.#eventos.hartazgoHasta > Date.now(); }

  iniciar(ahora = Date.now()) {
    if (this.#iniciada) return;
    this.#iniciada = true;
    this.#tiempo = ahora;
    for (const clave of ["nacimiento", "ultimaComida", "ultimaLimpieza", "ultimaActividad"]) {
      this.#eventos[clave] = ahora;
    }
    this.#eventos.finVisita = ahora + 3 * MINUTO;
    this.#eventos.proximaVisita = ahora + 15 * MINUTO;
    this.#recordar("El Primer Encuentro");
  }

  cantidad(id) {
    return this.#bolsa[id] ?? 0;
  }

  recibirVisita(jugar, ahora = Date.now()) {
    const id = this.visita;
    if (!id) return null;
    const visitante = VISITANTES[id];
    this.#eventos.visita = null;
    this.#eventos.ultimaActividad = ahora;
    let regalo = null;
    if (jugar) {
      this.#experiencia += 5;
      if (this.#nibu.felicidad > 80) {
        regalo = visitante.regalo;
        this.#ingredientes[regalo]++;
      }
      this.#nibu.alimentar({ campo: "felicidad", cantidad: 10 });
      this.#nibu.alimentar({ campo: "energia", cantidad: -5 });
      this.#ensuciar(15);
    } else {
      this.#nibu.alimentar({ campo: "felicidad", cantidad: -3 });
    }
    this.#actualizarRecuerdos();
    return { id, regalo };
  }

  guardarCosecha(id) {
    this.#bolsa[id]++;
    this.#recordar("La primera cosecha");
  }

  darCosecha(id) {
    const hartazgo = this.#comer(CULTIVOS[id]);
    this.#recordar("La primera cosecha");
    return hartazgo;
  }

  usarObjeto(id) {
    if (!this.cantidad(id)) return null;
    this.#bolsa[id]--;
    return { hartazgo: this.#comer(CULTIVOS[id]) };
  }

  limpiar(ahora = Date.now()) {
    if (this.banandose) return;
    this.#eventos.higieneInicial = this.#nibu.limpieza;
    this.#eventos.limpiezaHasta = ahora + 5000;
    this.#eventos.ultimaActividad = ahora;
  }

  hidratar() {
    this.#nibu.hidratar();
    this.#recordar("Una pausa para tomar agua");
  }

  absorberEnergia() {
    if (this.#energiaPendiente) return false;
    this.#nibu.alimentar({ campo: "alimento", cantidad: 100 });
    this.#energiaPendiente = true;
    this.#recordar("La primera vez que absorbió el qi del bosque");
    return true;
  }

  devolverEnergia() {
    if (!this.#energiaPendiente) return false;
    this.#energiaPendiente = false;
    this.#recordar("La primera vez que devolvió energía al bosque");
    return true;
  }

  completarRestauracion() {
    if (!this.#iniciada) return false;
    this.#restauraciones++;
    this.#recordar("La primera restauración del bosque");
    if (this.adulto) this.#recordar("Alcanzó la adultez");
    this.#activarGloria(this.#tiempo);
    return true;
  }

  comenzarDescanso(ahora = Date.now()) {
    this.#eventos.enDormitorio = true;
    const noche = this.#noche(ahora);
    if (noche?.inicio === ahora) this.#eventos.nocheEnCuarto = noche.fin;
    if (!this.#estaDurmiendo(ahora)) this.#eventos.siesta = true;
  }

  salirDormitorio(ahora = Date.now()) {
    this.descansar(ahora);
    this.#eventos.enDormitorio = false;
  }

  descansar(ahora = Date.now()) {
    if (!this.#estaDurmiendo(ahora)) return false;
    this.#eventos.siesta = false;
    const noche = this.#noche(ahora);
    if (noche) this.#eventos.desvelo = noche.fin;
    this.#eventos.ultimaActividad = ahora;
    return Boolean(noche);
  }

  jugar(ahora = Date.now()) {
    if (this.somnoliento || this.#estaDurmiendo(ahora) || this.#eventos.jugandoHasta > ahora) return false;
    this.#eventos.jugandoHasta = ahora + MINUTO;
    this.#eventos.ultimaActividad = ahora;
    this.#nibu.alimentar({ campo: "felicidad", cantidad: 5 });
    this.#nibu.alimentar({ campo: "energia", cantidad: -5 });
    this.#ensuciar(15);
    return true;
  }

  ingredientes(id) { return this.#ingredientes[id] ?? 0; }

  ingredienteDesbloqueado(id) {
    const nivel = { agua: 1, hoja: 1, polvo: 3, semilla: 4 }[id];
    return this.nivel >= nivel;
  }

  puedeRecolectar(id) {
    return id !== "semilla" && this.ingredienteDesbloqueado(id) && (id !== "polvo" || this.esNoche);
  }

  recolectar(id, comenzar) {
    if (!this.puedeRecolectar(id)) return false;
    if (comenzar) this.#ensuciar(20);
    this.#ingredientes[id]++;
    this.#eventos.ultimaActividad = Date.now();
    return true;
  }

  recogerSemillaHuerto() {
    if (!this.ingredienteDesbloqueado("semilla") || this.durmiendo) return false;
    this.#ingredientes.semilla++;
    this.#eventos.ultimaActividad = Date.now();
    return true;
  }

  sembrar(ahora = Date.now()) {
    if (this.#eventos.siembra || !this.ingredientes("semilla")) return false;
    this.#ingredientes.semilla--;
    this.#eventos.siembra = ahora;
    this.#eventos.ultimaActividad = ahora;
    return true;
  }

  recogerSiembra() {
    if (this.cultivo !== "planta") return false;
    this.#eventos.siembra = 0;
    this.guardarCosecha("flor");
    return true;
  }

  invocar(primero, segundo) {
    if (primero === segundo || !this.ingredienteDesbloqueado(primero) || !this.ingredienteDesbloqueado(segundo) ||
        !this.ingredientes(primero) || !this.ingredientes(segundo)) return undefined;
    this.#ingredientes[primero]--;
    this.#ingredientes[segundo]--;
    const receta = RECETAS.find(([a, b]) => [a, b].includes(primero) && [a, b].includes(segundo));
    this.#experiencia += receta && !receta[3] ? 25 : 10;
    this.#eventos.ultimaActividad = Date.now();
    if (receta?.[3]) this.#recordar("El Primer Hechizo");
    this.#actualizarRecuerdos();
    return receta ?? null;
  }

  aplicarHechizo(receta) {
    if (!receta?.[4]) return false;
    const [campo, cantidad] = receta[4];
    if (campo === "alimento") return this.#comer({ cantidad });
    this.#nibu.alimentar({ campo, cantidad });
    return false;
  }

  evolucionar() {
    if (!this.puedeEvolucionar) return;
    this.#etapa++;
    this.#experiencia = Math.max(0, this.#experiencia - 100);
    this.#actualizarRecuerdos();
  }

  avanzarTiempo(ahora = Date.now()) {
    if (!this.#iniciada) return false;
    const sigueLaNoche = this.#estaDurmiendo(this.#tiempo);
    const eraGloria = this.#eventos.gloriaHasta > this.#tiempo;
    const minutos = Math.floor((ahora - this.#tiempo) / MINUTO);
    if (minutos > 0) {
      // Dos días bastan para aplicar los topes de desgaste y el último ciclo nocturno.
      this.#tiempo += Math.max(0, minutos - 2880) * MINUTO;
      while (this.#tiempo + MINUTO <= ahora) {
        this.#tiempo += MINUTO;
        this.#actualizarCuidados(this.#tiempo);
        this.#pasarMinuto(this.#tiempo);
      }
      this.#actualizarRecuerdos();
    }
    const cambioCorto = this.#actualizarCuidados(ahora);
    const cambioVisita = this.#actualizarVisita(ahora);
    return cambioCorto || minutos > 0 || cambioVisita ||
      sigueLaNoche !== this.#estaDurmiendo(ahora) || eraGloria !== (this.#eventos.gloriaHasta > ahora);
  }

  aplazarTiempo(duracion) {
    if (duracion <= 0) return;
    const noche = this.#noche(this.#tiempo);
    this.#tiempo += duracion;
    for (const clave of ["ultimaComida", "ultimaLimpieza", "ultimaActividad", "hartazgoHasta",
      "limpiezaHasta", "finVisita", "proximaVisita", "jugandoHasta", "siembra"]) {
      if (this.#eventos[clave]) this.#eventos[clave] += duracion;
    }
    if (noche && this.#tiempo >= noche.fin) this.#cerrarNoche(noche, this.#tiempo);
  }

  guardar() {
    const datos = {
      ...this.#nibu.toJSON(),
      inicio: this.#iniciada,
      visita: this.visitaRecibida,
      bolsa: this.#bolsa,
      ingredientes: this.#ingredientes,
      eventos: this.#eventos,
      recuerdos: this.#recuerdos,
      tiempo: this.#tiempo,
      restauraciones: this.#restauraciones,
      energiaPendiente: this.#energiaPendiente,
      experiencia: this.#experiencia,
      etapa: this.#etapa
    };
    try {
      localStorage.setItem(Partida.#clave, JSON.stringify(datos));
    } catch {
    }
  }

  #recordar(nombre) {
    if (!this.#recuerdos.includes(nombre)) this.#recuerdos.push(nombre);
  }

  #comer(cultivo, ahora = Date.now()) {
    const hartazgo = this.#nibu.alimento > 90;
    this.#nibu.alimentar({ campo: "alimento", cantidad: cultivo.cantidad });
    if (hartazgo) {
      if (!this.#eventos.hartazgoHasta) {
        this.#eventos.hartazgoPerdido = Math.min(5, this.#nibu.felicidad);
        this.#nibu.alimentar({ campo: "felicidad", cantidad: -this.#eventos.hartazgoPerdido });
      }
      this.#eventos.hartazgoHasta = ahora + 15 * MINUTO;
    } else {
      this.#nibu.alimentar({ campo: "felicidad", cantidad: 3 });
    }
    this.#eventos.ultimaComida = ahora;
    this.#eventos.ultimaActividad = ahora;
    this.#eventos.comidaPenalizada = false;
    this.#ensuciar(10);
    return hartazgo;
  }

  #ensuciar(cantidad) {
    this.#nibu.alimentar({ campo: "limpieza", cantidad: -cantidad });
    if (this.#nibu.limpieza >= 30) {
      this.#eventos.malaHigiene = false;
    } else if (!this.#eventos.malaHigiene) {
      this.#eventos.malaHigiene = true;
      this.#nibu.alimentar({ campo: "felicidad", cantidad: -10 });
      this.#nibu.alimentar({ campo: "energia", cantidad: -15 });
    }
  }

  #actualizarCuidados(ahora) {
    const eventos = this.#eventos;
    let cambio = false;
    if (eventos.limpiezaHasta) {
      const restante = Math.max(0, eventos.limpiezaHasta - ahora);
      if (restante === 0) {
        this.#nibu.limpiar();
        eventos.ultimaLimpieza = eventos.limpiezaHasta;
        eventos.limpiezaHasta = 0;
        eventos.limpiezaPenalizada = false;
        eventos.malaHigiene = false;
        this.#recordar("Un baño entre burbujas");
        cambio = true;
      } else {
        const meta = eventos.higieneInicial + (100 - eventos.higieneInicial) * (1 - Math.min(5000, restante) / 5000);
        if (meta > this.#nibu.limpieza) {
          this.#nibu.alimentar({ campo: "limpieza", cantidad: meta - this.#nibu.limpieza });
          cambio = true;
        }
      }
    }
    if (eventos.hartazgoHasta && eventos.hartazgoHasta <= ahora) {
      this.#nibu.alimentar({ campo: "felicidad", cantidad: eventos.hartazgoPerdido });
      eventos.hartazgoHasta = 0;
      eventos.hartazgoPerdido = 0;
      cambio = true;
    }
    return cambio;
  }

  #noche(ahora) {
    const fecha = new Date(ahora);
    const hora = fecha.getHours();
    if (hora >= 6 && hora < 22) return null;
    const dia = fecha.getDate() - (hora < 6 ? 1 : 0);
    return {
      inicio: new Date(fecha.getFullYear(), fecha.getMonth(), dia, 22).getTime(),
      fin: new Date(fecha.getFullYear(), fecha.getMonth(), dia + 1, 6).getTime()
    };
  }

  #estaDurmiendo(ahora) {
    if (!this.#eventos.enDormitorio) return false;
    const noche = this.#noche(ahora);
    return this.#eventos.siesta || Boolean(noche && noche.fin !== this.#eventos.desvelo);
  }

  #pasarMinuto(ahora) {
    const eventos = this.#eventos;
    const previo = this.#noche(ahora - MINUTO);
    const noche = this.#noche(ahora);
    if (!previo && noche && this.#eventos.enDormitorio) this.#eventos.nocheEnCuarto = noche.fin;
    if (previo && !noche) this.#cerrarNoche(previo, ahora);
    if (eventos.desvelo && ahora >= eventos.desvelo) {
      this.#nibu.alimentar({ campo: "energia", cantidad: -25 });
      eventos.desvelo = 0;
    }
    const edadMinutos = Math.floor((ahora - eventos.nacimiento) / MINUTO);
    if (edadMinutos > 0 && edadMinutos % 12 === 0) {
      this.#nibu.alimentar({ campo: "alimento", cantidad: -5 });
    }
    const durmiendo = this.#estaDurmiendo(ahora);
    if (durmiendo && edadMinutos % 3 === 0) this.#nibu.alimentar({ campo: "energia", cantidad: 1 });
    if (edadMinutos > 0 && edadMinutos % 60 === 0) {
      this.#ensuciar(5);
      this.#nibu.alimentar({ campo: "hidratacion", cantidad: -5 });
      if (!durmiendo) this.#nibu.alimentar({ campo: "energia", cantidad: -2 });
      let animo = this.#nibu.limpieza >= 70 ? 2 : 0;
      if (ahora - eventos.ultimaActividad >= HORA) animo -= 3;
      if (this.#nibu.alimento < 30) animo -= 5;
      if (this.#nibu.limpieza < 30) animo -= 4;
      if (this.#nibu.energia < 20) animo -= 6;
      this.#nibu.alimentar({ campo: "felicidad", cantidad: animo });
    }
    if (!eventos.comidaPenalizada && ahora - eventos.ultimaComida >= 12 * HORA) {
      eventos.comidaPenalizada = true;
      this.#nibu.alimentar({ campo: "felicidad", cantidad: -20 });
    }
    if (!eventos.limpiezaPenalizada && ahora - eventos.ultimaLimpieza >= DIA) {
      eventos.limpiezaPenalizada = true;
      this.#nibu.alimentar({ campo: "felicidad", cantidad: -15 });
      this.#nibu.alimentar({ campo: "energia", cantidad: -10 });
    }
  }

  #cerrarNoche(noche, ahora) {
    const eventos = this.#eventos;
    eventos.siesta = false;
    if (eventos.desvelo === noche.fin) {
      this.#nibu.alimentar({ campo: "energia", cantidad: -25 });
      eventos.desvelo = 0;
    } else if (eventos.enDormitorio && eventos.nocheEnCuarto === noche.fin && eventos.nocheSerena < noche.fin) {
      this.#nibu.alimentar({ campo: "energia", cantidad: 20 });
      this.#nibu.alimentar({ campo: "felicidad", cantidad: 10 });
      eventos.nocheSerena = noche.fin;
      this.#recordar("Noche Serena");
      this.#activarGloria(ahora);
    }
  }

  #actualizarVisita(ahora) {
    const eventos = this.#eventos;
    if (eventos.visita && ahora >= eventos.finVisita) {
      eventos.visita = null;
      return true;
    }
    if (eventos.visita || ahora < eventos.proximaVisita || this.#estaDurmiendo(ahora)) return false;
    eventos.visita = Math.random() < .5 ? "mefy" : "momoy";
    eventos.finVisita = ahora + (this.#nibu.emocion === "Enojada" ? MINUTO : 3 * MINUTO);
    eventos.proximaVisita = ahora + (15 + Math.floor(Math.random() * 6)) * MINUTO;
    return true;
  }

  #activarGloria(ahora) {
    const eventos = this.#eventos;
    if (this.#restauraciones === 0 || eventos.nocheSerena <= eventos.ultimaGloria ||
        ahora - eventos.nocheSerena >= DIA) return;
    eventos.ultimaGloria = eventos.nocheSerena;
    eventos.gloriaHasta = ahora + DIA;
    this.#recordar("El Esplendor");
  }

  #actualizarRecuerdos() {
    if (this.nivel >= 5 || this.dias >= 30) this.#recordar("El Adiós");
  }
}
