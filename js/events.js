'use strict';
// Things that may be waiting when you walk into a zone. Each is rolled on its own, so several can turn up at once.
// diff: the first difficulty it can happen on (1 = Hard); p: how often; cmd: its name in the developer console; is: what the Waystone calls it.
const EVENTS={
 stone:{diff:1,p:.32,cmd:'stone',is:'calling stones',t:'A calling stone is awake here',d:'Touch it, and something will answer.'},
 blades:{diff:2,p:.28,cmd:'blades',is:'hired blades',t:'Hired blades are on the road',d:'Someone has put a price on you.'},
 taint:{diff:3,p:.32,cmd:'corrupted',is:'corrupted enemies',t:'Something here has been corrupted',d:'It has grown. So has what it carries.'},
 breach:{diff:4,p:.18,cmd:'perdition',is:'portals from Perdition',t:'Perdition has leaked through',d:'What climbed out left the way open behind it.'}};
const HIRED=['Captain Maren Vex','Corso the Quiet','Ilse Two-Coins','The Magpie','Dorn Blackpurse','Sabine of the Long Knife'];
Object.assign(ENEMY,{
 assassin:{name:'Hired Knife',hp:3.4,dmg:3.2,sp:3.9,r:.34,range:1.3,atk:.62,cd:.6,xp:1.8,snd:'hit',h:112,bl:1},
 merc:{name:'Mercenary Crossbowman',hp:4,dmg:2.9,sp:2.5,r:.38,range:8.2,atk:1.15,cd:1.2,xp:1.8,snd:'hit',ranged:'arrow',keep:3.6,h:118,bl:1}});
const TAINT='196,96,255',RIFT={t:10,every:1.2,hp:1.5,dmg:1.7};
Object.assign(Game,{
 // each ev_ function sets its event up and returns a line for the developer console, or 0 if there was no room for it.
 // near: set by the console, to put it close to the player instead of well away
 rollEvents(s0){const z=this.w.z;if(z.town||z.pit)return;const L=Object.keys(EVENTS).filter(k=>{const w=this.p.diff>=EVENTS[k].diff&&Math.random()<EVENTS[k].p&&this['ev_'+k](s0);if(w)Dev.log(w);return w;}).map(k=>EVENTS[k]);
  if(L.length)this.later(3.3,()=>{if(!this.p.dead)L.length>1?UI.toast('This place is not as you left it',L.map(e=>e.t).join('. ')+'.'):UI.toast(L[0].t,L[0].d);});},
 // an open spot nobody walked in on, away from the entrance, the boss and anything else an event has put down
 evSpot(s0,min,near){const w=this.w,took=w.evAt||(w.evAt=[]),clear=(x,y)=>{for(let a=0;a<12;a++)for(const r of[.7,1.35])if(!w.free(x+Math.cos(a/12*TAU)*r,y+Math.sin(a/12*TAU)*r,.2))return false;return true;};
  const L=w.spawns.filter(s=>Math.hypot(s.x-s0.x,s.y-s0.y)>min&&(!w.bossAt||Math.hypot(s.x-w.bossAt.x,s.y-w.bossAt.y)>9)&&took.every(o=>Math.hypot(s.x-o.x,s.y-o.y)>7));if(near)L.sort((a,b)=>dist(a,s0)-dist(b,s0));else L.sort(()=>Math.random()-.5);
  for(const s of L)for(let i=0;i<14;i++){const x=s.x+(i?rnd(-2.4,2.4):0),y=s.y+(i?rnd(-2.4,2.4):0);if(clear(x,y)&&w.reached(x,y)&&w.exits.every(e=>Math.hypot(e.x-x,e.y-y)>4)){took.push({x,y});return{x,y};}}return null;},
 // ------------------------------------------------------------ Hard: a stone that calls a fight, and pays for it
 ev_stone(s0,near){const w=this.w,q=this.evSpot(s0,near?3.5:11,near);if(!q)return 0;const o=w.caller={...q,s:0,L:[]};o.p=w.prop('callstone',0,q.x,q.y,{b:.4});w.light(q.x+.4,q.y+.4,4.6,'255,56,40',40,.6);
  for(const e of this.ents)if(Math.hypot(e.x-q.x,e.y-q.y)<1.25){const a=Math.atan2(e.y-q.y,e.x-q.x),n=w.open(q.x+Math.cos(a)*1.5,q.y+Math.sin(a)*1.5);e.x=n.x;e.y=n.y;}return'Calling stone placed';},
 callStone(){const w=this.w,o=w.caller;if(!o||o.s)return;o.s=1;const D=this.p.diff,z=w.z;Dev.log('Calling stone touched, enemies summoned');Snd.play('bell');Snd.play('dark');this.shake=9;this.fx.push({t:'ring',x:o.x,y:o.y,l:.9,R:4.5,c:'255,60,40'});UI.toast('Something answers','Kill all of it, and the stone will pay.');
  const n=Math.min(8,4+D),el=D>2?3:2,a0=rnd(TAU);for(let i=0;i<n;i++)this.later(.7+i*.13,()=>{const a=a0+i/n*TAU,s=w.open(o.x+Math.cos(a)*3,o.y+Math.sin(a)*3),elite=i<el,k=pick(z.mobs);
    const e=this.spawn(k,s.x,s.y,w.lvl+(elite?2:1),elite?{elite:pick(Object.keys(ELITE)),name:pick(ELITE_NAMES)}:{});if(e){e.max=e.hp*=elite?2.2:3.2;e.dmg*=2.7;e.state='chase';e.cd=.6;e.stun=.35;e.called=1;o.L.push(e);this.fx.push({t:'dust',x:e.x,y:e.y,l:.8});this.fx.push({t:'pillar',x:e.x,y:e.y,l:.6});Snd.play('dark');}if(i===n-1)o.s=2;});},
 payStone(){const w=this.w,o=w.caller,p=this.p,lv=w.lvl+2+(this.diff.loot||0),mf=this.st.mf+this.diff.mf;o.s=3;Dev.log('Calling stone cleared, loot paid out');o.p.i=propIdx('callstone',1,o.p.sh);o.p.bb=null;this.shake=10;this.boom(o.x+.5,o.y+.5,1.1);this.fx.push({t:'ring',x:o.x,y:o.y,l:.8,R:3.5,c:'255,190,90'});Snd.play('bell');
  const x=o.x+1.1,y=o.y+1.1;for(let i=0;i<4+(p.diff>2?1:0);i++)this.drop({item:makeItem(lv,Math.max(i<1?2:i<3?1:0,i===0&&Math.random()<.12+.03*p.diff?3:rollRarity(mf,3)))},x,y);for(let i=0;i<7;i++)this.drop({gold:Math.round(G.gold(lv)*rnd(1.4,3)*(1+this.st.gf/100))},x,y);this.drop({pot:'hp'},x,y);this.drop({pot:'mp'},x,y);UI.toast('The stone pays its debt','And goes quiet.');},
 // ------------------------------------------------------------ Merciless: a band of killers that walks the zone
 ev_blades(s0,near){const q=this.evSpot(s0,near?8:14,near);if(!q)return 0;const D=this.p.diff,g={m:[],crumbs:[],wait:1.5},lv=this.w.lvl+1,add=(k,o={})=>{const e=this.spawn(k,q.x+rnd(-.9,.9),q.y+rnd(-.9,.9),lv,o);if(e){e.rove=g;g.m.push(e);}};
  add('assassin',{elite:pick(['swift','vampiric','stone']),name:pick(HIRED)});for(const k of['assassin','merc','assassin','merc','assassin'].slice(0,D>2?5:4))add(k);if(!g.m.length)return 0;(this.w.bands=this.w.bands||[]).push(g);return`Hired blades spawned: ${g.m.length}, led by ${g.m.find(e=>e.elite)?.name||'nobody'}`;},
 // walk towards a point: straight if nothing is in the way, else along a path worked out now and then
 roam(e,x,y,sp,dt){const w=this.w;let q={x,y};if(!w.walkLos(e.x,e.y,x,y)){if(!e.rp||!e.rp.length||(e.rpt-=dt)<=0){e.rpt=1.5;e.rp=w.path(e.x,e.y,x,y)||[];}while(e.rp.length&&dist(e.rp[0],e)<.25)e.rp.shift();q=e.rp[0]||e;}else e.rp=null;
  const d=Math.hypot(q.x-e.x,q.y-e.y);if(d<.12)return false;const a=Math.atan2(q.y-e.y,q.x-e.x),v=Math.min(d,sp*dt),ox=e.x,oy=e.y;this.shift(e,Math.cos(a)*v,Math.sin(a)*v);e.dir=dirOf(a);e.an='walk';e.wk=((e.wk||0)+dt*sp/2.6*1.3)%1;e.at=e.wk;return Math.hypot(e.x-ox,e.y-oy)>v*.2;},
 roveBand(g,dt){const w=this.w,p=this.p,L=g.m=g.m.filter(e=>!e.dead);if(!L.length)return;
  if(L.some(e=>e.state!=='idle')){for(const e of L)if(e.state==='idle'&&dist(e,p)<16&&!p.dead)e.state='chase';g.go=null;g.crumbs=[];return;}
  const l=L[0];if(!g.go){if((g.wait-=dt)>0)return;const S=w.spawns.filter(s=>dist(s,l)>6);if(!S.length)return;// about half the time they head for where the player is
   const s=Math.random()<.5?S.sort((a,b)=>dist(a,p)-dist(b,p))[irnd(0,Math.min(3,S.length-1))]:pick(S);g.go={x:s.x,y:s.y};g.stuck=0;}
  if(dist(l,g.go)<.8){g.go=null;g.wait=rnd(1,3.5);return;}
  if(!this.roam(l,g.go.x,g.go.y,2.5,dt)&&(g.stuck+=dt)>1){g.go=null;g.wait=.3;l.rp=null;return;}
  const c=g.crumbs;if(!c.length||dist(c[c.length-1],l)>.35)c.push({x:l.x,y:l.y});if(c.length>40)c.shift();
  L.forEach((e,i)=>{if(!i)return;const q=c[Math.max(0,c.length-1-i*3)];if(q&&dist(e,q)>.3)this.roam(e,q.x,q.y,dist(e,q)>3?3.6:2.6,dt);});},
 // a knife steps through the smoke to the far side of whoever it is after
 shadowStep(e,dt,D,q){e.ss=(e.ss??rnd(1,3))-dt;if(e.ss>0||D<2.6||D>8.5||e.slow>0)return false;const w=this.w,a=Math.atan2(q.y-e.y,q.x-e.x);for(const b of[0,.6,-.6,1.2,-1.2]){const x=q.x+Math.cos(a+b)*1.15,y=q.y+Math.sin(a+b)*1.15;if(!w.free(x,y,.3)||!w.walkLos(q.x,q.y,x,y))continue;
    this.fx.push({t:'dust',x:e.x,y:e.y,l:.7});e.x=x;e.y=y;this.fx.push({t:'dust',x,y,l:.7});e.ss=rnd(5,8);e.cd=.45;e.kx=e.ky=0;e.dir=dirOf(a+b+Math.PI);e.an='idle';Snd.play('dark');return true;}e.ss=1;return false;},
 // ------------------------------------------------------------ Nightmare: one of the enemies already here has gone bad. Never an act boss
 ev_taint(s0,near){const L=this.ents.filter(e=>!e.dead&&!e.d.boss&&!e.d.still&&!e.rove&&!e.out&&!e.called&&!e.taint&&(near||Math.hypot(e.x-s0.x,e.y-s0.y)>9));if(!L.length)return 0;const C=L.find(e=>e.champ),e=near?L.sort((a,b)=>dist(a,s0)-dist(b,s0))[0]:C&&Math.random()<.25?C:pick(L);
  const o=e.name||e.d.name;e.taint=1;e.max=e.hp*=e.champ?2.8:e.elite?6:18;e.dmg*=e.champ?2.6:3.6;e.sc*=e.champ?1.22:1.5;e.r*=1.25;if(!e.elite)e.elite=pick(Object.keys(ELITE));e.fullname='Corrupted '+o;e.name=e.fullname;e.sub=`${ELITE[e.elite].n} ${e.d.name}`;return`Enemy corrupted: ${o}`;},
 // ------------------------------------------------------------ Hell: a pack from Perdition, and the portal it came through. RIFT.t = how many
 // seconds more keeps coming once the fight starts, RIFT.every = seconds between one arrival and the next
 ev_breach(s0,near){const w=this.w,q=this.evSpot(s0,near?7:12,near);if(!q)return 0;const N=this.p.damn>4?3:2,lv=Math.max(w.lvl,PITLV[0]);
  for(let i=0;i<6;i++)w.patches.push({t:'basalt',x:q.x+(i?rnd(-1.8,1.8):0),y:q.y+(i?rnd(-1.8,1.8):0),r:rnd(1.3,2),m:irnd(0,3)});for(let i=0;i<3;i++)w.patches.push({t:'lava',x:q.x+rnd(-1.2,1.2),y:q.y+rnd(-1.2,1.2),r:rnd(.45,.7),m:irnd(0,3)});w.chunks.clear();w.prop('skulls',0,q.x-1.1,q.y-1.1);w.light(q.x+.3,q.y+.3,6.4,'255,95,30',60,.7);
  const rf={x:q.x,y:q.y,s:0,T:0,next:.5,n:0,lv,L:[],o:rnd(9),light:w.lights[w.lights.length-1]};(w.rifts=w.rifts||[]).push(rf);let i=0;
  const add=(k,o={})=>{const a=.785+(i%2?-1:1)*(.35+.42*i++),e=this.spawn(k,q.x+Math.cos(a)*rnd(1.3,2.1),q.y+Math.sin(a)*rnd(1.3,2.1),lv,o);if(e){e.out=1;rf.L.push(e);e.max=e.hp*=2.4;e.dmg*=2.3;}};add('fiend',{elite:pick(['molten','molten','vampiric','swift']),name:pick(ELITE_NAMES)});for(let i=0;i<N;i++){add('hellhound');add('imp');}if(N>2)add('fiend');return`Portal from Perdition opened, with ${rf.L.length} enemies around it`;},
 riftStep(q,dt){const w=this.w,p=this.p;q.T+=dt;
  if(q.s===0){if(!p.dead&&(q.L.some(e=>e.dead||e.state!=='idle')||dist(p,q)<7&&w.los(p.x,p.y,q.x,q.y))){q.s=1;q.T=0;for(const e of q.L)if(e.state==='idle')e.state='chase';Dev.log('Portal from Perdition: more are coming through');this.shake=Math.max(this.shake,8);this.fx.push({t:'ring',x:q.x,y:q.y,l:.8,R:4.2,c:'255,80,30'});Snd.play('portal');Snd.play('dark');UI.toast('The way is still open',`More are coming through. It will hold for ${RIFT.t} seconds.`);}return;}
  if(q.s===1){if(q.T>=RIFT.t){q.s=2;q.T=0;Snd.play('portal');Dev.log(`Portal from Perdition closed after ${q.n} more came through`);return;}
   if((q.next-=dt)<=0){q.next=RIFT.every/(p.damn>4?1.25:1);const k=q.n%5===3?'fiend':pick(['hellhound','hellhound','imp']),a=.785+rnd(-1,1),e=this.spawn(k,q.x+.35,q.y+.35,q.lv);q.n++;if(e){e.out=e.pour=1;e.max=e.hp*=RIFT.hp;e.dmg*=RIFT.dmg;e.state='chase';e.born=.45;e.stun=.35;e.cd=.5;e.dir=dirOf(a);e.kx=Math.cos(a)*11;e.ky=Math.sin(a)*11;this.sparks(q.x+.3,q.y+.3,1,'255,130,40',14,4);this.fx.push({t:'ring',x:q.x+.4,y:q.y+.4,l:.45,R:1.7,c:'255,110,40'});Snd.play('growl');Snd.play('fire');}}return;}
  if(q.T>=.7){q.s=3;this.boom(q.x,q.y,1.5);this.shake=Math.max(this.shake,9);this.fx.push({t:'dust',x:q.x,y:q.y,l:1});this.sparks(q.x,q.y,1.2,'255,120,40',26,5);Snd.play('boom');if(q.light){q.light.r=3.4;q.light.z=8;}}},
 // ------------------------------------------------------------ each frame, and what all of them leave behind
 updateEvents(dt){const w=this.w,o=w.caller;if(w.z.town)return;if(w.bands)for(const g of w.bands)this.roveBand(g,dt);if(w.rifts){for(const q of w.rifts)this.riftStep(q,dt);w.rifts=w.rifts.filter(q=>q.s<3);}if(o&&o.s===2&&o.L.every(e=>e.dead)&&!this.p.dead)this.payStone();
  for(const e of this.ents)if(e.born>0)e.born-=dt;
  for(const e of this.ents)if(e.taint&&!e.dead&&dist(e,this.p)<16&&Math.random()<dt*22)this.parts.push({x:e.x+rnd(-.5,.5),y:e.y+rnd(-.5,.5),z:rnd(5,e.d.h*e.sc*.7),vx:rnd(-.2,.2),vy:rnd(-.2,.2),vz:rnd(25,70),g:0,l:rnd(.5,1),c:TAINT,r:rnd(2,6),add:1});},
 // the chance that something from Perdition is carrying an Infernal item: higher for the few that climb out than for the many below
 infernalOdds(e){return e.out?(e.elite?.09:e.pour?.004:.012):this.w.z.pit?(e.champ?.04:e.elite?.012:.0006):0;},
 eventLoot(e){const s=this.st,mf=s.mf+this.diff.mf,lv=e.lvl+1+(this.diff.loot||0),give=(r,act,q)=>this.drop({item:makeItem(lv,r,null,null,act,q||null)},e.x,e.y),gold=n=>{for(let i=0;i<n;i++)this.drop({gold:Math.round(G.gold(e.lvl)*rnd(1.2,2.4)*(1+s.gf/100))},e.x,e.y);};
  if(e.rove){gold(e.elite?4:1);if(e.elite){give(Math.max(2,rollRarity(mf,3)));give(Math.max(1,rollRarity(mf,2)));}else if(Math.random()<.3)give(Math.max(1,rollRarity(mf,1)));}
  if(e.taint){const a=this.w.z.act;gold(3);if(Math.random()<(e.champ?.08:.03))give(4,a,pick(SOVEREIGN[ACTS[a].boss]));give(e.champ||Math.random()<.25?3:2);give(Math.max(2,rollRarity(mf,3)));give(Math.max(1,rollRarity(mf,3)));}},
 eventLine(){const L=Object.values(EVENTS).filter(e=>this.p.diff>=e.diff).map(e=>e.is);return L.length?` You may run into ${L.length>1?L.slice(0,-1).join(', ')+' and '+L[L.length-1]:L[0]}.`:'';}
});
Object.assign(R,{
 // one frame of a sprite with a colour laid over it
 tinted(g,sh,i,x,y,s,c){const f=ATLAS[sh].f,k=i*6,w=f[k+2],h=f[k+3],m=this.tc||(this.tc=mkCanvas(640,640)),q=m.getContext('2d');if(!w||w>640||h>640)return spr(g,sh,i,x,y,s);q.globalCompositeOperation='source-over';q.clearRect(0,0,w,h);q.drawImage(IMG[sh],f[k],f[k+1],w,h,0,0,w,h);q.globalCompositeOperation='source-atop';q.fillStyle=c;q.fillRect(0,0,w,h);
  g.imageSmoothingEnabled=false;g.drawImage(m,0,0,w,h,(Math.round(x*ART)+Math.round(f[k+4]*s))/ART,(Math.round(y*ART)+Math.round(f[k+5]*s))/ART,Math.max(1,Math.round(w*s))/ART,Math.max(1,Math.round(h*s))/ART);g.imageSmoothingEnabled=true;},
 // the portal from Perdition. It swells a little while things come through, and folds up when it closes
 rift(g,q,X,Y,t){const c=q.s===2?clamp(1-q.T/.7,0,1):1,s=.86*c*(q.s===1?1+.025*Math.sin(t*9):1);if(s<.03)return;const p=Game.p,dx=isoX(p.x,p.y)-X,dy=isoY(p.x,p.y)-Y;g.globalAlpha=dy<0&&dy>-190&&Math.abs(dx)<70?.55:1;spr(g,'rift',Math.floor(t*(q.s?17:10)+q.o)%ATLAS.rift.a.open[1],X,Y,s);g.globalAlpha=1;},
 eventGlow(g,L,t){for(const q of Game.w.rifts||[]){const X=isoX(q.x,q.y),Y=isoY(q.x,q.y),k=q.s===2?clamp(1-q.T/.7,0,1):1,v=(q.s?.62:.44)+.08*Math.sin(t*4+q.o);drawGlow(g,'255,96,30',X,Y-92*k,62*k,88*k,v);drawGlow(g,'255,70,24',X,Y+14,150*k,68*k,v*.7);}const o=Game.w.caller;if(o&&o.s<3){const X=isoX(o.x,o.y),Y=isoY(o.x,o.y),v=o.s?.9:.42+.14*Math.sin(t*2.4);drawGlow(g,'255,50,36',X,Y-85,42,92,v);drawGlow(g,'255,50,36',X,Y+2,86,42,v*.8);}
  for(const q of L)if(q.f===1&&!q.o.dead){const e=q.o;if(e.taint){drawGlow(g,TAINT,q.X,q.Y-2,70*e.sc,34*e.sc,.5+.12*Math.sin(t*3));drawGlow(g,TAINT,q.X,q.Y-e.d.h*e.sc*.55,44*e.sc,60*e.sc,.26);}}},
 eventLabels(g,t){const o=Game.w.caller,T=Game.mouse.tgt;if(!o||o.s>2||!(dist(o,Game.p)<7||T&&T.o===o))return;const n=o.L.filter(e=>!e.dead).length,s=o.s===2?`${n} left`:o.s?'':'Calling stone';if(!s)return;g.font='600 16px Crimson,serif';this.str(g,s,isoX(o.x,o.y),isoY(o.x,o.y)-190,T&&T.o===o?'#ffc9a8':'#e8806a');}
});
