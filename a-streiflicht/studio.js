(() => {
  const studio = document.querySelector('#studio-interaktiv');
  const dialog = document.querySelector('#studio-film');
  if (!studio || !dialog || typeof dialog.showModal !== 'function') return;
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('#studio-film-titel');
  const caption = dialog.querySelector('[data-studio-film-caption]');
  const label = dialog.querySelector('[data-studio-film-label]');
  const films = {
    felge: ['Felgenpflege', 'Felge und Speichen im Detail.', '../assets/bilder/studio-felge-poster.webp', true],
    licht: ['Scheinwerfer', 'Trübes Glas, Nassschliff und klares Finish.', '../assets/bilder/studio-scheinwerfer-poster.webp', true],
    lack: ['Heckpolitur', 'Marcello führt die Poliermaschine am Heck.', '../assets/video/kopf-ki-4x5.jpg', true],
    leder: ['Lederaufbereitung', 'Reparatur einer Sitzwange mit Lederfüller.', '../assets/video/leder-4x3.jpg', false],
    innen: ['Innenaufbereitung', 'Reinigung am Einstieg und im Fußraum des Porsche.', '../assets/bilder/aufbereitung-innen-4x3.jpg', true]
  };

  studio.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const link = event.target.closest('a[data-studio-film]');
    if (!link) return;
    const film = films[link.dataset.studioFilm];
    if (!film) return;
    event.preventDefault();
    const [heading, description, poster, generated] = film;
    title.textContent = heading;
    caption.textContent = description;
    label.textContent = generated ? 'KI-Video' : 'Studioaufnahme';
    video.poster = poster;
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
