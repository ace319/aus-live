import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
// Later types build on earlier ones, so the order matters.
for (const file of ['airport/data', 'airport/field', 'airport/kit', 'plane/aircraft', ...['b737', 'a320', 'a220', 'e175', 'crj', 'b767', 'widebody', 'bizjet', 'c208', 'aus-airlines'].map(t => 'plane/types/' + t),
  'airport/commercial', 'airport/seating']) await import('../' + file + '.js');
const { AUS, FLEET } = window, { seating } = AUS;
const planes = [...new Map([...AUS.gateOptions, ...Object.keys(FLEET).map(type => ({ type, livery: 'other' }))].map(o => [o.type + '/' + o.livery, o])).values()];

test('every passenger aircraft at a gate has seats, and freighters and private jets have none', () => {
  for (const o of AUS.gateOptions) assert.ok(seating.layout(o.type, o.livery), o.type + '/' + o.livery);
  for (const type of ['b763f', 'c208', 'bizjet']) assert.equal(seating.layout(type, 'house'), null);
});

test('seats fit the modeled cabin: normal spacing, no overlaps, inside the walls and clear of the doors', () => {
  for (const { type, livery } of planes) {
    const given = seating.layout(type, livery), name = type + '/' + livery;
    if (!given) continue;
    const { seats, shell } = seating.plan(FLEET[type], given);
    assert.equal(new Set(seats.map(q => q.id)).size, seats.length, name + ' repeats a seat');
    for (const q of seats) {
      assert.ok(q.k > 0.8 && q.k <= 1.1, `${name} ${q.id} spacing ${q.k}`);
      assert.ok(q.w > 0.35, `${name} ${q.id} is ${q.w} m wide`);
      assert.ok(q.s > shell.from + 0.5 && q.s < shell.to - 0.2, `${name} ${q.id} is outside the opening`);
      assert.ok(Math.abs(q.z) + q.w / 2 < shell.width(q.s + 0.3, shell.floor + 0.45), `${name} ${q.id} is in the wall`);
    }
    const rows = Map.groupBy(seats, q => q.row);
    for (const row of rows.values()) for (let i = 1; i < row.length; i++) assert.ok(row[i].z - row[i - 1].z >= row[i].w - 1e-6, `${name} ${row[i].id} overlaps its neighbor`);
    // A is on the left with the nose ahead, and an aisle is wide enough to read its row number.
    for (const row of rows.values()) assert.ok(row[0].z < 0 && row[0].letter === 'A');
  }
});

test('published seat counts', () => {
  const count = (type, livery) => seating.plan(FLEET[type], seating.layout(type, livery)).seats.length;
  assert.equal(count('b739', 'alaska'), 178);
  assert.ok(Math.abs(count('b39m', 'united') - 179) <= 6);
  assert.ok(Math.abs(count('a35k', 'ba') - 331) <= 6);
});

test('a typed seat is found, whichever way the airline letters a pair', () => {
  const { seats } = seating.plan(FLEET.b739, seating.layout('b739', 'alaska'));
  for (const text of ['12c', ' 12C ', '12-C', 'seat 12c', '012C']) assert.equal(seating.find(seats, text).seat.id, '12C', text);
  assert.equal(seating.find(seats, '2B').seat.id, '2C');
  assert.equal(seating.find(seats, '2B').id, '2B');
  assert.deepEqual(seating.find(seats, '14C'), { row: false, id: '14C' });
  assert.deepEqual(seating.find(seats, '12K'), { row: true, id: '12K' });
  for (const text of ['', 'window', '12', 'C12', '12Z']) assert.equal(seating.find(seats, text), null, text);
});
