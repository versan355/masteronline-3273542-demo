/* Экран 04 · Каталог — движение страницы
   Один движок плавного скролла: Lenis. Анимация: GSAP + ScrollTrigger.
   При prefers-reduced-motion всё показывается сразу, без скролла-инерции. */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (!window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.add('no-motion');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- плавный скролл ---------- */
  var lenis = null;

  function initLenis() {
    if (lenis || reduce.matches || typeof window.Lenis !== 'function') return;
    lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
  }

  function onTick(time) {
    if (lenis) lenis.raf(time * 1000);
  }

  function destroyLenis() {
    if (!lenis) return;
    gsap.ticker.remove(onTick);
    lenis.destroy();
    lenis = null;
  }

  /* ---------- переходы по якорям ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var id = link.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { offset: -76 });
      } else {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      if (target.hasAttribute('tabindex') === false) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- вступление ---------- */
  function intro() {
    if (reduce.matches) return;

    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.from('.topbar', { yPercent: -100, autoAlpha: 0, duration: 0.5 })
      .from('.hero .eyebrow', { y: 14, autoAlpha: 0, duration: 0.5 }, '-=0.2')
      .from('.hero h1 .w > span', {
        yPercent: 108,
        duration: 0.85,
        stagger: 0.055,
        ease: 'power4.out'
      }, '-=0.35')
      .from('.hero .lede, .hero .meta > *', { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.05 }, '-=0.55')
      .from('.hero .cta > *', { y: 14, autoAlpha: 0, duration: 0.5, stagger: 0.07 }, '-=0.4')
      .from('.hero-phone', { y: 46, autoAlpha: 0, duration: 0.95, ease: 'power3.out' }, '-=0.75')
      .from('.callout', { autoAlpha: 0, y: 6, duration: 0.4, stagger: 0.09 }, '-=0.35');

    /* линии-выноски: растут от телефона, не двигают текст */
    gsap.set('.callout .wire', { transformOrigin: 'left center' });
    tl.from('.callout .wire', { scaleX: 0, duration: 0.45, stagger: 0.09 }, '-=0.55');
  }

  /* ---------- появление секций ---------- */
  function reveals() {
    if (reduce.matches) return;
    gsap.utils.toArray('[data-reveal]').forEach(function (el) {
      gsap.from(el, {
        y: 26,
        autoAlpha: 0,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
  }

  /* ---------- наклон телефона от указателя ---------- */
  function tilt() {
    if (reduce.matches || !fine.matches) return;
    var art = document.querySelector('.hero-art');
    var phone = document.querySelector('.hero-phone');
    if (!art || !phone) return;

    var rx = gsap.quickTo(phone, 'rotationX', { duration: 0.7, ease: 'power2.out' });
    var ry = gsap.quickTo(phone, 'rotationY', { duration: 0.7, ease: 'power2.out' });

    function move(event) {
      var box = art.getBoundingClientRect();
      var px = (event.clientX - box.left) / box.width - 0.5;
      var py = (event.clientY - box.top) / box.height - 0.5;
      ry(px * 8);
      rx(-py * 6);
    }

    function rest() {
      rx(0);
      ry(0);
    }

    art.addEventListener('pointermove', move);
    art.addEventListener('pointerleave', rest);
    window.addEventListener('blur', rest);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) rest();
    });
  }

  /* ---------- перезапуск при смене настроек движения ---------- */
  function onMotionChange() {
    if (reduce.matches) {
      destroyLenis();
      ScrollTrigger.getAll().forEach(function (trigger) { trigger.kill(); });
      gsap.set('[data-reveal], .hero h1 .w > span, .hero .lede, .hero .meta > *, .hero .cta > *, .hero-phone, .callout, .callout .wire, .topbar',
        { clearProps: 'all' });
    } else {
      initLenis();
      reveals();
    }
  }

  initLenis();
  intro();
  reveals();
  tilt();

  if (reduce.addEventListener) {
    reduce.addEventListener('change', onMotionChange);
    fine.addEventListener('change', onMotionChange);
  }

  /* обновление замеров после шрифтов и картинок */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  window.addEventListener('pagehide', destroyLenis);
})();
