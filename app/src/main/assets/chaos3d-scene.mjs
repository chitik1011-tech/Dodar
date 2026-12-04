import * as T from './vendor/three.mjs';
import {coord,layer,CELLS,LEVELS} from './chaos3d-game.mjs';
import {SIZE,isRoyal} from './meme-game.mjs';
import {art} from './chaos3d-art.mjs';
const GAP=4.8,HALF=(SIZE-1)/2;
const world=i=>{const {x,z,y}=coord(i);return new T.Vector3(x-HALF,y*GAP,z-HALF);};
export class ChaosScene{
 constructor(host,onPick){
  this.host=host;this.onPick=onPick;this.level=1;this.az=.64;this.el=.89;this.distance=35;this.objects=[];this.tex=new Map();this.frame=0;this.anim=null;
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
  this.renderer.setClearColor(0x171b23);this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.canvas=this.renderer.domElement;this.canvas.setAttribute('aria-label','Интерактивная трёхмерная доска');this.canvas.id='chaosCanvas';host.append(this.canvas);
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(42,1,.1,120);
  this.scene.add(new T.HemisphereLight(0xfff8eb,0x596378,2.1));
  const sun=new T.DirectionalLight(0xffe6c6,2.1);sun.position.set(6,18,8);this.scene.add(sun);
  const fill=new T.DirectionalLight(0x9ec7ff,1.2);fill.position.set(-12,10,-8);this.scene.add(fill);
  this.tileGeo=new T.BoxGeometry(.98,.16,.98);
  this.baseGeo=new T.CylinderGeometry(.34,.42,.18,12);
  this.geos=[new T.BoxGeometry(.57,.48,.57),new T.CylinderGeometry(.23,.36,.53,10),new T.DodecahedronGeometry(.34,0),new T.ConeGeometry(.36,.65,6),new T.SphereGeometry(.31,10,8),new T.OctahedronGeometry(.37,0)];
  this.royalGeo=new T.CylinderGeometry(.27,.38,.76,8);
  this.mats={w:new T.MeshStandardMaterial({color:0xe6b55e,roughness:.65}),b:new T.MeshStandardMaterial({color:0x5285dc,roughness:.65}),wk:new T.MeshStandardMaterial({color:0xffdf85,roughness:.35,metalness:.25}),bk:new T.MeshStandardMaterial({color:0x80b9ff,roughness:.35,metalness:.25})};
  this.tileMat=new T.MeshStandardMaterial({roughness:.88});this.ghostMat=new T.MeshBasicMaterial({transparent:true,opacity:.10,depthWrite:false,vertexColors:false});
  this.floors=[];const dummy=new T.Object3D();
  for(let y=0;y<LEVELS;y++){
   const group=new T.Group(),tiles=new T.InstancedMesh(this.tileGeo,this.tileMat,SIZE*SIZE);
   for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
    dummy.position.set(x-HALF,y*GAP-.10,z-HALF);dummy.updateMatrix();tiles.setMatrixAt(z*SIZE+x,dummy.matrix);
    tiles.setColorAt(z*SIZE+x,new T.Color((x+z)%2?0x69865d:0xc9d1ad));
   }
   tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;
   const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(SIZE,.18,SIZE)),new T.LineBasicMaterial({color:0x7087a0,transparent:true,opacity:.8}));
   outline.position.y=y*GAP-.1;group.add(tiles,outline);this.scene.add(group);this.floors.push({tiles,outline});
  }
  this.pieces=new T.Group();this.scene.add(this.pieces);
  this.ray=new T.Raycaster();this.pointer=new T.Vector2();
  this.resize=new ResizeObserver(()=>this.fit());this.resize.observe(host);
  this.canvas.addEventListener('pointerdown',e=>{this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};this.canvas.setPointerCapture(e.pointerId);});
  this.canvas.addEventListener('pointermove',e=>{const d=this.drag;if(!d||d.id!==e.pointerId)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.moved=true;if(d.moved){this.az-=(e.clientX-d.lastX)*.009;this.el=Math.max(.24,Math.min(1.48,this.el+(e.clientY-d.lastY)*.008));this.cameraUpdate();}d.lastX=e.clientX;d.lastY=e.clientY;});
  this.canvas.addEventListener('pointerup',e=>{const d=this.drag;this.drag=null;if(d&&d.id===e.pointerId&&!d.moved)this.pick(e.clientX,e.clientY);});
  this.canvas.addEventListener('pointercancel',()=>this.drag=null);
  this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(e.deltaY>0?1.12:.9);},{passive:false});
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.dispatchEvent(new Event('scene-lost'));});
  this.fit();this.cameraUpdate();
 }
 fit(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.draw();}
 cameraUpdate(){const target=new T.Vector3(0,this.level*GAP,0);this.camera.position.set(Math.sin(this.az)*Math.cos(this.el)*this.distance,target.y+Math.sin(this.el)*this.distance,Math.cos(this.az)*Math.cos(this.el)*this.distance);this.camera.lookAt(target);this.camera.updateMatrixWorld();this.draw();}
 zoom(f){this.distance=Math.min(48,Math.max(14,this.distance*f));this.cameraUpdate();}
 orbit(v){this.az+=v;this.cameraUpdate();}
 top(){this.el=1.48;this.az=0;this.cameraUpdate();}
 setLevel(y){this.level=y;this.cameraUpdate();}
 draw(){if(!this.frame)this.frame=requestAnimationFrame(t=>{this.frame=0;if(this.anim){const a=this.anim,k=Math.min(1,(t-a.start)/230),f=1-(1-k)**3;a.mesh.position.lerpVectors(a.from,a.to,f);if(k>=1)this.anim=null;else this.draw();}this.renderer.render(this.scene,this.camera);});}
 texture(p){
  if(this.tex.has(p))return this.tex.get(p);
  const texture=new T.TextureLoader().load(art(p),()=>this.draw(),undefined,()=>this.draw());
  texture.colorSpace=T.SRGBColorSpace;this.tex.set(p,texture);return texture;
 }
 setState(board,active,selected,targets,checked,last,animate){
  this.anim=null;this.level=active;const allowed=new Set(targets),red=new Set(checked);
  for(let y=0;y<LEVELS;y++){
   const {tiles,outline}=this.floors[y];tiles.material=y===active?this.tileMat:this.ghostMat;
   outline.material.color.set(y===active?0xb9c9ae:0x65768d);
   for(let i=0;i<SIZE*SIZE;i++){
    const cell=y*SIZE*SIZE+i,z=Math.floor(i/SIZE),x=i%SIZE;
    const c=red.has(cell)?0xb84d44:cell===selected?0xffd25c:allowed.has(cell)?0x63c7b1:(last&&(last.from===cell||last.to===cell))?0xb4bf61:(x+z)%2?0x69865d:0xc9d1ad;
    tiles.setColorAt(i,new T.Color(c));
   }
   tiles.instanceColor.needsUpdate=true;
  }
  for(const item of this.objects){item.sprite?.material.dispose();}
  this.pieces.clear();this.objects=[];
  for(let i=0;i<CELLS;i++){
   const p=board[i];if(!p)continue;
   const group=new T.Group(),royal=isRoyal(p),isActive=layer(i)===active;
   const base=new T.Mesh(this.baseGeo,this.mats[p[0]]);base.position.y=.12;group.add(base);
   const form=new T.Mesh(royal?this.royalGeo:this.geos[p.charCodeAt(1)%this.geos.length],this.mats[royal?p[0]+'k':p[0]]);
   form.position.y=royal?.57:.42;group.add(form);
   let sprite=null;
   if(isActive){
    sprite=new T.Sprite(new T.SpriteMaterial({map:this.texture(p),transparent:true,depthWrite:false}));
    sprite.position.y=royal?1.18:.91;sprite.scale.set(.86,.86,1);group.add(sprite);
   }else{group.scale.setScalar(.52);}
   group.position.copy(world(i));group.userData.cell=i;
   this.pieces.add(group);this.objects.push({group,sprite,cell:i});
   if(animate&&last&&last.kind!=='kill'&&i===last.to){const from=world(last.from),to=world(i);group.position.copy(from);this.anim={mesh:group,from,to,start:performance.now()};}
  }
  this.cameraUpdate();
 }
 pick(x,y){
  const rect=this.canvas.getBoundingClientRect();this.pointer.set((x-rect.left)/rect.width*2-1,-((y-rect.top)/rect.height)*2+1);
  this.ray.setFromCamera(this.pointer,this.camera);
  const active=this.objects.filter(o=>layer(o.cell)===this.level);
  const hit=this.ray.intersectObjects(active.map(o=>o.group),true)[0];
  if(hit){let node=hit.object;while(node&&node.userData.cell===undefined)node=node.parent;if(node){this.onPick(node.userData.cell);return;}}
  const p=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),-this.level*GAP);
  if(this.ray.ray.intersectPlane(plane,p)){const a=Math.round(p.x+HALF),b=Math.round(p.z+HALF);if(a>=0&&a<SIZE&&b>=0&&b<SIZE)this.onPick(this.level*SIZE*SIZE+b*SIZE+a);}
 }
 dispose(){this.resize.disconnect();if(this.frame)cancelAnimationFrame(this.frame);for(const t of this.tex.values())t.dispose();this.scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});this.renderer.dispose();}
}
