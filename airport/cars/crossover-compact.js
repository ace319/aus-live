/* Compact crossover. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 4.6, W: 1.855, H: 1.685, XF: 1.4, XR: -1.29, R: 0.35, TW: 0.23, sill: 0.27, cf: 0.62, cr: 0.42,
    edge: [[-2.3, 1.12], [-1.6, 1.14], [0.4, 1.06], [1.1, 1.04], [1.75, 0.98], [2.3, 0.86]],
    nose: [[0, 0.12], [0.3, 0.02], [0.55, 0], [0.85, 0.05], [1, 0.14]], tail: [[0, 0.14], [0.3, 0], [0.6, 0.02], [1, 0.1]],
    cab: { b: [-2.2, 1.05], t: [-1.72, 0.32], w: [0.835, 0.63], roof: [[-1.72, 0.09], [-0.6, 0.01], [0, 0], [0.32, 0.03]], posts: [[-0.52, -0.42], [0.24, 0.32]], cp: -0.95, kr: 0.24 },
    opt: {
      clad: 0.055, gap: 0.05,
      lamps: [['head', 1.24, 1.72, 0.74, 0.87, -0.04], ['tail', -1.72, -1.06, 0.72, 0.86], ['grille', 1.66, 2, 0.24, 0.66], ['trim', 1.4, 2, 0, 0.16], ['trim', -2, -1.2, 0, 0.22]],
      seams: [0.9, -0.08, -1.0], handles: [[0.04, 0.8], [-0.9, 0.8]], rails: [-1.55, 0.05], plate: 0.56,
    },
  };
  AUS.carDesigns['crossover-compact'] = {
    name: 'Compact crossover', class: 'suv',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.6, ground: 0.2 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Toyota RAV4, 5th generation (XA50), 2019 on. Overall length 4.60 m, width 1.855 m, height 1.685 m, wheelbase 2.69 m, track 1.60 m, ground clearance 0.20 m: manufacturer specification as repeated in the Wikipedia infobox. Side profile measured from Wikimedia Commons "CTV News RDB-0925 left side on Songshou Road 20221211.jpg" (a near square side view, leveled 2.7 degrees; scale from the wheelbase and the height, with the 6 percent perspective difference between front and rear wheel allowed for, which puts the front overhang at 0.71 m and the rear at 1.21 m). Windshield, hood, D-pillar and cladding shapes cross-checked with "CTV News RDB-0925 left side at CTV 2nd Building 20230805.jpg". Tire 0.71 m (19 inch wheels, as photographed).',
  };
})();
