import test from 'node:test';
import assert from 'node:assert/strict';
import {GrandGame,WorldMap,SIZE,START,UNITS,footprint,botTurn} from '../app/src/main/assets/grand-game.mjs';
const cycle=g=>{assert.equal(g.turn,'w');assert.ok(g.endTurn());assert.ok(g.endTurn());};
test('2.5-billion-cell deterministic map; mirrored cities, no factories or troops initially',()=>{
 const g=new GrandGame(33);assert.equal(SIZE*SIZE,2500000000);assert.equal(g.units.length,0);assert.equal(g.money.w,START);assert.equal(g.money.b,START);
 assert.equal(g.cities.filter(c=>c.kind==='capital').length,2);
 assert.ok(g.cities.every(c=>!Object.keys(c.buildings).length&&!c.queue.length));
 assert.equal(g.world.terrain(25000,25000),'water');assert.equal(g.world.terrain(g.city('w4').x,g.city('w4').y),'coast');
 for(const [x,y] of [[9,11],[134,500],[341,695],[512,200]])assert.equal(g.world.terrain(x,y),g.world.terrain(SIZE-1-x,y));
 assert.equal(new WorldMap(33).terrain(80,600),g.world.terrain(80,600));
});
test('construction queues and recruitment require facilities and training takes turns',()=>{
 const g=new GrandGame(42);assert.equal(g.train('w0','recruit'),false);assert.ok(g.build('w0','barracks'));assert.ok(g.build('w1','academy'));assert.equal(g.build('w0','barracks'),false);
 cycle(g);assert.equal(g.city('w0').buildings.barracks,undefined);cycle(g);assert.ok(g.city('w0').buildings.barracks);
 assert.ok(g.train('w0','recruit'));cycle(g);const u=g.units[0];assert.equal(u.kind,'recruit');
 assert.equal(g.train('w0','infantry',u.id),false);
 g.city('w0').buildings.academy=true;assert.ok(g.train('w0','infantry',u.id));assert.equal(g.move(u.id,u.x+1,u.y),false);
 cycle(g);assert.equal(u.kind,'recruit');cycle(g);assert.equal(u.kind,'infantry');assert.equal(u.training,false);
});
test('market prices fluctuate and factories consume stock to create goods',()=>{
 const g=new GrandGame(55),c=g.city('w0');c.buildings.factory=true;const wood=c.stock.wood,ore=c.stock.ore,goods=c.stock.goods;
 cycle(g);assert.equal(c.stock.wood,wood-2);assert.equal(c.stock.ore,ore-4);assert.equal(c.stock.goods,goods+12);
 const prices=new Set();for(let i=0;i<8;i++){cycle(g);prices.add(JSON.stringify(g.market));}assert.ok(prices.size>1);
 assert.ok(g.last.w.expenses>0);const cash=g.money.w;assert.ok(g.marketSell('w0','goods',10));assert.ok(g.money.w>cash);
});
test('train and ship routes require infrastructure and transfer finite inventory',()=>{
 const g=new GrandGame(6),a=g.city('w0'),b=g.city('w1');a.buildings.station=true;b.buildings.station=true;
 const u=g.spawn(a,'train');assert.ok(g.route(u.id,a.id,b.id,'wood'));const initial=b.stock.wood,source=a.stock.wood;
 cycle(g);assert.ok(a.stock.wood<source);assert.ok(g.routes[0].cargo>0);for(let i=0;i<3;i++)cycle(g);assert.ok(b.stock.wood>initial);
 const p=g.city('w4'),q=g.city('w7');p.owner=q.owner='w';p.buildings.port=q.buildings.port=true;
 const ship=g.spawn(p,'ship');assert.ok(g.route(ship.id,p.id,q.id,'goods'));assert.equal(g.routes.length,2);
 assert.ok(g.stopRoute(ship.id));assert.equal(ship.route,null);
});
test('tank has nine cells; aircraft and air defenses follow separate domains',()=>{
 const g=new GrandGame(4),c=g.city('w0'),t=g.spawn(c,'tank'),aa=g.spawn(c,'aa'),plane=g.spawn(g.city('b0'),'fighter');
 assert.equal(footprint(t).length,9);assert.ok(!g.canStand(t,SIZE-1,SIZE-1));
 plane.x=aa.x;plane.y=aa.y;const hp=plane.hp;assert.ok(g.attack(aa.id,plane.id));assert.ok(plane.hp<hp);assert.equal(g.attack(aa.id,plane.id),false);
 assert.equal(g.attack(t.id,plane.id),false);assert.ok(g.canStand(plane,25000,25000));assert.equal(g.canStand(t,25000,25000),false);
});
test('transport can carry one trained troop and unload on land',()=>{
 const g=new GrandGame(7),c=g.city('w0'),p=g.spawn(c,'transport'),u=g.spawn(c,'infantry');u.x=p.x;u.y=p.y;
 assert.ok(g.load(p.id,u.id));assert.equal(u.carriedBy,p.id);assert.equal(g.move(u.id,u.x+1,u.y),false);assert.ok(g.move(p.id,p.x+1,p.y));assert.equal(u.x,p.x);
 cycle(g);assert.ok(g.unload(p.id,p.x,p.y));assert.equal(u.carriedBy,null);
});
test('save/restore preserves orders, inventories, routes and state; bot makes legal turn',()=>{
 const g=new GrandGame(12);g.build('w0','farm');cycle(g);const s=g.snapshot();assert.deepEqual(GrandGame.restore(s).snapshot(),s);
 g.endTurn();botTurn(g);assert.equal(g.turn,'w');assert.ok(g.cities.some(c=>c.owner==='b'&&c.queue.length));
});

test('exploration is private, expands with scouts, and persists',()=>{
 const g=new GrandGame(33),c=g.city('w0'),e=g.city('b0');
 assert.ok(g.known('w',c.x,c.y));assert.ok(!g.known('w',e.x,e.y));
 assert.ok(!g.known('b',c.x,c.y));assert.ok(!g.known('w',0,0));
 const initial=g.explored.w.size,scout=g.spawn(c,'recon');
 const x=scout.x+60,y=scout.y;assert.ok(g.move(scout.id,x,y));assert.ok(g.explored.w.size>initial);
 assert.ok(g.known('w',x+180,y));assert.ok(!g.known('b',x+180,y));
 assert.deepEqual(GrandGame.restore(g.snapshot()).snapshot(),g.snapshot());
 assert.ok(g.cities.length>90);
});
test('recon expedition advances in normal turns without teleport and remembers discoveries',()=>{
 const g=new GrandGame(33),u=g.spawn(g.city('w0'),'recon'),x=u.x,y=u.y;
 assert.ok(g.expedition(u.id,x-600,y));cycle(g);assert.ok(u.x<x&&u.x>=x-UNITS.recon.speed);assert.ok(u.order);
 const first=u.x;cycle(g);assert.ok(u.x<first);assert.ok(g.known('w',u.x,u.y));
 assert.equal(g.expedition(u.id,-1,y),false);
});
test('legacy 1024 save migrates coordinates, resources and bridges',()=>{
 const g=new GrandGame(33),s=g.snapshot();delete s.worldSize;delete s.explored;
 s.cities=s.cities.filter(c=>!c.id.startsWith('u'));for(const c of s.cities){c.x-=24488;c.y-=24488;}
 s.bridges=[512*1024+100];s.money.w=1234;
 const next=GrandGame.restore(s);assert.equal(next.city('w0').x,g.city('w0').x);assert.equal(next.money.w,1234);assert.ok(next.world.bridges.has((512+24488)*SIZE+100+24488));assert.ok(next.known('w',next.city('w0').x,next.city('w0').y));
});

test('chunk cache is lazy and bounded; bridge changes bypass cache',()=>{
 const g=new GrandGame(33),w=g.world;
 assert.equal(w.cache.stats().chunks,0);
 const t=w.terrain(100,100);assert.equal(w.terrain(100,100),t);assert.equal(w.cache.stats().generated,1);
 for(let i=0;i<60;i++)w.terrain(i*128,100);
 assert.ok(w.cache.stats().chunks<=32);assert.ok(w.cache.stats().bytes<=524288);
 w.bridges.add(100*SIZE+100);assert.equal(w.terrain(100,100),'coast');w.bridges.delete(100*SIZE+100);assert.equal(w.terrain(100,100),t);
});
test('regional control follows city ownership and river remains unowned',()=>{
 const g=new GrandGame(1),c=g.city('w0');
 assert.equal(g.world.details(c.x,c.y).owner,'w');assert.equal(g.world.details(c.x,c.y).region,c.id);
 c.owner='b';assert.equal(g.world.details(c.x,c.y).owner,'b');
 const r=g.world.details(25000,25000);assert.equal(r.owner,null);assert.equal(r.passable,false);
});
test('mobilization consumes a real reserve and reduces productive workforce',()=>{
 const g=new GrandGame(2),c=g.city('w0');c.buildings.barracks=true;c.buildings.factory=true;
 const initial=g.population(c.id),goods=c.stock.goods;
 assert.ok(g.train(c.id,'recruit'));const next=g.population(c.id);
 assert.equal(next.mobilized,8);assert.equal(next.workers,initial.workers-8);assert.equal(next.reserve,initial.reserve-8);
 cycle(g);assert.equal(g.units[0].personnel,8);assert.ok(c.stock.goods<goods+12);
 c.demography.mobilized=g.population(c.id).adult;assert.equal(g.canTrain(c.id,'recruit'),false);
});
test('trade, tax and deficit ledger affect cash and survive serialization',()=>{
 const g=new GrandGame(3),c=g.city('w0'),cash=g.money.w,wood=c.stock.wood;
 assert.ok(g.marketBuy(c.id,'wood',10));assert.equal(c.stock.wood,wood+10);assert.ok(g.money.w<cash);
 assert.ok(g.marketSell(c.id,'wood',10));assert.equal(c.stock.wood,wood);
 assert.ok(g.setTax(10));assert.equal(g.setTax(99),false);assert.equal(g.finance.tax.w,10);
 g.money.w=0;for(let i=0;i<20;i++)g.spawn(c,'train');
 cycle(g);assert.ok(g.finance.debt.w>0);assert.ok(g.finance.ledger.w.some(e=>e.kind==='upkeep'));
 const s=g.snapshot();assert.equal(s.schema,4);assert.deepEqual(GrandGame.restore(s).snapshot(),s);
});

test('research uses money, advances by owned turns and persists completed technology',()=>{
 const g=new GrandGame(14),cash=g.money.w;
 assert.ok(g.startResearch('agriculture'));assert.equal(g.money.w,cash-140);assert.equal(g.startResearch('industry'),false);
 cycle(g);cycle(g);assert.equal(g.nations.w.research.left,1);cycle(g);
 assert.ok(g.nations.w.tech.includes('agriculture'));assert.equal(g.nations.w.research,null);
 assert.equal(g.startResearch('agriculture'),false);assert.equal(g.startResearch('energy'),false);
 assert.deepEqual(GrandGame.restore(g.snapshot()).snapshot(),g.snapshot());
});
test('policy consumes political capital and changes economic output',()=>{
 const a=new GrandGame(14),b=new GrandGame(14);assert.ok(a.setPolicy('civil'));assert.equal(a.nations.w.political,20);
 assert.equal(a.setPolicy('civil'),false);cycle(a);cycle(b);assert.ok(a.last.w.revenue>b.last.w.revenue);assert.equal(a.nations.w.political,24);
});
test('industry consumes finite energy and materials, records wear, repairs and stops without input',()=>{
 const g=new GrandGame(14),c=g.city('w0');c.buildings.power=true;c.buildings.steel=true;c.buildings.workshops=true;
 cycle(g);assert.ok(c.industry.power.output>0);assert.ok(c.industry.steel.output>0);assert.ok(c.industry.workshops.output>0);assert.ok(c.industry.workshops.wear>0);
 const cash=g.money.w;assert.ok(g.repairIndustry(c.id,'workshops'));assert.equal(g.money.w,cash-35);assert.equal(c.industry.workshops.wear,0);
 c.stock.energy=0;c.stock.wood=0;c.stock.steel=0;cycle(g);assert.equal(c.industry.workshops.output,0);
 assert.match(c.industry.workshops.reason,/Нет сырья/);
});

test('mutually accepted treaties prohibit attacks and expire normally',()=>{
 const g=new GrandGame(14),a=g.spawn(g.city('w0'),'aa'),b=g.spawn(g.city('b0'),'fighter');b.x=a.x;b.y=a.y;
 assert.ok(g.proposeTreaty('truce'));assert.equal(g.nations.w.political,30);assert.equal(g.replyTreaty(true),false);
 g.endTurn();assert.ok(g.replyTreaty(true));assert.equal(g.diplomacy.status,'truce');g.endTurn();
 assert.equal(g.attack(a.id,b.id),false);assert.equal(g.declareWar(),false);
 const end=g.diplomacy.until;while(g.round<end)cycle(g);assert.equal(g.diplomacy.status,'war');assert.ok(g.attack(a.id,b.id));
});
test('peace and bilateral trade require agreement and preserve money and stock',()=>{
 const g=new GrandGame(15);assert.ok(g.proposeTreaty('peace'));g.endTurn();assert.ok(g.replyTreaty(true));g.endTurn();
 assert.ok(g.offerTrade('w0','b0','wood',10));assert.equal(g.answerTrade(true),false);g.endTurn();
 const a=g.city('w0'),b=g.city('b0'),cash=g.money.w+g.money.b,wood=a.stock.wood+b.stock.wood,before=b.stock.wood;
 assert.ok(g.answerTrade(true));assert.equal(b.stock.wood,before+10);assert.equal(a.stock.wood+b.stock.wood,wood);assert.equal(g.money.w+g.money.b,cash);
 assert.equal(g.diplomacy.trade,null);assert.ok(g.declareWar());assert.equal(g.diplomacy.status,'war');
 assert.deepEqual(GrandGame.restore(g.snapshot()).snapshot(),g.snapshot());
});
test('training presets reserve additional time and money; rest restores readiness',()=>{
 const g=new GrandGame(22),c=g.city('w0');c.buildings.barracks=true;c.buildings.academy=true;
 assert.ok(g.train(c.id,'recruit'));cycle(g);const u=g.units[0];
 assert.ok(g.train(c.id,'infantry',u.id,'guard'));assert.equal(c.queue[0].left,3);
 cycle(g);cycle(g);assert.equal(u.kind,'recruit');cycle(g);assert.equal(u.kind,'infantry');assert.equal(u.template,'guard');assert.ok(u.readiness>=85);
 u.readiness=40;u.hp=35;c.stock.goods=50;assert.ok(g.restUnit(u.id));assert.equal(g.move(u.id,u.x+1,u.y),false);cycle(g);assert.ok(u.readiness>40);assert.ok(u.hp>35);
 assert.deepEqual(GrandGame.restore(g.snapshot()).snapshot(),g.snapshot());
});
