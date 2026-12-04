// Dodar original variant. Board indices 0=a8, 63=h1.
// Standard kings/pawns; four new piece types, no castling or en passant.
export const TYPES=Object.freeze({
 k:{name:'Король',letter:'K',value:0,rule:'Одна клетка в любом направлении.'},
 c:{name:'Кот',letter:'C',value:850,rule:'Ладья + конь: по прямой на любое расстояние или буквой Г.'},
 a:{name:'Капибара',letter:'A',value:480,rule:'До трёх клеток по диагонали или одна по прямой.'},
 f:{name:'Лягушка',letter:'F',value:290,rule:'Прыгает ровно на две клетки в любом из восьми направлений, даже через фигуры.'},
 x:{name:'Пиксель',letter:'X',value:380,rule:'Ходит буквой Г или на одну клетку по прямой.'},
 p:{name:'Пешка',letter:'P',value:100,rule:'Обычный ход пешки, двойной с начальной клетки, взятие по диагонали. Без взятия на проходе.'}
});
export const PROMOTIONS=['c','a','f','x'];
const back=['a','x','f','c','k','f','x','a'];
const orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]],all=[...orth,...diag];
const knight=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
export const opposite=c=>c==='w'?'b':'w';
export const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
export const index=s=>/^[a-h][1-8]$/.test(s)?(8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]):-1;
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
export function initialBoard(){
 const b=Array(64).fill(null);
 for(let i=0;i<8;i++){b[i]='b'+back[i];b[8+i]='bp';b[48+i]='wp';b[56+i]='w'+back[i];}
 return b;
}
export function pseudo(board,from,attacks=false){
 const p=board[from];if(!p)return [];
 const [color,type]=p,r=Math.floor(from/8),c=from%8,m=[];
 const push=(rr,cc)=>{
  if(!inside(rr,cc))return false;
  const to=rr*8+cc,target=board[to];
  if(!target||target[0]!==color){
   if(attacks||target?.[1]!=='k')m.push(to);
  }
  return !target;
 };
 const leaps=dirs=>dirs.forEach(([dr,dc])=>push(r+dr,c+dc));
 const slides=(dirs,n)=>dirs.forEach(([dr,dc])=>{
  for(let i=1;i<=n;i++)if(!push(r+dr*i,c+dc*i))break;
 });
 if(type==='k')leaps(all);
 if(type==='c'){slides(orth,7);leaps(knight);}
 if(type==='a'){slides(diag,3);leaps(orth);}
 if(type==='f')leaps(all.map(([dr,dc])=>[dr*2,dc*2]));
 if(type==='x')leaps([...knight,...orth]);
 if(type==='p'){
  const d=color==='w'?-1:1;
  for(const dc of [-1,1]){
   const rr=r+d,cc=c+dc;if(!inside(rr,cc))continue;
   const target=board[rr*8+cc];
   if(attacks||(target&&target[0]!==color&&target[1]!=='k'))m.push(rr*8+cc);
  }
  if(!attacks&&inside(r+d,c)&&!board[(r+d)*8+c]){
   m.push((r+d)*8+c);
   if(r===(color==='w'?6:1)&&!board[(r+2*d)*8+c])m.push((r+2*d)*8+c);
  }
 }
 return m;
}
export function inCheck(board,color){
 const king=board.indexOf(color+'k');if(king<0)return true;
 return board.some((p,i)=>p?.[0]===opposite(color)&&pseudo(board,i,true).includes(king));
}
export function apply(board,move){
 const next=board.slice(),p=next[move.from];
 next[move.from]=null;next[move.to]=move.promotion?p[0]+move.promotion:p;
 return next;
}
export function legalMoves(board,color,from=null){
 const result=[];
 for(let i=0;i<64;i++){
  const p=board[i];if(!p||p[0]!==color||(from!==null&&i!==from))continue;
  for(const to of pseudo(board,i)){
   const promo=p[1]==='p'&&(to<8||to>=56)?PROMOTIONS:[null];
   for(const promotion of promo){
    const move={from:i,to,promotion};
    if(!inCheck(apply(board,move),color))result.push(move);
   }
  }
 }
 return result;
}
const key=(b,t)=>b.map(p=>p||'--').join('')+t;
export class MemeGame{
 constructor(){this.board=initialBoard();this.turn='w';this.history=[];this.quiet=0;}
 moves(from=null){return legalMoves(this.board,this.turn,from);}
 outcome(){
  if(!this.moves().length)return inCheck(this.board,this.turn)?{winner:opposite(this.turn),reason:'Мат'}:{winner:null,reason:'Пат'};
  if(this.board.every(p=>!p||p[1]==='k'))return {winner:null,reason:'Только короли'};
  if(this.quiet>=100)return {winner:null,reason:'50 ходов без взятий и пешек'};
  const now=key(this.board,this.turn);
  if(this.history.filter(h=>key(h.board,h.turn)===now).length>=2)return {winner:null,reason:'Троекратное повторение'};
  return null;
 }
 move(from,to,promotion=null){
  if(this.outcome())return false;
  const m=this.moves(from).find(m=>m.to===to&&m.promotion===promotion);
  if(!m)return false;
  const p=this.board[from],captured=this.board[to];
  this.history.push({board:this.board.slice(),turn:this.turn,quiet:this.quiet,move:m,
   notation:TYPES[p[1]].letter+' '+square(from)+(captured?'×':'–')+square(to)+(promotion?'='+TYPES[promotion].letter:'')});
  this.quiet=p[1]==='p'||captured?0:this.quiet+1;
  this.board=apply(this.board,m);this.turn=opposite(this.turn);
  return true;
 }
 undo(){
  const h=this.history.pop();if(!h)return false;
  this.board=h.board;this.turn=h.turn;this.quiet=h.quiet;return true;
 }
}
function evaluation(board,color){
 let score=0;
 for(let i=0;i<64;i++){
  const p=board[i];if(!p)continue;
  const central=7-Math.abs(3.5-i%8)-Math.abs(3.5-Math.floor(i/8));
  score+=(p[0]===color?1:-1)*(TYPES[p[1]].value+(p[1]==='k'?0:central*6));
 }
 return score;
}
// Independent local bot: two-ply minimax with bounded material/position scoring.
export function botMove(board,color,rng=Math.random){
 const enemy=opposite(color),moves=legalMoves(board,color);
 let best=null,score=-Infinity;
 for(const m of moves){
  const next=apply(board,m),responses=legalMoves(next,enemy);
  let worst=Infinity;
  if(!responses.length)worst=inCheck(next,enemy)?100000:0;
  else for(const response of responses)worst=Math.min(worst,evaluation(apply(next,response),color));
  const s=worst+rng()*8;
  if(s>score){best=m;score=s;}
 }
 return best;
}
