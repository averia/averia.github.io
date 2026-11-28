// Tono senoidal de 0 a 40000 Hz. La posición horizontal del puntero fija la frecuencia.
(function () {
  var MAX = 40000;
  var NIVEL = 0.15; // amplitud moderada (1 es el máximo digital)

  var pad = document.getElementById('tono-pad');
  var lienzo = document.getElementById('tono-onda');
  var lectura = document.getElementById('tono-hz');
  var boton = document.getElementById('tono-audio');
  var estado = document.getElementById('tono-estado');
  var aviso = document.getElementById('tono-aviso');

  var frecuencia = 1000;
  var encendido = false;
  var ctx = null, osc = null, ganancia = null;

  function limite() {
    // Una señal digital no puede superar la mitad de la frecuencia de muestreo.
    return ctx ? ctx.sampleRate / 2 : Infinity;
  }

  function aplicarSonido() {
    if (!ctx) return;
    var fuera = frecuencia >= limite();
    var t = ctx.currentTime;
    // Por encima del límite se silencia, para que no suene otra frecuencia en su lugar.
    var nivel = encendido && !fuera && frecuencia > 0 ? NIVEL : 0;
    if (!fuera) osc.frequency.setTargetAtTime(frecuencia, t, 0.01);
    if (fuera) {
      ganancia.gain.cancelScheduledValues(t);
      ganancia.gain.setValueAtTime(0, t);
    } else {
      ganancia.gain.setTargetAtTime(nivel, t, 0.02); // rampa para evitar chasquidos
    }
  }

  function dibujar() {
    var escala = window.devicePixelRatio || 1;
    var w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    lienzo.width = w * escala;
    lienzo.height = h * escala;
    var g = lienzo.getContext('2d');
    g.scale(escala, escala);
    // Dibujo orientativo: más ciclos cuanto más aguda es la frecuencia.
    var ciclos = frecuencia / MAX * 60 + (frecuencia > 0 ? 1 : 0);
    g.strokeStyle = '#4ff';
    g.lineWidth = 1.5;
    g.beginPath();
    for (var x = 0; x <= w; x += 0.5) {
      var y = h / 2 - Math.sin(x / w * ciclos * 2 * Math.PI) * h * 0.3;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    // Marca vertical en la posición de la frecuencia elegida
    var marca = Math.min(w - 1, Math.max(1, frecuencia / MAX * w));
    g.strokeStyle = '#c00';
    g.beginPath();
    g.moveTo(marca, 0);
    g.lineTo(marca, h);
    g.stroke();
  }

  function mostrar() {
    lectura.textContent = frecuencia + ' Hz';
    pad.setAttribute('aria-valuenow', frecuencia);
    aviso.textContent = frecuencia >= limite()
      ? 'Tu navegador no puede generar esta frecuencia (límite: ' + Math.round(limite()) + ' Hz). No hay sonido: no es una prueba de tu oído.'
      : '';
    dibujar();
  }

  function fijar(valor) {
    frecuencia = Math.round(Math.min(MAX, Math.max(0, valor)));
    aplicarSonido();
    mostrar();
  }

  function desdePuntero(e) {
    var r = pad.getBoundingClientRect();
    fijar((e.clientX - r.left) / r.width * MAX);
  }

  function iniciarAudio() {
    var Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return false;
    ctx = new Contexto();
    osc = ctx.createOscillator();
    ganancia = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = Math.min(frecuencia, limite() - 1);
    ganancia.gain.value = 0;
    osc.connect(ganancia);
    ganancia.connect(ctx.destination);
    osc.start();
    return true;
  }

  function conmutar(activar) {
    if (activar && !ctx && !iniciarAudio()) {
      aviso.textContent = 'Este navegador no permite generar sonido.';
      return;
    }
    encendido = activar;
    if (activar) ctx.resume();
    boton.setAttribute('aria-pressed', String(activar));
    boton.setAttribute('aria-label', activar ? 'Apagar el sonido' : 'Encender el sonido');
    estado.textContent = activar ? 'Sonido encendido' : 'Sonido apagado';
    aplicarSonido();
    mostrar();
  }

  boton.addEventListener('click', function () { conmutar(!encendido); });
  pad.addEventListener('pointermove', desdePuntero);
  pad.addEventListener('pointerdown', desdePuntero);

  // La web cambia de proyecto al deslizar el dedo: aquí no debe hacerlo.
  ['touchstart', 'touchend'].forEach(function (tipo) {
    pad.addEventListener(tipo, function (e) { e.stopPropagation(); }, { passive: true });
  });

  pad.addEventListener('keydown', function (e) {
    var paso = e.shiftKey ? 1000 : 100;
    var destino = {
      ArrowRight: frecuencia + paso, ArrowUp: frecuencia + paso,
      ArrowLeft: frecuencia - paso, ArrowDown: frecuencia - paso,
      Home: 0, End: MAX
    }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    fijar(destino);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && encendido) conmutar(false);
  });
  window.addEventListener('pagehide', function () { if (encendido) conmutar(false); });
  window.addEventListener('resize', dibujar);

  mostrar();
})();
