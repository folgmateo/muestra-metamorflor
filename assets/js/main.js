/* MetamorFlor · sitio de muestra. Interacciones.
   - Menú móvil sin dependencias.
   - Con GSAP y sin "reducir movimiento": el html recibe la clase "motion".
     Entrada del hero, profundidad del logo (puntero y scroll), revelado de palabras (solo opacidad),
     tarjetas con inclinación, galería fijada en escritorio.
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

  /* Hero: entrada única al cargar, con los ornamentos apareciendo después del logo */
  var heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  heroTl
    .fromTo('.hero-kicker, .hero-title', { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.12 })
    .fromTo('.hero-lead, .hero-actions', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1 }, '-=0.6')
    .fromTo('.medallion', { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4 }, 0.1)
    .from('.halo', { opacity: 0, duration: 1.6 }, 0.2)
    .from('.orn', { opacity: 0, duration: 1.2, stagger: 0.15 }, 0.7);

  /* Hero: al hacer scroll el medallón se aleja y se reduce, con los ornamentos a distinta velocidad */
  var heroScroll = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero-stage', { y: -90, scale: 0.9, ease: 'none', scrollTrigger: heroScroll });
  gsap.to('.orn-a', { y: -160, ease: 'none', scrollTrigger: heroScroll });
  gsap.to('.orn-b', { y: -60, ease: 'none', scrollTrigger: heroScroll });
  gsap.to('.orn-c', { y: -240, ease: 'none', scrollTrigger: heroScroll });

  /* Hero (escritorio, puntero fino): inclinación del medallón y paralaje de los ornamentos.
     Cada plano se mueve con una amplitud distinta; el exterior (.orn) es del scroll y el interior (.orn-svg) del puntero. */
  mm.add('(pointer: fine) and (min-width: 901px)', function () {
    var hero = document.querySelector('.hero');
    var tilt = document.querySelector('.medallion-tilt');
    var layers = [
      { el: document.querySelector('.orn-a .orn-svg'), amp: 36 },
      { el: document.querySelector('.orn-b .orn-svg'), amp: 18 },
      { el: document.querySelector('.orn-c .orn-svg'), amp: 56 }
    ];
    var rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    var ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    var moves = layers.map(function (l) {
      return { x: gsap.quickTo(l.el, 'x', { duration: 1.1, ease: 'power3.out' }),
               y: gsap.quickTo(l.el, 'y', { duration: 1.1, ease: 'power3.out' }), amp: l.amp };
    });
    function move(e) {
      var r = hero.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 8);
      rx(py * -6);
      moves.forEach(function (m, i) { m.x(px * m.amp * (i === 1 ? -1 : 1)); m.y(py * m.amp); });
    }
    function reset() {
      rx(0); ry(0);
      moves.forEach(function (m) { m.x(0); m.y(0); });
    }
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', reset);
    return function () {
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', reset);
      gsap.set([tilt].concat(layers.map(function (l) { return l.el; })), { clearProps: 'transform' });
    };
  });

  /* Manifiesto: cada palabra pasa de tenue (0.25) a plena con el scroll.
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
      { opacity: 0.25 },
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

  /* Tarjetas: entran con leve giro en profundidad (rotateX + translateZ), una sola vez */
  ScrollTrigger.batch('.card', {
    start: 'top 88%',
    once: true,
    onEnter: function (els) {
      gsap.fromTo(els,
        { y: 50, rotationX: 14, z: -60, opacity: 0 },
        { y: 0, rotationX: 0, z: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.12, clearProps: 'transform' });
    }
  });

  /* Tarjetas (escritorio, ratón): inclinación sutil que sigue al puntero */
  mm.add('(hover: hover) and (pointer: fine) and (min-width: 901px)', function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
    var handlers = cards.map(function (card) {
      var rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      var ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
      var move = function (e) {
        var r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 6);
        rx(((e.clientY - r.top) / r.height - 0.5) * -5);
      };
      var leave = function () { rx(0); ry(0); };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      return { card: card, move: move, leave: leave };
    });
    return function () {
      handlers.forEach(function (h) {
        h.card.removeEventListener('pointermove', h.move);
        h.card.removeEventListener('pointerleave', h.leave);
      });
      gsap.set(cards, { clearProps: 'transform' });
    };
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
