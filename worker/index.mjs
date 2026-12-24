import { DurableObject } from 'cloudflare:workers';
import { route, snapshot } from './board.mjs';

import { readFeed } from './feeds.mjs';

export class AustinBoard extends DurableObject {
  fetch(request) {
    const feed=new URL(request.url).pathname.slice(1);
    if (feed) return this.ctx.blockConcurrencyWhile(() => readFeed(this.ctx.storage.kv,this.env,feed));
    return this.ctx.blockConcurrencyWhile(() => snapshot(this.ctx.storage.kv, this.env));
  }
}

export default { fetch: route };
