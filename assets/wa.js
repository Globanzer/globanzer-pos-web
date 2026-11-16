/* Globanzer POS — el botón flotante de WhatsApp, el mismo en todas las páginas.
   Siempre a la vista; si algo importante pasa por debajo, sube lo justo (--wa-y).
   Cada página dice en el botón qué protege (data-protegidos). En la ficha, además, el botón se aparta
   mientras un campo pasa por debajo o mientras se escribe en uno (data-apartar), para no tapar ninguno. */
(function () {
  'use strict';

  var boton = document.querySelector('.wa-flota');
  if (!boton) return;
  var PROTEGIDOS = boton.getAttribute('data-protegidos') || '';
  var APARTAR = boton.getAttribute('data-apartar') || '';
  function $$(s) { return s ? Array.prototype.slice.call(document.querySelectorAll(s)) : []; }

  var subida = 0;
  var pedido = false;
  var escribiendo = false;
  function medir() {
    pedido = false;
    // el sitio propio del botón, sin la subida (se calcula del CSS, no del dibujo, que puede ir a mitad de la transición)
    var cs = getComputedStyle(boton);
    var vw = document.documentElement.clientWidth;
    var vh = document.documentElement.clientHeight;
    var base = { right: vw - parseFloat(cs.right), bottom: vh - parseFloat(cs.bottom) };
    base.left = base.right - boton.offsetWidth;
    base.top = base.bottom - boton.offsetHeight;
    var margen = 10;
    function enVista(c) { return c.width > 0 && c.height > 0 && c.bottom > 0 && c.top < vh; }
    var cajas = $$(PROTEGIDOS).map(function (el) { return el.getBoundingClientRect(); }).filter(enVista);
    var nueva = 0;
    // hasta tres vueltas: si al subir queda encima de otro, vuelve a subir
    for (var k = 0; k < 3; k++) {
      var arriba = base.top - nueva;
      var abajo = base.bottom - nueva;
      var choca = 0;
      cajas.forEach(function (c) {
        var cruzaX = c.left < base.right + margen && c.right > base.left - margen;
        var cruzaY = c.top < abajo + margen && c.bottom > arriba - margen;
        if (cruzaX && cruzaY) choca = Math.max(choca, abajo - c.top + margen);
      });
      if (!choca) break;
      nueva += choca;
    }
    nueva = Math.min(nueva, vh * 0.6);
    // en la ficha: si un campo queda debajo del botón (donde queda después de subir), o si se está escribiendo, el botón se aparta
    var apartar = escribiendo || $$(APARTAR).some(function (el) {
      var c = el.getBoundingClientRect();
      return enVista(c) && c.left < base.right + margen && c.right > base.left - margen
        && c.top < base.bottom - nueva + margen && c.bottom > base.top - nueva - margen;
    });
    boton.classList.toggle('apartado', apartar);
    if (Math.abs(nueva - subida) > 0.5) {
      subida = nueva;
      boton.style.setProperty('--wa-y', (-subida).toFixed(1) + 'px');
    }
  }
  function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(medir); } }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  // lo que aparece y se va (el «sí» del teléfono, los bloques de la ficha que se abren) cambia lo que hay debajo
  new MutationObserver(pedir).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  if (APARTAR) {
    var CAMPO = 'textarea, select, input:not([type="radio"]):not([type="checkbox"])';
    document.addEventListener('focusin', function (ev) { if (ev.target.matches && ev.target.matches(CAMPO)) { escribiendo = true; pedir(); } });
    document.addEventListener('focusout', function () { escribiendo = false; pedir(); });
  }
  pedir();
})();
