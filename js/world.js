'use strict';
// How each act dresses the shared generators. alias swaps scenery names, pat swaps ground patches.
// Sprites come from the act's own sheet when it has them, otherwise from the Act I sheet.
const THEMES=[
 {sheet:'props',alias:{},pat:{},torch:'255,145,65'},
 {sheet:'props2',alias:{tree:'palm',statue:'anubis',column:'ecolumn',barrel:'urns',stump:'cactus',spire:'obelisk'},pat:{dirt:'slab',cobble:'slab'},torch:'255,150,60'},
 {sheet:'props3',alias:{tree:'pine',spire:'icicles'},pat:{dirt:'pack',cobble:'pack'},torch:'255,145,65'}];
// holes = how many pools of open water, rim = the ground around them, by = what stands beside each [name, variants]
// Open zones: g ground, edge/inner scenery [name, variants, half-size, weight], n how much of it, set pieces beside the road
const OPEN={
 moor:{g:'grass',gap:1.2,edge:[['tree',4,.3,78],['rock',3,.4,22]],n:95,ig:2.3,inner:[['tree',4,.2,30],['bush',2,0,42],['rock',3,.3,13],['stump',1,.25,8],['bones',3,0,7]],spots:['grave','maus','gallows','ruin','camp','grave']},
 wood:{g:'forest',gap:1.05,edge:[['tree',4,.3,78],['rock',3,.4,22]],n:170,ig:1.9,inner:[['tree',4,.2,60],['bush',2,0,12],['rock',3,.3,13],['stump',1,.25,8],['bones',3,0,7]],spots:['ring','maus','camp','gallows','ruin','grave']},
 fen:{g:'forest',holes:15,rim:'dirt',by:['stump',1],gap:1.1,edge:[['tree',4,.3,84],['rock',3,.4,16]],n:105,ig:2.1,inner:[['tree',4,.2,44],['bush',2,0,30],['stump',1,.25,12],['bones',3,0,9],['rock',3,.3,5]],spots:['gallows','noose','gallows','grave','noose','ring','gallows','noose'],sn:3.8,sg:7.4},
 dunes:{g:'sand',gap:1.45,edge:[['crag',4,.55,80],['rock',3,.4,20]],n:80,ig:2.6,inner:[['palm',3,.2,14],['cactus',2,.2,22],['bush',2,0,26],['rock',3,.3,24],['bones',3,0,14]],spots:['oasis','ruin','camp','obel','pyr2','bones','camp','ruin']},
 valley:{g:'sand',gap:1.45,edge:[['crag',4,.55,88],['rock',3,.4,12]],n:85,ig:2.6,inner:[['ecolumn',2,.28,14],['urns',1,.22,12],['bush',2,0,18],['rock',3,.3,34],['bones',3,0,14],['palm',3,.2,8]],spots:['pyr','sphinx','pyr2','obel','pyr','ruin','pyr2','sphinx','oasis'],sn:5.7,sf:11,sg:9.6},
 pass:{g:'snow',gap:1.25,edge:[['pine',3,.3,60],['crag',4,.5,40]],n:120,ig:2.1,inner:[['pine',3,.2,46],['tree',2,.2,8],['bush',2,0,14],['rock',3,.3,20],['stump',1,.25,5],['bones',3,0,7]],spots:['cabin','ring','frozen','camp','cairns','grave','ruin','ring']},
 // a frozen lake: snow drifts for ground patches, and holes of open water
 mere:{g:'ice',pat:{dirt:'snow',cobble:'snow'},holes:11,gap:1.3,edge:[['pine',3,.3,64],['crag',4,.5,36]],n:62,ig:2.9,inner:[['ridge',3,.42,54],['icicles',2,.35,14],['rock',3,.3,10],['pine',3,.2,14],['bones',3,0,8]],spots:['ship','cabin','ring','ship','frozen','cairns','camp','ship','grave'],sn:4.6,sg:9.4},
 // an old battlefield that froze over before anyone could dig
 field:{g:'snow',gap:1.3,edge:[['crag',4,.5,66],['pine',3,.3,34]],n:115,ig:2.0,inner:[['bones',3,0,30],['rock',3,.3,16],['bush',2,0,10],['tree',2,.2,10],['frozen',1,.35,16],['banner',1,.1,18]],spots:['war','grave','war','frozen','war','cairns','war','grave'],sn:4,sg:7.6}};
function wpick(l){let s=0;for(const x of l)s+=x[3];let r=Math.random()*s;for(const x of l)if((r-=x[3])<=0)return x;return l[0];}
// A zone is a W*H tile map. grid holds collision at half-tile resolution (GW=W*2).
class World{
 constructor(id,lvl){this.id=id;this.z=ZONES[id];this.th=THEMES[this.z.theme??this.z.act];this.lvl=lvl;this.props=[];this.lights=[];this.patches=[];this.spawns=[];this.exits=[];this.npcs=[];this.chests=[];this.boxes=[];
  const d=this.z.kind;this.W=this.H=this.z.size||(this.z.town?id==='town'?56:50:d==='open'?58:d==='summit'?66:60);if(d==='cathedral')this.H=66; // the nave needs the extra depth for the throne room
  this.GW=this.W*2;this.GH=this.H*2;this.grid=new Uint8Array(this.GW*this.GH);this.tile=new Uint8Array(this.W*this.H).fill(1);this.seen=new Uint8Array(this.W*this.H);this.chunks=new Map();this.decals=[];
  if(d==='hall')this.genHall();else if(d==='shack'){this.W=this.H=15;this.GW=this.GH=30;this.grid=new Uint8Array(900);this.tile=new Uint8Array(225);this.seen=new Uint8Array(225);this.genShack();}else if(d==='pit')this.genPit();else if(id==='ashkar')this.genAshkar();else if(id==='kaldra')this.genKaldra();else if(this.z.town)this.genTown();else if(d==='summit')this.genSummit();else if(d==='open')this.genOpen(OPEN[id]);else if(d==='city')this.genCity();else if(d==='dungeon')this.genDungeon();else this.genCathedral();
  for(let y=0;y<this.H;y++)for(let x=0;x<this.W;x++)if(!this.tile[y*this.W+x])this.blk(x+.5,y+.5,.5);
  this.flow=new Uint16Array(this.GW*this.GH);this.pruneSpawns();}
 t(x,y){return x<0||y<0||x>=this.W||y>=this.H?0:this.tile[Math.floor(y)*this.W+Math.floor(x)];}
 blk(x,y,hx,hy=hx){for(let gy=Math.max(0,Math.floor((y-hy)*2+.02));gy<Math.min(this.GH,Math.ceil((y+hy)*2-.02));gy++)for(let gx=Math.max(0,Math.floor((x-hx)*2+.02));gx<Math.min(this.GW,Math.ceil((x+hx)*2-.02));gx++)this.grid[gy*this.GW+gx]=1;}
 solid(x,y){const gx=Math.floor(x*2),gy=Math.floor(y*2);return gx<0||gy<0||gx>=this.GW||gy>=this.GH||this.grid[gy*this.GW+gx]===1;}
 free(x,y,r=.2){return!(this.solid(x-r,y-r)||this.solid(x+r,y-r)||this.solid(x-r,y+r)||this.solid(x+r,y+r));}
 los(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d*5);for(let i=1;i<=n;i++)if(this.solid(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n))return false;return true;}
 walkLos(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d*5);for(let i=1;i<=n;i++)if(!this.free(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,.21))return false;return true;}
 prop(n0,v,x,y,o={}){const T=this.th,n=T.alias[n0]||n0,sh=[T.sheet,'props4','props5','props','border'].find(s=>ATLAS[s].a[n]),p={n,sh,i:propIdx(n,v,sh),x,y,k:o.k??(x+y),...o};this.props.push(p);if(o.b)this.blk(x,y,o.b,o.by||o.b);if(o.hx)this.boxes.push(p);return p;}
 // sort depth of a point, corrected for the long footprints of buildings
 depth(e){let k=e.x+e.y;for(const b of this.boxes){if(b===e)continue;const dx=e.x-b.x,dy=e.y-b.y;if(Math.abs(dx)>b.hx+4||Math.abs(dy)>b.hy+4)continue;const front=dx>=b.hx*.9||dy>=b.hy*.9,bk=b.k;if(front&&dx>-b.hx-.3&&dy>-b.hy-.3){if(k<=bk)k=bk+.01;}else if(!front&&k>=bk)k=bk-.01;}return k;}
 light(x,y,r,col,z=0,fl=1){this.lights.push({x,y,r,c:col,z,fl,s:Math.random()*9});}
 fire(kind,x,y){if(kind==='brazier'){this.prop('brazier',0,x,y,{b:.25,flame:[0,-54,.62]});this.light(x,y,5.6,'255,150,70',50);}else{this.prop('bonfire',0,x,y,{b:.45,flame:[0,-14,1.25]});this.light(x,y,8.5,'255,150,70',20);}}
 patch(t,x,y,r){this.patches.push({t:(this.pat||this.th.pat)[t]||t,x,y,r,m:irnd(0,3)});}
 pathLine(t,x0,y0,x1,y1,r,w=0){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/(r*.55));for(let i=0;i<=n;i++){const a=i/n;this.patch(t,lerp(x0,x1,a)+rnd(-w,w),lerp(y0,y1,a)+rnd(-w,w),r*rnd(.9,1.15));}}
 // ---- hand-placed town, ringed by a stone wall from (A,A) to (B,B) with the only gate in the south side
 genTown(){this.ground='grass';const A=10,B=46,gx=28;this.spawn={x:27.6,y:31};
  this.patch('cobble',27.6,27.6,8.6);for(const[x,y,r]of[[20,23,5],[33,23,5],[22,31,5],[33,31,5],[27.5,20.5,4.6],[29.5,17,3.6]])this.patch('cobble',x,y,r);
  this.pathLine('cobble',gx,30,gx,45,2.3);this.pathLine('dirt',gx,45,gx,55,2.2,.2);this.pathLine('dirt',34,30,39,35.5,1.7,.3);this.pathLine('dirt',21,31,16.5,33,1.7,.3);this.pathLine('dirt',22,33,18.5,40,1.6,.3);
  // tall buildings stand against the back walls, so that they never hide a vendor; low things go in front
  const H=(n,v,x,y,hx,hy)=>this.prop(n,v,x,y,{hx,hy,b:hx,by:hy});
  H('chapel',0,24,14.6,3.45,1.8);H('smithy',0,15.6,22.2,2.1,2.75);H('cottage',0,32,14.4,1.9,1.45);H('inn',0,40.4,15,2.95,1.95);H('cottage',1,14.6,32.6,1.9,1.45);H('cottage',1,16.4,40.6,1.9,1.45);H('cottage',0,42,31,1.9,1.45);
  for(const[x,y,r]of[[28.2,14.8,5.2],[24.4,17.4,4.4],[40.6,17.8,5],[44,15,3.6],[32.4,16.6,4.4],[17.4,33,4],[19.2,41,4],[42,33.2,4]])this.light(x,y,r,'255,182,92',40);
  this.light(15.4,24.4,5.4,'255,125,45',30);
  this.fire('bonfire',27.2,27);this.prop('stall',0,20.6,31.6,{b:.95,by:.7,hx:.95,hy:.7});this.light(20.6,32.4,4.4,'190,110,255',50);
  this.prop('well',0,33.4,32.6,{b:.42});this.prop('waypoint',0,33.4,27.4,{k:59.5,way:1});this.way={x:33.4,y:27.4};this.light(33.4,27.4,4.4,'70,140,255',6,.3);
  this.prop('statue',0,21.6,20.4,{b:.35});this.prop('cart',0,42.8,23.6,{b:.5,by:.35});this.hall(38.6,20.7,'hall');this.prop('gallows',0,31.8,42.8,{b:.3});
  for(const[v,x,y]of[[1,18.3,18.8],[0,18.6,25.4],[1,36.8,18.6],[0,44,18.2],[0,17,34.4],[1,39.4,29.2]])this.prop('barrel',v,x,y,{b:v?.35:.2});
  for(const[x,y]of[[23.6,23.6],[31.2,23.4],[24.4,31.4],[30.8,31.6],[25.4,36.4],[30.6,40.4],[25.4,43.6],[37.4,32],[19.4,36.2],[35.1,23.4]]){this.prop('lamp',0,x,y,{b:.12,glow:[14,-89]});this.light(x+.2,y,4.1,'255,185,100',90);}
  // graveyard
  this.patch('dirt',39.4,38.6,4.4);for(let i=0;i<15;i++)this.prop('grave',(i*5+1)%4,35.8+(i%5)*1.7,36.2+Math.floor(i/5)*1.8,{b:.2});this.prop('mausoleum',0,42.6,43,{hx:1,hy:.8,b:1,by:.8});
  for(let i=0;i<11;i++)if(i<1||i>2)this.prop('fence',i===7?2:0,34.6+i,34.6,{b:.5,by:.12});for(let i=0;i<8;i++)this.prop('fence',i===5?3:1,34.1,35.1+i,{b:.12,by:.5});
  // the shack nobody goes near, in a clearing well outside the north wall. The wall has come down between x 12 and 15, and a gap in the
  // trees winds from there to it, with nothing to mark the way. North of 0 is off the map until addNorth, at the end, puts in N more rows
  const N=9;this.breach=[12,15];const track=y=>{const t=clamp((A-y)/12,0,1);return 13.5+1.4*t-1.5*Math.sin(t*Math.PI);},
   open=(x,y,m)=>((x-13.6)/(4.7+m))**2+((y+1.9)/(3.5+m))**2<1||y>-2-m&&y<A&&Math.abs(x-track(y))<1.5+m;
  H('shack',0,12.2,-2.8,1.45,1.25);this.light(14.1,-2.8,3.4,'255,60,40',20,.7);this.shackAt={x:15.3,y:-2.4};
  this.prop('stump',0,track(1.6)-1.4,1.6);this.prop('bones',1,track(6.4)-1.1,6.4);
  this.townWall(A,B,gx);
  this.prop('breach',0,11,A,{hx:1,hy:.3,wall:1});this.prop('breach',1,16,A,{hx:1,hy:.3,wall:1});
  for(const[v,x,y]of[[2,12.9,11.1],[3,14.9,11.3],[4,12.3,8.9],[2,15.2,8.8]])this.prop('breach',v,x,y);
  // trees: a forest pressing against the outside, a few old ones within
  const clear=(x,y,d)=>this.props.every(p=>p.n!=='tree'||Math.hypot(p.x-x,p.y-y)>d);
  for(let i=0;i<1050;i++){const x=rnd(.4,this.W-.4),y=rnd(.4-N,this.H-.4);if(x>A-1.5&&x<B+1.5&&y>A-1.5&&y<B+1.5||open(x,y,.7))continue;if(Math.abs(x-gx)<2.6&&y>B||!clear(x,y,1.35))continue;if(Math.random()<.8)this.prop('tree',irnd(0,3),x,y);else this.prop(pick(['bush','rock']),irnd(0,1),x,y);}
  for(const[x,y]of[[11.8,17.6],[12.4,27.6],[44,22],[44.4,27.4],[12.2,37.6],[18.4,44.6],[37.2,43.6]])this.prop('tree',irnd(0,3),x,y,{b:.2});
  for(let i=0;i<40;i++){const x=rnd(A+1.5,B-1.5),y=rnd(A+1.5,B-1.5);if(this.free(x,y,.5)&&Math.hypot(x-27.6,y-27.6)>9.5&&Math.abs(x-gx)>3&&!(x<18.5&&y<19))this.prop('bush',irnd(0,1),x,y);}
  this.exits.push({x:gx,y:B+1.7,r:1,to:'moor',label:'The Weeping Moor'},{x:14.25,y:-2.75,r:.55,to:'shack',label:'The Shack'});
  this.finishTown(A,B,gx);this.addNorth(N,open,A);}
 // n more rows at the top of a finished town: everything in it moves down by n, and ok(x,y,0) says where one can walk between the new edge and the wall at A
 addNorth(n,ok,A){const G=this.GW,old=this.grid;this.H+=n;this.GH+=n*2;this.grid=new Uint8Array(G*this.GH).fill(1);this.grid.set(old,G*n*2);this.tile=new Uint8Array(this.W*this.H).fill(1);this.seen=new Uint8Array(this.W*this.H);
  for(let y=0;y<(A+n)*2-1;y++)for(let x=0;x<G;x++)if(ok(x/2+.25,y/2+.25-n,0))this.grid[y*G+x]=0;
  for(const o of[...this.props,...this.lights,...this.patches,...this.exits,...this.npcs,this.spawn,this.gateIn,this.way,this.stash,this.shackAt,this.hallAt])o.y+=n;for(const p of this.props){p.k+=n;if(p.y<A+n-.5&&p.b)this.blk(p.x,p.y,p.b,p.by||p.b);}}
 // nobody walks outside the wall, except on the short road beyond the gate
 finishTown(A,B,gx){const K=this.breach;this.gateIn={x:gx,y:B-3};
  for(let y=0;y<this.GH;y++)for(let x=0;x<this.GW;x++){const X=x/2+.25,Y=y/2+.25;if((X<A||X>B||Y<A||Y>B)&&!(Math.abs(X-gx)<1.1&&Y>B-.5&&Y<B+2.6)&&!(K&&X>K[0]&&X<K[1]&&Y>A-1&&Y<A+.5))this.grid[y*this.GW+x]=1;}
  const[sx,sy]=STASH_AT[this.id];this.stash={x:sx,y:sy};this.blk(sx,sy,.34);this.light(sx,sy,2.6,'255,190,110',40,.45);
  const L=NPCS[this.id];for(const k in L){const n=L[k],a=ATLAS.npcs.a[n.s||k];this.npcs.push({k,...n,s:a[0],c:a[1],o:Math.random()*8});this.blk(n.x,n.y,.24);}
  for(const p of this.props)if(!p.hx&&!p.way)p.k=this.depth(p);}
 // the training building, with the door in the long side toward the bottom left of the screen
 hall(x,y,n){this.prop(n,0,x,y,{hx:2.35,hy:1.6,b:2.35,by:1.6});this.light(x,y+1.9,4.6,'255,182,92',40);this.light(x+2.9,y+.6,3,'255,182,92',40);const to='hall'+(this.z.act+1);this.exits.push({x,y:y+2.05,r:.55,to,label:ZONES[to].name});this.hallAt={x,y:y+3.1};}
 // the forest, rocks or crags that press against a town from outside
 outside(A,B,gx,list,gap){const pts=[];for(let i=0;i<1000;i++){const x=rnd(.4,this.W-.4),y=rnd(.4,this.H-.4);if(x>A-1.5&&x<B+1.5&&y>A-1.5&&y<B+1.5||Math.abs(x-gx)<2.6&&y>B||!pts.every(p=>Math.hypot(p.x-x,p.y-y)>gap))continue;pts.push({x,y});const e=wpick(list);this.prop(e[0],irnd(0,e[1]-1),x,y);}}
 lamps(l){for(const[x,y]of l){this.prop('lamp',0,x,y,{b:.12,glow:[14,-89]});this.light(x+.2,y,4.1,'255,185,100',90);}}
 stone(x,y){this.prop('waypoint',0,x,y,{k:x+y-1.3,way:1});this.way={x,y};this.light(x,y,4.4,'70,140,255',6,.3);}
 // ---- Act II: a walled oasis
 genAshkar(){this.ground='sand';const A=10,B=40,gx=25;this.spawn={x:25.4,y:28.6};this.patch('dirt',25,25,7.6);for(const[x,y,r]of[[19,21,4],[31,21,4.4],[19.5,29,4],[25,18.6,4],[31.4,27,3.6]])this.patch('dirt',x,y,r);this.pathLine('dirt',gx,28,gx,49,2.2,.15);
  const H=(n,v,x,y,hx,hy)=>this.prop(n,v,x,y,{hx,hy,b:hx,by:hy});
  H('adobe',1,18.6,14.6,2.7,2);H('adobe',0,27,14.2,2,1.6);H('adobe',2,14.4,22.4,2,1.6);H('tent',0,34.6,15.6,1.15,1.15);H('tent',1,14.4,30,1.15,1.15);H('tent',0,16.4,35.4,1.15,1.15);
  for(const[x,y,r]of[[20,17.6,5],[27.4,16.8,4.4],[17.2,22.6,4.4],[35.4,17.4,3.6],[15.2,31.6,3.6],[17.2,37,3.6]])this.light(x,y,r,'255,182,92',40);
  this.fire('bonfire',25.2,24.6);this.fire('brazier',16.9,27.2);this.prop('stall',0,19.8,29.6,{b:.95,by:.7,hx:.95,hy:.7});this.light(19.8,30.4,4.4,'190,110,255',50);this.prop('well',0,30.4,30.6,{b:.42});this.stone(31.2,25.2);
  this.prop('anubis',0,22,19.4,{b:.4});this.prop('obelisk',0,33.4,17.9,{b:.35});this.hall(36.6,21.9,'hallsand');this.prop('sphinx',0,34.6,33.4,{hx:1.8,hy:.75,b:1.8,by:.75});this.prop('cart',0,35.6,26.2,{b:.5,by:.35});for(const[x,y]of[[16.2,18.4],[29.8,16.6],[33,28.2],[21.6,17.8],[13,25.6]])this.prop('urns',0,x,y,{b:.22});
  this.lamps([[21.6,23.4],[28.4,21.6],[22.2,33],[28,35.4],[22.6,37.8],[34.2,30]]);this.townWall(A,B,gx);
  for(const[x,y]of[[12.4,13],[23.4,12.6],[31.4,12.6],[37.6,13],[12.2,26.4],[28.6,32],[32,32.4],[31.8,29],[37.6,29.4],[12.6,37.6],[21,37.4],[31,37.6],[37.4,37.4],[36,36]])this.prop('palm',irnd(0,2),x,y,{b:.2});for(const[x,y]of[[13,18.2],[37.8,18],[29.6,38],[13,33.4]])this.prop('cactus',irnd(0,1),x,y,{b:.2});
  this.outside(A,B,gx,[['crag',4,0,62],['rock',3,0,16],['palm',3,0,12],['cactus',2,0,10]],1.7);this.exits.push({x:gx,y:B+1.7,r:1,to:'dunes',label:ZONES.dunes.name});this.finishTown(A,B,gx);}
 // ---- Act III: the last houses below the snow line
 genKaldra(){this.ground='snow';const A=10,B=40,gx=25;this.spawn={x:25.6,y:28.4};this.patch('dirt',25,25,7.4);for(const[x,y,r]of[[19,22,4.4],[30.6,19.8,4.4],[20,29.4,4],[25.6,18.4,4],[31,26,3.6]])this.patch('dirt',x,y,r);this.pathLine('dirt',gx,28,gx,49,2.1,.2);this.pathLine('dirt',20,30,16.6,32,1.6,.2);
  const H=(n,v,x,y,hx,hy)=>this.prop(n,v,x,y,{hx,hy,b:hx,by:hy});
  H('inn',0,21.6,14.4,2.95,1.95);H('smithy',0,14.6,21.6,2.1,2.75);H('cottage',0,32.6,14.6,1.9,1.45);H('cottage',1,14.2,31.8,1.9,1.45);this.hall(36.6,24.2,'hallsnow');
  for(const[x,y,r]of[[22,17.2,5.2],[25.2,14.4,3.8],[33,16.8,4.4],[17,32.2,4]])this.light(x,y,r,'255,182,92',40);this.light(14.6,23.8,5.4,'255,125,45',30);
  this.fire('bonfire',25,24.6);this.fire('brazier',28.6,18.2);this.fire('brazier',22.6,33.6);this.prop('stall',0,20.2,29,{b:.95,by:.7,hx:.95,hy:.7});this.light(20.2,29.8,4.4,'190,110,255',50);this.prop('well',0,29.6,31,{b:.42});this.stone(31,24.8);
  this.prop('statue',0,24.6,20,{b:.35});this.prop('cairn',0,33.8,29.4,{b:.3});this.prop('cairn',0,28.4,37.4,{b:.3});this.prop('cart',0,34.4,20.6,{b:.5,by:.35});for(const[v,x,y]of[[1,18,19.4],[0,17.6,24.4],[1,26.2,16.8],[0,17,33.8]])this.prop('barrel',v,x,y,{b:v?.35:.2});this.patch('dirt',33.6,34.4,3);for(let i=0;i<8;i++)this.prop('grave',i%4,31+(i%4)*1.7,33.4+Math.floor(i/4)*1.8,{b:.2});
  this.lamps([[21.4,23.6],[28.6,21.8],[22.4,35.6],[27.8,33.8],[27.6,38],[33,26.8]]);this.townWall(A,B,gx);
  for(const[x,y]of[[12.6,12.8],[28.4,12.4],[37.4,13],[37.4,18.6],[12.4,26.8],[12.4,36.6],[19,37.4],[37.2,30.6],[37.2,37],[30.8,37.6]])this.prop('pine',irnd(0,2),x,y,{b:.2});
  this.outside(A,B,gx,[['pine',3,0,74],['crag',4,0,18],['rock',3,0,8]],1.35);this.exits.push({x:gx,y:B+1.7,r:1,to:'pass',label:ZONES.pass.name});this.finishTown(A,B,gx);}
 // ---- Act III finale: ledges and ridges climbing to the peak, with a sheer drop on every side
 genSummit(){this.ground='snow';this.pat={dirt:'pack'};const W=this.W;this.tile.fill(0);let P=[[54,52,4.6],[45,55,4.8],[41,45,5.4],[50,39,5],[39,33,5.8],[29,40,5],[24,30,5.4],[33,22,5]];const flip=Math.random()<.5;P=P.map(([x,y,r],i)=>i?[x+rnd(-1,1),y+rnd(-1,1),r*rnd(.95,1.08)]:[x,y,r]);P.push([16.5,15,10.2]);if(flip)P=P.map(([x,y,r])=>[y,x,r]);
  const disc=(cx,cy,r,n=.1)=>{const o=rnd(9);for(let y=1;y<W-1;y++)for(let x=1;x<W-1;x++){const a=Math.atan2(y+.5-cy,x+.5-cx);if(Math.hypot(x+.5-cx,y+.5-cy)<r*(1+n*Math.sin(a*3+o)+n*.6*Math.sin(a*7+o*2)))this.tile[y*W+x]=1;}};
  P.forEach(([x,y,r],i)=>disc(x,y,r,i===P.length-1?.05:.1));for(let i=0;i<P.length-1;i++){const[a,b]=P[i],[c,d]=P[i+1],n=Math.ceil(Math.hypot(c-a,d-b)/.7);for(let k=0;k<=n;k++)disc(lerp(a,c,k/n)+Math.sin(k/n*Math.PI)*.8,lerp(b,d,k/n),1.75,.12);}
  const S=P[0],E=P[P.length-1];this.spawn={x:S[0],y:S[1]};this.bossAt={x:E[0],y:E[1]};this.cliffs=[];const[c0,cn]=ATLAS.props3.a.cliff;
  for(let y=0;y<W;y++)for(let x=0;x<W;x++)if(this.t(x,y)&&(!this.t(x+1,y)||!this.t(x,y+1)))this.cliffs.push({x:x+.5,y:y+.5,i:c0+(x*5+y*3)%cn});this.cliffs.sort((a,b)=>a.x+a.y-b.x-b.y);
  P.forEach(([x,y,r],i)=>{const arena=i===P.length-1;for(let k=0;k<(arena?5:2);k++)this.patch('dirt',x+rnd(-r*.5,r*.5),y+rnd(-r*.5,r*.5),rnd(1.4,2.6));
   for(let ty=0;ty<W;ty++)for(let tx=0;tx<W;tx++){if(!this.t(tx,ty)||Math.hypot(tx+.5-x,ty+.5-y)<r-1.7||Math.hypot(tx+.5-x,ty+.5-y)>r+.9)continue;if(P.some(([a,b,q],j)=>j!==i&&Math.hypot(tx-a,ty-b)<Math.hypot(x-a,y-b)-r+2.2&&Math.abs(j-i)===1))continue;if((!this.t(tx-1,ty)||!this.t(tx,ty-1))&&Math.random()<(arena?.5:.34)){const c=Math.random()<.6;this.prop(c?'crag':'icicles',irnd(0,c?3:1),tx+.5,ty+.5,{b:.45});}}
   if(i&&!arena){this.spawns.push({x,y,spot:1},{x:x+rnd(-2,2),y:y+rnd(-2,2)});if(i%2)this.prop('cairn',0,x+rnd(-1.5,1.5),y-r*.45,{b:.3});else this.prop('frozen',0,x+rnd(-1.5,1.5),y-r*.4,{b:.35});if(i===3||i===6)this.chests.push({x:x-1.2,y:y+.6,open:0});if(i%3===1)this.fire('brazier',x+r*.45,y-r*.2);}});
  for(let i=0;i<10;i++){const a=i/10*TAU+.3;const X=E[0]+Math.cos(a)*7.4,Y=E[1]+Math.sin(a)*7.4;if(X+Y>E[0]+E[1]+6)continue;this.prop('column',i%3===0?1:0,X,Y,{b:.28});}this.prop('throne',0,E[0]-5,E[1]-5,{b:.9});this.light(E[0]-4.4,E[1]-4.4,6,'110,185,255',60,.3);for(const q of[-1,1])this.light(E[0]+q*5,E[1]-q*5,5.5,'110,185,255',40,.3);this.light(E[0],E[1],7,'150,190,255',60,.2);
  this.portalExit(S[0]+(flip?0:1.4),S[1]+(flip?1.4:0),this.z.prev,1);}
 townWall(A,B,gx){const K=this.breach;const seg=(v,x,y)=>{const t=v>1;this.prop('twall',v,x,y,{wall:1,flames:t?[v===2?[-27,-98]:[27,-98]]:null});if(t)this.light(x+(v===3?.7:0),y+(v===2?.7:0),4.8,'255,145,65',70);};
  // no torch where a building would stand in front of it
  const seen=(x,y)=>this.boxes.every(b=>b.hx<1.5||b.k<x+y||Math.abs(isoX(x,y)-isoX(b.x,b.y))>(b.hx+b.hy)*TW+50||isoY(b.x,b.y)-isoY(x,y)+98>500);
  for(let i=0;i<B-A;i++){const c=A+i+.5,t=i%4===1;if(!K||c<K[0]-2||c>K[1]+2)seg(t&&seen(c,A)?2:0,c,A);seg(t&&seen(A,c)?3:1,A,c);seg(1,B,c);if(Math.abs(c-gx)>2.4)seg(0,c,B);}
  const m=(A+B)/2;for(const[x,y]of[[A,A],[B,A],[A,B],[B,B],...(K?[]:[[m-9,A]]),[m+9,A],[A,m-9],[A,m+9],[B,m-9],[B,m+9],[m-9,B],[m+9,B]])this.prop('ttower',0,x,y,{hx:.8,hy:.8,b:.85,...(K&&x===A&&y===A?{k:2*A+1.02}:{})});
  for(const c of[A,B]){this.blk((A+B)/2,c,(B-A)/2,.4);this.blk(c,(A+B)/2,.4,(B-A)/2);}
  if(K)for(let y=A-1;y<A+1;y+=.5)for(let x=K[0];x<K[1];x+=.5)this.grid[Math.floor(y*2)*this.GW+Math.floor(x*2)]=0;
  for(let y=B-1;y<=B+1;y+=.5)for(let x=gx-1;x<=gx+1;x+=.5){const g=Math.floor(y*2)*this.GW+Math.floor(x*2);this.grid[g]=0;}
  this.prop('gatehouse',0,gx,B,{hx:2.55,hy:.5,flames:[[-140,-137],[31,-51]]});for(const s of[-1,1])this.blk(gx+s*1.85,B,.7);this.light(gx-1.3,B+1,4.4,'255,150,70',90);this.light(gx+1.3,B+1,4.4,'255,150,70',90);this.light(gx,B-1.4,3.6,'255,150,70',40);}
 // ---- outdoor wilderness
 genOpen(T){this.ground=T.g;this.pat=T.pat;const W=this.W,H=this.H,far=(x,y,l,d)=>l.every(p=>Math.hypot(p.x-x,p.y-y)>=d);
  const pts=[{x:rnd(8,14),y:6}];const n=5;for(let i=1;i<n;i++)pts.push({x:i%2?rnd(W-22,W-10):rnd(9,20),y:6+(H-13)*i/n+rnd(-2,2)});pts.push({x:rnd(24,W-12),y:H-7});
  const road=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],m=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*1.6),ox=rnd(-3,3),oy=rnd(-2,2);for(let j=0;j<m;j++){const t=j/m,w=Math.sin(t*Math.PI);road.push({x:lerp(a.x,b.x,t)+ox*w,y:lerp(a.y,b.y,t)+oy*w});}}road.push(pts[pts.length-1]);this.road=road;
  for(let i=0;i<road.length;i+=1)this.patch('dirt',road[i].x+rnd(-.2,.2),road[i].y+rnd(-.2,.2),rnd(1.3,1.9));
  // a second road to a side zone, from the bend nearest the west edge to a gate there
  const by=[];if(this.z.branch){const q=pts[2],y0=clamp(q.y,14,H-16);for(let i=0,n=Math.ceil(q.x*1.6);i<=n;i++)by.push({x:lerp(q.x,3.6,i/n),y:lerp(q.y,y0,Math.min(1,i/n*1.6))+Math.sin(i/n*Math.PI)*.8});for(const p of by)this.patch('dirt',p.x+rnd(-.2,.2),p.y+rnd(-.2,.2),rnd(1.2,1.7));this.branchAt={x:4.1,y:y0};}
  const trod=[...road,...by],near=(x,y)=>{let d=99;for(const p of trod)d=Math.min(d,Math.hypot(p.x-x,p.y-y));return d;};
  const S=pts[0],E=pts[pts.length-1];this.spawn={x:S.x,y:S.y+1.6};
  const cx=W/2,cy=H/2,edge=(x,y)=>{const a=Math.atan2(y-cy,x-cx);return Math.max(Math.abs(x-cx)/(W/2-3.2),Math.abs(y-cy)/(H/2-3.2))+.035*Math.sin(a*7)+.03*Math.sin(a*13+2);};
  const trees=[];for(let i=0;i<1500;i++){const x=rnd(.4,W-.4),y=rnd(.4,H-.4),e=edge(x,y);if(e<.97||near(x,y)<1.8||!far(x,y,trees,T.gap))continue;trees.push({x,y});const e2=wpick(T.edge);if(near(x,y)<1.7+e2[2])continue;this.prop(e2[0],irnd(0,e2[1]-1),x,y,{b:e2[2]});}
  for(let gy=0;gy<this.GH;gy++)for(let gx=0;gx<this.GW;gx++){const x=gx/2+.25,y=gy/2+.25;if(edge(x,y)>1.035&&near(x,y)>1.6)this.grid[gy*this.GW+gx]=1;}
  // set pieces beside the road
  const spots=[];for(let i=0;i<700&&spots.length<9;i++){const x=rnd(8,W-8),y=rnd(9,H-11.5),d=near(x,y);if(d<(T.sn||4.2)||d>(T.sf||10)||edge(x,y)>.82||!far(x,y,spots,T.sg||8.5))continue;spots.push({x,y});}
  spots.forEach((s,i)=>{let k=T.spots[i%T.spots.length];const{x,y}=s;if(/^pyr/.test(k)&&near(x,y)<(k==='pyr'?5.6:4.4))k='obel';
   if(k==='grave'){this.patch('dirt',x,y,3.2);for(let a=0;a<12;a++){const gx=x-2.1+(a%4)*1.4,gy=y-1.4+Math.floor(a/4)*1.45;if(Math.random()<.85)this.prop('grave',irnd(0,3),gx,gy,{b:.2});}for(let a=0;a<6;a++){if(a!==2)this.prop('fence',Math.random()<.35?2:0,x-2.6+a,y+2.7,{b:.5,by:.12});if(a!==4)this.prop('fence',Math.random()<.35?2:0,x-2.6+a,y-2.5,{b:.5,by:.12});}this.prop('statue',0,x+3.6,y,{b:.35});this.prop('candles',0,x+3.2,y+.9);this.light(x+3.2,y+.9,3,'255,170,80',5);}
   if(k==='maus'){this.patch('dirt',x+1.5,y,2.6);this.prop('mausoleum',0,x,y,{hx:1,hy:.8,b:1,by:.8});this.fire('brazier',x+1.6,y+1.2);this.fire('brazier',x+1.6,y-1.2);this.prop('bones',irnd(0,2),x+2.4,y+.3);if(Math.random()<.6)this.chests.push({x:x+2.2,y:y-.5,open:0});}
   if(k==='gallows'){this.patch('dirt',x,y,2.4);this.prop('gallows',0,x,y,{b:.3});this.prop('gallows',0,x+2,y-1.4,{b:.3});this.prop('bones',irnd(0,2),x+.8,y+.7);this.prop('cart',0,x-1.8,y+1.3,{b:.5,by:.35});}
   if(k==='ruin'){this.patch('cobble',x,y,3);for(let a=0;a<6;a++){this.prop('column',Math.random()<.7?1:0,x-2+(a%3)*2,y-1.4+Math.floor(a/3)*2.8,{b:.28});}this.prop('altar',0,x,y,{b:.5,by:.35});this.light(x,y,3.6,'255,170,80',50);if(Math.random()<.5)this.chests.push({x:x+1.4,y,open:0});}
   if(k==='noose'){this.patch('dirt',x,y,2.2);for(let a=0;a<4;a++){const q=a/4*TAU+.5;this.prop('gallows',0,x+Math.cos(q)*2,y+Math.sin(q)*2,{b:.3});}this.prop('bones',irnd(0,2),x,y);this.light(x,y,4,'150,220,170',30,.4);if(Math.random()<.5)this.chests.push({x:x+.3,y:y-.5,open:0});}
   if(k==='war'){this.patch('dirt',x,y,3);for(let a=0;a<4;a++)this.prop('banner',0,x+rnd(-2.6,2.6),y+rnd(-2.6,2.6),{b:.1});for(let a=0;a<6;a++)this.prop('bones',irnd(0,2),x+rnd(-2.6,2.6),y+rnd(-2.6,2.6));this.prop('cart',0,x-1.2,y+.8,{b:.5,by:.35});for(const[a,b]of[[1.6,-1.4],[-2.2,-1.6],[2.3,1.5]])this.prop('frozen',0,x+a,y+b,{b:.35});this.light(x,y,3.6,'110,180,255',20,.4);if(Math.random()<.45)this.chests.push({x:x+.4,y:y-.7,open:0});}
   if(k==='camp'){this.patch('dirt',x,y,2.8);this.fire('bonfire',x,y);this.prop('barrel',irnd(0,1),x-1.8,y-1,{b:.3});this.prop('stump',0,x+1.4,y+.8,{b:.25});this.prop('banner',0,x+1.7,y-1.3,{b:.1});this.prop('bones',irnd(0,2),x-.9,y+1.5);}
   if(k==='ring'){this.patch('dirt',x,y,2.8);for(let a=0;a<7;a++){const q=a/7*TAU;this.prop(a%2?'spire':'rock',a%2?0:irnd(0,2),x+Math.cos(q)*2.5,y+Math.sin(q)*2.5,{b:.28});}this.light(x,y,4.8,'90,170,255',20,.4);this.prop('bones',2,x,y);if(Math.random()<.6)this.chests.push({x:x+.3,y:y-.8,open:0});}
   if(k==='pyr'||k==='pyr2'){const r=k==='pyr'?3.35:2.25,v=k==='pyr'?0:1;this.patch('dirt',x+r,y+r*.3,3.4);this.patch('dirt',x,y+r,3);this.prop('pyramid',v,x,y,{hx:r,hy:r,b:r});this.fire('brazier',x+r+1,y+1.2);this.fire('brazier',x+r+1,y-1.2);if(v===0)for(const q of[-2.2,2.2])this.prop('obelisk',Math.random()<.3?1:0,x+r+2,y+q,{b:.35});this.chests.push({x:x+r+1.5,y:y-.1,open:0});this.spawns.push({x:x+r+2.4,y:y+.5,spot:1});}
   if(k==='sphinx'){this.patch('dirt',x+1,y,3.4);this.prop('sphinx',0,x,y,{hx:1.8,hy:.75,b:1.8,by:.75});this.fire('brazier',x+2.6,y+1);this.fire('brazier',x+2.6,y-1);this.prop('urns',0,x+.4,y+1.6,{b:.22});}
   if(k==='obel'){this.patch('dirt',x,y,3);for(let a=0;a<4;a++)this.prop('obelisk',Math.random()<.35?1:0,x+(a%2?1.7:-1.7),y+(a>1?1.7:-1.7),{b:.35});this.prop('anubis',0,x,y-.2,{b:.4});this.prop('candles',0,x+.8,y+.6);this.light(x+.6,y+.6,3.6,'255,170,80',8);if(Math.random()<.5)this.chests.push({x:x-.3,y:y+1.2,open:0});}
   if(k==='oasis'){this.patch('dirt',x,y,2.2);this.prop('well',0,x,y,{b:.42});for(let a=0;a<6;a++){const q=a/6*TAU+rnd(.4);this.prop('palm',irnd(0,2),x+Math.cos(q)*rnd(1.9,2.9),y+Math.sin(q)*rnd(1.9,2.9),{b:.2});}this.prop('tent',irnd(0,1),x-3.4,y+.4,{hx:1.1,hy:1.1,b:1.1});}
   if(k==='bones'){for(let a=0;a<7;a++)this.prop('bones',irnd(0,2),x+rnd(-2.2,2.2),y+rnd(-2.2,2.2));this.prop('cart',0,x,y,{b:.5,by:.35});this.prop('banner',0,x+1.1,y-1,{b:.1});}
   if(k==='cabin'){this.patch('dirt',x+.6,y+2.3,2.6);this.prop('cottage',irnd(0,1),x,y-.4,{hx:1.9,hy:1.45,b:1.9,by:1.45});this.light(x+1,y+1.7,4.6,'255,182,92',40);this.fire('brazier',x+2.7,y+2.2);this.prop('barrel',1,x-1.4,y+1.8,{b:.35});this.chests.push({x:x+1.4,y:y+2.4,open:0});}
   if(k==='ship'){this.prop('ship',0,x,y,{hx:2.7,hy:.85,b:2.6,by:.8});this.light(x+1.2,y+1.6,4.4,'110,180,255',30,.3);this.prop('bones',irnd(0,2),x+.6,y+2.1);this.chests.push({x:x-1,y:y+1.7,open:0});}
   if(k==='frozen'){this.patch('dirt',x,y,2);for(let a=0;a<5;a++){const q=a/5*TAU;this.prop('frozen',0,x+Math.cos(q)*2.1,y+Math.sin(q)*2.1,{b:.35});}this.prop('icicles',1,x,y,{b:.4});this.light(x,y,4.6,'110,180,255',30,.3);}
   if(k==='cairns'){for(let a=0;a<4;a++)this.prop('cairn',0,x+rnd(-2.4,2.4),y+rnd(-2.4,2.4),{b:.3});this.prop('statue',0,x,y,{b:.35});this.prop('candles',0,x+.7,y+.4);this.light(x+.6,y+.4,3.4,'255,170,80',6);if(Math.random()<.6)this.chests.push({x:x-.9,y:y+.8,open:0});}
   this.spawns.push({x:x+rnd(-1,1),y:y+2,spot:1});});
  // open water: a rim of snow, a dark pool nobody can cross, and heaved ice beside it
  const pools=[];if(T.holes)for(let i=0;i<900&&pools.length<T.holes;i++){const r=rnd(1.5,2.7),x=rnd(7,W-7),y=rnd(8,H-11);if(near(x,y)<r+2.4||edge(x,y)>.86||!far(x,y,spots,r+4.2)||!pools.every(p=>Math.hypot(p.x-x,p.y-y)>p.r+r+2))continue;pools.push({x,y,r});}
  for(const{x,y,r}of pools)this.patch(T.rim||'snow',x,y,r*1.32);for(const{x,y,r}of pools){this.patch('water',x,y,r);for(let gy=0;gy<this.GH;gy++)for(let gx=0;gx<this.GW;gx++)if(Math.hypot(gx/2+.25-x,gy/2+.25-y)<r*.86)this.grid[gy*this.GW+gx]=1;const a=rnd(TAU);this.prop(T.by?T.by[0]:'ridge',irnd(0,(T.by?T.by[1]:3)-1),x+Math.cos(a)*(r+.5),y+Math.sin(a)*(r+.5),{b:.42});}
  if(T.holes&&!T.rim)for(let i=0;i<90;i++){const a=i/90*TAU,q=rnd(.86,1.05);this.patch('snow',cx+Math.max(-1,Math.min(1,Math.cos(a)*1.35))*(W/2-3)*q,cy+Math.max(-1,Math.min(1,Math.sin(a)*1.35))*(H/2-3)*q,rnd(2,3.4));}
  const inner=[];for(let i=0;i<900&&inner.length<T.n;i++){const x=rnd(5,W-5),y=rnd(5,H-5);if(near(x,y)<2.2||!far(x,y,spots,T.sg?5.6:4.4)||!far(x,y,inner,T.ig)||!pools.every(p=>Math.hypot(p.x-x,p.y-y)>p.r+1.4)||!this.free(x,y,.4))continue;inner.push({x,y});const e=wpick(T.inner);this.prop(e[0],irnd(0,e[1]-1),x,y,e[2]?{b:e[2]}:{});}
  for(let i=6;i<road.length-3;i+=13){const p=road[i];const sx=p.x+1.9;if(this.free(sx,p.y,.2)){this.prop('lamp',0,sx,p.y,{b:.12,glow:[14,-89]});this.light(sx+.2,p.y,3.6,'255,185,100',90);}}
  for(let i=0;i<14;i++)this.patch('dirt',rnd(5,W-5),rnd(5,H-5),rnd(1.2,2.4));
  for(const p of this.props)if(!p.hx)p.k=this.depth(p);
  this.placeExits(S,E);if(this.branchAt)this.flank(this.branchAt.x,this.branchAt.y,this.z.branch);for(let i=0;i<60;i++){const p=pick(road);this.spawns.push({x:p.x+rnd(-7,7),y:p.y+rnd(-7,7)});}}
 // ---- a buried city: a grid of streets, with something different standing in every block
 genCity(){this.ground='sand';const W=this.W,H=this.H,L=()=>[0,1,2,3,4].map(i=>9+i*(W-18)/4+(i%4?rnd(-.9,.9):0)),X=L(),Y=L(),mid=a=>[0,1,2,3].map(i=>(a[i]+a[i+1])/2),CX=mid(X),CY=mid(Y);
  const S={x:X[irnd(1,3)],y:6},E={x:X[irnd(0,4)],y:H-7};this.spawn={x:S.x,y:S.y+1.6};
  for(const x of X)this.pathLine('dirt',x,Y[0],x,Y[4],2,.15);for(const y of Y)this.pathLine('dirt',X[0],y,X[4],y,2,.15);this.pathLine('dirt',S.x,S.y-1,S.x,Y[0],1.8);this.pathLine('dirt',E.x,Y[4],E.x,E.y+1,1.8);
  // steps down to a side zone, at the west end of one of the streets
  const B=this.z.branch?{x:X[0]-3,y:Math.round(Y[irnd(1,3)])}:null;if(B)this.pathLine('dirt',X[0],B.y,B.x+.6,B.y,1.7,.1);
  const out=(x,y)=>Math.max(X[0]-2.3-x,x-X[4]-2.3,Y[0]-2.3-y,y-Y[4]-2.3),road=(x,y)=>Math.abs(x-S.x)<1.7&&y<Y[0]&&y>S.y-2||Math.abs(x-E.x)<1.7&&y>Y[4]&&y<E.y+2||!!B&&Math.abs(y-B.y)<1.7&&x<X[0]&&x>B.x-1.2;
  for(let gy=0;gy<this.GH;gy++)for(let gx=0;gx<this.GW;gx++){const x=gx/2+.25,y=gy/2+.25;if(out(x,y)>0&&!road(x,y))this.grid[gy*this.GW+gx]=1;}
  // the desert leaning in on every side, with a few roofs still showing
  const rim=[];for(let i=0;i<1600;i++){const x=rnd(.4,W-.4),y=rnd(.4,H-.4);if(out(x,y)<.5||Math.abs(x-S.x)<3&&y<Y[0]||Math.abs(x-E.x)<3&&y>Y[4]||B&&Math.abs(y-B.y)<2.4&&x<X[0]&&x>B.x-1.6||B&&x+y>B.x+B.y&&x+y<B.x+B.y+5&&Math.abs(x-y-B.x+B.y)<4&&x<X[0]||!rim.every(p=>Math.hypot(p.x-x,p.y-y)>=1.5))continue;rim.push({x,y});const e=wpick([['crag',4,0,74],['rock',3,0,12],['ecolumn',2,0,8],['palm',3,0,6]]);this.prop(e[0],irnd(0,e[1]-1),x,y);}
  const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=irnd(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;},K=shuf(['big','big','big','pair','pair','pair','home','home','temple','temple','market','court','head','rubble','rubble','obel']);
  const H_=(n,v,x,y,hx,hy)=>this.prop(n,v,x,y,{hx,hy,b:hx,by:hy});
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=CX[i],y=CY[j],k=K[j*4+i];
   if(k==='big'){H_('ruin',1,x-.4,y-.5,2.5,1.8);this.prop('urns',0,x+2.8,y+1.6,{b:.22});this.prop(pick(['ecolumn','rock']),1,x-2.6,y+2.3,{b:.28});if(Math.random()<.55)this.chests.push({x:x-.6,y:y+2.3,open:0});}
   if(k==='pair'){H_('ruin',0,x-1.3,y-1.7,1.9,1.5);H_('ruin',0,x+1.3,y+2,1.9,1.5);this.prop('bones',irnd(0,2),x-1.8,y+1.2);this.prop('urns',0,x+2.5,y-1.3,{b:.22});}
   if(k==='home'){H_('adobe',1,x-.4,y-.4,2.7,2);this.light(x+.6,y+2.4,4.4,'255,182,92',40);this.fire('brazier',x+2.9,y+1.9);this.prop('urns',0,x-2.2,y+2.4,{b:.22});if(Math.random()<.4)this.chests.push({x:x+.8,y:y+2.5,open:0});}
   if(k==='temple'){this.patch('dirt',x,y,3.6);for(const s of[-1,1])for(let a=0;a<4;a++)this.prop('ecolumn',Math.random()<.4?1:0,x-2.7+a*1.8,y+s*2.2,{b:.28});this.prop('anubis',0,x-2.4,y,{b:.4});this.prop('altar',0,x,y,{b:.5,by:.35});this.light(x,y,4.4,'255,170,80',50);this.fire('brazier',x+2.4,y+.9);this.chests.push({x:x-1.3,y:y+.9,open:0});}
   if(k==='market'){this.patch('dirt',x,y,3.4);H_('stall',0,x-1.8,y-1.6,.95,.7);H_('stall',0,x+1.7,y-1.7,.95,.7);H_('tent',irnd(0,1),x-1.7,y+1.7,1.1,1.1);this.prop('cart',0,x+1.6,y+1.5,{b:.5,by:.35});this.prop('urns',0,x,y-2.6,{b:.22});this.prop('bones',irnd(0,2),x+.2,y+.4);}
   if(k==='court'){this.patch('dirt',x,y,3);this.prop('well',0,x,y,{b:.42});for(const[a,b]of[[-2.2,-2],[2.3,-1.8],[-2.4,1.9],[2,2.3]])this.prop('palm',irnd(0,2),x+a,y+b,{b:.2});this.prop('bush',irnd(0,1),x+1.3,y+.4);this.light(x,y,3.6,'120,190,255',10,.3);}
   if(k==='head'){this.patch('dirt',x,y,3);this.prop('head',0,x-.2,y-.2,{hx:1.1,hy:1.1,b:1.05});this.prop('obelisk',1,x-2.4,y+2.2,{b:.35});this.fire('brazier',x+1.9,y+1.5);if(Math.random()<.6)this.chests.push({x:x+1.7,y:y-1.4,open:0});}
   if(k==='rubble')for(let a=0;a<7;a++){const n=pick(['rock','rock','bones','ecolumn','bush']);this.prop(n,n==='ecolumn'?1:irnd(0,2),x+rnd(-2.6,2.6),y+rnd(-2.6,2.6),n==='bones'||n==='bush'?{}:{b:.28});}
   if(k==='obel'){this.patch('dirt',x,y,3.2);for(const[a,b]of[[-2,-2],[2,-2],[-2,2],[2,2]])this.prop('obelisk',Math.random()<.3?1:0,x+a,y+b,{b:.35});H_('sphinx',0,x,y,1.8,.75);this.fire('brazier',x+2.4,y+.7);}
   this.spawns.push({x:x+rnd(-1,1),y:y+rnd(2,3),spot:1},{x:x+3,y:y+rnd(-2,2)});}
  // broken arches over the streets, lamps at the crossings, sand blown across the paving
  const seg=[];for(let i=1;i<4;i++)for(let j=0;j<4;j++)seg.push([X[i],CY[j],1],[CX[j],Y[i],0]);for(const[x,y,v]of shuf(seg).slice(0,5)){this.prop('arch',v,x,y);for(const s of[-1,1])this.blk(v?x+s*1.7:x,v?y:y+s*1.7,v?.36:.42,v?.42:.36);}
  for(const x of X)for(const y of Y)if(Math.random()<.5&&Math.hypot(x-S.x,y-S.y)>4){this.prop('lamp',0,x+1.6,y-1.6,{b:.12,glow:[14,-89]});this.light(x+1.8,y-1.6,3.8,'255,185,100',90);}
  for(let i=0;i<26;i++)this.patch('sand',rnd(X[0],X[4]),rnd(Y[0],Y[4]),rnd(.8,1.9));for(let i=0;i<14;i++){const v=Math.random()<.5,x=v?pick(X)+rnd(-1.3,1.3):rnd(X[0],X[4]),y=v?rnd(Y[0],Y[4]):pick(Y)+rnd(-1.3,1.3);this.prop(pick(['bones','bush']),irnd(0,1),x,y);}
  for(const p of this.props)if(!p.hx)p.k=this.depth(p);
  this.placeExits(S,E);if(B)this.steps(B.x,B.y,this.z.branch);for(let i=0;i<70;i++){const v=Math.random()<.5;this.spawns.push({x:v?pick(X):rnd(X[0],X[4]),y:v?rnd(Y[0],Y[4]):pick(Y)});}}
 // the wall that a gate stands in, from one side of the zone to the other. out: the side that leads away. A town shows its own wall and gatehouse, anywhere else an old one that is falling down
 border(gx,y,out,town){const W=this.W,a=ATLAS.border.a['bwall'+(this.z.act+1)][0];
  this.props=this.props.filter(p=>p.hx||Math.abs(p.y-y)>(town?1.5:.8)&&(Math.abs(p.x-gx)>2.8||(p.y-y)*out<-2.6)&&!(town&&(p.y-y)*out>0&&Math.abs(p.x-gx)<15));
  this.pathLine('dirt',gx,y,gx,y+out*5,1.5,.15);let l=1,r=W-1;const old=(x,v)=>this.props.push({n:'bwall',sh:'border',i:a+v,x,y,k:x+y,wall:1});
  if(town){this.prop('gatehouse',0,gx,y,{hx:2.55,hy:.5,flames:[[-140,-137],[31,-51]]});for(const s of[-1,1]){this.blk(gx+s*1.85,y,.7);this.light(gx+s*1.3,y+1,4.4,'255,150,70',90);
    for(let i=0;i<12;i++){const x=gx+s*(2.9+i),t=i%4===2;if(x<1||x>W-1)break;this.prop('twall',t?2:0,x,y,{wall:1,flames:t?[[-27,-98]]:null});if(t)this.light(x,y+.7,4.8,'255,145,65',70);}
    const e=gx+s*14.6;if(e>1.4&&e<W-1.4)this.prop('ttower',0,e,y,{hx:.8,hy:.8,b:.85});if(s<0)l=e;else r=e;}
   // roofs behind the wall
   const home=this.z.act===1?'adobe':'cottage';for(const[n,v,x]of[[home,0,-6.4],[home,1,5.4],[home,0,10.6]])if(gx+x>2.4&&gx+x<W-3)this.prop(n,v,gx+x,y+out*2.6,{hx:1.9,hy:1.45});}
  else this.prop('gate',0,gx,y,{k:gx+y-.2,gate:1});
  for(const s of[-1,1]){let last=-1,n=0;for(let x=town?(s<0?l:r)+s*1.2:gx+s*1.8;x>.4&&x<W-.4;x+=s,n++){let v=n%5===4?4:wpick([[0,0,0,3],[1,0,0,3],[2,0,0,3],[3,0,0,2],[5,0,0,2]])[0];if(v===last||v===3&&(n<1||last===4))v=v===0?1:0;old(x,v);last=v;}}
  for(let Y=0;Y<this.GH;Y++){const q=Y/2+.25-y;if(q*out<-.45)continue;for(let X=0;X<this.GW;X++)if(q*out>1.1||Math.abs(X/2+.25-gx)>(town?1.1:.9))this.grid[Y*this.GW+X]=1;}
  for(const p of this.props)if(!p.hx&&!p.wall&&!p.gate&&Math.abs(p.x-gx)<18&&Math.abs(p.y-y)<6)p.k=this.depth(p);}
 // steps down to somewhere underground, facing east. at = where someone stands who comes back up them
 steps(x,y,to){this.prop('stairs',0,x-.4,y,{hx:.9,hy:.9,k:x+y-1});this.blk(x-.6,y-.85,.8,.2);this.blk(x-.6,y+.85,.8,.2);this.blk(x-1.1,y,.25,.9);this.exits.push({x,y,r:.7,to,label:ZONES[to].name,at:{x:x+2,y}});this.light(x+.6,y,4,'255,150,70',60);}
 // the same old wall along the west side, with the gate to a side zone in it
 flank(x,gy,to){const a=ATLAS.border.a['bwall'+(this.z.act+1)][0]+6,H=this.H,y0=4.6;this.props=this.props.filter(p=>p.wall||p.hx||p.gate||p.y<y0-.2||Math.abs(p.x-x)>.8&&(Math.abs(p.y-gy)>2.8||p.x>x+2.6));
  this.prop('gate',1,x,gy,{k:x+gy-.2,gate:1});for(const s of[-1,1]){let last=-1,n=0;for(let y=gy+s*1.8;y>y0&&y<H-.4;y+=s,n++){let v=n%5===4?4:wpick([[0,0,0,3],[1,0,0,3],[2,0,0,3],[3,0,0,2],[5,0,0,2]])[0];if(v===last||v===3&&(n<1||last===4))v=v===0?1:0;this.props.push({n:'bwall',sh:'border',i:a+v,x,y,k:x+y,wall:1});last=v;}}
  for(let X=0;X<this.GW;X++){const q=x-X/2-.25;if(q<-.45)continue;for(let Y=0;Y<this.GH;Y++)if(q>1.1||Math.abs(Y/2+.25-gy)>.9)this.grid[Y*this.GW+X]=1;}
  this.exits.push({x:x+.5,y:gy,r:.95,to,label:ZONES[to].name,at:{x:x+2.4,y:gy}});this.light(x+.6,gy,4.4,'255,160,80',70);}
 placeExits(S,E){const z=this.z;this.exits.push({x:S.x,y:S.y-1.4,r:.95,to:z.prev,label:ZONES[z.prev].name,back:1});this.border(S.x,S.y-1.9,-1,ZONES[z.prev].town);this.light(S.x,S.y-1.3,4.4,'255,160,80',70);this.blk(S.x,S.y-2.9,1.6,.4);this.bossAt={x:E.x,y:E.y-2.5};
  if(z.next){if(ZONES[z.next].kind==='dungeon'){this.steps(E.x,E.y,z.next);delete this.exits[this.exits.length-1].at;}
   else{this.border(E.x,E.y,1,ZONES[z.next].town);this.blk(E.x,E.y+1.9,1.7,.4);this.exits.push({x:E.x,y:E.y+.7,r:.95,to:z.next,label:ZONES[z.next].name});this.light(E.x,E.y+.6,4.4,'255,160,80',70);}}}
 carve(x0,y0,x1,y1){for(let y=Math.max(1,y0);y<=Math.min(this.H-2,y1);y++)for(let x=Math.max(1,x0);x<=Math.min(this.W-2,x1);x++)this.tile[y*this.W+x]=1;}
 walls(kind){const W=this.W,ice=this.z.act===2;for(let y=0;y<this.H;y++)for(let x=0;x<W;x++){if(this.tile[y*W+x])continue;let e=false;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(this.t(x+i,y+j))e=true;if(!e)continue;const se=this.t(x+1,y)||this.t(x,y+1);let v=0;if(se&&(x*7+y*3)%5===0)v=1;if(se&&(x*5+y*11)%13===0){v=2;const sx=this.t(x+1,y)?1.1:.5,sy=this.t(x+1,y)?.5:1.1;this.light(x+sx,y+sy,4.6,ice?'90,165,255':this.th.torch,60,ice?.25:1);}
   this.prop(kind,v,x+.5,y+.5,{wall:1,flames:v===2&&!ice?[this.t(x+1,y)?[43,-55]:null,this.t(x,y+1)?[-43,-55]:null].filter(Boolean):null});}}
 // ---- rooms & corridors
 genDungeon(){const act=this.z.act,boss=ENEMY[this.z.champ[0]].boss;this.ground=['flag','slab','ice'][act];this.pat=[{},{dirt:'sand'},{dirt:'snow'}][act];this.tile.fill(0);const R=[];
  if(boss){const w=17,h=15,x=this.W-w-3,y=this.H-h-3;R.push({x,y,w,h,cx:x+w/2,cy:y+h/2});}
  for(let i=0;i<500&&R.length<13;i++){const w=irnd(7,12),h=irnd(7,12),x=irnd(2,this.W-w-3),y=irnd(2,this.H-h-3);if(R.some(r=>x<r.x+r.w+2&&x+w+2>r.x&&y<r.y+r.h+2&&y+h+2>r.y))continue;R.push({x,y,w,h,cx:x+w/2,cy:y+h/2});}
  R.sort((a,b)=>(a.cx+a.cy)-(b.cx+b.cy));const conn=[R[0]],rest=R.slice(1);for(const r of R)this.carve(r.x,r.y,r.x+r.w-1,r.y+r.h-1);
  const link=(a,b)=>{const ax=Math.floor(a.cx),ay=Math.floor(a.cy),bx=Math.floor(b.cx),by=Math.floor(b.cy);if(Math.random()<.5){this.carve(Math.min(ax,bx)-1,ay-1,Math.max(ax,bx)+1,ay+1);this.carve(bx-1,Math.min(ay,by)-1,bx+1,Math.max(ay,by)+1);}else{this.carve(ax-1,Math.min(ay,by)-1,ax+1,Math.max(ay,by)+1);this.carve(Math.min(ax,bx)-1,by-1,Math.max(ax,bx)+1,by+1);}};
  while(rest.length){let best=null;for(const a of conn)for(const b of rest){const d=Math.hypot(a.cx-b.cx,a.cy-b.cy);if(!best||d<best.d)best={a,b,d};}link(best.a,best.b);conn.push(best.b);rest.splice(rest.indexOf(best.b),1);}for(let i=0;i<2;i++)link(pick(R),pick(R));
  this.walls(act?'wall':'wall_c');const S=R[0],E=R[R.length-1];this.rooms=R;this.spawn={x:S.cx,y:S.cy+.6};
  R.forEach((r,i)=>{if(i===0||r===E)return;const k=i%5,c=[[r.x+1.4,r.y+1.4],[r.x+r.w-1.4,r.y+1.4],[r.x+1.4,r.y+r.h-1.4],[r.x+r.w-1.4,r.y+r.h-1.4]];
   if(k===0){this.prop('sarc',irnd(0,1),r.cx-1.6,r.cy-1.5,{b:.5,by:.28});this.prop('sarc',irnd(0,1),r.cx+1.6,r.cy-1.5,{b:.5,by:.28});this.prop('sarc',irnd(0,1),r.cx-1.6,r.cy+1.6,{b:.5,by:.28});this.prop('candles',0,r.cx+1.7,r.cy+1.6);this.light(r.cx+1.7,r.cy+1.6,3.4,'255,170,80',5);}
   if(k===1){c.forEach(([x,y])=>this.prop('column',Math.random()<.5?1:0,x,y,{b:.28}));this.fire('brazier',r.cx,r.cy);}
   if(k===2){this.prop('altar',0,r.cx,r.y+1.8,{b:.5,by:.35});this.light(r.cx,r.y+2.2,4,'255,170,80',50);this.chests.push({x:r.cx+1.6,y:r.y+1.8,open:0});}
   if(k===3){this.patch('dirt',r.cx,r.cy,2.6);for(let a=0;a<4;a++)this.prop('bones',irnd(0,2),r.cx+rnd(-2.4,2.4),r.cy+rnd(-2.4,2.4));this.prop('barrel',1,c[0][0],c[0][1],{b:.35});this.prop('barrel',0,c[1][0],c[1][1],{b:.2});}
   if(k===4){this.prop('statue',0,r.cx,r.cy-.8,{b:.35});this.prop('candles',0,r.cx+.7,r.cy);this.light(r.cx,r.cy,4,'255,170,80',10);if(Math.random()<.6)this.chests.push({x:c[0][0],y:c[0][1],open:0});}
   for(let a=0;a<3;a++)this.spawns.push({x:r.cx+rnd(-r.w/3,r.w/3),y:r.cy+rnd(-r.h/3,r.h/3)});this.spawns.push({x:r.cx,y:r.cy,spot:1});});
  this.fire('brazier',S.x+1.3,S.y+1.3);this.fire('brazier',E.x+1.3,E.y+1.3);this.fire('brazier',E.x+E.w-1.3,E.y+1.3);
  this.portalExit(S.cx,S.y+1.2,this.z.prev,1);if(this.z.next)this.portalExit(E.cx,E.y+1.3,this.z.next,0);this.bossAt={x:E.cx,y:E.cy+.8};
  if(act)for(let i=0;i<16;i++){const r=pick(R);this.patch('dirt',r.x+rnd(r.w),r.y+rnd(r.h),rnd(1.1,2.1));}
  if(boss){this.prop('throne',0,E.x+1.9,E.cy,{b:.9});for(const q of[-1,1]){for(let k=0;k<4;k++)this.prop('column',0,E.x+3+k*3.6,E.cy+q*5.2,{b:.28});this.fire('brazier',E.x+4.2,E.cy+q*3);this.fire('brazier',E.x+E.w-2,E.cy+q*3);this.prop('statue',0,E.x+1.4,E.cy+q*3.4,{b:.4});this.prop('sarc',0,E.x+7,E.cy+q*6.2,{b:.5,by:.28});}this.bossAt={x:E.x+6.4,y:E.cy};}}
 // the portal the player opens. ret marks it and its light, so that both can be taken away again
 wayBack(x,y,to,label){this.exits.push({x,y,r:.8,to,label,back:1,ret:1,portal:1,c:'90,140,255'});this.light(x,y,4.4,'90,140,255',40,.4);this.lights[this.lights.length-1].ret=1;}
 portalExit(x,y,to,back){this.exits.push({x,y,r:.8,to,label:ZONES[to].name,back,portal:1});this.light(x,y,4.4,back?'255,170,90':'90,140,255',40,.4);}
 // ---- symmetrical nave with side chapels, ending in the throne hall
 genCathedral(){this.ground='marble';this.tile.fill(0);const m=30;this.carve(m-4,3,m+3,11);let y=12;const ch=[];
  for(let i=0;i<3;i++){this.carve(m-2,y-1,m+1,y+1);y+=1;this.carve(m-7,y,m+6,y+9);const l=[m-19,y+irnd(0,1),m-10,y+irnd(7,9)],r=[m+9,y+irnd(0,1),m+18,y+irnd(7,9)];this.carve(...l);this.carve(...r);this.carve(m-10,y+4,m+9,y+6);ch.push({x:(l[0]+l[2]+1)/2,y:(l[1]+l[3]+1)/2},{x:(r[0]+r[2]+1)/2,y:(r[1]+r[3]+1)/2});
   for(const cx of[m-5,m+5])for(const cy of[y+1.5,y+8.5])this.prop('column',Math.random()<.2?1:0,cx,cy,{b:.28});
   for(let k=0;k<4;k++){if(Math.random()<.8)this.prop('pew',0,m-3.2,y+2+k*1.7,{b:.6,by:.18});if(Math.random()<.8)this.prop('pew',0,m+3.2,y+2+k*1.7,{b:.6,by:.18});}
   for(let a=0;a<3;a++)this.spawns.push({x:m+rnd(-5,5),y:y+rnd(3,9)});this.spawns.push({x:m,y:y+5,spot:1});y+=11;}
  this.carve(m-2,y-1,m+1,y+1);const by=y+1;this.carve(m-10,by,m+9,by+12);
  ch.forEach((c,i)=>{const k=i%3;this.light(c.x,c.y,4,'255,160,80',30);if(k===0){this.prop('altar',0,c.x,c.y,{b:.5,by:.35});this.chests.push({x:c.x+1.8,y:c.y,open:0});}if(k===1){this.prop('sarc',0,c.x-1.4,c.y,{b:.5,by:.28});this.prop('sarc',1,c.x+1.4,c.y,{b:.5,by:.28});this.prop('candles',0,c.x,c.y+.8);}if(k===2){this.prop('statue',0,c.x,c.y,{b:.35});this.prop('candles',0,c.x+.8,c.y+.6);this.prop('banner',0,c.x-1.6,c.y,{b:.1});this.prop('bones',irnd(0,2),c.x+1,c.y+1.6);}
   this.spawns.push({x:c.x+rnd(-1,1),y:c.y+2,spot:1});this.spawns.push({x:c.x+2,y:c.y-1});});
  this.walls('wall_k');for(const s of[-1,1]){for(let k=0;k<3;k++)this.prop('column',0,m+s*7.5,by+2.5+k*3.6,{b:.28});this.fire('brazier',m+s*4.5,by+1.6);this.fire('brazier',m+s*4.5,by+9.4);this.fire('brazier',m+s*2.6,5);this.prop('banner',0,m+s*2.2,by+10.6,{b:.1});}
  this.prop('altar',0,m,by+10.4,{b:.5,by:.35});this.spawn={x:m,y:6.5};this.bossAt={x:m,y:by+7};this.bossRoom=by+1;this.portalExit(m,4.4,this.z.prev,1);}
 // nearest open ground to a point
 // a spot you can walk out of, not a pocket between rocks
 roomy(x,y){for(let a=0;a<16;a++){const c=Math.cos(a/16*TAU),s=Math.sin(a/16*TAU);let i=1;while(i<10&&this.free(x+c*i*.08,y+s*i*.08,.24))i++;if(i>=10)return true;}return false;}
 open(x,y){for(let r=0;r<6;r+=.25)for(let a=0;a<(r?16:1);a++){const X=x+Math.cos(a/16*TAU)*r,Y=y+Math.sin(a/16*TAU)*r;if(this.free(X,Y,.24)&&this.roomy(X,Y))return{x:X,y:Y};}return{x,y};}
 pruneSpawns(){ // keep only spawn points reachable from the entrance
  this.spawn=this.open(this.spawn.x,this.spawn.y);
  this.flowFrom(this.spawn.x,this.spawn.y,9999);this.reach=this.flow.slice();this.spawns=this.spawns.filter(s=>{for(let i=0;i<14;i++){const x=s.x+(i?rnd(-1.6,1.6):0),y=s.y+(i?rnd(-1.6,1.6):0);if(this.free(x,y,.35)&&this.reached(x,y)&&Math.hypot(x-this.spawn.x,y-this.spawn.y)>9){s.x=x;s.y=y;return true;}}return false;});this.chests=this.chests.filter(c=>{const ok=this.free(c.x,c.y,.2)&&this.reached(c.x,c.y);if(ok)this.blk(c.x,c.y,.24);return ok;});}
 // every way out, and the boss, can actually be walked to
 get sound(){const near=o=>{for(let a=0;a<16;a++)if(this.reached(o.x+Math.cos(a/16*TAU)*.6,o.y+Math.sin(a/16*TAU)*.6))return true;return false;};let room=0;for(let a=0;a<16;a++)if(this.free(this.spawn.x+Math.cos(a/16*TAU)*1.2,this.spawn.y+Math.sin(a/16*TAU)*1.2))room++;return room>3&&this.exits.every(near)&&(!this.bossAt||near(this.open(this.bossAt.x,this.bossAt.y)));}
 reached(x,y){const g=Math.floor(y*2)*this.GW+Math.floor(x*2);return this.reach[g]!==65535;}
 flowFrom(x,y,max=70){const GW=this.GW,GH=this.GH,F=this.flow,g=this.grid;F.fill(65535);const q=this.q||(this.q=new Int32Array(GW*GH));let a=0,b=0;const s=Math.floor(y*2)*GW+Math.floor(x*2);F[s]=0;q[b++]=s;while(a<b){const c=q[a++],d=F[c]+1;if(d>max)continue;const cx=c%GW;if(cx>0&&!g[c-1]&&F[c-1]===65535){F[c-1]=d;q[b++]=c-1;}if(cx<GW-1&&!g[c+1]&&F[c+1]===65535){F[c+1]=d;q[b++]=c+1;}if(c>=GW&&!g[c-GW]&&F[c-GW]===65535){F[c-GW]=d;q[b++]=c-GW;}if(c<GW*(GH-1)&&!g[c+GW]&&F[c+GW]===65535){F[c+GW]=d;q[b++]=c+GW;}}}
 flowDir(x,y){const GW=this.GW,gx=Math.floor(x*2),gy=Math.floor(y*2),F=this.flow,c=F[gy*GW+gx];let best=c,bx=0,by=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const X=gx+i,Y=gy+j;if(X<0||Y<0||X>=GW||Y>=this.GH)continue;if(i&&j&&(this.grid[gy*GW+X]||this.grid[Y*GW+gx]))continue;const f=F[Y*GW+X];if(f<best){best=f;bx=X;by=Y;}}if(best===c)return null;return Math.atan2(by/2+.25-y,bx/2+.25-x);}
 // A* on the half-tile grid, then string-pulled
 path(x0,y0,x1,y1){const GW=this.GW,GH=this.GH;if(!this.free(x1,y1,.21)){let b=null;for(let r=.3;r<4&&!b;r+=.3)for(let a=0;a<16;a++){const X=x1+Math.cos(a/16*TAU)*r,Y=y1+Math.sin(a/16*TAU)*r;if(this.free(X,Y,.21)){const d=Math.hypot(X-x0,Y-y0)*.3+Math.hypot(X-x1,Y-y1);if(!b||d<b.d)b={X,Y,d};}}if(!b)return null;x1=b.X;y1=b.Y;}
  if(this.walkLos(x0,y0,x1,y1))return[{x:x1,y:y1}];const s=Math.floor(y0*2)*GW+Math.floor(x0*2),e=Math.floor(y1*2)*GW+Math.floor(x1*2),ex=e%GW,ey=Math.floor(e/GW);const g=new Float64Array(GW*GH).fill(1e9),done=new Uint8Array(GW*GH),from=new Int32Array(GW*GH).fill(-1),heap=[];
  const push=(n,f)=>{let i=heap.length;heap.push([f,n]);while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c;}}return t[1];};
  g[s]=0;push(s,0);let it=0,best=s,bh=1e9;while(heap.length&&it++<40000){const c=pop();if(done[c])continue;done[c]=1;if(c===e){best=e;break;}const cx=c%GW,cy=Math.floor(c/GW),h=Math.hypot(cx-ex,cy-ey);if(h<bh){bh=h;best=c;}for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const X=cx+i,Y=cy+j;if(X<0||Y<0||X>=GW||Y>=GH)continue;const n=Y*GW+X;if(this.grid[n]&&n!==e)continue;if(i&&j&&(this.grid[cy*GW+X]||this.grid[Y*GW+cx]))continue;const k=g[c]+(i&&j?1.414:1);if(k<g[n]){g[n]=k;from[n]=c;push(n,k+Math.hypot(X-ex,Y-ey));}}}
  const pts=[];let c=best;while(c!==-1&&c!==s){pts.push({x:(c%GW)/2+.25,y:Math.floor(c/GW)/2+.25});c=from[c];}pts.reverse();if(best===e)pts.push({x:x1,y:y1});const out=[];let cx=x0,cy=y0,i=0;while(i<pts.length){let j=Math.min(pts.length-1,i+14);while(j>i&&!this.walkLos(cx,cy,pts[j].x,pts[j].y))j--;out.push(pts[j]);cx=pts[j].x;cy=pts[j].y;i=j+1;}return out.length?out:null;}
 // ---- ground is composed once per 1024x512 screen chunk
 chunk(cx,cy){const key=cx+','+cy;let c=this.chunks.get(key);if(c!==undefined){return c;}const X=cx*1024,Y=cy*512;const cor=[unIso(X,Y),unIso(X+1024,Y),unIso(X,Y+512),unIso(X+1024,Y+512)];const x0=Math.min(...cor.map(p=>p.x)),x1=Math.max(...cor.map(p=>p.x)),y0=Math.min(...cor.map(p=>p.y)),y1=Math.max(...cor.map(p=>p.y));if(x1<-3||y1<-3||x0>this.W+3||y0>this.H+3){this.chunks.set(key,null);return null;}
  c=mkCanvas(1024*ART,512*ART);const g=c.getContext('2d');g.scale(ART,ART);const dun=this.z.kind==='dungeon'||['cathedral','summit','shack','pit','hall'].includes(this.z.kind);g.save();
  if(dun){g.beginPath();let any=false;for(let y=Math.max(0,Math.floor(y0)-1);y<Math.min(this.H,y1+1);y++)for(let x=Math.max(0,Math.floor(x0)-1);x<Math.min(this.W,x1+1);x++)if(this.tile[y*this.W+x]){const sx=isoX(x,y)-X,sy=isoY(x,y)-Y;if(sx<-70||sx>1094||sy<-70||sy>520)continue;any=true;g.moveTo(sx,sy-1);g.lineTo(sx+TW+2,sy+TH);g.lineTo(sx,sy+TH*2+1);g.lineTo(sx-TW-2,sy+TH);g.closePath();}g.clip();}
  g.imageSmoothingEnabled=false;g.drawImage(IMG['g_'+this.ground],0,0,1024,512);const types=[...new Set(this.patches.map(p=>p.t))];
  for(const t of types){const l=this.patches.filter(p=>p.t===t).map(p=>({sx:isoX(p.x,p.y)-X,sy:isoY(p.x,p.y)-Y,r:p.r,m:p.m})).filter(p=>p.sx>-p.r*110&&p.sx<1024+p.r*110&&p.sy>-p.r*60&&p.sy<512+p.r*60);if(!l.length)continue;const c2=World.tmp||(World.tmp=mkCanvas(1024*ART,512*ART)),h=c2.getContext('2d');h.setTransform(ART,0,0,ART,0,0);h.globalCompositeOperation='source-over';h.clearRect(0,0,1024,512);for(const p of l)spr(h,'fx',ATLAS.fx.a.mask[0]+p.m,p.sx,p.sy,p.r*90.5/128);h.globalCompositeOperation='source-in';h.drawImage(IMG['g_'+t],0,0,1024,512);g.drawImage(c2,0,0,1024,512);}
  {for(const p of this.props)if(p.wall){const sx=isoX(p.x,p.y)-X,sy=isoY(p.x,p.y)-Y;if(sx>-150&&sx<1174&&sy>-90&&sy<602)drawGlow(g,'0,0,0',sx,sy,128,66,.75);}}
  g.restore();if(!dun){const e=g;for(let k=0;k<2;k++);}
  this.chunks.set(key,c);return c;}
}
