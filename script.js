/* ================================================================
   AVANT — Fashion Archive  |  script.js
   Modules:
     1. Custom cursor
     2. Navigation (burger menu, scroll-state)
     3. Scroll reveal (IntersectionObserver)
     4. Parallax (hero ghost text)
     5. Timeline (drag-to-scroll)
     6. Footer terminal animation
   ================================================================ */

'use strict';

/* ──────────────────────────────────────────────
   UTILITY — query helper
   ────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ══════════════════════════════════════════════
   1. CUSTOM CURSOR
   Two-part cursor: a fast dot + a lagging ring.
   Ring expands when hovering interactive elements.
   Disabled automatically on touch devices.
   ══════════════════════════════════════════════ */
function initCursor() {
  const dot  = $('#cursorDot');
  const ring = $('#cursorRing');
  if (!dot || !ring) return;

  // Don't initialise on touch-only devices
  if (window.matchMedia('(hover: none)').matches) return;

  let mx = 0, my = 0;   // mouse position
  let rx = 0, ry = 0;   // ring position (lags behind)

  /* Dot follows mouse instantly via style.left/top */
  document.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    dot.style.left = mx + 'px';
    dot.style.top  = my + 'px';
  });

  /* Ring smoothly interpolates toward mouse position */
  (function animateRing() {
    rx += (mx - rx) * 0.13;
    ry += (my - ry) * 0.13;
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
    requestAnimationFrame(animateRing);
  })();

  /* Expand ring on hoverable elements */
  const HOVERABLES = 'a, button, .brand-card, .ac-card, .tl-item, label';

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(HOVERABLES)) {
      ring.classList.add('is-hover');
      dot.classList.add('is-hidden');
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(HOVERABLES)) {
      ring.classList.remove('is-hover');
      dot.classList.remove('is-hidden');
    }
  });

  /* Hide when cursor leaves the browser window */
  document.addEventListener('mouseleave', () => {
    dot.classList.add('is-hidden');
    ring.classList.add('is-hidden');
  });
  document.addEventListener('mouseenter', () => {
    dot.classList.remove('is-hidden');
    ring.classList.remove('is-hidden');
  });
}

/* ══════════════════════════════════════════════
   2. NAVIGATION
   • Burger toggles full-screen circular overlay
   • Nav background appears on scroll
   • Escape key closes menu
   ══════════════════════════════════════════════ */
function initNav() {
  const nav     = $('#nav');
  const burger  = $('#navBurger');
  const overlay = $('#navOverlay');
  const links   = $$('.nav-link');
  if (!nav || !burger || !overlay) return;

  let isOpen = false;

  /* Open / close overlay */
  function open() {
    isOpen = true;
    burger.classList.add('is-open');
    overlay.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Close navigation');
    document.body.style.overflow = 'hidden'; // prevent background scroll
  }

  function close() {
    isOpen = false;
    burger.classList.remove('is-open');
    overlay.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Toggle navigation');
    document.body.style.overflow = '';
  }

  burger.addEventListener('click', () => (isOpen ? close() : open()));

  /* Close when a nav link is clicked */
  links.forEach(link => link.addEventListener('click', close));

  /* Escape key */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
  });

  /* Nav background after scrolling 80 px */
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 80);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // run once on load
}

/* ══════════════════════════════════════════════
   3. SCROLL REVEAL
   Uses IntersectionObserver to add .is-visible
   to every .reveal element when it enters view.
   Cards inside a grid are stagger-delayed.
   ══════════════════════════════════════════════ */
function initReveal() {
  const els = $$('.reveal');
  if (!els.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const el = entry.target;

      /* Stagger siblings inside grid containers */
      const grid = el.closest('.brands-grid, .archive-grid');
      if (grid) {
        const siblings = $$('.reveal', grid);
        const idx = siblings.indexOf(el);
        // Cap delay at ~0.6 s so late items don't wait forever
        el.style.transitionDelay = Math.min(idx * 0.09, 0.6) + 's';
      }

      el.classList.add('is-visible');
      observer.unobserve(el);
    });
  }, {
    threshold:  0.1,
    rootMargin: '0px 0px -50px 0px',
  });

  els.forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════
   4. PARALLAX — HERO GHOST TEXT
   Moves the large "AVANT" background text at
   a slower rate than scroll, creating depth.
   Skipped if user prefers reduced motion.
   ══════════════════════════════════════════════ */
function initParallax() {
  const ghost = $('.hero-ghost');
  if (!ghost) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let ticking = false;

  window.addEventListener('scroll', () => {
    if (ticking) return;
    requestAnimationFrame(() => {
      // 0.38 = parallax factor (less than 1 = slower than scroll)
      const offset = window.scrollY * 0.38;
      ghost.style.transform = `translate(-50%, calc(-50% + ${offset}px))`;
      ticking = false;
    });
    ticking = true;
  }, { passive: true });
}

/* ══════════════════════════════════════════════
   5. TIMELINE — DRAG TO SCROLL
   Enables click-drag horizontal scroll on the
   timeline track. Also supports touch swipe.
   ══════════════════════════════════════════════ */
function initTimeline() {
  const track = $('#tlTrack');
  if (!track) return;

  /* ── Mouse drag ── */
  let isDragging = false;
  let startX     = 0;
  let scrollLeft = 0;

  track.addEventListener('mousedown', (e) => {
    isDragging = true;
    track.classList.add('is-grabbing');
    startX     = e.pageX - track.offsetLeft;
    scrollLeft = track.scrollLeft;
  });

  // Use document so drag continues even if mouse leaves track
  document.addEventListener('mouseup', () => {
    isDragging = false;
    track.classList.remove('is-grabbing');
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x    = e.pageX - track.offsetLeft;
    const walk = (x - startX) * 1.6; // multiply for faster drag
    track.scrollLeft = scrollLeft - walk;
  });

  /* ── Touch swipe ── */
  let touchStartX     = 0;
  let touchScrollLeft = 0;

  track.addEventListener('touchstart', (e) => {
    touchStartX     = e.touches[0].pageX;
    touchScrollLeft = track.scrollLeft;
  }, { passive: true });

  track.addEventListener('touchmove', (e) => {
    const diff = touchStartX - e.touches[0].pageX;
    track.scrollLeft = touchScrollLeft + diff * 1.2;
  }, { passive: true });
}

/* ══════════════════════════════════════════════
   6. FOOTER TERMINAL ANIMATION
   Simulates a terminal printing lines when the
   footer enters the viewport.
   ══════════════════════════════════════════════ */
function initTerminal() {
  const footer = $('#footer');
  const lines  = $$('.t-line', footer);
  const rule   = $('.t-rule', footer);
  const bottom = $('.t-bottom', footer);
  if (!footer || !lines.length) return;

  /* Already-animated flag */
  let done = false;

  function animateTerminal() {
    if (done) return;
    done = true;

    /* Animate each line with a stagger */
    lines.forEach((line, i) => {
      setTimeout(() => {
        line.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
        line.style.opacity    = '1';
        line.style.transform  = 'translateX(0)';
      }, i * 140);
    });

    /* Rule and bottom appear after all lines */
    const delay = lines.length * 140 + 100;
    setTimeout(() => {
      if (rule) {
        rule.style.transition = 'opacity 0.4s ease';
        rule.style.opacity = '1';
      }
    }, delay);
    setTimeout(() => {
      if (bottom) {
        bottom.style.transition = 'opacity 0.4s ease';
        bottom.style.opacity = '1';
      }
    }, delay + 200);
  }

  const obs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      animateTerminal();
      obs.disconnect();
    }
  }, { threshold: 0.25 });

  obs.observe(footer);
}

/* ══════════════════════════════════════════════
   BOOT — run all modules on DOMContentLoaded
   ══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initCursor();
  initNav();
  initReveal();
  initParallax();
  initTimeline();
  initTerminal();

  /* Small UX touch: smooth-scroll polyfill for Safari < 15.4 */
  if (!CSS.supports('scroll-behavior', 'smooth')) {
    $$('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const target = document.getElementById(anchor.getAttribute('href').slice(1));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }
});
