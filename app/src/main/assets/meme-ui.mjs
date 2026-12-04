import {MemeGame,TYPES,SIZE,CELLS,opposite,square,inCheck,checkedKings,botMove} from './meme-game.mjs';
import {MEME_PIECES} from './pieces-memes.mjs';
import {CLASSIC_PIECES} from './pieces-classic.mjs';
import {ChessClock,formatClock,validTime} from './clock.mjs';
const $=id=>document.getElementById(id);
function art(piece){
 const [c,t]=piece;
 if(t==='k')return CLASSIC_PIECES[c+t];
 if(t==='f'){
  const body=c==='w'?'#9edb54':'#3873bd',ink=c==='w'?'#34551b':'#152b55';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><ellipse cx="50" cy="88" rx="33" ry="5" fill="#000" opacity=".2"/><g stroke="'+ink+'" stroke-width="4"><ellipse cx="50" cy="67" rx="40" ry="24" fill="'+body+'"/><circle cx="27" cy="33" r="20" fill="'+body+'"/><circle cx="73" cy="33" r="20" fill="'+body+'"/><circle cx="27" cy="32" r="11" fill="#fff"/><circle cx="73" cy="32" r="11" fill="#fff"/><circle cx="30" cy="34" r="5" fill="#171c21"/><circle cx="70" cy="34" r="5" fill="#171c21"/><path d="M24 64q26 17 52 0" fill="none" stroke-linecap="round"/></g></svg>');
 }
 // Relabel original artwork for the new role; retain contrasting side colors.
 const standard={c:['cats','q'],a:['capy','r'],x:['pixel','n']}[t];
 if(!standard){
  // Bold, distinct vector pictograms; no emoji font dependency.
  const shapes={
   d:'<path d="M19 48 10 18 39 34h22l29-16-9 30v28H19z"/><ellipse cx="50" cy="64" rx="20" ry="12" fill="#eac38f"/><path d="M42 61h16l-8 7z" fill="#29231e"/>',
   g:'<path d="M24 28 40 14h25l12 15v31L63 79H39L23 62z"/><path d="M24 51 46 58 76 48 66 78H38z" fill="#53515a"/><path d="M35 42h11m11 0h11" fill="none"/>',
   s:'<path d="M17 37h66v16H17zM24 53h52L65 77H35z"/><circle cx="50" cy="29" r="20" fill="#eac38f"/><path d="M42 29h3m12 0h3m-17 8q7 5 14 0" fill="none"/>',
   b:'<path d="M20 21q-9 47 43 46l17-17 8 8Q61 91 30 67 8 48 13 19z" fill="#f3ce43"/><path d="m20 21-7-2m67 31 8 8" fill="none"/>',
   t:'<rect x="13" y="46" width="74" height="31" rx="10"/><path d="M30 46V30h35v8h25v9z"/><circle cx="28" cy="63" r="8" fill="#393c32"/><circle cx="50" cy="63" r="8" fill="#393c32"/><circle cx="72" cy="63" r="8" fill="#393c32"/>',
   u:'<ellipse cx="50" cy="54" rx="43" ry="17"/><path d="M30 46q0-30 20-30t20 30z" fill="#b9e8ef"/><circle cx="27" cy="58" r="4" fill="#ffe687"/><circle cx="50" cy="60" r="4" fill="#ffe687"/><circle cx="73" cy="58" r="4" fill="#ffe687"/>',
   h:'<circle cx="25" cy="29" r="13"/><circle cx="75" cy="29" r="13"/><ellipse cx="50" cy="53" rx="35" ry="29"/><ellipse cx="50" cy="65" rx="21" ry="13" fill="#f4d0a6"/><path d="M35 48h4m22 0h4m-19 9h8" fill="none"/>',
   r:'<path d="M50 9Q73 29 65 64H35Q27 29 50 9z"/><path d="M35 48 19 70h16m30-22 16 22H65" fill="#d95e42"/><circle cx="50" cy="34" r="9" fill="#b9e8ef"/><path d="M42 67 50 83 58 67" fill="#ffb143"/>',
   m:'<rect x="17" y="27" width="66" height="49" rx="6"/><path d="M17 39h66v19H17z" fill="#392923"/><path d="m25 39 8 10 8-10 9 10 9-10 8 10 8-10" fill="#fff5da"/><rect x="44" y="19" width="12" height="12" rx="2" fill="#ffd65d"/>',
   z:'<rect x="21" y="18" width="58" height="60" rx="9" fill="#95bd6a"/><path d="M29 36h17v11H29zm25 0h17v11H54z" fill="#2c3b28"/><path d="M34 61h32m-16-8v16" fill="none"/>',
   e:'<path d="M18 57q12-22 39-12V22q0-14 14-14t14 15v8H70v33q-8 18-31 16T18 57z"/><path d="m85 19 10 8-10 7z" fill="#efb44b"/><circle cx="76" cy="20" r="3" fill="#29231e"/>',
   v:'<rect x="25" y="46" width="55" height="30" rx="12"/><path d="M35 48V19H17v8h10v21" fill="none" stroke-width="8"/><circle cx="42" cy="75" r="7" fill="#2b3038"/><circle cx="68" cy="75" r="7" fill="#2b3038"/>',
   n:'<circle cx="50" cy="43" r="34" fill="#363a45"/><path d="M18 33h64v21H18z"/><path d="M30 43h12m16 0h12" fill="none"/><path d="m77 37 15-12-5 23z"/>',
   o:'<ellipse cx="50" cy="58" rx="29" ry="21"/><path d="M25 51 8 36 13 18 27 33 37 29 34 47m41 4 17-15-5-18-14 15-10-4 3 18M26 66 11 76m22-2-9 12m50-20 15 10m-22-2 9 12" fill="none" stroke-width="6"/><circle cx="40" cy="45" r="4" fill="#222"/><circle cx="60" cy="45" r="4" fill="#222"/>'
  };
  const fill=c==='w'?'#ffdd8e':'#6089cf',ink=c==='w'?'#533a22':'#162741';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="'+fill+'" stroke="'+ink+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+shapes[t]+'</g><rect x="34" y="81" width="32" height="17" rx="4" fill="'+ink+'"/><text x="50" y="94" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="15" fill="#fff">'+TYPES[t].letter+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
 const [theme,role]=standard;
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
for(let i=0;i<CELLS;i++){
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
  busy=false;token++;stopWorker();pending=null;render();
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
 const checked=new Set(checkedKings(game.board,game.turn));
 $('memeSelected').textContent=selected!==null&&game.board[selected]?TYPES[game.board[selected][1]].name+' · '+TYPES[game.board[selected][1]].rule:'Выбери фигуру, чтобы увидеть её ходы.';
 for(let i=0;i<CELLS;i++){
  const cell=board.children[i],p=game.board[i];
  const classes=['square',(Math.floor(i/SIZE)+i%SIZE)%2?'dark':'light'];
  if(last&&(i===last.from||i===last.to))classes.push('last');
  if(i===selected)classes.push('selected');
  if(options.some(m=>m.to===i)){classes.push('possible');if(p)classes.push('occupied');}
  if(checked.has(i))classes.push('checked');
  cell.className=classes.join(' ');
  cell.setAttribute('aria-label',square(i)+(p?' '+color(p[0])+' '+TYPES[p[1]].name:''));
  if(cell.dataset.piece!==(p||'')){
   cell.replaceChildren();if(p){const el=img(p);el.className='piece';cell.append(el);}
   cell.dataset.piece=p||'';
  }
  if(i%SIZE===0&&!cell.querySelector('.rank')){const el=document.createElement('span');el.className='coord rank';el.textContent=square(i).slice(1);cell.append(el);}
  if(i>=CELLS-SIZE&&!cell.querySelector('.file')){const el=document.createElement('span');el.className='coord file';el.textContent=square(i)[0];cell.append(el);}
 }
 $('memeBlack').textContent=mode==='bot'?'Мем-бот · Чёрные':'Чёрные';
 $('memeStatus').textContent=ended?(ended.winner?color(ended.winner)+' победили':'Ничья')+' · '+ended.reason:busy?'Бот думает…':(inCheck(game.board,game.turn)?'Шах! · ':'')+'Ход: '+color(game.turn);
 $('memeWhite').parentElement.classList.toggle('active',!ended&&game.turn==='w');
 $('memeBlack').parentElement.classList.toggle('active',!ended&&game.turn==='b');
 $('memeUndo').disabled=!game.history.length||!!clock.flag;
 $('memeHistory').textContent=game.history.map((h,i)=>(i%2===0?Math.floor(i/2)+1+'. ':'')+h.notation).join('   ');
 clocks();
}
function play(from,to){
 tick();if(ended||!game.move(from,to))return;
 selected=null;pending=null;
 ended=game.outcome();
 clock.move(opposite(game.turn),game.turn,!!ended);
 render();
 if(!ended&&mode==='bot'&&game.turn==='b')scheduleBot();
}
let worker=null;
function scheduleBot(){
 busy=true;render();const job=++token;
 const finish=move=>{
  if(job!==token||ended||!playing)return;
  busy=false;tick();if(ended)return;
  if(move)play(move.from,move.to);else{ended=game.outcome();render();}
 };
 try{
  worker?.terminate();worker=new Worker('./meme-worker.mjs',{type:'module'});
  worker.onmessage=e=>{worker?.terminate();worker=null;finish(e.data);};
  worker.onerror=()=>{worker?.terminate();worker=null;if(job===token)finish(game.moves()[0]||null);};
  worker.postMessage({board:game.board,color:game.turn});
 }catch{setTimeout(()=>{if(job===token)finish(botMove(game.board,game.turn));},0);}
}

function select(i){
 tick();if(!playing||busy||ended||pending||mode==='bot'&&game.turn==='b')return;
 if(selected!==null){
  const moves=game.moves(selected).filter(m=>m.to===i);
  if(moves.length){
   play(selected,i);return;
  }
 }
 selected=game.board[i]?.[0]===game.turn&&i!==selected?i:null;render();
}
// Dragging uses the same validated move path as tapping, including promotion.
function stopWorker(){worker?.terminate();worker=null;}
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
  const size=board.clientWidth/SIZE;g.style.width=size+'px';g.style.height=size+'px';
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
$('memeReset').onclick=()=>{cancelDrag();stopWorker();token++;busy=false;playing=false;clock.pause();selected=null;pending=null;$('memeSetup').hidden=false;$('memePlay').hidden=true;$('memeLegend').open=true;};
$('memeUndo').onclick=()=>{
 if(!game.history.length||clock.flag)return;
 cancelDrag();token++;busy=false;ended=null;selected=null;let count=0;
 if(game.undo())count++;if(mode==='bot'&&game.turn==='b'&&game.undo())count++;
 clock.undo(count,game.turn);render();
};
$('memeRules').onclick=()=>{$('memeLegend').open=!$('memeLegend').open;if($('memeLegend').open)$('memeLegend').scrollIntoView({block:'nearest'});};
setInterval(()=>{if(playing&&!ended){tick();clocks();}},100);
window.dodarBack=()=>{location.href='./index.html';};
$('memeZoom').onclick=()=>{const shell=$('memeViewport');shell.classList.toggle('zoomed');$('memeZoom').setAttribute('aria-pressed',String(shell.classList.contains('zoomed')));};

for(const button of document.querySelectorAll('[data-pan]'))button.onclick=()=>{const v=$('memeViewport');if(!v.classList.contains('zoomed')){$('memeZoom').click();}const d=button.dataset.pan;v.scrollBy({left:d==='left'?-v.clientWidth*.3:d==='right'?v.clientWidth*.3:0,top:d==='up'?-v.clientHeight*.3:d==='down'?v.clientHeight*.3:0,behavior:clock.seconds===60?'instant':'smooth'});};
