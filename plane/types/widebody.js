/* The two long-haul wide-bodies that fly to Austin, each measured from its own side-on photographs.

   Boeing 787-9 (Lufthansa to Frankfurt). Nose, glass, doors, windows, engine and wheels from a side-on
   photograph of D-ABPM (ref-b787/full2.jpg, 73.8 px per meter, scaled on the 25.83 m wheelbase and checked on the
   24 inch window pitch). Fin, tail cone and the door behind the wing from D-ABPD (ref-b787/full3.jpg).

   Airbus A350-1000 (British Airways to London). Body profile, mask, doors, windows, fin and livery from a
   side-on photograph of G-XWBA on approach (ref-a350/full2.jpg, 62.8 px per meter, scaled on the 6.09 m body
   height and checked on the 32.48 m wheelbase and 25 inch window pitch). That photograph looks about 6 degrees
   from behind, so everything off the centerline was corrected for it and cross-checked against G-XWBF taxiing
   (ref-a350/full.jpg), which also gives the height off the ground, the engine and wing positions, the wingtip
   height and the door behind the wing.

   Half widths come from the published body widths with a nose plan in proportion; wing plans come from the
   published span and area with the leading edge fixed where the photographs show it. */
(function () {
  const A = window.Aircraft;

  /** The bare core nozzle and plug behind the fan cowl, to a measured length (the builder's own is too long for
      these engines). n is the nozzle length behind the cowl's rear edge, pl the plug length behind that. */
  function cores(ctx, n, pl) {
    const V = (r, x) => new ctx.THREE.Vector2(r, x);
    for (const e of ctx.spec.engines) {
      const kr = e.d / 2.14, rear = -1.2 * e.len / 3.25;
      for (const side of [1, -1]) {
        const parts = [
          [V(0.78 * kr, rear + 1.0), V(0.75 * kr, rear + 0.2), V(0.68 * kr, rear - 0.35 * n), V(0.54 * kr, rear - 0.72 * n), V(0.4 * kr, rear - n)],
          [V(0.33 * kr, rear - n + 0.08), V(0.26 * kr, rear - n - 0.3 * pl), V(0.14 * kr, rear - n - 0.7 * pl), V(0, rear - n - pl)],
        ];
        for (const pts of parts) {
          const geo = new ctx.THREE.LatheGeometry(pts, 40);
          geo.rotateZ(-Math.PI / 2);
          ctx.add(geo, ctx.mats.steel).position.set(ctx.X(e.s), e.y, side * e.z);
        }
      }
    }
  }

  /* ------------------------------------------------------------------ Lufthansa */
  function lufthansa() {
    const NAVY = '#05164d', WHITE = '#f6f6f4', SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
    // the crane, traced on the fin of D-ABPM: pixels of ref-b787/g-crane.png, ring center (576, 569), radius 504
    const CRANE = [
      [[155, 478], [385, 452], [385, 485], [175, 497]],
      [[190, 513], [400, 488], [415, 520], [215, 532]],
      [[228, 545], [430, 523], [450, 555], [250, 563]],
      [[262, 580], [465, 558], [480, 598], [285, 598]],
      [[380, 452], [500, 447], [520, 480], [560, 530], [600, 565], [650, 582], [700, 585], [640, 700], [575, 650], [540, 620], [480, 598], [450, 555], [415, 520], [385, 485]],
      [[600, 565], [650, 582], [700, 585], [770, 570], [850, 535], [920, 485], [985, 447], [997, 458], [960, 482], [870, 545], [790, 600], [720, 650], [640, 700], [575, 650]],
      [[640, 700], [560, 730], [480, 755], [400, 772], [340, 782], [318, 748], [400, 738], [480, 718], [540, 690], [575, 650]],
      [[712, 545], [830, 505], [848, 516], [724, 558]],
    ].map((poly) => poly.map(([x, y]) => [(x - 576) / 504, (569 - y) / 504]));   // right and up, in ring radii
    const circle = (r) => Array.from({ length: 48 }, (_, i) => [r * Math.cos(i / 48 * 2 * Math.PI), r * Math.sin(i / 48 * 2 * Math.PI)]);
    return {
      label: 'Lufthansa', base: WHITE, dorsal: WHITE, finColor: NAVY,
      body(p) {
        const L = p.L;
        for (const side of [1, -1]) {
          // the blue of the fin carries on down the rear body along the line of the fin's leading edge
          p.region(side, [[p.tail(16.6), -2.97], [p.tail(11.2), 2.97], [p.tail(11.2), 20], [L, 20], [L, -20], [p.tail(16.6), -20]], NAVY);
          p.region(side, [[p.tail(2.9), 20], [L, 20], [L, -20], [p.tail(2.9), -20]], WHITE);        // white tail cone
          p.region(side, [[p.tail(1.7), 20], [L, 20], [L, -20], [p.tail(1.7), -20]], '#84878d');    // bare metal exhaust
        }
      },
      titles(p) {
        const g = p.g;
        g.font = `700 100px ${SANS}`;
        const wide = 70 * 8.2 / g.measureText('Lufthansa').width;   // the title is 8.2 m long on the aircraft
        for (const side of [1, -1]) {
          p.text(side, 12.03, 1.28, 'Lufthansa', 1.14, NAVY, { font: SANS, weight: 700, wide });
          p.text(side, p.tail(18.74), -0.34, 'D-AAUS', 0.27, NAVY, { font: SANS, weight: 600 });   // invented
          p.onSide(side, p.across(side, p.tail(18.74), -1.42), -0.34, (c) => {   // the two small flags before the registration
            c.fillStyle = '#123f9a'; c.fillRect(-0.42, 0, 0.36, 0.26);
            c.fillStyle = '#16181c'; c.fillRect(0.02, 0.173, 0.38, 0.087);
            c.fillStyle = '#d2202c'; c.fillRect(0.02, 0.087, 0.38, 0.087);
            c.fillStyle = '#e8b930'; c.fillRect(0.02, 0, 0.38, 0.087);
          });
          p.onSide(side, 3.3, -0.26, (c) => {   // the small crane in a ring under the flight deck
            const R = 0.36, f = side > 0 ? 1 : -1;   // the crane always flies toward the nose
            c.strokeStyle = NAVY; c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke();
            c.fillStyle = NAVY;
            for (const poly of CRANE) { c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(f * x * R, y * R) : c.moveTo(f * x * R, y * R))); c.closePath(); c.fill(); }
          });
        }
      },
      fin(p) {
        const S = 57.1, Y = 4.9, R = 1.92;   // ring center and outer radius, measured on both photographs
        const at = ([x, y]) => [S - x * R, Y + y * R];
        p.fill(NAVY);
        p.poly('#e9ebee', [[49.6, 1.6], [50.36, 1.6], [60.86, 12.05], [60.1, 12.05]]);   // unpainted leading edge
        p.poly(WHITE, circle(1).map(at));
        p.poly(NAVY, circle(0.944).map(at));
        for (const poly of CRANE) p.poly(WHITE, poly.map(at));
      },
    };
  }

  /* ------------------------------------------------------------------ British Airways */
  function britishAirways(tripleSeven = false) {
    const NAVY = '#0d1b4f', BLUE = '#17307a', RED = '#e21a2c', WHITE = '#f5f5f3';
    const SERIF = 'Optima, "Palatino Linotype", Palatino, Georgia, serif';
    // fin shapes traced on G-XWBA: pixels of ref-a350/g2-d.png (crop origin 3350, 900 at 0.85; nose tip at 166)
    const T = ([x,y]) => {
      const s = (3350 + x / 0.85 - 166) / 62.8, h = (750 - y / 0.85) / 62.8;
      if (!tripleSeven) return [s,h];
      // Transfer each stripe by its fraction along the fin chord at this height.
      const v = (h-1.6)/(11.19-1.6), u = (s-60.78-9.31*v)/(8.2-5.25*v);
      return [50.14+10.16*v+u*(8.69-6.28*v),1.9+10.45*v];
    };
    return {
      label: 'British Airways', base: WHITE, belly: NAVY, cowl: '#14296c', dorsal: WHITE, finColor: WHITE, winglet: WHITE,
      body(p) {
        const edge = (s) => -1.68 + 0.5 * Math.max(0, 0.5 - s);   // the top of the dark blue underside
        const L = p.L;
        for (const side of [1, -1]) {
          p.below(side, edge, 0, p.tail(9.5), NAVY);
          // the lower red band of the tail runs on over the tail cone, which ends in bare metal
          p.region(side, [[p.tail(2.7), 20], [L, 20], [L, -20], [p.tail(1.9), -20]], RED);
          p.region(side, [[p.tail(0.6), 20], [L, 20], [L, -20], [p.tail(0.6), -20]], '#8f9197');
          // the ribbon behind the flight deck: a long red band over a short blue one, with its grey shadow
          p.region(side, [[5.78, 0.2], [6.11, 0.11], [6.7, 0.24], [7.29, 0.45], [7.62, 0.57], [7.23, 0.55], [6.7, 0.41], [6.11, 0.25]], '#c8cace');
          p.region(side, [[4.65, 1.31], [4.94, 1.61], [5.27, 1.82], [5.78, 1.93], [6.45, 1.96], [8.12, 1.96], [11.2, 1.93], [12.87, 1.86], [11.2, 1.49], [9.8, 1.47], [8.12, 1.43], [6.45, 1.42], [5.6, 1.39], [5.11, 1.34], [4.65, 1.16]], RED);
          p.region(side, [[4.56, 1.0], [4.78, 1.2], [5.11, 1.33], [5.61, 1.03], [6.11, 0.82], [6.7, 0.66], [7.23, 0.55], [6.7, 0.41], [6.11, 0.25], [5.78, 0.21], [5.45, 0.33], [5.11, 0.53], [4.78, 0.79]], BLUE);
        }
      },
      titles(p) {
        const g = p.g;
        g.font = `600 100px ${SERIF}`;
        const wide = 70 * 12.14 / g.measureText('BRITISH AIRWAYS').width;   // the title is 12.1 m long, under the windows
        for (const side of [1, -1]) {
          p.text(side, 14.42, -0.57, 'BRITISH AIRWAYS', 0.99, NAVY, { font: SERIF, weight: 600, wide });
          const reg = p.spec.registration;
          if (reg && reg !== 'PH-BQZ' && reg !== a35k.registration) p.text(side,p.tail(15.3),-0.9,reg,0.3,NAVY,{weight:600});
        }
      },
      fin(p) {
        p.fill(WHITE);
        p.poly(RED, [[895, 172], [960, 140], [1040, 115], [1100, 105], [1185, 99], [1125, 225], [1060, 225], [1000, 240], [930, 262], [870, 275], [790, 280]].map(T));
        p.poly(BLUE, [[765, 330], [830, 345], [900, 335], [960, 312], [1020, 300], [1085, 298], [1040, 410], [1000, 390], [950, 378], [900, 375], [840, 365], [775, 338]].map(T));
        p.poly(RED, [[690, 385], [760, 405], [830, 440], [880, 455], [930, 470], [1000, 505], [985, 527], [950, 520], [900, 502], [830, 482], [760, 468], [700, 450], [645, 428]].map(T));
      },
    };
  }

  if (window.FLEET.b772) window.FLEET.b772.liveries.ba = britishAirways(true);

  /* ------------------------------------------------------------------ Boeing 787-9 */
  const b789 = {
    name: 'Boeing 787-9', family: '787', registration: 'N789AU',
    length: 62.81, origin: 29.0, ground: -4.97,
    body: {
      // measured every 0.1 to 0.5 m back to the constant section at about 10 m; the nose has no step at the glass
      top: [[0, -1.22], [0.08, -1.0], [0.19, -0.79], [0.33, -0.6], [0.46, -0.45], [0.6, -0.32], [0.87, -0.06], [1.14, 0.17], [1.41, 0.4], [1.68, 0.66], [1.95, 0.9], [2.22, 1.13], [2.49, 1.32], [2.76, 1.5], [3.04, 1.65], [3.31, 1.78], [3.85, 2.01], [4.39, 2.19], [4.93, 2.34], [5.47, 2.47], [6.02, 2.58], [6.56, 2.68], [7.64, 2.81], [8.73, 2.91], [9.95, 2.96], [11, 2.97], [50, 2.97], [53, 2.86], [56, 2.45], [59, 1.75], [61.1, 1.13], [62.81, 0.67]],
      bottom: [[0, -1.3], [0.08, -1.6], [0.19, -1.75], [0.33, -1.84], [0.6, -2.01], [1.14, -2.19], [1.68, -2.34], [2.49, -2.47], [3.04, -2.58], [4.39, -2.73], [6.56, -2.92], [9.27, -2.97], [44, -2.97], [47.5, -2.9], [50.5, -2.65], [53.9, -2.15], [57.5, -1.15], [61.1, -0.12], [62.81, 0.27]],
      half: [[0, 0.03], [0.08, 0.3], [0.2, 0.46], [0.55, 0.74], [0.95, 0.98], [1.45, 1.25], [1.95, 1.48], [2.7, 1.78], [4.5, 2.28], [6.3, 2.61], [8.3, 2.8], [10.5, 2.885], [44, 2.885], [48, 2.75], [52, 2.3], [56, 1.6], [59, 1.0], [61.5, 0.5], [62.81, 0.22]],
    },
    wing: { stations: [
      { z: 0, s: 20.6, c: 13.0, t: 0.14, y: -2.05 },
      { z: 2.9, s: 22.5, c: 11.0, t: 0.135, y: -1.6 },
      { z: 9.7, s: 27.0, c: 7.2, t: 0.12, y: -0.55 },
      { z: 18, s: 32.7, c: 4.8, t: 0.105, y: 0.75 },
      { z: 26, s: 38.2, c: 2.7, t: 0.095, y: 2.3 },
      // raked tip: no winglet, the tip sweeps back harder and thins to a point while the wing keeps curving up
      { z: 28.3, s: 40.3, c: 1.9, t: 0.09, y: 2.85, roll: 4 },
      { z: 29.5, s: 41.9, c: 1.2, t: 0.09, y: 3.2, roll: 7, camber: 0.5 },
      { z: 30.06, s: 43.0, c: 0.55, t: 0.09, y: 3.4, roll: 9, camber: 0 },
    ] },
    wingPaint: { wingletFrom: 1 },
    canoes: [[6.2, 4.4], [13.5, 3.8], [20.5, 3.2]],
    stabilizer: [
      { z: 0, s: 52.4, c: 6.4, t: 0.1, y: 0.55, camber: 0 },
      { z: 5, s: 56.4, c: 3.6, t: 0.09, y: 0.95, camber: 0 },
      { z: 9.905, s: 60.3, c: 1.3, t: 0.09, y: 1.35, camber: 0 },
    ],
    fin: [
      { z: 0, s: 50.0, c: 8.4, t: 0.1, y: 1.6, roll: 90, camber: 0 },
      { z: 0, s: 60.5, c: 2.4, t: 0.09, y: 12.05, roll: 90, camber: 0 },
    ],
    dorsal: [   // the small fillet at the foot of the fin's leading edge
      { z: 0, s: 49.4, c: 3.6, t: 0.04, y: 2.85, roll: 90, camber: 0 },
      { z: 0, s: 50.4, c: 2.6, t: 0.06, y: 3.3, roll: 90, camber: 0 },
      { z: 0, s: 51.5, c: 1.1, t: 0.1, y: 3.9, roll: 90, camber: 0 },
    ],
    fairing: { s: 29.5, y: -2.2, scale: [10.4, 1.2, 3.3] },
    // GEnx-1B: round cowl 3.6 m across, lip at station 20.5, rear edge at 26.05 (the sawtooth edge is left out)
    engines: [{ s: 24.0, y: -2.25, z: 9.7, d: 3.6, len: 5.55, core: false, pylon: { at: [-1.5, 1.45, 0], size: [6.0, 0.6, 0.38] } }],
    gear: [
      { s: 5.41, z: 0, top: -2.6, r: 0.51, w: 0.38, gap: 0.36, strut: 0.11 },
      { s: 31.24, z: 4.9, top: -1.7, r: 0.635, w: 0.5, gap: 0.66, strut: 0.19, axles: 2, axleGap: 1.46 },
    ],
    // windows 0.27 by 0.47 m on a 0.61 m pitch, centered 0.75 m above the centerline
    windows: [
      { from: 7.95, to: 16.9, pitch: 0.6096, y0: 0.52, y1: 0.98, w: 0.27 },
      { from: 20.75, to: 33.5, pitch: 0.6096, y0: 0.52, y1: 0.98, w: 0.27 },
      { from: 35.75, to: 44.95, pitch: 0.6096, y0: 0.52, y1: 0.98, w: 0.27 },
      { from: 45.85, to: 47.6, pitch: 0.66, y0: 0.52, y1: 0.98, w: 0.27 },
    ],
    doors: [[5.5, 1.15, -0.3, 1.63], [17.7, 1.15, -0.3, 1.63], [33.78, 1.15, -0.3, 1.63], [48.95, 1.15, -0.3, 1.63]],
    exits: [],
    // four panes: a windshield that wraps to the centerline and one large side pane, each side
    cockpit: [
      [[1.3, 'crown'], [2.26, 'crown'], [2.59, 1.09], [1.73, 0.49], [1.46, 0.47]],
      [[2.76, 1.06], [3.18, 1.05], [3.27, 0.96], [3.29, 0.59], [2.9, 0.41], [2.28, 0.47], [2.21, 0.52]],
    ],
    joints: [1.18, 7.2, 13.5, 19.6, 26, 34.6, 40.5, 46.5, 52, 57.5],
    lights: [[0x7dffb0, 42.4, 3.1, 29.5], [0xff5a4d, 42.4, 3.1, -29.5], [0xff3b30, 25, 3.0, 0, 0.1], [0xff3b30, 30.5, -3.42, 0, 0.1]],
    antennas: [[14, 2.97, 1], [31, 2.97, 1], [17, -2.97, -1]],
    marks: { titleS: 12.0, titleY: 1.28, titleCap: 0.9, regFromTail: 18.74, regY: -0.34, bellyY: -2.1 },
    liveries: { lufthansa: lufthansa(), house: A.liveries.house() },
    extras(ctx) { cores(ctx, 1.4, 1.3); },
  };

  /* ------------------------------------------------------------------ Airbus A350-1000 */
  const a35k = {
    name: 'Airbus A350-1000', family: 'A350', registration: 'N35KAU',
    length: 71.8, origin: 34.0, ground: -5.45,
    body: {
      // the top line steepens at 1.8 to 2.1 m, where the windshield starts: the gentle step of the Airbus nose
      top: [[0, -1.4], [0.03, -1.29], [0.1, -1.15], [0.22, -1.04], [0.35, -0.88], [0.54, -0.7], [0.8, -0.48], [1.05, -0.27], [1.31, -0.05], [1.5, 0.11], [1.82, 0.4], [2.13, 0.8], [2.45, 1.04], [2.77, 1.24], [3.09, 1.52], [3.41, 1.75], [3.73, 1.93], [4.04, 2.07], [4.36, 2.2], [4.68, 2.31], [5.0, 2.4], [5.32, 2.48], [5.96, 2.63], [6.59, 2.72], [7.55, 2.85], [8.5, 2.95], [10.1, 3.01], [11.7, 3.045], [40, 3.045], [50, 3.0], [56.3, 2.9], [59.5, 2.77], [61.05, 2.68], [64, 2.52], [67, 2.28], [69, 2.09], [70.6, 1.67], [71.8, 1.54]],
      bottom: [[0, -1.46], [0.03, -1.58], [0.1, -1.69], [0.22, -1.83], [0.35, -1.93], [0.48, -2.01], [0.67, -2.12], [0.86, -2.21], [1.18, -2.36], [1.5, -2.47], [1.82, -2.56], [2.13, -2.64], [2.45, -2.71], [2.77, -2.77], [3.09, -2.82], [3.41, -2.87], [5.32, -3.045], [53.1, -3.045], [54.7, -2.89], [56.3, -2.69], [57.9, -2.4], [59.5, -2.07], [61.05, -1.74], [62.6, -1.38], [64.2, -1.01], [65.8, -0.64], [67.4, -0.24], [69, 0.15], [70.6, 0.55], [71.8, 0.8]],
      half: [[0, 0.03], [0.1, 0.27], [0.25, 0.42], [0.5, 0.62], [0.9, 0.88], [1.4, 1.15], [2, 1.42], [2.8, 1.72], [3.8, 2.03], [5, 2.33], [6.5, 2.62], [8.2, 2.84], [10, 2.95], [11.7, 2.98], [50, 2.98], [54, 2.9], [58, 2.6], [62, 2.05], [66, 1.35], [69, 0.8], [71.8, 0.35]],
    },
    wing: { stations: [
      { z: 0, s: 25.05, c: 16.0, t: 0.13, y: -2.1 },
      { z: 3.0, s: 27.15, c: 13.85, t: 0.13, y: -1.75 },
      { z: 10.5, s: 32.4, c: 8.4, t: 0.12, y: -0.9 },
      { z: 20, s: 39.05, c: 5.6, t: 0.105, y: 0.15 },
      { z: 28.5, s: 45.0, c: 3.0, t: 0.095, y: 1.1 },
      // the blade tip: the section rolls up and sweeps back in one curve, ending 3.6 m above the centerline
      { z: 30.2, s: 46.4, c: 2.45, t: 0.09, y: 1.33, roll: 10 },
      { z: 31.3, s: 47.45, c: 1.95, t: 0.09, y: 1.68, roll: 28, camber: 0.5 },
      { z: 31.95, s: 48.3, c: 1.5, t: 0.09, y: 2.2, roll: 52, camber: 0.3 },
      { z: 32.28, s: 49.0, c: 1.05, t: 0.09, y: 2.9, roll: 70, camber: 0 },
      { z: 32.375, s: 49.65, c: 0.55, t: 0.09, y: 3.6, roll: 80, camber: 0 },
    ] },
    wingPaint: { wingletFrom: 0.84 },
    canoes: [[6.5, 5.0], [13.5, 4.2], [19.5, 3.6], [24.5, 3.0]],
    stabilizer: [
      { z: 0, s: 63.3, c: 7.2, t: 0.1, y: 0.8, camber: 0 },
      { z: 5, s: 67.8, c: 4.2, t: 0.09, y: 1.3, camber: 0 },
      { z: 9.365, s: 71.7, c: 1.9, t: 0.09, y: 1.75, camber: 0 },
    ],
    fin: [
      { z: 0, s: 60.78, c: 8.2, t: 0.1, y: 1.6, roll: 90, camber: 0 },
      { z: 0, s: 70.09, c: 2.95, t: 0.09, y: 11.19, roll: 90, camber: 0 },
    ],
    dorsal: [   // the small fillet at the foot of the fin's leading edge
      { z: 0, s: 60.3, c: 3.4, t: 0.04, y: 2.6, roll: 90, camber: 0 },
      { z: 0, s: 61.2, c: 2.4, t: 0.06, y: 3.05, roll: 90, camber: 0 },
      { z: 0, s: 62.3, c: 1.0, t: 0.1, y: 3.6, roll: 90, camber: 0 },
    ],
    fairing: { s: 34.8, y: -2.3, scale: [10.6, 1.2, 3.45] },
    // Trent XWB-97: cowl 3.9 m across, lip at station 26.1, rear edge at 32.25, just ahead of the wing's leading edge
    engines: [{ s: 30.0, y: -2.8, z: 10.5, d: 3.9, len: 6.15, core: false, pylon: { at: [-1.6, 1.72, 0], size: [5.6, 0.7, 0.42] } }],
    gear: [
      { s: 4.55, z: 0, top: -2.9, r: 0.525, w: 0.4, gap: 0.38, strut: 0.12 },
      { s: 37.03, z: 5.365, top: -1.9, r: 0.635, w: 0.5, gap: 0.7, strut: 0.2, axles: 3, axleGap: 1.42 },
    ],
    // windows 0.26 by 0.4 m on a 0.64 m pitch, centered 0.95 m above the centerline
    windows: [
      { from: 9.7, to: 21.55, pitch: 0.64, y0: 0.75, y1: 1.15, w: 0.26 },
      { from: 24.95, to: 41.85, pitch: 0.64, y0: 0.75, y1: 1.15, w: 0.26 },
      { from: 43.6, to: 57.95, pitch: 0.64, y0: 0.75, y1: 1.15, w: 0.26 },
    ],
    doors: [[6.45, 1.1, -0.25, 1.85], [22.95, 1.1, -0.25, 1.85], [42.15, 1.1, -0.25, 1.85], [58.65, 1.1, -0.25, 1.85]],
    exits: [],
    // the black mask: six panes read as one dark shape that wraps over the nose and ends in a point at each side
    cockpit: [
      [[1.66, 'crown'], [2.7, 'crown'], [3.1, 1.26], [3.56, 1.21], [3.85, 1.02], [3.95, 0.78], [3.85, 0.56], [3.43, 0.44], [2.93, 0.46], [2.51, 0.54], [2.01, 0.48], [1.78, 0.33]],
    ],
    joints: [1.3, 8.3, 15, 22.2, 29, 36, 44.6, 51.5, 58.2, 64.5],
    lights: [[0x7dffb0, 46.8, 1.35, 30.0], [0xff5a4d, 46.8, 1.35, -30.0], [0xff3b30, 30, 3.08, 0, 0.1], [0xff3b30, 36, -3.55, 0, 0.1]],
    antennas: [[16, 3.045, 1], [37, 3.045, 1], [20, -3.045, -1]],
    marks: { titleS: 14.4, titleY: 1.55, titleCap: 0.9, regFromTail: 15.3, regY: -0.9, bellyY: -1.68 },
    liveries: { ba: britishAirways(), house: A.liveries.house() },
    extras(ctx) { cores(ctx, 1.1, 0.9); },
  };

  Object.assign(window.FLEET, { b789, a35k });
})();
