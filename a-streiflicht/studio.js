(() => {
  const hero = document.querySelector('#studio-interaktiv');
  if (!hero) return;
  const scene = hero.querySelector('.hero-foto');
  const photo = scene.querySelector('img');
  const lightLines = scene.querySelectorAll('.hero-waben-anschluss line');
  // Coordinates on the 3200 × 1800 poster and in the matching button's 136 × 62 outline.
  const lightConnections = [
    { source: [1630, 149], column: 0, vertex: [72, 2] },
    { source: [1986, 172], column: 1, vertex: [72, 2] },
    { source: [2434, 154], column: 2, vertex: [8, 17] }
  ];
  const cinema = hero.querySelector('#studio-film');
  const video = cinema.querySelector('video');
  const title = cinema.querySelector('#studio-film-titel');
  const badge = cinema.querySelector('[data-studio-film-label]');
  const back = cinema.querySelector('[data-kino-zurueck]');
  const play = cinema.querySelector('[data-kino-pause]');
  const status = cinema.querySelector('[role="status"]');
  const heroText = hero.querySelector('.hero-inhalt');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 860px)');
  const movies = {
    felge: { title: 'Felgenpflege', generated: true, continuous: true, textTravel: [.18, 2.35], mobileCrop: [.65, 2.45, 59] },
    licht: { title: 'Scheinwerfer', generated: true, continuous: true, textTravel: [.3, 2.5], repeatFrom: 88 / 24, mobileCrop: [.9, 3.25, 77] },
    lack: { title: 'Heckpolitur links', generated: true, continuous: true, textTravel: [.1, 2.2], repeatFrom: 114 / 24, mobileCrop: [.1, 2.5, 43] },
    leder: { title: 'Lederaufbereitung', generated: true, continuous: true, textTravel: [.15, 2.35], mobileCrop: [.65, 3.65, 51] },
    haube: { title: 'Motorhaube · Außenwäsche', generated: true, continuous: true, textTravel: [.12, 2.22], mobileCrop: [.4, 2.21, 50] }
  };
  let pending;
  let active;
  let movement;
  let travelFrame;

  function positionCeilingLights() {
    const { clientWidth: width, clientHeight: height } = scene;
    const frameWidth = photo.naturalWidth || 3200;
    const frameHeight = photo.naturalHeight || 1800;
    const scale = Math.max(width / frameWidth, height / frameHeight);
    const imageWidth = frameWidth * scale;
    const imageHeight = frameHeight * scale;
    const [imageX, imageY] = getComputedStyle(photo).objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const left = (width - imageWidth) * imageX;
    const top = (height - imageHeight) * imageY;

    // Junction of the two lower LED segments in the 3200 × 1800 poster.
    const junctionX = left + imageWidth * (2136 / 3200);
    const junctionY = top + imageHeight * (208 / 1800);
    const cellWidth = Math.max(66, Math.min(140, imageWidth * .085));
    const cellHeight = Math.max(44, Math.min(66, imageHeight * .074));
    const centreOffset = (72 / 136 - .5) * cellWidth;
    const minCentre = cellWidth * 1.5 + 12;
    const centreX = Math.max(minCentre, Math.min(width - minCentre, junctionX + cellHeight * .14 - centreOffset));
    const panelTop = Math.max(14, junctionY + cellHeight * .32);

    hero.style.setProperty('--studio-wabe-breite', cellWidth + 'px');
    hero.style.setProperty('--studio-wabe-hoehe', cellHeight + 'px');
    hero.style.setProperty('--studio-decke-x', centreX + 'px');
    hero.style.setProperty('--studio-decke-y', panelTop + 'px');

    lightConnections.forEach(({ source, column, vertex }, index) => {
      const line = lightLines[index];
      const x = left + imageWidth * (source[0] / 3200);
      const y = top + imageHeight * (source[1] / 1800);
      const targetX = centreX + cellWidth * (column - 1.5 + vertex[0] / 136);
      const targetY = panelTop + cellHeight * (vertex[1] / 62);
      line.setAttribute('x1', x);
      line.setAttribute('y1', y);
      line.setAttribute('x2', targetX);
      line.setAttribute('y2', targetY);
      line.toggleAttribute('data-sichtbar', x >= 0 && x < width && y >= 0 && y < targetY);
    });
  }

  positionCeilingLights();
  photo.addEventListener('load', positionCeilingLights);
  if ('ResizeObserver' in window) new ResizeObserver(positionCeilingLights).observe(scene);
  else window.addEventListener('resize', positionCeilingLights);

  function updatePlaybackButton() {
    play.textContent = video.paused || video.ended ? 'Abspielen' : 'Pause';
    play.setAttribute('aria-label', video.paused || video.ended ? 'Film abspielen' : 'Film pausieren');
  }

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
    if (!motion.matches && typeof cinema.animate === 'function') {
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
    updatePlaybackButton();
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
  play.addEventListener('click', () => {
    if (video.paused || video.ended) video.play().catch(() => { status.textContent = 'Der Film konnte nicht gestartet werden.'; });
    else video.pause();
  });
  for (const event of ['play', 'pause', 'ended']) video.addEventListener(event, updatePlaybackButton);
  for (const event of ['playing', 'pause', 'seeked', 'ended']) video.addEventListener(event, syncTravel);
  compact.addEventListener('change', syncTravel);
  motion.addEventListener('change', syncTravel);
  video.addEventListener('ended', () => {
    const movie = active && movies[active.dataset.studioFilm];
    if (movie?.repeatFrom === undefined || motion.matches) return;
    video.currentTime = movie.repeatFrom;
    video.play().catch(updatePlaybackButton);
  });
  video.addEventListener('error', () => {
    if (active) status.textContent = 'Der Film konnte nicht geladen werden.';
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (active || pending)) restore();
  });
})();
