import {MemeGame,TYPES,SIZE,CELLS,opposite,square,inCheck,checkedKings,botMove,isRoyal,powerMoves} from './meme-game.mjs';
import {MEME_PIECES} from './pieces-memes.mjs';
import {CLASSIC_PIECES} from './pieces-classic.mjs';
import {ChessClock,formatClock,validTime} from './clock.mjs';
const $=id=>document.getElementById(id);
function extraShape(t){
 const shapes={
 A:'<path d="M8 53 24 31 51 24 65 7 70 29 94 46 72 62 49 67 21 62 9 77 17 53Z"/><circle cx="73" cy="42" r="3" fill="#111"/>',
 B:'<circle cx="27" cy="27" r="13"/><circle cx="73" cy="27" r="13"/><ellipse cx="50" cy="51" rx="34" ry="29"/><rect x="39" y="57" width="22" height="17" rx="2" fill="#fff"/><path d="M50 57v17"/>',
 C:'<circle cx="50" cy="49" r="30" fill="#f3e7d2"/><circle cx="50" cy="53" r="8" fill="#e45c4a"/><path d="M17 33 8 15 33 16 50 7 67 16 92 15 83 33z"/><path d="M31 65q19 15 38 0" fill="none"/>',
 D:'<path d="M11 68 26 40 14 15 44 31 60 17 66 38 91 47 76 65 58 74 28 74z"/><path d="M42 37 36 9 62 26" fill="#edb94e"/><circle cx="69" cy="47" r="4" fill="#111"/>',
 E:'<path d="M10 60 16 29 25 36 34 12 44 27 57 12 67 32 80 22 89 53 78 76H23z"/><ellipse cx="65" cy="58" rx="19" ry="15" fill="#f2d0a6"/><circle cx="74" cy="54" r="4" fill="#111"/>',
 F:'<path d="M16 77V38a34 34 0 0 1 68 0v39L67 66 50 77 33 66z" fill="#dddde5"/><ellipse cx="38" cy="43" rx="6" ry="10" fill="#25252b"/><ellipse cx="62" cy="43" rx="6" ry="10" fill="#25252b"/>',
 G:'<path d="M26 30 5 18 14 52 25 55 27 70 50 79 73 70 75 55 86 52 95 18 74 30 59 12 41 12z"/><path d="M32 44h12m12 0h12m-27 19h18" fill="none"/>',
 H:'<path d="M18 73V39C-1 16 31 4 50 13 69 4 101 16 82 39v34z" fill="#d2a062"/><path d="M26 66V34q24-18 48 0v32z" fill="#f6deb1"/><circle cx="39" cy="44" r="3"/><circle cx="61" cy="44" r="3"/>',
 I:'<ellipse cx="50" cy="42" rx="34" ry="37" fill="#9fce80"/><path d="M18 35q29-10 27 17-25 4-27-17zm64 0q-29-10-27 17 25 4 27-17z" fill="#222"/><path d="M43 66h14"/>',
 J:'<ellipse cx="50" cy="48" rx="25" ry="32"/><path d="M50 16v64M25 35 9 21m16 30H6m19 15L8 78m67-43 16-14M75 51h19M75 66l17 12" fill="none" stroke-width="5"/><circle cx="50" cy="18" r="12"/>',
 L:'<path d="M25 72V39L18 8l17 13 12-10 11 20 24 6v24H58v11z"/><path d="M43 42h7m14 0h7" fill="none"/>',
 M:'<circle cx="23" cy="23" r="13"/><circle cx="77" cy="23" r="13"/><circle cx="50" cy="49" r="35"/><ellipse cx="50" cy="61" rx="20" ry="14" fill="#d3a474"/><path d="M32 41h7m22 0h7m-24 15h12" fill="none"/>',
 N:'<ellipse cx="45" cy="49" rx="36" ry="27"/><path d="M63 44 91 20 85 60 60 65z" fill="#dad6c5"/><circle cx="64" cy="41" r="4"/>',
 O:'<circle cx="50" cy="33" r="27"/><path d="M22 49Q0 77 25 72l12-17q-9 33 9 20l4-19q5 33 16 18l-3-19q25 29 27 7L77 49" stroke-width="8" fill="none"/><circle cx="39" cy="33" r="4"/><circle cx="61" cy="33" r="4"/>',
 P:'<ellipse cx="50" cy="44" rx="33" ry="38" fill="#363845"/><ellipse cx="50" cy="55" rx="22" ry="24" fill="#f9f4e3"/><path d="M39 32h22l-11 13z" fill="#e6ab45"/>',
 Q:'<path d="M10 40 20 17 35 31h30l15-14 10 23-8 29H18z"/><path d="M24 49h17m18 0h17m-36 17h20" fill="none"/>',
 R:'<rect x="18" y="19" width="64" height="56" rx="6"/><path d="M50 19V7M11 39h7m64 0h7"/><rect x="29" y="34" width="42" height="17" fill="#d5efdc"/><path d="M35 64h30"/>',
 S:'<path d="M17 35a33 33 0 0 1 66 0v24H67v17H33V59H17z" fill="#eee7d4"/><circle cx="35" cy="41" r="9" fill="#333"/><circle cx="65" cy="41" r="9" fill="#333"/><path d="M42 61v14m16-14v14"/>',
 T:'<path d="M11 65 20 28 34 14 51 23 68 14 82 28 89 65 72 78H28z"/><path d="M27 45h17m12 0h17m-37 18h28" fill="none"/>',
 U:'<path d="M18 73Q3 64 18 47h44l8-21 8 21h12v26z"/><circle cx="39" cy="45" r="29" fill="#c69a66"/><path d="M39 27q24 0 16 18t-23 4q-5-11 7-11" fill="none"/>',
 V:'<path d="M15 30 35 12 50 25 65 12 85 30 76 70 50 81 24 70z" fill="#e9d8cb"/><path d="M23 27 50 9 77 27 67 36 50 23 33 36z" fill="#393441"/><path d="M37 60h26l-7 11-6-8-6 8z" fill="#fff"/>',
 W:'<path d="M15 51 8 12 36 29h28l28-17-7 39-12 26H27z"/><path d="m27 43 14 6m32-6-14 6m-20 14 11 6 11-6" fill="none"/>',
 X:'<rect x="19" y="12" width="62" height="66" rx="2" fill="#80b55e"/><path d="M29 27h16v16H29zm26 0h16v16H55zM42 43h16v10h10v20H56V60H44v13H32V53h10z" fill="#253825"/>',
 Y:'<path d="M11 70 16 33 28 17 42 21 50 8 58 21 72 17 84 33 89 70 74 80H26z" fill="#e7e5df"/><ellipse cx="50" cy="49" rx="24" ry="21"/><path d="M35 45h7m16 0h7m-24 15h18"/>',
 Z:'<path d="M22 72V39L15 10l21 14h23l19-14-6 29 10 18-21 15z" fill="#f4f1e7"/><path d="M34 22l8 49m10-49 10 44m9-39-5 24" stroke="#333" stroke-width="6"/>',
 i:'<path d="M12 16Q50 2 88 16L50 78z" fill="#f5cb5b"/><path d="M12 16Q50 2 88 16l-5 10Q50 14 17 26z" fill="#b77940"/><circle cx="36" cy="33" r="6" fill="#c95141"/><circle cx="61" cy="37" r="6" fill="#c95141"/>',
 l:'<path d="M14 12 40 31h20l26-19-7 46-29 23-29-23z" fill="#e6a054"/><path d="M24 47 50 75 76 47 50 57z" fill="#fff1d9"/><circle cx="50" cy="61" r="4"/>',
 q:'<ellipse cx="50" cy="47" rx="39" ry="29" fill="#a96c45"/><path d="M24 34l13 6 13-9 13 9 13-6M29 57l12-6 10 10 12-10 8 6" fill="none"/>',
 p:'<ellipse cx="45" cy="47" rx="29" ry="32"/><circle cx="59" cy="26" r="21"/><path d="M72 21 92 26 78 43 67 37z" fill="#e9b64d"/><circle cx="63" cy="23" r="4"/>',
 y:'<path d="M18 42 5 16 29 25 39 15h22l10 10 24-9-13 26 4 27-16 10H30L14 69z"/><path d="M29 35h42v35H29z" fill="#987153"/><path d="M36 49h7m14 0h7m-20 15h12"/>'
 };
 return shapes[t]||'';
}
function art(piece){
 const [c,t]=piece;
 if(t==='k'||t==='j'){
  const uri=CLASSIC_PIECES[c+'k'];
  const original=decodeURIComponent(uri.slice(uri.indexOf(',')+1));
  // Distinct royal silhouettes/markers, with the original king nested inside.
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="48" r="44" fill="'+(t==='k'?'#d9b746':'#9e7bd6')+'" opacity=".65"/><svg x="8" y="0" width="84" height="84">'+original+'</svg><rect x="30" y="78" width="40" height="20" rx="4" fill="#222"/><text x="50" y="94" fill="white" text-anchor="middle" font-size="18" font-weight="bold">'+(t==='k'?'+':'×')+'</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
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
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="'+fill+'" stroke="'+ink+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+(shapes[t]||extraShape(t))+'</g><rect x="34" y="81" width="32" height="17" rx="4" fill="'+ink+'"/><text x="50" y="94" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="15" fill="#fff">'+TYPES[t].letter+'</text></svg>';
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
let drag=null,suppressClickUntil=0,ability=null;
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
 const options=ability==='kill'?game.ability('kill'):selected===null?[]:ability==='teleport'?game.ability('teleport',selected):game.moves(selected);
 const canAct=playing&&!ended&&!busy&&(mode==='friend'||game.turn==='w');
 for(const kind of ['kill','teleport']){const el=$('power'+(kind==='kill'?'Kill':'Teleport'));el.disabled=!canAct||!game.powers[game.turn][kind];el.setAttribute('aria-pressed',String(ability===kind));el.querySelector('small').textContent=game.powers[game.turn][kind]?'1/1':'Использовано';}
 for(const c of ['w','b'])$('powers'+c.toUpperCase()).textContent='Удар '+(game.powers[c].kill?'1':'0')+' · Прыжок '+(game.powers[c].teleport?'1':'0');
 const last=game.history.at(-1)?.move;
 const checked=new Set(checkedKings(game.board,game.turn));
 $('memeSelected').textContent=ability==='kill'?'Выбери вражескую фигуру для удаления (не короля).':ability==='teleport'?(selected===null?'Выбери свою фигуру (не короля).':'Выбери клетку для телепортации.'):selected!==null&&game.board[selected]?TYPES[game.board[selected][1]].name+' · '+TYPES[game.board[selected][1]].rule:'Выбери фигуру, чтобы увидеть её ходы.';
 for(let i=0;i<CELLS;i++){
  const cell=board.children[i],p=game.board[i];
  const classes=['square',(Math.floor(i/SIZE)+i%SIZE)%2?'dark':'light'];
  if(last&&(i===last.from||i===last.to))classes.push('last');
  if(i===selected)classes.push('selected');
  if(options.some(m=>m.to===i)){classes.push('possible');if(p)classes.push('occupied');if(ability)classes.push('power-target');}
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
function play(from,to,kind=null){
 tick();if(ended||!game.move(from,to,kind))return;
 selected=null;pending=null;ability=null;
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
  if(move)play(move.from,move.to,move.kind||null);else{ended=game.outcome();render();}
 };
 try{
  worker?.terminate();worker=new Worker('./meme-worker.mjs',{type:'module'});
  worker.onmessage=e=>{worker?.terminate();worker=null;finish(e.data);};
  worker.onerror=()=>{worker?.terminate();worker=null;if(job===token)finish(game.moves()[0]||game.ability('kill')[0]||game.ability('teleport')[0]||null);};
  worker.postMessage({board:game.board,color:game.turn,powers:game.powers});
 }catch{setTimeout(()=>{if(job===token)finish(botMove(game.board,game.turn,Math.random,game.powers));},0);}
}

function select(i){
 tick();if(!playing||busy||ended||pending||mode==='bot'&&game.turn==='b')return;
 if(ability==='kill'){if(game.ability('kill').some(m=>m.to===i))play(null,i,'kill');return;}
 if(selected!==null){
  const moves=(ability==='teleport'?game.ability('teleport',selected):game.moves(selected)).filter(m=>m.to===i);
  if(moves.length){
   play(selected,i,ability);return;
  }
 }
 selected=game.board[i]?.[0]===game.turn&&i!==selected&&(!ability||!isRoyal(game.board[i]))?i:null;render();
}
// Dragging uses the same validated move path as tapping, including promotion.
function stopWorker(){worker?.terminate();worker=null;}
function cancelDrag(){
 const d=drag;drag=null;d?.ghost?.remove();
 if(d)board.children[d.from].classList.remove('drag-origin');
}
board.addEventListener('pointerdown',e=>{
 if(drag||ability==='kill'||!playing||busy||ended||pending||mode==='bot'&&game.turn==='b'||(e.pointerType==='mouse'&&e.button!==0))return;
 const cell=e.target.closest('[data-index]');if(!cell)return;
 const from=Number(cell.dataset.index);if(game.board[from]?.[0]!==game.turn||(ability&&isRoyal(game.board[from])))return;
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
 if(cell&&board.contains(cell)&&(ability==='teleport'?game.ability('teleport',from):game.moves(from)).some(m=>m.to===Number(cell.dataset.index))){
  selected=from;select(Number(cell.dataset.index));
 }else{selected=null;render();}
});
board.addEventListener('pointercancel',()=>{cancelDrag();selected=null;render();});

$('memeOpponent').onclick=e=>{
 const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;
 for(const x of $('memeOpponent').children){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));}
};
$('memeStart').onclick=()=>{
 game=new MemeGame();ability=null;selected=null;ended=null;busy=false;token++;playing=true;rotate=$('memeRotate').checked;
 clock.reset(validTime($('memeTime').value));clock.start('w');
 document.body.classList.toggle('bullet-mode',clock.seconds===60);
 $('memeSetup').hidden=true;$('memePlay').hidden=false;$('memeLegend').open=false;render();
};
$('memeReset').onclick=()=>{cancelDrag();stopWorker();ability=null;token++;busy=false;playing=false;clock.pause();selected=null;pending=null;$('memeSetup').hidden=false;$('memePlay').hidden=true;$('memeLegend').open=true;};
$('memeUndo').onclick=()=>{
 if(!game.history.length||clock.flag)return;
 cancelDrag();stopWorker();ability=null;token++;busy=false;ended=null;selected=null;let count=0;
 if(game.undo())count++;if(mode==='bot'&&game.turn==='b'&&game.undo())count++;
 clock.undo(count,game.turn);render();
};
$('memeRules').onclick=()=>{$('memeLegend').open=!$('memeLegend').open;if($('memeLegend').open)$('memeLegend').scrollIntoView({block:'nearest'});};
setInterval(()=>{if(playing&&!ended){tick();clocks();}},100);
window.dodarBack=()=>{location.href='./index.html';};
$('memeZoom').onclick=()=>{const shell=$('memeViewport');shell.classList.toggle('zoomed');$('memeZoom').setAttribute('aria-pressed',String(shell.classList.contains('zoomed')));};

for(const button of document.querySelectorAll('[data-pan]'))button.onclick=()=>{const v=$('memeViewport');if(!v.classList.contains('zoomed')){$('memeZoom').click();}const d=button.dataset.pan;v.scrollBy({left:d==='left'?-v.clientWidth*.3:d==='right'?v.clientWidth*.3:0,top:d==='up'?-v.clientHeight*.3:d==='down'?v.clientHeight*.3:0,behavior:clock.seconds===60?'instant':'smooth'});};

for(const [id,kind] of [['powerKill','kill'],['powerTeleport','teleport']])$(id).onclick=()=>{if($(id).disabled)return;cancelDrag();ability=ability===kind?null:kind;selected=null;render();};
