// Abstract game-state government and research. All values are fictional.
export const RESEARCH={
 agriculture:{name:'Механизация сельского хозяйства',cost:140,turns:3,desc:'+30% выпуска еды'},
 industry:{name:'Серийное производство',cost:220,turns:4,desc:'+25% выпуска товаров'},
 logistics:{name:'Транспортная координация',cost:180,turns:3,desc:'+50% радиуса складов'},
 education:{name:'Система образования',cost:160,turns:3,desc:'+1 благополучие города за ход'},
 administration:{name:'Государственное управление',cost:180,turns:4,desc:'+10% налоговых доходов'},
 energy:{name:'Энергетическая сеть',cost:200,turns:4,desc:'+25% выработки энергии',requires:'industry'}
};
export const POLICIES={civil:{name:'Гражданская экономика',tax:1.10,output:1.12,upkeep:1,stability:1},balanced:{name:'Смешанная экономика',tax:1,output:1,upkeep:1,stability:0},mobilized:{name:'Мобилизация',tax:.85,output:.92,upkeep:.85,stability:-1}};
export const INDUSTRIES={
 power:{name:'Электростанция',cost:280,time:3,upkeep:8,workers:8,input:{wood:2},output:{energy:16}},
 steel:{name:'Металлургия',cost:340,time:3,upkeep:10,workers:10,input:{ore:4,energy:3},output:{steel:8}},
 workshops:{name:'Машиностроение',cost:380,time:3,upkeep:11,workers:10,input:{steel:3,energy:3},output:{goods:10}},
 textile:{name:'Текстильная фабрика',cost:210,time:2,upkeep:6,workers:8,input:{wood:3,energy:2},output:{goods:6}},
 foodworks:{name:'Пищевой комбинат',cost:210,time:2,upkeep:6,workers:6,input:{food:5,energy:2},output:{goods:7}}
};
export function nationState(){return {w:one(),b:one()};}
function one(){return {policy:'balanced',stability:75,political:40,research:null,tech:[],history:[]};}
export function normalizeCity(c){c.stock.energy??=0;c.stock.steel??=0;c.industry??={};}
export function research(g,k){const n=g.nations[g.turn],d=RESEARCH[k];if(g.winner||!d||n.research||n.tech.includes(k)||d.requires&&!n.tech.includes(d.requires)||g.money[g.turn]<d.cost)return false;g.money[g.turn]-=d.cost;g.financeRecord('research',-d.cost);n.research={key:k,left:d.turns};return true;}
export function policy(g,k){const n=g.nations[g.turn];if(g.winner||!POLICIES[k]||n.policy===k||n.political<20)return false;n.political-=20;n.policy=k;return true;}
export function nationTick(g,side){const n=g.nations[side],cs=g.cities.filter(c=>c.owner===side);n.political=Math.min(100,n.political+4);const wellbeing=cs.reduce((s,c)=>s+c.demography.wellbeing,0)/Math.max(1,cs.length);n.stability=Math.max(0,Math.min(100,n.stability+POLICIES[n.policy].stability+(wellbeing<45?-2:wellbeing>80?1:0)));if(n.research&&--n.research.left<=0){n.tech.push(n.research.key);g.note('Исследование завершено: '+RESEARCH[n.research.key].name);n.research=null;}n.history.push({round:g.round,cash:g.money[side],cities:cs.length,stability:n.stability});if(n.history.length>100)n.history.shift();}
export function industryTick(c,workers,efficiency,tech){normalizeCity(c);let total=0;for(const [k,d] of Object.entries(INDUSTRIES)){if(!c.buildings[k])continue;const state=c.industry[k]??={wear:0,output:0,reason:'',workers:0};state.output=0;state.workers=Math.min(workers,d.workers);workers-=state.workers;const ratio=Math.max(0,Math.min(1,state.workers/d.workers,efficiency))*(1-state.wear/200);if(ratio<.15){state.reason='Нет работников';continue;}const needs=Object.fromEntries(Object.entries(d.input).map(([r,n])=>[r,Math.max(1,Math.ceil(n*ratio))]));if(Object.entries(needs).some(([r,n])=>c.stock[r]<n)){state.reason='Нет сырья или энергии';continue;}for(const [r,n] of Object.entries(needs))c.stock[r]-=n;for(const [r,n] of Object.entries(d.output)){const amount=Math.floor(n*ratio*(k==='power'&&tech.includes('energy')?1.25:1));c.stock[r]+=amount;state.output+=amount;if(r==='goods')total+=amount;}state.wear=Math.min(80,state.wear+1);state.reason='Работает';}return total;}
export function maintain(g,id,k){const c=g.validCity(id),a=c?.industry[k];if(g.winner||!a||!a.wear||g.money[g.turn]<35)return false;g.money[g.turn]-=35;g.financeRecord('repair',-35);a.wear=Math.max(0,a.wear-30);return true;}
