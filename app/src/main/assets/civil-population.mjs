// Population is an aggregate city simulation, not individual agents.
// Mobilized people remain part of the city's population but leave its workforce.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const POP_CONFIG=Object.freeze({recruit:8,training:0,crew:3,taxMin:5,taxMax:35,initialTax:20});
export function initCity(c){
 c.demography??={mobilized:0,children:Math.floor(c.pop*.22),elderly:Math.floor(c.pop*.14),wellbeing:75};
 c.demography.mobilized=Math.max(0,c.demography.mobilized);
 return c.demography;
}
export function workforce(c){
 const d=initCity(c),adult=Math.max(0,c.pop-d.children-d.elderly);
 return {children:d.children,elderly:d.elderly,adult,mobilized:d.mobilized,workers:Math.max(0,adult-d.mobilized),reserve:Math.max(0,Math.floor(adult*.55)-d.mobilized)};
}
export function personnel(kind,def){return def.training?0:kind==='recruit'?POP_CONFIG.recruit:POP_CONFIG.crew;}
export function reserve(c,n){if(workforce(c).reserve<n)return false;initCity(c).mobilized+=n;return true;}
export function release(c,n){if(c)initCity(c).mobilized=Math.max(0,initCity(c).mobilized-(n||0));}
export function productivity(c){const w=workforce(c);return clamp(w.workers/Math.max(1,w.adult),0,1)*clamp(initCity(c).wellbeing/75,.35,1);}
export function updatePopulation(c,fed){
 const d=initCity(c);d.wellbeing=clamp(d.wellbeing+(fed?1:-5),20,100);
 // Keep the existing population growth model, refresh age cohorts after each turn.
 d.children=Math.floor(c.pop*.22);d.elderly=Math.floor(c.pop*.14);
}
export function financeState(){return {tax:{w:20,b:20},debt:{w:0,b:0},ledger:{w:[],b:[]}};}
export function recordFinance(fin,side,round,kind,amount){const a=fin.ledger[side];a.push({round,kind,amount});if(a.length>160)a.shift();}
export function settle(fin,side,cash,revenue,expenses){
 const interest=Math.ceil(fin.debt[side]*.02),balance=cash+revenue-expenses-interest;
 if(balance<0){fin.debt[side]+=-balance;return {cash:0,deficit:-balance,interest,repaid:0};}
 const repaid=Math.min(fin.debt[side],Math.floor(balance*.2));fin.debt[side]-=repaid;
 return {cash:balance-repaid,deficit:0,interest,repaid};
}
