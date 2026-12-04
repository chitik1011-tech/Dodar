import * as T from './vendor/three.mjs';
import {N,xy,footprint} from './strategy-game.mjs';
const colors={plain:0xa7ad78,forest:0x346542,factory:0x79838a,rock:0x67685e,swamp:0x375b68,bridge:0xac8251};
const H=(N-1)/2;
export class StrategyScene{
 constructor(host,pick){
  this.host=host;this.pickCell=pick;this.az=.45;this.el=.95;this.distance=35;
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.setClearColor(0x181e25);
  this.canvas=this.renderer.domElement;this.canvas.id='strCanvas';host.append(this.canvas);
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(42,1,.1,100);this.scene.add(new T.HemisphereLight(0xfff4da,0x65707e,2));
  const sun=new T.DirectionalLight(0xffe6c6,2.4);sun.position.set(6,15,8);this.scene.add(sun);
  this.geo={tile:new T.BoxGeometry(.98,.18,.98),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,8),rock:new T.DodecahedronGeometry(.5,0)};
  this.mats=new Map();this.group=new T.Group();this.scene.add(this.group);this.ray=new T.Raycaster();
  this.resize=new ResizeObserver(()=>this.fit());this.resize.observe(host);
  this.canvas.addEventListener('pointerdown',e=>{this.drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};this.canvas.setPointerCapture(e.pointerId);});
  this.canvas.addEventListener('pointermove',e=>{const d=this.drag;if(!d)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.moved=true;if(d.moved){this.az-=(e.clientX-d.lastX)*.009;this.el=Math.max(.35,Math.min(1.5,this.el+(e.clientY-d.lastY)*.008));this.cameraUpdate();}d.lastX=e.clientX;d.lastY=e.clientY;});
  this.canvas.addEventListener('pointerup',e=>{const d=this.drag;this.drag=null;if(d&&!d.moved)this.pick(e.clientX,e.clientY);});this.canvas.addEventListener('pointercancel',()=>this.drag=null);
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.dispatchEvent(new Event('str-lost'));});this.fit();this.cameraUpdate();
 }
 mat(color){if(!this.mats.has(color))this.mats.set(color,new T.MeshStandardMaterial({color,roughness:.8}));return this.mats.get(color);}
 mesh(type,color,x,y,z,sx=1,sy=1,sz=1,cell=null){
  const m=new T.Mesh(this.geo[type],this.mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);if(cell!==null)m.userData.cell=cell;this.group.add(m);return m;
 }
 fit(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.draw();}
 cameraUpdate(){this.camera.position.set(Math.sin(this.az)*Math.cos(this.el)*this.distance,Math.sin(this.el)*this.distance,Math.cos(this.az)*Math.cos(this.el)*this.distance);this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld();this.draw();}
 orbit(){this.az+=Math.PI/4;this.cameraUpdate();}
 top(){this.el=1.5;this.az=0;this.cameraUpdate();}
 zoom(){this.distance=this.distance>25?22:35;this.cameraUpdate();}
 draw(){this.renderer.render(this.scene,this.camera);}
 state(g,selected,targets){
  this.group.clear();const t=new Set(targets);
  for(let i=0;i<g.map.length;i++){
   const [x,y]=xy(i),a=x-H,b=y-H,k=g.map[i],u=g.unitAt(i),color=t.has(i)?0xe4c25b:u?.id===selected?0xf9df94:k==='plain'&&(x+y)%2?0x858e5f:colors[k];
   this.mesh('tile',color,a,-.1,b,1,1,1,i);
   if(k==='forest'){this.mesh('cylinder',0x6a4830,a,.22,b,.14,.44,.14,i);this.mesh('cone',0x2a713c,a,.65,b,.74,.95,.74,i);}
   if(k==='factory'){this.mesh('box',0x959ba0,a,.3,b,.72,.6,.72,i);this.mesh('box',0x535e64,a,.65,b,.23,.7,.23,i);}
   if(k==='rock')this.mesh('rock',0x8c8d82,a,.35,b,.9,.8,.9,i);
   if(k==='bridge')this.mesh('box',0xc29d65,a,.04,b,.94,.13,.85,i);
  }
  for(const u of g.units){
   const [x,y]=xy(u.at),a=x-H,b=y-H,c=u.side==='w'?0xe6b55e:0x5285dc;
   if(u.kind==='tank'){
    this.mesh('box',0x30373a,a+1,.32,b+1,2.8,.6,2.8,u.at);
    this.mesh('box',c,a+1,.76,b+1,2.35,.55,2.35,u.at);
    this.mesh('cylinder',c,a+1,1.22,b+1,1.4,.48,1.4,u.at);
    this.mesh('box',c,a+1,1.3,b+.25,.22,.22,1.8,u.at);
   }else if(u.kind==='plane'){
    this.mesh('box',c,a,1.1,b,.24,.25,.96,u.at);
    this.mesh('box',c,a,1.05,b,1.1,.12,.38,u.at);
   }else{
    this.mesh('cylinder',c,a,.25,b,.7,.48,.7,u.at);
    this.mesh(u.kind==='worker'?'box':'cone',c,a,.67,b,.58,.55,.58,u.at);
    if(u.kind==='k'||u.kind==='j')this.mesh('box',0xffe4a0,a,1.03,b,.5,.18,.5,u.at);
   }
  }
  this.draw();
 }
 pick(x,y){const r=this.canvas.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),this.camera);const hit=this.ray.intersectObjects(this.group.children)[0];if(hit)this.pickCell(hit.object.userData.cell);}
 dispose(){this.resize.disconnect();this.renderer.dispose();for(const g of Object.values(this.geo))g.dispose();for(const m of this.mats.values())m.dispose();}
}
