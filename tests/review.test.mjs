import test from 'node:test';
import assert from 'node:assert/strict';
import { whiteScore, centipawnLoss, labelForLoss, moveAccuracy, averageAccuracy, toPoints,
  expectedPoints, expectedLoss, classifyMove, countMoves, keyMoments, explanationFor
} from '../app/src/main/assets/review.mjs';
import { LocalEngine } from '../app/src/main/assets/engine.mjs';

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

test('expected score model is monotonic, neutral and color aware',()=>{
  assert.equal(expectedPoints(0),.5);
  assert.ok(expectedPoints(300) > .8);
  assert.ok(expectedPoints(-300) < .2);
  assert.ok(expectedLoss(100,-100,'w') > .2);
  assert.ok(expectedLoss(-100,100,'b') > .2);
  assert.equal(expectedLoss(0,200,'w'),0);
});
test('review separates best, great, brilliant, miss and blunder',()=>{
  const move={from:'e2',to:'e4',san:'e4'};
  const base={before:0,after:0,mover:'w',move,bestMove:'e2e4'};
  assert.equal(classifyMove(base).label.css,'best');
  assert.equal(classifyMove({...base,secondBest:-250}).label.css,'great');
  assert.equal(classifyMove({...base,sacrifice:true}).label.css,'brilliant');
  assert.equal(classifyMove({...base,after:-400,bestMove:'d2d4'}).label.css,'blunder');
  assert.equal(classifyMove({...base,before:250,after:0,bestMove:'d2d4'}).label.css,'miss');
});
test('move summary, highlights and explanations',()=>{
  const rows=[
    {mover:'w',label:{css:'best'},expectedLoss:0},
    {mover:'b',label:{css:'blunder'},expectedLoss:.3,exactBest:false},
    {mover:'w',label:{css:'brilliant'},expectedLoss:0,exactBest:true}
  ];
  assert.equal(countMoves(rows,'w').best,1);
  assert.equal(countMoves(rows,'w').brilliant,1);
  assert.deepEqual(keyMoments(rows),[2,3]);
  assert.match(explanationFor(rows[1],{san:'e5'},'c5'),/c5/);
  assert.ok(averageAccuracy(rows,'w') > averageAccuracy(rows,'b'));
});
test('UCI engine captures second principal variation',async()=>{
  const engine=new LocalEngine();
  let resolve;
  const done=new Promise(r=>resolve=r);
  engine.active={resolve,reject:()=>{},timer:null,multiPV:2,lines:{},
    evalType:'cp',evalNumber:0,depth:0,pv:null,cancelled:false};
  engine.handle('info depth 5 multipv 1 score cp 75 pv e2e4 e7e5');
  engine.handle('info depth 5 multipv 2 score cp -60 pv d2d4 d7d5');
  engine.handle('bestmove e2e4 ponder e7e5');
  const answer=await done;
  assert.equal(answer.move,'e2e4');
  assert.equal(answer.alternatives.length,2);
  assert.equal(answer.alternatives[1].score,-60);
});


test('large errors are not hidden by saturated winning chances',()=>{
  const move={from:'d1',to:'h5',san:'Qh5'};
  const row=classifyMove({before:1200,after:600,mover:'w',move,bestMove:'e2e4'});
  assert.equal(row.label.css,'blunder');
  assert.ok(averageAccuracy([{mover:'w',...row}], 'w')<10);
});
test('repeated serious errors lower accuracy rather than inflate it',()=>{
  const best={mover:'w',exactBest:true,loss:0,expectedLoss:0};
  const poor={mover:'w',loss:400,expectedLoss:.30};
  assert.ok(averageAccuracy([best,best,best,poor,poor],'w')<45);
  assert.equal(averageAccuracy([{...best,forced:true}],'w'),null);
});
test('unknown black scores are not misread as zero',()=>{
  assert.equal(expectedLoss(null,20,'b'),null);
  const rating=classifyMove({before:0,after:0,mover:'b',move:{from:'e7',to:'e5'},bestMove:'e7e5',secondBest:null});
  assert.equal(rating.label.css,'best');
});
test('played move restriction is passed to the UCI search',async()=>{
  const engine=new LocalEngine(),commands=[];
  engine.boot=async()=>{};
  engine.send=line=>{
    commands.push(line);
    if(line.startsWith('go ')){
      engine.handle('info depth 10 score cp 20 pv e2e4');
      engine.handle('bestmove e2e4');
    }
  };
  const result=await engine.search('fake',{ms:750,searchMove:'e2e4'});
  assert.ok(commands.includes('go movetime 750 searchmoves e2e4'));
  assert.equal(result.score,20);
});
