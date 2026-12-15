const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let motion = !reduce.matches;
try {
  if (sessionStorage.getItem('paused') === 'yes') motion = false;
} catch {}

function navigation() {
  const menu = $('.menu'),
    bar = $('.bar'),
    small = matchMedia('(max-width:740px)');
  function open(value) {
    bar.dataset.open = String(value);
    menu.setAttribute('aria-expanded', String(value));
  }
  menu.hidden = false;
  open(false);
  menu.addEventListener('click', () => {
    open(bar.dataset.open !== 'true');
    if (bar.dataset.open === 'true') $('nav a').focus();
  });
  bar.addEventListener('click', (e) => {
    if (e.target.closest('a')) open(false);
  });
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bar.dataset.open === 'true') {
      open(false);
      menu.focus();
    }
  });
  small.addEventListener('change', () => open(false));
  if (!$('.hero')) return;
  function mark() {
    const current = all('nav a')
      .filter((a) => $(a.hash).getBoundingClientRect().top < innerHeight * 0.32)
      .at(-1);
    for (const a of all('nav a')) {
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', mark, { passive: true });
  mark();
}

// Tabs are created only after the complete, linear walkthrough is present.
function walkthrough() {
  const strip = $('.tabs'),
    tabs = all('.tabs button'),
    panels = all('.panels section'),
    advance = $('.advance');
  const labels = ['Show graph', 'Show evidence', 'Back to query'];
  let current = 0,
    anime,
    transition;
  strip.setAttribute('role', 'tablist');
  strip.setAttribute('aria-label', 'GraphRAG walkthrough');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].tabIndex = 0;
    tab.addEventListener('click', () => select(i, true));
    tab.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      select((keys[e.key] + tabs.length) % tabs.length, true);
    });
  });
  function select(i, moveFocus) {
    transition?.complete();
    tabs.forEach((tab, k) => {
      tab.tabIndex = k === i ? 0 : -1;
      tab.setAttribute('aria-selected', String(k === i));
      panels[k].hidden = k !== i;
    });
    advance.textContent = labels[i] + (i === 2 ? ' ↶' : ' →');
    if (moveFocus) tabs[i].focus({ preventScroll: true });
    if (motion && anime && i !== current) {
      const items = panels[i].querySelectorAll('p,li,a');
      transition = anime.animate(items, {
        opacity: [0.35, 1],
        y: [8, 0],
        duration: 290,
        delay: anime.stagger(65),
        ease: 'out(3)',
      });
    }
    current = i;
  }
  advance.addEventListener('click', () => select((current + 1) % tabs.length, true));
  select(0, false);
  strip.hidden = advance.hidden = false;
  import('./lib/anime.js')
    .then((lib) => {
      anime = lib;
    })
    .catch(() => {});
  return () => {
    if (!motion) transition?.complete();
  };
}

function projects() {
  const rail = $('#rail'),
    track = $('.track'),
    slides = all('.slide');
  rail.dataset.controls = '';
  rail.tabIndex = 0;
  const prev = $('.prev'),
    next = $('.next'),
    status = $('#status');
  const visible = () => Number(getComputedStyle(rail).getPropertyValue('--visible'));
  const limit = () => slides.length - visible();
  const clamp = (x) => Math.max(0, Math.min(x, limit()));
  const width = () => slides[0].getBoundingClientRect().width;
  let slider,
    frame = 0,
    seen = true,
    index = 0;
  function announce(page) {
    index = clamp(page);
    prev.setAttribute('aria-disabled', String(!index));
    next.setAttribute('aria-disabled', String(index === limit()));
    const range =
      visible() === 1 ? `Project ${index + 1}` : `Projects ${index + 1} to ${index + visible()}`;
    const message = range + ' of ' + slides.length;
    if (status.textContent !== message) status.textContent = message;
  }
  function tick() {
    frame = 0;
    if (!slider || !seen || document.hidden) return;
    if (!motion) slider.current = slider.target;
    // Stop writing transforms while the rail is at rest, including when paused.
    if (!slider.isVisible || slider.isDragging || Math.abs(slider.current - slider.target) > 0.0001) {
      slider.update();
      frame = requestAnimationFrame(tick);
    } else {
      slider.current = slider.target;
      slider.update();
    }
  }
  function sync() {
    if (!frame && slider && seen && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function show(page, instant = false) {
    const to = clamp(page);
    if (slider) {
      slider.goToIndex(to);
      if (!motion || instant) slider.current = slider.target;
      slider.update();
      sync();
    } else {
      rail.scrollTo({ left: to * width(), behavior: motion && !instant ? 'smooth' : 'instant' });
    }
    announce(to);
  }
  const position = () => (slider ? clamp(Math.round(-slider.target)) : index);
  prev.addEventListener('click', () => show(position() - 1));
  next.addEventListener('click', () => show(position() + 1));
  rail.addEventListener(
    'scroll',
    () => {
      if (!slider) announce(Math.round(rail.scrollLeft / width()));
    },
    { passive: true }
  );
  rail.addEventListener('focusin', (e) => {
    const i = slides.indexOf(e.target.closest('.slide'));
    if (i >= 0 && (i < index || i >= index + visible())) show(i < index ? i : i - visible() + 1, true);
  });
  rail.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const focused = slides.indexOf(e.target.closest('.slide'));
    const from = focused < 0 ? position() : focused;
    const keys = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: slides.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const to = Math.max(0, Math.min(keys[e.key], slides.length - 1));
    if (focused < 0) show(to);
    else slides[to].querySelector('a').focus({ preventScroll: true });
  });

  let startX,
    moved = false;
  track.addEventListener('pointerdown', (e) => {
    startX = e.clientX;
    moved = false;
  });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (startX != null && Math.abs(startX - e.clientX) > 6) moved = true;
    },
    { passive: true }
  );
  window.addEventListener('pointerup', () => {
    startX = null;
  });
  track.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) e.preventDefault();
    },
    true
  );
  announce(0);
  $('.steps').hidden = false;
  // The native snap rail stays usable if the optional drag library cannot start.
  if ('IntersectionObserver' in window && 'ResizeObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sync();
    });
    observer.observe(rail);
    import('./lib/smooothy.js')
      .then(({ default: Smooothy }) => {
        const config = {
          infinite: false,
          scrollInput: false,
          snap: true,
          lerpFactor: 0.085,
          bounceLimit: 0.12,
          dragSensitivity: 1 / width(),
          virtualScroll: { useTouch: false, useKeyboard: false, passive: true },
          setOffset: ({ itemWidth }) => itemWidth * visible(),
          onSlideChange: announce,
          onResize: (s) => {
            s.config.dragSensitivity = 1 / width();
            show(index, true);
          },
        };
        slider = new Smooothy(track, config);
        slider.current = slider.target = -index;
        rail.scrollLeft = 0;
        rail.dataset.engine = 'smooothy';
        for (const type of ['mousedown', 'touchstart', 'wheel'])
          track.addEventListener(type, sync, { passive: true });
        // A system gesture may cancel a swipe without firing touchend.
        track.addEventListener('touchcancel', () => {
          slider.isTouching = slider.isDragging = false;
          show(position(), true);
        });
        sync();
      })
      .catch(() => {});
  }
  return sync;
}

function particleScene() {
  const figure = $('.graph'),
    replay = $('.replay');
  let driver,
    loading = false,
    failed = false,
    seen = false;
  function sync() {
    const active = motion && seen && !document.hidden;
    replay.hidden = !(driver && motion);
    if (driver) {
      driver.sync(active);
      return;
    }
    if (!active || loading || failed) return;
    loading = true;
    import('./graph.js')
      .then(({ createGraph }) => {
        if (!motion || !seen) return;
        driver = createGraph(figure, () => {
          driver = null;
          failed = true;
          replay.hidden = true;
        });
        if (!driver) failed = true;
        sync();
      })
      .catch(() => {
        failed = true;
      })
      .finally(() => {
        loading = false;
      });
  }
  replay.addEventListener('click', () => driver?.replay());
  if ('IntersectionObserver' in window && 'ResizeObserver' in window) {
    new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      sync();
    }).observe(figure);
  }
  return sync;
}

function contactAccent() {
  const slot = $('#fluted');
  let scene,
    task,
    sdk,
    visible = false,
    failed = false;
  const active = () => motion && visible && !document.hidden && !failed;
  function sync() {
    if (!active()) {
      slot.style.visibility = 'hidden';
      if (scene) {
        scene.destroy?.();
        scene = null;
        slot.replaceChildren();
      }
      return;
    }
    slot.style.visibility = '';
    if (scene || task) return;
    sdk ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.async = true;
      script.src =
        'https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.6.4/dist/unicornStudio.umd.js';
      script.onload = () => resolve(window.UnicornStudio);
      script.onerror = reject;
      document.head.append(script);
    });
    task = sdk
      .then(async (studio) => {
        if (!active()) return;
        scene = await studio.addScene({
          element: slot,
          projectId: 'oD2QBKj4GohsZCiJ4IWx',
          production: true,
          fps: 24,
          scale: 0.75,
          initialVariables: {
            'Grain Amount': 0.12,
            'Blinds Amount': -0.42,
            'Noise Fill Color A': '#355bf0',
            'Noise Fill Color B': '#e5eeff',
          },
        });
        if (!active()) sync();
      })
      .catch(() => {
        failed = true;
        slot.replaceChildren();
      })
      .finally(() => {
        task = null;
      });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(slot);
  }
  return sync;
}

function studio() {
  const updates = [walkthrough(), projects(), particleScene(), contactAccent()];
  const controls = all('.motion');
  function refresh() {
    document.body.dataset.motion = motion ? 'on' : 'off';
    for (const button of controls) {
      button.hidden = false;
      button.title = motion ? 'Pause motion' : 'Play motion';
      button.setAttribute('aria-label', button.title);
    }
    updates.forEach((update) => update());
  }
  controls.forEach((button) =>
    button.addEventListener('click', () => {
      motion = !motion;
      try {
        sessionStorage.setItem('paused', motion ? 'no' : 'yes');
      } catch {}
      refresh();
    })
  );
  reduce.addEventListener('change', (e) => {
    motion = !e.matches;
    try {
      if (sessionStorage.getItem('paused') === 'yes') motion = false;
    } catch {}
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  refresh();
}
navigation();
if ($('.hero')) studio();
