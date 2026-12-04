import test from 'node:test';
import assert from 'node:assert/strict';
import { MEME_PIECES } from '../app/src/main/assets/pieces-memes.mjs';
test('each meme theme has twelve distinct, self-contained SVGs',()=>{
  assert.equal(Object.keys(MEME_PIECES).length,3);
  const all=[];
  for(const [name,theme] of Object.entries(MEME_PIECES)){
    assert.equal(Object.keys(theme).length,12,name);
    for(const c of ['w','b'])for(const p of ['k','q','r','b','n','p']){
      const url=theme[c+p];
      assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
      const svg=decodeURIComponent(url.split(',')[1]);
      assert.match(svg,/^<svg .*viewBox="0 0 100 100">/);
      assert.ok(svg.endsWith('</svg>'));
      assert.ok(!/<script|<image|href=/.test(svg));
      all.push(url);
    }
  }
  assert.equal(new Set(all).size,36);
});
