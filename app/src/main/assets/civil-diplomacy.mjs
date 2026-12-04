// Bilateral diplomacy for the two fictional factions. No external services.
export const TREATIES={war:'Война',truce:'Перемирие',peace:'Мир'};
export const TEMPLATES={
 standard:{name:'Линейный',cost:0,turns:0,readiness:75,description:'Стандартная подготовка'},
 guard:{name:'Гвардейский',cost:55,turns:1,readiness:95,description:'Дольше и дороже обучается, выше начальная готовность'},
 reserve:{name:'Резервный',cost:-25,turns:0,readiness:50,description:'Дешевле, требует восстановления готовности'}
};
export function relations(){return {status:'war',until:0,proposal:null,trade:null,history:[]};}
const other=s=>s==='w'?'b':'w';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function atWar(g){return g.diplomacy.status==='war';}
function record(g,text){g.diplomacy.history.push({round:g.round,text});if(g.diplomacy.history.length>60)g.diplomacy.history.shift();g.note(text);}
export function propose(g,kind){
 const d=g.diplomacy;if(g.winner||!['truce','peace'].includes(kind)||d.proposal||d.status===kind||d.status==='peace'||g.nations[g.turn].political<10)return false;
 g.nations[g.turn].political-=10;d.proposal={from:g.turn,kind};record(g,'Предложено: '+TREATIES[kind]);return true;
}
export function reply(g,accept){
 const d=g.diplomacy,p=d.proposal;if(g.winner||!p||p.from===g.turn||typeof accept!=='boolean')return false;
 d.proposal=null;if(accept){d.status=p.kind;d.until=p.kind==='truce'?g.round+5:0;record(g,'Договор подписан: '+TREATIES[p.kind]);}else record(g,'Договор отклонён');return true;
}
export function declare(g){
 const d=g.diplomacy,n=g.nations[g.turn];if(g.winner||d.status!=='peace'||n.political<25)return false;
 n.political-=25;n.stability=clamp(n.stability-8,0,100);d.status='war';d.trade=null;d.proposal=null;record(g,'Мирный договор прекращён');return true;
}
export function offerTrade(g,from,to,resource,amount){
 const d=g.diplomacy,a=g.city(from),b=g.city(to);
 if(g.winner||atWar(g)||d.trade||!a||!b||a.owner!==g.turn||b.owner!==other(g.turn)||!['food','wood','ore','goods','steel','energy'].includes(resource)||!Number.isInteger(amount)||amount<5||amount>30||a.stock[resource]<amount)return false;
 d.trade={from:g.turn,source:from,dest:to,resource,amount,price:amount*3};return true;
}
export function answerTrade(g,accept){
 const d=g.diplomacy,t=d.trade;if(g.winner||!t||t.from===g.turn||typeof accept!=='boolean')return false;
 if(!accept){d.trade=null;return true;}
 const a=g.city(t.source),b=g.city(t.dest);
 if(atWar(g)||a?.owner!==t.from||b?.owner!==g.turn||a.stock[t.resource]<t.amount||b.stock[t.resource]+t.amount>(b.buildings.depot?350:140)||g.money[g.turn]<t.price)return false;
 a.stock[t.resource]-=t.amount;b.stock[t.resource]+=t.amount;g.money[g.turn]-=t.price;g.money[t.from]+=t.price;
 g.financeRecord('trade',-t.price);g.finance.ledger[t.from].push({round:g.round,kind:'trade',amount:t.price});if(g.finance.ledger[t.from].length>160)g.finance.ledger[t.from].shift();
 d.trade=null;record(g,'Межгосударственная торговая сделка выполнена');return true;
}
export function diplomacyTick(g){const d=g.diplomacy;if(d.status==='truce'&&g.round>=d.until){d.status='war';d.until=0;d.trade=null;record(g,'Срок перемирия истёк');}}
export function initUnit(u){u.template??='standard';u.readiness??=TEMPLATES[u.template]?.readiness??75;u.experience??=0;u.resting??=false;return u;}
export function rest(g,id){const u=g.unit(id);if(g.winner||!u||u.side!==g.turn||u.training||u.carriedBy||u.moved||u.acted)return false;initUnit(u);u.moved=true;u.acted=true;u.resting=true;return true;}
export function unitTick(u,maxHP){initUnit(u);if(u.resting&&u.supplied!==false){u.readiness=clamp(u.readiness+18,0,100);u.hp=Math.min(maxHP,u.hp+Math.max(1,Math.floor(maxHP*.08)));}else u.readiness=clamp(u.readiness+(u.supplied===false?-8:u.acted?-5:u.moved?-2:4),0,100);u.resting=false;}
export function gameStrength(u){initUnit(u);return (.65+.35*u.readiness/100)*(1+Math.min(100,u.experience)/500);}
