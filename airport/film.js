/* The 40-second film, opened from the welcome and from About. ui.js mounts it with the interface.

   Nothing but the small cover picture loads until someone presses play. The film is then fetched whole and played
   from memory, because the host answers a request for part of a file with all of it, and Safari will not play a
   video served that way. If the download outlasts the click, a browser may refuse to start a film with sound by itself:
   a "Play with sound" button then does it.

     ?film=1   open the player, for checking */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>';
  const WORDS = 'A 40-second film with music and no speech. A plane comes in at sunset, taxis across the airport and reaches its gate, while cars pull up at the curb and another flight takes off. Flights shown are simulated.';

  // The button both places share.
  AUS.filmCard = () => `<button class="ui-film-card" type="button"><span class="cover"><img src="film/poster.jpg" alt="" width="960" height="540" loading="lazy"><i>${PLAY}</i></span><span><b>Watch the film</b><small>40 seconds, with sound</small></span></button>`;

  AUS.film = function ({ root, traffic, controls, requestDraw }) {
    root.insertAdjacentHTML('beforeend', `
      <dialog class="ui-film" aria-label="The AUS Live film">
        <video controls playsinline poster="film/poster.jpg" aria-label="${WORDS}"></video>
        <p role="status"></p>
        <button class="play" type="button" hidden>Play with sound</button>
        <button class="ui-x" aria-label="Close the film">${CLOSE}</button>
      </dialog>`);
    const box = root.querySelector('.ui-film'), video = box.querySelector('video'), note = box.querySelector('p'), start = box.querySelector('.play');
    let url = '', loading = null, paused = false, rotating = false;

    // A successful HTTP response can still contain unplayable content.
    // Drop the failed blob so opening the player again retries the download.
    function failed() {
      if (url) {
        URL.revokeObjectURL(url);
        url = '';
        video.removeAttribute('src');
        video.load();
      }
      if (box.open) note.textContent = 'The film could not load. Close this and try again.';
    }
    video.addEventListener('error', failed);

    async function fetchFilm(signal) {
      const r = await fetch('film/aus-live.mp4', { signal });
      if (!r.ok || !r.body) throw Error('The film did not load');
      const size = Number(r.headers.get('content-length')) || 0, parts = [], reader = r.body.getReader();
      for (let got = 0; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); got += value.length;
        if (size) note.textContent = 'Loading ' + Math.min(100, Math.round(got / size * 100)) + '%';
      }
      return URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
    }
    async function open() {
      if (box.open) return;
      box.showModal();
      // The airport behind holds still, so a slower computer can give the film its full attention.
      rotating = controls.autoRotate;
      controls.autoRotate = false;
      paused = !!traffic?.playing;
      if (paused) traffic.toggle();
      const mine = loading = new AbortController();
      try {
        if (!url) { note.textContent = 'Loading'; url = await fetchFilm(mine.signal); }
        if (!box.open || mine.signal.aborted) return;
        note.textContent = '';
        if (!video.src) video.src = url;
        video.currentTime = 0;
        await video.play().catch((e) => { if (box.open && e.name === 'NotAllowedError') { start.hidden = false; start.focus(); } });
      } catch {
        if (!mine.signal.aborted) failed();
      }
    }
    box.addEventListener('close', () => {
      loading?.abort();
      video.pause();
      start.hidden = true;
      note.textContent = '';
      if (rotating) {
        controls.autoRotate = true;
        requestDraw();
      }
      if (paused && !traffic.playing) traffic.toggle();
      paused = false;
    });
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => e.stopPropagation());   // the airport's own keys stay out of it
    start.onclick = () => video.play();
    video.addEventListener('play', () => { start.hidden = true; });
    box.querySelector('.ui-x').onclick = () => box.close();
    for (const b of root.querySelectorAll('.ui-film-card')) b.onclick = open;
    if (new URLSearchParams(location.search).get('film') === '1') open();
    return { open };
  };
})();
