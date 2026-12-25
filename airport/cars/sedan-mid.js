/* Midsize sedan. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 4.885, W: 1.84, H: 1.445, XF: 1.38, XR: -1.445, R: 0.335, TW: 0.225, sill: 0.19,
    edge: [[-2.44, 1.0], [-2.0, 1.05], [-1.2, 0.985], [0.5, 0.95], [1.2, 0.92], [1.9, 0.81], [2.44, 0.65]],
    cab: { b: [-1.95, 1.2], t: [-1.0, 0.25], w: [0.83, 0.59], roof: [[-1.0, 0.055], [-0.3, 0], [0.25, 0.04]], posts: [[0.18, 0.27]], cp: -0.8 },
    opt: {
      lamps: [['head', 1.28, 1.76, 0.74, 0.86, -0.06], ['tail', -1.86, -1.1, 0.76, 0.88], ['grilleBar', 1.7, 2, 0.12, 0.46], ['trim', -2, -1.35, 0.02, 0.2]],
      seams: [0.92, -0.14, -1.15], handles: [[-0.02, 0.78], [-1.06, 0.78]],
    },
  };
  AUS.carDesigns['sedan-mid'] = {
    name: 'Midsize sedan', class: 'sedan',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.59, ground: 0.145 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Toyota Camry 2018 to 2024 (XV70), US model. Published: length 4,885 mm, width 1,840, height 1,445, wheelbase 2,825, front track 1,590, ground clearance about 145 mm, tires 215/55R17 to 235/45R18 (Toyota US specification sheet; checked against the English Wikipedia infobox on 23 December 2026: wheelbase 111.2 in, length 192.1 to 193.3 in, width 72.4 in, height 56.88 in). Side profile measured from Wikimedia Commons "Moscow, Toyota Camry (XV70), Aug 2025 01.jpg" (Alex Zelenko, CC BY-SA), scaled by wheelbase and length; width and tumblehome from the front views on Commons "Moscow, Toyota Camry (XV70) grey-black taxi, Nov 2026 02.jpg".',
  };
})();
