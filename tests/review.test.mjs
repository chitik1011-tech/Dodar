import test from 'node:test';
import assert from 'node:assert/strict';
import { whiteScore, centipawnLoss, labelForLoss, moveAccuracy, averageAccuracy, toPoints } from '../app/src/main/assets/review.mjs';

test('UCI point of view is converted to white', () => {
  assert.equal(whiteScore({scoreType:'cp',score:40},'w'),40);
  assert.equal(whiteScore({scoreType:'cp',score:40},'b'),-40);
  assert.ok(whiteScore({scoreType:'mate',score:-2},'w') < -9000);
});
test('centipawn loss uses mover point of view', () => {
  assert.equal(centipawnLoss(90, 30, 'w'),60);
  assert.equal(centipawnLoss(-50, 100, 'b'),150);
  assert.equal(centipawnLoss(50,90,'w'),0);
});
test('labels and approximate accuracy', () => {
  assert.equal(labelForLoss(5).css,'best');
  assert.equal(labelForLoss(5,true).css,'brilliant');
  assert.equal(labelForLoss(400).css,'blunder');
  assert.ok(moveAccuracy(200) < moveAccuracy(30));
  assert.equal(averageAccuracy([{mover:'w',loss:0}], 'w'), 100);
  assert.equal(averageAccuracy([], 'b'), null);
});
test('chart produces path with 3 points', () => {
  assert.match(toPoints([-100,0,100]), /^M /);
  assert.equal(toPoints([30]), '');
});
