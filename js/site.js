// Page motion, matching the TROI clinic site.

// Header settles into a solid bar once the hero starts scrolling away.
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 24);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Hero elements rise in sequence on load.
document.querySelectorAll('.reveal[data-delay]').forEach((el) => {
  el.style.animationDelay = `${el.dataset.delay}ms`;
});

// Scroll reveals, staggered within each parent.
const targets = document.querySelectorAll('.js-reveal');
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const groups = new WeakMap();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const parent = entry.target.parentElement;
      const step = groups.get(parent) ?? 0;
      groups.set(parent, step + 1);
      entry.target.style.transitionDelay = `${Math.min(step, 8) * 70}ms`;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  targets.forEach((el) => observer.observe(el));
} else {
  targets.forEach((el) => el.classList.add('is-in'));
}

// Retry hero autoplay if the browser refused it.
const heroVideo = document.querySelector('.hero__media video');
if (heroVideo) {
  const play = () => heroVideo.play().catch(() => {});
  play();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });
}

// Hero footage drifts slightly toward the cursor.
const heroSection = document.querySelector('.hero');
if (heroSection && heroVideo &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    window.matchMedia('(hover: hover)').matches) {
  const maxShift = 22, ease = 0.07;
  let tx = 0, ty = 0, cx = 0, cy = 0;
  heroSection.addEventListener('mousemove', (e) => {
    const r = heroSection.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2 * maxShift;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2 * maxShift;
  });
  heroSection.addEventListener('mouseleave', () => { tx = 0; ty = 0; });
  const tick = () => {
    cx += (tx - cx) * ease; cy += (ty - cy) * ease;
    heroVideo.style.transform = `scale(1.06) translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
