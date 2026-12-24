'use strict';
// how each act's boss fights: c = colour, fan = extra shots each side of a slam, rain = falling hazards,
// arms = spiral arms (none: a ring), burst = a slow blast around himself, adds = who answers the call
const BOSS={
 boss:{c:'255,100,50',shot:'spear',ring:'hex',fan:2,rain:2,arms:0,adds:['skeleton','skeleton','archer'],say:['\u201cRise. Kneel again.\u201d','\u201cThen burn with my house!\u201d']},
 pharaoh:{c:'255,175,60',shot:'sun',ring:'sun',fan:2,rain:2,arms:2,sand:1,adds:['mummy','scarab','scarab'],say:['\u201cThe sun set when I told it to.\u201d','\u201cYou will serve me dry.\u201d']},
 titan:{c:'120,200,255',shot:'shard',ring:'shard',fan:3,rain:3,arms:3,ice:1,burst:1,adds:['yeti','frostwolf','revenant','frostwolf'],say:['The mountain exhales.','\u201cI was here before warmth.\u201d']}};
const SAVE='vespergrave.save.v1';
const Game={
 p:null,st:null,w:null,ents:[],projs:[],fx:[],parts:[],drops:[],texts:[],zones:[],running:false,paused:false,t:0,shake:0,cam:{x:0,y:0},mouse:{x:0,y:0,wx:0,wy:0,l:false,r:false},keys:{},hover:null,banner:0,flowT:0,
 // ------------------------------------------------------------ session
 save(){if(!this.p)return;try{const q={...this.p};for(const k of['x','y','path','act','cds','hit','inv','dead','goal','hold','dir','an','at','dash','whirl','mark'])delete q[k];localStorage.setItem(SAVE,JSON.stringify(q));}catch(e){}},
 load(){try{const s=localStorage.getItem(SAVE);return s?this.migrate(JSON.parse(s)):null;}catch(e){return null;}},
 // saves from before 0.0.4 counted Torment levels instead of named difficulties
 migrate(p){if(p.diff===undefined){p.maxDiff=Math.min(DIFFS.length-1,p.won||0);p.diff=clamp(p.torment||0,0,p.maxDiff);delete p.torment;}
  // before 0.0.6 discovered zones were shared: keep them for Normal and every difficulty already beaten
  if(typeof p.zones[0]==='string'){const z=p.zones;p.zones=DIFFS.map((_,i)=>i===0||i<p.maxDiff?[...z]:['moor']);}
  // before 0.0.11 there was one act and gear grew faster: rescale gear, open Act II wherever Malachar is already dead
  if(!p.v){p.v=2;p.chap=0;p.acts=DIFFS.map((_,i)=>i<p.maxDiff?1:0);p.bossDone=DIFFS.map((_,i)=>i<p.maxDiff?1:0);if(p.maxDiff===DIFFS.length-1&&p.won>=DIFFS.length)p.acts[p.maxDiff]=p.bossDone[p.maxDiff]=1;delete p.shops;
   for(const it of[...Object.values(p.eq),...p.bag])if(it){const w=Math.pow(1.09/1.125,it.il-1),a=Math.pow(1.08/1.115,it.il-1);if(it.dmin){it.dmin=Math.max(1,Math.round(it.dmin*w));it.dmax=Math.max(2,Math.round(it.dmax*w));}if(it.ar)it.ar=Math.max(1,Math.round(it.ar*a));}}
  return p;},
 get diff(){return DIFFS[this.p.diff];},
 get home(){return ACTS[this.p.chap].town;},
 // a zone can be reached by Waystone once walked to; the first of an act is open as soon as the act is
 known(z){const p=this.p,a=ZONES[z].act;return a<=p.acts[p.diff]&&(ACTS[a].zones[0]===z||p.zones[p.diff].includes(z));},
 start(p){this.p=Object.assign(p,{x:0,y:0,r:.3,path:null,act:null,cds:{},hit:0,inv:0,dead:0,dir:1,an:'idle',at:0});this.st=null;this.recalc();if(!Number.isFinite(p.hp))p.hp=this.st.maxHp;if(!Number.isFinite(p.mp))p.mp=this.st.maxMp;p.hp=Math.max(1,p.hp);this.running=true;this.enter(this.home);UI.refresh();},
 recalc(){const o=this.st;this.st=calcStats(this.p);if(o){this.p.hp=Math.min(this.p.hp,this.st.maxHp);this.p.mp=Math.min(this.p.mp,this.st.maxMp);}},
 // zones are generated from scratch on every entry
 enter(id,from){const z=ZONES[id],p=this.p;p.chap=z.act;const lvl=z.town?1:clamp(p.lvl,...z.lv[p.diff]);for(let i=0;i<12;i++){this.w=new World(id,lvl);if(this.w.sound)break;}this.ents=[];this.projs=[];this.fx=[];this.parts=[];this.drops=[];this.texts=[];this.areas=[];this.boss=null;p.path=null;p.act=null;p.whirl=null;p.goal=null;p.dashing=null;
  let s=this.w.spawn;if(from&&!z.town){const e=this.w.exits.find(e=>e.to===from&&!e.back);if(e&&this.w.bossAt){s={x:this.w.bossAt.x,y:this.w.bossAt.y};for(let i=0;i<30&&!this.w.free(s.x,s.y,.3);i++){s.x+=rnd(-.8,.8);s.y+=rnd(-.8,.8);}}}if(z.town&&from&&!ZONES[from].town)s=this.w.gateIn;
  s=this.w.open(s.x,s.y);p.x=s.x;p.y=s.y;for(const e of this.w.exits)e.hush=dist(e,p)<e.r;p.inv=1.5;if(!z.town){const zs=p.zones[p.diff];if(!zs.includes(id))zs.push(id);this.populate(s);}this.w.flowFrom(p.x,p.y);this.lock=.5;this.fade=1;UI.zone(z.name,z.town?z.sub:`${this.diff.name}, monster level ${lvl}`);Snd.music(z.mood);Snd.play(z.town?'bell':'portal');UI.closeAll();this.save();UI.miniReset();},
 populate(s0){const w=this.w,z=w.z;const far=s=>Math.hypot(s.x-s0.x,s.y-s0.y)>9;const sp=w.spawns.filter(far).sort((a,b)=>(b.spot||0)-(a.spot||0)||Math.random()-.5);const used=[];let n=0,el=0;for(const s of sp){if(n>=z.packs)break;if(used.some(u=>Math.hypot(u.x-s.x,u.y-s.y)<4.6))continue;used.push(s);n++;const k=pick(z.mobs),k2=pick(z.mobs),elite=el<4&&Math.random()<.24;if(elite)el++;const c=elite?irnd(3,4):irnd(3,5);for(let i=0;i<c;i++){const kk=ENEMY[k].heavy&&i>1?pick(z.mobs.filter(m=>!ENEMY[m].heavy)):i<c-1?k:k2;this.spawn(kk,s.x+rnd(-1.5,1.5),s.y+rnd(-1.5,1.5),w.lvl);}if(elite)this.spawn(k,s.x,s.y,w.lvl+1,{elite:pick(Object.keys(ELITE)),name:pick(ELITE_NAMES)});}
  const[c,nm]=z.champ,b=w.bossAt;if(b&&Math.hypot(b.x-s0.x,b.y-s0.y)>5){if(ENEMY[c].boss){this.boss=this.spawn(c,b.x,b.y,w.lvl+1,{});}else{const e=this.spawn(c,b.x,b.y,w.lvl+2,{elite:pick(['molten','storm','vampiric','stone']),name:nm,champ:1});for(let i=0;i<4;i++)this.spawn(pick(z.mobs),b.x+rnd(-2,2),b.y+rnd(-2,2),w.lvl);}}},
 spawn(k,x,y,lvl,o={}){const d=ENEMY[k],w=this.w;for(let i=0;i<24&&!w.free(x,y,.3);i++){x+=rnd(-.7,.7);y+=rnd(-.7,.7);}if(!w.free(x,y,.22))return null;const D=this.diff;const m=o.champ?7:o.elite?3.2:1,dm=o.champ?1.5:o.elite?1.3:1;const e={k,d,x,y,lvl,hp:G.eHp(lvl)*d.hp*m*(d.boss?Math.sqrt(D.hp):D.hp)*rnd(.92,1.08),dmg:G.eDmg(lvl)*d.dmg*dm*D.dmg*(d.boss?D.boss:1),r:d.r*(o.elite?1.15:1),sc:o.champ?1.38:o.elite?1.2:1,an:'idle',at:rnd(4),dir:irnd(0,7),state:'idle',cd:rnd(1),stun:0,slow:0,burn:0,burnD:0,curse:0,hit:0,kx:0,ky:0,home:{x,y},...o};e.max=e.hp;if(o.elite)e.fullname=(o.champ?o.name:`${o.name}`),e.sub=`${ELITE[o.elite].n} ${d.name}`;this.ents.push(e);return e;},
 // ------------------------------------------------------------ combat maths
 rollHit(mult,el){const s=this.st,R=s.rank;let d=rnd(s.dmin,s.dmax)*mult*(1+s.dmg/100);if(el!=='basic')d*=1+s.spell/100;if(el==='fire')d*=1+.09*R('flame');if(el==='storm')d*=1+.10*R('storm');const c=Math.random()*100<s.crit;if(c)d*=1+s.critD/100;return{d,c};},
 strike(e,mult,el,o={}){if(!e||e.dead)return;const{d:d0,c}=this.rollHit(mult,el),s=this.st,p=this.p,R=s.rank;let d=d0;if(e.curse>0)d*=1+e.curseA;if(e.elite==='stone')d*=.68;this.damage(e,d,c,el);
  if(s.leech&&!e.dead||s.leech)this.heal(d*s.leech/100,true);
  const a=o.from?Math.atan2(e.y-o.from.y,e.x-o.from.x):Math.atan2(e.y-p.y,e.x-p.x);const kb=(o.kb??.9)*(e.d.boss?0:e.d.heavy||e.champ?.35:1);e.kx+=Math.cos(a)*kb*5;e.ky+=Math.sin(a)*kb*5;
  if(el==='cold')e.slow=Math.max(e.slow,2.4);if(o.stun)this.stun(e,o.stun);if(el==='fire'&&R('flame')){e.burn=3;e.burnD=Math.max(e.burnD,d0*.08*R('flame'));}if(o.burn){e.burn=Math.max(e.burn,3);e.burnD=Math.max(e.burnD,d0*o.burn);}
  if(el==='storm'&&Math.random()<.05*R('storm'))this.stun(e,1);
  if(c&&s.pw.zap&&!o.noproc&&Math.random()<.5){this.boltFx(e.x,e.y);this.areaHit(e.x,e.y,1.1,.7,'storm',{noproc:1});Snd.play('zap');}
  if(e.state==='idle')this.alert(e);if(!e.dead&&!e.d.heavy&&!e.elite&&e.state==='attack'&&Math.random()<.3&&d>e.max*.18){e.state='chase';e.cd=.3;}},
 stun(e,t){if(e.d.boss)t*=.2;else if(e.champ)t*=.5;e.stun=Math.max(e.stun,t);},
 damage(e,d,c,el){e.hp-=d;e.hit=.13;e.lastHit=this.t;this.text(e.x,e.y,e.d.h*e.sc+4,Math.round(d),c?'#ffd23e':el==='fire'?'#ff9a4d':el==='cold'?'#9adcff':el==='storm'?'#a9bcff':el==='grave'?'#a8e6b0':el==='burn'?'#ff8a3a':'#f1e9dc',c?1.5:el==='burn'?.75:1);if(e.d.bl&&el!=='burn')this.blood(e,c?9:5);else if(el!=='burn')this.sparks(e.x,e.y,.6,'225,210,180',5,2);if(el!=='burn')Snd.play(c?'crit':e.d.snd==='bone'?'bone':'hit');if(c)this.shake=Math.max(this.shake,3);if(e.hp<=0)this.kill(e);},
 kill(e){if(e.dead)return;e.dead=.001;e.an='death';e.at=0;const p=this.p,s=this.st;p.kills++;Snd.play(e.d.snd);const mul=(e.champ?9:e.elite?4:1)*(e.d.boss?1:1);const lv=clamp(1-(p.lvl-e.lvl-3)*.14,.1,1);this.gainXp(Math.round(G.xp(e.lvl)*e.d.xp*mul*lv*this.diff.xp));const r=s.rank('death');if(r){this.heal(s.maxHp*.012*r);p.mp=Math.min(s.maxMp,p.mp+s.maxMp*.012*r);}
  if(e.d.bl)this.decal('blood',e.x,e.y,rnd(.6,1.05)*e.sc);if(s.pw.explode&&Math.random()<.6){this.boom(e.x,e.y,1.5);setTimeout(()=>{if(this.running)this.areaHit(e.x,e.y,1.7,.9,'fire',{noproc:1});},60);}if(e.elite==='molten')this.hazard({x:e.x,y:e.y,r:1.9,delay:.85,dmg:e.dmg*1.6,col:'255,110,30',boom:1});this.loot(e);if(e.d.boss)this.victory(e);else if(e.champ){UI.toast(`${e.name} has fallen`);this.shake=9;}},
 gainXp(x){const p=this.p;if(p.lvl>=MAX_LEVEL)return;p.xp+=x;while(p.lvl<MAX_LEVEL&&p.xp>=G.xpNeed(p.lvl)){p.xp-=G.xpNeed(p.lvl);p.lvl++;p.pts++;this.recalc();p.hp=this.st.maxHp;p.mp=this.st.maxMp;Snd.play('level');UI.toast(`Level ${p.lvl}`,`You have a talent point to spend. Press ${Keys.label('skills')}.`);this.fx.push({t:'level',x:p.x,y:p.y,l:1.6,a:0});UI.dirty=true;}if(p.lvl>=MAX_LEVEL)p.xp=0;},
 heal(v,quiet){const p=this.p;if(p.dead||v<=0)return;const o=p.hp;p.hp=Math.min(this.st.maxHp,p.hp+v);if(!quiet&&p.hp-o>2)this.text(p.x,p.y,120,'+'+Math.round(p.hp-o),'#7fe08a',.95);},
 hurt(d,src){const p=this.p,s=this.st;if(p.dead||p.inv>0||p.dashing)return;d*=(1-s.redNow)*rnd(.88,1.12);p.hp-=d;p.hit=.16;this.text(p.x,p.y,122,Math.round(d),'#ff5a4d',1);this.blood(p,4);Snd.play('hurt');if(d>s.maxHp*.12)this.shake=Math.max(this.shake,6);if(src&&!src.dead){if(s.thorns)this.damage(src,s.thorns*(1+s.dmg/200),false,'thorn');if(s.pw.chill)src.slow=2.5;if(src.elite==='vampiric')src.hp=Math.min(src.max,src.hp+d*2.5);if(src.elite==='rime')p.slow=1.4;}if(p.hp<=0)this.die();},
 die(){const p=this.p;p.hp=0;p.dead=.001;p.an='death';p.at=0;p.path=null;p.act=null;p.whirl=null;p.deaths++;p.lost=Math.floor(p.gold*.1);p.gold-=p.lost;Snd.play('die');setTimeout(()=>UI.death(p.lost),1700);},
 respawn(){const p=this.p;p.dead=0;p.an='idle';p.hp=this.st.maxHp;p.mp=this.st.maxMp;this.enter(this.home);},
 victory(e){const p=this.p;this.shake=22;p.won++;const act=this.w.z.act,bit=1<<act,info={act,first:!(p.bossDone[p.diff]&bit)};if(info.first){p.bossDone[p.diff]|=bit;p.pts++;}if(act<ACTS.length-1){if(p.acts[p.diff]<=act){p.acts[p.diff]=act+1;info.nextAct=1;}}else if(p.diff+1<DIFFS.length&&p.maxDiff<=p.diff){p.maxDiff=p.diff+1;info.nextDiff=1;}this.hazards=[];for(const o of this.ents)if(!o.dead&&o!==e){o.hp=0;this.kill(o);}for(let i=0;i<7;i++)setTimeout(()=>{if(this.running){this.boom(e.x+rnd(-2,2),e.y+rnd(-2,2),1.6);Snd.play('boom');}},i*260);Snd.play('bell');setTimeout(()=>UI.victory(info),4200);UI.dirty=true;},
 // ------------------------------------------------------------ loot
 loot(e){const s=this.st,B=e.d.boss,C=e.champ;const g=Math.round(G.gold(e.lvl)*rnd(.6,1.5)*(1+s.gf/100));if(B||C||Math.random()<.52){for(let i=0;i<(B?9:C?4:e.elite?2:1);i++)this.drop({gold:Math.round(g*rnd(.7,1.3))},e.x,e.y);}
  let n=B?7:C?3:e.elite?irnd(1,2):Math.random()<.17?1:0;for(let i=0;i<n;i++){let r=rollRarity(s.mf+this.diff.mf,B?6:C?3.5:e.elite?1.6:0);if(B&&i===0)r=3;if((B||C)&&i<3)r=Math.max(r,2);if(e.elite&&!C&&i===0)r=Math.max(r,1);this.drop({item:makeItem(e.lvl+(C||B?1:0),r)},e.x,e.y);}
  if(Math.random()<(e.elite?.5:.13))this.drop({pot:Math.random()<.6?'hp':'mp'},e.x,e.y);},
 drop(o,x,y){let X=x,Y=y;for(let i=0;i<12;i++){const a=rnd(TAU),r=rnd(.35,1.3);if(this.w.free(x+Math.cos(a)*r,y+Math.sin(a)*r,.2)){X=x+Math.cos(a)*r;Y=y+Math.sin(a)*r;break;}}this.drops.push({...o,x0:x,y0:y,x:X,y:Y,t:0});const r=o.item?o.item.r:-1;if(r>=2)setTimeout(()=>Snd.play('rare'),250);else if(o.item)Snd.play('drop');},
 take(d){const p=this.p;if(d.gone)return true;if(d.gold){p.gold+=d.gold;Snd.play('gold');this.text(d.x,d.y,40,`+${d.gold} gold`,'#e9c65a',.85);}else if(d.pot){if(p.pot[d.pot]>=15)return false;p.pot[d.pot]++;Snd.play('drink');}else{const i=p.bag.indexOf(null);if(i<0){UI.warn('Your bag is full');return false;}p.bag[i]=d.item;d.item.isNew=1;Snd.play('equip');}d.gone=1;UI.dirty=true;return true;},
 drink(k){const p=this.p,s=this.st;if(p.dead)return;if(!p.pot[k]){UI.warn(k==='hp'?'No life potions left':'No mana potions left');Snd.play('deny');return;}if((p.cds['pot'+k]||0)>0)return;if(k==='hp'?p.hp>=s.maxHp:p.mp>=s.maxMp)return;p.pot[k]--;p.cds['pot'+k]=k==='hp'?6:3;if(k==='hp')p.regen={t:2,v:s.maxHp*.5/2};else p.regenM={t:2,v:s.maxMp*.55/2};Snd.play('drink');UI.dirty=true;},
 // ------------------------------------------------------------ fx helpers
 text(x,y,z,s,c,k=1){if(this.texts.length>70)this.texts.shift();this.texts.push({x,y,z,s,c,k,t:0,vx:rnd(-14,14)});},
 blood(e,n){for(let i=0;i<n;i++)this.parts.push({x:e.x,y:e.y,z:rnd(35,75),vx:rnd(-1.6,1.6),vy:rnd(-1.6,1.6),vz:rnd(20,130),g:380,l:rnd(.35,.7),c:'120,8,8',r:rnd(1.6,3.6),bl:1});},
 sparks(x,y,z,c,n,sp=2,o={}){for(let i=0;i<n;i++)this.parts.push({x,y,z:z*60+rnd(-10,10),vx:rnd(-sp,sp),vy:rnd(-sp,sp),vz:rnd(10,110),g:o.g??240,l:rnd(.25,.65)*(o.l||1),c,r:rnd(2,5)*(o.r||1),add:1});},
 decal(k,x,y,s){const w=this.w;w.decals.push({i:ATLAS.fx.a.blood[0]+irnd(0,4),x,y,s,t:0});if(w.decals.length>90)w.decals.shift();},
 boom(x,y,s=1,col){this.fx.push({t:'boom',x,y,l:.55,a:0,s});this.sparks(x,y,.4,'255,150,60',10,3.4);Snd.play('boom');this.shake=Math.max(this.shake,3+s*1.6);},
 boltFx(x,y){this.fx.push({t:'bolt',x,y,l:.28,a:0,seed:Math.random()*99});this.sparks(x,y,.15,'150,190,255',9,2.8);},
 hazard(h){h.t=0;this.areas.push(h);return h;},
 near(x,y,r){return this.ents.filter(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<r+e.r);},
 areaHit(x,y,r,m,el,o={}){const l=this.near(x,y,r);for(const e of l)this.strike(e,m,el,{from:{x,y},...o});return l;},
 // ------------------------------------------------------------ player abilities
 aim(){const p=this.p;return Math.atan2(this.mouse.wy-p.y,this.mouse.wx-p.x);},
 canCast(id,quiet){const p=this.p,k=SKILLS[id];if(p.dead||p.whirl||p.dashing)return false;if((p.cds[id]||0)>0){return false;}if(p.mp<k.mp){if(!quiet&&this.t-(this.nm||0)>1.2){this.nm=this.t;UI.warn('Not enough mana');Snd.play('deny');}return false;}return true;},
 use(id,opt={}){const p=this.p,s=this.st;if(p.act||!this.canCast(id))return false;const k=SKILLS[id];if(!k.base&&!s.rank(id))return false;const a=opt.a??this.aim();const mx=this.mouse.wx,my=this.mouse.wy;p.path=null;if(!(p.goal&&p.goal.k==='mob')||id==='dash'||id==='leap')p.goal=null; // spells do not interrupt auto-attack
  p.dir=dirOf(a);p.mp-=k.mp;if(k.cd)p.cds[id]=(id==='dash'?4.5-.4*s.rank('dash'):k.cd)*(1-s.cdr/100);
  const melee=id==='slash'?!s.rg:['cleave','leap','whirl'].includes(id);const dur=id==='slash'||id==='cleave'?.62/s.aspd:Math.max(.26,.46/Math.sqrt(s.aspd));
  if(id==='dash'){this.doSkill(id,a,mx,my);return true;}
  p.act={id,a,mx,my,t:0,dur,hit:melee?.48:.55,done:false,tgt:opt.tgt};p.an=melee?'attack':'cast';p.at=0;if(melee)Snd.play('swing');return true;},
 clampTo(x,y,max){const p=this.p,d=Math.hypot(x-p.x,y-p.y);if(d<=max)return{x,y};return{x:p.x+(x-p.x)/d*max,y:p.y+(y-p.y)/d*max};},
 doSkill(id,a,mx,my){const p=this.p,s=this.st,r=s.rank(id),k=SKILLS[id],m=k.m?k.m(r):1,ca=Math.cos(a),sa=Math.sin(a);
  const arc=(R,half,mult,el,o)=>{let n=0;for(const e of this.near(p.x,p.y,R)){if(dist(e,p)<.75||angDiff(Math.atan2(e.y-p.y,e.x-p.x),a)<half){this.strike(e,mult,el,o);n++;}}return n;};
  switch(id){
  case'slash':if(s.rg){this.shot({x:p.x+ca*.5,y:p.y+sa*.5,a,sp:12,l:.85,r:.32,m:.9,el:'basic',c:'190,120,255',k:'orb',mana:1});Snd.play('shoot');}else{this.fx.push({t:'arc',x:p.x,y:p.y,a,l:.2,a0:.95,R:1.5,c:'235,225,210',a:a,q:0});if(arc(1.5,.95,1,'basic',{kb:.7}))p.mp=Math.min(s.maxMp,p.mp+3);this.smash(p.x+ca,p.y+sa,1);}break;
  case'cleave':this.fx.push({t:'arc',x:p.x,y:p.y,a,l:.26,a0:1.35,R:2.15,c:'255,70,45',big:1});arc(2.15,1.35,m,'phys',{kb:1.3});this.smash(p.x+ca,p.y+sa,1.6);break;
  case'leap':{const q=this.landing(mx,my,6.2);p.dashing={x0:p.x,y0:p.y,x1:q.x,y1:q.y,t:0,d:.42,leap:1,m};break;}
  case'warcry':p.buff=10;p.buffR=r;this.recalc();this.fx.push({t:'ring',x:p.x,y:p.y,l:.6,R:5,c:'255,120,60'});for(const e of this.near(p.x,p.y,4.5)){const b=Math.atan2(e.y-p.y,e.x-p.x);if(!e.d.boss){e.kx+=Math.cos(b)*9;e.ky+=Math.sin(b)*9;}this.stun(e,.7);}this.shake=8;Snd.play('roar');break;
  case'whirl':p.whirl={t:0,d:1.6,n:0,m};break;
  case'fire':this.shot({x:p.x+ca*.5,y:p.y+sa*.5,a,sp:10.5,l:1.1,r:.34,m,el:'fire',c:'255,130,40',k:'fire',ex:1.35});Snd.play('fire');break;
  case'flamewave':for(let i=0;i<5;i++)for(let j=-3;j<=3;j++){const b=a+j*.17,d=.9+i*.85;this.fx.push({t:'flame',x:p.x+Math.cos(b)*d,y:p.y+Math.sin(b)*d,l:.6,dl:i*.075,s:.75+i*.12});}for(const e of this.near(p.x,p.y,4.7))if(angDiff(Math.atan2(e.y-p.y,e.x-p.x),a)<.62&&this.w.los(p.x,p.y,e.x,e.y))this.strike(e,m,'fire',{burn:.12});Snd.play('fire');break;
  case'bolt':{const q=this.clampTo(mx,my,9);this.boltFx(q.x,q.y);this.areaHit(q.x,q.y,1.2,m,'storm');Snd.play('thunder');this.shake=Math.max(this.shake,5);break;}
  case'chain':{let c=null,b=1e9;for(const e of this.near(p.x,p.y,8)){const an=angDiff(Math.atan2(e.y-p.y,e.x-p.x),a);const sc=dist(e,p)*.5+an*6;if(an<.75&&sc<b&&this.w.los(p.x,p.y,e.x,e.y)){b=sc;c=e;}}Snd.play('zap');let px=p.x+ca*.4,py=p.y+sa*.4;if(!c){this.fx.push({t:'zap',x:px,y:py,x1:p.x+ca*4,y1:p.y+sa*4,l:.22});break;}const hit=new Set();let mult=m;for(let i=0;i<3+r&&c;i++){this.fx.push({t:'zap',x:px,y:py,x1:c.x,y1:c.y,l:.3});hit.add(c);px=c.x;py=c.y;this.strike(c,mult,'storm',{kb:.3});mult*=.9;c=null;let bd=4;for(const e of this.near(px,py,4)){const d=Math.hypot(e.x-px,e.y-py);if(!hit.has(e)&&d<bd){bd=d;c=e;}}}break;}
  case'meteor':{const q=this.clampTo(mx,my,9);this.hazard({x:q.x,y:q.y,r:2.5,delay:.85,own:1,m,col:'255,120,40',meteor:1});Snd.play('fire');break;}
  case'spear':this.shot({x:p.x+ca*.5,y:p.y+sa*.5,a,sp:14,l:.75,r:.42,m,el:'grave',c:'190,240,190',k:'spear',pierce:1});Snd.play('shoot');Snd.play('bone');break;
  case'ice':{const n=3+Math.floor(r/2);for(let i=0;i<n;i++)this.shot({x:p.x+ca*.5,y:p.y+sa*.5,a:a+(i-(n-1)/2)*.14,sp:12.5,l:.75,r:.28,m,el:'cold',c:'150,215,255',k:'ice'});Snd.play('ice');break;}
  case'nova':this.fx.push({t:'nova',x:p.x,y:p.y,l:.7,R:3.4});for(const e of this.areaHit(p.x,p.y,3.4,m,'cold'))this.stun(e,1.2+.2*r),e.frozen=1;Snd.play('ice');Snd.play('boom');break;
  case'dash':{const q=this.landing(mx,my,5.6);this.fx.push({t:'shade',x:p.x,y:p.y,l:.45,f:frameOf('hero'+s.look,'walk',p.dir,.3),sh:'hero'+s.look});for(let i=0;i<14;i++)this.parts.push({x:lerp(p.x,q.x,i/14),y:lerp(p.y,q.y,i/14),z:rnd(20,80),vx:rnd(-.3,.3),vy:rnd(-.3,.3),vz:rnd(5,40),g:0,l:rnd(.3,.7),c:'70,110,220',r:rnd(4,10),add:1});p.x=q.x;p.y=q.y;p.inv=.3;p.path=null;Snd.play('dark');break;}
  case'drain':{const q=this.clampTo(mx,my,7);const l=this.near(q.x,q.y,1.7).slice(0,5);Snd.play('dark');this.fx.push({t:'ring',x:q.x,y:q.y,l:.4,R:1.7,c:'200,20,40'});for(const e of l){const h=e.hp;this.strike(e,m,'grave',{kb:0});this.heal(Math.min(h,Math.max(0,h-e.hp))*.34);for(let i=0;i<10;i++)this.fx.push({t:'soul',x:e.x,y:e.y,l:.5+i*.03,dl:i*.03,o:rnd(-.6,.6),c:'220,25,45'});}break;}
  case'curse':{const q=this.clampTo(mx,my,8);this.fx.push({t:'curse',x:q.x,y:q.y,l:1.2,R:2.7});for(const e of this.near(q.x,q.y,2.7)){e.curse=6;e.curseA=.2+.07*r;e.slow=Math.max(e.slow,6);e.burn=Math.max(e.burn,6);e.burnD=Math.max(e.burnD,(s.dmin+s.dmax)/2*(1+s.dmg/100)*(1+s.spell/100)*m);this.alert(e);}Snd.play('dark');break;}
  }},
 landing(x,y,max){const p=this.p,q=this.clampTo(x,y,max);let bx=p.x,by=p.y;for(let i=20;i>0;i--){const X=lerp(p.x,q.x,i/20),Y=lerp(p.y,q.y,i/20);if(this.w.free(X,Y,.24)&&this.w.reached(X,Y)&&this.w.roomy(X,Y)){bx=X;by=Y;break;}}return{x:bx,y:by};},
 smash(){},
 shot(o){this.projs.push({t:0,hits:new Set(),z:48,...o,vx:Math.cos(o.a)*o.sp,vy:Math.sin(o.a)*o.sp});},
 // ------------------------------------------------------------ update
 update(dt){this.t+=dt;const p=this.p,s=this.st,w=this.w;if(this.fade>0)this.fade=Math.max(0,this.fade-dt*1.6);this.shake=Math.max(0,this.shake-dt*26);p.time+=dt;
  for(const k in p.cds)if(p.cds[k]>0)p.cds[k]-=dt;p.hit=Math.max(0,p.hit-dt);p.inv=Math.max(0,p.inv-dt);p.slow=Math.max(0,(p.slow||0)-dt);if(p.buff>0){p.buff-=dt;if(p.buff<=0){p.buff=0;this.recalc();}}
  if(!p.dead){p.hp=Math.min(s.maxHp,p.hp+s.hpRegen*dt*(w.z.town?12:1));p.mp=Math.min(s.maxMp,p.mp+s.mpRegen*dt*(w.z.town?6:1));for(const[k,m,q]of[['regen','maxHp','hp'],['regenM','maxMp','mp']])if(p[k]){p[q]=Math.min(s[m],p[q]+p[k].v*dt);p[k].t-=dt;if(p[k].t<=0)p[k]=null;}}
  this.updatePlayer(dt);this.flowT-=dt;if(this.flowT<=0&&!w.z.town){this.flowT=.25;w.flowFrom(p.x,p.y,64);}
  for(const e of this.ents)this.updateEnemy(e,dt);this.ents=this.ents.filter(e=>!e.dead||e.dead<14);
  // separation
  const act=this.ents.filter(e=>!e.dead&&Math.abs(e.x-p.x)<14&&Math.abs(e.y-p.y)<14);for(let i=0;i<act.length;i++){const a=act[i];for(let j=i+1;j<act.length;j++){const b=act[j],dx=b.x-a.x,dy=b.y-a.y,R=(a.r+b.r)*.95,d=dx*dx+dy*dy;if(d<R*R&&d>1e-6){const l=Math.sqrt(d),q=(R-l)/l*.25;this.shift(a,-dx*q*(b.d.heavy?1.6:1),-dy*q*(b.d.heavy?1.6:1));this.shift(b,dx*q*(a.d.heavy?1.6:1),dy*q*(a.d.heavy?1.6:1));}}}
  this.updateProj(dt);this.updateAreas(dt);
  for(const f of this.fx){if(f.dl>0){f.dl-=dt;continue;}f.t0=(f.t0||0)+dt;}this.fx=this.fx.filter(f=>(f.t0||0)<f.l);
  for(const q of this.parts){q.l-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vz-=q.g*dt;if(q.z<0){q.z=0;q.vx*=.5;q.vy*=.5;q.vz=0;}}this.parts=this.parts.filter(q=>q.l>0);if(this.parts.length>700)this.parts.splice(0,this.parts.length-700);
  for(const q of this.texts)q.t+=dt;this.texts=this.texts.filter(q=>q.t<.95);for(const d of this.drops){d.t+=dt;if(d.t>.45&&(d.gold||d.pot)&&!p.dead&&dist(d,p)<1.35)this.take(d);}this.drops=this.drops.filter(d=>!d.gone);
  // exploration
  const R=9;for(let y=Math.max(0,Math.floor(p.y-R));y<Math.min(w.H,p.y+R);y++)for(let x=Math.max(0,Math.floor(p.x-R));x<Math.min(w.W,p.x+R);x++)if((x-p.x)**2+(y-p.y)**2<R*R)w.seen[y*w.W+x]=1;
  if(this.lock>0)this.lock-=dt;else if(!p.dead&&!p.dashing)for(const e of w.exits)if(dist(e,p)>=e.r)e.hush=0;else if(!e.hush){this.enter(e.to,w.id);return;}
  if(this.town){this.town.t+=dt;if(p.path||p.act||p.dead||p.hit>0){this.town=null;}else if(this.town.t>1.6){this.town=null;this.enter(this.home);return;}}
  if((this.sv=(this.sv||0)+dt)>12){this.sv=0;this.save();}},
 shift(e,dx,dy){const w=this.w,r=Math.min(.24,e.r);if(w.free(e.x+dx,e.y,r))e.x+=dx;if(w.free(e.x,e.y+dy,r))e.y+=dy;},
 updatePlayer(dt){const p=this.p,s=this.st,w=this.w,m=this.mouse;if(p.dead){p.dead+=dt;p.at+=dt;return;}
  if(p.dashing){const d=p.dashing;d.t+=dt;const q=Math.min(1,d.t/d.d);p.x=lerp(d.x0,d.x1,q);p.y=lerp(d.y0,d.y1,q);p.z=Math.sin(q*Math.PI)*95;p.an='attack';p.at=q*.6;if(q>=1){p.z=0;p.dashing=null;this.fx.push({t:'ring',x:p.x,y:p.y,l:.45,R:2.5,c:'255,190,120'});this.fx.push({t:'dust',x:p.x,y:p.y,l:.8});this.areaHit(p.x,p.y,2.4,d.m,'phys',{stun:.8,kb:1.4});this.shake=10;Snd.play('boom');}return;}
  if(p.whirl){const h=p.whirl;h.t+=dt;h.spin=(h.spin||0)+dt*22;p.dir=((Math.floor(h.spin)%8)+8)%8;p.an='attack';p.at=.58;const a=this.aim();if(Math.hypot(m.wx-p.x,m.wy-p.y)>.4)this.shift({get x(){return p.x;},set x(v){p.x=v;},get y(){return p.y;},set y(v){p.y=v;},r:.24},Math.cos(a)*s.speed*1.05*dt,Math.sin(a)*s.speed*1.05*dt);if(h.t>h.n*.2){h.n++;this.areaHit(p.x,p.y,1.95,h.m,'phys',{kb:.35});Snd.play('swing');this.fx.push({t:'arc',x:p.x,y:p.y,a:h.spin*.8,l:.24,a0:2.4,R:1.95,c:'255,90,60',big:1});}if(h.t>=h.d){p.whirl=null;p.an='idle';}return;}
  if(p.act){const a=p.act;a.t+=dt;p.at=Math.min(.999,a.t/a.dur);if(!a.done&&p.at>=a.hit){a.done=true;this.doSkill(a.id,a.a,a.mx,a.my);}if(a.t>=a.dur){p.act=null;p.an='idle';p.at=0;}else return;if(p.dashing||p.whirl)return;}
  // held inputs
  if(!UI.blocking()){for(const b of UI.heldSkills()){if(b&&this.canCast(b,true)&&this.use(b))return;}}
  if(m.l){if(!m.ui&&(p.rep=(p.rep||0)-dt)<=0){p.rep=.09;this.moveTo(m.wx,m.wy);}} // left held: walk, never attack
  else if(m.r&&!(p.goal&&p.goal.k==='mob')){if(this.attackAt()==='swing')return;} // right held: keep attacking
  const g=p.goal;if(g){if(g.k==='mob'){if(g.e.dead){p.goal=null;p.path=null;}else{const R=s.rg?7.5:1.25+g.e.r;if(dist(p,g.e)<R&&(!s.rg||w.los(p.x,p.y,g.e.x,g.e.y))){p.path=null;this.use('slash',{a:Math.atan2(g.e.y-p.y,g.e.x-p.x),tgt:g.e});p.goal=g;return;}if((p.rep=(p.rep||0)-dt)<=0){p.rep=.2;p.path=w.path(p.x,p.y,g.e.x,g.e.y);}}}
   else if(g.k!=='move'){const o=g.o,R=g.k==='npc'?1.5:g.k==='way'?1.9:1.0;if(dist(p,o)<R||(!p.path&&dist(p,o)<R+1.2)){p.path=null;p.goal=null;p.dir=dirOf(Math.atan2(o.y-p.y,o.x-p.x));this.interact(g);}else if(!p.path)p.goal=null;}}
  if(p.path&&p.path.length){let mv=s.speed*(p.slow>0?.6:1)*dt;while(mv>0&&p.path.length){const q=p.path[0],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d<.02){p.path.shift();continue;}const st=Math.min(mv,d);const ox=p.x,oy=p.y;this.shift(p2(p),dx/d*st,dy/d*st);p.dir=dirOf(Math.atan2(dy,dx));mv-=st;if(Math.hypot(p.x-ox,p.y-oy)<st*.25){p.stuck=(p.stuck||0)+1;if(p.stuck>8){p.path=null;p.stuck=0;break;}break;}else p.stuck=0;if(d<=st+.02)p.path.shift();}
   if(p.path&&!p.path.length)p.path=null;if(p.an!=='walk'){p.an='walk';p.at=0;}p.at=(p.at+dt*s.speed/3.85*1.45)%1;}
  else{if(p.goal&&p.goal.k==='move')p.goal=null;if(p.an!=='idle'){p.an='idle';p.at=0;}p.at=(p.at+dt*.45)%1;}},
 moveTo(x,y){const p=this.p,q=this.w.path(p.x,p.y,x,y);if(q){p.path=q;p.goal={k:'move'};if(!this.mark||this.t-this.mark.t>.4||Math.hypot(this.mark.x-x,this.mark.y-y)>.6)this.mark={x,y,t:this.t};}},
 interact(g){if(g.k==='drop')this.take(g.o);if(g.k==='npc')UI.openNpc(g.o);if(g.k==='way')UI.openWay();if(g.k==='chest'){const c=g.o;if(c.open)return;c.open=1;Snd.play('equip');const lv=this.w.lvl,mf=this.st.mf+this.diff.mf;for(let i=0;i<irnd(1,3);i++)this.drop({item:makeItem(lv,rollRarity(mf,.9))},c.x+.4,c.y+.4);for(let i=0;i<3;i++)this.drop({gold:Math.round(G.gold(lv)*rnd(1,2.4))},c.x+.4,c.y+.4);if(Math.random()<.6)this.drop({pot:pick(['hp','mp'])},c.x+.4,c.y+.4);}},
 // left click: walk there, or walk over and use a person, chest, waystone or dropped item. Enemies are ignored.
 click(){const m=this.mouse,h=m.use,p=this.p;if(p.dead)return;if(h){p.goal={k:h.kind,o:h.o};if(dist(p,h.o)>1)p.path=this.w.path(p.x,p.y,h.o.x,h.o.y);}else{p.goal=null;p.rep=.09;this.moveTo(m.wx,m.wy);}},
 // right click: chase and auto-attack the enemy at the cursor until it dies or the player moves. With no enemy there, or with the attack-in-place key held, swing on the spot.
 attackAt(){const m=this.mouse,p=this.p;if(p.dead)return;let e=m.mob&&!m.mob.dead?m.mob:null;if(!e){let b=.9;for(const q of this.ents)if(!q.dead){const d=Math.hypot(q.x-m.wx,q.y-m.wy);if(d<b){b=d;e=q;}}}if(e&&!this.keys.stand){p.goal={k:'mob',e};p.path=null;p.rep=0;return'chase';}p.goal=null;p.path=null;return this.use('slash')?'swing':null;},
 alert(e){if(e.state==='idle'){e.state='chase';for(const o of this.ents)if(o.state==='idle'&&!o.dead&&dist(o,e)<4.2)o.state='chase';if(e.elite||e.d.boss)Snd.play(e.d.boss?'roar':'growl');}},
 updateEnemy(e,dt){const p=this.p,w=this.w,d=e.d;if(e.dead){e.dead+=dt;e.at+=dt;return;}const D=dist(e,p);if(D>24)return;
  e.hit=Math.max(0,e.hit-dt);if(e.kx||e.ky){this.shift(e,e.kx*dt,e.ky*dt);const f=Math.exp(-dt*9);e.kx*=f;e.ky*=f;if(Math.abs(e.kx)+Math.abs(e.ky)<.05)e.kx=e.ky=0;}
  if(e.burn>0){e.burn-=dt;e.bt=(e.bt||0)+dt;if(e.bt>.5){e.bt=0;this.damage(e,e.burnD*.5,false,'burn');if(e.dead)return;}if(e.burn<=0)e.burnD=0;}e.curse=Math.max(0,e.curse-dt);e.slow=Math.max(0,e.slow-dt);if(e.stun>0){e.stun-=dt;if(e.stun<=0)e.frozen=0;return;}
  const sl=e.slow>0?.55:1,hs=e.elite==='swift'?1.4:1;e.cd-=dt*sl;
  if(e.state==='idle'){e.at=(e.at+dt*.4)%1;e.an='idle';if(!p.dead&&D<(d.boss?8.5:7.2)&&(w.los(e.x,e.y,p.x,p.y)))this.alert(e);else{e.wt=(e.wt||rnd(4))-dt;if(e.wt<0){e.wt=rnd(2,6);e.wa=Math.random()<.5&&!d.boss?Math.atan2(e.home.y-e.y,e.home.x-e.x)+rnd(-1.2,1.2):null;e.wd=rnd(.5,1.3);}if(e.wa!=null&&e.wd>0){e.wd-=dt;this.shift(e,Math.cos(e.wa)*d.sp*.35*dt,Math.sin(e.wa)*d.sp*.35*dt);e.dir=dirOf(e.wa);e.an='walk';e.wk=((e.wk||0)+dt*.7)%1;e.at=e.wk;}}return;}
  if(p.dead){e.state='idle';return;}if(e.state==='attack'){this.enemyAttack(e,dt*sl*hs,D);return;}
  // chase
  const see=w.los(e.x,e.y,p.x,p.y);if(D>17&&!d.boss){e.state='idle';return;}if(d.boss&&this.bossBrain(e,dt,D))return;
  if(D<d.range*(e.elite&&!d.ranged?1.12:1)+(d.ranged?0:.12)&&e.cd<=0&&see){e.state='attack';e.an='attack';e.at=0;e.did=0;e.aa=Math.atan2(p.y-e.y,p.x-e.x);e.dir=dirOf(e.aa);return;}
  let a=null;const direct=see&&w.walkLos(e.x,e.y,p.x,p.y);if(d.ghost||direct)a=Math.atan2(p.y-e.y,p.x-e.x);else a=w.flowDir(e.x,e.y);let sp=d.sp*sl*hs;
  if(d.ranged&&see){if(D<d.keep){a=Math.atan2(e.y-p.y,e.x-p.x)+(e.sd||(e.sd=pick([-.7,.7])));sp*=.75;}else if(D<d.range*.85)a=null;}else if(!d.ranged&&D<d.range*.82)a=null;
  if(a!=null){a+=Math.sin(this.t*1.7+e.home.x*9)*.22*(D>3?1:0);const ox=e.x,oy=e.y;this.shift(e,Math.cos(a)*sp*dt,Math.sin(a)*sp*dt);if(Math.hypot(e.x-ox,e.y-oy)<sp*dt*.3){const f=w.flowDir(e.x,e.y);if(f!=null)this.shift(e,Math.cos(f)*sp*dt,Math.sin(f)*sp*dt);}e.dir=dirOf(a);e.an='walk';e.wk=((e.wk||0)+dt*sp/2.6*1.3)%1;e.at=e.wk;}else{e.dir=dirOf(Math.atan2(p.y-e.y,p.x-e.x));e.an='idle';e.at=(e.at+dt*.5)%1;}},
 enemyAttack(e,dt,D){const p=this.p,d=e.d;e.at+=dt/d.atk;if(!e.did&&e.at>=.5){e.did=1;const a=e.aa;
   if(e.sp==='slam'){const F=BOSS[e.k],x=e.x+Math.cos(a)*1.9,y=e.y+Math.sin(a)*1.9;this.fx.push({t:'ring',x,y,l:.5,R:2.6,c:F.c});this.fx.push({t:'dust',x,y,l:.8});if(F.ice)this.fx.push({t:'nova',x,y,l:.6,R:2.2});Snd.play('boom');this.shake=11;if(Math.hypot(p.x-x,p.y-y)<2.3)this.hurt(e.dmg*1.35,e);for(let i=-F.fan;i<=F.fan;i++)this.eshot(e,a+i*.27,F.shot,6.5,.75);}
   else if(d.ranged==='arrow'){this.eshot(e,Math.atan2(p.y-e.y,p.x-e.x),'arrow',9.5,1);Snd.play('shoot');}
   else if(d.ranged){const b=Math.atan2(p.y-e.y,p.x-e.x);for(const k of e.elite?[-.25,0,.25]:[0])this.eshot(e,b+k,d.ranged,d.ranged==='sun'?6.4:5.6,1);Snd.play({hex:'dark',sun:'fire',frost:'ice'}[d.ranged]);}
   else{Snd.play('swing');if(D<d.range*(e.elite?1.15:1)+.55&&angDiff(Math.atan2(p.y-e.y,p.x-e.x),a)<1.25){this.hurt(e.dmg,e);if(d.poison&&p.hp>0)p.slow=.8;}}
   if(e.elite==='storm')for(let i=0;i<4;i++)this.eshot(e,rnd(TAU),'spark',4.5,.45);}
  if(e.at>=1){e.state='chase';e.cd=d.cd*rnd(.7,1.3);e.an='idle';e.at=0;e.sp=null;}},
 eshot(e,a,k,sp,m){const c={arrow:'230,220,190',hex:'170,70,255',spark:'120,170,255',spear:'255,120,60',sun:'255,165,60',frost:'130,205,255',shard:'150,215,255'}[k];this.projs.push({en:e,x:e.x+Math.cos(a)*e.r,y:e.y+Math.sin(a)*e.r,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,a,t:0,l:k==='spark'?1.2:1.7,r:.3,k,c,dmg:e.dmg*m,z:k==='spark'?20:50,hits:new Set()});},
 bossBrain(e,dt,D){const p=this.p,F=BOSS[e.k],f=e.hp/e.max;e.ph=e.ph||0;if((e.ph===0&&f<.68)||(e.ph===1&&f<.34)){e.ph++;Snd.play('roar');this.shake=14;this.fx.push({t:'ring',x:e.x,y:e.y,l:.8,R:6,c:F.c});UI.toast(F.say[e.ph-1]);const n=4+e.ph*2;for(let i=0;i<n;i++){const a=i/n*TAU,k=F.adds[i%F.adds.length];if(ENEMY[k].heavy&&i>1)continue;const q=this.spawn(k,e.x+Math.cos(a)*3,e.y+Math.sin(a)*3,e.lvl-1);if(q){q.state='chase';this.fx.push(F.ice?{t:'nova',x:q.x,y:q.y,l:.6,R:.9}:{t:'curse',x:q.x,y:q.y,l:.8,R:.9});}}e.cd=.6;}
  // a spiral keeps firing while the boss walks
  if(e.spin>0){e.spin-=dt;e.st=(e.st||0)-dt;if(e.st<=0){e.st=.13;for(let k=0;k<F.arms+(e.ph===2?1:0);k++)this.eshot(e,e.sa+k*TAU/(F.arms+(e.ph===2?1:0)),F.ring,4.4,.6);e.sa+=.23*(e.sdir||1);}}
  e.c1=(e.c1??3)-dt;e.c2=(e.c2??6)-dt;e.c3=(e.c3??9)-dt;
  if(e.c1<=0){e.c1=e.ph===2?3.4:5.5;const n=F.rain+e.ph*2;for(let i=0;i<n;i++)this.hazard({x:p.x+(i?rnd(-3.4,3.4):0),y:p.y+(i?rnd(-3.4,3.4):0),r:F.ice?1.45:1.6,delay:1.05+i*.13,dmg:e.dmg*1.05,col:F.c,meteor:1,ice:F.ice,sand:F.sand});Snd.play(F.ice?'ice':'fire');}
  if(e.c2<=0&&D<9){e.c2=e.ph===2?4.5:7;if(F.arms){e.spin=2.2+e.ph*.5;e.sa=rnd(TAU);e.sdir=pick([-1,1]);e.c2+=2;}else{const n=12+e.ph*4;for(let i=0;i<n;i++)this.eshot(e,i/n*TAU+rnd(.1),F.ring,4.6,.7);}Snd.play(F.ice?'ice':'dark');}
  if(F.burst&&e.c3<=0&&D<6){e.c3=e.ph===2?7:10;this.hazard({x:e.x,y:e.y,r:4.4,delay:1.45,dmg:e.dmg*1.25,col:F.c,meteor:1,ice:F.ice,chill:2.2});e.cd=1.5;Snd.play('growl');}
  if(D<3.6&&e.cd<=0&&Math.random()<.45){e.state='attack';e.sp='slam';e.an='attack';e.at=0;e.did=0;e.aa=Math.atan2(p.y-e.y,p.x-e.x);e.dir=dirOf(e.aa);return true;}return false;},
 updateProj(dt){const p=this.p,w=this.w;for(const q of this.projs){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.t>q.l||w.solid(q.x,q.y)){q.end=1;if(q.ex)this.burst(q);else this.sparks(q.x,q.y,q.z/60,q.c,5,1.6);continue;}
   if(q.k==='fire'&&Math.random()<.8)this.parts.push({x:q.x,y:q.y,z:q.z+rnd(-6,6),vx:rnd(-.4,.4),vy:rnd(-.4,.4),vz:rnd(0,30),g:-30,l:rnd(.2,.45),c:'255,120,40',r:rnd(4,10),add:1});else if((q.k==='hex'||q.k==='orb'||q.k==='ice')&&Math.random()<.5)this.parts.push({x:q.x,y:q.y,z:q.z+rnd(-4,4),vx:0,vy:0,vz:rnd(-10,20),g:0,l:rnd(.2,.4),c:q.c,r:rnd(3,7),add:1});
   if(q.en){if(!p.dead&&Math.hypot(p.x-q.x,p.y-q.y)<q.r+p.r&&!p.dashing){this.hurt(q.dmg,q.en);if(q.k==='frost'||q.k==='shard')p.slow=Math.max(p.slow,1.3);q.end=1;this.sparks(q.x,q.y,q.z/60,q.c,7,2);}}
   else for(const e of this.ents)if(!e.dead&&!q.hits.has(e)&&Math.hypot(e.x-q.x,e.y-q.y)<q.r+e.r){if(q.ex){this.burst(q);q.end=1;break;}q.hits.add(e);this.strike(e,q.m,q.el,{from:{x:q.x-q.vx*.1,y:q.y-q.vy*.1},kb:.6});if(q.mana)p.mp=Math.min(this.st.maxMp,p.mp+3);if(!q.pierce){q.end=1;break;}}}
  this.projs=this.projs.filter(q=>!q.end);},
 burst(q){this.boom(q.x,q.y,1);this.areaHit(q.x,q.y,q.ex,q.m,q.el);},
 updateAreas(dt){const p=this.p;for(const h of this.areas){h.t+=dt;if(!h.on&&h.t>=h.delay){h.on=1;if(h.meteor||h.boom){if(h.ice){this.fx.push({t:'nova',x:h.x,y:h.y,l:.7,R:h.r});Snd.play('ice');this.shake=Math.max(this.shake,5);}else this.boom(h.x,h.y,h.r*.95);if(h.sand)this.fx.push({t:'dust',x:h.x,y:h.y,l:.8});if(h.own){this.areaHit(h.x,h.y,h.r,h.m,'fire',{stun:.6,burn:.1});this.shake=16;h.burnT=3;for(let i=0;i<9;i++){const a=rnd(TAU),r=Math.sqrt(Math.random())*h.r*.85;this.fx.push({t:'flame',x:h.x+Math.cos(a)*r,y:h.y+Math.sin(a)*r,l:3,s:rnd(.6,1)});}}else if(Math.hypot(p.x-h.x,p.y-h.y)<h.r){this.hurt(h.dmg,h.en);if(h.ice)p.slow=Math.max(p.slow,h.chill||1.2);}}}
   if(h.on&&h.burnT>0){h.burnT-=dt;h.bt=(h.bt||0)-dt;if(h.bt<=0){h.bt=.5;for(const e of this.near(h.x,h.y,h.r))this.strike(e,h.m*.09,'fire',{kb:0,noproc:1});}}}this.areas=this.areas.filter(h=>!h.on||h.burnT>0);},
 portal(){if(this.w.z.town||this.p.dead)return;if(this.town)return;this.p.path=null;this.p.goal=null;this.town={t:0};Snd.play('portal');}
};
// collision proxy: the player uses a slightly smaller footprint than monsters
const _pp={get x(){return Game.p.x;},set x(v){Game.p.x=v;},get y(){return Game.p.y;},set y(v){Game.p.y=v;},r:.2};
function p2(){return _pp;}
