// Local chess clock: independent of the UI; times in milliseconds.
export const TIME_OPTIONS = Object.freeze([0,60,300]);
export const validTime = seconds => TIME_OPTIONS.includes(Number(seconds))?Number(seconds):0;
export class ChessClock {
  constructor(seconds=0,now=()=>performance.now()){
    this.now=now;this.reset(seconds);
  }
  reset(seconds=0){
    this.seconds=validTime(seconds);this.left={w:this.seconds*1000,b:this.seconds*1000};
    this.running=null;this.since=0;this.flag=null;this.history=[];
  }
  remaining(color,at=this.now()){
    return Math.max(0,this.left[color]-(this.running===color?Math.max(0,at-this.since):0));
  }
  tick(at=this.now()){
    if(this.running&&this.remaining(this.running,at)<=0){
      this.flag=this.running;this.left[this.running]=0;this.running=null;
    }
    return this.flag;
  }
  pause(at=this.now()){
    this.tick(at);
    if(this.running){this.left[this.running]=this.remaining(this.running,at);this.running=null;}
  }
  start(color,at=this.now()){
    if(!this.seconds||this.flag||this.running===color)return;
    this.pause(at);
    if(this.flag)return;
    this.running=color;this.since=at;this.tick(at);
  }
  move(color,next,finished=false,at=this.now()){
    if(!this.seconds)return true;
    if(this.tick(at))return false;
    this.pause(at);
    this.history.push({...this.left});
    if(!finished)this.start(next,at);
    return true;
  }
  undo(plies,turn){
    if(!this.seconds||this.flag)return;
    this.pause();
    for(let i=0;i<plies;i++){const prior=this.history.pop();if(prior)this.left={...prior};}
    this.start(turn);
  }
  snapshot(){
    this.tick();
    return {seconds:this.seconds,left:{w:this.remaining('w'),b:this.remaining('b')},flag:this.flag,history:this.history.slice()};
  }
  restore(data,seconds){
    this.reset(seconds);
    if(!data||data.seconds!==this.seconds||!this.seconds)return;
    for(const c of ['w','b'])if(Number.isFinite(data.left?.[c]))this.left[c]=Math.max(0,Math.min(this.seconds*1000,data.left[c]));
    this.flag=['w','b'].includes(data.flag)?data.flag:null;
    this.history=Array.isArray(data.history)?data.history.filter(x=>Number.isFinite(x?.w)&&Number.isFinite(x?.b)).slice():[];
  }
}
export function formatClock(ms){
  const seconds=Math.max(0,Math.ceil(ms/1000));
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
