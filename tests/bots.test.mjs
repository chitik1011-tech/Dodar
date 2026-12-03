import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { BOTS, BOT_GROUPS, botById, chooseCasualMove,
  selectBotMove, engineChance, levelForElo } from '../app/src/main/assets/bots.mjs';

test('roster contains distinct bots across all four categories',()=>{
  assert.equal(BOTS.length,12);
  assert.equal(new Set(BOTS.map(b=>b.id)).size,12);
  for(const name of BOT_GROUPS)assert.ok(BOTS.some(b=>b.group===name));
  assert.equal(botById('lena').elo,300);
  assert.equal(levelForElo(200),1);
  assert.equal(engineChance(200),0);
});
test('200 Elo bot only plays legal moves and ignores engine mate advice',()=>{
  const board=new Chess();
  const best='e2e4';
  const chosen=selectBotMove(board,200,best,()=>.9999);
  assert.ok(board.moves({verbose:true}).some(m=>m.from===chosen.from && m.to===chosen.to));
  assert.notEqual(chosen.from+chosen.to,best);
  assert.equal(board.fen(),new Chess().fen());
});
test('strong bot takes the best legal engine move',()=>{
  const board=new Chess();
  const chosen=selectBotMove(board,2500,'e2e4',()=>.5);
  assert.equal(chosen.from+chosen.to,'e2e4');
});
test('weak bot does not pick forced mate systematically',()=>{
  const board=new Chess();
  board.loadPgn('1. f3 e5 2. g4');
  const candidate=chooseCasualMove(board,200,()=>.99);
  assert.ok(candidate);
  assert.notEqual(candidate.san,'Qh4#');
  assert.equal(board.turn(),'b');
});
