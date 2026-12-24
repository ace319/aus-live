// Passenger airlines at AUS. Passenger totals are Jan–Oct 2026, both directions,
// from the City of Austin's October Passenger Detail Report, p. 14.
// https://austin.widen.net/view/pdf/y8hoqnhepd
(() => {
  const fleet = window.FLEET;
  const airlines = window.AUS_PASSENGER_AIRLINES = {};
  for (const [id, name, iata, icao, passengers, color] of [
    ['southwest','Southwest Airlines','WN','SWA',7802308,'#304cb2'],
    ['delta','Delta Air Lines','DL','DAL',3565697,'#c8102e'],
    ['american','American Airlines','AA','AAL',2605292,'#0f6cbd'],
    ['united','United Airlines','UA','UAL',2440231,'#0047ba'],
    ['alaska','Alaska Airlines','AS','ASA',551541,'#064263'],
    ['frontier','Frontier Airlines','F9','FFT',442879,'#008958'],
    ['ba','British Airways','BA','BAW',234956,'#1d4f91'],
    ['jetblue','JetBlue Airways','B6','JBU',230608,'#003876'],
    ['allegiant','Allegiant Air','G4','AAY',152847,'#ff7b00'],
    ['aircanada','Air Canada','AC','ACA',112294,'#d50724'],
    ['aeromexico','Aeroméxico','AM','AMX',84050,'#132748'],
    ['lufthansa','Lufthansa','LH','DLH',78129,'#05164d'],
    ['klm','KLM Royal Dutch Airlines','KL','KLM',66514,'#00a1de'],
    ['copa','Copa Airlines','CM','CMP',57688,'#093985'],
    ['viva','Viva Aerobus','VB','VIV',42952,'#58a513'],
    ['porter','Porter Airlines','PD','POE',20395,'#143961'],
    ['suncountry','Sun Country Airlines','SY','SCX',9499,'#ec641c'],
    ['westjet','WestJet','WS','WJA',9140,'#007d85'],
    ['cayman','Cayman Airways','KX','CAY',3041,'#ac2133']
  ]) airlines[id] = { name, iata, icao, passengers, color, also: iata + ' ' + icao + ' ' + id };

  // Approximate Porter's E195-E2 from the E-Jet fuselage, with a longer cabin,
  // larger geared turbofans and a 35.1 m swept wing without the E175 winglets.
  // https://www.flyporter.com/en-us/about-porter/our-fleet/embraer-e195-e2
  const stretch = window.Aircraft.stretch;
  const e2 = stretch(stretch(fleet.e175, 10, 4.92), 25, 4.9);
  Object.assign(e2, {
    name: 'Embraer E195-E2', registration: '', ground: -3.4,
    windows: [{from:6.45, to:32.3, pitch:0.79, y0:0.46, y1:0.76, w:0.27}],
    exits: [18.1, 19.1], wingPaint: { wingletFrom: 1 },
    engines: [{s:16.55, y:-1.79, z:5.05, d:2.24, len:3.5}],
    lights: [[0x7dffb0,25.3,0.95,17.5],[0xff5a4d,25.3,0.95,-17.5],[0xff3b30,17,1.7,0],[0xff3b30,22,-1.9,0]],
    liveries: {}, extras: null
  });
  e2.wing.stations = [
    {z:0,s:16.1,c:6.25,t:0.14,y:-1}, {z:1.5,s:16.8,c:5.55,t:0.14,y:-0.88},
    {z:5.4,s:18.4,c:3.6,t:0.12,y:-0.68}, {z:14.7,s:23.2,c:1.6,t:0.1,y:0.42},
    {z:17.55,s:25.2,c:0.65,t:0.09,y:0.96}
  ];
  fleet.e295 = e2;

  // Use the existing shared paint templates on compatible variants when
  // matching a recorded arrival. Do not create a livery for an unknown operator.
  for (const t of ['b738','b739','b38m','a319']) fleet[t].liveries.united = fleet.a320.liveries.united;
  for (const t of ['b738','b38m']) fleet[t].liveries.american = fleet.a320.liveries.american;

  // The neo uses the A321 fuselage with larger, higher-mounted nacelles
  // and the overwing exits of the cabin-flex layout.
  const neo=window.Aircraft.clone(fleet.a321);
  neo.name='Airbus A321neo';
  neo.registration='';
  neo.engines=neo.engines.map(e=>({...e,s:e.s-0.48,y:e.y+0.16,d:2.57,len:3.84}));
  neo.doors.splice(1,1);
  neo.exits=fleet.a320.exits.map(exit=>({...exit,s:exit.s+4.27}));
  neo.liveries.united=fleet.a320.liveries.united;
  fleet.a21n=neo;

  const white = '#fbfcfd', navy = '#08254a', teal = '#00a2a1', red = '#e41935';
  // Draw on the swept fin in side elevation so circular emblems remain round.
  const ref = [{s:0, y:0, c:0.82}, {s:0.8, y:1, c:0.25}];
  function art(p) {
    const poly = (color, pts) => p.poly(color, pts, ref);
    const oval = (color, x, y, rx, ry = rx) => poly(color, Array.from({length:24}, (_,i) => {
      const a = i * Math.PI / 12;
      return [x + rx*Math.cos(a), y + ry*Math.sin(a)];
    }));
    const rays = (color,x,y,n,inner,outer,angle=0) => {
      for (let i=0; i<n; i++) {
        const a = angle + 2*Math.PI*i/n;
        poly(color, [[a-1.8/n,inner],[a,outer],[a+1.8/n,inner]].map(([b,r])=>[x+r*Math.cos(b),y+r*Math.sin(b)]));
      }
    };
    const maple = (color,x,y,r) => {
      const half = [[0,1],[0.18,0.62],[0.37,0.72],[0.29,0.18],[0.56,0.46],[0.59,0.29],[0.91,0.34],[0.8,0.04],[0.96,-0.03],[0.46,-0.44],[0.53,-0.6],[0.05,-0.54],[0.07,-0.92]];
      poly(color, half.concat(half.slice(1).reverse().map(([a,b])=>[-a,b])).map(([a,b])=>[x+a*r,y+b*r]));
    };
    return { poly, oval, rays, maple, stripe:p.polyN };
  }
  function paint(id, types, cfg) {
    const { color, name } = airlines[id] || cfg;
    const livery = {
      label:name, base:cfg.base || white, dorsal:cfg.tail || color,
      cowl:cfg.engines || color, winglet:cfg.tip || cfg.tail || color, belly:cfg.belly || '#c9cdd2',
      body(p) {
        for (const side of [-1,1]) {
          if (cfg.belly) p.below(side,s=>p.marks.bellyY + Math.pow(s/p.L,6)*1.8,0,p.L,cfg.belly);
          if (cfg.sash) {
            const L = p.L;
            cfg.sash.forEach((c,i) => {
              const x = L - 12 + i*1.35;
              p.region(side,[[x,2.3],[x+1.45,2.3],[x+6.4,-1.3],[x+5,-1.3]],c);
            });
          }
          // Paint before the cabin windows and exits so they stay visible.
          const [word,cap,wide,center,base] = cfg.title;
          p.text(side,center,base,word,cap,cfg.ink || color,{wide,weight:cfg.weight || 700,italic:cfg.italic,font:cfg.font});
          if (cfg.extra) cfg.extra(p,side);
        }
      },
      fin(p) {
        p.fill(cfg.tail || color);
        cfg.draw(art(p));
        p.leadingEdge('#c6cdd1');
      }
    };
    for (const type of types) fleet[type].liveries[id] = livery;
  }

  // Show the operating airline when no reliable partner code is available.
  paint('skywest',['e175','crj7','crj9'],{
    name:'SkyWest Airlines',color:'#173867',title:['SKYWEST',0.63,1.28,8.7,0.83],
    tail:'#173867',engines:'#fafbfc',belly:'#bcc9d7',
    draw({poly}) {
      poly('#e8f1ff',[[0.22,0.2],[0.91,0.93],[0.76,0.42],[0.47,0.23]]);
      poly('#61a4cd',[[0.36,0.11],[0.76,0.34],[0.66,0.13]]);
    }
  });
  const e170=stretch(stretch(fleet.e175,10,-0.9),21,-0.88);
  e170.name='Embraer E170';
  e170.registration='';
  e170.liveries={american:fleet.crj9.liveries.american,house:fleet.e175.liveries.house};
  fleet.e170=e170;

  paint('alaska',['b738','b739','b39m'],{
    title:['Alaska',1.52,1.9,10.8,0], font:'Georgia, serif', italic:true, tail:'#003658', engines:'#f5f9fc',
    sash:['#8fc53a','#14abd1','#006799','#003658'],
    draw({poly,oval}) {
      // Hood, hairline, eyes and smile.
      oval('#00b6d7',0.67,0.48,0.268,0.418);
      oval(white,0.69,0.52,0.236,0.385);
      oval('#073b5c',0.68,0.49,0.197,0.308);
      poly(white,[[0.5,0.54],[0.53,0.64],[0.65,0.68],[0.81,0.59],[0.81,0.44],[0.73,0.31],[0.6,0.32],[0.51,0.42]]);
      for (const x of [0.56,0.72]) poly('#073b5c',[[x-0.055,0.51],[x,0.56],[x+0.056,0.51],[x,0.534]]);
      poly('#073b5c',[[0.64,0.54],[0.606,0.444],[0.68,0.452],[0.634,0.47]]);
      poly('#073b5c',[[0.568,0.423],[0.643,0.397],[0.735,0.432],[0.653,0.358],[0.598,0.378]]);
    }
  });
  paint('frontier',['a320','a321'],{
    title:['FRONTIER',1.34,1.34,12,0.04], tail:'#d8e6ea', engines:'#107450', tip:'#086640',
    draw({poly,oval}) {
      // A grey wolf on the tail.
      poly('#677885',[[0.33,0.12],[0.433,0.824],[0.61,0.68],[0.76,0.69],[0.94,0.88],[0.9,0.31],[0.65,0.05]]);
      for (const side of [-1,1]) {
        const face = pts => pts.map(([x,y])=>[0.665+side*x,y]);
        poly('#36434d',face([[0.125,0.643],[0.25,0.804],[0.2,0.563]]));
        poly(white,face([[0,0.31],[0.034,0.475],[0.225,0.55],[0.141,0.464],[0.235,0.376],[0.044,0.153],[0,0.167]]));
        poly('#24303a',face([[0.02,0.449],[0.174,0.527],[0.11,0.423]]));
        oval('#f2bd57',0.665+side*0.092,0.465,0.026,0.018);
      }
      oval('#222c36',0.665,0.278,0.073,0.044);
    }
  });
  paint('jetblue',['a223','a320','a321'],{
    title:['jetBlue',1.26,1.58,10.4,0.02], tail:'#002863', engines:'#063b94',
    draw({stripe}) {
      const colors = ['#174590','#77cbeb','#003168','#1478c2','#399ddd'];
      for(let j=0;j<8;j++) for(let i=0;i<4;i++){
        const x=i/4,y=j/8;
        stripe(colors[(i*3+j*2+i*j)%5],[[x,y],[x+0.24,y],[x+0.24,y+0.119],[x,y+0.119]]);
      }
    }
  });
  paint('allegiant',['a319','a320','b38m'],{
    title:['allegiant',1.44,1.48,11.3,0.02], ink:'#0053a0', tail:'#105998', engines:'#0b5093', italic:true,
    draw({oval,rays}) {
      rays('#ff9215',0.59,0.31,17,0.19,0.59);
      oval('#ff8511',0.59,0.31,0.225); oval('#ffcf24',0.59,0.31,0.182);
    }
  });
  paint('aircanada',['a319','a320','a321','a223','b38m'],{
    title:['AIR CANADA',0.84,1.1,11.3,0.82], ink:'#171a1f', tail:'#111419', engines:'#111419', belly:'#13171c',
    draw({oval,maple}) {
      oval(red,0.655,0.435,0.232); oval('#111419',0.655,0.435,0.207);
      maple(red,0.655,0.426,0.197);
    }
  });
  paint('aeromexico',['b738','b38m','b39m'],{
    title:['AEROMEXICO',0.88,1.05,11.4,0.75], tail:'#f6f8fa', engines:navy, belly:navy,
    draw({poly,oval}) {
      poly(navy,[[0.34,0.1],[0.53,0.26],[0.46,0.44],[0.47,0.54],[0.64,0.69],[0.87,0.77],[0.78,0.61],[0.914,0.649],[0.84,0.49],[0.947,0.51],[0.82,0.31],[0.9,0.32],[0.75,0.09]]);
      poly(white,[[0.43,0.45],[0.595,0.51],[0.716,0.427],[0.639,0.34],[0.568,0.31],[0.51,0.37]]);
      poly(navy,[[0.461,0.46],[0.65,0.431],[0.579,0.362],[0.53,0.379]]);
      oval(white,0.618,0.55,0.043,0.018);
      poly(red,[[0,0],[0.82,0],[0.85,0.093],[0.13,0.045]]);
    }
  });
  paint('copa',['b737','b738','b38m','b39m'],{
    title:['CopaAirlines',1.05,1.13,11.3,0.08], tail:'#06397c', engines:white, belly:'#bfc6ce',
    draw({poly,oval}) {
      const gold='#e6ba6b';
      oval(gold,0.982,0.41,0.546); oval('#06397c',0.982,0.41,0.516);
      for (const k of [0.46,0.72,0.9]) {
        const arc=Array.from({length:17},(_,i)=>[0.982-0.523*k*Math.sin(i*Math.PI/16),0.41+0.523*Math.cos(i*Math.PI/16)]);
        poly(gold,arc.concat(arc.slice().reverse().map(([x,y])=>[x+0.021,y])));
      }
      for(const y of [0.13,0.31,0.51,0.71]) poly(gold,[[0.45,y],[1,y-0.13],[1,y-0.1],[0.45,y+0.028]]);
    }
  });
  paint('viva',['a320','a321'],{
    title:['VIVA',1.55,2.02,10.4,-0.02], tail:'#76bc20', tip:red, engines:'#7fc522', ink:'#68af19',
    draw({oval,poly}) {
      poly(red,[[0.59,0.49],[0.8,0.7],[0.94,0.4],[0.65,0.2],[0.436,0.425]]);
      oval(red,0.582,0.471,0.144); oval(red,0.794,0.521,0.149);
      poly(white,[[0.449,0.51],[0.634,0.412],[0.86,0.625],[0.66,0.313]]);
    }
  });
  paint('porter',['e295'],{
    title:['porter',1.19,1.62,10.5,0.05], weight:500, tail:'#173e66', engines:'#163355', belly:'#183855',
    draw({stripe}) {
      for(let j=0;j<7;j++) for(let i=0;i<4;i++) {
        const x=i/4,y=j/7;
        if ((i+j)%2===0) stripe('#5982a3',[[x,y],[x+0.25,y],[x+0.25,y+1/7],[x,y+1/7]]);
      }
    }
  });
  paint('suncountry',['b738'],{
    title:['SUN COUNTRY',1.14,1.16,12,0.05], base:'#fa6820', ink:white, engines:'#14305d', tail:'#102d60',
    draw({oval,rays}) {
      rays('#ff7226',0.665,0.418,10,0.128,0.354);
      rays(white,0.665,0.418,10,0.122,0.242,Math.PI/10);
      oval(white,0.665,0.418,0.129); oval('#ff7226',0.665,0.418,0.1);
    }
  });
  paint('westjet',['b737','b738','b38m'],{
    title:['WESTJET',1.18,1.48,11.1,0.05], ink:navy, tail:'#063365', engines:teal, sash:[teal,'#063365'],
    draw({stripe,maple}) {
      stripe(teal,[[0,0],[1,0],[1,0.438],[0,0.81]]);
      maple(white,0.652,0.468,0.245);
    }
  });
  paint('cayman',['b38m'],{
    title:['Cayman Airways',0.86,0.98,11.5,0.745], ink:'#16366d', tail:white, engines:'#bd233a', tip:'#173776',
    draw({stripe,poly,oval}) {
      stripe('#192f67',[[0,0],[1,0],[1,0.21],[0,0.058]]);
      stripe('#be1835',[[0,0.064],[1,0.222],[1,0.31],[0,0.13]]);
      poly('#e5ad3a',[[0.486,0.616],[0.874,0.616],[0.828,0.362],[0.665,0.246],[0.522,0.362]]);
      poly('#173b81',[[0.51,0.582],[0.847,0.582],[0.802,0.379],[0.665,0.28],[0.546,0.379]]);
      for(const y of [0.4,0.462,0.524]) stripe(white,[[0.28,y],[0.75,y],[0.75,y+0.024],[0.28,y+0.024]]);
      oval('#20976a',0.686,0.679,0.096,0.052);
    }
  });
})();
