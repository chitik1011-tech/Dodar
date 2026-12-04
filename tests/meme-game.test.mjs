import test from 'node:test';
import assert from 'node:assert/strict';
import {MemeGame,SIZE,CELLS,TYPES,initialBoard,pseudo,index,square,legalMoves,inCheck,checkedKings,apply,botMove,isRoyal,freshPowers,powerMoves} from '../app/src/main/assets/meme-game.mjs';
const at=index;
const board=entries=>{const b=Array(CELLS).fill(null);for(const [s,p] of entries)b[at(s)]=p;return b;};
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
test('three full ranks, empty outer ranks and identical mirrored unique armies',()=>{
 assert.equal(SIZE,16);assert.equal(CELLS,256);assert.equal(Object.keys(TYPES).length,50);
 const positions=new Set();
 for(let seed=1;seed<=50;seed++){
  const b=initialBoard(random(seed));positions.add(b.join(','));
  assert.equal(b.filter(Boolean).length,96);
  for(const r of [0,4,5,6,7,8,9,10,11,15])assert.ok(b.slice(r*16,r*16+16).every(p=>!p));
  for(const r of [1,2,3,12,13,14])assert.ok(b.slice(r*16,r*16+16).every(Boolean));
  for(let r=1;r<=3;r++)for(let c=0;c<16;c++)assert.equal(b[r*16+c][1],b[(15-r)*16+c][1]);
  for(const c of ['w','b']){
   const types=b.filter(p=>p?.[0]===c&&!isRoyal(p)).map(p=>p[1]);assert.equal(types.length,46);assert.equal(new Set(types).size,46);
  }
  for(const [sq,p] of [['h2','wk'],['i2','wj'],['h15','bk'],['i15','bj']])assert.equal(b[at(sq)],p);
  assert.equal(inCheck(b,'w'),false);assert.equal(inCheck(b,'b'),false);assert.ok(legalMoves(b,'w',null,1).length);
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
test('all nonroyal pieces have valid distinct movement at center',()=>{
 const patterns=[];
 for(const t of Object.keys(TYPES).filter(t=>!['k','j'].includes(t))){
  const m=pseudo(board([['h8','w'+t]]),at('h8'));
  assert.ok(m.length);assert.equal(new Set(m).size,m.length);
  assert.ok(m.every(i=>i>=0&&i<CELLS&&i!==at('h8')));
  patterns.push(m.slice().sort((a,b)=>a-b).join(','));
 }
 assert.equal(new Set(patterns).size,48);
});
test('royal movement is exactly orthogonal or diagonal and neither can be captured',()=>{
 const b=board([['h8','wk']]);assert.deepEqual(pseudo(b,at('h8')).map(square).sort(),['g8','h7','h9','i8']);
 const j=board([['h8','wj']]);assert.deepEqual(pseudo(j,at('h8')).map(square).sort(),['g7','g9','i7','i9']);
 const p=board([['e1','wk'],['h1','wj'],['a16','bk'],['b16','bj'],['e2','wx'],['e16','bc']]);
 assert.equal(inCheck(p,'w'),false);assert.ok(!legalMoves(p,'w',at('e2')).some(m=>m.to===at('f2')));
 assert.deepEqual(checkedKings(apply(p,{from:at('e2'),to:at('f2')}),'w'),[at('e1')]);
 for(const t of ['k','j'])assert.ok(!pseudo(board([['e16','bc'],['e1','w'+t]]),at('e16')).includes(at('e1')));
});
test('both powers are independent, consume a turn, protect royals and undo restores charges',()=>{
 const g=new MemeGame(random(2));
 g.board=board([['a1','wk'],['b1','wj'],['o16','bk'],['p16','bj'],['d4','wx'],['h8','bc'],['j9','ba']]);
 assert.equal(g.ability('kill').some(m=>m.to===at('o16')),false);
 assert.equal(g.ability('kill').some(m=>m.to===at('p16')),false);
 assert.ok(g.move(null,at('h8'),'kill'));assert.equal(g.board[at('h8')],null);assert.equal(g.turn,'b');assert.equal(g.powers.w.kill,false);assert.equal(g.powers.b.kill,true);
 assert.ok(g.move(null,at('d4'),'kill'));assert.equal(g.powers.b.kill,false);
 assert.equal(g.ability('kill').length,0);assert.ok(g.undo());assert.equal(g.board[at('d4')],'wx');assert.equal(g.powers.b.kill,true);assert.ok(g.undo());assert.equal(g.powers.w.kill,true);
 assert.equal(g.ability('teleport',at('a1')).length,0);assert.equal(g.ability('teleport',at('b1')).length,0);
 const targets=g.ability('teleport',at('d4'));assert.ok(targets.some(m=>m.to===at('m7')));assert.ok(!targets.some(m=>m.to===at('p16')));
 assert.ok(g.move(at('d4'),at('m7'),'teleport'));assert.equal(g.board[at('m7')],'wx');assert.equal(g.powers.w.teleport,false);assert.ok(g.powers.w.kill);
 assert.ok(g.undo());assert.equal(g.powers.w.teleport,true);assert.equal(g.board[at('d4')],'wx');
});
test('powers cannot expose either king and can escape check',()=>{
 const g=new MemeGame(random(2));g.board=board([['a1','wk'],['b1','wj'],['p15','bk'],['p16','bj'],['a8','wc'],['a16','bg'],['d4','wx']]);
 assert.ok(!g.ability('teleport',at('a8')).some(m=>m.to===at('c7')));
 g.board[at('a8')]=null;assert.ok(inCheck(g.board,'w'));
 assert.ok(g.ability('kill').some(m=>m.to===at('a16')));assert.ok(g.move(null,at('a16'),'kill'));assert.equal(inCheck(g.board,'w'),false);
});
test('only kings draw and powers count as possible legal escapes',()=>{
 const g=new MemeGame(random(2));g.turn='b';
 g.board=board([['a16','bk'],['p16','bj'],['a14','wc'],['b15','wc'],['c14','wk'],['p1','wj']]);
 assert.ok(inCheck(g.board,'b'));assert.equal(g.moves().length,0);
 assert.ok(g.ability('kill').length>0);assert.equal(g.outcome(),null);
 g.powers.b.kill=false;g.powers.b.teleport=false;assert.equal(g.outcome()?.winner,'w');
 g.board=board([['a16','bk'],['b16','bj'],['a1','wk'],['b1','wj']]);assert.equal(g.outcome()?.winner,null);
});
test('legal move and undo restore randomized board',()=>{
 const g=new MemeGame(random(12)),before=g.board.slice(),m=g.moves()[0];assert.ok(g.move(m.from,m.to));assert.ok(g.undo());assert.deepEqual(g.board,before);assert.equal(g.turn,'w');
});
test('bot returns a legal move without changing position',()=>{
 const b=initialBoard(random(3)),before=b.slice();const m=botMove(b,'w',random(4));assert.ok((m.kind?powerMoves(b,'w',freshPowers().w,m.kind,m.from??null):legalMoves(b,'w')).some(x=>JSON.stringify(x)===JSON.stringify(m)));assert.deepEqual(b,before);
});
