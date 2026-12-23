import { DurableObject } from 'cloudflare:workers';
import { route, snapshot } from './board.mjs';

export class AustinBoard extends DurableObject {
  fetch() {
    return this.ctx.blockConcurrencyWhile(() => snapshot(this.ctx.storage.kv, this.env));
  }
}

export default { fetch: route };
