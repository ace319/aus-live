/* Passenger van. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 6.7, W: 2.06, H: 2.8, XF: 2.38, XR: -1.38, R: 0.36, TW: 0.235, sill: 0.27, cf: 0.6, cr: 0.2, er: 5,
    edge: [[-3.35, 1.3], [1.6, 1.28], [2.3, 1.22], [2.9, 1.08], [3.35, 0.88]], tail: [[0, 0.08], [0.2, 0], [1, 0.02]], side: [[0, 0.07], [0.14, 0.02], [0.5, 0], [0.85, 0.012], [1, 0.03]],
    cab: { b: [-3.32, 2.5], t: [-3.24, 1.35], w: [0.992, 0.87], roof: [[-3.24, 0.03], [-2, 0], [0.6, 0], [1.35, 0.08]], posts: [[-0.58, -0.53], [-0.12, -0.07], [0.34, 0.42]], cp: -0.96, ap: 1.05, kr: 0.16, kf: 0.5, rg: -1.3, glass: [0.03, 0.55], paintPosts: true },
    opt: {
      skirt: true,
      lamps: [['head', 1.2, 1.53, 0.74, 0.92, -0.03], ['tail', -1.4, -1.02, 0.4, 0.95], ['grille', 1.56, 2, 0.34, 0.74], ['trim', 1.2, 2, 0, 0.26], ['trim', -2, -1.1, 0, 0.18]],
      seams: [1.86, 0.92, -0.42], handles: [[1.02, 0.84], [0.72, 0.84]], rim: 'rimS', mirrorSize: 1.7, mirror: [1.72, 0.2], plate: 0.5,
    },
  };
  AUS.carDesigns['van-full'] = {
    name: 'Passenger van', class: 'van', share: 0, paints: [['#e9e9e6', 0.5], ['#b4b7ba', 0.14], ['#6b6e72', 0.12], ['#1c1d20', 0.18], ['#2a4a7a', 0.06]],
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.74, ground: 0.19 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Ford Transit 350 passenger van, high roof, extended length, 2020 on. Figures fetched from Wikipedia "Ford Transit" (fourth generation, citing Ford.com specifications): wheelbase 148 in (3.759 m), extended body length 263.9 in (6.70 m), high roof height 110.1 in (2.80 m), width 80.8 to 83.7 in across the range (2.06 m used, without mirrors). Track 1.74 m, 235/65R16C tires and 0.19 m clearance are from the same family but not re-fetched. Roof ramp, windshield rake and window and door layout read from Wikimedia Commons "2023 Ford Transit T-350HD XL high roof extended length passenger van, front left", "2020 Ford Transit 350 XLT Passenger Van in Oxford White, Front Right" and "2022 Ford Transit 350 Trend EcoBlue" (three-quarter and front views). No square side photograph was found (Commons search was rate limited), so the side profile heights rest on the published dimensions.',
  };
})();
