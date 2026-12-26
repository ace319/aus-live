// Only the browser runtime is public. Never serve the project root, APIs or local settings.
import { copyFile, mkdir, rm, lstat, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
// Shared links need full addresses. When the site gets its own, set SITE_URL for the build.
const address = 'https://aus-live.aus-live.workers.dev', site = (process.env.SITE_URL || address).replace(/\/+$/, '');
const files = ['index.html', 'graphics.js', 'graphics.css', 'software.js', 'LICENSE',
  'airport/index.html', 'airport/share.jpg', 'airport/data.js', 'airport/field.js', 'airport/kit.js',
  'airport/operations.js', 'airport/carkit.js', 'airport/fleet.js', 'airport/traffic.js', 'airport/departures.js', 'airport/commercial.js', 'airport/flight-board.js', 'airport/live.js', 'airport/glide.js', 'airport/surface.js', 'airport/seating.js', 'airport/traffic-sample.json', 'airport/film.js', 'airport/film/aus-live.mp4', 'airport/film/poster.jpg', 'airport/welcome.js', 'airport/ui.js', 'airport/ui.css', 'airport/ground-lite.js', 'airport/software-field.js',
  'plane/index.html', 'plane/aircraft.js', 'plane/at-aus.js',
  'vendor/three-r160/three.module.min.js', 'vendor/three-r160/OrbitControls.js',
  'vendor/three-r160/LICENSE'];
for (const dir of ['plane/types','airport/pieces','airport/cars']) {
  for (const name of await readdir(join(root, dir))) {
    if (/^[a-z0-9-]+\.js$/.test(name)) files.push(join(dir, name));
  }
}
await rm(out, { recursive:true, force:true });
for (const file of files) {
  const source = join(root, file), target = join(out, file);
  if (!(await lstat(source)).isFile()) throw Error('Expected a regular asset ' + file);
  await mkdir(dirname(target), { recursive:true });
  await copyFile(source, target);
}
for (const page of ['index.html', 'airport/index.html']) {
  const text = await readFile(join(out,page),'utf8');
  await writeFile(join(out,page),text.replaceAll(address,site));
}
// Keep markup, styles and scripts in sync while reusing unchanged assets.
const viewer = join(out,'airport/index.html');
const html = await readFile(viewer,'utf8');
const assets = [...html.matchAll(/(?:<script src|<link rel="stylesheet" href)="([.\w/-]+\.(?:js|css))"/g)];
let versioned = html;
for (const [tag,src] of assets) {
  const contents = await readFile(join(dirname(viewer),src));
  const version = createHash('sha256').update(contents).digest('hex').slice(0,12);
  versioned = versioned.replace(tag,tag.replace(src,src+'?v='+version));
}
await writeFile(viewer,versioned);
console.log('Prepared ' + files.length + ' public files');
