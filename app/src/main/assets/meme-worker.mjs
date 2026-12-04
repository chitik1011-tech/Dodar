import {botMove} from './meme-game.mjs';
self.onmessage=({data})=>self.postMessage(botMove(data.board,data.color,Math.random,data.powers));
