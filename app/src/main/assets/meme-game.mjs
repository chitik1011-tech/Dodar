// Chaos chess: 16x16, two royal kings per side, no pawns.
export const SIZE=16, CELLS=SIZE*SIZE;
export const TYPES=Object.freeze({
 k:{name:'Король прямых',letter:'K+',value:0,rule:'Одна клетка только вверх, вниз, влево или вправо.'},
 j:{name:'Король диагоналей',letter:'K×',value:0,rule:'Одна клетка только по диагонали.'},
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
 o:{name:'Краб',letter:'O',value:360,rule:'До четырёх по горизонтали или прыжок на две по вертикали.'},
A:{"name":"Акула","letter":"A1","value":430,"rule":"До четырёх по диагонали или прыжок на две по прямой."},
B:{"name":"Бобёр","letter":"B1","value":380,"rule":"До трёх по горизонтали или ход коня."},
C:{"name":"Клоун","letter":"C1","value":360,"rule":"Прыжок (4,1) в любую сторону."},
D:{"name":"Дракон","letter":"D1","value":800,"rule":"До восьми по диагонали или до двух по прямой."},
E:{"name":"Ёж","letter":"E1","value":350,"rule":"Прыжок на четыре по прямой или одна по диагонали."},
F:{"name":"Фантом","letter":"F1","value":500,"rule":"Прыжок (4,2) или на две по диагонали."},
G:{"name":"Гоблин","letter":"G1","value":340,"rule":"До трёх по прямой или прыжок на три по диагонали."},
H:{"name":"Хлеб","letter":"H1","value":260,"rule":"До двух по горизонтали или одна по вертикали."},
I:{"name":"Инопланетянин","letter":"I1","value":440,"rule":"Прыжки (4,3) и (2,1)."},
J:{"name":"Жук","letter":"J1","value":340,"rule":"Прыжок на две по диагонали или до трёх по вертикали."},
L:{"name":"Лама","letter":"L1","value":400,"rule":"До пяти по вертикали или ход коня."},
M:{"name":"Медведь","letter":"M1","value":430,"rule":"До трёх в любом направлении без прыжков."},
N:{"name":"Носорог","letter":"N1","value":480,"rule":"До восьми по прямой."},
O:{"name":"Осьминог","letter":"O1","value":450,"rule":"Прыжки на три и четыре по диагоналям."},
P:{"name":"Пингвин","letter":"P1","value":290,"rule":"До четырёх по вертикали или одна по горизонтали."},
Q:{"name":"Квадробер","letter":"Q1","value":380,"rule":"Прыжок (3,3) или ход коня."},
R:{"name":"Робот","letter":"R1","value":470,"rule":"До четырёх по прямой или две по диагонали прыжком."},
S:{"name":"Скелет","letter":"S1","value":330,"rule":"До пяти по диагонали."},
T:{"name":"Тролль","letter":"T1","value":470,"rule":"Прыжок (5,1) или одна клетка в любом направлении."},
U:{"name":"Улитка","letter":"U1","value":240,"rule":"До двух по диагонали или одна по прямой."},
V:{"name":"Вампир","letter":"V1","value":540,"rule":"До семи по диагонали или прыжок на четыре по прямой."},
W:{"name":"Волк","letter":"W1","value":420,"rule":"Прыжок (3,2) или до двух по прямой."},
X:{"name":"Крипер","letter":"X1","value":360,"rule":"Прыжок на три в любом направлении."},
Y:{"name":"Йети","letter":"Y1","value":550,"rule":"До четырёх в любом направлении без прыжков."},
Z:{"name":"Зебра","letter":"Z1","value":380,"rule":"Прыжки (3,2) и (3,1)."},
i:{"name":"Пицца","letter":"I2","value":320,"rule":"Прыжок на четыре по диагонали или одна по прямой."},
l:{"name":"Лис","letter":"L2","value":420,"rule":"До четырёх по диагонали или ход коня."},
q:{"name":"Котлета","letter":"Q2","value":320,"rule":"Прыжок на пять по прямой или одна по диагонали."},
p:{"name":"Попугай","letter":"P2","value":400,"rule":"Прыжок (4,1) или (2,2)."},
y:{"name":"Як","letter":"Y2","value":490,"rule":"До шести по горизонтали или до трёх по вертикали."}
});
export const opposite=c=>c==='w'?'b':'w';
const FILES='abcdefghijklmnop';
export const square=i=>FILES[i%SIZE]+(SIZE-Math.floor(i/SIZE));
export const index=s=>/^[a-p](?:[1-9]|1[0-6])$/.test(s)?(SIZE-Number(s.slice(1)))*SIZE+FILES.indexOf(s[0]):-1;
const orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]],all=[...orth,...diag];
const leap=(a,b)=>Array.from(new Set([a+','+b,a+','+-b,-a+','+b,-a+','+-b,b+','+a,b+','+-a,-b+','+a,-b+','+-a])).map(s=>s.split(',').map(Number));
const scale=(dirs,n)=>dirs.map(([r,c])=>[r*n,c*n]);
const knight=leap(2,1),horizontal=[[0,1],[0,-1]],vertical=[[1,0],[-1,0]];
export const isRoyal=p=>!!p&&['k','j'].includes(p[1]);
export const freshPowers=()=>({w:{kill:true,teleport:true},b:{kill:true,teleport:true}});
const rules={
 k:[orth,[]],j:[diag,[]],c:[knight,[[orth,15]]],a:[orth,[[diag,3]]],f:[scale(all,2),[]],x:[[...knight,...orth],[]],
 d:[diag,[[orth,4]]],g:[[],[[all,15]]],s:[[...scale(orth,3),...diag],[]],b:[leap(3,1),[]],
 t:[[],[[orth,6]]],u:[leap(3,2),[]],h:[[...all,...scale(orth,2)],[]],r:[scale(orth,3),[[diag,6]]],
 m:[knight,[[diag,15]]],z:[[],[[all,2]]],e:[[...scale(diag,3),...orth],[]],
 v:[scale(diag,2),[[orth,5]]],n:[[...knight,...leap(3,1)],[]],o:[scale(vertical,2),[[horizontal,4]]],
A:[scale(orth,2),[[diag,4]]],
B:[knight,[[horizontal,3]]],
C:[leap(4,1),[]],
D:[[],[[diag,8],[orth,2]]],
E:[[...scale(orth,4),...diag],[]],
F:[[...leap(4,2),...scale(diag,2)],[]],
G:[scale(diag,3),[[orth,3]]],
H:[vertical,[[horizontal,2]]],
I:[[...leap(4,3),...knight],[]],
J:[scale(diag,2),[[vertical,3]]],
L:[knight,[[vertical,5]]],
M:[[],[[all,3]]],
N:[[],[[orth,8]]],
O:[[...scale(diag,3),...scale(diag,4)],[]],
P:[horizontal,[[vertical,4]]],
Q:[[...scale(diag,3),...knight],[]],
R:[scale(diag,2),[[orth,4]]],
S:[[],[[diag,5]]],
T:[[...leap(5,1),...all],[]],
U:[orth,[[diag,2]]],
V:[scale(orth,4),[[diag,7]]],
W:[leap(3,2),[[orth,2]]],
X:[scale(all,3),[]],
Y:[[],[[all,4]]],
Z:[[...leap(3,2),...leap(3,1)],[]],
i:[[...scale(diag,4),...orth],[]],
l:[knight,[[diag,4]]],
q:[[...scale(orth,5),...diag],[]],
p:[[...leap(4,1),...scale(diag,2)],[]],
y:[[],[[horizontal,6],[vertical,3]]]
};
const inside=(r,c)=>r>=0&&r<SIZE&&c>=0&&c<SIZE;
function shuffled(a,rng){
 const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))));[b[i],b[j]]=[b[j],b[i]];}return b;
}
export function initialBoard(rng=Math.random){
 const b=Array(CELLS).fill(null),slots=[];
 // Empty outer rank; three completely filled ranks per side, reflected
 // across the horizontal center line (same file, opposite rank).
 for(let r=1;r<=3;r++)for(let c=0;c<SIZE;c++)if(!(r===1&&(c===7||c===8)))slots.push(r*SIZE+c);
 const roster=shuffled(Object.keys(TYPES).filter(t=>t!=='k'&&t!=='j'),rng).slice(0,slots.length);
 for(let i=0;i<slots.length;i++){
  const p=slots[i],mirror=(SIZE-1-Math.floor(p/SIZE))*SIZE+p%SIZE;
  b[p]='b'+roster[i];b[mirror]='w'+roster[i];
 }
 for(const [c,t] of [[7,'k'],[8,'j']]){b[SIZE+c]='b'+t;b[(SIZE-2)*SIZE+c]='w'+t;}
 return b;
}
export function pseudo(board,from,attacks=false){
 const p=board[from];if(!p)return [];
 const [color,type]=p,r=Math.floor(from/SIZE),c=from%SIZE,m=new Set();
 const push=(rr,cc)=>{
  if(!inside(rr,cc))return false;
  const to=rr*SIZE+cc,target=board[to];
  if(!target||target[0]!==color){
   if(attacks||!isRoyal(target))m.add(to);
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
 for(let i=0;i<CELLS;i++){if(board[i]?.[0]===color&&isRoyal(board[i]))kings.push(i);else if(board[i]?.[0]===opposite(color))enemies.push(i);}
 return kings.filter(k=>enemies.some(i=>attacks(board,i,k)));
}
export function inCheck(board,color){return checkedKings(board,color).length>0;}
export function apply(board,move){
 const next=board.slice();if(move.kind==='kill'){next[move.to]=null;}else{next[move.to]=next[move.from];next[move.from]=null;}return next;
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
export function powerMoves(board,color,powers,kind,from=null,limit=Infinity){
 if(!powers?.[kind])return [];
 const moves=[];
 if(kind==='kill'){
  for(let to=0;to<CELLS;to++){
   if(board[to]?.[0]!==opposite(color)||isRoyal(board[to]))continue;
   const move={kind,to};if(!inCheck(apply(board,move),color)){moves.push(move);if(moves.length>=limit)return moves;}
  }
 }else if(kind==='teleport'){
  for(let i=from??0;i<(from===null?CELLS:from+1);i++){
   if(board[i]?.[0]!==color||isRoyal(board[i]))continue;
   for(let to=0;to<CELLS;to++){
    if(i===to||board[to]?.[0]===color||isRoyal(board[to]))continue;
    const move={kind,from:i,to};if(!inCheck(apply(board,move),color)){moves.push(move);if(moves.length>=limit)return moves;}
   }
  }
 }
 return moves;
}
const clonePowers=p=>({w:{...p.w},b:{...p.b}});
const key=(b,t,p)=>b.map(x=>x||'--').join('')+t+JSON.stringify(p);
export class MemeGame{
 constructor(rng=Math.random){this.board=initialBoard(rng);this.turn='w';this.history=[];this.quiet=0;this.powers=freshPowers();}
 moves(from=null){return legalMoves(this.board,this.turn,from);}
 ability(kind,from=null){return powerMoves(this.board,this.turn,this.powers[this.turn],kind,from);}
 outcome(){
  const p=this.powers[this.turn];
  if(!legalMoves(this.board,this.turn,null,1).length&&!powerMoves(this.board,this.turn,p,'kill',null,1).length&&!powerMoves(this.board,this.turn,p,'teleport',null,1).length)
   return inCheck(this.board,this.turn)?{winner:opposite(this.turn),reason:'Мат одному или обоим королям'}:{winner:null,reason:'Пат'};
  if(this.board.every(x=>!x||isRoyal(x)))return {winner:null,reason:'Только короли'};
  if(this.quiet>=100)return {winner:null,reason:'50 ходов без взятий'};
  const now=key(this.board,this.turn,this.powers);
  if(this.history.filter(h=>key(h.board,h.turn,h.powers)===now).length>=2)return {winner:null,reason:'Троекратное повторение'};
  return null;
 }
 move(from,to,kind=null){
  if(this.outcome())return false;
  const m=(kind?this.ability(kind,kind==='kill'?null:from):this.moves(from)).find(m=>m.to===to);if(!m)return false;
  const p=this.board[from],captured=this.board[to];
  this.history.push({board:this.board.slice(),turn:this.turn,quiet:this.quiet,powers:clonePowers(this.powers),move:m,
   notation:kind==='kill'?'Удар ×'+square(to):TYPES[p[1]].letter+' '+square(from)+(kind==='teleport'?' ↝ ':captured?'×':'–')+square(to)});
  if(kind)this.powers[this.turn][kind]=false;
  this.quiet=captured?0:this.quiet+1;this.board=apply(this.board,m);this.turn=opposite(this.turn);return true;
 }
 undo(){const h=this.history.pop();if(!h)return false;this.board=h.board;this.turn=h.turn;this.quiet=h.quiet;this.powers=h.powers;return true;}
}
const central=i=>SIZE-1-Math.abs((SIZE-1)/2-i%SIZE)-Math.abs((SIZE-1)/2-Math.floor(i/SIZE));
function evalMove(board,m){
 const p=board[m.from],target=board[m.to];
 return (target?TYPES[target[1]].value:0)+(!p||isRoyal(p)?0:(central(m.to)-central(m.from))*5);
}
// Bot searches ordinary moves and a bounded shortlist of power moves.
export function botMove(board,color,rng=Math.random,powers=freshPowers()){
 const enemy=opposite(color),moves=legalMoves(board,color),p=powers[color];
 const scoreMove=m=>evalMove(board,m)+rng()*8-(m.kind==='kill'?450:m.kind==='teleport'?350:0);
 const candidates=moves.map(m=>({m,s:scoreMove(m)})).sort((a,b)=>b.s-a.s).slice(0,8);
 if(p?.kill)for(const m of powerMoves(board,color,p,'kill').sort((a,b)=>evalMove(board,b)-evalMove(board,a)).slice(0,3))candidates.push({m,s:scoreMove(m)});
 if(p?.teleport){
  const pool=[];
  for(let from=0;from<CELLS;from++)if(board[from]?.[0]===color&&!isRoyal(board[from]))
   for(let to=0;to<CELLS;to++)if(board[to]?.[0]===enemy&&!isRoyal(board[to]))pool.push({kind:'teleport',from,to});
  pool.sort((a,b)=>evalMove(board,b)-evalMove(board,a));
  for(const m of pool.slice(0,32).filter(m=>!inCheck(apply(board,m),color)).slice(0,4))candidates.push({m,s:scoreMove(m)});
  if(!candidates.length){const m=powerMoves(board,color,p,'teleport',null,1)[0];if(m)candidates.push({m,s:scoreMove(m)});}
 }
 if(!candidates.length)return null;
 let best=candidates[0].m,score=-Infinity;
 for(const {m,s} of candidates){
  const next=apply(board,m),responses=legalMoves(next,enemy),check=inCheck(next,enemy);
  let val=s+(check?45:0);
  if(!responses.length){
   const ep=powers[enemy];
   const escape=powerMoves(next,enemy,ep,'kill',null,1).length||powerMoves(next,enemy,ep,'teleport',null,1).length;
   if(!escape)val=check?100000:0;
  }else val-=Math.max(...responses.map(r=>evalMove(next,r)));
  if(val>score){best=m;score=val;}
 }
 return best;
}
