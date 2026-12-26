'use strict';
// The bounty hunter's marks. Each act has a side zone (side in ZONES and in ACTS), and the champion there is a mini-boss: tougher than other
// champions, with one attack of its own that shows on the ground first, and help that it calls once, at half life.
// Below them: his errand in Hell, and the altar in the shack.
// hp = how many times the life of another champion of its kind (all three come to about half of an act boss), every = seconds between attacks, adds = who comes, say = what is said then
const MARKS={
 fen:{hp:1.7,every:6.5,adds:['ghoul','ghoul','ghoul','ghoul'],say:['\u201cPlenty of rope.\u201d','The hanged come down to help him.'],c:'150,220,170'},
 cistern:{hp:4.6,every:6.5,adds:['scarab','scarab','scarab','scarab','scarab'],say:['\u201cYou are mostly water.\u201d','Something else in here is thirsty.'],c:'255,175,60'},
 field:{hp:3.2,every:7,adds:['revenant','revenant','revenant'],say:['\u201cThe line holds.\u201d','His men get up again.'],c:'130,205,255'}};
Object.assign(Game,{
 bounty(e){const M=MARKS[this.w.id];e.big=this.w.id;e.max=e.hp*=M.hp;e.cM=3;},
 bigBrain(e,dt,D){const M=MARKS[e.big],p=this.p;if(!e.called2&&e.hp<e.max/2){e.called2=1;Snd.play('roar');this.shake=Math.max(this.shake,9);UI.toast(...M.say);this.fx.push({t:'ring',x:e.x,y:e.y,l:.8,R:4,c:M.c});
   M.adds.forEach((k,i)=>{const a=i/M.adds.length*TAU+.4,q=this.spawn(k,e.x+Math.cos(a)*2.4,e.y+Math.sin(a)*2.4,this.w.lvl);if(q){q.state='chase';q.add=1;q.cd=.8;this.fx.push({t:'dust',x:q.x,y:q.y,l:.8});}});}
  if((e.cM-=dt)>0||D>11||p.dead||!this.w.los(e.x,e.y,p.x,p.y))return;e.cM=M.every*(e.called2?.75:1);this['mark_'+e.big](e,e.called2);},
 // the ground opens under wherever you are standing, again and again
 mark_fen(e,hot){Snd.play('dark');for(let i=0;i<(hot?6:4);i++)this.later(i*.42,()=>{const p=this.p;if(!e.dead&&!p.dead)this.hazard({x:p.x,y:p.y,r:1.35,delay:.85,dmg:e.dmg*.6,en:e,col:MARKS.fen.c,sandy:1});});},
 // a ring of fire with two gaps in it, and a second one turned a little when he is hurt
 mark_cistern(e,hot){Snd.play('fire');const o=rnd(TAU);for(let k=0;k<(hot?2:1);k++)this.later(.35+k*.6,()=>{if(e.dead)return;for(let i=0;i<22;i++)if(i%11>2)this.eshot(e,o+k*.8+i/22*TAU,'sun',4.6,.5);Snd.play('shoot');});this.fx.push({t:'ring',x:e.x,y:e.y,l:.35,R:1.8,c:MARKS.cistern.c});},
 // ice breaks up out of the ground in a line toward you, or in three
 mark_field(e,hot){const p=this.p,a0=Math.atan2(p.y-e.y,p.x-e.x);Snd.play('growl');for(const d of hot?[-.5,0,.5]:[0])for(let i=0;i<8;i++){const r=1.5+i*1.2,x=e.x+Math.cos(a0+d)*r,y=e.y+Math.sin(a0+d)*r;if(this.w.solid(x,y))break;this.hazard({x,y,r:.95,delay:.7+i*.08,dmg:e.dmg*.65,en:e,col:MARKS.field.c,boom:1,ice:1});}}
});
// ---------------------------------------------------------------- the shack in Hell
// what a corrupted item has: the base stats of an Infernal one. That is what rarity alone gives, so the item keeps its level, how well it rolled,
// its modifiers and its power. Rings, amulets, belts without armor and the like have none of these, and there is nothing to corrupt
const CORRUPT={rar:5,time:1.5,
 can:it=>!!it&&it.r<CORRUPT.rar&&!it.cor&&!!(it.dmin||it.ar||it.sl!==undefined),
 why:it=>it.r>=CORRUPT.rar?'It is already Infernal':it.cor?'It is already corrupted':'It has no damage, armor or spell levels to corrupt',
 // damage or armor of an item of rarity r, raised to what it would be on an Infernal one
 up:(v,r)=>Math.max(v+1,Math.round(v*RAR[CORRUPT.rar].m/RAR[r].m)),
 make(it){const o={...it,af:{...it.af},cor:1};for(const f of['dmin','dmax','ar'])if(it[f])o[f]=CORRUPT.up(it[f],it.r);if(it.sl!==undefined)o.sl=Math.max(it.sl,slAt(BASE[it.b],it.il,CORRUPT.rar,.5));return o;}};
// where the bounty hunter can stand in the shack. All of these are by the back wall, since the two walls nearest the camera hide whoever is beside them
const VANE_AT=[[9.2,5.1],[7.2,4.8],[5.2,5]];
Object.assign(Game,{
 takeEmber(){const p=this.p;p.embers=(p.embers||0)+1;Snd.play('offering');UI.toast(OFFER.ember.n,'The altar in the shack wants this.');this.save();},
 // he comes in behind the player the first time, in a cloud of smoke. After that he waits there for as long as the quest lasts
 vaneWaits(){const q=QUESTS.shack,s=Quests.at(q),n=Quests.book()[q.id]?.n;if(s===1&&!n)this.later(1.5,()=>this.vaneComes());else if(s===1||s===2)this.vaneAt(...VANE_AT[0]);},
 vaneAt(x,y){const w=this.w,a=ATLAS.npcs.a.hunter,n={k:'hunter',...HUNTER,x,y,s:a[0],c:a[1],o:0};w.npcs.push(n);w.blk(x,y,.24);return n;},
 vaneComes(){const p=this.p,w=this.w;if(w.id!=='shack'||p.dead||Quests.at(QUESTS.shack)!==1||w.npcs.length)return;
  // the nearest place where the player is not standing on it or in front of it
  const hid=([x,y])=>{const f=p.x+p.y-x-y,s=p.x-p.y-x+y;return Math.hypot(x-p.x,y-p.y)<1.3||f>0&&f<4.6&&Math.abs(s)<1.5;},L=VANE_AT.slice().sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.y)-Math.hypot(b[0]-p.x,b[1]-p.y)),[x,y]=L.find(q=>!hid(q))||L[L.length-1];p.path=null;p.goal=null;p.dir=dirOf(Math.atan2(y-p.y,x-p.x));
  Snd.play('smoke');this.shake=7;this.fx.push({t:'smoke',x,y,l:2.4});this.sparks(x,y,.3,'255,220,170',16,4);
  this.later(.45,()=>{const n=this.vaneAt(x,y);this.later(.95,()=>{if(p.dead)return;UI.openNpc(n);UI.line='Easy. It is only me. You walked straight past the circle. Good. Most people lie down in it.';Quests.told();});});},
 // ------------------------------------------------------------ the altar
 // the item is changed and saved at once, so that nothing can be lost halfway. What follows is only for show
 corrupt(){const p=this.p,w=this.w,k=UI.alt,it=UI.altarItem(k);if(!w.altar||UI.altT>this.t||!it||!CORRUPT.can(it)||!(p.embers>0))return Snd.play('deny');p.embers--;const o=CORRUPT.make(it);delete o.isNew;UI.altOld=it;UI.altT=this.t+CORRUPT.time;if(k[0]==='e')p.eq[k.slice(2)]=o;else p.bag[+k.slice(2)]=o;this.save();
  w.altar.t0=this.t;w.altar.ic=it.ic;p.path=null;p.goal=null;p.dir=dirOf(Math.atan2(w.altar.y-p.y,w.altar.x-p.x));Snd.play('corrupt');UI.tipOff();UI.dirty=true;for(let i=0;i<14;i++)this.later(i*.1,()=>{this.shake=Math.max(this.shake,1.5+i*.5);});
  this.later(CORRUPT.time,()=>{const{x,y}=w.altar;this.shake=24;for(const[R,l]of[[3.4,.7],[5.6,1.1]])this.fx.push({t:'ring',x,y,l,R,c:'255,40,20'});this.fx.push({t:'boom',x,y,l:.55,a:0,s:1.5});this.sparks(x,y,1.5,'255,70,25',46,5.5,{l:1.8});for(let i=0;i<26;i++)this.parts.push({x:x+rnd(-.5,.5),y:y+rnd(-.4,.4),z:rnd(60,110),vx:rnd(-2.4,2.4),vy:rnd(-2.4,2.4),vz:rnd(60,230),g:260,l:rnd(.7,1.4),c:'70,4,6',r:rnd(2,5)});
   if(!UI.calm){const d=document.createElement('div');d.id='evil';document.body.append(d);setTimeout(()=>d.remove(),1300);}UI.altOld=null;UI.altDone=this.t+1.4;UI.dirty=true;});}
});
Object.assign(UI,{
 alt:null,altT:0,altDone:0,altOld:null,
 openAltar(){this.by={k:'altar',o:Game.w.altar};this.open.left='altar';this.open.inv=0;this.open.skills=0;this.open.codex=0;this.alt=null;this.altOld=null;this.altT=0;Snd.play('dark');this.dirty=true;},
 // an item is named by where it is: e:slot when worn, b:place when in the bag
 altarItem(k){const p=Game.p;return!k?null:k[0]==='e'?p.eq[k.slice(2)]:p.bag[+k.slice(2)];},
 altarPick(k){if(this.altT>Game.t)return;const it=this.altarItem(k);if(it&&!CORRUPT.can(it)){this.warn(CORRUPT.why(it));return Snd.play('deny');}this.alt=this.alt===k?null:k;this.altDone=0;Snd.play('equip');this.tipOff();this.dirty=true;},
 altarHtml(){const p=Game.p,busy=this.altT>Game.t,now=this.altarItem(this.alt),it=busy?this.altOld:now,n=p.embers||0,ok=it&&CORRUPT.can(it),done=!busy&&now&&now.cor,to=ok?CORRUPT.make(it):null;
  // what is already corrupted is left out, apart from the one on the altar while it is still being changed
  const gone=([k,it])=>it.r>=CORRUPT.rar||it.cor&&!(busy&&k===this.alt),L=SLOTS.filter(s=>p.eq[s]).map(s=>['e:'+s,p.eq[s]]).filter(q=>!gone(q)),B=p.bag.map((it,i)=>['b:'+i,it]).filter(q=>q[1]&&!gone(q)&&(CORRUPT.can(q[1])||q[1].cor)),cells=L=>`<div class="bag">${L.map(([k,it])=>this.cell(it,`data-al="${k}"${CORRUPT.can(it)?'':' aria-disabled="true"'}`).replace('class="cell','class="cell'+(k===this.alt?' pick1':'')+(CORRUPT.can(it)?'':' no'))).join('')}</div>`;
  const row=(t,a,b)=>`<div><span>${t}</span><i>${a}</i><em>\u2192</em><b>${b}</b></div>`,rows=!to?'':(it.dmin?row('Damage',`${it.dmin}\u2013${it.dmax}`,`${to.dmin}\u2013${to.dmax}`):'')+(it.ar?row('Armor',it.ar,to.ar):'')+(it.sl!==undefined?row('Spell levels',`+${it.sl}`,to.sl>it.sl?`+${to.sl}`:'no change'):'');
  return`<h2>The Corrupting Altar</h2><p class="say">${busy?'It is breathing in.':done?'It is done. It feels warm, and a little pleased.':'The bowl is waiting for something you would miss.'}</p>
   <div class="altar${busy?' busy':done&&this.altDone>Game.t?' burst':''}"><div class="slab">${it?`<div class="cell r${it.r}${it.cor?' cor':''}">${icS(it.ic)}</div>`:'<div class="cell"></div>'}</div><div class="what">${it?`<b style="color:${RAR[it.r].c}">${esc(it.name)}</b>${done?`<small class="cr">Corrupted</small>${it.dmin?`<div><span>Damage</span><b>${it.dmin}\u2013${it.dmax}</b></div>`:''}${it.ar?`<div><span>Armor</span><b>${it.ar}</b></div>`:''}${it.sl!==undefined?`<div><span>Spell levels</span><b>+${it.sl}</b></div>`:''}`:rows}`:'<small>Choose an item below. It will get the damage, armor and spell levels of an Infernal item, and keep everything else it has. This cannot be undone, and each item can only be corrupted once.</small>'}</div></div>
   <div class="row"><div class="cell r5${n?'':' miss'}">${icS(OFFER.ember.ic)}</div><div class="g">${OFFER.ember.n}<small>${n?'The altar takes one each time':`Ozrakh leaves one ${Math.round(emberChance(p.damn)*100)}% of the time at Damnation ${p.damn}`}</small></div><b class="gold">${n}</b></div>
   <button class="btn evil" data-corrupt ${ok&&n&&!busy?'':'disabled'}>Corrupt it</button>
   ${L.length?`<h4 class="dmh">Worn</h4>${cells(L)}`:''}<h4 class="dmh">In your bag</h4>${B.length?cells(B):'<p class="dn2">Nothing in there that the altar could use.</p>'}`;}
});
Object.assign(R,{
 // the fire in the bowl, and what happens over it while something is being corrupted: the item hangs there and shakes, dark red light is dragged
 // into it from the room, and then it goes off in a pillar
 altarGlow(g,t){const q=Game.w.altar;if(!q)return;const X=isoX(q.x,q.y),Y=isoY(q.x,q.y),T=CORRUPT.time,s=q.t0===undefined?99:t-q.t0,k=s<T?s/T:0;g.globalCompositeOperation='lighter';drawGlow(g,'255,80,25',X,Y-78,64+k*70,46+k*60,.55+.12*Math.sin(t*7)+k*.4);drawGlow(g,'255,40,20',X,Y+4,150,72,.22+k*.5);
  if(s<T){g.lineCap='round';for(let i=0;i<16;i++){const u=(i*.618+s*1.5)%1,a=i*2.4+s*(1.2+k*3),r=(1-u)*170,x=X+Math.cos(a)*r,y=Y-118+Math.sin(a)*r*.62,x2=X+Math.cos(a+.16)*r*.84,y2=Y-118+Math.sin(a+.16)*r*.52;g.strokeStyle=`rgba(255,${40+50*u|0},20,${u*.85*Math.min(1,s*3)})`;g.lineWidth=1.5+3*u;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();}
   g.globalCompositeOperation='source-over';const j=k*k*7,sz=52+k*10,ix=X+rnd(-j,j),iy=Y-124-k*16+rnd(-j,j);this.icon(g,q.ic,ix-sz/2,iy-sz/2,sz);g.globalCompositeOperation='lighter';drawGlow(g,'255,30,15',ix,iy,46+k*40,46+k*40,.25+k*.75);if(k>.35)for(let i=0;i<3;i++)if(Math.random()<k){let x=X+pick([-46,46]),y=Y-150;g.strokeStyle=`rgba(255,${90+rnd(80)|0},60,.9)`;g.lineWidth=2;g.beginPath();g.moveTo(x,y);for(let z=1;z<=5;z++)g.lineTo(lerp(x,ix,z/5)+rnd(-8,8),lerp(y,iy,z/5)+rnd(-8,8));g.stroke();}}
  else if(s<T+1.3){const u=(s-T)/1.3,a=(1-u)**1.6,w=70*(1-u*.6),h=560;for(const[f,c]of[[1,'255,40,15'],[.45,'255,150,70']]){const gr=g.createLinearGradient(0,Y-60,0,Y-60-h);gr.addColorStop(0,`rgba(${c},${.8*a})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(X-w*f/2,Y-60-h,w*f,h);}drawGlow(g,'255,60,20',X,Y-90,220,170,a);}
  g.globalCompositeOperation='source-over';}
});
