// Standalone turn-based fictional strategy. No teleportation.
import {TYPES,initialBoard,isRoyal,opposite,pseudo,SIZE} from './meme-game.mjs';
export const N=SIZE,CELLS=N*N;
export const COST={bridge:35,worker:45,recruit:65,cat:110,frog:75,capy:85,tank:240,plane:300,bomb:380};
export const xy=i=>[i%N,Math.floor(i/N)];
export const cell=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<N&&y<N?y*N+x:-1;
export const label=i=>'abcdefghijklmnop'[i%N]+(N-Math.floor(i/N));
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],around=[...dirs,[1,1],[1,-1],[-1,1],[-1,-1]];
const distance=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
const RECRUITS={recruit:'x',cat:'c',frog:'f',capy:'a'};
export const KINDS={worker:'Рабочий',tank:'Танк 3×3',plane:'Самолёт'};
export const name=u=>KINDS[u.kind]||TYPES[u.kind]?.name||u.kind;
export const royal=u=>u&&isRoyal(u.side+u.kind);
const value=u=>royal(u)?10000:({worker:45,tank:240,plane:300}[u.kind]??65);
export function footprint(u,at=u.at){
 if(u.kind!=='tank')return at>=0&&at<CELLS?[at]:[];
 const [x,y]=xy(at),a=[];for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++){const i=cell(x+dx,y+dy);if(i<0)return [];a.push(i);}return a;
}
export function generateMap(rng=Math.random){
 const m=Array(CELLS).fill('plain');
 const set=(x,y,t)=>{m[cell(x,y)]=t;m[cell(x,N-1-y)]=t;};
 // Guaranteed mirrored factories and forest income sites; a wet central barrier.
 for(const x of [3,12])set(x,4,'factory');
 for(const x of [1,6,9,14])set(x,5,'forest');
 for(let x=0;x<N;x++){set(x,7,x===7||x===8?'bridge':'swamp');}
 for(let x=0;x<N;x++)if(![3,7,8,12].includes(x)&&rng()<.34)set(x,6,'rock');
 return m;
}
export class Strategy{
 constructor(rng=Math.random){
  this.map=generateMap(rng);this.units=[];this.serial=1;this.turn='w';this.money={w:100,b:100};this.history=[];this.round=1;this.winner=null;
  // Retain both fixed royals and twelve mirrored unique meme troops per team.
  const source=initialBoard(rng),draft=source.map((p,i)=>({p,i})).filter(x=>x.p?.[0]==='b'&&!isRoyal(x.p)).slice(0,12);
  for(const [side,y] of [['b',1],['w',14]]){
   this.add(side,'k',cell(7,y));this.add(side,'j',cell(8,y));
   const slots=[0,1,2,3,4,5,10,11,12,13,14,15];
   draft.forEach((v,i)=>this.add(side,v.p[1],cell(slots[i],y)));
   for(const x of [3,12])this.add(side,'worker',cell(x,side==='b'?3:12));
  }
 }
 add(side,kind,at){const u={id:this.serial++,side,kind,at};this.units.push(u);return u;}
 unitAt(i){return this.units.find(u=>footprint(u).includes(i));}
 get(id){return this.units.find(u=>u.id===id);}
 home(side,i){const [,y]=xy(i);return side==='b'?y<=4:y>=11;}
 passable(i){return i>=0&&i<CELLS&&!['swamp','rock'].includes(this.map[i]);}
 fits(u,at){
  const cells=footprint(u,at);if(!cells.length)return false;
  return cells.every(i=>(u.kind==='plane'||this.passable(i))&&(!this.unitAt(i)||this.unitAt(i).id===u.id));
 }
 income(side){
  return 12+this.units.filter(u=>u.side===side&&u.kind!=='tank'&&u.kind!=='plane'&&['factory','forest'].includes(this.map[u.at])).reduce((s,u)=>s+(this.map[u.at]==='factory'?24:10),0);
 }
 // Treat obstacles and all occupied cells as blockers for ordinary chess movement.
 moves(id){
  const u=this.get(id);if(!u||u.side!==this.turn||this.winner)return [];
  const [x,y]=xy(u.at),result=[];
  if(u.kind==='tank'||u.kind==='worker'||u.kind==='plane'){
   const offsets=u.kind==='plane'?Array.from({length:81},(_,i)=>[i%9-4,Math.floor(i/9)-4]).filter(([a,b])=>Math.max(Math.abs(a),Math.abs(b))>0):dirs;
   for(const [dx,dy] of offsets){const to=cell(x+dx,y+dy);if(to>=0&&this.fits(u,to))result.push({kind:'move',id,to});}
   return result;
  }
  const b=Array(CELLS).fill(null);
  for(let i=0;i<CELLS;i++){if(!this.passable(i))b[i]=u.side+'k';}
  for(const p of this.units)for(const i of footprint(p))b[i]=p.side+(TYPES[p.kind]?p.kind:'x');
  // Normal units capture opponents, including royals in this conquest variant.
  // pseudo's king-capture restriction is bypassed only in the temporary map.
  for(const p of this.units)if(p.side!==u.side&&royal(p))b[p.at]=p.side+'x';
  for(const to of pseudo(b,u.at)){
   if(!this.passable(to))continue;
   // Ground leaps may jump units, but may not bypass wet or rocky terrain.
   const [tx,ty]=xy(to),steps=Math.max(Math.abs(tx-x),Math.abs(ty-y));
   let clear=true;
   for(let j=1;j<steps;j++)if(!this.passable(cell(Math.round(x+(tx-x)*j/steps),Math.round(y+(ty-y)*j/steps)))){clear=false;break;}
   if(!clear)continue;
   const target=this.unitAt(to);
   if(target?.side===u.side||target?.kind==='tank')continue;
   result.push({kind:'move',id,to});
  }
  return result;
 }
 shots(id){
  const u=this.get(id);if(!u||u.side!==this.turn||!['tank','plane'].includes(u.kind)||this.winner)return [];
  const origin=u.kind==='tank'?u.at+N+1:u.at;
  return this.units.filter(v=>v.side!==u.side&&footprint(v).some(i=>distance(origin,i)<=(u.kind==='tank'?4:3))).map(v=>({kind:'shoot',id,to:v.at}));
 }
 purchase(kind){
  if(this.winner||this.money[this.turn]<(COST[kind]??Infinity))return [];
  if(kind==='bomb')return this.units.filter(u=>u.side!==this.turn&&!royal(u)).map(u=>({kind:'bomb',to:u.at}));
  if(kind==='bridge'){
   const workers=this.units.filter(u=>u.side===this.turn&&u.kind==='worker');
   return this.map.flatMap((t,i)=>t==='swamp'&&workers.some(w=>distance(w.at,i)===1)?[{kind:'bridge',to:i}]:[]);
  }
  if(!['worker','tank','plane'].includes(kind)&&!Object.hasOwn(RECRUITS,kind))return [];
  return this.map.flatMap((_,i)=>this.home(this.turn,i)&&footprint({kind,at:i}).every(j=>this.home(this.turn,j))&&this.fits({kind,at:i},i)?[{kind:'buy',unit:kind,to:i}]:[]);
 }
 snapshot(){return {map:this.map.slice(),units:this.units.map(u=>({...u})),serial:this.serial,turn:this.turn,money:{...this.money},round:this.round,winner:this.winner};}
 restore(s){Object.assign(this,s);}
 static from(s){const g=Object.create(Strategy.prototype);g.restore(s);g.history=[];return g;}
 act(a){
  if(!a||this.winner)return false;
  const options=a.kind==='move'?this.moves(a.id):a.kind==='shoot'?this.shots(a.id):a.kind==='buy'?this.purchase(a.unit):['bridge','bomb'].includes(a.kind)?this.purchase(a.kind):a.kind==='wait'?[{kind:'wait'}]:[];
  if(!options.some(m=>m.kind===a.kind&&m.to===a.to&&m.id===a.id&&m.unit===a.unit))return false;
  const side=this.turn,u=this.get(a.id),target=this.unitAt(a.to),before=this.snapshot();
  let note='';
  if(a.kind==='move'){
   if(target&&target.side!==side)this.units=this.units.filter(v=>v.id!==target.id);
   u.at=a.to;note=name(u)+' → '+label(a.to);
  }else if(a.kind==='shoot'){
   this.units=this.units.filter(v=>v.id!==target.id);note=name(u)+' × '+name(target);
  }else if(a.kind==='buy'){
   this.money[side]-=COST[a.unit];
   const kind=RECRUITS[a.unit]||a.unit;this.add(side,kind,a.to);note='Куплено: '+name({kind});
  }else if(a.kind==='bridge'){this.money[side]-=COST.bridge;this.map[a.to]='bridge';note='Мост '+label(a.to);}
  else if(a.kind==='bomb'){
   this.money[side]-=COST.bomb;this.units=this.units.filter(v=>royal(v)||v.side===side||!footprint(v).some(i=>distance(a.to,i)<=1));note='Бомба '+label(a.to);
  }else note='Пропуск хода';
  const earned=this.income(side);this.money[side]+=earned;
  if(!this.units.some(v=>v.side===opposite(side)&&royal(v)))this.winner=side;
  this.history.push({before,note,side,earned});
  this.turn=opposite(side);if(this.turn==='w')this.round++;
  return true;
 }
 undo(){const h=this.history.pop();if(!h)return false;this.restore(h.before);return true;}
}
export function chooseAction(g,rng=Math.random){
 const side=g.turn,opts=[{kind:'wait'}];
 for(const u of g.units)if(u.side===side)opts.push(...g.moves(u.id),...g.shots(u.id));
 for(const k of Object.keys(COST))opts.push(...g.purchase(k));
 const score=a=>{
  const u=g.get(a.id),t=g.unitAt(a.to);
  if(a.kind==='shoot')return value(t)+80;
  if(a.kind==='bomb')return g.units.filter(v=>v.side!==side&&!royal(v)&&footprint(v).some(i=>distance(a.to,i)<=1)).reduce((s,v)=>s+value(v),0)-COST.bomb*.75;
  if(a.kind==='buy')return a.unit==='tank'?100:a.unit==='plane'?85:a.unit==='worker'&&g.units.filter(v=>v.side===side&&v.kind==='worker').length<3?50:-15;
  if(a.kind==='bridge')return 22;
  if(a.kind==='move'){
   if(t&&t.side!==side)return value(t)+70;
   const terrain=g.map[a.to],old=g.map[u.at];
   const earn=v=>v==='factory'?24:v==='forest'?10:0;
   if(!['tank','plane'].includes(u.kind)&&earn(terrain)>earn(old))return 70+earn(terrain)*2;
   if(!['tank','plane'].includes(u.kind)&&earn(old)>0)return -40;
   const [,y]=xy(u.at),[,z]=xy(a.to);
   return (side==='w'?y-z:z-y)*6+(royal(u)?-45:0);
  }
  return -5;
 };
 return opts.map(a=>({a,s:score(a)+rng()*8})).sort((a,b)=>b.s-a.s)[0].a;
}
