/* Electric crossover. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 4.751, W: 1.92, H: 1.624, XF: 1.445, XR: -1.445, R: 0.352, TW: 0.255, sill: 0.24, cf: 0.8, crown: 0.06,
    edge: [[-2.38, 1.12], [-1.9, 1.15], [0.4, 1.04], [1.15, 1.0], [1.85, 0.89], [2.38, 0.72]],
    cab: { b: [-2.2, 1.35], t: [-1.15, 0.34], w: [0.865, 0.6], roof: [[-1.15, 0.08], [-0.3, 0], [0.34, 0.03]], posts: [[0.12, 0.2]], cp: -0.86, bow: -0.06 },
    opt: {
      skirt: true,
      lamps: [['head', 1.24, 1.62, 0.76, 0.88, -0.05], ['tail', -1.68, -1.08, 0.74, 0.86], ['trim', 1.6, 2, 0.1, 0.24], ['trim', -2, -1.3, 0, 0.2]],
      seams: [0.98, -0.12, -1.1], handles: [[0.0, 0.82], [-1.0, 0.82]], rim: 'rimB', glassRoof: true, plate: 0.56,
    },
  };
  AUS.carDesigns['ev-crossover'] = {
    name: 'Electric crossover', class: 'suv',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.636, ground: 0.167 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Tesla Model Y, 2020 to 2024 shape. Infobox (en.wikipedia.org, Tesla Model Y, fetched through the API): wheelbase 2890 mm, length 4751 mm (2020 to 2025), width 1920 mm (without mirrors), height 1624 mm. Track 1.636 m, ground clearance 0.167 m and the 255/45R19 tire are the commonly published figures, not in the infobox. Beltline and hatch profile read from Wikimedia Commons Model Y photographs ("Tesla Model Y left side view 7-19-2020", "Left view of Tesla Model Y in Courbevoie"), which are angled, so those heights are approximate.',
  };
})();
