'use strict';
// Relics that only drop in Hell. They are Relics in every other way (colour, sound, loot filter), but rarer than the rest: when a relic
// falls out in a Hell zone, each item listed here has a chance of HELL_ODDS to be what it is, so none is as common as any ordinary relic.
// To add one: a line in HELLBORN, its power in POWERS below, and its icon in art-source/icons.h. The item list and the drops follow by themselves.
const HELL_ODDS=.033;
const HELLBORN=[
 {n:'The Spider\u2019s Fang',b:'dagger',ic:'h_fang',af:{melee:1.3,ally:2.2,as:1},pw:'brood',l:'Pull it out and she dies. Leave it in and she is only patient.'}];
for(const q of HELLBORN)q.hell=1;
// The Spider's Fang: how many spiders, how long each lives in seconds, its share of weapon damage and its share of the player's life
const BROOD={n:12,t:35,m:.2,hp:.3};
POWERS.brood=`When an enemy dies, a spider eats its way out of the corpse and fights for you for ${BROOD.t} seconds. You can have ${BROOD.n}. Each bites for ${Math.round(BROOD.m*100)}% damage and has ${Math.round(BROOD.hp*100)}% of your life. Past that, a corpse feeds the spider with the least time left, and it starts again.`;
// gear = it comes from an item, so no skill has to be known for it to stay
Object.assign(ALLY,{spider:{sheet:'spider',sp:4.9,r:.2,range:.8,atk:.55,h:34,sc:.52,from:'brood',gear:1,tint:'#b4e68c',el:'nature'}});
Object.assign(Game,{
 // which of them a relic that just dropped is, if any. Never in a town, so vendors and quests do not hand them out
 hellborn(il){if(!this.diff||!this.diff.open||!this.w||this.w.z.town)return null;const L=HELLBORN.filter(q=>(BASE[q.b].min||0)<=il);return Math.random()<HELL_ODDS*L.length?pick(L):null;},
 broodOf(){const w=this.st.pw;return{r:0,n:w.brood?BROOD.n+(w.packlord?1:0):0,life:BROOD.hp,m:BROOD.m};},
 // the corpse lies still for a moment first
 hatch(e){if(!this.st.pw.brood||e.d.boss||e.d.still)return;this.later(.6,()=>{const p=this.p,c=this.broodOf();if(p.dead||!c.n||e.eaten)return;e.eaten=1;e.dead=Math.max(e.dead,11);this.fx.push({t:'dust',x:e.x,y:e.y,l:.6});this.sparks(e.x,e.y,.4,'170,235,120',7,2.4);Snd.play('hatch');
  const L=this.allies.filter(a=>a.kind==='spider'&&!a.dead);if(L.length>=c.n){const a=L.reduce((a,b)=>b.life<a.life?b:a);a.life=BROOD.t;a.hp=a.max;return;}
  const d=ALLY.spider,hp=this.st.maxHp*c.life*this.kin('spider').hp;this.allies.push({kind:'spider',d,k:d.sheet,x:e.x,y:e.y,r:d.r,sc:d.sc*rnd(.92,1.1),hp,max:hp,m:c.m,life:BROOD.t,dir:irnd(0,7),an:'idle',at:0,cd:rnd(.1,.4),state:'follow',rise:.5,o:rnd(TAU)});});},
 // its time is up: it curls and is gone
 wither(a){a.dead=.001;a.at=0;a.an='death';this.fx.push({t:'dust',x:a.x,y:a.y,l:.5});}
});
