/* Color de fondo RGB para toda la web.
   Guarda el color elegido (localStorage) y lo aplica en todas las páginas y marcos.
   El texto y los enlaces cambian solos de color para seguir siendo legibles. */
(function () {
  var KEY = 'gbBg';
  var style = null;

  function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function contrast(a, b) { var l1 = lum(a), l2 = lum(b); if (l1 < l2) { var t = l1; l1 = l2; l2 = t; } return (l1 + 0.05) / (l2 + 0.05); }
  function hex(c) { return '#' + c.map(function (v) { var s = Math.round(v).toString(16); return s.length < 2 ? '0' + s : s; }).join(''); }
  function parse(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

  // Color de texto: negro o blanco, el que más contraste dé con el fondo.
  function textColor(bg) { return contrast([0, 0, 0], bg) >= contrast([255, 255, 255], bg) ? [0, 0, 0] : [255, 255, 255]; }
  // Color de enlaces: se mantiene el rojo de la web si se lee bien; si no, el primero que tenga contraste suficiente.
  function linkColor(bg, fg) {
    var cands = ['#cc0000', '#ff6b6b', '#ffb3b3', '#7a0000', '#0044cc', '#9ec5ff', '#ffe08a'];
    for (var i = 0; i < cands.length; i++) { var c = parse(cands[i]); if (contrast(c, bg) >= 4.5) return c; }
    return fg;
  }

  function build(bg) {
    var fg = textColor(bg), lk = linkColor(bg, fg);
    var B = hex(bg), F = hex(fg), L = hex(lk);
    var rgba0 = 'rgba(' + bg[0] + ',' + bg[1] + ',' + bg[2] + ',0)';
    var dark = lum(bg) < 0.18;
    return [
      ':root{--gb-bg:' + B + ';--gb-fg:' + F + '}',
      'html,body{background-color:' + B + ' !important;background-image:none !important}',
      'body.menu-body{background:linear-gradient(to bottom,' + B + ' 0%,' + rgba0 + ' 100%) !important}',
      'table,tbody,tr,td,th,[bgcolor]{background-color:transparent !important}',
      'body,p,td,th,span:not([id]),div,em,strong,b,i,li,h1,h2,h3,h4,h5,h6,small,label,font,.galleryItem,.galleryItem:hover{color:' + F + ' !important}',
      'a,a:link,a:visited{color:' + L + ' !important}',
      'a:not(:has(img)):hover,a:not(:has(img)):active{color:' + B + ' !important;background-color:' + F + ' !important}',
      'canvas#hb{mix-blend-mode:' + (dark ? 'normal' : 'multiply') + '}'
    ].join('\n');
  }

  function valid(v) { return v && v.length === 3 && v.every(function (n) { return typeof n === 'number' && n >= 0 && n <= 255; }); }

  function apply(rgb) {
    if (!valid(rgb)) { if (style && style.parentNode) style.parentNode.removeChild(style); style = null; return; }
    if (!style) { style = document.createElement('style'); style.id = 'gb-bg'; (document.head || document.documentElement).appendChild(style); }
    style.textContent = build(rgb);
    try { window.dispatchEvent(new Event('gbbg')); } catch (e) {}
  }

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); if (valid(v)) return v; } catch (e) {}
    try { if (valid(window.top.__gbBg)) return window.top.__gbBg; } catch (e) {}
    return null;
  }
  function save(rgb) {
    try { if (rgb) localStorage.setItem(KEY, JSON.stringify(rgb)); else localStorage.removeItem(KEY); } catch (e) {}
    try { window.top.__gbBg = rgb; } catch (e) {}
  }

  // Cambia el color aquí y en los demás marcos de la misma web.
  function set(rgb) {
    save(rgb); apply(rgb);
    try {
      for (var i = 0; i < window.top.frames.length; i++) {
        try { var f = window.top.frames[i]; if (f !== window && f.gbBg) f.gbBg.apply(rgb); } catch (e) {}
      }
    } catch (e) {}
  }

  window.gbBg = { get: load, set: set, apply: apply, reset: function () { set(null); } };

  // Cada vez que se carga la web (página de nivel superior, no un marco) se elige un color RGB aleatorio.
  // Los marcos (menú y contenido) y las páginas que se abren dentro de ellos usan ese mismo color.
  function randomRgb() { return [0, 0, 0].map(function () { return Math.floor(Math.random() * 256); }); }
  var framed = false;
  try { framed = window.top !== window; } catch (e) { framed = true; }
  if (!framed) { var rnd = randomRgb(); save(rnd); apply(rnd); } else { apply(load()); }
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(load()); });
})();
