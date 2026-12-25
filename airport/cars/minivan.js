/* Minivan. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 5.18, W: 1.994, H: 1.77, XF: 1.57, XR: -1.491, R: 0.365, TW: 0.225, sill: 0.21, cf: 0.72, cr: 0.4,
    edge: [[-2.59, 1.12], [-1.5, 1.12], [0.6, 1.06], [1.4, 1.02], [2.0, 0.92], [2.59, 0.76]],
    cab: { b: [-2.5, 1.65], t: [-2.1, 0.55], w: [0.9, 0.68], roof: [[-2.1, 0.07], [-0.9, 0], [0.1, 0], [0.55, 0.04]], posts: [[-0.46, -0.38], [0.26, 0.33]], cp: -0.95, ap: 1.05, kr: 0.24 },
    opt: {
      lamps: [['head', 1.24, 1.68, 0.76, 0.88, -0.05], ['tail', -1.78, -1.05, 0.72, 0.84], ['grille', 1.6, 2, 0.14, 0.52], ['trim', -2, -1.2, 0, 0.16]],
      seams: [1.12, 0.06, -1.02], handles: [[0.16, 0.8], [0.0 - 0.14, 0.8]], mirror: [1.0, 0.09], plate: 0.56,
    },
  };
  AUS.carDesigns['minivan'] = {
    name: 'Minivan', class: 'minivan',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.72, ground: 0.155 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Toyota Sienna 4th generation (XL40, 2021 on), English Wikipedia infobox (fetched through the API): wheelbase 120.5 in (3,061 mm), length 203.7 to 204.1 in (5,174 to 5,184 mm; 5.18 m used), width 78.5 in (1,994 mm), height 68.5 to 70 in (1,740 to 1,778 mm; 1.77 m used). Track about 1.72 m, tires 235/65R17 to 235/50R20 (0.73 m) and ground clearance about 0.155 m are not in the infobox: estimates. Proportions (hood, beltline, windshield rake, window layout, nose) checked against Wikimedia Commons photographs "Guangqi Robotaxi Sienna Front view.jpg", "22 Toyota Sienna LE.jpg" and "TOYOTA SIENNA (XL40) China (10).jpg" (front and three-quarter views) and "Toyota Sienna Hybrid AWD Limited XL40 black (1).jpg" (about 25 degrees off square, used for the window and door layout only). The rear window, the band of tail lamps under it and the roof rails follow a rear three-quarter photograph of an LE.',
  };
})();
