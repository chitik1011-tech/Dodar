import {MemeGame,TYPES,PROMOTIONS,opposite,square,inCheck,botMove} from './meme-game.mjs';
import {MEME_PIECES} from './pieces-memes.mjs';
import {CLASSIC_PIECES} from './pieces-classic.mjs';
import {ChessClock,formatClock,validTime} from './clock.mjs';
const $=id=>document.getElementById(id);
function art(piece){
 const [c,t]=piece;
 if(t==='p'||t==='k')return CLASSIC_PIECES[c+t];
 if(t==='f'){
  const body=c==='w'?'#9edb54':'#3873bd',ink=c==='w'?'#34551b':'#152b55';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><ellipse cx="50" cy="88" rx="33" ry="5" fill="#000" opacity=".2"/><g stroke="'+ink+'" stroke-width="4"><ellipse cx="50" cy="67" rx="40" ry="24" fill="'+body+'"/><circle cx="27" cy="33" r="20" fill="'+body+'"/><circle cx="73" cy="33" r="20" fill="'+body+'"/><circle cx="27" cy="32" r="11" fill="#fff"/><circle cx="73" cy="32" r="11" fill="#fff"/><circle cx="30" cy="34" r="5" fill="#171c21"/><circle cx="70" cy="34" r="5" fill="#171c21"/><path d="M24 64q26 17 52 0" fill="none" stroke-linecap="round"/></g></svg>');
 }
 // Relabel original artwork for the new role; retain contrasting side colors.
 const [theme,role]={c:['cats','q'],a:['capy','r'],x:['pixel','n']}[t];
 const uri=MEME_PIECES[theme][c+role];
 const svg=decodeURIComponent(uri.slice(uri.indexOf(',')+1)).replace(/>[^<>]+<\/text>/,'>'+TYPES[t].letter+'</text>');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
const images=Object.fromEntries(['w','b'].flatMap(c=>Object.keys(TYPES).map(t=>[c+t,art(c+t)])));
const img=p=>{const el=document.createElement('img');el.src=images[p];el.alt='';el.draggable=false;return el;};
let game=new MemeGame(),mode='bot',rotate=false,selected=null,pending=null,busy=false,playing=false,token=0,ended=null;
let drag=null,suppressClickUntil=0;
const clock=new ChessClock();
const color=c=>c==='w'?'Белые':'Чёрные';
const board=$('memeBoard');
for(let i=0;i<64;i++){
 const cell=document.createElement('button');cell.type='button';cell.dataset.square=square(i);cell.dataset.index=i;cell.setAttribute('role','gridcell');
 cell.addEventListener('click',()=>{if(performance.now()>=suppressClickUntil)select(i);});board.append(cell);
}
for(const [t,meta] of Object.entries(TYPES)){
 const row=document.createElement('div');row.className='meme-type';
 const info=document.createElement('div'),title=document.createElement('b'),desc=document.createElement('p');
 title.textContent=meta.name;desc.textContent=meta.rule;info.append(title,desc);row.append(img('w'+t),info);$('memeTypes').append(row);
}
function tick(){
 if(!playing||ended)return;
 if(clock.tick()){
  ended={winner:opposite(clock.flag),reason:'Время вышло'};cancelDrag();
  busy=false;token++;pending=null;if($('memePromotion').open)$('memePromotion').close();render();
 }
}
function clocks(){
 for(const [id,c] of [['memeWhiteClock','w'],['memeBlackClock','b']]){
  const el=$(id);el.hidden=!clock.seconds;el.textContent=formatClock(clock.remaining(c));
  el.classList.toggle('clock-active',clock.running===c&&!ended);
  el.classList.toggle('clock-low',clock.remaining(c)<=10000);
 }
}
function render(){
 board.style.setProperty('--piece-angle',mode==='friend'&&rotate&&game.turn==='b'?'180deg':'0deg');
 const options=selected===null?[]:game.moves(selected);
 const last=game.history.at(-1)?.move;
 for(let i=0;i<64;i++){
  const cell=board.children[i],p=game.board[i];
  const classes=['square',(Math.floor(i/8)+i%8)%2?'dark':'light'];
  if(last&&(i===last.from||i===last.to))classes.push('last');
  if(i===selected)classes.push('selected');
  if(options.some(m=>m.to===i)){classes.push('possible');if(p)classes.push('occupied');}
  if(p===game.turn+'k'&&inCheck(game.board,game.turn))classes.push('checked');
  cell.className=classes.join(' ');
  cell.setAttribute('aria-label',square(i)+(p?' '+color(p[0])+' '+TYPES[p[1]].name:''));
  if(cell.dataset.piece!==(p||'')){
   cell.replaceChildren();if(p){const el=img(p);el.className='piece';cell.append(el);}
   cell.dataset.piece=p||'';
  }
  if(i%8===0&&!cell.querySelector('.rank')){const el=document.createElement('span');el.className='coord rank';el.textContent=square(i)[1];cell.append(el);}
  if(i>=56&&!cell.querySelector('.file')){const el=document.createElement('span');el.className='coord file';el.textContent=square(i)[0];cell.append(el);}
 }
 $('memeBlack').textContent=mode==='bot'?'Мем-бот · Чёрные':'Чёрные';
 $('memeStatus').textContent=ended?(ended.winner?color(ended.winner)+' победили':'Ничья')+' · '+ended.reason:busy?'Бот думает…':(inCheck(game.board,game.turn)?'Шах! · ':'')+'Ход: '+color(game.turn);
 $('memeWhite').parentElement.classList.toggle('active',!ended&&game.turn==='w');
 $('memeBlack').parentElement.classList.toggle('active',!ended&&game.turn==='b');
 $('memeUndo').disabled=!game.history.length||!!clock.flag;
 $('memeHistory').textContent=game.history.map((h,i)=>(i%2===0?Math.floor(i/2)+1+'. ':'')+h.notation).join('   ');
 clocks();
}
function play(from,to,promotion=null){
 tick();if(ended||!game.move(from,to,promotion))return;
 selected=null;pending=null;
 ended=game.outcome();
 clock.move(opposite(game.turn),game.turn,!!ended);
 render();
 if(!ended&&mode==='bot'&&game.turn==='b')scheduleBot();
}
function scheduleBot(){
 busy=true;render();const job=++token;
 setTimeout(()=>{
  if(job!==token||ended||!playing)return;
  tick();if(ended)return;
  const move=botMove(game.board,game.turn);busy=false;
  tick();if(ended)return;
  if(move)play(move.from,move.to,move.promotion);
  else{ended=game.outcome();render();}
 },180);
}
function select(i){
 tick();if(!playing||busy||ended||pending||mode==='bot'&&game.turn==='b')return;
 if(selected!==null){
  const moves=game.moves(selected).filter(m=>m.to===i);
  if(moves.length){
   if(moves[0].promotion){
    pending={from:selected,to:i};const box=$('memePromotionChoices');box.replaceChildren();
    for(const t of PROMOTIONS){const button=document.createElement('button');button.append(img(game.turn+t),document.createTextNode(TYPES[t].name));button.addEventListener('click',()=>{const p=pending;$('memePromotion').close();pending=null;if(p)play(p.from,p.to,t);});box.append(button);}
    $('memePromotion').showModal();return;
   }
   play(selected,i);return;
  }
 }
 selected=game.board[i]?.[0]===game.turn&&i!==selected?i:null;render();
}
// Dragging uses the same validated move path as tapping, including promotion.
function cancelDrag(){
 const d=drag;drag=null;d?.ghost?.remove();
 if(d)board.children[d.from].classList.remove('drag-origin');
}
board.addEventListener('pointerdown',e=>{
 if(drag||!playing||busy||ended||pending||mode==='bot'&&game.turn==='b'||(e.pointerType==='mouse'&&e.button!==0))return;
 const cell=e.target.closest('[data-index]');if(!cell)return;
 const from=Number(cell.dataset.index);if(game.board[from]?.[0]!==game.turn)return;
 drag={from,id:e.pointerId,x:e.clientX,y:e.clientY,ghost:null};
});
board.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){
  board.setPointerCapture(e.pointerId);
  selected=drag.from;render();
  const g=img(game.board[drag.from]);g.className='drag-ghost';
  const size=board.clientWidth/8;g.style.width=size+'px';g.style.height=size+'px';
  document.body.append(g);drag.ghost=g;board.children[drag.from].classList.add('drag-origin');
 }
 if(drag.ghost){
  e.preventDefault();drag.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-50%) rotate('+(mode==='friend'&&rotate&&game.turn==='b'?180:0)+'deg)';
 }
});
board.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const active=!!drag.ghost;const from=drag.from;cancelDrag();if(!active)return;
 suppressClickUntil=performance.now()+400;
 const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-index]');
 if(cell&&board.contains(cell)&&game.moves(from).some(m=>m.to===Number(cell.dataset.index))){
  selected=from;select(Number(cell.dataset.index));
 }else{selected=null;render();}
});
board.addEventListener('pointercancel',()=>{cancelDrag();selected=null;render();});
$('memePromotion').addEventListener('close',()=>{pending=null;});
$('memeCancel').onclick=()=>$('memePromotion').close();
$('memeOpponent').onclick=e=>{
 const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;
 for(const x of $('memeOpponent').children){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));}
};
$('memeStart').onclick=()=>{
 game=new MemeGame();selected=null;ended=null;busy=false;token++;playing=true;rotate=$('memeRotate').checked;
 clock.reset(validTime($('memeTime').value));clock.start('w');
 document.body.classList.toggle('bullet-mode',clock.seconds===60);
 $('memeSetup').hidden=true;$('memePlay').hidden=false;$('memeLegend').open=false;render();
};
$('memeReset').onclick=()=>{cancelDrag();token++;busy=false;playing=false;clock.pause();selected=null;pending=null;if($('memePromotion').open)$('memePromotion').close();$('memeSetup').hidden=false;$('memePlay').hidden=true;$('memeLegend').open=true;};
$('memeUndo').onclick=()=>{
 if(!game.history.length||clock.flag)return;
 cancelDrag();token++;busy=false;ended=null;selected=null;let count=0;
 if(game.undo())count++;if(mode==='bot'&&game.turn==='b'&&game.undo())count++;
 clock.undo(count,game.turn);render();
};
$('memeRules').onclick=()=>{$('memeLegend').open=!$('memeLegend').open;if($('memeLegend').open)$('memeLegend').scrollIntoView({block:'nearest'});};
setInterval(()=>{if(playing&&!ended){tick();clocks();}},100);
window.dodarBack=()=>{if($('memePromotion').open)$('memePromotion').close();else location.href='./index.html';};
