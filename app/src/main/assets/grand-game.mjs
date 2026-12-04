import {TEMPLATES,relations,atWar,propose,reply,declare,offerTrade,answerTrade,diplomacyTick,initUnit,rest,unitTick,gameStrength} from './civil-diplomacy.mjs';
import {RESEARCH,POLICIES,INDUSTRIES,nationState,normalizeCity,research,policy,nationTick,industryTick,maintain} from './civil-nation.mjs';
import {ChunkCache,TerritorySystem,tileDetails} from './civil-world.mjs';
import {initCity,workforce,personnel,reserve,release,productivity,updatePopulation,financeState,recordFinance,settle,POP_CONFIG} from './civil-population.mjs';
// Fictional grand-strategy world. Coordinates are abstract game cells.
export const SIZE=50000,START=2400,CHUNK=32;
const SHIFT=(SIZE-1024)/2;
const CHUNKS=Math.ceil(SIZE/CHUNK);
const chunkKey=(x,y)=>Math.floor(y/CHUNK)*CHUNKS+Math.floor(x/CHUNK);
export const OTHER=s=>s==='w'?'b':'w';
export const TERRAIN={plain:'Равнина',forest:'Лес',hill:'Холмы',rock:'Горы',swamp:'Болото',water:'Река',coast:'Берег',dense:'Густой лес',desert:'Пустыня',lake:'Озеро',field:'Поле',urban:'Городская застройка'};
export const BUILDINGS={
 ...INDUSTRIES,
 farm:{name:'Ферма',cost:140,time:2,upkeep:4},
 lumber:{name:'Лесопилка',cost:170,time:2,upkeep:5},
 mine:{name:'Шахта',cost:220,time:3,upkeep:8},
 factory:{name:'Завод',cost:420,time:3,upkeep:14},
 barracks:{name:'Казарма',cost:180,time:2,upkeep:6},
 academy:{name:'Учебный центр',cost:240,time:3,upkeep:9},
 station:{name:'Ж/д станция',cost:260,time:2,upkeep:8},
 port:{name:'Порт',cost:300,time:3,upkeep:10},
 airfield:{name:'Аэродром',cost:440,time:3,upkeep:16},
 depot:{name:'Склад',cost:160,time:2,upkeep:5}
};
export const UNITS={
 recruit:{name:'Новобранец',cost:65,time:1,building:'barracks',domain:'land',speed:9,hp:30,attack:4,range:1,upkeep:2,supply:1},
 infantry:{name:'Пехота',cost:90,time:2,building:'academy',domain:'land',speed:12,hp:65,attack:15,range:2,upkeep:4,supply:2,training:true},
 engineer:{name:'Инженеры',cost:120,time:2,building:'academy',domain:'land',speed:12,hp:55,attack:7,range:1,upkeep:5,supply:2,training:true},
 tank:{name:'Танк 3×3',cost:360,time:3,building:'factory',domain:'land',speed:18,hp:150,attack:34,range:4,upkeep:14,supply:5,size:3},
 aa:{name:'ПВО',cost:270,time:3,building:'factory',domain:'land',speed:12,hp:85,attack:30,range:6,upkeep:10,supply:3,airOnly:true},
 drone:{name:'Дрон',cost:120,time:2,building:'airfield',domain:'air',speed:42,hp:25,attack:8,range:3,upkeep:5,supply:1},
 fighter:{name:'Истребитель',cost:430,time:3,building:'airfield',domain:'air',speed:90,hp:85,attack:32,range:5,upkeep:18,supply:5},
 bomber:{name:'Бомбардировщик',cost:520,time:4,building:'airfield',domain:'air',speed:64,hp:95,attack:42,range:4,upkeep:22,supply:7},
 helicopter:{name:'Вертолёт',cost:290,time:3,building:'airfield',domain:'air',speed:48,hp:70,attack:21,range:3,upkeep:12,supply:4},
 transport:{name:'Транспортный самолёт',cost:330,time:3,building:'airfield',domain:'air',speed:72,hp:85,attack:0,range:0,upkeep:13,supply:3,carrier:true},
 recon:{name:'Разведывательный самолёт',cost:250,time:2,building:'airfield',domain:'air',speed:78,hp:55,attack:0,range:0,upkeep:9,supply:2},
 train:{name:'Грузовой поезд',cost:220,time:2,building:'station',domain:'rail',speed:50,hp:100,attack:0,range:0,upkeep:8,supply:0,capacity:45},
 ship:{name:'Грузовой корабль',cost:310,time:3,building:'port',domain:'sea',speed:38,hp:110,attack:0,range:0,upkeep:11,supply:0,capacity:70}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,y,s)=>{let n=Math.imul(x+17,374761393)^Math.imul(y+71,668265263)^s;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const key=(x,y)=>y*SIZE+x;
const valid=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<SIZE&&y<SIZE;
const sites=[
 ['capital','Аврора',128,512],['city','Сосновск',180,478],['city','Каменск',218,550],
 ['city','Речной',300,512],['port','Западная гавань',447,512],['city','Северный',340,335],['city','Южный',340,695],['port','Северная бухта',447,335],['port','Южная бухта',447,695]
];
export function createCities(seed=12345){
 const out=[];
 for(const side of ['w','b'])for(let i=0;i<sites.length;i++){
  const [kind,name,x,y]=sites[i];
  out.push({id:side+i,kind,name:side==='w'?name:['Нова','Берёзов','Горный','Озёрный','Восточная гавань','Полярный','Степной','Северный порт','Южный порт'][i],
   x:side==='w'?x+SHIFT:SIZE-1-(x+SHIFT),y:y+SHIFT,owner:i<3?side:null,home:side,pop:i===0?180:kind==='port'?65:85,
   buildings:{},queue:[],stock:{food: i<3?45:12,wood:i<3?35:8,ore:i<3?25:5,goods:i<3?20:3},hp:100});
 }
 // Nearby frontier towns make discovery meaningful in the first few rounds.
 for(const side of ['w','b'])for(let i=0;i<6;i++){
  const x=SHIFT-180-i*130-Math.floor(hash(i,2,seed)*70),y=SHIFT+512+(i%2?1:-1)*(320+Math.floor(i/2)*170);
  out.push({id:'uf'+side+i,kind:'city',name:'Форпост '+side.toUpperCase()+'-'+(i+1),x:side==='w'?x:SIZE-1-x,y,owner:null,home:side,pop:50,buildings:{},queue:[],stock:{food:12,wood:8,ore:5,goods:3},hp:100});
 }
 for(let gy=0;gy<10;gy++)for(let gx=0;gx<10;gx++){
  const x=gx*5000+600+Math.floor(hash(gx,gy,seed)*3800),y=gy*5000+600+Math.floor(hash(gy,gx,seed^123)*3800);
  if(Math.abs(x-SIZE/2)<500)continue;
  const id='u'+gx+'-'+gy;
  out.push({id,kind:'city',name:'Поселение '+(gy*10+gx+1),x,y,owner:null,home:x<SIZE/2?'w':'b',pop:45+Math.floor(hash(x,y,seed)*85),buildings:{},queue:[],stock:{food:12,wood:8,ore:5,goods:3},hp:100});
 }
 return out;
}
export class WorldMap{
 constructor(seed=12345){this.seed=seed;this.cities=createCities(seed);this.bridges=new Set();this.size=SIZE;this.indexCities();}
 indexCities(){this.territory=new TerritorySystem(this.cities,SIZE);this.cache=new ChunkCache(SIZE,(x,y)=>this.generate(x,y));this.cityBuckets=new Map();for(const c of this.cities){const k=chunkKey(c.x,c.y);if(!this.cityBuckets.has(k))this.cityBuckets.set(k,[]);this.cityBuckets.get(k).push(c);}}
 nearbyCities(x,y){const out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=Math.floor(x/CHUNK)+dx,b=Math.floor(y/CHUNK)+dy;if(a>=0&&b>=0&&a<CHUNKS&&b<CHUNKS)out.push(...(this.cityBuckets.get(b*CHUNKS+a)||[]));}return out;}
 terrain(x,y){if(this.bridges.has(key(x,y))&&valid(x,y))return 'coast';return this.cache.get(x,y);}
 details(x,y){return tileDetails(this,x,y);}
 generate(x,y){
  const ax=Math.min(x,SIZE-1-x);
  // A continuous sea separates the two continents. Ports have guaranteed shore.
  if(ax>=SHIFT+448)return 'water';
  for(const c of this.nearbyCities(x,y))if(Math.abs(c.x-x)<=3&&Math.abs(c.y-y)<=3)return c.kind==='port'?'coast':Math.abs(c.x-x)<=1&&Math.abs(c.y-y)<=1?'urban':'plain';
  if(ax>=SHIFT+440)return 'coast';
  const lx=ax-SHIFT,ly=y-SHIFT;
  const a=Math.sin(lx*.026+this.seed*.00013)+Math.cos(ly*.021)+Math.sin((lx+ly)*.038);
  const b=hash(Math.floor(ax/7),Math.floor(y/7),this.seed);
  if(a>2.05)return 'rock';
  if(a>1.25)return 'hill';
  if(a< -1.65)return 'swamp';
  if(Math.abs(ly)>1000&&a<-1.35&&b>.7)return 'lake';
  if(a>.6&&b<.13)return 'desert';
  if(b>.78||a<-.9)return 'dense';
  if(b>.43||a<-.65)return 'forest';
  if(b<.25)return 'field';
  return 'plain';
 }
}
export const footprint=(u,x=u.x,y=u.y)=>{const n=UNITS[u.kind].size||1,out=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)out.push({x:x+i,y:y+j});return out;};
const stockTotal=c=>Object.values(c.stock).reduce((a,b)=>a+b,0);
const own=(g,s)=>g.cities.filter(c=>c.owner===s);
const queueCost=(g,c,b)=>Math.round(BUILDINGS[b].cost*g.market.build/100);
export class GrandGame{
 constructor(seed=12345){
  this.world=new WorldMap(seed);this.cities=this.world.cities;this.seed=seed;this.units=[];this.routes=[];this.id=1;this.turn='w';this.round=1;
  this.money={w:START,b:START};this.market={build:100,food:100,goods:100};this.last={w:null,b:null};this.log=[];this.winner=null;this.explored={w:new Set(),b:new Set()};this.finance=financeState();this.nations=nationState();this.diplomacy=relations();for(const c of this.cities){initCity(c);normalizeCity(c);}this.revealOwned('w');this.revealOwned('b');
 }
 reveal(side,x,y,radius){
  const set=this.explored[side];if(!set)return;
  for(let cy=Math.max(0,Math.floor((y-radius)/CHUNK));cy<=Math.min(CHUNKS-1,Math.floor((y+radius)/CHUNK));cy++)for(let cx=Math.max(0,Math.floor((x-radius)/CHUNK));cx<=Math.min(CHUNKS-1,Math.floor((x+radius)/CHUNK));cx++){const px=cx*CHUNK+CHUNK/2,py=cy*CHUNK+CHUNK/2;if(Math.hypot(px-x,py-y)<=radius+CHUNK*.72)set.add(cy*CHUNKS+cx);}
 }
 revealOwned(side){for(const c of own(this,side))this.reveal(side,c.x,c.y,112);for(const u of this.units.filter(u=>u.side===side&&!u.carriedBy))this.reveal(side,u.x,u.y,this.scoutRadius(u));}
 scoutRadius(u){return u.kind==='recon'?256:u.kind==='drone'?160:UNITS[u.kind].domain==='air'?112:48;}
 known(side,x,y){return valid(x,y)&&!!this.explored[side]?.has(chunkKey(x,y));}
 visible(side,x,y){return this.cities.some(c=>c.owner===side&&dist(c,{x,y})<=112)||this.units.some(u=>u.side===side&&!u.carriedBy&&dist(u,{x,y})<=this.scoutRadius(u));}
 proposeTreaty(k){return propose(this,k);}
 replyTreaty(accept){return reply(this,accept);}
 declareWar(){return declare(this);}
 offerTrade(from,to,resource,amount){return offerTrade(this,from,to,resource,amount);}
 answerTrade(accept){return answerTrade(this,accept);}
 restUnit(id){return rest(this,id);}
 startResearch(k){return research(this,k);}
 setPolicy(k){return policy(this,k);}
 repairIndustry(id,k){return maintain(this,id,k);}
 population(id){const c=this.city(id);return c?workforce(c):null;}
 setTax(rate){if(this.winner||!Number.isInteger(rate)||rate<POP_CONFIG.taxMin||rate>POP_CONFIG.taxMax)return false;this.finance.tax[this.turn]=rate;return true;}
 financeRecord(kind,amount){recordFinance(this.finance,this.turn,this.round,kind,amount);}
 city(id){return this.cities.find(c=>c.id===id);}
 unit(id){return this.units.find(u=>u.id===id);}
 note(s){this.log.push(s);if(this.log.length>150)this.log.shift();}
 validCity(id){const c=this.city(id);return c?.owner===this.turn?c:null;}
 quoteBuild(b){return BUILDINGS[b]?Math.round(BUILDINGS[b].cost*this.market.build/100):Infinity;}
 quoteUnit(k,template='standard'){return UNITS[k]&&TEMPLATES[template]?Math.round((UNITS[k].cost+(UNITS[k].training?TEMPLATES[template].cost:0))*this.market.goods/100):Infinity;}
 canBuild(id,b){
  const c=this.validCity(id),d=BUILDINGS[b];
  return !!(!this.winner&&c&&d&&!c.occupation&&!c.buildings[b]&&!c.queue.some(q=>q.kind==='build'&&q.type===b)&&c.queue.length<5&&this.money[this.turn]>=this.quoteBuild(b)&&(b!=='port'||c.kind==='port'));
 }
 build(id,b){
  if(!this.canBuild(id,b))return false;
  const c=this.city(id),cost=this.quoteBuild(b);this.money[this.turn]-=cost;this.financeRecord('construction',-cost);
  c.queue.push({kind:'build',type:b,left:BUILDINGS[b].time});this.note(c.name+': строительство '+BUILDINGS[b].name);return true;
 }
 canTrain(id,k,recruitId=null,template='standard'){
  const c=this.validCity(id),d=UNITS[k],u=this.unit(recruitId);
  return !!(!this.winner&&c&&d&&Object.hasOwn(TEMPLATES,template)&&(d.training||template==='standard')&&!c.occupation&&c.buildings[d.building]&&c.queue.length<5&&this.money[this.turn]>=this.quoteUnit(k,template)&&workforce(c).reserve>=personnel(k,d)&&(!d.training||(u&&u.side===this.turn&&u.kind==='recruit'&&!u.carriedBy&&dist(u,c)<=3&&!u.training)));
 }
 train(id,k,recruitId=null,template='standard'){
  if(!this.canTrain(id,k,recruitId,template))return false;
  const c=this.city(id),n=personnel(k,UNITS[k]),cost=this.quoteUnit(k,template);if(!reserve(c,n))return false;this.money[this.turn]-=cost;this.financeRecord('recruitment',-cost);
  if(UNITS[k].training)this.unit(recruitId).training=true;
  c.queue.push({kind:'unit',type:k,left:UNITS[k].time+(UNITS[k].training?TEMPLATES[template].turns:0),template,recruitId:UNITS[k].training?recruitId:null,personnel:n});
  this.note(c.name+': подготовка '+UNITS[k].name);return true;
 }
 occupancy(x,y,ignore=null,domain='land'){
  return this.units.some(u=>!u.carriedBy&&u.id!==ignore&&UNITS[u.kind].domain!=='rail'&&UNITS[u.kind].domain===domain&&footprint(u).some(p=>p.x===x&&p.y===y));
 }
 canStand(u,x,y){
  const d=UNITS[u.kind];
  return footprint(u,x,y).every(p=>valid(p.x,p.y)&&!this.occupancy(p.x,p.y,u.id,d.domain)&&
   (d.domain==='air'||d.domain==='rail'||(d.domain==='sea'?this.world.terrain(p.x,p.y)==='water':!['water','lake','rock','swamp'].includes(this.world.terrain(p.x,p.y)))));
 }
 spawn(c,k,people=0){
  const d=UNITS[k],u={id:this.id,kind:k,side:c.owner,x:c.x,y:c.y,hp:d.hp,moved:false,acted:false,training:false,route:null,order:null,personnel:people,homeCity:c.id};initUnit(u);
  // Rails and ships are abstract transport fleet assets assigned to routes.
  if(d.domain==='rail'||d.domain==='sea'){this.id++;this.units.push(u);return u;}
  for(let r=1;r<=8;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
   if(this.canStand(u,c.x+dx,c.y+dy)){u.x=c.x+dx;u.y=c.y+dy;this.id++;this.units.push(u);return u;}
  }
  return null;
 }
 move(id,x,y){
  const u=this.unit(id);if(this.winner||!u||u.side!==this.turn||u.moved||u.training||u.carriedBy||!valid(x,y)||['rail','sea'].includes(UNITS[u.kind].domain)||!this.canStand(u,x,y))return false;
  if(x===u.x&&y===u.y)return false;
  // Bounded path search within the movement allowance; no obstacle jumping.
  const d=UNITS[u.kind],speed=Math.max(1,Math.floor(d.speed*(u.supplied===false?.5:1)));
  if(dist(u,{x,y})>speed)return false;
  if(d.domain!=='air'){
   const q=[{x:u.x,y:u.y,n:0}],seen=new Set([key(u.x,u.y)]);let found=false;
   for(let j=0;j<q.length;j++){
    const p=q[j];if(p.x===x&&p.y===y){found=true;break;}if(p.n>=speed)continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const a=p.x+dx,b=p.y+dy,k=key(a,b);if(!valid(a,b)||seen.has(k)||!this.canStand(u,a,b))continue;
     seen.add(k);q.push({x:a,y:b,n:p.n+1});
    }
   }
   if(!found)return false;
  }
  const ox=u.x,oy=u.y;u.x=x;u.y=y;u.moved=true;const steps=Math.max(1,Math.ceil(dist({x:ox,y:oy},u)/CHUNK));for(let j=0;j<=steps;j++)this.reveal(u.side,Math.round(ox+(x-ox)*j/steps),Math.round(oy+(y-oy)*j/steps),this.scoutRadius(u));for(const v of this.units.filter(v=>v.carriedBy===u.id)){v.x=x;v.y=y;}u.order=null;return true;
 }
 expedition(id,x,y){
  const u=this.unit(id);if(this.winner||!u||u.side!==this.turn||u.kind!=='recon'||u.training||!valid(x,y))return false;
  u.order={x,y};return true;
 }
 advanceExpedition(u){
  const dest=u.order;if(!dest||u.moved||u.kind!=='recon')return;
  const speed=Math.max(1,Math.floor(UNITS[u.kind].speed*(u.supplied===false?.5:1)));
  const x=u.x+clamp(dest.x-u.x,-speed,speed),y=u.y+clamp(dest.y-u.y,-speed,speed);
  if(this.move(u.id,x,y)){if(x!==dest.x||y!==dest.y)u.order=dest;}else if(x===u.x&&y===u.y)u.order=null;
 }
 bridge(id,x,y){
  const u=this.unit(id);
  if(this.winner||!u||u.side!==this.turn||u.kind!=='engineer'||u.acted||!valid(x,y)||dist(u,{x,y})>1||!['swamp','water'].includes(this.world.terrain(x,y))||this.money[this.turn]<45)return false;
  this.money[this.turn]-=45;this.financeRecord('construction',-45);this.world.bridges.add(key(x,y));u.acted=true;return true;
 }
 attack(id,target){
  const u=this.unit(id),v=this.unit(target);if(!atWar(this)||!u||!v||u.side!==this.turn||v.side===u.side||u.acted||u.training||u.carriedBy||v.carriedBy||this.winner)return false;
  const a=UNITS[u.kind],b=UNITS[v.kind];if(!a.attack||dist(u,v)>a.range||a.airOnly&&b.domain!=='air'||b.domain==='air'&&!['air','aa'].includes(a.domain)&&u.kind!=='aa')return false;
  v.hp-=Math.max(1,Math.round(a.attack*(u.supplied===false?.5:1)*gameStrength(u)));u.acted=true;u.experience=Math.min(100,u.experience+5);initUnit(v);v.experience=Math.min(100,v.experience+2);
  if(v.hp<=0){for(const lost of this.units.filter(t=>t.id===v.id||t.carriedBy===v.id)){const home=this.city(lost.homeCity);release(home,lost.personnel);if(home)home.pop=Math.max(0,home.pop-(lost.personnel||0));}this.units=this.units.filter(t=>t.id!==v.id&&t.carriedBy!==v.id);this.routes=this.routes.filter(r=>r.unit!==v.id);this.note(UNITS[v.kind].name+' выбыл из игры');}
  return true;
 }
 load(id,passenger){
  const u=this.unit(id),v=this.unit(passenger);
  if(this.winner||!u||!v||u.kind!=='transport'||u.side!==this.turn||v.side!==u.side||u.acted||v.training||v.carriedBy||UNITS[v.kind].domain!=='land'||UNITS[v.kind].size||dist(u,v)>2||this.units.some(w=>w.carriedBy===id))return false;
  v.carriedBy=id;v.x=u.x;v.y=u.y;u.acted=true;return true;
 }
 unload(id,x,y){
  const u=this.unit(id),v=this.units.find(v=>v.carriedBy===id);
  if(this.winner||!u||!v||u.side!==this.turn||u.acted||dist(u,{x,y})>2||!this.canStand(v,x,y))return false;
  v.carriedBy=null;v.x=x;v.y=y;v.moved=true;v.acted=true;u.acted=true;return true;
 }
 capture(id,cityId){
  const u=this.unit(id),c=this.city(cityId);
  if(this.winner||!u||!c||u.side!==this.turn||u.acted||u.training||u.carriedBy||UNITS[u.kind].domain!=='land'||u.kind==='recruit'||c.owner===u.side||(c.owner&&!atWar(this))||dist(u,c)>2||this.units.some(v=>v.side===OTHER(u.side)&&!v.carriedBy&&UNITS[v.kind].domain==='land'&&dist(v,c)<=3))return false;
  for(const q of c.queue){release(c,q.personnel);if(q.recruitId!==null&&q.recruitId!==undefined){const trainee=this.unit(q.recruitId);if(trainee)trainee.training=false;}}
  c.owner=u.side;c.occupation=3;c.queue=[];u.acted=true;for(const r of this.routes.filter(r=>r.from===c.id||r.to===c.id)){const v=this.unit(r.unit);if(v)v.route=null;}this.routes=this.routes.filter(r=>r.from!==c.id&&r.to!==c.id);this.note('Занят город '+c.name);
  if(c.kind==='capital'&&c.home!==u.side)this.winner=u.side;return true;
 }
 route(id,from,to,resource='goods'){
  const u=this.unit(id),a=this.validCity(from),b=this.validCity(to),d=u&&UNITS[u.kind];
  if(this.winner||!u||u.side!==this.turn||!a||!b||a===b||!['food','wood','ore','goods','steel','energy'].includes(resource)||!d.capacity||u.route!==null)return false;
  const sea=d.domain==='sea',facility=sea?'port':'station';
  if(!a.buildings[facility]||!b.buildings[facility]||u.x!==a.x||u.y!==a.y||(!sea&&a.home!==b.home))return false;
  const r={id:this.id++,unit:u.id,from,to,resource,left:0,cargo:0};
  this.routes.push(r);u.route=r.id;return true;
 }
 stopRoute(id){
  const u=this.unit(id);if(!u||u.side!==this.turn||u.route===null)return false;
  this.routes=this.routes.filter(r=>r.id!==u.route);u.route=null;return true;
 }
 marketSell(id,resource,amount=10){
  const c=this.validCity(id);if(this.winner||!c||!['food','wood','ore','goods','steel','energy'].includes(resource)||!Number.isInteger(amount)||amount<1||amount>50||c.stock[resource]<amount)return false;
  const p=resource==='food'?this.market.food:resource==='goods'?this.market.goods:Math.round((this.market.build+this.market.goods)/2);
  c.stock[resource]-=amount;const gain=Math.floor(amount*p/100*2);this.money[this.turn]+=gain;this.financeRecord('trade',gain);return true;
 }
 marketBuy(id,resource,amount=10){const c=this.validCity(id);if(this.winner||!c||!['food','wood','ore','goods','steel','energy'].includes(resource)||!Number.isInteger(amount)||amount<1||amount>50||c.stock[resource]+amount>(c.buildings.depot?350:140))return false;const p=resource==='food'?this.market.food:resource==='goods'?this.market.goods:Math.round((this.market.build+this.market.goods)/2);const cost=Math.ceil(amount*p/100*3);if(this.money[this.turn]<cost)return false;this.money[this.turn]-=cost;c.stock[resource]+=amount;this.financeRecord('trade',-cost);return true;}
 // Turn simulation: fluctuating market, finite inventories, consumption,
 // maintenance, sequential construction queues and cargo in transit.
 endTurn(){
  if(this.winner)return false;const side=this.turn;
  let revenue=0,expenses=0,production=0;const nation=this.nations[side],p=POLICIES[nation.policy],tech=nation.tech;
  for(const u of this.units.filter(u=>u.side===side&&u.order))this.advanceExpedition(u);
  for(const c of own(this,side)){
   const output=productivity(c)*(c.occupation?.5:1)*p.output;const tax=Math.floor(c.pop*this.finance.tax[side]/100*output*p.tax*(tech.includes('administration')?1.1:1)*(.8+hash(c.x,this.round,this.seed)*.4));revenue+=tax;
   const b=c.buildings,foodUse=Math.ceil(c.pop/35);
   c.stock.food+=b.farm?Math.floor(18*output*(tech.includes('agriculture')?1.3:1)):2;c.stock.wood+=b.lumber?Math.floor(12*output):0;c.stock.ore+=b.mine?Math.floor(10*output):0;
   if(b.factory&&c.stock.ore>=4&&c.stock.wood>=2&&output>0){c.stock.ore-=4;c.stock.wood-=2;const n=Math.floor(12*output*(tech.includes('industry')?1.25:1));c.stock.goods+=n;production+=n;}
   production+=industryTick(c,workforce(c).workers,output,tech);
   const food=Math.min(c.stock.food,foodUse);c.stock.food-=food;c.pop=clamp(c.pop+(food===foodUse?1:-2),25,300);updatePopulation(c,food===foodUse);if(tech.includes('education'))c.demography.wellbeing=Math.min(100,c.demography.wellbeing+1);if(c.occupation)c.occupation--;if(this.finance.tax[side]>25)c.demography.wellbeing=Math.max(20,c.demography.wellbeing-2);
   for(const k of Object.keys(b))expenses+=BUILDINGS[k].upkeep;
   const q=c.queue[0];
   if(q){q.left=Math.max(0,q.left-1);if(q.left===0){
    if(q.kind==='build'){c.buildings[q.type]=true;c.queue.shift();this.note(c.name+': готово '+BUILDINGS[q.type].name);}
    else if(q.recruitId!==null){const u=this.unit(q.recruitId);if(u){u.kind=q.type;u.hp=UNITS[q.type].hp;u.training=false;u.template=q.template||'standard';u.readiness=TEMPLATES[u.template].readiness;}c.queue.shift();}
    else if(this.spawn(c,q.type,q.personnel||0)){c.queue.shift();this.note(c.name+': готово '+UNITS[q.type].name);}
   }}
   const cap=b.depot?350:140;for(const k of Object.keys(c.stock))c.stock[k]=Math.min(cap,c.stock[k]);
  }
  for(const r of this.routes.slice()){
   const u=this.unit(r.unit),a=this.city(r.from),b=this.city(r.to);
   if(!u||u.side!==side)continue;
   if(a.owner!==side||b.owner!==side){u.route=null;this.routes=this.routes.filter(v=>v.id!==r.id);continue;}
   if(r.left>0){r.left--;if(r.left===0){b.stock[r.resource]=Math.min(b.buildings.depot?350:140,b.stock[r.resource]+r.cargo);r.cargo=0;}}
   else{r.cargo=Math.min(UNITS[u.kind].capacity,a.stock[r.resource]);a.stock[r.resource]-=r.cargo;if(r.cargo)r.left=Math.max(1,Math.ceil(dist(a,b)/UNITS[u.kind].speed));}
  }
  for(const u of this.units.filter(u=>u.side===side)){
   const d=UNITS[u.kind];expenses+=Math.ceil(d.upkeep*p.upkeep);
   const c=own(this,side).filter(c=>dist(c,u)<=((c.buildings.depot?70:35)*(tech.includes('logistics')?1.5:1))).sort((a,b)=>dist(a,u)-dist(b,u))[0];
   u.supplied=d.supply===0||!!(c&&c.stock.goods>=d.supply);
   if(c&&u.supplied)c.stock.goods-=d.supply;
   unitTick(u,d.hp);u.moved=false;u.acted=false;
  }
  const result=settle(this.finance,side,this.money[side],revenue,expenses);this.money[side]=result.cash;recordFinance(this.finance,side,this.round,'tax',revenue);recordFinance(this.finance,side,this.round,'upkeep',-expenses);if(result.interest)recordFinance(this.finance,side,this.round,'interest',-result.interest);if(result.repaid)recordFinance(this.finance,side,this.round,'repayment',-result.repaid);if(result.deficit>0)for(const u of this.units.filter(u=>u.side===side&&UNITS[u.kind].supply>0))u.supplied=false;this.last[side]={revenue,expenses,production,deficit:result.deficit,interest:result.interest,repaid:result.repaid};
  nationTick(this,side);this.revealOwned(side);this.turn=OTHER(side);if(this.turn==='w'){
   this.round++;diplomacyTick(this);
   this.market={build:80+Math.floor(hash(this.round,1,this.seed)*46),food:75+Math.floor(hash(this.round,2,this.seed)*61),goods:85+Math.floor(hash(this.round,3,this.seed)*41)};
  }
  return true;
 }
 snapshot(){return {schema:4,diplomacy:structuredClone(this.diplomacy),nations:structuredClone(this.nations),finance:structuredClone(this.finance),worldSize:SIZE,explored:{w:[...this.explored.w],b:[...this.explored.b]},seed:this.seed,cities:structuredClone(this.cities),units:structuredClone(this.units),routes:structuredClone(this.routes),bridges:[...this.world.bridges],id:this.id,turn:this.turn,round:this.round,money:{...this.money},market:{...this.market},last:structuredClone(this.last),log:this.log.slice(),winner:this.winner};}
 static restore(s){
  const g=new GrandGame(s.seed);for(const k of ['cities','units','routes','id','turn','round','money','market','last','log','winner'])g[k]=structuredClone(s[k]);
  if(s.worldSize!==SIZE){
   for(const c of g.cities){c.x+=SHIFT;c.y+=SHIFT;}
   for(const u of g.units){u.x+=SHIFT;u.y+=SHIFT;}
   g.cities.push(...createCities(g.seed).filter(c=>c.id.startsWith('u')));
   g.world.bridges=new Set(s.bridges.map(k=>key(k%1024+SHIFT,Math.floor(k/1024)+SHIFT)));
  }else g.world.bridges=new Set(s.bridges);
  g.finance=s.finance?structuredClone(s.finance):financeState();g.nations=s.nations?structuredClone(s.nations):nationState();g.diplomacy=s.diplomacy?structuredClone(s.diplomacy):relations();for(const u of g.units)initUnit(u);for(const c of g.cities){initCity(c);normalizeCity(c);}g.world.cities=g.cities;g.world.indexCities();
  g.explored={w:new Set(s.explored?.w||[]),b:new Set(s.explored?.b||[])};
  if(!s.explored){g.revealOwned('w');g.revealOwned('b');}return g;
 }
}
// Simple offline campaign opponent, using only the public game actions.
export function botTurn(g){
 const s=g.turn,cs=own(g,s);const n=g.nations[s];if(g.diplomacy.proposal?.from===OTHER(s))g.replyTreaty(n.stability<65||g.money[s]<900||g.diplomacy.proposal.kind==='truce');if(g.diplomacy.trade?.from===OTHER(s)){if(!g.answerTrade(g.money[s]>700))g.answerTrade(false);}if(!n.research&&g.money[s]>650){const k=['agriculture','industry','logistics','education','administration','energy'].find(k=>!n.tech.includes(k));if(k)g.startResearch(k);}
 for(const c of cs){
  if(g.money[s]<400)for(const r of ['goods','wood','ore'])if(c.stock[r]>=35)g.marketSell(c.id,r,15);
  if(c.queue.length)continue;
  const plan=['farm','barracks','academy','lumber','mine','factory','airfield','station','depot',...(c.kind==='port'?['port']:[])];
  const b=plan.find(b=>!c.buildings[b]);if(b&&g.build(c.id,b))continue;
  const recruit=g.units.find(u=>u.side===s&&u.kind==='recruit'&&!u.carriedBy&&dist(u,c)<=3&&!u.training);
  if(recruit&&g.train(c.id,'infantry',recruit.id))continue;
  const troops=g.units.filter(u=>u.side===s);
  if(troops.length>=45)continue;
  const count=k=>troops.filter(u=>u.kind===k).length;
  const options=[];
  if(c.buildings.station&&count('train')<2)options.push('train');
  if(c.buildings.port&&count('ship')<2)options.push('ship');
  if(c.buildings.airfield){
   if(count('transport')<2)options.push('transport');
   if(count('fighter')<2)options.push('fighter');
   if(count('drone')<3)options.push('drone');
  }
  if(c.buildings.factory){if(count('aa')<2)options.push('aa');if(count('tank')<4)options.push('tank');}
  options.push('recruit');
  for(const k of options)if(g.train(c.id,k))break;
 }
 for(const u of g.units.filter(u=>u.side===s&&!u.training&&!u.carriedBy)){
  if(g.winner)break;
  const d=UNITS[u.kind];if(u.readiness<45&&u.supplied!==false&&g.restUnit(u.id))continue;
  if(d.capacity){
   if(!u.route){const from=cs.find(c=>c.x===u.x&&c.y===u.y),facility=u.kind==='ship'?'port':'station';
    const to=cs.find(c=>c!==from&&c.buildings[facility]&&(u.kind==='ship'||c.home===from?.home));
    if(from&&to)g.route(u.id,from.id,to.id,'goods');
   }continue;
  }
  const enemy=g.units.find(v=>v.side!==s&&!v.carriedBy&&dist(u,v)<=d.range);if(enemy&&g.attack(u.id,enemy.id))continue;
  const cities=g.cities.filter(c=>c.owner!==s&&c.home===s&&g.known(s,c.x,c.y)).sort((a,b)=>dist(u,a)-dist(u,b));
  const c=cities[0];if(!c||u.kind==='recruit')continue;
  if(g.capture(u.id,c.id))continue;
  const speed=d.speed;
  for(const n of [speed,Math.floor(speed/2),1]){
   const x=u.x+clamp(c.x-u.x,-n,n),y=u.y+clamp(c.y-u.y,-n,n);
   if(g.move(u.id,x,y)||g.move(u.id,x,u.y)||g.move(u.id,u.x,y))break;
  }
 }
 if(!g.winner)g.endTurn();
}
