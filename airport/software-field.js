// Geometry for the CPU path. Keep the measured building footprints outside
// the main terminal. Use fewer surfaces per building than the GPU path.
window.AUS.buildSoftwareField = function ({ THREE:T, kit, field, group }, layer) {
  const paints = new Map();
  function paint(color) {
    if (!paints.has(color)) paints.set(color,new T.MeshLambertMaterial({color}));
    return paints.get(color);
  }
  const concrete=0xd6cbbc, trim=0xeeece6, glass=0x45647a, steel=0x81919c, dark=0x313f4b;
  const cube=new T.BoxGeometry(1,1,1);
  function box(x,y,z,w,h,d,col,angle=0) {
    const obj=new T.Mesh(cube,paint(col));
    obj.scale.set(w,h,d); obj.position.set(x,y,z); obj.rotation.y=angle; group.add(obj);
  }
  function block(b,y,h,col) {
    group.add(kit.extrude(b.p,h,y,paint(col)));
  }
  const terminal=field.buildings.find(b=>b.aeroway==='terminal');
  if (layer==='landside' || layer==='airside') {
    for(const b of field.buildings) {
      if(b===terminal || b.p.length<3 || b.kind==='roof') continue;
      const [x,z]=b.p[0];
      if(x<-2240||x>1230||z<-1560||z>3000) continue;
      if((z<-68)!==(layer==='landside'))continue;
      if (b.aeroway==='tower') {
        block(b,0,6,concrete);
        for (const [y,h,lower,upper,color] of [[5,42,7,7,concrete],[47,11,7,11,concrete],[58,4,11,11,glass],
          [62,1,11,10,trim],[63,2,7,6,trim],[65,4,6,7,dark],[69,1,7,7,trim],[70,4,.28,.28,steel]]) {
          const m=new T.Mesh(new T.CylinderGeometry(upper,lower,h,18),paint(color));
          m.position.set(-317,y+h/2,636);group.add(m);
        }
        continue;
      }
      if (Math.abs(T.ShapeUtils.area(b.p.map(([u,v])=>new T.Vector2(u,v))))<300) continue;
      if (/Garage/.test(b.name)) {
        const h=/Red/.test(b.name)?10:18;
        block(b,0,h,dark);
        for(let y=3;y<=h;y+=3) block(b,y,0.9,concrete);
        block(b,h+0.85,0.25,steel);
        const xs=b.p.map(p=>p[0]), zs=b.p.map(p=>p[1]);
        const mid=(Math.max(...zs)+Math.min(...zs))/2;
        for(let u=Math.min(...xs)+13;u<Math.max(...xs)-9;u+=17)
          box(u,h+2,mid,10,1,83,/Blue/.test(b.name)?0x26445b:trim);
      } else block(b,0,Math.min(35,b.h || (b.levels*3) || 8),b.kind==='hangar'?trim:0xc6c0b4);
    }
  }
};
