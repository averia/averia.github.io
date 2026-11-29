/* MILLIS - interactivo. Uso:
   <div id="millis-interactivo"></div>
   <script src="millis-interactivo.js"></script>
   Solo ASCII: la pagina usa charset windows-1252. */
(function () {
  var host = document.getElementById('millis-interactivo');
  if (!host || host.shadowRoot) return;
  var root = host.attachShadow({ mode: 'open' });

  var MIN = 1, MAX = 1000;
  var ms = 627;            // intervalo entre numeros, en milisegundos
  var running = true;
  var last = 0;

  // Segmentos a b c d e f g de cada cifra
  var FONT = ['1111110', '0110000', '1101101', '1111001', '0110011',
              '1011011', '1011111', '1110000', '1111111', '1111011'];
  var SEG = [
    '14,5 52,5 57,10 50,17 18,17 11,10',          // a
    '59,12 64,17 61,45 55,50 49,44 52,19',        // b
    '55,54 60,59 57,87 51,92 46,85 49,60',        // c
    '10,87 42,87 49,94 44,99 8,99 3,94',          // d
    '5,54 11,60 8,85 1,92 -4,87 -1,59',           // e
    '9,12 16,19 13,44 6,50 1,45 4,17',            // f
    '8,52 15,46 47,46 53,52 46,58 14,58'          // g
  ];

  function digit(x, y, scale, cls) {
    var s = '<g class="digit ' + cls + '" transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">';
    for (var i = 0; i < 7; i++) s += '<polygon points="' + SEG[i] + '"/>';
    return s + '<circle cx="66" cy="95" r="5"/></g>';
  }

  var small = '';
  for (var i = 0; i < 4; i++) small += digit(52 + i * 66, 462, 0.7, 'small');

  var ticks = '';
  for (var t = 0; t <= 10; t++) {
    var a = (-135 + t * 27) * Math.PI / 180;
    ticks += '<line x1="' + (180 + 43 * Math.sin(a)) + '" y1="' + (610 - 43 * Math.cos(a)) +
             '" x2="' + (180 + 49 * Math.sin(a)) + '" y2="' + (610 - 49 * Math.cos(a)) + '"/>';
  }

  root.innerHTML =
    '<style>' +
    ':host{display:block;font-family:Arial,Helvetica,sans-serif;color:#222}' +
    '.wrap{max-width:420px;margin:0 auto;text-align:center}' +
    'svg{display:block;width:100%;max-width:300px;height:auto;margin:0 auto;user-select:none}' +
    '.digit polygon,.digit circle{fill:#4a4a47}' +
    '.digit polygon.on{fill:#ff1f2d}' +
    '.knob{cursor:grab;touch-action:none;outline:none}' +
    '.knob:active{cursor:grabbing}' +
    '.knob:focus-visible .ring{stroke:#1a73e8;stroke-width:3}' +
    'svg text{font-size:11px;fill:#444}' +
    '.row{display:flex;align-items:center;gap:8px;margin-top:14px}' +
    'input[type=range]{flex:1;min-width:0;accent-color:#222}' +
    'button{font:inherit;font-size:14px;background:#fff;border:1px solid #999;border-radius:4px;min-width:36px;height:32px;cursor:pointer}' +
    'button:hover{background:#eee}' +
    '.pause{margin-top:10px;padding:0 14px}' +
    'p{font-size:12px;line-height:1.5;margin:10px 0 0}' +
    '.note{color:#666}' +
    '</style>' +
    '<div class="wrap">' +
    '<svg viewBox="0 0 360 680" role="group" aria-label="MILLIS">' +
    '<rect x="15" y="5" width="330" height="670" rx="6" fill="#d9dad6" stroke="#aaa"/>' +
    '<g fill="#8d8f8c"><circle cx="30" cy="440" r="6"/><circle cx="330" cy="440" r="6"/>' +
    '<circle cx="30" cy="658" r="6"/><circle cx="330" cy="658" r="6"/></g>' +
    '<rect x="35" y="22" width="290" height="400" fill="#242424"/>' +
    digit(87, 57, 3.25 * 0.97, 'big') +
    '<rect x="35" y="452" width="290" height="90" fill="#242424"/>' +
    small +
    '<text x="180" y="556" text-anchor="middle">ms</text>' +
    '<g stroke="#555" stroke-width="1.5">' + ticks + '</g>' +
    '<text x="108" y="658" text-anchor="middle">1000</text>' +
    '<text x="252" y="658" text-anchor="middle">1</text>' +
    '<g class="knob" tabindex="0" role="slider" aria-label="Potenciometro / Potentiometer" ' +
    'aria-valuemin="' + MIN + '" aria-valuemax="' + MAX + '">' +
    '<circle class="ring" cx="180" cy="610" r="37" fill="#9a9c99"/>' +
    '<g class="rotor"><circle cx="180" cy="610" r="30" fill="#151515"/>' +
    '<rect x="177.5" y="583" width="5" height="20" rx="2" fill="#fff"/></g></g>' +
    '</svg>' +
    '<div class="row">' +
    '<button type="button" class="slower" aria-label="1 ms mas lento / slower">&minus;</button>' +
    '<input type="range" min="0" max="' + (MAX - MIN) + '" step="1" aria-label="Velocidad / Speed">' +
    '<button type="button" class="faster" aria-label="1 ms mas rapido / faster">+</button>' +
    '</div>' +
    '<button type="button" class="pause">Pausa / Pause</button>' +
    '<p>Gira el potenci&oacute;metro hasta el punto justo antes de que los n&uacute;meros dejen de ser inteligibles.<br>' +
    '<i>Turn the potentiometer to the point just before the numbers become unintelligible.</i></p>' +
    '<p class="note" hidden></p>' +
    '</div>';

  function $(s) { return root.querySelector(s); }
  var big = root.querySelectorAll('.big polygon');
  var smalls = root.querySelectorAll('.small');
  var knob = $('.knob'), rotor = $('.rotor'), range = $('input'), note = $('.note');

  function paint(polys, n) {
    for (var i = 0; i < 7; i++) polys[i].classList.toggle('on', FONT[n].charAt(i) === '1');
  }

  function newNumber() {
    var n = Math.floor(Math.random() * 10);   // como random(10) en Arduino: puede repetirse
    paint(big, n);
    host.setAttribute('data-number', n);
  }

  // Aviso cuando el intervalo es menor que un refresco de la pantalla
  var frame = 1000 / 60, prevT = 0, samples = [];
  function updateNote() {
    var limited = ms < frame - 1;
    note.hidden = !limited;
    if (limited) {
      var f = Math.round(frame);
      note.innerHTML = 'Tu pantalla solo puede mostrar un n&uacute;mero cada ~' + f +
        ' ms. Por debajo, la pieza real va m&aacute;s r&aacute;pido de lo que ves aqu&iacute;.<br>' +
        '<i>Your screen can only show one number every ~' + f + ' ms. Below that, the real piece is faster than what you see here.</i>';
    }
  }

  function setMs(v) {
    ms = Math.min(MAX, Math.max(MIN, Math.round(v)));
    var text = ('000' + ms).slice(-4);
    for (var i = 0; i < 4; i++) paint(smalls[i].querySelectorAll('polygon'), +text.charAt(i));
    var pos = (MAX - ms) / (MAX - MIN);       // 0 = lento (izquierda), 1 = rapido (derecha)
    rotor.setAttribute('transform', 'rotate(' + (-135 + 270 * pos) + ' 180 610)');
    range.value = MAX - ms;
    range.setAttribute('aria-valuetext', ms + ' ms');
    knob.setAttribute('aria-valuenow', ms);
    knob.setAttribute('aria-valuetext', ms + ' ms');
    host.setAttribute('data-ms', ms);
    updateNote();
  }

  range.addEventListener('input', function () { setMs(MAX - +range.value); });
  $('.slower').addEventListener('click', function () { setMs(ms + 1); });
  $('.faster').addEventListener('click', function () { setMs(ms - 1); });
  $('.pause').addEventListener('click', function () {
    running = !running;
    this.textContent = running ? 'Pausa / Pause' : 'Seguir / Play';
  });

  // Arrastrar el mando: derecha o arriba = mas rapido
  var drag = null;
  knob.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY, ms: ms };
    knob.setPointerCapture(e.pointerId);
    e.preventDefault();
    knob.focus();
  });
  knob.addEventListener('pointermove', function (e) {
    if (drag) setMs(drag.ms - ((e.clientX - drag.x) - (e.clientY - drag.y)) * 3);
  });
  function end() { drag = null; }
  knob.addEventListener('pointerup', end);
  knob.addEventListener('pointercancel', end);
  knob.addEventListener('wheel', function (e) {
    e.preventDefault();
    setMs(ms + (e.deltaY > 0 ? 1 : -1) * (e.shiftKey ? 1 : 10));
  }, { passive: false });
  knob.addEventListener('keydown', function (e) {
    var d = { ArrowRight: -1, ArrowUp: -1, ArrowLeft: 1, ArrowDown: 1, PageUp: -50, PageDown: 50 }[e.key];
    if (d) setMs(ms + d);
    else if (e.key === 'Home') setMs(MAX);
    else if (e.key === 'End') setMs(MIN);
    else return;
    e.preventDefault();
  });

  function loop(t) {
    if (prevT && t - prevT < 50) {
      samples.push(t - prevT);
      if (samples.length === 30) {            // mide el refresco real de la pantalla
        samples.sort(function (a, b) { return a - b; });
        frame = samples[15];
        samples = [];
        updateNote();
      }
    }
    prevT = t;
    if (running && t - last >= ms - 1) {
      newNumber();
      // mantiene el ritmo medio sin acumular el retraso de cada refresco
      last = (t - last > ms + 100) ? t : Math.min(t, Math.max(last + ms, t - frame));
    }
    requestAnimationFrame(loop);
  }

  setMs(ms);
  newNumber();
  requestAnimationFrame(loop);
})();
