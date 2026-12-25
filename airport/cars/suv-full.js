/* Full-size SUV. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 5.352, W: 2.06, H: 1.923, XF: 1.73, XR: -1.341, R: 0.415, TW: 0.27, sill: 0.32, cf: 0.45, cr: 0.32, ef: 3.4, er: 4, crown: 0.04,
    edge: [[-2.68, 1.24], [0.7, 1.21], [1.3, 1.2], [2.1, 1.15], [2.68, 1.06]],
    nose: [[0, 0.1], [0.25, 0], [0.8, 0.02], [1, 0.08]], tail: [[0, 0.12], [0.3, 0], [1, 0.05]],
    cab: { b: [-2.63, 1.22], t: [-2.4, 0.6], w: [0.935, 0.75], roof: [[-2.4, 0.05], [-1, 0], [0.1, 0], [0.6, 0.04]], posts: [[-0.4, -0.31], [0.28, 0.37]], cp: -0.95, kr: 0.2 },
    opt: {
      skirt: true,
      lamps: [['head', 1.16, 1.51, 0.7, 0.86], ['tail', -1.42, -1.04, 0.42, 0.88], ['grilleBar', 1.54, 2, 0.34, 0.84], ['trim', 1.3, 2, 0, 0.16], ['trim', -2, -1.2, 0, 0.18]],
      seams: [1.04, 0.04, -0.93], handles: [[0.16, 0.84], [-0.82, 0.84]], rails: [-2.2, 0.25], mirrorSize: 1.2, plate: 0.5,
    },
  };
  AUS.carDesigns['suv-full'] = {
    name: 'Full-size SUV', class: 'suv',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.745, ground: 0.2 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Chevrolet Tahoe 5th generation (2021 on), English Wikipedia infobox (fetched through the API): wheelbase 120.9 in (3,071 mm), length 210.7 in (5,352 mm), width 81.1 in (2,060 mm), height 75.7 in (1,923 mm). Track about 1.745 m, 275/60R20 tires (0.83 m) and ground clearance about 0.20 m are not in the infobox: estimates. Side outline, hood, beltline, roof, window layout, arches and overhangs measured from the Wikimedia Commons photograph "Moscow, Chevrolet Tahoe (GMTT1UC) May 2026 02.jpg" (square side view, scaled from the wheel diameter), cross-checked with "2021 Chevy Tahoe.jpg" and "Chevrolet Tahoe (GMTT1XX) High Country IMG 3255.jpg".',
  };
})();
