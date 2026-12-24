/* The Boeing 737 family. The 737-800 was measured from a side-on photograph of the real aircraft
   (plane/reference/delta-737-800-side.jpg); the other lengths are the same airframe with body plugs added or
   removed ahead of and behind the wing, which is how Boeing builds them. */
(function () {
  const A = window.Aircraft;

  /* Southwest, traced from two photographs of 737 MAX 8s on approach (ref-max): bold blue all over, the title in
     white across the forward body with the windows showing through it, and the yellow, red and blue sweep that
     rises from the belly behind the wing, crosses the rear body and runs up the tail. */
  function southwest() {
    const BLUE = '#1c2fa6', RED = '#d81b2b', YELLOW = '#fbb614', SILVER = '#cfd2d6';
    // where each edge of the sweep crosses a given height, as a station measured back from the tail end
    const front = (y, L) => L - 6.42 - 0.95 * (2 - y) - 0.32 * (2 - y) * (2 - y);
    const rear = (y, L) => L - 7.72 + 1.9 * (y + 1.6);
    const band = (p, side, a, b, col) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const y = -2.3 + i * 0.33; pts.push([a(y), y]); }
      for (let i = 14; i >= 0; i--) { const y = -2.3 + i * 0.33; pts.push([b(y), y]); }
      p.region(side, pts, col);
    };
    return {
      label: 'Southwest', base: BLUE, cowl: BLUE, belly: BLUE, dorsal: BLUE, winglet: YELLOW,
      body(p) {
        const L = p.L;
        for (const side of [1, -1]) {
          band(p, side, (y) => front(y, L), (y) => front(y, L) + 1.35, YELLOW);
          band(p, side, (y) => front(y, L) + 1.35, (y) => front(y, L) + 1.5, SILVER);
          band(p, side, (y) => front(y, L) + 1.5, (y) => Math.max(front(y, L) + 1.5, rear(y, L)), RED);
          band(p, side, (y) => Math.max(front(y, L) + 1.5, rear(y, L)), (y) => Math.max(front(y, L) + 1.5, rear(y, L)) + 0.15, SILVER);
          // painted before the windows, so the row of glass shows through the letters as it does on the aircraft
          p.text(side, 10.6, -0.28, 'Southwest', 1.42, '#ffffff', { wide: 1.5, weight: 800 });
        }
      },
      titles(p) {
        for (const side of [1, -1]) p.text(side, p.tail(8.9), 0.9, p.spec.registration || 'N738MX', 0.22, '#ffffff', { step: 0.19 });
      },
      fin(p) {
        p.fill(RED);
        p.polyN(YELLOW, [[0, 0], [0.3, 0], [0.44, 1], [0, 1]]);
        p.polyN(SILVER, [[0.3, 0], [0.335, 0], [0.475, 1], [0.44, 1]]);
        p.polyN(SILVER, [[0.6, 0], [0.64, 0], [1, 0.47], [1, 0.42]]);
        p.polyN(BLUE, [[0.64, 0], [1, 0], [1, 0.42]]);
      },
    };
  }
  const b738 = {
    name: 'Boeing 737-800', family: '737', registration: 'N738AU',
    length: 38.02, origin: 17.5, ground: -3.36,
    body: {
      top: [[0, -0.56], [0.14, -0.4], [0.35, -0.25], [0.59, -0.1], [0.9, 0.08], [1.2, 0.25], [1.5, 0.48], [1.88, 0.77], [2.27, 0.99], [2.83, 1.24], [3.6, 1.5], [4.85, 1.78], [6.3, 1.93], [8, 2.005], [26, 2.005], [30, 1.97], [33.5, 1.87], [36.3, 1.66], [38.02, 1.36]],
      bottom: [[0, -0.6], [0.14, -0.91], [0.35, -1.13], [0.59, -1.31], [0.9, -1.45], [1.2, -1.56], [1.7, -1.67], [2.83, -1.78], [3.95, -1.87], [6, -1.97], [8, -2.005], [24.3, -2.005], [26.2, -1.88], [28.3, -1.45], [30.8, -0.72], [33.5, 0], [36.3, 0.66], [38.02, 1.02]],
      half: [[0, 0.02], [0.14, 0.27], [0.35, 0.45], [0.59, 0.62], [0.9, 0.8], [1.2, 0.95], [1.7, 1.15], [2.83, 1.48], [3.95, 1.7], [5.2, 1.82], [6.6, 1.88], [24.3, 1.88], [27.3, 1.74], [30.3, 1.42], [33.3, 0.98], [36.3, 0.5], [38.02, 0.15]],
    },
    wing: { stations: [
      { z: 0, s: 14.1, c: 7.9, t: 0.135, y: -1.32 },
      { z: 1.9, s: 15.1, c: 6.95, t: 0.13, y: -1.12 },
      { z: 5.75, s: 17.15, c: 4.6, t: 0.118, y: -0.72 },
      { z: 11, s: 19.9, c: 3.05, t: 0.108, y: -0.17 },
      { z: 15.2, s: 22.1, c: 2.0, t: 0.1, y: 0.27 },
      // blended winglet: the section rolls up from flat to nearly vertical
      { z: 16.35, s: 22.7, c: 1.72, t: 0.1, y: 0.4, roll: 6 },
      { z: 16.95, s: 23.1, c: 1.58, t: 0.1, y: 0.53, roll: 24, camber: 0.5 },
      { z: 17.4, s: 23.55, c: 1.42, t: 0.1, y: 0.86, roll: 50, camber: 0.3 },
      { z: 17.68, s: 24.15, c: 1.2, t: 0.1, y: 1.42, roll: 70, camber: 0 },
      { z: 17.82, s: 24.8, c: 0.95, t: 0.1, y: 2.1, roll: 79, camber: 0 },
      { z: 17.9, s: 25.4, c: 0.68, t: 0.1, y: 2.72, roll: 82, camber: 0 },
      { z: 17.94, s: 25.8, c: 0.4, t: 0.1, y: 3.02, roll: 83, camber: 0 },
    ] },
    canoes: [[3.3, 3.4], [7.3, 3.0], [10.9, 2.7]],
    stabilizer: [
      { z: 0, s: 33.5, c: 4.2, t: 0.095, y: 1.2, camber: 0 },
      { z: 3.6, s: 35.85, c: 2.75, t: 0.09, y: 1.64, camber: 0 },
      { z: 7.16, s: 38.15, c: 1.32, t: 0.09, y: 2.07, camber: 0 },
    ],
    fin: [
      { z: 0, s: 30.54, c: 5.78, t: 0.095, y: 1.6, roll: 90, camber: 0 },
      { z: 0, s: 36.5, c: 1.37, t: 0.09, y: 9.1, roll: 90, camber: 0 },
    ],
    dorsal: [
      { z: 0, s: 28.0, c: 5.6, t: 0.03, y: 1.9, roll: 90, camber: 0 },
      { z: 0, s: 30.2, c: 3.3, t: 0.045, y: 2.6, roll: 90, camber: 0 },
      { z: 0, s: 32.1, c: 1.1, t: 0.1, y: 3.5, roll: 90, camber: 0 },
    ],
    fairing: { s: 18.4, y: -1.56, scale: [5.3, 0.8, 2.3] },
    engines: [{ s: 15.8, y: -1.99, z: 4.83, d: 2.14, len: 3.25, flat: 0.84 }],   // CFM56-7B, flattened underneath
    gear: [
      { s: 4.25, z: 0, top: -1.6, r: 0.345, w: 0.21, gap: 0.2, strut: 0.075 },
      { s: 19.85, z: 2.86, top: -1.2, r: 0.565, w: 0.4, gap: 0.43, strut: 0.13 },
    ],
    windows: [{ from: 6.72, to: 30, pitch: 0.508, y0: 0.29, y1: 0.64, w: 0.23 }],
    doors: [[4.31, 0.78, -0.52, 1.19], [31.36, 0.74, -0.35, 1.29]],
    exits: [16.72, 17.66],
    // windshield pane from the base of the screen up to the roof and round to the pillar, then two side panes
    cockpit: [
      [[1.25, 'crown'], [1.9, 'crown'], [1.96, 0.72], [1.9, 0.27], [1.8, 0.27], [1.7, 0.27], [1.6, 0.27], [1.5, 0.27], [1.4, 0.27], [1.3, 0.27]],
      [[2.0, 0.72], [2.58, 0.76], [2.52, 0.29], [1.94, 0.27]],
      [[2.63, 0.76], [3.16, 0.77], [3.14, 0.37], [2.57, 0.29]],
    ],
    joints: [1.2, 5.6, 9.4, 13.4, 17.4, 21.6, 25.8, 29.6, 33.4],
    lights: [[0x7dffb0, 23.4, 0.5, 16.95], [0xff5a4d, 23.4, 0.5, -16.95], [0xff3b30, 15.5, 2.03, 0, 0.08], [0xff3b30, 21.5, -2.42, 0, 0.08]],
    antennas: [[9.5, 2.0, 1], [21, 2.0, 1], [8, -2.0, -1]],
    marks: { titleS: 8.7, titleY: 0.9, titleCap: 0.5, regFromTail: 8.57, regY: 0.86, bellyY: -1.52 },
    liveries: { delta: A.liveries.delta(), southwest: southwest(), house: A.liveries.house() },
  };

  // 737-700: 3.05 m shorter ahead of the wing and 2.79 m shorter behind it, one overwing exit a side
  const b737 = A.stretch(A.stretch(b738, 12.0, -3.05), 21.64, -2.79);
  Object.assign(b737, { name: 'Boeing 737-700', registration: 'N737AU', exits: [b737.exits[0] + 0.45], joints: [1.2, 5.6, 9.4, 13.4, 17.4, 21.6, 25.8, 29.6].map((s) => s * b737.length / 36) });
  // 737-900: 1.37 m longer ahead of the wing and 1.27 m longer behind it, with a door behind the wing
  const b739 = A.stretch(A.stretch(b738, 12.0, 1.37), 26.06, 1.27);
  Object.assign(b739, { name: 'Boeing 737-900', registration: 'N739AU' });
  b739.doors.push([29.3, 0.66, -0.3, 1.15]);

  b737.liveries = { southwest: southwest(), house: A.liveries.house() };
  b739.liveries = { delta: A.liveries.delta(), house: A.liveries.house() };

  /* 737 MAX 8: the same body and wing as the -800 with larger LEAP engines hung further forward and higher, a
     split wingtip with a strake below it, and a tail cone drawn out to a point. The engine position and size are
     from published figures and the two approach photographs, not from a measured side view. */
  const b38m = A.clone(b738);
  Object.assign(b38m, { name: 'Boeing 737 MAX 8', registration: 'N738MX' });
  b38m.engines = [{ s: 15.5, y: -1.86, z: 4.83, d: 2.45, len: 3.75, flat: 0.93 }];
  b38m.body.top[b38m.body.top.length - 1] = [38.02, 1.3];
  b38m.body.bottom[b38m.body.bottom.length - 1] = [38.02, 1.18];
  b38m.body.half[b38m.body.half.length - 1] = [38.02, 0.06];
  b38m.surfaces = [{ material: 'winglet', stations: [
    { z: 16.9, s: 23.35, c: 1.25, t: 0.09, y: 0.5, roll: 110, camber: 0 },
    { z: 17.25, s: 23.8, c: 0.85, t: 0.09, y: -0.05, roll: 118, camber: 0 },
    { z: 17.55, s: 24.3, c: 0.38, t: 0.09, y: -0.55, roll: 122, camber: 0 },
  ] }];
  b38m.liveries = { southwest: southwest(), house: A.liveries.house() };
  // 737 MAX 9: the MAX 8 with the -900's plugs
  const b39m = A.stretch(A.stretch(b38m, 12.0, 1.37), 26.06, 1.27);
  Object.assign(b39m, { name: 'Boeing 737 MAX 9', registration: 'N739MX' });
  b39m.doors.push([29.3, 0.66, -0.3, 1.15]);
  b39m.liveries = { united: A.liveries.united(), house: A.liveries.house('#12315e', '#c9ccd1', 'Invented') };

  Object.assign(window.FLEET, { b738, b38m, b737, b739, b39m });
})();
