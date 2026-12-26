'use strict';
// Perdition, and the way in: the offerings the act bosses drop in Damnation, the shack outside Hollowmere with its ritual circle,
// the zone itself, Ozrakh, and the Infernal items he guards.
const OFFER=[
 {n:'The King\u2019s Black Seal',ic:'k_seal',l:'The wax is still warm. So is the skull.'},
 {n:'The Blinded Sun',ic:'k_sun',l:'It turns its face toward you anyway.'},
 {n:'A Breath of Ymrath',ic:'k_breath',l:'It has not stopped trying to get out.'}];
// what Ozrakh sometimes leaves, and what the bounty hunter pays with in Hell. It lies on the ground like an offering, with offer:'ember' in place of a number
OFFER.ember={n:'Ember of the First Fire',ic:'k_ember',l:'It was lit once, and nobody has managed to put it out.'};
// how often Ozrakh leaves one, by Damnation level
const emberChance=n=>Math.min(1,.2+.08*(n-1));
// how many offerings an act boss leaves on average, by Damnation level: 40% of the time at 1, always one from 5 on, and past that a chance of a second
const offerRate=n=>.4+.15*(n-1),offerCount=n=>{const r=offerRate(n)+1e-9,k=Math.floor(r);return k+(Math.random()<r-k?1:0);},
 offerText=n=>{const c=Math.round(offerRate(n)*100);return c<100?`an offering ${c}% of the time`:c===100?'one offering every time':`one offering every time, and a second one ${c-100}% of the time`;};
RAR[5]={n:'Infernal',c:'#ff4a26',m:1.85,g:'255,50,12'};
Object.assign(POWERS,{hellrift:'Every fifth melee hit splits the ground, and fire runs out along the wound.',firstfire:'Your magic sets enemies alight. Burning deals 200% more damage and spreads to anything near.',
 judgement:'Your arrows brand what they hit. Every sixth brings a pillar of fire down on everything branded.',skill2:'+2 to every castable skill you have learned.',
 hellskin:'Below half life you take 35% less damage and burn everything near you.',wrath:'Each kill gives 4% increased damage for 8 seconds, up to 60%.',
 redhand:'Your off hand strikes as hard as your main hand, and follows Red Harvest and Open Vein as well as Strike.',match:'Your off hand throws bursting fire as hard as your main hand, and throws it after every spell as well as Strike.',
 skysplit:'Critical hits with lightning strike the enemy again for 40% of the damage, up to twice.',zero:'One cold hit in four freezes the enemy for 1 second. You deal 40% more damage to frozen enemies.',wildheart:'Each nature hit gives 2% more nature damage for 5 seconds, up to 50%.',
 umbra:'Your shadow hits leave enemies cursed for 4 seconds, taking 30% more damage.',openall:'Your melee hits open wounds that bleed for 100% of the hit over 4 seconds. Three can add together. You deal 30% more damage to bleeding enemies.',
 backdraft:'Each block strikes everything within 4m for 400% weapon damage as fire and leaves it burning, up to twice a second.',legion:'You can keep two more of every companion you summon.',mantle:'Your barrier comes back after 3 seconds without being hurt, instead of 6. You deal 20% more damage while it holds.',
 ghost:'For 3 seconds after you dodge, you deal 30% more damage. Once every 4 seconds, a dodge also lets nothing hurt you for 1 second.',pitjaws:'Iron Jaws catches everything within 4m and deals 50% more damage.',
 hungry:'Your arrows always leap on to another enemy, up to three times, 20% weaker each time.',verbatim:'One spell in three is cast a second time, for free.'});
const INFERNAL=[
 {n:'The Door That Opened',b:'cleaver',ic:'i_door',af:{dphys:2.2,melee:2.4,critD:2.2,leech:1.6},pw:'hellrift',l:'It was never a sword. It was the crack he came through.'},
 {n:'First Fire',b:'staff',sel:'fire',ic:'i_fire',af:{magic:2.8,dfire:2.6,mp:2,cdr:1.8},pw:'firstfire',l:'Every fire since has been a copy of it.'},
 {n:'What the Dark Drew Back',b:'greatbow',ic:'i_bow',af:{dphys:2.1,range:2.4,crit:2,as:1.6},pw:'judgement',l:'The string is not a string. Do not ask it to let go.'},
 {n:'Crown of the First Sinner',b:'helm',ic:'i_crown',af:{hp:2.4,armorP:2,cdr:1.6},pw:'skill2',l:'He was sorry. That was the sin.'},
 {n:'Skin of Ozrakh',b:'plate',ic:'i_skin',af:{hp:2.6,armorP:2.4,hpRegen:2.6,thorns:3.5},pw:'hellskin',l:'He has others. He grows them back.'},
 {n:'The Eye That Stayed Below',b:'ring',ic:'i_ring',af:{dmg:3,crit:1.8,as:1.4},pw:'wrath',l:'It watches your hand. It likes what it sees.'},
 {n:'What the Left Hand Did',b:'dagger',ic:'i_left',af:{melee:1.7,dphys:1.2,crit:1.3,leech:1.2},pw:'redhand',l:'The right hand swears it never knew.'},
 {n:'The Match',b:'offwand',ic:'i_match',af:{magic:1.8,critD:1.1,crit:1},pw:'match',l:'He kept it. In case it all went out.'},
 {n:'Arrows That Were Never Loosed',b:'quiver',ic:'i_loosed',af:{range:1.7,dphys:1.2,critD:1.4,as:1.2},pw:'hungry',l:'They have been waiting since before there were bows.'},
 {n:'His Own Account',b:'tome',ic:'i_account',af:{magic:2.6,cdr:1.6,mp:2.2},pw:'verbatim',l:'It is all true. That is the worst of it.'},
 {n:'The Silence Before Thunder',b:'wand',sel:'storm',ic:'i_thunder',af:{magic:2.2,dstorm:2.5,crit:1.9},pw:'skysplit',l:'Count the seconds. That is how far away he is.'},
 {n:'The Cold Before Fire',b:'staff',sel:'cold',ic:'i_before',af:{magic:2.5,dcold:2.6,mp:2},pw:'zero',l:'There was something here first. He burned it, and it remembers.'},
 {n:'The Root He Could Not Burn',b:'staff',sel:'nature',ic:'i_root',af:{magic:2.5,dnature:2.6,hpRegen:2.4},pw:'wildheart',l:'He has tried every winter since there were winters.'},
 {n:'What Casts No Shadow',b:'wand',sel:'grave',ic:'i_shadow',af:{magic:2.2,dgrave:2.5,cdr:1.7},pw:'umbra',l:'Look behind you. No. It is not there, either.'},
 {n:'The Weight of the First Stone',b:'maul',ic:'i_stone',af:{melee:2.2,bleed:2.4,dphys:2},pw:'openall',l:'Nobody had ever thrown one before. He showed them how.'},
 {n:'The Far Side of the Door',b:'shield',ic:'i_side',af:{hp:2.3,armorP:2.1,thorns:3.2},pw:'backdraft',l:'The scratches are on this side.'},
 {n:'Those Who Followed Him Down',b:'idol',ic:'i_followed',af:{ally:2.8,hp:2.2,cdr:1.7},pw:'legion',l:'He never asked them to. It is the only thing he is proud of.'},
 {n:'The Dark He Slept In',b:'hood',ic:'i_slept',af:{barrier:2.4,magic:2.2,mp:2},pw:'mantle',l:'It was warm, and there was nothing in it yet.'},
 {n:'The Step He Never Took',b:'hideboots',ic:'i_step',af:{dodge:2,ms:2.1,dmg:2.2},pw:'ghost',l:'One more, and he would have been forgiven.'},
 {n:'Where the Ground Bites',b:'crossbow',ic:'i_bite',af:{range:2.3,crit:1.8,bleed:2.2},pw:'pitjaws',l:'He told them to watch the sky.'}];
for(const q of INFERNAL)q.foe='ozrakh';
Object.assign(ENEMY,{
 fiend:{name:'Pit Fiend',hp:2.1,dmg:1.7,sp:2.7,r:.42,range:1.6,atk:1,cd:.7,xp:2.1,snd:'growl',h:138,bl:1,heavy:1},
 imp:{name:'Cinder Imp',hp:.7,dmg:1.15,sp:3.4,r:.32,range:6.5,atk:.9,cd:1.3,xp:1.2,snd:'growl',ranged:'sun',keep:3.2,h:92,bl:1},
 hellhound:{name:'Hound of Perdition',hp:1.05,dmg:1.15,sp:4.9,r:.42,range:1.35,atk:.65,cd:.65,xp:1.3,snd:'growl',h:76,bl:1},
 ozrakh:{name:'Ozrakh, Who Lit the First Fire',hp:260,dmg:2.8,sp:2.35,r:1,range:3.2,atk:1.25,cd:.8,xp:90,snd:'roar',h:262,heavy:1,boss:1}});
BOSS.ozrakh={c:'255,90,30',shot:'spear',ring:'hex',fan:3,adds:['fiend','hellhound','imp','imp'],say:['\u201cThree little kings. Who do you think crowned them?\u201d','\u201cHis dark was mine. I lent it.\u201d','\u201cThen we will both burn. I have done it before.\u201d']};
BOSS_HINT.ozrakh=['He can brand you now. Keep moving.','Stand in the light when it goes dark.','The lava is rising. Stay near the middle.'];
THEMES[3]={sheet:'props5',alias:{statue:'idol',gallows:'cage'},pat:{dirt:'basalt',cobble:'basalt'},torch:'255,120,40'};
const PITLV=[58,58];
Object.assign(ZONES,{
 shack:{act:0,name:'The Shack',sub:'Nobody in Hollowmere remembers building it',amb:[96,70,66],mood:'crypt',fog:.10,town:true,kind:'shack'},
 pit:{act:0,theme:3,name:'Perdition',lv:DIFFS.map(()=>PITLV),amb:[132,92,84],mood:'pit',fog:.16,kind:'pit',size:86,mobs:['fiend','imp','hellhound','imp','hellhound','cultist','knight'],packs:26,champ:['ozrakh'],prev:'shack',wx:'ember',pit:1,lava:1,abyss:'60,14,4'}});
// ---------------------------------------------------------------- the two places
Object.assign(World.prototype,{
 // one room: a circle on the floor, an altar at the west end with its front to the circle, a door, and the last few things its owner left
 genShack(){this.ground='plank';this.tile.fill(0);this.carve(1,4,10,10);this.walls('plank');this.carve(11,7,11,7);this.props=this.props.filter(p=>!(p.x===11.5&&p.y===7.5));this.spawn={x:9.9,y:7.5};this.rite={x:7.1,y:7.4};this.altar={x:2.7,y:7.4};this.prop('caltar',0,2.7,7.4,{hx:.9,hy:.7,b:.85,by:.65});this.light(2.8,7.5,4.6,'255,80,30',60,.8);
  for(let i=0;i<7;i++){const a=i/7*TAU+.2;this.prop('candles',0,7.1+Math.cos(a)*2.05,7.4+Math.sin(a)*2.05);if(i%2)this.light(7.1+Math.cos(a)*2.05,7.4+Math.sin(a)*2.05,2.6,'255,150,70',6);}
  this.prop('skulls',0,1.9,4.9,{b:.4});this.prop('skulls',1,1.9,10.1,{b:.5});this.prop('barrel',1,4.4,4.8,{b:.35});this.prop('stump',0,10.2,10,{b:.25});this.prop('bones',1,8.9,9.9);this.prop('bones',2,6.3,4.7);this.light(7.1,7.4,5,'255,60,40',12,.6);
  this.exits.push({x:11.35,y:7.5,r:.55,to:'town',label:'Hollowmere'});this.light(11.4,7.5,3.4,'150,170,220',30,.2);if(Game.p&&Game.p.gate&&Game.diff.open)this.openGate();},
 openGate(){this.exits.push({x:this.rite.x,y:this.rite.y,r:.8,to:'pit',label:'Perdition',portal:1,c:'255,60,24'});this.light(this.rite.x,this.rite.y,6,'255,70,30',40,.6);},
 // islands of black rock over lava, strung together by bridges, with smaller ones off to the sides
 genPit(){this.ground='basalt';const W=this.W;this.tile.fill(0);const flip=Math.random()<.5,j=()=>rnd(-1.2,1.2);
  let P=[[73,70,5.2],[61,74,6],[51,65,6.6],[62,54,6.4],[50,45,6.8],[37,54,6.4],[30,41,6.6],[42,31,6.4],[31,25.5,5]].map(([x,y,r],i)=>i?[x+j(),y+j(),r*rnd(.95,1.08)]:[x,y,r]),S2=[[76,55,4.6,3],[39,72,4.6,2],[61,37,4.8,4],[19,54,4.8,6],[55,24,4.4,7]].map(([x,y,r,k])=>[x+j()*.6,y+j()*.6,r,k]);const E0=[17,16,12.4];P.push(E0);if(flip){P=P.map(([x,y,r])=>[y,x,r]);for(const q of S2)[q[0],q[1]]=[q[1],q[0]];}
  const disc=(cx,cy,r,n=.1)=>{const o=rnd(9);for(let y=Math.max(1,Math.floor(cy-r*1.2));y<Math.min(W-1,cy+r*1.2);y++)for(let x=Math.max(1,Math.floor(cx-r*1.2));x<Math.min(W-1,cx+r*1.2);x++){const a=Math.atan2(y+.5-cy,x+.5-cx);if(Math.hypot(x+.5-cx,y+.5-cy)<r*(1+n*Math.sin(a*3+o)+n*.6*Math.sin(a*7+o*2)))this.tile[y*W+x]=1;}};
  const bridge=([a,b],[c,d],w)=>{const n=Math.ceil(Math.hypot(c-a,d-b)/.6),s=rnd(-1,1);for(let k=0;k<=n;k++)disc(lerp(a,c,k/n)+Math.sin(k/n*Math.PI)*s,lerp(b,d,k/n)-Math.sin(k/n*Math.PI)*s,w,.06);};
  P.forEach(([x,y,r],i)=>disc(x,y,r,i===P.length-1?.035:.11));S2.forEach(([x,y,r])=>disc(x,y,r));for(let i=0;i<P.length-1;i++)bridge(P[i],P[i+1],1.75);for(const q of S2)bridge(P[q[3]],q,1.45);
  const S=P[0],E=P[P.length-1];this.spawn={x:S[0],y:S[1]};this.bossAt={x:E[0],y:E[1]};this.cliffs=[];const[c0,cn]=ATLAS.props5.a.cliff;this.cliffSheet='props5';
  for(let y=0;y<W;y++)for(let x=0;x<W;x++)if(this.t(x,y)&&(!this.t(x+1,y)||!this.t(x,y+1))){this.cliffs.push({x:x+.5,y:y+.5,i:c0+(x*5+y*3)%cn});if((x*7+y*11)%6===0)this.light(x+1.3,y+1.3,3.6,'255,105,30',0,.5);}this.cliffs.sort((a,b)=>a.x+a.y-b.x-b.y);
  const isl=[...P.map((p,i)=>[...p.slice(0,3),i===P.length-1?2:0]),...S2.map(q=>[q[0],q[1],q[2],1])];
  isl.forEach(([x,y,r,kind],i)=>{const arena=kind===2;
   for(let ty=Math.floor(y-r-1);ty<y+r+1;ty++)for(let tx=Math.floor(x-r-1);tx<x+r+1;tx++){if(!this.t(tx,ty)||Math.hypot(tx+.5-x,ty+.5-y)<r-1.4)continue;if(isl.some((q,k)=>k!==i&&Math.abs(angDiff(Math.atan2(ty+.5-y,tx+.5-x),Math.atan2(q[1]-y,q[0]-x)))<.42&&Math.hypot(q[0]-x,q[1]-y)<26))continue;if((!this.t(tx-1,ty)||!this.t(tx,ty-1))&&Math.random()<(arena?.42:.3))this.prop('spike',irnd(0,2),tx+.5,ty+.5,{b:.42});}
   if(!i||arena)return;const a=rnd(TAU),at=(q,d)=>[x+Math.cos(a+q)*r*d,y+Math.sin(a+q)*r*d];
   if(kind===1){this.prop('idol',0,x-.6,y-.6,{b:.6});this.light(x+.1,y,4.6,'255,130,50',40);this.chests.push({x:x+1.3,y:y+.2,open:0},{x:x+.2,y:y+1.4,open:0});this.prop('skulls',1,x-2,y+1.2,{b:.5});this.spawns.push({x:x+.6,y:y+.6,spot:1});return;}
   const k=i%4;if(k===1){for(const q of[0,1.6,3.1,4.7]){const[X,Y]=at(q,.56);this.prop('column',Math.random()<.45?1:0,X,Y,{b:.32});}this.fire('brazier',x,y);}
   if(k===2){for(const q of[.4,2.5,4.4]){const[X,Y]=at(q,.5);this.prop('cage',0,X,Y,{b:.3});}this.prop('bones',irnd(0,2),x+.4,y+.3);this.prop('skulls',0,...at(1.5,.35),{b:.36});}
   if(k===3){this.prop('idol',0,...at(0,.3),{b:.6});this.fire('brazier',...at(1.2,.5));this.fire('brazier',...at(-1.2,.5));if(Math.random()<.6)this.chests.push({x:at(3.1,.3)[0],y:at(3.1,.3)[1],open:0});}
   if(k===0){this.prop('skulls',1,...at(.3,.4),{b:.5});this.prop('column',1,...at(2.4,.5),{b:.32});this.prop('cage',0,...at(4.2,.5),{b:.3});this.prop('bones',irnd(0,2),...at(3.4,.3));}
   this.spawns.push({x,y:y+1,spot:1},{x:at(1,.55)[0],y:at(1,.55)[1],spot:1},{x:at(4,.55)[0],y:at(4,.55)[1]});});
  for(let i=0;i<10;i++){const a=i/10*TAU+.3,X=E[0]+Math.cos(a)*9.8,Y=E[1]+Math.sin(a)*9.8;if(X+Y>E[0]+E[1]+7||Math.abs(angDiff(a,Math.atan2(P[P.length-2][1]-E[1],P[P.length-2][0]-E[0])))<.45)continue;this.prop('column',i%4===0?1:0,X,Y,{b:.32});this.light(X,Y,3.4,'255,110,40',90,.7);}
  this.prop('throne',0,E[0]-6.4,E[1]-6.4,{b:.9});this.light(E[0]-5.8,E[1]-5.8,6,'255,90,30',60);this.light(E[0],E[1],8,'255,110,50',60,.4);this.portalExit(S[0]+(flip?0:1.3),S[1]+(flip?1.3:0),this.z.prev,1);}
});
Object.assign(Game,{
 // ------------------------------------------------------------ offerings and the circle
 offers(){const p=this.p;return p.offer||(p.offer=[0,0,0]);},
 dropOffer(e){const z=this.w.z;if(!this.diff.open||z.pit)return;const n=offerCount(this.p.damn);if(!n)return;for(let i=0;i<n;i++)this.drop({offer:z.act},e.x,e.y);setTimeout(()=>Snd.play('offering'),1500);},
 takeOffer(d){if(d.offer==='ember')return this.takeEmber();const L=this.offers();L[d.offer]++;Snd.play('offering');const miss=OFFER.filter((_,i)=>!L[i]).length;UI.toast(OFFER[d.offer].n,miss?`${3-miss} of 3 kinds. Something in Hollowmere wants these.`:'You have one of each. Take them to the shack outside the north wall of Hollowmere.');this.save();},
 ritual(){const L=this.offers(),p=this.p,w=this.w;if(!w.rite||p.gate||!this.diff.open||L.some(n=>!n))return;for(let i=0;i<3;i++)L[i]--;p.gate=1;UI.open.left=null;UI.dirty=true;w.rite.t0=this.t;Snd.play('bell');Snd.play('dark');this.save();
  setTimeout(()=>{if(this.w!==w||!this.running)return;w.openGate();this.shake=18;this.boom(w.rite.x,w.rite.y,1.6);this.fx.push({t:'ring',x:w.rite.x,y:w.rite.y,l:.9,R:4,c:'255,70,30'});Snd.play('boom');Snd.play('portal');UI.toast('The floor remembers how to open','Click the circle to go through. If you die down there, it closes.');},2600);},
 // ------------------------------------------------------------ rewards
 pitLoot(e){const s=this.st,lv=e.lvl+1+(this.diff.loot||0),U=this.p.uniq=this.p.uniq||{},give=it=>this.drop({item:it},e.x,e.y),one=()=>{const lo=Math.min(...INFERNAL.map(q=>U[q.n]||0)),q=pick(INFERNAL.filter(q=>(U[q.n]||0)===lo));U[q.n]=(U[q.n]||0)+1;give(makeItem(lv,5,null,null,0,q));};
  one();if(Math.random()<.35)one();if(Math.random()<emberChance(this.p.damn))this.drop({offer:'ember'},e.x,e.y);const a=irnd(0,2);give(makeItem(lv,4,null,null,a,pick(SOVEREIGN[ACTS[a].boss])));for(let i=0;i<3;i++)give(makeItem(lv,i<2?3:2));for(let i=0;i<14;i++)this.drop({gold:Math.round(G.gold(e.lvl)*rnd(3,6)*(1+s.gf/100))},e.x,e.y);},
 pitWon(e){const p=this.p,first=!p.pitDone;p.won++;p.pitDone=(p.pitDone||0)+1;p.gate=0;this.shake=26;this.brand=null;this.areas=this.areas.filter(h=>h.own);this.projs=this.projs.filter(q=>!q.en);for(const o of this.ents)if(!o.dead&&o!==e){o.hp=0;this.kill(o);}
  for(let i=0;i<14;i++)setTimeout(()=>{if(this.running){this.boom(e.x+rnd(-3,3),e.y+rnd(-3,3),1.9);Snd.play('boom');}},i*230);Snd.play('bell');UI.toast(first?'The first fire is out':'Ozrakh is out','The way back up has closed behind you.');Quests.pit();UI.dirty=true;this.save();},
 // fire running out along a line from a melee hit
 rift(x,y,a){const c=Math.cos(a),s=Math.sin(a);let end=0;const hit=new Set();for(let i=0;i<7;i++)this.later(i*.05,()=>{const X=x+c*i*.8,Y=y+s*i*.8;if(end||this.w.solid(X,Y)){end=1;return;}this.mine.push({k:'crack',x:X,y:Y,a:a+(i%2?.4:-.4),t:0,l:1.4});this.fx.push({t:'flame',x:X,y:Y,l:.9,s:1.1});for(const e of this.near(X,Y,1.1*this.aoe()))if(!hit.has(e)){hit.add(e);this.strike(e,2,'fire',{noproc:1,style:'melee',burn:.15,kb:.3,from:{x,y}});}});Snd.play('fire');},
 judge(){const L=this.ents.filter(e=>!e.dead&&e.judged>this.t&&dist(e,this.p)<14);for(const e of L){e.judged=0;this.boom(e.x,e.y,1);this.fx.push({t:'pillar',x:e.x,y:e.y,l:.6});this.strike(e,2.6,'fire',{noproc:1,style:'range',burn:.15,kb:0});}if(L.length)Snd.play('boom');},
 // ------------------------------------------------------------ Ozrakh. Everything the other three do, he did first
 brain_ozrakh(e,dt,D){const p=this.p,f=e.hp/e.max,A=this.arenaOf(e),q=[1,.92,.8,.64][e.ph],see=this.w.los(e.x,e.y,p.x,p.y);
  if(e.ph<3&&f<[.75,.5,.25][e.ph]){this.bossRage(e);this.callAdds(e,[BOSS.ozrakh.adds,['imp','imp','imp','fiend','fiend'],['fiend','fiend','hellhound','hellhound']][e.ph-1]);if(e.ph===2)e.cE=2;if(e.ph===3)A.white={R:13,to:7.2,t:0,k:0,lava:1};}
  for(const[k,v]of[['cF',4],['cB',8],['cC',11],['cK',3],['cM',6],['cE',14],['cR',9]])e[k]=(e[k]??v)-dt;
  if(e.ph>0&&e.cK<=0){e.cK=17*q;this.brand={t:4.6,k:.2};Snd.play('dark');if(!A.seenK){A.seenK=1;UI.toast('You are branded','Fire follows you. Keep moving.');}}
  if(e.ph>0&&e.cM<=0&&D<14){e.cM=8*q;const n=3+e.ph;for(let i=0;i<n;i++)this.hazard({x:p.x+(i?rnd(-4,4):0),y:p.y+(i?rnd(-4,4):0),r:1.6,delay:1+i*.12,dmg:e.dmg*.95,col:BOSS.ozrakh.c,meteor:1});for(let i=0;i<16;i++)this.eshot(e,i/16*TAU+rnd(.1),'hex',4.4,.6);Snd.play('fire');}
  if(e.cd>0)return false;
  if(e.ph>1&&e.cE<=0&&D<13){e.cE=26*q;return this.eclipse(e);}
  if(e.ph>1&&e.cR<=0){e.cR=13*q;return this.cast(e,'soul');}
  if(e.cC<=0&&D>3.5&&see){e.cC=13*q;Snd.play('growl');return this.cast(e,'charge',{a:Math.atan2(p.y-e.y,p.x-e.x),n:e.ph>2?1:0});}
  if(e.cB<=0&&D<7.5&&see){e.cB=12*q;return this.cast(e,'flame',{a:Math.atan2(p.y-e.y,p.x-e.x)});}
  if(e.cF<=0&&D<12){e.cF=6.5*q;return this.cast(e,'fissure',{a:Math.atan2(p.y-e.y,p.x-e.x)});}
  return this.slamMaybe(e,D);},
 // the ground splits in lines, and then the lines go off
 cast_fissure(e,dt,D,c,end){e.an='attack';e.at=Math.min(.9,c.t<.7?.1+c.t*.4:.55+(c.t-.7)*.6);if(!c.on&&c.t>=.7){c.on=1;this.shake=12;Snd.play('boom');this.face(e,c.a);const n=e.ph>2?7:e.ph>0?5:3;for(let i=0;i<n;i++){const a=c.a+(i-(n-1)/2)*(e.ph>2?.52:.40);for(let k=0;k<9;k++){const r=1.6+k*1.25,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;if(!this.w.t(Math.floor(x),Math.floor(y)))break;this.hazard({x,y,r:.78,delay:.62+k*.085,dmg:e.dmg*.95,col:'255,90,30',boom:1,rift:a});}}}if(c.t>1.25)end(.55);},
 cast_flame(e,dt,D,c,end){const p=this.p,T=.85,L=e.ph>1?3.2:2.4;c.live=c.t>=T;const a=Math.atan2(p.y-e.y,p.x-e.x),d=((a-c.a+Math.PI*3)%TAU)-Math.PI,v=(c.live?.62:1.5)*dt;c.a+=clamp(d,-v,v);this.face(e,c.a);e.an='attack';e.at=c.live?.55:.15+.2*c.t/T;
  if(c.live){if(!c.on){c.on=1;Snd.play('fire');Snd.play('roar');}this.shake=Math.max(this.shake,3);for(let i=0;i<7;i++){const b=c.a+rnd(-.4,.4),s=rnd(8,14);this.parts.push({x:e.x+Math.cos(b),y:e.y+Math.sin(b),z:rnd(40,120),vx:Math.cos(b)*s,vy:Math.sin(b)*s,vz:rnd(-90,-10),g:0,l:rnd(.35,.62),c:pick(['255,90,25','255,160,50','255,60,15']),r:rnd(6,17),add:1});}
   c.tick=(c.tick||0)-dt;if(c.tick<=0){c.tick=.26;if(D<9&&angDiff(a,c.a)<.4&&this.w.los(e.x,e.y,p.x,p.y))this.hurt(e.dmg*.45,e);if(Math.random()<.5){const b=c.a+rnd(-.3,.3),r=rnd(3,8),x=e.x+Math.cos(b)*r,y=e.y+Math.sin(b)*r;if(this.w.free(x,y,.2))this.fx.push({t:'flame',x,y,l:.9,s:rnd(.8,1.2)});}}}
  if(c.t>=T+L)end(.9);},
 // he lowers his head, runs until the rock ends, and has to turn round
 cast_charge(e,dt,D,c,end){const p=this.p,w=this.w;if(c.s===0){e.an='idle';e.at=.3;if(c.t<.6)c.a=Math.atan2(p.y-e.y,p.x-e.x);this.face(e,c.a);if(!c.len||c.t<.6){let L=0;while(L<13&&w.free(e.x+Math.cos(c.a)*(L+.3),e.y+Math.sin(c.a)*(L+.3),.3))L+=.3;c.len=L;}if(c.t>.95){c.s=1;c.t=0;c.run=0;c.hit=0;c.lay=0;Snd.play('roar');}}
  else if(c.s===1){e.an='walk';e.at=(e.at+dt*3)%1;const v=Math.min(16*dt,c.len-c.run);e.x+=Math.cos(c.a)*v;e.y+=Math.sin(c.a)*v;c.run+=v;c.lay-=v;this.shake=Math.max(this.shake,5);if(c.lay<=0){c.lay=1.3;this.hazard({x:e.x,y:e.y,r:1.15,delay:.75,dmg:e.dmg*.7,col:'255,90,30',boom:1});this.fx.push({t:'flame',x:e.x,y:e.y,l:1,s:1.3});}if(!c.hit&&D<1.7){c.hit=1;this.hurt(e.dmg*1.5,e);}this.splash(e.x,e.y,1.4,e.dmg*.25);if(c.run>=c.len-.01){c.s=2;c.t=0;this.shake=14;Snd.play('boom');this.fx.push({t:'dust',x:e.x,y:e.y,l:.9});}}
  else{e.an='idle';e.at=.1;if(c.n>0&&c.t>.35){c.n--;c.s=0;c.t=.25;c.len=0;}else if(c.t>1.25)end(.3);}},
 // rings of fire with gaps in them
 cast_soul(e,dt,D,c,end){e.an='attack';e.at=Math.min(.5,c.t*.55);this.face(e,Math.atan2(this.p.y-e.y,this.p.x-e.x));if(!c.on&&c.t>.8){c.on=1;Snd.play('boom');Snd.play('fire');this.shake=14;const A=this.arena;for(let k=0;k<(e.ph>2?4:3);k++){const o=rnd(TAU);A.rings.push({x:e.x,y:e.y,r:1.4-k*3.4,gaps:[o,o+TAU/3,o+2*TAU/3],gw:.38,dmg:e.dmg*.8,en:e,fire:1});}}if(c.t>1.7)end(.6);},
 updatePit(dt){const p=this.p,B=this.brand;if(B){B.t-=dt;B.k-=dt;if(B.t<=0||p.dead||!this.arena||this.arena.boss.dead)this.brand=null;else if(B.k<=0){B.k=.42;this.hazard({x:p.x,y:p.y,r:1.3,delay:.8,dmg:this.arena.boss.dmg*.75,col:'255,70,30',boom:1});}}
  if(this.st.pw.hellskin&&!p.dead&&!this.w.z.town&&p.hp<this.st.maxHp/2&&this.t>=(this.pcd.skin||0)){this.pcd.skin=this.t+.5;for(let i=0;i<4;i++){const a=rnd(TAU),r=rnd(.6,2.6*this.aoe());this.fx.push({t:'flame',x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r,l:.6,s:rnd(.6,1)});}for(const e of this.near(p.x,p.y,3*this.aoe()))this.strike(e,.9,'fire',{kb:0,noproc:1,style:'',burn:.1});}}
});
// ---------------------------------------------------------------- windows
Object.assign(UI,{
 openRite(){this.open.left='rite';this.open.inv=0;this.open.skills=0;this.open.codex=0;Snd.play('dark');this.dirty=true;},
 riteHtml(){const p=Game.p,L=Game.offers(),D=Game.diff,all=L.every(n=>n>0);const how=!D.open?'The circle is cold. It only answers in Hell.':p.gate?'It is open. Click the circle to go through.':all?'The three marks are waiting for what you carry.':'Three marks are burned into the boards, one for each of the powers that rule the three lands. They want something from each.';
  return`<h2>The Ritual Circle</h2><p class="say">${how}</p>`+OFFER.map((o,i)=>`<div class="row"><div class="cell r5${L[i]?'':' miss'}">${icS(o.ic)}</div><div class="g">${o.n}<small>${L[i]?o.l:`Dropped by ${ENEMY[ACTS[i].boss].name} in Hell`}</small></div><b class="gold">${L[i]}</b></div>`).join('')+
   `<p class="dn2">${D.open?`At Damnation ${p.damn}, each act boss leaves ${offerText(p.damn)}.${p.damn<DAMN.max?' Higher levels raise it.':''}`:'Choose Hell at the Waystone first.'}</p><button class="btn" data-rite ${all&&D.open&&!p.gate?'':'disabled'}>Give all three</button><p class="dn2" style="margin-top:12px">The way stays open until you die down there, or until what is down there does.</p>`;},
});
// ---------------------------------------------------------------- how it looks
Object.assign(R,{
 // slow lava: two copies of the texture sliding over each other, under the rock
 lava(g,cx,cy,vw,vh,t){const im=IMG.g_lava;for(let l=0;l<2;l++){const ox=(l?-t*9:t*6),oy=(l?t*3:t*4);g.globalAlpha=l?.45:1;for(let j=Math.floor((cy-oy)/512);j*512+oy<cy+vh;j++)for(let i=Math.floor((cx-ox)/1024);i*1024+ox<cx+vw;i++)g.drawImage(im,Math.round((i*1024+ox)*ART)/ART,Math.round((j*512+oy)*ART)/ART,1024,512);}g.globalAlpha=1;},
 // a summoning circle at q: the one on the shack floor, and those that open out in the zones of Hell. k = how far it is lit, sp = how far it has turned
 circle(g,t,q,k,on,sp){const pulse=.5+.5*Math.sin(t*(on?5:1.6)),pt=(a,r)=>[isoX(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r),isoY(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r)];
  const line=(c,lw,f)=>{g.strokeStyle='rgba(20,4,2,.7)';g.lineWidth=lw+3;f();g.stroke();g.strokeStyle=c;g.lineWidth=lw;f();g.stroke();},c=k>0?`rgba(255,${90+60*pulse|0},40,${.55+.45*k})`:`rgba(150,34,24,${.62+.12*pulse})`;
  for(const r of[1.72,1.5,.62])line(c,r>1.6?3.4:2.2,()=>this.ell(g,q.x,q.y,r));
  line(c,2.2,()=>{g.beginPath();for(let i=0;i<=7;i++){const[x,y]=pt(sp+i*3/7*TAU,1.5);i?g.lineTo(x,y):g.moveTo(x,y);}});
  for(let i=0;i<14;i++){const a=-sp*.6+i/14*TAU,[x0,y0]=pt(a,1.55),[x1,y1]=pt(a+(i%2?.05:-.05),1.68);line(c,2,()=>{g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);});}
  for(let i=0;i<3;i++){const a=-Math.PI/2+i/3*TAU;line(c,2.2,()=>this.ell(g,q.x+Math.cos(a)*1.05,q.y+Math.sin(a)*1.05,.27));}},
 // the shack's own, with whatever has been laid on it
 riteGround(g,t){const w=Game.w,q=w.rite;if(!q)return;const p=Game.p,L=Game.offers(),on=p.gate&&Game.diff.open,since=q.t0===undefined?99:t-q.t0,k=on?Math.min(1,since/2.4):0;this.circle(g,t,q,k,on,t*(.05+k*.9));
  for(let i=0;i<3;i++){const a=-Math.PI/2+i/3*TAU,x=isoX(q.x+Math.cos(a)*1.05,q.y+Math.sin(a)*1.05),y=isoY(q.x+Math.cos(a)*1.05,q.y+Math.sin(a)*1.05);if(L[i]>0&&!on||on&&since<2.4){g.globalAlpha=on?1-k*k:.9;this.icon(g,OFFER[i].ic,x-19,y-30-(on?k*46:3*Math.sin(t*2+i)),38);g.globalAlpha=1;}}},
 riteGlow(g,t){const w=Game.w,q=w.rite;if(!q)return;const on=Game.p.gate&&Game.diff.open,since=q.t0===undefined?99:t-q.t0,k=on?Math.min(1,since/2.4):.22+.08*Math.sin(t*1.6);g.globalCompositeOperation='lighter';drawGlow(g,'255,60,25',isoX(q.x,q.y),isoY(q.x,q.y),170,86,.5*k);if(on&&since<2.8){const X=isoX(q.x,q.y),Y=isoY(q.x,q.y),h=420*k,gr=g.createLinearGradient(0,Y,0,Y-h-1);gr.addColorStop(0,`rgba(255,80,30,${.5*k})`);gr.addColorStop(1,'rgba(255,80,30,0)');g.fillStyle=gr;g.fillRect(X-70*k,Y-h,140*k,h);}g.globalCompositeOperation='source-over';},
 pitGround(g,t){const G_=Game,A=G_.arena;for(const h of G_.areas)if(h.rift!==undefined&&!h.on){const c=Math.cos(h.rift)*.62,s=Math.sin(h.rift)*.62,X=isoX(h.x-c,h.y-s),Y=isoY(h.x-c,h.y-s),x=isoX(h.x+c,h.y+s),y=isoY(h.x+c,h.y+s);for(const[w_,col]of[[12,'rgba(14,4,2,.85)'],[4.5,`rgba(255,120,40,${.5+.5*h.t/h.delay})`]]){g.strokeStyle=col;g.lineWidth=w_;g.beginPath();g.moveTo(X,Y);g.lineTo((X+x)/2+6,(Y+y)/2-4);g.lineTo(x,y);g.stroke();}}
  if(G_.brand){const p=G_.p;g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=7;this.ell(g,p.x,p.y,.8);g.stroke();g.strokeStyle=`rgba(255,70,30,${.7+.3*Math.sin(t*12)})`;g.lineWidth=3.5;g.stroke();for(let i=0;i<3;i++){const a=t*3+i/3*TAU;g.beginPath();g.moveTo(isoX(p.x+Math.cos(a)*.8,p.y+Math.sin(a)*.8),isoY(p.x+Math.cos(a)*.8,p.y+Math.sin(a)*.8));g.lineTo(isoX(p.x+Math.cos(a)*1.15,p.y+Math.sin(a)*1.15),isoY(p.x+Math.cos(a)*1.15,p.y+Math.sin(a)*1.15));g.stroke();}}
  if(!A||A.boss.dead||!A.boss.cast)return;const e=A.boss,c=e.cast;
  if(c.k==='flame'){const k=clamp(c.t/.85,0,1);g.beginPath();g.moveTo(isoX(e.x,e.y),isoY(e.x,e.y));for(let i=0;i<=14;i++){const a=c.a+lerp(-.4,.4,i/14);g.lineTo(isoX(e.x+Math.cos(a)*9,e.y+Math.sin(a)*9),isoY(e.x+Math.cos(a)*9,e.y+Math.sin(a)*9));}g.closePath();g.fillStyle=`rgba(255,60,20,${c.live?.20:.10+.14*k})`;g.fill();g.strokeStyle='rgba(255,170,90,.8)';g.lineWidth=2;g.stroke();}
  if(c.k==='charge'&&c.s===0&&c.len){const ca=Math.cos(c.a),sa=Math.sin(c.a),k=clamp(c.t/.95,0,1),pts=[[0,-1.5],[c.len,-1.5],[c.len,1.5],[0,1.5]],q=(u,v)=>[isoX(e.x+ca*u-sa*v,e.y+sa*u+ca*v),isoY(e.x+ca*u-sa*v,e.y+sa*u+ca*v)];g.beginPath();pts.forEach(([u,v],i)=>{const[x,y]=q(u,v);i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.fillStyle=`rgba(255,50,20,${.12+.16*k})`;g.fill();g.strokeStyle='rgba(255,120,70,.9)';g.lineWidth=2.5;g.stroke();g.lineWidth=4;for(let i=0;i<5;i++){const u=c.len*(((i/5)+t*1.1)%1);g.beginPath();[[u-.5,-.7],[u+.2,0],[u-.5,.7]].forEach(([a,b],j)=>{const[x,y]=q(a,b);j?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();}}},
 pitGlow(g,t){const A=Game.arena;g.globalCompositeOperation='lighter';
  for(const f of Game.fx)if(f.t==='pillar'&&!(f.dl>0)){const k=(f.t0||0)/f.l,X=isoX(f.x,f.y),Y=isoY(f.x,f.y),w_=44*(1-k),gr=g.createLinearGradient(0,Y,0,Y-520);gr.addColorStop(0,`rgba(255,150,60,${.95*(1-k)})`);gr.addColorStop(1,'rgba(255,60,20,0)');g.fillStyle=gr;g.fillRect(X-w_,Y-520,w_*2,520);drawGlow(g,'255,120,40',X,Y,110,55,1-k);}
  for(const e of Game.ents)if(!e.dead&&e.judged>Game.t)drawGlow(g,'255,70,30',isoX(e.x,e.y),isoY(e.x,e.y)-e.d.h*e.sc-10,15,15,.7+.3*Math.sin(t*9));
  if(A&&A.boss.k==='ozrakh'&&!A.boss.dead){const e=A.boss,X=isoX(e.x,e.y),Y=isoY(e.x,e.y),c=e.cast;drawGlow(g,'255,90,25',X,Y-e.d.h*.62,64+8*Math.sin(t*4),78,.42+.12*e.ph);
   if(c&&c.k==='flame'){const h=e.d.h*.86;drawGlow(g,'255,150,50',X+Math.cos(c.a)*20,Y-h,c.live?56:16+c.t*34,c.live?56:16+c.t*34,.9);if(c.live)for(let i=0;i<40;i++){const u=((i*.7548+t*2.1)%1),b=c.a+(((i*.5698)%1)*2-1)*.38,r=1+u*8.4,x=e.x+Math.cos(b)*r,y=e.y+Math.sin(b)*r;if(Game.w.solid(x,y))continue;drawGlow(g,i%3?'255,80,20':'255,180,60',isoX(x,y),isoY(x,y)-52+u*34,24+u*46,20+u*32,.46*(1-u*.7));}}}
  g.globalCompositeOperation='source-over';}
});
