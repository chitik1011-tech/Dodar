import { Chess } from './vendor/chess.mjs';
import { LocalEngine } from './engine.mjs';
import { ChessClock, validTime, formatClock } from './clock.mjs';
import { BOTS, BOT_GROUPS, botById, levelForElo, selectBotMove, botProfile } from './bots.mjs';
import { CLASSIC_PIECES } from './pieces-classic.mjs';
import { MODERN_PIECES } from './pieces-modern.mjs';
import { MEME_PIECES } from './pieces-memes.mjs';
import { initializeBotMenu, portraitFor } from './setup.mjs';
import { whiteScore, classifyMove, averageAccuracy, countMoves, keyMoments, explanationFor, REVIEW_CATEGORIES, toPoints } from './review.mjs';

const $ = id => document.getElementById(id);
const FILES = 'abcdefgh';
const PIECES = {classic:CLASSIC_PIECES,modern:MODERN_PIECES,...MEME_PIECES};
const pieceUrl = (color,type) => (PIECES[settings.pieces] || PIECES.classic)[color+type];
const VALUE = {p:1,n:3,b:3,r:5,q:9,k:100};
const STORAGE = 'dodar-chess-save-v1';
const DEFAULTS = {version:'19',color:'w',level:1,hintMode:'all',thinkTime:350,
  botId:'tim',pieces:'classic',board:'green',match:'bot',time:0,friendCoach:false,autoFlip:false};
const engine = new LocalEngine();

let settings = {...DEFAULTS};
const clock = new ChessClock();
const isFriend=()=>settings.match==='friend';
const activeColor=()=>isFriend()?chess.turn():myColor;
const autoCoach=()=>isFriend()?settings.friendCoach:settings.hintMode==='auto';
const hintsAllowed=()=>isFriend()?settings.friendCoach:settings.hintMode!=='off';
const other=c=>c==='w'?'b':'w';
const colorName=c=>c==='w'?'Белые':'Чёрные';
let chess = new Chess();
let initialFen = chess.fen();
let myColor = 'w';
let flipped = false;
let selected = null;
let promotion = null;
let hint = null;
let hintUsed = false;
let busy = false;
let generation = 0;
let analysisOn = false;
let analyzing = false;
let analysisToken = 0;
let report = null;
let viewIndex = 0;
let showBestArrow = false;
let retryChess = null;
let retryTarget = 0;
let lastMove = null;
let importActive = false;
let toastTimer = null;
let selectedBotId = 'tim';
let setupColor = 'w';
let setupMode = 'all';
let setupPieces = 'classic';
let setupBoard = 'green';
let pointerDrag = null;
let suppressBoardClickUntil = 0;
let hintPending = null;
let failedAutoHint = null;
let dropPoint = null;
let previousReviewIndex = null;

engine.onStatus = message => {
  $('engineBadge').textContent = message;
  $('engineDot').classList.toggle('ready', message.includes('готов'));
  $('engineDot').classList.toggle('error', message.includes('Ошибка'));
};

function toast(message) {
  const box = $('toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 3000);
}

function saved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) || 'null');
  } catch { return null; }
}

function persist() {
  try {
    localStorage.setItem(STORAGE, JSON.stringify({
      settings, pgn:chess.pgn(), initialFen, myColor, hintUsed,clock:clock.snapshot(),flipped
    }));
  } catch { /* Storage is optional. */ }
}

function syncForm() {
  $('engineVersion').value = settings.version;
  $('playColor').value = settings.color;
  $('levelInput').value = String(settings.level);
  $('levelLabel').textContent = settings.level + ' / 10';
  $('hintMode').value = settings.hintMode;
  $('thinkTime').value = String(settings.thinkTime);
}

function readForm() {
  const priorMode=settings.hintMode;
  settings.version = $('engineVersion').value;
  settings.color = $('playColor').value;
  settings.level = Number($('levelInput').value);
  settings.hintMode = $('hintMode').value;
  settings.thinkTime = Number($('thinkTime').value);
  if(priorMode!==settings.hintMode){hint=null;failedAutoHint=null;if(hintPending){hintPending=null;engine.cancel();}}
  $('levelLabel').textContent = settings.level + ' / 10';
  persist();
  refresh();
}

function loadSaved() {
  const data = saved();
  if (!data) return;
  settings = {...DEFAULTS, ...data.settings};
  initialFen = data.initialFen || new Chess().fen();
  myColor = data.myColor === 'b' ? 'b' : 'w';
  hintUsed = !!data.hintUsed;
  flipped = typeof data.flipped==='boolean'?data.flipped:myColor==='b';
  settings.time=validTime(settings.time);
  clock.restore(data.clock,settings.time);
  if (data.pgn) {
    try {
      chess.loadPgn(data.pgn);
    } catch (error) {
      console.warn('Saved PGN cannot be loaded:', error);
      chess = new Chess();
      initialFen = chess.fen();
      hintUsed = false;
    }
  }
  const history = chess.history({verbose:true});
  lastMove = history.length ? history[history.length - 1] : null;
}

// Rotate only the artwork towards the active seat. Board orientation,
 // square coordinates, clocks and hit testing are independent.
function pieceAngle(){
  return isFriend()&&settings.autoFlip&&!analysisOn&&chess.turn()!==(flipped?'b':'w')?180:0;
}
function checkTurn() {
  return !analysisOn && !busy && !clock.flag && !chess.isGameOver() && (isFriend() || chess.turn() === myColor);
}

function squareFor(row,col) {
  return flipped ? FILES[7 - col] + String(1 + row)
                 : FILES[col] + String(8 - row);
}

function pointFor(square) {
  const x = FILES.indexOf(square[0]);
  const rank = Number(square[1]);
  return flipped
    ? {x:(7 - x) * 100 + 50, y:(rank - 1) * 100 + 50}
    : {x:x * 100 + 50, y:(8 - rank) * 100 + 50};
}

function displayChess() {
  if (retryChess) return retryChess;
  if (!analysisOn || !report) return chess;
  return new Chess(report.positions[viewIndex] || initialFen);
}

// Chess-style thick shaft and triangular tip, without square outlines.
function drawArrow(id,uci){
  const arrow=$(id),path=$(id+'Path');
  if(!uci || !/^[a-h][1-8][a-h][1-8]/.test(uci)){
    arrow.setAttribute('hidden','');arrow.hidden=true;return;
  }
  const start=pointFor(uci.slice(0,2)),end=pointFor(uci.slice(2,4));
  const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
  if(!length){arrow.setAttribute('hidden','');arrow.hidden=true;return;}
  const ux=dx/length,uy=dy/length,nx=-uy,ny=ux;
  const tip={x:end.x-ux*12,y:end.y-uy*12};
  const base={x:tip.x-ux*33,y:tip.y-uy*33};
  const tail={x:start.x+ux*15,y:start.y+uy*15};
  const pt=(p,n)=>[p.x+nx*n,p.y+ny*n].join(' ');
  path.setAttribute('d','M '+pt(tail,10)+' L '+pt(base,10)+' L '+pt(base,25)+
    ' L '+pt(tip,0)+' L '+pt(base,-25)+' L '+pt(base,-10)+' L '+pt(tail,-10)+' Z');
  arrow.removeAttribute('hidden');arrow.hidden=false;
}
const moveUci=move=>move ? move.from+move.to+(move.promotion||'') : null;

function renderBoard(){
  const game=displayChess(),board=$('board'),fen=game.fen();
  const oldFen=board.dataset.fen,oldFlip=board.dataset.flipped;
  const angle=pieceAngle(),oldAngle=Number(board.dataset.pieceAngle||0);
  board.dataset.pieceAngle=String(angle);
  board.style.setProperty('--piece-angle',angle+'deg');
  const sameOrientation=oldFlip===String(flipped);
  const oldPly=previousReviewIndex;
  const nowPly=analysisOn&&!retryChess?viewIndex:null;
  const currentMove=analysisOn&&!retryChess
    ? (viewIndex>0?report?.history[viewIndex-1]:null) : (!analysisOn?lastMove:null);
  const active=retryChess?selected:(analysisOn?null:selected);
  const legal=active&&(retryChess||checkTurn())?game.moves({square:active,verbose:true}).map(m=>m.to):[];
  let bestArrow=null,playedArrow=null;
  if(analysisOn&&!retryChess&&report){
    if(showBestArrow)bestArrow=report.best[viewIndex];
    else if(viewIndex>0){
      const played=report.history[viewIndex-1],best=report.best[viewIndex-1];
      playedArrow=moveUci(played);
      if(best===playedArrow){bestArrow=best;playedArrow=null;}
      else if(best)bestArrow=best;
    }else bestArrow=report.best[0];
  }else if(!analysisOn&&!isFriend()&&hint?.fen===fen&&hintsAllowed())bestArrow=hint.move;
  const corner=$('cornerHint');
  const cornerMove=isFriend()&&settings.friendCoach&&!analysisOn&&!clock.flag&&hint?.fen===fen?hint.move:null;
  corner.hidden=!cornerMove;
  corner.textContent=cornerMove?'Совет: '+cornerMove.slice(0,2)+'–'+cornerMove.slice(2,4)+(cornerMove[4]?'='+cornerMove[4].toUpperCase():''):'';
  let king=null;
  if(game.isCheck())for(const file of FILES)for(let rank=1;rank<=8;rank++){
    const sq=file+rank,p=game.get(sq);
    if(p?.type==='k'&&p.color===game.turn())king=sq;
  }
  // Persistent cells and image elements: selection, hint completion, and engine
  // status updates no longer replace the whole board or interrupt animations.
  if(board.children.length!==64||!sameOrientation){
    const frag=document.createDocumentFragment();
    for(let row=0;row<8;row++)for(let col=0;col<8;col++){
      const sq=squareFor(row,col),cell=document.createElement('button');
      cell.type='button';cell.dataset.square=sq;cell.dataset.base=(row+col)%2===0?'light':'dark';
      cell.setAttribute('role','gridcell');
      for(const [condition,kind,text] of [[col===0,'rank',sq[1]],[row===7,'file',sq[0]]]){
        if(!condition)continue;
        const coord=document.createElement('span');coord.className='coord '+kind;coord.textContent=text;cell.appendChild(coord);
      }
      frag.appendChild(cell);
    }
    board.replaceChildren(frag);
  }
  const animate=Boolean(settings.time!==60&&oldFen&&oldFen!==fen&&sameOrientation&&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let motion=null;
  if(animate&&currentMove&&!analysisOn)motion={from:currentMove.from,to:currentMove.to};
  else if(animate&&nowPly!==null&&oldPly!==null&&Math.abs(nowPly-oldPly)===1){
    const m=report.history[Math.max(nowPly,oldPly)-1];
    if(m)motion=nowPly>oldPly?{from:m.from,to:m.to}:{from:m.to,to:m.from};
  }
  for(const cell of board.children){
    const sq=cell.dataset.square,piece=game.get(sq);
    const classes=['square',cell.dataset.base];
    // In review arrows replace yellow move/target cell highlights.
    if(!analysisOn&&currentMove&&(currentMove.from===sq||currentMove.to===sq))classes.push('last');
    if(active===sq)classes.push('selected');
    if(legal.includes(sq)){classes.push('possible');if(piece)classes.push('occupied');}
    if(king===sq)classes.push('checked');
    if(pointerDrag?.ghost&&pointerDrag.from===sq)classes.push('drag-origin');
    cell.className=classes.join(' ');
    cell.setAttribute('aria-label',sq+(piece?' '+piece.color+piece.type:''));
    const img=cell.querySelector('img.piece'),key=piece?settings.pieces+piece.color+piece.type:'';
    if(piece&&(!img||img.dataset.piece!==key)){
      img?.remove();
      const glyph=document.createElement('img');glyph.className='piece '+(piece.color==='w'?'white':'black');
      glyph.src=pieceUrl(piece.color,piece.type);glyph.dataset.piece=key;glyph.alt='';glyph.draggable=false;
      cell.prepend(glyph);
    }else if(!piece)img?.remove();
    const rating=analysisOn&&!retryChess&&!showBestArrow&&viewIndex>0&&currentMove?.to===sq?report.rows[viewIndex-1]?.label:null;
    const existing=cell.querySelector('.review-badge');
    if(rating){
      if(!existing||existing.dataset.rating!==rating.css){
        existing?.remove();const badge=document.createElement('span');
        badge.className='review-badge '+rating.css;badge.dataset.rating=rating.css;badge.textContent=rating.mark;
        badge.setAttribute('aria-label',rating.text);cell.appendChild(badge);
      }
    }else existing?.remove();
  }
  board.dataset.fen=fen;board.dataset.flipped=String(flipped);previousReviewIndex=nowPly;
  drawArrow('playedArrow',playedArrow);drawArrow('hintArrow',bestArrow);
  if(motion){
    const cell=board.querySelector('[data-square="'+motion.to+'"]'),target=cell?.querySelector('.piece');
    if(target&&typeof target.animate==='function'){
      const from=pointFor(motion.from),to=pointFor(motion.to),scale=board.clientWidth/800;
      const rect=cell.getBoundingClientRect();
      let dx=(from.x-to.x)*scale,dy=(from.y-to.y)*scale;
      const drop=dropPoint;
      if(drop&&drop.to===motion.to){dx=drop.x-(rect.left+rect.width/2);dy=drop.y-(rect.top+rect.height/2);}
      cell.style.zIndex='4';
      target.getAnimations().forEach(anim=>anim.cancel());
      const anim=target.animate([
        {transform:'translate3d('+dx+'px,'+dy+'px,0) rotate('+oldAngle+'deg)'},
        {transform:'translate3d(0,0,0) rotate('+angle+'deg)'}
      ],
        {duration:drop?180:285,easing:'cubic-bezier(.22,.7,.25,1)'});
      anim.onfinish=anim.oncancel=()=>{cell.style.zIndex='';};
    }
  }
  dropPoint=null;
}

function renderHistory() {
  const history = chess.history({verbose:true});
  const container = $('moves');
  $('moveCount').textContent = history.length + ' полуходов';
  if(!history.length) {
    container.innerHTML = '<div class="empty">Сделай первый ход</div>';
    return;
  }
  const frag=document.createDocumentFragment();
  for(let i=0;i<history.length;i+=2){
    const row=document.createElement('div');
    row.className='moves-row';
    const number=document.createElement('span');
    number.className='move-no';
    number.textContent=String(Math.floor(i/2)+1)+'.';
    row.appendChild(number);
    for(const moveIndex of [i,i+1]){
      const cell=document.createElement('span');
      cell.className='move-cell';
      if(history[moveIndex]){
        const move=history[moveIndex];
        cell.textContent=move.san;
        if(analysisOn && viewIndex===moveIndex+1)cell.classList.add('active');
        if(analysisOn && report?.rows?.[moveIndex]){
          const mark=document.createElement('span');
          mark.className='mark ' + report.rows[moveIndex].label.css;
          mark.textContent=' '+report.rows[moveIndex].label.mark;
          cell.appendChild(mark);
        }
        cell.dataset.ply=String(moveIndex+1);
        cell.addEventListener('click',()=>{if(analysisOn){retryChess=null;showBestArrow=false;viewIndex=moveIndex+1;refresh();}});
      }
      row.appendChild(cell);
    }
    frag.appendChild(row);
  }
  container.replaceChildren(frag);
}

function timedResult(){
  if(!clock.flag)return null;
  const winner=other(clock.flag);
  const pieces=chess.board().flat().filter(p=>p?.color===winner&&p.type!=='k');
  if(!pieces.length)return 'Ничья · у соперника только король';
  return colorName(winner)+' победили по времени';
}
function renderClocks(){
  const bottom=flipped?'b':'w',top=other(bottom);
  for(const [id,color] of [['topClock',top],['bottomClock',bottom]]){
    const node=$(id);node.hidden=!clock.seconds||analysisOn;
    node.textContent=formatClock(clock.remaining(color));
    node.classList.toggle('clock-active',clock.running===color&&!analysisOn);
    node.classList.toggle('clock-low',clock.remaining(color)<=10000);
  }
}
let announcedFlag=null;
function checkFlag(){
  clock.tick();
  if(!clock.flag)return false;
  if(announcedFlag!==clock.flag){
    announcedFlag=clock.flag;
    generation++;engine.cancel();hintPending=null;hint=null;busy=false;selected=null;
    hidePromotion();persist();refresh();toast(statusText());
  }
  return true;
}
function statusText() {
  if (analysisOn) return 'Разбор партии · ход ' + viewIndex + ' из ' + chess.history().length;
  if (clock.flag) return timedResult();
  if (chess.isCheckmate()) return (isFriend()?colorName(other(chess.turn()))+' победили':chess.turn()===myColor?'Поражение':'Победа') + ' · Мат!';
  if (chess.isStalemate()) return 'Ничья · Пат';
  if (chess.isThreefoldRepetition()) return 'Ничья · Повторение позиции';
  if (chess.isInsufficientMaterial()) return 'Ничья · Недостаточно материала';
  if (chess.isDraw()) return 'Ничья';
  if(isFriend())return (chess.isCheck()?'Шах! · ':'')+'Ход: '+colorName(chess.turn());
  if (busy) return botById(settings.botId).name+' думает…';
  if (chess.isCheck()) return 'Шах! ' + (checkTurn() ? 'Защищай короля' : 'Ход бота');
  return checkTurn() ? 'Твой ход' : 'Ход бота';
}

function refresh() {
  document.body.classList.toggle('bullet-mode',settings.time===60);
  document.body.classList.toggle('friend-mode',isFriend());
  renderBoard();
  renderHistory();
  renderClocks();
  $('gameStatus').textContent=statusText();
  const rival=botById(settings.botId);
  const bottom=flipped?'b':'w',top=other(bottom);
  $('opponentName').textContent=isFriend()?colorName(top):rival.name;
  $('opponentSub').textContent=isFriend()?(top==='w'?'Игрок 1':'Игрок 2'):rival.elo+' · '+rival.group;
  const avatarKey=isFriend()?'friend-'+top:rival.id;
  if($('opponentAvatar').dataset.bot!==avatarKey){
    if(isFriend())$('opponentAvatar').textContent=top==='w'?'♔':'♚';
    else $('opponentAvatar').replaceChildren(portraitFor(rival));
    $('opponentAvatar').dataset.bot=avatarKey;
  }
  $('playerName').textContent=isFriend()?colorName(bottom):'Ты';
  const playerAvatar=document.querySelector('.avatar.human');
  if(playerAvatar)playerAvatar.textContent=(isFriend()?bottom:myColor)==='w'?'♔':'♚';
  document.body.classList.remove('board-theme-green','board-theme-blue','board-theme-brown');
  document.body.classList.add('board-theme-'+(settings.board||'green'));
  $('playerSub').textContent=isFriend()?(bottom==='w'?'Игрок 1':'Игрок 2'):myColor==='w'?'Белые фигуры':'Чёрные фигуры';
  const live=!analysisOn&&!clock.flag&&!chess.isGameOver();
  $('playerTurn').textContent=isFriend()?(live&&chess.turn()===bottom?'Ход':''):(checkTurn()?'Твой ход':'');
  $('opponentTurn').textContent=isFriend()?(live&&chess.turn()===top?'Ход':''):(live&&chess.turn()!==myColor?'Думает…':'');
  const hintsOff=!hintsAllowed();
  $('hintBtn').disabled=analysisOn || !checkTurn() || hintsOff || !!hintPending || (!isFriend()&&settings.hintMode==='once' && hintUsed);
  $('hintBtn').textContent=settings.hintMode==='once'?'Одна подсказка':'Подсказка';
  $('autoHintBtn').setAttribute('aria-pressed',String(autoCoach()));
  $('autoHintBtn').textContent=isFriend()?'Тренировка':'Авто';
  $('hintBtn').hidden=isFriend();
  $('autoHintBtn').hidden=isFriend();
  $('autoHintBtn').disabled=analysisOn;
  $('undoBtn').disabled=analysisOn || !!clock.flag || !chess.history().length;
  $('reviewBtn').disabled=!chess.history().length;
  $('reviewPanel').hidden=!analysisOn;
  $('boardReviewControls').hidden=!analysisOn;
  document.body.classList.toggle('review-mode',analysisOn);
  $('navGameBtn').classList.toggle('active',!analysisOn);
  $('navReviewBtn').classList.toggle('active',analysisOn);
  $('reviewBtnLabel').textContent=analysisOn?'Разбор открыт':'Разбор';
  $('brandMode').textContent=isFriend()?'ВДВОЁМ':'ОФЛАЙН';
  $('autoFlipBtn').hidden=!isFriend();
  $('autoFlipBtn').setAttribute('aria-pressed',String(isFriend()&&settings.autoFlip));
  $('autoFlipBtn').disabled=analysisOn;
  $('flipBtn').disabled=false;
  document.body.classList.toggle('auto-flip',isFriend()&&settings.autoFlip);
  document.body.classList.toggle('shared-coach',isFriend()&&settings.friendCoach);
  if (analysisOn) {
    $('hintDescription').textContent='Бесплатный разбор партии: оценка, точность и лучший ход.';
    renderReview();
  } else if(isFriend()){
    $('hintDescription').textContent=settings.friendCoach?'Совместная тренировка · подсказки обоим':'Локальная партия · без подсказок';
  } else if (hint && hint.fen===chess.fen()){
    $('hintDescription').textContent='Совет движка: '+hint.move.slice(0,2)+' → '+hint.move.slice(2,4)+'.';
  } else if(hintPending) {
    $('hintDescription').textContent='Считаю лучший ход…';
  } else if(settings.hintMode==='auto'){
    $('hintDescription').textContent=checkTurn()?'Авто: ищу лучший ход':'Авто: стрелка появится после хода бота';
  } else if (hintsOff) {
    $('hintDescription').textContent='Подсказки отключены.';
  } else if(settings.hintMode==='once'){
    $('hintDescription').textContent=hintUsed?'Единственная подсказка использована.':'Доступна одна подсказка за партию.';
  } else {
    $('hintDescription').textContent='Можно запросить сколько угодно подсказок.';
  }
  if(autoCoach()&&checkTurn()&&!hintPending&&hint?.fen!==chess.fen()&&failedAutoHint!==chess.fen()){
    queueMicrotask(()=>{if($('setupScreen').hidden)void requestHint(true);});
  }
}

function hidePromotion() {
  promotion=null;
  $('promotionDialog').hidden=true;
  $('promotionChoices').replaceChildren();
}

function attemptMove(from,to,piece='q') {
  if(retryChess) {
    let move;
    try { move=retryChess.move({from,to,promotion:piece}); }
    catch { toast('Недопустимый ход'); return; }
    if (!move) return;
    const played=move.from+move.to+(move.promotion||'');
    const best=report?.best?.[retryTarget-1];
    const accurate=Boolean(best && best===played);
    retryChess=null;
    selected=null;
    viewIndex=retryTarget;
    hidePromotion();
    toast(!best ? 'Ход сделан. Движок ещё считает вариант.' :
      accurate ? 'Верно! Это лучший ход движка.' : 'Есть продолжение сильнее. Нажми «Показать лучший».');
    refresh();
    return;
  }
  if(checkFlag()||!checkTurn()) return;
  const moveAt=clock.now();
  if(clock.tick(moveAt)){checkFlag();return;}
  let move;
  try {
    move=chess.move({from,to,promotion:piece});
  } catch {
    toast('Недопустимый ход');
    return;
  }
  if(!move){toast('Недопустимый ход');return;}
  clock.move(move.color,chess.turn(),chess.isGameOver(),moveAt);
  selected=null;
  hint=null;failedAutoHint=null;
  if(hintPending){hintPending=null;engine.cancel();}
  lastMove=move;
  generation++;
  hidePromotion();
  persist();
  refresh();
  if(!chess.isGameOver()){if(!isFriend())void makeEngineMove(generation);}
  else toast(statusText());
}

function showPromotion(from,to) {
  promotion={from,to};
  const choices=$('promotionChoices');
  choices.replaceChildren();
  for(const name of ['q','r','b','n']){
    const b=document.createElement('button');
    b.type='button';
    const icon=document.createElement('img');
    icon.src=pieceUrl(retryChess?.turn() || activeColor(),name);
    icon.style.transform='rotate('+pieceAngle()+'deg)';
    icon.alt=name.toUpperCase();
    icon.draggable=false;
    b.appendChild(icon);
    b.title=name.toUpperCase();
    b.addEventListener('click',()=>attemptMove(from,to,name));
    choices.appendChild(b);
  }
  $('promotionDialog').hidden=false;
}

function selectSquare(sq) {
  if(!retryChess && !checkTurn()) return;
  const game=retryChess || chess;
  const playingColor=retryChess ? game.turn() : activeColor();
  const piece=game.get(sq);
  if(piece && piece.color===playingColor){
    selected=selected===sq?null:sq;
    refresh();
    return;
  }
  if(!selected)return;
  const candidates=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq);
  if(!candidates.length) {
    selected=null;
    refresh();
    return;
  }
  if(candidates.some(m=>m.promotion)){
    showPromotion(selected,sq);
    return;
  }
  attemptMove(selected,sq);
}

async function makeEngineMove(gen) {
  if(isFriend()||analysisOn||clock.flag||chess.isGameOver()||chess.turn()===myColor)return;
  const fen=chess.fen();
  const bot=botById(settings.botId);
  busy=true;
  refresh();
  try {
    let candidate=null;
    const profile=botProfile(bot.elo);
    if(Math.random()<profile.engine){
      try{
        const result=await engine.search(fen,{
          version:settings.version,level:10,elo:profile.engineElo,
          ms:settings.time===60?Math.min(200,settings.thinkTime):Math.max(250,settings.thinkTime)
        });
        if(result.cancelled)return;
        candidate=result;
      }catch(error){
        console.warn('Using local tactical fallback:',error);
      }
    }else{
      await new Promise(resolve=>setTimeout(resolve,settings.time===60?90:220+Math.floor(Math.random()*250)));
    }
    if(gen!==generation || analysisOn || chess.fen()!==fen||checkFlag())return;
    const picked=selectBotMove(chess,bot.elo,candidate);
    if(!picked)throw new Error('Бот не нашёл легальный ход');
    const moveAt=clock.now();
    if(clock.tick(moveAt)){checkFlag();return;}
    const move=chess.move({
      from:picked.from,to:picked.to,promotion:picked.promotion||'q'
    });
    clock.move(move.color,chess.turn(),chess.isGameOver(),moveAt);
    lastMove=move;
    hint=null;
    persist();
    if(chess.isGameOver())toast(statusText());
  } catch(error) {
    if(gen===generation)toast('Ошибка хода бота: '+error.message);
  } finally {
    if(gen===generation){
      busy=false;
      refresh();
    }
  }
}

async function requestHint(automatic=false){
  if(!checkTurn()||!hintsAllowed()||hintPending)return;
  if(automatic&&(!autoCoach()||hint?.fen===chess.fen()||failedAutoHint===chess.fen()||!$('setupScreen').hidden))return;
  if(!isFriend()&&settings.hintMode==='once'&&hintUsed)return;
  const fen=chess.fen(),gen=generation,token={fen,gen};
  hintPending=token;refresh();
  try{
    const result=await engine.search(fen,{version:settings.version,level:10,ms:settings.time===60?180:Math.max(500,settings.thinkTime)});
    if(hintPending!==token||gen!==generation||analysisOn||result.cancelled||chess.fen()!==fen)return;
    if(!result.move)throw Error('Нет подходящего хода');
    hint={fen,move:result.move};
    if(!isFriend()&&settings.hintMode==='once'){hintUsed=true;persist();}
  }catch(error){
    if(hintPending===token&&gen===generation){
      failedAutoHint=fen;
      if(!automatic)toast('Подсказка: '+error.message);
    }
  }finally{
    if(hintPending===token){hintPending=null;if(gen===generation)refresh();}
  }
}

function newGame(){
  analysisToken++;
  generation++;
  engine.cancel();
  settings.level=levelForElo(botById(settings.botId).elo);
  chess=new Chess();
  initialFen=chess.fen();
  myColor=isFriend()?'w':settings.color==='random'?(Math.random()<.5?'w':'b'):settings.color;
  announcedFlag=null;clock.reset(settings.time);clock.start(chess.turn());
  flipped=myColor==='b';
  selected=null;lastMove=null;hint=null;hintUsed=false;hintPending=null;failedAutoHint=null;
  busy=false;analysisOn=false;analyzing=false;report=null;viewIndex=0;retryChess=null;showBestArrow=false;
  $('settingsDetails').open=false;
  $('progressBar').style.width='0%';
  $('reviewPanel').hidden=true;
  syncForm();
  persist();
  refresh();
  if(!isFriend()&&myColor==='b')void makeEngineMove(generation);
}

function undo(){
  if(analysisOn||checkFlag())return;
  generation++;
  engine.cancel();
  hint=null;hintPending=null;failedAutoHint=null;selected=null;busy=false;
  let plies=0;
  if(chess.history().length){chess.undo();plies++;}
  if(!isFriend()&&chess.history().length&&chess.turn()!==myColor){chess.undo();plies++;}
  clock.undo(plies,chess.turn());
  const all=chess.history({verbose:true});
  lastMove=all.length?all[all.length-1]:null;
  persist();
  refresh();
}

function buildPositions(){
  const history=chess.history({verbose:true});
  const game=new Chess(initialFen);
  const positions=[game.fen()];
  for(const move of history){
    game.move({from:move.from,to:move.to,promotion:move.promotion||'q'});
    positions.push(game.fen());
  }
  return {history,positions};
}

function enterReview(){
  if(!chess.history().length){toast('Сначала сыграй партию');return;}
  checkFlag();clock.pause();persist();
  generation++;
  engine.cancel();
  busy=false;
  selected=null;
  analysisOn=true;
  analyzing=false;
  retryChess=null;showBestArrow=false;hintPending=null;failedAutoHint=null;
  analysisToken++;
  const {history,positions}=buildPositions();
  report={history,positions,scores:Array(positions.length).fill(null),
    best:Array(positions.length).fill(null),second:Array(positions.length).fill(null),
    rows:[],complete:false};
  viewIndex=0;
  refresh();
  window.scrollTo({top:0,behavior:'smooth'});
  void analyzeGame();
}

function leaveReview(){
  analysisToken++;
  engine.cancel();
  analysisOn=false;
  analyzing=false;
  retryChess=null;showBestArrow=false;
  report=null;
  hint=null;failedAutoHint=null;hintPending=null;
  if(!chess.isGameOver()&&!clock.flag)clock.start(chess.turn());
  refresh();
  if(!isFriend()&&!clock.flag&&!chess.isGameOver()&&chess.turn()!==myColor)void makeEngineMove(generation);
}

function sacrificeAfter(fen,move) {
  if(move.piece==='p' || move.piece==='k' ||
     VALUE[move.piece] - (move.captured ? VALUE[move.captured] : 0) < 2)return false;
  const board=new Chess(fen);
  try {
    board.move({from:move.from,to:move.to,promotion:move.promotion||'q'});
    const dangerous=board.moves({verbose:true}).some(m =>
      m.to===move.to && m.captured===move.piece &&
      VALUE[m.piece] < VALUE[move.piece] &&
      m.color !== move.color);
    return dangerous;
  }catch{return false;}
}

function bestSanAt(positionIndex) {
  const best = report?.best?.[positionIndex];
  if (!best) return null;
  try {
    const game = new Chess(report.positions[positionIndex]);
    return game.move({from:best.slice(0,2),to:best.slice(2,4),
      promotion:best[4] || 'q'})?.san || null;
  } catch { return null; }
}

function reviewChartY(score) {
  return 50 - Math.max(-700, Math.min(700, Number(score) || 0)) / 700 * 43;
}

function renderReview() {
  if(!report)return;
  const total=report.history.length;
  viewIndex=Math.max(0,Math.min(total,viewIndex));
  const scored=report.scores.filter(Number.isFinite).length;
  $('moveCursor').textContent=viewIndex+' / '+total;
  $('progressBar').style.width=Math.round(scored / report.scores.length * 100)+'%';
  for(const [id,color] of [['whiteAccuracy','w'],['blackAccuracy','b']]){
    const value=report.complete?averageAccuracy(report.rows.filter(Boolean),color):null;
    $(id).textContent=value===null?'—':value+'%';
  }

  const stats=$('reviewStats'), fragment=document.createDocumentFragment();
  if(report.complete) {
    const white=countMoves(report.rows,'w'), black=countMoves(report.rows,'b');
    for (const category of REVIEW_CATEGORIES) {
      const row=document.createElement('div');
      row.className='review-stat-row';
      const w=document.createElement('span'), b=document.createElement('span');
      w.textContent=String(white[category.css]);
      b.textContent=String(black[category.css]);
      const name=document.createElement('span');
      name.className='review-stat-name';
      const mark=document.createElement('span');
      mark.className='mark '+category.css;
      mark.textContent=category.mark;
      const title=document.createElement('span');
      title.textContent=category.text;
      name.append(mark,title);
      row.append(w,name,b);fragment.appendChild(row);
    }
    const moments=keyMoments(report.rows);
    $('reviewHeadline').textContent=moments.length
      ? 'Найдено '+moments.length+' ключевых моментов'
      : 'Партия без резких изменений оценки';
  } else {
    $('reviewHeadline').textContent='Stockfish оценивает позиции на телефоне';
  }
  stats.replaceChildren(fragment);

  const actualScores=report.scores.map((score,i) =>
    score ?? (i>0 && Number.isFinite(report.scores[i-1]) ? report.scores[i-1] : 0));
  $('evalChart').setAttribute('d',toPoints(actualScores));
  const marks=document.createDocumentFragment();
  if(report.complete) for (const ply of keyMoments(report.rows)) {
    const row=report.rows[ply-1];
    const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
    const danger=['mistake','blunder','miss'].includes(row.label.css);
    circle.setAttribute('cx',String(400*ply/Math.max(1,total)));
    circle.setAttribute('cy',String(reviewChartY(actualScores[ply])));
    circle.setAttribute('r',danger ? '4.4' : '3.2');
    circle.setAttribute('fill',danger ? '#d4764c' : '#76b4a2');
    marks.appendChild(circle);
  }
  $('chartMarkers').replaceChildren(marks);
  const positionScore=report.scores[viewIndex];
  $('positionScore').textContent=Number.isFinite(positionScore)
    ? (positionScore>=0?'+':'')+(positionScore/100).toFixed(2) : '—';
  const cursor=$('chartCursor');
  cursor.setAttribute('cx',String(400*viewIndex/Math.max(1,total)));
  cursor.setAttribute('cy',String(reviewChartY(actualScores[viewIndex])));
  $('evalChartSvg').setAttribute('aria-valuenow',String(viewIndex));
  $('evalChartSvg').setAttribute('aria-valuemax',String(total));

  if(retryChess) {
    $('reviewMove').textContent='Найди лучший ход';
    $('reviewAdvice').textContent='Играй прямо на доске. Ход не изменит настоящую партию.';
  } else if(viewIndex===0){
    $('reviewMove').textContent='Начальная позиция';
    $('reviewAdvice').textContent=report.complete
      ? 'Используй стрелки или график, чтобы разбирать ходы.'
      : 'Дождись расчёта, чтобы увидеть комментарии.';
  } else {
    const move=report.history[viewIndex-1],row=report.rows[viewIndex-1];
    const number=Math.floor((viewIndex+1)/2)+(move.color==='w'?'.':'…');
    $('reviewMove').textContent=number+' '+move.san+' · '+(row?.label?.text||'Расчёт…')+
      (row?.label?.mark ? ' '+row.label.mark : '');
    $('reviewAdvice').textContent=explanationFor(row,move,bestSanAt(viewIndex-1));
  }
  $('firstBtn').disabled=viewIndex===0;
  $('prevBtn').disabled=viewIndex===0;
  $('nextBtn').disabled=viewIndex===total;
  $('lastBtn').disabled=viewIndex===total;
  $('reviewBestBtn').disabled=!report.best[Math.max(0,viewIndex-1)] || !!retryChess;
  $('boardBestBtn').disabled=$('reviewBestBtn').disabled;
  $('boardReviewLabel').textContent=$('reviewMove').textContent;
  $('boardReviewAdvice').textContent=$('reviewAdvice').textContent;
  $('reviewRetryBtn').disabled=!report.complete || !total;
  $('reviewRetryBtn').textContent=retryChess?'Отменить попытку':'Попробовать ход';
  const moments=keyMoments(report.rows);
  $('reviewNextKeyBtn').disabled=!moments.length;
  $('boardKeyBtn').disabled=!moments.length;
  $('analyzeBtn').disabled=analyzing;
  $('analyzeBtn').textContent=analyzing?'Stockfish анализирует…':report.complete?'↻ Пересчитать партию':'Анализировать всю партию';
}

async function analyzeGame(){
  if(!report||analyzing)return;
  const token=++analysisToken,data=report,count=data.positions.length;
  const active=()=>token===analysisToken&&analysisOn&&report===data;
  analyzing=true;data.scores.fill(null);data.best.fill(null);data.second.fill(null);
  data.rows=[];data.complete=false;
  $('reviewProgress').textContent='Stockfish: сравнение фактических и лучших ходов…';
  refresh();
  try{
    for(let i=0;i<count;i++){
      if(!active())return;
      const fen=data.positions[i],game=new Chess(fen),side=game.turn();
      const legal=game.moves({verbose:true});
      if(!legal.length||game.isDraw()){
        data.scores[i]=game.isCheckmate()?(side==='w'?-10000:10000):0;
        continue;
      }
      const result=await engine.search(fen,{version:settings.version,level:10,ms:750,multiPV:2});
      if(!active()||result.cancelled)return;
      const best=whiteScore(result,side);
      if(!Number.isFinite(best)||!result.move)throw Error('Не получена оценка позиции '+(i+1));
      data.scores[i]=best;data.best[i]=result.move;
      data.second[i]=whiteScore(result.alternatives?.find(entry=>entry.rank===2&&entry.depth===result.depth),side);
      if(i<data.history.length){
        const move=data.history[i],uci=moveUci(move);
        let played=best;
        if(uci!==result.move){
          // A separate restricted root search has the same side to move and
          // uses the same time budget. Do not compare mismatched FEN scores.
          const matched=result.alternatives?.find(entry=>entry.move===uci&&entry.depth===result.depth);
          if(matched)played=whiteScore(matched,side);
          else{
            const actual=await engine.search(fen,{version:settings.version,level:10,ms:750,multiPV:1,searchMove:uci});
            if(!active()||actual.cancelled)return;
            played=whiteScore(actual,side);
          }
          if(!Number.isFinite(played))throw Error('Не получена оценка сыгранного хода '+(i+1));
        }
        const rating=classifyMove({before:best,after:played,mover:move.color,move,
          bestMove:result.move,secondBest:data.second[i],sacrifice:sacrificeAfter(fen,move)});
        data.rows[i]={move,mover:move.color,...rating,forced:legal.length===1};
      }
      $('reviewProgress').textContent='Разбор '+Math.min(i+1,data.history.length)+' / '+data.history.length;
      refresh();
    }
    data.complete=true;
    $('reviewProgress').textContent='Готово: '+data.history.length+' полуходов. Точность рассчитана локально.';
    toast('Разбор готов');
  }catch(error){
    if(active()){
      $('reviewProgress').textContent='Ошибка анализа: '+error.message;
      toast('Не удалось рассчитать: '+error.message);
    }
  }finally{
    if(active()){analyzing=false;refresh();}
  }
}

function sharePgn(){
  const pgn=chess.pgn();
  if(!pgn){toast('Нет ходов для экспорта');return;}
  if(window.DodarAndroid?.sharePgn)window.DodarAndroid.sharePgn(pgn);
  else if(navigator.share)void navigator.share({text:pgn,title:'Dodar Chess'});
  else if(navigator.clipboard)void navigator.clipboard.writeText(pgn).then(()=>toast('PGN скопирован'));
  else toast('Поделиться PGN сейчас не удалось');
}

function loadPgn(){
  const pgn=$('pgnInput').value.trim();
  if(!pgn){toast('Вставь PGN');return;}
  const newChess=new Chess();
  try {newChess.loadPgn(pgn);}catch(error){toast('Ошибка PGN: '+error.message);return;}
  generation++;
  engine.cancel();
  chess=newChess;
  settings.time=0;announcedFlag=null;clock.reset(0);
  const headers=chess.getHeaders();
  initialFen=headers.FEN||new Chess().fen();
  myColor='w';flipped=false;
  selected=null;hint=null;hintUsed=false;busy=false;
  const history=chess.history({verbose:true});
  lastMove=history[history.length-1]||null;
  persist();
  $('importBox').hidden=true;
  enterReview();
}

// Drag-and-drop via Pointer Events: touch, mouse and stylus work identically.
// The board element captures the pointer and survives re-renders of its squares.
const boardElement=$('board');
const cleanupDrag=()=>{
  const state=pointerDrag;
  pointerDrag=null;
  boardElement.classList.remove('drag-active');
  boardElement.querySelectorAll('.drag-origin').forEach(cell=>cell.classList.remove('drag-origin'));
  if(state?.ghost)state.ghost.remove();
};
boardElement.addEventListener('pointerdown',event=>{
  if(pointerDrag || event.isPrimary===false || (event.pointerType==='mouse' && event.button!==0))return;
  const cell=event.target.closest('.square');
  if(!cell)return;
  const game=retryChess||chess;
  const piece=game.get(cell.dataset.square);
  if(!piece || piece.color!==(retryChess?game.turn():activeColor()) ||
    (!retryChess && !checkTurn()))return;
  pointerDrag={id:event.pointerId,from:cell.dataset.square,
    x:event.clientX,y:event.clientY,piece,ghost:null};
  // Do not capture taps: captured pointers retarget the synthetic click
  // to the board, breaking quick tap-to-move on Android WebView.
});
boardElement.addEventListener('pointermove',event=>{
  const state=pointerDrag;
  if(!state || state.id!==event.pointerId)return;
  if(!state.ghost && Math.hypot(event.clientX-state.x,event.clientY-state.y)>9){
    try {boardElement.setPointerCapture(event.pointerId);} catch {}
    const ghost=document.createElement('img');
    ghost.src=pieceUrl(state.piece.color,state.piece.type);
    ghost.alt='';
    ghost.draggable=false;
    ghost.className='drag-ghost';
    state.angle=pieceAngle();
    const size=boardElement.getBoundingClientRect().width/8;
    ghost.style.width=size+'px';
    ghost.style.height=size+'px';
    document.body.appendChild(ghost);
    state.ghost=ghost;
    boardElement.classList.add('drag-active');
    selected=state.from;
    renderBoard();
  }
  if(state.ghost){
    event.preventDefault();
    state.ghost.style.transform='translate3d('+event.clientX+'px,'+event.clientY+'px,0) translate(-50%,-50%) rotate('+state.angle+'deg)';
  }
});
boardElement.addEventListener('pointerup',event=>{
  const state=pointerDrag;
  if(!state || state.id!==event.pointerId)return;
  if(!state.ghost){cleanupDrag();return;} // a tap is handled by click
  suppressBoardClickUntil=performance.now()+400;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.square');
  const to=target?.dataset.square;
  const game=retryChess||chess;
  const legal=to && game.moves({square:state.from,verbose:true}).filter(move=>move.to===to);
  cleanupDrag();
  if(legal?.length){
    if(legal.some(move=>move.promotion))showPromotion(state.from,to);
    else {
      dropPoint={to,x:event.clientX,y:event.clientY};
      attemptMove(state.from,to);
    }
  }else{
    selected=null;
    refresh();
  }
});
boardElement.addEventListener('pointercancel',()=>{
  if(pointerDrag){cleanupDrag();selected=null;refresh();}
});
boardElement.addEventListener('click',event=>{
  if(performance.now()<suppressBoardClickUntil)return;
  const cell=event.target.closest('.square');
  if(cell)selectSquare(cell.dataset.square);
});
$('newGameBtn').addEventListener('click',()=>botMenu.open());
$('openBotsBtn').addEventListener('click',()=>botMenu.open());
$('navBotsBtn').addEventListener('click',()=>botMenu.open());
$('navGameBtn').addEventListener('click',()=>{
  if(analysisOn)leaveReview();
  window.scrollTo({top:0,behavior:'smooth'});
});
$('navReviewBtn').addEventListener('click',()=>{
  if(!analysisOn)enterReview();
  if(analysisOn)window.scrollTo({top:0,behavior:'smooth'});
});
$('engineVersion').addEventListener('change',readForm);
$('playColor').addEventListener('change',readForm);
$('hintMode').addEventListener('change',readForm);
$('thinkTime').addEventListener('change',readForm);
$('levelInput').addEventListener('input',readForm);
$('undoBtn').addEventListener('click',undo);
$('hintBtn').addEventListener('click',()=>void requestHint());
$('autoHintBtn').addEventListener('click',()=>{
  settings.hintMode=settings.hintMode==='auto'?'all':'auto';
  hint=null;failedAutoHint=null;
  if(hintPending){hintPending=null;engine.cancel();}
  syncForm();persist();refresh();
});
$('flipBtn').addEventListener('click',()=>{flipped=!flipped;persist();refresh();});
$('autoFlipBtn').addEventListener('click',()=>{
  if(!isFriend()||analysisOn)return;
  settings.autoFlip=!settings.autoFlip;
  selected=null;persist();refresh();
});
$('reviewBtn').addEventListener('click',()=>analysisOn?leaveReview():enterReview());
$('exitReviewBtn').addEventListener('click',leaveReview);
$('boardExitBtn').addEventListener('click',leaveReview);
$('boardBestBtn').addEventListener('click',()=>$('reviewBestBtn').click());
$('boardKeyBtn').addEventListener('click',()=>$('reviewNextKeyBtn').click());
$('analyzeBtn').addEventListener('click',()=>void analyzeGame());
function jumpReview(index) {
  retryChess=null;selected=null;showBestArrow=false;
  viewIndex=Math.max(0,Math.min(report?.history.length || 0,index));
  refresh();
}
$('firstBtn').addEventListener('click',()=>jumpReview(0));
$('prevBtn').addEventListener('click',()=>jumpReview(viewIndex-1));
$('nextBtn').addEventListener('click',()=>jumpReview(viewIndex+1));
$('lastBtn').addEventListener('click',()=>jumpReview(report?.history?.length||0));
$('reviewNextKeyBtn').addEventListener('click',()=>{
  const keys=keyMoments(report?.rows || []);
  if(!keys.length)return;
  jumpReview(keys.find(ply=>ply>viewIndex) || keys[0]);
});
$('reviewBestBtn').addEventListener('click',()=>{
  if(!report)return;
  const from=Math.max(0,viewIndex-1);
  if(!report.best[from])return;
  retryChess=null;selected=null;viewIndex=from;showBestArrow=true;
  refresh();
  toast('Лучший ход: '+(bestSanAt(from)||report.best[from]));
});
$('reviewRetryBtn').addEventListener('click',()=>{
  if(!report?.complete)return;
  if(retryChess){retryChess=null;selected=null;refresh();return;}
  retryTarget=viewIndex===0?1:viewIndex;
  retryChess=new Chess(report.positions[retryTarget-1]);
  selected=null;showBestArrow=false;
  refresh();
});
$('evalChartSvg').addEventListener('click',event=>{
  if(!report)return;
  const box=event.currentTarget.getBoundingClientRect();
  const part=(event.clientX-box.left)/Math.max(1,box.width);
  jumpReview(Math.round(Math.min(1,Math.max(0,part))*report.history.length));
});
$('evalChartSvg').addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    jumpReview(viewIndex+(event.key==='ArrowRight'?1:-1));
  } else if(event.key==='Home'||event.key==='End'){
    event.preventDefault();
    jumpReview(event.key==='Home'?0:report.history.length);
  }
});
$('shareBtn').addEventListener('click',sharePgn);
$('importToggleBtn').addEventListener('click',()=>{$('importBox').hidden=!$('importBox').hidden;});
$('importBtn').addEventListener('click',loadPgn);
$('cancelPromotionBtn').addEventListener('click',hidePromotion);
window.dodarBack=()=>{
  if(botMenu.isOpen()){botMenu.close();return;}
  if(!$('promotionDialog').hidden){hidePromotion();return;}
  if(retryChess){retryChess=null;selected=null;refresh();return;}
  if(analysisOn){leaveReview();return;}
  if($('settingsDetails').open){$('settingsDetails').open=false;return;}
  toast('Используй кнопку «Назад», чтобы отменить ход');
};

loadSaved();
syncForm();
const botMenu=initializeBotMenu({
  settings,
  onClose(){if(!analysisOn&&!clock.flag&&!chess.isGameOver())clock.start(chess.turn());refresh();},
  onStart(choice){
    Object.assign(settings,{
      botId:choice.botId,
      color:choice.color,
      hintMode:choice.mode,
      pieces:choice.pieces,
      board:choice.board,
      match:choice.match==='friend'?'friend':'bot',time:validTime(choice.time),friendCoach:!!choice.friendCoach,autoFlip:!!choice.autoFlip,
      level:levelForElo(botById(choice.botId).elo)
    });
    syncForm();
    newGame();
    window.scrollTo(0,0);
  }
});
refresh();
if(!chess.history().length&&!clock.flag)botMenu.open();
else if(!chess.isGameOver()&&!clock.flag){
  clock.start(chess.turn());refresh();
  if(!isFriend()&&chess.turn()!==myColor)void makeEngineMove(generation);
}
setInterval(()=>{if(clock.seconds&&!analysisOn){checkFlag();renderClocks();}},100);
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();else{checkFlag();renderClocks();}});
