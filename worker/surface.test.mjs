import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three-r160/three.module.min.js';

globalThis.window = { AUS:{} };
await import('../airport/surface.js');
const { AUS } = window;

// A 40 x 20 m building, 12 m tall, with a canopy 8 m up along its south side.
function scene() {
  const building = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(40,12,20));
  box.position.set(-100,6,0);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(40,0.4,10));
  canopy.position.set(-100,8,15);
  building.add(box,canopy);
  return AUS.surface(THREE,[building]);
}
const aim = (from,to) => {
  const o = new THREE.Vector3(...from);
  return [o,new THREE.Vector3(...to).sub(o).normalize()];
};

test('zooming aims at the roof or wall in front, and at the ground everywhere else', () => {
  const s = scene();
  assert.ok(Math.abs(s.height(-100,0)-12)<0.01 && s.height(-100,60)===0);
  const roof = s.hit(...aim([-100,80,60],[-100,0,-6]));
  assert.ok(Math.abs(roof.y-12)<0.01,'stops at the roof');
  const wall = s.hit(...aim([-20,5,1],[-100,4,1]));
  assert.ok(Math.abs(wall.x+80)<3 && wall.y>3,'stops at the wall');
  const ground = s.hit(...aim([-100,40,120],[-100,0,60]));
  assert.ok(ground.y===0 && Math.abs(ground.z-60)<0.01,'reaches open ground');
  assert.equal(s.hit(...aim([0,5,60],[0,50,0])),null,'nothing in the sky');
});

test('a canopy stops the camera from above but not from below', () => {
  const s = scene();
  assert.ok(Math.abs(s.hit(...aim([-100,60,40],[-100,0,12])).y-8.2)<0.01,'down onto the canopy');
  const past = s.hit(...aim([-100,2,60],[-100,1.9,-20]));
  assert.ok(Math.abs(past.z-10)<3,'under the canopy, as far as the wall');
  assert.equal(s.hit(...aim([-100,3,17],[-100,0,40])).y,0,'and back out again');
});
