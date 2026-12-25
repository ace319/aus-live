/* Full-size pickup. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 5.885, W: 2.029, H: 1.945, XF: 1.96, XR: -1.733, R: 0.415, TW: 0.27, sill: 0.38, cf: 0.42, cr: 0.16, ef: 3.6, er: 6, crown: 0.045,
    edge: [[-2.94, 1.34], [-0.9, 1.32], [0.9, 1.29], [1.6, 1.28], [2.4, 1.23], [2.94, 1.14]],
    nose: [[0, 0.1], [0.25, 0], [0.8, 0.02], [1, 0.08]], tail: [[0, 0.04], [0.2, 0], [1, 0.02]], side: [[0, 0.06], [0.14, 0.02], [0.5, 0], [0.8, 0.01], [1, 0.05]],
    cab: { b: [-1.0, 1.5], t: [-0.86, 0.78], w: [0.93, 0.72], roof: [[-0.86, 0.05], [0, 0], [0.4, 0], [0.78, 0.04]], posts: [[-0.02, 0.08]], cp: -0.92, kr: 0.2 },
    opt: {
      bed: [-2.84, -1.06, 0.86], mids: [-0.6, 0.4], skirt: true,
      lamps: [['head', 1.12, 1.51, 0.66, 0.88], ['tail', -1.6, -1.04, 0.44, 0.9], ['grilleBar', 1.54, 2, 0.34, 0.88], ['chrome', 1.3, 2, 0.02, 0.22], ['chrome', -2, -1.1, 0.02, 0.2]],
      seams: [1.22, 0.26, -0.8, -1.05], handles: [[0.36, 0.84], [-0.66, 0.84]], rim: 'rimT', mirrorSize: 1.35, plate: 0.3,
    },
  };
  AUS.carDesigns['pickup-full'] = {
    name: 'Full-size pickup', class: 'pickup',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.75, ground: 0.21 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Ford F-150, 14th generation (2021 on), SuperCrew with the 5.5 ft box. Infobox of Wikipedia "Ford F-Series (fourteenth generation)" (fetched via the API): SuperCrew wheelbase 145.4 in (3693 mm), length 231.7 in (5885 mm), width 79.9 in (2029 mm), height 75.6 to 77.6 in (1920 to 1971 mm; 1.945 m used). Track 1.75 m, 275/65R18 tire (0.83 m), ground clearance 0.21 m and the overhangs (front about 0.98 m) are not in the infobox: manufacturer figures from memory, unverified. Heights of hood, beltline and bed rail read from Wikimedia Commons photographs of the 2021 SuperCrew (Timberland, Tisseur, Lariat, Canteen), all well off square, so good to about 5 cm only.',
  };
})();
