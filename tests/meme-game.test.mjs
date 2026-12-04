import test from 'node:test';
import assert from 'node:assert/strict';
import {MemeGame,initialBoard,pseudo,index,legalMoves,inCheck,apply,botMove,PROMOTIONS} from '../app/src/main/assets/meme-game.mjs';
const at=index;
const board=entries=>{const b=Array(64).fill(null);for(const [s,p] of entries)b[at(s)]=p;return b;};
test('starting position has 32 pieces and all four new roles',()=>{
 const b=initialBoard();assert.equal(b.filter(Boolean).length,32);
 for(const t of ['c','a','f','x'])for(const c of ['w','b'])assert.ok(b.includes(c+t));
 assert.ok(legalMoves(b,'w').length>0);
});
test('cat slides like rook and leaps like knight but cannot slide through blockers',()=>{
 const b=board([['d4','wc'],['d5','wp'],['f4','bp']]);
 const m=pseudo(b,at('d4'));for(const s of ['f5','b3','d3','f4'])assert.ok(m.includes(at(s)),s);
 for(const s of ['d6','g4','e5','d5'])assert.ok(!m.includes(at(s)),s);
});
test('capybara has bounded diagonal slides and one-square orthogonal step',()=>{
 const b=board([['d4','wa']]);const m=pseudo(b,at('d4'));
 for(const s of ['g7','e4','d3'])assert.ok(m.includes(at(s)),s);
 for(const s of ['h8','f4','f5'])assert.ok(!m.includes(at(s)),s);
});
test('frog leaps over pieces exactly two squares in eight directions',()=>{
 const b=board([['d4','wf'],['d5','wp'],['e5','bp']]);
 const m=pseudo(b,at('d4'));assert.equal(m.length,8);assert.ok(m.includes(at('d6')));assert.ok(m.includes(at('f6')));assert.ok(!m.includes(at('e5')));
});
test('pixel combines knight and one-step orthogonal moves',()=>{
 const b=board([['d4','wx']]);const m=pseudo(b,at('d4'));assert.equal(m.length,12);assert.ok(m.includes(at('f5')));assert.ok(m.includes(at('e4')));assert.ok(!m.includes(at('e5')));
});
test('illegal self-check rejected; king cannot be captured',()=>{
 const b=board([['e1','wk'],['a8','bk'],['e2','wx'],['e8','bc']]);
 assert.ok(!legalMoves(b,'w',at('e2')).some(m=>m.to===at('f2')));
 assert.equal(inCheck(b,'w'),false);
 assert.equal(inCheck(apply(b,{from:at('e2'),to:at('f2')}),'w'),true);
 assert.ok(!pseudo(board([['e8','bc'],['e1','wk']]),at('e8')).includes(at('e1')));
});
test('promotion offers all four custom pieces and undo restores position',()=>{
 const g=new MemeGame();g.board=board([['h1','wk'],['h8','bk'],['a7','wp']]);const original=g.board.slice();
 assert.deepEqual(g.moves(at('a7')).map(m=>m.promotion),PROMOTIONS);
 assert.ok(g.move(at('a7'),at('a8'),'f'));assert.equal(g.board[at('a8')],'wf');
 assert.ok(g.undo());assert.deepEqual(g.board,original);assert.equal(g.turn,'w');
});
test('mat and stalemate recognized',()=>{
 const g=new MemeGame();g.turn='b';
 g.board=board([['a8','bk'],['a6','wc'],['b7','wc'],['c6','wk']]);
 assert.equal(inCheck(g.board,'b'),true);
 assert.equal(g.moves().length,0);
 assert.equal(g.outcome()?.reason,'Мат');
 g.board=board([['a8','bk'],['c7','wk'],['c5','wf']]);
 assert.equal(inCheck(g.board,'b'),false);
 assert.equal(g.moves().length,0);
 assert.equal(g.outcome()?.reason,'Пат');
 g.board=board([['a8','bk'],['h1','wk']]);assert.equal(g.outcome()?.winner,null);
});
test('bot returns a legal move without changing the position',()=>{
 const b=initialBoard(),before=b.slice();const m=botMove(b,'w',()=>.5);
 assert.ok(legalMoves(b,'w').some(x=>JSON.stringify(x)===JSON.stringify(m)));assert.deepEqual(b,before);
});
