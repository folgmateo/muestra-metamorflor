/* MetamorFlor · sitio de muestra. Interacciones.
   - Menú móvil sin dependencias.
   - Con GSAP y sin "reducir movimiento": el html recibe la clase "motion".
     Entrada del hero, paralaje del logo, inclinación con el puntero (escritorio),
     revelado de palabras al hacer scroll (solo color/opacidad), galería fijada en escritorio.
   - Sin GSAP o con reducir movimiento: todo se ve en su estado final, sin pin ni movimiento.
   shortcut: Lenis solo en escritorio con puntero fino; el móvil usa el scroll nativo. */
(function () {
  'use strict';

  var root = document.documentElement;
  var toggle = document.querySelector('.menu-toggle');
  var panel = document.getElementById('menu-panel');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(pointer: fine)');
  var lenis = null;

  /* ---------- Menú ---------- */
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    if (open) {
      var first = panel.querySelector('a');
      if (first) first.focus();
    } else if (toggle.offsetParent !== null) {
      toggle.focus();
    }
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  panel.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setMenu(false);
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) {
    if (e.matches) setMenu(false);
  });

  /* ---------- Movimiento ---------- */
  if (!window.gsap || !window.ScrollTrigger || reduce.matches) return;

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion');

  // Lenis: solo escritorio con puntero fino; el ticker de GSAP es el único reloj.
  if (finePointer.matches && window.Lenis && window.innerWidth > 900) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  var mm = gsap.matchMedia();

  /* Hero: entrada única al cargar */
  var heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  heroTl
    .fromTo('.hero-kicker, .hero-title', { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.12 })
    .fromTo('.hero-lead, .hero-actions', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1 }, '-=0.6')
    .fromTo('.medallion', { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4 }, 0.1);

  /* Hero: paralaje por planos (cada uno a distinta velocidad) */
  gsap.to('.hero-stage', {
    y: -90, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });

  /* Hero: inclinación con el puntero (solo ratón, suave) */
  mm.add('(pointer: fine) and (min-width: 901px)', function () {
    var tilt = document.querySelector('.medallion-tilt');
    var rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    var ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    function move(e) {
      var r = tilt.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 8);
      rx(py * -6);
    }
    function reset() { rx(0); ry(0); }
    tilt.addEventListener('pointermove', move);
    tilt.addEventListener('pointerleave', reset);
    return function () {
      tilt.removeEventListener('pointermove', move);
      tilt.removeEventListener('pointerleave', reset);
      gsap.set(tilt, { clearProps: 'transform' });
    };
  });

  /* Manifiesto: cada palabra pasa de tenue a plena con el scroll.
     Solo cambia la opacidad; el texto no se mueve mientras se lee. */
  var manifesto = document.querySelector('.manifesto-text');
  if (manifesto) {
    var words = manifesto.textContent.trim().split(/\s+/);
    manifesto.textContent = '';
    words.forEach(function (word, i) {
      var span = document.createElement('span');
      span.className = 'w';
      span.textContent = word;
      manifesto.appendChild(span);
      if (i < words.length - 1) manifesto.appendChild(document.createTextNode(' '));
    });
    gsap.fromTo('.manifesto-text .w',
      { opacity: 0.18 },
      {
        opacity: 1, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: '.manifesto-text', start: 'top 80%', end: 'bottom 60%', scrub: true }
      });
  }

  /* Bloques con .reveal: entran una vez al llegar a la vista (opacidad y pequeño ascenso). */
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    once: true,
    onEnter: function (els) {
      gsap.fromTo(els,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, clearProps: 'transform' });
    }
  });

  /* Galería: en escritorio la franja se fija y avanza en horizontal con el scroll. */
  mm.add('(min-width: 901px)', function () {
    var track = document.querySelector('.gallery-track');
    var stage = document.querySelector('.gallery-stage');
    var distance = function () { return Math.max(0, track.scrollWidth - stage.clientWidth); };
    var tween = gsap.to(track, {
      x: function () { return -distance(); },
      ease: 'none',
      scrollTrigger: {
        trigger: '.gallery-pin',
        start: 'top top',
        end: function () { return '+=' + distance(); },
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true
      }
    });
    return function () {
      tween.scrollTrigger && tween.scrollTrigger.kill();
      tween.kill();
      gsap.set(track, { clearProps: 'transform' });
    };
  });

  // Las posiciones cambian con las imágenes y las fuentes: recalcular al terminar de cargar.
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
