(() => {
  const studio = document.querySelector('#studio-interaktiv');
  const dialog = document.querySelector('#studio-film');
  if (!studio || !dialog || typeof dialog.showModal !== 'function') return;
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('#studio-film-titel');
  const caption = dialog.querySelector('[data-studio-film-caption]');
  const films = {
    lack: {
      title: 'Polieren',
      caption: 'Maschinenpolitur am Porsche im Studio.',
      poster: '../assets/video/kopf-ki-4x5.jpg'
    },
    licht: {
      title: 'Scheinwerfer',
      caption: 'Visualisierung von Trübung, Nassschliff und klarem Finish.',
      poster: '../assets/bilder/studio-scheinwerfer-poster.webp'
    }
  };

  studio.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const link = event.target.closest('a[data-studio-film]');
    if (!link) return;
    const film = films[link.dataset.studioFilm];
    if (!film) return;
    event.preventDefault();
    title.textContent = film.title;
    caption.textContent = film.caption;
    video.poster = film.poster;
    video.src = link.href;
    dialog.showModal();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) {
      video.play().catch(() => {});
    }
  });
  dialog.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
})();
