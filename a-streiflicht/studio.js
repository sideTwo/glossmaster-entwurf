(() => {
  const hero = document.querySelector('#studio-interaktiv');
  if (!hero) return;
  const scene = hero.querySelector('.hero-foto');
  const photo = scene.querySelector('img');
  const lightPanel = scene.querySelector('.hero-punkte');
  // Vertices on the 3200 × 1800 poster. The first three cells share edges with the photographed LEDs.
  const lightCells = {
    felge: [[1470, 180], [1630, 149], [1818, 194], [1806, 325], [1635, 350], [1460, 310]],
    lack: [[1818, 194], [1986, 172], [2136, 208], [2124, 339], [1965, 365], [1806, 325]],
    licht: [[2136, 208], [2310, 188], [2470, 226], [2458, 357], [2283, 383], [2124, 339]],
    leder: [[1635, 350], [1806, 325], [1965, 365], [1953, 496], [1782, 521], [1623, 481]],
    haube: [[1965, 365], [2124, 339], [2283, 383], [2271, 514], [2100, 539], [1953, 496]]
  };
  // The marked start and end points on the 3200 × 1800 poster define the diagonal.
  const contourOrder = ['licht', 'felge', 'lack', 'leder', 'haube'];
  const contourStart = [2053, 569];
  const contourEnd = [2370, 905];
  const symmetricCell = '68,2 134,17 134,45 68,60 2,45 2,17';
  const lightButtons = [...lightPanel.querySelectorAll('.studio-punkt')].map(button => {
    const outlines = button.querySelectorAll('.studio-wabe polygon');
    return { button, outlines, defaultPoints: outlines[0].getAttribute('points') };
  });
  const cinema = hero.querySelector('#studio-film');
  const video = cinema.querySelector('video');
  const title = cinema.querySelector('#studio-film-titel');
  const badge = cinema.querySelector('[data-studio-film-label]');
  const back = cinema.querySelector('[data-kino-zurueck]');
  const start = cinema.querySelector('[data-kino-start]');
  const status = cinema.querySelector('[role="status"]');
  const heroText = hero.querySelector('.hero-inhalt');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 860px)');
  const movies = {
    felge: { title: 'Felgenpflege', generated: true, continuous: true, matchesPoster: true, textTravel: [.144, 3.12], mobileCrop: [.76, 3.92, 59] },
    licht: { title: 'Scheinwerfer', generated: true, continuous: true, matchesPoster: true, textTravel: [.2, 2.55], repeatFrom: 93 / 24, mobileCrop: [.7, 3.2, 77] },
    lack: { title: 'Heckpolitur links', generated: true, continuous: true, textTravel: [.067, 1.467], repeatFrom: 20189 / 3600, mobileCrop: [.067, 1.667, 43] },
    leder: { title: 'Lederaufbereitung', generated: true, continuous: true, textTravel: [.15, 2.35], mobileCrop: [.65, 3.65, 51] },
    haube: { title: 'Motorhaube · Außenwäsche', generated: true, continuous: true, textTravel: [.12, 2.22], mobileCrop: [.4, 2.21, 50] }
  };
  let pending;
  let active;
  let movement;
  let travelFrame;

  function positionCeilingLights() {
    const { clientWidth: width, clientHeight: height } = scene;
    const scale = Math.max(width / 3200, height / 1800);
    const imageWidth = 3200 * scale;
    const imageHeight = 1800 * scale;
    const [imageX, imageY] = getComputedStyle(photo).objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const left = (width - imageWidth) * imageX;
    const top = (height - imageHeight) * imageY;

    const groupLeft = left + 1460 * scale;
    const groupTop = top + 149 * scale;
    const groupWidth = (2470 - 1460) * scale;
    const groupHeight = (539 - 149) * scale;
    const docked = width < 1600 && groupLeft >= 6 && groupLeft + groupWidth <= width - 6 &&
      groupTop >= 2 && groupTop + groupHeight < height;
    const alongContour = !docked && !compact.matches;
    lightPanel.toggleAttribute('data-angedockt', docked);
    lightPanel.toggleAttribute('data-kontur', alongContour);

    if (docked) {
      lightPanel.style.setProperty('--studio-decke-x', groupLeft + 'px');
      lightPanel.style.setProperty('--studio-decke-y', groupTop + 'px');
      lightPanel.style.setProperty('--studio-gruppe-breite', groupWidth + 'px');
      lightPanel.style.setProperty('--studio-gruppe-hoehe', groupHeight + 'px');

      lightButtons.forEach(({ button, outlines }) => {
        const vertices = lightCells[button.dataset.studioFilm];
        const xs = vertices.map(([x]) => x);
        const ys = vertices.map(([, y]) => y);
        const cellLeft = Math.min(...xs);
        const cellTop = Math.min(...ys);
        const cellWidth = (Math.max(...xs) - cellLeft) * scale;
        const cellHeight = Math.max(44, (Math.max(...ys) - cellTop) * scale);
        const points = vertices.map(([x, y]) =>
          [(x - cellLeft) * scale * 136 / cellWidth, (y - cellTop) * scale * 62 / cellHeight].join(',')
        ).join(' ');

        button.style.setProperty('--studio-zelle-x', (cellLeft - 1460) * scale + 'px');
        button.style.setProperty('--studio-zelle-y', (cellTop - 149) * scale + 'px');
        button.style.setProperty('--studio-zelle-breite', cellWidth + 'px');
        button.style.setProperty('--studio-zelle-hoehe', cellHeight + 'px');
        outlines.forEach(outline => outline.setAttribute('points', points));
      });
      return;
    }

    lightButtons.forEach(({ outlines, defaultPoints }) => {
      const points = alongContour ? symmetricCell : defaultPoints;
      outlines.forEach(outline => outline.setAttribute('points', points));
    });

    if (alongContour) {
      const [firstX, firstY] = contourStart;
      const [lastX, lastY] = contourEnd;
      const cellWidth = Math.max(72, Math.min(92, 116 * scale));
      const cellHeight = Math.max(44, Math.min(58, 90 * scale));
      const spanX = (lastX - firstX) * scale;
      const spanY = (lastY - firstY) * scale;
      const panelWidth = spanX + cellWidth;
      const panelHeight = spanY + cellHeight;
      const panelLeft = Math.max(12, Math.min(width - panelWidth - 12, left + firstX * scale - cellWidth / 2));
      const panelTop = Math.max(32, Math.min(height - panelHeight - 12, top + firstY * scale - cellHeight / 2));
      lightPanel.style.setProperty('--studio-decke-x', panelLeft + 'px');
      lightPanel.style.setProperty('--studio-decke-y', panelTop + 'px');
      lightPanel.style.setProperty('--studio-gruppe-breite', panelWidth + 'px');
      lightPanel.style.setProperty('--studio-gruppe-hoehe', panelHeight + 'px');
      lightPanel.style.setProperty('--studio-kontur-wabe-breite', cellWidth + 'px');
      lightButtons.forEach(({ button }) => {
        const progress = contourOrder.indexOf(button.dataset.studioFilm) / (contourOrder.length - 1);
        button.style.setProperty('--studio-zelle-x', spanX * progress + 'px');
        button.style.setProperty('--studio-zelle-y', spanY * progress + 'px');
        button.style.setProperty('--studio-zelle-breite', cellWidth + 'px');
        button.style.setProperty('--studio-zelle-hoehe', cellHeight + 'px');
      });
      return;
    }

    const cellWidth = Math.max(66, Math.min(140, imageWidth * .085));
    const cellHeight = Math.max(44, Math.min(66, imageHeight * .074));
    const minCentre = cellWidth * 1.5 + 12;
    const centreX = Math.max(minCentre, Math.min(width - minCentre, left + 2136 * scale));
    const panelTop = Math.max(14, top + 208 * scale + cellHeight * .32);

    hero.style.setProperty('--studio-wabe-breite', cellWidth + 'px');
    hero.style.setProperty('--studio-wabe-hoehe', cellHeight + 'px');
    lightPanel.style.setProperty('--studio-decke-x', centreX + 'px');
    lightPanel.style.setProperty('--studio-decke-y', panelTop + 'px');
  }

  positionCeilingLights();
  photo.addEventListener('load', positionCeilingLights);
  if ('ResizeObserver' in window) new ResizeObserver(positionCeilingLights).observe(scene);
  else window.addEventListener('resize', positionCeilingLights);

  function travelProgress(start, end) {
    return Math.max(0, Math.min(1, (video.currentTime - start) / (end - start)));
  }

  function syncTravel() {
    cancelAnimationFrame(travelFrame);
    if (!active) return;

    const movie = movies[active.dataset.studioFilm];
    let stillTravelling = false;
    if (movie.textTravel && hero.dataset.textfahrt) {
      const progress = travelProgress(...movie.textTravel);
      hero.style.setProperty('--textfahrt', progress);
      hero.dataset.textfahrt = progress < 1 ? 'aktiv' : 'fertig';
      stillTravelling = progress < 1;
    }

    if (compact.matches && movie.mobileCrop) {
      const [start, end] = movie.mobileCrop;
      const progress = motion.matches ? 1 : travelProgress(start, end);
      const eased = progress * progress * (3 - 2 * progress);
      video.style.setProperty('--studio-film-fortschritt', eased);
      stillTravelling ||= progress < 1;
    }

    if (stillTravelling && !video.paused && !video.ended) {
      travelFrame = requestAnimationFrame(syncTravel);
    }
  }

  function restore() {
    const origin = active || pending;
    active = pending = undefined;
    movement?.cancel();
    movement = undefined;
    delete hero.dataset.fahrt;
    delete hero.dataset.start;
    delete hero.dataset.film;
    delete hero.dataset.textfahrt;
    hero.style.removeProperty('--textfahrt');
    cancelAnimationFrame(travelFrame);
    video.style.removeProperty('--studio-film-fortschritt');
    video.style.removeProperty('--studio-film-ziel');
    cinema.hidden = true;
    scene.inert = false;
    heroText.inert = false;
    video.pause();
    video.removeAttribute('src');
    video.load();
    status.textContent = '';
    origin?.focus({ preventScroll: true });
  }

  function open(link, movie) {
    if (pending !== link) return;
    pending = undefined;
    active = link;
    title.textContent = movie.title;
    badge.textContent = movie.generated ? 'KI-Video' : 'Studioaufnahme';
    cinema.hidden = false;
    hero.dataset.film = link.dataset.studioFilm;
    if (movie.textTravel && !motion.matches && !video.paused) {
      hero.dataset.textfahrt = 'aktiv';
    }
    if (movie.mobileCrop) video.style.setProperty('--studio-film-ziel', movie.mobileCrop[2] + '%');
    syncTravel();
    // Diese Clips beginnen im Hero-Ausschnitt. Eine Überblendung würde zwei Kamerapositionen zeigen.
    if (!movie.matchesPoster && !motion.matches && typeof cinema.animate === 'function') {
      cinema.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 480,
        easing: 'cubic-bezier(.22, .61, .36, 1)'
      });
    }
    scene.inert = true;
    heroText.inert = true;
    back.focus({ preventScroll: true });
    movement?.cancel();
    movement = undefined;
    delete hero.dataset.fahrt;
    delete hero.dataset.start;
    start.hidden = !video.paused;
  }

  function photoApproach(link, movie) {
    if (typeof photo.animate !== 'function' || !photo.complete || !photo.naturalWidth) return Promise.resolve();
    const box = scene.getBoundingClientRect();
    const target = link.getBoundingClientRect();
    const x = target.left + target.width / 2 - box.left;
    const y = target.top + target.height / 2 - box.top;
    hero.dataset.fahrt = '';
    heroText.inert = true;
    const origin = `${x}px ${y}px`;
    movement = photo.animate([
      { transformOrigin: origin, transform: 'translate(0, 0) scale(1)' },
      { transformOrigin: origin, transform: `translate(${box.width / 2 - x}px, ${box.height / 2 - y}px) scale(${movie.zoom})` }
    ], { duration: 1200, easing: 'cubic-bezier(.4, 0, .18, 1)', fill: 'forwards' });
    return movement.finished.catch(() => {});
  }

  scene.addEventListener('click', async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const link = event.target.closest('a[data-studio-film]');
    const movie = link && movies[link.dataset.studioFilm];
    if (!movie) return;
    event.preventDefault();
    if (active || pending) return;
    pending = link;
    status.textContent = '';
    const autoplay = !motion.matches && !navigator.connection?.saveData;
    if (autoplay) hero.dataset.start = '';
    video.toggleAttribute('data-detail', !movie.continuous);
    video.toggleAttribute('data-portraet', !movie.continuous && link.dataset.studioFilm === 'lack');
    video.poster = movie.poster || photo.currentSrc || photo.src;
    video.preload = autoplay ? 'auto' : 'none';
    video.src = link.href;
    if (!autoplay) {
      open(link, movie);
      return;
    }
    if (!movie.continuous) await photoApproach(link, movie);
    if (pending !== link) return;
    try {
      await video.play();
      if (pending === link) open(link, movie);
    } catch {
      if (pending !== link) return;
      open(link, movie);
      if (video.error) status.textContent = 'Der Film konnte nicht geladen werden.';
    }
  });

  back.addEventListener('click', restore);
  start.addEventListener('click', () => {
    const film = active;
    video.play().then(() => {
      if (active !== film) return;
      if (document.activeElement === start) back.focus({ preventScroll: true });
      start.hidden = true;
      status.textContent = '';
    }).catch(() => {
      if (active === film) status.textContent = 'Der Film konnte nicht gestartet werden.';
    });
  });
  for (const event of ['playing', 'pause', 'seeked', 'ended']) video.addEventListener(event, syncTravel);
  compact.addEventListener('change', syncTravel);
  motion.addEventListener('change', syncTravel);
  video.addEventListener('ended', () => {
    const movie = active && movies[active.dataset.studioFilm];
    if (movie?.repeatFrom === undefined || motion.matches) return;
    video.currentTime = movie.repeatFrom;
    const film = active;
    video.play().catch(() => {
      if (active === film) start.hidden = false;
    });
  });
  video.addEventListener('error', () => {
    if (active) status.textContent = 'Der Film konnte nicht geladen werden.';
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (active || pending)) restore();
  });
})();
