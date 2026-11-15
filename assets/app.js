/* Globanzer POS — muestra «Día». Sin compilar: abre con doble clic (file://).
   Sin GSAP (sin internet) o con «reducir movimiento», la página queda quieta y completa. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hayGsap = !!(window.gsap && window.ScrollTrigger);
  var movimiento = hayGsap && !reducir;
  doc.classList.add(movimiento ? 'mov' : 'estatico');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function coma(n, dec) { return n.toFixed(dec).replace('.', ','); }

  /* ---------- datos del momento: hora del teléfono y fecha de la ficha ---------- */
  var ahora = new Date();
  var hora = $('[data-hora]');
  if (hora) hora.textContent = ahora.getHours() + ':' + String(ahora.getMinutes()).padStart(2, '0');
  var fecha = $('[data-fecha]');
  if (fecha) fecha.textContent = 'hoy, ' + ahora.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' });

  /* ---------- botón flotante de WhatsApp: siempre a la vista; si algo importante pasa por debajo, sube lo justo ---------- */
  (function botonWhatsApp() {
    var boton = $('.wa-flota');
    if (!boton) return;
    var PROTEGIDOS = '.chat-si:not([hidden]), .ficha .btn, .ficha-col > .btn, .hace-marcas, .hace-cuenta, .acciones .btn, .barra .btn, .pie a';
    var subida = 0;
    var pedido = false;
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
      var cajas = $$(PROTEGIDOS).map(function (el) { return el.getBoundingClientRect(); })
        .filter(function (c) { return c.width > 0 && c.height > 0 && c.bottom > 0 && c.top < vh; });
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
      if (Math.abs(nueva - subida) > 0.5) {
        subida = nueva;
        boton.style.setProperty('--wa-y', (-subida).toFixed(1) + 'px');
      }
    }
    function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(medir); } }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    // el «sí» del teléfono aparece y se va con el scroll
    new MutationObserver(pedir).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    pedir();
  })();

  /* ---------- la pantalla del teléfono de la playa: la misma conversación, en pequeño, encima de la pantalla de la foto ---------- */
  var playaTel = $('.playa-tel');
  var playaFoto = $('.playa-foto');
  // Esquinas de la pantalla en cada foto, en fracción del ancho y del alto: arriba-izq., arriba-der., abajo-der., abajo-izq.
  var PANTALLAS = {
    vertical: { w: 1080, h: 1920, p: [[0.6970, 0.4886], [0.7456, 0.4922], [0.7109, 0.5602], [0.6622, 0.5566]] },
    horizontal: { w: 1920, h: 1080, p: [[0.8587, 0.4545], [0.8984, 0.4590], [0.8814, 0.6136], [0.8416, 0.6054]] }
  };
  var mqGrande = window.matchMedia('(min-width: 1024px)');
  // matriz que lleva un rectángulo de w×h a cuatro puntos (perspectiva)
  function matriz(w, h, p) {
    var x0 = p[0][0], y0 = p[0][1], x1 = p[1][0], y1 = p[1][1], x2 = p[2][0], y2 = p[2][1], x3 = p[3][0], y3 = p[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    var dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var det = dx1 * dy2 - dx2 * dy1;
    var a13 = (dx3 * dy2 - dx2 * dy3) / det;
    var a23 = (dx1 * dy3 - dx3 * dy1) / det;
    var a11 = x1 - x0 + a13 * x1, a21 = x3 - x0 + a23 * x3;
    var a12 = y1 - y0 + a13 * y1, a22 = y3 - y0 + a23 * y3;
    return 'matrix3d(' + [a11 / w, a12 / w, 0, a13 / w, a21 / h, a22 / h, 0, a23 / h, 0, 0, 1, 0, x0, y0, 0, 1].map(function (n) { return +n.toFixed(6); }).join(',') + ')';
  }
  function ajustarTel() {
    if (!playaTel || !playaFoto) return;
    var d = PANTALLAS[mqGrande.matches ? 'horizontal' : 'vertical'];
    var cw = playaFoto.clientWidth, ch = playaFoto.clientHeight;
    if (!cw || !ch) return;
    var s = Math.max(cw / d.w, ch / d.h);            // la foto va con object-fit: cover, centrada
    var ox = (cw - d.w * s) / 2, oy = (ch - d.h * s) / 2;
    var cx = 0, cy = 0;
    d.p.forEach(function (q) { cx += q[0] / 4; cy += q[1] / 4; });
    // un poco hacia adentro, para no tapar los dedos que pasan por el borde del teléfono
    var pts = d.p.map(function (q) {
      var x = cx + (q[0] - cx) * 0.9, y = cy + (q[1] - cy) * 0.9;
      return [x * d.w * s + ox, y * d.h * s + oy];
    });
    playaTel.style.transform = matriz(100, 200, pts);
    playaTel.classList.add('lista');
  }
  window.addEventListener('resize', ajustarTel);
  if (mqGrande.addEventListener) mqGrande.addEventListener('change', ajustarTel);
  ajustarTel();

  /* ---------- la conversación del teléfono: cada mensaje sale según se baja y se va al subir ---------- */
  var chat = { raiz: $('.chat'), si: $('.chat-si'), pasos: $$('.paso'), items: $$('.chat-msgs > [data-paso-chat]') };
  // Dónde aparece cada paso, en la fracción del recorrido de la pantalla fija:
  // 1 la foto · 2 Banzi escribe · 3 su mensaje · 4 el «sí» para tocar · 5 el «sí» enviado · 6 Banzi escribe · 7 su mensaje · 8 fin
  var UMBRALES = [0.10, 0.24, 0.34, 0.50, 0.62, 0.72, 0.80, 0.93];
  var PASO_DEL_SI = 0.63;
  chat.items.forEach(function (el) { if (el.dataset.escribe) el._texto = el.textContent; });

  function pasos(n) {
    chat.pasos.forEach(function (p) { p.classList.toggle('activo', +p.dataset.paso <= n); });
  }

  function pintarChat(p) {
    var s = 0;
    UMBRALES.forEach(function (u, k) { if (p >= u) s = k + 1; });
    chat.items.forEach(function (el) {
      var n = +el.dataset.pasoChat;
      var ver = el.hasAttribute('data-solo') ? s === n : s >= n;
      if (ver && !el.classList.contains('visto')) {
        el.classList.add('visto', 'entra');
        setTimeout(function () { el.classList.remove('entra'); }, 450);
      } else if (!ver && el.classList.contains('visto')) {
        el.classList.remove('visto', 'entra');
      }
      if (ver && el._texto) {
        // el mensaje de Banzi se va escribiendo con el scroll (y se borra al subir)
        var r = el.dataset.escribe.split(',').map(Number);
        var k = Math.max(0, Math.min(1, (p - r[0]) / (r[1] - r[0])));
        var largo = Math.max(1, Math.round(el._texto.length * k));
        if (el._largo !== largo) {
          el._largo = largo;
          el.textContent = el._texto.slice(0, largo);
          if (largo < el._texto.length) {
            var c = document.createElement('span');
            c.className = 'cursor';
            el.appendChild(c);
          }
        }
      }
    });
    chat.si.hidden = s !== 4;
    chat.raiz.classList.toggle('pide-si', s === 4);
    pasos(s >= 7 ? 3 : s >= 5 ? 2 : s >= 1 ? 1 : 0);
  }

  if (chat.raiz && !movimiento) {
    // sin movimiento: la conversación completa y la frase entera
    pasos(3);
  }

  /* ---------- el video de la entrega, sin movimiento ---------- */
  var entVideo = $('.ent-video');
  if (!movimiento && entVideo) {
    if (reducir) {
      // quieto: Banzi ya entregando el teléfono (su último cuadro)
      entVideo.poster = entVideo.dataset.final;
    } else if ('IntersectionObserver' in window) {
      // sin GSAP pero con movimiento permitido: corre una vez cuando se ve y se queda en su último cuadro
      var verEntrega = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        verEntrega.disconnect();
        var q = entVideo.play();
        if (q && q.catch) q.catch(function () { entVideo.poster = entVideo.dataset.final; });
      }, { threshold: 0.6 });
      verEntrega.observe(entVideo);
    }
  }

  /* ---------- el video de arriba ---------- */
  var video = $('.hero-video');

  if (!movimiento) {
    // Sin GSAP pero con movimiento permitido: el video corre solo, en bucle. Con «reducir movimiento»: queda la imagen fija.
    if (video && !reducir) {
      video.loop = true;
      video.autoplay = true;
      var p0 = video.play();
      if (p0 && p0.catch) p0.catch(function () { /* el navegador no dejó arrancar el video: queda la imagen fija */ });
    }
    return;
  }

  /* =================================================================
     Desde aquí, todo es movimiento con GSAP + ScrollTrigger
     ================================================================= */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // palabras que entran una por una
  function partir(el) {
    var palabras = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    palabras.forEach(function (w, i) {
      var caja = document.createElement('span');
      caja.className = 'w';
      var dentro = document.createElement('span');
      dentro.textContent = w;
      caja.appendChild(dentro);
      el.appendChild(caja);
      if (i < palabras.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return $$('.w > span', el);
  }

  // barra de progreso y barra de arriba que se esconde al bajar
  gsap.to('.progreso', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
  var barra = $('.barra');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (st) { barra.classList.toggle('oculta', st.direction === 1 && st.scroll() > 160); }
  });

  /* ---------- 1. arriba ---------- */
  var titulo = $('.titulo');
  var palabrasTitulo = partir(titulo);
  gsap.from(palabrasTitulo, { yPercent: 115, rotationX: -70, autoAlpha: 0, duration: 1.05, stagger: 0.09, ease: 'power4.out', delay: 0.15 });
  gsap.from(['.bajada', '.acciones'], { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.6 });

  // Un video que avanza con el scroll (el de arriba y el de la entrega): devuelve la función que le dice
  // en qué fracción de su largo tiene que estar (0 a 1); un bucle lo lleva ahí cuadro a cuadro.
  function videoConScroll(v) {
    var objetivo = 0;
    if (!v) return function () {};
    // iOS necesita un toque para dejar mover el video
    window.addEventListener('touchstart', function () {
      var q = v.play();
      if (q && q.then) q.then(function () { v.pause(); }).catch(function () { /* sin permiso: sigue la imagen fija */ });
    }, { once: true, passive: true });
    (function bucle() {
      if (v.readyState >= 1 && v.duration && !v.seeking) {
        var t = Math.min(v.duration - 0.05, objetivo * v.duration);
        if (Math.abs(v.currentTime - t) > 0.025) v.currentTime = t;
      }
      requestAnimationFrame(bucle);
    })();
    return function (f) { objetivo = Math.max(0, Math.min(1, f)); };
  }
  var moverVideo = videoConScroll(video);

  var hero = $('.hero');
  var media = $('.hero-media');
  var copy = $('.hero-copy');
  var mm = gsap.matchMedia();

  mm.add({ movil: '(max-width: 1023px)', grande: '(min-width: 1024px)' }, function (c) {
    var movil = c.conditions.movil;
    var flotan = $$(movil ? '.hero-flota .solo-movil' : '.hero-flota .solo-escritorio');
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top',
        end: function () { return '+=' + Math.round(window.innerHeight * (movil ? 1.4 : 1.5)); },
        pin: true, scrub: 0.6, invalidateOnRefresh: true,
        onUpdate: function (st) { moverVideo(st.progress * 1.12); }
      }
    });

    if (movil) {
      // La caja del video crece de la ventana a la pantalla entera: se ven el dueño y Banzi en todo el recorrido.
      var arriba = function () { return copy.offsetTop + copy.offsetHeight + 16; };
      tl.fromTo(media,
        { top: arriba, left: 16, width: function () { return hero.offsetWidth - 32; },
          height: function () { return hero.offsetHeight - arriba() - 16; }, borderRadius: 28 },
        { top: 0, left: 0, width: function () { return hero.offsetWidth; }, height: function () { return hero.offsetHeight; },
          borderRadius: 0, duration: 0.55, ease: 'power2.inOut' }, 0)
        .to(copy, { yPercent: -22, autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, 0.02)
        .fromTo(flotan,
          { autoAlpha: 0, scale: 0.6, rotationX: 60, z: -220 },
          { autoAlpha: 1, scale: 1, rotationX: 0, z: 0, duration: 0.2, stagger: 0.06, ease: 'back.out(1.7)' }, 0.5)
        .to(flotan, { y: function (i, el) { return -0.075 * window.innerHeight * parseFloat(el.dataset.prof || 1); }, duration: 0.3 }, 0.7);
    } else {
      tl.fromTo(media,
        { x: function () { return window.innerWidth * 0.235; }, scale: 0.82, '--r': '34px' },
        { x: 0, scale: 1, '--r': '0px', duration: 0.6, ease: 'power2.inOut' }, 0)
        .to(copy, { x: -70, autoAlpha: 0, duration: 0.32, ease: 'power1.in' }, 0.04)
        .fromTo(flotan,
          { autoAlpha: 0, z: -620, rotationY: function (i) { return i % 2 ? -55 : 55; }, rotationX: 14 },
          { autoAlpha: 1, z: 0, rotationY: function (i) { return i % 2 ? -14 : 14; }, rotationX: 4, duration: 0.3, stagger: 0.06, ease: 'power3.out' }, 0.3)
        .to(flotan, { y: function (i, el) { return -80 * parseFloat(el.dataset.prof || 1); }, duration: 0.4 }, 0.6);

      // los paneles siguen un poco al ratón (profundidad)
      var qx = flotan.map(function (el) { return gsap.quickTo(el, 'xPercent', { duration: 0.8, ease: 'power3.out' }); });
      var qy = flotan.map(function (el) { return gsap.quickTo(el, 'yPercent', { duration: 0.8, ease: 'power3.out' }); });
      var mover = function (e) {
        var mx = e.clientX / window.innerWidth - 0.5;
        var my = e.clientY / window.innerHeight - 0.5;
        flotan.forEach(function (el, i) {
          var k = parseFloat(el.dataset.prof || 1);
          qx[i](mx * 9 * k);
          qy[i](my * 12 * k);
        });
      };
      hero.addEventListener('pointermove', mover);
      return function () { hero.removeEventListener('pointermove', mover); };
    }
  });

  /* ---------- 1b. la entrega: la pantalla se queda, las frases salen con el scroll y Banzi trae el teléfono ---------- */
  var entrega = $('.entrega');
  if (entrega) {
    var entFrases = $('.ent-frases', entrega);
    var frases = $$('.ent-frase', entrega);
    var palabrasFrases = frases.map(partir);
    var entMedia = $('.ent-media', entrega);
    var entPantalla = $('.ent-pantalla', entrega);
    var pantallaImg = $('.ent-pantalla img', entrega);
    var moverEntrega = videoConScroll($('.ent-video', entrega));
    // En fracciones del recorrido fijo: cada frase tiene su tramo (entra palabra por palabra, se queda y se va; la última se queda);
    // el video corre entre DESDE y HASTA, y después queda quieto en su último cuadro (Banzi entregando el teléfono).
    var TRAMO = 0.17, DESDE = 0.60, HASTA = 0.94;
    // en el teléfono la frase va arriba del video; a los 1,5 s Banzi ya está tan cerca que su cabeza llega ahí
    var SALE_FRASE = DESDE + (HASTA - DESDE) * 1.5 / 5;
    mm.add({ movil: '(max-width: 1023px)', grande: '(min-width: 1024px)' }, function (c) {
      var movil = c.conditions.movil;
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: entrega, start: 'top top',
          end: function () { return '+=' + Math.round(window.innerHeight * 3.4); },
          pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: function (st) { moverEntrega((st.progress - DESDE) / (HASTA - DESDE)); },
          onRefresh: function (st) { moverEntrega((st.progress - DESDE) / (HASTA - DESDE)); }
        }
      });
      tl.set(entFrases, { yPercent: -50 }, 0);
      frases.forEach(function (f, i) {
        var t0 = i * TRAMO;
        tl.fromTo(palabrasFrases[i], { yPercent: 115, rotationX: -75, autoAlpha: 0 },
          { yPercent: 0, rotationX: 0, autoAlpha: 1, duration: 0.035, stagger: { amount: 0.035 }, ease: 'power3.out' }, t0);
        if (i < frases.length - 1) {
          tl.fromTo(f, { yPercent: 0, autoAlpha: 1 }, { yPercent: -24, autoAlpha: 0, duration: 0.03, ease: 'power1.in' }, t0 + TRAMO - 0.035);
        }
      });
      var t4 = (frases.length - 1) * TRAMO;
      // la pantalla del dueño, de fondo, se mueve despacio mientras salen las frases y se funde cuando entra el video de Banzi
      tl.fromTo(pantallaImg, { xPercent: -2.5, yPercent: 2.5, scale: 1 }, { xPercent: 2.5, yPercent: -2.5, scale: 1.04, duration: t4 + 0.08 }, 0)
        .fromTo(entPantalla, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.05, ease: 'power1.in' }, t4 + 0.03);
      if (movil) {
        // la última frase sube arriba, Banzi entra detrás en toda la pantalla, y la frase se va antes de que él llegue
        tl.to(entFrases, { top: 92, yPercent: 0, scale: 0.78, duration: 0.04, ease: 'power2.inOut' }, t4 + 0.07);
        tl.fromTo(entMedia, { autoAlpha: 0, scale: 1.1 }, { autoAlpha: 1, scale: 1, duration: 0.06, ease: 'power2.out' }, t4 + 0.06);
        tl.to(entFrases, { autoAlpha: 0, y: -24, duration: 0.03, ease: 'power1.in' }, SALE_FRASE - 0.03);
      } else {
        // la última frase queda a la izquierda y Banzi entra a la derecha
        tl.fromTo(entMedia, { autoAlpha: 0, x: 90, rotationY: -16, transformPerspective: 1200 },
          { autoAlpha: 1, x: 0, rotationY: 0, duration: 0.06, ease: 'power2.out' }, t4 + 0.05);
      }
      tl.set({}, {}, 1); // el largo de la línea de tiempo es 1: las posiciones de arriba son fracciones del recorrido
    });
  }

  /* ---------- palabras de las frases, al llegar ---------- */
  $$('[data-palabras]').forEach(function (el) {
    if (el === titulo) return;
    var ws = partir(el);
    gsap.from(ws, {
      yPercent: 115, rotationX: -75, autoAlpha: 0, duration: 0.85, stagger: 0.07, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  });

  /* ---------- 2. teléfono: la pantalla se queda; el scroll avanza la conversación y el teléfono se inclina ---------- */
  var telefono = $('.telefono');
  gsap.from('.paso', {
    yPercent: 60, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out',
    scrollTrigger: { trigger: telefono, start: 'top 85%', toggleActions: 'play none none reverse' }
  });
  var tlTel = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: telefono, start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * 2.2); },
      pin: true, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: function (st) { pintarChat(st.progress); },
      onRefresh: function (st) { pintarChat(st.progress); }
    }
  });
  tlTel.fromTo('.tel-3d', { rotationY: -18, rotationX: 10, rotationZ: 3 }, { rotationY: 8, rotationX: -4, rotationZ: -1, duration: 1 });
  pintarChat(0);
  // tocar el «sí» lleva el scroll al paso en que el dueño lo manda
  chat.si.addEventListener('click', function () {
    var st = tlTel.scrollTrigger;
    window.scrollTo({ top: Math.round(st.start + (st.end - st.start) * PASO_DEL_SI), behavior: 'smooth' });
  });

  /* ---------- paneles: lo que hace cada uno cuando aparece o cuando lo tocan ---------- */
  function contar(tl, el, desde, hasta, cuando) {
    var o = { v: desde };
    tl.fromTo(o, { v: desde }, {
      v: hasta, duration: 0.9, ease: 'power2.out',
      onUpdate: function () { el.textContent = coma(o.v, 2); }
    }, cuando);
  }

  function micro(panel) {
    var tl = gsap.timeline({ paused: true });
    var ok = $$('.ok', panel);
    if (panel.classList.contains('p-carga')) {
      tl.from($$('.p-fila', panel), { x: 26, autoAlpha: 0, stagger: 0.14, duration: 0.45, ease: 'power3.out' })
        .from($$('.etq', panel), { scale: 0, autoAlpha: 0, stagger: 0.14, duration: 0.4, ease: 'back.out(2.4)' }, 0.25)
        .from($('.p-pie', panel), { y: 10, autoAlpha: 0, duration: 0.4 }, '-=0.1')
        .from(ok, { scale: 0, duration: 0.45, ease: 'back.out(3)' }, '-=0.2');
    } else if (panel.classList.contains('p-venta')) {
      var total = $('[data-cuenta]', panel);
      contar(tl, total, 0, parseFloat(total.dataset.cuenta), 0);
      tl.from($$('.pago', panel), { y: 14, autoAlpha: 0, stagger: 0.18, duration: 0.45, ease: 'power3.out' }, 0.3)
        .from($$('.pago .ok', panel), { scale: 0, stagger: 0.18, duration: 0.4, ease: 'back.out(3)' }, 0.55)
        .from($('.p-pie', panel), { y: 10, autoAlpha: 0, duration: 0.4 }, 1)
        .from($('.p-pie .ok', panel), { scale: 0, duration: 0.45, ease: 'back.out(3)' }, 1.15);
    } else if (panel.classList.contains('p-fiado')) {
      var queda = $('[data-cuenta]', panel);
      tl.from($$('.p-fila', panel), { x: 22, autoAlpha: 0, stagger: 0.16, duration: 0.45, ease: 'power3.out' })
        .fromTo($('.barra-fiado i', panel), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power3.out' }, 0.45);
      contar(tl, queda, parseFloat(queda.dataset.desde), parseFloat(queda.dataset.cuenta), 0.45);
    } else if (panel.classList.contains('p-cierre')) {
      tl.fromTo($$('.graf i', panel), { scaleY: 0 }, { scaleY: 1, stagger: 0.07, duration: 0.6, ease: 'power3.out' });
      tl.from($('.p-pie', panel), { y: 10, autoAlpha: 0, duration: 0.4 }, '-=0.2')
        .from($('.p-pie .ok', panel), { scale: 0, duration: 0.45, ease: 'back.out(3)' }, '-=0.2');
    } else if (panel.classList.contains('p-si')) {
      tl.from($('.p-pregunta', panel), { y: 12, autoAlpha: 0, duration: 0.45, ease: 'power3.out' })
        .from($('.p-botones', panel), { y: 12, autoAlpha: 0, duration: 0.45, ease: 'power3.out' }, '-=0.2')
        .fromTo($('.toque', panel), { scale: 0.4, autoAlpha: 1 }, { scale: 1.9, autoAlpha: 0, duration: 0.7, ease: 'power2.out' }, '+=0.35')
        .fromTo($('.b-si', panel), { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, '<')
        .from($('.p-guardado', panel), { y: 8, autoAlpha: 0, duration: 0.4, ease: 'power3.out' }, '-=0.3');
    }
    return tl;
  }

  // inclinación 3D que sigue al ratón o al dedo
  function inclinable(el) {
    var t = $('.tilt', el);
    if (!t) return;
    var max = parseFloat(el.dataset.tilt) || 8;
    var rx = gsap.quickTo(t, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    var ry = gsap.quickTo(t, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    var reloj = 0;
    function apuntar(e) {
      var r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * max * 2);
      rx(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
    }
    el.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') apuntar(e); });
    el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    el.addEventListener('pointerdown', function (e) {
      apuntar(e);
      clearTimeout(reloj);
      reloj = setTimeout(function () { rx(0); ry(0); }, 700);
    });
  }
  $$('[data-tilt]').forEach(inclinable);

  /* ---------- 3. lo que hace: la página se queda y la cámara avanza en profundidad por las cinco escenas ---------- */
  (function servicios() {
    var sec = $('.hace');
    var escenas = $$('.esc', sec);
    var N = escenas.length;
    var capa = $('.hace-frases', sec);
    // la frase de cada escena va en una capa fija; la original queda para los lectores de pantalla
    var frases = escenas.map(function (e) {
      var copia = $('.esc-frase', e).cloneNode(true);
      capa.appendChild(copia);
      copia._palabras = partir(copia);
      return copia;
    });
    var fondos = $$('.hace-fondos .hf', sec);
    var cuenta = $('.hace-cuenta b', sec);
    var marcas = $$('.hace-marcas button', sec);
    var micros = escenas.map(function (e) { return micro($('.panel', e)); });
    var activo = -1;

    function activar(i) {
      activo = i;
      cuenta.textContent = ('0' + (i + 1)).slice(-2);
      marcas.forEach(function (m, k) { m.classList.toggle('on', k === i); });
      fondos.forEach(function (f, k) { f.classList.toggle('on', k === i); });
      frases.forEach(function (f, k) {
        if (k === i) {
          // overwrite: si una escena pasó rápido, su «apagar» de 0,2 s no debe volver a esconder esta frase
          gsap.set(f, { autoAlpha: 1, overwrite: true });
          gsap.fromTo(f._palabras, { yPercent: 115, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, ease: 'power3.out', overwrite: true });
        } else {
          gsap.to(f, { autoAlpha: 0, duration: 0.2, overwrite: true });
        }
      });
      micros[i].restart();
    }

    function pintar(p) {
      var pos = p * (N - 1);
      var grande = window.innerWidth >= 1024;
      var D = grande ? 1400 : 1050;
      escenas.forEach(function (el, i) {
        var rel = i - pos; // > 0 viene de lejos; < 0 ya pasó al lado de la cámara
        var op = rel >= 0 ? 1 - rel * 0.55 : 1 + rel * 1.7;
        op = Math.max(0, Math.min(1, op));
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
        el.style.zIndex = String(100 - Math.round(Math.abs(rel) * 10));
        el.style.transform = 'translate3d(' + (rel * (grande ? -5 : 0)).toFixed(2) + '%,' + (rel * -6).toFixed(2) + '%,' +
          (-rel * D).toFixed(1) + 'px) rotateY(' + (rel * -8).toFixed(2) + 'deg) rotateX(' + (rel * 3).toFixed(2) + 'deg)';
      });
      var i = Math.max(0, Math.min(N - 1, Math.round(pos)));
      if (i !== activo) activar(i);
    }

    var st = ScrollTrigger.create({
      trigger: sec, start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * (N - 1) * 0.85); },
      pin: true, scrub: true, invalidateOnRefresh: true,
      snap: { snapTo: 1 / (N - 1), duration: { min: 0.25, max: 0.7 }, delay: 0.1, ease: 'power2.inOut' },
      onUpdate: function (s) { pintar(s.progress); },
      onRefresh: function (s) { pintar(s.progress); }
    });
    pintar(0);

    function irA(i) {
      var y = st.start + (st.end - st.start) * (i / (N - 1));
      window.scrollTo({ top: Math.round(y) + 1, behavior: 'smooth' });
    }
    marcas.forEach(function (m) { m.addEventListener('click', function (e) { e.stopPropagation(); irA(+m.dataset.ir); }); });
    // tocar una escena lleva a la siguiente; en la última, sigue a la página
    $('.hace-mundo', sec).addEventListener('click', function () {
      if (activo < N - 1) irA(activo + 1);
      else window.scrollTo({ top: Math.round(st.end + window.innerHeight * 0.6), behavior: 'smooth' });
    });
  })();

  /* ---------- la playa: la pantalla se queda y la conversación con Banzi sale con el scroll, en grande y en el teléfono ---------- */
  var playa = $('.playa');
  var burbujas = $$('.pc-msgs > [data-paso]');
  var barras = $$('.playa-tel > .mt');
  var ventanaPlaya = $('.playa-chat');
  // 1 pregunta · 2 Banzi escribe · 3 respuesta · 4 pregunta · 5 Banzi escribe · 6 respuesta
  var UMBRALES_PLAYA = [0.10, 0.22, 0.32, 0.52, 0.64, 0.74];
  function marcar(el, ver) {
    if (ver && !el.classList.contains('visto')) {
      el.classList.add('visto', 'entra');
      setTimeout(function () { el.classList.remove('entra'); }, 450);
    } else if (!ver && el.classList.contains('visto')) {
      el.classList.remove('visto', 'entra');
    }
  }
  function pintarPlaya(p) {
    var s = 0;
    UMBRALES_PLAYA.forEach(function (u, k) { if (p >= u) s = k + 1; });
    // en un teléfono bajo caben tres burbujas sin tapar el teléfono de la foto; como en un chat, la más vieja sube y se va
    var bajo = window.innerWidth < 1024 ? window.innerHeight : 9999;
    var maximo = bajo < 700 ? 2 : bajo < 760 ? 3 : 4;
    var visibles = burbujas.filter(function (el) {
      var n = +el.dataset.paso;
      return el.hasAttribute('data-solo') ? s === n : s >= n;
    });
    var quedan = visibles.slice(-maximo);
    burbujas.forEach(function (el) { marcar(el, quedan.indexOf(el) > -1); });
    barras.forEach(function (el) { marcar(el, s >= +el.dataset.paso); });
    // la ventana aparece con el primer mensaje (vacía no dice nada)
    ventanaPlaya.classList.toggle('activa', s >= 1);
  }
  gsap.from('.playa-globo', {
    y: 50, rotationX: -28, autoAlpha: 0, transformPerspective: 900, transformOrigin: '0% 100%', duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: playa, start: 'top 70%', toggleActions: 'play none none reverse' }
  });
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: playa, start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * 1.5); },
      pin: true, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: function (st) { pintarPlaya(st.progress); },
      onRefresh: function (st) { pintarPlaya(st.progress); ajustarTel(); }
    }
  }).fromTo('.playa-foto', { scale: 1.08 }, { scale: 1, duration: 1 });
  pintarPlaya(0);

  /* ---------- detrás de Banzi: la foto, Banzi y el texto a distinta velocidad ---------- */
  var detras = $('.detras');
  gsap.fromTo('.detras-foto img', { yPercent: -4, scale: 1.12 }, {
    yPercent: 4, scale: 1.12, ease: 'none',
    scrollTrigger: { trigger: detras, start: 'top bottom', end: 'bottom top', scrub: true }
  });
  gsap.fromTo('.detras-banzi', { yPercent: 22, xPercent: -8, rotation: -3 }, {
    yPercent: -6, xPercent: 0, rotation: 0, ease: 'none',
    scrollTrigger: { trigger: detras, start: 'top bottom', end: 'bottom 40%', scrub: true }
  });
  gsap.from('.detras-quien', {
    y: 16, autoAlpha: 0, duration: 0.7, ease: 'power3.out',
    scrollTrigger: { trigger: detras, start: 'top 70%', toggleActions: 'play none none reverse' }
  });

  /* ---------- la foto del comercio detrás de precios y de la ficha, un poco más lenta que la página ---------- */
  $$('.precios .fondo img, .empieza .fondo img').forEach(function (img) {
    gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, {
      yPercent: 5, scale: 1.12, ease: 'none',
      scrollTrigger: { trigger: img.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* ---------- 4. precios: los números suben al llegar ---------- */
  $$('.num').forEach(function (n) {
    var fin = parseInt(n.dataset.num, 10);
    var o = { v: 0 };
    n.textContent = '0';
    gsap.to(o, {
      v: fin, duration: 1.6, ease: 'power3.out',
      onUpdate: function () { n.textContent = String(Math.round(o.v)); },
      scrollTrigger: { trigger: n, start: 'top 85%', once: true }
    });
  });
  $$('.precio').forEach(function (p) {
    gsap.from($$('.incluye li', p), {
      y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.09, ease: 'power3.out',
      scrollTrigger: { trigger: p, start: 'top 80%', toggleActions: 'play none none reverse' }
    });
  });

  /* ---------- 5. empieza ---------- */
  gsap.from('.ficha-col', {
    y: 50, autoAlpha: 0, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: '.empieza', start: 'top 75%', toggleActions: 'play none none reverse' }
  });

  // con las letras ya cargadas cambian las medidas: se recalcula todo
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
