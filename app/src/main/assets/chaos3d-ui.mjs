import {Chaos3D,CELLS,LEVELS,coord,at,layer,label,checked3D,bot3D} from './chaos3d-game.mjs';
import {SIZE,TYPES,isRoyal,opposite,square} from './meme-game.mjs';
import {art} from './chaos3d-art.mjs';
import {ChessClock,formatClock,validTime} from './clock.mjs';
const $=id=>document.getElementById(id),PLANE=SIZE*SIZE;
let game=new Chaos3D(),mode='bot',active=1,selected=null,ability=null,busy=false,ended=null,playing=false,worker=null,token=0,scene=null,gridView=false,sceneFailed=false,loading=false;
const clock=new ChessClock(),grid=$('worldGrid'),host=$('worldScene'),artCache=new Map();
const image=p=>{if(!artCache.has(p))artCache.set(p,art(p));return artCache.get(p);};
const color=c=>c==='w'?'Белые':'Чёрные';
for(let i=0;i<PLANE;i++){const b=document.createElement('button');b.type='button';b.setAttribute('role','gridcell');b.onclick=()=>pick(active*PLANE+i);grid.append(b);}
function choices(){return ability==='kill'?game.ability('kill'):selected===null?[]:ability==='teleport'?game.ability('teleport',selected):game.moves(selected);}
function canAct(){return playing&&!busy&&!ended&&(mode==='friend'||game.turn==='w');}
function stop(){token++;worker?.terminate();worker=null;busy=false;}
function times(){
 for(const [id,c] of [['worldWhiteTime','w'],['worldBlackTime','b']]){$(id).textContent=clock.seconds?formatClock(clock.remaining(c)):(game.turn===c&&!ended?'Ход':'');}
}
function tick(){if(!playing||ended)return false;if(clock.tick()){ended={winner:opposite(clock.flag),reason:'Время вышло'};stop();selected=null;ability=null;render();return true;}return false;}
function view(){
 host.hidden=gridView||sceneFailed;
 grid.hidden=!host.hidden;
 $('worldView').textContent=host.hidden?'3D-вид':'2D-вид';
 $('worldView').disabled=sceneFailed;
 for(const id of ['worldLeft','worldRight','worldNear','worldFar','worldTop'])$(id).disabled=host.hidden||!scene;
 $('worldRenderNote').textContent=sceneFailed?'WebGL недоступен. Можно играть на всех трёх уровнях в виде сверху.':gridView?'Вид сверху активного этажа. Правила 3D остаются.':loading?'Загрузка 3D-движка…':'Проведи по сцене, чтобы повернуть камеру. Нажми на фигуру и клетку.';
}
function render(animate=false){
 const options=canAct()?choices():[],targets=options.map(m=>m.to),targetSet=new Set(targets),checked=checked3D(game.board,game.turn),red=new Set(checked);
 const last=game.history.at(-1)?.move;
 for(const button of $('worldLevels').children){const y=Number(button.dataset.level);button.classList.toggle('active',y===active);button.setAttribute('aria-pressed',String(y===active));button.querySelector('small').textContent=targets.filter(t=>layer(t)===y).length+' ходов';}
 for(let i=0;i<PLANE;i++){
  const n=active*PLANE+i,b=grid.children[i],p=game.board[n],{x,z}=coord(n);
  b.className=[(x+z)%2?'dark':'light',targetSet.has(n)?'target':'',selected===n?'selected':'',red.has(n)?'checked':''].join(' ');
  b.dataset.cell=String(n);b.dataset.piece=p||'';b.setAttribute('aria-label',label(n)+(p?' '+TYPES[p[1]].name:''));
  if(b.dataset.drawn!==(p||'')){b.replaceChildren();if(p){const img=document.createElement('img');img.src=image(p);img.alt='';b.append(img);}b.dataset.drawn=p||'';}
 }
 if(scene&&!gridView&&!sceneFailed)scene.setState(game.board,active,selected,targets,checked,last,animate&&clock.seconds!==60);
 for(const [id,c] of [['worldWhitePowers','w'],['worldBlackPowers','b']])$(id).textContent='Удар '+Number(game.powers[c].kill)+' · Телепорт '+Number(game.powers[c].teleport);
 for(const [id,k] of [['worldKill','kill'],['worldTeleport','teleport']]){$(id).disabled=!canAct()||!game.powers[game.turn][k];$(id).setAttribute('aria-pressed',String(ability===k));}
 $('worldDown').disabled=!canAct()||selected===null||ability==='kill'||!targets.some(t=>layer(t)===layer(selected)-1);
 $('worldUp').disabled=!canAct()||selected===null||ability==='kill'||!targets.some(t=>layer(t)===layer(selected)+1);
 $('worldUndo').disabled=!game.history.length||!!clock.flag;
 $('worldSelected').textContent=ability==='kill'?'Выбери вражескую фигуру на любом этаже.':selected!==null?TYPES[game.board[selected][1]].name+' · '+label(selected)+' · '+TYPES[game.board[selected][1]].rule+(ability==='teleport'?' · Телепорт':''):ability==='teleport'?'Выбери свою фигуру для телепорта.':'Выбери фигуру, затем клетку или другой этаж.';
 $('worldStatus').textContent=ended?(ended.winner?color(ended.winner)+' победили':'Ничья')+' · '+ended.reason:busy?'Бот думает…':(checked.length?'Шах! · ':'')+'Ход: '+color(game.turn);
 $('worldHistory').textContent=game.history.map(h=>h.notation).join('   ');
 times();view();
}
async function initScene(){
 if(scene||loading||sceneFailed)return;
 loading=true;view();
 try{const {ChaosScene}=await import('./chaos3d-scene.mjs');scene=new ChaosScene(host,pick);host.addEventListener('scene-lost',()=>{sceneFailed=true;scene.dispose();scene=null;view();render();});}
 catch(e){console.warn('3D unavailable',e);sceneFailed=true;}
 finally{loading=false;view();if(playing)render();}
}
function pick(n){
 if(!canAct()||tick())return;
 if(ability==='kill'){if(choices().some(m=>m.to===n))play(null,n,'kill');return;}
 if(selected!==null&&choices().some(m=>m.to===n)){play(selected,n,ability);return;}
 selected=game.board[n]?.[0]===game.turn&&n!==selected&&(!ability||!isRoyal(game.board[n]))?n:null;
 render();
}
function play(from,to,kind=null){
 if(!playing||ended||tick())return;
 const t=clock.now();if(!game.move(from,to,kind))return;
 selected=null;ability=null;active=layer(to);ended=game.outcome();clock.move(opposite(game.turn),game.turn,!!ended,t);
 const reply=!ended&&mode==='bot'&&game.turn==='b';busy=reply;render(true);
 if(reply)schedule();
}
function schedule(){
 busy=true;const job=++token;
 const finish=m=>{if(job!==token||!playing||ended)return;worker?.terminate();worker=null;busy=false;if(tick())return;if(m)play(m.from??null,m.to,m.kind||null);else{ended=game.outcome();render();}};
 try{worker=new Worker('./chaos3d-worker.mjs',{type:'module'});worker.onmessage=e=>finish(e.data);worker.onerror=()=>{if(job===token)finish(game.moves()[0]||game.ability('kill')[0]||game.ability('teleport')[0]||null);};worker.postMessage({board:game.board,color:game.turn,powers:game.powers});}
 catch{setTimeout(()=>{if(job===token)finish(bot3D(game.board,game.turn,game.powers));},0);}
}
$('worldMode').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;for(const x of $('worldMode').children){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));}};
$('worldStart').onclick=()=>{stop();game=new Chaos3D();active=1;selected=null;ability=null;ended=null;playing=true;clock.reset(validTime($('worldTime').value));clock.start('w');$('worldSetup').hidden=true;$('worldGame').hidden=false;render();void initScene();};
$('worldReset').onclick=()=>{stop();playing=false;clock.pause();selected=null;ability=null;$('worldSetup').hidden=false;$('worldGame').hidden=true;};
$('worldLevels').onclick=e=>{const b=e.target.closest('[data-level]');if(b){active=Number(b.dataset.level);render();}};
for(const [id,delta] of [['worldDown',-1],['worldUp',1]])$(id).onclick=()=>{if(selected===null)return;const y=layer(selected)+delta;if(y<0||y>=LEVELS)return;const targets=choices().filter(m=>layer(m.to)===y);if(!targets.length)return;active=y;if(targets.length===1&&ability!=='teleport')play(selected,targets[0].to,ability);else render();};
for(const [id,k] of [['worldKill','kill'],['worldTeleport','teleport']])$(id).onclick=()=>{if(!canAct())return;ability=ability===k?null:k;selected=null;render();};
$('worldCancel').onclick=()=>{selected=null;ability=null;render();};
$('worldUndo').onclick=()=>{if(!game.history.length||clock.flag)return;stop();let n=0;if(game.undo())n++;if(mode==='bot'&&game.turn==='b'&&game.undo())n++;selected=null;ability=null;ended=null;active=game.history.length?layer(game.history.at(-1).move.to):1;clock.undo(n,game.turn);render();};
$('worldLeft').onclick=()=>scene?.orbit(-Math.PI/6);$('worldRight').onclick=()=>scene?.orbit(Math.PI/6);$('worldNear').onclick=()=>scene?.zoom(.83);$('worldFar').onclick=()=>scene?.zoom(1.2);$('worldTop').onclick=()=>scene?.top();
$('worldView').onclick=()=>{if(sceneFailed)return;gridView=!gridView;view();render();if(!gridView)scene?.fit();};
setInterval(()=>{if(playing&&!ended){tick();times();}},100);
window.dodarBack=()=>{stop();location.href='./index.html';};
window.addEventListener('pagehide',()=>{stop();scene?.dispose();});
