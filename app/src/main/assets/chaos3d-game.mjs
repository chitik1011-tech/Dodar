// Separate 3D rules. Preserve the existing planar variant exactly.
import {SIZE,CELLS as PLANE,TYPES,initialBoard,pseudo,isRoyal,opposite,freshPowers,square,checkedKings} from './meme-game.mjs';
export const LEVELS=3, CELLS=PLANE*LEVELS;
export const layer=i=>Math.floor(i/PLANE);
export const coord=i=>({x:i%SIZE,z:Math.floor((i%PLANE)/SIZE),y:layer(i)});
export const at=(x,z,y)=>x>=0&&x<SIZE&&z>=0&&z<SIZE&&y>=0&&y<LEVELS?y*PLANE+z*SIZE+x:-1;
export const label=i=>square(i%PLANE)+' · '+(layer(i)+1);
export function initial3D(rng=Math.random){const b=Array(CELLS).fill(null);initialBoard(rng).forEach((p,i)=>b[PLANE+i]=p);return b;}
export function pseudo3D(b,from,attack=false){
 const p=b[from];if(!p)return [];
 const {x,z,y}=coord(from),base=y*PLANE;
 const result=pseudo(b.slice(base,base+PLANE),from%PLANE,attack).map(i=>base+i);
 for(const dy of [-1,1]){
  // The diagonal royal moves across a vertical plane diagonally;
  // every other piece can step one level straight up/down.
  const offsets=p[1]==='j'?[[1,0],[-1,0],[0,1],[0,-1]]:[[0,0]];
  for(const [dx,dz] of offsets){
   const to=at(x+dx,z+dz,y+dy);
   if(to<0||b[to]?.[0]===p[0]||(!attack&&isRoyal(b[to])))continue;
   result.push(to);
  }
 }
 return result;
}
export function checked3D(b,color){
 const hit=new Set(),enemy=opposite(color);
 for(let y=0;y<LEVELS;y++){
  const base=y*PLANE,plane=b.slice(base,base+PLANE);
  for(const k of checkedKings(plane,color))hit.add(base+k);
  for(let i=0;i<PLANE;i++)if(plane[i]?.[0]===color&&isRoyal(plane[i])){
   const {x,z}=coord(base+i);
   for(const dy of [-1,1]){
    const straight=b[at(x,z,y+dy)];
    if(straight?.[0]===enemy&&straight[1]!=='j')hit.add(base+i);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(b[at(x+dx,z+dz,y+dy)]===enemy+'j')hit.add(base+i);
   }
  }
 }
 return [...hit];
}
export const check3D=(b,c)=>checked3D(b,c).length>0;
export function apply3D(b,m){
 const n=b.slice();if(m.kind==='kill')n[m.to]=null;else{n[m.to]=n[m.from];n[m.from]=null;}return n;
}
export function moves3D(b,c,from=null,limit=Infinity){
 const out=[];
 for(let i=from??0;i<(from===null?CELLS:from+1);i++){
  if(b[i]?.[0]!==c)continue;
  for(const to of pseudo3D(b,i)){
   const m={from:i,to};if(!check3D(apply3D(b,m),c)){out.push(m);if(out.length>=limit)return out;}
  }
 }
 return out;
}
export function power3D(b,c,powers,kind,from=null,limit=Infinity){
 if(kind!=='kill'||!powers?.kill)return [];
 const out=[];
 if(kind==='kill'){
  for(let to=0;to<CELLS;to++)if(b[to]?.[0]===opposite(c)&&!isRoyal(b[to])){
   const m={kind,to};if(!check3D(apply3D(b,m),c)){out.push(m);if(out.length>=limit)return out;}
  }
 }else if(kind==='teleport'){
  for(let i=from??0;i<(from===null?CELLS:from+1);i++)if(b[i]?.[0]===c&&!isRoyal(b[i])){
   for(let to=0;to<CELLS;to++)if(to!==i&&b[to]?.[0]!==c&&!isRoyal(b[to])){
    const m={kind,from:i,to};if(!check3D(apply3D(b,m),c)){out.push(m);if(out.length>=limit)return out;}
   }
  }
 }
 return out;
}
const clone=p=>({w:{...p.w},b:{...p.b}});
const key=(b,c,p)=>b.map(v=>v||'--').join('')+c+JSON.stringify(p);
export class Chaos3D{
 constructor(rng=Math.random){this.board=initial3D(rng);this.turn='w';this.powers=freshPowers();this.history=[];this.quiet=0;}
 moves(from=null){return moves3D(this.board,this.turn,from);}
 ability(kind,from=null){return power3D(this.board,this.turn,this.powers[this.turn],kind,from);}
 outcome(){
  const b=this.board,c=this.turn,p=this.powers[c];
  if(!moves3D(b,c,null,1).length&&!power3D(b,c,p,'kill',null,1).length&&!power3D(b,c,p,'teleport',null,1).length)return {winner:check3D(b,c)?opposite(c):null,reason:check3D(b,c)?'Мат':'Пат'};
  if(b.every(x=>!x||isRoyal(x)))return {winner:null,reason:'Только короли'};
  if(this.quiet>=100)return {winner:null,reason:'50 ходов без взятий'};
  const now=key(b,c,this.powers);if(this.history.filter(h=>key(h.board,h.turn,h.powers)===now).length>=2)return {winner:null,reason:'Повторение'};
  return null;
 }
 move(from,to,kind=null){
  if(!Number.isInteger(to)||to<0||to>=CELLS||this.outcome())return false;
  if(kind!=='kill'&&(!Number.isInteger(from)||from<0||from>=CELLS))return false;
  const m=(kind?this.ability(kind,kind==='kill'?null:from):this.moves(from)).find(m=>m.to===to);if(!m)return false;
  const p=this.board[from],target=this.board[to];
  this.history.push({board:this.board.slice(),turn:this.turn,powers:clone(this.powers),quiet:this.quiet,move:m,notation:kind==='kill'?'Удар × '+label(to):TYPES[p[1]].letter+' '+label(from)+(kind==='teleport'?' ↝ ':target?' × ':' – ')+label(to)});
  if(kind)this.powers[this.turn][kind]=false;
  this.quiet=target?0:this.quiet+1;this.board=apply3D(this.board,m);this.turn=opposite(this.turn);return true;
 }
 undo(){const h=this.history.pop();if(!h)return false;this.board=h.board;this.turn=h.turn;this.powers=h.powers;this.quiet=h.quiet;return true;}
}
// Fast candidate ranking with a bounded tactical reply search. All returned
// moves are validated, including power use and both kings' safety.
function score(b,m){
 const p=b[m.from],t=b[m.to],a=coord(m.from??m.to),z=coord(m.to);
 return (t?TYPES[t[1]].value:0)+(p&&!isRoyal(p)?(Math.abs(a.x-7.5)+Math.abs(a.z-7.5)-Math.abs(z.x-7.5)-Math.abs(z.z-7.5))*7:0)+(p&&!isRoyal(p)&&a.y!==z.y?14:0);
}
export function bot3D(b,c,powers,rng=Math.random){
 const enemy=opposite(c),p=powers[c];
 const roots=moves3D(b,c).map(m=>({m,s:score(b,m)+rng()*8})).sort((a,b)=>b.s-a.s).slice(0,6);
 if(p.kill)for(const m of power3D(b,c,p,'kill').sort((a,d)=>score(b,d)-score(b,a)).slice(0,2))roots.push({m,s:score(b,m)-420});
 if(p.teleport){
  const pool=[];
  for(let i=0;i<CELLS;i++)if(b[i]?.[0]===c&&!isRoyal(b[i]))for(let j=0;j<CELLS;j++)if(b[j]?.[0]===enemy&&!isRoyal(b[j]))pool.push({kind:'teleport',from:i,to:j});
  pool.sort((a,d)=>score(b,d)-score(b,a));
  for(const m of pool.slice(0,24).filter(m=>!check3D(apply3D(b,m),c)).slice(0,2))roots.push({m,s:score(b,m)-330});
  if(!roots.length){const m=power3D(b,c,p,'teleport',null,1)[0];if(m)roots.push({m,s:0});}
 }
 let best=null,value=-Infinity;
 for(const {m,s} of roots){
  const n=apply3D(b,m),checked=check3D(n,enemy);
  // Only test immediate enemy captures rather than generating every reply.
  let risk=0;
  for(let i=0;i<CELLS;i++)if(n[i]?.[0]===enemy)for(const to of pseudo3D(n,i))if(n[to]?.[0]===c){
   const v=TYPES[n[to][1]].value;if(v>risk&&!check3D(apply3D(n,{from:i,to}),enemy))risk=v;
  }
  let v=s-risk+(checked?50:0);
  if(checked&&!moves3D(n,enemy,null,1).length&&!power3D(n,enemy,powers[enemy],'kill',null,1).length&&!power3D(n,enemy,powers[enemy],'teleport',null,1).length)v=100000;
  if(v>value){best=m;value=v;}
 }
 return best;
}
