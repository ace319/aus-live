/* Shuttle bus. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 8.2, W: 2.44, H: 3.0, XF: 2.75, XR: -1.72, R: 0.42, TW: 0.26, sill: 0.3, cf: 0.4, cr: 0.25, ef: 3.2, er: 5, crown: 0.01,
    edge: [[-4.1, 1.2], [4.1, 1.2]], nose: [[0, 0.1], [0.25, 0], [1, 0.03]], tail: [[0, 0.06], [0.2, 0], [1, 0.02]], side: [[0, 0.05], [0.14, 0.01], [0.5, 0], [1, 0.02]],
    cab: { b: [-4.07, 4.06], t: [-4.0, 3.74], w: [1.196, 1.13], roof: [[-4.0, 0.02], [0, 0], [3.74, 0.02]], posts: [[-0.62, -0.59], [-0.26, -0.23], [0.1, 0.13], [0.46, 0.49], [0.78, 0.82]], cp: -0.96, ap: 1.02, fg: 1.12, kr: 0.2, kf: 0.32, rg: -1.35, glass: [0.03, 0.66] },
    opt: {
      mids: [-3.2, -0.6, 0.6, 1.7], skirt: true,
      lamps: [['head', 1.2, 1.55, 0.44, 0.6], ['tail', -1.6, -1.1, 0.62, 0.8], ['trim', 1.0, 2, 0, 0.2], ['trim', -2, -1.0, 0, 0.18]],
      rim: 'rimT', mirrorSize: 1.9, mirror: [3.5, 0.6], plate: 0.42, sign: 'tShuttle',
    },
  };
  AUS.carDesigns['shuttle-bus'] = {
    name: 'Shuttle bus', class: 'bus', share: 0, paints: [['#f2f2ee', 0.9], ['#e9e9e6', 0.1]],
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.76, ground: 0.22 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Ford E-450 cutaway chassis with a cutaway shuttle body of the ElDorado Aerotech / Starcraft Allstar class. Fetched from Wikipedia "Ford E-Series": cab width 79.3 to 79.9 in (about 2.02 m), cutaway use confirmed. Not fetched, taken from the brief and from memory of body-builder sheets: 176 in (4.47 m) wheelbase, overall length 8.2 m (body 7.5 m, 96 in wide), height 3.2 m with roof air conditioner, 225/75R16 tires (0.75 m), front track 1.76 m. No body-builder brochure could be fetched. Cab, overcab and door layout read from Wikimedia Commons "2003-07 Ford E-450 Sumter County Transit Bus" and "2003 Ford Starcraft bus" (front three-quarter views; no square side photograph was found).',
  };
})();
