// Capture one sanitized response from the local Worker for an explicitly dated
// fallback. Never read a raw provider payload or contact the flight board.
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const response=await fetch('http://127.0.0.1:8795/api/aus-traffic');
assert.equal(response.status,200);
const {source,license,asOf,aircraft}=await response.json();
assert.equal(source,'adsb.lol');
assert.equal(license,'ODbL-1.0');
assert.ok(aircraft.length && Math.abs(Date.now()-asOf)<240000);
for(const row of aircraft){
  assert.equal(Object.keys(row).sort().join(','),'alt,at,heading,ident,knots,lat,lon,type');
  assert.match(row.ident,/^[A-Z]{3}\d{1,4}[A-Z]?$/);
}
await writeFile(new URL('../.wrangler/feed-check/filtered.json',import.meta.url),JSON.stringify({source,license,asOf,aircraft})+'\n');
console.log('Recorded example',new Date(asOf).toISOString(),aircraft.length);
