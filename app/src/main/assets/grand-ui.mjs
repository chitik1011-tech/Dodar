import {TEMPLATES,TREATIES} from './civil-diplomacy.mjs';
import {RESEARCH,POLICIES,INDUSTRIES} from './civil-nation.mjs';
import {GrandGame,SIZE,CHUNK,START,UNITS,BUILDINGS,TERRAIN,OTHER,botTurn} from './grand-game.mjs';
import {GrandMap} from './grand-map.mjs';
const $=id=>document.getElementById(id);
const sideName=s=>s==='w'?'Аврора':s==='b'?'Нова':'Нейтральный';
const resources={food:'Еда',wood:'Дерево',ore:'Руда',goods:'Товары',energy:'Энергия',steel:'Сталь'};
const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const SAVE='dodar-grand-v1';
let g=new GrandGame(),mode='bot',tab='city',cityId='w0',unitId=null,action=null,point=null,view=null,busy=false,worker=null,token=0,message='';
let guide=-1,template='standard';
const lessons=[['Страна и карта','Нажми «Домой», чтобы вернуться к столице. Перетаскивай карту и меняй масштаб. Серые земли ещё не открыты.'],['Строительство','Во вкладке «Города» выбери столицу и построй ферму и казарму.'],['Завершение хода','Нажимай «Конец хода», чтобы стройки завершились, а налоги пополнили бюджет.'],['Армия','После казармы завербуй новобранца. Учебный центр превращает его в пехоту или инженера.'],['Разведка','Построй аэродром и закажи разведывательный самолёт. Выбери его в армии, нажми «Движение» и отправь в неизвестную область.'],['Логистика','Станции и порты позволяют перевозить ресурсы между городами. Следи за запасами и балансом во вкладке «Экономика».'],['Дипломатия','Предложи перемирие или мир. После подписания можно торговать с другой державой.']];
function guideRender(){const l=lessons[guide];$('gGuide').hidden=!l;if(l){$('gGuideStep').textContent='ОБУЧЕНИЕ '+(guide+1)+' / '+lessons.length;$('gGuideTitle').textContent=l[0];$('gGuideText').textContent=l[1];$('gGuideNext').textContent=guide===lessons.length-1?'Готово':'Далее';}}
$('gGuideNext').onclick=()=>{guide++;guideRender();};$('gGuideClose').onclick=()=>{guide=-1;guideRender();};
let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE)||'null');}catch{}
$('gContinue').hidden=!saved?.state;
function persist(){try{saved={mode,state:g.snapshot()};localStorage.setItem(SAVE,JSON.stringify(saved));}catch{}}
function button(label,sub,fn,disabled=false,id=null){
 const b=document.createElement('button');if(id)b.dataset.action=id;b.disabled=disabled;
 const t=document.createElement('b');t.textContent=label;b.append(t);
 if(sub){const s=document.createElement('small');s.textContent=sub;b.append(s);}
 b.onclick=fn;return b;
}
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function group(parent,title,cls='g-grid'){parent.append(el('h3',title));const row=el('div',null,cls);parent.append(row);return row;}
function can(){return !busy&&!g.winner&&(mode==='friend'||g.turn==='w');}
function notify(text){message=text;$('gStatus').textContent=text;}
function change(fn,ok='Готово',fail='Действие недоступно'){if(!can())return;const done=fn();message=done?ok:fail;if(done)persist();render();}
function focusCity(id){cityId=id;unitId=null;action=null;tab='city';const c=g.city(id);point=c;view.focus(c.x,c.y,8);render();}
function focusUnit(id){unitId=id;action=null;tab='army';const u=g.unit(id);point=u;view.focus(u.x,u.y,12);render();}
function stocks(p,c){
 const r=el('div',null,'g-stock');for(const k of Object.keys(resources)){const d=el('div');d.append(el('small',resources[k]),el('b',String(c.stock[k])));r.append(d);}p.append(r);
}
function cityPanel(p){
 const list=group(p,'Города и столицы','g-list');
 for(const c of g.cities.filter(c=>c.owner===g.turn))list.append(button(c.name,(c.kind==='capital'?'Столица':c.kind==='port'?'Порт':'Город')+' · '+c.pop,()=>focusCity(c.id),false,'city-'+c.id));
 const c=g.city(cityId);if(!c||!g.known(g.turn,c.x,c.y)){p.append(el('p','Выбери город на карте.'));return;}
 p.append(el('h2',c.name));
 if(c.owner!==g.turn&&!g.visible(g.turn,c.x,c.y)){p.append(el('p','Информация устарела. Нужна разведка.'));return;}
 p.append(el('p',sideName(c.owner)+' · население '+c.pop+' · '+c.x+', '+c.y));
 if(c.owner===g.turn)stocks(p,c);
 if(c.owner!==g.turn){p.append(el('p','Чужой или нейтральный город. Для присоединения нужна наземная обученная фигура.'));return;}
 if(c.occupation)p.append(el('p','Оккупация: '+c.occupation+' ход. До интеграции производство и налоги снижены, новые заказы недоступны.'));
 const pop=g.population(c.id);p.append(el('p','Работники: '+pop.workers+' · резерв: '+pop.reserve+' · мобилизовано: '+pop.mobilized));
 const existing=Object.keys(c.buildings).map(k=>BUILDINGS[k].name);
 p.append(el('p','Постройки: '+(existing.join(', ')||'нет')));
 const q=group(p,'Очередь','g-list');
 if(!c.queue.length)q.append(el('p','Нет заказов'));
 for(const item of c.queue)q.append(el('div',(item.kind==='build'?BUILDINGS[item.type].name:UNITS[item.type].name)+' · '+item.left+' ход.','g-queue'));
 const buildings=group(p,'Строительство');
 for(const [k,d] of Object.entries(BUILDINGS))buildings.append(button(d.name,c.buildings[k]?'Построено':g.quoteBuild(k)+' ◉ · '+d.time+' ход.',()=>change(()=>g.build(c.id,k),'Строительство началось'),!can()||!g.canBuild(c.id,k),'build-'+k));
 p.append(el('h3','Шаблон подготовки пехоты и инженеров'));const preset=el('select');preset.id='gTemplate';
 for(const [k,d] of Object.entries(TEMPLATES)){const o=el('option',d.name+' · '+d.description);o.value=k;preset.append(o);}preset.value=template;preset.onchange=()=>{template=preset.value;render();};p.append(preset);
 const troops=group(p,'Вербовка и производство');
 for(const [k,d] of Object.entries(UNITS)){
  const r=d.training?g.units.find(u=>u.kind==='recruit'&&u.side===g.turn&&!u.training&&!u.carriedBy&&dist(u,c)<=3):null;
  const t=d.training?template:'standard';
  troops.append(button(d.name,g.quoteUnit(k,t)+' ◉ · '+(d.time+(d.training?TEMPLATES[t].turns:0))+' ход. · '+BUILDINGS[d.building].name+(d.training?' + новобранец':' · нужен резерв'),()=>change(()=>g.train(c.id,k,r?.id??null,t),'Заказ добавлен'),!can()||!g.canTrain(c.id,k,r?.id??null,t),'train-'+k));
 }
}
function armyPanel(p){
 p.append(el('h2','Армия'));const own=g.units.filter(u=>u.side===g.turn);
 if(!own.length){p.append(el('p','Армия пуста. Построй казарму и завербуй новобранца, затем обучи его в учебном центре.'));return;}
 const list=el('div',null,'g-list');p.append(list);
 for(const u of own){const d=UNITS[u.kind];list.append(button(d.name+' #'+u.id,u.training?'Обучается':u.carriedBy?'На борту':u.hp+'/'+d.hp+' HP · '+(u.supplied===false?'без снабжения':'снабжение'),()=>focusUnit(u.id),false,'unit-'+u.id));}
 const u=g.unit(unitId);if(!u||u.side!==g.turn)return;
 const d=UNITS[u.kind];p.append(el('h3',d.name+' #'+u.id),el('p','Клетка '+u.x+', '+u.y+' · здоровье '+u.hp+'/'+d.hp+' · ход '+d.speed+' · содержание '+d.upkeep+' ◉'));
 metric(p,'Шаблон',TEMPLATES[u.template].name);metric(p,'Готовность',u.readiness+'%');progress(p,u.readiness);metric(p,'Опыт',u.experience+'%');progress(p,u.experience);
 if(u.training||u.carriedBy)return;
 const row=el('div',null,'g-bar');p.append(row);
 const set=(a)=>{action=a;message='';render();};
 row.append(button('Движение',null,()=>set('move'),!can()||u.moved||['rail','sea'].includes(d.domain),'move'),button('Атака',null,()=>set('attack'),!can()||u.acted||!d.attack||g.diplomacy.status!=='war','attack'),button('Занять город',null,()=>set('capture'),!can()||u.acted||d.domain!=='land'||u.kind==='recruit','capture'));
 row.append(button('Отдых',u.resting?'Восстанавливается':'Восстановление за ход',()=>change(()=>g.restUnit(u.id),'Отдых назначен'),!can()||u.moved||u.acted,'rest'));
 if(u.kind==='recon')row.append(button('Экспедиция',u.order?'Маршрут задан':'Выбрать дальнюю точку',()=>set('expedition'),!can(),'expedition'));
 if(u.kind==='engineer')row.append(button('Мост · 45 ◉',null,()=>set('bridge'),!can()||u.acted,'bridge'));
 if(u.kind==='transport'){row.append(button('Погрузить',null,()=>set('load'),!can()||u.acted,'load'),button('Высадить',null,()=>set('unload'),!can()||u.acted||!g.units.some(v=>v.carriedBy===u.id),'unload'));}
 if(d.capacity)row.append(button('Маршрут',null,()=>{tab='logistics';render();}));
 row.append(button('Отмена',null,()=>{action=null;render();}));
 p.append(el('p','Движение и действие ограничены одним применением за ход. Наземные фигуры обходят горы, воду и болота.'));
}
function logisticsPanel(p){
 p.append(el('h2','Транспорт и снабжение'),el('p','Заведи станции или порты в двух своих городах. Построй поезд либо корабль, выбери груз и назначь маршрут. Поставка занимает несколько ходов.'));
 const list=group(p,'Маршруты','g-list');
 const routes=g.routes.filter(r=>g.unit(r.unit)?.side===g.turn);
 if(!routes.length)list.append(el('p','Нет маршрутов.'));
 for(const r of routes){const u=g.unit(r.unit);list.append(button(g.city(r.from).name+' → '+g.city(r.to).name,resources[r.resource]+' · '+(r.left?r.cargo+' / '+r.left+' ход.':'ожидает загрузки'),()=>change(()=>g.stopRoute(u.id),'Маршрут остановлен'),!can(),'route-'+r.id));}
 const fleet=g.units.filter(u=>u.side===g.turn&&UNITS[u.kind].capacity&&!u.route);
 // route IDs are positive; null means unassigned.
 if(!fleet.length){p.append(el('p','Нет свободных поездов или кораблей.'));return;}
 const r=el('div',null,'g-list');p.append(r);
 for(const u of fleet)r.append(button(UNITS[u.kind].name+' #'+u.id,'Вместимость '+UNITS[u.kind].capacity,()=>{unitId=u.id;render();},false,'fleet-'+u.id));
 const u=g.unit(unitId);if(!u||!fleet.includes(u))return;
 const source=g.cities.find(c=>c.owner===g.turn&&c.x===u.x&&c.y===u.y);
 const facility=u.kind==='ship'?'port':'station';
 if(!source){p.append(el('p','Нет станции отправления.'));return;}
 const dest=el('select');dest.id='gDest';
 for(const c of g.cities.filter(c=>c.owner===g.turn&&c.id!==source.id&&c.buildings[facility]&&(u.kind==='ship'||c.home===source.home))){const o=el('option',c.name);o.value=c.id;dest.append(o);}
 const cargo=el('select');cargo.id='gCargo';for(const [k,n] of Object.entries(resources)){const o=el('option',n);o.value=k;cargo.append(o);}
 p.append(el('h3','Отправление: '+source.name),el('label','Назначение'),dest,el('label','Тип груза'),cargo,button('Запустить поставки',null,()=>change(()=>g.route(u.id,source.id,dest.value,cargo.value),'Маршрут создан'),!can()||!dest.options.length,'route-start'));
}
function populationPanel(p){
 p.append(el('h2','Население'),el('p','Вербовка резервирует людей, а мобилизация снижает производство.'));
 for(const c of g.cities.filter(c=>c.owner===g.turn)){const a=g.population(c.id);p.append(el('h3',c.name),el('p','Всего '+c.pop+' · дети '+a.children+' · пожилые '+a.elderly+' · трудоспособные '+a.adult+' · работники '+a.workers+' · мобилизовано '+a.mobilized+' · резерв '+a.reserve+' · благополучие '+c.demography.wellbeing+'%'));}
}
function metric(p,k,v){const r=el('div',null,'g-metric');r.append(el('span',k),el('b',String(v)));p.append(r);}
function progress(p,percent){const bar=el('div',null,'g-progress'),fill=el('i');fill.style.width=Math.max(0,Math.min(100,percent))+'%';bar.append(fill);p.append(bar);}
function nationPanel(p){
 const n=g.nations[g.turn],cs=g.cities.filter(c=>c.owner===g.turn),pop=cs.reduce((v,c)=>v+c.pop,0),reserve=cs.reduce((v,c)=>v+g.population(c.id).reserve,0);
 p.append(el('h2','Государство · '+sideName(g.turn)));
 metric(p,'Политический капитал',n.political+' / 100');progress(p,n.political);
 metric(p,'Стабильность',n.stability+'%');progress(p,n.stability);
 metric(p,'Население',pop);metric(p,'Резерв',reserve);metric(p,'Города',cs.length);
 metric(p,'Государственный долг',g.finance.debt[g.turn]+' ◉');
 const row=group(p,'Экономический курс');
 for(const [k,d] of Object.entries(POLICIES))row.append(button(d.name,n.policy===k?'Действует':'20 полит. капитала · '+Math.round(d.tax*100)+'% налоги · '+Math.round(d.output*100)+'% выпуск',()=>change(()=>g.setPolicy(k),'Курс изменён'),!can()||n.policy===k||n.political<20,'policy-'+k));
 p.append(el('p','Политический капитал восстанавливается на 4 за ход. Стабильность зависит от курса и благополучия населения.'));
}
function diplomacyPanel(p){
 const d=g.diplomacy,enemy=OTHER(g.turn);p.append(el('h2','Дипломатия · '+sideName(enemy)),el('p','Договоры действуют для обеих держав. В мирное время и при перемирии атаки и захват чужих городов запрещены.'));
 metric(p,'Отношения',TREATIES[d.status]);if(d.status==='truce')metric(p,'До окончания',Math.max(0,d.until-g.round)+' раунд.');
 const row=group(p,'Договоры','g-grid');
 for(const k of ['truce','peace'])row.append(button(TREATIES[k],k==='truce'?'5 раундов · 10 полит. капитала':'Бессрочно · 10 полит. капитала',()=>change(()=>g.proposeTreaty(k),'Предложение отправлено'),!can()||!!d.proposal||d.status===k||d.status==='peace'||g.nations[g.turn].political<10,'treaty-'+k));
 row.append(button('Объявить войну','25 полит. капитала · −8 стабильности',()=>change(()=>g.declareWar(),'Мир прекращён'),!can()||d.status!=='peace'||g.nations[g.turn].political<25,'declare-war'));
 if(d.proposal){p.append(el('p',(d.proposal.from===g.turn?'Ожидает ответа: ':'Получено предложение: ')+TREATIES[d.proposal.kind]));if(d.proposal.from!==g.turn){const r=el('div',null,'g-bar');r.append(button('Принять',null,()=>change(()=>g.replyTreaty(true),'Договор подписан'),!can(),'treaty-accept'),button('Отклонить',null,()=>change(()=>g.replyTreaty(false),'Предложение отклонено'),!can(),'treaty-reject'));p.append(r);}}
 p.append(el('h3','Межгосударственная торговля'));
 if(d.trade){const t=d.trade;p.append(el('p',(t.from===g.turn?'Ожидает ответа: ':'Предложение: ')+t.amount+' '+resources[t.resource]+' за '+t.price+' ◉'));if(t.from!==g.turn){const r=el('div',null,'g-bar');r.append(button('Купить',null,()=>change(()=>g.answerTrade(true),'Сделка выполнена'),!can(),'trade-accept'),button('Отказаться',null,()=>change(()=>g.answerTrade(false),'Сделка отклонена'),!can(),'trade-reject'));p.append(r);}}
 else if(d.status!=='war'){
  const source=el('select'),resource=el('select'),amount=el('select');source.id='gTradeSource';resource.id='gTradeResource';amount.id='gTradeAmount';
  for(const c of g.cities.filter(c=>c.owner===g.turn)){const o=el('option',c.name);o.value=c.id;source.append(o);}
  for(const [k,v] of Object.entries(resources)){const o=el('option',v);o.value=k;resource.append(o);}
  for(const n of [5,10,20,30]){const o=el('option',n+' ед. · '+n*3+' ◉');o.value=n;amount.append(o);}
  const dest=g.city(enemy+'0');p.append(el('label','Город отправления'),source,el('label','Товар'),resource,el('label','Количество'),amount,button('Предложить продажу','Доставка в столицу другой державы',()=>change(()=>g.offerTrade(source.value,dest.id,resource.value,Number(amount.value)),'Сделка предложена'),!can()||!source.options.length||dest.owner!==enemy,'trade-offer'));
 }else p.append(el('p','Торговля между державами доступна после подписания договора.'));
 const log=group(p,'История отношений','g-list');for(const h of d.history.slice(-8).reverse())log.append(el('p','Раунд '+h.round+' · '+h.text));
}
function researchPanel(p){
 const n=g.nations[g.turn];p.append(el('h2','Исследования'),el('p','Одна программа исследований на державу. Новые технологии навсегда меняют экономику и снабжение.'));
 if(n.research){const d=RESEARCH[n.research.key];p.append(el('h3',d.name),el('p','Осталось '+n.research.left+' ход.'));progress(p,100*(d.turns-n.research.left)/d.turns);}
 const row=group(p,'Технологии');
 for(const [k,d] of Object.entries(RESEARCH)){const done=n.tech.includes(k),pending=n.research?.key===k,locked=d.requires&&!n.tech.includes(d.requires);row.append(button(d.name,done?'Изучено':pending?'Исследуется':(locked?'Требуется: '+RESEARCH[d.requires].name+' · ':'')+d.cost+' ◉ · '+d.turns+' ход. · '+d.desc,()=>change(()=>g.startResearch(k),'Исследование начато'),!can()||done||!!n.research||locked||g.money[g.turn]<d.cost,'research-'+k));}
}
function industryPanel(p){
 p.append(el('h2','Промышленность'),el('p','Производственные предприятия потребляют сырьё и энергию. Выпуск зависит от рабочих и износа.'));
 for(const c of g.cities.filter(c=>c.owner===g.turn)){
  p.append(el('h3',c.name));stocks(p,c);
  const row=el('div',null,'g-grid');p.append(row);
  for(const [k,d] of Object.entries(INDUSTRIES)){
   const a=c.industry[k],desc=Object.entries(d.input).map(([r,v])=>v+' '+resources[r]).join(' + ')+' → '+Object.entries(d.output).map(([r,v])=>v+' '+resources[r]).join(' + ');
   if(c.buildings[k])row.append(button(d.name,(a?.reason||'Ожидает первый ход')+' · выпуск '+(a?.output||0)+' · износ '+(a?.wear||0)+'% · ремонт 35 ◉',()=>change(()=>g.repairIndustry(c.id,k),'Предприятие обслужено'),!can()||!a?.wear||g.money[g.turn]<35,'repair-'+c.id+'-'+k));
   else row.append(button(d.name,g.quoteBuild(k)+' ◉ · '+d.time+' ход. · '+desc,()=>change(()=>g.build(c.id,k),'Строительство началось'),!can()||!g.canBuild(c.id,k),'industry-'+c.id+'-'+k));
  }
 }
}
function economyPanel(p){
 p.append(el('h2','Экономика'),el('p','Налоги зависят от населения и конъюнктуры. Цены меняются после каждого раунда; заводам нужны руда и дерево, населению — еда, войскам — товары.'));
 const rate=g.finance.tax[g.turn];p.append(el('p','Государственный долг: '+g.finance.debt[g.turn]+' ◉ · ставка налога '+rate+'%'));const tax=group(p,'Налоговая ставка','g-bar');for(const n of [10,20,30])tax.append(button(n+'%',null,()=>change(()=>g.setTax(n),'Ставка изменена'),!can()||rate===n,'tax-'+n));
 const l=g.last[g.turn];if(l)p.append(el('p','Последний ход: доход '+l.revenue+' · содержание '+l.expenses+' · произведено товаров '+l.production+' · дефицит '+l.deficit));
 for(const c of g.cities.filter(c=>c.owner===g.turn)){
  p.append(el('h3',c.name));stocks(p,c);
  const r=el('div',null,'g-grid');p.append(r);for(const [k,n] of Object.entries(resources)){r.append(button('Продать '+n.toLowerCase(),'10 ед.',()=>change(()=>g.marketSell(c.id,k,10),'Ресурсы проданы'),!can()||c.stock[k]<10,'sell-'+c.id+'-'+k));r.append(button('Купить '+n.toLowerCase(),'10 ед.',()=>change(()=>g.marketBuy(c.id,k,10),'Ресурсы куплены'),!can()||c.stock[k]+10>(c.buildings.depot?350:140),'buy-'+c.id+'-'+k));}
 }
 const ledger=group(p,'Последние операции','g-list');for(const e of g.finance.ledger[g.turn].slice(-12).reverse())ledger.append(el('p','Ход '+e.round+' · '+({construction:'Строительство',recruitment:'Вербовка',tax:'Налоги',upkeep:'Содержание',trade:'Торговля',interest:'Проценты',repayment:'Погашение',research:'Исследования',repair:'Ремонт'})[e.kind]+' · '+(e.amount>=0?'+':'')+e.amount+' ◉'));
}
function render(){
 $('gFaction').textContent=sideName(g.turn);$('gMoney').textContent=g.money[g.turn]+' ◉';$('gRound').textContent=g.round;
 const l=g.last[g.turn];$('gBalance').textContent=l?(l.revenue-l.expenses>=0?'+':'')+(l.revenue-l.expenses):'—';
 $('gExplored').textContent='Разведано: '+(g.explored[g.turn].size*CHUNK*CHUNK/ (SIZE*SIZE)*100).toFixed(3)+'% · '+g.cities.filter(c=>g.known(g.turn,c.x,c.y)).length+' поселений';
 $('gMarket').textContent='Рынок: стройка '+g.market.build+'% · еда '+g.market.food+'% · товары '+g.market.goods+'%';
 $('gEnd').disabled=!can();
 $('gStatus').textContent=g.winner?sideName(g.winner)+' победила':busy?'Бот управляет страной…':message||({move:'Нажми на клетку назначения.',expedition:'Выбери далёкую точку: разведчик будет лететь туда каждый ход.',attack:'Выбери вражескую фигуру.',capture:'Выбери город рядом с отрядом.',bridge:'Выбери соседнюю клетку реки или болота.',load:'Выбери свою фигуру рядом с самолётом.',unload:'Выбери свободную соседнюю клетку.'}[action]||'Выбери город или отряд. Карта: перетаскивание и масштаб.');
 for(const b of $('gTabs').children)b.classList.toggle('active',b.dataset.tab===tab);
 const n=g.nations[g.turn],cs=g.cities.filter(c=>c.owner===g.turn);$('gPolitical').textContent='◆ Политика '+n.political;$('gStability').textContent='Стаб. '+n.stability+'%';$('gManpower').textContent='Резерв '+cs.reduce((a,c)=>a+g.population(c.id).reserve,0);$('gFactories').textContent='Заводы '+cs.reduce((a,c)=>a+Object.keys(c.buildings).filter(k=>k==='factory'||Object.hasOwn(INDUSTRIES,k)).length,0);
 const p=$('gPanel');p.replaceChildren();({nation:nationPanel,diplomacy:diplomacyPanel,research:researchPanel,industry:industryPanel,city:cityPanel,army:armyPanel,logistics:logisticsPanel,economy:economyPanel,population:populationPanel}[tab])(p);
 const t=point&&g.known(g.turn,point.x,point.y)?g.world.details(point.x,point.y):null;
 $('gTile').textContent=t?TERRAIN[t.type]+' · '+t.x+', '+t.y+' · высота '+t.elevation+' · '+(t.owner===g.turn?'Своя территория':g.visible(g.turn,t.x,t.y)?sideName(t.owner):'Владелец неизвестен')+' · '+(t.passable?'проходимо':'преграда')+(t.resource?' · '+resources[t.resource]:''):'Клетка не разведана';
 $('gLog').textContent=g.log.slice(-6).reverse().join('\n');view?.setSelection(point);
}
function onMap(x,y){
 if(busy)return;
 const pt={x,y};point=pt;message='';
 const known=g.known(g.turn,x,y);
 if(!known&&!action){message='Неизведанная территория · '+x+', '+y+' · отправь разведку';render();return;}
 const c=g.cities.filter(c=>g.known(g.turn,c.x,c.y)&&dist(c,pt)<=Math.max(2,8/view.scale)).sort((a,b)=>dist(a,pt)-dist(b,pt))[0];
 const u=g.units.filter(u=>!u.carriedBy&&(u.side===g.turn||g.visible(g.turn,u.x,u.y))&&(dist(u,pt)<=Math.max(1,6/view.scale)||((UNITS[u.kind].size||1)>1&&x>=u.x&&x<u.x+UNITS[u.kind].size&&y>=u.y&&y<u.y+UNITS[u.kind].size))).sort((a,b)=>dist(a,pt)-dist(b,pt))[0];
 if(action&&can()){
  const a=action,fn={move:()=>g.move(unitId,x,y),expedition:()=>g.expedition(unitId,x,y),attack:()=>u&&g.attack(unitId,u.id),capture:()=>c&&g.capture(unitId,c.id),bridge:()=>g.bridge(unitId,x,y),load:()=>u&&g.load(unitId,u.id),unload:()=>g.unload(unitId,x,y)}[a];
  if(fn&&fn()){action=null;message='Действие выполнено';persist();}else message='Недоступно · проверь расстояние, преграды и снабжение';
 }else if(u&&u.side===g.turn){unitId=u.id;tab='army';}else if(c){cityId=c.id;tab='city';}else message=(known?TERRAIN[g.world.terrain(x,y)]:'Неизведанная территория')+' · '+x+', '+y;
 render();
}
function stop(){token++;worker?.terminate();worker=null;busy=false;}
function activate(){
 $('gSetup').hidden=true;$('gPlay').hidden=false;
 if(!view)view=new GrandMap($('gMap'),g,onMap);else view.setGame(g);
 cityId=g.turn+'0';unitId=null;action=null;point=g.city(cityId);tab='city';message='';view.focus(point.x,point.y,5);render();
 if(mode==='bot'&&g.turn==='b'&&!g.winner)runBot();
}
function runBot(){
 busy=true;render();const job=++token;
 const finish=s=>{if(job!==token)return;worker?.terminate();worker=null;g=GrandGame.restore(s);busy=false;view.setGame(g);cityId=g.turn+'0';unitId=null;action=null;persist();render();};
 try{worker=new Worker('./grand-worker.mjs',{type:'module'});worker.onmessage=e=>finish(e.data);worker.onerror=()=>{g.endTurn();finish(g.snapshot());};worker.postMessage(g.snapshot());}
 catch{setTimeout(()=>{if(job===token){botTurn(g);finish(g.snapshot());}},0);}
}
$('gMode').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;for(const x of $('gMode').children)x.classList.toggle('active',x===b);};
$('gStart').onclick=()=>{stop();g=new GrandGame(Math.floor(Math.random()*1e8));guide=$('gTutorial').checked?0:-1;guideRender();persist();activate();};
$('gContinue').onclick=()=>{if(!saved?.state)return;stop();mode=saved.mode;g=GrandGame.restore(saved.state);activate();};
$('gNew').onclick=()=>{persist();stop();saved={mode,state:g.snapshot()};$('gContinue').hidden=false;$('gPlay').hidden=true;$('gSetup').hidden=false;};
$('gEnd').onclick=()=>{if(!can())return;g.endTurn();unitId=null;action=null;cityId=g.turn+'0';message='';persist();if(mode==='bot'&&g.turn==='b')runBot();else{point=g.city(cityId);view.focus(point.x,point.y,5);render();}};
$('gTabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;action=null;render();}};
document.querySelector('.g-mapmodes').onclick=e=>{const b=e.target.closest('[data-mapmode]');if(!b)return;for(const x of b.parentElement.children)x.classList.toggle('active',x===b);view?.setMode(b.dataset.mapmode);};
$('gZoomIn').onclick=()=>view?.zoom(1.5);$('gZoomOut').onclick=()=>view?.zoom(1/1.5);$('gOverview').onclick=()=>view?.overview();$('gCapital').onclick=()=>focusCity(g.turn+'0');
window.dodarBack=()=>{if(view)persist();stop();location.href='./index.html';};window.addEventListener('pagehide',()=>{if(view)persist();stop();view?.dispose();});
