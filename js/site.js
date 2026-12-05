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

