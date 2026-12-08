(() => {
  const hero = document.querySelector('#studio-interaktiv');
  if (!hero) return;
  const scene = hero.querySelector('.hero-foto');
  const photo = scene.querySelector('img');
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
  const links = Array.from(scene.querySelectorAll('[data-studio-film]'));
  const movies = {
    felge: { title: 'Felgenpflege', x: .46, y: .75, generated: true, continuous: true, textTravel: [.18, 2.35] },
    licht: { title: 'Scheinwerfer', x: .565, y: .67, generated: true, continuous: true, textTravel: [.3, 2.5], repeatFrom: 88 / 24 },
    lack: { title: 'Heckpolitur links', x: .579, y: .437, compact: [.54, .41], generated: true, continuous: true, textTravel: [.1, 2.2], repeatFrom: 114 / 24 },
    leder: { title: 'Lederaufbereitung', x: .628, y: .522, compact: [.70, .49], generated: true, continuous: true, textTravel: [.15, 2.35] },
    haube: { title: 'Motorhaube · Außenwäsche', x: .645, y: .60, compact: [.69, .67], generated: true, continuous: true, textTravel: [.12, 2.22] }
  };
  let pending;
  let active;
  let movement;
  let textFrame;

  function positionPins() {
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    const scale = Math.max(width / 3200, height / 1800);
    const imageWidth = 3200 * scale;
    const imageHeight = 1800 * scale;
    const [imageX, imageY] = getComputedStyle(photo).objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const left = (width - imageWidth) * imageX;
    const top = (height - imageHeight) * imageY;
    const compactLayout = compact.matches;
    for (const link of links) {
      const point = movies[link.dataset.studioFilm];
      const [x, y] = (compactLayout && point.compact) || [point.x, point.y];
      link.style.left = `${Math.max(24, Math.min(width - 24, left + x * imageWidth))}px`;
      link.style.top = `${Math.max(24, Math.min(height - 24, top + y * imageHeight))}px`;
    }
  }
  positionPins();
  if ('ResizeObserver' in window) new ResizeObserver(positionPins).observe(scene);
  else window.addEventListener('resize', positionPins);

  function updatePlaybackButton() {
    play.textContent = video.paused || video.ended ? 'Abspielen' : 'Pause';
    play.setAttribute('aria-label', video.paused || video.ended ? 'Film abspielen' : 'Film pausieren');
  }

  function syncTravelText() {
    cancelAnimationFrame(textFrame);
    const travel = active && movies[active.dataset.studioFilm].textTravel;
    if (!travel || !hero.dataset.textfahrt) return;
    const [start, end] = travel;
    const progress = Math.max(0, Math.min(1, (video.currentTime - start) / (end - start)));
    hero.style.setProperty('--textfahrt', progress);
    hero.dataset.textfahrt = progress < 1 ? 'aktiv' : 'fertig';
    if (progress < 1 && !video.paused) textFrame = requestAnimationFrame(syncTravelText);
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
    cancelAnimationFrame(textFrame);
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
      syncTravelText();
    }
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
  for (const event of ['playing', 'pause', 'seeked', 'ended']) video.addEventListener(event, syncTravelText);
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
