import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three-r160/three.module.min.js';

const kit = {geometry:()=>new THREE.BoxGeometry(),material:new THREE.MeshBasicMaterial()};
globalThis.window={AUS:{carDesigns:{car:{}},carKit:{kitFor:()=>kit}}};
await import('../airport/fleet.js');

test('camera culling preserves car identity, paint and position across detail changes', () => {
  const fleet = window.AUS.makeFleet(THREE), group=new THREE.Group();
  const camera=new THREE.PerspectiveCamera(50,1,0.1,2000);
  const red={id:'car',color:0xff0000}, green={id:'car',color:0x00ff00};
  const moving=fleet.moving(red);
  fleet.pose(moving,0,0,-70,0);
  fleet.park(0,0,-300,0,green);
  fleet.park(0,0,300,0,red);
  fleet.finish(group);
  const [low,high]=group.children;
  function active(mesh) {
    return Array.from({length:mesh.count},(_,i)=>{
      const color=new THREE.Color(), m=new THREE.Matrix4();
      mesh.getMatrixAt(i,m);
      mesh.getColorAt(i,color);
      return [m.elements[14],color.getHex()];
    });
  }
  fleet.update(camera);
  assert.deepEqual(active(high),[[-70,red.color]]);
  assert.deepEqual(active(low),[[-300,green.color]]);
  fleet.pose(moving,0,0,-65,0);
  fleet.update(camera);
  assert.deepEqual(active(high),[[-65,red.color]]);
  assert.deepEqual(active(low),[[-300,green.color]]);
  camera.rotation.y=Math.PI;
  fleet.update(camera);
  assert.equal(high.count,0);
  assert.deepEqual(active(low),[[-65,red.color],[300,red.color]]);
  camera.rotation.y=0;
  fleet.update(camera);
  assert.deepEqual(active(high),[[-65,red.color]]);
  assert.deepEqual(active(low),[[-300,green.color]]);
});

test('parking respects the full vehicle footprint across cells, angles and garage levels',()=>{
  const fleet=window.AUS.makeFleet(THREE), options={id:'car',color:0xffffff};
  assert.equal(fleet.park(9.9,0,0,0,options),0);
  assert.equal(fleet.park(10.9,0,0,Math.PI/4,options),-1);
  assert.equal(fleet.park(10.9,3.2,0,Math.PI/4,options),1);
  assert.equal(fleet.park(11.5,0,0,Math.PI/4,options),2);
  assert.equal(fleet.park(9.9,0,0,Math.PI,options),-1);
  assert.equal(fleet.count,3);
});

test('long vehicles use a fitting replacement or leave a short stall empty',()=>{
  const {carDesigns}=window.AUS, original=kit.geometry;
  try{
    window.AUS.carDesigns={'pickup-full':{},'sedan-compact':{}};
    kit.geometry=(id,level)=>new THREE.BoxGeometry(id==='pickup-full'?5.9:4.65,1.9,level?2:2.1);
    const fleet=window.AUS.makeFleet(THREE);
    const options={kind:'pickup',color:0xffffff,rng:()=>0,stall:[5.2,2.3]};
    assert.equal(fleet.park(0,0,0,0,options),0);
    assert.equal(fleet.park(5.2,0,0,Math.PI,options),1);
    assert.equal(fleet.park(0,0,4,0,{...options,stall:[5.2,2.05]}),-1);
    assert.equal(fleet.park(0,0,6,0,{...options,stall:[6,2.5]}),2);
    const group=new THREE.Group();
    fleet.finish(group);
    assert.equal(group.children.find(m=>m.name==='cars sedan-compact').instanceMatrix.count,2);
  }finally{
    kit.geometry=original;
    window.AUS.carDesigns=carDesigns;
  }
});
