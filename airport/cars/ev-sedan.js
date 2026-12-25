/* Electric sedan. Measured, not remembered: see `sources`. Drawn by the car kit from the measurements below (AUS.carKit.draw).
   Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const car = {
    L: 4.694, W: 1.849, H: 1.443, XF: 1.4375, XR: -1.4375, R: 0.345, TW: 0.235, sill: 0.19, cf: 0.8, crown: 0.06,
    edge: [[-2.35, 1.0], [-2.0, 1.06], [-1.2, 1.0], [0.5, 0.95], [1.2, 0.90], [1.85, 0.78], [2.35, 0.62]],
    cab: { b: [-1.98, 1.35], t: [-0.95, 0.3], w: [0.83, 0.56], roof: [[-0.95, 0.06], [-0.2, 0], [0.3, 0.035]], posts: [[0.12, 0.2]], cp: -0.84, bow: -0.05 },
    opt: {
      lamps: [['head', 1.24, 1.62, 0.74, 0.88, -0.05], ['tail', -1.68, -1.08, 0.76, 0.88], ['trim', 1.6, 2, 0.1, 0.24], ['trim', -2, -1.35, 0.02, 0.18]],
      seams: [0.95, -0.12, -1.12], handles: [[0.0, 0.8], [-1.03, 0.8]], rim: 'rimB', glassRoof: true,
    },
  };
  AUS.carDesigns['ev-sedan'] = {
    name: 'Electric sedan', class: 'sedan',
    dims: { L: car.L, W: car.W, H: car.H, wheelbase: car.XF - car.XR, tire: 2 * car.R, track: 1.58, ground: 0.14 },
    car,
    build(b) { AUS.carKit.draw(b, car); },
    low(b) { AUS.carKit.draw(b, car, true); },
    sources: 'Tesla Model 3, 2017 to 2023 shape. Infobox (en.wikipedia.org, Tesla Model 3, fetched through the API): wheelbase 113.2 in (2,875 mm), length 184.8 in pre-facelift (4,694 mm), width 72.8 in (1,849 mm, without mirrors), height 56.8 in (1,443 mm). Track 1.58 m and the 235/45R18 tire (0.69 m) are the commonly published figures, not in the infobox. Side profile (beltline 0.99 m, roof 1.443 m, windshield foot, lid height, door seams) read from Wikimedia Commons "Tesla Model 3 Side.jpg", scaled on the two wheel centers. The glasshouse\'s layout (windshield, header, front roof glass, crossbar over the B pillars, one rear glass from the crossbar to the lid, painted A and C pillars, the pointed rear quarter glass) and the lights and lower intake from Commons three-quarter photographs of the same car (airport/ref/cars/m3c.jpg front, m3d.jpg rear); pillar positions placed by eye, not measured.',
  };
})();
