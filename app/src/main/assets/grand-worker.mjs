import {GrandGame,botTurn} from './grand-game.mjs';
self.onmessage=({data})=>{const g=GrandGame.restore(data);botTurn(g);self.postMessage(g.snapshot());};
