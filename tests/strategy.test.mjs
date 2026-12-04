import test from 'node:test';
import assert from 'node:assert/strict';
import {Strategy,generateMap,cell,footprint,COST,chooseAction,royal} from '../app/src/main/assets/strategy-game.mjs';
const seed=()=>{let n=17;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;}};
const empty=()=>{const g=new Strategy(seed());g.map.fill('plain');g.units=[];g.money={w:1000,b:1000};g.add('w','k',cell(0,15));g.add('w','j',cell(1,15));g.add('b','k',cell(0,0));g.add('b','j',cell(1,0));return g;};
test('map and starting troops mirror; terrain resources and central barrier exist',()=>{
 const g=new Strategy(seed()),m=g.map;
 assert.equal(m.length,256);for(let y=0;y<16;y++)for(let x=0;x<16;x++)assert.equal(m[cell(x,y)],m[cell(x,15-y)]);
 for(const terrain of ['factory','forest','swamp','bridge'])assert.ok(m.includes(terrain));
 for(const u of g.units.filter(u=>u.side==='w')){const x=u.at%16,y=Math.floor(u.at/16);assert.ok(g.units.some(v=>v.side==='b'&&v.kind===u.kind&&v.at===cell(x,15-y)));}
 assert.equal(g.money.w,100);assert.equal(g.income('w'),12);
});
test('factory work earns coins each turn and purchases pay exactly once',()=>{
 const g=new Strategy(seed()),u=g.unitAt(cell(3,12));assert.equal(u.kind,'worker');
 assert.ok(g.act({kind:'move',id:u.id,to:cell(3,11)}));assert.equal(g.money.w,136);assert.equal(g.income('w'),36);
 assert.ok(g.act({kind:'wait'}));const buy=g.purchase('worker')[0],before=g.money.w;
 assert.ok(g.act(buy));assert.equal(g.money.w,before-COST.worker+36);
 assert.equal(g.units.filter(u=>u.side==='w'&&u.kind==='worker').length,3);
 assert.ok(g.undo());assert.equal(g.money.w,before);assert.equal(g.units.filter(u=>u.side==='w'&&u.kind==='worker').length,2);
});
test('ground cannot cross wet terrain or rocks; workers build paid bridge',()=>{
 const g=empty(),u=g.add('w','worker',cell(5,6));g.map[cell(5,7)]='swamp';g.map[cell(6,6)]='rock';
 assert.ok(!g.moves(u.id).some(m=>[cell(5,7),cell(6,6)].includes(m.to)));
 const bridge=g.purchase('bridge').find(a=>a.to===cell(5,7));assert.ok(bridge);
 assert.ok(g.act(bridge));assert.equal(g.map[cell(5,7)],'bridge');assert.equal(g.money.w,1000-COST.bridge+12);
 assert.ok(g.act({kind:'wait'}));assert.ok(g.moves(u.id).some(m=>m.to===cell(5,7)));
});
test('ground leaps cannot bypass an unbridged barrier',()=>{
 const g=empty(),u=g.add('w','f',cell(5,6));for(let x=0;x<16;x++)g.map[cell(x,7)]='swamp';
 assert.ok(!g.moves(u.id).some(m=>Math.floor(m.to/16)>7));
});
test('tank occupies nine cells, requires full free footprint and fires at enemies',()=>{
 const g=empty(),a=cell(5,11),buy=g.purchase('tank').find(m=>m.to===a);assert.ok(buy);assert.ok(g.act(buy));
 const t=g.unitAt(a),cells=footprint(t);assert.equal(cells.length,9);assert.ok(cells.every(i=>g.unitAt(i).id===t.id));
 assert.ok(g.act({kind:'wait'}));g.map[cell(8,12)]='swamp';assert.ok(!g.moves(t.id).some(m=>m.to===cell(6,11)));
 g.map[cell(8,12)]='bridge';assert.ok(g.moves(t.id).some(m=>m.to===cell(6,11)));
 const target=g.add('b','c',cell(8,9));const shot=g.shots(t.id).find(m=>m.to===target.at);assert.ok(shot);
 assert.ok(g.act(shot));assert.ok(!g.get(target.id));assert.equal(g.get(t.id).at,a);
});
test('planes fly over obstacles; expensive bomb affects enemy nonroyals only',()=>{
 const g=empty(),plane=g.add('w','plane',cell(4,4));g.map[cell(4,6)]='rock';g.map[cell(4,8)]='swamp';
 assert.ok(g.moves(plane.id).some(m=>m.to===cell(4,8)));
 const victim=g.add('b','c',cell(8,8)),near=g.add('b','f',cell(9,8)),king=g.add('b','j',cell(8,9)),friend=g.add('w','c',cell(7,8));
 assert.ok(!g.purchase('bomb').some(m=>m.to===king.at));
 assert.ok(g.act({kind:'bomb',to:victim.at}));assert.ok(!g.get(victim.id));assert.ok(!g.get(near.id));assert.ok(g.get(king.id));assert.ok(g.get(friend.id));assert.equal(g.money.w,1000-COST.bomb+12);
});
test('cannot buy without funds or outside home; undo restores complete state',()=>{
 const g=new Strategy(seed());g.money.w=0;assert.equal(g.purchase('tank').length,0);
 const before=g.snapshot();assert.equal(g.act({kind:'buy',unit:'tank',to:cell(3,8)}),false);
 assert.ok(g.act({kind:'wait'}));assert.ok(g.undo());assert.deepEqual(g.snapshot(),before);
});
test('bot picks a valid action and does not mutate position',()=>{
 const g=new Strategy(seed()),before=g.snapshot(),a=chooseAction(g,seed());assert.deepEqual(g.snapshot(),before);assert.ok(g.act(a));assert.equal(g.turn,'b');
});
test('both enemy kings must be captured in strategy',()=>{
 const g=empty(),tank=g.add('w','tank',cell(4,4));
 const kings=g.units.filter(u=>u.side==='b'&&royal(u));kings[0].at=cell(4,2);kings[1].at=cell(7,2);
 assert.ok(g.act({kind:'shoot',id:tank.id,to:kings[0].at}));assert.equal(g.winner,null);
 assert.ok(g.act({kind:'wait'}));assert.ok(g.act({kind:'shoot',id:tank.id,to:kings[1].at}));assert.equal(g.winner,'w');
});
