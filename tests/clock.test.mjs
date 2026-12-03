import test from 'node:test';
import assert from 'node:assert/strict';
import {ChessClock, formatClock, validTime} from '../app/src/main/assets/clock.mjs';
test('each side gets independent time and only active side runs',()=>{
  let t=0;const c=new ChessClock(60,()=>t);c.start('w');
  t=2500;assert.equal(c.remaining('w'),57500);assert.equal(c.remaining('b'),60000);
  assert.equal(c.move('w','b'),true);t=4000;
  assert.equal(c.remaining('w'),57500);assert.equal(c.remaining('b'),58500);
  c.pause();t=20000;assert.equal(c.remaining('b'),58500);
  c.start('b');t=78500;assert.equal(c.tick(),'b');assert.equal(c.remaining('b'),0);
  assert.equal(c.move('b','w'),false);assert.equal(c.running,null);
});
test('five minute and unlimited modes, snapshot, undo and finished game',()=>{
  let t=0;const c=new ChessClock(300,()=>t);c.start('w');t=1000;c.move('w','b');t=2000;c.move('b','w');
  const copy=new ChessClock(0,()=>t);copy.restore(c.snapshot(),300);
  assert.equal(copy.remaining('w'),299000);assert.equal(copy.remaining('b'),299000);
  copy.undo(1,'b');assert.equal(copy.running,'b');t=3000;copy.move('b','w',true);assert.equal(copy.running,null);
  c.reset(0);c.start('w');t=1000000;assert.equal(c.tick(),null);assert.equal(c.move('w','b'),true);
  assert.equal(formatClock(59999),'1:00');assert.equal(formatClock(0),'0:00');assert.equal(validTime(10),0);
});
