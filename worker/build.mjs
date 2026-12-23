// Only the browser runtime is public. Never serve the project root, APIs or local settings.
import { copyFile, mkdir, rm, lstat, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
const files = ['index.html', 'graphics.js', 'graphics.css', 'software.js', 'LICENSE',
  'airport/index.html', 'airport/data.js', 'airport/field.js', 'airport/kit.js',
  'airport/ui.js', 'airport/ui.css', 'airport/ground-lite.js', 'airport/software-field.js',
  'plane/index.html', 'plane/aircraft.js', 'plane/at-aus.js',
  'vendor/three-r160/three.module.min.js', 'vendor/three-r160/OrbitControls.js',
  'vendor/three-r160/LICENSE'];
for (const dir of ['plane/types','airport/pieces']) {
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
console.log('Prepared ' + files.length + ' public files');
