import {SIZE,CHUNK,UNITS,TERRAIN} from './grand-game.mjs';
const colors={plain:'#9da96d',forest:'#476d4e',hill:'#ae9b72',rock:'#797c7b',swamp:'#647d73',water:'#426d8d',coast:'#c5b88c',dense:'#315641',desert:'#cbb285',lake:'#426d8d',field:'#b2b47b',urban:'#9b9990'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class GrandMap{
 constructor(canvas,game,select){
  this.canvas=canvas;this.g=game;this.select=select;this.ctx=canvas.getContext('2d',{alpha:false});
  this.cx=game.city('w0').x;this.cy=game.city('w0').y;this.scale=5;this.mode='political';this.mini=document.getElementById('gMini');this.mini?.addEventListener('pointerup',e=>{const r=this.mini.getBoundingClientRect();this.focus(Math.round((e.clientX-r.left)/r.width*SIZE),Math.round((e.clientY-r.top)/r.height*SIZE));});this.pointers=new Map();this.frame=0;
  this.resize=new ResizeObserver(()=>this.fit());this.resize.observe(canvas);
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});if(this.pointers.size>1)this.gesture=true;});
  canvas.addEventListener('pointermove',e=>{
   const p=this.pointers.get(e.pointerId);if(!p)return;
   if(this.pointers.size===2){
    const q=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1];
    const old=Math.hypot(p.x-q.x,p.y-q.y),next=Math.hypot(e.clientX-q.x,e.clientY-q.y);
    if(old>3&&next>3)this.zoom(next/old);
    this.gesture=true;
   }else{
    if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>5)this.gesture=true;
    if(this.gesture){this.cx-=(e.clientX-p.x)/this.scale;this.cy-=(e.clientY-p.y)/this.scale;this.limit();this.draw();}
   }
   p.x=e.clientX;p.y=e.clientY;
  });
  const finish=e=>{const p=this.pointers.get(e.pointerId);this.pointers.delete(e.pointerId);if(p&&!this.gesture&&e.type==='pointerup'){
   const r=canvas.getBoundingClientRect(),x=Math.floor(this.cx+(e.clientX-r.left-r.width/2)/this.scale),y=Math.floor(this.cy+(e.clientY-r.top-r.height/2)/this.scale);
   if(x>=0&&y>=0&&x<SIZE&&y<SIZE)this.select(x,y);
  }if(!this.pointers.size)this.gesture=false;};
  canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY<0?1.25:.8);},{passive:false});
  this.fit();
 }
 fit(){const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h)return;this.w=w;this.h=h;this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(w*this.dpr);this.canvas.height=Math.round(h*this.dpr);this.draw();}
 min(){return Math.min(this.w||360,this.h||400)/SIZE;}
 limit(){this.cx=clamp(this.cx,0,SIZE);this.cy=clamp(this.cy,0,SIZE);}
 zoom(f){this.scale=clamp(this.scale*f,this.min(),22);this.limit();this.draw();}
 focus(x,y,scale=null){this.cx=x;this.cy=y;if(scale!==null)this.scale=clamp(scale,this.min(),22);this.draw();}
 overview(){this.focus(SIZE/2,SIZE/2,this.min());}
 setMode(mode){this.mode=mode;this.draw();}
 miniPaint(){if(!this.mini)return;const m=this.mini.getContext('2d'),w=this.mini.width,h=this.mini.height;m.fillStyle='#182a30';m.fillRect(0,0,w,h);const n=Math.ceil(SIZE/CHUNK);m.fillStyle='#7e8d70';for(const k of this.g.explored[this.g.turn]){m.fillRect(k%n*CHUNK/SIZE*w,Math.floor(k/n)*CHUNK/SIZE*h,Math.max(1,CHUNK/SIZE*w),Math.max(1,CHUNK/SIZE*h));}m.fillStyle='#e7c98b';for(const c of this.g.cities.filter(c=>c.owner===this.g.turn))m.fillRect(c.x/SIZE*w-1,c.y/SIZE*h-1,3,3);m.strokeStyle='#eee4c6';m.strokeRect(this.cx/SIZE*w-Math.max(2,this.w/this.scale/SIZE*w)/2,this.cy/SIZE*h-Math.max(2,this.h/this.scale/SIZE*h)/2,Math.max(2,this.w/this.scale/SIZE*w),Math.max(2,this.h/this.scale/SIZE*h));}
 setGame(g){this.g=g;this.draw();}
 setSelection(s){this.selection=s;this.draw();}
 point(x,y){return [(x-this.cx)*this.scale+this.w/2,(y-this.cy)*this.scale+this.h/2];}
 draw(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.paint();});}
 terrain(x,y){return this.g.world.terrain(x,y);}
 paint(){
  if(!this.w||!this.h)return;
  const c=this.ctx,s=this.scale,w=this.w,h=this.h; c.setTransform(this.dpr,0,0,this.dpr,0,0);
  c.fillStyle='#283e50';c.fillRect(0,0,w,h);
  const step=Math.max(1,Math.ceil(3/s)),x0=Math.max(0,Math.floor((this.cx-w/2/s)/step)*step),y0=Math.max(0,Math.floor((this.cy-h/2/s)/step)*step);
  const x1=Math.min(SIZE,Math.ceil(this.cx+w/2/s)),y1=Math.min(SIZE,Math.ceil(this.cy+h/2/s));
  for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){
   const [a,b]=this.point(x,y),n=s*step;
   if(!this.g.known(this.g.turn,x,y)){c.fillStyle='#19282d';c.fillRect(Math.floor(a),Math.floor(b),Math.ceil(n)+1,Math.ceil(n)+1);continue;}
   const t=this.terrain(x,y);
   c.fillStyle=colors[t];c.fillRect(Math.floor(a),Math.floor(b),Math.ceil(n)+1,Math.ceil(n)+1);
   if(s>=.12&&this.mode!=='terrain'){
    const region=this.g.world.territory.region(x,y,t),owner=region?.owner;
    if(this.mode==='political'&&(owner===this.g.turn||owner&&this.g.visible(this.g.turn,x,y))){c.fillStyle=owner==='w'?'#c9b36b70':'#668ecf70';c.fillRect(a,b,n,n);}
    if(this.mode==='supply'&&owner===this.g.turn){const radius=(region.buildings.depot?70:35)*(this.g.nations[owner].tech.includes('logistics')?1.5:1);const good=Math.max(Math.abs(region.x-x),Math.abs(region.y-y))<=radius&&region.stock.goods>0;c.fillStyle=good?'#90cf8070':'#b77a4270';c.fillRect(a,b,n,n);}
   }
   if(s>=7){
    const shade=(x*17+y*31)%7;c.fillStyle=shade<3?'#00000012':'#ffffff10';c.fillRect(a,b,s,s);
    if(t==='forest'||t==='dense'){c.fillStyle='#244b37';c.beginPath();c.moveTo(a+s*.5,b+s*.1);c.lineTo(a+s*.85,b+s*.85);c.lineTo(a+s*.15,b+s*.85);c.fill();}
    else if(t==='rock'||t==='hill'){c.strokeStyle='#e2daca77';c.lineWidth=.8;c.beginPath();c.moveTo(a+s*.1,b+s*.8);c.lineTo(a+s*.55,b+s*.2);c.lineTo(a+s*.9,b+s*.8);c.stroke();}
    else if(t==='water'||t==='lake'||t==='swamp'){c.strokeStyle='#b7d5e43b';c.beginPath();c.moveTo(a+1,b+s*.55);c.lineTo(a+s-1,b+s*.55);c.stroke();}
    if(this.g.world.bridges.has(y*SIZE+x)){c.fillStyle='#a47642';c.fillRect(a,b+s*.25,s,s*.5);}
    if(s>=14){c.strokeStyle='#25302b33';c.strokeRect(a,b,s,s);}
   }
  }
  // At world scale show discovered chunks even when the terrain sampling skips them.
  if(s<.12){const count=Math.ceil(SIZE/CHUNK);for(const k of this.g.explored[this.g.turn]){const x=k%count*CHUNK,y=Math.floor(k/count)*CHUNK,[a,b]=this.point(x,y);c.fillStyle='#829174';c.fillRect(a,b,Math.max(1,s*CHUNK),Math.max(1,s*CHUNK));}}
  this.miniPaint();
  // Routes are conceptual links, not a physical railway network.
  for(const r of this.g.routes){if(this.g.unit(r.unit)?.side!==this.g.turn)continue;const a=this.g.city(r.from),b=this.g.city(r.to);if(!a||!b)continue;const [x,y]=this.point(a.x+.5,a.y+.5),[u,v]=this.point(b.x+.5,b.y+.5);c.strokeStyle=this.g.unit(r.unit)?.kind==='ship'?'#9ae0f8':'#e7d4a0';c.lineWidth=2;c.setLineDash([6,4]);c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();c.setLineDash([]);}
  for(const a of this.g.cities){
   if(!this.g.known(this.g.turn,a.x,a.y))continue;
   const [x,y]=this.point(a.x+.5,a.y+.5);if(x<-100||x>w+100||y<-40||y>h+40)continue;
   const owner=a.owner==='w'?'#e6b96b':a.owner==='b'?'#79a8ed':'#d6d3bf';
   const n=a.kind==='capital'?9:6;
   c.fillStyle='#27332e';c.fillRect(x-n-2,y-n-2,2*n+4,2*n+4);c.fillStyle=owner;c.fillRect(x-n,y-n,2*n,2*n);
   c.font='bold 11px sans-serif';c.textAlign='center';c.fillStyle='#24342f';c.fillText(a.kind==='capital'?'★':a.kind==='port'?'⚓':'■',x,y+4);
   c.font='bold 11px sans-serif';c.strokeStyle='#26352f';c.lineWidth=3;c.strokeText(a.name,x,y+n+13);c.fillStyle='#fff9e6';c.fillText(a.name,x,y+n+13);
  }
  for(const u of this.g.units){if(u.carriedBy||u.side!==this.g.turn&&!this.g.visible(this.g.turn,u.x,u.y))continue;const n=UNITS[u.kind].size||1;const [x,y]=this.point(u.x+n/2,u.y+n/2);if(x<-50||x>w+50||y<-50||y>h+50)continue;
   const d=UNITS[u.kind],r=Math.max(5,s*n*.45);c.fillStyle=u.side==='w'?'#e6b96b':'#79a8ed';c.strokeStyle='#26323a';c.lineWidth=1.5;
   c.beginPath();c.roundRect(x-r,y-r,r*2,r*2,3);c.fill();c.stroke();
   if(s>=2){c.font='bold '+Math.min(14,Math.max(9,r*1.1))+'px sans-serif';c.textAlign='center';c.fillStyle='#172c38';c.fillText(({recruit:'Р',infantry:'П',engineer:'И',tank:'Т',aa:'З',drone:'Д',fighter:'F',bomber:'B',helicopter:'H',transport:'C',recon:'R',train:'Ж',ship:'К'})[u.kind]||'•',x,y+3);}
   if(s>=5){c.fillStyle='#20332b';c.fillRect(x-r,y+r+2,r*2,3);c.fillStyle=u.supplied===false?'#e8a34f':'#a7d486';c.fillRect(x-r,y+r+2,r*2*Math.max(0,u.hp/d.hp),3);}
  }
  if(this.selection){const [x,y]=this.point(this.selection.x,this.selection.y);c.strokeStyle='#ffec9c';c.lineWidth=2;c.strokeRect(x-2,y-2,Math.max(s,7)+4,Math.max(s,7)+4);}
  c.textAlign='left';c.fillStyle='#1e2b30c7';c.fillRect(7,h-25,142,18);c.fillStyle='#eee8d6';c.font='11px sans-serif';c.fillText(Math.round(this.cx)+', '+Math.round(this.cy)+' · '+s.toFixed(1)+'×',12,h-12);
 }
 dispose(){this.resize.disconnect();if(this.frame)cancelAnimationFrame(this.frame);}
}
