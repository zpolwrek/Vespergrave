'use strict';
const BASE=Object.fromEntries(BASES.map(b=>[b.k,b]));
let UID=Date.now()%1e9;
const tierOf=l=>clamp(Math.floor((l-1)/6),0,5);
// q = how well it rolls. AFF_Q is the worst and the best there is, and the next three are the same for damage, armor and the luck in spell levels
const AFF_Q=[.75,1.1],DMG_Q=[.93,1.08],ARM_Q=[.92,1.1],SL_Q=[0,1-1e-9];
function rollAff(id,il,mul=1,q=rnd(...AFF_Q)){const a=AFF[id];let v=(a.a+a.b*il)*q*mul;return a.f?Math.round(v*10)/10:Math.max(1,Math.round(v));}
function weighted(list,w){let s=0;for(const x of list)s+=w(x);let r=Math.random()*s;for(const x of list){r-=w(x);if(r<=0)return x;}return list[list.length-1];}
function rollRarity(mf=0,bonus=0){const k=(1+mf/100)*(1+bonus),r=Math.random(),O=ODDS;if(r<O.relic*k)return 3;if(r<O.rare*k)return 2;if(r<O.magic*Math.sqrt(k)+bonus*.2)return 1;return 0;}
// act: whose loot this is, the act the player stands in unless told otherwise. uniq: exactly this relic, Sovereign or Infernal item
function makeItem(il,rar,slot,baseKey,act=Game.w&&Game.w.z.pit?irnd(0,2):Game.p?Game.p.chap:0,uniq=null){
 il=Math.max(1,Math.round(il));let rel=uniq;
 if(rar===3&&!rel&&!slot&&!baseKey)rel=Game.hellborn(il);
 if(rar===3&&!rel){const c=RELICS.filter(r=>r.act===act&&(!slot||BASE[r.b].slot===slot)&&(!baseKey||r.b===baseKey)&&(BASE[r.b].min||0)<=il);if(c.length){rel=pick(c);}else rar=2;}
 const b=rel?BASE[rel.b]:baseKey?BASE[baseKey]:weighted(BASES.filter(b=>b.w&&(b.act===undefined||b.act===act)&&(!slot||b.slot===slot)&&(b.min||0)<=il),x=>x.w),t=tierOf(il),q=RAR[rar].m;
 const it={id:++UID,b:b.k,slot:b.slot,r:rar,il,req:clamp(il-2,1,PT_LEVEL),name:b.names[t],ic:b.ic[t>=3?1:0],af:{}};
 if(b.slot==='weapon'){const a=G.weapon(il)*MAINHAND*b.dm*q*rnd(...DMG_Q);it.dmin=Math.max(1,Math.round(a*.75));it.dmax=Math.max(2,Math.round(a*1.25));it.sp=b.sp;if(b.ranged)it.rg=b.ranged;if(b.sl!==undefined){it.sl=slAt(b,il,rar,Math.random());it.el=rel&&rel.sel||b.sel||pick(SPELL_EL);}}
 if(b.slot==='shield'&&b.dm){const a=G.weapon(il)*b.dm*q*rnd(...DMG_Q);it.dmin=Math.max(1,Math.round(a*.75));it.dmax=Math.max(2,Math.round(a*1.25));it.sp=1.2;it.off=1;}
 if(b.ar)it.ar=Math.max(1,Math.round(G.armor(il)*b.ar*q*rnd(...ARM_Q)));
 if(b.look!==undefined)it.look=b.look;
 if(b.imp)for(const k in b.imp)it.af[k]=(it.af[k]||0)+b.imp[k];
 if(b.own)for(const k in b.own)it.af[k]=(it.af[k]||0)+rollAff(k,il,b.own[k]);
 if(rel){if(rel.ic)it.ic=rel.ic;if(rel.look!==undefined)it.look=rel.look;it.from=rel.hell?'Only drops in Hell':uniq&&rar>3?`Taken from ${ENEMY[uniq.foe||ACTS[act].boss].name}`:`Found only in ${ACTS[act].n} and Perdition`;}else if(b.act!==undefined)it.from=`Found only in ${ACTS[act].n} and Perdition`;
 if(rel){it.name=rel.n;it.lore=rel.l;if(rel.pw){it.pw=rel.pw;it.pt=POWERS[rel.pw];}for(const k in rel.af)it.af[k]=Math.round(((it.af[k]||0)+rollAff(k,il,rel.af[k]*(b.two?1.3:1)))*10)/10;return it;}
 let n=rar===0?0:rar===1?irnd(1,2):irnd(3,4);
 if(rar===0&&(b.slot==='ring'||b.slot==='amulet')){rar=it.r=1;n=1;}
 const pool=Object.keys(AFF).filter(k=>(b.roll?b.roll.includes(k):AFF[k].s.includes(b.slot)&&(!AFF[k].on||AFF[k].on(b))&&(!it.el||!/^sl/.test(k)||k==='sl'+it.el)&&(!b.arm||!AFF[k].arm||AFF[k].arm.includes(b.arm)))),got=[];
 while(n-->0&&pool.length){const k=weighted(pool,k=>AFF[k].w||1);pool.splice(pool.indexOf(k),1);got.push(k);it.af[k]=Math.round(((it.af[k]||0)+rollAff(k,il,b.mul||1))*10)/10;}
 if(rar===1)it.name=(got[1]?AFF[got[1]].pre+' ':'')+it.name+' '+AFF[got[0]].suf;
 if(rar===2)it.name=pick(RARE_A)+' '+pick(b.rn||RARE_B[b.slot]);
 it.type=b.names[t];return it;}
// the least and the most that each number on an item could have been, as [min, max]: what makeItem would give an item of this kind, level and rarity
function rollsOf(it){const b=BASE[it.b],o={af:{}};if(!b)return o;const il=it.il,m=RAR[it.r].m,rel=it.r>2?[...RELICS,...Object.values(SOVEREIGN).flat(),...INFERNAL,...HELLBORN].find(q=>q.n===it.name):null;
 if(it.dmin){const L=DMG_Q.map(q=>G.weapon(il)*(it.off?1:MAINHAND)*b.dm*m*q);o.dmin=L.map(a=>Math.max(1,Math.round(a*.75)));o.dmax=L.map(a=>Math.max(2,Math.round(a*1.25)));}
 if(it.ar)o.ar=ARM_Q.map(q=>Math.max(1,Math.round(G.armor(il)*b.ar*m*q)));
 if(it.sl!==undefined){o.sl=SL_Q.map(q=>slAt(b,il,it.r,q));if(it.cor){const c=slAt(b,il,CORRUPT.rar,.5);o.sl=o.sl.map(v=>Math.max(v,c));}}
 if(it.cor)for(const f of['dmin','dmax','ar'])if(o[f])o[f]=o[f].map(v=>CORRUPT.up(v,it.r));
 for(const k in it.af){const base=AFF_Q.map(q=>(b.imp?.[k]||0)+(b.own?.[k]?rollAff(k,il,b.own[k],q):0)),add=mul=>base.map((v,i)=>Math.round((v+rollAff(k,il,mul,AFF_Q[i]))*10)/10);
  // a modifier that came with the type of item can also have been rolled on top of it, and then there is more of it than the type alone could give
  o.af[k]=rel?rel.af[k]?add(rel.af[k]*(b.two?1.3:1)):base:base[1]&&it.af[k]<=base[1]+.05?base:add(b.mul||1);}
 return o;}
function itemValue(it){if(it.start)return 1;return Math.max(1,Math.round((6+it.il*4.2)*[1,2.2,5,12,20,45][it.r]*(it.slot==='weapon'||it.slot==='chest'?1.35:1)));}
const buyPrice=it=>itemValue(it)*4;
function itemScore(it){if(!it)return 0;let s=(it.dmin?(it.dmin+it.dmax)/2*it.sp*5:0)+(it.ar||0)*2;for(const k in it.af)s+=it.af[k]/(AFF[k].a+AFF[k].b*it.il)*8*Math.pow(1.1,it.il);return s;}
// what to call an item, and whether what the off hand holds works with the main weapon in eq
const nounOf=it=>BASE[it.b]?.noun||SLOT_NAME[it.slot];
const NEEDS=['a melee weapon','a staff or wand','a bow or crossbow'];
// two-handed weapons leave no room for anything, and bows only for a quiver
const isTwo=it=>!!(it&&BASE[it.b]?.two);
const offFits=(it,eq)=>{const n=it&&BASE[it.b]?.need,w=eq.weapon;if(isTwo(w))return false;if(w&&w.rg===2)return n===2;return n===undefined||n===(w?.rg||0);};
// why it cannot be put in the off hand beside the weapon in eq, or nothing if it can
const offWhy=(it,eq)=>{const w=eq.weapon;return!w||offFits(it,eq)?'':isTwo(w)?`${w.name} takes both hands`:w.rg===2?'Only a quiver goes with a bow or crossbow':`Only works with ${NEEDS[BASE[it.b].need]}`;};
// ---------------------------------------------------------------- derived player stats
// levels that gear adds to a skill once it is learned. Only skills that are cast get any: passives stay at the rank paid for
const plusTo=(k,w)=>SKILLS[k].type==='A'?(w.skill||0)+2*(w.skill2||0)+(w['skillT'+SKILLS[k].t]||0):0;
// powers that let the off hand hit as hard as the main one
const FULLOFF=w=>w.lefthand||w.redhand||w.match;
// how long one Strike takes at an attack speed of 1. A weapon's sp and s.aspd are speeds next to that; divided by this they are attacks per second
const SWING=.62;
// the most that gear and passives can add up to: the chance to dodge and to block in percent, each, and damage reduction for one element
const MASTER_MORE=20; // more damage from a mastery, in percent
const AVOID_CAP=50,DR_CAP=75;
// how long the player has to go without being hurt before a barrier comes back, and how long it takes to fill, in seconds
const BARRIER={wait:6,fill:3};
function calcStats(p){
 const s={hp:0,mp:0,armorP:0,dmg:0,dphys:0,dfire:0,dstorm:0,dcold:0,dnature:0,dgrave:0,barrier:0,dodge:0,block:0,dr:0,rphys:0,rfire:0,rstorm:0,rcold:0,rnature:0,rgrave:0,crit:5,critD:50,as:0,ms:0,leech:0,hpRegen:.8,mpRegen:2.2,cdr:0,thorns:0,mcd:0,gf:0,mf:0,melee:0,range:0,magic:0,bleed:0,ally:0,size:0,area:0,ar:0,off:0,dmin:2,dmax:4,sp:1.2,rg:0,wel:'phys',sl:0,slfire:0,slstorm:0,slcold:0,slnature:0,slgrave:0,pw:{},look:0};
 for(const k of SLOTS){const it=p.eq[k];if(!it)continue;if(k==='shield'){if(!offFits(it,p.eq))continue;if(BASE[it.b]?.need!==undefined)s.off=1;}for(const a in it.af)s[a]+=it.af[a];if(it.ar)s.ar+=it.ar;if(it.off){s.dmin+=it.dmin;s.dmax+=it.dmax;}else if(it.dmin){s.dmin=it.dmin;s.dmax=it.dmax;s.sp=it.sp;s.rg=it.rg||0;if(it.sl)s[it.el?'sl'+it.el:'sl']+=it.sl;s.wel=BASE[it.b]&&BASE[it.b].el||it.el||'phys';}if(it.look!==undefined)s.look=it.look;if(it.pw)s.pw[it.pw]=(s.pw[it.pw]||0)+1;}
 const R=k=>{const r=p.sk[k]||0;return r?r+plusTo(k,s.pw):0;};s.rank=R;
 const ga=Game.art||{},two=isTwo(p.eq.weapon)&&!s.rg;
 s.dphys+=8*R('might');s.size+=two?20*R('colossus'):0;s.dgrave+=11*R('gloom');s.cdr+=4*R('candle');s.area+=5*R('breadth');for(const e of['dfire','dstorm','dcold'])s[e]+=7*R('weathers');
 // more damage of an element, from the masteries
 const M=MASTER_MORE;s.mo={phys:two?M*R('colossus'):0,fire:M*R('pyre'),storm:M*R('eye'),cold:M*R('deep'),grave:M*R('deep'),nature:M*R('beast')};if(s.pw.legion)s.pw.packlord=(s.pw.packlord||0)+2;if(R('lord'))s.pw.packlord=(s.pw.packlord||0)+1;
 s.crit+=3*R('crit');s.critD+=12*R('crit');s.leech+=2*R('blood');s.as+=6*R('speed')+(ga.frz||0)*5*R('frenzy');s.ms+=4*R('speed')+(ga.frz||0)*2*R('frenzy')+3*R('runup');s.bleed+=14*R('barbs');s.armorP+=12*R('armor')+6*R('bark');
 s.dodge+=2*R('deer')+10*R('beast');if(s.block){s.dphys+=7*R('gate');s.block+=3*R('gate')+15*R('shut');}
 const l=s.lvl=Math.min(STAT_LEVEL,p.lvl);s.dmin+=l*.7;s.dmax+=l*.9;s.maxHp=Math.round((92+13*l+1.15*l*l*.35+s.hp)*(1+.07*R('life')));s.maxMp=Math.round((58+5*l+s.mp)*(1+.09*R('mind')));
 if(p.buff>0){s.dmg+=17+3*p.buffR;s.armorP+=24+4*p.buffR;}
 s.armor=Math.round((s.ar+l*2)*(1+s.armorP/100));s.crit=Math.min(75,s.crit);s.leech=Math.min(15,s.leech);s.size=Math.min(SIZE_CAP,s.size);s.area=Math.min(SIZE_CAP,s.area);
 s.hpRegen+=s.maxHp*(.002*R('life')+.003*R('bark'));s.mpRegen+=s.maxMp*.003*R('mind');
 s.barrier=Math.round(s.barrier+s.maxHp*(.06*R('glass')+.05*R('comfort')));s.dodge=Math.min(AVOID_CAP,s.dodge);s.block=Math.min(AVOID_CAP+15*R('shut'),s.block);
 s.speed=3.85*(1+Math.min(60,s.ms)/100)*(ga.herd>0?1.55+.03*R('herd'):1);s.aspd=s.sp*(1+s.as/100);
 s.red=a=>clamp(a.armor/(a.armor+G.armorHalf(Math.min(l,PT_LEVEL))),0,.78);s.redNow=s.red(s);
 s.offK=s.off?FULLOFF(s.pw)?1:OFFHAND:0;s.offM=s.offK*50;s.aps=s.aspd/SWING;
 // what Strike does each second to one enemy, counted as Game.hitMul counts it: staves and wands do .9 of a hit, and arrows have Steady Hand
 {const bow=s.rg===2,cr=Math.min(100,s.crit+(bow?3*R('steady'):0));s.dps=(s.dmin+s.dmax)/2*(1+(s.dmg+s['d'+s.wel]+(bow?s.range+12*R('steady'):s.rg?s.magic:s.melee))/100)*(1+s.mo[s.wel]/100)*(s.rg===1?.9:1)*s.aps*(1+cr/100*s.critD/100)*(1+s.offK*(s.pw.trine?3:1));}
 return s;}
function newPlayer(name){const p={id:Saves.newId(),name:name||'Warden',lvl:1,xp:0,gold:60,pts:1,sk:{},bar:Array(SKILL_SLOTS).fill(null),builds:[],eq:{},bag:Array(BAG).fill(null),stash:[Array(BAG).fill(null)],pot:{hp:5,mp:4},v:16,chap:0,zones:DIFFS.map(()=>[]),acts:DIFFS.map(d=>d.open?ACTS.length-1:0),bossDone:DIFFS.map(()=>0),diff:0,maxDiff:0,damn:1,kills:0,deaths:0,won:0,buff:0,buffR:0,seen:{},time:0};
 for(const s of SLOTS)p.eq[s]=null;const w=makeItem(1,0,null,'sword');w.start=1;p.eq.weapon=w;
 // a plain weapon for each way of fighting, so that any skill can be tried from the start
 ['staff','bow'].forEach((k,i)=>{const it=makeItem(1,0,null,k);it.start=1;p.bag[i]=it;});p.eq.chest=makeItem(1,0,null,'cloth');return p;}
