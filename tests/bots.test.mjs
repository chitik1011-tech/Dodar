import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { BOTS,BOT_GROUPS,botById,botProfile,rankHumanMoves,chooseCasualMove,selectBotMove,engineChance,levelForElo } from '../app/src/main/assets/bots.mjs';
import { LocalEngine } from '../app/src/main/assets/engine.mjs';
const uci=m=>m.from+m.to+(m.promotion||'');
const seq=(...values)=>()=>values.length?values.shift():.5;
test('all twelve levels have progressively stronger distinct profiles',()=>{
  assert.equal(BOTS.length,12);
  assert.equal(new Set(BOTS.map(b=>b.id)).size,12);
  for(const name of BOT_GROUPS)assert.ok(BOTS.some(b=>b.group===name));
  assert.equal(botById('lena').elo,300);
  assert.equal(levelForElo(200),1);
  assert.equal(engineChance(200),0);
  for(let i=1;i<BOTS.length;i++){
    const a=botProfile(BOTS[i-1].elo),b=botProfile(BOTS[i].elo);
    assert.ok(b.engine>=a.engine&&b.safety>=a.safety&&b.mate>=a.mate&&b.temperature<a.temperature);
  }
  for(const rating of [1400,1600,1800,2100,2500])assert.equal(botProfile(rating).engineElo,rating);
});
test('beginners favor ordinary developing and central moves over random edge moves',()=>{
  const game=new Chess(),fen=game.fen();
  const ranked=rankHumanMoves(game,400,seq(.99,.99));
  const score=s=>ranked.find(r=>uci(r.move)===s).score;
  assert.ok(score('e2e4')>score('a2a3'));
  assert.ok(score('g1f3')>score('g1h3'));
  assert.equal(game.fen(),fen);
  assert.equal(game.history().length,0);
});
test('attentive bot avoids losing a queen to a defended pawn',()=>{
  const game=new Chess('4k3/8/8/4p3/3p4/8/3Q4/4K3 w - - 0 1');
  const ranked=rankHumanMoves(game,1000,seq(0,0));
  const bad=ranked.find(r=>uci(r.move)==='d2d4');
  assert.ok(bad && ranked[0].score-bad.score>400);
  assert.notEqual(uci(chooseCasualMove(game,1000,seq(0,0,0))), 'd2d4');
});
test('weak bots sometimes see mate, and sometimes miss it',()=>{
  const game=new Chess();game.loadPgn('1. f3 e5 2. g4');
  const fen=game.fen();
  assert.equal(chooseCasualMove(game,200,seq(.99,0,0)).san,'Qh4#');
  assert.notEqual(chooseCasualMove(game,200,seq(.99,.99,0)).san,'Qh4#');
  assert.equal(game.fen(),fen);
  assert.equal(game.history().length,3);
  assert.equal(game.turn(),'b');
});
test('strong bots use the native Elo-limited engine choice',()=>{
  const game=new Chess();
  const picked=selectBotMove(game,2500,{move:'e2e4'},()=>.5);
  assert.equal(uci(picked),'e2e4');
  const weak=selectBotMove(game,200,{move:'a2a3'},seq(.99,.99,0));
  assert.notEqual(uci(weak),'a2a3');
});
test('all fallback moves are legal and preserve the original history',()=>{
  const game=new Chess();game.loadPgn('1. e4 e5 2. Nf3 Nc6');
  const fen=game.fen(),history=game.history(),legal=new Set(game.moves({verbose:true}).map(uci));
  for(const bot of BOTS){
    const move=selectBotMove(game,bot.elo,null,seq(0,0,.4));
    assert.ok(legal.has(uci(move)));assert.equal(game.fen(),fen);assert.deepEqual(game.history(),history);
  }
});
test('UCI Elo strength is configured for bots and disabled for full strength review',async()=>{
  const engine=new LocalEngine(),commands=[];
  engine.boot=async()=>{};
  engine.send=line=>{
    commands.push(line);
    if(line.startsWith('go ')){
      engine.handle('info depth 10 score cp 20 pv e2e4');
      engine.handle('bestmove e2e4');
    }
  };
  await engine.search('fake',{elo:1800});
  assert.ok(commands.includes('setoption name UCI_Elo value 1800'));
  assert.ok(commands.includes('setoption name UCI_LimitStrength value true'));
  commands.length=0;
  await engine.search('fake',{level:10});
  assert.ok(commands.includes('setoption name UCI_LimitStrength value false'));
  assert.ok(commands.includes('setoption name Skill Level value 20'));
});
