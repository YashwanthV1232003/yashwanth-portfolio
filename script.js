(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const STORAGE_KEY = 'yv-theme';
  const THEME_COLOURS = { light: '#f4f1ea', dark: '#111110' };

  // Tells the inline head script that this file loaded, so the no-JS fallback stays off.
  window.__portfolioReady = true;

  /* ---------- Theme toggle ---------- */
  const toggle = document.querySelector('.theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let animationTimer = 0;

  const readSaved = () => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch (error) {
      return null;
    }
  };

  const applyTheme = (theme, animate) => {
    if (animate && !reducedMotion.matches) {
      root.classList.add('theme-anim');
      window.clearTimeout(animationTimer);
      animationTimer = window.setTimeout(() => root.classList.remove('theme-anim'), 450);
    }
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', THEME_COLOURS[theme]);
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
      toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
  };

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);

  if (toggle) {
    toggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      try { window.localStorage.setItem(STORAGE_KEY, next); } catch (error) { /* private mode */ }
    });
  }

  // Follow the system setting until the visitor has made a choice of their own.
  const onSystemChange = (event) => {
    if (!readSaved()) applyTheme(event.matches ? 'dark' : 'light', true);
  };
  if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);

  /* ---------- Scroll progress ---------- */
  const progress = document.querySelector('.progress span');
  let ticking = false;
  const updateProgress = () => {
    ticking = false;
    if (!progress) return;
    const maximum = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maximum > 0 ? Math.min(1, Math.max(0, window.scrollY / maximum)) : 0;
    progress.style.transform = `scaleX(${ratio})`;
  };
  const requestProgress = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateProgress);
  };
  window.addEventListener('scroll', requestProgress, { passive: true });
  window.addEventListener('resize', requestProgress, { passive: true });
  updateProgress();

  /* ---------- Scroll reveal ---------- */
  const revealables = document.querySelectorAll('.reveal');
  const showAll = () => revealables.forEach((element) => element.classList.add('is-visible'));

  if (!('IntersectionObserver' in window) || reducedMotion.matches) {
    showAll();
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      // Elements that arrive together are staggered slightly.
      let order = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty('--i', String(Math.min(order, 4)));
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
        order += 1;
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    revealables.forEach((element) => revealObserver.observe(element));
    // Printing, or anything else that needs the whole page at once.
    window.addEventListener('beforeprint', showAll);
  }

  /* ---------- "Inside the build": one open at a time ---------- */
  const expanders = document.querySelectorAll('details');
  expanders.forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (!detail.open) return;
      expanders.forEach((other) => {
        if (other !== detail) other.removeAttribute('open');
      });
    });
  });

  /* ---------- Mark the section being read in the nav ---------- */
  const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  const sections = navLinks
    .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const visible = new Set();
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });
      const current = sections.find((section) => visible.has(section.id));
      navLinks.forEach((link) => {
        if (current && link.getAttribute('href') === `#${current.id}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((section) => sectionObserver.observe(section));
  }
})();
