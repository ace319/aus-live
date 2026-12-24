/* The Airbus A320 family with CFM56 engines and sharklets. The A320 was measured from a side-on photograph of the
   real aircraft (ref-a320/aa-a320-n103us.jpg, American N103US, 41.0 pixels per meter, taken from about 4 degrees
   above the centerline, which is corrected for). The wing and tailplane plan and the nose plan come from a
   photograph taken from directly below (ref-a320/a320-planform-ec-hyc.jpg). N103US has wingtip fences, so the
   sharklets are built to the published height and span and shaped from photographs of other A320s. The A319 and
   A321 are the same airframe with body plugs removed or added ahead of and behind the wing. */
(function () {
  const A = window.Aircraft;

  /* American, traced from N103US (the A320 the body was measured on) and two A319s: silver-grey all over, the
     title in slate across the forward body with the windows showing through it, the two-piece eagle mark ahead of
     it, and the striped flag on the fin that carries on down the rear body between the lines of the fin's edges. */
  function american() {
    const SILVER = '#a6aeb7', SLATE = '#2c4056', RED = '#d3222b', BODY_RED = '#c1141d', BLUE = '#2a7fd6', NAVY = '#0e3f86', MID = '#1c66bd';
    const PALE = ['#f3f4f5', '#dadee2', '#c0c6cc'];   // each light stripe fades from white to grey
    const Y0 = 1.6, Y1 = 7.95;                        // the fin these heights were measured on
    const hf = (y) => (y - Y0) / (Y1 - Y0);
    // the fin's leading and trailing edge lines carried down onto the body, as stations back from the tail end
    const lead = (y, L) => L - 7.51 - 0.72 * (2 - y);
    const trail = (y, L) => L - 2.2 - 0.256 * (2 - y);
    const band = (p, side, y1, y0, col) => p.region(side, [[lead(y1, p.L), y1], [trail(y1, p.L), y1], [trail(y0, p.L), y0], [lead(y0, p.L), y0]], col);
    const pale = (p, side, y1, y0) => PALE.forEach((c, i) => band(p, side, y1 - (y1 - y0) * i / 3, y1 - (y1 - y0) * (i + 1) / 3, c));
    return {
      label: 'American', base: SILVER, dorsal: PALE[1], belly: '#98a0a9',
      body(p) {
        for (const side of [1, -1]) {
          band(p, side, 2.4, 1.28, BODY_RED);
          pale(p, side, 1.28, 0.65);
          band(p, side, 0.65, -0.23, BODY_RED);
          pale(p, side, -0.23, -0.85);
          // painted before the windows, so the row of glass shows through the letters as it does on the aircraft
          p.text(side, 12.55, -0.05, 'American', 1.4, SLATE, { weight: 600 });
          // the eagle: a blue blade above, a red one below, and the pale head between them, beak forward
          p.region(side, [[7.71, 1.6], [7.34, 1.6], [6.76, 1.03], [7.22, 1.05]], BLUE);
          p.region(side, [[7.2, 1.0], [6.8, 0.98], [6.3, 0.8], [6.15, 0.62], [6.45, 0.78], [6.9, 0.86]], '#e9ecef');
          p.region(side, [[6.94, 0.6], [6.86, 0.74], [6.66, 0.8], [5.86, -0.06], [6.64, -0.06], [6.94, 0.3]], BODY_RED);
        }
      },
      titles(p) {
        for (const side of [1, -1]) p.text(side, p.tail(10.55), -0.08, p.spec.registration || 'N320AU', 0.3, '#1d2733', { step: 0.2 });
      },
      fin(p) {
        p.fill(PALE[0]);
        // rear half: red and pale stripes; the lowest red one is the top of the stripe that crosses the body
        const reds = [[Y0, 1.99], [2.78, 3.54], [4.3, 5.07], [5.86, 6.62], [7.38, Y1]];
        reds.forEach(([a, b], i) => {
          p.polyN(RED, [[i ? 0.5 : 0, hf(a)], [1, hf(a)], [1, hf(b)], [i ? 0.5 : 0, hf(b)]]);
          if (i) { const lo = reds[i - 1][1]; PALE.forEach((c, k) => p.polyN(c, [[k === 0 || i > 1 ? 0.5 : 0, hf(a - (a - lo) * k / 3)], [1, hf(a - (a - lo) * k / 3)], [1, hf(a - (a - lo) * (k + 1) / 3)], [i > 1 ? 0.5 : 0, hf(a - (a - lo) * (k + 1) / 3)]])); }
        });
        // front half: seven blue stripes, each darker through the middle, with white between
        for (const [a, b] of [[2.72, 3.33], [3.48, 4.12], [4.27, 4.88], [5.04, 5.68], [5.83, 6.44], [6.59, 7.2], [7.41, Y1]]) {
          [[1, 0.7, BLUE], [0.7, 0.3, NAVY], [0.3, 0, MID]].forEach(([t1, t0, c]) => p.polyN(c, [[0, hf(a + (b - a) * t0)], [0.5, hf(a + (b - a) * t0)], [0.5, hf(a + (b - a) * t1)], [0, hf(a + (b - a) * t1)]]));
        }
        p.leadingEdge('#d9dde1');
      },
    };
  }

  const a320 = {
    name: 'Airbus A320-200', family: 'A320', registration: 'N320AU',
    length: 37.57, origin: 16.5, ground: -3.84,
    body: {
      // a blunt radome whose tip sits well below the centerline, then the steep windshield and the roof above it
      top: [[0, -0.66], [0.05, -0.45], [0.13, -0.36], [0.23, -0.25], [0.33, -0.15], [0.42, -0.06], [0.52, 0.01], [0.62, 0.08], [0.72, 0.13], [0.84, 0.19], [0.96, 0.25], [1.08, 0.3], [1.2, 0.37], [1.33, 0.48], [1.55, 0.69], [1.72, 0.84], [1.94, 1.06], [2.18, 1.27], [2.42, 1.39], [2.67, 1.52], [2.91, 1.6], [3.16, 1.66], [3.4, 1.73], [3.64, 1.78], [4.13, 1.86], [4.62, 1.92], [5.6, 1.99], [6.6, 2.03], [8, 2.07], [30, 2.06], [33, 2.02], [35.35, 1.93], [36.4, 1.66], [37.33, 1.38], [37.57, 1.3]],
      bottom: [[0, -0.66], [0.05, -0.87], [0.13, -1.03], [0.23, -1.14], [0.33, -1.24], [0.42, -1.32], [0.52, -1.36], [0.62, -1.4], [0.72, -1.44], [0.84, -1.49], [0.96, -1.53], [1.2, -1.61], [1.45, -1.68], [1.69, -1.74], [1.94, -1.79], [2.18, -1.83], [2.42, -1.86], [2.67, -1.89], [2.91, -1.92], [3.16, -1.94], [3.4, -1.97], [3.64, -1.98], [4.13, -2.01], [4.62, -2.04], [6, -2.07], [23.6, -2.07], [24.1, -2.05], [25.1, -2.0], [26.1, -1.91], [27.06, -1.78], [28.03, -1.57], [29.0, -1.4], [29.99, -1.19], [30.96, -1.0], [31.94, -0.79], [33.16, -0.57], [34.38, -0.24], [34.98, -0.05], [35.6, 0.12], [36.2, 0.34], [36.81, 0.57], [37.57, 0.76]],
      half: [[0, 0.03], [0.05, 0.26], [0.12, 0.4], [0.21, 0.5], [0.33, 0.63], [0.46, 0.76], [0.66, 0.92], [0.88, 1.06], [1.3, 1.28], [1.71, 1.44], [2.55, 1.67], [3.39, 1.8], [4.22, 1.89], [5.06, 1.94], [5.9, 1.97], [7, 1.975], [26.8, 1.975], [28, 1.87], [29.3, 1.68], [31, 1.43], [32.4, 1.23], [34, 1.02], [35.45, 0.78], [36.57, 0.46], [37.1, 0.31], [37.57, 0.2]],
    },
    wing: { stations: [
      { z: 0, s: 11.62, c: 7.72, t: 0.14, y: -1.13 },
      { z: 1.975, s: 12.63, c: 6.71, t: 0.135, y: -0.96 },
      { z: 6.63, s: 15.02, c: 4.32, t: 0.12, y: -0.57 },     // the kink: the trailing edge is unswept inboard of here
      { z: 11.5, s: 17.52, c: 3.01, t: 0.11, y: -0.16 },
      { z: 15.9, s: 19.78, c: 1.83, t: 0.1, y: 0.21 },
      // sharklet: 2.44 m tall and narrow, leaning back, taking the span to 35.8 m (edges from the A321 photograph)
      { z: 16.6, s: 20.14, c: 1.64, t: 0.1, y: 0.27, roll: 8 },
      { z: 17.15, s: 20.55, c: 1.35, t: 0.1, y: 0.38, roll: 30, camber: 0.5 },
      { z: 17.5, s: 21.1, c: 0.92, t: 0.1, y: 0.6, roll: 55, camber: 0.3 },
      { z: 17.68, s: 21.5, c: 0.7, t: 0.1, y: 0.9, roll: 72, camber: 0 },
      { z: 17.82, s: 22.15, c: 0.5, t: 0.1, y: 1.76, roll: 80, camber: 0 },
      { z: 17.95, s: 22.9, c: 0.3, t: 0.1, y: 2.73, roll: 83, camber: 0 },
    ] },
    wingPaint: { boxTo: 0.82, flaps: [[0.1, 0.33], [0.34, 0.67]], aileron: [0.68, 0.82], spoilers: [[0.2, 0.32], [0.36, 0.43], [0.44, 0.51], [0.52, 0.59], [0.6, 0.66]], wingletFrom: 0.85 },
    canoes: [[4.9, 3.4], [8.6, 3.4], [12.1, 2.8]],
    stabilizer: [
      { z: 0, s: 31.55, c: 3.75, t: 0.095, y: 0.82, camber: 0 },
      { z: 6.22, s: 35.41, c: 1.15, t: 0.09, y: 1.42, camber: 0 },
    ],
    // taller and more upright than the 737's, with a small fillet at the foot of the leading edge and no long dorsal
    fin: [
      { z: 0, s: 29.73, c: 5.54, t: 0.095, y: 1.6, roll: 90, camber: 0 },
      { z: 0, s: 34.93, c: 1.97, t: 0.09, y: 7.95, roll: 90, camber: 0 },
    ],
    dorsal: [
      { z: 0, s: 28.9, c: 2.3, t: 0.04, y: 1.9, roll: 90, camber: 0 },
      { z: 0, s: 30.5, c: 0.5, t: 0.1, y: 2.66, roll: 90, camber: 0 },
    ],
    fairing: { s: 16.2, y: -1.55, scale: [5.6, 0.78, 2.3] },
    // CFM56-5B: a round cowl whose rear edge sits under the wing's leading edge
    engines: [{ s: 13.35, y: -2.13, z: 5.75, d: 2.2, len: 3.42, pylon: { at: [-0.7, 1.12, 0], size: [3.9, 0.72, 0.32], tilt: -0.06 } }],
    gear: [
      { s: 5.1, z: 0, top: -1.85, r: 0.38, w: 0.22, gap: 0.25, strut: 0.08 },
      { s: 17.74, z: 3.795, top: -0.95, r: 0.585, w: 0.43, gap: 0.465, strut: 0.14 },
    ],
    windows: [{ from: 6.03, to: 27.5, pitch: 0.5334, y0: 0.44, y1: 0.76, w: 0.23 }],
    doors: [[4.63, 0.81, -0.33, 1.52], [29.17, 0.81, -0.33, 1.52]],
    exits: [{ s: 14.18, w: 0.51, y0: -0.02, y1: 1.0 }, { s: 15.01, w: 0.51, y0: -0.02, y1: 1.0 }],
    // the windshield is a low band round the nose under a steep roof; then the pointed side pane and the last pane
    // with its upper rear corner cut off
    cockpit: [
      [[1.33, 'crown'], [1.72, 'crown'], [2.0, 0.93], [2.13, 0.96], [1.88, 0.54], [1.8, 0.52], [1.65, 0.5], [1.5, 0.49], [1.38, 0.48]],
      [[2.58, 0.94], [2.24, 0.93], [1.97, 0.53], [2.27, 0.42], [2.56, 0.41]],
      [[3.15, 0.8], [3.03, 0.92], [2.72, 0.92], [2.71, 0.38], [3.1, 0.37], [3.15, 0.43]],
    ],
    joints: [0.94, 6.0, 10.2, 14.0, 19.5, 24.0, 28.5, 32.5],
    lights: [[0x7dffb0, 20.75, 0.42, 17.2], [0xff5a4d, 20.75, 0.42, -17.2], [0xff3b30, 15.0, 2.1, 0, 0.08], [0xff3b30, 19.5, -2.36, 0, 0.08]],
    antennas: [[5.6, 2.0, 1], [21.9, 2.07, 1], [9.0, -2.07, -1]],
    marks: { titleS: 9.3, titleY: 1.0, titleCap: 0.5, regFromTail: 9.6, regY: 0.95, bellyY: -1.57 },
    liveries: { american: american(), delta: A.liveries.delta(), united: A.liveries.united(), house: A.liveries.house() },
  };

  // A319: 1.60 m (three frames) shorter ahead of the wing and 2.13 m (four frames) shorter behind it, one overwing
  // exit a side
  const a319 = A.stretch(A.stretch(a320, 24.0, -2.13), 10.2, -1.6);
  Object.assign(a319, { name: 'Airbus A319', registration: 'N319AU', exits: [Object.assign({}, a319.exits[0], { s: a319.exits[0].s + 0.42 })], joints: [0.94, 6.0, 8.6, 12.4, 17.9, 21.9, 24.8, 28.8] });

  // A321: 4.27 m longer ahead of the wing and 2.67 m longer behind it, four doors a side and no overwing exits
  const a321 = A.stretch(A.stretch(a320, 24.0, 2.67), 10.2, 4.27);
  Object.assign(a321, { name: 'Airbus A321', registration: 'N321AU', exits: [], joints: [0.94, 6.0, 10.2, 14.5, 18.3, 23.8, 28.3, 30.9, 35.4, 39.4] });
  // the two middle doors, just ahead of and just behind the wing, are from a side-on photograph of N151AN
  a321.doors.splice(1, 0, [13.5, 0.76, -0.33, 1.3], [24.42, 0.76, -0.33, 1.3]);

  for (const t of [a319, a321]) t.liveries = { american: american(), delta: A.liveries.delta(), house: A.liveries.house() };

  Object.assign(window.FLEET, { a320, a319, a321 });
})();
