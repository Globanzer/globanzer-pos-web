const scene = document.querySelector('#scene');
const projection = document.querySelector('.projection-demo');
const responses = {
  stock: ['Existencias', '24 unidades', 'Disponibles en almacén'],
  sales: ['Ventas de hoy', '186,50 USD', '41 ventas registradas'],
  credit: ['Fiado por cobrar', '45,00 USD', '3 clientes con saldo pendiente']
};
const queryButtons = projection.querySelectorAll('button[data-query]');
const result = projection.querySelector('.console-result');
const field = projection.querySelector('.holo-field');
const title = result.querySelector('[data-view-title]');
const value = result.querySelector('[data-view-value]');
const detail = result.querySelector('[data-view-detail]');
for (const button of queryButtons) {
  button.addEventListener('click', () => {
    field.dataset.query = button.dataset.query;
    [title.textContent, value.textContent, detail.textContent] = responses[button.dataset.query];
    for (const item of queryButtons) item.setAttribute('aria-pressed', String(item === button));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      field.animate([{ filter: 'brightness(1.32)' }, { filter: 'brightness(1)' }], { duration: 480 });
    }
  });
}
const entry = new IntersectionObserver(entries => {
  if (!entries.some(item => item.isIntersecting)) return;
  projection.classList.add('projecting');
  entry.disconnect();
}, { threshold: .28 });
entry.observe(projection);

function trackBanzi() {
  const tour = projection.closest('.tour');
  const lens = projection.querySelector('.holo-lens');
  const portrait = projection.querySelector('.banzi-placa');
  const image = lens.querySelector('image');
  const gaze = projection.querySelector('.banzi-gaze');
  const lights = gaze.querySelector('.gaze-lights');
  const eyeImage = lights.querySelector('image');
  const horizontal = lens.querySelector('.holo-x');
  const vertical = lens.querySelector('.holo-y');
  const enabled = matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)');
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let frame = 0, lastTime = 0;

  function render(time) {
    const follow = 1 - Math.exp(-Math.min(time - lastTime, 40) / 85);
    lastTime = time;
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    const settled = Math.abs(x - targetX) + Math.abs(y - targetY) < .002;
    if (settled) { x = targetX; y = targetY; }
    // Displacement samples backwards. A negative scale moves the light toward the pointer.
    horizontal.setAttribute('scale', (-158 * x).toFixed(2));
    vertical.setAttribute('scale', (-124 * y).toFixed(2));
    lens.classList.toggle('is-tracking', x !== 0 || y !== 0);
    frame = settled ? 0 : requestAnimationFrame(render);
  }

  function aim(nextX, nextY) {
    if (nextX === targetX && nextY === targetY) return;
    targetX = nextX;
    targetY = nextY;
    if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(render);
    }
  }
  function lookAt(clientX, clientY) {
    const visor = gaze.getBoundingClientRect();
    if (!visor.width) return;
    // Aim from the midpoint of the two LEDs, with bounded travel in the original photo.
    const dx = clientX - (visor.left + visor.width * 413 / 790);
    const dy = clientY - (visor.top + visor.height * 236.5 / 475);
    const distance = Math.hypot(dx, dy, visor.width * .54);
    if (!eyeImage.hasAttribute('href')) eyeImage.setAttribute('href', portrait.currentSrc);
    gaze.classList.add('is-looking');
    lights.style.transform = `translate(${(42 * dx / distance).toFixed(2)}px, ${(29 * dy / distance).toFixed(2)}px)`;
  }
  function rest() {
    aim(0, 0);
    gaze.classList.remove('is-looking');
    lights.style.removeProperty('transform');
  }
  tour.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType === 'touch' || projection.hidden) return rest();
    if (!portrait.complete || !portrait.naturalWidth) return;
    lookAt(event.clientX, event.clientY);
    const rect = lens.getBoundingClientRect();
    if (!rect.width || !rect.height) return rest();
    const offsetX = ((event.clientX - rect.left) / rect.width - .5) / .475;
    const offsetY = ((event.clientY - rect.top) / rect.height - .44) / .45;
    if (offsetX * offsetX + offsetY * offsetY > 1) return aim(0, 0);
    if (!image.hasAttribute('href')) image.setAttribute('href', portrait.currentSrc);
    aim(offsetX, offsetY);
  }, { passive:true });
  tour.addEventListener('pointerleave', rest);
  tour.addEventListener('pointercancel', rest);
  tour.addEventListener('toggle', rest, true);
  window.addEventListener('blur', rest);
  window.addEventListener('scroll', rest, { passive:true });
  window.addEventListener('resize', rest);
  enabled.addEventListener('change', rest);
}
trackBanzi();
const descriptions = {
  carga: 'Banzi revisando el inventario en el mostrador',
  cierre: 'Banzi en la tienda al cierre del día'
};
for (const step of document.querySelectorAll('[data-image]')) {
  step.addEventListener('toggle', () => {
    if (!step.open) return;
    const name = step.dataset.image;
    const showProjection = name === 'cobra';
    projection.hidden = !showProjection;
    scene.parentElement.hidden = showProjection;
    if (showProjection) return;
    scene.src = 'assets/servicio-' + name + '.webp';
    scene.alt = descriptions[name];
  });
}
const story = document.querySelector('.interface-story');
const chapters = Array.from(story.querySelectorAll('.chapters article'));
const pieces = story.querySelector('.screen-parts');
  var playaTel = document.querySelector('.playa-tel');
  var playaFoto = document.querySelector('.playa-foto');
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


  var burbujas = Array.from(document.querySelectorAll('.pc-msgs > [data-paso]'));
  var barras = document.querySelectorAll('.playa-tel > .mt');
  var ventanaPlaya = document.querySelector('.playa-chat');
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

const coast = document.querySelector('.beach-track');
new ResizeObserver(ajustarTel).observe(playaFoto);
const motion = matchMedia('(prefers-reduced-motion:no-preference) and (min-height:570px)');
const clamp = value => Math.max(0, Math.min(1, value));

function progress(section) {
  const rect = section.getBoundingClientRect();
  return clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
}

const circuito = document.querySelector('#recorrido');
function paintScroll() {
  scheduled = false;
  const board = circuito.getBoundingClientRect();
  if (board.bottom > 0 && board.top < innerHeight) {
    const t = clamp((innerHeight - board.top) / (innerHeight + board.height));
    circuito.style.setProperty('--pulso-x', (100 - 100 * t).toFixed(2) + '%');
  }
  document.documentElement.classList.toggle('scroll-ready', motion.matches);
  if (!motion.matches) return;

  const position = progress(story);
  const split = Math.min(clamp(position / .17), clamp((.87 - position) / .20));
  pieces.style.setProperty('--split', split.toFixed(3));
  const active = Math.min(3, Math.floor(position * 4));
  pieces.dataset.focus = ['figures', 'chart', 'ranking', 'all'][active];
  chapters.forEach((chapter, index) => chapter.classList.toggle('current', index === active));
  const shore = progress(coast);
  coast.style.setProperty('--shore', shore.toFixed(3));
  pintarPlaya(shore);
}

let scheduled = false;
function queuePaint() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(paintScroll);
}
window.addEventListener('scroll', queuePaint, { passive: true });
window.addEventListener('resize', queuePaint);
motion.addEventListener('change', queuePaint);
paintScroll();
const banziVideo = document.querySelector('#banzi-video');
const videoToggle = document.querySelector('.video-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function updateVideoToggle() {
  videoToggle.textContent = banziVideo.paused ? 'Reproducir vídeo' : 'Pausar vídeo';
}
function playBanzi() {
  banziVideo.play().catch(updateVideoToggle);
}
function applyVideoPreference() {
  if (reducedMotion.matches) banziVideo.pause();
  else playBanzi();
}
videoToggle.addEventListener('click', () => {
  if (banziVideo.paused) playBanzi();
  else banziVideo.pause();
});
banziVideo.addEventListener('play', updateVideoToggle);
banziVideo.addEventListener('pause', updateVideoToggle);
reducedMotion.addEventListener('change', applyVideoPreference);
applyVideoPreference();
const closingVideo = document.querySelector('#closing-video');
const closingToggle = document.querySelector('[aria-controls="closing-video"]');
let closingVisible = false;
let closingPaused = reducedMotion.matches;
function syncClosingVideo() {
  if (closingVisible && !closingPaused) closingVideo.play().catch(() => {});
  else closingVideo.pause();
}
closingToggle.addEventListener('click', () => {
  closingPaused = !closingVideo.paused;
  syncClosingVideo();
});
closingVideo.addEventListener('play', () => { closingToggle.textContent = 'Pausar vídeo'; });
closingVideo.addEventListener('pause', () => { closingToggle.textContent = 'Reproducir vídeo'; });
reducedMotion.addEventListener('change', () => {
  closingPaused = reducedMotion.matches;
  syncClosingVideo();
});
new IntersectionObserver(([entry]) => {
  closingVisible = entry.isIntersecting;
  syncClosingVideo();
}).observe(closingVideo);
