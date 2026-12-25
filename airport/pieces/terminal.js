/* The Barbara Jordan Terminal, whole: x from -877.5 (the west end's roof) to the east end of the 2019 concourse.
   The east end (x > -300, the phase 1 slice) is the reviewed phase 1 work and is drawn exactly as it was; the
   west part (THE WEST TERMINAL, near the bottom) joins it at x = -300 where phase 1 had a plain cut wall.

   WHAT IS HERE, west to east
     - the west end: a 19.5 m block with a white roof that overhangs its glass west wall by 6.5 m on three
       columns, 12 m wings north and south (gates 33 and 34), a louvered penthouse and a screened plant yard
     - the west concourse (gates 24 to 32, 1999): 28 m wide and 12 m high, concourse glass over an apron level,
       with a 17 m clerestory spine in two runs (x -815 to -736 and -723 to -675)
     - the central hall: a 24 m crescent (its south wall the dark curve in the aerial, its north wall nearly
       straight) over an 11.5 m strip that follows the airside curve (gates 17 to 23), three stair and plant
       blocks with a T-shaped dark slot standing up from the strip, a 15.5 m connector, and the 17 m landside
       block: departures glass between granite piers at the upper curb, arrivals glass and a canopy under it,
       three glass ridge lights, cooling towers, and four cantilevered curbside canopies louvered at the edge
     - the 16 m old concourse from the step at x = -327 east (gate 16), the drum (its west half now drawn), and
       the old concourse wing and arm with its lower bay, mechanical penthouse and the apron level gate 13 building
     - the nine gate expansion that opened in 2019: a concourse level podium with gate blocks north and south,
       a tall glazed hall above it, and one long roof whose louvered canopy overhangs on all four sides, held by
       pairs of raking struts. The east end has a glass box at concourse level with the open terrace on top.

   WHERE THE NUMBERS COME FROM (see ref/terminal and tools-terminal)
     Plan: ref/aerial.jpg, read with tools-terminal/grid.js. The expansion is turned 1.17 degrees from the grid
     (east end north), so it is built in its own frame: origin EXT_O at the middle of the hall roof, u east
     along the building, v south across it. Hall roof 153.4 x 28.3 m, canopy 168.2 x 42.7 m, structural bay
     12.19 m (40 ft, from the strut pairs seen through the canopy), canopy rafters 2.6 m apart.
     The map outline (data.terminal) matches the photograph for the old building and is used there. For the
     expansion it sits about 5 m west and 3 m south of the photograph; the photograph wins.
     Heights: sun elevation about 45 degrees at azimuth 174, worked out from the A321 parked south of the
     concourse in the aerial (tailplane tip 5.5 m up throws a 5.8 m shadow, wingtip 4.6 m throws 4.3 m) and
     the direction of the roof floodlight shadows. Canopy edge shadow 20.6 m long: canopy edge about 19 m,
     cross checked against Boeing 737 fins (12.5 m) in a ground photograph. Gate blocks 13.8 m, old concourse
     roof 16 m, penthouse 5 m above it, roof floodlights 9 m, drum 17.5 m.
     Facades: the architect's photographs (ref/terminal/web/g1.jpg from the east, g2.jpg at dusk from the
     northeast) and Wikimedia Commons "Austin-Bergstrom International Airport tarmac December 2024".
     Glass module 1.524 m (5 ft), an eighth of the bay.

   WHERE THE WEST PART'S NUMBERS COME FROM (see ref/terminal2 and tools-terminal2)
     Plan: ref/terminal2/west.jpg, a zoom 19 crop of the same capture as ref/aerial.jpg (so the same sun),
     read with tools-terminal2/grid.js (meter grid) and profile.js (brightness across the building every 10 m
     for the crescent's walls, the strip edge and the concourse walls). The map outline is used for the airside
     curve and the landside face, where it matches the photograph within a meter; the concourse walls are the
     photograph's (north wall 1.3 m inside the map, south wall up to 0.9 m outside it).
     Heights from shadow lengths (height about shadow / 1.08, phase 1's calibration): concourse 12 m (13 m
     shadow on the apron), its spine 5 m higher, landside block 17 m (12 m shadow on the upper roadway, taken
     as 6 m up), crescent 7 m above it, old concourse 16 m (11 m shadow on the 6 m link), west end block 7.5 m
     above its wings. Strip 11.5 m and the gate number band from Commons "Austin-Bergstrom International Airport"
     airfield photograph (ref/terminal/commons/c10-full.jpg: crescent top to strip top to ground in proportion).
     Facades: Commons "AUS-Roadways.JPG" (landside face and the two roadways), "AUSRamp-Feb2010.JPG" and
     "Austin-Bergstrom International Airport plane at gate 01.jpg" (the 1999 airside face: concourse glass,
     panel band with gate numbers, clerestory with sun shelves), "AUSCentralConcourse.JPG" (tall airside glass,
     pipe trusses), the 2015 aerial obliques "Austin-Bergstrom International Airport aerial.jpg" and "- aerial
     01.jpg" (massing: the crescent stands above everything around it; flat low-slope roofs, no vaults).

   THE BRIDGE DOORS
     The concourse floor is FLOOR = 4.2 m above the apron (derived, not published: read off the architect's
     photograph from the east, and the same figure the bridges piece got for the rotunda floors from shadows). Every gate
     with a bridge gets a portal on the wall where its bridge leaves. Where the map's bridge end stands clear
     of the wall there is a short fixed link out to it. AUS.terminal = { floor, doors: [{ ref, p [x, z],
     wall [x, z], out [x, z], y }] } tells the bridges piece where each one is: p is where the link ends.
     West of the old edge the map's gate points lie on the wall line (gates 17 to 24) or up to 0.9 m inside it
     (26 to 32), while the photograph shows each real rotunda standing clear outside the wall (gate 19 about 2 m
     out, gate 28 about 2.6 m). AUS.terminal.west lists, gate by gate, how far the bridge's building end sits from
     the wall (off: a rotunda's center against the 1.75 m it needs; a walkway's start against zero). */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};
  const FLOOR = 4.2;
  const X_CUT = -300;
  const EXT_O = [-97.2, -35.45], EXT_TH = (1.17 * Math.PI) / 180;
  const BAY = 12.192, MOD = 1.524;
  /* the expansion, in its own frame (u east, v south) */
  const HALL = { u0: -76.7, u1: 76.7, v: 14.15, sill: 10.8, head: 19.3, top: 20.9, deck: 20.5 };
  const CAN = { u0: -84.5, u1: 83.7, v: 21.35, yIn: 19.95, drop: 1.4 };
  const POD = { u0: -84.5, u1: 85.5, v: 20.3, top: 10.5, soffit: 3.4 };
  const NODE_H = 13.8, NODE_N = -28.0, NODE_S = 27.5;
  const N_NODES = [[-61.7, -48.3], [-0.7, 12.5], [35.4, 77.2]];
  const S_NODES = [[-35.7, -22.8], [12.7, 25.9], [37.0, 78.0]];

  AUS.pieces.terminal = { label: 'Terminal', build };

  function build(ctx) {
    const { THREE, kit, group } = ctx;
    const D = ctx.data;
    const rnd = kit.rand(20190227);
    /* the lean look is at sunset: the lights inside are just coming on. Its painters draw from their own generator
       (lr) and burn the numbers the plain ones would have used, so the building itself is the same in every look. */
    const lean = AUS.LOOK.lean === true, lr = kit.rand(1745);
    const burn = (n) => { while (n--) rnd(); };
    const C0 = Math.cos(EXT_TH), S0 = Math.sin(EXT_TH);
    const E = (u, v) => [EXT_O[0] + u * C0 + v * S0, EXT_O[1] - u * S0 + v * C0];

    /* ------------------------------------------------------------------ textures */
    const speck = (g, w, h, n, a, light) => { for (let i = 0; i < n; i++) { const c = light ? 255 : 0; g.fillStyle = `rgba(${c},${c},${c},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };
    const streak = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h * 0.6, l = h * (0.08 + rnd() * 0.5), gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(58,52,44,${a * rnd()})`); gr.addColorStop(1, 'rgba(58,52,44,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + rnd() * 7, l); } };
    const T = {};
    T.panel = kit.canvasTexture(512, 512, (g, w, h) => {      // metal and stone faced panels, 1.524 x 0.762 m
      g.fillStyle = '#cbc6ba'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const k = 196 + Math.floor(rnd() * 14); g.fillStyle = `rgb(${k + 6},${k + 2},${k - 8})`; g.fillRect(c * 256 + 2, r * 128 + 2, 252, 124); }
      speck(g, w, h, 2600, 0.05); streak(g, w, h, 26, 0.07);
      g.fillStyle = 'rgba(70,66,58,0.75)';
      for (let r = 0; r < 4; r++) g.fillRect(0, r * 128, w, 2);
      for (let c = 0; c < 2; c++) g.fillRect(c * 256, 0, 2, h);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      for (let r = 0; r < 4; r++) g.fillRect(0, r * 128 + 2, w, 1);
    }, { repeat: [1, 1] });
    T.cmu = kit.canvasTexture(512, 512, (g, w, h) => {        // split face block, 0.4 x 0.2 m, buff
      g.fillStyle = '#8f8676'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const k = rnd() * 22; g.fillStyle = `rgb(${172 + k},${160 + k},${138 + k})`; g.fillRect(c * 128 + (r % 2) * 64 + 2, r * 64 + 2, 124, 60); }
      speck(g, w, h, 5000, 0.1); speck(g, w, h, 1500, 0.1, true); streak(g, w, h, 18, 0.12);
    }, { repeat: [1, 1] });
    T.conc = kit.canvasTexture(512, 512, (g, w, h) => {       // precast and cast concrete of the old building, 6 m tile
      g.fillStyle = '#a9a69d'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const k = 160 + Math.floor(rnd() * 14); g.fillStyle = `rgb(${k + 6},${k + 4},${k - 3})`; g.fillRect(c * 256 + 1, r * 128 + 1, 254, 126); }
      speck(g, w, h, 5200, 0.07); streak(g, w, h, 46, 0.13);
      g.fillStyle = 'rgba(52,50,46,0.6)';
      for (let r = 0; r < 4; r++) g.fillRect(0, r * 128, w, 2);
      for (let c = 0; c < 2; c++) g.fillRect(c * 256, 0, 2, h);
      g.fillStyle = 'rgba(40,38,34,0.5)';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.beginPath(); g.arc(c * 128 + 40, r * 128 + 40, 2.2, 0, 7); g.fill(); g.beginPath(); g.arc(c * 128 + 100, r * 128 + 96, 2.2, 0, 7); g.fill(); }
    }, { repeat: [1, 1] });
    T.roof = kit.canvasTexture(512, 512, (g, w, h) => {       // single ply membrane, 8 m tile, sheets 2 m wide
      g.fillStyle = '#b6b3aa'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = 12 + rnd() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); const d = rnd() < 0.6; gr.addColorStop(0, d ? `rgba(92,88,80,${0.05 + rnd() * 0.1})` : `rgba(240,238,232,${0.06 + rnd() * 0.1})`); gr.addColorStop(1, 'rgba(120,116,108,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      speck(g, w, h, 3800, 0.07);
      for (let c = 0; c < 4; c++) { g.fillStyle = 'rgba(88,84,76,0.32)'; g.fillRect(c * 128, 0, 1.5, h); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(c * 128 + 2, 0, 1, h); }
      g.fillStyle = 'rgba(88,84,76,0.2)'; g.fillRect(0, 300, w, 1.5);
    }, { repeat: [1, 1] });
    T.seam = kit.canvasTexture(256, 256, (g, w, h) => {       // standing seam and ribbed metal, 2.4 m tile, ribs 0.4 m
      g.fillStyle = '#878c8d'; g.fillRect(0, 0, w, h);
      for (let c = 0; c < 6; c++) { const x = c * (w / 6); g.fillStyle = 'rgba(30,38,46,0.5)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(225,235,242,0.5)'; g.fillRect(x + 2, 0, 2, h); g.fillStyle = `rgba(0,0,0,${rnd() * 0.07})`; g.fillRect(x + 4, 0, w / 6 - 4, h); }
      speck(g, w, h, 900, 0.06); streak(g, w, h, 10, 0.1);
    }, { repeat: [1, 1] });
    T.louver = kit.canvasTexture(64, 64, (g, w, h) => {       // horizontal louver blades, 0.6 m tile
      g.fillStyle = '#23262a'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) { const gr = g.createLinearGradient(0, r * 8, 0, r * 8 + 8); gr.addColorStop(0, '#8a8d8c'); gr.addColorStop(0.45, '#55595b'); gr.addColorStop(0.5, '#141618'); gr.addColorStop(1, '#1b1d20'); g.fillStyle = gr; g.fillRect(0, r * 8, w, 8); }
      g.fillStyle = '#6b6e6e'; g.fillRect(0, 0, 2, h);
    }, { repeat: [1, 1] });
    T.deck = kit.canvasTexture(256, 256, (g, w, h) => {       // ipe boards of the terrace, 2 m tile
      for (let r = 0; r < 16; r++) { const k = rnd() * 26; g.fillStyle = `rgb(${128 + k},${98 + k * 0.8},${72 + k * 0.6})`; g.fillRect(0, r * 16, w, 15); g.fillStyle = '#3a2c20'; g.fillRect(0, r * 16 + 15, w, 1); g.fillRect(rnd() * w, r * 16, 1.5, 15); }
      speck(g, w, h, 1200, 0.1);
    }, { repeat: [1, 1] });
    T.equip = kit.canvasTexture(256, 256, (g, w, h) => {      // painted sheet metal casings, 2 m tile
      g.fillStyle = '#b3b6b4'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(60,62,62,0.6)'; g.lineWidth = 1.5;
      for (let c = 0; c < 2; c++) g.strokeRect(c * 128 + 3, 3, 122, 250);
      for (let r = 0; r < 7; r++) { g.fillStyle = r % 2 ? '#3c4042' : '#8d9190'; g.fillRect(140, 150 + r * 12, 100, 6); }
      g.fillStyle = '#5a5e5e'; g.fillRect(58, 110, 8, 30); g.fillRect(20, 20, 30, 16);
      speck(g, w, h, 900, 0.08); streak(g, w, h, 8, 0.2);
    }, { repeat: [1, 1] });
    T.plant = kit.canvasTexture(64, 64, (g, w, h) => { g.fillStyle = '#3c5a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgb(${40 + rnd() * 50},${70 + rnd() * 70},${30 + rnd() * 30})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); } }, { repeat: [1, 1] });
    /* glass of the hall: one tile is a 12.19 m bay by 8.5 m (sill 10.8 to head 19.3), eight panes across */
    const HG = { w: 1024, h: 512, rows: [10.8, 13.4, 13.9, 15.8, 17.6, 19.3] };
    const hy = (y) => ((HALL.head - y) / (HALL.head - HALL.sill)) * HG.h;
    T.hallMap = kit.canvasTexture(HG.w, HG.h, (g, w, h) => {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
        const k = rnd() * 20, y0 = hy(HG.rows[r + 1]), y1 = hy(HG.rows[r]);
        g.fillStyle = r === 1 ? `rgb(${150 + k * 0.4},${156 + k * 0.4},${150 + k * 0.4})` : lean ? `rgb(${60 + k},${70 + k},${92 + k})` : `rgb(${44 + k},${66 + k},${78 + k})`;
        g.fillRect(c * 128, y0, 128, y1 - y0);
      }
    }, { repeat: [1, 1] });
    /* lean interiors: one glow tile covers several bays (the maps' repeat), so no two neighbors are lit alike */
    const warm = (k, a = 1) => `rgba(${Math.round(255 * Math.min(1, k * 1.15))},${Math.round(166 * k)},${Math.round(98 * k)},${a})`;
    const fill = (g, x, y, w, h, top, bot) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(x, y, w, h); };
    const person = (g, x, foot, sx, sy) => {                   // head and shoulders; sx, sy are the tile's pixels to a meter
      const oval = (y, rx, ry) => { g.beginPath(); g.ellipse(x, foot - y * sy, rx * sx, ry * sy, 0, 0, 7); g.fill(); };
      g.fillStyle = 'rgba(14,8,6,0.8)'; g.fillRect(x - 0.2 * sx, foot - 1.25 * sy, 0.4 * sx, 1.25 * sy); oval(1.25, 0.25, 0.2); oval(1.62, 0.13, 0.15);
    };
    const hallLean = (g, w, h) => {
      burn(54);
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const bay = w / 4, floor = hy(HALL.sill);
      [0.8, 0.5, 1, 0.62].forEach((k, b) => {
        const x = b * bay;
        fill(g, x, 0, bay, hy(13.9), warm(0.62 * k), warm(0.22 * k));                   // the timber ceiling, falling into shade
        fill(g, x, hy(13.4), bay, floor - hy(13.4), warm(0.66 * k), warm(0.3 * k));     // the concourse under the mezzanine
        for (let c = 0; c < 8; c++) if (lr() < 0.3) { g.fillStyle = `rgba(10,6,4,${0.25 + lr() * 0.4})`; g.fillRect(x + c * 32, 0, 32, hy(13.9)); }
        for (const [y, n] of [[18.8, 11], [17.3, 7]]) for (let i = 0; i < n; i++) { g.fillStyle = warm(1, 0.5 + 0.5 * k); g.fillRect(x + 6 + (i * (bay - 12)) / n, hy(y), ((bay - 12) / n) * 0.6, 6); }
        fill(g, x + 4, hy(13.35), bay - 8, 9, warm(1), warm(0.9));                      // the bright line under the mezzanine
      });
      g.strokeStyle = 'rgba(26,14,8,0.6)'; g.lineWidth = 2.5; g.beginPath();            // trusses
      g.moveTo(0, hy(18.3)); g.lineTo(w, hy(18.3)); g.moveTo(0, hy(16.4)); g.lineTo(w, hy(16.4));
      for (let x = 0; x < w; x += 64) { g.moveTo(x, hy(16.4)); g.lineTo(x + 32, hy(18.3)); g.lineTo(x + 64, hy(16.4)); }
      g.stroke();
      for (let i = 0; i < 30; i++) { const x = lr() * w, k = 0.85 + lr() * 0.2; person(g, x, floor, 21 * k, 60 * k); if (lr() < 0.4) person(g, x + 14, floor, 19, 54); }
      g.fillStyle = 'rgba(14,8,6,0.8)'; g.fillRect(0, hy(11.6), w, 3);
      for (let b = 0; b <= 4; b++) g.fillRect(b * bay - 7, 0, 14, h);
      g.fillStyle = '#000'; g.fillRect(0, hy(13.9), w, hy(13.4) - hy(13.9));
    };
    T.hallGlow = kit.canvasTexture(HG.w, HG.h, lean ? hallLean : (g, w, h) => {  // the lit hall: timber ceiling, steel trusses, the mezzanine
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      let gr = g.createLinearGradient(0, 0, 0, hy(13.9));
      gr.addColorStop(0, 'rgb(255,188,112)'); gr.addColorStop(0.5, 'rgb(226,150,78)'); gr.addColorStop(1, 'rgb(150,96,52)');
      g.fillStyle = gr; g.fillRect(0, 0, w, hy(13.9));
      g.strokeStyle = 'rgba(46,30,16,0.85)'; g.lineWidth = 5;                       // truss chords and web
      g.beginPath(); g.moveTo(0, hy(18.9)); g.lineTo(w, hy(18.9)); g.moveTo(0, hy(16.7)); g.lineTo(w, hy(16.7)); g.stroke();
      g.lineWidth = 4; g.beginPath();
      for (let c = 0; c < 8; c++) { g.moveTo(c * 128, hy(16.7)); g.lineTo(c * 128 + 64, hy(18.9)); g.lineTo(c * 128 + 128, hy(16.7)); }
      g.stroke();
      for (let c = 0; c < 16; c++) { g.fillStyle = 'rgba(255,236,200,0.95)'; g.fillRect(c * 64 + 26, hy(18.6), 12, 5); }   // pendant lights
      gr = g.createLinearGradient(0, hy(13.4), 0, hy(10.8));
      gr.addColorStop(0, 'rgb(170,118,70)'); gr.addColorStop(1, 'rgb(96,66,40)');
      g.fillStyle = gr; g.fillRect(0, hy(13.4), w, hy(10.8) - hy(13.4));
      for (let c = 0; c < 22; c++) { g.fillStyle = 'rgba(255,226,180,0.8)'; g.fillRect(c * 47 + rnd() * 10, hy(13.1), 9, 4); }
      g.fillStyle = 'rgba(30,20,12,0.8)';
      for (let i = 0; i < 16; i++) { const x = rnd() * w, s = 0.8 + rnd() * 0.3; g.fillRect(x, hy(10.8) - 92 * s, 15 * s, 92 * s); g.beginPath(); g.arc(x + 7.5 * s, hy(10.8) - 101 * s, 8.5 * s, 0, 7); g.fill(); }
      g.fillRect(0, hy(11.9), w, 3);                                               // mezzanine rail
      g.fillStyle = 'rgba(20,14,8,0.9)'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillRect(506, hy(13.9), 12, h);
      g.fillStyle = '#000'; g.fillRect(0, hy(13.9), w, hy(13.4) - hy(13.9));
    }, { repeat: [1, 1] });
    const paneNormals = (cols, rows) => (g, w, h) => {         // each pane leans a hair its own way, so reflections break pane by pane
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { g.fillStyle = `rgb(${Math.round(128 + (rnd() - 0.5) * 16)},${Math.round(128 + (rnd() - 0.5) * 16)},255)`; g.fillRect((c * w) / cols, (r * h) / rows, w / cols + 1, h / rows + 1); }
    };
    T.hallNorm = kit.canvasTexture(256, 160, paneNormals(8, 5), { repeat: [1, 1], srgb: false });
    /* glass of the concourse level: one tile is 6.096 m by 8 m (y = 3.4 to 11.4), four panes across */
    const by = (y) => ((11.4 - y) / 8) * 512;
    const BROWS = [3.4, 4.2, 5.7, 7.2, 8.7, 9.7, 11.4];
    T.boxMap = kit.canvasTexture(512, 512, (g, w, h) => {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
        const k = rnd() * 18, y0 = by(BROWS[r + 1]), y1 = by(BROWS[r]);
        g.fillStyle = lean ? (r === 0 || r === 5 ? `rgb(${78 + k * 0.4},${84 + k * 0.4},${102 + k * 0.4})` : `rgb(${58 + k},${66 + k},${90 + k})`) : r === 0 || r === 5 ? `rgb(${62 + k * 0.4},${90 + k * 0.4},${88 + k * 0.4})` : `rgb(${38 + k},${64 + k},${70 + k})`;
        g.fillRect(c * 128, y0, 128, y1 - y0);
      }
    }, { repeat: [1, 1] });
    const boxLean = (g, w, h) => {                             // 24 m of hold rooms, a bay to every 3 m
      burn(6);
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const top = by(9.7), bot = by(4.2), bay = w / 8;
      [0.75, 1, 0.4, 0.62, 0.95, 0.3, 0.8, 0.55].forEach((k, b) => {
        const x = b * bay;
        fill(g, x, top, bay, bot - top, warm(0.5 * k), warm(0.25 * k));
        fill(g, x, by(9.45), bay, 70, warm(0.85 * k, 0.9), warm(0.5 * k, 0));          // light washing down from the ceiling
        g.fillStyle = warm(1, 0.45 + 0.55 * k);
        g.fillRect(x + 8, by(9.4), bay - 16, 8);                                        // the ceiling line
        g.fillRect(x + 20, by(6.95), bay * 0.55, 6);                                    // a lower line over the desks
        if (lr() < 0.6) { g.fillStyle = warm(1, 0.35); g.fillRect(x + 14 + lr() * 40, by(6.4), 34 + lr() * 30, bot - by(6.4)); }
        for (let i = 0; i < 3; i++) if (lr() < 0.6) { const k = 0.85 + lr() * 0.2; person(g, x + 14 + lr() * (bay - 28), bot, 43 * k, 64 * k); }
        g.fillStyle = 'rgba(14,8,6,0.75)';
        for (let c = 0; c < 4; c++) if (lr() < 0.8) g.fillRect(x + 12 + c * 28, bot - 46, 22, 46);
        g.fillRect(x - 5, top, 10, bot - top);
      });
    };
    T.boxGlow = kit.canvasTexture(lean ? 1024 : 512, 512, lean ? boxLean : (g, w, h) => {     // hold rooms: back wall, ceiling lights, seats and people
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const top = by(9.7), bot = by(4.2);
      const gr = g.createLinearGradient(0, top, 0, bot);
      gr.addColorStop(0, 'rgb(214,160,98)'); gr.addColorStop(0.35, 'rgb(150,106,64)'); gr.addColorStop(1, 'rgb(120,88,58)');
      g.fillStyle = gr; g.fillRect(0, top, w, bot - top);
      g.fillStyle = 'rgba(206,150,90,0.55)'; g.fillRect(150, by(8.3), 150, bot - by(8.3));       // timber wall
      g.fillStyle = 'rgba(226,222,210,0.45)'; g.fillRect(330, by(7.7), 120, bot - by(7.7));
      g.fillStyle = 'rgba(120,170,230,0.9)'; g.fillRect(372, by(6.8), 40, 26);                       // a gate screen
      for (let c = 0; c < 9; c++) { g.fillStyle = 'rgba(255,238,206,0.95)'; g.fillRect(c * 57 + 16, by(9.35), 14, 5); }
      g.fillStyle = 'rgba(24,18,12,0.85)';
      for (let c = 0; c < 9; c++) g.fillRect(40 + c * 30, bot - 50, 24, 50);                          // a row of seats
      for (let i = 0; i < 6; i++) { const x = 60 + rnd() * 400; g.fillRect(x, bot - 100, 15, 100); g.beginPath(); g.arc(x + 7.5, bot - 109, 8.5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(16,12,8,0.9)'; g.fillRect(0, top, 12, bot - top);
    }, { repeat: [1, 1] });
    T.boxNorm = kit.canvasTexture(128, 192, paneNormals(4, 6), { repeat: [1, 1], srgb: false });
    /* the hall roof, painted once: 153.4 x 28.3 m, north at the top */
    T.roofMain = kit.canvasTexture(2048, 384, (g, w, h) => {
      const ux = (u) => ((u - HALL.u0) / (HALL.u1 - HALL.u0)) * w, vy = (v) => ((v + HALL.v) / (2 * HALL.v)) * h;
      g.fillStyle = '#bab7ae'; g.fillRect(0, 0, w, h);
      let gr = g.createLinearGradient(0, vy(-6.5), 0, vy(6));
      gr.addColorStop(0, 'rgba(116,112,104,0)'); gr.addColorStop(0.2, 'rgba(116,112,104,0.3)'); gr.addColorStop(0.8, 'rgba(116,112,104,0.3)'); gr.addColorStop(1, 'rgba(116,112,104,0)');
      g.fillStyle = gr; g.fillRect(0, vy(-6.5), w, vy(6) - vy(-6.5));
      for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 46; gr = g.createRadialGradient(x, y, 0, x, y, r); const d = rnd() < 0.62; gr.addColorStop(0, d ? `rgba(84,80,72,${0.05 + rnd() * 0.12})` : `rgba(244,242,236,${0.08 + rnd() * 0.12})`); gr.addColorStop(1, 'rgba(120,116,108,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let u = HALL.u0; u < HALL.u1; u += 3.05) { g.fillStyle = 'rgba(80,76,68,0.28)'; g.fillRect(ux(u), 0, 1.2, h); g.fillStyle = `rgba(70,66,58,${rnd() * 0.1})`; g.fillRect(ux(u), 0, ux(3.05) - ux(0), h); }
      g.lineCap = 'round';
      for (const sgn of [-1, 1]) {                                                    // cricket lines zigzag between the drains
        g.strokeStyle = 'rgba(70,64,56,0.34)'; g.lineWidth = 5; g.beginPath();
        for (let k = -7, i = 0; k <= 7; k++, i++) { const u = 0.4 + BAY * k, v = sgn * (i % 2 ? 9.4 : 13.5); if (i) g.lineTo(ux(u), vy(v)); else g.moveTo(ux(u), vy(v)); }
        g.stroke();
        for (let k = -7; k <= 7; k++) { const x = ux(0.4 + BAY * k), y = vy(sgn * 11.8); gr = g.createRadialGradient(x, y, 0, x, y, 26); gr.addColorStop(0, 'rgba(60,54,46,0.4)'); gr.addColorStop(1, 'rgba(60,54,46,0)'); g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52); }
      }
      for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, l = 30 + rnd() * 120; gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(66,60,52,${rnd() * 0.22})`); gr.addColorStop(1, 'rgba(66,60,52,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + rnd() * 9, l); }
      speck(g, w, h, 9000, 0.06);
    });
    /* doors and openings of the apron level: roll up door, pair of doors, louver, the lit way into a bridge */
    T.doors = kit.canvasTexture(1024, 256, (g) => {
      g.fillStyle = '#6f7375'; g.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 21; r++) { const gr = g.createLinearGradient(0, 8 + r * 11, 0, 19 + r * 11); gr.addColorStop(0, '#b4b8b8'); gr.addColorStop(0.8, '#8c9092'); gr.addColorStop(1, '#4a4e50'); g.fillStyle = gr; g.fillRect(10, 8 + r * 11, 236, 11); }
      g.fillStyle = '#d6b22a'; g.fillRect(10, 236, 236, 12); g.fillStyle = '#3a3d3f'; g.fillRect(0, 0, 10, 256); g.fillRect(246, 0, 10, 256); g.fillRect(0, 0, 256, 8);
      for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(40,36,30,${rnd() * 0.25})`; g.fillRect(10 + rnd() * 230, 60 + rnd() * 180, 4 + rnd() * 20, 2 + rnd() * 3); }
      g.fillStyle = '#4c5154'; g.fillRect(256, 0, 256, 256);
      for (const x of [268, 388]) { g.fillStyle = '#7f8c96'; g.fillRect(x, 12, 112, 244); g.fillStyle = '#1d2226'; g.fillRect(x + 66, 40, 30, 70); g.fillStyle = '#9aa4aa'; g.fillRect(x + 4, 214, 104, 36); g.fillStyle = '#c9ccce'; g.fillRect(x === 268 ? x + 96 : x + 8, 130, 8, 22); }
      g.fillStyle = '#2a2d30'; g.fillRect(512, 0, 256, 256);
      for (let r = 0; r < 16; r++) { const gr = g.createLinearGradient(0, r * 16, 0, r * 16 + 16); gr.addColorStop(0, '#8e9292'); gr.addColorStop(0.5, '#565a5c'); gr.addColorStop(0.55, '#141618'); gr.addColorStop(1, '#202326'); g.fillStyle = gr; g.fillRect(524, r * 16, 232, 16); }
      g.fillStyle = '#74787a'; g.fillRect(512, 0, 12, 256); g.fillRect(756, 0, 12, 256); g.fillRect(512, 0, 256, 6); g.fillRect(512, 250, 256, 6);
      g.fillStyle = '#17191c'; g.fillRect(768, 0, 256, 256);
      const gr = g.createLinearGradient(0, 20, 0, 256); gr.addColorStop(0, '#6a543a'); gr.addColorStop(0.3, '#30281f'); gr.addColorStop(1, '#1c1814');
      g.fillStyle = gr; g.fillRect(800, 18, 192, 238); g.fillStyle = '#8f9496'; g.fillRect(790, 10, 212, 8); g.fillRect(790, 10, 10, 246); g.fillRect(992, 10, 10, 246);
      g.fillStyle = 'rgba(255,224,170,0.85)'; g.fillRect(830, 26, 132, 7);
    });
    T.doorGlow = kit.canvasTexture(1024, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256); const gr = g.createLinearGradient(0, 20, 0, 256); gr.addColorStop(0, lean ? '#ffc27a' : '#b08a58'); gr.addColorStop(0.35, lean ? '#a8703c' : '#3a2c1c'); gr.addColorStop(1, lean ? '#4a2e18' : '#120e0a'); g.fillStyle = gr; g.fillRect(800, 18, 192, 238); g.fillStyle = '#fff0cc'; g.fillRect(830, 26, 132, 7); });
    T.signs = kit.canvasTexture(512, 512, (g) => {             // gate numbers, 1 to 16, white on blue as at AUS
      for (let n = 1; n <= 16; n++) { const x = ((n - 1) % 4) * 128, y = Math.floor((n - 1) / 4) * 128; g.fillStyle = '#eef2f6'; g.fillRect(x, y, 128, 128); g.fillStyle = '#1d5fb4'; g.fillRect(x + 7, y + 7, 114, 114); g.fillStyle = '#fff'; g.font = '700 86px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x + 64, y + 69); }
    });

    /* ------------------------------------------------------------------ materials, one mesh each */
    /* lean: a sign shows its own color and takes little from the low sun, which washed it out to lilac */
    function signGlow(m) { m.color.set(0x404040); m.emissiveIntensity = 0.75; m.roughness = 0.85; }
    /* lean: pools of warm light on the walls at the foot of the building (and, for the piers, under the curbside
       canopies), shaded in the wall's own material: no lights, no extra draws */
    function footGlow(m, k, upper) {
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFoot;').replace('#include <project_vertex>', '#include <project_vertex>\nvFoot = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFoot;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float foot = smoothstep( 0.0, 3.3, vFoot.y ) * ( 1.0 - step( 3.95, vFoot.y ) )${upper ? ' + smoothstep( 6.0, 11.0, vFoot.y ) * ( 1.0 - step( 11.6, vFoot.y ) )' : ''};
        float pool = 0.12 + 0.88 * pow( 0.5 + 0.5 * sin( ( vFoot.x + vFoot.z ) * 0.69 ), 4.0 );
        totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.56, 0.24 ) * ( foot * pool * ${k.toFixed(2)} );`);
      };
      m.customProgramCacheKey = () => 'foot' + k + (upper ? 'u' : '');
    }
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const M = {
      panel: std({ map: T.panel, roughness: 0.62, metalness: 0.05 }),
      cmu: std({ map: T.cmu, roughness: 0.95 }),
      conc: std({ map: T.conc, roughness: 0.92 }),
      roof: std({ map: T.roof, roughness: 0.9 }),
      roofMain: std({ map: T.roofMain, roughness: 0.9 }),
      seam: std({ map: T.seam, roughness: 0.55, metalness: 0.2 }),
      cmuD: std({ map: T.cmu, color: 0x6c6c6c, roughness: 0.95 }),                  // block in the deep shade under the east end
      shade: std({ color: 0x4e5153, roughness: 0.9 }),
      louver: std({ map: T.louver, roughness: 0.6, metalness: 0.4 }),
      deck: std({ map: T.deck, roughness: 0.8 }),
      equip: std({ map: T.equip, roughness: 0.55, metalness: 0.35 }),
      plant: std({ map: T.plant, roughness: 1 }),
      hall: std({ map: T.hallMap, emissive: 0xffffff, emissiveMap: T.hallGlow, emissiveIntensity: 0.2, normalMap: T.hallNorm, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.06, metalness: 0.9, envMapIntensity: 1.25 }),
      box: std({ map: T.boxMap, emissive: 0xffffff, emissiveMap: T.boxGlow, emissiveIntensity: 0.14, normalMap: T.boxNorm, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.07, metalness: 0.9, envMapIntensity: 1.25 }),
      metal: std({ color: 0xd9dad6, roughness: 0.42, metalness: 0.55 }),              // mullions, copings, fascias
      steel: std({ color: 0xb9b19c, roughness: 0.5, metalness: 0.35 }),               // struts, canopy steel, in the warm gray of the photographs
      blade: std({ color: 0x96938a, roughness: 0.55, metalness: 0.4 }),
      dark: std({ color: 0x24272b, roughness: 0.7, metalness: 0.3 }),
      paver: std({ color: 0x5d5f60, roughness: 0.95 }),
      galv: std({ color: 0x9da3a6, roughness: 0.5, metalness: 0.7 }),
      door: std({ map: T.doors, emissive: 0xffffff, emissiveMap: T.doorGlow, emissiveIntensity: 0.55, roughness: 0.6, metalness: 0.3 }),
      sign: std({ map: T.signs, emissive: 0xffffff, emissiveMap: T.signs, emissiveIntensity: 0.45, roughness: 0.5 }),
      glow: std({ color: 0xfff1d0, emissive: 0xffe2a8, emissiveIntensity: 2.2, roughness: 0.4 }),
      yellow: kit.mats.yellow,
      screen: std({ color: 0x9cc0c6, transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4 }),
    };
    if (lean) {
      T.hallGlow.repeat.x = 0.25; T.boxGlow.repeat.x = 0.25;
      M.hall.emissiveIntensity = 0.62; M.box.emissiveIntensity = 0.6; M.door.emissiveIntensity = 0.8;
      M.shade.emissive.set(0x5c3a20);                                                // lit soffits: canopies, the east end
      signGlow(M.sign);
      footGlow(M.cmu, 0.9); footGlow(M.conc, 0.9); footGlow(M.cmuD, 2.2);
    }
    const TS = { panel: [3.048, 3.048], cmu: [1.6, 1.6], cmuD: [1.6, 1.6], conc: [6, 6], roof: [8, 8], seam: [2.4, 2.4], louver: [0.6, 0.6], deck: [2, 2], equip: [2, 2], plant: [1, 1] };

    /* ------------------------------------------------------------------ geometry batches */
    let F = { c: 1, s: 0, ox: 0, oz: 0 };                       // the frame things are being drawn in
    const frame = (ox = 0, oz = 0, th = 0) => { F = { c: Math.cos(th), s: Math.sin(th), ox, oz }; };
    const ext = () => frame(EXT_O[0], EXT_O[1], EXT_TH);
    /* batches by tile and material: the east end is one tile, the rest of the building is cut into tiles along its
       length so the camera draws only the parts it can see */
    const BT = { east: {} };
    let B = BT.east;
    const tile = (key) => { B = BT[key] || (BT[key] = {}); };
    const bat = (name) => B[name] || (B[name] = { p: [], n: [], t: [], i: [], k: 0 });
    const vtx = (b, x, y, z, nx, ny, nz, u, v) => { b.p.push(F.ox + x * F.c + z * F.s, y, F.oz - x * F.s + z * F.c); b.n.push(nx * F.c + nz * F.s, ny, -nx * F.s + nz * F.c); b.t.push(u, v); return b.k++; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    /** a quad, counterclockwise seen from its front. uv [u0, v0, u1, v1] runs from the first corner to the third. */
    function quad(name, a, b, c, d, uv, away) {
      let n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]);
      if (away && n[0] * (a[0] - away[0]) + n[1] * (a[1] - away[1]) + n[2] * (a[2] - away[2]) < 0) { const t = b; b = d; d = t; n = [-n[0], -n[1], -n[2]]; }
      n = unit(n);
      const [u0, v0, u1, v1] = uv || [0, 0, 1, 1], bb = bat(name);
      const k = vtx(bb, a[0], a[1], a[2], n[0], n[1], n[2], u0, v0);
      vtx(bb, b[0], b[1], b[2], n[0], n[1], n[2], u1, v0); vtx(bb, c[0], c[1], c[2], n[0], n[1], n[2], u1, v1); vtx(bb, d[0], d[1], d[2], n[0], n[1], n[2], u0, v1);
      bb.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    /** a wall from (x0, z0) to (x1, z1); its face is on the right hand of that walk */
    function wall(name, x0, z0, x1, z1, y0, y1, o = {}) {
      const L = Math.hypot(x1 - x0, z1 - z0) || 1, [tu, tv] = TS[name] || [1, 1], u0 = o.u0 || 0;
      const uv = o.uv || [u0 / tu, y0 / tv, (u0 + L) / tu, y1 / tv], off = o.off || 0, ox = (-(z1 - z0) / L) * off, oz = ((x1 - x0) / L) * off;
      quad(name, [x0 + ox, y0, z0 + oz], [x1 + ox, y0, z1 + oz], [x1 + ox, y1, z1 + oz], [x0 + ox, y1, z0 + oz], uv);
    }
    function flat(name, x0, x1, z0, z1, y, down) {
      const [tu, tv] = TS[name] || [1, 1], uv = [x0 / tu, -z1 / tv, x1 / tu, -z0 / tv];
      if (down) quad(name, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], uv); else quad(name, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], uv);
    }
    function box(name, x0, x1, y0, y1, z0, z1, o = {}) {
      wall(name, x0, z0, x0, z1, y0, y1); wall(name, x0, z1, x1, z1, y0, y1); wall(name, x1, z1, x1, z0, y0, y1); wall(name, x1, z0, x0, z0, y0, y1);
      if (!o.noTop) flat(o.top || name, x0, x1, z0, z1, y1);
      if (o.bottom) flat(o.bottom === true ? name : o.bottom, x0, x1, z0, z1, y0, true);
    }
    /** a bar of w by h between two points; h runs along `up` (as near as the bar's direction allows) */
    function prism(name, P, Q, w, h, up) {
      const dir = unit([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
      const s = unit(cross(dir, up || (Math.abs(dir[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]))), t = cross(s, dir);
      const c = (base, i, j) => [base[0] + (s[0] * i * w) / 2 + (t[0] * j * h) / 2, base[1] + (s[1] * i * w) / 2 + (t[1] * j * h) / 2, base[2] + (s[2] * i * w) / 2 + (t[2] * j * h) / 2];
      const mid = lerp3(P, Q, 0.5), L = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]), [tu, tv] = TS[name] || [1, 1];
      for (const [i, j, i2, j2] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) quad(name, c(P, i, j), c(Q, i, j), c(Q, i2, j2), c(P, i2, j2), [0, 0, L / tu, (i === i2 ? h : w) / tv], mid);
      quad(name, c(P, -1, -1), c(P, 1, -1), c(P, 1, 1), c(P, -1, 1), [0, 0, w / tu, h / tv], mid);
      quad(name, c(Q, -1, -1), c(Q, 1, -1), c(Q, 1, 1), c(Q, -1, 1), [0, 0, w / tu, h / tv], mid);
    }
    function tube(name, P, Q, r, n = 8, r2) {
      const b = bat(name), dir = unit([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
      const s = unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(s, dir), base = b.k, rq = r2 === undefined ? r : r2;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nx = s[0] * ca + t[0] * sa, ny = s[1] * ca + t[1] * sa, nz = s[2] * ca + t[2] * sa;
        vtx(b, P[0] + nx * r, P[1] + ny * r, P[2] + nz * r, nx, ny, nz, i / n, 0); vtx(b, Q[0] + nx * rq, Q[1] + ny * rq, Q[2] + nz * rq, nx, ny, nz, i / n, 1);
      }
      for (let i = 0; i < n; i++) { const a = base + i * 2; b.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const disc = (name, x, y, z, r, n = 10) => { const b = bat(name), k = vtx(b, x, y, z, 0, 1, 0, 0.5, 0.5); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; vtx(b, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, 1, 0, 0.5, 0.5); } for (let i = 0; i < n; i++) b.i.push(k, k + 2 + i, k + 1 + i); };
    /** a flat polygon of [x, z] points facing up (or down) */
    function poly(name, pts, y, down) {
      const b = bat(name), [tu, tv] = TS[name] || [1, 1], base = b.k;
      const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
      for (const p of pts) vtx(b, p[0], y, p[1], 0, down ? -1 : 1, 0, p[0] / tu, -p[1] / tv);
      for (const [i, j, k] of tris) { const up = (pts[j][1] - pts[i][1]) * (pts[k][0] - pts[i][0]) - (pts[j][0] - pts[i][0]) * (pts[k][1] - pts[i][1]) > 0; if (up !== !!down) b.i.push(base + i, base + j, base + k); else b.i.push(base + i, base + k, base + j); }
    }
    /** walls all round a polygon, faces outward. fn(a, b, run) may draw one edge itself and return true. */
    function ring(name, pts, y0, y1, fn, inward) {
      let area = 0;
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
      const P = (area > 0) !== !!inward ? pts.slice().reverse() : pts;
      let run = 0;
      P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (!fn || !fn(p, q, run)) wall(name, p[0], p[1], q[0], q[1], y0, y1, { u0: run }); run += kit.dist(p, q); });
      return P;
    }
    /** draw a facade in its own frame: x runs along it from P0, y is up, z is out of the wall. Points are world [x, z]. */
    const faces = [];
    function facade(P0, P1, fn, kind) {
      const dx = P1[0] - P0[0], dz = P1[1] - P0[1], L = Math.hypot(dx, dz), keep = F;
      F = { c: dx / L, s: -dz / L, ox: P0[0], oz: P0[1] };
      if (fn) fn(L);
      F = keep;
      if (kind) faces.push({ a: P0, b: P1, L, n: [-dz / L, dx / L], t: [dx / L, dz / L], kind });
    }
    const at = (P, n) => { F = { c: n[1], s: n[0], ox: P[0], oz: P[1] }; };      // a frame at P whose z points along n

    /* glazing on the facade being drawn: the glass, its mullions every MOD or so, and transoms at `rows` */
    function glazing(name, x0, x1, y0, y1, o = {}) {
      const z = o.z || 0, u0 = o.u0 === undefined ? x0 : o.u0;
      const uv = name === 'hall' ? [u0 / BAY, (y0 - HALL.sill) / 8.5, (u0 + x1 - x0) / BAY, (y1 - HALL.sill) / 8.5] : [u0 / 6.096, o.v ? o.v[0] : (y0 - 3.4) / 8, (u0 + x1 - x0) / 6.096, o.v ? o.v[1] : (y1 - 3.4) / 8];
      wall(name, x0, z, x1, z, y0, y1, { uv });
      const mm = o.frame || 'metal', d = o.depth || 0.16;
      const xs = [x0, x1];
      for (let x = x0 + (Math.ceil(u0 / MOD - 0.2) * MOD - u0); x < x1 - 0.3; x += MOD) if (x > x0 + 0.3) xs.push(x);
      for (const x of xs) prism(mm, [x, y0, z + d / 2], [x, y1, z + d / 2], 0.065, d, [0, 0, 1]);
      for (const y of [y0, y1].concat(o.rows || [])) prism(mm, [x0, y, z + d / 2 - 0.02], [x1, y, z + d / 2 - 0.02], d - 0.04, 0.07);
    }
    const decal = (name, x0, x1, y0, y1, uv, off) => wall(name, x0, 0, x1, 0, y0, y1, { uv, off: off || 0.04 });
    const cell = (i) => [i / 4 + 0.004, 0.01, (i + 1) / 4 - 0.004, 0.99];
    const signUV = (n) => { const c = (n - 1) % 4, r = Math.floor((n - 1) / 4); return [c / 4, 1 - (r + 1) / 4, (c + 1) / 4, 1 - r / 4]; };
    const lamp = (x, y, z) => { box('dark', x - 0.2, x + 0.2, y, y + 0.16, z, z + 0.22); flat('glow', x - 0.17, x + 0.17, z + 0.03, z + 0.2, y - 0.005, true); };
    /* the apron level of a facade: block wall with service doors, louvers and wall lights. keep = [[x0, x1]...] stays clear. */
    function apronLevel(L, top, mat, keep = []) {
      wall(mat, 0, 0, L, 0, 0, top);
      wall(mat === 'cmuD' ? 'shade' : 'conc', 0, 0, L, 0, 0, 0.28, { off: 0.05 });
      let x = 2.5 + rnd() * 3;
      while (x < L - 5) {
        const k = rnd(), w = k < 0.4 ? 3.7 : k < 0.75 ? 1.9 : 1.7;
        if (!keep.some((r) => x + w > r[0] - 0.5 && x < r[1] + 0.5)) {
          if (k < 0.4) { decal('door', x, x + w, 0, Math.min(3.5, top - 0.4), cell(0)); for (const bx of [x - 0.35, x + w + 0.35]) { tube('yellow', [bx, 0, 0.7], [bx, 1.05, 0.7], 0.09, 8); disc('yellow', bx, 1.05, 0.7, 0.09, 8); } }
          else if (k < 0.75) { decal('door', x, x + w, 0, 2.25, cell(1)); lamp(x + w / 2, 2.6, 0); }
          else decal('door', x, x + w, 2.2, 3.3, cell(2));
        }
        x += w + 4 + rnd() * 6;
      }
    }

    /* ================================================================== THE 2019 EXPANSION */
    ext();
    /* --- the hall: glass from the podium roof to the canopy, a column at every bay, fascia and parapet above */
    const hallPts = [[HALL.u0, -HALL.v], [HALL.u0, HALL.v], [HALL.u1, HALL.v], [HALL.u1, -HALL.v]];   // NW, SW, SE, NE
    hallPts.forEach((p, i) => {
      const q = hallPts[(i + 1) % 4], long = i % 2 === 1;
      facade(E(p[0], p[1]), E(q[0], q[1]), (L) => {
        wall('metal', 0, 0, L, 0, POD.top, HALL.sill);
        glazing('hall', 0, L, HALL.sill, HALL.head, { rows: [13.4, 13.9, 15.8, 17.6], u0: long ? (i === 1 ? 8.244 : 9.044) : 0.76, depth: 0.18 });
        wall('metal', 0, 0.12, L, 0.12, HALL.head, HALL.top);
        wall('metal', 0, 0, L, 0, 13.4, 13.9, { off: 0.1 });
      });
    });
    ext();
    quad('roofMain', [HALL.u0, HALL.deck, HALL.v], [HALL.u1, HALL.deck, HALL.v], [HALL.u1, HALL.deck, -HALL.v], [HALL.u0, HALL.deck, -HALL.v], [0, 0, 1, 1]);
    {
      const a = HALL.u0, b = HALL.u1, v = HALL.v, t = 0.3;      // the parapet's inner faces and its coping
      wall('metal', a + t, -v + t, b - t, -v + t, HALL.deck, HALL.top); wall('metal', b - t, -v + t, b - t, v - t, HALL.deck, HALL.top);
      wall('metal', b - t, v - t, a + t, v - t, HALL.deck, HALL.top); wall('metal', a + t, v - t, a + t, -v + t, HALL.deck, HALL.top);
      flat('metal', a - 0.12, b + 0.12, -v - 0.12, -v + t, HALL.top); flat('metal', a - 0.12, b + 0.12, v - t, v + 0.12, HALL.top);
      flat('metal', a - 0.12, a + t, -v + t, v - t, HALL.top); flat('metal', b - t, b + 0.12, -v + t, v - t, HALL.top);
    }
    /* --- the canopy: louver blades on rafters, sloping down 1.4 m to a thin edge, with a hip at each corner */
    const hc = [[HALL.u0, -HALL.v], [HALL.u1, -HALL.v], [HALL.u1, HALL.v], [HALL.u0, HALL.v]];          // NW, NE, SE, SW
    const oc = [[CAN.u0, -CAN.v], [CAN.u1, -CAN.v], [CAN.u1, CAN.v], [CAN.u0, CAN.v]];
    const cpt = (i, f, t, dy = 0) => { const j = (i + 1) % 4, a = [hc[i][0] + (oc[i][0] - hc[i][0]) * f, hc[i][1] + (oc[i][1] - hc[i][1]) * f], b = [hc[j][0] + (oc[j][0] - hc[j][0]) * f, hc[j][1] + (oc[j][1] - hc[j][1]) * f]; return [a[0] + (b[0] - a[0]) * t, CAN.yIn - CAN.drop * f + dy, a[1] + (b[1] - a[1]) * t]; };
    const outN = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let i = 0; i < 4; i++) {
      const len = kit.dist(hc[i], hc[(i + 1) % 4]), o = outN[i], tilt = [o[0] * 0.64, 0.77, o[1] * 0.64];
      quad('steel', cpt(i, 0, 0), cpt(i, 0.2, 0), cpt(i, 0.2, 1), cpt(i, 0, 1), null, [0, -100, 0]);               // the closed strip against the hall
      quad('steel', cpt(i, 0, 0, -0.1), cpt(i, 0.2, 0, -0.1), cpt(i, 0.2, 1, -0.1), cpt(i, 0, 1, -0.1), null, [0, 100, 0]);
      for (let j = 0; j < 17; j++) { const f = 0.225 + (j * 0.74) / 16; prism('blade', cpt(i, f, 0), cpt(i, f, 1), 0.25, 0.035, tilt); }
      const nr = Math.round(len / 2.6);
      for (let k = 1; k < nr; k++) prism('steel', cpt(i, 0, k / nr, -0.3), cpt(i, 1, k / nr, -0.24), 0.1, 0.3);
      prism('steel', cpt(i, 0, 0, -0.32), cpt(i, 1, 0, -0.24), 0.16, 0.34);                                          // hip
      prism('steel', cpt(i, 1, 0, -0.16), cpt(i, 1, 1, -0.16), 0.2, 0.34);                                           // edge beam
      prism('steel', cpt(i, 0.62, 0, -0.3), cpt(i, 0.62, 1, -0.3), 0.14, 0.24);                                      // the beam the struts reach
      const g0 = cpt(i, 1, 0, 0.08), g1 = cpt(i, 1, 1, 0.08);
      tube('galv', [g0[0] + o[0] * 0.16, g0[1], g0[2] + o[1] * 0.16], [g1[0] + o[0] * 0.16, g1[1], g1[2] + o[1] * 0.16], 0.06, 6);
    }
    /* --- columns and raking struts: a pair to each bay line, springing 2.5 m out from the glass */
    const tree = (u, v, o) => {
      const along = [o[1] ? 1 : 0, o[0] ? 1 : 0], wallP = [u + o[0] * 0.32, v + o[1] * 0.32], base = [u + o[0] * 2.5, v + o[1] * 2.5];
      tube('metal', [wallP[0], POD.top, wallP[1]], [wallP[0], HALL.head + 0.5, wallP[1]], 0.2, 10);
      box('metal', base[0] - 0.35, base[0] + 0.35, POD.top, POD.top + 0.4, base[1] - 0.35, base[1] + 0.35);
      for (const s of [-1, 1]) tube('steel', [base[0], POD.top + 0.35, base[1]], [u + o[0] * 4.55 + along[0] * s * 2.3, CAN.yIn - CAN.drop * 0.62 - 0.4, v + o[1] * 4.55 + along[1] * s * 2.3], 0.15, 8);
      tube('steel', [base[0], POD.top + 0.35, base[1]], [wallP[0], 17.3, wallP[1]], 0.09, 6);
    };
    for (let k = -6; k <= 6; k++) { tree(0.4 + BAY * k, -HALL.v, [0, -1]); tree(0.4 + BAY * k, HALL.v, [0, 1]); }
    for (const v of [-9.4, 0, 9.4]) { tree(HALL.u1, v, [1, 0]); tree(HALL.u0, v, [-1, 0]); }

    /* --- the podium roof, its parapets, the terrace at the east end */
    flat('roof', POD.u0, HALL.u1, -POD.v, POD.v, POD.top);
    flat('deck', HALL.u1, POD.u1, -POD.v, POD.v, POD.top + 0.02);
    {
      const y0 = POD.top, y1 = POD.top + 0.6, t = 0.3, a = POD.u0, b = HALL.u1 + 1.2, v = POD.v;
      wall('metal', a + t, -v + t, b, -v + t, y0, y1); wall('metal', a + t, v - t, a + t, -v + t, y0, y1); wall('metal', b, v - t, a + t, v - t, y0, y1);
      flat('metal', a - 0.08, b, -v - 0.08, -v + t, y1); flat('metal', a - 0.08, b, v - t, v + 0.08, y1); flat('metal', a - 0.08, a + t, -v + t, v - t, y1);
      wall('metal', b, v - t, b, v, y0, y1); wall('metal', b, -v, b, -v + t, y0, y1);
    }
    {                                                           // terrace wind screen, planters and benches
      const y = POD.top, e = POD.u1 - 0.25, v = POD.v - 0.25, w = HALL.u1 + 1.2;
      const run = (p, q) => { const n = Math.round(kit.dist(p, q) / MOD); for (let i = 0; i <= n; i++) { const x = p[0] + ((q[0] - p[0]) * i) / n, z = p[1] + ((q[1] - p[1]) * i) / n; prism('dark', [x, y, z], [x, y + 2.5, z], 0.08, 0.14, p[0] === q[0] ? [1, 0, 0] : [0, 0, 1]); } quad('screen', [p[0], y + 0.15, p[1]], [q[0], y + 0.15, q[1]], [q[0], y + 2.35, q[1]], [p[0], y + 2.35, p[1]]); prism('dark', [p[0], y + 2.37, p[1]], [q[0], y + 2.37, q[1]], 0.07, 0.07); prism('dark', [p[0], y + 1.1, p[1]], [q[0], y + 1.1, q[1]], 0.05, 0.05); };
      run([w, -v], [e, -v]); run([e, -v], [e, v]); run([e, v], [w, v]);
      for (let z = -v + 1.2; z < v - 2; z += 3.05) { box('dark', e - 1.0, e - 0.3, y, y + 0.62, z, z + 2.3, { top: 'plant' }); }
      for (const z of [-16.5, -11, -4.5, 3, 9.5, 15.5]) { box('deck', HALL.u1 + 3.2, HALL.u1 + 3.8, y + 0.4, y + 0.48, z, z + 2.2, { bottom: true }); box('dark', HALL.u1 + 3.4, HALL.u1 + 3.6, y, y + 0.4, z + 0.2, z + 0.3); box('dark', HALL.u1 + 3.4, HALL.u1 + 3.6, y, y + 0.4, z + 1.9, z + 2.0); }
    }

    /* --- podium walls. Concourse level: ribbon glazing over panels. Apron level: block with service doors. */
    const podWall = (L, glassAll) => {
      apronLevel(L, POD.soffit, 'cmu');
      wall('metal', 0, 0, L, 0, POD.soffit, POD.soffit + 0.35, { off: 0.06 });
      if (glassAll) glazing('box', 0.25, L - 0.25, POD.soffit + 0.35, POD.top, { rows: [4.2, 5.7, 7.2, 8.7, 9.7], z: 0.02 });
      else { wall('panel', 0, 0, L, 0, POD.soffit, POD.top + 0.6); if (L > 5) glazing('box', 1.2, L - 1.2, 5.0, 8.2, { rows: [7.2], z: 0.03, depth: 0.13 }); }
      prism('metal', [0, POD.top + 0.6, 0.02], [L, POD.top + 0.6, 0.02], 0.5, 0.1);
    };
    const segs = (a, b, nodes) => { const out = []; let u = a; for (const n of nodes) { if (n[0] > u) out.push([u, n[0]]); u = n[1]; } if (b > u) out.push([u, b]); return out; };
    for (const [a, b] of segs(POD.u0, POD.u1, S_NODES)) facade(E(a, POD.v), E(b, POD.v), (L) => podWall(L, a > 70), 'pod');
    for (const [a, b] of segs(POD.u0, POD.u1, N_NODES)) facade(E(b, -POD.v), E(a, -POD.v), (L) => podWall(L, b > 80), 'pod');
    facade(E(POD.u0, -POD.v), E(POD.u0, POD.v), (L) => { wall('panel', 0, 0, L, 0, 0, POD.top + 0.6); });
    /* the east end: glass box over an open apron level, block faced columns, service wall set 5 m back */
    facade(E(POD.u1, POD.v), E(POD.u1, -POD.v), (L) => {
      glazing('box', 0.2, L - 0.2, POD.soffit + 0.35, POD.top, { rows: [4.2, 5.7, 7.2, 8.7, 9.7], z: 0.02 });
      wall('metal', 0, 0, L, 0, POD.soffit, POD.soffit + 0.35, { off: 0.06 });
      prism('metal', [0, POD.top + 0.05, 0.05], [L, POD.top + 0.05, 0.05], 0.5, 0.14);
      for (let i = 0; i <= 6; i++) { const x = 0.45 + ((L - 0.9) * i) / 6; box('cmu', x - 0.4, x + 0.4, 0, POD.soffit, -0.85, -0.05); }
      for (let i = 0; i < 12; i++) { const x = 3.6 + ((L - 7.2) * i) / 11; tube('yellow', [x, 0, 0.5], [x, 1.05, 0.5], 0.09, 8); disc('yellow', x, 1.05, 0.5, 0.09, 8); }
      for (let i = 0; i < 6; i++) lamp(3.8 + ((L - 7.6) * i) / 5, POD.soffit - 0.2, -0.6);
    }, 'pod');
    ext();
    flat('shade', POD.u1 - 5, POD.u1, -POD.v, POD.v, POD.soffit, true);
    facade(E(POD.u1 - 5, POD.v), E(POD.u1 - 5, -POD.v), (L) => apronLevel(L, POD.soffit, 'cmuD'));
    facade(E(POD.u1 - 5, -POD.v + 0.2), E(POD.u1, -POD.v + 0.2), (L) => wall('cmuD', 0, 0, L, 0, 0, POD.soffit));
    facade(E(POD.u1, POD.v - 0.2), E(POD.u1 - 5, POD.v - 0.2), (L) => wall('cmuD', 0, 0, L, 0, 0, POD.soffit));

    /* --- gate blocks: 13.8 m, paneled, a louver band under the parapet, the big blocks glazed between their gates */
    const nodeFace = (L, glass) => {
      apronLevel(L, POD.soffit, 'cmu', glass ? [[glass[0], glass[1]]] : []);
      wall('metal', 0, 0, L, 0, POD.soffit, POD.soffit + 0.3, { off: 0.06 });
      wall('panel', 0, 0, L, 0, POD.soffit, NODE_H + 0.5);
      prism('metal', [0, NODE_H + 0.5, 0.02], [L, NODE_H + 0.5, 0.02], 0.5, 0.1);
      if (glass) {
        glazing('box', glass[0], glass[1], 4.3, 11.3, { rows: [5.7, 7.2, 8.7, 10.0], z: 0.04, v: [0.1125, 0.9875] });
        for (const x of [glass[0], glass[1]]) prism('metal', [x, 4.2, 0.2], [x, 11.4, 0.2], 0.3, 0.4, [0, 0, 1]);
        decal('louver', 1.4, glass[0] - 2.2, 11.9, 13.1); decal('louver', glass[1] + 2.2, L - 1.4, 11.9, 13.1);
      } else decal('louver', 1.5, L - 1.5, 11.6, 13.1);
    };
    const nodeSide = (L) => { wall('cmu', 0, 0, L, 0, 0, POD.soffit); wall('conc', 0, 0, L, 0, 0, 0.28, { off: 0.05 }); tube('galv', [0.6, 0.3, 0.14], [0.6, NODE_H + 0.2, 0.14], 0.07, 6); box('galv', 0.45, 0.75, NODE_H + 0.2, NODE_H + 0.5, 0.02, 0.3); wall('metal', 0, 0, L, 0, POD.soffit, POD.soffit + 0.3, { off: 0.06 }); wall('panel', 0, 0, L, 0, POD.soffit, NODE_H + 0.5); prism('metal', [0, NODE_H + 0.5, 0.02], [L, NODE_H + 0.5, 0.02], 0.5, 0.1); if (L > 5) glazing('box', 1.6, L - 1.6, 5.0, 8.2, { rows: [7.2], z: 0.03, depth: 0.13 }); };
    const nodeRoof = (a, b, v0, v1, north) => { ext(); flat('roof', a, b, v0, v1, NODE_H); const t = 0.3; wall('metal', a + t, v0 + t, b - t, v0 + t, NODE_H, NODE_H + 0.5); wall('metal', b - t, v0 + t, b - t, v1 - t, NODE_H, NODE_H + 0.5); wall('metal', b - t, v1 - t, a + t, v1 - t, NODE_H, NODE_H + 0.5); wall('metal', a + t, v1 - t, a + t, v0 + t, NODE_H, NODE_H + 0.5); if (north) wall('panel', a, v1, b, v1, POD.top, NODE_H + 0.5); else wall('panel', b, v0, a, v0, POD.top, NODE_H + 0.5); };
    N_NODES.forEach(([a, b], i) => {
      facade(E(b, NODE_N), E(a, NODE_N), (L) => nodeFace(L, i === 2 ? [13.7, 35.7] : null), 'node');
      facade(E(a, NODE_N), E(a, -POD.v), nodeSide); facade(E(b, -POD.v), E(b, NODE_N), nodeSide);
      nodeRoof(a, b, NODE_N, -POD.v, true);
    });
    S_NODES.forEach(([a, b], i) => {
      facade(E(a, NODE_S), E(b, NODE_S), (L) => nodeFace(L, i === 2 ? [10, 31] : null), 'node');
      facade(E(a, POD.v), E(a, NODE_S), nodeSide); facade(E(b, NODE_S), E(b, POD.v), nodeSide);
      nodeRoof(a, b, POD.v, NODE_S);
    });

    /* --- open steel stairs beside the blocks (the dark gratings in the aerial) */
    const stair = (u0, u1, v0, v1, top) => {
      ext();
      for (const u of [u0, u1]) for (const v of [v0, v1]) prism('galv', [u, 0, v], [u, top + 1.1, v], 0.14, 0.14, [0, 0, 1]);
      const n = Math.round(top / 2.45), rise = top / n;
      for (let i = 0; i <= n; i++) {
        const y = i * rise;
        if (i) { box('galv', u0, u1, y - 0.1, y, i % 2 ? v1 - 1.3 : v0, i % 2 ? v1 : v0 + 1.3, { bottom: true }); for (const u of [u0, u1]) prism('galv', [u, y + 1.05, v0], [u, y + 1.05, v1], 0.05, 0.05); prism('galv', [u0, y + 1.05, i % 2 ? v1 : v0], [u1, y + 1.05, i % 2 ? v1 : v0], 0.05, 0.05); }
        if (i < n) { const a = i % 2 ? v1 - 1.3 : v0 + 1.3, b = i % 2 ? v0 + 1.3 : v1 - 1.3, um = (u0 + u1) / 2, ua = i % 2 ? u0 : um, ub = i % 2 ? um : u1; quad('galv', [ua, y, a], [ub, y, a], [ub, y + rise, b], [ua, y + rise, b], null, [um, -50, (a + b) / 2]); quad('dark', [ua, y - 0.02, a], [ub, y - 0.02, a], [ub, y + rise - 0.02, b], [ua, y + rise - 0.02, b], null, [um, 50, (a + b) / 2]); prism('galv', [ua, y + 1.0, a], [ua, y + rise + 1.0, b], 0.05, 0.05); prism('galv', [ub, y + 1.0, a], [ub, y + rise + 1.0, b], 0.05, 0.05); }
      }
    };
    stair(4.6, 7.4, POD.v + 0.2, POD.v + 6.0, POD.top); stair(33.6, 36.4, POD.v + 0.2, POD.v + 6.0, POD.top);
    stair(78.2, 81.0, -POD.v - 6.2, -POD.v - 0.2, POD.top); stair(-65.0, -62.2, -POD.v - 6.0, -POD.v - 0.2, POD.top);

    /* ------------------------------------------------------------------ roof equipment, shared makers */
    const unitBox = (x, z, y, w, d, h) => { box('galv', x - w / 2 - 0.08, x + w / 2 + 0.08, y, y + 0.25, z - d / 2 - 0.08, z + d / 2 + 0.08); box('equip', x - w / 2, x + w / 2, y + 0.25, y + h, z - d / 2, z + d / 2); };
    const fan = (x, z, y, r = 0.4) => { tube('galv', [x, y, z], [x, y + 0.45, z], r * 0.8, 10); tube('galv', [x, y + 0.45, z], [x, y + 0.75, z], r * 1.35, 10, r * 0.9); disc('galv', x, y + 0.75, z, r * 0.9, 10); tube('galv', [x, y + 0.38, z], [x, y + 0.45, z], r * 1.4, 10, r * 1.35); };
    const vent = (x, z, y, h = 0.7) => { tube('galv', [x, y, z], [x, y + h, z], 0.07, 6); tube('galv', [x, y + h, z], [x, y + h + 0.12, z], 0.13, 6, 0.07); };
    const condensers = (x, z, y, n, dx, dz) => { for (let i = 0; i < n; i++) { const cx = x + i * dx, cz = z + i * dz; box('equip', cx - 0.45, cx + 0.45, y + 0.1, y + 1.0, cz - 0.45, cz + 0.45, { top: 'dark' }); } };
    const pipeRun = (pts, y, r = 0.05) => { for (let i = 1; i < pts.length; i++) { tube('galv', [pts[i - 1][0], y, pts[i - 1][1]], [pts[i][0], y, pts[i][1]], r, 6); } for (const p of kit.resample(pts, 2.4)) box('paver', p[0] - 0.12, p[0] + 0.12, y - 0.3, y - r, p[1] - 0.12, p[1] + 0.12); };
    const drain = (x, z, y) => { disc('dark', x, y + 0.015, z, 0.22, 8); tube('galv', [x, y, z], [x, y + 0.1, z], 0.13, 8, 0.03); };
    const flood = (x, z, y, h, aim, heads = 3) => {                                   // roof mounted apron floodlights
      tube('galv', [x, y, z], [x, y + h, z], 0.11, 8, 0.07);
      const side = [-aim[1], aim[0]];
      prism('galv', [x - side[0] * 0.9, y + h, z - side[1] * 0.9], [x + side[0] * 0.9, y + h, z + side[1] * 0.9], 0.08, 0.08);
      for (let i = 0; i < heads; i++) { const o = (i - (heads - 1) / 2) * 0.7, hx = x + side[0] * o + aim[0] * 0.2, hz = z + side[1] * o + aim[1] * 0.2; prism('dark', [hx, y + h - 0.05, hz], [hx + aim[0] * 0.5, y + h - 0.2, hz + aim[1] * 0.5], 0.5, 0.14); prism('glow', [hx + aim[0] * 0.03, y + h - 0.14, hz + aim[1] * 0.03], [hx + aim[0] * 0.47, y + h - 0.28, hz + aim[1] * 0.47], 0.42, 0.02); }
    };
    const mast = (x, z, y) => { tube('galv', [x, y, z], [x, y + 5.5, z], 0.05, 6, 0.03); for (const [dx, h, l] of [[0.5, 4.2, 2.2], [-0.5, 3.6, 1.6], [0, 5.5, 1.4]]) { prism('galv', [x, y + h, z], [x + dx, y + h, z], 0.03, 0.03); tube('metal', [x + dx, y + h - 0.3, z], [x + dx, y + h + l, z], 0.018, 5); } box('equip', x - 0.3, x + 0.3, y, y + 0.9, z + 0.2, z + 0.6); };

    /* --- on the hall roof: eight smoke vent hoods in pairs with paver pads, the walkway, drains, a joint */
    ext();
    const paver = (u, v) => box('paver', u - 0.29, u + 0.29, HALL.deck, HALL.deck + 0.05, v - 0.29, v + 0.29);
    const hoods = [];
    for (const u of [-67.0, -30.3, 18.6, 54.6]) for (const v of [-7.1, 5.8]) hoods.push([u, v]);
    hoods.push([-70.2, -10.6]);
    for (const [u, v] of hoods) {
      box('galv', u - 1.75, u + 1.75, HALL.deck, HALL.deck + 0.35, v - 1.3, v + 1.3);
      box('louver', u - 1.6, u + 1.6, HALL.deck + 0.35, HALL.deck + 1.0, v - 1.15, v + 1.15, { noTop: true });
      quad('dark', [u - 1.75, HALL.deck + 1.0, v + 1.3], [u + 1.75, HALL.deck + 1.0, v + 1.3], [u + 1.75, HALL.deck + 1.25, v], [u - 1.75, HALL.deck + 1.25, v]);
      quad('dark', [u + 1.75, HALL.deck + 1.0, v - 1.3], [u - 1.75, HALL.deck + 1.0, v - 1.3], [u - 1.75, HALL.deck + 1.25, v], [u + 1.75, HALL.deck + 1.25, v]);
      for (let a = -2.56; a <= 2.6; a += 0.64) { paver(u + a, v - 1.95); paver(u + a, v + 1.95); }
      for (let a = -1.31; a <= 1.4; a += 0.655) { paver(u - 2.56, v + a); paver(u + 2.56, v + a); }
    }
    for (let u = -64.2; u < 52; u += 1.07) paver(u, -0.5);
    for (const u of [-67.0, -30.3, 18.6]) for (let v = -4.6; v < 3.6; v += 1.07) paver(u, v);
    for (let i = 0; i < 9; i++) { const v = -4.6 + i * 0.95; paver(54.6 - (i < 4 ? i * 0.45 : (8 - i) * 0.45) - (i === 4 ? 0.2 : 0), v); }
    for (let k = -7; k <= 7; k++) { const u = Math.max(HALL.u0 + 2, Math.min(HALL.u1 - 2, 0.4 + BAY * k)); drain(u, -11.8, HALL.deck); drain(u, 11.8, HALL.deck); }
    box('metal', -5.9, -5.5, HALL.deck, HALL.deck + 0.3, -HALL.v + 0.3, HALL.v - 0.3);
    for (let i = 0; i < 16; i++) vent(HALL.u0 + 6 + rnd() * 140, (rnd() < 0.5 ? -1 : 1) * (8.5 + rnd() * 4), HALL.deck, 0.5 + rnd() * 0.4);
    mast(71.5, -10.5, HALL.deck);
    flood(-73.3, -CAN.v + 0.5, CAN.yIn - CAN.drop, 2.2, [0, -1]); flood(23.7, -CAN.v + 0.5, CAN.yIn - CAN.drop, 2.2, [0, -1]);
    flood(-40, CAN.v - 0.5, CAN.yIn - CAN.drop, 2.2, [0, 1]); flood(30, CAN.v - 0.5, CAN.yIn - CAN.drop, 2.2, [0, 1]);
    flood(CAN.u1 - 0.5, -CAN.v + 0.5, CAN.yIn - CAN.drop, 1.6, [0.7, -0.7], 4); flood(CAN.u1 - 0.5, CAN.v - 0.5, CAN.yIn - CAN.drop, 1.6, [0.7, 0.7], 4);
    /* --- on the gate blocks */
    flood(-49.6, NODE_N + 0.6, NODE_H + 0.5, 3.2, [0, -1]); flood(0.5, NODE_N + 0.6, NODE_H + 0.5, 3.2, [0, -1]); flood(73.4, NODE_N + 0.6, NODE_H + 0.5, 3.2, [0, -1]);
    unitBox(41.5, -24.6, NODE_H, 3.0, 3.2, 1.9); for (let i = 0; i < 7; i++) vent(40 + i * 5.2, -26.6, NODE_H); fan(58, -23.4, NODE_H); fan(66.5, -23.2, NODE_H);
    unitBox(5.8, -24.2, NODE_H, 2.6, 2.2, 1.5); fan(9.8, -25.6, NODE_H); vent(1.4, -26.4, NODE_H); unitBox(-55, -24.2, NODE_H, 2.6, 2.2, 1.5); fan(-51, -25.8, NODE_H);
    /* south blocks, as the aerial shows them: a unit near the west end, condensers in fours, fans with soot around them */
    unitBox(41.6, 24.6, NODE_H, 3.0, 3.0, 2.0); fan(52.4, 22.4, NODE_H, 0.5); fan(70.2, 22.2, NODE_H, 0.5); fan(72.6, 25.9, NODE_H);
    box('louver', 64.2, 66.8, NODE_H, NODE_H + 1.7, 21.3, 25.4, { top: 'dark' });
    condensers(60.2, 25.2, NODE_H, 4, 1.25, 0); pipeRun([[62.2, 21.4], [62.2, 24.4], [62.2, 26.9]], NODE_H + 0.35, 0.06);
    for (let i = 0; i < 6; i++) vent(39 + i * 7.3, 26.6, NODE_H);
    condensers(22.6, 22.6, NODE_H, 4, 0.0, 1.2); pipeRun([[21.4, 21.2], [21.4, 26.8]], NODE_H + 0.35, 0.06); fan(15.6, 24.9, NODE_H); vent(18.6, 22, NODE_H);
    unitBox(-31.5, 24.2, NODE_H, 2.4, 2.2, 1.5); condensers(-26, 22.4, NODE_H, 3, 0, 1.2); fan(-33.8, 26, NODE_H);
    /* podium roof ledges under the canopy */
    for (let i = 0; i < 9; i++) { vent(-78 + i * 18.5, 17.6, POD.top); vent(-74 + i * 18.5, -17.4, POD.top); }
    for (let k = -6; k <= 6; k++) { drain(6.5 + BAY * k, 19.2, POD.top); drain(6.5 + BAY * k, -19.2, POD.top); }

    /* ================================================================== THE OLD CONCOURSE AND THE DRUM */
    frame();
    const OLD_H = 16.0, BAY_D = 3.5;
    const SOUTH = [[X_CUT, 2.6], [-288.27, -2.98], [-267.75, -12.58], [-254.39, -19.22], [-181.7, -19.4]];      // the upper wall, west to east
    const BAYF = kit.offset(SOUTH, -BAY_D);                                                                    // the face of the lower bay
    BAYF[0] = [X_CUT, BAYF[0][1] + (X_CUT - BAYF[0][0]) * ((BAYF[1][1] - BAYF[0][1]) / (BAYF[1][0] - BAYF[0][0]))];
    BAYF[4] = [-181.7, BAYF[4][1]];
    const DRUM_S = [[-298.5, -21.0], [-292.1, -22.6], [-285.6, -24.2], [-279.2, -26.45], [-273.4, -29.0], [-268.9, -32.9], [-266.3, -35.5], [-263.7, -38.7], [-262.7, -41.9]];
    const DRUM = [[-262.1, -46.45], [-262.6, -48.7], [-263.9, -51.5], [-266.8, -53.8], [-270.8, -55.35], [-275.1, -56.4], [-279.5, -56.9], [-286.2, -56.94], [-291.1, -56.75], [-295.1, -56.35], [-297.95, -55.85], [X_CUT, -55.4], [X_CUT, -20.6]].concat(DRUM_S);
    const MAIN = [[-181.7, -47.0], [-260.5, -47.0], [-262.1, -46.45], [-262.7, -41.9], [-263.7, -38.7], [-266.3, -35.5], [-268.9, -32.9], [-273.4, -29.0], [-273.4, -18.0], [X_CUT, -17.5]].concat(SOUTH);
    const LINK = [[X_CUT, -20.6]].concat(DRUM_S.slice(0, 5), [[-273.4, -18.0], [X_CUT, -17.5]]);
    /* main volume: concrete, with a parapet and coping; the roof with its penthouse */
    const atCut = (a, b) => Math.abs(a[0] - X_CUT) < 0.5 && Math.abs(b[0] - X_CUT) < 0.5;     // an edge on the old slice edge: the west part joins there
    ring('conc', MAIN, 0, OLD_H + 0.6, atCut);
    poly('roof', MAIN, OLD_H);
    {
      const inner = kit.offset(ring(null, MAIN, 0, 0, () => true), 0.35, true);
      ring('metal', inner, OLD_H, OLD_H + 0.6, atCut, true);
      inner.forEach((p, i) => { const q = inner[(i + 1) % inner.length]; if (!atCut(p, q)) prism('metal', [p[0], OLD_H + 0.62, p[1]], [q[0], OLD_H + 0.62, q[1]], 0.9, 0.08); });
    }
    /* south side: the lower bay with its sloped metal roof and ribbon of glass; above it tall windows between piers */
    for (let i = 0; i < 4; i++) {
      const a = BAYF[i], b = BAYF[i + 1], sa = SOUTH[i], sb = SOUTH[i + 1];
      quad('seam', [a[0], 8.7, a[1]], [b[0], 8.7, b[1]], [sb[0], 10.1, sb[1]], [sa[0], 10.1, sa[1]], [0, 0, kit.dist(a, b) / 2.4, 1.6], [0, -100, 0]);
      facade(a, b, (L) => {
        apronLevel(L, 3.9, 'conc');
        wall('conc', 0, 0, L, 0, 3.9, 8.7);
        prism('metal', [0, 8.72, 0.1], [L, 8.72, 0.1], 0.5, 0.16);
        const n = Math.max(1, Math.round(L / 9.144)), m = L / n;
        for (let k = 0; k < n; k++) glazing('box', k * m + 0.55, (k + 1) * m - 0.55, 5.0, 7.9, { rows: [7.0], z: 0.04, depth: 0.14, v: [0.11, 0.47] });
        for (let k = 0; k <= n; k++) prism('conc', [k * m, 0, 0.18], [k * m, 8.7, 0.18], 0.75, 0.4, [0, 0, 1]);
      }, 'old');
      facade(sa, sb, (L) => {
        const n = Math.max(1, Math.round(L / 9.144)), m = L / n;
        for (let k = 0; k < n; k++) glazing('box', k * m + 0.7, (k + 1) * m - 0.7, 10.8, 15.0, { rows: [12.2, 13.6], z: 0.05, depth: 0.16, v: [0.2, 0.86] });
        for (let k = 0; k <= n; k++) prism('conc', [k * m, 10.1, 0.25], [k * m, OLD_H + 0.6, 0.25], 0.9, 0.5, [0, 0, 1]);
        wall('metal', 0, 0, L, 0, 15.3, 15.75, { off: 0.3 });
      });
    }
    quad('conc', [BAYF[4][0], 0, BAYF[4][1]], [SOUTH[4][0], 0, SOUTH[4][1]], [SOUTH[4][0], 10.1, SOUTH[4][1]], [BAYF[4][0], 8.7, BAYF[4][1]], [0, 0, 0.6, 1.5], [-200, 5, -15]);
    /* north side of the arm: a few high windows, and the lower buildings in front of it */
    facade([-181.7, -47.0], [-260.5, -47.0], (L) => { for (let k = 0; k < 8; k++) glazing('box', 4 + k * 9.4, 10.5 + k * 9.4, 11.2, 14.6, { rows: [12.9], z: 0.05, v: [0.2, 0.86] }); });
    box('seam', -218.9, -206.0, OLD_H, OLD_H + 5.0, -28.7, -19.8, { top: 'roof' });               // penthouse
    facade([-218.9, -19.8], [-206.0, -19.8], (L) => { decal('louver', 1.2, L - 1.2, OLD_H + 1.6, OLD_H + 4.0); });
    facade([-206.0, -28.7], [-218.9, -28.7], (L) => { decal('louver', 1.2, 6, OLD_H + 1.6, OLD_H + 4.0); decal('door', 8.6, 10.5, OLD_H, OLD_H + 2.25, cell(1)); });
    box('dark', -214.6, -212.4, OLD_H + 5.0, OLD_H + 5.25, -25.6, -23.0); mast(-208.2, -27.4, OLD_H + 5.0); fan(-216.5, -22.4, OLD_H + 5.0); vent(-210, -21.4, OLD_H + 5.0);
    box('equip', -196.0, -194.8, OLD_H + 0.2, OLD_H + 1.5, -27.6, -22.2, { top: 'dark' }); fan(-202.4, -21.6, OLD_H); fan(-192.4, -21.4, OLD_H);       // condenser bank and fans east of it
    unitBox(-254.4, -41.2, OLD_H, 4.2, 6.0, 2.2); fan(-250.6, -39.0, OLD_H, 0.55); pipeRun([[-248.8, -43.2], [-248.8, -26]], OLD_H + 0.35);
    for (const [x, z] of [[-236.2, -44.6], [-233.6, -43.0], [-236.4, -41.2]]) box('roof', x - 0.9, x + 0.9, OLD_H, OLD_H + 0.3, z - 0.9, z + 0.9);
    fan(-213.2, -41.4, OLD_H, 0.5); box('metal', -238.6, -238.3, OLD_H, OLD_H + 0.3, -46.4, -20.0);
    for (let i = 0; i < 14; i++) vent(-296 + rnd() * 110, -16 - rnd() * 2 + (rnd() < 0.5 ? -26 * rnd() : 0), OLD_H, 0.6);
    for (let x = -246; x < -184; x += 18.3) { drain(x, -23.6, OLD_H); drain(x, -43.2, OLD_H); }
    flood(-259.3, -18.7, OLD_H + 0.6, 9, [0.1, 1], 2); flood(-231.3, -18.9, OLD_H + 0.6, 9, [0, 1], 2); flood(-196, -19.9, OLD_H + 0.6, 9, [0, 1], 2); flood(-283, -4.9, OLD_H + 0.6, 9, [0.42, 0.9], 2);
    /* gate 13 leaves from apron level: its hold room building, then the service blocks either side */
    {
      const x0 = -230.8, x1 = -207.6, zN = -57.7, zS = -47.0;
      ring('panel', [[x0, zN], [x0, zS], [x1, zS], [x1, zN]], 0, 7.2);
      quad('seam', [x0 - 0.4, 7.15, zN - 0.5], [x1 + 0.4, 7.15, zN - 0.5], [x1 + 0.4, 8.5, zS], [x0 - 0.4, 8.5, zS], [0, 0, (x1 - x0) / 2.4, 4.5], [0, -100, 0]);
      for (const x of [x0, x1]) quad('panel', [x, 7.2, zN], [x, 7.2, zS], [x, 8.5, zS], [x, 7.85, (zN + zS) / 2], [0, 2.3, 3.5, 2.8], [-219, 7, -52]);
      facade([x1, zN], [x0, zN], (L) => { glazing('box', 2, 9.4, 0.9, 3.3, { rows: [2.5], z: 0.04, v: [0.11, 0.41] }); glazing('box', 14.2, 21.4, 0.9, 3.3, { rows: [2.5], z: 0.04, v: [0.11, 0.41] }); decal('door', 10.6, 12.8, 0, 2.4, cell(3)); box('metal', 9.8, 13.6, 2.75, 2.9, 0, 2.2, { bottom: true }); decal('sign', 11.2, 12.2, 3.2, 4.2, signUV(13)); lamp(11.7, 2.55, 1.2); });
      ring('conc', [[-255, -55], [-255, -47], [x0, -47], [x0, -55]], 0, 5.0); flat('roof', -255, x0, -55, -47, 5.0);
      unitBox(-250, -51, 5.0, 3.4, 4.6, 2.3); unitBox(-243.4, -51.2, 5.0, 3.0, 4.2, 2.1); unitBox(-236.6, -51.2, 5.0, 3.0, 4.2, 2.1); prism('equip', [-250, 6.4, -48.3], [-236, 6.4, -48.3], 0.7, 0.6);
      ring('conc', [[x1, -59], [x1, -47], [-185, -47], [-185, -59]], 0, 5.5); flat('roof', x1, -185, -59, -47, 5.5);
      facade([-185, -59], [x1, -59], (L) => { for (let k = 0; k < 4; k++) decal('door', 2.2 + k * 5.2, 5.6 + k * 5.2, 0, 3.6, cell(0)); lamp(11.4, 4.2, 0); });
      fan(-200, -53, 5.5); fan(-192, -55, 5.5); unitBox(-196, -50.6, 5.5, 3.6, 2.4, 1.7);
      box('roof', -262.7, -256.3, 0, 3.2, -67, -50.3);
      facade([-256.3, -67], [-262.7, -67], (L) => { decal('door', 1.4, 5.0, 0, 2.9, cell(0)); });
    }
    /* the low glazed link between the wing and the drum */
    ring('conc', LINK, 0, 6.0, atCut); poly('seam', LINK, 6.0);
    /* the drum: glass in two tall storeys behind vertical fins, a thin roof that sails past the wall */
    {
      const P = ring(null, DRUM, 0, 0, () => true), H = 17.5;
      let run = 0;
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length], L = kit.dist(p, q), cut = Math.abs(p[0] - X_CUT) < 0.01 && Math.abs(q[0] - X_CUT) < 0.01;
        if (!cut) {                                              // the cut edge is where the drum's west half joins
          wall('conc', p[0], p[1], q[0], q[1], 0, 0.9, { u0: run });
          wall('box', p[0], p[1], q[0], q[1], 0.9, 16.5, { uv: [run / 6.096, 0.1, (run + L) / 6.096, 1.62] });
          wall('metal', p[0], p[1], q[0], q[1], 16.5, H, { u0: run });
          facade(p, q, (LL) => { const n = Math.max(1, Math.round(LL / 1.6)); for (let k = 0; k < n; k++) prism('metal', [((k + 0.5) * LL) / n, 0.9, 0.28], [((k + 0.5) * LL) / n, 16.7, 0.28], 0.1, 0.55, [0, 0, 1]); for (const y of [0.9, 8.6, 9.5, 16.5]) prism('metal', [0, y, 0.06], [LL, y, 0.06], 0.14, 0.12); });
        }
        run += L;
      });
      const over = kit.offset(P, -1.5, true).map((p) => [Math.max(X_CUT, p[0]), p[1]]);
      poly('roof', over, H + 0.3); poly('metal', over, H, true); ring('metal', over, H, H + 0.3);
      for (const [x, z] of [[-280, -42], [-288, -36], [-272, -47], [-292, -48]]) vent(x, z, H + 0.3);
      fan(-284, -30, H + 0.3, 0.5);
    }

    /* ================================================================== THE BRIDGE DOORS */
    const doors = [];
    for (const g of ctx.gates || []) {
      if (!g.bridge || g.bridge.gateEnd[0] < X_CUT + 3) continue;
      const G = g.bridge.gateEnd, path = g.bridge.path || [G, g.bridge.doorEnd];
      const dl = kit.dist(path[0], path[1]) || 1, d = [(path[1][0] - path[0][0]) / dl, (path[1][1] - path[0][1]) / dl];
      let near = null, hit = null;
      for (const f of faces) {
        const rx = G[0] - f.a[0], rz = G[1] - f.a[1], along = rx * f.t[0] + rz * f.t[1], s = rx * f.n[0] + rz * f.n[1];
        const m = Math.min(2.1, f.L / 2), ac = Math.max(m, Math.min(f.L - m, along)), dist = Math.hypot(along - ac, s);
        if (!near || dist < near.dist) near = { f, along: ac, s, dist };
        const nd = f.n[0] * d[0] + f.n[1] * d[1];
        if (nd > 0.35) { const t = -s / nd, al = along + t * (f.t[0] * d[0] + f.t[1] * d[1]); if (al > -0.5 && al < f.L + 0.5 && (!hit || Math.abs(t) < Math.abs(hit.t))) hit = { f, along: Math.max(m, Math.min(f.L - m, al)), s: -t * nd, t }; }
      }
      const use = near && near.s > 0.3 && near.dist < 7 ? near : hit || near;
      if (!use) continue;
      const f = use.f, W = [f.a[0] + f.t[0] * use.along, f.a[1] + f.t[1] * use.along], n = f.n;
      const reach = use === near ? Math.max(0, near.s) : Math.max(0, use.s);          // how far the map's bridge end stands clear of the wall
      at(W, n);
      let z0 = 0;
      if (f.kind === 'old') { box('conc', -3.4, 3.4, 0, 11.4, -BAY_D, 0.7, { top: 'roof' }); wall('metal', -3.4, 0.7, 3.4, 0.7, 11.0, 11.4, { off: 0.05 }); decal('louver', -2.4, 2.4, 9.75, 10.7, null, 0.74); z0 = 0.7; }
      const len = Math.max(reach, z0), y0 = FLOOR, yT = FLOOR + 2.75;
      box('metal', -1.95, 1.95, y0 - 0.45, yT + 0.45, z0, z0 + 0.5, { bottom: true });                                // the portal on the wall
      if (len > z0 + 0.9) {                                                                                         // a fixed link out to the bridge
        box('metal', -1.55, 1.55, y0 - 0.35, yT + 0.2, z0 + 0.5, len, { bottom: true });
        for (let z = z0 + 0.9; z < len - 0.2; z += 0.8) prism('galv', [-1.57, y0 - 0.35, z], [-1.57, yT + 0.2, z], 0.05, 0.04, [1, 0, 0]);
        for (const sx of [-1, 1]) { wall('box', sx * 1.57, sx > 0 ? len - 0.4 : z0 + 0.9, sx * 1.57, sx > 0 ? z0 + 0.9 : len - 0.4, y0 + 0.95, y0 + 2.0, { uv: [0.05, 0.2, 0.45, 0.45] }); tube('metal', [sx * 1.1, 0, len - 0.5], [sx * 1.1, y0 - 0.35, len - 0.5], 0.14, 8); }
        prism('metal', [-1.1, y0 - 0.45, len - 0.5], [1.1, y0 - 0.45, len - 0.5], 0.2, 0.2);
      }
      const zf = Math.max(len, z0 + 0.5);
      wall('door', -1.4, zf, 1.4, zf, y0, yT, { uv: cell(3), off: 0.03 });
      const n16 = parseInt(g.ref, 10);
      if (n16 >= 1 && n16 <= 16) { const sx = f.kind === 'old' ? 0 : 3.0, sy = f.kind === 'old' ? 8.0 : yT + 0.9; wall('sign', sx - 0.75, z0, sx + 0.75, z0, sy, sy + 1.5, { uv: signUV(n16), off: 0.06 }); box('metal', sx - 0.8, sx + 0.8, sy - 0.05, sy + 1.55, z0, z0 + 0.04); }
      lamp(-2.5, yT + 0.3, z0);
      doors.push({ ref: g.ref, p: [W[0] + n[0] * zf, W[1] + n[1] * zf], wall: W, out: n, y: FLOOR });
    }
    AUS.terminal = { floor: FLOOR, doors };

    /* ================================================================== THE WEST TERMINAL
       Everything west of the old slice edge. Drawn after all of the above, so the random numbers, frames and
       batches of the east end are exactly what they were. */
    westTerminal();
    function westTerminal() {
      frame();
      const CUTS = [-420, -540, -680, -790];
      const tileAt = (x) => (x >= X_CUT ? 'east' : x >= -420 ? 'w1' : x >= -540 ? 'w2' : x >= -680 ? 'w3' : x >= -790 ? 'w4' : 'w5');
      const go = (x) => tile(tileAt(x));
      const LENS_H = 23.4, STRIP_H = 11.5, CONN_H = 15.5, LAND_H = 17.0, CON_H = 12.0, SPINE_H = 17.0, END_H = 19.5, WING_H = 12.0, CURB = 6.0, CAN_H = 12.0, LBAY = 12.6;
      const tbl = (rows) => rows.slice().sort((a, b) => a[0] - b[0]);
      const interp = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); } return t[t.length - 1][1]; };

      /* --- textures and materials of the 1999 building (painted now, after the east end, from the same generator) */
      T.gran = kit.canvasTexture(256, 256, (g, w, h) => {      // flamed granite of the landside piers, 1.2 m tile, slabs 0.6 m high
        g.fillStyle = '#8d817b'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { const k = rnd(); g.fillStyle = k < 0.45 ? `rgba(66,58,56,${0.3 + rnd() * 0.4})` : k < 0.8 ? `rgba(198,168,156,${0.3 + rnd() * 0.4})` : `rgba(238,234,228,${0.4 + rnd() * 0.4})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5); }
        g.fillStyle = 'rgba(40,36,34,0.6)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 128, w, 2); g.fillRect(0, 0, 2, h);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 2, w, 1); g.fillRect(0, 130, w, 1);
      }, { repeat: [1, 1] });
      T.roofW = kit.canvasTexture(256, 256, (g, w, h) => {     // the newer white membrane of the west end block, 8 m tile
        g.fillStyle = '#e4e3de'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(150,146,136,${0.04 + rnd() * 0.08})`); gr.addColorStop(1, 'rgba(150,146,136,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
        speck(g, w, h, 1500, 0.05);
        for (let c = 0; c < 4; c++) { g.fillStyle = 'rgba(120,118,110,0.25)'; g.fillRect(c * 64, 0, 1, h); }
      }, { repeat: [1, 1] });
      /* the clerestory glass: a 6.096 m tile, four panes across; inside, the steel deck and pipe trusses of the 1999 roof */
      T.lensMap = kit.canvasTexture(512, 512, (g) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const k = rnd() * 20; g.fillStyle = lean ? `rgb(${58 + k},${68 + k},${90 + k})` : `rgb(${44 + k},${62 + k},${74 + k})`; g.fillRect(c * 128, r * 128, 128, 128); } }, { repeat: [1, 1] });
      const lensLean = (g, w, h) => {                          // 12 m of the old roof from inside, four lit unevenly
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        [0.9, 0.55, 1, 0.4].forEach((k, b) => {
          const x = (b * w) / 4;
          fill(g, x, 0, w / 4, h, warm(0.5 * k), warm(0.2 * k));
          fill(g, x, 190, w / 4, 120, warm(0.75 * k, 0.8), warm(0.4 * k, 0));
          g.fillStyle = warm(1, 0.5 + 0.5 * k);
          for (let c = 0; c < 4; c++) { g.fillRect(x + c * 64 + 12, 188, 40, 9); g.fillRect(x + c * 64 + 24, 64, 16, 6); }
        });
        g.strokeStyle = 'rgba(30,18,10,0.55)'; g.lineWidth = 5;
        for (let x = 0; x < w; x += 256) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 256, 70); g.moveTo(x, 170); g.lineTo(x + 256, 170); for (let s = 0; s < 4; s++) { g.moveTo(x + s * 64, 170); g.lineTo(x + s * 64 + 32, 70); g.lineTo(x + s * 64 + 64, 170); } g.stroke(); }
        g.fillStyle = 'rgba(16,10,8,0.85)'; for (let x = 0; x <= w; x += 256) g.fillRect(x - 7, 0, 14, h);
      };
      T.lensGlow = kit.canvasTexture(lean ? 1024 : 512, 512, lean ? lensLean : (g, w, h) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgb(168,156,138)'); gr.addColorStop(0.45, 'rgb(118,108,94)'); gr.addColorStop(1, 'rgb(52,44,36)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(70,64,56,0.55)'; for (let x = 0; x < w; x += 12) g.fillRect(x, 0, 3, h * 0.3);             // ribs of the steel deck
        g.strokeStyle = 'rgba(214,210,200,0.85)'; g.lineWidth = 5;                                                     // a pipe truss across each half tile
        for (const x0 of [0, 256]) { g.beginPath(); g.moveTo(x0, 70); g.lineTo(x0 + 256, 70); g.moveTo(x0, 170); g.lineTo(x0 + 256, 170); for (let s = 0; s < 4; s++) { g.moveTo(x0 + s * 64, 170); g.lineTo(x0 + s * 64 + 32, 70); g.lineTo(x0 + s * 64 + 64, 170); } g.stroke(); }
        for (let c = 0; c < 8; c++) { g.fillStyle = 'rgba(255,238,206,0.95)'; g.fillRect(c * 64 + 26, 196, 12, 6); }
        g.fillStyle = 'rgba(18,14,10,0.9)'; g.fillRect(0, 0, 9, h); g.fillRect(w / 2 - 4, 0, 8, h);
      }, { repeat: [1, 1] });
      T.signs2 = kit.canvasTexture(512, 512, (g) => {          // gate numbers 16 to 40, white on blue as at AUS
        for (let n = 16; n <= 40; n++) { const i = n - 16, x = (i % 5) * 102.4, y = Math.floor(i / 5) * 102.4; g.fillStyle = '#eef2f6'; g.fillRect(x, y, 102.4, 102.4); g.fillStyle = '#1d5fb4'; g.fillRect(x + 6, y + 6, 90.4, 90.4); g.fillStyle = '#fff'; g.font = '700 62px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x + 51.2, y + 56); }
      });
      const signUV2 = (n) => { const i = n - 16, c = i % 5, r = Math.floor(i / 5); return [c / 5, 1 - (r + 1) / 5, (c + 1) / 5, 1 - r / 5]; };
      Object.assign(M, {
        apanel: std({ map: T.panel, color: 0xb6c0c8, roughness: 0.5, metalness: 0.3 }),                // the 1999 aluminum panels, cool light gray
        gran: std({ map: T.gran, roughness: 0.45, metalness: 0.05 }),
        lens: std({ map: T.lensMap, emissive: 0xffffff, emissiveMap: T.lensGlow, emissiveIntensity: 0.15, normalMap: T.hallNorm, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.06, metalness: 0.9, envMapIntensity: 1.25 }),
        roofD: std({ map: T.roof, color: 0x7c7a73, roughness: 0.93 }),
        roofW: std({ map: T.roofW, roughness: 0.85 }),
        sky: std({ color: 0x30404b, roughness: 0.08, metalness: 0.85, envMapIntensity: 1.4 }),
        sign2: std({ map: T.signs2, emissive: 0xffffff, emissiveMap: T.signs2, emissiveIntensity: 0.45, roughness: 0.5 }),
      });
      if (lean) { T.lensGlow.repeat.x = 0.5; M.lens.emissiveIntensity = 0.55; signGlow(M.sign2); footGlow(M.gran, 1.1, true); }
      Object.assign(TS, { apanel: [3.048, 3.048], gran: [1.2, 1.2], roofD: [8, 8], roofW: [8, 8] });

      /* --- what was measured (ref/terminal2/west.jpg, zoom 19, read with tools-terminal2/profile.js and grid.js) */
      const TIP = [-596.4, -10.5];                              // where the crescent, the strip and the west concourse meet
      const ARC = tbl([TIP, [-590, -8.0], [-580, -5.3], [-570, -2.6], [-560, 0.0], [-550, 3.6], [-540, 6.6], [-530, 9.6], [-520, 12.6], [-510, 15.0], [-500, 17.2], [-490, 18.6], [-480, 20.0], [-470, 21.2], [-460, 22.0], [-450, 22.5], [-440, 22.6], [-430, 22.5], [-420, 22.2], [-410, 21.6], [-400, 20.5], [-390, 19.0], [-380, 17.3], [-370, 15.5], [-360, 13.5], [-350, 11.0], [-340, 8.0], [-330, 4.75], [-327, 3.7]]);
      const NORTH = tbl([TIP, [-585, -10.2], [-570, -10.6], [-550, -11.0], [-530, -11.4], [-510, -11.9], [-490, -12.4], [-470, -13.0], [-450, -13.6], [-430, -14.2], [-410, -14.6], [-390, -15.4], [-370, -16.0], [-350, -16.9], [-327, -17.0], [-324.5, -17.0]]);
      const LSOUTH = tbl([TIP, [-584.3, -19.9], [-560, -19.7], [-500, -20.5], [-440, -21.0], [-400, -21.5], [-340, -23.5], [-324.5, -24.0]]);
      const OUT = [[-327, 12.6], [-334.1, 14.6], [-353.4, 19.8], [-377.2, 24.9], [-394.8, 27.5], [-397, 27.7], [-412.3, 29.4], [-438.9, 29.8], [-458.1, 30.1], [-461.4, 30.1], [-483, 27.2], [-501.6, 24.6], [-502.7, 24.5], [-505.8, 23.9], [-518.8, 21.3], [-541.6, 15.3], [-564.6, 7.9], [-579.3, 1.7], TIP];
      const OUTT = tbl(OUT);
      const zA = (x) => interp(ARC, x), zN = (x) => interp(NORTH, x), zL = (x) => interp(LSOUTH, x), zO = (x) => interp(OUTT, x);
      const stations = (x0, x1, step, extra) => [...new Set([x0, x1].concat(extra || [], CUTS, (() => { const a = []; for (let x = Math.ceil(x1 / step) * step; x < x0; x += step) a.push(x); return a; })()).map((x) => Math.round(x * 100) / 100))].filter((x) => x <= x0 + 1e-6 && x >= x1 - 1e-6).sort((a, b) => b - a);
      const ST = stations(-324.5, TIP[0], 5, [].concat(ARC, NORTH, LSOUTH, OUT).map((p) => p[0]));

      /* --- shared makers. Walls are drawn in a facade's frame: x along it, z out of the face. */
      const faces2 = [];
      /** flat bands between two curves z0(x) < z1(x), station by station, each in its tile */
      const band = (name, xs, f0, f1, y, down) => {
        for (let i = 1; i < xs.length; i++) {
          const a = xs[i - 1], b = xs[i], pts = [];
          for (const p of [[a, f0(a)], [a, f1(a)], [b, f1(b)], [b, f0(b)]]) if (!pts.length || kit.dist(p, pts[pts.length - 1]) > 0.02) pts.push(p);
          if (pts.length > 3 && kit.dist(pts[0], pts[pts.length - 1]) < 0.02) pts.pop();
          if (pts.length < 3) continue;
          go((a + b) / 2); frame(); poly(name, pts, y, down);
        }
      };
      /** a wall along a polyline, face on the right hand of the walk, cut at the tile edges. fn(L, run) draws a piece. */
      const along = (pts, fn, kind) => {
        let run = 0;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], cs = CUTS.filter((c) => (a[0] - c) * (b[0] - c) < 0).sort((p, q) => (a[0] > b[0] ? q - p : p - q));
          const sub = [a].concat(cs.map((c) => [c, a[1] + ((b[1] - a[1]) * (c - a[0])) / (b[0] - a[0])]), [b]);
          for (let k = 1; k < sub.length; k++) {
            const p = sub[k - 1], q = sub[k], L = kit.dist(p, q);
            if (L < 0.05) continue;
            go((p[0] + q[0]) / 2);
            facade(p, q, (LL) => fn(LL, run));
            if (kind) faces2.push({ a: p, b: q, L, n: [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], t: [(q[0] - p[0]) / L, (q[1] - p[1]) / L], kind });
            run += L;
          }
        }
        frame();
      };
      const cap = (L, y, h) => { wall('metal', L, -0.3, 0, -0.3, y, y + h); prism('metal', [0, y + h + 0.04, -0.12], [L, y + h + 0.04, -0.12], 0.46, 0.08); };
      const piers = (L, u0, step, mat, y0, y1, w, d) => { for (let p = Math.ceil((u0 + 0.3) / step) * step; p < u0 + L - 0.3; p += step) prism(mat, [p - u0, y0, d / 2], [p - u0, y1, d / 2], w, d, [0, 0, 1]); };
      const plain = (y0, y1, capY, mat) => (L, u0) => { wall(mat || 'apanel', 0, 0, L, 0, y0, y1, { u0 }); if (capY !== undefined) cap(L, capY, y1 - capY); };
      /** concourse level over the apron level: glass between panel piers, a panel band above with the gate numbers */
      const lowFace = (top, g0, g1, apron) => (L, u0) => {
        apronLevel(L, 3.9, apron || 'conc');
        wall('apanel', 0, 0, L, 0, 3.9, top + 0.6, { u0 });
        prism('metal', [0, 3.98, 0.1], [L, 3.98, 0.1], 0.2, 0.16);
        glazing('box', 0, L, g0, g1, { rows: [5.7, 7.2, 8.7].filter((y) => y > g0 + 0.3 && y < g1 - 0.3), z: 0.05, depth: 0.14, u0 });
        piers(L, u0, 9.144, 'apanel', 3.9, top + 0.6, 0.9, 0.5);
        wall('metal', 0, 0, L, 0, g1 + 0.55, g1 + 0.7, { off: 0.08 });
        cap(L, top, 0.6);
      };
      /** a clerestory of the high roofs: glass between panel piers, two sun shelves, a fascia and parapet */
      const clere = (base, top, step) => (L, u0) => {
        wall('apanel', 0, 0, L, 0, base, top + 0.6, { u0 });
        const g0 = base + 0.8, g1 = top - 1.4, r1 = g0 + (g1 - g0) * 0.36, r2 = g0 + (g1 - g0) * 0.7;
        glazing('lens', 0, L, g0, g1, { rows: [r1, r2], z: 0.06, depth: 0.16, u0, v: [0, 1] });
        for (const y of [r1, r2]) prism('metal', [0, y, 0.5], [L, y, 0.5], 0.9, 0.07);
        piers(L, u0, step || LBAY, 'apanel', base, top + 0.6, 1.1, 0.7);
        cap(L, top, 0.6);
      };
      const rail = (pts, y, h) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; go((a[0] + b[0]) / 2); facade(a, b, (L) => wall('metal', 0, 0, L, 0, y, y + h)); frame(); prism('metal', [a[0], y + h + 0.02, a[1]], [b[0], y + h + 0.02, b[1]], 0.9, 0.08); } };
      const hatch = (x, z, y) => { box('galv', x - 0.65, x + 0.65, y, y + 0.12, z - 0.65, z + 0.65); box('sky', x - 0.55, x + 0.55, y + 0.12, y + 0.45, z - 0.55, z + 0.55, { top: 'sky' }); };
      const drains = (xs, fz, y) => { for (const x of xs) { go(x); drain(x, fz(x), y); } frame(); };
      const things = (list) => { for (const [fn, x, ...a] of list) { go(x); frame(); fn(x, ...a); } frame(); };

      /* ================================================ the old concourse, carried on from the slice edge to the step */
      go(-310); frame();
      const SW = [[-327, 12.6], [-315.3, 9.3], [-312.2, 8.4], [X_CUT, 2.6]];                  // its upper wall on the map's outline, west to east
      const BW = kit.offset(SW, -BAY_D);                                                          // the face of the lower bay
      BW[BW.length - 1] = BAYF[0].slice();
      BW[0] = [-327, BW[0][1] + (-327 - BW[0][0]) * ((BW[1][1] - BW[0][1]) / (BW[1][0] - BW[0][0]))];
      poly('roof', [[X_CUT, -17.5], [-327, -17.0]].concat(SW), OLD_H);
      facade([X_CUT, -17.5], [-327, -17.0], (L) => wall('conc', 0, 0, L, 0, 0, OLD_H + 0.6));
      facade([-327, zA(-327)], [-327, 12.6], (L) => wall('conc', 0, 0, L, 0, STRIP_H, OLD_H + 0.6));
      quad('conc', [BW[0][0], 0, BW[0][1]], [SW[0][0], 0, SW[0][1]], [SW[0][0], 10.1, SW[0][1]], [BW[0][0], 8.7, BW[0][1]], [0, 0, 0.6, 1.5], [-310, 5, 8]);
      for (let i = 0; i < SW.length - 1; i++) {
        const a = BW[i], b = BW[i + 1], sa = SW[i], sb = SW[i + 1], last = i === SW.length - 2;
        quad('seam', [a[0], 8.7, a[1]], [b[0], 8.7, b[1]], [sb[0], 10.1, sb[1]], [sa[0], 10.1, sa[1]], [0, 0, kit.dist(a, b) / 2.4, 1.6], [0, -100, 0]);
        facade(a, b, (L) => {
          apronLevel(L, 3.9, 'conc');
          wall('conc', 0, 0, L, 0, 3.9, 8.7);
          prism('metal', [0, 8.72, 0.1], [L, 8.72, 0.1], 0.5, 0.16);
          const n = Math.max(1, Math.round(L / 9.144)), m = L / n;
          for (let k = 0; k < n; k++) glazing('box', k * m + 0.55, (k + 1) * m - 0.55, 5.0, 7.9, { rows: [7.0], z: 0.04, depth: 0.14, v: [0.11, 0.47] });
          for (let k = 0; k <= (last ? n - 1 : n); k++) prism('conc', [k * m, 0, 0.18], [k * m, 8.7, 0.18], 0.75, 0.4, [0, 0, 1]);
        });
        const L = kit.dist(a, b);
        faces2.push({ a, b, L, n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], t: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], kind: 'old' });
        facade(sa, sb, (L) => {
          wall('conc', 0, 0, L, 0, 0, OLD_H + 0.6);
          const n = Math.max(1, Math.round(L / 9.144)), m = L / n;
          for (let k = 0; k < n; k++) glazing('box', k * m + 0.7, (k + 1) * m - 0.7, 10.8, 15.0, { rows: [12.2, 13.6], z: 0.05, depth: 0.16, v: [0.2, 0.86] });
          for (let k = 0; k <= (last ? n - 1 : n); k++) prism('conc', [k * m, 10.1, 0.25], [k * m, OLD_H + 0.6, 0.25], 0.9, 0.5, [0, 0, 1]);
          wall('metal', 0, 0, L, 0, 15.3, 15.75, { off: 0.3 });
        });
      }
      {                                                         // its parapet, joined to the slice's at the old edge
        const inner1 = kit.offset(ring(null, MAIN, 0, 0, () => true), 0.35, true).filter((p) => Math.abs(p[0] - X_CUT - 0.35) < 0.02);
        const JN = inner1.find((p) => p[1] < -5), JS = inner1.find((p) => p[1] > -5), IS = kit.offset(SW, 0.35);
        if (JN) rail([[-327, -16.65], JN], OLD_H, 0.6);
        if (JS) rail([JS, IS[2], IS[1], IS[0], [IS[0][0], zA(-327) + 0.2]], OLD_H, 0.6);
      }
      things([[(x, z) => flood(x, z, OLD_H + 0.6, 9, [0.35, 0.94], 2), -321.5, 10.4], [(x, z) => vent(x, z, OLD_H, 0.6), -318, -8], [(x, z) => vent(x, z, OLD_H, 0.6), -309, -12.5], [(x, z) => drain(x, z, OLD_H), -313, -14]]);

      /* ================================================ the drum's west half: wall 1.5 m inside the traced roof edge */
      go(-310); frame();
      let DW = [[X_CUT, -55.4], [-304.0, -54.6], [-308.2, -53.2], [-312.2, -51.1], [-315.9, -48.4], [-318.9, -45.2], [-321.0, -41.7], [-322.2, -38.0], [-322.2, -34.4], [-321.0, -31.0], [-318.8, -27.8], [-315.6, -25.0], [-311.8, -22.8], [-307.6, -21.4], [-303.6, -20.8], [X_CUT, -20.6]];
      {
        const cr = (p0, p1, p2, p3, t) => [0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
        const s = [DW[0]];
        for (let i = 0; i < DW.length - 1; i++) { const p0 = DW[Math.max(0, i - 1)], p3 = DW[Math.min(DW.length - 1, i + 2)]; s.push(cr(p0, DW[i], DW[i + 1], p3, 0.5), DW[i + 1]); }
        DW = s;
      }
      {
        const DH = 17.5;
        let run = 0;
        for (let i = 1; i < DW.length; i++) {
          const p = DW[i - 1], q = DW[i], L = kit.dist(p, q);
          wall('conc', p[0], p[1], q[0], q[1], 0, 0.9, { u0: run });
          wall('box', p[0], p[1], q[0], q[1], 0.9, 16.5, { uv: [run / 6.096, 0.1, (run + L) / 6.096, 1.62] });
          wall('metal', p[0], p[1], q[0], q[1], 16.5, DH, { u0: run });
          facade(p, q, (LL) => { const n = Math.max(1, Math.round(LL / 1.6)); for (let k = 0; k < n; k++) prism('metal', [((k + 0.5) * LL) / n, 0.9, 0.28], [((k + 0.5) * LL) / n, 16.7, 0.28], 0.1, 0.55, [0, 0, 1]); for (const y of [0.9, 8.6, 9.5, 16.5]) prism('metal', [0, y, 0.06], [LL, y, 0.06], 0.14, 0.12); });
          run += L;
        }
        const P1 = ring(null, DRUM, 0, 0, () => true), cutZ = kit.offset(P1, -1.5, true).filter((p) => p[0] <= X_CUT + 1e-6).map((p) => p[1]);
        const over = kit.offset(DW, -1.5).map((p) => [Math.min(X_CUT, p[0]), p[1]]);
        const roofPts = [];
        for (const p of [[X_CUT, Math.min(...cutZ, over[0][1])]].concat(over, [[X_CUT, Math.max(...cutZ, over[over.length - 1][1])]])) if (!roofPts.length || kit.dist(p, roofPts[roofPts.length - 1]) > 0.05) roofPts.push(p);
        poly('roof', roofPts, DH + 0.3); poly('metal', roofPts, DH, true);
        for (let i = 1; i < over.length; i++) wall('metal', over[i - 1][0], over[i - 1][1], over[i][0], over[i][1], DH, DH + 0.3);
        for (const [x, z] of [[-312, -44], [-306, -30], [-316, -36]]) vent(x, z, DH + 0.3);
        fan(-308, -38, DH + 0.3, 0.5);
        /* the low link between the drum, the old concourse and the landside block */
        const iTip = DW.findIndex((p) => p[1] > -38.2);
        poly('seam', [[X_CUT, -17.5], [-324.5, -17.0], [-324.5, -38.0]].concat(DW.slice(iTip)), 6.0);
      }

      /* ================================================ the central hall */
      const XS = ST.filter((x) => x <= -327);
      band('roof', XS, zN, zA, LENS_H);                         // the crescent
      band('roof', XS, zA, zO, STRIP_H);                        // the strip along the airside curve
      band('roof', ST, zL, (x) => (x > -327 ? -17.0 : zN(x)), CONN_H);   // the connector between the crescent and the landside block
      along(ARC.filter((p) => p[0] <= -327), clere(STRIP_H, LENS_H));                                       // crescent, south face
      along(NORTH.filter((p) => p[0] <= -327).reverse(), clere(CONN_H, LENS_H));                            // crescent, north face
      along([[-327, zA(-327)], [-327, -17.0]], clere(OLD_H + 0.6, LENS_H, 4.0));                             // its glass east end, over the old concourse
      along(OUT.slice().reverse(), lowFace(STRIP_H, 4.6, 9.0), 'strip');                                    // the airside face, gates 17 to 23
      along([[-324.5, -17.0], [-324.5, -24.0]], plain(6.0, CONN_H + 0.5, CONN_H));
      along([[-584.3, -19.9], TIP], plain(CON_H, CONN_H + 0.5, CONN_H));
      for (const xc of [-389, -467, -555]) {                    // the stair and plant blocks that stand up from the strip
        go(xc);
        const a = [xc - 6.2, zA(xc - 6.2)], b = [xc + 6.2, zA(xc + 6.2)], dep = Math.min(6, Math.min(zO(xc - 6.2) - a[1], zO(xc + 6.2) - b[1]) - 1.2);
        facade(a, b, (L) => {
          box('apanel', 0, L, STRIP_H, 18.6, -0.6, dep, { top: 'roof' });
          prism('metal', [0, 18.64, dep - 0.2], [L, 18.64, dep - 0.2], 0.5, 0.08);
          wall('sky', L / 2 - 1.0, dep, L / 2 + 1.0, dep, 12.3, 17.4, { off: 0.04 });
          wall('sky', L / 2 - 3.8, dep, L / 2 + 3.8, dep, 15.4, 16.9, { off: 0.05 });
          unitBox(L * 0.3, dep / 2, 18.6, 2.2, 2.0, 1.3);
        });
      }
      frame();
      /* on the crescent: drains along both edges, vents, hatches, an expansion joint, floodlights over the apron */
      drains(XS.filter((x, i) => i % 3 === 0), (x) => zA(x) - 2.0, LENS_H); drains(XS.filter((x, i) => i % 3 === 1), (x) => zN(x) + 2.0, LENS_H);
      for (let i = 0; i < 26; i++) { const x = -335 - rnd() * 250, z = zN(x) + (zA(x) - zN(x)) * (0.2 + rnd() * 0.6); if (zA(x) - zN(x) > 6) things([[(xx, zz) => vent(xx, zz, LENS_H, 0.5 + rnd() * 0.4), x, z]]); }
      for (const x of [-360, -400, -445, -490, -525]) things([[(xx, zz) => hatch(xx, zz, LENS_H), x, (zN(x) + zA(x)) / 2]]);
      go(-428); frame(); box('metal', -428.0, -427.6, LENS_H, LENS_H + 0.3, zN(-427.8) + 0.3, zA(-427.8) - 0.3);
      for (const x of [-352, -402, -452, -502, -547]) { const dz = zA(x + 2) - zA(x - 2), l = Math.hypot(4, dz); things([[(xx, zz) => flood(xx, zz, LENS_H + 0.6, 3.2, [-dz / l, 4 / l], 3), x, zA(x) - 0.8]]); }
      drains(XS.filter((x, i) => i % 4 === 2), (x) => (zA(x) + zO(x)) / 2, STRIP_H);
      for (let i = 0; i < 12; i++) { const x = -332 - rnd() * 255; things([[(xx, zz) => vent(xx, zz, STRIP_H, 0.5), x, zA(x) + 1.5 + rnd() * Math.max(0.5, zO(x) - zA(x) - 3)]]); }

      /* ================================================ the landside block, its face on the upper roadway */
      const NLINE = (x) => (x >= -532.95 ? -49.5 + ((x + 323.3) / (-532.9 + 323.3)) * 5.2 : -50.9 + ((x + 533.1) / (-613.8 + 533.1)) * 1.8);
      const DIAG = (x) => -38.0 + ((x + 615.4) / 31.1) * 18.1;                  // its south-west edge, along the west concourse
      const zSL = (x) => (x >= -584.3 ? zL(x) : DIAG(x));
      const LST = stations(-324.5, -613.75, 6, [-532.9, -533.1, -545, -584.3]);
      band('roof', LST.filter((x) => x >= -532.9), NLINE, zSL, LAND_H);
      band('roof', LST.filter((x) => x <= -532.9 && x >= -545), NLINE, zSL, LAND_H);
      band('roofD', LST.filter((x) => x <= -545), NLINE, zSL, LAND_H);
      go(-600); frame(); poly('roofD', [[-613.75, -45.7], [-615.3, -45.6], [-615.4, -38.0], [-613.75, DIAG(-613.75)]], LAND_H);
      const landFace = (L, u0) => {
        wall('apanel', 0, 0, L, 0, 0, LAND_H + 0.6, { u0 });
        glazing('box', 0, L, 0.3, 4.0, { rows: [2.7], z: 0.05, depth: 0.12, u0, v: [0.15, 0.6] });         // arrivals, under the upper roadway
        for (let x = 3 + ((9.144 - (u0 % 9.144)) % 9.144); x < L - 3; x += 18.288) decal('door', x, x + 2.6, 0.02, 2.6, cell(1), 0.1);
        box('metal', 0, L, 4.2, 4.45, 0, 2.6, { bottom: 'shade' });                                        // the arrivals canopy
        for (let x = 2.2; x < L - 1; x += 4.6) flat('glow', x - 0.45, x + 0.45, 1.5, 1.9, 4.19, true);
        wall('conc', 0, 0, L, 0, CURB - 0.5, CURB, { off: 0.12 });                                          // the departures floor edge
        glazing('box', 0, L, CURB + 0.2, 10.6, { rows: [7.6, 9.1], z: 0.05, depth: 0.15, u0 });
        glazing('lens', 0, L, 13.3, 15.4, { z: 0.05, depth: 0.12, u0, v: [0.55, 0.8] });                   // the ribbon of high windows
        wall('metal', 0, 0, L, 0, 10.6, 10.8, { off: 0.1 });
        piers(L, u0, 9.144, 'gran', 0, 13.2, 1.5, 0.8);
        cap(L, LAND_H, 0.6);
      };
      along([[-323.3, -49.5], [-532.9, -44.3], [-533.1, -50.9], [-613.8, -49.1]], landFace);
      along([[-613.8, -49.1], [-613.7, -45.7], [-615.3, -45.6], [-615.4, -38.0]], plain(0, LAND_H + 0.6, LAND_H));
      along([[-615.4, -38.0], [-584.3, -19.9]], plain(CON_H, LAND_H + 0.6, LAND_H));
      along(LSOUTH.filter((p) => p[0] >= -584.3), plain(CONN_H, LAND_H + 0.6, LAND_H));
      along([[-324.5, -24.0], [-323.3, -49.5]], plain(0, LAND_H + 0.6, LAND_H));
      /* its roof: three glass ridge lights (their north hips are the dark triangles in the aerial), cooling towers, plant */
      const ridge = (x, zs, zr, zn) => {
        const y = LAND_H + 0.35, w = 1.3, yr = y + 1.6;
        box('metal', x - w - 0.15, x + w + 0.15, LAND_H, y, zn - 0.15, zs + 0.15);
        quad('sky', [x - w, y, zs], [x - w, y, zr], [x, yr, zr], [x, yr, zs], null, [x + 5, y, (zs + zr) / 2]);
        quad('sky', [x + w, y, zr], [x + w, y, zs], [x, yr, zs], [x, yr, zr], null, [x - 5, y, (zs + zr) / 2]);
        quad('sky', [x - w, y, zr], [x, yr, zr], [x, y, zn], [x, y, zn], null, [x + 5, y, zr]);
        quad('sky', [x + w, y, zr], [x, y, zn], [x, y, zn], [x, yr, zr], null, [x - 5, y, zr]);
        quad('metal', [x - w, y, zs], [x + w, y, zs], [x, yr, zs], [x, yr, zs], null, [x, y, zs - 5]);
        prism('metal', [x, yr + 0.04, zs], [x, yr + 0.04, zr], 0.16, 0.1);
        for (let z = zr + 1.5; z < zs - 0.5; z += 1.5) for (const s of [-1, 1]) prism('galv', [x + s * w, y + 0.02, z], [x, yr + 0.02, z], 0.05, 0.05);
      };
      things([[(x) => ridge(x, -20.6, -33.0, -39.3), -440.9], [(x) => ridge(x, -20.6, -33.0, -39.3), -428.7], [(x) => ridge(x, -20.6, -33.0, -39.3), -416.5]]);
      things([[(x) => { for (const x0 of [x, x + 5.0]) { box('equip', x0 - 1.9, x0 + 1.9, LAND_H, LAND_H + 3.4, -32.6, -20.8, { top: 'dark' }); for (const z of [-29.6, -26.7, -23.8]) fan(x0, z, LAND_H + 3.4, 0.95); } }, -570.6]]);
      things([[(x, z) => unitBox(x, z, LAND_H, 3.2, 5.0, 2.2), -505, -38], [(x, z) => unitBox(x, z, LAND_H, 2.6, 4.0, 1.9), -478, -28], [(x, z) => unitBox(x, z, LAND_H, 3.0, 4.4, 2.0), -372, -40], [(x, z) => unitBox(x, z, LAND_H, 2.4, 3.2, 1.6), -347, -30],
        [(x, z) => fan(x, z, LAND_H, 0.55), -455, -42], [(x, z) => fan(x, z, LAND_H, 0.5), -401, -36], [(x, z) => fan(x, z, LAND_H, 0.5), -520, -27], [(x, z) => condensers(x, z, LAND_H, 4, 1.25, 0), -594, -44],
        [(x, z) => hatch(x, z, LAND_H), -392, -41.5], [(x, z) => hatch(x, z, LAND_H), -392, -33.0], [(x, z) => hatch(x, z, LAND_H), -392, -26.0], [(x, z) => hatch(x, z, LAND_H), -464, -41], [(x, z) => hatch(x, z, LAND_H), -464, -31], [(x, z) => hatch(x, z, LAND_H), -556, -30]]);
      for (let i = 0; i < 18; i++) { const x = -330 - rnd() * 280; things([[(xx, zz) => vent(xx, zz, LAND_H, 0.6), x, NLINE(x) + 3 + rnd() * Math.max(1, zSL(x) - NLINE(x) - 6)]]); }
      things([[(x) => { box('metal', x - 0.2, x + 0.2, LAND_H, LAND_H + 0.6, -48.4, -22.5); }, -603], [(x) => { box('metal', x - 0.2, x + 0.2, LAND_H, LAND_H + 0.6, -49.6, -20.6); }, -577.8], [(x) => { box('metal', x - 0.2, x + 0.2, LAND_H, LAND_H + 0.6, NLINE(x) + 0.3, zL(x) - 0.3); }, -458.7], [(x) => { box('metal', x - 0.2, x + 0.2, LAND_H, LAND_H + 0.6, NLINE(x) + 0.3, zL(x) - 0.3); }, -398.7]]);
      drains(LST.filter((x, i) => i % 4 === 1), (x) => NLINE(x) + 1.8, LAND_H);

      /* --- the curbside canopies over the upper roadway: a cantilevered steel roof, louvered at its outer edge */
      for (const [x0, x1, zOut] of [[-533.3, -495.0, -63.3], [-472.3, -445.9, -64.0], [-411.4, -384.9, -65.3], [-362.5, -324.4, -66.8]]) {
        go((x0 + x1) / 2); frame();
        const zi0 = NLINE(x0) - 0.05, zi1 = NLINE(x1) - 0.05, zl = zOut + 2.6, y1 = CAN_H, y0 = CAN_H - 0.55;
        const roofQ = [[x0, zi0], [x1, zi1], [x1, zl], [x0, zl]];
        poly('seam', roofQ, y1); poly('shade', roofQ, y0, true);
        wall('metal', x1, zl, x0, zl, y0, y1 + 0.1); wall('metal', x0, zl, x0, zi0, y0, y1 + 0.1); wall('metal', x1, zi1, x1, zl, y0, y1 + 0.1);
        for (const x of [x0 + 0.15, x1 - 0.15]) prism('steel', [x, y1 - 0.2, zl], [x, y1 - 0.2, zOut], 0.3, 0.4);
        prism('steel', [x0, y1 - 0.2, zOut], [x1, y1 - 0.2, zOut], 0.3, 0.4);
        for (let x = x0 + 0.6; x < x1 - 0.4; x += 0.9) prism('blade', [x, y1 - 0.25, zl], [x, y1 - 0.25, zOut + 0.15], 0.07, 0.45);
        const nc = Math.max(2, Math.round((x1 - x0) / 8.8));
        for (let k = 0; k <= nc; k++) {
          const x = x0 + 0.6 + ((x1 - x0 - 1.2) * k) / nc, z = zl - 0.9;
          box('conc', x - 0.45, x + 0.45, CURB, CURB + 0.3, z - 0.45, z + 0.45);
          tube('steel', [x, CURB + 0.3, z], [x, y0, z], 0.24, 10);
          for (const s of [-1, 1]) tube('steel', [x, y0 - 1.6, z], [x + s * 1.6, y0, z + 1.2], 0.09, 6);
        }
        for (let x = x0 + 2; x < x1 - 1; x += 4.4) for (let z = zl + 2; z < Math.min(zi0, zi1) - 1.5; z += 4.4) flat('glow', x - 0.5, x + 0.5, z - 0.12, z + 0.12, y0 - 0.01, true);
      }

      /* ================================================ the west concourse: 12 m, with a 17 m clerestory spine in two runs */
      const NCON = [[-615.4, -38.0], [-624.6, -37.8], [-665.4, -36.8], [-711.1, -35.8], [-762.2, -34.6], [-820.4, -33.3]];
      const SCON = [[-820.4, -5.4], [-806.1, -5.6], [-760, -6.5], [-700, -7.4], [-680, -7.9], [-620, -10.0], TIP];
      const NCT = tbl(NCON), SCT = tbl(SCON);
      const zCN = (x) => (x > -615.4 ? DIAG(x) : interp(NCT, x));
      const zCS = (x) => (x > TIP[0] ? TIP[1] + ((x - TIP[0]) / (-584.3 - TIP[0])) * (-19.9 - TIP[1]) : interp(SCT, x));
      const SPINES = [[-815.2, -735.7], [-722.8, -674.8]], SZ0 = -26.5, SZ1 = -15.0;
      const CST = stations(-584.3, -820.4, 6, [].concat(NCON, SCON).map((p) => p[0]).concat(SPINES.flat(), [TIP[0], -615.4]));
      band('roofW', CST, zCN, zCS, CON_H);
      along(NCON, lowFace(CON_H, 4.5, 9.7), 'con');
      along(SCON, lowFace(CON_H, 4.5, 9.7), 'con');
      const spineFace = (L, u0) => { wall('apanel', 0, 0, L, 0, CON_H, SPINE_H + 0.6, { u0 }); glazing('lens', 0, L, 12.9, 16.2, { rows: [14.6], z: 0.05, depth: 0.14, u0, v: [0.35, 0.95] }); piers(L, u0, 9.144, 'apanel', CON_H, SPINE_H + 0.6, 0.8, 0.45); cap(L, SPINE_H, 0.6); };
      for (const [xw, xe] of SPINES) {
        band('roofW', stations(xe, xw, 8), () => SZ0, () => SZ1, SPINE_H);
        // Setbacks and maintenance strips break up the long white roof.
        for (const z of [SZ0+1.15,SZ1-1.15]) {
          band('roof',stations(xe-0.8,xw+0.8,8),()=>z-0.62,()=>z+0.62,SPINE_H+0.035);
        }
        for (let x=xw+6; x<xe-6; x+=12.192) {
          go(x); frame();
          box('metal',x-0.07,x+0.07,SPINE_H,SPINE_H+0.11,SZ0+0.34,SZ1-0.34);
          for (const z of [SZ0+2.2,SZ1-2.2]) vent(x+0.65,z,SPINE_H,0.48);
        }
        along([[xe, SZ0], [xw, SZ0]], spineFace); along([[xw, SZ1], [xe, SZ1]], spineFace);
        along([[xe, SZ1], [xe, SZ0]], plain(CON_H, SPINE_H + 0.6, SPINE_H));
        if (xw > -815) along([[xw, SZ0], [xw, SZ1]], plain(CON_H, SPINE_H + 0.6, SPINE_H));
        for (let x = xe - 4.5; x > xw + 2; x -= 9.144) things([[(xx) => {
          box('apanel',xx-1.12,xx+1.12,SPINE_H,SPINE_H+0.28,-21.85,-19.65);
          hatch(xx,-20.75,SPINE_H+0.28);
        }, x]]);
        for (let x=xw+13; x<xe-7; x+=36.576) {
          go(x); frame();
          for (const side of [-1,1]) {
            const z=side<0?SZ0:SZ1;
            box('apanel',x-5.6,x+5.6,CON_H,SPINE_H+0.54,Math.min(z,z+side*1.4),Math.max(z,z+side*1.4),{top:'roofW'});
            box('metal',x-5.7,x+5.7,SPINE_H+0.54,SPINE_H+0.66,Math.min(z,z+side*1.5),Math.max(z,z+side*1.5));
          }
        }
      }
      // Lower service link behind the break in the clerestory.
      go(-729); frame();
      box('apanel',-735.7,-722.8,CON_H,CON_H+1.05,-25.1,-16.4,{top:'roofW'});
      things([[(x) => { box('apanel', x - 6.4, x + 6.4, CON_H, CON_H + 0.8, -23.0, -18.6); box('louver', x - 6.3, x + 6.3, CON_H + 0.8, CON_H + 2.6, -22.9, -18.7, { top: 'dark' }); }, -644.3],
        [(x, z) => unitBox(x, z, CON_H+1.05, 3.0, 4.2, 2.0), -729, -21], [(x, z) => unitBox(x, z, CON_H, 2.6, 3.4, 1.7), -664, -20.5], [(x, z) => fan(x, z, CON_H, 0.5), -700, -31], [(x, z) => fan(x, z, CON_H, 0.5), -752, -11], [(x, z) => fan(x, z, CON_H, 0.5), -630, -28],
        [(x, z) => hatch(x, z, CON_H), -745, -30.5], [(x, z) => hatch(x, z, CON_H), -705, -12], [(x, z) => hatch(x, z, CON_H), -655, -31]]);
      for (let i = 0; i < 16; i++) { const x = -600 - rnd() * 215; things([[(xx, zz) => vent(xx, zz, CON_H, 0.6), x, zCN(x) + 1.5 + rnd() * Math.max(0.5, zCS(x) - zCN(x) - 3)]]); }
      drains(CST.filter((x, i) => i % 3 === 0 && x < -600), (x) => zCN(x) + 1.6, CON_H); drains(CST.filter((x, i) => i % 3 === 1 && x < -600), (x) => zCS(x) - 1.6, CON_H);
      for (const [x, s] of [[-690, -1], [-738, -1], [-786, -1], [-646, 1], [-735, 1], [-784, 1]]) things([[(xx) => flood(xx, (s < 0 ? zCN(xx) : zCS(xx)) - s * 0.6, CON_H + 0.6, 3.2, [0, s], 3), x]]);

      /* ================================================ the west end: a 19.5 m block whose roof overhangs its glass west wall,
         with 12 m wings north and south and a screened plant yard */
      const BX0 = -871.0, BX1 = -815.2, BZ0 = -28.0, BZ1 = 2.4, OVH = -877.5;
      const NWG = [[-820.4, -43.9], [-845.6, -43.3], [-871.4, -42.6]], SWG = [[-869.5, 11.3], [-850.1, 10.9], [-835.6, 10.6], [-819.2, 10.0]];
      go(-845); frame();
      poly('roofW', [[OVH, BZ0], [BX1, BZ0], [BX1, BZ1], [OVH, BZ1]], END_H);
      poly('shade', [[OVH, BZ0], [BX0, BZ0], [BX0, BZ1], [OVH, BZ1]], END_H - 1.2, true);
      poly('roof', NWG.concat([[-871.4, BZ0], [-820.4, BZ0]]), WING_H);
      poly('roof', [[-869.5, BZ1], [-819.2, BZ1]].concat(SWG.slice().reverse()), WING_H);
      const westGlass = (L, u0) => {
        apronLevel(L, 3.9, 'cmu');
        wall('apanel', 0, 0, L, 0, 3.9, END_H - 1.2, { u0 });
        glazing('box', 0, L, 4.4, 9.6, { rows: [5.7, 7.2, 8.7], z: 0.05, depth: 0.15, u0 });
        glazing('lens', 0, L, 10.2, END_H - 1.7, { rows: [13.4, 15.9], z: 0.05, depth: 0.16, u0, v: [0, 1] });
        piers(L, u0, 6.096, 'apanel', 3.9, END_H - 1.2, 0.6, 0.5);
      };
      // Gates 35–37 open onto the west-facing walls, including the glass
      // wall under the overhang. Include them in the portal search.
      along([[BX0, BZ0], [BX0, BZ1]], westGlass, 'west');
      along([[OVH, BZ0], [OVH, BZ1]], plain(END_H - 1.2, END_H + 0.6, END_H, 'metal'));
      along([[BX0, BZ0], [OVH, BZ0]], plain(END_H - 1.2, END_H + 0.6, END_H, 'metal'));
      along([[OVH, BZ1], [BX0, BZ1]], plain(END_H - 1.2, END_H + 0.6, END_H, 'metal'));
      const upper = (L, u0) => { wall('apanel', 0, 0, L, 0, WING_H, END_H + 0.6, { u0 }); glazing('lens', 0, L, 13.2, 17.8, { rows: [15.5], z: 0.05, depth: 0.14, u0, v: [0.1, 0.9] }); piers(L, u0, 9.144, 'apanel', WING_H, END_H + 0.6, 0.8, 0.45); cap(L, END_H, 0.6); };
      along([[BX1, BZ0], [BX0, BZ0]], upper);
      along([[BX0, BZ1], [BX1, BZ1]], upper);
      // Gate 32 looks into the return between the low south wing and
      // the higher hall. The clerestory used to float above a four-metre
      // opening here. Carry its curtain wall around the east corner.
      const corner=SWG.at(-1), sill=3.9, joinZ=zCS(BX1);
      along([[BX1,BZ1],[BX1,joinZ]],upper);
      along([[BX1,joinZ],[BX1,BZ0]],plain(CON_H,END_H+0.6,END_H));
      const returnBay=(L,u0)=>{
        wall('cmu',0,0,L,0,0,sill,{u0});
        wall('conc',0,0,L,0,0,0.28,{off:0.05});
        wall('apanel',0,0,L,0,sill,WING_H,{u0});
        glazing('box',0.24,L-0.24,4.5,9.7,{rows:[5.7,7.2,8.7],z:0.05,depth:0.14,u0});
        for(const y of [3.98,10.32]) prism('metal',[0,y,0.1],[L,y,0.1],0.22,0.15);
        for(const x of [0.1,L-0.1]) prism('apanel',[x,sill,0.11],[x,WING_H,0.11],0.2,0.24,[0,0,1]);
      };
      along([corner,[corner[0],BZ1],[BX1,BZ1],[BX1,joinZ]],returnBay);
      along([corner,[corner[0],BZ1]],plain(WING_H,WING_H+0.6,WING_H));
      go(BX1); frame();
      flat('conc',corner[0],BX1,BZ1,corner[1],0.04);
      along(NWG, lowFace(WING_H, 4.5, 9.7), 'wing');
      along([[-871.4, -42.6], [-871.4, BZ0]], lowFace(WING_H, 4.5, 9.7, 'cmu'), 'west');
      along([[-820.4, -33.3], [-820.4, -43.9]], plain(0, WING_H + 0.6, WING_H));
      along(SWG, lowFace(WING_H, 4.5, 9.7, 'cmu'), 'wing');
      along([[-869.5, BZ1], [-869.5, 11.3]], lowFace(WING_H, 4.5, 9.7, 'cmu'), 'west');
      go(-845); frame();
      // Dark leading beam and exposed rafters over the west curtain wall.
      box('dark',OVH-0.12,OVH+0.28,END_H-1.42,END_H+0.3,BZ0-0.1,BZ1+0.1,{bottom:true});
      for (let j=0;j<=10;j++) {
        const z=BZ0+(BZ1-BZ0)*j/10;
        box('shade',OVH+0.25,BX0,END_H-1.62,END_H-1.18,z-0.12,z+0.12,{bottom:true});
        if (j%2) flat('glow',OVH+2.1,BX0-1.3,z+0.2,z+0.33,END_H-1.24,true);
      }
      for (const z of [BZ0+1.3, BZ1-1.3]) {
        flat('roof',BX0+0.6,BX1-1,z-0.58,z+0.58,END_H+0.04);
        for (let x=BX0+4; x<BX1-2; x+=8.5)
          box('metal',x-0.06,x+0.06,END_H,END_H+0.1,z-0.6,z+0.6);
      }
      // Keep the middle canopy column clear of the Gate 37 tunnel as it retracts.
      for (const z of [BZ0 + 3.5, -14.5, BZ1 - 3.5]) { tube('steel', [OVH + 1.0, 0, z], [OVH + 1.0, END_H - 1.2, z], 0.32, 12); box('conc', OVH + 0.4, OVH + 1.6, 0, 0.3, z - 0.6, z + 0.6); }
      box('apanel', -833.8, -821.2, WING_H, WING_H + 1.0, -43.0, -31.0); box('louver', -833.7, -821.3, WING_H + 1.0, WING_H + 3.0, -42.9, -31.1, { noTop: true }); box('apanel', -833.8, -821.2, WING_H + 3.0, WING_H + 3.5, -43.0, -31.0, { top: 'roof' });
      box('louver', -850.1, -835.6, 0, 4.2, 10.9, 17.4, { noTop: true });
      condensers(-848.4, 12.8, 0, 6, 1.3, 0); condensers(-848.4, 15.4, 0, 6, 1.3, 0);
      things([[(x, z) => unitBox(x, z, END_H, 3.4, 5.2, 2.1), -842, -14], [(x, z) => fan(x, z, END_H, 0.55), -860, -6], [(x, z) => fan(x, z, END_H, 0.5), -828, -20], [(x, z) => hatch(x, z, END_H), -850, -22], [(x, z) => hatch(x, z, END_H), -836, -3],
        [(x, z) => unitBox(x, z, WING_H, 2.4, 3.0, 1.5), -858, -36], [(x, z) => condensers(x, z, WING_H, 4, 1.25, 0), -862, 6.5], [(x, z) => flood(x, z, END_H + 0.6, 3.2, [-0.7, -0.7], 3), -876, -27], [(x, z) => flood(x, z, END_H + 0.6, 3.2, [-0.7, 0.7], 3), -876, 1.4]]);
      for (let i = 0; i < 10; i++) things([[(x, z) => vent(x, z, END_H, 0.6), -868 + rnd() * 50, -25 + rnd() * 24]]);
      for (let x = -868; x < -818; x += 8.5) things([[(xx) => { drain(xx, BZ0 + 1.6, END_H); drain(xx, BZ1 - 1.6, END_H); }, x]]);

      /* ================================================ the bridge portals of the west gates */
      frame();
      const report = [];
      for (const g of ctx.gates || []) {
        if (!g.bridge || g.bridge.gateEnd[0] >= X_CUT + 3) continue;
        const G = g.bridge.gateEnd, path = g.bridge.path || [G, g.bridge.doorEnd];
        const dl = kit.dist(path[0], path[1]) || 1, d = [(path[1][0] - path[0][0]) / dl, (path[1][1] - path[0][1]) / dl];
        let near = null, hit = null;
        for (const f of faces2) {
          const rx = G[0] - f.a[0], rz = G[1] - f.a[1], al = rx * f.t[0] + rz * f.t[1], s = rx * f.n[0] + rz * f.n[1];
          const m = 0, ac = Math.max(m, Math.min(f.L - m, al)), dist = Math.hypot(al - ac, s);      // the map's gate points sit on corners: no margin
          if (!near || dist < near.dist) near = { f, along: ac, s, dist };
          const nd = f.n[0] * d[0] + f.n[1] * d[1];
          if (nd > 0.35) { const t = -s / nd, a2 = al + t * (f.t[0] * d[0] + f.t[1] * d[1]); if (a2 > -0.5 && a2 < f.L + 0.5 && (!hit || Math.abs(t) < Math.abs(hit.t))) hit = { f, along: Math.max(m, Math.min(f.L - m, a2)), s: -t * nd, t }; }
        }
        const use = near && near.s > 0.3 && near.dist < 7 ? near : hit || near;
        if (!use) continue;
        const f = use.f, W = [f.a[0] + f.t[0] * use.along, f.a[1] + f.t[1] * use.along], n = f.n;
        const reach = Math.max(0, use.s);
        go(W[0]); at(W, n);
        let z0 = 0;
        if (f.kind === 'old') { box('conc', -3.4, 3.4, 0, 11.4, -BAY_D, 0.7, { top: 'roof' }); wall('metal', -3.4, 0.7, 3.4, 0.7, 11.0, 11.4, { off: 0.05 }); decal('louver', -2.4, 2.4, 9.75, 10.7, null, 0.74); z0 = 0.7; }
        const len = Math.max(reach, z0), y0 = FLOOR, yT = FLOOR + 2.75;
        box('metal', -1.95, 1.95, y0 - 0.45, yT + 0.45, z0, z0 + 0.5, { bottom: true });
        if (len > z0 + 0.9) {
          box('metal', -1.55, 1.55, y0 - 0.35, yT + 0.2, z0 + 0.5, len, { bottom: true });
          for (let z = z0 + 0.9; z < len - 0.2; z += 0.8) prism('galv', [-1.57, y0 - 0.35, z], [-1.57, yT + 0.2, z], 0.05, 0.04, [1, 0, 0]);
          for (const sx of [-1, 1]) { wall('box', sx * 1.57, sx > 0 ? len - 0.4 : z0 + 0.9, sx * 1.57, sx > 0 ? z0 + 0.9 : len - 0.4, y0 + 0.95, y0 + 2.0, { uv: [0.05, 0.2, 0.45, 0.45] }); tube('metal', [sx * 1.1, 0, len - 0.5], [sx * 1.1, y0 - 0.35, len - 0.5], 0.14, 8); }
          prism('metal', [-1.1, y0 - 0.45, len - 0.5], [1.1, y0 - 0.45, len - 0.5], 0.2, 0.2);
        }
        const zf = Math.max(len, z0 + 0.5);
        wall('door', -1.4, zf, 1.4, zf, y0, yT, { uv: cell(3), off: 0.03 });
        const num = parseInt(g.ref, 10), sx = f.kind === 'old' ? 0 : 3.0, sy = f.kind === 'old' ? 8.0 : f.kind === 'strip' ? 9.6 : 10.25;
        if (num >= 16 && num <= 40) {
          // Project the backplate beyond the mullions and cladding piers.
          const y = f.kind==='west' && num===37 ? 12.5 : sy;
          const depth = num>=24 ? 0.64 : 0.04;
          const half = num>=24 ? 0.89 : 0.75;
          box('metal',sx-half-0.05,sx+half+0.05,y-0.05,y+2*half+0.05,z0,z0+depth,{bottom:true});
          wall('sign2',sx-half,z0,sx+half,z0,y,y+2*half,{uv:signUV2(num),off:depth+0.02});
        }
        lamp(-2.5, yT + 0.3, z0);
        frame();
        doors.push({ ref: g.ref, p: [W[0] + n[0] * zf, W[1] + n[1] * zf], wall: W, out: n, y: FLOOR });
        /* how the bridge's own building end sits against this wall: a rotunda centered at the gate point wants its
           center about 1.75 m out (radius 1.45 and a little air); a fixed walkway wants to start at the wall */
        const walkway = path.length > 3 || g.ref === '16';
        report.push({ ref: g.ref, kind: f.kind, out: Math.round(use.s * 100) / 100, walkway, off: Math.round((walkway ? use.s : use.s - 1.75) * 100) / 100 });
      }
      AUS.terminal.west = report;
      tile('east'); frame();
    }

    /* ------------------------------------------------------------------ one mesh for each material, tile by tile */
    let tris = 0;
    for (const key in BT) for (const name in BT[key]) {
      const b = BT[key][name];
      if (!b.k || !M[name]) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.t, 2));
      geo.setIndex(b.i);
      const m = kit.mesh(geo, M[name], group);
      m.name = key === 'east' ? 'terminal-' + name : 'terminal-' + key + '-' + name;
      if (name === 'screen' || name === 'glow') m.castShadow = false;
      tris += b.i.length / 3;
    }
    AUS.terminal.triangles = tris;
  }
})();
