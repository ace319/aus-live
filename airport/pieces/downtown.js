/* Austin seen from AUS. Local coordinates are metres east and south of
   Congress Avenue Bridge on the downtown grid. The surrounding blocks are
   illustrative. Streets, shoreline and shadows share the existing terrain tile. */
(function () {
  'use strict';
  const AUS=window.AUS;
  const level = 10, block = 132;
  const landmarks = [
    // name, x, z, footprint, height (including crown)
    ['Waterline', 557, -206, 82, 65, 315],
    ['Sixth and Guadalupe', -428, -801, 82, 78, 267],
    ['The Independent', -762, -539, 68, 64, 210],
    ['The Austonian', -46, -397, 57, 62, 208],
    ['Frost Bank Tower', 71, -628, 78, 64, 157],
    ['Block 185', -609, -317, 99, 75, 180],
    ['Fairmont', 627, -289, 94, 56, 180],
    ['360 Condominiums', -592, -538, 65, 60, 177],
    ['Texas State Capitol', 0, -1561, 176, 85, 93],
    ['UT Tower', -266, -2810, 94, 68, 94]
  ];
  // Simplified centreline following the field's Colorado River, with a
  // varying half-width across the grid for the bend east of Congress.
  const lake = [[-3200,-740,44],[-2200,-310,74],[-1560,-218,82],[-1150,-166,82],
    [-750,-132,93],[-420,-101,98],[-125,-67,105],[0,-17,101],[226,57,113],
    [335,164,140],[540,450,159],[750,683,125],[930,801,97],[1410,880,81],
    [1800,946,90],[2200,1025,76],[2540,880,69],[3150,286,54]];
  function water(x) {
    let i = 1;
    while (i < lake.length - 1 && lake[i][0] < x) i++;
    const a = lake[i-1], b = lake[i], t = (x-a[0])/(b[0]-a[0]);
    return [a[1]+t*(b[1]-a[1]), a[2]+t*(b[2]-a[2])];
  }
  // Boulevard centre, width and northern end (the campus and Capitol interrupt the grid).
  const crossings = [[-1188,24,-3600],[-264,23,-2620],[0,29,-1310]];
  const park = (x,z) => (Math.abs(x+266)<165 && z < -2630) || (Math.abs(x)<225 && z < -1290 && z > -1850) ||
    (x < -475 && x > -1690 && z < 340 && z > -120);
  function plan(kit,drive) {
    const origin = kit.fromLatLon(30.26126,-97.74531);
    const capitol = kit.fromLatLon(30.27472,-97.74056);
    const angle = Math.atan2(capitol[0]-origin[0],origin[1]-capitol[1]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const world = (x,z) => [origin[0]+c*x-s*z, origin[1]+s*x+c*z];
    const random = kit.rand(731);
    // The vertical span of the water changes fastest near the bend.
    function waterfront(x,z,w,d,buffer) {
      return [x-w/2,x,x+w/2].some(px=>{
        const [mid,span]=water(px);
        return Math.abs(z-mid)<span+d/2+buffer;
      });
    }
    const blocks = [];
    for (let i=-15;i<15;i++) for (let j=-20;j<11;j++) {
      const x = (i+.5)*block, z = (j+.5)*block, [mid,span] = water(x);
      const core = Math.abs(x)<920 && z < mid && z > -1290;
      if (park(x,z) || Math.abs(z-mid)<span+85 || (!core && random()<.57)) continue;
      const count = core || random()<.24 ? 2 : 1;
      for (let n=0;n<count;n++) {
        const bx = x+(count===1 ? 0 : n*52-26), bz = z+random()*16-8;
        const desired = count===1 ? 51+random()*40 : 32+random()*14, d = 43+random()*43;
        const w = Math.min(desired, ...crossings.map(([a,width])=>2*Math.abs(bx-a)-width-6));
        if (w<20) continue;
        if (landmarks.some(([,lx,lz,lw,ld]) => Math.abs(bx-lx)<(lw+w)/2+8 && Math.abs(bz-lz)<(ld+d)/2+8)) continue;
        const focus = Math.max(0,1-Math.hypot((x+130)/1080,(z+550)/760));
        if (waterfront(bx,bz,w,d,42)) continue;
        const h = core ? 13+random()**2*(32+focus*129) : 6+random()**2*24;
        if(!AUS.campus.contains(bx,bz,w+6,d+6) && (!drive || drive.clear(...world(bx,bz),Math.hypot(w,d)/2+3))) blocks.push([bx,bz,w,d,h]);
      }
    }

    function paint(tile,x0,z0,size) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 2048;
      const g = cv.getContext('2d'), k = cv.width/size, r = kit.rand(872);
      g.scale(k,k); g.translate(origin[0]-x0,origin[1]-z0); g.rotate(angle);
      const rect = (x,z,w,d,col) => { g.fillStyle=col; g.fillRect(x-w/2,z-d/2,w,d); };
      const line = (p,w,col) => {
        g.strokeStyle=col; g.lineWidth=w; g.lineJoin='round'; g.beginPath();
        for (const [x,z] of p) g.lineTo(x,z);
        g.stroke();
      };
      rect(0,-500,6800,7200,'#66754e');
      for (let i=-23;i<23;i++) for (let j=-28;j<20;j++) {
        const x=(i+.5)*block, z=(j+.5)*block;
        if (park(x,z)) continue;
        const core = Math.abs(x)<960 && z<water(x)[0] && z>-1350;
        rect(x,z,132,132,'#646769');
        rect(x,z,118,118,core?'#afa798':'#92937a');
        rect(x,z,108,108,core?'#87837b':'#737e58');
        for (let b=0;b<12;b++) {
          const bx=x+(b%3-1)*32, bz=z+(Math.floor(b/3)-1.5)*24;
          rect(bx,bz,17+r()*12,11+r()*11,['#aaa99d','#988574','#817970','#596a43','#555c45'][Math.floor(r()*5)]);
        }
      }
      for (const [x,w,start] of crossings) {
        rect(x,(start+3000)/2,w+9,3000-start,'#b0ab9a');
        rect(x,(start+3000)/2,w,3000-start,'#555b61');
        rect(x,(start+3000)/2,w>40?6:2,3000-start,'#c7b993');
      }
      // Capitol grounds and the southern lakefront lawns.
      for (const x of [-196,0,196]) for (const z of [-1840,-1310]) line([[0,-1561],[x,z]],10,'#cbb998');
      for (let t=0;t<4800;t++) {
        const x=r()*5300-2650,z=r()*4900-3000;
        if ((Math.abs(x)<990 && z<0 && z>-1270) || crossings.some(([a,w])=>Math.abs(a-x)<w/2+6)) continue;
        g.fillStyle=r()<.5?'#455d38':'#516a42'; g.beginPath(); g.arc(x,z,5+r()*13,0,7); g.fill();
      }
      const bank = (side,extra) => lake.map(([x,z,w])=>[x,z+side*(w+extra)]);
      const fill = (extra,col) => {
        g.fillStyle=col; g.beginPath();
        for (const [x,z] of bank(-1,extra).concat(bank(1,extra).reverse())) g.lineTo(x,z);
        g.fill();
      };
      // Visible street ends meet the park drive along the banks.
      fill(46,'#607b47');
      for (const side of [-1,1]) {
        line(bank(side,42),13,'#aeab92');
        line(bank(side,42),9,'#63676a');
      }
      for (const [x,w] of crossings) {
        const [mid,span]=water(x);
        rect(x,mid,w,span*2+132,'#515760');
      }
      for (const side of [-1,1]) line(bank(side,15),6,'#cabf9a');
      fill(3,'#b19e79'); fill(0,'#497c79'); fill(-14,'#306676'); fill(-40,'#2b5e70');
      for(let t=0;t<2100;t++) {
        const x=r()*4700-2350,[mid,w]=water(x);
        rect(x,mid+(r()-.5)*(w-9)*2,r()*26+4,2,'rgba(184,218,214,.36)');
      }
      for (const [x,z,w,d,h] of [...blocks,...landmarks.map(p=>p.slice(1))]) {
        g.fillStyle='rgba(28,34,49,.33)'; g.beginPath();
        for(const [dx,dz] of [[-w/2,d/2],[w/2,d/2],[w/2+h*.48,d/2-h*.38],[w/2+h*.48,-d/2-h*.38],[-w/2+h*.48,-d/2-h*.38],[-w/2,-d/2]]) g.lineTo(x+dx,z+dz);
        g.fill();
      }
      const fade = g.createRadialGradient(0,-530,1800,0,-530,3000);
      fade.addColorStop(0,'white'); fade.addColorStop(1,'transparent');
      g.globalCompositeOperation='destination-in'; rect(0,-500,7200,7500,fade);
      g.globalCompositeOperation='destination-over'; g.resetTransform(); g.drawImage(tile,0,0,cv.width,cv.height);
      return cv;
    }

    // Append to the two existing skyline batches. No per-building meshes.
    function build({ST,prism,C,beaconPts}) {
      const r = kit.rand(525), trim=C('#e1ddd3'), steel=C('#8e9da7'), dark=C('#41505a'),
        granite=C('#d89777'), stone=C('#e2bb99'), glass=C('#e2f5ff'), blue=C('#a8dbfa'), teal=C('#aad8d5');
      const palette = [glass,blue,teal,C('#f5e4d9'),C('#bec5cf'),C('#ffd2a8')];
      function solid(x,z,w,d,base,h,col,top) {
        const [X,Z]=world(x,z);
        ST.box(X,level+base,Z,w,d,h,angle,col,top);
      }
      function office(x,z,w,d,base,h,tint) {
        const [X,Z]=world(x,z);
        prism(X,Z,w,d,angle,level+base,[h,h,h,h],tint,[r()*50,r()]);
      }
      const point = (x,z,y) => { const [X,Z]=world(x,z); return [X,level+y,Z]; };
      for (const [x,z,w,d,h] of blocks) {
        const col = palette[Math.floor(r()*palette.length)];
        if (h<14) {
          office(x,z,w,d,0,h,col);
          solid(x,z,w+1,d+1,h,.9,steel,C('#b8afa1'));
        }
        else {
          const step=h>45?14:0;
          if (step) office(x,z,w,d,0,step,glass);
          office(x,z,w-step*.54,d-step,step,h-step,col);
          solid(x,z,w-step*.54+1,d-step+1,h,1.1,trim,steel);
          solid(x+w*.11,z,w*(.15+r()*.23),d*(.24+r()*.26),h+1,2+r()*4,dark,steel);
          if (h>70) {
            for (let y=24;y<h-2;y+=10) solid(x,z,w-6,d-12,y,1.1,trim);
            solid(x-w*.23,z,3,d-13,step,h-step,steel);
          }
        }
      }
      for (const [name,x,z,w,d,h] of landmarks) {
        const wall = (a,b,y,t,col,dx=0,dz=0) => office(x+dx,z+dz,a,b,y,t-y,col);
        const box = (a,b,y,t,col,dx=0,dz=0) => solid(x+dx,z+dz,a,b,y,t-y,col);
        if (h>150) beaconPts.push(point(x,z,h+1));
        if (name==='Texas State Capitol') {
          box(166,48,0,23,granite); box(166,48,23,26,stone);
          for (const dx of [-68,0,68]) {
            box(29,66,0,29,granite,dx); box(31,68,29,31,stone,dx);
            for (let k=-10;k<=10;k+=5) box(2,69,4,27,stone,dx+k);
          }
          for(const side of [-1,1]) for(let y=5;y<23;y+=7) {
            for(let dx=20;dx<=51;dx+=6) box(3,49,y,y+4,dark,side*dx);
            for(let dx=-8;dx<=8;dx+=4) box(2,67,y,y+4,dark,side*68+dx);
          }
          box(176,52,0,3,stone); box(26,83,0,4,stone);
          const rings = [[30,21],[35,21],[37,17],[52,17],[54,19],[58,16],[65,14],[72,9],[76,5],[83,4],[88,1],[93,0]];
          const on = ([y,rad],i) => point(x+rad*Math.cos(i*Math.PI/10),z+rad*Math.sin(i*Math.PI/10),y);
          for(let j=1;j<rings.length;j++) for(let i=0;i<20;i++) {
            const a=rings[j-1],b=rings[j], col=j===3&&i%2?dark:j%2?granite:stone;
            ST.quad(on(a,i),on(a,i+1),on(b,i+1),on(b,i),col,col,[Math.cos(i*Math.PI/10),.4,Math.sin(i*Math.PI/10)]);
          }
          continue;
        }
        if (name==='UT Tower') continue; // modeled with its campus
        wall(w,d,0,20,glass); box(w+1,d+1,20,22,trim);
        switch (name) {
          case 'Waterline':
            wall(74,54,22,113,teal); box(71,51,113,120,dark);
            wall(65,46,120,196,glass,4); box(61,43,196,204,dark,4);
            wall(63,43,204,h,blue,4);
            for (const dx of [-22,30]) box(3,45,204,h,trim,dx);
            for (const [y,a,b] of [[112,78,57],[120,70,49],[195,69,49],[204,67,46],[313,65,45]]) box(a,b,y,y+2,stone,3);
            box(10,45,205,313,dark,5);
            break;
          case 'Sixth and Guadalupe':
            wall(78,72,22,96,blue); box(80,74,96,100,trim);
            wall(59,48,100,249,glass,-7); box(61,50,249,252,trim,-7);
            wall(47,42,252,h,teal,-12); box(7,49,100,249,steel,16);
            for(let y=110;y<249;y+=9) box(24,50,y,y+1.2,trim,-24);
            break;
          case 'The Independent':
            for (const [a,b,dx,dz] of [[22,73,-6,1],[73,112,5,6],[112,152,-4,-5],[152,193,6,1]]) {
              wall(46,40,a,b,teal,dx,dz);
              for(let y=a;y<b;y+=4.2) box(49,43,y,y+.85,trim,dx,dz);
            }
            box(35,31,193,h-3,steel,6);
            for(let i=-22;i<=22;i+=4) box(1.3,40,193,h,trim,6+i,1);
            box(48,41,h-1,h,trim,6,1);
            break;
          case 'Frost Bank Tower':
            wall(59,55,22,108,blue); wall(46,46,108,128,glass);
            for (const side of [-1,1]) {
              box(12,57,23,116,steel,side*18); box(57,12,23,116,steel,0,side*18);
            }
            for(let i=0;i<4;i++) {
              const a=i*Math.PI/2, dx=Math.cos(a),dz=Math.sin(a);
              const p=(side,y,rad)=>point(x+rad*dx-side*dz,z+rad*dz+side*dx,y);
              ST.triR(p(-23,128,23),p(23,128,23),p(0,h,18),trim,point(x,z,120));
              ST.triR(p(-15,128,23.5),p(15,128,23.5),p(0,151,19.5),blue,point(x,z,120));
            }
            box(22,22,128,146,steel); break;
          case 'Block 185':
            // Stepped glass sail lifting away from the water.
            for (let i=0;i<20;i++) {
              const inset=51*(1-Math.sqrt(1-(i/20)**2)), y=22+i*7.9;
              wall(87-inset*.63,68-inset,y,y+7.9,teal,-inset*.315,-inset/2);
              box(88-inset*.63,69-inset,y,y+1,trim,-inset*.315,-inset/2);
            }
            break;
          case 'Fairmont':
            wall(90,38,22,137,glass); box(92,40,137,140,trim);
            box(6,40,22,146,trim,32); box(2,2,146,h,steel,32); break;
          case '360 Condominiums':
            wall(46,42,22,146,glass); wall(35,30,146,159,blue);
            box(26,21,159,164,steel); box(2,2,164,h,trim); break;
          case 'The Austonian':
            wall(40,40,22,191,blue); wall(28,36,191,h,glass);
            box(15,43,22,192,steel);
            for(let y=26;y<192;y+=8) box(42,42,y,y+1,trim);
        }
      }

      // Decks, parapets and piers. Taper both ends down to the painted approaches.
      for (const [x,w] of crossings) {
        const [mid,span]=water(x), end=span+24, deck=11;
        solid(x,mid,w,end*2,deck-2,2,steel,dark);
        for(let i=-3;i<=3;i++) solid(x,mid+i*end/4,w-4,5,0,deck-2,stone);
        for (const side of [-1,1]) {
          solid(x+side*(w/2-.6),mid,1.2,end*2,deck,1.2,trim);
          solid(x+side*1.1,mid,.6,end*2,deck+.05,.1,stone);
          const at=(dx,dz,y)=>point(x+dx,mid+side*(end+dz),y);
          const m=w/2;
          ST.quad(at(-m,0,deck),at(m,0,deck),at(m,82,0),at(-m,82,0),dark,dark,[0,1,0]);
          for(const dx of [-m,m]) ST.triR(at(dx,0,deck),at(dx,0,0),at(dx,82,0),steel,at(0,0,0));
        }
      }
      const leaves=['#3d653b','#537841','#748649','#365e49'].map(C);
      function tree(x,z) {
        if (drive && !drive.clear(...world(x,z),10)) return;
        const radius=4+r()*5, top=point(x,z,radius*1.6), col=leaves[Math.floor(r()*leaves.length)];
        const a=r()*Math.PI, bottom=point(x,z,0);
        const rim=i=>point(x+radius*Math.cos(i*Math.PI*.5+a),z+radius*Math.sin(i*Math.PI*.5+a),radius*.86);
        const ref=point(x,z,radius*.8);
        for(let i=0;i<4;i++) {
          ST.triR(rim(i),rim(i+1),top,col,ref);
          ST.triR(rim(i),rim(i+1),bottom,leaves[3],ref);
        }

      }
      for(let i=0;i<970;i++) {
        const x=r()*3960-1980, [mid,span]=water(x), side=i%2?1:-1;
        const z=mid+side*(span+(r()<.34?6:24+r()*8));
        if (!crossings.some(([a,w])=>Math.abs(x-a)<w/2+10)) tree(x,z);
      }
      // Street trees along the outside of the lots. Keep the bridge approaches open.
      const green = kit.rand(231);
      for(let i=0;i<2180;i++) {
        const x=(Math.floor(green()*28)-14)*block+(i%2?1:-1)*12, z=green()*3680-2450;
        if (crossings.some(([a,w])=>Math.abs(x-a)<w/2+8) || Math.abs(z-Math.round(z/block)*block)<15 ||
            AUS.campus.contains(x,z,14,14) || waterfront(x,z,0,0,53) || park(x,z) || landmarks.some(([,lx,lz,w,d])=>Math.abs(x-lx)<w/2+9 && Math.abs(z-lz)<d/2+9)) continue;
        tree(x,z);
      }
      for(let i=0;i<290;i++) {
        const x=r()*410-205, z=r()*510-1820;
        if(Math.abs(x)>22 && (Math.abs(x)>100||Math.abs(z+1561)>63)) tree(x,z);
      }
    }
    return {paint,build,world,angle,blocks,landmarks,crossings,water};
  }
  window.AUS.downtown = {plan,level,view:{pos:[-7760,212,-5380],at:[-7800,106,-7240],fov:32}};
})();
