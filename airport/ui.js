/* The visitor's interface over the airport: search, the aircraft card, labels on places and gates, and
   a tag on the aircraft under the pointer. index.html builds the scene, then calls

     const ui = AUS.ui.mount({ THREE, scene, camera, controls, canvas, field, kit, aircraft, fly, setInset, home,
       zoomBy, groundPoint, requestDraw, setRotateHome });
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

   Simulated traffic and recorded FlightAware gates are separate views. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const AIRLINES = {
    ...window.AUS_PASSENGER_AIRLINES,
    skywest:{name:'SkyWest Airlines',color:'#173867',also:'SkyWest OO SKW'},
    primeair: { name: 'Prime Air', color: '#f29a1f', also: 'amazon cargo' },
    fedex: { name: 'FedEx Feeder', color: '#4d148c', also: 'fx cargo' },
    house: { name: 'Unbranded', color: '#8a8186', also: 'plain invented' },
    white: { name: 'Private', color: '#b9aea9', also: 'business jet' },
  };
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  /* The words of a search that carry meaning, and which way the flight is going when it says "from" or "to". */
  const FILLER = new Set('a an the to from in into at on of for my is are and near by with going coming flying arriving departing leaving flight flights plane planes jet jets where find show me'.split(' '));
  AUS.searchWords = query => {
    const all = query.replace(/[.,!?'"’]/g,'').split(/\s+/).filter(Boolean), words = all.filter(w=>!FILLER.has(w));
    const way = all.find((w,i)=>(w==='from' || w==='to') && i<all.length-1);
    // "Rental cars" should find "rental car". A search for just "flights" has no words left, and lists them all.
    return {way:words.length ? way : undefined, words:words.map(w=>w.length>3 && /[^s]s$/.test(w) ? w.slice(0,-1) : w)};
  };
  const localTime = iso => new Date(iso).toLocaleString('en-US', {
    timeZone:'America/Chicago', month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });

  const ICON = {
    seat: '<path d="M7 4.500v8.500h8.500a2 2 0 012 2V20"/><path d="M7 13v7"/><path d="M10.500 9.500H16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    home: '<path d="M4 11.5L12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 014.8.9c0 1.7-2.4 2.1-2.4 3.7"/><path d="M12 17v.01"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    orbit: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3"/><path d="M19.5 4.5v3.8h-3.8"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    takeoff: '<path d="M3.5 19.5h17"/><path d="M5 15l11-8.5M11.5 6h5v5"/>',
    touchdown: '<path d="M3.5 19.5h17"/><path d="M5 6l11 8.5M11.5 15h5v-5"/>',
    push: '<path d="M19 12H6M11 7l-5 5 5 5"/>',
    taxi: '<path d="M5 12h13M13 7l5 5-5 5"/>',
    approach: '<path d="M4 5l8 6.5M7.5 12h4.800V7.2"/><path d="M15 17.5h5.5"/>',
    gate: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><path d="M9.5 10l1.8 1.800L15 8.2"/>',
    feed: '<path d="M4 6.5h16M4 12h16M4 17.5h10"/>',
    minus: '<path d="M5.5 12h13"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const feet = (m) => Math.round(m * 3.28084).toLocaleString('en-US');

  // a camera looking at (x, z) from the southeast, d meters away: the sun is behind the camera's left shoulder
  const viewOf = (x, z, d, y = 0) => ({ pos: [x + 0.45 * d, y + 0.5 * d, z + 0.74 * d], at: [x, y, z] });

  /* The security checkpoints, from the airport's own page (read December 2026). Each leads to every gate. There is no
     free live source for the waits: the airport's page doesn't list them, and TSA has closed its public feed. */
  const SECURITY = 'https://www.flyaustin.com/travel-security-austin-bergstrom-international-airport';
  const CHECKPOINTS = [
    [1, -298, 'PreCheck, CLEAR, priority', 'TSA PreCheck, PreCheck Touchless ID, CLEAR with PreCheck, priority and premium, accessible lanes, crew and military with PreCheck'],
    [2, -393, 'PreCheck only', 'TSA PreCheck'],
    [3, -462, 'General, CLEAR, priority', 'General screening, CLEAR, priority and premium, accessible lanes and military'],
    [4, -561, 'General', 'General screening'],
  ].map(([n, x, sub, lanes]) => ({ id: 'checkpoint-' + n, name: 'Security checkpoint ' + n, sub, lanes, x, z: -52, y: 13, r: 42, near: 40, far: 330,
    view: { pos: [x - 34, 21, -128], at: [x, 8, -56], fov: 42 }, also: 'security tsa check point checkpoints wait time times line lines screening pre-check ' + lanes.replace(/[,]/g, '') }));
  function makePlaces(field, kit, showCity) {
    const runway = (ref, k) => {
      const r = (field.runways || []).find((w) => w.ref === ref);
      if (!r) return null;
      const north = r.p[0][1] < r.p[r.p.length - 1][1] ? r.p : r.p.slice().reverse();
      return kit.at(north, kit.length(north) * k).p;
    };
    const e = runway('18L/36R', 0.22), w = runway('18R/36L', 0.3);
    const list = [
      { id: 'terminal', name: 'Barbara Jordan Terminal', sub: 'The main terminal', x: -373, z: 15, y: 30, r: 520, near: 260, far: 9000, view: { pos: [-205, 62, 205], at: [-385, 6, 0], fov: 40 }, also: 'gates concourse' },
      { id: 'departures', name: 'Departures', sub: 'Upper level airline drop-off', x: -451, z: -69, y: 9, r: 75, near: 68, far: 730, view: { pos: [-468, 8.5, -79], at: [-444, 9, -65], fov: 45 }, also: 'ticketing check-in upper level dropoff drop off curb' },
      { id: 'arrivals', name: 'Arrivals', sub: 'Lower level passenger pickup', x: -445, z: -71, y: 3, r: 75, near: 68, far: 730, view: { pos: [-494, 2.72, -78.9], at: [-453, 2, -69], fov: 47 }, also: 'baggage claim lower level pickup curb' },
      showCity && AUS.downtown && { id: 'downtown', name: 'Downtown Austin', sub: 'Lady Bird Lake · Skyline', x: -7810, z: -7275, y: 220, r: 1500, near: 3700, far: 9200, view: AUS.downtown.view, also: 'city congress avenue bridge texas capitol waterline frost bank tower independent' },
      showCity && AUS.cityRoads && { id: 'highway', name: 'I-35 · SH 71', sub: 'Ben White Boulevard · Airport route', x: -8550, z: -1600, y: 27, r: 590, near: 850, far: 4400, view: AUS.cityRoads.view, also: 'highway freeway downtown roads interchange i35 sh71 tx71 interstate 35 state highway 71' },
      showCity && AUS.campus && { id: 'stadium', name: 'UT Austin · DKR Stadium', sub: 'Darrell K Royal–Texas Memorial Stadium', x: -6741, z: -9054, y: 65, r: 580, near: 900, far: 4700, view: AUS.campus.view, also: 'university of texas football campus longhorns field ut austin dkr' },
      e && { id: 'runway-east', name: 'Runway 18L / 36R', sub: '9,000 ft', x: e[0], z: e[1], y: 4, r: 300, near: 160, far: 9000, view: viewOf(e[0], e[1] + 300, 1500), also: 'runway east 18l 36r' },
      w && { id: 'runway-west', name: 'Runway 18R / 36L', sub: '12,250 ft', x: w[0], z: w[1], y: 4, r: 300, near: 160, far: 9000, view: viewOf(w[0], w[1] + 300, 1600), also: 'runway west 18r 36l' },
      { id: 'tower', name: 'Control tower', sub: 'Air traffic control', x: -318, z: 642, y: 76, r: 180, near: 90, far: 7000, view: { pos: [-170, 55, 830], at: [-318, 40, 642] }, also: 'atc faa' },
      showCity && AUS.campus && { id: 'utathletics', name: 'UT Athletics', sub: 'Myers Stadium · Moody Center', x: -6522, z: -8890, y: 55, r: 240, near: 1300, far: 3200, view: AUS.campus.athletics, also: 'ut austin soccer athletics track field arena campus' },
      showCity && AUS.campus && { id: 'uttower', name: 'UT Tower', sub: 'University of Texas · South Mall', x: -7399, z: -9334, y: 108, r: 400, near: 800, far: 3900, view: AUS.campus.tower, also: 'university of texas main building campus austin' },
      { id: 'fire', name: 'Fire rescue station', sub: 'Aircraft rescue and firefighting', x: -97, z: 604, y: 16, r: 110, near: 60, far: 2200, view: viewOf(-97, 604, 240), also: 'arff fire' },
      { id: 'cargo', name: 'Cargo', sub: 'Freighters and feeders', x: -790, z: -1610, y: 26, r: 450, near: 200, far: 8000, view: { pos: [-480, 150, -1230], at: [-840, 0, -1600] }, also: 'freight amazon fedex' },
      { id: 'private', name: 'Private aviation', sub: 'Signature, Atlantic and Million Air', x: 40, z: 1950, y: 22, r: 500, near: 200, far: 8000, view: { pos: [430, 95, 2260], at: [60, 0, 1950] }, also: 'fbo business jets general aviation' },
      { id: 'walkway', name: 'Departures walkway', sub: 'Red Garage · Level 3', x: -482, z: -99, y: 8, r: 40, near: 60, far: 390, view: { pos: [-481.75, 8.3, -127], at: [-481.7, 7.65, -62], fov: 48 }, also: 'pedestrian bridge crosswalk garage to terminal' },
      { id: 'red-garage', name: 'Red Garage', sub: 'Terminal parking', x: -430, z: -169, y: 14, r: 145, near: 120, far: 810, view: { pos: [-117, 31, -220], at: [-229, 1.8, -173], fov: 37 }, also: 'red parking ramp' },
      { id: 'blue-garage', name: 'Blue Garage', sub: 'Parking entrance and exit', x: -578, z: -301, y: 25, r: 140, near: 110, far: 810, view: { pos: [-764, 20, -397], at: [-597, 2, -366], fov: 38 }, also: 'blue parking ramp' },
      { id: 'garages', name: 'Parking garages', sub: 'Red, Blue and Yellow', x: -560, z: -300, y: 46, r: 260, near: 120, far: 6000, view: { pos: [-260, 150, 360], at: [-480, 0, -280] }, also: 'parking car garage' },
      { id: 'rental', name: 'Rental cars', sub: 'Pickup and return garage', x: -290, z: -318, y: 24, r: 140, near: 110, far: 1500, view: { pos: [-95, 62, -170], at: [-285, 6, -318], fov: 38 }, also: 'rental car garage rent hertz avis enterprise budget national alamo sixt' },
      ...CHECKPOINTS,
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
      const flight = p?.flight || a.flight;
      const id = flight?.uid || (kind === 'gate' ? 'gate-' + p.gate : kind + '-' + count[kind]);
      const box = new THREE.Box3().setFromObject(a.group);
      const center = box.getCenter(new THREE.Vector3());
      const r = a.group.rotation.y, dir = [Math.cos(r), -Math.sin(r)];   // the way the nose points, in x and z
      const airline = (flight?.operatorName && {name:flight.operatorName,color:AIRLINES[a.livery]?.color||'#173867',also:AIRLINES[a.livery]?.name||''}) || (a.operator && {name:a.operator,color:'#3b6686',also:''}) || AIRLINES[a.carrier || a.livery] || { name: (a.spec.liveries[a.livery] || {}).label || a.livery, color: '#8a8186', also: '' };
      const short = a.spec.name.replace(/^(Boeing|Airbus|Embraer|Bombardier|Cessna|Gulfstream) /, '');
      return {
        id, kind, where, whereLong, gate: p && p.gate ? String(p.gate) : null, type: a.type, spec: a.spec, livery: a.livery, airline, short,
        group: a.group, box, center, dir, height: box.max.y - box.min.y, dims: a.dims,
        motion: p ? null : a, previousTime: a.pose?.t, flight,
        hay: normalize(`${airline.name} ${airline.also} ${a.spec.name} ${short} ${a.spec.family || ''} ${p ? where : flight?.live ? 'ads-b '+flight.row.type : 'simulated traffic'} ${kind} ${flight?.ident || ''} ${flight?.registration || ''} ${flight?.city || ''} ${flight?.from || ''} ${flight?.to || ''} ${flight?.next?.ident || ''} ${flight?.next?.to || ''}`),
      };
    });
  }

  function mount(ctx) {
    const { THREE, scene, camera, controls, canvas, field, kit, fly, setInset, home, zoomBy, groundPoint, requestDraw, setRotateHome, traffic, follow } = ctx;
    const Q = new URLSearchParams(location.search);
    const {snapshot,live,fallback} = ctx;
    const schedule = snapshot?.replay;
    const operations=snapshot?.operations;
    const replayTime=operations && new Intl.DateTimeFormat('en-US',{
      timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',second:'2-digit'
    });
    const departureURL = new URL(location.href);
    departureURL.search = '?flights=departures';
    const baNumber = it => !live && !snapshot && it.livery==='ba' ? (it.type==='b772' ? 'BA186' : 'BA190') : '';
    const snapshotTime = snapshot?.fetched ? localTime(snapshot.fetched) : '';
    const modeURL = new URL(location.href);
    for (const key of ['scene','q','pick','hover','flights']) modeURL.searchParams.delete(key);
    modeURL.searchParams.set('flights',snapshot?'explore':'snapshot');
    const items = makeItems(THREE, ctx.aircraft);
    const snapshotSummary=()=>{
      const recorded=items.filter(i=>i.flight?.actualIn).length;
      const estimated=items.filter(i=>i.flight?.inferred).length;
      const taxi=items.filter(i=>i.flight?.taxi).length;
      return [recorded+' gate arrivals',estimated && estimated+' estimated at gate',taxi && taxi+' simulated routes'].filter(Boolean).join(' · ');
    };
    const byId = Object.fromEntries(items.map((it) => [it.id, it]));
    for (const it of items) if (it.gate) byId['gate-'+it.gate]=it;
    // A shared gate may change its aircraft only through an explicit action.
    const alternatives = [];
    if (!live && !snapshot) for (const row of AUS.gateOptions) {
      if (!AUS.gateOptions.some(other => other.gate === row.gate && other.livery !== row.livery)) continue;
      const airline = AIRLINES[row.livery], spec = window.FLEET[row.type];
      alternatives.push({ ...row, option:row, kind:'gate', airline, spec, where:'Change at Gate ' + row.gate,
        hay:normalize(`${airline.name} ${airline.also} ${spec.name} ${spec.family || ''}`) });
    }
    const searchable = () => items.concat(alternatives.filter(it => byId['gate-' + it.gate] && byId['gate-' + it.gate].livery !== it.livery));
    const routeText = f => f ? (f.from ? 'from ' : 'to ') + (f.city || f.from || f.to || 'unknown') : '';
    const flightLabel = it => it.flight?.live ? it.flight.ident+' · '+it.airline.name : it.flight ? [it.flight.ident,routeText(it.flight)].join(' ') : it.short;
    const places = makePlaces(field, kit, !ctx.lite && !ctx.software);
    const gates = (field.gates || []).map((g) => ({ ref: String(g.ref), x: g.p[0], z: g.p[1] })).sort((a, b) => Number(a.ref) - Number(b.ref));
    const coarse = window.matchMedia('(pointer: coarse)').matches;

    /* ---------- the page furniture ---------- */
    const root = document.createElement('div');
    root.id = 'ui';
    const gateHint = () => items.filter(it=>it.gate || (it.motion?.departure && it.motion.departure.t < it.motion.departure.path.events.clear)).length + ' of ' + gates.length + ' gates occupied · Select a plane';
    root.innerHTML = `
      <div class="ui-labels"></div>
      <dialog class="ui-dialog frost" aria-labelledby="dialogTitle">
        <button class="ui-x" aria-label="Close">${svg('close')}</button>
        <small></small><h2 id="dialogTitle"></h2><p></p>
        <div><button data-prev>Back</button><button data-next></button></div>
      </dialog>
      <div class="ui-brand"><small>AUS Live <span class="ui-renderer"></span></small><h1>Austin-Bergstrom</h1></div>
      <button class="ui-about-btn frost" aria-expanded="false">About</button>
      <div class="ui-about frost" role="dialog" aria-label="About AUS Live">
        <h2>About AUS Live</h2>${AUS.filmCard()}<button class="ui-start-tour">Take the tour</button>
        ${schedule ? `<p>Schedule replay · ${esc(snapshotTime)} · ${items.filter(i=>i.flight).length} departures</p>` : ''}
        <p><strong>KAUS weather</strong> · <a data-weather-source href="https://aviationweather.gov/data/metar/?id=KAUS" target="_blank" rel="noopener">Aviation Weather Center</a><br><span data-metar>Checking conditions…</span></p>
        <p><strong>Airport status</strong> · <a href="https://nasstatus.faa.gov/" target="_blank" rel="noopener">FAA</a><br><span data-faa>Checking advisories…</span></p>
        <div data-source-list></div>
        <p>Auto checks for live aircraft first. If the feed is unavailable, it runs the simulation and checks again when allowed. Choose <a href="?flights=reports">ADS-B only</a> to see feed status or a recorded sample during an outage.</p>
        <p data-status></p>
        <details hidden><summary>Browser message</summary><p></p></details>
        <p><a data-graphics></a> · <a data-software href="?quality=cpu">Software 3D</a></p>
        <label class="ui-motion"><input type="checkbox" data-rotate autocomplete="off"> Rotate the home view</label>
        ${traffic && !ctx.software ? `<label class="ui-motion"><input type="checkbox" data-vehicles autocomplete="off" ${traffic.vehicles ? 'checked' : ''}> Animate road traffic</label>
        <p>Turn off road traffic to save battery while following flights.</p>` : ''}
        <label class="ui-look">Light and color
          <select data-look aria-label="Light and color">
            <option value="d">Coastal sunset</option><option value="a">Golden hour</option>
            <option value="b">Blue sky</option><option value="c">Sunset</option><option value="now">Original</option>
          </select>
        </label>
        <p>Changing the light reloads the airport.</p>
        <p>A model of Austin-Bergstrom International Airport, built entirely in code and measured from aerial photographs and map data. Road data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p>
        ${traffic && !live && !snapshot ? '<label class="ui-motion"><input type="checkbox" data-auto checked> Automatic gate departures</label>' : ''}
        <p>${live ? 'Select an aircraft in Activity or search for a callsign. Explore offers simulated flights and gate departures.' : operations ? 'This private replay uses the saved commercial board. Landing and takeoff directions follow the reported runway pair. Taxi paths, pushbacks and timing are estimated. Select a flight to see its gate and filed procedure. No live requests are made.' : schedule ? 'The saved FlightAware board sets the replay times. Simulated flights wait at their gate if another flight needs the same taxiway or runway.' : snapshot ? 'Only passenger airlines are shown. Recorded arrivals use gate-in events. Estimated gate positions use an assigned aircraft and gate with departure expected within 15 minutes. Taxi routes, takeoffs and docking are simulated from the saved flight statuses.' : 'Search 19 airlines, including seasonal service. Simulated gates reflect typical use where known. The shared gate menu lets you change the parked aircraft. Flight numbers and routes in Explore are illustrative.'}</p>
        ${snapshotTime && !schedule && !operations ? `<p><a href="${esc(departureURL.href)}">Replay saved FlightAware departures</a></p>` : ''}
        ${!live && !snapshot ? '<p><a href="?season=summer&pick=gate-2">Summer preview · British Airways 777</a> · <a href="?flights=explore">Reset gates</a></p>' : ''}
        ${snapshotTime ? `<p>Private board · Contains AeroAPI data © FlightAware LLC ${new Date(snapshot.fetched).getUTCFullYear()}.</p>` : ''}
        <p>Airlines are ranked by <a href="https://austin.widen.net/view/pdf/y8hoqnhepd" target="_blank" rel="noopener">AUS passenger totals, Jan–Oct 2026</a>.</p>
        <p>A personal, open-source project, not connected to the airport or any airline. <a href="https://github.com/Deans-Git-Hub/aus-live" target="_blank" rel="noopener">The code is on GitHub</a>.</p>
      </div>
      <div class="ui-search">
        <div class="ui-field frost">${svg('search')}<input type="search" placeholder="Find a flight, airline or gate" aria-label="Find a flight, airline or gate" autocomplete="off" spellcheck="false"><kbd>/</kbd><button class="ui-clear" aria-label="Clear">${svg('close')}</button>
          <select class="ui-mode" aria-label="Flight data mode">
            <option value="live">${fallback?'Auto · Simulated':live&&Q.get('flights')!=='reports'?'Auto · Live':'Auto'}</option>
            <option value="explore">Explore</option>
            <option value="reports">ADS-B only</option>
            ${snapshot ? '<option value="snapshot">Gate snapshot</option><option value="departures">Schedule replay</option>' : ''}
          </select>
        </div>
        <div class="ui-hint">${live ? 'Loading live positions…' : snapshot && !snapshotTime ? 'Board unavailable' : schedule ? 'Schedule replay · ' + esc(snapshotTime) : snapshot ? 'Search commercial flights and gates' : gateHint()}</div>
        <div class="ui-results frost" role="listbox"></div>
      </div>
      <a class="ui-advisory frost" role="status" hidden href="https://nasstatus.faa.gov/" target="_blank" rel="noopener"></a>
      <div class="ui-notice frost" role="status" hidden><span></span><button class="go"></button><button class="ui-x" aria-label="Dismiss">${svg('close')}</button></div>
      ${operations && snapshotTime ? `<div class="ui-snapshot frost"><div><b>Offline replay · <span data-replay-time></span></b><small>Simulated · ${snapshot.north?'36L arrivals · 36R departures':'18R arrivals · 18L departures'}</small></div><a href="${esc(location.href)}">Restart</a></div>` : snapshot && !(schedule && traffic) ? `<div class="ui-snapshot frost"><div><b>${snapshotTime ? schedule ? 'FlightAware · Schedule replay' : 'FlightAware snapshot' : 'Snapshot unavailable'}</b><small>${snapshotTime ? esc(snapshotTime) + (schedule ? '' : '<br>'+snapshotSummary()) : esc(snapshot.reason||'No saved board was found.')}</small></div><a href="${esc(modeURL.href)}">Simulation</a></div>` : ''}
      ${traffic ? `<div class="ui-feed">
        <button class="ui-feed-btn frost" aria-expanded="false" aria-controls="ui-feed-panel">${svg('feed')}<b>Activity</b><span class="n"></span></button>
        <div class="ui-feed-panel frost" id="ui-feed-panel" role="region" aria-label="Activity at the airport">
          <div class="hd"><div><b>Activity</b><small>${live ? '<span data-reported>Loading positions…</span><span data-feed-credit></span>' : schedule ? 'Schedule replay · Austin time' : operations ? 'Simulated routes · Austin time' : snapshot ? 'Simulated routes · elapsed time' : fallback ? 'Simulation · elapsed time<br><span data-next-live>Live positions unavailable</span>' : 'Simulation · elapsed time'}</small></div><button class="ui-x" aria-label="Close the activity feed">${svg('close')}</button></div>
          ${live ? '<p class="none" data-no-feed hidden>Aircraft reports are temporarily unavailable. <span data-offline-credit></span><button data-sample>View a recorded sample</button> or <a href="?flights=explore">open the simulation</a>.</p>' : ''}
          <div class="sec" data-moving>${live ? 'Reported near AUS' : 'Moving now'}</div><div class="now"></div>
          <div class="sec" ${live?'hidden':''}>Just happened</div><div class="log" ${live?'hidden':''}></div>
        </div>
        <div class="ui-toasts" aria-live="polite"></div>
      </div>` : ''}
      <section class="ui-card frost" aria-live="polite"></section>
      <div class="ui-map"><div class="frame frost" title="Click to go there"><canvas aria-label="Airport overview. Click to move the camera."></canvas><span class="n">N</span></div><div class="cap"><b></b><span></span></div></div>
      <div class="ui-tools"><button class="frost ui-compass" data-tool="turn" title="Drag to turn and tilt the view. Click to face north" aria-label="Turn the view: drag to turn and tilt, click to face north"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="needle"><path d="M12 3.6l3.1 8.400H8.900z" fill="#dc5f35" stroke="none"/><path d="M12 20.400l-3.1-8.400h6.200z" fill="currentColor" opacity="0.3" stroke="none"/></g></svg></button><button class="frost" data-tool="out" title="Zoom out (−)" aria-label="Zoom out">${svg('minus')}</button><button class="frost" data-tool="in" title="Zoom in (+)" aria-label="Zoom in">${svg('plus')}</button><button class="frost" data-tool="home" title="Back to the whole terminal" aria-label="Back to the whole terminal">${svg('home')}</button><button class="frost" data-tool="help" title="How to move around" aria-label="How to move around">${svg('help')}</button></div>
      <div class="ui-how">${coarse ? 'Drag to look around · Pinch to zoom · Tap an aircraft' : 'Drag to look around · Right-drag to move · Scroll or double-click to zoom'}</div>
      <div class="ui-tag"><div class="pill frost"><span class="dot"></span><b></b><span></span></div><i></i></div>
      <div class="ui-seat-tag"></div>`;
    document.body.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const credits=document.getElementById('aircraft-sources');
    if(credits && !operations){
      $('[data-source-list]').replaceWith(credits);
      credits.hidden=false;
      const offline=$('[data-offline-credit]');
      if(offline){
        const link=$('#avio-credit a').cloneNode(true);
        offline.append('Backup feed from ',link,document.createElement('br'));
      }
    }
    const mode=$('.ui-mode');
    if(operations){
      mode.replaceChildren(new Option('Route replay','operations'));
      mode.disabled=true;
      root.classList.add('route-replay');
      $('.ui-hint').textContent='Saved FlightAware board · '+snapshotTime;
      for(const el of root.querySelectorAll('[data-metar],[data-faa]')) el.closest('p').hidden=true;
      for(const el of root.querySelectorAll('.ui-about p')) if(el.textContent.startsWith('Auto checks')) el.hidden=true;
    }
    mode.value=operations?'operations':fallback?'live':live?(Q.get('flights')==='reports'?'reports':'live'):schedule?'departures':snapshot?'snapshot':'explore';
    mode.onchange=()=>{
      const url=new URL(location.href);
      for (const key of ['scene','q','pick','hover','flights','season']) url.searchParams.delete(key);
      if (mode.value) url.searchParams.set('flights',mode.value);
      location.assign(url.href);
    };
    const dialog=$('.ui-dialog');
    function promptStep(caption,heading,text,action,go,prev) {
      dialog.querySelector('small').textContent=caption;
      dialog.querySelector('h2').textContent=heading;
      dialog.querySelector('p').textContent=text;
      const next=dialog.querySelector('[data-next]'), back=dialog.querySelector('[data-prev]');
      next.textContent=action;
      next.onclick=go;
      back.hidden=!prev;
      back.onclick=prev;
      if (!dialog.open) dialog.showModal();
      next.focus({preventScroll:true});
    }
    dialog.querySelector('.ui-x').onclick=()=>dialog.close();
    $('.ui-search input').placeholder = searchPrompt();
    function searchPrompt() { return window.innerWidth<470 ? 'Find a flight' : live ? 'Callsign, airline or aircraft' : 'Flight, city, airline or gate'; }
    if ($('[data-auto]')) {
      $('[data-auto]').checked=traffic.auto;
      $('[data-auto]').onchange = e => { traffic.auto=e.target.checked; requestDraw(); };
    }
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
    $('[data-rotate]').addEventListener('change', (e) => setRotateHome(e.target.checked));
    const vehicleSwitch = $('[data-vehicles]');
    vehicleSwitch?.addEventListener('change', () => {
      traffic.vehicles = vehicleSwitch.checked;
      requestDraw();
    });
    const lookMenu = $('[data-look]');
    lookMenu.value = Object.keys(AUS.LOOKS).find(key => AUS.LOOKS[key] === AUS.LOOK);
    lookMenu.onchange = () => {
      const url = new URL(location.href);
      url.searchParams.set('look', lookMenu.value);
      location.assign(url);
    };
    const els = { compass: $('.ui-compass'), labels: $('.ui-labels'), search: $('.ui-search'), input: $('.ui-search input'), results: $('.ui-results'), card: $('.ui-card'), map: $('.ui-map canvas'), mapFrame: $('.ui-map .frame'), capB: $('.ui-map .cap b'), capS: $('.ui-map .cap span'), how: $('.ui-how'), tag: $('.ui-tag'), seatTag: $('.ui-seat-tag'), about: $('.ui-about'), aboutBtn: $('.ui-about-btn') };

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
    /* Labels keep clear of each other and of the controls: each frame the nearest places claim their space first, and
       one that would sit on another, or under the title, the search box, the map or the buttons, is left out. Their
       sizes are measured once the fonts are in, and again when the window changes. */
    function measure() { for (const pl of places) { pl.w = pl.el.offsetWidth; pl.h = pl.el.offsetHeight; } }
    let zones = [];
    function findZones() {
      zones = ['.ui-brand', '.ui-search', '.ui-about-btn', '.ui-map .frame', '.ui-tools', '.ui-card', '.ui-advisory', '.ui-snapshot', '.ui-about.open', '.ui-feed-btn', '.ui-feed-panel', '.ui-toasts'].map((s) => root.querySelector(s)).filter(Boolean)
        .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0).map((r) => [r.left - 8, r.top - 8, r.right + 8, r.bottom + 8]);
    }
    measure(); findZones();
    document.fonts?.ready.then(() => { measure(); findZones(); requestDraw(); });

    // Re-measure only when a control changes size, including in a paused scene.
    const layout = new ResizeObserver(() => { findZones(); requestDraw(); });
    for (const el of root.querySelectorAll('.ui-card,.ui-feed,.ui-advisory,.ui-about,.ui-map,.ui-search')) layout.observe(el);
    window.addEventListener('resize', () => { W = window.innerWidth; H = window.innerHeight;
      els.input.placeholder=searchPrompt();
      measure(); findZones();
      updateInset(true);
      if (selected?.motion) fly(framing(selected), { snap: true }); });
    function screenOf(x, y, z) {
      tmp.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
      if (tmp.z > -1) return null;   // behind the camera
      tmp.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(tmp.x) > 1.15 || Math.abs(tmp.y) > 1.15) return null;
      return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H];
    }
    function placeLabel(el, x, y, z, alpha, anchorBottom) {
      const s = alpha > 0.02 ? screenOf(x, y, z) : null;
      if (!s) { if (el._shown) { el.style.opacity = '0'; el.style.visibility = 'hidden'; el._shown = false; } return; }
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

    /* ---------- the map ---------- */
    const MAP = { x0: -1900, x1: 800, z0: -2050, z1: 2650, w: 138, h: 236 };
    MAP.s = Math.min(MAP.w / (MAP.x1 - MAP.x0), MAP.h / (MAP.z1 - MAP.z0));
    MAP.ox = (MAP.w - (MAP.x1 - MAP.x0) * MAP.s) / 2; MAP.oz = (MAP.h - (MAP.z1 - MAP.z0) * MAP.s) / 2;
    const toMap = (x, z) => [MAP.ox + (x - MAP.x0) * MAP.s, MAP.oz + (z - MAP.z0) * MAP.s];
    const fromMap = (u, v) => [MAP.x0 + (u - MAP.ox) / MAP.s, MAP.z0 + (v - MAP.oz) / MAP.s];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    els.map.width = MAP.w * dpr; els.map.height = MAP.h * dpr;
    const mapBase = document.createElement('canvas');
    mapBase.width = els.map.width; mapBase.height = els.map.height;
    {
      const g = mapBase.getContext('2d');
      const ink = AUS.LOOK.lean ? { land: '#2b2338', field: '#352b44', road: '#473a56', apron: '#5a4a68', taxi: '#655475', runway: '#f3d9c4', terminal: '#ff9a62', building: '#6d5b7c' }
        : { land: '#efe5dd', field: '#e3d6cb', road: '#d6c6ba', apron: '#cbbdb3', taxi: '#cdbfb5', runway: '#5f5458', terminal: '#3b3236', building: '#b4a69f' };
      g.scale(dpr, dpr);
      g.fillStyle = ink.land; g.fillRect(0, 0, MAP.w, MAP.h);
      const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => { const m = toMap(p[0], p[1]); i ? g.lineTo(m[0], m[1]) : g.moveTo(m[0], m[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); };
      const line = (pts, width, color) => { g.beginPath(); pts.forEach((p, i) => { const m = toMap(p[0], p[1]); i ? g.lineTo(m[0], m[1]) : g.moveTo(m[0], m[1]); }); g.lineWidth = width; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
      for (const a of field.aerodrome || []) poly(a, ink.field);
      for (const r of field.roads || []) if (/^(motorway|trunk|primary)/.test(r.kind)) line(r.p, 1, ink.road);
      for (const a of field.aprons || []) poly(a.p, ink.apron);
      for (const t of field.taxiways || []) line(t.p, Math.max(0.8, 23 * MAP.s), ink.taxi);
      for (const r of field.runways || []) line(r.p, Math.max(2, (r.width || 46) * MAP.s), ink.runway);
      const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(s / 2); };
      for (const b of field.buildings || []) {
        if (!b.p || b.p.length < 3) continue;
        const c = b.p[0];
        if (c[0] < MAP.x0 || c[0] > MAP.x1 || c[1] < MAP.z0 || c[1] > MAP.z1) continue;
        if (b.aeroway === 'terminal') poly(b.p, ink.terminal);
        else if (area(b.p) > 1800) poly(b.p, ink.building);
      }
    }
    const mapCtx = els.map.getContext('2d');
    // A cached trace uses the very same taxi and runway curves as the model.
    const traces=new WeakMap();
    function drawRoute(g){
      const moving=selected.motion?.arrival || selected.motion?.departure;
      const path=moving?.path?.preview || moving?.path ||
        (selected.flight?.next && traffic?.plannedRoute(selected.gate));
      if(!path) return;
      if(!traces.has(path)){
        const trace=new Path2D();
        for(let t=0;t<=Math.ceil(path.duration);t+=1){
          const p=path.sample(Math.min(t,path.duration));
          const [x,z]=toMap(p.x,p.z);
          if(!t) trace.moveTo(x,z);
          else trace.lineTo(x,z);
        }
        traces.set(path,trace);
      }
      g.save();
      g.lineJoin=g.lineCap='round';
      g.strokeStyle='#fffaf2'; g.lineWidth=4.5; g.stroke(traces.get(path));
      g.strokeStyle='#00716c'; g.lineWidth=2.4; g.stroke(traces.get(path));
      g.restore();
    }
    function drawMap() {
      if (W <= 640 && selected) return;
      const g = mapCtx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(mapBase, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if(operations && selected) drawRoute(g);
      g.fillStyle = AUS.LOOK.lean ? '#7fd3ea' : '#326592';
      for (const it of movingItems) {
        const [x,z] = toMap(it.center.x, it.center.z);
        g.beginPath(); g.arc(x,z,2.25,0,2*Math.PI); g.fill();
      }
      if (selected) { const m = toMap(selected.center.x, selected.center.z); g.beginPath(); g.arc(m[0], m[1], 4.5, 0, Math.PI * 2); g.fillStyle = '#ff7a45'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); }
      const c = toMap(camera.position.x, camera.position.z), t = toMap(controls.target.x, controls.target.z);
      const ang = Math.atan2(t[1] - c[1], t[0] - c[0]);
      const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * (W / H));
      const len = Math.min(70, Math.max(18, Math.hypot(t[0] - c[0], t[1] - c[1]) * 1.4));
      g.beginPath(); g.moveTo(c[0], c[1]);
      g.arc(c[0], c[1], len, ang - half, ang + half); g.closePath();
      const grad = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], len);
      grad.addColorStop(0, 'rgba(220,95,53,0.45)'); grad.addColorStop(1, 'rgba(220,95,53,0.04)');
      g.fillStyle = grad; g.fill();
      g.beginPath(); g.arc(c[0], c[1], 4, 0, Math.PI * 2); g.fillStyle = '#dc5f35'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke();
    }
    els.mapFrame.addEventListener('click', (e) => {
      const r = els.map.getBoundingClientRect();
      const [x, z] = fromMap((e.clientX - r.left) * (MAP.w / r.width), (e.clientY - r.top) * (MAP.h / r.height));
      const d = THREE.MathUtils.clamp(camera.position.distanceTo(controls.target), 350, 1400);
      deselect(); noteMoved(); fly(viewOf(x, z, d));
    });

    /* ---------- where you are looking ---------- */
    let capAt = 0;
    function caption() {
      const t = controls.target, away = camera.position.distanceTo(t);
      let name = 'Austin-Bergstrom', sub = 'International Airport';
      const close = (p, v, r) => Math.hypot(p.x - v[0], p.y - v[1], p.z - v[2]) < r;
      const chosen = places.find(pl => { const span = Math.hypot(...pl.view.pos.map((v, i) => v - pl.view.at[i])) * 0.04; return close(t, pl.view.at, span) && close(camera.position, pl.view.pos, span); });
      if (selected) { const i = selected.whereLong.indexOf(', '), j = selected.whereLong.indexOf(' · '), k = j > 0 ? j : i; name = k > 0 ? selected.whereLong.slice(0, k) : selected.where; sub = k > 0 ? selected.whereLong.slice(k + (j > 0 ? 3 : 2)).replace(/^./, (ch) => ch.toUpperCase()) : selected.airline.name; }
      // Standing where a place's own view puts you, that is the name, whatever else is nearby.
      else if (chosen) { name = chosen.name; sub = chosen.sub; }
      // The two curbs share a footprint. Resolve the level before looking
      // for nearby gates or ranking places by their map coordinates.
      else if (Math.abs(camera.position.x+482)<3 && camera.position.z<-85 && camera.position.z>-226 && camera.position.y<11 && camera.position.y>6) {
        name='Departures walkway'; sub='Red Garage · Level 3';
      }
      else if (away < 180 && t.x>-582 && t.x<-273 && t.z>-87 && t.z<-49) {
        const level=(camera.position.y<5.85 && t.y<5.85) ? 'arrivals' : 'departures';
        const curb=places.find(pl=>pl.id===level);
        name=curb.name; sub=curb.sub;
      }
      else if (away < 520) {
        let best = null, bd = 75;
        for (const g of gates) { const d = Math.hypot(g.x - t.x, g.z - t.z); if (d < bd) { bd = d; best = g.ref; } }
        for (const it of items) if (it.gate) { const d = Math.hypot(it.center.x - t.x, it.center.z - t.z); if (d < bd) { bd = d; best = it.gate; } }
        if (best) { name = 'Gate ' + best; sub = 'Barbara Jordan Terminal'; }
      }
      if (name === 'Austin-Bergstrom') {
        let best = null, bd = Infinity;
        for (const pl of places) {
          if(pl.id==='arrivals' || pl.id==='departures') continue;
          const d = Math.hypot(pl.x - t.x, pl.z - t.z) / pl.r;
          if (d < 1 && d < bd) { bd = d; best = pl; }
        }
        if (best) { name = best.name; sub = best.sub; }
      }
      if (els.capB.textContent !== name || els.capS.textContent !== sub) { els.capB.textContent = name; els.capS.textContent = sub; }
    }

    /* ---------- search ---------- */
    let active = -1, rows = [];
    const FLIGHT_NO = /^([a-z]{2}|[a-z]\d|\d[a-z])\s?\d{1,4}[a-z]?$/i;
    function matches(q) {
      const query = normalize(q);
      const code = query.toUpperCase();
      const airline = Object.values(AIRLINES).find(a=>a.iata === code || a.icao === code);
      const {way, words} = AUS.searchWords(query.replace(/\bgate\b/g, ' '));
      const gateOnly = query.match(/^gate\s*0*(\d+)$/);
      const num = gateOnly?.[1] || words.find((w) => /^\d+$/.test(w));
      const text = words.filter((w) => !/^\d+$/.test(w));
      const ok = (hay) => text.every((w) => hay.includes(w));
      let planes = (!gateOnly && (text.length || airline) ? searchable() : items).filter((it) => {
        if (gateOnly) return it.gate === num;
        if (airline) return it.airline === airline;
        if (!it.flight && baNumber(it) && baNumber(it) === code.replace(/\s+/g,'')) return true;
        if (it.flight?.ident && it.flight.ident === code.replace(/\s+/g,'')) return true;
        if (it.flight?.live && it.airline.iata && it.airline.iata+it.flight.ident.slice(3)===code.replace(/\s+/g,'')) return true;
        return ok(it.hay + ' ' + it.where.toLowerCase()) && (!num || it.gate === num || it.hay.split(/\s+/).some((h) => h.startsWith(num)));
      });
      // "From Seattle" means flights arriving from there. With none on the way, show the ones going the other way.
      const cityOf = it => normalize(`${it.flight?.city || ''} ${it.flight?.from || ''} ${it.flight?.to || ''}`);
      const bound = way && text.length ? planes.filter(it => it.flight?.[way] && text.some(w => cityOf(it).includes(w))) : [];
      const other = way && !bound.length && planes.some(it => it.flight && text.some(w => cityOf(it).includes(w)));
      if (bound.length) planes = bound;
      planes.sort((a, b) => (b.gate === num) - (a.gate === num) || (a.kind === 'gate' ? Number(a.gate) : 99) - (b.kind === 'gate' ? Number(b.gate) : 99));
      const highway = /^(?:i[- ]?35|interstate 35|(?:sh|tx|highway|state highway)[- ]?71)$/i.test(query.trim());
      const spots = places.filter((pl) => highway ? pl.id==='highway' : !airline && (!num || pl.id === 'checkpoint-' + num) && text.length && ok(`${pl.name} ${pl.sub} ${pl.also}`.toLowerCase()));
      const openGates = num && (gateOnly || !text.length) ? gates.filter((g) => g.ref === num && !items.some((it) => it.gate === g.ref)) : [];
      return { planes, spots, openGates, query, gateOnly, num, words, way, other: other && way };
    }
    const planeRow = (it) => ({ html: `<span class="dot" style="background:${it.airline.color}"></span><span class="txt"><b>${it.flight ? esc(flightLabel(it)) + ' · ' : ''}${esc(it.spec.name)}</b><span>${esc(it.airline.name)}</span></span><span class="meta">${it.flight?.inferred?'Estimated · ':it.flight?.taxi?'Simulated · ':''}${esc(it.where)}</span>`, go: () => select(it) });
    const placeRow = (pl) => ({ html: `<span class="ic">${svg('pin')}</span><span class="txt"><b>${esc(pl.name)}</b><span>${esc(pl.sub)}</span></span>`, go: () => goPlace(pl) });
    const gateRow = (g) => ({ html: `<span class="ic">${svg('pin')}</span><span class="txt"><b>Gate ${esc(g.ref)}</b><span>${g.ref === '13' ? 'Bus boarding · No jet bridge' : 'No aircraft shown at this gate'}</span></span>`, go: () => goGate(g) });
    function renderResults() {
      const q = els.input.value.trim();
      els.search.classList.toggle('has-text', !!q);
      const groups = [];
      let note = '';
      if (!q) {
        const seen = new Map();
        for (const it of searchable()) {
          if (!it.airline.iata) continue;
          if (!seen.has(it.airline)) seen.set(it.airline,[]);
          seen.get(it.airline).push(it);
        }
        const carriers = [...seen].sort(([a],[b])=>b.passengers-a.passengers);
        if (carriers.length) groups.push(['Passenger airlines · By AUS traffic, Jan–Oct 2026', carriers.map(([a,planes])=>({
          html: `<span class="dot" style="background:${a.color}"></span><span class="txt"><b>${esc(a.name)}</b></span><span class="meta">${planes.length===1 ? esc(planes[0].where) : planes.length+' aircraft'}</span>`,
          go: () => {
            if (planes.length === 1) select(planes[0]);
            else { els.input.value = a.name; renderResults(); els.results.scrollTop = 0; }
          }
        }))]);
        groups.push(['Places', places.slice(0, 6).map(placeRow)]);
      } else {
        const m = matches(q);
        if (m.planes.length) groups.push([m.other ? (m.other==='from' ? 'None arriving from there now · Going there' : 'None going there now · Arriving from there') : 'Aircraft', m.planes.slice(0, 12).map(planeRow)]);
        if (m.openGates.length) groups.push(['Gates', m.openGates.map(gateRow)]);
        if (snapshot?.flights) {
          const {query, gateOnly, num}=m;
          const board=snapshot.flights.filter(f=>{
            if (items.some(it=>it.flight?.ident===f.ident && (!operations ||
              (it.flight.from||'')===(f.from||'') && (it.flight.to||'')===(f.to||'')))) return false;
            const hay=normalize([f.ident, f.operator, f.type, f.city, f.from, f.to, f.registration, 'gate '+f.gate].join(' '));
            return gateOnly ? f.gate===num : (gateOnly ? [] : m.words).every(w=>hay.includes(w));
          });
          if (board.length) groups.push(['Board only · No 3D position',board.slice(0,12).map(f=>({
            html:`<span class="txt"><b>${esc(f.ident+' '+routeText(f))}</b><span>${esc(f.status || 'Recorded flight')}</span></span><span class="meta">${esc(f.gate?'Gate '+f.gate:'No gate')}</span>`,
            go:()=>{
              leaveSearch();
              const detail=[f.status, f.type, f.registration, f.gate && 'Gate '+f.gate, f.scheduled && 'Scheduled '+localTime(f.scheduled), f.estimated && 'Estimated '+localTime(f.estimated)].filter(Boolean);
              promptStep('Board only · '+snapshotTime, f.ident+' '+routeText(f),detail.join(' · ')+' — No matching position in this view.','Close',()=>dialog.close());
            }
          }))]);
        }
        if (m.spots.length) {
          const spots=['Places', m.spots.slice(0,5).map(placeRow)];
          // A search for UT otherwise puts every Southwest plane first.
          if (/^ut\b/.test(m.query)) groups.unshift(spots);
          else groups.push(spots);
        }
        if (!groups.length) {
          const msg = live ? 'No matching aircraft in the latest ADS-B report.' : snapshot ? `No plotted flight matches “${esc(q)}” in this snapshot.`
            : FLIGHT_NO.test(q) ? 'Explore uses simulated flight numbers. Try an airline or gate.'
            : m.way ? `No flight matches “${esc(q)}” right now. Try another city, an airline or a gate number.`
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
      else if (e.key === 'Enter') { e.preventDefault(); /* or it also presses the button of a dialog the row opens */ if (rows[active]) { rows[active].go(); } }
      else if (e.key === 'Escape') { if (els.input.value) { els.input.value = ''; renderResults(); } else els.input.blur(); }
    });
    els.results.addEventListener('mousedown', (e) => e.preventDefault());   // keep the field focused while a row is clicked
    els.results.addEventListener('click', (e) => { const b = e.target.closest('.ui-row'); if (b) rows[Number(b.dataset.i)].go(); });
    $('.ui-clear').addEventListener('click', (e) => { e.preventDefault(); els.input.value = ''; els.input.focus(); renderResults(); });
    function leaveSearch() { els.input.blur(); openSearch(false); }

    /* ---------- an offer that waits for an answer, and never acts by itself ---------- */
    const noticeEl = $('.ui-notice');
    let dismissed = '';
    function notice(text, action, go) {
      noticeEl.hidden = !text || text === dismissed;
      if (!text) { dismissed = ''; return; }
      if (noticeEl.hidden) return;
      noticeEl.querySelector('span').textContent = text;
      const b = noticeEl.querySelector('.go');
      b.textContent = action;
      b.onclick = () => {
        // Leaving the page while offline would swap the airport for the browser's error page.
        if (navigator.onLine === false) noticeEl.querySelector('span').textContent = 'You are offline. Try again when you are connected.';
        else go();
      };
      noticeEl.querySelector('.ui-x').onclick = () => { dismissed = text; noticeEl.hidden = true; };
    }

    /* ---------- going places ---------- */
    function goPlace(pl) {
      leaveSearch();   // before the dialog, which hands focus back when it closes
      if (pl.lanes) promptStep('Barbara Jordan Terminal', pl.name, `${pl.lanes}. Every checkpoint leads to every gate, and the first ones usually open at 3:00 a.m. Live wait times aren’t available here yet.`,
        'Airport security page', () => { dialog.close(); window.open(SECURITY, '_blank', 'noopener'); });
      deselect(); noteMoved(); fly(pl.view, { snap: ['highway','stadium','uttower','utathletics','downtown','arrivals','departures','walkway'].includes(pl.id) }); }
    function goGate(g) {
      leaveSearch(); deselect(); noteMoved();
      // Approach each vacant bridge from the apron side of the building.
      const bridge = AUS.bridgePlan?.find(b => b.ref === g.ref);
      const [dx,dz] = bridge?.d || [0,-1];
      const [x,z] = bridge?.R || [g.x,g.z];
      const reach = (bridge?.D || 0) / 2;
      fly({pos:[x+dx*88+dz*35,48,z+dz*88-dx*35], at:[x+dx*reach,4,z+dz*reach]});
    }

    /* ---------- the card ---------- */
    let selected = null, circling = false, before = null;   // before: the view to go back to when the card closes
    function framing(it, how) {
      // further back when the free part of the screen is narrow or short: a phone, or a small window
      const phone = W <= 640, cr = els.card.getBoundingClientRect();
      const freeW = phone ? W : W - cr.width - 24, freeH = phone ? H - cr.height : H;
      const k = Math.min(3, Math.max(1, 1.15 * H / freeW, 0.9 * H / Math.max(1, freeH)));
      const L = k * Math.max(it.dims.length, it.dims.span), c = it.center, d = it.dir, r = [-d[1], d[0]];
      if (it.motion) {
        const h = it.motion.pose.height;
        const side = how === 'ramp' ? 1.9 : 2.25;
        const above = how === 'ramp' ? 0.19 : it.motion.departure?.tug ? 1.25 : 0.7;
        return { pos: [c.x + (r[0]*side + d[0]*0.8)*L, h + above*L, c.z + (r[1]*side + d[1]*0.8)*L], at: [c.x, c.y - it.height*0.13, c.z] };
      }
      if (how === 'ramp') return { pos: [c.x + (r[0] * 0.6 + d[0] * 0.55) * L, 1.7, c.z + (r[1] * 0.6 + d[1] * 0.55) * L], at: [c.x - d[0] * 0.08 * L, it.height * 0.42, c.z - d[1] * 0.08 * L] };
      return { pos: [c.x + (r[0] * 1.75 + d[0] * 0.7) * L, 0.6 * L + 8, c.z + (r[1] * 1.75 + d[1] * 0.7) * L], at: [c.x, it.height * 0.3, c.z] };
    }
    function atAustin(it) {
      if (snapshot) return null;
      if (it.livery==='ba') return it.type==='b772' ? 'London Heathrow · Seasonal service' : 'London Heathrow';
      const v = (window.FLEET_AT_AUS || {})[it.type];
      if (!v) return null;
      if (v.includes('%')) return v;
      if (v === 'Private flying') return 'Private and charter flying';
      return 'Flies Austin to ' + v;
    }
    function renderCard(it) {
      const len = it.spec.length, span = it.dims.span, at = live ? null : atAustin(it);
      const dispatchable = !snapshot && it.gate && traffic;
      const leaving = it.motion?.departure, incoming=it.motion?.arrival;
      const source=it.flight?.taxi ? 'Simulated route' : it.flight?.simulated ? 'Simulated' : schedule ? 'Simulated replay' : 'Recorded';
      const flightPlan=it.gate && it.flight?.next ? it.flight.next : it.flight;
      const options = alternatives.filter(o => o.gate === it.gate);
      const estimate = it.gate === '34' ? ' · Estimated gate' : '';
      els.card.innerHTML = `
        <div class="band" style="background:${it.airline.color}"></div><div class="grab"></div>
        <div class="body">
          <div class="top"><span class="dot" style="background:${it.airline.color}"></span><em>${esc(it.airline.name)}</em><button class="x" aria-label="Close">${svg('close')}</button></div>
          <h2>${live ? esc(it.flight.row.type) : esc(it.spec.name)}</h2>
          <div class="where">${svg('pin')}<span>${esc(it.whereLong)}</span></div>
          <div class="status">${it.flight?.live
            ? `<b><i></i>${esc(it.flight.ident)}</b><p data-telemetry></p><p data-observation></p><p data-estimate></p><p>Gate unconfirmed</p><p data-card-credit></p>`
            : it.motion
            ? `<b><i></i>${esc(flightLabel(it))}</b><p>${source} · Gate ${esc((incoming||leaving).stand.gate)}</p><p data-telemetry></p>`
            : it.flight ? `<b><i></i>${esc(flightLabel(it))}</b><p>${it.flight.taxi ? 'Simulated docking' : it.flight.inferred ? 'Estimated gate position · Departure '+esc(localTime(it.flight.out)) : it.flight.simulated ? 'Simulated departure'+estimate : it.flight.out ? 'Replay · '+esc(localTime(it.flight.out)) : 'Gate arrival · '+esc(localTime(it.flight.actualIn))}</p>`
            : '<b><i></i>Simulated placement</b>'}
            ${it.flight?.runway ? `<p>${it.flight.from?'Arrival':'Departure'} · Runway ${esc(it.flight.runway)}</p>` : ''}
            ${it.flight?.next ? `<p>Next · ${esc(it.flight.next.ident)} to ${esc(it.flight.next.to)}<br>Gate out · ${esc(localTime(it.flight.next.out))}</p>` : ''}
            ${operations && flightPlan?.filed ? `<details class="ui-filed"><summary>Filed route · ${esc(flightPlan.from?flightPlan.filed.split(/\s+/).at(-1):flightPlan.filed.split(/\s+/)[0])}</summary><p>${esc(flightPlan.filed)}</p></details>` : ''}
            ${it.flight?.status && !(operations && it.flight.taxi) ? `<p>${esc(it.flight.status)}</p>` : ''}
            ${operations && it.flight?.actualOut ? `<p>Left gate · ${esc(localTime(it.flight.actualOut))}</p>`
              : operations && it.flight?.estimated && !it.flight.actualIn ? `<p>Estimated gate ${it.flight.from?'arrival':'departure'}<br>${esc(localTime(it.flight.estimated))}</p>`
              : !operations && it.flight?.scheduled && it.flight?.estimated ? `<p>Scheduled ${esc(localTime(it.flight.scheduled))}<br>Estimated ${esc(localTime(it.flight.estimated))}</p>` : ''}
          </div>
          ${options.length ? `<label class="gate-options">Change airline
            <select>${options.map(o => `<option value="${o.livery}" ${o.livery === it.livery ? 'selected' : ''}>${esc(o.airline.name)}</option>`).join('')}</select>
          </label>` : ''}
          ${dispatchable ? '<button class="depart" data-depart>Depart Gate</button>' : ''}
          ${live ? `<p>3D model · ${esc(it.spec.name)}</p>` : ''}
          <dl>
            <div><dt>Length</dt><dd>${len.toFixed(1)} m · ${feet(len)} ft</dd></div>
            <div><dt>Wingspan</dt><dd>${span.toFixed(1)} m · ${feet(span)} ft</dd></div>
            ${at ? `<div class="wide"><dt>Aircraft type at AUS</dt><dd>${esc(at)}</dd></div>` : ''}
            ${it.livery === 'house' ? '<div class="wide"><dt>Livery</dt><dd>Invented, not a real airline</dd></div>' : ''}
          </dl>
          ${cabinOf(it) ? seatPanel(it) : ''}
          <div class="acts">${cabinOf(it) ? `<button class="primary" data-act="seats" aria-pressed="false">${svg('seat')}<span>Show seating</span></button>`
            : `<button class="primary" data-act="circle">${svg('orbit')}<span>Circle it</span></button>`}<button data-act="ramp">${svg('eye')}<span>${it.motion ? 'Side view' : 'Stand beside it'}</span></button></div>
        </div>`;
      els.card.querySelector('[data-depart]')?.addEventListener('click', () => {
        if (!traffic.queued(it.gate)) traffic.depart(it.gate);
        playback();
      });
      els.card.querySelector('.gate-options select')?.addEventListener('change', e => {
        select(options.find(o => o.livery === e.target.value),{change:true});
      });
      els.card.querySelector('.x').addEventListener('click', () => deselect(true));
      els.card.querySelector('[data-act="circle"]')?.addEventListener('click', () => setCircling(!circling));
      els.card.querySelector('[data-act="ramp"]').addEventListener('click', () => { setCircling(false); showSeats(false); fly(framing(it, 'ramp')); });
      els.card.querySelector('[data-act="seats"]')?.addEventListener('click', () => {
        const on = !seating.current;
        showSeats(on);
        fly(on ? overCabin(it) : framing(it));
      });
      const field = els.card.querySelector('.ui-seats input');
      // Each keystroke marks a seat as soon as it names one.
      field?.addEventListener('input', () => {
        const found = AUS.seating.find(seating.current?.seats || [], field.value);
        if (found?.seat) chooseSeat(found.seat, found.id, true);
        else if (found) put('[data-seat]', found.row ? `Row ${found.id.slice(0,-1)} has no seat ${found.id.slice(-1)} in this layout.` : `This layout has no row ${found.id.slice(0,-1)}.`);
        else put('[data-seat]', field.value.trim() ? 'Type a row and a letter, like 14C.' : SEAT_HINT());
        if (found && coarse) field.blur();   // a letter ends a seat number, so put the keyboard away and show the seat
      });
      syncSeats();
    }

    /* ---------- seating ---------- */
    // The crown lifts off a passenger aircraft to show its seats (seating.js). A seat stays marked for the visit.
    const seating = AUS.seating && !ctx.software ? AUS.seating.viewer({ THREE, renderer: ctx.renderer, requestDraw, still: ctx.still }) : null;
    const mySeats = new Map();   // a plane's group -> { seat id as given, section and place }
    const SEAT_HINT = () => coarse ? 'Tap your seat, or type it above.' : 'Click your seat, or type it above.';
    let seatHover = null;
    const cabinOf = it => seating && AUS.seating.layout(it.type, it.livery);
    const put = (selector, text) => { const node = els.card.querySelector(selector); if (node && node.textContent !== text) node.textContent = text; };
    function seatPanel(it) {
      const given = cabinOf(it), kinds = [...new Set(given.sections.map(s => s[0]))];
      const swatch = c => '#' + c.toString(16).padStart(6, '0');
      return `<div class="ui-seats" hidden><label>Your seat<input type="text" placeholder="14C" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"></label>
            <p data-seat role="status"></p>
            <div class="key">${kinds.map(k => `<span><i style="background:${swatch(AUS.seating.CLASS[k].color)}"></i>${k}</span>`).join('')}<span><i style="background:#ff5a1f"></i>Yours</span></div>
            <small>${given.own ? `A typical ${esc(it.airline.name)} layout for this type.` : 'A typical layout for this type, not this airline’s own.'} Your aircraft may differ.</small></div>`;
    }
    function syncSeats() {
      const box = els.card.querySelector('.ui-seats'), button = els.card.querySelector('[data-act="seats"]');
      if (!box) return;
      const on = !!selected && seating.current?.group === selected.group, mine = mySeats.get(selected?.group);
      box.hidden = !on;
      els.card.classList.toggle('seating', on);
      button.setAttribute('aria-pressed', on);
      button.querySelector('span').textContent = on ? 'Close the cabin' : mine ? 'Show seat ' + mine.id : 'Show seating';
      put('[data-seat]', mine ? mine.text : SEAT_HINT());
    }
    function showSeats(on) {
      if (!seating || !on && !seating.current) return;
      if (on) {
        setCircling(false);
        seating.open(selected.group, selected.spec, cabinOf(selected), cabinRoom().tall);
        const mine = mySeats.get(selected.group);
        if (mine) seating.choose(mine.seat = AUS.seating.find(seating.current.seats, mine.id)?.seat);
      } else seating.close();
      ctx.setDeck(seating.deck());
      controls.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;   // one finger slides along the rows
      ring.visible = !on && !!selected && !selected.motion;
      seatHover = null;
      syncSeats();
      updateInset();
    }
    function chooseSeat(seat, id = seat.id, typed) {
      const text = `Seat ${id} · ${seat.place} · ${seat.cls}`;
      mySeats.set(selected.group, { seat, id, text });
      seating.choose(seat);
      put('[data-seat]', text);
      if (typed) { seatHover = null; if (smallSeats(seat)) fly(overCabin(selected, seat.s)); }
      else { const field = els.card.querySelector('.ui-seats input'); if (field) field.value = id; }
      requestDraw();
    }
    /* Looking down into the cabin from its right side with the nose to the right, or on a tall screen from behind
       the tail with the nose up, so the whole cabin fits either way. */
    const cabinRoom = () => {
      const phone = W <= 640, r = els.card.getBoundingClientRect(), w = phone ? W : W - r.width - 48, h = phone ? H - r.height - 156 : H;
      return { w, h, tall: h > w };
    };
    // Too small for a fingertip: a tap goes closer first.
    const smallSeats = seat => coarse && seat.w * H / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(seating.point(seat))) < 20;
    function overCabin(it, station) {
      const o = seating.current, S = o.shell, { w: freeW, h: freeH, tall } = cabinRoom();
      const mid = o.group.localToWorld(new THREE.Vector3(o.spec.origin - (station ?? (S.from + S.to) / 2), S.floor + 0.6, 0)), d = it.dir, r = [-d[1], d[0]];
      const fov = 30, unit = 2 * Math.tan(fov * Math.PI / 360) / H, across = 2 * S.half((S.from + S.to) / 2);
      const long = station === undefined ? S.to - S.from + 2 : 0, wide = across + (station === undefined ? 3 : 0.8);
      const far = tall ? Math.max(long / (freeH * unit), wide / (freeW * unit)) * 0.98 : Math.max(long / (freeW * unit), wide / (freeH * unit)) * 1.06, out = tall ? [-d[0], -d[1]] : r;
      return { pos: [mid.x + out[0] * far * 0.14, mid.y + far * 0.99, mid.z + out[1] * far * 0.14], at: mid.toArray(), fov };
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
      setInset(phone ? { right: 0, bottom: Math.max(0, r.height - 156) } : { right: r.width + 24, bottom: 0 }, snap);
    }
    function select(it, opts = {}) {
      if (!it) return;
      if (it.option && !opts.change) {
        leaveSearch();
        const current=byId['gate-'+it.gate];
        if (current) promptStep('Explore · Shared gate',it.airline.name,
          'Gate '+it.gate+' currently has a '+current.airline.name+' aircraft. Change this simulated stand to '+it.airline.name+'?',
          'Change aircraft',()=>{dialog.close();select(it,{change:true});});
        return;
      }
      if (it.option) {
        const plane = ctx.switchGate(it.option);
        if (!plane) return;
        setHover(null);
        const previous=byId['gate-'+it.gate];
        delete byId[previous.id];
        it=Object.assign(previous,makeItems(THREE,[plane])[0]);
        byId[it.id]=it;
        feed?.render();
      }
      leaveSearch(); noteMoved(); setCircling(false);
      showSeats(false);
      if (!selected && !opts.snap) before = { pos: camera.position.toArray(), at: controls.target.toArray(), fov: camera.fov };
      feed?.focusAircraft();
      selected = it;
      renderCard(it);
      if (it.motion) telemetry(it);
      playback();
      document.body.classList.add('has-card');
      const R = Math.max(it.dims.length, it.dims.span) / 2 + 3;
      ring.scale.set(R, R, R); ring.position.set(it.center.x, 0.15, it.center.z); ring.visible = !it.motion;
      updateInset(opts.snap);
      fly(framing(it), opts);
    }
    function deselect(back) {
      if (!selected) return;
      // closing the card goes back to the wider view, unless the visitor has already moved well away
      showSeats(false);
      const goHome = back && selected.motion && !before;
      if (back && before && camera.position.distanceTo(selected.center) < 0.7 * new THREE.Vector3(...before.pos).distanceTo(selected.center)) fly(before);
      before = null;
      selected = null; ring.visible = false; setCircling(false);
      document.body.classList.remove('has-card');
      feed?.restore();
      updateInset();
      if (goHome) home();
    }

    /* ---------- simulated traffic ---------- */
    const movingItems = items.filter(it => it.motion);
    // Use the same item ids as picking and search. History retains text only,
    // so an aircraft that has left can be released along with its WebGL buffers.
    const feed = traffic && (() => {
      const box = $('.ui-feed'), btn = $('.ui-feed-btn'), pane = $('.ui-feed-panel');
      const nowEl = $('.ui-feed .now'), log = $('.ui-feed .log'), toasts = $('.ui-toasts');
      const events = [], key = 'aus-live-feed';
      const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' });
      let open = W > 980 && H > 615, restoreOpen = false;
      try {
        const saved = localStorage.getItem(key);
        if (saved !== null) open = saved === '1' && W > 640;
      } catch {} // Storage can be unavailable in a private window.

      function describe(it) {
        const phase = it.where, gate = it.motion.departure?.stand.gate;
        if(live) return {id:it.id,icon:it.flight.row.alt==='ground'?'taxi':'approach',
          title:flightLabel(it),sub:it.flight.row.type+' · '+phase+' · '+Math.round(it.flight.row.knots)+' kt'};
        const icon = /^At Gate|^Connecting jet/.test(phase) ? 'gate' : /^Final|^Landing ·/.test(phase) ? 'approach' : /^Landing roll/.test(phase) ? 'touchdown'
          : /^(Takeoff|Climbing)/.test(phase) ? 'takeoff' : /^(Retracting|Connecting|Awaiting|Pushback|Starting|Tug)/.test(phase) ? 'push' : 'taxi';
        return {
          id: it.id, icon, title: it.flight ? flightLabel(it) : it.airline.name + ' · ' + it.short,
          sub: gate ? 'Gate ' + gate + ' · ' + phase : phase
        };
      }
      function row(data, toast = false) {
        const el = document.createElement('button');
        el.className = toast ? 'toast frost' : 'row';
        el.dataset.plane = data.id;
        el.disabled = !byId[data.id];
        el.innerHTML = '<span class="ic k-' + data.icon + '">' + svg(data.icon) + '</span><span class="txt"><b>'
          + esc(data.title) + '</b><span>' + esc(data.sub) + '</span></span>'
          + (data.time && !toast ? '<time>' + esc(data.time) + '</time>' : '');
        el.title = data.title + ' · ' + data.sub;
        return el;
      }
      box.addEventListener('click', e => {
        const link = e.target.closest('[data-plane]');
        const it = link && byId[link.dataset.plane];
        if (!it) return;
        if (link.classList.contains('toast')) link.remove();
        select(it, { snap: true });
      });
      function record(it) {
        if(live) return;
        const e = describe(it), sec = Math.floor(traffic.clock);
        e.time = schedule || operations ? clock.format(ctx.startAt + sec * 1000)
          : Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
        events.unshift(e);
        if (events.length > 14) events.pop();
        if (open || !/^(Pushback|Landing roll|Climbing|At Gate)/.test(it.where)) return;
        const notice = row(e, true);
        toasts.prepend(notice);
        while (toasts.childElementCount > 2) toasts.lastChild.remove();
        setTimeout(() => { notice.classList.add('out'); setTimeout(() => notice.remove(), 400); }, 6500);
      }
      function fill(el, rows, empty) {
        el.replaceChildren(...rows);
        if (!rows.length) {
          const p = document.createElement('p');
          p.className = 'none';
          p.textContent = empty;
          el.appendChild(p);
        }
      }
      // Only refresh on phase or roster changes. No per-frame DOM rebuilding.
      function render() {
        btn.querySelector('.n').textContent = movingItems.length;
        btn.classList.toggle('busy', !!movingItems.length);
        for (const el of [...toasts.children]) if (!byId[el.dataset.plane]) el.remove();
        if (!open) return;
        const focusId = nowEl.contains(document.activeElement) && document.activeElement.dataset.plane;
        const priority=it=>/^(Takeoff|Landing|Pushback|Final|Climbing)/.test(it.where)?0:/^(Holding|Lining|Retracting|Connecting|Cleared)/.test(it.where)?1:2;
        const visible=operations?[...movingItems].sort((a,b)=>priority(a)-priority(b)):movingItems;
        fill(nowEl, visible.map(it => row(describe(it))), live?'No reported airline positions.':'No aircraft moving right now.');
        if (focusId) [...nowEl.children].find(el => el.dataset.plane === focusId)?.focus({preventScroll:true});
        fill(log, events.map(e => row(e)), 'Pushbacks, takeoffs and landings will appear here.');
      }
      function setOpen(on, save = false) {
        if (save) restoreOpen = false;
        open = on;
        pane.classList.toggle('open', on);
        box.classList.toggle('open', on);
        btn.setAttribute('aria-expanded', String(on));
        if (on) toasts.replaceChildren();
        if (save) { try { localStorage.setItem(key, on ? '1' : '0'); } catch {} }
        render();
      }
      btn.onclick = () => { setOpen(true, true); pane.querySelector('.ui-x').focus({preventScroll:true}); };
      pane.querySelector('.ui-x').onclick = () => { setOpen(false, true); btn.focus({preventScroll:true}); };
      if (Q.get('activity') === '1' && W > 940 && H > 560) open = true;
      setOpen(open);
      return {
        render, record,
        focusAircraft() {
          if (!open) return;
          restoreOpen = W > 980;
          setOpen(false);
        },
        restore() {
          if (restoreOpen && W > 980) setOpen(true);
          restoreOpen = false;
        },
        reset() { events.length = 0; toasts.replaceChildren(); render(); }
      };
    })();
    const shift = new THREE.Vector3();
    function telemetry(it) {
      if(it.flight?.live){
        const row=it.flight.row;
        AUS.live.credit(els.card.querySelector('[data-card-credit]'),it.flight.source);
        const put=(key,text)=>{ const node=els.card.querySelector(key); if(node.textContent!==text) node.textContent=text; };
        put('[data-telemetry]',Math.round(row.knots)+' kt · '+
          (row.alt==='ground'?'On the ground':row.alt.toLocaleString('en-US')+' ft MSL'));
        put('[data-observation]',(row.example?'Recorded '+AUS.live.date(row.at):'Reported '+AUS.live.time(row.at))+(row.heading==null?' · Heading unknown':''));
        put('[data-estimate]',it.motion.way && it.motion.way.duration?'Movement since then is estimated':'');
        return;
      }
      const { height, speed } = it.motion.pose;
      const text = Math.round(speed * 1.94384) + ' kt · ' + (height < 0.15 ? 'On the ground' : feet(height) + ' ft above ground');
      const node = els.card.querySelector('[data-telemetry]');
      if (node.textContent !== text) node.textContent = text;
    }
    function track(seeking = false) {
      let changed = false;
      for (const it of movingItems) {
        const { pose } = it.motion;
        const wrapped = pose.t < it.previousTime;
        it.previousTime = pose.t;
        // Refresh the picking bounds as well as the camera target.
        shift.copy(it.center);
        it.box.setFromObject(it.group).getCenter(it.center);
        shift.subVectors(it.center, shift);
        it.dir[0] = Math.cos(pose.yaw); it.dir[1] = -Math.sin(pose.yaw);
        if (it.where !== pose.phase) {
          changed = true;
          it.whereLong = it.where = pose.phase;
          if (!seeking) feed?.record(it);
          if (hovered === it) els.tag.querySelector('.pill > span:last-child').textContent = it.where;
          if (selected === it) els.card.querySelector('.where span').textContent = it.where;
        }
        if (!seeking && selected === it) {
          if (wrapped) { deselect(); home(); }
          else { follow(shift); telemetry(it); }
        }
      }
      if (seeking) feed?.reset();
      else if (changed) feed?.render();
      if (changed && !live && !snapshot) $('.ui-hint').textContent=gateHint();
      if (changed && els.search.classList.contains('open')) renderResults();
    }
    // Keep the same selectable object and camera when a parked plane becomes
    // a moving one. Search and map occupancy no longer include its old stand.
    function depart(plane,p) {
      const it = byId['gate-'+p.gate];
      delete byId['gate-'+p.gate];
      delete byId[it.id];
      Object.assign(it,makeItems(THREE,[plane])[0]);
      byId[it.id]=it;
      movingItems.push(it);
      feed?.record(it); feed?.render();
      setHover(null);
      if (selected===it) {
        ring.visible=false;
        setCircling(false);
        renderCard(it);
        telemetry(it);
        updateInset();
        fly(framing(it));
      }
      if (els.search.classList.contains('open')) renderResults();
      playback();
    }
    function arrive(plane) {
      const [it]=makeItems(THREE,[plane]);
      items.push(it); movingItems.push(it);
      byId[it.id]=it;
      feed?.record(it); feed?.render();
      if (els.search.classList.contains('open')) renderResults();
    }
    function parked(plane,p) {
      const it=movingItems.find(it=>it.motion===plane);
      if (!it) return;
      it.where='At Gate '+p.gate;
      feed?.record(it);
      movingItems.splice(movingItems.indexOf(it),1);
      delete byId[it.id];
      Object.assign(it,makeItems(THREE,[plane])[0]);
      byId[it.id]=byId['gate-'+p.gate]=it;
      feed?.render();
      if (selected===it) select(it,{snap:true});
      if (hovered===it) setHover(null);
      if(!snapshot) $('.ui-hint').textContent=gateHint();
      if (els.search.classList.contains('open')) renderResults();
    }
    function retire(plane) {
      const it=movingItems.find(it=>it.motion===plane);
      if (!it) return;
      if (selected===it) { deselect(); home(); }
      if (hovered===it) setHover(null);
      delete byId[it.id];
      items.splice(items.indexOf(it),1);
      movingItems.splice(movingItems.indexOf(it),1);
      feed?.render();
      if (els.search.classList.contains('open')) renderResults();
    }
    function updateReports(){
      for(const it of movingItems) it.flight=it.motion.flight;
      track();
      feed?.render();
    }
    const replayLabel=$('[data-replay-time]');
    let replaySecond=-1;
    function playback(){
      if(replayLabel && traffic && Math.floor(traffic.clock)!==replaySecond){
        replaySecond=Math.floor(traffic.clock);
        replayLabel.textContent=!traffic.playing && !traffic.next && !movingItems.length?'Finished':replayTime.format(ctx.startAt+1000*replaySecond)+' CT';
      }
      if(!traffic || live) return;
      const go=els.card.querySelector('[data-depart]');
      if(go && selected?.gate){
        go.disabled=traffic.queued(selected.gate);
        const label=go.disabled?'Awaiting clearance':'Depart Gate';
        if(go.textContent!==label) go.textContent=label;
      }
      const menu=els.card.querySelector('.gate-options select');
      if(menu) menu.disabled=movingItems.some(it=>it.motion.departure?.tug || it.motion.arrival?.connecting);
    }

    /* ---------- pointing at aircraft ---------- */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let pointer = null, hovered = null, down = null;
    function seatAt(x, y) {
      if (!seating?.current) return null;
      const r = canvas.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera);
      const hit = seating.at(ray.ray), seats = seating.current.seats;
      // From far off the cabin is thinner than a fingertip, so a near miss counts.
      return hit?.id || !smallSeats(seats[seats.length >> 1]) ? hit : seating.at(ray.ray, 3) || hit;
    }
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
        if (pointer) {
          const spot = seatAt(...pointer);
          seatHover = spot && spot !== true ? spot : null;
          setHover(spot ? null : pickAt(...pointer));
          document.body.classList.toggle('picking', !!seatHover || !!hovered);
        }
        pointer = null;
        positionTag();
      });
    });
    canvas.addEventListener('pointerleave', () => { pointer = null; seatHover = null; setHover(null); positionTag(); });
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 500) return;
      const spot = seatAt(e.clientX, e.clientY);
      if (spot) {
        if (spot === true) return;
        if (!smallSeats(spot)) chooseSeat(spot);
        else { fly(overCabin(selected, spot.s)); put('[data-seat]', 'Now tap your seat. Swipe for other rows.'); }
        return;
      }
      const it = pickAt(e.clientX, e.clientY);
      if (it === selected && it) return;   // it is already open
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
    /* the compass: drag it to turn and tilt, click it to face north */
    {
      const c = els.compass; let at = null, moved = 0;
      c.addEventListener('pointerdown', (e) => { at = [e.clientX, e.clientY]; moved = 0; c.setPointerCapture(e.pointerId); e.preventDefault(); });
      c.addEventListener('pointermove', (e) => { if (!at) return; const dx = e.clientX - at[0], dy = e.clientY - at[1]; at = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 4) { ctx.turnBy(dx * 0.012); ctx.tiltBy(dy * 0.006); noteMoved(); } });
      const up = () => { if (at && moved <= 4) { const t = controls.target, o = camera.position; fly({ pos: [t.x, o.y, t.z + Math.hypot(o.x - t.x, o.z - t.z)], at: [t.x, t.y, t.z], fov: camera.fov }); noteMoved(); } at = null; };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { at = null; });
      c.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); ctx.turnBy((e.key === 'ArrowLeft' ? -1 : 1) * 0.16); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); ctx.tiltBy((e.key === 'ArrowUp' ? -1 : 1) * 0.08); } });
    }
    let needleAt = Infinity;
    function noteMoved() { if (!moved) { moved = true; els.how.classList.add('gone'); } }
    controls.addEventListener('start', () => { noteMoved(); if (circling) setCircling(false); });
    root.querySelector('[data-tool="home"]').addEventListener('click', () => { deselect(); home(); });
    root.querySelector('[data-tool="in"]').addEventListener('click', () => zoomBy(-0.75));
    root.querySelector('[data-tool="out"]').addEventListener('click', () => zoomBy(0.75));
    // The welcome, the tour and the question mark's list of moves are in welcome.js.
    const closeAbout = () => { if (els.about.classList.contains('open')) els.aboutBtn.click(); };
    const welcome = AUS.welcome({ root, canvas, coarse, places, goPlace, select, deselect, leaveSearch, closeAbout, home,
      mode: { live, fallback, snapshot, operations },
      selected: () => selected,
      // the aircraft the tour opens: one at a gate when there is one
      sample: () => ['2','4','6','8','10'].map(g => byId['gate-'+g]).find(it => it && !it.motion) || items.find(it => it.gate && !it.motion) || items[0],
      moving: () => items.find(it => it.motion?.departure) || items.find(it => it.motion),
      // the line at the foot of the screen: null puts the first hint back, '' takes it away
      say: text => {
        clearTimeout(els.how.timer);
        if (text) { els.how.textContent = text; els.how.timer = setTimeout(() => els.how.classList.add('gone'), 5000); }
        els.how.classList.toggle('gone', text === '' || (text === null && moved));
      } });
    AUS.film({ root, traffic, controls, requestDraw });
    $('.ui-start-tour').onclick = welcome.start;
    els.aboutBtn.addEventListener('click', () => { const on = !els.about.classList.contains('open'); els.about.classList.toggle('open', on); els.aboutBtn.setAttribute('aria-expanded', String(on)); });
    window.addEventListener('keydown', (e) => {
      if (dialog.open || welcome.on || e.target === els.input || e.target.tagName === 'SELECT') return;
      if (e.key === '/') { e.preventDefault(); els.input.focus(); }
      else if (e.key === 'Escape') { if (els.about.classList.contains('open')) els.aboutBtn.click(); else deselect(true); }
      else if (e.key === '+' || e.key === '=') zoomBy(-0.6);
      else if (e.key === '-' || e.key === '_') zoomBy(0.6);
    });

    /* ---------- states from the address, for checking ---------- */
    if (traffic && !live && !schedule && ['takeoff', 'taxi', 'landing'].includes(Q.get('scene')) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      queueMicrotask(() => {
        const plane=traffic.replay(Q.get('scene'));
        if(plane) select(movingItems.find(it=>it.motion===plane),{snap:true});
      });
    }
    if (Q.get('pick') && byId[Q.get('pick')]) select(byId[Q.get('pick')], { snap: true });
    else if (schedule && traffic?.next) select(byId['gate-'+traffic.next.gate],{snap:true});
    if (Q.has('q')) { els.input.value = Q.get('q'); els.input.focus(); openSearch(true); }
    const forcedHover = Q.get('hover') && byId[Q.get('hover')];

    /* ---------- every frame ---------- */
    let time = 0;
    function frame(dt, settled) {
      time += dt;
      playback();
      if (seating) {
        // A new mesh, or none, means this aircraft has moved on: put the crown back.
        if (seating.current && (!selected || selected.group !== seating.current.group)) showSeats(false);
        if (seating.update(dt)) requestDraw();
        if (seating.current) ctx.setDeck(seating.deck());
      }
      camera.updateMatrixWorld();
      if (forcedHover) setHover(forcedHover);
      { const az = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z); if (Math.abs(az - needleAt) > 0.004) { needleAt = az; els.compass.querySelector('.needle').style.transform = `rotate(${az.toFixed(3)}rad)`; } }
      drawMap();
      // from near the ground the names stand in front of whatever is between you and the place, so they are put away
      const high = smooth(12, 32, camera.position.y), kept = [];
      const hit = (r) => (q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1];
      for (const pl of places) pl.d = camera.position.distanceTo(tmp.set(pl.x, pl.y, pl.z));
      for (const pl of places.slice().sort((a, b) => a.d - b.d)) {
        let a = smooth(pl.near * 0.6, pl.near, pl.d) * (1 - smooth(pl.far * 0.7, pl.far, pl.d)) * high;
        if (a > 0.02) {
          const s = screenOf(pl.x, pl.y, pl.z);
          if (s) { const w = pl.w || 170, h = pl.h || 64, r = [s[0] - w / 2 - 6, s[1] - h - 4, s[0] + w / 2 + 6, s[1] + 4], on = hit(r); if (kept.some(on) || zones.some(on)) a = 0; else kept.push(r); }
        }
        placeLabel(pl.el, pl.x, pl.y, pl.z, a, true);
      }
      // gate numbers give way to the names and to nearer gates, so they never stack
      for (const g of gates) g.d = camera.position.distanceTo(tmp.set(g.x, 14, g.z));
      for (const g of gates.slice().sort((a, b) => a.d - b.d)) {
        let a = (1 - smooth(380, 560, g.d)) * smooth(15, 30, g.d) * high * (selected && selected.gate === g.ref ? 0 : 1);
        if (a > 0.02) {
          const s = screenOf(g.x, 14, g.z);
          if (s) { const r = [s[0] - 15, s[1] - 12, s[0] + 15, s[1] + 12], on = hit(r); if (kept.some(on) || zones.some(on)) a = 0; else kept.push(r); }
        }
        placeLabel(g.el, g.x, 14, g.z, a, false);
      }
      positionTag();
      if (ring.visible) ringMat.opacity = settled ? 0.85 : 0.75 + 0.2 * Math.sin(time * 2.4);
      if (settled || (capAt -= dt) <= 0) { capAt = 0.25; caption(); }
    }
    function positionTag() {
      const spot = seating?.current && (seatHover || seating.current.chosen);
      if (spot) {
        const mine = spot === seating.current.chosen, id = mine ? mySeats.get(seating.current.group)?.id || spot.id : spot.id;
        const p = seating.point(spot), s = screenOf(p.x, p.y, p.z);
        els.seatTag.textContent = mine ? 'Your seat · ' + id : `${id} · ${spot.place}`;
        els.seatTag.style.display = s ? 'block' : 'none';
        els.seatTag.classList.toggle('mine', mine);
        if (s) els.seatTag.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`;
      } else els.seatTag.style.display = 'none';
      const tagFor = hovered && hovered !== selected ? hovered : null;
      if (tagFor) {
        const s = screenOf(tagFor.center.x, tagFor.box.max.y + 1.5, tagFor.center.z);
        els.tag.style.display = s ? 'flex' : 'none';
        if (s) els.tag.style.transform = `translate(${s[0]}px, ${s[1]}px) translate(-50%, -100%)`;
      } else els.tag.style.display = 'none';
    }
    caption();
    return { frame, drawMap, track, updateReports, notice, depart, arrive, parked, retire, select: (id) => byId[id] && select(byId[id]), items, places };
  }

  AUS.ui = { mount };
})();
