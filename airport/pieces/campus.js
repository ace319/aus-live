// UT Austin in the same rotated metre grid as downtown. One static mesh
// and one procedural atlas serve the entire campus, including the venues.
(() => {
  'use strict';
  const AUS=window.AUS;
  const bounds=[-528,-3296,872,-2296];
  const sites=[
    ['DKR',445,-2735,218,266],
    ['Main Building',-266,-2810,108,78],
    ['Myers Stadium',750,-2699,169,209],
    ['Moody Center',725,-2508,169,141]
  ];
  const contains=(x,z,w=0,d=0)=>x+w/2>bounds[0] && x-w/2<bounds[2] &&
    z+d/2>bounds[1] && z-d/2<bounds[3];

  // Leave a clear axis down the South Mall and between the Tower and
  // stadium. The surrounding academic buildings are representative.
  const halls=[];
  for(const x of [-465,-363,-165,-54,65,165,321,436,545,690,805]){
    for(const z of [-3238,-3137,-3032,-2928,-2815,-2690,-2570,-2457,-2356]){
      if((x>260 && z>-2900) || (x===321 && z===-2928) || (x>-260 && z===-2815)) continue;
      if((x===-165 && z===-2690) || (x===165 && z===-2570) || (x===436 && z===-3137))continue;
      const r=AUS.util.rand((x+560)*719-z);
      const w=45+r()*26,d=35+r()*24;
      halls.push([x+Math.round(r()*9-4),z+Math.round(r()*14-7),w,d,11+r()*17]);
    }
  }
  halls.push([-266,-3135,81,56,21],[-266,-3040,63,53,18],[-266,-2930,59,42,17],
    [415,-2520,132,63,22],[515,-2415,86,108,19],[345,-2393,87,71,21],
    [711,-2354,136,49,18]);
  // Keep the canopy out of the streets and courtyards. The crowns and
  // their baked shadows are sampled together, independent of rendering order.
  const groves=[];
  const scatter=AUS.util.rand(5251);
  for(let i=0;i<3600;i++){
    const x=scatter()*1350-503,z=scatter()*960-3275;
    if([0,-518,-410,-104,601,859].some(a=>Math.abs(x-a)<18) ||
      [-3186,-3085,-2982,-2893,-2622,-2510,-2400,-2306].some(a=>Math.abs(z-a)<12))continue;
    if((x>192 && z>-2880 && x<319) || (x>227 && x<323 && z<=-2880) ||
        (x>-353 && x<-184 && z>-2890) || (x>-205 && z>-2854 && z<-2772) ||
        (x>305 && z>-2908 && z<-2552) || (x>584 && z>-2890))continue;
    if(halls.some(([a,b,w,d])=>Math.abs(x-a)<w/2+7 && Math.abs(z-b)<d/2+7)) continue;
    if(groves.some(([a,b])=>Math.hypot(x-a,z-b)<10))continue;
    groves.push([x,z]);
  }
  const atlas={
    ground:[0,0,1400,1000],field:[1410,6,320,620],track:[1740,6,300,570],
    seats:[1410,636,624,150],board:[1410,796,315,120],clock:[1934,798,98,98],
    facade:[1736,799,184,196],banner:[1410,928,315,66]
  };
  function paint(g){
    const rng=AUS.util.rand(422), white='#f9f5e9', orange='#bf500c';
    g.fillStyle='#fff';g.fillRect(0,0,2048,1024);
    const panel=(key,draw)=>{
      const [x,y,w,h]=atlas[key];
      g.save(); g.translate(x,y); g.beginPath(); g.rect(0,0,w,h); g.clip(); draw(w,h); g.restore();
    };
    const rect=(x,y,w,h,col)=>{g.fillStyle=col; g.fillRect(x,y,w,h);};
    const line=(pts,col,w)=>{
      g.strokeStyle=col;g.lineWidth=w;g.beginPath();
      for(const p of pts)g.lineTo(...p);
      g.stroke();
    };
    const disc=(x,z,r,color)=>{
      g.fillStyle=color;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill();
    };
    const label=(txt,x,y,size,col,max,outline=0)=>{
      g.font='900 '+size+'px Arial'; g.textAlign='center';g.textBaseline='middle';
      if(outline){g.strokeStyle=white;g.lineWidth=outline;g.strokeText(txt,x,y,max);}
      g.fillStyle=col;g.fillText(txt,x,y,max);
    };
    panel('ground',(w,h)=>{
      rect(0,0,w,h,'#778a53');
      g.translate(-bounds[0],-bounds[1]); g.lineJoin='round';
      for(let i=0;i<5500;i++)disc(rng()*1400-528,rng()*1000-3296,rng()*13+2,'rgba(30,75,28,.09)');
      const road=(path,width=13)=>{
        line(path,'#c7bfa8',width+7);line(path,'#66676a',width);
        line(path,'#d5b56d',1);
      };
      for(const x of [-518,-410,-104,601,859])road([[x,-3296],[x,-2296]]);
      for(const z of [-3186,-3085,-2982,-2878,-2630,-2510,-2400]) {
        if(z===-2878 || z===-2630) continue;
        line([[-510,z],[z<-2900?855:202,z]],'#cdbd9d',7);
      }
      road([[-514,-2870],[-202,-2870],[-191,-2858],[-191,-2760],[-207,-2742],[-338,-2742],[-341,-2761],[-341,-2870]]);
      road([[-519,-2622],[207,-2622],[248,-2645]]);
      road([[-264,-2296],[-264,-2622]],23);
      road([[-517,-2306],[860,-2306]]);
      road([[257,-3296],[252,-3048],[223,-2923],[253,-2719],[250,-2560],[273,-2440],[265,-2296]]);
      road([[228,-2893],[602,-2893],[865,-2893]]);
      road([[254,-2569],[598,-2569],[628,-2584],[861,-2584]]);
      road([[605,-2411],[860,-2411]]);
      // Waller Creek, Speedway, the East Mall and the limestone plazas.
      const creek=[[300,-3296],[299,-3114],[271,-3034],[286,-2943],[261,-2865],[291,-2758],[285,-2590],[325,-2513],[304,-2432],[296,-2296]];
      line(creek,'#4d743f',32);line(creek,'#477c87',10);
      for(const z of [-2893,-2569])line([[248,z],[332,z]],'#67696d',14);
      line([[0,-3296],[0,-2296]],'#c8aa8a',19);
      for(const x of [-315,-215])line([[x,-2740],[x,-2626]],'#d9c9ac',7);
      rect(-310,-2777,88,43,'#cdbda2');
      for(const x of [-282,-250])line([[x,-2751],[x,-2626]],'#e1cfad',8);
      disc(-266,-2650,19,'#d2c2a1');disc(-266,-2650,13,'#4d92a0');
      for(const x of [-195,95,244])line([[x,-2865],[x,-2633]],'#dbc9ac',5);
      for(const z of [-2828,-2798])line([[-210,z],[334,z]],'#d8c3a1',9);
      disc(13,-2813,29,'#c5b799');disc(13,-2813,14,'#558995');
      rect(320,-2880,254,295,'#baae98');
      rect(624,-2859,217,252,'#b4ad99');
      rect(624,-2579,217,151,'#bba88a');
      for(const z of [-2855,-2735,-2615]){
        line([[318,z],[574,z]],'#d7c8a9',10);
        line([[574,z],[601,z]],'#ad9a7b',6);
      }
      for(const [x,z,w,d,h] of halls){
        rect(x-w/2-6,z-d/2-6,w+12,d+12,'#b9ae94');
        rect(x-w/2+8,z-d/2-9,w+h*.38,d+6,'#575b43');
      }
      for(const [x,z] of groves)disc(x+3,z-3,6,'#4b643a');
      for(const [,x,z,w,d] of sites){
        rect(x-w/2+9,z-d/2-8,w+5,d+3,'#857f6e');
      }
    });

    panel('field',(w,h)=>{
      rect(0,0,w,h,'#46774b');
      // 120 by 53 1/3 yards, including two ten-yard end zones.
      g.translate(160,310);g.scale(4.8,4.8);
      const side=80/3;
      for(let y=-60;y<60;y+=5)rect(-side,y,side*2,5,y%10?'#3c824b':'#448e50');
      g.lineWidth=.72;g.strokeStyle=white;g.strokeRect(-side,-60,2*side,120);
      for(let y=-50;y<=50;y++){
        if(y%5===0)rect(-side,y-.11,2*side,.22,white);
        else for(const x of [-25.4,-6.67,6.67,25.4])rect(x-.42,y-.105,.84,.21,white);
      }
      for(const sign of [-1,1]){
        g.save();if(sign>0)g.rotate(Math.PI);
        rect(-side+.28,-59.7,side*2-.56,9.48,orange);
        label(sign<0?'T E X A S':'LONGHORNS',0,-54.7,8.8,white,47);
        g.rotate(Math.PI/2);
        for(let y=-40;y<=40;y+=10)label(String(50-Math.abs(y)),y,-17.2,2.65,white,4.6);
        g.restore();
      }
      // A hand-drawn steer silhouette at midfield.
      g.beginPath();
      const horn=[[0,4.9],[1.6,4.3],[2.1,.7],[3.7,-.7],[2.8,-1.2],[7.3,-1.9],[10,-4.2],[6,-3.1],[2.7,-3.2],[0,-3.6]];
      for(const p of horn)g.lineTo(...p);
      for(const [x,y] of horn.slice().reverse())g.lineTo(-x,y);
      g.closePath();g.strokeStyle=white;g.lineWidth=.55;g.stroke();g.fillStyle=orange;g.fill();
    });
    panel('track',(w,h)=>{
      rect(0,0,w,h,'#548346');
      for(let i=0;i<=8;i++){
        g.beginPath();g.roundRect(7+4*i,9+4*i,w-14-8*i,h-18-8*i,143-4*i);
        g.fillStyle=i===8?'#468244':'#ba5b3e';g.fill();g.strokeStyle=white;g.lineWidth=1.2;g.stroke();
      }
      g.strokeRect(54,126,192,318);line([[54,285],[246,285]],white,1.5);
      g.beginPath();g.arc(150,285,23,0,Math.PI*2);g.stroke();
      for(const y of [126,400])g.strokeRect(98,y,104,44);
    });
    panel('seats',(w,h)=>{
      rect(0,0,w,h,'#b4582c');
      for(let j=0;j<h;j+=5){
        rect(0,j,w,1,'#703c28');
        for(let i=0;i<w;i+=4)rect(i,j+1,3.6,2.9,['#d57335','#efb080','#da7846','#bd5a20','#c2a08c','#dc7a3a'][Math.floor(rng()*6)]);
      }
      for(let x=0;x<w;x+=104){
        rect(x,0,7,h,'#d5c9b6');
        rect(x+7,42,17,17,'#482f28');rect(x+7,42,17,3,'#eee0ca');
      }
    });
    panel('board',(w,h)=>{
      rect(0,0,w,h,'#191f22');rect(4,5,w-8,h-10,'#ab410a');
      for(let i=0;i<13;i++)rect(i*25,5,12,h-10,'#bb4e0d');
      label('TEXAS',w/2,h*.43,72,white,270);label('A U S T I N',w/2,h*.81,17,white,247);
    });
    panel('banner',(w,h)=>{rect(0,0,w,h,'#b64d13');label('TEXAS LONGHORNS',w/2,h*.53,32,white,w-14);});
    panel('facade',(w,h)=>{
      rect(0,0,w,h,'#e1c9a6');
      for(let z=7;z<h-10;z+=31) for(let x=7;x<w-9;x+=19){
        rect(x,z,10,19,'#46515a');rect(x,z+6,10,1,'#aba392');rect(x-1,z+19,12,2,'#f8e7d4');
      }
    });
    panel('clock',()=>{
      rect(0,0,98,98,'#ead5a6');disc(49,49,46,'#453c32');disc(49,49,41,'#fff4cd');
      g.translate(49,49);for(let k=0;k<12;k++){rect(-1.6,-40,3.2,7,'#302621');g.rotate(Math.PI/6);}
      line([[-14,-11],[0,0],[20,-16]],'#342a21',4);
    });
  }

  function build({mesh,city,C}) {
    const angle=city.angle, c=Math.cos(angle), s=Math.sin(angle), base=AUS.downtown.level;
    const white=C('#ffffff'), cream=C('#eee1c8'), stone=C('#c6af93'), ochre=C('#c45b26'),
      dark=C('#363842'), glass=C('#496271'), grey=C('#858889'), roof=C('#ae5236'), gold=C('#ffe453');
    const up=[0,1,0];
    const p=(x,z,h)=>{
      const [X,Z]=city.world(x,z);
      return [X,base+h,Z];
    };
    const normal=(x,z,y=0)=>[x*c-z*s,y,x*s+z*c];
    function box(x,z,w,d,y,h,col,top=col){
      const [X,Z]=city.world(x,z);
      mesh.box(X,base+y,Z,w,d,h,angle,col,top);
    }
    // Clockwise, from the upper left of the texture. Normals are in world coordinates.
    function face(a,b,d,e,n,mat=white,key=null,u=1,v=1){
      if(!key){mesh.quad(a,b,d,e,mat,mat,n);return;}
      const [x,y,w,h]=atlas[key];
      const uv=(i,j)=>[(x+1+i*(w-2))/2048,1-(y+1+j*(h-2))/1024];
      mesh.quad(a,b,d,e,mat,mat,n,uv(0,0),uv(u,0),uv(u,v),uv(0,v));
    }
    function lawn(x,z,w,d,h,key){
      face(p(x-w/2,z-d/2,h),p(x+w/2,z-d/2,h),p(x+w/2,z+d/2,h),p(x-w/2,z+d/2,h),up,white,key);
    }
    lawn(172,-2796,1400,1000,.08,'ground');

    function hall(x,z,w,d,h,style=0){
      const color=style===2?C('#e1e6ed'):style===3?C('#d5bbae'):white;
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      for(let i=0;i<4;i++){
        const [a,b]=corners[i], [f,g]=corners[(i+1)%4], n=normal(a+f,b+g);
        const at=(t,H)=>p(x+(a+(f-a)*t)*w/2,z+(b+(g-b)*t)*d/2,H);
        const length=i%2?d:w,count=Math.ceil(length/42);
        for(let j=0;j<count;j++)face(at((j+1)/count,h),at(j/count,h),at(j/count,0),at((j+1)/count,0),
          n,color,'facade',Math.min(1,length/(count*36)),Math.min(1,h/24));
      }
      box(x,z,w+1.5,d+1.5,h,.9,cream);
      if(style===2){
        box(x,z,w-2,d-2,h+.91,.6,grey);
        box(x-5,z,w*.38,d*.32,h+1.5,2.7,stone,cream);
        box(x+w*.26,z-d*.2,8,6,h+1.5,2,glass);
        return;
      }
      const l=x-w/2-1,r=x+w/2+1,t=z-d/2-1,b=z+d/2+1, y=h+1;
      const ridge=Math.max(1,w/2-d*.36);
      for(const side of [-1,1]){
        const edge=side<0?t:b;
        face(p(l,edge,y),p(r,edge,y),p(x+ridge,z,y+6),p(x-ridge,z,y+6),up,roof);
        const X=side<0?l:r;
        mesh.triR(p(X,t,y),p(X,b,y),p(x+side*ridge,z,y+6),ochre,p(x,z,h-3));
      }
    }
    const shapes=AUS.util.rand(287);
    for(const [x,z,w,d,h] of halls){
      const style=Math.floor(shapes()*5);
      if(style===1 || style===3){
        // Three narrow wings around a south-facing courtyard.
        hall(x,z-d/2+9,w,18,h,style);
        for(const side of [-1,1])hall(x+side*(w/2-9),z+9,18,d-18,h-2,style);
      } else {
        hall(x,z,w,d,h,style);
        if(style===4) {
          box(x,z+d/2,20,7,0,2,cream);
          for(let k=-8;k<=8;k+=4)box(x+k,z+d/2+2,1.4,1.4,2,h-3,cream);
          box(x,z+d/2,22,8,h-1,2,stone);
        }
      }
    }
    // Main Building, colonnaded entrance, clock faces and observation deck.
    const tx=-266,tz=-2810;
    hall(tx,tz,98,63,20);
    for(const side of [-1,1]) hall(tx+side*42,tz,19,77,21);
    box(tx,tz+36,48,14,0,3,cream);
    for(let x=-20;x<=20;x+=5)box(tx+x,tz+37,2.1,2.1,3,15,cream);
    box(tx,tz+35,48,12,18,2.7,cream);
    box(tx,tz,26,26,20,54,stone);
    for(let i=0;i<4;i++) {
      const dx=Math.round(Math.cos(i*Math.PI/2)),dz=Math.round(Math.sin(i*Math.PI/2));
      const at=(l,y)=>p(tx+13.08*dx+dz*l,tz+13.08*dz-dx*l,y);
      face(at(-5.5,73),at(5.5,73),at(5.5,62),at(-5.5,62),normal(dx,dz),white,'clock');
      for(let j=-10;j<=10;j+=4){
        box(tx+dx*13+dz*j,tz+dz*13-dx*j,1.1,1.1,26,34,glass);
        box(tx+dx*11+dz*j,tz+dz*11-dx*j,1.4,1.4,76,11,cream);
      }
    }
    box(tx,tz,30,30,74,2,cream);box(tx,tz,21,21,76,11,dark);
    box(tx,tz,27,27,87,2,cream);box(tx,tz,20,20,89,5,ochre);
    for(let i=0;i<5;i++)box(tx,tz+47+i*2,45,2,0,2.5-i*.43,cream);

    // Rounded rectangle with long sidelines. Each profile is a real
    // cross section, from the front row through the concourse to the rim.
    const sx=445,sz=-2735;
    const fp=(x,z,y)=>p(sx+x,sz+z,y);
    lawn(sx,sz,60.96,118.11,.31,'field');
    const outline=[];
    for(let k=0;k<4;k++){
      const dx=k===0||k===3?1:-1, dz=k<2?1:-1;
      for(let i=0;i<=5;i++){
        const t=(k+i/5)*Math.PI/2;
        outline.push({x:23*dx,z:51*dz,a:Math.cos(t),b:Math.sin(t)});
      }
    }
    const ring=(r,h)=>outline.map(({x,z,a,b})=>fp(x+r*a,z+r*b,h));
    function band(r,y,R,Y,col,key=null,inward=true,upper=false){
      const a=ring(r,y), b=ring(R,Y);
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        const south=i>=3 && i<=7;
        if(upper && south)continue;
        const len=Math.hypot(a[i][0]-a[j][0],a[i][2]-a[j][2]);
        const sign=inward?1:-1;
        const n=[sign*(a[i][2]-a[j][2]),Math.abs(R-r)*len/(Math.abs(Y-y)||1),sign*(a[j][0]-a[i][0])];
        const tex=key==='seats' && south && y>=21 ? null : key;
        face(b[i],b[j],a[j],a[i],n,col,tex,Math.min(1,len/78));
      }
    }
    // Lower bowl, club level, cantilevered upper deck and exterior facade.
    band(11,0,11,2,ochre);
    band(11,2,46,20,white,'seats');
    band(46,20,50,20,cream);
    band(50,20,50,25,glass);
    band(50,25,56,25,cream);
    band(56,25,56,29,glass);
    band(56,29,60,29,cream);
    band(60,0,60,29,white,'facade',false);
    band(52,28,52,30,ochre,null,true,true);
    band(52,30,79,48,white,'seats',true,true);
    band(79,48,82,48,cream,null,true,true);
    band(82,22,82,48,white,'facade',false,true);
    band(60,21,82,22,stone,null,false,true);
    band(82.14,38,82.14,40,ochre,null,false,true);
    for(const i of [3,8]){
      const ends=[[52,28],[79,48],[82,48],[82,22],[52,22]];
      const points=ends.map(([r,h])=>ring(r,h)[i]);
      for(let j=1;j<4;j++)mesh.triR(points[0],points[j],points[j+1],stone,fp(0,0,30));
    }
    // Pillars, suite windows and light gantries across the two sidelines.
    for(const side of [-1,1]){
      for(let z=-49;z<=49;z+=9.8){
        box(sx+side*100,sz+z,7,3,0,22,stone);
        box(sx+side*105,sz+z,1.6,2.5,22,26,cream);
      }
      const X=sx+side*100, height=side<0?11:5;
      box(X,sz,12,101,48,height,cream);
      box(X-side*6,sz,1,99,49,height-2,glass);
      box(X,sz,16,105,48+height,1.25,cream);
      for(const z of [-37,0,37]){
        for(const dz of [-5,5])box(X,sz+z+dz,.6,.6,49+height,6,grey);
        box(X,sz+z,1,16,55+height,2.8,dark);
        box(X-side*.55,sz+z,.22,15.5,55.3+height,2.1,white);
      }
      // Goalposts at the end lines, with the stem behind the field.
      const Z=sz+side*54.86;
      box(sx,Z+side*1.6,.25,.25,.31,3.12,gold);
      box(sx,Z+side*.8,.2,1.8,3.31,.18,gold);
      box(sx,Z,5.76,.18,3.32,.17,gold);
      for(const dx of [-2.82,2.82])box(sx+dx,Z,.16,.16,3.35,9.2,gold);
    }
    // South end-zone building with a large inward-facing video board.
    box(sx,sz+106,107,22,0,30,stone);
    box(sx,sz+96,101,3,21,8,glass);
    box(sx,sz+106,109,23,30,1,cream);
    for(const y of [5,15,23])box(sx,sz+117.3,104,.8,y,5,glass);
    for(let k=-50;k<=50;k+=5)box(sx+k,sz+118,1.3,2,0,30,cream);
    box(sx,sz+120,108,8,10,1,cream);
    for(let k=-48;k<=48;k+=12)box(sx+k,sz+123,1.2,1.2,0,10,stone);
    for(const side of [-1,1]){
      for(let k=0;k<9;k++)box(sx+side*102,sz-46+k*11.5,5,1.3,0,19,stone);
      box(sx+side*102,sz,8,105,12,.7,cream);
    }
    box(sx,sz+104,54,3,31,22,dark);
    face(fp(26,102.42,52),fp(-26,102.42,52),fp(-26,102.42,32),fp(26,102.42,32),normal(0,-1),white,'board');
    face(fp(-25,105.58,47),fp(25,105.58,47),fp(25,105.58,36),fp(-25,105.58,36),normal(0,1),white,'banner');
    box(sx,sz-131,56,5,45,11,stone);
    face(fp(-26,-128.4,55.5),fp(26,-128.4,55.5),fp(26,-128.4,45),fp(-26,-128.4,45),normal(0,1),white,'banner');

    // Myers track and grandstand. Moody Center's oval facade steps out
    // above a recessed glazed entrance and a band of vertical fins.
    lawn(750,-2699,110,198,.28,'track');
    for(let j=0;j<7;j++)box(692-3*j,-2699,3,106,0,3+1.7*j,cream,ochre);
    box(674,-2699,9,64,14,4,glass,cream);
    function oval(rx,rz,y){
      return Array.from({length:48},(_,i)=>{
        const t=i*Math.PI/24;
        return p(725+rx*Math.cos(t),-2508+rz*Math.sin(t),y);
      });
    }
    const levels=[[71,57,0],[71,57,10],[79,65,12],[79,65,28],[82,68,30],[71,57,33]];
    const rings=levels.map(v=>oval(...v));
    for(let i=0;i<48;i++){
      const j=(i+1)%48,t=(i+.5)*Math.PI/24;
      for(let k=1;k<rings.length;k++){
        const a=rings[k-1], b=rings[k];
        face(a[i],a[j],b[j],b[i],normal(Math.cos(t),Math.sin(t),k===5?4:0),
          [null,glass,cream,i%2?stone:ochre,cream,grey][k]);
      }
      const rim=rings.at(-1);
      mesh.triR(rim[i],rim[j],p(725,-2508,36),cream,p(725,-2508,20));
      box(725+79*Math.cos(t),-2508+65*Math.sin(t),1.3,1.3,11,18,cream);
    }
    for(let j=0;j<4;j++){
      const t=Math.PI*(j+.5)/2;
      for(let k=-2;k<3;k++){
        const a=t+k*.055;
        box(725+78*Math.cos(a),-2508+64*Math.sin(a),3,3,0,11,stone);
      }
    }
    // Tree rows along Speedway, the two malls and the creek. The trees
    // share geometry buffers with the stadium, with no update loop.
    const rand=AUS.util.rand(517), greens=['#436c42','#5b783e','#355c3b','#648349'].map(C);
    function tree(x,z){
      const r=3.3+rand()*3.8, top=p(x,z,2*r), center=p(x,z,r),col=greens[Math.floor(rand()*4)];
      const pt=i=>p(x+r*Math.cos(i*Math.PI/2),z+r*Math.sin(i*Math.PI/2),.98*r);
      for(let i=0;i<4;i++){
        mesh.triR(pt(i),pt(i+1),top,col,center);
        mesh.triR(pt(i),pt(i+1),p(x,z,.35),greens[2],center);
      }
    }
    for(const [x,z] of groves)tree(x,z);
    for(const side of [-1,1]){
      for(let x=-181;x<221;x+=14)if(Math.abs(x)>25)tree(x,-2813+side*26);
      for(let z=-2724;z<-2640;z+=12)tree(-266+side*34,z);
      for(let z=-3275;z<-2310;z+=15)if(Math.abs(z+2813)>54 && Math.abs(z+2622)>15)tree(16*side,z);
      for(let z=-2866;z<-2594;z+=13)tree(sx+side*122,z);
      for(let x=340;x<=568;x+=13)tree(x,sz+side*145);
    }
  }
  AUS.campus={contains,sites,halls,groves,paint,build,
    view:{pos:[-6515.45,236,-9141.19],at:[-6740.75,29,-9054.36],fov:43},
    athletics:{pos:[-6238.02,415,-8612.78],at:[-6657.41,15,-8971.31],fov:51},
    tower:{pos:[-7339.55,152,-9028.58],at:[-7398.62,60,-9334.28],fov:40}};
})();
