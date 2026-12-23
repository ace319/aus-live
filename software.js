// Small CPU renderer for the unlit and painted triangle meshes used by AUS.
// Three.js still owns the actual cameras, scene transforms, controls and ray tests.
// No WebGL calls. Canvas only presents the finished depth-tested frame.
export function softwareRenderer(T, canvas) {
  const ctx = canvas.getContext('2d', {alpha:false, willReadFrequently:true});
  if (!ctx) throw Error('Cannot allocate a display buffer');
  let repeat=false;
  const cache = new WeakMap(), colors = new WeakMap();
  const matrix = new T.Matrix4(), vp = new T.Matrix4(), normal = new T.Matrix3();
  const frustum = new T.Frustum(), stats = {calls:0, triangles:0};
  let ratio = 1, cssWidth = 1, cssHeight = 1, width, height, image, pixels, depth;
  let points = new Float64Array(1024), texture, rgb, haze, near, ortho;
  function resize(w, h) {
    cssWidth = w; cssHeight = h;
    const x = Math.max(1, Math.round(w * ratio)), y = Math.max(1, Math.round(h * ratio));
    if (x === width && y === height) return;
    canvas.width = width = x; canvas.height = height = y;
    image = ctx.createImageData(x,y);
    pixels = new Uint32Array(image.data.buffer);
    depth = new Float32Array(x*y);
  }
  function readMap(map) {
    const source = map?.image;
    if (!source?.getContext) return null;
    if (!cache.has(source)) {
      const w = source.width, h = source.height;
      const data = source.getContext('2d').getImageData(0,0,w,h).data;
      cache.set(source, {w,h,data:new Uint32Array(data.buffer)});
    }
    return cache.get(source);
  }

  // Six values per vertex: homogeneous screen X, Y, W, texture U, V and lighting.
  // Interpolate 1/W and UV/W, also using 1/W as the depth key.
  function triangle(a,b,c) {
    const p = points, aw = 1/p[a+2], bw = 1/p[b+2], cw = 1/p[c+2];
    const ax = p[a]*aw, ay = p[a+1]*aw, bx = p[b]*bw, by = p[b+1]*bw, cx = p[c]*cw, cy = p[c+1]*cw;
    const x0 = Math.max(0, Math.ceil(Math.min(ax,bx,cx))), x1 = Math.min(width-1, Math.floor(Math.max(ax,bx,cx)));
    const y0 = Math.max(0, Math.ceil(Math.min(ay,by,cy))), y1 = Math.min(height-1, Math.floor(Math.max(ay,by,cy)));
    if (x0 > x1 || y0 > y1) return;
    const det = (bx-ax)*(cy-ay) - (by-ay)*(cx-ax);
    if (Math.abs(det) < 0.001) return;
    const db = (cy-ay)/det, dc = (ay-by)/det;
    const lc = p[c+5]-p[a+5], lb = p[b+5]-p[a+5], la = p[a+5];
    const au = p[a+3]*aw, av = p[a+4]*aw, bu = p[b+3]*bw-au, bv = p[b+4]*bw-av;
    const cu = p[c+3]*cw-au, cv = p[c+4]*cw-av;
    const map = texture;
    stats.triangles++;
    for (let y=y0; y<=y1; y++) {
      let v = (x0-ax)*db - (y-ay)*(cx-ax)/det, w = (x0-ax)*dc + (y-ay)*(bx-ax)/det;
      for (let x=x0, i=y*width+x; x<=x1; x++, i++, v+=db, w+=dc) {
        if (v < -1e-7 || w < -1e-7 || v+w > 1.0000001) continue;
        const z = aw + v*(bw-aw) + w*(cw-aw);
        if (z < depth[i]) continue;
        let col = rgb;
        if (map) {
          let s=(au + bu*v + cu*w)/z, q=(av + bv*v + cv*w)/z;
          if (repeat) { s-=Math.floor(s); q-=Math.floor(q); }
          const u = Math.max(0,Math.min(map.w-1,(s*map.w)|0));
          const t = Math.max(0, Math.min(map.h-1, (q*map.h)|0));
          col = map.data[t*map.w+u];
          if ((col>>>24)<100) continue;
        }
        const f = Math.min(0.96, haze/z), light = (la + lb*v + lc*w)*(1-f);
        const red = Math.min(255,(col&255)*light + 189*f);
        const green = Math.min(255,((col>>>8)&255)*light + 217*f);
        const blue = Math.min(255,((col>>>16)&255)*light*1.025 + 240*f);
        pixels[i] = 0xff000000 | (blue<<16) | (green<<8) | red;
        depth[i] = z;
      }
    }
  }

  // Clip at the near plane before dividing. This matters for the pavement,
  // which often extends from behind the camera to the far end of a runway.
  function clip(a,b,c,out) {
    const p=points;
    let count=0;
    for (let j=0; j<3; j++) {
      const u=j===0?c:j===1?a:b, v=j===0?a:j===1?b:c;
      const inside=p[v+2]>=near;
      if (inside !== (p[u+2]>=near)) {
        const s=(near-p[u+2])/(p[v+2]-p[u+2]), k=out+count++*6;
        for (let i=0;i<6;i++) p[k+i]=p[u+i]+(p[v+i]-p[u+i])*s;
      }
      if (inside) {
        const k=out+count++*6;
        for (let i=0;i<6;i++) p[k+i]=p[v+i];
      }
    }
    if (count>=3) triangle(out,out+6,out+12);
    if (count===4) triangle(out,out+12,out+18);
  }

  function mesh(obj) {
    if (!obj.isMesh || !obj.material.visible || obj.material.opacity < 0.3 || !frustum.intersectsObject(obj)) return;
    const geo=obj.geometry, mat=obj.material, attr=geo.attributes;
    if (!attr.position || !mat.color) return;
    const pos=attr.position.array, uv=attr.uv?.array, normals=attr.normal?.array;
    const length=attr.position.count*6;
    if (points.length < length+24) points=new Float64Array(length+24);
    const p=points, m=matrix.multiplyMatrices(vp,obj.matrixWorld).elements;
    const n=normal.getNormalMatrix(obj.matrixWorld).elements;
    const lx=-0.65, ly=0.68, lz=0.34;
    const dx=lx*n[0]+ly*n[1]+lz*n[2], dy=lx*n[3]+ly*n[4]+lz*n[5], dz=lx*n[6]+ly*n[7]+lz*n[8];
    texture=readMap(mat.map);
    repeat=mat.map?.wrapS===T.RepeatWrapping;
    if (!colors.has(mat)) {
      const hex=mat.color.getHex();
      colors.set(mat, ((hex&255)<<16) | (hex&0xff00) | (hex>>>16));
    }
    rgb=colors.get(mat);
    for (let i=0,j=0,k=0;j<length;i+=3,j+=6,k+=2) {
      const x=pos[i],y=pos[i+1],z=pos[i+2];
      const w=ortho ? 1 : m[3]*x+m[7]*y+m[11]*z+m[15];
      const d=ortho ? 1.1+m[2]*x+m[6]*y+m[10]*z+m[14] : w;
      const factor=ortho ? d : 1;
      p[j]=(w+m[0]*x+m[4]*y+m[8]*z+m[12])*width*0.5*factor;
      p[j+1]=(w-m[1]*x-m[5]*y-m[9]*z-m[13])*height*0.5*factor;
      p[j+2]=d;
      p[j+3]=uv ? uv[k] : 0;
      p[j+4]=uv ? 1-uv[k+1] : 0;
      if (normals && !mat.isMeshBasicMaterial) {
        const nx=normals[i], ny=normals[i+1], nz=normals[i+2];
        const dot=nx*dx+ny*dy+nz*dz;
        const wx=n[0]*nx+n[3]*ny+n[6]*nz, wy=n[1]*nx+n[4]*ny+n[7]*nz, wz=n[2]*nx+n[5]*ny+n[8]*nz;
        p[j+5]=0.66+(0.41*Math.max(0,dot)+0.063*wy)/(Math.sqrt(wx*wx+wy*wy+wz*wz)||1);
      } else p[j+5]=1;
    }
    stats.calls++;
    const idx=geo.index?.array, end=idx ? idx.length : attr.position.count;
    for(let i=0;i<end;i+=3) {
      const a=6*(idx?idx[i]:i),b=6*(idx?idx[i+1]:i+1),c=6*(idx?idx[i+2]:i+2);
      if(p[a+2]>=near && p[b+2]>=near && p[c+2]>=near) triangle(a,b,c);
      else if (p[a+2]>=near || p[b+2]>=near || p[c+2]>=near) clip(a,b,c,length);
    }
  }
  function render(scene,camera) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    ortho=!!camera.isOrthographicCamera;
    near=ortho?0.01:camera.near;
    haze=ortho?0:(scene.fog?.density||0.00012)*0.30;
    depth.fill(0);
    stats.calls=stats.triangles=0;
    const horizon=0.5*(1-camera.matrixWorld.elements[9]*camera.projectionMatrix.elements[5]);
    for (let y=0;y<height;y++) {
      const t=Math.max(0,Math.min(1,1+(y/height-horizon)*1.5));
      const r=69+137*t,g=148+82*t,b=218+30*t;
      pixels.fill(0xff000000 | b<<16 | g<<8 | r, y*width,(y+1)*width);
    }
    scene.traverseVisible(mesh);
    ctx.putImageData(image,0,0);
  }
  return { isSoftware:true, shadowMap:{}, info:{render:stats}, setSize:resize,
    getPixelRatio:()=>ratio, setPixelRatio(r){ratio=r;resize(cssWidth,cssHeight);}, render };
}
