// Chaos chess: 16x16, two royal kings per side, no pawns.
export const SIZE=16, CELLS=SIZE*SIZE;
export const TYPES=Object.freeze({
 k:{name:'Король',letter:'K',value:0,rule:'Одна клетка в любом направлении.'},
 c:{name:'Кот',letter:'C',value:850,rule:'Ладья + конь: по прямой без ограничения или буквой Г.'},
 a:{name:'Капибара',letter:'A',value:480,rule:'До трёх по диагонали или одна по прямой.'},
 f:{name:'Лягушка',letter:'F',value:290,rule:'Прыжок ровно на две клетки в любом направлении.'},
 x:{name:'Пиксель',letter:'X',value:380,rule:'Конь или одна клетка по прямой.'},
 d:{name:'Доге',letter:'D',value:410,rule:'До четырёх клеток по прямой или одна по диагонали.'},
 g:{name:'Гигачад',letter:'G',value:950,rule:'Ферзь: любое расстояние по прямой или диагонали.'},
 s:{name:'Скибиди',letter:'S',value:340,rule:'Прыжок на три клетки по прямой или на одну по диагонали.'},
 b:{name:'Банан',letter:'B',value:310,rule:'Прыжок (3,1) в любую сторону.'},
 t:{name:'Танк',letter:'T',value:530,rule:'До шести клеток по прямой.'},
 u:{name:'НЛО',letter:'U',value:390,rule:'Прыжок (3,2) в любую сторону.'},
 h:{name:'Хомяк',letter:'H',value:280,rule:'Одна клетка в любом направлении или прыжок на две по прямой.'},
 r:{name:'Ракета',letter:'R',value:520,rule:'До шести по диагонали или прыжок на три по прямой.'},
 m:{name:'Мимик',letter:'M',value:600,rule:'Слон: любая диагональ, плюс ход коня.'},
 z:{name:'Зомби',letter:'Z',value:300,rule:'До двух по прямой или диагонали, не перепрыгивает.'},
 e:{name:'Гусь',letter:'E',value:300,rule:'Прыжок на три по диагонали или одна клетка по прямой.'},
 v:{name:'Пылесос',letter:'V',value:450,rule:'До пяти по прямой или прыжок на две по диагонали.'},
 n:{name:'Ниндзя',letter:'N',value:370,rule:'Прыжок коня или (3,1).'},
 o:{name:'Краб',letter:'O',value:360,rule:'До четырёх по горизонтали или прыжок на две по вертикали.'}
});
export const opposite=c=>c==='w'?'b':'w';
const FILES='abcdefghijklmnop';
export const square=i=>FILES[i%SIZE]+(SIZE-Math.floor(i/SIZE));
export const index=s=>/^[a-p](?:[1-9]|1[0-6])$/.test(s)?(SIZE-Number(s.slice(1)))*SIZE+FILES.indexOf(s[0]):-1;
const orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]],all=[...orth,...diag];
const leap=(a,b)=>Array.from(new Set([a+','+b,a+','+-b,-a+','+b,-a+','+-b,b+','+a,b+','+-a,-b+','+a,-b+','+-a])).map(s=>s.split(',').map(Number));
const scale=(dirs,n)=>dirs.map(([r,c])=>[r*n,c*n]);
const knight=leap(2,1);
const rules={
 k:[all,[]],c:[knight,[[orth,15]]],a:[orth,[[diag,3]]],f:[scale(all,2),[]],x:[[...knight,...orth],[]],
 d:[diag,[[orth,4]]],g:[[],[[all,15]]],s:[[...scale(orth,3),...diag],[]],b:[leap(3,1),[]],
 t:[[],[[orth,6]]],u:[leap(3,2),[]],h:[[...all,...scale(orth,2)],[]],r:[scale(orth,3),[[diag,6]]],
 m:[knight,[[diag,15]]],z:[[],[[all,2]]],e:[[...scale(diag,3),...orth],[]],
 v:[scale(diag,2),[[orth,5]]],n:[[...knight,...leap(3,1)],[]],o:[[[2,0],[-2,0]],[[[ [0,1],[0,-1] ],4]]]
};
const inside=(r,c)=>r>=0&&r<SIZE&&c>=0&&c<SIZE;
function shuffled(a,rng){
 const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))));[b[i],b[j]]=[b[j],b[i]];}return b;
}
export function initialBoard(rng=Math.random){
 const roster=shuffled(Object.keys(TYPES).filter(t=>t!=='k'),rng).slice(0,14);
 // Both armies have the same randomly drafted roster, but independent placement.
 // Retry if long-range pieces would put either royal king in check at the start.
 for(let attempt=0;attempt<128;attempt++){
  const b=Array(CELLS).fill(null);
  for(const [color,row] of [['b',0],['w',SIZE-1]]){
   const kingCells=[row*SIZE+7,row*SIZE+8];
   for(const i of kingCells)b[i]=color+'k';
   const front=color==='b'?1:SIZE-2;
   const slots=shuffled([...Array.from({length:SIZE},(_,i)=>front*SIZE+i),
    ...Array.from({length:SIZE},(_,i)=>row*SIZE+i).filter(i=>!kingCells.includes(i))],rng);
   shuffled(roster,rng).forEach((t,i)=>b[slots[i]]=color+t);
  }
  if(!inCheck(b,'w')&&!inCheck(b,'b'))return b;
 }
 // Guaranteed safe fallback: keep long-range pieces outside king files and
 // behind a filled shield; all opposing diagonal ranges are shorter than the gap.
 const b=Array(CELLS).fill(null);
 for(const [color,row] of [['b',0],['w',SIZE-1]]){
  b[row*SIZE+7]=b[row*SIZE+8]=color+'k';
  const slots=Array.from({length:SIZE},(_,i)=>row*SIZE+i).filter(i=>!b[i]);
  shuffled(roster,rng).forEach((t,i)=>b[slots[i]]=color+t);
 }
 return b;
}
export function pseudo(board,from,attacks=false){
 const p=board[from];if(!p)return [];
 const [color,type]=p,r=Math.floor(from/SIZE),c=from%SIZE,m=new Set();
 const push=(rr,cc)=>{
  if(!inside(rr,cc))return false;
  const to=rr*SIZE+cc,target=board[to];
  if(!target||target[0]!==color){
   if(attacks||target?.[1]!=='k')m.add(to);
  }
  return !target;
 };
 const [jumps,slides]=rules[type];
 for(const [dr,dc] of jumps)push(r+dr,c+dc);
 for(const [dirs,n] of slides)for(const [dr,dc] of dirs)
  for(let i=1;i<=n;i++)if(!push(r+dr*i,c+dc*i))break;
 return [...m];
}
// Direct attack check: do not enumerate all moves for every enemy on every node.
function attacks(board,from,to){
 const r=Math.floor(from/SIZE),c=from%SIZE,dr=Math.floor(to/SIZE)-r,dc=to%SIZE-c;
 const [jumps,slides]=rules[board[from][1]];
 if(jumps.some(([a,b])=>dr===a&&dc===b))return true;
 const length=Math.max(Math.abs(dr),Math.abs(dc));
 if(!length)return false;
 for(const [dirs,n] of slides){
  if(length>n||!dirs.some(([a,b])=>dr===a*length&&dc===b*length))continue;
  for(let i=1;i<length;i++)if(board[(r+dr/length*i)*SIZE+c+dc/length*i])return false;
  return true;
 }
 return false;
}
export function checkedKings(board,color){
 const kings=[],enemies=[];
 for(let i=0;i<CELLS;i++){if(board[i]===color+'k')kings.push(i);else if(board[i]?.[0]===opposite(color))enemies.push(i);}
 return kings.filter(k=>enemies.some(i=>attacks(board,i,k)));
}
export function inCheck(board,color){return checkedKings(board,color).length>0;}
export function apply(board,move){
 const next=board.slice();next[move.to]=next[move.from];next[move.from]=null;return next;
}
export function legalMoves(board,color,from=null,limit=Infinity){
 const result=[];
 for(let i=from??0;i<(from===null?CELLS:from+1);i++){
  if(board[i]?.[0]!==color)continue;
  for(const to of pseudo(board,i)){
   const move={from:i,to};
   if(!inCheck(apply(board,move),color)){result.push(move);if(result.length>=limit)return result;}
  }
 }
 return result;
}
const key=(b,t)=>b.map(p=>p||'--').join('')+t;
export class MemeGame{
 constructor(rng=Math.random){this.board=initialBoard(rng);this.turn='w';this.history=[];this.quiet=0;}
 moves(from=null){return legalMoves(this.board,this.turn,from);}
 outcome(){
  if(!legalMoves(this.board,this.turn,null,1).length)return inCheck(this.board,this.turn)?{winner:opposite(this.turn),reason:'Мат одному или обоим королям'}:{winner:null,reason:'Пат'};
  if(this.board.every(p=>!p||p[1]==='k'))return {winner:null,reason:'Только короли'};
  if(this.quiet>=100)return {winner:null,reason:'50 ходов без взятий'};
  const now=key(this.board,this.turn);
  if(this.history.filter(h=>key(h.board,h.turn)===now).length>=2)return {winner:null,reason:'Троекратное повторение'};
  return null;
 }
 move(from,to){
  if(this.outcome())return false;
  const m=this.moves(from).find(m=>m.to===to);if(!m)return false;
  const p=this.board[from],captured=this.board[to];
  this.history.push({board:this.board.slice(),turn:this.turn,quiet:this.quiet,move:m,
   notation:TYPES[p[1]].letter+' '+square(from)+(captured?'×':'–')+square(to)});
  this.quiet=captured?0:this.quiet+1;this.board=apply(this.board,m);this.turn=opposite(this.turn);return true;
 }
 undo(){const h=this.history.pop();if(!h)return false;this.board=h.board;this.turn=h.turn;this.quiet=h.quiet;return true;}
}
const central=i=>SIZE-1-Math.abs((SIZE-1)/2-i%SIZE)-Math.abs((SIZE-1)/2-Math.floor(i/SIZE));
function evalMove(board,m){
 const p=board[m.from],target=board[m.to];
 return (target?TYPES[target[1]].value:0)+(p[1]==='k'?0:(central(m.to)-central(m.from))*5);
}
// Bounded two-ply search: check every root move, examine 12 best candidates,
// and account for the opponent's most damaging legal reply. Runs in a worker.
export function botMove(board,color,rng=Math.random){
 const enemy=opposite(color),moves=legalMoves(board,color);
 if(!moves.length)return null;
 const candidates=moves.map(m=>({m,s:evalMove(board,m)+rng()*8})).sort((a,b)=>b.s-a.s).slice(0,12);
 let best=candidates[0].m,score=-Infinity;
 for(const {m,s} of candidates){
  const next=apply(board,m),responses=legalMoves(next,enemy);
  const check=inCheck(next,enemy);
  let val=s+(check?45:0);
  if(!responses.length)val=check?100000:0;
  else val-=Math.max(...responses.map(r=>evalMove(next,r)));
  if(val>score){best=m;score=val;}
 }
 return best;
}
