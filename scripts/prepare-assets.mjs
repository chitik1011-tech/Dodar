import { mkdirSync, copyFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const base = resolve('app/src/main/assets');
const copy = (from, to) => {
  if (!existsSync(from)) throw new Error('Missing npm dependency asset: ' + from);
  mkdirSync(join(base, to, '..'), { recursive: true });
  copyFileSync(from, join(base, to));
  console.log(to + ' ' + statSync(join(base, to)).size + ' B');
};
copy('node_modules/three/build/three.module.js', 'vendor/three.mjs');
copy('node_modules/three/LICENSE', 'vendor/three-LICENSE.txt');
copy('node_modules/chess.js/dist/esm/chess.js', 'vendor/chess.mjs');
for (const [ver, release] of [['19', 'stockfish19'], ['18', 'stockfish18']]) {
  const name = 'stockfish-' + ver + '-lite-single';
  for (const ext of ['js', 'wasm']) {
    copy(join('node_modules', release, 'bin', name + '.' + ext),
         join('engine', 'sf' + ver, name + '.' + ext));
  }
}
console.log('Assets ready; both engines bundled locally.');
