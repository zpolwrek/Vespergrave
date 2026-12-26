'use strict';
// ---------------------------------------------------------------- the words and rules that skills, gear and enemies share
// Every hit has an element. The keys storm and grave are what saves and code have always used for lightning and shadow.
// c = the colour of its numbers in a fight, t = its colour in text
const ELEM={phys:{n:'Physical',c:'#f1e9dc',t:'#d9cbb2'},fire:{n:'Fire',c:'#ff9a4d',t:'#ff9a4d'},storm:{n:'Lightning',c:'#a9bcff',t:'#a9bcff'},cold:{n:'Cold',c:'#9adcff',t:'#9adcff'},nature:{n:'Nature',c:'#bdea6c',t:'#bdea6c'},grave:{n:'Shadow',c:'#a8e6b0',t:'#a8e6b0'},light:{n:'Light',c:'#ffe9a0',t:'#ffe9a0'}};
// what code passes as the element of a hit can also say how it was dealt: arrow and basic are physical, unless the weapon says otherwise
const elemOf=(el,st)=>ELEM[el]?el:el==='basic'&&st&&st.wel||'phys';
// the bolt a magic weapon throws
const ORB={fire:'255,140,55',storm:'130,165,255',nature:'150,225,95',grave:'190,120,255',cold:'150,215,255',light:'255,225,130'};
// what enemies hit with: their missiles by kind, then the enemies whose own blows are not physical. Corrupted ones hit with what corrupted them
const SHOT_EL={arrow:'phys',hex:'grave',spark:'storm',spear:'fire',sun:'light',frost:'cold',shard:'cold'};
const FOE_EL={wraith:'grave',spider:'nature',titan:'cold',ozrakh:'fire',hellhound:'fire',imp:'fire'},ELITE_EL={molten:'fire',storm:'storm',rime:'cold'};
const foeEl=e=>e&&(ELITE_EL[e.elite]||FOE_EL[e.k])||'phys';
// ways of fighting. A skill is one of these, or a passive
// the three weights of armor
const ARM={cloth:'Cloth armor',leather:'Leather armor',plate:'Plate armor'};
const CAT={weapon:'Basic attack',melee:'Melee ability',ranged:'Ranged ability',spell:'Spell',passive:'Passive'};
// c = category, need = the weapon it takes (0 melee, 2 a bow or crossbow), el = element, tag = what else it is. R = how far from the player it reaches, A = the radius it covers, both in metres (one floor
// tile is one metre) and with everything the player wears counted. x = a length that is neither: [what it is, metres]
const rchOf=()=>1+Game.st.size/100;
const SKILL_INFO={
 slash:{c:'weapon',R:()=>Game.st.rg===2?10:Game.st.rg?10:1.5*rchOf()},
 cleave:{c:'melee',need:0,el:'phys',tag:['Area'],R:()=>2.15*Game.wide()*rchOf()},rend:{c:'melee',need:0,el:'phys',tag:['Area'],R:()=>1.9*rchOf()},
 charge:{c:'melee',el:'phys',tag:['Movement'],R:()=>7},leap:{c:'melee',el:'phys',tag:['Movement','Area'],R:()=>6.2,A:()=>2.4*Game.wide()*Game.aoe()},
 warcry:{c:'melee',tag:['Area','Buff'],A:()=>4.5*Game.aoe()},axe:{c:'melee',need:0,el:'phys',tag:['Projectile'],R:()=>6},
 bulwark:{c:'melee',el:'phys',tag:['Buff']},whirl:{c:'melee',need:0,el:'phys',tag:['Area'],A:()=>Game.spinR()},quake:{c:'melee',need:0,el:'phys',tag:['Area'],R:()=>7.7},
 fire:{c:'spell',el:'fire',tag:['Projectile','Area'],R:()=>11.5,A:()=>1.35*Game.aoe()},flamewave:{c:'spell',el:'fire',tag:['Area'],R:()=>4.7*Game.aoe()},
 wisps:{c:'spell',el:'fire',tag:['Lasting'],A:()=>2.4},wall:{c:'spell',el:'fire',tag:['Area','Lasting'],R:()=>8,x:()=>['Length',(2*Math.round(4*Game.aoe())+1)*.62]},
 effigy:{c:'spell',el:'fire',tag:['Lasting','Area'],R:()=>7,x:()=>['Throws',8.5]},meteor:{c:'spell',el:'fire',tag:['Area'],R:()=>9,A:()=>2.5*Game.aoe()},
 static:{c:'spell',el:'storm',tag:['Area'],A:()=>3.2*Game.fork()*Game.aoe()},bolt:{c:'spell',el:'storm',tag:['Area'],R:()=>9,A:()=>1.2*Game.aoe()},
 ball:{c:'spell',el:'storm',tag:['Projectile','Area','Lasting'],R:()=>10.5,A:()=>3.1*Game.fork()*Game.aoe()},chain:{c:'spell',el:'storm',R:()=>8,x:()=>['Leaps',4*Game.fork()]},
 cloud:{c:'spell',el:'storm',tag:['Lasting'],A:()=>6.5*Game.fork()},
 spear:{c:'spell',el:'grave',tag:['Projectile'],R:()=>10.5},burst:{c:'spell',el:'grave',tag:['Area'],R:()=>9,A:()=>2.2*Game.aoe()},
 ice:{c:'spell',el:'cold',tag:['Projectile'],R:()=>9.4},zombie:{c:'spell',el:'grave',tag:['Summon']},
 dash:{c:'spell',el:'storm',tag:['Movement','Area'],R:()=>5.6,A:()=>1.7*Game.aoe()},burrow:{c:'spell',el:'grave',tag:['Movement','Area'],R:()=>6.5,A:()=>2.2*Game.aoe()},herd:{c:'spell',tag:['Movement','Buff']},nova:{c:'spell',el:'cold',tag:['Area'],A:()=>3.4*Game.aoe()},archers:{c:'spell',el:'grave',tag:['Summon']},
 drain:{c:'spell',el:'grave',tag:['Area'],R:()=>7,A:()=>1.7*Game.aoe()},curse:{c:'spell',el:'grave',tag:['Area','Lasting'],R:()=>8,A:()=>2.7*Game.aoe()},
 ward:{c:'spell',tag:['Buff']},blizzard:{c:'spell',el:'cold',tag:['Area','Lasting'],R:()=>9,A:()=>2.9*Game.aoe()},golem:{c:'spell',el:'grave',tag:['Summon']},
 arrow:{c:'ranged',need:2,el:'phys',tag:['Arrow','Projectile'],R:()=>12.8},volley:{c:'ranged',need:2,el:'phys',tag:['Arrow','Projectile'],R:()=>9.9},
 rain:{c:'ranged',need:2,el:'phys',tag:['Arrow','Area','Lasting'],R:()=>9,A:()=>2.6*Game.aoe()},trap:{c:'ranged',el:'phys',tag:['Area'],R:()=>6,A:()=>(Game.st.pw.pitjaws?4:1.5)*Game.aoe()},
 cinder:{c:'passive',el:'fire'},glass:{c:'passive',el:'fire'},shut:{c:'passive',el:'phys'},mark:{c:'ranged',tag:['Lasting']},swarm:{c:'spell',el:'nature',tag:['Summon','Area','Lasting'],A:()=>Game.aoe()},
 roots:{c:'spell',el:'nature',tag:['Area'],R:()=>8,A:()=>2.2*Game.aoe()},spores:{c:'spell',el:'nature',tag:['Area','Lasting'],R:()=>8,A:()=>2.3*Game.aoe()},
 wolf:{c:'spell',el:'nature',tag:['Summon']},grove:{c:'spell',tag:['Area','Lasting'],R:()=>7,A:()=>2.7*Game.aoe()},hunt:{c:'spell',el:'nature',tag:['Summon','Area'],R:()=>11}};
// ---------------------------------------------------------------- how spells grow
// A spell does not use weapon damage. Its damage comes from its level: the points in it, plus what a magic weapon and some items add. Each level
// is worth SPELL.g times the one before, and what they multiply grows by SPELL.lv with every level of the player. sm on a spell is its share of that. A companion's life grows with the level of its spell in the same way
const SPELL={base:8.2,lv:.3,g:1.455,life:{zombie:.42,archers:.28,golem:1.75,wolf:1.2,hunt:.4}},SPORE=.17;
// The Wild Hunt: how many wolves run, how long each stays afterwards in seconds, its bite as a share of the run's damage, and how much of what
// Alpha gives back with each bite of the old wolf it gives back with one of theirs
const HUNT={n:5,t:6,bite:.3,feed:.25};
// the elements a magic weapon can be made for. It raises only the spells of that one (it.el), and its bolts are of it unless its base says otherwise
const SPELL_EL=['fire','storm','cold','nature','grave'];
const spellDmg=(L,s)=>(SPELL.base+SPELL.lv*(s?s.lvl:1))*Math.pow(SPELL.g,L-1);
const spellLife=(L,s)=>{const x=Math.max(1,4.5*(L-1)+.25*(s?s.lvl:1)-5);return lifeAt(x)*(1+.6*Math.min(1,x/55));};
// levels a magic weapon gives to the spells of its element: none at item level 1 and about 5 at 60. lucky = 0 to 1, how well it rolled
const slAt=(b,il,rar,lucky)=>Math.max(0,Math.floor(4.2*(il-1)/59+(b.sl||0)*.5*Math.min(1,il/20)+[0,.2,.4,.7,1,1.5][rar]+lucky-.5));
// the level of a spell with r points for somebody with the stats s. A point in a passive counts as two, since they only take 5
const spellLvl=(id,r,s)=>r*(SKILLS[id].type==='P'?2:1)+(s?s.sl+(s['sl'+SKILL_INFO[id]?.el]||0):0);
const big=v=>Math.round(v).toLocaleString();
// for the texts of spells: base damage and life at r points with what is worn now
const SD=(id,r,share=1)=>big(SKILLS[id].sm*spellDmg(spellLvl(id,r,Game.st),Game.st)*share),SL=(id,r)=>big(SPELL.life[id]*spellLife(spellLvl(id,r,Game.st),Game.st));
const isTag=(id,t)=>!!(SKILL_INFO[id]&&SKILL_INFO[id].tag||[]).includes(t);
const metres=v=>`${+v.toFixed(1)}m`;
const catOf=id=>SKILLS[id].type==='P'?'passive':SKILL_INFO[id].c;
// words that always mean the same thing. A tooltip that uses one explains it below. The keys are the patterns looked for
const KEYWORDS=[
 ['Burning',/\bburn(s|ing|ed)?\b/i,'takes fire damage every second'],
 ['Bleeding',/\bbleed(s|ing)?\b|\bwounds?\b/i,'takes physical damage every second. Up to 3 wounds add together'],
 ['Slowed',/\bslow(s|ed)?\b/i,'moves 45% slower, or 18% for bosses'],
 ['Frozen',/\bfr(eeze|eezes|ozen)\b/i,'stunned by cold'],
 ['Stunned',/\bstun(s|ned)?\b|\bfr(eeze|eezes|ozen)\b|\broot(s|ed)\b(?= (enemies|them|it))/i,'cannot move or attack. Bosses shake it off five times as fast'],
 ['Cursed',/\bcurse[sd]?\b/i,'takes more damage from you and your allies'],
 ['Marked',/\bmark(s|ed)?\b/i,'takes more damage from you and your allies'],
 ['Cooldown recovery',/\bcooldown recovery\b/i,'100% halves a cooldown, 200% leaves a third of it. There is no limit'],
 ['Increased',/\bincreased [a-z ]*damage\b/i,'all increases that apply are added into one bonus'],
 ['More',/%\s+more [a-z ]*damage\b/i,'all of these are added into a second bonus, which multiplies your damage after everything else'],
 ['Spell damage',/\bspell damage\b/i,'helps spells and the basic attack of magic weapons'],
 ['Base damage',/\bbase \w+ damage\b/i,'before your bonuses. It grows with the level of the spell'],
 ['Barrier',/\bbarrier\b/i,'takes damage before your life does. It comes back after 6 seconds without being hurt'],
 ['Dodge',/\bdodge\b/i,'a chance to take no damage from a hit, up to 50%'],
 ['Block',/\bblock\b/i,'a chance to take no damage from a hit, up to 50%. Rolled after dodge'],
 ['Damage reduction',/\bdamage reduction\b/i,'adds up for each element, to 75% at most. Armor counts on top of it'],
 ['Ally',/\ball(y|ies)\b|\bsummon\b/i,'anything you summon that fights for you. Your bonuses to damage help it too, unless they are for melee, ranged or spell damage']];
const Words={
 // the words explained under a tooltip
 list(html){const s=html.replace(/<[^>]*>/g,' ');const L=KEYWORDS.filter(k=>k[1].test(s));return L.length?`<div class="kw">${L.map(k=>`<div><b>${k[0]}:</b> ${k[2]}.</div>`).join('')}</div>`:'';},
 // whether what is held will do for a skill
 armed(id){const n=SKILL_INFO[id]&&SKILL_INFO[id].need,w=Game.p&&Game.p.eq.weapon;return n===undefined||!!w&&(w.rg||0)===n;},
 needs:id=>`Requires ${NEEDS[SKILL_INFO[id].need]}`,
 // the lines under a skill's name: what it is, what it costs, how far it goes
 skill(id){const k=SKILLS[id],q=SKILL_INFO[id];if(k.type==='P')return`<div class="t">${k.mast?'Mastery. You can only have one':'Passive'}</div>`;
  const c=catOf(id),el=id==='slash'?elemOf('basic',Game.st):q.el,L=[];if(k.mp)L.push(`${Game.cost(id)} mana`);if(k.cd)L.push(id==='whirl'&&!Game.spinCd()?'No cooldown':`${+Game.cdOf(id).toFixed(1)}s cooldown`);
  const M=[];if(q.R)M.push(`Range: ${metres(q.R())}`);if(q.A)M.push(`Radius: ${metres(q.A())}`);if(q.x){const x=q.x();M.push(`${x[0]}: ${metres(x[1])}`);}
  return`<div class="t">${CAT[c]}${el?`, <span style="color:${ELEM[el].t}">${ELEM[el].n}</span>`:''}</div>${q.tag?`<div class="tags">${q.tag.map(t=>`<i>${t}</i>`).join('')}</div>`:''}${L.length?`<div class="t">${L.join(', ')}</div>`:''}${M.length?`<div class="t">${M.join(', ')}</div>`:''}${q.need!==undefined?`<div class="${this.armed(id)?'t':'dn'}">${this.needs(id)}</div>`:''}${c==='spell'&&k.sm?`<div class="t">Spell level ${spellLvl(id,Math.max(1,Game.st.rank(id)),Game.st)}</div>`:''}`;}
};
