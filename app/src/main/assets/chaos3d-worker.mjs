import {bot3D} from './chaos3d-game.mjs';
self.onmessage=({data})=>self.postMessage(bot3D(data.board,data.color,data.powers));
