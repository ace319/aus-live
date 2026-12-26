/* The first minute of a visit: a welcome for someone who has not been here before, a short tour that points at each
   control in turn, and the list of moves behind the question mark. ui.js mounts it once the interface is up.

   The part of the page a step is about stays lit and works as usual, so a visitor can try it before moving on.
   Everything around it is dimmed and cannot be touched.

     ?welcome=1 or 0   show the welcome, or keep it away
     ?tour=1           go straight to the tour */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const KEY = 'aus-live-welcomed';
  const ICON = {
    look: '<path d="M20 12a8 8 0 10-2.600 5.900"/><path d="M20.500 7.500V12H16"/><circle cx="12" cy="12" r="1.600"/>',
    move: '<path d="M12 3.500v17M3.500 12h17"/><path d="M9.500 6L12 3.500 14.500 6M9.500 18l2.500 2.500 2.500-2.500M6 9.500L3.500 12 6 14.500M18 9.500l2.500 2.500-2.500 2.500"/>',
    plane: '<path d="M12 3c.9 0 1.400 1.200 1.400 2.600v3.900l7.100 4.300v1.900l-7.100-2.200v4l2 1.500v1.500L12 19.600l-3.400.9V19l2-1.500v-4l-7.100 2.200v-1.900l7.100-4.300V5.600C10.600 4.200 11.100 3 12 3z"/>',
    city: '<path d="M4 20.500V11h5v9.500M9 20.500V5l6-2v17.500M15 20.500V9h5v11.500M2.500 20.500h19"/>',
    tick: '<path d="M5.500 12.500l4 4 9-9.500"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    close: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

  /* The page's own zoom, added later, lets no other listener see the scroll. This one is first in line. */
  let scrolled = null;
  window.addEventListener('wheel', (e) => scrolled?.(e), { capture: true, passive: true });

  AUS.welcome = function (ctx) {
    const { root, canvas, coarse, mode, places, goPlace, sample, moving, select, deselect, selected, leaveSearch, closeAbout, say, home } = ctx;
    const Q = new URLSearchParams(location.search), $ = (s) => root.querySelector(s);
    const tap = coarse ? 'Tap' : 'Click', city = places.some((p) => p.id === 'downtown');

    /* ---------- the words ---------- */
    const TRUTH = mode.operations ? 'This is a replay of a saved flight board. Gate times are recorded, and the movement between them is simulated.'
      : mode.snapshot ? 'This is a saved flight board. Taxiing, takeoffs and docking are simulated from it.'
      : mode.live ? 'These aircraft come from live position reports. Movement between reports is estimated, and some planes may be missing.'
      : (mode.fallback ? 'Live positions are not available right now, so these flights are simulated.' : 'These flights are simulated.') + ' The flight numbers, cities and times are made up.';
    const TILES = [
      ['look', 'Look around', coarse ? 'Drag with one finger.' : 'Drag to turn the view.'],
      ['move', 'Move and zoom', coarse ? 'Drag or pinch with two fingers.' : 'Right-drag and scroll.'],
      ['plane', 'Follow a flight', tap + ' any aircraft.'],
      city ? ['city', 'See the city', 'Search for downtown.'] : ['city', 'Visit a place', tap + ' any name in the scene.'],
    ];
    const MOVES = coarse
      ? [['Drag', 'Look around'], ['Two-finger drag', 'Move across the airport'], ['Pinch', 'Zoom'], ['Tap an aircraft', 'Open its card'], ['Tap a place name', 'Go there'], ['Tap the map', 'Jump to that spot'], ['Compass', 'Drag to turn, tap to face north'], ['House', 'Back to the terminal']]
      : [['Drag', 'Look around'], ['Right-drag', 'Move across the airport'], ['Scroll', 'Zoom'], ['Double-click', 'Zoom in on that spot'], ['Click an aircraft', 'Open its card'], ['Click a place name', 'Go there'], ['Click the map', 'Jump to that spot'], ['Compass', 'Drag to turn, click to face north'], ['House', 'Back to the terminal'], ['<kbd>/</kbd>', 'Search'], ['<kbd>+</kbd> <kbd>−</kbd>', 'Zoom'], ['<kbd>Esc</kbd>', 'Close a card or panel']];

    root.insertAdjacentHTML('beforeend', `
      <dialog class="ui-welcome frost" tabindex="-1" aria-labelledby="welcomeTitle">
        <button class="ui-x" aria-label="Close">${svg('close')}</button>
        <small>Welcome to</small>
        <h2 id="welcomeTitle">AUS <i>Live</i></h2>
        <p class="lede">See what's happening at Austin's airport. Follow a flight, or just look around.</p>
        ${AUS.filmCard()}
        <ul class="moves">${TILES.map(([i, t, p]) => `<li><span class="ic">${svg(i)}</span><div><b>${t}</b><span>${p}</span></div></li>`).join('')}</ul>
        <p class="note">${svg('info')}<span>${TRUTH}</span></p>
        <div class="acts"><button class="go">Take the tour</button><button class="own">Explore on my own</button><span>About a minute</span></div>
      </dialog>
      <div class="ui-help frost" id="ui-help" role="dialog" aria-label="How to get around">
        <button class="ui-x" aria-label="Close">${svg('close')}</button>
        <h2>Getting around</h2>
        <dl>${MOVES.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <button class="go">Take the tour</button>
      </div>
      <div class="ui-tour" hidden>
        <div class="shade"></div><div class="ring"></div>
        <div class="tip" role="dialog" aria-labelledby="tourTitle" aria-describedby="tourText">
          <div class="bar" aria-hidden="true"></div>
          <small></small><h3 id="tourTitle"></h3><p id="tourText" aria-live="polite"></p>
          <div class="try"></div>
          <div class="nav"><button class="end">Skip tour</button><button class="back">Back</button><button class="next">Next</button></div>
        </div>
      </div>`);

    /* ---------- the welcome ---------- */
    const welcome = $('.ui-welcome');
    const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };   // a private window: don't greet on every load
    const greet = () => { if (!welcome.open && at < 0) { say(''); welcome.showModal(); welcome.focus({ preventScroll: true }); } };
    welcome.onclose = () => { try { localStorage.setItem(KEY, '1'); } catch { /* it will not be remembered */ } };
    welcome.querySelector('.ui-x').onclick = welcome.querySelector('.own').onclick = () => { welcome.close(); say(null); };
    welcome.querySelector('.go').onclick = () => { welcome.close(); start(); };
    welcome.addEventListener('click', (e) => { if (e.target === welcome) { const r = welcome.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) welcome.close(); } });

    /* ---------- the question mark ---------- */
    const help = $('.ui-help'), helpBtn = $('[data-tool="help"]');
    function setHelp(on) { help.classList.toggle('open', on); helpBtn.setAttribute('aria-expanded', String(on)); if (on) closeAbout(); }
    helpBtn.setAttribute('aria-controls', 'ui-help'); setHelp(false);
    helpBtn.onclick = () => setHelp(!help.classList.contains('open'));
    help.querySelector('.ui-x').onclick = () => { setHelp(false); helpBtn.focus({ preventScroll: true }); };
    help.querySelector('.go').onclick = () => start();
    canvas.addEventListener('pointerdown', () => setHelp(false));

    /* ---------- the tour ---------- */
    const box = $('.ui-tour'), shade = box.querySelector('.shade'), ring = box.querySelector('.ring'), tip = box.querySelector('.tip'), T = (s) => tip.querySelector(s);
    let steps = [], at = -1, timer = 0, opened = false, tried = new Set();
    const shut = () => { if (selected()) deselect(true); opened = false; };
    const open = () => { if (!selected()) { const it = sample(); if (it) select(it); } opened = true; };
    const ALL = [
      { id: 'look', scene: true, title: 'Take a look around', text: 'Go ahead and try it. The airport keeps running.', done: 'That is all you need to get around.', run: shut,
        tries: coarse ? [['turn', 'Drag to look'], ['two', 'Pinch to zoom']] : [['turn', 'Drag to look'], ['zoom', 'Scroll to zoom'], ['move', 'Right-drag to move']] },
      { id: 'tools', sel: ['.ui-compass', '[data-tool="out"]', '[data-tool="in"]', '[data-tool="home"]'], title: 'Never get lost', text: `Drag the compass to turn, or ${tap.toLowerCase()} it to face north. The house always brings you back to the terminal.`, run: shut },
      { id: 'find', sel: ['.ui-field', '.ui-search.open .ui-results'], title: 'Find anything', text: 'Search for a flight, an airline, a gate or a place' + (city ? ', even downtown.' : '.') + (mode.operations ? '' : ' The menu beside it switches between live and simulated flights.'), run: shut },
      { id: 'feed', sel: ['.ui-feed-btn', '.ui-feed-panel'], title: 'See what is moving', text: mode.live ? `Every aircraft reported near the airport is listed here. ${tap} one to go to it.` : `Pushbacks, takeoffs and arrivals show up here as they happen. ${tap} one to go to it.`, run: shut },
      { id: 'card', sel: ['.ui-card'], soft: true, title: 'Ride along', run: open,
        text: () => `${tap} any aircraft to open its card. Show its seats, or stand beside it at eye level.` + ($('.ui-card [data-depart]') ? ' Depart Gate sends it on its way.' : '') },
      { id: 'map', sel: ['.ui-map .frame'], title: 'Jump across the field', text: `The orange wedge is your view, and the dots are aircraft. ${tap} anywhere to go there.`, run: shut },
      { id: 'end', scene: true, title: 'Where to first?', text: 'You are all set. The question mark has every move, and this tour, whenever you want them.', run: shut },
    ];
    const seenRect = (s) => { const e = $(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== 'hidden' ? b : null; };
    function rectOf(st) {
      const all = st.sel.map(seenRect).filter(Boolean);
      return all.length ? [Math.min(...all.map((b) => b.left)), Math.min(...all.map((b) => b.top)), Math.max(...all.map((b) => b.right)), Math.max(...all.map((b) => b.bottom))] : null;
    }
    function place() {
      if (at < 0) return;
      const st = steps[at], W = innerWidth, H = innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight, edge = W <= 640 ? 12 : 24;
      const put = (x, y) => { tip.style.transform = `translate(${Math.round(Math.max(edge, Math.min(W - tw - edge, x)))}px, ${Math.round(Math.max(edge, Math.min(H - th - edge, y)))}px)`; };
      box.classList.toggle('scene', !!st.scene); box.classList.toggle('soft', !!st.soft);
      if (st.scene) { put((W - tw) / 2, st.id === 'end' ? (H - th) / 2 : H - th - edge); return; }
      const r = rectOf(st);
      if (!r) return;   // the card is still on its way in: the next look finds it
      const pad = 6, x0 = Math.max(4, r[0] - pad), y0 = Math.max(4, r[1] - pad), x1 = Math.min(W - 4, r[2] + pad), y1 = Math.min(H - 4, r[3] + pad);
      const w = x1 - x0, h = y1 - y0, c = Math.min(h / 2, w / 2, 24);
      Object.assign(ring.style, { left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: h + 'px', borderRadius: c + 'px' });
      // The page with a rounded opening in it. What is outside the opening is dimmed and takes the pointer.
      const arc = (dx, dy) => `a${c} ${c} 0 0 1 ${dx} ${dy}`;
      shade.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0ZM${x0 + c} ${y0}h${w - 2 * c}${arc(c, c)}v${h - 2 * c}${arc(-c, c)}h${2 * c - w}${arc(-c, -c)}v${2 * c - h}${arc(c, -c)}Z")`;
      // Beside the opening, wherever there is the most space.
      const gap = 14, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const side = [[H - y1, 'under', th], [y0, 'over', th], [x0, 'left', tw], [W - x1, 'right', tw]].filter(([space, , need]) => space >= need + gap + edge).sort((a, b) => b[0] - a[0])[0]?.[1];
      if (st.id === 'card' && W <= 640) put(edge, 0);   // the top of a phone, so the aircraft shows between the two
      else if (side === 'left') put(x0 - gap - tw, cy - th / 2);
      else if (side === 'right') put(x1 + gap, cy - th / 2);
      else if (side) put(cx - tw / 2, side === 'under' ? y1 + gap : y0 - gap - th);
      else put(cx - tw / 2, cy < H / 2 ? H : 0);   // a card that fills a phone: the far end of the screen
    }
    /* The rest of the page is out of reach of the keyboard too. */
    function fence(st) {
      const lit = st && !st.scene ? st.sel.map($).filter(Boolean) : [];
      for (const el of root.children) el.inert = !!st && el !== box && !lit.some((e) => el.contains(e));
    }
    function tries() {
      const st = steps[at];
      T('.try').innerHTML = st.id === 'end' ? '' : (st.tries || []).map(([k, t]) => `<span class="${tried.has(k) ? 'ok' : ''}">${svg('tick')}${t}</span>`).join('');
      if (st.done && st.tries.every(([k]) => tried.has(k))) T('p').textContent = st.done;
    }
    function finish() {
      const go = ['downtown', 'stadium', 'departures', 'tower'].map((id) => places.find((p) => p.id === id)).filter(Boolean);
      const flight = moving();
      T('.try').innerHTML = (flight ? '<button data-flight>A flight on the move</button>' : '') + go.map((p) => `<button data-place="${p.id}">${p.name.replace(/ · .*/, '')}</button>`).join('');
      for (const b of tip.querySelectorAll('.try button')) b.onclick = () => { end(true); const it = b.dataset.place ? null : moving(); if (it) select(it); else if (b.dataset.place) goPlace(places.find((p) => p.id === b.dataset.place)); };
    }
    function show(i) {
      // A reported aircraft can leave the area between steps.
      if (steps[i].id === 'card' && !selected() && !sample()) i += i > at ? 1 : -1;
      at = i; const st = steps[i], last = i === steps.length - 1;
      st.run(); fence(st);
      T('.bar').innerHTML = steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
      T('small').textContent = last ? 'All set' : `Step ${i + 1} of ${steps.length - 1}`;
      T('h3').textContent = st.title; T('p').textContent = typeof st.text === 'function' ? st.text() : st.text;
      T('.back').hidden = !i; T('.end').hidden = last; T('.next').textContent = last ? 'Start exploring' : 'Next';
      tries(); if (last) finish();
      place(); T('.next').focus({ preventScroll: true });
    }
    function tick() {
      const st = steps[at];
      if (!st) return;
      // Closing the card or losing its report removes the spotlight target.
      if (st.id === 'card' && !selected()) return show(at + 1);
      // Choosing an aircraft from the search or the activity list goes straight on to its card.
      if ((st.id === 'find' || st.id === 'feed') && selected()) { const k = steps.findIndex((s) => s.id === 'card'); if (k > at) return show(k); }
      place();
    }
    function start() {
      if (at >= 0) return;
      closeAbout(); setHelp(false); leaveSearch(); deselect(); home(); say('');
      tried = new Set();
      // A control this screen does not show is left out.
      steps = ALL.filter((st) => st.scene || (st.id === 'card' ? sample() : rectOf(st)));
      box.hidden = false; document.body.classList.add('touring');
      show(0); timer = setInterval(tick, 150);
    }
    function end(done) {
      if (at < 0) return;
      clearInterval(timer); at = -1; box.hidden = true; document.body.classList.remove('touring'); fence(null);
      if (opened && !done) shut();
      say(done ? '' : 'The tour is behind the question mark whenever you want it');
    }
    T('.next').onclick = () => (at >= steps.length - 1 ? end(true) : show(at + 1));
    T('.back').onclick = () => at > 0 && show(at - 1);
    T('.end').onclick = () => end(false);
    window.addEventListener('resize', place);

    /* what has been tried on the first step */
    {
      const down = new Map(); let far = 0, how = '';
      const did = (k) => { if (at >= 0 && steps[at].tries && !tried.has(k)) { tried.add(k); tries(); place(); } };
      canvas.addEventListener('pointerdown', (e) => { down.set(e.pointerId, [e.clientX, e.clientY]); far = 0; how = down.size > 1 ? 'two' : e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey ? 'move' : 'turn'; });
      window.addEventListener('pointermove', (e) => { const p = down.get(e.pointerId); if (!p) return; far += Math.hypot(e.clientX - p[0], e.clientY - p[1]); down.set(e.pointerId, [e.clientX, e.clientY]); if (far > 40) did(how); });
      for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, (e) => down.delete(e.pointerId));
      scrolled = (e) => { if (e.target === canvas) did('zoom'); };
      canvas.addEventListener('dblclick', () => did('zoom'));
    }
    /* While the tour runs, the arrows and Esc are its own. Typing in the search box is left alone. */
    window.addEventListener('keydown', (e) => {
      if (root.querySelector('dialog[open]')) return;
      if (at < 0) { if (e.key === 'Escape' && help.classList.contains('open')) { setHelp(false); e.stopPropagation(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); return; }
      if (/^(INPUT|SELECT)$/.test(e.target.tagName) || e.target.closest?.('.ui-compass')) return;
      if (e.key === 'ArrowRight') T('.next').click(); else if (e.key === 'ArrowLeft') T('.back').click(); else return;
      e.preventDefault(); e.stopPropagation();
    }, true);

    /* A first visit gets the welcome. An address that asks for something in particular is left alone. */
    const asked = Q.get('film') === '1' || ['pick', 'q', 'view', 'scene', 'dev', 'hover', 'only', 'introAt'].some((k) => Q.has(k));
    if (Q.get('tour') === '1') setTimeout(start, 300);
    else if (Q.get('welcome') === '1' || (Q.get('welcome') !== '0' && !asked && !seen())) {
      const wait = () => (document.body.classList.contains('intro') || !window.__ready ? setTimeout(wait, 200) : setTimeout(greet, 500));
      wait();
    }
    return { start, end, greet, get on() { return at >= 0; } };
  };
})();
