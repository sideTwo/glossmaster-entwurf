(() => {
  const studio = document.querySelector('#studio-interaktiv');
  const dialog = document.querySelector('#studio-film');
  if (!studio || !dialog || typeof dialog.showModal !== 'function') return;
  const scene = studio.querySelector('.hero-foto');
  const photo = scene.querySelector('img');
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('#studio-film-titel');
  const caption = dialog.querySelector('[data-studio-film-caption]');
  const label = dialog.querySelector('[data-studio-film-label]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let approach;
  let opener;
  const films = {
    felge: ['Felgenpflege', 'Felge und Speichen im Detail.', '../assets/bilder/studio-felge-poster.webp', true, 2.8],
    licht: ['Scheinwerfer', 'Trübes Glas, Nassschliff und klares Finish.', '../assets/bilder/studio-scheinwerfer-poster.webp', true, 2.65],
    lack: ['Heckpolitur', 'Marcello führt die Poliermaschine am Heck.', '../assets/bilder/studio-heck-fahrt.webp', true, 2.25],
    leder: ['Lederaufbereitung', 'Reparatur einer Sitzwange mit Lederfüller.', '../assets/bilder/studio-leder-fahrt.webp', false, 2.4],
    innen: ['Innenaufbereitung', 'Reinigung am Einstieg und im Fußraum des Porsche.', '../assets/bilder/studio-innen-fahrt.webp', true, 2.5]
  };

  function cameraMove(link, zoom) {
    const windowBox = scene.getBoundingClientRect();
    const photoBox = photo.getBoundingClientRect();
    const pin = link.getBoundingClientRect();
    const x = pin.left + pin.width / 2;
    const y = pin.top + pin.height / 2;
    const dx = windowBox.left + windowBox.width / 2 - x;
    const dy = windowBox.top + windowBox.height / 2 - y;
    const transformOrigin = `${x - photoBox.left}px ${y - photoBox.top}px`;
    studio.dataset.fahrt = '';
    return photo.animate([
      { transformOrigin, transform: 'translate(0, 0) scale(1)' },
      { transformOrigin, transform: `translate(${dx}px, ${dy}px) scale(${zoom})` }
    ], { duration: 1250, easing: 'cubic-bezier(.4, 0, .18, 1)', fill: 'forwards' });
  }

  function releaseCamera() {
    approach?.cancel();
    approach = undefined;
    delete studio.dataset.fahrt;
  }

  studio.addEventListener('click', async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const link = event.target.closest('a[data-studio-film]');
    const film = link && films[link.dataset.studioFilm];
    if (!film) return;
    event.preventDefault();
    if (approach || dialog.open) return;
    opener = link;
    const [heading, description, poster, generated, zoom] = film;
    const animate = !reducedMotion.matches && !navigator.connection?.saveData;
    title.textContent = heading;
    caption.textContent = description;
    label.textContent = generated ? 'KI-Video' : 'Studioaufnahme';
    video.poster = poster;
    video.preload = animate ? 'auto' : 'none';
    video.src = link.href;
    if (animate && typeof photo.animate === 'function' && photo.complete && photo.naturalWidth) {
      const flight = cameraMove(link, zoom);
      approach = flight;
      try { await flight.finished; }
      catch { return; }
      if (approach !== flight) return;
    }
    dialog.showModal();
    if (animate) video.play().catch(() => {});
  });

  function clearFilm() {
    video.pause();
    video.removeAttribute('src');
    video.preload = 'none';
    video.load();
    releaseCamera();
    opener?.focus({ preventScroll: true });
    opener = undefined;
  }

  dialog.addEventListener('close', clearFilm);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && approach && !dialog.open) clearFilm();
  });
})();
