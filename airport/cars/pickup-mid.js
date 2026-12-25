/* Midsize pickup. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 5.392, W: 1.89, H: 1.793, XF: 1.836, XR: -1.4, R: 0.385, TW: 0.245, sill: 0.38, cf: 0.5, cr: 0.16, ef: 3.1, er: 6,
    edge: [[-2.7, 1.22], [-0.8, 1.2], [0.8, 1.17], [1.5, 1.16], [2.2, 1.1], [2.7, 0.99]],
    nose: [[0, 0.12], [0.25, 0], [0.7, 0.02], [1, 0.12]], tail: [[0, 0.04], [0.2, 0], [1, 0.02]], side: [[0, 0.06], [0.14, 0.02], [0.5, 0], [0.8, 0.01], [1, 0.05]],
    cab: { b: [-0.95, 1.35], t: [-0.8, 0.62], w: [0.86, 0.66], roof: [[-0.8, 0.05], [0, 0], [0.3, 0], [0.62, 0.04]], posts: [[-0.02, 0.08]], cp: -0.92, kr: 0.2 },
    opt: {
      bed: [-2.6, -1.01, 0.8], mids: [-0.5, 0.4], clad: 0.05,
      lamps: [['head', 1.16, 1.51, 0.7, 0.88], ['tail', -1.6, -1.04, 0.46, 0.9], ['grille', 1.54, 2, 0.34, 0.84], ['trim', 1.3, 2, 0, 0.2], ['trim', -2, -1.1, 0.0, 0.2]],
      seams: [1.12, 0.22, -0.76, -1.0], handles: [[0.32, 0.84], [-0.62, 0.84]], rim: 'rimT', mirrorSize: 1.15, plate: 0.3,
    },
  };
  AUS.carDesigns['pickup-mid'] = {
    name: 'Midsize pickup', class: 'pickup',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.56, ground: 0.24 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Toyota Tacoma, 3rd generation (2016 to 2023), Double Cab with the 5 ft (short) bed. Infobox of Wikipedia "Toyota Tacoma" (fetched via the API): wheelbase 127.4 in (3236 mm), length 212.3 in (5392 mm), width 74.4 to 75.2 in (1890 to 1910 mm; 1.89 m used), height 70.6 in (1793 mm). Track 1.56 m, 265/70R16 tire (0.78 m), ground clearance 0.24 m and the overhangs (front 0.86 m) are not in the infobox: manufacturer figures from memory, unverified. Hood, beltline and bed rail heights read from Wikimedia Commons photographs ("2016 Toyota Tacoma Crew Cab.jpg", "21 Toyota Tacoma TRD Sport.jpg"), three-quarter views, so good to about 5 cm only. No side-on photograph was found.',
  };
})();
