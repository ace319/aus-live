/* Compact sedan. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 4.64, W: 1.78, H: 1.435, XF: 1.35, XR: -1.35, R: 0.316, TW: 0.205, sill: 0.19,
    edge: [[-2.32, 0.99], [-1.9, 1.03], [-1.2, 0.97], [0.5, 0.94], [1.15, 0.90], [1.8, 0.79], [2.32, 0.64]],
    cab: { b: [-1.78, 1.16], t: [-0.92, 0.26], w: [0.80, 0.57], roof: [[-0.92, 0.05], [-0.25, 0], [0.26, 0.04]], posts: [[0.16, 0.26]], cp: -0.8 },
    opt: {
      lamps: [['head', 1.3, 1.74, 0.72, 0.86, -0.05], ['tail', -1.78, -1.12, 0.74, 0.87], ['grille', 1.72, 2, 0.14, 0.42], ['trim', -2, -1.35, 0.02, 0.2]],
      seams: [0.86, -0.12, -1.06], handles: [[0.0, 0.78], [-0.98, 0.78]],
    },
  };
  AUS.carDesigns['sedan-compact'] = {
    name: 'Compact sedan', class: 'sedan',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.53, ground: 0.135 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Toyota Corolla sedan 2020 to 2024 (E210), US model. Published: length 4,640 mm (182.7 in), width 1,780 (70.1 in), height 1,435 (56.5 in), wheelbase 2,700 (106.3 in), track about 1,530, tires 205/55R16, ground clearance about 135 mm (Toyota US specification sheet; checked against the English Wikipedia infobox on 23 December 2026: sedan wheelbase 2,700 mm, length 4,630 to 4,635 mm, width 1,780 mm, height 1,435 to 1,455 mm). Side profile measured from Wikimedia Commons "Lateral Toyota Corolla Hybrid CRI 10 2021 1613.jpg" (Mariordo, CC BY-SA), scaled by wheelbase; overhangs set to the published length because the photograph is slightly oblique. Detail from "2020 Toyota Corolla LE sedan.jpg" and the Corolla Altis photographs on Commons.',
  };
})();
