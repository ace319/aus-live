import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = { AUS:{} };
await import('../airport/ui.js');
const { searchWords } = window.AUS;

test('small words in a search set the direction or drop out', () => {
  assert.deepEqual(searchWords('from seattle'),{way:'from',words:['seattle']});
  assert.deepEqual(searchWords('flights to london'),{way:'to',words:['london']});
  assert.deepEqual(searchWords('the control tower'),{way:undefined,words:['control','tower']});
  assert.deepEqual(searchWords('rental cars'),{way:undefined,words:['rental','car']});
  assert.deepEqual(searchWords('southwest to denver'),{way:'to',words:['southwest','denver']});
  assert.deepEqual(searchWords('flights'),{way:undefined,words:[]});
});
