import {Strategy,chooseAction} from './strategy-game.mjs';
self.onmessage=({data})=>self.postMessage(chooseAction(Strategy.from(data)));
