# Globanzer POS: sitio web

El sitio de Globanzer POS (https://pos.globanzer.com). Es estático: sin build ni frameworks.

## Páginas

- `index.html`: la página principal.
- `formulario.html`: la ficha de instalación en línea.
- `terminos.html` y `privacidad.html`: los términos del servicio y la política de privacidad.
- `404.html`: la página de error. Cloudflare Pages la muestra sola en cualquier dirección que no exista.

## Archivos

- `assets/estilo.css` y `assets/app.js`: el diseño y el movimiento de la página principal (GSAP y ScrollTrigger, desde cdnjs). Sin JavaScript o con «reducir movimiento», todo queda quieto y a la vista.
- `assets/paginas.css`: lo propio de la ficha, los términos, la privacidad y la página de error. Va encima de `estilo.css`.
- `assets/wa.js`: el botón flotante de WhatsApp de todas las páginas.
- `assets/js/ficha.js`: valida la ficha en el navegador y la envía a `/api/ficha`, con Turnstile.
- `functions/api/ficha.js`: la función de Cloudflare Pages que recibe la ficha, verifica Turnstile y la reenvía al canal de fichas. Sus claves van en las variables de entorno del proyecto en Cloudflare, nunca en el repo.
- Imágenes: `assets/img/`. `compartir.jpg` (1200×630) es la que se ve al compartir el enlace.
- Videos: `assets/video/`.

## Publicar

Cloudflare Pages está conectado a este repo: un push a `main` publica el sitio.
