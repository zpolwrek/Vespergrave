'use strict';
// Quests. One from each townsperson in each act, and they can be done again on every difficulty.
// type: collect = gather `need` of `item` from enemies in `zone`; find = pick up the one `item` lying somewhere in `zone`;
//       hunt = kill the named champion of `zone`, who then always drops a relic; boss = kill the act's boss, who then always drops a Sovereign item.
// pt: it gives a talent point, and is not offered in Hell. way: how to get to a zone that is off the road
// xp is a share of what the level of the zone needs, gold is in units of that level's gold, gift is the rarity of an item handed over (2 rare, 3 relic).
const QUESTS={
 moor:{act:0,by:'smith',type:'hunt',zone:'moor',name:'The Moor\u2019s Hunger',xp:.2,gold:28,ask:'Something out on the moor ate my apprentice, and then his boots. People call it Grubmaw. Kill it. Keep whatever it could not digest.',done:'So it is dead. He was a poor apprentice, but he was mine. Here.'},
 hearts:{act:0,by:'apoth',type:'collect',zone:'wood',item:'Beating Heart',ic:'q_heart',need:5,name:'Hearts That Still Beat',xp:.23,gold:36,ask:'The dead in Blackthorn Wood have started keeping their hearts. Bring me five, while they are still going.',done:'Oh, listen to them. All in time with each other. I would rather not know with what.'},
 lamp:{act:0,by:'curio',type:'find',zone:'crypt',item:'Drowned Lantern',ic:'q_lantern',name:'A Lamp for the Lampless',xp:.23,gold:20,gift:2,ask:'I set a lantern down once, in the catacombs under the wood. It will still be lit. Fetch it, and do not look at what it shows you.',done:'Yes. That is the one. No, I am not going to use it. Take this, and forget the shape of the light.'},
 king:{act:0,by:'priest',type:'boss',zone:'cathedral',name:'Unmake the King',xp:.35,gold:60,gift:2,ask:'I held the oil when they crowned Malachar. Go up to the cathedral and undo it. Take what he carries. He has no right to any of it.',done:'Then it is finished, and I can stop hearing it. Take this. It was meant for a better king.'},
 knots:{act:0,by:'hunter',type:'hunt',zone:'fen',pt:1,way:'west of Blackthorn Wood',name:'Nine Knots',xp:.2,gold:30,ask:'Hollowmere had a hangman once. Jory Nine-Knots. They ran out of guilty men, and he did not stop. He is in Gallowfen now, through the west gate of Blackthorn Wood. The town still owes me for him.',done:'Nine knots, and not one of them held. Here. Something I learned from a man I was paid to find.'},
 skin:{act:1,by:'apoth',type:'find',zone:'dunes',item:'Silver Waterskin',ic:'q_skin',name:'The Last Caravan',xp:.23,gold:20,gift:2,ask:'My brother led the last caravan across the Reach. He carried a silver waterskin. I do not ask you to find him. Only that.',done:'It is still full. He never drank. He was saving it for somebody. Please, take this.'},
 bronze:{act:1,by:'smith',type:'collect',zone:'city',item:'Tomb Bronze',ic:'q_bronze',need:6,name:'Bronze for the Ninth Anvil',xp:.23,gold:40,ask:'Eight of my anvils came from honest ore. The ninth wants bronze from Nekhara, the city under the sand, and its people are still wearing it. Six pieces.',done:'Hear that ring? That is four thousand years of not being used. Good metal. Good work.'},
 inpu:{act:1,by:'curio',type:'hunt',zone:'valley',name:'The Weigher of Hearts',xp:.2,gold:32,ask:'Inpu guards the valley and weighs what comes through it. He weighed me, once. I should like that struck from the record.',done:'And the scale? Broken? Good. Then nobody can say what I came to.'},
 sun:{act:1,by:'priest',type:'boss',zone:'pyramid',name:'Dig Up the Sun',xp:.35,gold:60,gift:3,ask:'Khet-Amun took the sun down with him, into the pyramid. Go in without a torch. He will bring the light. Take it back from him.',done:'I felt it on my face this morning, before I heard your steps. This belonged to the one who came before you.'},
 well:{act:1,by:'hunter',type:'hunt',zone:'cistern',pt:1,way:'under the west side of Nekhara',name:'The Man Who Drank the Well',xp:.2,gold:34,ask:'A priest called Ankhu drank a city dry and climbed down into the cistern to look for more. The steps are at the west end of Nekhara. Four families have paid me. I would settle for his head.',done:'He weighed nothing, did he. They never do, the thirsty ones. Now watch my hands. I will show you this once.'},
 ice:{act:2,by:'smith',type:'collect',zone:'mere',item:'Ice That Will Not Melt',ic:'q_ice',need:6,name:'A Colder Quench',xp:.23,gold:44,ask:'Water is no good for quenching up here. It freezes before the blade does. The things out on the Glass Mere grow an ice that never melts. Six lumps of it.',done:'Look, it is not even wet. This will make something that lasts longer than the pair of us.'},
 ring:{act:2,by:'apoth',type:'find',zone:'caverns',item:'Wedding Ring',ic:'q_ring',name:'He Waves, Some Nights',xp:.23,gold:20,gift:2,ask:'My husband went up in spring, and he is in the glacier now. I have seen where he waves from. Bring me the ring. Leave him the rest.',done:'It is so cold. No, let me hold it. He made this for you, I think. He was always making things for whoever came next.'},
 hunger:{act:2,by:'curio',type:'hunt',zone:'pass',name:'Grandfather Hunger',xp:.2,gold:36,ask:'There is an old thing in the pass that the others feed first. It has a debt with me. Collect it. All of it.',done:'Paid in full. You have no idea how rare that is.'},
 mountain:{act:2,by:'priest',type:'boss',zone:'summit',name:'The Winter That Walks',xp:.35,gold:70,gift:3,ask:'The wind has a name, and it is Ymrath. Climb until there is no more mountain, and end him there. If you cannot, at least do not come back down as his.',done:'Listen. No wind. Forty years, and I had forgotten what the inside of my own head sounds like.'},
 snow:{act:2,by:'hunter',type:'hunt',zone:'field',pt:1,way:'west of the Howling Pass',name:'Red Snow',xp:.2,gold:38,ask:'Two armies met west of the Howling Pass, and the snow took both. One of them gets up again every night. Torvald Red-Snow. He was worth forty crowns alive. He is worth more now.',done:'Forty years that contract has been open. You had better have this. I am getting too old to be the only one who knows it.'}};
for(const id in QUESTS)QUESTS[id].id=id;
const Quests={
 all:Object.values(QUESTS),
 // progress on the current difficulty: undefined = not taken, s 1 = under way, 2 = ready to hand in, 3 = done; n = gathered so far
 book(d=Game.p.diff){const p=Game.p;if(!p.quests)p.quests=[];return p.quests[d]||(p.quests[d]={});},
 at(q){return this.book()[q.id]?.s||0;},
 // the quests that this difficulty has
 here(){return this.all.filter(q=>q.hell?Game.diff.open:!(q.pt&&Game.diff.open));},
 // talent points earned from bounties, on every difficulty
 points(p){let n=0;for(const b of p.quests||[])for(const k in b||{})if(QUESTS[k]?.pt&&b[k].s===3)n++;return n;},
 active(type,zone){return this.here().filter(q=>q.type===type&&q.zone===zone&&this.at(q)===1);},
 giver(q){return NPCS[ACTS[q.act].town][q.by];},
 of(npc){const t=Game.w.id;return this.here().find(q=>ACTS[q.act].town===t&&q.by===npc.k);},
 foe(q){const c=ZONES[q.zone].champ;return(c[1]||ENEMY[c[0]].name).split(',')[0];},
 level(q){return ZONES[q.zone].lv[Game.p.diff][1];},
 pay(q){const l=this.level(q);return{xp:Math.round(G.xpNeed(Math.min(l,PT_LEVEL-1))*q.xp),gold:Math.round(G.gold(l)*q.gold/10)*10};},
 goal(q){const Z=ZONES[q.zone].name,n=this.book()[q.id]?.n||0;return q.type==='collect'?`${q.item}: ${n} of ${q.need}, from enemies in ${Z}`:q.type==='find'?`Find the ${q.item} in ${Z}`:`Kill ${this.foe(q)} in ${Z}${q.way?', '+q.way:''}${this.at(q)<2&&Game.fallen(q)?'. Already dead there: reset zones at a Waystone first':''}`;},
 brief(q){const s=this.at(q),n=this.book()[q.id]?.n||0;return s===2?`Return to ${this.giver(q).name}`:q.type==='collect'?`${q.item} ${n}/${q.need}, ${ZONES[q.zone].name}`:q.type==='find'?`Find the ${q.item}, ${ZONES[q.zone].name}`:`Kill ${this.foe(q)}, ${ZONES[q.zone].name}`;},
 spoils(q){const r=this.pay(q),L=[`${r.gold.toLocaleString()} gold`];if(Game.p.lvl<MAX_LEVEL)L.unshift(`${r.xp.toLocaleString()} experience`);if(q.pt)L.unshift('a talent point');if(q.gift)L.push(q.gift===3?'a relic':'a rare item');return L.join(', ');},
 bonus(q){return q.type==='hunt'&&!q.pt?`${this.foe(q)} will drop a relic.`:q.type==='boss'?`${this.foe(q)} will drop a Sovereign item.`:'';},
 // ------------------------------------------------------------ steps
 accept(q){if(this.at(q))return;this.book()[q.id]={s:1,n:0};Snd.play('learn');UI.toast('Quest taken',q.name);UI.dirty=true;Game.save();},
 ready(q){const b=this.book()[q.id];b.s=2;Snd.play('quest');UI.toast(q.name,`Return to ${this.giver(q).name} in ${ZONES[ACTS[q.act].town].name}.`);UI.dirty=true;Game.save();},
 claim(q){const p=Game.p;if(this.at(q)!==2)return;const i=p.bag.indexOf(null);if(q.gift&&i<0){UI.warn('Make room in your bag first');return Snd.play('deny');}
  this.book()[q.id]={s:3};const r=this.pay(q);p.gold+=r.gold;if(q.pt)p.pts++;let got='';if(q.gift){const it=makeItem(Math.min(this.level(q)+(Game.diff.loot||0),PT_LEVEL+4),q.gift,null,null,q.act);it.isNew=1;p.bag[i]=it;got=', '+it.name;}
  UI.line=q.done;Snd.play(q.gift===3?'relic':q.pt?'level':'quest');UI.toast('Quest complete',this.spoils({...q,gift:0})+got);Game.gainXp(r.xp);UI.dirty=true;Game.save();},
 // ------------------------------------------------------------ out in the zones
 // called for everything that dies. Returns true when it is what a quest is after, so that it leaves its guaranteed drop
 slain(e){const z=Game.w.id;for(const q of this.active('collect',z)){const b=this.book()[q.id],out=Game.drops.filter(d=>d.quest===q.id&&!d.gone).length;if(b.n+out>=q.need)continue;
   // about one enemy in six, sooner after a run of bad luck; elites half the time
   b.dry=(b.dry||0)+1;if(Math.random()<(e.champ?1:e.elite?.5:.08+.022*b.dry)){b.dry=0;Game.drop({quest:q.id},e.x,e.y);Snd.play('rare');}}
  let hit=false;for(const q of[...this.active('hunt',z),...this.active('boss',z)])if(q.type==='boss'?e.d.boss:e.champ){hit=hit||!q.pt;setTimeout(()=>{if(Game.p&&this.at(q)===1)this.ready(q);},e.d.boss?0:700);}return hit;},
 take(d){const q=QUESTS[d.quest],b=this.book()[q.id];if(!b||b.s!==1)return true;b.n++;if(q.type==='find'||b.n>=q.need)this.ready(q);else{Snd.play('learn');Game.text(d.x,d.y,50,`${q.item} ${b.n}/${q.need}`,'#9fe8b0',1);UI.dirty=true;}return true;},
 // lay the lost things out, well away from where the player walks in
 place(s0){const w=Game.w;for(const q of this.active('find',w.id)){if(Game.drops.some(d=>d.quest===q.id&&!d.gone))continue;const far=s=>Math.hypot(s.x-s0.x,s.y-s0.y),L=w.spawns.slice().sort((a,b)=>far(b)-far(a)),s=L.length?pick(L.slice(0,Math.max(1,Math.ceil(L.length*.4)))):w.bossAt,o=w.open(s.x,s.y),X=w.reached(o.x,o.y)?o:w.open(w.bossAt.x,w.bossAt.y);Game.drops.push({quest:q.id,x0:X.x,y0:X.y,x:X.x,y:X.y,t:9});w.light(X.x,X.y,3.4,'120,255,170',14,.7);}},
 // ------------------------------------------------------------ what the player reads
 mark(npc){const q=this.of(npc);if(!q)return null;const s=this.at(q);return s===0?['!','#ffd34d']:s===2?['?','#ffd34d']:s===1?['?','#9a9184']:null;},
 card(npc){const q=this.of(npc);if(!q)return'';const s=this.at(q);if(s===3)return'';const b=this.bonus(q);
  return`<div class="quest"><h3>${q.name}</h3><p>${s===2?'It is done, and they are waiting to hear it.':'\u201c'+q.ask+'\u201d'}</p>${s<2?`<p class="goal">${this.goal(q)}</p>${b?`<p class="goal">${b}</p>`:''}`:''}<div class="qr"><span>Reward: ${this.spoils(q)}</span>${s===0?`<button class="btn" data-qa="${q.id}">Accept</button>`:s===2?`<button class="btn hot" data-qc="${q.id}">Claim reward</button>`:'<em>Under way</em>'}</div></div>`;},
 journal(){const p=Game.p;return`<h2>Journal</h2><p class="say">${Game.diff.name}. Every quest can be done again on each difficulty.</p>`+ACTS.map((a,i)=>i>p.acts[p.diff]?'':`<h3 class="qact">${a.n}: ${a.name}</h3>`+this.here().filter(q=>q.act===i).map(q=>{const s=this.at(q),g=this.giver(q);return`<div class="row q${s}"><div class="g">${s?q.name:g.name+' has something to ask'}<small>${s===0?`In ${ZONES[a.town].name}`:s===1?this.goal(q):s===2?`Return to ${g.name} in ${ZONES[a.town].name}`:'Complete'}</small></div></div>`;}).join('')).join('');},
 // what the bounty hunter has to say when he has nothing to offer
 idle(npc){const q=this.of(npc);return q&&this.at(q)<3?'':`<p class="dn2">${Game.diff.open&&!q?'There are no names left on his list out here.':'He has paid what he owed you here.'}</p>`;},
 track(){const L=this.here().filter(q=>{const s=this.at(q);return s===1||s===2;}).sort((a,b)=>(b.zone===Game.w.id)-(a.zone===Game.w.id)||(b.act===Game.p.chap)-(a.act===Game.p.chap)).slice(0,4);return L.map(q=>`<div class="${this.at(q)===2?'rdy':''}"><b>${q.name}</b>${this.brief(q)}</div>`).join('');}
};
