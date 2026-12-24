/* Low-memory pavement. Paint the same field coordinates into two textures.
   The normal 3D markings, lights, bridges, aircraft and buildings sit on top. */
window.AUS.buildLightGround = function ({ THREE, kit, group, field, software, park }) {
  function tile(x, z, w, h, width, height, near) {
    const map = kit.canvasTexture(width, height, (g) => {
      g.scale(width / w, height / h);
      g.translate(-x, -z);
      g.fillStyle = '#748550';
      g.fillRect(x, z, w, h);
      g.lineJoin = 'round';

      function path(points, color, line = 0) {
        g.beginPath();
        for (const [px, pz] of points) g.lineTo(px, pz);
        if (line) {
          g.lineWidth = line;
          g.strokeStyle = color;
          g.stroke();
        } else {
          g.fillStyle = color;
          g.fill();
        }
      }
      for (const area of field.woods) path(area.p, '#3b5c39');
      for (const area of field.water) path(area, '#557775');
      for (const lot of field.parking) path(lot.p, '#73777a');
      for (const road of field.roads) path(AUS.roads.path(road,field.roads), '#505559', AUS.roads.width(road));
      for (const t of field.taxiways) path(t.p, '#606368', (Number(t.width) || 23) + 14);
      for (const t of field.taxiways) path(t.p, '#a9a7a0', Number(t.width) || 23);
      for (const r of field.runways) path(r.p, '#979284', Number(r.width) || 46);
      const rand = kit.rand(1999);
      if (near) for (const ring of AUS.westInfill) path(ring,'#b7b4ae');
      for (const a of field.aprons) {
        path(a.p, '#b7b4ae');
        if (!near) continue;
        g.save();
        g.clip();
        for (let u = x; u < x + w; u += 6.1) {
          for (let v = z; v < z + h; v += 6.1) {
            g.fillStyle = rand() < 0.5 ? '#fffbf208' : '#3f363008';
            g.fillRect(u, v, 6.1, 6.1);
          }
        }
        g.restore();
      }
      if (software) {
        // Bake stationary pavement detail once instead of drawing an extra
        // scene pass each time the visitor orbits the terminal.
        for (const r of field.runways) {
          g.setLineDash([30, 30]);
          path(r.p, '#fff8dc', 2.6);
          g.setLineDash([]);
          for (const side of [-1, 1]) path(kit.offset(r.p, side * 22), '#ede8dc', 1.7);
        }
        for (const t of field.taxiways) path(t.p, '#e9bd61', near ? 0.65 : 1.1);
        for (const s of field.stands) {
          path(s.p, '#5e584a', 0.8);
          path(s.p, '#ffcb57', 0.48);
        }
        for (const p of park) {
          const [dx,dz] = p.dir, L = p.length;
          g.save();
          g.translate(...p.nose);
          g.rotate(Math.atan2(-dz, -dx));
          if (p.gate) {
            const a = p.span * 0.53;
            path([[L,-a],[-3,-a],[-3,a],[L,a]], '#aa5945', 0.32);
            g.fillStyle = '#423f38';
            g.fillRect(L+3, -2.3, 3.8, 4.6);
            g.save();
            g.translate(L+4.9,0);
            g.rotate(Math.PI/2);
            g.fillStyle = '#ffe69a';
            g.font = 'bold 2.7px sans-serif';
            g.textAlign = 'center';
            g.fillText(p.gate,0,0.92);
            g.restore();
          }
          const h = -p.spec.ground;
          g.translate(h*(-dx+0.5*dz), h*(dz+0.5*dx));
          g.beginPath();
          g.ellipse(L*0.49,0,L*0.49,Math.min(3.1,L*0.066),0,0,2*Math.PI);
          for (const wing of [p.spec.wing.stations, p.spec.stabilizer || []]) {
            if (!wing.length) continue;
            for (const side of [-1,1]) {
              g.moveTo(wing[0].s, 0);
              for (const s of wing) g.lineTo(s.s, side*s.z);
              for (let j=wing.length-1;j>=0;j--) g.lineTo(wing[j].s+wing[j].c,side*wing[j].z);
              g.closePath();
            }
          }
          g.fillStyle = '#22273548';
          g.fill();
          g.restore();
        }
      }
      if (!near) g.clearRect(-1040, -410, 1340, 670);
    });
    map.anisotropy = 4;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map, roughness: 1, alphaTest: 0.5, envMapIntensity: 0.38, color: 0xcdcdca }));
    ground.receiveShadow = true;
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(x + w / 2, near ? 0.008 : 0, z + h / 2);
    group.add(ground);
  }
  tile(-3100, -2400, 6200, 6800, 2048, 2048, false);
  tile(-1042, -412, 1344, 674, 2048, 1024, true);
};
