import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
for (const file of ['data', 'field', 'kit', 'traffic']) await import('../airport/' + file + '.js');
const { field, trafficRoute, moving } = window.AUS;
const { sample, events, duration } = trafficRoute(field);

test('approach, flare and touchdown on the west runway', () => {
  const approach = sample(events.landing), flare = sample(events.landing + 10);
  const roll = sample(events.landing + 13);
  assert.ok(approach.height > flare.height && flare.height > 0);
  assert.ok(flare.pitch > approach.pitch && approach.gear && flare.gear);
  assert.equal(roll.height, 0);
  assert.ok(roll.speed < approach.speed && roll.gear);
  assert.match(roll.phase, /Landing roll · 18R/);
  assert.ok(Math.abs(roll.x + 1614) < 4);
});

test('taxi by the terminal, hold, accelerate and lift off on the east runway', () => {
  const taxi = sample(events.taxi), hold = sample(411);
  assert.equal(taxi.height, 0);
  assert.ok(taxi.speed > 5 && taxi.speed < 14 && taxi.z < 160);
  assert.equal(hold.speed, 0);
  assert.equal(hold.x, sample(415).x);
  const roll = sample(events.takeoff), rotate = sample(events.takeoff + 9);
  const climb = sample(events.takeoff + 19);
  assert.ok(roll.x > 440 && roll.x < 465 && roll.speed < rotate.speed);
  assert.ok(rotate.height === 0 && rotate.pitch > 0 && rotate.gear);
  assert.ok(climb.height > 45 && climb.pitch > rotate.pitch && !climb.gear);
  assert.match(climb.phase, /Climbing · 18L/);
});

test('continuous speed and steering, separation, and recycling off the field', () => {
  const offsets = moving.map(([,,start]) => events[start] ?? start);
  let prev = sample(0);
  for (let t = 0.1; t < duration; t += 0.1) {
    const p = sample(t);
    assert.ok(Math.abs(Math.hypot(p.x - prev.x, p.z - prev.z) - p.speed / 10) < 0.08);
    assert.ok(Math.cos(p.yaw - prev.yaw) > 0.999);
    assert.ok(Math.abs(p.speed - prev.speed) < 0.35);
    const planes = offsets.map(offset => sample(t + offset));
    for (const [i, a] of planes.entries()) {
      for (const b of planes.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 150);
    }
    prev = p;
  }
  assert.ok(prev.z > 6500 && sample(duration).z < -5000);
  assert.deepEqual(sample(duration), sample(0));
});
