import {Strategy,COST,N,CELLS,xy,footprint,name,royal,label,chooseAction} from './strategy-game.mjs';
import {art} from './chaos3d-art.mjs';
import {opposite} from './meme-game.mjs';
const $=id=>document.getElementById(id);
let g=new Strategy(),mode='bot',selected=null,action=null,busy=false,playing=false,token=0,worker=null,scene=null,view3D=false,failed=false,loading=false;
const board=$('strBoard'),icons={plain:'',forest:'♣',factory:'▤',rock:'▲',swamp:'≈',bridge:'═'};
const terrainNames={plain:'Поле',forest:'Лес +10',factory:'Завод +24',rock:'Скала',swamp:'Болото',bridge:'Мост'};
const shopNames={bridge:'Мост',worker:'Рабочий',recruit:'Пиксель',cat:'Кот',frog:'Лягушка',capy:'Капибара',tank:'Танк 3×3',plane:'Самолёт',bomb:'Бомба 3×3'};
const sideName=c=>c==='w'?'Золотые':'Синие';
const images=new Map();
function unitArt(u){
 const key=u.side+u.kind;if(images.has(key))return images.get(key);
 const c=u.side==='w'?'#e6b55e':'#5285dc';
 let a;
 if(u.kind==='tank'||u.kind==='plane'||u.kind==='worker'){
  const paths={tank:'<rect x="7" y="6" width="17" height="88" rx="5" fill="#252c32"/><rect x="76" y="6" width="17" height="88" rx="5" fill="#252c32"/><path d="M10 15h11m-11 13h11m-11 13h11m-11 13h11m-11 13h11m-11 13h11m58-65h11m-11 13h11m-11 13h11m-11 13h11m-11 13h11m-11 13h11" stroke="#85908d"/><rect x="23" y="14" width="54" height="73" rx="8" fill="'+c+'"/><rect x="31" y="34" width="38" height="36" rx="10" fill="'+c+'"/><rect x="46" y="3" width="8" height="42" rx="2" fill="#343a3a"/><circle cx="50" cy="52" r="9" fill="#3c484b"/>',plane:'<path d="M50 4 57 37 91 61 91 72 56 60 56 81 67 90 67 96 50 91 33 96 33 90 44 81 44 60 9 72 9 61 43 37Z" fill="'+c+'"/><path d="M50 13 54 37 46 37Z" fill="#b9e8ef"/>',worker:'<circle cx="50" cy="34" r="24" fill="'+c+'"/><path d="M17 89V74q0-22 33-22t33 22v15Z" fill="'+c+'"/><path d="M21 32Q21 5 50 5t29 27H21Z" fill="#f3d16f"/><path d="M15 32h70" stroke="#343a3a" stroke-width="7"/>'};
  a='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="#25343c" stroke-width="3" stroke-linejoin="round">'+paths[u.kind]+'</g></svg>');
 }else a=art(key);
 images.set(key,a);return a;
}
for(let i=0;i<CELLS;i++){
 const c=document.createElement('button');c.type='button';c.dataset.cell=i;c.setAttribute('role','gridcell');c.addEventListener('click',()=>pick(i));board.append(c);
}
for(const [k,cost] of Object.entries(COST)){
 const b=document.createElement('button');b.dataset.buy=k;b.setAttribute('aria-pressed','false');
 const n=document.createElement('b'),price=document.createElement('small');n.textContent=shopNames[k];price.textContent=cost+' монет';b.append(n,price);
 b.onclick=()=>{if(!canAct())return;selected=null;action=action===k?null:k;render();};$('strShop').append(b);
}
function canAct(){return playing&&!busy&&!g.winner&&(mode==='friend'||g.turn==='w');}
function options(){
 if(!canAct())return [];
 if(action==='shoot')return g.shots(selected);
 if(action&&Object.hasOwn(COST,action))return g.purchase(action);
 return selected===null?[]:g.moves(selected);
}
function showView(){
 $('strViewport').hidden=view3D&&!failed;$('strScene').hidden=!view3D||failed;
 $('strOrbit').hidden=!view3D||failed;$('strTop').hidden=!view3D||failed;
 $('strView').textContent=view3D&&!failed?'2D':'3D';$('strView').disabled=failed;
 $('strView').setAttribute('aria-pressed',String(view3D&&!failed));
}
function render(){
 const opts=options(),targets=new Set(opts.flatMap(a=>a.kind==='shoot'||a.kind==='bomb'?footprint(g.unitAt(a.to)):a.kind==='buy'&&a.unit==='tank'?footprint({kind:'tank',at:a.to}):[a.to]));
 const anchors=new Set(opts.map(a=>a.to));
 for(let i=0;i<CELLS;i++){
  const c=board.children[i],u=g.unitAt(i),[x,y]=xy(i),t=g.map[i];
  c.className=['str-cell',t,(x+y)%2?'dark':'',targets.has(i)?'target':'',u?.id===selected?'selected':''].join(' ');
  c.dataset.terrain=t;c.dataset.unit=u?String(u.id):'';c.dataset.kind=u?.kind||'';c.dataset.side=u?.side||'';c.dataset.target=anchors.has(i)?'yes':'no';
  c.setAttribute('aria-label',label(i)+' · '+terrainNames[t]+(u?' · '+sideName(u.side)+' '+name(u):''));
  if(c.dataset.drawn!==t){c.replaceChildren();const span=document.createElement('span');span.className='terrain';span.textContent=icons[t];c.append(span);c.dataset.drawn=t;}
 }
 for(const i of board.querySelectorAll('.str-unit'))i.remove();
 for(const u of g.units){
  const [x,y]=xy(u.at),n=u.kind==='tank'?3:1,img=document.createElement('img');img.className='str-unit '+(u.kind==='tank'?'tank':'')+(selected===u.id?' sel':'')+(targets.has(u.at)?' hit':'');
  img.src=unitArt(u);img.alt='';img.draggable=false;img.style.left=x*100/N+'%';img.style.top=y*100/N+'%';img.style.width=n*100/N+'%';img.style.height=n*100/N+'%';img.dataset.id=u.id;board.append(img);
 }
 // Cells remain the first 256 children. Overlays never receive pointer events.
 for(const c of ['w','b']){
  const k=c.toUpperCase();$('strMoney'+k).textContent=g.money[c]+' ◉';$('strIncome'+k).textContent='+'+g.income(c)+' / ход';$('str'+k).classList.toggle('active',g.turn===c&&!g.winner);
 }
 $('strRound').textContent=g.round;
 $('strStatus').textContent=g.winner?sideName(g.winner)+' победили!':busy?'Бот планирует ход…':'Ход: '+sideName(g.turn);
 const u=g.get(selected);
 $('strSelected').textContent=action==='shoot'?'Выбери вражескую цель в радиусе.':action==='bridge'?'Выбери болото рядом со своим рабочим.':action==='bomb'?'Выбери вражескую фигуру. Зона взрыва 3×3.':action?'Выбери свободную площадку в своей зоне.':u?name(u)+' · '+terrainNames[g.map[u.at]]+(u.kind==='tank'?' · 9 клеток, огонь отдельным ходом':''):'Выбери фигуру или купи подкрепление.';
 $('strShoot').disabled=!canAct()||!u||!g.shots(u.id).length;$('strShoot').setAttribute('aria-pressed',String(action==='shoot'));
 $('strWait').disabled=!canAct();$('strUndo').disabled=!g.history.length;
 for(const b of $('strShop').children){const k=b.dataset.buy;b.disabled=!canAct()||!g.purchase(k).length;b.setAttribute('aria-pressed',String(action===k));}
 $('strLog').textContent=g.history.slice(-12).map(h=>sideName(h.side)+': '+h.note+' · +'+h.earned+' ◉').join('\n');
 $('strLog').scrollTop=$('strLog').scrollHeight;
 if(scene&&view3D&&!failed)scene.state(g,selected,[...targets]);
 showView();
}
function pick(i){
 if(!canAct())return;
 const opts=options(),hit=opts.find(a=>a.to===i)||opts.find(a=>['shoot','bomb'].includes(a.kind)&&g.unitAt(i)?.id===g.unitAt(a.to)?.id);
 if(hit){play(hit);return;}
 if(action&&action!=='shoot')return;
 const u=g.unitAt(i);selected=u?.side===g.turn&&u.id!==selected?u.id:null;action=null;render();
}
function stop(){token++;worker?.terminate();worker=null;busy=false;}
function play(a){
 if(!playing||g.winner||!g.act(a))return;
 selected=null;action=null;busy=!g.winner&&mode==='bot'&&g.turn==='b';render();
 if(busy)schedule();
}
function schedule(){
 const job=++token;
 const finish=a=>{if(job!==token||!playing||g.winner)return;worker?.terminate();worker=null;busy=false;play(a||{kind:'wait'});};
 try{worker=new Worker('./strategy-worker.mjs',{type:'module'});worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish({kind:'wait'});worker.postMessage(g.snapshot());}
 catch{setTimeout(()=>{if(job===token)finish(chooseAction(g));},0);}
}
$('strMode').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;for(const x of $('strMode').children)x.classList.toggle('active',x===b);};
$('strStart').onclick=()=>{stop();g=new Strategy();selected=null;action=null;playing=true;$('strSetup').hidden=true;$('strPlay').hidden=false;render();};
$('strReset').onclick=()=>{stop();playing=false;selected=null;action=null;$('strSetup').hidden=false;$('strPlay').hidden=true;};
$('strShoot').onclick=()=>{if(canAct()){action=action==='shoot'?null:'shoot';render();}};
$('strWait').onclick=()=>{if(canAct())play({kind:'wait'});};
$('strCancel').onclick=()=>{selected=null;action=null;render();};
$('strUndo').onclick=()=>{stop();if(g.undo()&&mode==='bot'&&g.turn==='b')g.undo();selected=null;action=null;render();};
$('strZoom').onclick=()=>{if(view3D&&scene){scene.zoom();return;}const v=$('strViewport');v.classList.toggle('zoom');$('strZoom').setAttribute('aria-pressed',String(v.classList.contains('zoom')));};
$('strOrbit').onclick=()=>scene?.orbit();$('strTop').onclick=()=>scene?.top();
$('strView').onclick=async()=>{
 if(failed||loading)return;
 view3D=!view3D;showView();
 if(view3D&&!scene){loading=true;try{const {StrategyScene}=await import('./strategy-scene.mjs');scene=new StrategyScene($('strScene'),pick);$('strScene').addEventListener('str-lost',()=>{failed=true;view3D=false;scene?.dispose();scene=null;showView();});}catch(e){failed=true;view3D=false;console.warn('3D unavailable',e);}finally{loading=false;}}
 if(scene&&view3D)scene.fit();render();
};
window.dodarBack=()=>{stop();location.href='./index.html';};window.addEventListener('pagehide',()=>{stop();scene?.dispose();});
