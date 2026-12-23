/* The visitor's interface over the airport: search, the aircraft card, labels on places and gates, and
   a tag on the aircraft under the pointer. index.html builds the scene, then calls

     const ui = AUS.ui.mount({ THREE, scene, camera, controls, canvas, field, kit, aircraft, fly, setInset, home,
       zoomBy, groundPoint, requestDraw, setAmbient });
     On each draw, call ui.frame(dt, settled).

   aircraft  [{ group, type, spec, livery, dims, parked (an entry of AUS.park, or null), doing (text, if moving) }]
   fly(view) moves the camera to { pos: [x, y, z], at: [x, y, z] } smoothly
   setInset({ right, bottom })  pixels of the screen the interface covers, so what the camera looks at sits in
             the middle of what is left
   home()    back to the opening view

   To check a look without clicking (tools/shoot.js), the address can set a state:
     ?q=delta         search open with that text
     ?pick=gate-3     the card open for that aircraft (ids: gate-N, cargo-N, remote-N, private-N, moving-N)
     ?hover=gate-6    the tag on that aircraft, as if the pointer were over it

   There is no flight data yet, so the card says that plainly rather than inventing a flight. */
(function () {
  const AUS = (window.AUS = window.AUS || {});

  const AIRLINES = {
    delta: { name: 'Delta Air Lines', color: '#c8102e', also: 'dl dal' },
    southwest: { name: 'Southwest Airlines', color: '#304cb2', also: 'wn swa' },
    american: { name: 'American Airlines', color: '#0f6cbd', also: 'aa aal' },
    ba: { name: 'British Airways', color: '#1d4f91', also: 'ba baw' },
    lufthansa: { name: 'Lufthansa', color: '#05164d', also: 'lh dlh' },
    klm: { name: 'KLM', color: '#00a1de', also: 'kl royal dutch' },
    primeair: { name: 'Prime Air', color: '#f29a1f', also: 'amazon cargo' },
    fedex: { name: 'FedEx Feeder', color: '#4d148c', also: 'fx cargo' },
    house: { name: 'Unbranded', color: '#8a8186', also: 'plain invented' },
    white: { name: 'Private', color: '#b9aea9', also: 'business jet' },
  };
  // airlines that fly to Austin but have no aircraft in the model, so a search for them gets a straight answer
  const ABSENT = ['United', 'Alaska', 'JetBlue', 'Frontier', 'Allegiant', 'Spirit', 'Air Canada', 'Aeromexico', 'Volaris', 'Sun Country', 'Breeze', 'Condor', 'Virgin Atlantic', 'WestJet', 'Avelo'];

  const ICON = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    home: '<path d="M4 11.5L12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 014.8.9c0 1.7-2.4 2.1-2.4 3.7"/><path d="M12 17v.01"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    orbit: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3"/><path d="M19.5 4.5v3.8h-3.8"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    minus: '<path d="M5.5 12h13"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const feet = (m) => Math.round(m * 3.28084).toLocaleString('en-US');

  // a camera looking at (x, z) from the southeast, d meters away: the sun is behind the camera's left shoulder
  const viewOf = (x, z, d, y = 0) => ({ pos: [x + 0.45 * d, y + 0.5 * d, z + 0.74 * d], at: [x, y, z] });

  function makePlaces(field, kit, home) {
    const runway = (ref, k) => {
      const r = (field.runways || []).find((w) => w.ref === ref);
      if (!r) return null;
      const north = r.p[0][1] < r.p[r.p.length - 1][1] ? r.p : r.p.slice().reverse();
      return kit.at(north, kit.length(north) * k).p;
    };
    const e = runway('18L/36R', 0.22), w = runway('18R/36L', 0.3);
    const list = [
      { id: 'terminal', name: 'Barbara Jordan Terminal', sub: 'The main terminal', x: -373, z: 15, y: 30, r: 520, near: 260, far: 9000, view: home, also: 'gates concourse departures' },
      e && { id: 'runway-east', name: 'Runway 18L / 36R', sub: '9,000 ft', x: e[0], z: e[1], y: 4, r: 300, near: 160, far: 9000, view: viewOf(e[0], e[1] + 300, 1500), also: 'runway east 18l 36r' },
      w && { id: 'runway-west', name: 'Runway 18R / 36L', sub: '12,250 ft', x: w[0], z: w[1], y: 4, r: 300, near: 160, far: 9000, view: viewOf(w[0], w[1] + 300, 1600), also: 'runway west 18r 36l' },
      { id: 'tower', name: 'Control tower', sub: 'Air traffic control', x: -318, z: 642, y: 76, r: 180, near: 90, far: 7000, view: { pos: [-170, 55, 830], at: [-318, 40, 642] }, also: 'atc faa' },
      { id: 'fire', name: 'Fire rescue station', sub: 'Aircraft rescue and firefighting', x: -97, z: 604, y: 16, r: 110, near: 60, far: 2200, view: viewOf(-97, 604, 240), also: 'arff fire' },
      { id: 'cargo', name: 'Cargo', sub: 'Freighters and feeders', x: -790, z: -1610, y: 26, r: 450, near: 200, far: 8000, view: { pos: [-480, 150, -1230], at: [-840, 0, -1600] }, also: 'freight amazon fedex' },
      { id: 'private', name: 'Private aviation', sub: 'Signature, Atlantic and Million Air', x: 40, z: 1950, y: 22, r: 500, near: 200, far: 8000, view: { pos: [430, 95, 2260], at: [60, 0, 1950] }, also: 'fbo business jets general aviation' },
      { id: 'garages', name: 'Parking garages', sub: 'Red, Blue and Yellow', x: -560, z: -300, y: 46, r: 260, near: 120, far: 6000, view: { pos: [-260, 150, 360], at: [-480, 0, -280] }, also: 'parking car garage' },
      { id: 'hilton', name: 'Hilton Austin Airport', sub: 'Hotel', x: -134, z: -1048, y: 48, r: 160, near: 90, far: 4500, view: viewOf(-134, -1048, 420), also: 'hotel' },
    ];
    return list.filter(Boolean);
  }

  function makeItems(THREE, list) {
    const count = {};
    return list.map((a) => {
      const p = a.parked;
      let kind, where, whereLong;
      if (p && p.gate) { kind = 'gate'; where = 'Gate ' + p.gate; whereLong = `Gate ${p.gate} · Barbara Jordan Terminal`; }
      else if (!p) { kind = 'moving'; where = a.doing || 'Moving'; whereLong = where; }
      else if (a.type === 'bizjet') { kind = 'private'; where = 'Private aviation'; whereLong = 'Private aviation, south of the terminal'; }
      else if (a.type === 'b763f' || a.type === 'c208') { kind = 'cargo'; where = 'Cargo ramp'; whereLong = 'Cargo ramp, north side of the field'; }
      else { kind = 'remote'; where = 'Remote stand'; whereLong = 'Remote stand, boarding by stairs'; }
      count[kind] = (count[kind] || 0) + 1;
      const id = kind === 'gate' ? 'gate-' + p.gate : kind + '-' + count[kind];
      const box = new THREE.Box3().setFromObject(a.group);
      const center = box.getCenter(new THREE.Vector3());
      const r = a.group.rotation.y, dir = [Math.cos(r), -Math.sin(r)];   // the way the nose points, in x and z
      const airline = AIRLINES[a.livery] || { name: (a.spec.liveries[a.livery] || {}).label || a.livery, color: '#8a8186', also: '' };
      const short = a.spec.name.replace(/^(Boeing|Airbus|Embraer|Bombardier|Cessna|Gulfstream) /, '');
      return {
        id, kind, where, whereLong, gate: p && p.gate ? String(p.gate) : null, type: a.type, spec: a.spec, livery: a.livery, airline, short,
        group: a.group, box, center, dir, height: box.max.y, dims: a.dims,
        hay: `${airline.name} ${airline.also} ${a.spec.name} ${short} ${a.spec.family || ''} ${where} ${kind}`.toLowerCase(),
      };
    });
  }

  function mount(ctx) {
    const { THREE, scene, camera, controls, canvas, field, kit, fly, setInset, home, zoomBy, groundPoint, requestDraw, setAmbient } = ctx;
    const Q = new URLSearchParams(location.search);
    const items = makeItems(THREE, ctx.aircraft);
    const byId = Object.fromEntries(items.map((it) => [it.id, it]));
    const places = makePlaces(field, kit, home);
    const gates = (field.gates || []).map((g) => ({ ref: String(g.ref), x: g.p[0], z: g.p[1] })).sort((a, b) => Number(a.ref) - Number(b.ref));
    const coarse = window.matchMedia('(pointer: coarse)').matches;

    /* ---------- the page furniture ---------- */
    const root = document.createElement('div');
    root.id = 'ui';
    root.innerHTML = `
      <div class="ui-labels"></div>
      <div class="ui-brand"><small>AUS Live <span class="ui-renderer"></span></small><h1>Austin-Bergstrom</h1></div>
      <button class="ui-about-btn frost" aria-expanded="false">About</button>
      <div class="ui-about frost" role="dialog" aria-label="About AUS Live">
        <h2>About AUS Live</h2>
        <p data-status></p>
        <details hidden><summary>Browser message</summary><p></p></details>
        <p><a data-graphics></a> · <a data-software href="?quality=cpu">Software 3D</a></p>
        <label class="ui-motion"><input type="checkbox" autocomplete="off"> ${ctx.lite ? 'Animate the home view' : 'Animate traffic and the home view'}</label>
        <p>Leave this off to save battery. You can still move the camera and circle an aircraft.</p>
        <p>A model of Austin-Bergstrom International Airport, built entirely in code and measured from aerial photographs and map data.</p>
        <p>For now the aircraft stand where a fixed plan puts them. Live flights, search by flight number and security waits come next.</p>
        <p>A personal, open-source project, not connected to the airport or any airline. <a href="https://github.com/Deans-Git-Hub/aus-live" target="_blank" rel="noopener">The code is on GitHub</a>.</p>
      </div>
      <div class="ui-search">
        <label class="ui-field frost">${svg('search')}<input type="search" placeholder="Find a flight, airline or gate" aria-label="Find a flight, airline or gate" autocomplete="off" spellcheck="false"><kbd>/</kbd><button class="ui-clear" aria-label="Clear">${svg('close')}</button></label>
        <div class="ui-hint">or click any aircraft</div>
        <div class="ui-results frost" role="listbox"></div>
      </div>
      <section class="ui-card frost" aria-live="polite"></section>
      <div class="ui-location"><div class="cap"><b></b><span></span></div></div>
      <div class="ui-tools"><button class="frost" data-tool="out" title="Zoom out (−)" aria-label="Zoom out">${svg('minus')}</button><button class="frost" data-tool="in" title="Zoom in (+)" aria-label="Zoom in">${svg('plus')}</button><button class="frost" data-tool="home" title="Back to the whole terminal" aria-label="Back to the whole terminal">${svg('home')}</button><button class="frost" data-tool="help" title="How to move around" aria-label="How to move around">${svg('help')}</button></div>
      <div class="ui-how">${coarse ? 'Drag to look around · Pinch to zoom · Tap an aircraft' : 'Drag to look around · Right-drag to move · Scroll or double-click to zoom'}</div>
      <div class="ui-tag"><div class="pill frost"><span class="dot"></span><b></b><span></span></div><i></i></div>`;
    document.body.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const graphics = ctx.graphics;
    $('.ui-renderer').textContent = graphics.name;
    $('[data-status]').textContent = graphics.name + ' is active.';
    if (ctx.software) {
      $('.ui-renderer').classList.add('software');
      $('[data-status]').textContent = {
        requested: 'This link selects software 3D. Retry WebGL to use browser graphics.',
        unavailable: 'The browser could not start WebGL. Check graphics acceleration in browser settings and relaunch after saving your work.',
        lost: 'The browser lost its WebGL connection. Software 3D is running until you retry.'
      }[graphics.reason];
      if (graphics.creationError) {
        $('details p').textContent = graphics.creationError;
        $('details').hidden = false;
      }
      $('[data-software]').replaceWith('Software 3D active');
    }
    const switchUrl = new URL(location.href);
    if (ctx.software) switchUrl.searchParams.delete('quality');
    else switchUrl.searchParams.set('quality', ctx.lite ? 'full' : 'lite');
    $('[data-graphics]').href = switchUrl.href;
    $('[data-graphics]').textContent = ctx.software ? 'Retry WebGL' : ctx.lite ? 'Use full 3D' : 'Use light 3D';
    $('.ui-motion input').addEventListener('change', (e) => setAmbient(e.target.checked));
    const els = { labels: $('.ui-labels'), search: $('.ui-search'), input: $('.ui-search input'), results: $('.ui-results'), card: $('.ui-card'), capB: $('.ui-location .cap b'), capS: $('.ui-location .cap span'), how: $('.ui-how'), tag: $('.ui-tag'), about: $('.ui-about'), aboutBtn: $('.ui-about-btn') };

    /* ---------- labels in the scene ---------- */
    for (const pl of places) {
      const el = document.createElement('div');
      el.className = 'ui-place';
      el.innerHTML = `<b>${esc(pl.name)}</b><span>${esc(pl.sub)}</span><i></i><u></u>`;
      el.addEventListener('click', () => goPlace(pl));
      els.labels.appendChild(el);
      pl.el = el;
    }
    for (const g of gates) {
      const el = document.createElement('div');
      el.className = 'ui-gate';
      el.textContent = g.ref;
      els.labels.appendChild(el);
      g.el = el;
    }
    const tmp = new THREE.Vector3();
    let W = window.innerWidth, H = window.innerHeight;
    window.addEventListener('resize', () => { W = window.innerWidth; H = window.innerHeight; updateInset(); });
    function screenOf(x, y, z) {
      tmp.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      if (tmp.z > -1) return null;   // behind the camera
      tmp.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(tmp.x) > 1.15 || Math.abs(tmp.y) > 1.15) return null;
      return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H];
    }
    function placeLabel(el, x, y, z, alpha, anchorBottom) {
      const s = alpha > 0.02 ? screenOf(x, y, z) : null;
      if (!s || (anchorBottom && s[1] < 156 && Math.abs(s[0] - W / 2) < 300)) { if (el._shown) { el.style.opacity = '0'; el.style.visibility = 'hidden'; el._shown = false; } return; }
      const edge = Math.min(smooth(20, 110, s[0]), smooth(20, 110, W - s[0]), smooth(10, 70, s[1]));
      el.style.visibility = 'visible'; el._shown = true;
      el.style.opacity = (alpha * edge).toFixed(2);
      el.style.transform = anchorBottom ? `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)` : `translate(${s[0]}px, ${s[1]}px) translate(-50%, -50%)`;
    }

    /* ---------- the selection ring on the ground ---------- */
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff7a45, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    const glowMat = ringMat.clone(); glowMat.opacity = 0.22;
    const ring = new THREE.Group();
    const r1 = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 128), ringMat), r2 = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.97, 128), glowMat);
    for (const m of [r1, r2]) { m.rotation.x = -Math.PI / 2; m.renderOrder = 10; ring.add(m); }
    ring.position.y = 0.15; ring.visible = false;
    scene.add(ring);

    /* ---------- where you are looking ---------- */
    let capAt = 0;
    function caption() {
      const t = controls.target, away = camera.position.distanceTo(t);
      let name = 'Austin-Bergstrom', sub = 'International Airport';
      if (selected) { const i = selected.whereLong.indexOf(', '), j = selected.whereLong.indexOf(' · '), k = j > 0 ? j : i; name = k > 0 ? selected.whereLong.slice(0, k) : selected.where; sub = k > 0 ? selected.whereLong.slice(k + (j > 0 ? 3 : 2)).replace(/^./, (ch) => ch.toUpperCase()) : selected.airline.name; }
      else if (away < 520) {
        let best = null, bd = 75;
        for (const g of gates) { const d = Math.hypot(g.x - t.x, g.z - t.z); if (d < bd) { bd = d; best = g.ref; } }
        for (const it of items) if (it.gate) { const d = Math.hypot(it.center.x - t.x, it.center.z - t.z); if (d < bd) { bd = d; best = it.gate; } }
        if (best) { name = 'Gate ' + best; sub = 'Barbara Jordan Terminal'; }
      }
      if (name === 'Austin-Bergstrom') {
        let best = null, bd = Infinity;
        for (const pl of places) { const d = Math.hypot(pl.x - t.x, pl.z - t.z) / pl.r; if (d < 1 && d < bd) { bd = d; best = pl; } }
        if (best) { name = best.name; sub = best.sub; }
      }
      if (els.capB.textContent !== name) { els.capB.textContent = name; els.capS.textContent = sub; }
    }

    /* ---------- search ---------- */
    let active = -1, rows = [];
    const FLIGHT_NO = /^([a-z]{2}|[a-z]\d|\d[a-z])\s?\d{1,4}[a-z]?$/i;
    function matches(q) {
      const words = q.toLowerCase().replace(/\bgate\b/g, ' ').split(/\s+/).filter(Boolean);
      const num = words.find((w) => /^\d+$/.test(w));
      const text = words.filter((w) => !/^\d+$/.test(w));
      const ok = (hay) => text.every((w) => hay.includes(w));
      const planes = items.filter((it) => ok(it.hay) && (!num || it.gate === num || it.hay.split(/\s+/).some((h) => h.startsWith(num))));
      planes.sort((a, b) => (b.gate === num) - (a.gate === num) || (a.kind === 'gate' ? Number(a.gate) : 99) - (b.kind === 'gate' ? Number(b.gate) : 99));
      const spots = places.filter((pl) => !num && text.length && ok(`${pl.name} ${pl.sub} ${pl.also}`.toLowerCase()));
      const openGates = num && !text.length ? gates.filter((g) => g.ref === num && !items.some((it) => it.gate === g.ref)) : [];
      return { planes, spots, openGates };
    }
    const planeRow = (it) => ({ html: `<span class="dot" style="background:${it.airline.color}"></span><span class="txt"><b>${esc(it.spec.name)}</b><span>${esc(it.airline.name)}</span></span><span class="meta">${esc(it.where)}</span>`, go: () => select(it) });
    const placeRow = (pl) => ({ html: `<span class="ic">${svg('pin')}</span><span class="txt"><b>${esc(pl.name)}</b><span>${esc(pl.sub)}</span></span>`, go: () => goPlace(pl) });
    const gateRow = (g) => ({ html: `<span class="ic">${svg('pin')}</span><span class="txt"><b>Gate ${esc(g.ref)}</b><span>No aircraft at this gate</span></span>`, go: () => goGate(g) });
    function renderResults() {
      const q = els.input.value.trim();
      els.search.classList.toggle('has-text', !!q);
      const groups = [];
      let note = '<div class="ui-note">' + svg('info') + '<span>Flight numbers become searchable once live flight data is connected.</span></div>';
      if (!q) {
        const seen = {};
        for (const it of items) if (it.livery !== 'house' && it.livery !== 'white') seen[it.livery] = (seen[it.livery] || 0) + 1;
        groups.push(['Airlines in the model', Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => ({ html: `<span class="dot" style="background:${AIRLINES[k].color}"></span><span class="txt"><b>${esc(AIRLINES[k].name)}</b></span><span class="meta">${n} aircraft</span>`, go: () => { els.input.value = AIRLINES[k].name.split(' ')[0]; renderResults(); } }))]);
        groups.push(['Places', places.slice(0, 6).map(placeRow)]);
      } else {
        const m = matches(q);
        if (m.planes.length) groups.push(['Aircraft', m.planes.slice(0, 12).map(planeRow)]);
        if (m.openGates.length) groups.push(['Gates', m.openGates.map(gateRow)]);
        if (m.spots.length) groups.push(['Places', m.spots.slice(0, 5).map(placeRow)]);
        if (!groups.length) {
          const absent = ABSENT.find((a) => a.toLowerCase().startsWith(q.toLowerCase()) && q.length >= 3);
          const msg = FLIGHT_NO.test(q) ? `Searching by flight number arrives with live flight data. For now, try the airline, an aircraft type like 737, or a gate number.`
            : absent ? `There is no ${esc(absent)} aircraft in the model yet. Every airline's flights will show once live flight data is connected.`
            : `Nothing matches “${esc(q)}”. Try an airline, an aircraft type like 737, or a gate number.`;
          note = `<div class="ui-note alert">${svg('info')}<span>${msg}</span></div>`;
        }
      }
      rows = [];
      els.results.innerHTML = groups.map(([title, list]) => `<div class="ui-group">${title}</div>` + list.map((r) => { rows.push(r); return `<button class="ui-row" role="option" data-i="${rows.length - 1}">${r.html}</button>`; }).join('')).join('') + note;
      active = q && rows.length ? 0 : -1;
      markActive();
    }
    function markActive() { els.results.querySelectorAll('.ui-row').forEach((b, i) => b.classList.toggle('active', i === active)); }
    function openSearch(on) { els.search.classList.toggle('open', on); if (on) renderResults(); }
    els.input.addEventListener('focus', () => openSearch(true));
    els.input.addEventListener('input', renderResults);
    els.input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== els.input) openSearch(false); }, 120));
    els.input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) { active = (active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; markActive(); } }
      else if (e.key === 'Enter') { if (rows[active]) { rows[active].go(); } }
      else if (e.key === 'Escape') { if (els.input.value) { els.input.value = ''; renderResults(); } else els.input.blur(); }
    });
    els.results.addEventListener('mousedown', (e) => e.preventDefault());   // keep the field focused while a row is clicked
    els.results.addEventListener('click', (e) => { const b = e.target.closest('.ui-row'); if (b) rows[Number(b.dataset.i)].go(); });
    $('.ui-clear').addEventListener('click', (e) => { e.preventDefault(); els.input.value = ''; els.input.focus(); renderResults(); });
    function leaveSearch() { els.input.blur(); openSearch(false); }

    /* ---------- going places ---------- */
    function goPlace(pl) { leaveSearch(); deselect(); noteMoved(); fly(pl.view); }
    function goGate(g) {   // the apron is south of the terminal, so look north at the gate from out on it
      leaveSearch(); deselect(); noteMoved();
      fly({ pos: [g.x + 55, 42, g.z + 120], at: [g.x, 4, g.z + 25] });
    }

    /* ---------- the card ---------- */
    let selected = null, circling = false, before = null;   // before: the view to go back to when the card closes
    function framing(it, how) {
      // further back when the free part of the screen is narrow or short: a phone, or a small window
      const phone = W <= 640, cr = els.card.getBoundingClientRect();
      const freeW = phone ? W : W - cr.width - 24, freeH = phone ? H - cr.height : H;
      const k = Math.min(3, Math.max(1, 1.15 * H / freeW, 0.9 * H / Math.max(1, freeH)));
      const L = k * Math.max(it.dims.length, it.dims.span), c = it.center, d = it.dir, r = [-d[1], d[0]];
      if (how === 'ramp') return { pos: [c.x + (r[0] * 0.6 + d[0] * 0.55) * L, 1.7, c.z + (r[1] * 0.6 + d[1] * 0.55) * L], at: [c.x - d[0] * 0.08 * L, it.height * 0.42, c.z - d[1] * 0.08 * L] };
      return { pos: [c.x + (r[0] * 1.75 + d[0] * 0.7) * L, 0.6 * L + 8, c.z + (r[1] * 1.75 + d[1] * 0.7) * L], at: [c.x, it.height * 0.3, c.z] };
    }
    function atAustin(it) {
      const v = (window.FLEET_AT_AUS || {})[it.type];
      if (!v) return null;
      if (v.includes('%')) return v;
      if (v === 'Private flying') return 'Private and charter flying';
      return 'Flies Austin to ' + v;
    }
    function renderCard(it) {
      const len = it.spec.length, span = it.dims.span, at = atAustin(it);
      els.card.innerHTML = `
        <div class="band" style="background:${it.airline.color}"></div><div class="grab"></div>
        <div class="body">
          <div class="top"><span class="dot" style="background:${it.airline.color}"></span><em>${esc(it.airline.name)}</em><button class="x" aria-label="Close">${svg('close')}</button></div>
          <h2>${esc(it.spec.name)}</h2>
          <div class="where">${svg('pin')}<span>${esc(it.whereLong)}</span></div>
          <div class="status"><b><i></i>Flight status not connected yet</b><p>The flight number, times and any delay will show here once live flight data is connected.</p></div>
          <dl>
            <div><dt>Length</dt><dd>${len.toFixed(1)} m · ${feet(len)} ft</dd></div>
            <div><dt>Wingspan</dt><dd>${span.toFixed(1)} m · ${feet(span)} ft</dd></div>
            ${at ? `<div class="wide"><dt>At Austin</dt><dd>${esc(at)}</dd></div>` : ''}
            ${it.livery === 'house' ? '<div class="wide"><dt>Livery</dt><dd>Invented, not a real airline</dd></div>' : ''}
          </dl>
          <div class="acts"><button class="primary" data-act="circle">${svg('orbit')}<span>Circle it</span></button><button data-act="ramp">${svg('eye')}<span>Stand beside it</span></button></div>
        </div>`;
      els.card.querySelector('.x').addEventListener('click', () => deselect(true));
      els.card.querySelector('[data-act="circle"]').addEventListener('click', () => setCircling(!circling));
      els.card.querySelector('[data-act="ramp"]').addEventListener('click', () => { setCircling(false); fly(framing(it, 'ramp')); });
    }
    function setCircling(on) {
      circling = on;
      controls.autoRotate = on; controls.autoRotateSpeed = on ? 0.9 : controls.autoRotateSpeed;
      requestDraw();
      const b = els.card.querySelector('[data-act="circle"] span');
      if (b) b.textContent = on ? 'Stop circling' : 'Circle it';
    }
    function updateInset(snap) {
      if (!selected) { setInset({ right: 0, bottom: 0 }, snap); return; }
      const phone = W <= 640, r = els.card.getBoundingClientRect();
      setInset(phone ? { right: 0, bottom: r.height } : { right: r.width + 24, bottom: 0 }, snap);
    }
    function select(it, opts = {}) {
      leaveSearch(); noteMoved(); setCircling(false);
      if (!selected && !opts.snap) before = { pos: camera.position.toArray(), at: controls.target.toArray(), fov: camera.fov };
      selected = it;
      renderCard(it);
      document.body.classList.add('has-card');
      const R = Math.max(it.dims.length, it.dims.span) / 2 + 3;
      ring.scale.set(R, R, R); ring.position.set(it.center.x, 0.15, it.center.z); ring.visible = true;
      updateInset(opts.snap);
      fly(framing(it), opts);
    }
    function deselect(back) {
      if (!selected) return;
      // closing the card goes back to the wider view, unless the visitor has already moved well away
      if (back && before && camera.position.distanceTo(selected.center) < 0.7 * new THREE.Vector3(...before.pos).distanceTo(selected.center)) fly(before);
      before = null;
      selected = null; ring.visible = false; setCircling(false);
      document.body.classList.remove('has-card');
      updateInset();
    }

    /* ---------- pointing at aircraft ---------- */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let pointer = null, hovered = null, down = null;
    function pickAt(x, y) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      camera.updateMatrixWorld();
      ray.setFromCamera(ndc, camera);
      let best = null, bd = Infinity;
      for (const it of items) {
        if (!ray.ray.intersectsBox(it.box)) continue;
        const hit = ray.intersectObject(it.group, true)[0];
        if (hit && hit.distance < bd) { bd = hit.distance; best = it; }
      }
      if (best) return best;
      // At airport scale a fuselage can be only a few pixels wide.
      // Give the nearest center a small target when the ray missed all meshes.
      let radius = 6;
      for (const it of items) {
        const c = it.center, pt = screenOf(c.x, c.y, c.z);
        if (!pt) continue;
        const distance = Math.hypot(pt[0] - x, pt[1] - y);
        if (distance < radius) { radius = distance; best = it; }
      }
      return best;
    }
    // A hover only changes the HTML tag. Don't redraw millions of triangles.
    let hoverFrame = 0;
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons || forcedHover) return;
      pointer = [e.clientX, e.clientY];
      if (!hoverFrame) hoverFrame = requestAnimationFrame(() => {
        hoverFrame = 0;
        if (pointer) setHover(pickAt(...pointer));
        pointer = null;
        positionTag();
      });
    });
    canvas.addEventListener('pointerleave', () => { pointer = null; setHover(null); positionTag(); });
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 500) return;
      const it = pickAt(e.clientX, e.clientY);
      if (it) select(it);
      else if (selected && e.button === 0) deselect(false);   // a click on open ground closes the card where you are
    });
    canvas.addEventListener('dblclick', (e) => { if (!pickAt(e.clientX, e.clientY)) zoomBy(-0.9, groundPoint(e.clientX, e.clientY)); });
    function setHover(it) {
      if (hovered === it) return;
      hovered = it;
      document.body.classList.toggle('picking', !!it);
      if (it) {
        els.tag.querySelector('.dot').style.background = it.airline.color;
        els.tag.querySelector('b').textContent = `${it.airline.name} · ${it.short}`;
        els.tag.querySelector('.pill > span:last-child').textContent = it.where;
      }
    }

    /* ---------- tools, help, about, keys ---------- */
    let moved = false;
    function noteMoved() { if (!moved) { moved = true; els.how.classList.add('gone'); } }
    controls.addEventListener('start', () => { noteMoved(); if (circling) setCircling(false); });
    root.querySelector('[data-tool="home"]').addEventListener('click', () => { deselect(); home(); });
    root.querySelector('[data-tool="in"]').addEventListener('click', () => zoomBy(-0.75));
    root.querySelector('[data-tool="out"]').addEventListener('click', () => zoomBy(0.75));
    root.querySelector('[data-tool="help"]').addEventListener('click', () => { els.how.classList.remove('gone'); clearTimeout(els.how._t); els.how._t = setTimeout(() => els.how.classList.add('gone'), 5000); });
    els.aboutBtn.addEventListener('click', () => { const on = !els.about.classList.contains('open'); els.about.classList.toggle('open', on); els.aboutBtn.setAttribute('aria-expanded', String(on)); });
    window.addEventListener('keydown', (e) => {
      if (e.target === els.input) return;
      if (e.key === '/') { e.preventDefault(); els.input.focus(); }
      else if (e.key === 'Escape') { if (els.about.classList.contains('open')) els.aboutBtn.click(); else deselect(true); }
      else if (e.key === '+' || e.key === '=') zoomBy(-0.6);
      else if (e.key === '-' || e.key === '_') zoomBy(0.6);
    });

    /* ---------- states from the address, for checking ---------- */
    if (Q.get('pick') && byId[Q.get('pick')]) select(byId[Q.get('pick')], { snap: true });
    if (Q.has('q')) { els.input.value = Q.get('q'); els.input.focus(); openSearch(true); }
    const forcedHover = Q.get('hover') && byId[Q.get('hover')];

    /* ---------- every frame ---------- */
    let time = 0;
    function frame(dt, settled) {
      time += dt;
      camera.updateMatrixWorld();
      if (forcedHover) setHover(forcedHover);
      for (const pl of places) {
        const d = camera.position.distanceTo(tmp.set(pl.x, pl.y, pl.z));
        placeLabel(pl.el, pl.x, pl.y, pl.z, smooth(pl.near * 0.6, pl.near, d) * (1 - smooth(pl.far * 0.7, pl.far, d)), true);
      }
      for (const g of gates) {
        const d = camera.position.distanceTo(tmp.set(g.x, 14, g.z));
        placeLabel(g.el, g.x, 14, g.z, (1 - smooth(380, 560, d)) * smooth(15, 30, d) * (selected && selected.gate === g.ref ? 0 : 1), false);
      }
      positionTag();
      if (ring.visible) ringMat.opacity = settled ? 0.85 : 0.75 + 0.2 * Math.sin(time * 2.4);
      if (settled || (capAt -= dt) <= 0) { capAt = 0.25; caption(); }
    }
    function positionTag() {
      const tagFor = hovered && hovered !== selected ? hovered : null;
      if (tagFor) {
        const s = screenOf(tagFor.center.x, tagFor.height + 1.5, tagFor.center.z);
        els.tag.style.display = s ? 'flex' : 'none';
        if (s) els.tag.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`;
      } else els.tag.style.display = 'none';
    }
    caption();
    return { frame, select: (id) => byId[id] && select(byId[id]), items, places };
  }

  AUS.ui = { mount };
})();
