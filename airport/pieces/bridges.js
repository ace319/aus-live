/* Jet bridges (passenger boarding bridges) for the passenger terminal.

   One apron drive bridge at every gate in ctx.gates that has one. Each bridge is solved, then built:
   the fixed rotunda on its column at the terminal, two or three telescoping tunnels (each larger than the one
   before, the largest at the aircraft end), the drive column with its lift columns and wheel bogie, the rotating
   cab with its accordion canopy, service stairs, the air conditioning unit and hose under the tunnel, the ground
   power unit, cable hoists and reel, and the gate number on the tunnel walls and on a sign over the cab.

   Where the numbers come from (see ref/bridges and tools-bridges):
   - Rotunda positions, fixed walkways, parked poses, roof widths and which roofs are ribbed: measured on
     ref/aerial.jpg (tools-bridges/measure.js and profile.js).
   - The floor height at the rotunda: from shadow lengths on the same photograph, calibrated on the tailplane
     shadow of the aircraft photographed at gate 8.
   - Tunnel interior, cab width, canopy opening, rotation limits, service stair and door sizes, tire size, slope
     limit: manufacturer and airport specification sheets (listed in the report).
   A docked cab meets the aircraft's real skin: the body sections are the ellipses the aircraft builder lofts, so
   the canopy edge and the floor bumper are laid on that surface with a 2 cm standoff. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};

  /* Height above the apron of the floor where a bridge leaves the building (the rotunda floor). The brief's
     default was 5.5 m. The aerial's shadows say otherwise: the tunnel roofs next to the rotundas at gates 1, 2,
     4, 6 and 8 stand 6.1 to 6.8 m up, which puts the floor under them at about 4.2 m. Change it here if the
     terminal piece settles on a different door height; every bridge re-solves from it. */
  const TERMINAL_FLOOR = 4.2;

  const MAX_GRADE = 1 / 12;          // steepest walking slope a bridge is normally set to
  const CAB_LEFT = 92.5, CAB_RIGHT = 32.5;   // standard cab rotation limits, degrees either side of the tunnel
  const CAB_REACH = 3.1;             // cab pivot to the aircraft skin at the door sill
  const FRAME_X = 2.55;              // cab pivot to the front frame the canopy hangs from
  const ROT_R = 1.45;                // rotunda radius (roofs measure 2.5 to 3 m across on the aerial)
  const HINGE = 1.2;                 // rotunda center to the start of the first tunnel
  const CAB_R = 1.8;                 // cab bubble radius (3.5 to 3.75 m across on the aerial)
  const CAB_TUNNEL = 1.3;            // end of the last tunnel to the cab pivot
  const DRIVE_BACK = 7.0;            // cab pivot back to the drive column
  const STAIR_ANGLE = 38 * Math.PI / 180;

  /* Tunnel cross-sections. w is outside width, yb the underside and h the outside height, both measured from
     the floor line of the first tunnel. Roof widths on the aerial: 1.4 to 1.8 m at the rotunda end, 2.1 to
     2.5 m at the cab end. Interior of the smallest tunnel is 1.47 m by 2.13 m (manufacturer sheet). */
  const SEC = {
    A: { w: 1.65, yb: -0.15, h: 2.5 },
    B: { w: 1.95, yb: -0.3, h: 2.8 },
    C: { w: 2.25, yb: -0.45, h: 3.1 },
    B2: { w: 2.1, yb: -0.32, h: 2.85 },
  };
  const MODELS = {
    two: { label: 'two tunnel', secs: ['A', 'B2'], len: [12.5, 13.5] },
    std: { label: 'three tunnel', secs: ['A', 'B', 'C'], len: [10.5, 10.5, 11.5] },
    long: { label: 'three tunnel, long', secs: ['A', 'B', 'C'], len: [13.5, 13.5, 14.5] },
    /* The west concourse's long reach. Sized on the Oshkosh AeroTech A3 68/141 three tunnel apron drive: the model
       number is its length in feet fully retracted (67 ft 1 in, 20.4 m) and fully extended (141 ft, 43.0 m), which
       includes the rotunda and cab (about 2.5 m of the 43 m here), so the tunnels run 17.9 to 40.5 m. */
    xlong: { label: 'three tunnel, extra long', secs: ['A', 'B', 'C'], len: [13.6, 13.6, 15.9] },
  };
  for (const m of Object.values(MODELS)) {
    const n = m.len.length, sum = m.len.reduce((a, b) => a + b, 0);
    m.min = m.len[n - 1] + (n - 1) * 1.0;      // fully retracted: a meter of each inner tunnel still showing
    m.max = sum - (n - 1) * 1.3;               // fully extended: 1.3 m of overlap left at each joint
  }

  /* Every bridge, measured on ref/aerial.jpg. rot is the rotunda center. link is the fixed walkway from inside
     the building to the rotunda (its inner end is buried in the wall on purpose, see the report). home is the
     pose in the photograph: cab pivot, how far the cab is turned to the left, and the cab floor height. */
  // Allow a small correction to the aerial estimates at 3 and 5 (0.4 m
  // and 0.6 m) to keep the cab within its turn limit on the stand lines.
  const SITES = {
    1: { rot: [-3.7, -58.0], link: [[-19.5, -57.9]], model: 'two', home: { cab: [21.7, -54.5], turn: 75, floor: 3.0 } },
    2: { rot: [-6.0, -18.3], link: [[-19.0, -18.3]], model: 'two', home: { cab: [9.0, -30.0], turn: 55, floor: 3.3 } },
    3: { rot: [-29.5, -68.1], link: [[-29.6, -61.5]], model: 'long', home: { cab: [3.7, -87.0], turn: 85, floor: 3.4 } },
    4: { rot: [-5.7, -7.0], link: [[-26.2, -6.9]], linkW: 2.6, model: 'std', home: { cab: [17.5, 12.05], turn: 50, floor: 4.1 } },
    5: { rot: [-59.8, -68.8], link: [[-61.0, -61.5]], model: 'long', home: { cab: [-37.4, -85.8], turn: 80, floor: 3.4 } },
    6: { rot: [-52.6, -5.6], link: [[-59.3, -6.0]], linkW: 3.6, model: 'std', home: { cab: [-30.1, 13.6], turn: 55, floor: 3.4 } },
    7: { rot: [-69.0, -58.5], link: [[-69.3, -52.0]], model: 'std', home: { cab: [-72.2, -86.2], turn: 70, floor: 3.4 } },
    8: { rot: [-78.8, -6.9], link: [[-78.8, -10.5]], model: 'std', home: { cab: [-63.7, 15.3], turn: 50, floor: 3.4 } },
    9: { rot: [-91.7, -64.6], link: [[-91.9, -59.0]], model: 'std', home: { cab: [-99.5, -87.8], turn: 70, floor: 3.4 } },
    10: { rot: [-127.3, -6.3], link: [[-127.3, -10.0]], model: 'std', home: { cab: [-115.2, 14.75], turn: 60, floor: 3.4 } },
    11: { rot: [-153.2, -64.1], link: [[-153.5, -57.5]], model: 'std', home: { cab: [-164.8, -81.8], turn: 70, floor: 3.4 } },
    12: { rot: [-165.2, -11.2], link: [[-165.2, -15.0]], model: 'long', ribbed: true, home: { cab: [-161.8, 19.0], turn: 80, floor: 3.4 } },
    14: { rot: [-229.1, -17.4], link: [[-229.1, -21.0]], model: 'long', ribbed: true, home: { cab: [-216.2, 9.9], turn: 65, floor: 3.4 } },
    15: { rot: [-267.5, -11.4], link: [[-269.0, -14.6]], model: 'long', ribbed: true, home: { cab: [-256.6, 17.3], turn: 70, floor: 3.4 } },
    16: { rot: [-315.3, 9.3], link: [[-316.2, 6.0]], model: 'std', ribbed: true, home: { cab: [-307.2, 35.9], turn: 60, floor: 3.4 } },
  };

  const hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
  const r2 = (n) => Math.round(n * 100) / 100;

  /** The aircraft's skin as the aircraft builder lofts it: half width of the body at a station and height. */
  function skinOf(p) {
    const cv = window.Aircraft.curve, b = p.spec.body, TOP = cv(b.top), BOT = cv(b.bottom), HALF = cv(b.half);
    const sec = (s) => { const t = TOP(s), o = BOT(s); return { c: (t + o) / 2, h: Math.max(1e-4, (t - o) / 2), w: HALF(s) }; };
    return {
      top: TOP, bottom: BOT,
      lat(s, y) { const e = sec(s), k = (y - e.c) / e.h; return e.w * Math.sqrt(Math.max(0, 1 - k * k)); },
      under(s, z) { const e = sec(s), k = Math.min(0.98, Math.abs(z) / e.w); return e.c - e.h * Math.sqrt(1 - k * k); },
    };
  }

  /** Solve one bridge: where the cab goes, tunnel direction, length, slope, how the tunnels overlap. */
  const RAISE = 1.75;   // the rotunda's center stands this far out from its portal's wall (radius 1.45 and a little air)
  function solve(gate, modelName) {
    const br = gate.bridge, path = br.path;
    let site = SITES[gate.ref];
    if (!site) {
      site = { rot: path[Math.max(0, path.length - 3)], link: [br.gateEnd], model: modelName || 'std', home: { cab: path[path.length - 2], turn: 65, floor: 3.4 } };
      /* west gates: the terminal piece measured each real rotunda standing clear of the wall; put ours where it
         publishes the portal (AUS.terminal.doors), keeping the lateral position. Short fixed links (path longer
         than a rotunda, like 25, 31 and 34) already reach the map's building end and stay where they are. */
      const dr = AUS.terminal && AUS.terminal.doors && AUS.terminal.doors.find((d) => d.ref === gate.ref);
      if (dr && dr.p[0] < -300 && path.length <= 3) {
        const n = dr.out, s0 = (site.rot[0] - dr.wall[0]) * n[0] + (site.rot[1] - dr.wall[1]) * n[1], k = RAISE - s0;
        site.rot = [site.rot[0] + n[0] * k, site.rot[1] + n[1] * k];
        site.link = [[dr.wall[0] - n[0] * 0.3, dr.wall[1] - n[1] * 0.3]];
      }
    }
    const R = site.rot, yR = TERMINAL_FLOOR, p = gate.parked, warnings = [];
    let C, yC, f, ac = null;
    if (p) {
      const sk = skinOf(p), dr = p.spec.doors[0], sc = dr[0] + dr[1] / 2, sill = dr[2], u = p.dir, left = p.door.out;
      const lat0 = sk.lat(sc, sill);
      const P0 = [p.nose[0] - u[0] * sc + left[0] * lat0, p.nose[1] - u[1] * sc + left[1] * lat0];   // skin at the sill
      C = [P0[0] + left[0] * CAB_REACH, P0[1] + left[1] * CAB_REACH];
      yC = sill - p.spec.ground;
      f = [-left[0], -left[1]];
      ac = { sk, sc, sill, top: dr[3], width: dr[1], lat0, u, left, nose: p.nose, ground: p.spec.ground, spec: p.spec };
    } else { C = site.home.cab; yC = site.home.floor; }
    const D = hyp(C[0] - R[0], C[1] - R[1]), d = [(C[0] - R[0]) / D, (C[1] - R[1]) / D], leftOf = [d[1], -d[0]];
    if (!p) { const a = site.home.turn * Math.PI / 180; f = [d[0] * Math.cos(a) + leftOf[0] * Math.sin(a), d[1] * Math.cos(a) + leftOf[1] * Math.sin(a)]; }
    const model = MODELS[site.model], names = model.secs, outer = SEC[names[names.length - 1]];
    const Hs = D - HINGE - CAB_TUNNEL, dy = yC - (outer.yb + 0.15) - yR, phi = Math.atan2(dy, Hs), Ls = hyp(Hs, dy);
    const grade = Math.abs(yC - yR) / Hs;
    const secs = [], n = names.length, sum = model.len.reduce((a, b) => a + b, 0), ov = (sum - Ls) / (n - 1);
    let x = 0;
    names.forEach((nm, i) => { const L = model.len[i]; secs.push({ S: SEC[nm], x0: x, x1: x + L, inner: i ? SEC[names[i - 1]] : null }); x += L - ov; });
    secs[n - 1].x0 = Ls - model.len[n - 1]; secs[n - 1].x1 = Ls;
    if (Ls > model.max + 0.01) warnings.push(`out of reach: needs ${r2(Ls)} m of tunnel, this bridge extends to ${r2(model.max)} m`);
    if (Ls < model.min - 0.01) warnings.push(`too close: needs ${r2(Ls)} m of tunnel, this bridge retracts to ${r2(model.min)} m`);
    if (grade > MAX_GRADE + 1e-4) warnings.push(`slope 1 in ${r2(1 / grade)} is steeper than 1 in 12`);
    const turn = ((Math.atan2(f[1], f[0]) - Math.atan2(d[1], d[0])) * 180 / Math.PI + 540) % 360 - 180;   // negative is to the left
    if (-turn > CAB_LEFT + 0.05 || turn > CAB_RIGHT + 0.05) warnings.push(`cab turned ${r2(Math.abs(turn))} degrees ${turn < 0 ? 'left' : 'right'}, past the standard ${turn < 0 ? CAB_LEFT : CAB_RIGHT}`);

    /* the wheel bogie's last drive: swung and telescoped about the rotunda from where it was to where it is */
    const from = p ? site.home.cab : path[path.length - 2], rb = D - DRIVE_BACK;
    const a0 = Math.atan2(from[1] - R[1], from[0] - R[0]), a1 = Math.atan2(d[1], d[0]), r0 = Math.max(8, hyp(from[0] - R[0], from[1] - R[1]) - DRIVE_BACK);
    const da = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI, track = [];
    for (let i = 0; i <= 28; i++) { const t = i / 28, a = a0 + da * t, r = lerp(r0, rb, t); track.push([R[0] + Math.cos(a) * r, R[1] + Math.sin(a) * r]); }
    const tl = track.length, tw = [track[tl - 1][0] - track[tl - 3][0], track[tl - 1][1] - track[tl - 3][1]], twl = hyp(tw[0], tw[1]);
    const roll = twl > 0.05 ? [tw[0] / twl, tw[1] / twl] : d;
    return { ref: gate.ref, site, model, R, yR, C, yC, D, d, f, phi, Ls, Hs, grade, turn, secs, outer, ac, docked: !!p, type: p ? p.type : null, warnings, track, moved: r0 * Math.abs(da) + Math.abs(rb - r0), roll };
  }
  /* a west gate that is out of reach with the standard bridge gets the next longer model */
  function solveGate(g) {
    let r = solve(g);
    for (const m of ['long', 'xlong']) {
      if (SITES[g.ref] || !r.warnings.some((w) => w.startsWith('out of reach'))) break;
      r = solve(g, m);
    }
    return r;
  }
  function plan(gates) { return gates.filter((g) => g.bridge).map(solveGate); }

  AUS.pieces.bridges = {
    label: 'Jet bridges',
    plan, TERMINAL_FLOOR,
    build(ctx) {
      const { THREE, kit, group } = ctx;
      const lean = AUS.LOOK.lean === true;   // the sunset look: warm light in the cab windows and the tunnel mouth
      const bridges = plan(ctx.gates);
      AUS.bridgePlan = bridges;

      /* ---------- batching: everything that shares a material becomes one mesh ---------- */
      const bins = {};
      const bin = (key) => bins[key] || (bins[key] = { pos: [], nor: [], uv: [] });
      const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nm = new THREE.Matrix3();
      const I4 = new THREE.Matrix4();
      /** A flat four-sided face. Points run counterclockwise seen from the front. */
      function quad(key, M, pts, uvs) {
        const b = bin(key), P = [v0, v1, v2, v3];
        for (let i = 0; i < 4; i++) { P[i].set(pts[i][0], pts[i][1], pts[i][2]); if (M) P[i].applyMatrix4(M); }
        e1.subVectors(v1, v0); e2.subVectors(v3, v0); e1.cross(e2).normalize();
        for (const i of [0, 1, 2, 0, 2, 3]) { b.pos.push(P[i].x, P[i].y, P[i].z); b.nor.push(e1.x, e1.y, e1.z); b.uv.push(uvs ? uvs[i][0] : 0, uvs ? uvs[i][1] : 0); }
      }
      /** An axis-aligned box in the frame M. k scales UVs (texture repeats every k meters). */
      function box(key, M, xa, ya, za, xb, yb, zb, k = 1) {
        const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), y0 = Math.min(ya, yb), y1 = Math.max(ya, yb), z0 = Math.min(za, zb), z1 = Math.max(za, zb);
        const uv = (a, b2, c, d2) => [[a / k, b2 / k], [c / k, b2 / k], [c / k, d2 / k], [a / k, d2 / k]];
        quad(key, M, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], uv(x0, y0, x1, y1));
        quad(key, M, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], uv(x1, y0, x0, y1));
        quad(key, M, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], uv(z1, y0, z0, y1));
        quad(key, M, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], uv(z0, y0, z1, y1));
        quad(key, M, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], uv(x0, z1, x1, z0));
        quad(key, M, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], uv(x0, z0, x1, z1));
      }
      /** Any THREE geometry, moved by M. us and vs scale its UVs. */
      function add(key, geo, M, us = 1, vs = 1) {
        const g = geo.index ? geo.toNonIndexed() : geo, b = bin(key), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
        nm.getNormalMatrix(M || I4);
        for (let i = 0; i < p.count; i++) {
          v0.fromBufferAttribute(p, i); if (M) v0.applyMatrix4(M); b.pos.push(v0.x, v0.y, v0.z);
          v1.fromBufferAttribute(n, i); if (M) v1.applyMatrix3(nm).normalize(); b.nor.push(v1.x, v1.y, v1.z);
          b.uv.push(u ? u.getX(i) * us : 0, u ? u.getY(i) * vs : 0);
        }
        if (g !== geo) g.dispose();
        geo.dispose();
      }
      const frame = (x, y, z, ry = 0, rz = 0) => {
        const m = new THREE.Matrix4().makeTranslation(x, y, z);
        if (ry) m.multiply(new THREE.Matrix4().makeRotationY(ry));
        if (rz) m.multiply(new THREE.Matrix4().makeRotationZ(rz));
        return m;
      };
      const at = (M, x, y, z, ry = 0, rz = 0, rx = 0) => {
        const m = M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
        if (ry) m.multiply(new THREE.Matrix4().makeRotationY(ry));
        if (rz) m.multiply(new THREE.Matrix4().makeRotationZ(rz));
        if (rx) m.multiply(new THREE.Matrix4().makeRotationX(rx));
        return m;
      };
      /** A cylinder standing on y0 (axis y), or lying along x or z about its center. */
      function cyl(key, M, x, y0, z, r, h, o = {}) {
        const g = new THREE.CylinderGeometry(o.rt === undefined ? r : o.rt, r, h, o.seg || 16, 1, !!o.open);
        const m = o.axis === 'z' ? at(M || I4, x, y0, z, 0, 0, Math.PI / 2) : o.axis === 'x' ? at(M || I4, x, y0, z, 0, Math.PI / 2) : at(M || I4, x, y0 + h / 2, z);
        add(key, g, m, o.us || 1, o.vs || 1);
      }
      /** A round bar through points given in the frame M. */
      function tube(key, M, pts, r, o = {}) {
        const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
        const L = c.getLength();
        add(key, new THREE.TubeGeometry(c, o.seg || Math.max(8, Math.round(L / (o.step || 0.25))), r, o.rad || 8, false), M, o.rib ? L / o.rib : 1, 1);
      }
      const world = (M, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M);

      /* ---------- painted textures ---------- */
      const rnd = kit.rand(1907);
      const wallTex = kit.canvasTexture(512, 512, (g, w, h) => {
        g.fillStyle = '#e7e8e6'; g.fillRect(0, 0, w, h);
        const rw = w / 8;
        for (let i = 0; i < 8; i++) {   // corrugations, eight to a 2.4 m panel
          const x = i * rw, gr = g.createLinearGradient(x, 0, x + rw, 0);
          gr.addColorStop(0, 'rgba(40,46,54,0.30)'); gr.addColorStop(0.1, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.3, 'rgba(255,255,255,0)');
          gr.addColorStop(0.78, 'rgba(40,46,54,0.03)'); gr.addColorStop(0.92, 'rgba(40,46,54,0.14)'); gr.addColorStop(1, 'rgba(40,46,54,0.32)');
          g.fillStyle = gr; g.fillRect(x, 0, rw, h);
        }
        g.fillStyle = 'rgba(70,76,84,0.55)'; g.fillRect(0, 0, 2, h); g.fillRect(w / 2 - 1, 0, 2, h);          // panel joints
        g.fillStyle = '#d3d6d6'; g.fillRect(0, 0, w, h * 0.04); g.fillRect(0, h * 0.95, w, h * 0.05);            // top and bottom rails
        g.fillStyle = 'rgba(60,64,70,0.35)'; g.fillRect(0, h * 0.04, w, 2); g.fillRect(0, h * 0.95 - 2, w, 2);
        for (let i = 0; i < 46; i++) {   // rain streaks from the roof edge
          const x = rnd() * w, len = h * (0.12 + rnd() * 0.5), gr = g.createLinearGradient(0, h * 0.04, 0, h * 0.04 + len);
          gr.addColorStop(0, `rgba(96,92,84,${0.1 + rnd() * 0.14})`); gr.addColorStop(1, 'rgba(96,92,84,0)');
          g.fillStyle = gr; g.fillRect(x, h * 0.04, 1.5 + rnd() * 3, len);
        }
        const low = g.createLinearGradient(0, h * 0.72, 0, h);   // grime thrown up from the apron
        low.addColorStop(0, 'rgba(92,86,76,0)'); low.addColorStop(1, 'rgba(92,86,76,0.26)');
        g.fillStyle = low; g.fillRect(0, h * 0.72, w, h * 0.28);
      }, { repeat: [1, 1] });
      const wallNormal = kit.canvasTexture(512, 4, (g, w, h) => {
        const img = g.createImageData(w, h);
        for (let x = 0; x < w; x++) {
          const t = (x % 64) / 64, s = t < 0.1 ? 1 : t > 0.9 ? -1 : t < 0.16 ? (0.16 - t) / 0.06 : t > 0.84 ? -(t - 0.84) / 0.06 : 0, nx = -0.62 * s, nz = Math.sqrt(1 - nx * nx);
          for (let y = 0; y < h; y++) { const k = (y * w + x) * 4; img.data[k] = 128 + 127 * nx; img.data[k + 1] = 128; img.data[k + 2] = 255 * nz; img.data[k + 3] = 255; }
        }
        g.putImageData(img, 0, 0);
      }, { repeat: [1, 1], srgb: false });
      const roofTex = (ribbed) => kit.canvasTexture(512, 256, (g, w, h) => {
        g.fillStyle = ribbed ? '#d2d3d0' : '#dcdedd'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) {   // weathering
          const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, `rgba(${rnd() < 0.5 ? '120,116,106' : '245,246,246'},${0.05 + rnd() * 0.08})`); gr.addColorStop(1, 'rgba(120,116,106,0)');
          g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
        }
        if (ribbed) for (let i = 0; i < 8; i++) {   // standing ribs across the roof, one every 0.3 m
          const x = (i + 0.5) * (w / 8);
          g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - 7, 0, 6, h);
          g.fillStyle = 'rgba(52,56,60,0.5)'; g.fillRect(x - 1, 0, 6, h);
        } else {
          g.fillStyle = 'rgba(86,92,98,0.4)'; g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h);   // sheet joints every 1.2 m
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(3, 0, 2, h); g.fillRect(w / 2 + 3, 0, 2, h);
        }
        g.fillStyle = 'rgba(70,74,80,0.5)'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);         // gutters at the edges
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 5, w, 3); g.fillRect(0, h - 8, w, 3);
        for (let i = 0; i < 9; i++) {   // streaks toward the gutters
          const x = rnd() * w, top = rnd() < 0.5, len = 30 + rnd() * 60, gr = g.createLinearGradient(0, top ? 0 : h, 0, top ? len : h - len);
          gr.addColorStop(0, 'rgba(90,88,80,0.22)'); gr.addColorStop(1, 'rgba(90,88,80,0)');
          g.fillStyle = gr; g.fillRect(x, top ? 0 : h - len, 3 + rnd() * 5, len);
        }
      }, { repeat: [1, 1] });
      const curtainTex = kit.canvasTexture(256, 64, (g, w, h) => {   // the slatted roll curtains of the rotunda and cab
        g.fillStyle = '#b4b9bd'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 16) {
          const gr = g.createLinearGradient(x, 0, x + 16, 0);
          gr.addColorStop(0, 'rgba(30,34,40,0.55)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(30,34,40,0.4)');
          g.fillStyle = gr; g.fillRect(x, 0, 16, h);
        }
      }, { repeat: [1, 1] });
      const canopyTex = kit.canvasTexture(128, 128, (g, w, h) => {   // coated fabric, folded
        g.fillStyle = '#3f4449'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 32) {
          const gr = g.createLinearGradient(0, y, 0, y + 32);
          gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.35, 'rgba(150,158,166,0.28)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)');
          g.fillStyle = gr; g.fillRect(0, y, w, 32);
        }
        for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '170,176,182'},0.06)`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1); }
      }, { repeat: [1, 1] });
      const hoseTex = kit.canvasTexture(64, 16, (g, w, h) => {
        g.fillStyle = '#d9a514'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(70,46,0,0.55)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,236,150,0.5)'; g.fillRect(x + 6, 0, 4, h); }
      }, { repeat: [1, 1] });
      const pcaTex = kit.canvasTexture(1024, 256, (g, w, h) => {   // the side of the air conditioning unit
        g.fillStyle = '#e4e5e2'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(70,76,84,0.6)'; g.lineWidth = 2;
        for (const x of [8, 250, 470, 700, 1016]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, h - 8); g.stroke(); }
        g.strokeRect(8, 8, w - 16, h - 16);
        for (const [x0, x1] of [[30, 230], [720, 990]]) {   // louvered intake panels
          g.fillStyle = '#4b5158'; g.fillRect(x0, 40, x1 - x0, h - 96);
          g.fillStyle = 'rgba(210,214,218,0.75)'; for (let y = 46; y < h - 60; y += 9) g.fillRect(x0 + 4, y, x1 - x0 - 8, 3);
        }
        g.fillStyle = '#b9bdc0'; g.fillRect(500, 70, 150, 110); g.strokeRect(500, 70, 150, 110);   // control panel door
        g.fillStyle = '#b3261e'; g.beginPath(); g.arc(540, 110, 10, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2f3338'; g.fillRect(575, 96, 50, 30);
        g.fillStyle = '#e3b21c'; g.fillRect(280, 60, 60, 40); g.fillStyle = '#20242a'; g.fillRect(288, 68, 44, 4); g.fillRect(288, 78, 30, 4);
        g.fillStyle = '#2a5d8f'; g.fillRect(8, h - 44, w - 16, 14);
        const low = g.createLinearGradient(0, h * 0.6, 0, h); low.addColorStop(0, 'rgba(92,86,76,0)'); low.addColorStop(1, 'rgba(92,86,76,0.28)');
        g.fillStyle = low; g.fillRect(0, h * 0.6, w, h * 0.4);
      });
      // One sheet covers both concourses, with the same gate number on
      // the two sides of the tunnel and above the cab.
      const signGrid = 8;
      const signTex = kit.canvasTexture(1024, 1024, (g) => {
        g.scale(4 / signGrid, 4 / signGrid);
        for (const bridge of bridges) {
          const i = Number(bridge.ref) - 1;
          const cx = (i % signGrid) * 256 + 128, cy = Math.floor(i / signGrid) * 256 + 128, R = 118;
          g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; g[k ? 'lineTo' : 'moveTo'](cx + R * Math.cos(a), cy + R * Math.sin(a)); } g.closePath();
          g.fillStyle = '#f2f1ec'; g.fill();
          g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; g[k ? 'lineTo' : 'moveTo'](cx + (R - 9) * Math.cos(a), cy + (R - 9) * Math.sin(a)); } g.closePath();
          g.fillStyle = '#1d2a4a'; g.fill();
          g.fillStyle = '#f6f5f0'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = `700 ${i >= 9 ? 138 : 158}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
          g.fillText(String(i + 1), cx, cy + 8);
        }
      });
      const scuffTex = kit.canvasTexture(64, 8, (g, w, h) => {   // two tire lines, 2 m apart on a 2.6 m strip
        g.clearRect(0, 0, w, h);
        for (const c of [0.115, 0.885]) { const gr = g.createLinearGradient((c - 0.1) * w, 0, (c + 0.1) * w, 0); gr.addColorStop(0, 'rgba(24,22,20,0)'); gr.addColorStop(0.5, 'rgba(24,22,20,0.8)'); gr.addColorStop(1, 'rgba(24,22,20,0)'); g.fillStyle = gr; g.fillRect((c - 0.1) * w, 0, 0.2 * w, h); }
      }, { repeat: [1, 1] });

      /* lean: the glass bin (cab side windows, service doors, the mouth of the cab) is lit from inside: bright under
         the ceiling and dim toward the floor */
      const litTex = lean && kit.canvasTexture(32, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd8a0'); gr.addColorStop(0.3, '#c98a50'); gr.addColorStop(1, '#4a2e1c');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(30,16,8,0.35)'; for (let x = 0; x < w; x += 8) g.fillRect(x, h * 0.15, 2, h);
      });

      const std = (o) => new THREE.MeshStandardMaterial(o);
      const mats = {
        wall: std({ map: wallTex, normalMap: wallNormal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.52, metalness: 0.12 }),
        roof: std({ map: roofTex(false), roughness: 0.7, metalness: 0.1 }),
        roofRib: std({ map: roofTex(true), roughness: 0.7, metalness: 0.1 }),
        trim: std({ color: 0xe2e4e2, roughness: 0.5, metalness: 0.15 }),
        grey: std({ color: 0x8a9096, roughness: 0.6, metalness: 0.3 }),
        under: std({ color: 0x555a60, roughness: 0.8, metalness: 0.2 }),
        curtain: std({ map: curtainTex, roughness: 0.42, metalness: 0.65 }),
        canopy: std({ map: canopyTex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
        galv: std({ color: 0xa4a9ad, roughness: 0.55, metalness: 0.6 }),
        hose: std({ map: hoseTex, roughness: 0.8, metalness: 0 }),
        pca: std({ map: pcaTex, roughness: 0.55, metalness: 0.1 }),
        sign: std({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: lean ? 0.5 : 0.22, roughness: 0.6, alphaTest: 0.5 }),
        beacon: std({ color: 0xffa321, emissive: 0xff8a00, emissiveIntensity: lean ? 2.4 : 1.6, roughness: 0.4 }),
        cable: std({ color: 0x17181a, roughness: 0.85 }),
        dark: kit.mats.dark, rubber: kit.mats.rubber, steel: kit.mats.steel, yellow: kit.mats.yellow, concrete: kit.mats.concrete,
        glass: lean ? std({ color: 0x1a1410, emissive: 0xffffff, emissiveMap: litTex, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.3 }) : kit.mats.glass,
      };

      /* ---------- parts ---------- */
      /** One telescoping tunnel in the tunnel frame Mt, from x0 to x1. */
      function tunnel(Mt, s, roofKey) {
        const { S, x0, x1, inner } = s, z = S.w / 2, y0 = S.yb, y1 = S.yb + S.h, U = 2.4;
        quad('wall', Mt, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[x0 / U, 0], [x1 / U, 0], [x1 / U, 1], [x0 / U, 1]]);
        quad('wall', Mt, [[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]], [[-x1 / U, 0], [-x0 / U, 0], [-x0 / U, 1], [-x1 / U, 1]]);
        quad(roofKey, Mt, [[x0, y1 + 0.05, z + 0.05], [x1, y1 + 0.05, z + 0.05], [x1, y1 + 0.05, -z - 0.05], [x0, y1 + 0.05, -z - 0.05]], [[x0 / U, 0], [x1 / U, 0], [x1 / U, 1], [x0 / U, 1]]);
        for (const sgn of [1, -1]) box('trim', Mt, x0, y1 - 0.06, sgn * z + (sgn > 0 ? 0 : -0.05), x1, y1 + 0.05, sgn * z + (sgn > 0 ? 0.05 : 0));   // roof edge
        quad('under', Mt, [[x0, y0, -z], [x1, y0, -z], [x1, y0, z], [x0, y0, z]]);
        for (const sgn of [1, -1]) box('under', Mt, x0, y0 - 0.2, sgn * (z - 0.16) - 0.06, x1, y0, sgn * (z - 0.16) + 0.06);   // underframe beams
        for (let x = x0 + 1.2; x < x1 - 0.5; x += 2.4) box('under', Mt, x - 0.04, y0 - 0.14, -z + 0.2, x + 0.04, y0, z - 0.2);
        if (inner) {   // the collar where the smaller tunnel slides in
          const iz = inner.w / 2, i0 = inner.yb, i1 = inner.yb + inner.h, a = x0 - 0.06, b = x0 + 0.3, o = 0.07;
          box('trim', Mt, a, i1, -z - o, b, y1 + o, z + o); box('trim', Mt, a, y0 - o, -z - o, b, i0, z + o);
          box('trim', Mt, a, i0, iz, b, i1, z + o); box('trim', Mt, a, i0, -z - o, b, i1, -iz);
          box('dark', Mt, a - 0.03, i1 - 0.02, -iz - 0.02, a, i1 + 0.05, iz + 0.02);   // weather seal
          for (const sgn of [1, -1]) box('grey', Mt, x0 + 0.3, y1 + 0.05, sgn * (z - 0.3) - 0.12, x0 + 0.75, y1 + 0.2, sgn * (z - 0.3) + 0.12);   // roller housings
        }
      }

      /** The fixed end: column, rotunda, and the walkway back into the building. */
      function rotunda(b, roofKey) {
        const [x, z] = b.R, y = b.yR, M = frame(x, 0, z);
        box('concrete', M, -0.85, 0, -0.85, 0.85, 0.28, 0.85, 2);
        cyl('trim', M, 0, 0.28, 0, 0.46, 0.06, { seg: 20 });
        cyl('trim', M, 0, 0.28, 0, 0.36, y - 0.95, { seg: 20 });
        cyl('trim', M, 0, y - 0.95, 0, 0.36, 0.5, { rt: 1.25, seg: 20 });
        cyl('under', M, 0, y - 0.45, 0, ROT_R + 0.04, 0.42, { seg: 28 });
        cyl('curtain', M, 0, y - 0.03, 0, ROT_R, 2.5, { seg: 28, open: true, us: 14 });
        cyl('trim', M, 0, y - 0.05, 0, ROT_R + 0.03, 0.14, { seg: 28, open: true });
        cyl('trim', M, 0, y + 2.38, 0, ROT_R + 0.04, 0.14, { seg: 28, open: true });
        cyl(roofKey === 'roofRib' ? 'roof' : roofKey, M, 0, y + 2.47, 0, ROT_R + 0.12, 0.12, { seg: 28 });
        cyl('grey', M, 0, y + 2.59, 0, 0.3, 0.18, { seg: 12 });   // roof vent
        for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; cyl('yellow', M, Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35, 0.09, 1.05, { seg: 10 }); }
        /* the walkway */
        const pts = b.site.link.concat([b.R]), w = (b.site.linkW || 2.2) / 2;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], c = pts[i + 1], L = hyp(c[0] - a[0], c[1] - a[1]), Ml = frame(a[0], y, a[1], -Math.atan2(c[1] - a[1], c[0] - a[0]));
          const x1 = i === pts.length - 2 ? L - ROT_R + 0.35 : L + w, U = 2.4;
          quad('wall', Ml, [[0, -0.3, w], [x1, -0.3, w], [x1, 2.5, w], [0, 2.5, w]], [[0, 0], [x1 / U, 0], [x1 / U, 1], [0, 1]]);
          quad('wall', Ml, [[x1, -0.3, -w], [0, -0.3, -w], [0, 2.5, -w], [x1, 2.5, -w]], [[-x1 / U, 0], [0, 0], [0, 1], [-x1 / U, 1]]);
          quad('roof', Ml, [[0, 2.55, w + 0.05], [x1, 2.55, w + 0.05], [x1, 2.55, -w - 0.05], [0, 2.55, -w - 0.05]], [[0, 0], [x1 / U, 0], [x1 / U, 1], [0, 1]]);
          for (const sgn of [1, -1]) box('trim', Ml, 0, 2.44, sgn * w + (sgn > 0 ? 0 : -0.05), x1, 2.55, sgn * w + (sgn > 0 ? 0.05 : 0));
          quad('under', Ml, [[0, -0.3, -w], [x1, -0.3, -w], [x1, -0.3, w], [0, -0.3, w]]);
          for (const sgn of [1, -1]) box('under', Ml, 0, -0.55, sgn * (w - 0.2) - 0.08, x1, -0.3, sgn * (w - 0.2) + 0.08);
          if (i === pts.length - 2 && L > 9) for (let s = 5.5; s < L * 0.72; s += 7.5) {   // legs under a long walkway
            box('concrete', Ml, L - s - 0.5, -y, -0.5, L - s + 0.5, -y + 0.25, 0.5, 2);
            box('trim', Ml, L - s - 0.2, -y + 0.25, -0.2, L - s + 0.2, -0.55, 0.2);
            box('under', Ml, L - s - 0.15, -0.75, -w + 0.1, L - s + 0.15, -0.55, w - 0.1);
          }
        }
      }

      /** The points of an arch (up one side, over, down the other) in the cab's (z, y) plane, evenly spaced. */
      function arch(a, y0, y1, rc, n) {
        const raw = [[-a, y0], [-a, y1 - rc]];
        for (let k = 1; k <= 6; k++) { const t = (k / 6) * Math.PI / 2; raw.push([-a + rc - rc * Math.cos(t), y1 - rc + rc * Math.sin(t)]); }
        raw.push([a - rc, y1]);
        for (let k = 1; k <= 6; k++) { const t = (k / 6) * Math.PI / 2; raw.push([a - rc + rc * Math.sin(t), y1 - rc + rc * Math.cos(t)]); }
        raw.push([a, y0]);
        return kit.resample(raw, kit.length(raw) / n);
      }

      /** The rotating cab at the aircraft end, with its canopy laid on the aircraft's skin when docked. */
      function cab(b, Mt) {
        const ac = b.ac, Mc = frame(b.C[0], b.yC, b.C[1], -Math.atan2(b.f[1], b.f[0]));
        cyl('under', Mc, 0, -0.46, 0, CAB_R + 0.03, 0.4, { seg: 32 });
        cyl('curtain', Mc, 0, -0.06, 0, CAB_R, 3.2, { seg: 32, open: true, us: 18 });
        cyl('trim', Mc, 0, -0.08, 0, CAB_R + 0.03, 0.16, { seg: 32, open: true });
        cyl('trim', Mc, 0, 3.0, 0, CAB_R + 0.04, 0.16, { seg: 32, open: true });
        cyl('roof', Mc, 0, 3.14, 0, CAB_R + 0.1, 0.12, { seg: 32 });
        cyl('grey', Mc, 0, -0.75, 0, 0.7, 0.3, { seg: 16 });   // slewing gear under the floor
        /* the snout */
        const zf = 1.6, y0 = -0.3, y1 = 2.8, xa = 0.9, xf = FRAME_X;
        quad('trim', Mc, [[xa, y0, zf], [xf, y0, zf], [xf, y1, zf], [xa, y1, zf]]);
        quad('trim', Mc, [[xf, y0, -zf], [xa, y0, -zf], [xa, y1, -zf], [xf, y1, -zf]]);
        quad('roof', Mc, [[xa, y1, zf], [xf + 0.08, y1, zf], [xf + 0.08, y1, -zf], [xa, y1, -zf]], [[0, 0], [0.7, 0], [0.7, 1], [0, 1]]);
        quad('under', Mc, [[xa, y0, -zf], [xf, y0, -zf], [xf, y0, zf], [xa, y0, zf]]);
        box('trim', Mc, xf - 0.12, y0, -zf, xf, y1, -1.5); box('trim', Mc, xf - 0.12, y0, 1.5, xf, y1, zf);
        box('trim', Mc, xf - 0.12, 2.55, -1.5, xf + 0.08, y1 + 0.04, 1.5); box('under', Mc, xf - 0.12, y0, -1.5, xf, 0, 1.5);
        quad(lean ? 'glass' : 'curtain', Mc, [[xf - 0.5, 0, 1.5], [xf - 0.5, 0, -1.5], [xf - 0.5, 2.55, -1.5], [xf - 0.5, 2.55, 1.5]], lean ? [[0, 0], [1, 0], [1, 0.9], [0, 0.9]] : [[0, 0], [0, 1], [8, 1], [8, 0]]);   // weather door
        quad('under', Mc, [[xf - 0.5, 0, -1.5], [xf, 0, -1.5], [xf, 0, 1.5], [xf - 0.5, 0, 1.5]].reverse());
        quad('trim', Mc, [[xf - 0.12, 0, 1.5], [xf - 0.5, 0, 1.5], [xf - 0.5, 2.55, 1.5], [xf - 0.12, 2.55, 1.5]]);      // the recess inside the frame
        quad('trim', Mc, [[xf - 0.5, 0, -1.5], [xf - 0.12, 0, -1.5], [xf - 0.12, 2.55, -1.5], [xf - 0.5, 2.55, -1.5]]);
        quad('trim', Mc, [[xf - 0.5, 2.55, -1.5], [xf - 0.12, 2.55, -1.5], [xf - 0.12, 2.55, 1.5], [xf - 0.5, 2.55, 1.5]]);
        for (const sgn of [1, -1]) {   // side windows
          const zz = sgn * (zf + 0.012), q = [[1.45, 1.15, zz], [2.2, 1.15, zz], [2.2, 1.9, zz], [1.45, 1.9, zz]];
          quad('glass', Mc, sgn > 0 ? q : q.slice().reverse(), lean ? [[0, 0.6], [1, 0.6], [1, 0.95], [0, 0.95]] : undefined);
          box('dark', Mc, 1.4, 1.1, sgn > 0 ? zf : -zf - 0.01, 2.25, 1.95, sgn > 0 ? zf + 0.01 : -zf);
        }
        box('grey', Mc, 1.2, y1, -0.5, 2.1, y1 + 0.42, 0.5);   // roof unit
        cyl('grey', Mc, 2.3, y1, 1.25, 0.07, 0.12, { seg: 8 }); cyl('beacon', Mc, 2.3, y1 + 0.12, 1.25, 0.08, 0.14, { seg: 10 });
        for (const zz of [-1.1, 1.1]) box('grey', Mc, xf - 0.05, y0 - 0.16, zz - 0.14, xf + 0.1, y0, zz + 0.14);   // floodlights under the lip

        /* the canopy: an arch on the cab's front frame, lofted to an arch on the aircraft's skin */
        const N = 44, F = arch(1.5, 0, 2.55, 0.18, N);
        let K, xs;
        if (ac) {
          let crown = 1e9;
          for (let s = -1.3; s <= 1.31; s += 0.26) crown = Math.min(crown, ac.sk.top(ac.sc + s));
          const yT = Math.min(ac.top + 0.25, crown - 0.08) - ac.sill;
          K = arch(1.3, -0.04, yT, 0.42, N);
          xs = (z, y) => CAB_REACH + ac.lat0 - ac.sk.lat(ac.sc + z, ac.sill + y) - 0.02;
        } else { K = arch(1.44, 0, 2.48, 0.2, N); xs = () => FRAME_X + 0.42; }
        const n = Math.min(F.length, K.length), rings = 9, pos = [], uv = [], idx = [];
        for (let j = 0; j <= rings; j++) {
          const t = j / rings;
          for (let i = 0; i < n; i++) {
            const fz = F[i][0], fy = F[i][1], kz = K[i][0], ky = K[i][1];
            const a = F[Math.max(0, i - 1)], c = F[Math.min(n - 1, i + 1)], tz = c[0] - a[0], ty = c[1] - a[1], tl = hyp(tz, ty) || 1;
            const fold = j === 0 || j === rings ? 0 : j % 2 ? 0.07 : -0.03;    // pleats: every other ring stands proud
            pos.push(lerp(xf, xs(kz, ky), t), lerp(fy, ky, t) + (-tz / tl) * -fold, lerp(fz, kz, t) + (ty / tl) * -fold);
            uv.push(i / 6, t * rings / 2);
          }
        }
        for (let j = 0; j < rings; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, c = a + n; idx.push(a, c, a + 1, a + 1, c, c + 1); }
        const hood = new THREE.BufferGeometry();
        hood.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hood.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hood.setIndex(idx); hood.computeVertexNormals();
        add('canopy', hood, Mc);
        tube('grey', Mc, K.slice(0, n).map(([z, y]) => [xs(z, y) - 0.05, y, z]), 0.05, { seg: n, rad: 6 });   // the padded edge that rests on the skin
        /* the floor lip and its bumper */
        const steps = 12, zl = 1.26;
        for (let i = 0; i < steps; i++) {
          const za = -zl + (2 * zl * i) / steps, zb = -zl + (2 * zl * (i + 1)) / steps, xa2 = xs(za, 0), xb2 = xs(zb, 0);
          quad('under', Mc, [[xf - 0.02, 0, zb], [xb2 - 0.07, 0, zb], [xa2 - 0.07, 0, za], [xf - 0.02, 0, za]]);
          quad('under', Mc, [[xf - 0.02, -0.14, za], [xa2 - 0.07, -0.14, za], [xb2 - 0.07, -0.14, zb], [xf - 0.02, -0.14, zb]]);
          quad('rubber', Mc, [[xa2 - 0.07, 0.01, za], [xb2 - 0.07, 0.01, zb], [xb2, 0.01, zb], [xa2, 0.01, za]]);
          quad('rubber', Mc, [[xa2, -0.15, za], [xa2, 0.01, za], [xb2, 0.01, zb], [xb2, -0.15, zb]]);
          quad('rubber', Mc, [[xa2 - 0.07, -0.15, za], [xb2 - 0.07, -0.15, zb], [xb2, -0.15, zb], [xa2, -0.15, za]].reverse());
        }
        /* the gate number over the cab, lit, facing along the tunnel both ways */
        const yaw = Math.atan2(b.f[1], b.f[0]) - Math.atan2(b.d[1], b.d[0]), Ms = at(Mc, 0, 0, 0, yaw), cell = Number(b.ref) - 1;
        if (cell >= 0 && cell < signGrid * signGrid) {
          const size = 1 / signGrid, u0 = (cell % signGrid) * size, vv = 1 - Math.floor(cell / signGrid) * size;
          const uvq = [[u0, vv-size], [u0+size, vv-size], [u0+size, vv], [u0, vv]];
          cyl('grey', Ms, 0, 3.26, 0, 0.06, 0.5, { seg: 8 });
          box('dark', Ms, -0.09, 3.7, -0.72, 0.09, 5.02, 0.72);
          quad('sign', Ms, [[0.1, 3.72, 0.64], [0.1, 3.72, -0.64], [0.1, 5.0, -0.64], [0.1, 5.0, 0.64]], uvq);
          quad('sign', Ms, [[-0.1, 3.72, -0.64], [-0.1, 3.72, 0.64], [-0.1, 5.0, 0.64], [-0.1, 5.0, -0.64]], uvq);
          /* and painted on both walls of the last tunnel */
          const o = b.secs[b.secs.length - 1], zc = o.S.w / 2 + 0.03, xc = o.x0 + (o.x1 - o.x0) * 0.42, yc = o.S.yb + o.S.h * 0.56, h = 0.82;
          quad('sign', Mt, [[xc - h, yc - h, zc], [xc + h, yc - h, zc], [xc + h, yc + h, zc], [xc - h, yc + h, zc]], uvq);
          quad('sign', Mt, [[xc + h, yc - h, -zc], [xc - h, yc - h, -zc], [xc - h, yc + h, -zc], [xc + h, yc + h, -zc]], uvq);
        }
        return Mc;
      }

      /** The drive column: two lift columns either side of the tunnel on a beam, and the steerable wheel bogie. */
      function drive(b, Mt) {
        const sD = b.Ls - (DRIVE_BACK - CAB_TUNNEL), S = b.outer, c = world(Mt, sD, 0, 0), cos = Math.cos(b.phi);
        const yb = c.y + S.yb * cos, yt = yb + S.h * cos, Md = frame(c.x, 0, c.z, -Math.atan2(b.d[1], b.d[0])), zc = S.w / 2 + 0.3, beam = 1.3;
        for (const sgn of [1, -1]) {
          box('trim', Md, -0.18, yb - 0.4, sgn * zc - 0.18, 0.18, yt + 0.55, sgn * zc + 0.18);
          box('dark', Md, -0.2, yt + 0.55, sgn * zc - 0.2, 0.2, yt + 0.63, sgn * zc + 0.2);
          box('steel', Md, -0.12, beam, sgn * zc - 0.12, 0.12, yb - 0.4, sgn * zc + 0.12);     // the inner column that the outer one rides on
          box('trim', Md, -0.2, yb - 0.34, sgn * (S.w / 2 - 0.25), 0.2, yb - 0.02, sgn * zc);   // bracket under the tunnel
          cyl('beacon', Md, 0, yt + 0.63, sgn * zc, 0.06, 0.12, { seg: 8 });
        }
        box('trim', Md, -0.26, yb - 0.36, -zc, 0.26, yb, zc);                                   // cross beam the tunnel sits on
        box('grey', Md, -0.24, beam - 0.42, -zc - 0.22, 0.24, beam, zc + 0.22);                 // bogie beam
        cyl('dark', Md, 0, beam - 0.56, 0, 0.5, 0.14, { seg: 20 });                             // steering ring
        box('trim', Md, 0.24, beam - 0.36, zc - 0.5, 0.52, beam + 0.3, zc + 0.1);              // control cabinet
        cyl('beacon', Md, 0.38, beam + 0.3, zc - 0.2, 0.05, 0.1, { seg: 8 });
        box('cable', Md, -0.3, beam, -zc - 0.06, -0.22, yb - 0.4, -zc + 0.06);                  // cable chain up the column
        const Mb = frame(c.x, 0, c.z, -Math.atan2(b.roll[1], b.roll[0]));   // the bogie steers: +x is the way it rolls
        box('grey', Mb, -0.2, 0.42, -0.78, 0.2, beam - 0.56, 0.78);
        for (const sgn of [1, -1]) {
          cyl('rubber', Mb, 0, 0.51, sgn * 1.0, 0.51, 0.36, { axis: 'z', seg: 24 });            // 40 x 14 solid tires
          cyl('yellow', Mb, 0, 0.51, sgn * 1.19, 0.27, 0.03, { axis: 'z', seg: 16 });
          cyl('grey', Mb, 0, 0.51, sgn * 0.78, 0.2, 0.12, { axis: 'z', seg: 12 });
          box('grey', Mb, 0.2, 0.5, sgn * 0.62 - 0.16, 0.72, 0.84, sgn * 0.62 + 0.16);         // drive motor and gearbox
          box('yellow', Mb, -0.86, 0.24, sgn * 1.32 - 0.03, 0.86, 0.3, sgn * 1.32 + 0.03);     // the guard hoop round the wheels
          box('yellow', Mb, sgn * 0.83 - 0.03, 0.24, -1.32, sgn * 0.83 + 0.03, 0.3, 1.32);
          box('yellow', Mb, sgn * 0.83 - 0.025, 0.3, -0.03, sgn * 0.83 + 0.025, 0.62, 0.03);
          box('yellow', Mb, sgn > 0 ? 0.2 : -0.83, 0.56, -0.03, sgn > 0 ? 0.83 : -0.2, 0.62, 0.03);
        }
        return { Md, yb, sD, bogie: [c.x, c.z] };
      }

      /** Service door, landing and stairs down to the apron, on the right of the tunnel just behind the cab. */
      function stairs(b, Mt) {
        const S = b.outer, sL = b.Ls - 1.35, c = world(Mt, sL, 0, 0), yL = c.y + (S.yb + 0.15) * Math.cos(b.phi);
        const Ms = frame(c.x, 0, c.z, -Math.atan2(b.d[1], b.d[0])), z0 = S.w / 2, z1 = z0 + 1.5, za = z0 + 0.66, zb = z0 + 1.46;
        box('grey', Ms, -0.42, yL, z0, 0.42, yL + 2.06, z0 + 0.03); box('glass', Ms, -0.2, yL + 1.3, z0 + 0.03, 0.2, yL + 1.75, z0 + 0.04);   // service door
        box('galv', Ms, -0.62, yL - 0.06, z0, 0.62, yL, z1);                                   // landing
        for (const [x, zz] of [[-0.6, z1 - 0.03], [0.6, z1 - 0.03], [0.6, z0 + 0.03], [-0.6, zb + 0.02]]) box('galv', Ms, x - 0.025, yL, zz - 0.025, x + 0.025, yL + 1.07, zz + 0.025);
        for (const hh of [0.55, 1.05]) { box('galv', Ms, -0.62, yL + hh - 0.02, z1 - 0.05, 0.62, yL + hh + 0.02, z1 - 0.01); box('galv', Ms, 0.58, yL + hh - 0.02, z0, 0.62, yL + hh + 0.02, z1); }
        for (const x of [-0.5, 0.5]) box('galv', Ms, x - 0.04, yL - 0.24, z0, x + 0.04, yL - 0.06, z1);   // cantilever brackets off the tunnel frame
        const foot = 0.14, drop = yL - foot, run = drop / Math.tan(STAIR_ANGLE), len = hyp(run, drop), nT = Math.max(3, Math.round(drop / 0.19));
        const Mr = at(Ms, -0.62 - run / 2, foot + drop / 2, 0, 0, STAIR_ANGLE);   // +x climbs the flight
        for (const zz of [za, zb]) {
          box('galv', Mr, -len / 2, -0.13, zz - 0.025, len / 2, 0.1, zz + 0.025);
          for (const hh of [0.52, 1.0]) box('galv', Mr, -len / 2, hh * Math.cos(STAIR_ANGLE) - 0.02, zz - 0.02, len / 2 + 0.05, hh * Math.cos(STAIR_ANGLE) + 0.02, zz + 0.02);
          for (let s = -len / 2 + 0.25; s < len / 2; s += 1.15) { const Mp = at(Mr, s, 0, zz, 0, -STAIR_ANGLE); box('galv', Mp, -0.02, 0, -0.02, 0.02, 1.0, 0.02); }
        }
        for (let i = 1; i <= nT; i++) { const y = yL - (i * drop) / (nT + 1), x = -0.62 - (i * run) / (nT + 1); box('galv', Ms, x - 0.13, y - 0.03, za, x + 0.13, y, zb); }
        const xf2 = -0.62 - run;
        box('galv', Ms, xf2 - 0.3, foot - 0.06, za - 0.12, xf2 + 0.1, foot, zb + 0.12);        // foot frame on castors
        for (const zz of [za - 0.06, zb + 0.06]) cyl('rubber', Ms, xf2 - 0.1, 0.1, zz, 0.1, 0.07, { axis: 'z', seg: 12 });
      }

      /** Air conditioning unit and hose, ground power unit, cable hoists and reel, slung under the last tunnel. */
      function services(b, Mt, dr) {
        const S = b.outer, yb = S.yb, x0 = b.Ls - 5.2, x1 = b.Ls - 1.0, zw = 0.56, ac = b.ac;
        box('trim', Mt, x0, yb - 0.98, -zw, x1, yb - 0.1, zw);
        for (const sgn of [1, -1]) { const zz = sgn * (zw + 0.01), q = [[x0, yb - 0.98, zz], [x1, yb - 0.98, zz], [x1, yb - 0.1, zz], [x0, yb - 0.1, zz]]; quad('pca', Mt, sgn > 0 ? q : q.slice().reverse(), sgn > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]].reverse()); }
        for (const x of [x0 + 0.3, x1 - 0.3]) box('under', Mt, x - 0.05, yb - 0.1, -zw, x + 0.05, yb, zw);
        const out = world(Mt, x1 + 0.42, yb - 1.02, -0.42);
        tube('trim', Mt, [[x1 - 0.1, yb - 0.55, -0.2], [x1 + 0.22, yb - 0.72, -0.3], [x1 + 0.42, yb - 1.02, -0.42]], 0.2, { seg: 8, rad: 12 });   // rigid outlet duct
        const side = [b.d[1], -b.d[0]];   // the tunnel's left, where the aircraft is
        if (ac) {
          const g0 = ac.spec.gear.reduce((m, g) => (g.s < m.s ? g : m), ac.spec.gear[0]), sP = Math.max(ac.sc + 2.6, g0.s + 2.8);
          const P = (s, l, y) => [ac.nose[0] - ac.u[0] * s + ac.left[0] * l, y, ac.nose[1] - ac.u[1] * s + ac.left[1] * l];
          const belly = ac.sk.bottom(sP) - ac.ground, w1 = P(sP, 3.4, 0.19), w2 = P(sP, 0.9, 0.19), end = P(sP, 0, belly + 0.03);
          const g1 = [out.x + (w1[0] - out.x) * 0.22 + side[0] * 0.2, 0.19, out.z + (w1[2] - out.z) * 0.22 + side[1] * 0.2];
          tube('hose', null, [[out.x, out.y, out.z], [lerp(out.x, g1[0], 0.45), out.y * 0.42, lerp(out.z, g1[2], 0.45)], g1, [lerp(g1[0], w1[0], 0.5) + ac.u[0] * 0.5, 0.19, lerp(g1[2], w1[2], 0.5) + ac.u[1] * 0.5], w1, w2, [lerp(w2[0], end[0], 0.75), belly * 0.5, lerp(w2[2], end[2], 0.75)], end], 0.17, { step: 0.22, rad: 10, rib: 0.5 });
          cyl('grey', null, end[0], belly - 0.02, end[2], 0.2, 0.07, { seg: 12 });
        } else {   // hose folded into its basket under the tunnel
          box('galv', Mt, x1 + 0.1, yb - 0.9, 0.05, x1 + 0.9, yb - 0.86, 0.75);
          for (const [xa, za] of [[x1 + 0.1, 0.05], [x1 + 0.9, 0.05], [x1 + 0.1, 0.75], [x1 + 0.9, 0.75]]) box('galv', Mt, xa - 0.02, yb - 0.9, za - 0.02, xa + 0.02, yb, za + 0.02);
          for (let k = 0; k < 3; k++) cyl('hose', Mt, x1 + 0.5, yb - 0.68 + k * 0.2, 0.4, 0.3, 0.2, { seg: 14, us: 6 });
          tube('hose', Mt, [[x1 + 0.42, yb - 1.02, -0.42], [x1 + 0.6, yb - 1.25, -0.2], [x1 + 0.7, yb - 1.0, 0.15], [x1 + 0.5, yb - 0.75, 0.4]], 0.17, { seg: 14, rad: 10, rib: 0.5 });
        }
        /* ground power: the converter on the left lift column, hoists on the wall above, the reel behind */
        const zc = -(S.w / 2 + 0.3), gy = Math.max(dr.yb - 1.5, 1.4);
        box('trim', dr.Md, 0.2, gy, zc - 0.48, 1.05, gy + 1.0, zc + 0.3);
        box('under', dr.Md, 0.3, gy + 0.08, zc - 0.49, 0.95, gy + 0.42, zc - 0.48);
        box('grey', dr.Md, 0.3, gy + 0.55, zc - 0.5, 0.6, gy + 0.9, zc - 0.48);
        box('grey', dr.Md, 0.18, gy + 0.3, zc - 0.1, 0.24, gy + 1.0, zc + 0.1);
        cyl('dark', dr.Md, -0.95, gy + 0.55, zc - 0.05, 0.5, 0.34, { axis: 'z', seg: 20 });    // cable reel
        for (const sgn of [1, -1]) cyl('yellow', dr.Md, -0.95, gy + 0.55, zc - 0.05 + sgn * 0.19, 0.58, 0.04, { axis: 'z', seg: 20 });
        box('grey', dr.Md, -1.0, gy + 0.5, zc + 0.14, -0.9, dr.yb - 0.02, zc + 0.24);
        const yw = S.yb + S.h - 0.25, zwall = -(S.w / 2);
        for (const xh of [b.Ls - 2.3, b.Ls - 3.2]) {   // hoists holding the stowed cables in loops
          box('trim', Mt, xh - 0.42, yw - 0.14, zwall - 0.62, xh + 0.42, yw + 0.12, zwall - 0.3);
          box('grey', Mt, xh - 0.04, yw - 0.06, zwall - 0.3, xh + 0.04, yw + 0.04, zwall);
          tube('cable', Mt, [[xh - 0.2, yw - 0.14, zwall - 0.46], [xh - 0.26, S.yb + 0.4, zwall - 0.46], [xh, S.yb - 0.5, zwall - 0.46], [xh + 0.26, S.yb + 0.4, zwall - 0.46], [xh + 0.2, yw - 0.14, zwall - 0.46]], 0.035, { seg: 18, rad: 6 });
        }
        if (ac) {   // the live cable: down from the converter, across the apron, up to the socket by the nose gear
          const g0 = ac.spec.gear.reduce((m, g) => (g.s < m.s ? g : m), ac.spec.gear[0]), sG = Math.max(1.2, g0.s - 1.3), lz = 0.45;
          const P = (s, l, y) => [ac.nose[0] - ac.u[0] * s + ac.left[0] * l, y, ac.nose[1] - ac.u[1] * s + ac.left[1] * l];
          const a = world(dr.Md, 0.62, gy, zc - 0.6), g1 = world(dr.Md, 1.5, 0.045, zc - 1.9), yS = ac.sk.under(sG, lz) - ac.ground, w = P(sG, 2.6, 0.045), e = P(sG, lz, yS + 0.02);
          tube('cable', null, [[a.x, a.y, a.z], [lerp(a.x, g1.x, 0.6), a.y * 0.35, lerp(a.z, g1.z, 0.6)], [g1.x, g1.y, g1.z], [lerp(g1.x, w[0], 0.5) + side[0] * 0.5, 0.045, lerp(g1.z, w[2], 0.5) + side[1] * 0.5], w, [lerp(w[0], e[0], 0.55), 0.045, lerp(w[2], e[2], 0.55)], [lerp(w[0], e[0], 0.9), yS * 0.5, lerp(w[2], e[2], 0.9)], e], 0.04, { step: 0.3, rad: 6 });
        }
      }

      /* ---------- build every bridge ---------- */
      const scuffs = [];
      // Remember the ranges inside each material batch. Only the departing
      // gate needs to slide its tunnel sections and slew around the rotunda.
      const ranges = new Map(), attributes = {};
      const mark = () => Object.fromEntries(Object.entries(bins).map(([k,v])=>[k,v.pos.length]));
      function remember(b,start,fraction) {
        if (!b.docked) return;
        if (!ranges.has(b.ref)) ranges.set(b.ref,[]);
        for (const [key,bin] of Object.entries(bins)) {
          const offset=start[key]||0, end=bin.pos.length;
          if (end>offset) ranges.get(b.ref).push({key,offset,end,fraction});
        }
      }
      for (const b of bridges) {
        const roofKey = b.site.ribbed ? 'roofRib' : 'roof';
        const Mt = frame(b.R[0] + b.d[0] * HINGE, b.yR, b.R[1] + b.d[1] * HINGE, -Math.atan2(b.d[1], b.d[0]), b.phi);
        rotunda(b, roofKey);
        b.secs.forEach((section,i) => {
          const start=mark();
          tunnel(Mt,section,roofKey);
          remember(b,start,i/(b.secs.length-1));
        });
        const outer=mark();
        cab(b, Mt);
        const dr = drive(b, Mt);
        stairs(b, Mt);
        services(b, Mt, dr);
        remember(b,outer,1);
        if (b.moved > 1.5) scuffs.push(kit.ribbon(b.track, 2.6, kit.LAYER.patch, new THREE.MeshBasicMaterial(), { uv: 4 }).geometry);
        if (b.warnings.length) console.info(`bridges: gate ${b.ref}${b.type ? ' (' + b.type + ')' : ''}: ${b.warnings.join('; ')}`);
      }

      for (const key of Object.keys(bins)) {
        const b = bins[key], g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
        const m = kit.mesh(g, mats[key], group);
        m.name = 'bridges-' + key;
        attributes[key]=g.attributes.position;
      }
      group.userData.disconnect = gate => {
        const b=bridges.find(v=>v.ref===gate);
        if (!b?.ac) return;
        const [x,z]=b.R, [dx,dz]=b.d, [lx,lz]=b.ac.left;
        const angle=Math.atan2(5*(dx*lz-dz*lx),b.D);
        const slide=Math.min(7,Math.max(0,b.Ls-b.model.min));
        const parts=ranges.get(gate).map(r=>({...r,rest:attributes[r.key].array.slice(r.offset,r.end)}));
        return progress => {
          const c=Math.cos(angle*progress), s=Math.sin(angle*progress);
          for (const {key,rest,offset,fraction} of parts) {
            const attr=attributes[key], amount=slide*progress*fraction;
            for(let i=0;i<rest.length;i+=3) {
              const a=rest[i]-x-dx*amount, h=rest[i+2]-z-dz*amount;
              attr.array[offset+i]=x+c*a-s*h;
              attr.array[offset+i+2]=z+s*a+c*h;
            }
            attr.addUpdateRange(offset,rest.length);
            attr.needsUpdate=true;
          }
        };
      };
      if (scuffs.length) {   // tire marks where each bogie last drove, on the kit's patch layer
        let pos = [], uv = [];
        for (const g of scuffs) { const s = g.toNonIndexed(); pos = pos.concat(Array.from(s.attributes.position.array)); uv = uv.concat(Array.from(s.attributes.uv.array)); s.dispose(); g.dispose(); }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.computeVertexNormals();
        const mat = kit.surface(scuffTex, kit.LAYER.patch, { transparent: true, opacity: 0.4, side: THREE.DoubleSide });
        const m = new THREE.Mesh(g, mat);
        m.position.y = kit.y(kit.LAYER.patch); m.receiveShadow = true; m.renderOrder = kit.LAYER.patch; m.name = 'bridges-tire-marks';
        group.add(m);
      }
    },
  };
})();
