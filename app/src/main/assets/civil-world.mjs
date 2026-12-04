// Pure world data: lazy 128² chunks, bounded LRU, no full-world allocation.
export const TILE_CHUNK=128, MAX_CACHED_CHUNKS=32;
export const TILE_TYPES=['plain','forest','hill','rock','swamp','water','coast','dense','desert','lake','field','urban'];
const ids=new Map(TILE_TYPES.map((v,i)=>[v,i+1]));
export class ChunkCache {
 constructor(size,generate,limit=MAX_CACHED_CHUNKS){this.size=size;this.generate=generate;this.limit=limit;this.chunks=new Map();this.generated=0;}
 get(x,y){
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=this.size||y>=this.size)return 'water';
  const cx=Math.floor(x/TILE_CHUNK),cy=Math.floor(y/TILE_CHUNK),k=cy*Math.ceil(this.size/TILE_CHUNK)+cx;
  let a=this.chunks.get(k);
  if(!a){a=new Uint8Array(TILE_CHUNK*TILE_CHUNK);if(this.chunks.size>=this.limit)this.chunks.delete(this.chunks.keys().next().value);}
  else this.chunks.delete(k);
  this.chunks.set(k,a);
  const i=(y%TILE_CHUNK)*TILE_CHUNK+x%TILE_CHUNK;
  if(!a[i]){a[i]=ids.get(this.generate(x,y))||1;this.generated++;}
  return TILE_TYPES[a[i]-1];
 }
 clear(){this.chunks.clear();}
 stats(){return {chunks:this.chunks.size,bytes:this.chunks.size*TILE_CHUNK*TILE_CHUNK,generated:this.generated};}
}
const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const key=(x,y)=>x+','+y;
export class TerritorySystem {
 constructor(cities,size){this.cities=cities;this.size=size;this.buckets=new Map();this.refresh();}
 refresh(){
  this.buckets.clear();
  for(const c of this.cities){
   const radius=c.kind==='capital'?180:100;
   for(let y=Math.floor((c.y-radius)/256);y<=Math.floor((c.y+radius)/256);y++)
    for(let x=Math.floor((c.x-radius)/256);x<=Math.floor((c.x+radius)/256);x++){
     const k=key(x,y);if(!this.buckets.has(k))this.buckets.set(k,[]);this.buckets.get(k).push(c);
    }
  }
 }
 region(x,y,terrain){
  if(['water','lake'].includes(terrain))return null;
  let best=null,score=Infinity;
  for(const c of this.buckets.get(key(Math.floor(x/256),Math.floor(y/256)))||[]){
   // Central river separates jurisdictions; captured cities retain their geographic side.
   if((x<this.size/2)!==(c.x<this.size/2))continue;
   const d=distance(c,{x,y})/(c.kind==='capital'?180:100);
   if(d<=1&&(d<score||d===score&&c.id<best?.id)){best=c;score=d;}
  }
  return best;
 }
 owner(x,y,terrain){const c=this.region(x,y,terrain);return c?.owner??null;}
}
export function tileDetails(world,x,y){
 const type=world.terrain(x,y),c=world.territory.region(x,y,type),bridge=world.bridges.has(y*world.size+x);
 const elevation=({water:0,lake:0,coast:2,swamp:4,plain:18,field:20,urban:22,forest:34,dense:40,desert:25,hill:120,rock:550})[type];
 const resource=({forest:'wood',dense:'wood',rock:'ore',hill:'ore',field:'food',plain:'food'})[type]||null;
 return {x,y,type,elevation,owner:c?.owner??null,region:c?.id??null,resource,bridge,passable:bridge||!['water','lake','rock','swamp'].includes(type),buildable:!!c?.owner&&!['water','lake','rock','swamp'].includes(type),defense:({urban:1.5,dense:1.35,forest:1.2,hill:1.25,rock:1.6})[type]||1};
}
