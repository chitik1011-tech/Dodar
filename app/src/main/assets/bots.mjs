// GPL-3.0-or-later. Offline fictional opponents: Elo is a rough difficulty label,
// not a verified Chess.com rating or an online matchmaking score.
export const BOTS = Object.freeze([
  {id:'tim',name:'Тим',elo:200,group:'Новички',bio:'Только учится двигать фигуры.',hair:'#30241e',skin:'#e6ab83',shirt:'#4885a2',style:0},
  {id:'lena',name:'Лена',elo:300,group:'Новички',bio:'Играет спокойно и часто ошибается.',hair:'#6f3a29',skin:'#f3c6a9',shirt:'#b25777',style:1},
  {id:'max',name:'Макс',elo:400,group:'Новички',bio:'Любит атаковать пешками.',hair:'#40301f',skin:'#d7a47b',shirt:'#73924b',style:2},
  {id:'asya',name:'Ася',elo:600,group:'Новички',bio:'Старается защищать свои фигуры.',hair:'#26232b',skin:'#d8a185',shirt:'#b38b51',style:3},
  {id:'nik',name:'Ник',elo:800,group:'Новички',bio:'Знает несколько хороших ловушек.',hair:'#ad8659',skin:'#eac09a',shirt:'#5a79a2',style:0},
  {id:'mira',name:'Мира',elo:1000,group:'Любители',bio:'Аккуратно разыгрывает дебют.',hair:'#412526',skin:'#c78d6a',shirt:'#9a7298',style:1},
  {id:'roman',name:'Роман',elo:1200,group:'Любители',bio:'Замечает простые тактические удары.',hair:'#241d1c',skin:'#f0c7a6',shirt:'#478785',style:2},
  {id:'olya',name:'Оля',elo:1400,group:'Любители',bio:'Любит активные фигуры и инициативу.',hair:'#b26a38',skin:'#f2c39f',shirt:'#8d69ae',style:3},
  {id:'artem',name:'Артём',elo:1600,group:'Сильные',bio:'Не любит отдавать материал.',hair:'#312822',skin:'#bb8262',shirt:'#a66e46',style:2},
  {id:'anna',name:'Анна',elo:1800,group:'Сильные',bio:'Быстро находит тактические идеи.',hair:'#55331c',skin:'#e9ae83',shirt:'#658e60',style:1},
  {id:'leo',name:'Лео',elo:2100,group:'Мастера',bio:'Борется за каждое поле.',hair:'#241e25',skin:'#c18d77',shirt:'#536bad',style:0},
  {id:'grand',name:'Гранд',elo:2500,group:'Мастера',bio:'Очень сильный соперник.',hair:'#d0b38b',skin:'#e4b891',shirt:'#6e7478',style:2}
]);
export const BOT_GROUPS = Object.freeze(['Новички','Любители','Сильные','Мастера']);
export function botById(id) { return BOTS.find(bot => bot.id === id) || BOTS[0]; }

export function levelForElo(elo) {
  return Math.max(1,Math.min(10,Math.round((Math.max(200,elo)-200)/255)+1));
}
export function engineChance(elo) {
  if (elo <= 300) return 0;
  if (elo <= 500) return .10;
  if (elo <= 800) return .34;
  if (elo <= 1000) return .56;
  if (elo <= 1200) return .70;
  if (elo <= 1400) return .82;
  if (elo <= 1600) return .92;
  return 1;
}

// A deliberate "human mistake" policy. At ~200–300, the bot mostly plays
// plausible random *legal* moves and rarely notices a mate in one.
// This stops low skill-level Stockfish from taking every immediate mate.
export function chooseCasualMove(game, elo, rng=Math.random) {
  const moves=game.moves({verbose:true});
  if (!moves.length) return null;
  const WEIGHT={p:1,n:3,b:3,r:5,q:9,k:0};
  const weights=moves.map(move=>{
    let weight=1;
    const captured=move.captured ? WEIGHT[move.captured] : 0;
    if (captured) weight += captured * Math.max(.05,(elo-100)/1200);
    if(move.promotion) weight += elo<=300 ? 1 : 7;
    const targetCenter = 'd4e4d5e5'.includes(move.to) ? .18 : 0;
    weight += targetCenter;
    if(move.san.includes('+')) weight += .10;
    if(move.san.includes('#')) weight *= elo<=300 ? .02 : elo<=500 ? .12 : .8;
    // Distract very weak bots away from obviously perfect moves sometimes.
    if(move.piece==='q' && game.history().length<8) weight *= elo<=300 ? 1.3 : .8;
    return Math.max(.001,weight);
  });
  const sum=weights.reduce((a,b)=>a+b,0);
  let roll=Math.max(0,Math.min(.999999999,rng()))*sum;
  for(let i=0;i<moves.length;i++){roll-=weights[i];if(roll<=0)return moves[i];}
  return moves[moves.length-1];
}

export function selectBotMove(game, elo, bestUci=null, rng=Math.random) {
  const casual=chooseCasualMove(game,elo,rng);
  if(!casual)return null;
  if(!bestUci || rng() >= engineChance(elo))return casual;
  const best=game.moves({verbose:true}).find(move =>
    move.from+move.to+(move.promotion||'')===bestUci);
  if(!best)return casual;
  if(elo < 1000 && best.san.includes('#') && rng() < (elo<=500?.90:.60))return casual;
  return best;
}
