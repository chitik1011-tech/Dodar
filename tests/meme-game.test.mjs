import test from 'node:test';
import assert from 'node:assert/strict';
import {MemeGame,SIZE,CELLS,TYPES,initialBoard,pseudo,index,square,legalMoves,inCheck,checkedKings,apply,botMove} from '../app/src/main/assets/meme-game.mjs';
const at=index;
const board=entries=>{const b=Array(CELLS).fill(null);for(const [s,p] of entries)b[at(s)]=p;return b;};
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
test('16x16, 14 unique nonroyal pieces and two fixed kings each, randomized balanced armies',()=>{
 assert.equal(SIZE,16);assert.equal(CELLS,256);assert.equal(Object.keys(TYPES).length,19);
 const positions=new Set();
 for(let seed=1;seed<=50;seed++){
  const b=initialBoard(random(seed));positions.add(b.join(','));
  assert.equal(b.length,256);assert.equal(b.filter(Boolean).length,32);
  const roster=c=>b.filter(p=>p?.[0]===c&&p[1]!=='k').map(p=>p[1]).sort();
  assert.equal(new Set(roster('w')).size,14);assert.deepEqual(roster('w'),roster('b'));
  assert.equal(b.filter(p=>p==='wk').length,2);assert.equal(b.filter(p=>p==='bk').length,2);
  for(const s of ['h1','i1'])assert.equal(b[at(s)],'wk');
  for(const s of ['h16','i16'])assert.equal(b[at(s)],'bk');
  assert.equal(inCheck(b,'w'),false);assert.equal(inCheck(b,'b'),false);
  assert.ok(legalMoves(b,'w',null,1).length);
 }
 assert.equal(positions.size,50);
});
test('all square names round-trip on the expanded map',()=>{
 for(let i=0;i<CELLS;i++)assert.equal(at(square(i)),i);
 assert.equal(at('a17'),-1);assert.equal(at('q1'),-1);
});
test('cat slides long distances and leaps like knight; blockers stop slides',()=>{
 const b=board([['d4','wc'],['d5','wx'],['f4','bx']]);const m=pseudo(b,at('d4'));
 for(const s of ['f5','b3','d3','f4'])assert.ok(m.includes(at(s)),s);
 for(const s of ['d6','g4','e5','d5'])assert.ok(!m.includes(at(s)),s);
 assert.ok(pseudo(board([['a1','wc']]),at('a1')).includes(at('a16')));
});
test('capybara has bounded diagonal slides and one-square orthogonal step',()=>{
 const m=pseudo(board([['d4','wa']]),at('d4'));
 for(const s of ['g7','e4','d3'])assert.ok(m.includes(at(s)),s);
 for(const s of ['h8','f4','f5'])assert.ok(!m.includes(at(s)),s);
});
test('frog leaps over pieces exactly two squares in eight directions',()=>{
 const m=pseudo(board([['d4','wf'],['d5','wx'],['e5','bx']]),at('d4'));assert.equal(m.length,8);assert.ok(m.includes(at('d6')));assert.ok(m.includes(at('f6')));assert.ok(!m.includes(at('e5')));
});
test('pixel combines knight and one-step orthogonal moves',()=>{
 const m=pseudo(board([['d4','wx']]),at('d4'));assert.equal(m.length,12);assert.ok(m.includes(at('f5')));assert.ok(m.includes(at('e4')));assert.ok(!m.includes(at('e5')));
});
test('all 18 pieces have valid distinct movement at center',()=>{
 const patterns=[];
 for(const t of Object.keys(TYPES).filter(t=>t!=='k')){
  const m=pseudo(board([['h8','w'+t]]),at('h8'));
  assert.ok(m.length);assert.equal(new Set(m).size,m.length);
  assert.ok(m.every(i=>i>=0&&i<CELLS&&i!==at('h8')));
  patterns.push(m.slice().sort((a,b)=>a-b).join(','));
 }
 assert.equal(new Set(patterns).size,18);
});
test('both kings must be protected; neither can be captured',()=>{
 const b=board([['e1','wk'],['h1','wk'],['a16','bk'],['b16','bk'],['e2','wx'],['e16','bc']]);
 assert.equal(inCheck(b,'w'),false);
 assert.ok(!legalMoves(b,'w',at('e2')).some(m=>m.to===at('f2')));
 assert.deepEqual(checkedKings(apply(b,{from:at('e2'),to:at('f2')}),'w'),[at('e1')]);
 assert.ok(!pseudo(board([['e16','bc'],['e1','wk']]),at('e16')).includes(at('e1')));
});
test('mate on either king ends game and only kings draw',()=>{
 const g=new MemeGame(random(2));g.turn='b';
 g.board=board([['a16','bk'],['p16','bk'],['a14','wc'],['b15','wc'],['c14','wk'],['p1','wk']]);
 assert.ok(inCheck(g.board,'b'));assert.equal(g.moves().length,0);
 assert.equal(g.outcome()?.winner,'w');
 g.board=board([['a16','bk'],['b16','bk'],['a1','wk'],['b1','wk']]);assert.equal(g.outcome()?.winner,null);
});
test('legal move and undo restore randomized board',()=>{
 const g=new MemeGame(random(12)),before=g.board.slice(),m=g.moves()[0];assert.ok(g.move(m.from,m.to));assert.ok(g.undo());assert.deepEqual(g.board,before);assert.equal(g.turn,'w');
});
test('bot returns a legal move without changing position',()=>{
 const b=initialBoard(random(3)),before=b.slice();const m=botMove(b,'w',random(4));assert.ok(legalMoves(b,'w').some(x=>JSON.stringify(x)===JSON.stringify(m)));assert.deepEqual(b,before);
});
