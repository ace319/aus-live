/* Midsize SUV. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 4.95, W: 1.93, H: 1.73, XF: 1.53, XR: -1.32, R: 0.37, TW: 0.235, sill: 0.28, cf: 0.62, cr: 0.4,
    edge: [[-2.48, 1.14], [-1.6, 1.15], [0.6, 1.09], [1.2, 1.07], [1.9, 1.01], [2.48, 0.88]],
    nose: [[0, 0.12], [0.3, 0.02], [0.55, 0], [0.85, 0.05], [1, 0.14]], tail: [[0, 0.14], [0.3, 0], [0.6, 0.02], [1, 0.09]],
    cab: { b: [-2.38, 1.18], t: [-2.02, 0.45], w: [0.87, 0.67], roof: [[-2.02, 0.09], [-0.8, 0.01], [0, 0], [0.45, 0.035]], posts: [[-0.44, -0.36], [0.3, 0.37]], cp: -0.95, kr: 0.24 },
    opt: {
      skirt: true,
      lamps: [['head', 1.22, 1.72, 0.76, 0.88, -0.03], ['tail', -1.76, -1.05, 0.72, 0.84], ['grilleBar', 1.62, 2, 0.24, 0.7], ['trim', 1.4, 2, 0, 0.15], ['trim', -2, -1.2, 0, 0.2]],
      seams: [1.0, -0.06, -1.05], handles: [[0.06, 0.82], [-0.94, 0.82]], rails: [-1.85, 0.12], plate: 0.56,
    },
  };
  AUS.carDesigns['suv-mid'] = {
    name: 'Midsize SUV', class: 'suv',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.65, ground: 0.2 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Toyota Highlander, 4th generation (XU70), 2020 on. Overall length 4.95 m, width 1.93 m, height 1.73 m, wheelbase 2.85 m, track 1.65 m, ground clearance 0.20 m, 235/55R19 tires (0.74 m): manufacturer specification as repeated in the Wikipedia infobox. Side profile (beltline, hood, cowl, windshield rake, roofline, third-row window, hatch, arches, door seams and handles) measured from the Wikimedia Commons side view "Toyota Highlander AWD Platinum XU70 Midnight Black Metallic Diplomatic (2).jpg" (scale 325 px per meter from the wheelbase, overlay checked to a few centimeters; the rear end sits about 6 cm off because of perspective). Width and nose shape from Commons three-quarter and front views of the XU70.',
  };
})();
