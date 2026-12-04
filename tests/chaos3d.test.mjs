import test from 'node:test';
import assert from 'node:assert/strict';
import {Chaos3D,CELLS,LEVELS,at,coord,initial3D,pseudo3D,checked3D,check3D,moves3D,power3D,apply3D,bot3D} from '../app/src/main/assets/chaos3d-game.mjs';
import {initialBoard,isRoyal,freshPowers} from '../app/src/main/assets/meme-game.mjs';
const seed=()=>{let x=17;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;}};
const board=entries=>{const b=Array(CELLS).fill(null);for(const [x,z,y,p] of entries)b[at(x,z,y)]=p;return b;};
test('three independent levels and unchanged mirrored 2D starting formation',()=>{
 const b=initial3D(seed());assert.equal(CELLS,768);assert.equal(LEVELS,3);assert.equal(b.filter(Boolean).length,96);
 assert.deepEqual(b.slice(256,512),initialBoard(seed()));assert.ok(b.slice(0,256).every(x=>x===null));assert.ok(b.slice(512).every(x=>x===null));
 for(let i=0;i<CELLS;i++){const {x,z,y}=coord(i);assert.equal(at(x,z,y),i);}
});
test('pieces can travel up/down and capture across levels but never their own pieces or a king',()=>{
 const b=board([[5,5,1,'wc'],[5,5,0,'bc'],[5,5,2,'wk']]);
 const m=pseudo3D(b,at(5,5,1));assert.ok(m.includes(at(5,5,0)));assert.ok(!m.includes(at(5,5,2)));
 b[at(5,5,2)]='bj';assert.ok(!pseudo3D(b,at(5,5,1)).includes(at(5,5,2)));assert.ok(pseudo3D(b,at(5,5,1),true).includes(at(5,5,2)));
});
test('orthogonal king has six 3D directions; diagonal king has twelve',()=>{
 for(const [t,n] of [['k',6],['j',12]]){const b=board([[6,6,1,'w'+t]]);assert.equal(pseudo3D(b,at(6,6,1)).length,n);}
 const b=board([[6,6,1,'wj']]);assert.ok(pseudo3D(b,at(6,6,1)).includes(at(7,6,2)));assert.ok(!pseudo3D(b,at(6,6,1)).includes(at(6,6,2)));
});
test('vertical attacks agree with pseudo moves and protect both kings',()=>{
 const b=board([[6,6,1,'wk'],[10,10,1,'wj'],[6,6,2,'bc'],[11,10,0,'bj'],[15,15,2,'bk'],[0,0,1,'wx']]);
 assert.deepEqual(checked3D(b,'w').sort((a,b)=>a-b),[at(6,6,1),at(10,10,1)]);
 assert.equal(check3D(b,'w'),true);
 assert.equal(moves3D(b,'w',at(0,0,1)).length,0);
 b[at(6,6,2)]=null;b[at(11,10,0)]=null;assert.equal(check3D(b,'w'),false);
});
test('vertical moves, one-use powers and undo restore state',()=>{
 const g=new Chaos3D(seed());g.board=board([[0,0,1,'wk'],[1,0,1,'wj'],[15,15,1,'bk'],[14,15,1,'bj'],[4,4,1,'wc'],[11,11,1,'bx'],[10,12,2,'ba']]);
 assert.ok(g.move(at(4,4,1),at(4,4,2)));assert.equal(g.board[at(4,4,2)],'wc');assert.equal(g.turn,'b');
 assert.ok(g.move(null,at(4,4,2),'kill'));assert.equal(g.powers.b.kill,false);assert.equal(g.board[at(4,4,2)],null);
 assert.ok(g.undo());assert.equal(g.board[at(4,4,2)],'wc');assert.ok(g.powers.b.kill);
 assert.ok(g.undo());assert.equal(g.turn,'w');
 assert.equal(g.ability('teleport',at(0,0,1)).length,0);
 assert.ok(!g.ability('kill').some(m=>isRoyal(g.board[m.to])));
 assert.ok(g.move(at(4,4,1),at(10,12,2),'teleport'));assert.equal(g.board[at(10,12,2)],'wc');assert.equal(g.powers.w.teleport,false);
 assert.ok(g.undo());assert.ok(g.powers.w.teleport);
});
test('3D bot returns a legal action without altering the board',()=>{
 const b=board([[0,0,1,'wk'],[1,0,1,'wj'],[15,15,1,'bk'],[14,15,1,'bj'],[4,4,1,'wc'],[11,11,1,'bx']]),p=freshPowers(),before=b.slice();
 const m=bot3D(b,'w',p,seed());assert.ok(m);assert.ok((m.kind?power3D(b,'w',p.w,m.kind,m.from??null):moves3D(b,'w')).some(x=>JSON.stringify(x)===JSON.stringify(m)));assert.deepEqual(b,before);
});
