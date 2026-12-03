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

// Tunable human-like policies below Stockfish's calibrated Elo floor.
// No uniform random legal move fallback, and no fabricated measured ratings.
const PROFILES = Object.freeze([
  // elo, engine use, safety awareness, mate-in-one notice, temperature (cp), opening discipline
  [200,0,.28,.18,220,.45],
  [300,0,.38,.28,185,.56],
  [400,0,.48,.40,155,.67],
  [600,0,.63,.58,115,.80],
  [800,.12,.76,.76,83,.92],
  [1000,.32,.86,.88,57,1],
  [1200,.65,.94,.96,36,1],
  [1400,1,.97,.99,23,1],
  [1600,1,.99,1,16,1],
  [1800,1,1,1,12,1],
  [2100,1,1,1,8,1],
  [2500,1,1,1,4,1]
]);
export function botProfile(elo){
  const [rating,engine,safety,mate,temperature,opening]=PROFILES.reduce((a,b)=>
    Math.abs(b[0]-elo)<Math.abs(a[0]-elo)?b:a);
  return {rating,engine,safety,mate,temperature,opening,
    engineElo:Math.max(1320,rating)};
}
export function engineChance(elo){return botProfile(elo).engine;}
export function levelForElo(elo){
  return Math.max(1,Math.min(10,Math.round((Math.max(200,elo)-200)/255)+1));
}
const value={p:100,n:320,b:330,r:500,q:900,k:10000};
const opposite=c=>c==='w'?'b':'w';
const uci=m=>m.from+m.to+(m.promotion||'');
const center=s=>7-Math.abs(3.5-'abcdefgh'.indexOf(s[0]))-Math.abs(4.5-Number(s[1]));
const homeRank=c=>c==='w'?'1':'8';
const pawnRank=c=>c==='w'?'2':'7';
function minAttacker(game,square,color){
  let min=Infinity;
  for(const from of game.attackers(square,color)){
    const p=game.get(from);
    if(p)min=Math.min(min,value[p.type]);
  }
  return min;
}
// Approximate immediate material exposure, not a deep engine search. A defended
// piece is not automatically safe when attacked by a cheaper piece.
function exposure(game,color){
  let largest=0;
  for(const row of game.board())for(const p of row){
    if(!p||p.color!==color||p.type==='k')continue;
    const attacker=minAttacker(game,p.square,opposite(color));
    if(!Number.isFinite(attacker))continue;
    const defender=minAttacker(game,p.square,color);
    const loss=Number.isFinite(defender)?Math.max(0,value[p.type]-attacker):value[p.type];
    largest=Math.max(largest,loss);
  }
  return largest;
}
export function rankHumanMoves(game,elo,rng=Math.random){
  const profile=botProfile(elo),moves=game.moves({verbose:true});
  if(!moves.length)return [];
  const color=game.turn(),early=game.history().length<16;
  const noticeSafety=rng()<profile.safety,noticeMate=rng()<profile.mate;
  const before=noticeSafety?exposure(game,color):0;
  const ranked=[];
  for(const move of moves){
    let score=(move.captured?value[move.captured]*.9:0);
    score+=(center(move.to)-center(move.from))*(move.piece==='n'||move.piece==='b'?14:7);
    if(early){
      if(move.piece==='p'&&move.from[1]===pawnRank(color)&&'de'.includes(move.from[0]))score+=85*profile.opening;
      if('nb'.includes(move.piece)&&move.from[1]===homeRank(color))score+=95*profile.opening;
      if(move.piece==='q')score-=65*profile.opening;
      if(move.piece==='r')score-=55*profile.opening;
      if(move.piece==='k'&&!move.san.startsWith('O-O'))score-=110*profile.opening;
      if(move.piece==='p'&&'ah'.includes(move.from[0]))score-=35*profile.opening;
    }
    if(move.san.startsWith('O-O'))score+=100;
    if(move.san.includes('+'))score+=45;
    if(move.promotion)score+=value[move.promotion]-100;
    if(move.san.includes('#')){
      if(noticeMate)score+=100000;
      else score-=350; // missed mate is not deliberately selected as a reward
    }
    if(noticeSafety || score>100){
      game.move({from:move.from,to:move.to,promotion:move.promotion||'q'});
      try{
        if(noticeSafety){
          const after=exposure(game,color);
          // Prefer saving a hanging piece and avoid exposing a queen/rook.
          score-=after*1.12;
          score+=Math.max(0,before-after)*.32;
        }
        if(score>100&&!move.san.includes('#')&&game.isStalemate())score-=150;
      }finally{game.undo();}
    }
    ranked.push({move,score});
  }
  return ranked.sort((a,b)=>b.score-a.score);
}
export function chooseCasualMove(game,elo,rng=Math.random){
  const ranked=rankHumanMoves(game,elo,rng);
  if(!ranked.length)return null;
  if(ranked.length===1||ranked[0].score>=90000)return ranked[0].move;
  const {temperature}=botProfile(elo);
  const max=ranked[0].score;
  const weights=ranked.map(x=>Math.exp(Math.max(-50,(x.score-max)/temperature)));
  let roll=Math.max(0,Math.min(.999999999,rng()))*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<ranked.length;i++){roll-=weights[i];if(roll<=0)return ranked[i].move;}
  return ranked.at(-1).move;
}
export function selectBotMove(game,elo,engineResult=null,rng=Math.random){
  const moves=game.moves({verbose:true});
  if(!moves.length)return null;
  if(moves.length===1)return moves[0];
  const profile=botProfile(elo);
  const bestUci=typeof engineResult==='string'?engineResult:engineResult?.move;
  const best=moves.find(m=>uci(m)===bestUci);
  // Engine strength is already limited by UCI_Elo; do not throw in random
  // blunders for strong bots. Low levels use attention-based human mistakes.
  if(best&&profile.engine>0){
    if(!best.san.includes('#')||rng()<profile.mate)return best;
  }
  return chooseCasualMove(game,elo,rng);
}
