'use strict';
// The act bosses. Malachar calls down fire and rings of hexes; Khet-Amun swims through sand, sweeps the room
// with a ray and puts out the sun; Ymrath breathes winter, leaps, buries the summit and closes it in.
// c = colour, shot and fan = what a slam throws, say = what they say as they weaken
const BOSS={
 boss:{c:'255,100,50',shot:'spear',ring:'hex',fan:2,rain:2,adds:['skeleton','skeleton','archer'],say:['\u201cRise. Kneel again.\u201d','\u201cThen burn with my house!\u201d']},
 pharaoh:{c:'255,175,60',shot:'sun',fan:2,adds:['mummy'],say:['\u201cBreak them, then. They only hold what he took out of me.\u201d','\u201cI put out the sun once. Watch.\u201d']},
 titan:{c:'120,200,255',shot:'shard',fan:3,ice:1,adds:['yeti','frostwolf','frostwolf','frostwolf'],say:['The mountain exhales.','\u201cI was here before warmth.\u201d']}};
const POOL=1.8,BREATH={half:.37,len:8.5};
Object.assign(Game,{
 // what is loose in the arena besides the boss himself: eclipse, avalanches, ice rings, the whiteout
 arenaOf(e){return this.arena||(this.arena={boss:e,x:this.w.bossAt.x,y:this.w.bossAt.y,waves:[],rings:[],ecl:null,white:null,flash:0});},
 bossBrain(e,dt,D){e.ph=e.ph||0;return this['brain_'+e.k](e,dt,D);},
 cast(e,k,o={}){e.cast={k,t:0,s:0,...o};e.path=null;e.kx=e.ky=0;return true;},
 bossRage(e){const F=BOSS[e.k];e.ph++;Snd.play('roar');this.shake=14;this.fx.push({t:'ring',x:e.x,y:e.y,l:.8,R:6,c:F.c});UI.toast(F.say[e.ph-1],BOSS_HINT[e.k]?.[e.ph-1]||'');e.cd=.6;},
 callAdds(e,L){L.forEach((k,i)=>{const a=i/L.length*TAU,q=this.spawn(k,e.x+Math.cos(a)*3,e.y+Math.sin(a)*3,e.lvl-1);if(q){q.state='chase';q.add=1;this.fx.push(BOSS[e.k].ice?{t:'nova',x:q.x,y:q.y,l:.6,R:.9}:{t:'curse',x:q.x,y:q.y,l:.8,R:.9});}});},
 slamMaybe(e,D){if(D<3.6&&e.cd<=0&&Math.random()<.45){const p=this.p;e.state='attack';e.sp='slam';e.an='attack';e.at=0;e.did=0;e.aa=Math.atan2(p.y-e.y,p.x-e.x);e.dir=dirOf(e.aa);return true;}return false;},
 face(e,a){e.aa=a;e.dir=dirOf(a);},
 // ------------------------------------------------------------ Act I: Malachar
 brain_boss(e,dt,D){const p=this.p,F=BOSS.boss,f=e.hp/e.max;
  if((e.ph===0&&f<.68)||(e.ph===1&&f<.34)){this.bossRage(e);const L=[];for(let i=0;i<4+e.ph*2;i++)L.push(F.adds[i%3]);this.callAdds(e,L);}
  e.c1=(e.c1??3)-dt;e.c2=(e.c2??6)-dt;
  if(e.c1<=0){e.c1=e.ph===2?3.4:5.5;const n=F.rain+e.ph*2;for(let i=0;i<n;i++)this.hazard({x:p.x+(i?rnd(-3.4,3.4):0),y:p.y+(i?rnd(-3.4,3.4):0),r:1.6,delay:1.05+i*.13,dmg:e.dmg*1.05,col:F.c,meteor:1});Snd.play('fire');}
  if(e.c2<=0&&D<9){e.c2=e.ph===2?4.5:7;const n=12+e.ph*4;for(let i=0;i<n;i++)this.eshot(e,i/n*TAU+rnd(.1),F.ring,4.6,.7);Snd.play('dark');}
  return this.slamMaybe(e,D);},
 // ------------------------------------------------------------ Act II: Khet-Amun
 brain_pharaoh(e,dt,D){const p=this.p,f=e.hp/e.max;this.arenaOf(e);
  if(e.ph===0&&f<.68){this.bossRage(e);this.jars(e);}
  if(e.ph===1&&f<.34&&!e.ward){this.bossRage(e);this.callAdds(e,['mummy','mummy','mummy','mummy']);e.cE=2;}
  if(e.ward&&!this.ents.some(q=>q.k==='jar'&&!q.dead)){e.ward=0;e.stun=2.6;e.cE=5;this.fx.push({t:'ring',x:e.x,y:e.y,l:.9,R:4,c:'255,215,120'});UI.toast('The jars are broken','He can be hurt again.');Snd.play('roar');this.shake=10;return true;}
  e.cB=(e.cB??5)-dt;e.cR=(e.cR??9)-dt;e.cE=(e.cE??6)-dt;if(e.cd>0)return false;
  if(e.ph>0&&!e.ward&&e.cE<=0&&D<13){e.cE=e.ph===2?17:22;return this.eclipse(e);}
  if(e.cR<=0&&D<9&&this.w.los(e.x,e.y,p.x,p.y)){e.cR=e.ph===2?12:15;const d=pick([-1,1]);Snd.play('fire');return this.cast(e,'ray',{a:Math.atan2(p.y-e.y,p.x-e.x)-d*1.05,d,n:e.ph===2?2:1,ends:[]});}
  if(e.cB<=0&&(D>3||Math.random()<.02)){e.cB=e.ph===2?7:9.5;Snd.play('dark');return this.cast(e,'burrow');}
  return this.slamMaybe(e,D);},
 // four jars keep him from harm and spit fire until they are broken
 jars(e){const A=this.arena;let n=0;for(const[x,y]of[[-4.4,-3.6],[4.4,-3.6],[-4.4,3.6],[4.4,3.6]]){const s=this.w.open(A.x+x,A.y+y);if(!this.w.reached(s.x,s.y))continue;const q=this.spawn('jar',s.x,s.y,e.lvl);if(q){q.state='chase';q.sh=1.5+n*.7;q.lord=e;n++;this.fx.push({t:'dust',x:s.x,y:s.y,l:.8});}}if(n)e.ward=1;},
 // darkness, then fire everywhere except in the pools of light
 eclipse(e){const p=this.p,w=this.w,A=this.arena,L=[];for(let i=0;i<220&&L.length<3;i++){const a=rnd(TAU),r=rnd(2.4,L.length?6.5:4.2),x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(!w.free(x,y,.3)||!w.reached(x,y)||!L.length&&!w.walkLos(p.x,p.y,x,y)||L.some(q=>Math.hypot(q.x-x,q.y-y)<4.2))continue;L.push({x,y});}
  if(!L.length)L.push({x:p.x,y:p.y});A.ecl={t:0,delay:e.ph===2?3:3.5,pools:L};A.seen=(A.seen||0)+1;if(A.seen<3)UI.toast('The sun goes out','Stand in the light.');Snd.play('bell');return this.cast(e,'ecl');},
 // ------------------------------------------------------------ Act III: Ymrath
 brain_titan(e,dt,D){const p=this.p,f=e.hp/e.max,A=this.arenaOf(e),on=Math.hypot(p.x-A.x,p.y-A.y)<11;
  if(e.ph===0&&f<.68){this.bossRage(e);this.callAdds(e,BOSS.titan.adds);e.cP=2.5;}
  if(e.ph===1&&f<.34){this.bossRage(e);this.callAdds(e,['frostwolf','frostwolf','frostwolf']);A.white={R:12.5,to:6.4,t:0,k:0};}
  e.cL=(e.cL??7)-dt;e.cV=(e.cV??11)-dt;e.cB=(e.cB??4)-dt;e.cP=(e.cP??9)-dt;if(e.cd>0)return false;
  if(e.cV<=0&&on){e.cV=e.ph===2?13:16;Snd.play('growl');return this.cast(e,'avalanche');}
  if(e.cL<=0&&(D>2.5||e.cL<-3)){e.cL=e.ph===2?8:11;Snd.play('growl');return this.cast(e,'leap',{x:e.x,y:e.y});}
  if(e.ph>0&&e.cP<=0&&on){e.cP=e.ph===2?15:18;this.pillars(e);}
  if(e.cB<=0&&D<6.5&&this.w.los(e.x,e.y,p.x,p.y)){e.cB=e.ph===2?6.5:9;return this.cast(e,'breath',{a:Math.atan2(p.y-e.y,p.x-e.x)});}
  return this.slamMaybe(e,D);},
 // spires that burst into shards unless they are broken first
 pillars(e){const p=this.p,o=rnd(TAU);for(let i=0;i<4;i++){const a=o+i/4*TAU,s=this.w.open(p.x+Math.cos(a)*3.6,p.y+Math.sin(a)*3.6);if(!this.w.reached(s.x,s.y))continue;const q=this.spawn('pillar',s.x,s.y,e.lvl);if(q){q.state='chase';q.fuse=6;q.lord=e;this.fx.push({t:'nova',x:s.x,y:s.y,l:.5,R:.7});}}Snd.play('ice');},
 avalanche(e,gapNear){const p=this.p,A=this.arena,a=irnd(0,3)*Math.PI/2,c=Math.cos(a),s=Math.sin(a),v=-(p.x-A.x)*s+(p.y-A.y)*c,L=(A.white?A.white.R:10)-2.8;let g=clamp(gapNear??v+pick([-1,1])*rnd(1.8,3.6),-L,L);A.waves.push({t:0,tele:1.5,pos:-12,c,s,gap:g,hw:1.75,dmg:e.dmg*1.15,en:e});},
 // ------------------------------------------------------------ long actions, one step at a time
 bossCast(e,dt,D){const p=this.p,w=this.w,c=e.cast,A=this.arenaOf(e);c.t+=dt;const end=(cd=.8)=>{e.cast=null;e.under=0;e.sink=0;e.z=0;e.state='chase';e.cd=cd;e.an='idle';e.at=0;};
  if(p.dead){end();e.state='idle';return;}
  if(this['cast_'+c.k])return this['cast_'+c.k](e,dt,D,c,end);
  switch(c.k){
  case'burrow':
   if(c.s===0){e.an='idle';e.sink=Math.min(1,c.t/.6);if(Math.random()<.5)this.sandPuff(e.x,e.y,3);if(c.t>=.6){c.s=1;c.t=0;e.under=1;}}
   else if(c.s===1){const a=Math.atan2(p.y-e.y,p.x-e.x),v=Math.min(D,(e.ph===2?6.2:5.3)*dt);e.x+=Math.cos(a)*v;e.y+=Math.sin(a)*v;this.sandPuff(e.x,e.y,2);if((c.t>.7&&D<.5)||c.t>2.4){let q=w.open(e.x,e.y);if(!w.reached(q.x,q.y))q=w.open(p.x,p.y);e.x=q.x;e.y=q.y;c.s=2;c.t=0;this.hazard({x:e.x,y:e.y,r:2.4,delay:.85,dmg:e.dmg*1.35,col:'235,180,90',sandy:1,en:e});Snd.play('growl');}}
   else if(c.s===2){this.sandPuff(e.x+rnd(-1,1),e.y+rnd(-1,1),2);if(c.t>=.85){c.s=3;c.t=0;e.under=0;this.shake=12;Snd.play('boom');this.face(e,Math.atan2(p.y-e.y,p.x-e.x));const n=e.ph?10:6,o=rnd(TAU);for(let i=0;i<n;i++)this.eshot(e,o+i/n*TAU,'sun',5,.6);}}
   else{e.an='attack';e.sink=Math.max(0,1-c.t/.3);e.at=Math.min(.95,.4+c.t);if(c.t>=.55)end(.9);}
   return;
  case'ray':{e.an='attack';e.at=.42+.03*Math.sin(this.t*9);const live=c.t>1,T=e.ph===2?4.6:4;if(live)c.a+=c.d*(e.ph===2?.5:.56)*dt;this.face(e,c.a);c.live=live;c.tick=(c.tick||0)-dt;const hit=live&&c.tick<=0;if(hit)c.tick=.3;
   for(let i=0;i<c.n;i++){const a=c.a+i*Math.PI,ca=Math.cos(a),sa=Math.sin(a);let L=1;while(L<13&&!w.solid(e.x+ca*L,e.y+sa*L))L+=.2;c.ends[i]={x:e.x+ca*L,y:e.y+sa*L,L};if(live){if(Math.random()<.7)this.sparks(c.ends[i].x,c.ends[i].y,.3,'255,190,80',2,2.4);const dx=p.x-e.x,dy=p.y-e.y,u=dx*ca+dy*sa,v=Math.abs(-dx*sa+dy*ca);if(hit&&u>0&&u<L+.3&&v<.52)this.hurt(e.dmg*.55,e);}}
   if(live&&!c.on){c.on=1;Snd.play('thunder');this.shake=8;}if(live)this.shake=Math.max(this.shake,1.5);if(c.t>=T){end(1);}return;}
  case'ecl':e.an='attack';e.at=.40+.03*Math.sin(this.t*5);this.face(e,Math.atan2(p.y-e.y,p.x-e.x));if(!A.ecl&&c.t>1)end(1.2);return;
  case'breath':{const T=.95;c.live=c.t>=T;const a=Math.atan2(p.y-e.y,p.x-e.x);let d=((a-c.a+Math.PI*3)%TAU)-Math.PI;c.a+=clamp(d,-(c.live?.5:1.4)*dt,(c.live?.5:1.4)*dt);this.face(e,c.a);e.an='attack';e.at=c.live?.55:.15+.2*c.t/T;
   if(c.live){if(!c.on){c.on=1;Snd.play('ice');Snd.play('roar');}this.shake=Math.max(this.shake,3);for(let i=0;i<6;i++){const b=c.a+rnd(-BREATH.half,BREATH.half),v=rnd(8,13);this.parts.push({x:e.x+Math.cos(b)*.9,y:e.y+Math.sin(b)*.9,z:rnd(30,95),vx:Math.cos(b)*v,vy:Math.sin(b)*v,vz:rnd(-60,5),g:0,l:rnd(.35,.62),c:pick(['190,225,255','235,245,255','130,195,255']),r:rnd(5,15),add:1});}
    c.tick=(c.tick||0)-dt;if(c.tick<=0){c.tick=.28;if(D<BREATH.len&&angDiff(a,c.a)<BREATH.half&&w.los(e.x,e.y,p.x,p.y)){this.hurt(e.dmg*.4,e);p.slow=Math.max(p.slow,.5);}}}
   if(c.t>=T+1.8)end(1);return;}
  case'avalanche':e.an='attack';e.at=Math.min(.5,c.t*.6);if(!c.on&&c.t>.7){c.on=1;Snd.play('roar');this.shake=12;this.avalanche(e);if(A.seenW===undefined){A.seenW=1;UI.toast('The snow lets go','Find the gap.');}}if(c.on===1&&e.ph===2&&c.t>2.3){c.on=2;this.avalanche(e);}if(c.t>(e.ph===2?2.6:1.3))end(.5);return;
  case'leap':
   if(c.s===0){e.an='attack';e.at=Math.min(.3,c.t*.6);if(c.t>.5){c.s=1;c.t=0;e.under=1;Snd.play('boom');this.shake=9;this.fx.push({t:'dust',x:e.x,y:e.y,l:.8});}}
   else if(c.s===1){e.an='attack';e.at=.35;e.z=Math.min(1100,c.t*3600);if(c.t<1.05){const lim=A.white?A.white.R-1.2:9.2;let tx=p.x,ty=p.y;const r=Math.hypot(tx-A.x,ty-A.y);if(r>lim){tx=A.x+(tx-A.x)/r*lim;ty=A.y+(ty-A.y)/r*lim;}const d=Math.hypot(tx-e.x,ty-e.y),v=Math.min(d,8.5*dt);if(d>.01){e.x+=(tx-e.x)/d*v;e.y+=(ty-e.y)/d*v;}}else{if(!c.set){c.set=1;const q=w.open(e.x,e.y);if(w.reached(q.x,q.y)){e.x=q.x;e.y=q.y;}else{e.x=A.x;e.y=A.y;}}if(c.t>1.4)e.z=Math.max(0,1100*(1-(c.t-1.4)/.2));if(c.t>=1.6){c.s=2;c.t=0;e.under=0;e.z=0;this.shake=20;Snd.play('boom');Snd.play('ice');this.fx.push({t:'dust',x:e.x,y:e.y,l:.9});this.fx.push({t:'nova',x:e.x,y:e.y,l:.6,R:2.3});if(Math.hypot(p.x-e.x,p.y-e.y)<2.4){this.hurt(e.dmg*1.4,e);p.slow=Math.max(p.slow,1);}
     for(let k=0;k<(e.ph===2?2:1);k++){const o=rnd(TAU);A.rings.push({x:e.x,y:e.y,r:1.2-k*3.6,gaps:[o,o+TAU/3,o+2*TAU/3],gw:.36,dmg:e.dmg*.75,en:e});}}}}
   else{e.an='attack';e.at=Math.min(.95,.55+c.t*.5);if(c.t>.9)end(.7);}
   return;}
  end();},
 sandPuff(x,y,n){for(let i=0;i<n;i++)this.parts.push({x:x+rnd(-.5,.5),y:y+rnd(-.5,.5),z:rnd(2,16),vx:rnd(-1.4,1.4),vy:rnd(-1.4,1.4),vz:rnd(30,120),g:300,l:rnd(.3,.6),c:pick(['196,154,96','164,124,74','222,184,122']),r:rnd(3,7)});},
 // jars and spires: they stand still, and either spit fire or burst
 updateStill(e,dt){const p=this.p;e.hit=Math.max(0,e.hit-dt);if(e.lord&&e.lord.dead||p.dead){e.dead=1;return;}
  if(e.k==='jar'){e.sh-=dt;if(e.sh<=0&&this.w.los(e.x,e.y,p.x,p.y)){e.sh=2.8;this.eshot(e,Math.atan2(p.y-e.y,p.x-e.x),'sun',5.2,1);Snd.play('fire');}}
  else{e.fuse-=dt;if(e.fuse<=0){e.dead=1;const o=rnd(TAU);for(let i=0;i<8;i++)this.eshot(e,o+i/8*TAU,'shard',5.6,1);this.fx.push({t:'nova',x:e.x,y:e.y,l:.6,R:1.3});Snd.play('ice');}}},
 stillBroken(e){const jar=e.k==='jar';this.sparks(e.x,e.y,.5,jar?'255,205,120':'170,220,255',16,3);this.fx.push(jar?{t:'dust',x:e.x,y:e.y,l:.7}:{t:'nova',x:e.x,y:e.y,l:.4,R:.8});Snd.play(jar?'bone':'ice');if(jar&&e.lord&&!e.lord.dead&&e.lord.hp>0)for(let i=0;i<2;i++){const q=this.spawn('scarab',e.x+rnd(-.6,.6),e.y+rnd(-.6,.6),e.lvl-1);if(q)q.state='chase';}},
 updateArena(dt){const A=this.arena,p=this.p;if(!A)return;A.flash=Math.max(0,A.flash-dt*1.6);
  if(A.boss.dead){A.boss.cast=null;A.boss.sink=0;A.boss.z=0;A.ecl=A.white=null;A.waves=[];A.rings=[];return;}
  if(A.ecl){const q=A.ecl;q.t+=dt;if(q.t>=q.delay){A.ecl=null;A.flash=1;this.shake=16;Snd.play('boom');Snd.play('fire');for(let i=0;i<26;i++){const x=p.x+rnd(-7,7),y=p.y+rnd(-7,7);if(this.w.free(x,y,.2)&&!q.pools.some(o=>Math.hypot(o.x-x,o.y-y)<POOL))this.fx.push({t:'flame',x,y,l:rnd(.5,1.1),s:rnd(.7,1.2)});}if(!q.pools.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<POOL+.1))this.hurt(A.boss.dmg*2.4,null,'light');}}
  for(const q of A.waves){q.t+=dt;if(q.t<q.tele)continue;if(!q.on){q.on=1;Snd.play('boom');}q.pos+=6*dt;this.shake=Math.max(this.shake,3);const dx=p.x-A.x,dy=p.y-A.y,u=dx*q.c+dy*q.s,v=-dx*q.s+dy*q.c;if(!q.hit&&Math.abs(u-q.pos)<.55&&Math.abs(v)<13&&Math.abs(v-q.gap)>q.hw&&!p.dashing&&p.inv<=0){q.hit=1;if(this.hurt(q.dmg,q.en,'phys'))p.slow=Math.max(p.slow,1.6);}}A.waves=A.waves.filter(q=>q.pos<12);
  for(const q of A.rings){q.r+=5.8*dt;if(q.r<.8)continue;const d=Math.hypot(p.x-q.x,p.y-q.y),a=Math.atan2(p.y-q.y,p.x-q.x);if(!q.hit&&Math.abs(d-q.r)<.42&&!q.gaps.some(o=>angDiff(a,o)<q.gw)&&!p.dashing&&p.inv<=0){q.hit=1;if(this.hurt(q.dmg,q.en,q.fire?'fire':'cold')&&!q.fire)p.slow=Math.max(p.slow,.8);}}A.rings=A.rings.filter(q=>q.r<9);
  if(A.white){const W=A.white;W.t+=dt;W.R=Math.max(W.to,W.R-dt*.3);W.k-=dt;if(W.k<=0&&Math.hypot(p.x-A.x,p.y-A.y)>W.R){W.k=.5;if(this.hurt(A.boss.dmg*(W.lava?.5:.32),null,W.lava?'fire':'cold')&&!W.lava)p.slow=Math.max(p.slow,.6);}}}
});
const BOSS_HINT={pharaoh:['Break the four jars.','Stand in the light when it goes dark.'],titan:['Break the spires before they burst.','The whiteout is closing. Stay near the middle.']};
