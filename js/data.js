'use strict';
// ---------------------------------------------------------------- balance curves
// Tuned for levels 1 to 60. Gear and enemies grow exponentially, player life quadratically, so enemy damage is
// written as a share of the life a normally equipped player has at that level.
const lifeAt=l=>92+13*l+.4*l*l+3*(8+3.4*l);
const G={weapon:l=>8*Math.pow(1.09,l-1),armor:l=>6*Math.pow(1.08,l-1),armorHalf:l=>62*Math.pow(1.078,l)+20,eHp:l=>28*Math.pow(1.15,l-1),eDmg:l=>lifeAt(l)*Math.min(.155,.047+.0036*(l-1)),xpNeed:l=>Math.round(70*Math.pow(l,1.62)),xp:l=>8+3.4*l,gold:l=>4+2.6*l};
// levels never really stop (MAX_LEVEL is only there so that numbers stay sane), but talent points and the level of gear do, at PT_LEVEL,
// and what each level adds to life, mana, armor and damage does at STAT_LEVEL
const PT_LEVEL=60,STAT_LEVEL=100,MAX_LEVEL=999,BAG=40;
// ---------------------------------------------------------------- skills
// type A = active (cast at the cursor), P = passive. f = tooltip, r = rank
const pct=x=>Math.round(x*100)+'%';
const TREES=[
 {id:'steel',name:'Steel',sub:'The butcher\u2019s liturgy',col:'200,60,45'},
 {id:'ash',name:'Ash & Storm',sub:'What the pyres taught',col:'240,130,40'},
 {id:'grave',name:'The Grave',sub:'Cold patience, colder hands',col:'90,170,200'},
 {id:'wild',name:'The Wild',sub:'Older than the graves',col:'120,185,75'}];
const SKILLS={
 slash:{name:'Strike',icon:'sk_slash',type:'A',base:true,mp:0,cd:0,d:()=>`Attacks with your weapon for <b>100%</b> weapon damage. Magic weapons throw a bolt for <b>90%</b>, and bows loose an arrow. Each hit restores 3 mana.`},
 cleave:{t:0,row:0,col:0,name:'Red Harvest',icon:'sk_cleave',type:'A',mp:8,cd:0,m:r=>1.64+.26*r,d:r=>`Sweep a wide arc toward the cursor. Deals <b>${pct(1.64+.26*r)}</b> weapon damage.`},
 might:{t:0,row:0,col:2,name:'Brutality',icon:'ps_might',type:'P',d:r=>`<b>${8*r}%</b> increased physical damage.`},
 leap:{t:0,row:1,col:0,name:'Gravefall',icon:'sk_leap',type:'A',mp:14,cd:5,m:r=>1.93+.32*r,d:r=>`Leap to the cursor and slam down. Deals <b>${pct(1.93+.32*r)}</b> weapon damage and stuns for 0.8 seconds.`},
 armor:{t:0,row:1,col:1,name:'Iron Vigil',icon:'ps_armor',type:'P',d:r=>`<b>+${12*r}%</b> armor.`},
 warcry:{t:0,row:1,col:2,name:'Dread Bellow',icon:'sk_warcry',type:'A',mp:12,cd:16,d:r=>`Knocks enemies back and stuns them for 0.7 seconds. For 10 seconds you have <b>${17+3*r}%</b> increased damage and <b>+${24+4*r}%</b> armor.`},
 blood:{t:0,row:2,col:1,max:3,name:'Red Communion',icon:'ps_blood',type:'P',d:r=>`<b>${2*r}%</b> of the damage you deal returns to you as life.`},
 crit:{t:0,row:2,col:2,name:'Executioner',icon:'ps_crit',type:'P',d:r=>`<b>+${3*r}%</b> critical chance and <b>+${12*r}%</b> critical damage.`},
 whirl:{t:0,row:3,col:0,name:'Widowmaker',icon:'sk_whirl',type:'A',mp:22,cd:1.5,m:r=>.71+.12*r,d:(r,x=0)=>`Spin toward the cursor for <b>${x?x[0]:1.6}</b> seconds, striking everything around you <b>${x?x[1]:9}</b> times. Each strike deals <b>${pct(.71+.12*r)}</b> weapon damage. Attack speed adds strikes. Hold the key to keep spinning for as long as your mana lasts.`},
 fire:{t:1,row:0,col:0,name:'Pyre Bolt',icon:'sk_fire',type:'A',mp:10,cd:0,el:'fire',sm:1.62,d:r=>`Hurl a ball of fire that bursts on the first enemy it hits. Deals <b>${SD('fire',r)}</b> base fire damage.`},
 mind:{t:1,row:.5,col:2,name:'Unblinking Eye',icon:'ps_mind',type:'P',d:r=>`<b>+${9*r}%</b> maximum mana. You recover <b>${(.3*r).toFixed(1)}%</b> of it every second.`},
 flamewave:{t:1,row:1,col:0,name:'Funeral Tide',icon:'sk_flamewave',type:'A',mp:16,cd:1.6,el:'fire',sm:1.5,d:r=>`A wave of fire rolls toward the cursor. Deals <b>${SD('flamewave',r)}</b> base fire damage and leaves enemies burning.`},
 bolt:{t:1,row:0,col:2,name:'Skybrand',icon:'sk_bolt',type:'A',mp:14,cd:.7,el:'storm',sm:2.5,d:r=>`Lightning strikes the cursor. Deals <b>${SD('bolt',r)}</b> base lightning damage.`},
 flame:{t:1,row:.5,col:0,name:'Kindled Marrow',icon:'ps_flame',type:'P',d:r=>`<b>${12*r}%</b> increased fire damage. Your fire skills leave enemies burning for <b>${8*r}%</b> of the hit every second.`},
 chain:{t:1,row:1,col:2,name:'Forked Tongue',icon:'sk_chain',type:'A',mp:13,cd:0,el:'storm',sm:1.7,d:r=>`Lightning strikes the enemy nearest your aim for <b>${SD('chain',r)}</b> base lightning damage, then leaps to <b>${2+Math.floor((r+1)/2)}</b> more, 10% weaker each time.`},
 meteor:{t:1,row:3,col:0,name:'Fallen Star',icon:'sk_meteor',type:'A',mp:32,cd:7,el:'fire',sm:4.45,d:r=>`Call a burning star down on the cursor. Deals <b>${SD('meteor',r)}</b> base fire damage. The ground burns for 3 seconds.`},
 storm:{t:1,row:3,col:2,name:'Thunderhead',icon:'ps_storm',type:'P',d:r=>`<b>${13*r}%</b> increased lightning damage. Lightning hits have a <b>${5*r}%</b> chance to stun for 1 second.`},
 spear:{t:2,row:0,col:0,name:'Ossuary Lance',icon:'sk_spear',type:'A',mp:11,cd:0,el:'grave',sm:2.05,d:r=>`Throw a lance of bone that pierces every enemy in its way. Deals <b>${SD('spear',r)}</b> base shadow damage.`},
 ice:{t:2,row:0,col:2,name:'Rime Shards',icon:'sk_ice',type:'A',mp:11,cd:0,el:'cold',sm:0.95,d:r=>`Throw <b>${3+Math.floor(r/3)}</b> shards of ice in a fan that pass through enemies. Each deals <b>${SD('ice',r)}</b> base cold damage and leaves the enemy slowed.`},
 life:{t:2,row:1,col:0,name:'Stubborn Flesh',icon:'ps_life',type:'P',d:r=>`<b>+${7*r}%</b> maximum life. You recover <b>${(.2*r).toFixed(1)}%</b> of it every second.`},
 dash:{t:1,row:2,col:2,name:'Blink',icon:'sk_blink',type:'A',mp:12,cd:3.6,cdAt:r=>Math.max(1.6,4-.24*r),el:'storm',sm:.95,d:r=>`Turn into lightning and strike the cursor. Deals <b>${SD('dash',r)}</b> base lightning damage around the place you leave and the place you land. Its base cooldown is <b>${SKILLS.dash.cdAt(r).toFixed(1)}</b> seconds.`},
 nova:{t:2,row:1,col:2,name:'Winter\u2019s Breath',icon:'sk_nova',type:'A',mp:20,cd:6,el:'cold',sm:2.2,d:r=>`Enemies around you are frozen for <b>${(1.3+.1*r).toFixed(1)}</b> seconds. Deals <b>${SD('nova',r)}</b> base cold damage.`},
 drain:{t:2,row:2,col:0,name:'Leech Rite',icon:'sk_drain',type:'A',mp:12,cd:1.2,el:'grave',sm:1.9,d:r=>`Tears blood from up to 5 enemies at the cursor. Deals <b>${SD('drain',r)}</b> base shadow damage and heals you for a third of it.`},
 speed:{t:2,row:.5,col:1,max:3,name:'Pallbearer\u2019s Pace',icon:'ps_speed',type:'P',d:r=>`<b>+${4*r}%</b> movement speed and <b>+${6*r}%</b> attack speed.`},
 curse:{t:2,row:2,col:2,name:'Black Benediction',icon:'sk_curse',type:'A',mp:16,cd:4,el:'grave',sm:0.32,d:r=>`Enemies at the cursor are cursed for 6 seconds. They are slowed, take <b>${25+3*r}%</b> more damage and suffer <b>${SD('curse',r)}</b> base shadow damage every second.`},
 death:{t:2,row:3,col:1,max:3,name:'Reaper\u2019s Due',icon:'ps_death',type:'P',d:r=>`Each kill restores <b>${2*r}%</b> of your maximum life and mana.`},
 // ---- added later. The code for these is in arts.js
 rend:{t:0,row:0,col:1,name:'Open Vein',icon:'sk_rend',type:'A',mp:7,cd:0,m:r=>1.03+.18*r,d:r=>`Slash the enemies in front of you. Deals <b>${pct(1.03+.18*r)}</b> weapon damage and leaves them bleeding for <b>${pct(1.79+.41*r)}</b> more over 5 seconds.`},
 charge:{t:0,row:0,col:3,name:'Headlong',icon:'sk_charge',type:'A',mp:10,cd:4,m:r=>1.84+.34*r,d:r=>`Charge toward the cursor. Nothing can hurt you on the way. Deals <b>${pct(1.84+.34*r)}</b> weapon damage to everything you run down and stuns it for 0.7 seconds.`},
 axe:{t:0,row:1,col:3,name:'The Long Arm',icon:'sk_axe',type:'A',mp:11,cd:.6,m:r=>1.09+.2*r,d:r=>`Throw a spinning axe that comes back to you. Deals <b>${pct(1.09+.2*r)}</b> weapon damage to everything it passes, once each way.`},
 bulwark:{t:0,row:2,col:3,name:'Wall of Spite',icon:'sk_bulwark',type:'A',mp:16,cd:14,m:r=>.71+.17*r,d:r=>`For 6 seconds you take <b>${33+3*r}%</b> less damage, and whatever hurts you takes <b>${pct(.71+.17*r)}</b> weapon damage in return.`},
 quake:{t:0,row:3,col:3,name:'Gravebreaker',icon:'sk_quake',type:'A',mp:24,cd:5,m:r=>2.87+.54*r,d:r=>`Split the ground toward the cursor. Deals <b>${pct(2.87+.54*r)}</b> weapon damage along the crack and stuns for 1 second.`},
 frenzy:{t:0,row:3,col:2,max:3,name:'Butcher\u2019s Rhythm',icon:'ps_frenzy',type:'P',d:r=>`Each kill gives <b>+${5*r}%</b> attack speed and <b>+${2*r}%</b> movement speed for 5 seconds. Stacks 5 times.`},
 exec:{t:0,row:3,col:1,name:'Headsman\u2019s Due',icon:'ps_exec',type:'P',d:r=>`<b>${8*r}%</b> increased damage to enemies below 40% life.`},
 wisps:{t:1,row:0,col:1,name:'Ember Wisps',icon:'sk_wisps',type:'A',mp:18,cd:10,el:'fire',sm:0.46,n:r=>3+Math.floor(r/3),d:r=>`<b>${3+Math.floor(r/3)}</b> embers circle you for 10 seconds. Each deals <b>${SD('wisps',r)}</b> base fire damage to what it touches, up to twice a second.`},
 wall:{t:1,row:1,col:1,name:'Pyre Wall',icon:'sk_wall',type:'A',mp:18,cd:5,el:'fire',sm:0.62,d:r=>`Raise a wall of fire at the cursor for 5 seconds. Deals <b>${SD('wall',r)}</b> base fire damage twice a second to anything in it.`},
 effigy:{t:1,row:2,col:1,name:'Burning Effigy',icon:'sk_effigy',type:'A',mp:22,cd:8,el:'fire',sm:0.87,d:r=>`Plant a straw man at the cursor for 9 seconds. It throws fire at the nearest enemy that bursts for <b>${SD('effigy',r)}</b> base fire damage.`},
 cinder:{t:1,row:3,col:1,name:'Cinderheart',icon:'ps_cinder',type:'P',sm:.6,d:r=>`Enemies that die while burning burst for <b>${SD('cinder',r)}</b> base fire damage.`},
 'static':{t:1,row:0,col:3,name:'Static Halo',icon:'sk_static',type:'A',mp:12,cd:2.5,el:'storm',sm:3.2,d:r=>`Lightning leaps from you to every enemy in reach. Deals <b>${SD('static',r)}</b> base lightning damage.`},
 ball:{t:1,row:1,col:3,name:'Wandering Star',icon:'sk_ball',type:'A',mp:20,cd:4,el:'storm',sm:0.85,d:r=>`Send a slow orb toward the cursor. About three times a second it strikes up to 3 enemies near it for <b>${SD('ball',r)}</b> base lightning damage.`},
 cloud:{t:1,row:2,col:3,name:'Black Weather',icon:'sk_cloud',type:'A',mp:26,cd:14,el:'storm',sm:1.5,d:r=>`A storm follows you for 8 seconds. Twice a second it strikes an enemy near you for <b>${SD('cloud',r)}</b> base lightning damage.`},
 conduit:{t:1,row:3,col:3,max:3,name:'Conduit',icon:'ps_conduit',type:'P',d:r=>`Lightning skills have <b>+${4*r}%</b> critical chance, and their critical hits restore <b>${1+r}</b> mana.`},
 zombie:{t:2,row:0,col:3,name:'Raise the Drowned',icon:'sk_zombie',type:'A',mp:26,cd:8,sm:2.45,n:r=>2+Math.floor(r/3),d:(r,x=0)=>`Summon up to <b>${2+Math.floor(r/3)+x}</b> drowned men who fight for you until they fall. Each has <b>${SL('zombie',r)}</b> life and hits for <b>${SD('zombie',r)}</b> base shadow damage.`},
 burst:{t:2,row:0,col:1,name:'Grave Bloom',icon:'sk_burst',type:'A',mp:12,cd:.4,el:'grave',sm:2.1,n:r=>2+Math.floor(r/3),d:r=>`Bursts up to <b>${2+Math.floor(r/3)}</b> corpses near the cursor. Each deals <b>${SD('burst',r)}</b> base shadow damage around it.`},
 archers:{t:2,row:1,col:3,name:'Bone Choir',icon:'sk_archers',type:'A',mp:24,cd:8,sm:2.38,n:r=>2+Math.floor(r/4),d:(r,x=0)=>`Summon up to <b>${2+Math.floor(r/4)+x}</b> bone archers who stay behind you. Each has <b>${SL('archers',r)}</b> life and shoots for <b>${SD('archers',r)}</b> base shadow damage.`},
 shepherd:{t:2,row:2,col:3,name:'Shepherd of the Dead',icon:'ps_shepherd',type:'P',d:r=>`Your risen dead deal <b>${16*r}%</b> increased damage, have <b>+${15*r}%</b> life and heal <b>${r}%</b> of it every second.`},
 golem:{t:2,row:3,col:3,name:'The Unburied Templar',icon:'sk_golem',type:'A',mp:40,cd:20,sm:7.37,n:()=>1,d:(r,x=0)=>`Summon a fallen templar.${x?` You can keep <b>${1+x}</b>.`:''} Enemies turn on him first. He has <b>${SL('golem',r)}</b> life and hits for <b>${SD('golem',r)}</b> base shadow damage.`},
 ward:{t:2,row:3,col:0,name:'Bone Ward',icon:'sk_ward',type:'A',mp:24,cd:16,d:r=>`Bones circle you and absorb damage equal to <b>${28+2*r}%</b> of your maximum life. They last until they are broken.`},
 blizzard:{t:2,row:3,col:2,name:'Dead of Winter',icon:'sk_blizzard',type:'A',mp:30,cd:8,el:'cold',sm:1.1,d:r=>`Winter falls on the cursor for 5 seconds. Twice a second it deals <b>${SD('blizzard',r)}</b> base cold damage and leaves enemies slowed.`},
 // ---- the hunter and the druid. The code for these is in wild.js
 arrow:{t:3,row:0,col:0,name:'Heartseeker',icon:'sk_arrow',type:'A',mp:9,cd:0,m:r=>2.01+.38*r,d:r=>`Loose a heavy arrow toward the cursor. Deals <b>${pct(2.01+.38*r)}</b> weapon damage.`},
 far:{t:3,row:1.5,col:1,name:'Hawk\u2019s Patience',icon:'ps_far',type:'P',d:r=>`<b>${10*r}%</b> increased damage to enemies more than 4m away.`},
 swarm:{t:3,row:0,col:2,name:'Grave Hornets',icon:'sk_swarm',type:'A',mp:18,cd:6,el:'nature',sm:1.3,d:(r,x=0)=>`${x?`Summon <b>${1+x}</b> swarms that hunt for 7 seconds. Nothing can hurt them. Each`:'Summon a swarm that hunts for 7 seconds. Nothing can hurt it. It'} deals <b>${SD('swarm',r)}</b> base nature damage to what it settles on, five times every 2 seconds.`},
 roots:{t:3,row:0,col:3,name:'Grasping Roots',icon:'sk_roots',type:'A',mp:14,cd:5,el:'nature',sm:1.65,d:r=>`Roots burst from the ground at the cursor. Deals <b>${SD('roots',r)}</b> base nature damage and leaves enemies stunned for <b>${(1.3+.12*r).toFixed(1)}</b> seconds.`},
 volley:{t:3,row:1,col:0,name:'Scattered Flight',icon:'sk_volley',type:'A',mp:13,cd:0,m:r=>.54+.03*r,n:r=>4+Math.floor(r/2),d:(r,x=0)=>`Loose <b>${4+Math.floor(r/2)+x}</b> arrows in a fan. Each deals <b>${pct(.54+.03*r)}</b> weapon damage.`},
 trap:{t:3,row:0,col:1,name:'Iron Jaws',icon:'sk_trap',type:'A',mp:10,cd:2.5,m:r=>2.31+.44*r,n:r=>2+Math.floor(r/3),d:(r,x=0)=>`Set ${x?'<b>2</b> traps at the cursor. Each':'a trap at the cursor. It'} snaps shut on the first enemy to step in it. Deals <b>${pct(2.31+.44*r)}</b> weapon damage to everything close, and leaves it stunned for 1.6 seconds and bleeding. You can have <b>${(2+Math.floor(r/3))*(x?2:1)}</b> at once.`},
 bark:{t:3,row:1,col:2,max:3,name:'Barkskin',icon:'ps_bark',type:'P',d:r=>`<b>+${6*r}%</b> armor. You recover <b>${(.3*r).toFixed(1)}%</b> of your maximum life every second.`},
 spores:{t:3,row:1,col:3,name:'Rot Bloom',icon:'sk_spores',type:'A',mp:18,cd:5,el:'nature',sm:2.3,d:r=>`Mushrooms swell at the cursor and burst for <b>${SD('spores',r)}</b> base nature damage. The cloud they leave lasts 5 seconds. Twice a second it deals <b>${SD('spores',r,SPORE)}</b> base nature damage, and enemies in it are slowed.`},
 steady:{t:3,row:2,col:0,name:'Steady Hand',icon:'ps_steady',type:'P',d:r=>`Your arrows deal <b>${12*r}%</b> increased damage and have <b>+${3*r}%</b> critical chance.`},
 mark:{t:3,row:1,col:1,name:'Mark of the Hunt',icon:'sk_mark',type:'A',mp:6,cd:2,d:r=>`The enemy nearest the cursor is marked for 10 seconds. It takes <b>${22+3*r}%</b> more damage from you and your allies, and your wolves go for it first.`},
 wolf:{t:3,row:2,col:2,name:'Call the Old Wolf',icon:'sk_wolf',type:'A',mp:30,cd:14,el:'nature',sm:6.62,n:()=>1,d:(r,x=0)=>`Summon a great wolf who hunts beside you until it falls.${x?` You can keep <b>${1+x}</b>.`:''} It has <b>${SL('wolf',r)}</b> life and bites for <b>${SD('wolf',r)}</b> base nature damage. Casting again heals it.`},
 grove:{t:3,row:2,col:3,name:'Green Mercy',icon:'sk_grove',type:'A',mp:24,cd:18,d:r=>`Grow a grove at the cursor for 7 seconds. You and your allies heal <b>${(3.2+.4*r).toFixed(1)}%</b> of maximum life every second inside it, and enemies in it are slowed.`},
 rain:{t:3,row:3,col:0,name:'Black Rain',icon:'sk_rain',type:'A',mp:26,cd:9,m:r=>.52+.09*r,d:r=>`Arrows fall on the cursor for 4 seconds. They strike everything there ten times, each for <b>${pct(.52+.09*r)}</b> weapon damage.`},
 ricochet:{t:3,row:3,col:1,max:3,name:'Second Quarry',icon:'ps_ricochet',type:'P',d:r=>`Arrows that hit have a <b>${16*r}%</b> chance to leap to another enemy within 5.5m.`},
 pack:{t:3,row:3,col:2,req:'wolf',name:'Alpha',icon:'ps_pack',type:'P',d:r=>`Your wolves have <b>${20*r}%</b> increased damage, <b>+${15*r}%</b> life and heal faster. Each bite of the old wolf restores <b>${(.4*r).toFixed(1)}%</b> of your maximum life, and each bite of a spirit wolf <b>${(.1*r).toFixed(1)}%</b>.`},
 hunt:{t:3,row:3,col:3,name:'The Wild Hunt',icon:'sk_hunt',type:'A',mp:30,cd:9,el:'nature',sm:6.4,d:(r,x=0)=>`<b>${HUNT.n+x}</b> spirit wolves race past you toward the cursor. What they run into takes <b>${SD('hunt',r)}</b> base nature damage and is stunned for 0.8 seconds. A wolf that strikes something or comes to the end of its run stays for ${HUNT.t} seconds and fights as your ally. Each has <b>${SL('hunt',r)}</b> life and bites for <b>${SD('hunt',r,HUNT.bite)}</b> base nature damage.`},
 // ---- the small passives between skills: row .5 sits between rows 0 and 1, and so on. What opens a row is points in the tree (ROW_REQ).
 // Only a passive that does nothing without a certain skill asks for that skill, so no branch is longer than two
 swing:{t:0,row:.5,col:0,max:1,req:'cleave',name:'The Wide Swing',icon:'ps_swing',type:'P',d:r=>`Red Harvest, Gravefall and Widowmaker reach <b>${20*r}%</b> further.`},
 heft:{t:0,row:2,col:0,max:3,name:'Dead Weight',icon:'ps_heft',type:'P',d:r=>`<b>${12*r}%</b> increased damage to stunned enemies.`},
 scar:{t:0,row:1.5,col:3,max:3,name:'Scar Tissue',icon:'ps_scar',type:'P',d:r=>`<b>+${3*r}%</b> damage reduction.`},
 runup:{t:0,row:.5,col:3,max:3,req:'charge',name:'No Standing Still',icon:'ps_runup',type:'P',d:r=>`<b>+${3*r}%</b> movement speed. Headlong and The Long Arm have <b>+${15*r}%</b> cooldown recovery.`},
 grudge:{t:0,row:2.5,col:3,max:3,req:'bulwark',name:'Long Grudge',icon:'ps_grudge',type:'P',d:r=>`For 4 seconds after you are hurt, <b>${8*r}%</b> increased damage.`},
 tinder:{t:1,row:2.5,col:0,max:3,name:'Dry Tinder',icon:'ps_tinder',type:'P',d:r=>`<b>${10*r}%</b> increased damage to burning enemies.`},
 embers:{t:1,row:2.5,col:1,max:3,name:'Banked Coals',icon:'ps_embers',type:'P',d:r=>`Ember Wisps, Pyre Wall, Burning Effigy, Wandering Star and Black Weather last <b>${13*r}%</b> longer.`},
 lungs:{t:1,row:1.5,col:1,max:3,name:'Ash in the Lungs',icon:'ps_lungs',type:'P',d:r=>`<b>+${4*r}%</b> damage reduction, and another <b>+${6*r}%</b> against burning enemies.`},
 ions:{t:1,row:1.5,col:2,max:3,name:'Smell of Rain',icon:'ps_ions',type:'P',d:r=>`Your skills cost <b>${8*r}%</b> less mana, and <b>+${6*r}%</b> damage reduction.`},
 farfork:{t:1,row:.5,col:3,max:3,req:'static',name:'The Far Fork',icon:'ps_arc',type:'P',d:r=>`Static Halo, Forked Tongue, Wandering Star and Black Weather reach <b>${12*r}%</b> further.`},
 tempest:{t:1,row:1.5,col:3,max:3,name:'Gathering Dark',icon:'ps_tempest',type:'P',d:r=>`Each lightning hit gives <b>${2*r}%</b> increased spell damage for 4 seconds. Stacks 5 times.`},
 // useful to any build, not only to fire and lightning
 candle:{t:1,row:.5,col:1,name:'Short Candle',icon:'ps_candle',type:'P',d:r=>`<b>+${4*r}%</b> cooldown recovery.`},
 breadth:{t:1,row:2,col:0,name:'Room to Burn',icon:'ps_breadth',type:'P',d:r=>`<b>+${5*r}%</b> area of effect.`},
 weathers:{t:1,row:2.5,col:2,name:'All Weathers',icon:'ps_weathers',type:'P',d:r=>`<b>${7*r}%</b> increased fire, lightning and cold damage.`},
 trail:{t:2,row:1.5,col:1,max:3,name:'Cold Trail',icon:'ps_mourn',type:'P',d:r=>`For 4 seconds after you use a movement ability, <b>${10*r}%</b> increased damage.`},
 marrow:{t:2,row:2.5,col:0,max:3,req:'drain',name:'Thick Marrow',icon:'ps_marrow',type:'P',d:r=>`Leech Rite heals <b>${13*r}%</b> more, and Bone Ward absorbs <b>${13*r}%</b> more.`},
 brittle:{t:2,row:.5,col:2,max:3,req:'ice',name:'Brittle',icon:'ps_brittle',type:'P',d:r=>`<b>${10*r}%</b> increased damage to slowed and frozen enemies.`},
 numb:{t:2,row:2.5,col:2,max:3,name:'Numb Fingers',icon:'ps_numb',type:'P',d:r=>`<b>+${5*r}%</b> damage reduction against slowed enemies.`},
 longnight:{t:2,row:1.5,col:2,name:'The Long Night',icon:'ps_deepcold',type:'P',d:r=>`<b>${14*r}%</b> increased cold damage.`},
 earth:{t:2,row:.5,col:3,max:3,req:'zombie',name:'Packed Earth',icon:'ps_gravedirt',type:'P',d:r=>`Your risen dead have <b>+${12*r}%</b> damage reduction.`},
 fletch:{t:3,row:.5,col:0,max:3,req:'arrow',name:'Grey Goose',icon:'ps_fletch',type:'P',d:r=>`Your arrows have a <b>${14*r}%</b> chance to pierce what they hit.`},
 barbs:{t:3,row:.5,col:1,max:3,req:'trap',name:'Barbed Iron',icon:'ps_barbs',type:'P',d:r=>`<b>${14*r}%</b> increased bleeding damage. Iron Jaws stuns for <b>${(.3*r).toFixed(1)}</b> seconds longer.`},
 thorned:{t:3,row:.5,col:3,name:'Thorned Earth',icon:'ps_thorned',type:'P',d:r=>`<b>${9*r}%</b> increased nature damage.`},
 season:{t:3,row:1.5,col:3,max:3,name:'Long Season',icon:'ps_season',type:'P',d:r=>`Grave Hornets, Grasping Roots, Rot Bloom and Green Mercy last <b>${13*r}%</b> longer.`},
 moon:{t:3,row:2.5,col:3,max:3,name:'Blood Moon',icon:'ps_moon',type:'P',d:r=>`<b>${8*r}%</b> increased damage while you have an ally.`},
 // ---- 0.1.0: more ways to move, passives for barrier, block, dodge and shadow, and the masteries
 burrow:{t:2,row:1,col:1,name:'Shallow Grave',icon:'sk_burrow',type:'A',mp:14,cd:5,el:'grave',sm:1.7,d:r=>`Sink into the ground and dig to the cursor. Nothing can hurt you on the way. Where you come up you deal <b>${SD('burrow',r)}</b> base shadow damage around you and leave enemies slowed.`},
 herd:{t:3,row:2,col:1,name:'Run of the Stag',icon:'sk_herd',type:'A',mp:12,cd:12,d:r=>`For 4 seconds you move <b>${55+3*r}%</b> faster and cannot be slowed.`},
 gate:{t:0,row:1.5,col:1,name:'Behind the Gate',icon:'ps_gate',type:'P',d:r=>`While you hold a shield, <b>+${3*r}%</b> chance to block and <b>${7*r}%</b> increased physical damage.`},
 glass:{t:1,row:1.5,col:0,name:'Under Glass',icon:'ps_glass',type:'P',sm:.5,d:r=>`You have a barrier of <b>${6*r}%</b> of your maximum life, on top of what your gear gives. Enemies that hit you burn for 4 seconds, taking <b>${SD('glass',r)}</b> base fire damage every second.`},
 gloom:{t:2,row:.5,col:0,name:'No Lamp Lit',icon:'ps_gloom',type:'P',d:r=>`<b>${11*r}%</b> increased shadow damage.`},
 comfort:{t:2,row:1.5,col:0,name:'Cage of Ribs',icon:'ps_comfort',type:'P',max:3,d:r=>`You have a barrier of <b>${5*r}%</b> of your maximum life, on top of what your gear gives. Your barrier comes back <b>${(.7*r).toFixed(1)}</b> seconds sooner.`},
 deer:{t:3,row:.5,col:2,name:'Light on the Leaves',icon:'ps_deer',type:'P',d:r=>`<b>+${2*r}%</b> chance to dodge.`},
 // mast: only one of these can be learned, in all the trees together
 colossus:{t:0,row:3.5,col:1,max:1,mast:1,name:'Colossus',icon:'m_colossus',type:'P',d:()=>`With a two-handed melee weapon you have <b>20%</b> more physical damage and <b>+20%</b> size of strikes and projectiles.`},
 shut:{t:0,row:3.5,col:2,max:1,mast:1,name:'The Shut Gate',icon:'m_shut',type:'P',m:()=>3,d:()=>`With a shield you have <b>+15%</b> chance to block, and your limit is <b>65%</b>. Each block strikes everything within 3m for <b>300%</b> weapon damage, up to twice a second.`},
 pyre:{t:1,row:3.5,col:1,max:1,mast:1,name:'The Last Pyre',icon:'m_pyre',type:'P',d:()=>`<b>20%</b> more fire damage. Burning enemies take <b>100%</b> more burning damage.`},
 eye:{t:1,row:3.5,col:2,max:1,mast:1,name:'Eye of the Storm',icon:'m_eye',type:'P',d:()=>`<b>20%</b> more lightning damage. Your lightning hits have a <b>25%</b> chance to leap to another enemy within 5m for <b>60%</b> of the damage.`},
 lord:{t:2,row:3.5,col:2,max:1,mast:1,name:'Lord of the Drowned',icon:'m_lord',type:'P',d:()=>`You can keep one more of every companion you summon. Your allies deal <b>20%</b> more damage and have <b>+30%</b> life.`},
 deep:{t:2,row:3.5,col:1,max:1,mast:1,name:'The Deep Cold',icon:'m_cold',type:'P',d:()=>`<b>20%</b> more cold damage and <b>20%</b> more shadow damage. Killing a slowed, frozen or cursed enemy restores <b>8%</b> of your barrier and mana.`},
 hunter:{t:3,row:3.5,col:1,max:1,mast:1,name:'First Huntsman',icon:'m_hunter',type:'P',d:()=>`<b>20%</b> more ranged damage while no enemy is within 3m of you.`},
 beast:{t:3,row:3.5,col:2,max:1,mast:1,name:'Skin of the Beast',icon:'m_beast',type:'P',d:()=>`<b>20%</b> more nature damage and <b>+10%</b> chance to dodge. Dodging heals you for <b>3%</b> of your maximum life.`}
};
for(const k in SKILLS)SKILLS[k].id=k;
// what an item adds to a skill's numbers, passed to its description as x. w = the powers in effect (calcStats().pw)
const GEAR_X={volley:w=>w.fletcher?3:0,zombie:w=>w.packlord||0,archers:w=>w.packlord||0,golem:w=>w.packlord||0,wolf:w=>w.packlord||0,swarm:w=>w.packlord||0,hunt:w=>w.packlord||0,trap:w=>w.jaws?1:0,whirl:()=>[Game.whirlT(),Game.whirlN()]};
// points needed in a tree before each row opens
const ROW_REQ={0:0,.5:2,1:4,1.5:7,2:10,2.5:14,3:18,3.5:30};
// points that fit into a skill: 10 for those that are used, 5 for passives, unless it says otherwise
const maxOf=id=>SKILLS[id].max||(SKILLS[id].type==='A'?10:5);
// points needed in a tree before a skill that is used can get its 4th point, 5th and so on. The first three only need the row to be open.
// Normal ends near level 20 and Hard near 33, which is what the 5th and the 9th are set by
const POINT_REQ=[0,0,0,0,12,20,23,27,30,33,36];
// points needed in its tree before skill id can get point n
const reqOf=(id,n)=>Math.max(ROW_REQ[SKILLS[id].row],SKILLS[id].type==='A'?POINT_REQ[n]||0:0);
// the mastery among these skills, if there is one
const mastery=sk=>Object.keys(sk).find(k=>SKILLS[k]?.mast);
// ---------------------------------------------------------------- items
const SLOTS=['helm','amulet','weapon','chest','shield','gloves','belt','boots','ring1','ring2'];
const SLOT_NAME={weapon:'Weapon',shield:'Off hand',helm:'Helm',chest:'Armor',gloves:'Gloves',boots:'Boots',belt:'Belt',ring:'Ring',ring1:'Ring',ring2:'Ring',amulet:'Amulet'};
// base types: [names by tier], icon(s) by tier half
const BASES=[
 {k:'sword',slot:'weapon',names:['Notched Sword','Pilgrim Blade','Longsword','Knight\u2019s Sword','Headsman\u2019s Sword','Reliquary Blade'],ic:['sword','sword2'],dm:1,sp:1.25,w:3},
 {k:'axe',slot:'weapon',names:['Woodcutter\u2019s Axe','Bearded Axe','War Axe','Gallows Axe','Doom Axe','Widow Axe'],ic:['axe','axe'],dm:1.25,sp:1,w:2},
 {k:'mace',slot:'weapon',names:['Cudgel','Spiked Mace','Morning Star','Flanged Mace','Bishop\u2019s Hammer','Martyr\u2019s Star'],ic:['mace','mace'],dm:1.15,sp:1.08,w:2,imp:{armorP:4}},
 // two = takes both hands. What they give up in the off hand they get back in damage, and in stronger affixes (mul)
 {k:'greatsword',slot:'weapon',two:1,names:['Rusted Greatsword','Claymore','Zweihander','Knight\u2019s Greatsword','Executioner\u2019s Sword','Sword of the Long Vigil'],ic:['t_sword','t_sword'],dm:1.75,sp:1.08,w:1.1,mul:1.5},
 {k:'greataxe',slot:'weapon',two:1,names:['Timber Axe','Great Axe','Battle Axe','Gibbet Axe','Ruin Axe','Axe of the Last Widow'],ic:['t_axe','t_axe'],dm:2.1,sp:0.88,w:1.1,mul:1.5},
 // held in the main hand by one relic only (w: 0). A blade whose Strike deals nature damage, and which raises nature spells as a wand would
 {k:'fang',slot:'weapon',noun:'Dagger',names:['Fang','Fang','Fang','Fang','Fang','Fang'],ic:['h_fang','h_fang'],dm:.92,sp:1.4,w:0,el:'nature',sel:'nature',sl:1},
 {k:'maul',slot:'weapon',two:1,names:['Post Maul','Great Hammer','War Maul','Bell Hammer','Cathedral Maul','Maul of the Saints'],ic:['t_maul','t_maul'],dm:1.95,sp:0.94,w:1.1,mul:1.5,imp:{armorP:8}},
 {k:'halberd',slot:'weapon',two:1,names:['Bill Hook','Halberd','Glaive','Guard\u2019s Halberd','Black Halberd','Halberd of the Gate'],ic:['t_spear','t_spear'],dm:1.65,sp:1.14,w:1.1,mul:1.5,own:{size:.8}},
 {k:'staff',slot:'weapon',two:1,mul:1.5,names:['Gnarled Staff','Ash Staff','Hexwood Staff','Violet Staff','Elder Staff','Staff of the Choir'],ic:['staff','staff'],dm:1.05,sp:1.05,w:2,ranged:1,sl:2,imp:{magic:12}},
 {k:'wand',slot:'weapon',names:['Bone Wand','Finger-Bone Wand','Skull Wand','Grim Wand','Ossein Wand','Saint\u2019s Femur'],ic:['wand','wand'],dm:.82,sp:1.4,w:2,ranged:1,sl:1,imp:{mpRegen:1}},
 {k:'bow',slot:'weapon',names:['Crooked Bow','Short Bow','Hunting Bow','Longbow','Yew Warbow','Bow of the Vigil'],ic:['bow','bow2'],dm:.95,sp:1.22,w:2.5,ranged:2,imp:{crit:3}},
 {k:'shield',slot:'shield',noun:'Shield',names:['Plank Shield','Round Shield','Iron Targe','Heater Shield','Tower Shield','Aegis of Bells'],ic:['shield','shield2'],ar:1.2,w:3,own:{block:1}},
 // the rest of what the off hand can hold (the slot is still called shield inside, so that old saves keep working). need = the main weapon it
 // works with: 0 melee, 1 staves and wands, 2 bows; without one it does nothing. Those also double Strike. roll = the affixes it can have,
 // and mul = how strong they are next to those on other gear, so that a shield is still worth wearing
 {k:'quiver',slot:'shield',noun:'Quiver',need:2,names:['Bark Quiver','Hide Quiver','Hunter\u2019s Quiver','War Quiver','Warden\u2019s Quiver','Quiver of the Vigil'],ic:['o_quiver','o_quiver'],w:1.5,imp:{as:5},own:{range:.55},mul:.6,roll:['range','dmg','crit','critD','as','ms','bleed','size','leech','hp'],rn:['Flight','Volley','Nest']},
 {k:'dagger',slot:'shield',noun:'Off-hand weapon',need:0,names:['Paring Knife','Dirk','Parrying Dagger','Stiletto','Misericorde','Widow\u2019s Needle'],ic:['o_dagger','o_dagger'],dm:.27,w:1.5,own:{crit:.5},mul:.8,roll:['melee','dmg','crit','critD','as','bleed','leech','size','hp','thorns'],rn:['Sting','Whisper','Tooth']},
 {k:'offwand',slot:'shield',noun:'Off-hand wand',need:1,names:['Twig Wand','Birch Rod','Hazel Wand','Bone Rod','Silver Wand','Candle-Bearer\u2019s Wand'],ic:['o_wand','o_wand'],dm:.22,w:1.5,own:{magic:.4},mul:.6,roll:['magic','dfire','dstorm','dcold','dnature','dgrave','crit','critD','as','mp','mpRegen','area','cdr','size'],rn:['Spark','Murmur','Finger']},
 {k:'tome',slot:'shield',noun:'Tome',names:['Damp Hymnal','Prayer Book','Book of Hours','Grimoire','Black Psalter','Canon of the Quiet'],ic:['o_tome','o_tome'],w:1.3,own:{mp:1,cdr:.6},mul:.7,roll:['magic','dfire','dstorm','dcold','dnature','dgrave','mp','mpRegen','cdr','area','hp','crit'],rn:['Verses','Testament','Script']},
 {k:'idol',slot:'shield',noun:'Idol',names:['Carved Doll','Bone Idol','Saint\u2019s Effigy','Horned Idol','Reliquary','Household God'],ic:['o_idol','o_idol'],w:1.3,own:{ally:1,hpRegen:.6},mul:.8,roll:['ally','hp','hpRegen','mp','mpRegen','cdr','armorP','mf','area'],rn:['Keeper','Vigil','Witness']},
 // armor comes in three weights. arm = cloth, leather or plate, which decides what else it can roll
 {k:'hood',slot:'helm',arm:'cloth',names:['Rag Hood','Wool Hood','Acolyte Hood','Shroud Hood','Vesper Hood','Hierophant Hood'],ic:['c_helm','c_helm'],ar:0.45,w:1.1},
 {k:'cap',slot:'helm',arm:'leather',names:['Hide Cap','Leather Cap','Studded Cap','Hunter\u2019s Cap','Ranger\u2019s Cap','Nightstalker Cap'],ic:['l_helm','l_helm'],ar:0.65,w:1.1},
 {k:'helm',slot:'helm',arm:'plate',names:['Iron Cap','Kettle Helm','Bascinet','Visored Helm','Great Helm','Crown of Horns'],ic:['helm','helm2'],ar:0.9,w:1.1},
 {k:'cloth',slot:'chest',arm:'cloth',names:['Traveler\u2019s Tunic','Quilted Coat','Acolyte Robe','Shroud Robe','Vesper Robe','Hierophant Robe'],ic:['armor','armor'],ar:.75,look:0,w:1.2,imp:{mp:10}},
 {k:'leather',slot:'chest',arm:'leather',names:['Worn Leathers','Studded Leather','Ring Mail','Brigandine','Hunter\u2019s Mail','Nightstalker Mail'],ic:['armor2','armor2'],ar:1.15,look:1,w:1.2},
 {k:'plate',slot:'chest',arm:'plate',names:['Battered Plate','Field Plate','Knight\u2019s Plate','Gothic Plate','Templar Plate','Cathedral Plate'],ic:['armor3','armor3'],ar:1.7,look:2,w:1.2,min:4},
 {k:'wraps',slot:'gloves',arm:'cloth',names:['Rag Wraps','Linen Gloves','Acolyte Gloves','Shroud Gloves','Vesper Gloves','Hierophant Gloves'],ic:['c_gloves','c_gloves'],ar:0.3,w:1},
 {k:'hidegloves',slot:'gloves',arm:'leather',names:['Worn Gloves','Leather Gloves','Studded Gloves','Hunter\u2019s Gloves','Ranger\u2019s Gloves','Nightstalker Gloves'],ic:['gloves','gloves'],ar:0.42,w:1},
 {k:'gloves',slot:'gloves',arm:'plate',names:['Iron Gloves','Chain Gloves','Plated Gloves','Gauntlets','War Gauntlets','Penitent\u2019s Hands'],ic:['gloves2','gloves2'],ar:0.58,w:1},
 {k:'shoes',slot:'boots',arm:'cloth',names:['Rag Shoes','Felt Shoes','Acolyte Shoes','Shroud Shoes','Vesper Shoes','Hierophant Shoes'],ic:['c_boots','c_boots'],ar:0.3,w:1},
 {k:'hideboots',slot:'boots',arm:'leather',names:['Worn Boots','Riding Boots','Studded Boots','Hunter\u2019s Boots','Ranger\u2019s Boots','Nightstalker Boots'],ic:['boots','boots'],ar:0.42,w:1},
 {k:'boots',slot:'boots',arm:'plate',names:['Iron Boots','Chain Boots','Plated Boots','Greaves','War Greaves','Gravewalkers'],ic:['boots2','boots2'],ar:0.58,w:1},
 {k:'sash',slot:'belt',arm:'cloth',names:['Rope Belt','Cloth Sash','Acolyte Sash','Shroud Sash','Vesper Sash','Hierophant Sash'],ic:['c_belt','c_belt'],ar:0.22,w:0.85},
 {k:'strap',slot:'belt',arm:'leather',names:['Hide Belt','Leather Belt','Studded Belt','Hunter\u2019s Belt','Ranger\u2019s Belt','Nightstalker Belt'],ic:['belt','belt'],ar:0.33,w:0.85},
 {k:'belt',slot:'belt',arm:'plate',names:['Iron Belt','Chain Belt','Heavy Belt','Plated Belt','War Belt','Hangman\u2019s Cinch'],ic:['p_belt','p_belt'],ar:0.45,w:0.85},
 {k:'ring',slot:'ring',names:['Ring','Ring','Signet','Signet','Seal','Seal'],ic:['ring','ring2'],w:3},
 {k:'amulet',slot:'amulet',names:['Amulet','Amulet','Pendant','Pendant','Rosary','Rosary'],ic:['amulet','amulet2'],w:2},
 // made in one act only. own = an affix they always carry, as a share of a full roll
 {k:'flail',act:0,slot:'weapon',names:['Sexton\u2019s Flail','Toller\u2019s Flail','Bell Flail','Dirge Flail','Vesper Flail','Hollowmere Knell'],ic:['g_flail','g_flail'],dm:1.22,sp:1.04,w:6,own:{cdr:.7}},
 {k:'crossbow',act:0,slot:'weapon',names:['Poacher\u2019s Crossbow','Gaol Crossbow','Bell-Tower Crossbow','Gallows Crossbow','Inquisitor\u2019s Crossbow','The Last Argument'],ic:['g_crossbow','g_crossbow'],dm:1.32,sp:.92,w:3.5,ranged:2,own:{crit:.8}},
 {k:'veil',act:0,slot:'helm',arm:'cloth',names:['Mourning Veil','Widow\u2019s Veil','Black Cowl','Cantor\u2019s Cowl','Penitent\u2019s Cowl','Veil of the Quiet'],ic:['g_veil','g_veil'],ar:.5,w:3,own:{mp:.8}},
 {k:'coffin',act:0,slot:'shield',noun:'Shield',names:['Coffin Lid','Grave Board','Pall Shield','Ossuary Door','Crypt Door','Lid of the Last Rite'],ic:['g_coffin','g_coffin'],ar:1.15,w:6,own:{block:1,hp:.7}},
 {k:'khopesh',act:1,slot:'weapon',names:['Bronze Khopesh','Reaper\u2019s Khopesh','Tomb Khopesh','Guard\u2019s Khopesh','Royal Khopesh','Khopesh of Kings'],ic:['g_khopesh','g_khopesh'],dm:1.06,sp:1.2,w:6,own:{critD:.8}},
 {k:'sunrod',act:1,slot:'weapon',two:1,mul:1.5,names:['Reed Rod','Scribe\u2019s Rod','Temple Rod','Gilded Rod','Royal Rod','Rod of the Nine Kings'],ic:['g_sunrod','g_sunrod'],dm:1.08,sp:1.06,w:3.5,ranged:1,sl:2,own:{magic:.8}},
 {k:'hornbow',act:1,slot:'weapon',names:['Goat-Horn Bow','Caravan Bow','Gilded Bow','Charioteer\u2019s Bow','Royal Horn Bow','Bow of the Nine Suns'],ic:['g_hornbow','g_hornbow'],dm:.86,sp:1.42,w:3.5,ranged:2,own:{as:.8}},
 {k:'mask',act:1,slot:'helm',arm:'leather',names:['Clay Mask','Funeral Mask','Painted Mask','Gilt Mask','Royal Mask','Death Mask'],ic:['g_mask','g_mask'],ar:.66,w:3,own:{crit:.8}},
 {k:'scale',act:1,slot:'chest',arm:'leather',names:['Beaded Vest','Scale Vest','Temple Scale','Jackal Scale','Royal Scale','Scale of the Nine Kings'],ic:['g_scale','g_scale'],ar:1.25,look:1,w:2.4,own:{as:.7}},
 {k:'cleaver',act:2,slot:'weapon',names:['Ice Axe','Bearded Cleaver','Brute Cleaver','Glacier Cleaver','Jarl\u2019s Cleaver','Cleaver of the North'],ic:['g_cleaver','g_cleaver'],dm:1.42,sp:.92,w:6,own:{hp:.8}},
 {k:'icicle',act:2,slot:'weapon',names:['Splinter Wand','Antler Wand','Tusk Wand','Rune Wand','Jarl\u2019s Wand','Wand of the Pass'],ic:['g_icicle','g_icicle'],dm:.84,sp:1.42,w:3.5,ranged:1,sl:1,own:{crit:.8}},
 {k:'greatbow',act:2,slot:'weapon',names:['Driftwood Bow','Whalebone Bow','Tusk Bow','Giant\u2019s Bow','Jarl\u2019s Great Bow','Great Bow of the Ice'],ic:['g_greatbow','g_greatbow'],dm:1.42,sp:.86,w:3.5,ranged:2,own:{critD:.9}},
 {k:'furs',act:2,slot:'chest',arm:'leather',names:['Wolf Furs','Trapper\u2019s Furs','Bear Furs','Brute Hide','Jarl\u2019s Mantle','Mantle of the Pass'],ic:['g_furs','g_furs'],ar:1.3,look:1,w:2.4,own:{hpRegen:.9}},
 {k:'wolf',act:2,slot:'helm',arm:'leather',names:['Wolf Hood','Snarling Hood','Dire Hood','Fenrisk Hood','Alpha\u2019s Hood','Hood of the First Wolf'],ic:['g_wolf','g_wolf'],ar:.75,w:3,own:{hp:.7}}];
const RAR=[{n:'Common',c:'#b9b2a6',m:1,g:'185,178,166'},{n:'Magic',c:'#7d9cff',m:1.12,g:'90,120,255'},{n:'Rare',c:'#f0d264',m:1.25,g:'240,205,80'},{n:'Relic',c:'#e8803a',m:1.42,g:'255,120,40'},{n:'Sovereign',c:'#ff6f8a',m:1.6,g:'255,60,95'}];
// affixes: value = (a + b*ilvl) * roll. on = which base types can roll it, where the slot alone does not decide
const AFF={
 // for one way of fighting: Game.styleOf says which of these a hit counts as
 melee:{pre:'Brutal',suf:'of the Butcher',a:8,b:1.6,t:v=>`${v}% increased melee damage`,s:['weapon','ring','helm','chest','gloves'],arm:['plate'],on:b=>!b.ranged},
 range:{pre:'Far-Sighted',suf:'of the Hunt',a:8,b:1.6,t:v=>`${v}% increased ranged damage`,s:['weapon','ring','helm','chest','gloves'],arm:['leather'],on:b=>b.slot!=='weapon'||b.ranged===2},
 magic:{pre:'Occult',suf:'of the Occult',a:8,b:1.6,t:v=>`${v}% increased spell damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['cloth'],on:b=>b.slot!=='weapon'||b.ranged===1},
 // for one element. w = how often an affix is picked, next to 1 for the rest
 dphys:{pre:'Heavy',suf:'of the Anvil',a:10,b:1.9,w:.6,t:v=>`${v}% increased physical damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['leather','plate'],on:b=>b.slot!=='weapon'||!b.ranged||b.ranged===2},
 dfire:{pre:'Smouldering',suf:'of Embers',a:10,b:1.9,w:.4,t:v=>`${v}% increased fire damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['cloth'],on:b=>b.slot!=='weapon'||b.ranged===1},
 dstorm:{pre:'Crackling',suf:'of Storms',a:10,b:1.9,w:.4,t:v=>`${v}% increased lightning damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['cloth'],on:b=>b.slot!=='weapon'||b.ranged===1},
 dcold:{pre:'Frozen',suf:'of Winter',a:10,b:1.9,w:.4,t:v=>`${v}% increased cold damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['cloth'],on:b=>b.slot!=='weapon'||b.ranged===1},
 dnature:{pre:'Wild',suf:'of Thorn and Root',a:10,b:1.9,w:.4,t:v=>`${v}% increased nature damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['cloth'],on:b=>b.slot!=='weapon'||b.ranged===1},
 dgrave:{pre:'Dim',suf:'of Dusk',a:10,b:1.9,w:.4,t:v=>`${v}% increased shadow damage`,s:['weapon','ring','amulet','helm','chest','gloves'],arm:['cloth'],on:b=>b.slot!=='weapon'||b.ranged===1},
 bleed:{pre:'Jagged',suf:'of Open Wounds',a:12,b:1.4,t:v=>`${v}% increased bleeding damage`,s:['weapon','amulet','gloves','belt'],arm:['leather','plate'],on:b=>b.ranged!==1},
 ally:{pre:'Shepherding',suf:'of the Pack',a:6,b:.7,t:v=>`${v}% increased damage and life for your allies`,s:['helm','amulet','belt','chest'],arm:['cloth','leather']},
 hp:{pre:'Hale',suf:'of the Ox',a:8,b:3.4,t:v=>`+${v} life`,s:['helm','chest','belt','shield','ring','amulet','boots','gloves']},
 mp:{pre:'Seeing',suf:'of the Well',a:6,b:1.7,t:v=>`+${v} mana`,s:['helm','chest','belt','boots','ring','amulet','weapon'],arm:['cloth']},
 armorP:{pre:'Warded',suf:'of the Wall',a:6,b:.7,t:v=>`+${v}% armor`,s:['helm','chest','shield','gloves','boots','belt'],arm:['leather','plate']},
 dmg:{pre:'Cruel',suf:'of Slaughter',a:5,b:1.1,w:.35,t:v=>`${v}% increased damage`,s:['weapon','weapon','ring','amulet','gloves']},
 crit:{pre:'Keen',suf:'of Piercing',a:2,b:.13,t:v=>`+${v}% critical chance`,s:['weapon','ring','amulet','gloves']},
 critD:{pre:'Vicious',suf:'of Ruin',a:10,b:1.1,t:v=>`+${v}% critical damage`,s:['weapon','ring','amulet']},
 as:{pre:'Swift',suf:'of Haste',a:4,b:.3,t:v=>`+${v}% attack speed`,s:['weapon','gloves','ring'],arm:['cloth','leather']},
 ms:{pre:'Fleet',suf:'of the Hare',a:4,b:.3,t:v=>`+${v}% movement speed`,s:['boots','boots','belt']},
 leech:{pre:'Thirsting',suf:'of the Leech',a:1.5,b:.07,t:v=>`${v}% of damage returned as life`,s:['weapon','ring','amulet','gloves'],arm:['leather','plate'],f:1},
 hpRegen:{pre:'Mending',suf:'of Rest',a:.6,b:.16,t:v=>`+${v} life per second`,s:['belt','chest','amulet','ring','helm'],f:1},
 mpRegen:{pre:'Quiet',suf:'of Stillness',a:.4,b:.07,t:v=>`+${v} mana per second`,s:['helm','amulet','ring','weapon'],arm:['cloth'],f:1},
 // ways not to be hurt. Barrier only comes on cloth, dodge on leather, and block on shields
 barrier:{pre:'Veiled',suf:'of the Veil',a:8,b:4,t:v=>`+${v} barrier`,s:['helm','chest','gloves','boots','belt'],arm:['cloth']},
 dodge:{pre:'Slippery',suf:'of Smoke',a:2,b:.06,t:v=>`+${v}% chance to dodge`,s:['helm','chest','gloves','boots','belt'],arm:['leather']},
 block:{pre:'Stalwart',suf:'of the Gate',a:9,b:.1,t:v=>`+${v}% chance to block`,s:['shield']},
 dr:{pre:'Enduring',suf:'of Endurance',a:2,b:.07,w:.3,t:v=>`+${v}% damage reduction`,s:['helm','chest','gloves','boots','belt','shield','amulet']},
 rphys:{pre:'Tempered',suf:'of the Anvil Wall',a:7,b:.25,w:0.4,t:v=>`+${v}% physical damage reduction`,s:['helm','chest','gloves','boots','belt','shield','ring','amulet']},
 rfire:{pre:'Sooted',suf:'of the Hearth',a:7,b:.25,w:0.28,t:v=>`+${v}% fire damage reduction`,s:['helm','chest','gloves','boots','belt','shield','ring','amulet']},
 rstorm:{pre:'Grounded',suf:'of the Lightning Rod',a:7,b:.25,w:0.28,t:v=>`+${v}% lightning damage reduction`,s:['helm','chest','gloves','boots','belt','shield','ring','amulet']},
 rcold:{pre:'Lined',suf:'of the Long Fire',a:7,b:.25,w:0.28,t:v=>`+${v}% cold damage reduction`,s:['helm','chest','gloves','boots','belt','shield','ring','amulet']},
 rnature:{pre:'Tanned',suf:'of the Antidote',a:7,b:.25,w:0.28,t:v=>`+${v}% nature damage reduction`,s:['helm','chest','gloves','boots','belt','shield','ring','amulet']},
 rgrave:{pre:'Blessed',suf:'of the Lamp',a:7,b:.25,w:0.28,t:v=>`+${v}% shadow damage reduction`,s:['helm','chest','gloves','boots','belt','shield','ring','amulet']},
 // how big things are, not how hard they hit. Game.rch and Game.aoe apply these; SIZE_CAP is the most that gear can add up to
 size:{pre:'Sweeping',suf:'of the Giant',a:5,b:.2,t:v=>`+${v}% size of strikes and projectiles`,s:['weapon','gloves','ring','boots'],arm:['leather','plate']},
 area:{pre:'Spreading',suf:'of the Flood',a:4,b:.17,t:v=>`+${v}% area of effect`,s:['weapon','helm','amulet','belt'],arm:['cloth']},
 // levels for the spells of one element, on magic weapons only
 slfire:{pre:'Pyric',suf:'of the Pyre',a:.7,b:0,w:.2,t:v=>`+${v} to the level of your fire spells`,s:['weapon'],on:b=>b.ranged===1},slstorm:{pre:'Thundering',suf:'of Thunder',a:.7,b:0,w:.2,t:v=>`+${v} to the level of your lightning spells`,s:['weapon'],on:b=>b.ranged===1},
 slcold:{pre:'Rimed',suf:'of Rime',a:.7,b:0,w:.2,t:v=>`+${v} to the level of your cold spells`,s:['weapon'],on:b=>b.ranged===1},slnature:{pre:'Verdant',suf:'of the Green',a:.7,b:0,w:.2,t:v=>`+${v} to the level of your nature spells`,s:['weapon'],on:b=>b.ranged===1},slgrave:{pre:'Sepulchral',suf:'of the Grave',a:.7,b:0,w:.2,t:v=>`+${v} to the level of your shadow spells`,s:['weapon'],on:b=>b.ranged===1},
 mcd:{pre:'Restless',suf:'of the Road',a:10,b:.6,t:v=>`+${v}% cooldown recovery for movement abilities`,s:['boots']},
 cdr:{pre:'Tireless',suf:'of the Hourglass',a:4.5,b:.375,t:v=>`+${v}% cooldown recovery`,s:['helm','amulet','belt','shield']},
 thorns:{pre:'Barbed',suf:'of Thorns',a:3,b:1.6,t:v=>`Attackers take ${v} damage`,s:['chest','shield','helm'],arm:['plate']},
 gf:{pre:'Miser\u2019s',suf:'of Greed',a:10,b:1.2,t:v=>`+${v}% gold found`,s:['ring','amulet','belt','boots','gloves']},
 mf:{pre:'Lucky',suf:'of Omens',a:6,b:.7,t:v=>`+${v}% better chance of rare gear`,s:['ring','amulet','boots','helm']}};
const SIZE_CAP=75;
// the share of its damage that Strike does again with the off hand
// Abilities of the same kind (melee with a second weapon, ranged with a quiver, spells with a second wand) deal half that share more
const OFFHAND=.3;
// main weapons do this share of what they did before there was an off hand to add to them
const MAINHAND=.82;
const RARE_A=['Dread','Raven','Grim','Blood','Bone','Gloom','Ash','Hollow','Plague','Viper','Sorrow','Storm','Carrion','Doom','Night','Wraith'];
const RARE_B={weapon:['Bite','Song','Reaver','Fang','Edge','Wrath'],shield:['Ward','Bulwark','Aegis'],helm:['Crown','Visage','Cowl','Brow'],chest:['Shell','Shroud','Carapace','Mantle'],gloves:['Grasp','Clutch','Fist'],boots:['Tread','Stride','Track'],belt:['Coil','Girdle','Lash'],ring:['Loop','Knot','Band','Eye'],amulet:['Charm','Locket','Noose','Heart']};
// powers a relic can carry (pw), and what the tooltip says about them
const POWERS={explode:'Slain enemies burst in black fire.',skill:'+1 to every castable skill you have learned.',
 // the same for one tree: skillT0 to skillT3, by its place in TREES
 ...Object.fromEntries(TREES.map((t,i)=>['skillT'+i,`+1 to every castable skill you have learned in ${t.name}.`])),
 zap:'Critical hits call down lightning.',chill:'Anything that strikes you is slowed.',sear:'Your hits set enemies alight.',rime:'Your hits leave enemies slowed.',
 lances:'Every fourth Strike or melee ability throws out a ring of bone lances.',toll:'One skill in four tolls the bell, stunning and wounding everything near you.',undying:'A killing blow leaves you standing with 40% life, untouchable for 3 seconds. Once every 60 seconds.',
 sunfall:'One hit in eight drags a burning star down onto the enemy.',triad:'Every projectile you throw is joined by two lesser ones.',shroud:'Every 8 seconds, sand swallows one hit whole and stuns everything near you.',
 shatter:'Your hits leave enemies slowed. Slowed enemies shatter into ice shards when they die.',frostbite:'Your hits leave enemies slowed. You have 35% increased damage to slowed enemies.',winter:'A blizzard follows you, slowing and cutting everything it touches.',
 pierce:'Your arrows pass through everything they hit.',deadeye:'The farther your arrows fly, the more damage they deal, up to 40% more damage.',
 skewer:'Your arrows pass through everything, and deal 25% more damage for each enemy they have passed through.',noonfan:'Every fourth time you loose arrows, five shafts of sunlight follow them.',
 stagfall:'Critical hits with arrows freeze the enemy and burst into shards of ice.',
 // these change how a style or a single skill plays
 gash:'Your melee hits open wounds that bleed for 60% of the hit over 4 seconds. Three can add together.',barbed:'Your arrows are barbed. Enemies they hit bleed for 50% of the hit over 4 seconds. Three can add together.',hemo:'You have 30% increased damage to bleeding enemies.',
 bloodlet:'Bleeding enemies feed you: you heal for 10% of the bleeding damage you deal.',contagion:'When a bleeding enemy dies, its wounds open on everything nearby.',
 echo:'One spell in five is cast a second time, for free.',conflux:'A spell of a different element from your last one deals 35% more damage.',stars:'Fallen Star brings two lesser stars down beside it.',
 packlord:'You can keep one more of every companion you summon.',kinship:'While you have an ally, it takes 30% of every blow meant for you.',
 split:'Heartseeker splits in two on the first enemy it hits.',jaws:'Iron Jaws sets two traps at once, and you can keep twice as many.',spin:'Widowmaker has no cooldown, reaches 30% further and spins for one second longer.',stride:'Movement abilities have +100% cooldown recovery.',
 giant:'Every third swing of Strike, Red Harvest or Open Vein reaches 60% further.',ripple:'One in four bursts from your area skills ripples outward, striking again 50% wider for 40% of the damage.',
 lefthand:'Your off hand strikes as hard as your main hand.',fletcher:'Scattered Flight looses three more arrows.',overflow:'Your skills cost 25% less mana.',
 wheelcut:'Every third Strike or melee ability, your off hand cuts everything around you as hard as your main hand.',coldsteel:'One in four cuts of your off hand and one in ten hits of your melee abilities freeze the enemy. Against stunned and frozen enemies your off hand deals 200% more damage, and your melee abilities have 40% increased damage.',
 trine:'Your off hand throws three bolts instead of one, and does so after every third spell as well.',sunfletch:'Your arrows burst on the first enemy they hit, burning everything near for 35% of the damage.',
 refrain:'One skill in five costs no mana and can be used again at once, but never two in a row.',fullwell:'The fuller your mana, the higher your spell damage, up to 30% increased spell damage.',
 warband:'Your allies attack 35% faster.',
 reap:'Your melee hits kill enemies below 15% life outright, unless they are champions or bosses.',rebuke:'Each block restores 4% of your maximum life.',feint:'For 3 seconds after you dodge, you have 40% increased damage.',tide:'Your melee abilities strike a second time for 30% of the damage.',
 stillness:'You have 25% increased damage while your barrier holds.',ruin:'Your stuns last 50% longer, and you have 30% increased damage to stunned enemies.',wake:'Movement abilities restore 20% of your barrier.',
 pointblank:'Your arrows deal 25% more damage to enemies within 4m.',epitaph:'You have 40% increased shadow damage to enemies below half life.',graft:'Killing an enemy with a nature hit heals you and your allies for 3% of maximum life.',
 bastion:'Each block gives 8% more damage for 5 seconds. Stacks 5 times.',rupture:'Critical melee hits on a bleeding enemy deal a second of its bleeding at once.',chorus:'You and your allies deal 4% more damage for each ally you have, up to 32%.',
 charge:'Every fifth lightning hit on an enemy bursts, striking everything within 2.5m for 150% of the damage.',opening:'After you dodge, your next hit is a critical hit and deals 100% more damage.',
 bramble:'One nature hit in five leaps to 3 other enemies within 5m for 60% of the damage.',thaw:'When your barrier breaks, everything within 4m is frozen for 2 seconds and half of your barrier comes back. Once every 15 seconds.',reset:'Iron Jaws opens again after it snaps, twice.',
 swell:'Black Rain, Dead of Winter, Rot Bloom and Green Mercy spread 10% wider each second, up to 40%.'};
// each relic drops in one act
const RELICS=[
 {act:0,n:'Mourning Star',b:'mace',af:{melee:1.4,critD:1.4,hp:1},pw:'explode',l:'It fell the night the last bell cracked.'},
 {act:0,n:'The Quiet Heir',b:'sword',af:{as:1.7,leech:1.5,crit:1.3},l:'He killed his father between two breaths.'},
 {act:0,n:'Gallowmaid',b:'axe',af:{melee:1.7,crit:1.4,ms:1},l:'She counted every neck.'},
 {act:0,n:'Vigil\u2019s End',b:'staff',af:{magic:2,mp:1.5,mpRegen:1.5},pw:'skill',l:'Its last bearer is still standing, somewhere under the ash.'},
 {act:0,n:'Saint Orrin\u2019s Finger',b:'wand',sel:'storm',af:{magic:1.6,as:1.4,cdr:1.3},pw:'zap',l:'It still points at the guilty.'},
 {act:0,n:'The Hollow Crown',b:'helm',af:{hp:1.4,melee:1.5,cdr:1.5},pw:'skillT0',l:'Heavier for what it does not hold.'},
 {act:0,n:'Bellringer\u2019s Shroud',b:'cloth',af:{magic:1.5,mp:1.8,barrier:1.6},l:'The rope is sewn into the hem.'},
 {act:0,n:'Hide of the Moor Beast',b:'leather',af:{hp:1.7,hpRegen:2,dodge:1.3},l:'It healed for a week after it was skinned.'},
 {act:0,n:'Penance',b:'plate',af:{hp:1.7,thorns:3,armorP:1.6},l:'The spikes are on the inside, too.'},
 {act:2,n:'Winterwake',b:'shield',af:{armorP:1.7,hp:1.6,thorns:2},pw:'chill',l:'Breath freezes on its face even in June.'},
 {act:0,n:'Hands of the Midwife',b:'wraps',af:{as:1.6,crit:1.5,hp:1},l:'She delivered the king. She regretted it.'},
 {act:0,n:'Fen Striders',b:'hideboots',af:{ms:2.1,dodge:1.4,mf:1.5},l:'Leaves no print, leaves no echo.'},
 {act:0,n:'Hangman\u2019s Tithe',b:'sash',af:{gf:2.5,hp:1.5,cdr:1.3},l:'One coin for every drop.'},
 {act:0,n:'Oath of Vesper',b:'ring',af:{dmg:2.2,crit:1.2},l:'Worn on the hand that broke it.'},
 {act:0,n:'The Drowned Rosary',b:'amulet',af:{dgrave:1.5,hp:1.5,mpRegen:1.6},pw:'skillT2',l:'Forty beads. Forty names. Yours is wet.'},
 {act:1,n:'Crescent of Khet',b:'khopesh',af:{melee:1.5,as:1.4,leech:1},pw:'zap',l:'It was a sickle first. The harvest changed.'},
 {act:1,n:'Eye of the Sunless',b:'amulet',af:{crit:1.7,critD:1.6,mp:1.2},l:'It closed the day the sun was buried. It is opening.'},
 {act:2,n:'Grandfather\u2019s Tooth',b:'cleaver',af:{melee:1.5,hp:1.6,critD:1.3},pw:'explode',l:'He had others. He did not need this one back.'},
 {act:2,n:'Rimewalkers',b:'boots',af:{ms:1.9,armorP:1.7,rcold:1.8},pw:'chill',l:'The snow closes behind them.'},
 {act:2,n:'The Last Ember',b:'ring',af:{dmg:1.5,hpRegen:1.8,hp:1.2},pw:'skill',l:'Carried down from the summit in a dead man\u2019s mouth.'},
 {act:0,n:'An Apology in Iron',b:'flail',af:{melee:1.4,hp:1.5,cdr:1.3},pw:'explode',l:'The sexton rang it once for each of us. He meant well.'},
 {act:1,n:'The Noon That Stayed',b:'sunrod',sel:'fire',af:{magic:1.6,dfire:1.8,mp:1.4},pw:'sear',l:'The shadows in that village have not moved since.'},
 {act:1,n:'Mouth of the Dry Well',b:'mask',af:{magic:1.4,mp:1.7,cdr:1.6},l:'Put your ear to it. No, closer.'},
 {act:1,n:'Wrappings of the First Priest',b:'cloth',af:{magic:1.7,barrier:1.6,mp:1.6},pw:'skillT1',l:'He asked to be buried in the scripture. All of it.'},
 {act:1,n:'Scarab King\u2019s Shell',b:'shield',af:{armorP:1.8,thorns:3,hp:1.4},l:'Something still lives under the enamel.'},
 {act:1,n:'The Jackal\u2019s Due',b:'hidegloves',af:{as:1.7,leech:1.5,critD:1.4},l:'He weighs the heart. He keeps a little.'},
 {act:1,n:'Nine-League Dust',b:'hideboots',af:{ms:2.2,as:1.3,mf:1.6},l:'Shake them out. There is always more.'},
 {act:1,n:'Tomb-Robber\u2019s Luck',b:'ring',af:{gf:2.4,mf:2,crit:1.4},l:'Found on a finger, on a stair, on the way out.'},
 {act:2,n:'Hroald\u2019s Regret',b:'mace',af:{melee:1.5,hp:1.4,critD:1.5},pw:'rime',l:'He forged it for his brother. Then he had to use it.'},
 {act:2,n:'Needle of Old Yrsa',b:'icicle',sel:'cold',af:{dcold:1.9,as:1.5,mpRegen:1.5},pw:'rime',l:'She sewed the pass shut with it, one winter.'},
 {act:2,n:'What the Wolf Left',b:'wolf',af:{crit:1.6,hp:1.5,leech:1.3},l:'It was a fair trade, at the time.'},
 {act:2,n:'Skin of the Pale Mother',b:'furs',af:{hp:1.9,hpRegen:2.2,dodge:1.2},l:'Her children still follow the smell.'},
 {act:2,n:'Fists of the Ninth Son',b:'gloves',af:{melee:1.4,crit:1.5,hp:1.2},l:'Eight brothers went up before him. He went up angry.'},
 {act:2,n:'Belt of Nine Winters',b:'belt',af:{hp:1.8,rcold:2,hpRegen:1.6},l:'One notch for each. There is no room for a tenth.'},
 {act:2,n:'A Breath, Held',b:'amulet',af:{cdr:1.8,mp:1.6,dnature:1.5},pw:'skillT3',l:'It fogs from the inside.'},
 {act:0,n:'A Long Way from Home',b:'bow',af:{range:1.4,crit:1.4,ms:1},pw:'pierce',l:'Cut from the last tree on his father\u2019s land.'},
 {act:1,n:'The Caravan\u2019s Last Word',b:'hornbow',af:{as:1.7,range:1.3,leech:1},pw:'deadeye',l:'They heard the string before they saw the dune move.'},
 {act:2,n:'Widow\u2019s Watch',b:'greatbow',af:{range:1.5,critD:1.6,hp:1.2},pw:'rime',l:'She kept the pass alone for six winters. Nobody told her the war was over.'},
 // for one way of fighting
 {act:0,n:'The Butcher\u2019s Daughter',b:'axe',af:{melee:1.6,bleed:1.8,dphys:1.2},pw:'gash',l:'She kept his apron, and his hours.'},
 {act:0,n:'Leechwife\u2019s Thread',b:'amulet',af:{bleed:2,hp:1.4,leech:1.2},pw:'bloodlet',l:'She sewed them shut. Never all the way.'},
 {act:0,n:'The Shepherd\u2019s Bell',b:'hood',af:{ally:2,hp:1.4,mp:1.3},pw:'packlord',l:'They come when it rings. They do not ask who is ringing.'},
 {act:0,n:'Both Hands Full',b:'hidegloves',af:{range:1.8,as:1.4,crit:1.2},pw:'split',l:'One for the deer. One for whatever was following the deer.'},
 {act:0,n:'Ash of a Dead Star',b:'wand',sel:'fire',af:{dfire:2,crit:1.4,mp:1.4},pw:'stars',l:'It fell alone. It has been calling the others since.'},
 {act:1,n:'Ninety Small Cuts',b:'khopesh',af:{as:1.6,bleed:1.9,crit:1.3},pw:'hemo',l:'The sentence was a hundred. The headsman tired.'},
 {act:1,n:'Quiver of the Sand Sea',b:'strap',af:{range:1.9,crit:1.2,hp:1.4},pw:'barbed',l:'Cut the heads from scorpions, then the tails, then the heads from arrows.'},
 {act:1,n:'The Unfinished Sentence',b:'sunrod',af:{magic:1.9,cdr:1.5,mp:1.3},pw:'echo',l:'The priest died mid-word. The word did not.'},
 {act:1,n:'Dervish\u2019s Face',b:'mask',af:{melee:1.8,leech:1.2,as:1.2},pw:'spin',l:'Painted on both sides, since nobody could say which was the front.'},
 {act:2,n:'The Red Thaw',b:'cleaver',af:{melee:1.7,bleed:1.7,hp:1.3},pw:'contagion',l:'In spring the river ran that colour for a week.'},
 {act:2,n:'Trapper\u2019s Locket',b:'amulet',af:{range:1.7,crit:1.4,hp:1.3},pw:'jaws',l:'A tooth from each foot he ever freed. None of them were his.'},
 {act:2,n:'Three Candles on the Ice',b:'ring',af:{magic:2.9,mpRegen:1.6},pw:'conflux',l:'One burned blue, one burned white, and one is still burning.'},
 {act:2,n:'The Long Way Down',b:'boots',af:{ms:1.7,melee:1.5,armorP:1.4},pw:'stride',l:'He jumped. The mountain got out of the way.'},
 {act:2,n:'Mother of the Pack',b:'furs',af:{ally:1.9,hp:1.6,hpRegen:1.6},pw:'kinship',l:'They bring her what they catch. They stand where she points.'},
 // for bigger strikes and wider blasts
 {act:0,n:'The Sexton\u2019s Long Reach',b:'flail',af:{size:2,melee:1.5,hp:1.3},pw:'giant',l:'He could ring the bell from the graveyard. He could reach you from there, too.'},
 {act:0,n:'Sermon to the Back Row',b:'staff',af:{magic:1.7,area:2,mpRegen:1.5},l:'Nobody was ever too far away to hear it.'},
 {act:0,n:'Hands Too Large',b:'gloves',af:{size:1.9,melee:1.3,hp:1.3},l:'They were buried separately.'},
 {act:1,n:'The Flood That Never Came',b:'amulet',af:{magic:1.6,area:2,mp:1.4},pw:'ripple',l:'Ashkar prayed for water for nine years. Something heard, and is still on its way.'},
 {act:1,n:'What the Horizon Keeps',b:'ring',af:{size:1.7,area:1.7,crit:1.2},l:'Hold it at arm\u2019s length. It is further than that.'},
 {act:2,n:'A Drift, Left Alone',b:'hood',af:{area:1.9,magic:1.6,hp:1.3},pw:'swell',l:'It was a handful of snow on Monday.'},
 {act:2,n:'The Harpooner\u2019s Promise',b:'greatbow',af:{size:2.1,range:1.6,critD:1.4},pw:'pierce',l:'One shaft each, he said. Look at the size of them.'},
 // for the off hand
 {act:0,n:'Somebody Else\u2019s Knife',b:'dagger',af:{melee:1.1,bleed:1.4,crit:.8},pw:'gash',l:'There is a name on the handle. It is not yours. It is not finished.'},
 {act:0,n:'The Abbot\u2019s Marginalia',b:'tome',af:{magic:1.2,mp:1.6,mpRegen:1.3},pw:'overflow',l:'The scripture is ordinary. Read the notes.'},
 {act:1,n:'The Quiet Brother',b:'dagger',af:{as:1.1,melee:0.9,leech:0.9},pw:'lefthand',l:'Twin blades. The other one took all the credit.'},
 {act:1,n:'Second Opinion',b:'offwand',af:{magic:1.7,crit:.8},pw:'lefthand',l:'It has never once agreed with the first.'},
 {act:2,n:'The Goose That Would Not Land',b:'quiver',af:{range:1.1,critD:1.1,as:.9},pw:'fletcher',l:'Every feather is from the same bird. She is still up there.'},
 {act:2,n:'Small God of the Pass',b:'idol',af:{ally:2,hp:1.6,cdr:1.4},pw:'warband',l:'Leave it something to eat. It remembers who did.'},
 // for the armor and two-handed weapons of 0.1.0
 {act:0,n:'The Gallows\u2019 Share',b:'greataxe',af:{melee:1.6,critD:1.4,hp:1.2},pw:'reap',l:'Whatever is still kicking belongs to the axe.'},
 {act:0,n:'The Door Held Shut',b:'shield',af:{hp:1.6,armorP:1.5,rphys:1.6},pw:'rebuke',l:'Four of them leaned on it until morning. One of them walked away.'},
 {act:0,n:'Who Goes There',b:'cap',af:{dodge:1.6,range:1.5,crit:1.2},pw:'feint',l:'Nobody answered. Nobody ever does, now.'},
 {act:1,n:'The Gatekeeper\u2019s Reach',b:'halberd',af:{melee:1.6,size:1.4,as:1.2},pw:'tide',l:'He held the gate of Nekhara alone. The gate is gone. He is still holding it.'},
 {act:1,n:'Hands of Still Water',b:'wraps',af:{barrier:1.8,magic:1.5,mp:1.2},pw:'stillness',l:'Nothing moves in the well. That is how you know it is looking back.'},
 {act:1,n:'Seven Small Mercies',b:'ring',af:{rphys:.9,rfire:.9,rstorm:.9,rcold:.9,rnature:.9,rgrave:.9,dr:.9},l:'One for each way to die that he knew of. There was an eighth.'},
 {act:2,n:'What the Mountain Said',b:'maul',af:{melee:1.6,armorP:1.6,hp:1.4},pw:'ruin',l:'It said it once. The valley has been quiet since.'},
 {act:2,n:'Slippers of the Sleepwalker',b:'shoes',af:{mcd:1.8,barrier:1.5,ms:1.3},pw:'wake',l:'They found her on the summit, barefoot, still asleep.'},
 // for the elements and weapons that had none of their own
 {act:0,n:'The Poacher\u2019s Alibi',b:'crossbow',af:{range:1.6,crit:1.3,hp:1.2},pw:'pointblank',l:'He was home all night. So was the deer.'},
 {act:1,n:'The Scribe\u2019s Thumb',b:'wand',sel:'grave',af:{dgrave:1.8,magic:1.4,crit:1.3},pw:'epitaph',l:'It still smudges the names it does not like.'},
 {act:2,n:'A Seed, Still Warm',b:'staff',sel:'nature',af:{dnature:1.9,magic:1.5,mpRegen:1.4},pw:'graft',l:'Nothing grows on Mount Vharn. It has not been told.'}];
// carried by the boss of each act and found nowhere else
const SOVEREIGN={
 boss:[
  {n:'The King\u2019s Last Order',b:'sword',ic:'u_order',af:{melee:2,crit:1.7,leech:1.5},pw:'lances',l:'It was \u201ckneel.\u201d It is still being obeyed.'},
  {n:'Tongue of the Ninth Bell',b:'staff',sel:'grave',ic:'u_tongue',af:{magic:2.4,mp:1.7,cdr:1.7},pw:'toll',l:'Hollowmere cut it out so that he could not call them. He called them.'},
  {n:'Malachar\u2019s Refusal',b:'helm',ic:'u_refusal',af:{hp:2,dmg:2.2},pw:'undying',l:'Death asked politely. Twice.'},
  {n:'Regicide',b:'crossbow',ic:'u_regicide',af:{range:2,crit:1.8,critD:1.6},pw:'skewer',l:'It was made for him. He took it from the man who made it, and kept it loaded.'},
  {n:'The Cupbearer\u2019s Apology',b:'dagger',ic:'u_cup',af:{melee:1.4,crit:1.2,leech:1.1},pw:'wheelcut',l:'The wine was fine. It was the pouring he regretted.'},
  {n:'The Psalm He Struck Out',b:'tome',ic:'u_psalm',af:{magic:1.5,mp:1.8,cdr:1.4},pw:'refrain',l:'One page is missing. The choir still sings it.'},
  {n:'The Coffin He Would Not Lie In',b:'coffin',ic:'u_coffin',af:{hp:1.9,armorP:1.7,thorns:2.6},pw:'bastion',l:'They measured him for it twice. He was taller the second time.'},
  {n:'The Headsman\u2019s Apprentice',b:'greatsword',ic:'u_headsman',af:{melee:1.9,bleed:2,critD:1.6},pw:'rupture',l:'He never learned to do it in one.'},
  {n:'The Choir That Stayed',b:'idol',ic:'u_choir',af:{ally:2.4,hp:1.8,cdr:1.5},pw:'chorus',l:'The doors were open. Not one of them left.'}],
 pharaoh:[
  {n:'Sickle of the Buried Sun',b:'khopesh',ic:'u_sickle',af:{melee:1.9,as:1.8,critD:1.8},pw:'sunfall',l:'He cut the daylight down and dragged it below.'},
  {n:'Scepter of Khet-Amun',b:'sunrod',ic:'u_scepter',af:{magic:2.4,mpRegen:1.9,crit:1.7},pw:'triad',l:'Morning, noon and evening, and none of them his to give.'},
  {n:'The Fifth Canopic Jar',b:'amulet',ic:'u_jar',af:{hp:1.8,dmg:2.4},pw:'shroud',l:'There are only four organs worth keeping. Do not open it.'},
  {n:'The Long Noon',b:'hornbow',ic:'u_longnoon',af:{range:1.8,as:1.9,crit:1.6},pw:'noonfan',l:'The sun does not set where its arrows land. It would not dare.'},
  {n:'The Lesser Light',b:'offwand',ic:'u_lesser',af:{magic:1.7,crit:1},pw:'trine',l:'It was only ever meant to rule the night.'},
  {n:'Twelve Hours of Dark',b:'quiver',ic:'u_twelve',af:{range:1.4,dphys:0.9,as:1.1},pw:'sunfletch',l:'One arrow for each hour the sun spends below. He meant to spend them all.'},
  {n:'The Storm He Kept Below',b:'staff',sel:'storm',ic:'u_below',af:{magic:2,dstorm:2.2,cdr:1.6},pw:'charge',l:'It has not rained in Ashkar since he took it down there.'},
  {n:'Footprints Leading In',b:'hideboots',ic:'u_prints',af:{dodge:1.9,ms:1.8,dmg:1.8},pw:'opening',l:'None of them lead out. These are not his.'}],
 titan:[
  {n:'Avalanche',b:'cleaver',ic:'u_avalanche',af:{melee:2,hp:1.9,crit:1.6},pw:'shatter',l:'The mountain let go of one thing.'},
  {n:'The Eaves of Heaven',b:'icicle',sel:'cold',ic:'u_eave',af:{magic:1.6,dcold:1.8,as:1.6,critD:1.7},pw:'frostbite',l:'Broken off the edge of the sky, still dripping.'},
  {n:'Winterheart',b:'furs',ic:'u_heart',look:2,af:{hp:2.2,armorP:1.9,hpRegen:2},pw:'winter',l:'It beats once a year. Listen for it.'},
  {n:'Antlers of the First Snow',b:'greatbow',ic:'u_stag',af:{range:2,critD:2,hp:1.6},pw:'stagfall',l:'Ymrath wore the stag\u2019s crown before he wore the mountain.'},
  {n:'A Splinter of the Pole',b:'dagger',ic:'u_splinter',af:{melee:1.3,critD:1.4,as:1.1},pw:'coldsteel',l:'Every compass in the pass points at whoever carries it.'},
  {n:'The Book of Unmelted Names',b:'tome',ic:'u_names',af:{magic:1.5,mp:1.9,mpRegen:1.4},pw:'fullwell',l:'He wrote down everyone the mountain kept. He left room.'},
  {n:'What Grew in His Shadow',b:'staff',sel:'nature',ic:'u_grew',af:{magic:2,dnature:2.2,hpRegen:2},pw:'bramble',l:'He stood still for a hundred years. Something took it as an invitation.'},
  {n:'The Quiet Under the Snow',b:'cloth',ic:'u_quiet',af:{barrier:2.2,magic:1.9,mp:1.7},pw:'thaw',l:'You can hear your own heart in it. Then you can hear the other one.'},
  {n:'The Hole in the Ice',b:'hidegloves',ic:'u_hole',af:{range:2,bleed:2,crit:1.5},pw:'reset',l:'It was there in the morning. It was somewhere else by noon.'}]};
// ---------------------------------------------------------------- enemies
const ENEMY={
 ghoul:{name:'Ghoul',hp:1,dmg:1,sp:2.5,r:.34,range:1.15,atk:.9,cd:.7,xp:1,snd:'growl',h:95,bl:1},
 hound:{name:'Barrow Hound',hp:.65,dmg:.8,sp:4.3,r:.38,range:1.25,atk:.7,cd:.8,xp:.9,snd:'growl',h:70,bl:1},
 skeleton:{name:'Risen Soldier',hp:1.15,dmg:1.15,sp:2.2,r:.34,range:1.35,atk:.95,cd:.7,xp:1.1,snd:'bone',h:110},
 archer:{name:'Bone Archer',hp:.7,dmg:.95,sp:2.2,r:.34,range:7.5,atk:1.1,cd:1.3,xp:1.2,snd:'bone',ranged:'arrow',keep:4,h:110},
 spider:{name:'Crypt Widow',hp:.75,dmg:.85,sp:3.5,r:.42,range:1.2,atk:.7,cd:.7,xp:.9,snd:'growl',poison:1,h:62},
 cultist:{name:'Ashen Cultist',hp:.85,dmg:1.25,sp:2.1,r:.34,range:7,atk:1.15,cd:1.5,xp:1.3,snd:'dark',ranged:'hex',keep:3.5,h:118,bl:1},
 wraith:{name:'Bell Wraith',hp:1.1,dmg:1.35,sp:2.9,r:.36,range:1.6,atk:1,cd:.9,xp:1.4,snd:'dark',alpha:.82,h:125,ghost:1},
 knight:{name:'Fallen Templar',hp:2.8,dmg:1.9,sp:1.9,r:.48,range:1.7,atk:1.25,cd:.9,xp:2.6,snd:'hit',h:140,heavy:1,bl:1},
 // Act II
 mummy:{name:'Shrouded One',hp:1.45,dmg:1.25,sp:1.9,r:.36,range:1.25,atk:1.05,cd:.7,xp:1.2,snd:'growl',h:112},
 scarab:{name:'Tomb Scarab',hp:.55,dmg:.75,sp:4,r:.40,range:1.2,atk:.65,cd:.7,xp:.8,snd:'bone',h:58},
 jackal:{name:'Jackal Guard',hp:1.3,dmg:1.35,sp:2.7,r:.38,range:1.5,atk:.95,cd:.75,xp:1.4,snd:'hit',h:135,bl:1},
 sunpriest:{name:'Priest of the Dead Sun',hp:.85,dmg:1.25,sp:2.1,r:.34,range:7,atk:1.15,cd:1.5,xp:1.3,snd:'dark',ranged:'sun',keep:3.5,h:120,bl:1},
 // Act III
 frostwolf:{name:'Rime Wolf',hp:.75,dmg:.9,sp:4.4,r:.38,range:1.25,atk:.7,cd:.8,xp:.95,snd:'growl',h:70,bl:1},
 revenant:{name:'Frozen Revenant',hp:1.3,dmg:1.25,sp:2.3,r:.34,range:1.4,atk:.95,cd:.7,xp:1.25,snd:'bone',h:125},
 witch:{name:'Hoarfrost Witch',hp:.9,dmg:1.2,sp:2.1,r:.34,range:7,atk:1.15,cd:1.5,xp:1.35,snd:'ice',ranged:'frost',keep:3.8,h:128,bl:1},
 yeti:{name:'Pale Brute',hp:3,dmg:1.9,sp:2.2,r:.55,range:1.8,atk:1.2,cd:.9,xp:2.7,snd:'growl',h:150,heavy:1,bl:1},
 pharaoh:{name:'Khet-Amun, the Sunless Pharaoh',hp:62,dmg:2.3,sp:2,r:.8,range:2.7,atk:1.25,cd:.8,xp:32,snd:'roar',h:235,heavy:1,boss:1},
 jar:{name:'Canopic Jar',hp:2.6,dmg:1.3,sp:0,r:.4,range:0,atk:1,cd:1,xp:0,snd:'bone',h:62,still:1,prop:['props2','urns']},
 pillar:{name:'Heart-Spire',hp:1.5,dmg:1.1,sp:0,r:.42,range:0,atk:1,cd:1,xp:0,snd:'ice',h:120,still:1,prop:['props','spire']},
 titan:{name:'Ymrath, the Winter That Walks',hp:85,dmg:2.1,sp:2.15,r:.95,range:3.1,atk:1.35,cd:.85,xp:40,snd:'roar',h:250,heavy:1,boss:1},
 // Act I
 boss:{name:'Malachar, the Hollow King',hp:67,dmg:1.95,sp:2.1,r:.8,range:2.7,atk:1.25,cd:.8,xp:30,snd:'roar',h:225,heavy:1,boss:1}};
const ELITE={
 swift:{n:'Swift',c:'255,230,120'},vampiric:{n:'Vampiric',c:'230,30,50'},molten:{n:'Molten',c:'255,110,30'},stone:{n:'Stoneclad',c:'170,170,180'},storm:{n:'Stormbound',c:'90,150,255'},rime:{n:'Rimebound',c:'130,220,255'}};
// how much a Vampiric enemy heals for each point of damage it does: by act on Normal, then everywhere else. At 2.5 it can outheal a new
// character who fights hand to hand, so Normal works up to it
const VAMP=[.6,1.2,1.8],VAMP_FULL=2.5;
const ELITE_NAMES=['Gorrach','Vessa Thorn','Old Marrow','Skarn','The Weeper','Ulric Half-Hung','Mother Tallow','Brann the Unburied','Sister Ichor','Knuckle','Pale Osric','Threnody','Nebet the Dry','Old Sandtongue','Skadi Half-Face','Hrimgar','The Ninth Son','Widow Frost'];
// ---------------------------------------------------------------- difficulties
// hp/dmg/xp multiply enemies on top of their level; boss scales boss damage again, so that their blows stay survivable; mf is bonus % chance of rare gear.
// Each zone's lv lists its [lowest, highest] monster level for each difficulty, in this order (Hell sets its own).
const DIFFS=[
 {name:'Normal',hp:1,dmg:1,xp:1,boss:.88,mf:0,d:'The dead are slow to wake.'},
 {name:'Hard',hp:1.15,dmg:1.1,xp:1.9,boss:.94,mf:25,d:'They have learned your name.'},
 {name:'Merciless',hp:1.4,dmg:1.25,xp:2.6,boss:.88,mf:60,d:'They no longer sleep between visits.'},
 {name:'Nightmare',hp:1.4,dmg:1.45,xp:3.4,boss:.82,mf:100,d:'Hollowmere has already buried your coffin, empty.'},
 // the endgame: open = every act and zone is open from the start, lv = one monster level everywhere, loot = levels added to what drops, bhp = boss life
 {name:'Hell',hp:6,bhp:4.2,dmg:4.6,xp:4.5,boss:.8,mf:200,open:1,lv:55,loot:8,d:'There is no road left to walk, only the things at the end of it.'}];
// How much tougher enemies are in each act, on top of the difficulty: [life, damage] for Acts I, II and III. The first act eases you in, and
// after it the way on is meant to need better gear than one walk through leaves you with. Hell has Damnation instead
const TOUGH=[[[1.05,1.25],[1.45,1.5],[1.6,1.45]],[[1.4,1.35],[1.5,1.45],[1.55,1.38]],[[1,1.4],[1.05,1.45],[1.15,1.42]],[[1.6,1.95],[1.7,2],[1.7,1.8]]];
// Damnation: a level the player picks for Hell. hp and dmg are [level 1, growth]: level 1 multiplies Hell's own numbers by the first,
// and every level after it by the second again, so the last levels climb fastest. xp (a share of Hell's) and mf are added per level
const DAMN={max:10,hp:[1.25, 1.23],dmg:[1.1, 1.13],xp:.25,mf:10};
const DAMNED=DIFFS.map(D=>Array.from({length:DAMN.max+1},(_,i)=>{if(!D.open)return D;const n=Math.max(1,i),h=DAMN.hp[0]*DAMN.hp[1]**(n-1);return{...D,name:`${D.name}, Damnation ${n}`,hp:D.hp*h,bhp:D.bhp*h,dmg:D.dmg*DAMN.dmg[0]*DAMN.dmg[1]**(n-1),xp:D.xp*(1+DAMN.xp*n),mf:D.mf+DAMN.mf*n};}));
// ---------------------------------------------------------------- zones
const ZONES={
 // ---- Act I
 town:{act:0,name:'Hollowmere',sub:'The last lit town',amb:[104,98,112],mood:'town',fog:.10,town:true},
 moor:{act:0,name:'The Weeping Moor',lv:[[1,4],[19,23],[33,37],[46,50]],amb:[88,95,124],mood:'moor',fog:.22,kind:'open',mobs:['ghoul','ghoul','hound','skeleton'],packs:17,champ:['ghoul','Grubmaw, the Moor\u2019s Hunger'],next:'wood',prev:'town',wx:'rain'},
 wood:{act:0,name:'Blackthorn Wood',lv:[[3,7],[20,24],[34,38],[47,51]],amb:[74,86,98],mood:'wood',fog:.30,kind:'open',mobs:['hound','spider','ghoul','archer','cultist'],packs:19,champ:['spider','Mother Silk'],next:'crypt',prev:'moor',branch:'fen'},
 crypt:{act:0,name:'The Drowned Catacombs',lv:[[5,9],[21,25],[35,39],[48,52]],amb:[64,64,82],mood:'crypt',fog:.10,kind:'dungeon',mobs:['skeleton','skeleton','archer','spider','wraith'],packs:20,champ:['knight','Sir Aldous, Who Kneels No More'],next:'cathedral',prev:'wood'},
 cathedral:{act:0,name:'The Ashen Cathedral',lv:[[7,11],[22,27],[36,41],[49,53]],amb:[82,66,72],mood:'cathedral',fog:.12,kind:'cathedral',mobs:['cultist','knight','wraith','skeleton','archer'],packs:19,champ:['boss'],prev:'crypt',wx:'ash'},
 // a side zone: off the road, and nothing beyond it. side: 1. The zone it is reached from names it as its branch
 fen:{act:0,name:'Gallowfen',lv:[[5,9],[21,25],[35,39],[48,52]],amb:[76,92,90],mood:'wood',fog:.42,kind:'open',size:50,mobs:['ghoul','spider','ghoul','skeleton','wraith'],packs:14,champ:['knight','Jory Nine-Knots, the Last Hangman'],prev:'wood',side:1,wx:'rain'},
 // ---- Act II
 ashkar:{act:1,name:'Ashkar',sub:'The last well in the desert',amb:[136,112,96],mood:'desert',fog:.09,town:true},
 dunes:{act:1,name:'The Scorched Reach',lv:[[9,13],[24,29],[38,43],[51,55]],amb:[146,118,94],mood:'desert',fog:.20,kind:'open',mobs:['scarab','scarab','jackal','mummy','sunpriest'],packs:19,champ:['scarab','Khepra, Eater of Caravans'],next:'city',prev:'ashkar',wx:'sand'},
 city:{act:1,name:'Nekhara, the Buried City',lv:[[10,14],[25,29],[39,43],[52,55]],amb:[128,98,92],mood:'desert',fog:.18,kind:'city',size:62,mobs:['mummy','mummy','sunpriest','scarab','jackal','wraith'],packs:21,champ:['mummy','Tamsut, Who Kept the Gate'],next:'valley',prev:'dunes',branch:'cistern',wx:'sand'},
 valley:{act:1,name:'Valley of Silent Kings',lv:[[10,15],[25,30],[39,44],[52,56]],amb:[132,100,90],mood:'desert',fog:.16,kind:'open',size:68,mobs:['mummy','jackal','sunpriest','scarab'],packs:22,champ:['jackal','Inpu, Warden of the Valley'],next:'pyramid',prev:'city',wx:'sand'},
 pyramid:{act:1,name:'The Sunless Pyramid',lv:[[12,17],[26,31],[40,45],[53,57]],amb:[84,68,56],mood:'pyramid',fog:.08,kind:'dungeon',mobs:['mummy','mummy','sunpriest','jackal','scarab','wraith'],packs:20,champ:['pharaoh'],prev:'valley'},
 cistern:{act:1,name:'The Dry Cistern',lv:[[11,16],[26,30],[40,44],[53,57]],amb:[70,72,74],mood:'pyramid',fog:.10,kind:'dungeon',size:52,mobs:['scarab','scarab','mummy','sunpriest','mummy'],packs:14,champ:['sunpriest','Ankhu, Who Drank the Last Well'],prev:'city',side:1},
 // ---- Act III
 kaldra:{act:2,name:'Kaldra Refuge',sub:'Where the road gives up',amb:[92,100,126],mood:'cold',fog:.14,town:true,wx:'snow'},
 pass:{act:2,name:'The Howling Pass',lv:[[14,19],[28,33],[42,47],[55,58]],amb:[94,104,134],mood:'cold',fog:.24,kind:'open',mobs:['frostwolf','frostwolf','revenant','yeti','witch'],packs:19,champ:['yeti','Grandfather Hunger'],next:'mere',prev:'kaldra',branch:'field',wx:'snow'},
 mere:{act:2,name:'The Glass Mere',lv:[[15,19],[29,33],[43,47],[55,58]],amb:[84,100,132],mood:'cold',fog:.28,kind:'open',size:64,mobs:['revenant','revenant','frostwolf','witch','wraith','yeti'],packs:21,champ:['revenant','Halvard, Still at the Oar'],next:'caverns',prev:'pass',wx:'snow'},
 caverns:{act:2,name:'The Glacier\u2019s Throat',lv:[[15,20],[29,34],[43,48],[56,59]],amb:[62,76,104],mood:'glacier',fog:.12,kind:'dungeon',mobs:['revenant','revenant','witch','frostwolf','yeti','wraith'],packs:20,champ:['witch','Sigrun of the Black Ice'],next:'summit',prev:'mere'},
 summit:{act:2,name:'Mount Vharn',lv:[[17,22],[31,35],[45,49],[58,60]],amb:[98,110,142],mood:'cold',fog:.34,kind:'summit',mobs:['revenant','frostwolf','witch','yeti'],packs:13,champ:['titan'],prev:'caverns',wx:'blizzard',abyss:'19,26,42'},
 field:{act:2,name:'The Unburied Field',lv:[[15,20],[29,34],[43,48],[56,59]],amb:[90,98,126],mood:'cold',fog:.30,kind:'open',size:52,mobs:['revenant','revenant','witch','frostwolf','revenant'],packs:15,champ:['revenant','Torvald Red-Snow, Who Will Not Lie Down'],prev:'pass',side:1,wx:'snow'}};
// xp: what a kill in this act is worth, so that all its zones together carry you to the next act's level (not used in Hell)
// An act opens when the boss of the act before it dies, separately on each difficulty.
const ACTS=[
 {n:'Act I',name:'The Quiet Bells',town:'town',zones:['moor','wood','crypt','cathedral'],side:'fen',boss:'boss',won:'Up in Hollowmere, a bell rings that nobody pulled. South, past the end of the map, something under the sand answers it.'},
 {n:'Act II',xp:.76,name:'The Buried Sun',town:'ashkar',zones:['dunes','city','valley','pyramid'],side:'cistern',boss:'pharaoh',won:'The desert is warm again by morning. Far north, on Mount Vharn, the snow has started falling upward.'},
 {n:'Act III',xp:.76,name:'The Winter That Walks',town:'kaldra',zones:['pass','mere','caverns','summit'],side:'field',boss:'titan',won:'The storm stops all at once. From the summit you can see every road you walked, and lamps being lit along them.'}];
DIFFS.forEach((d,i)=>{if(d.lv)for(const z in ZONES)if(ZONES[z].lv)ZONES[z].lv[i]=[d.lv,d.lv];});
const ZONE_ORDER=ACTS.flatMap(a=>a.zones);
// the bounty hunter is one man, and he is in whichever town the player is
const HUNTER={s:'hunter',name:'Edric Vane',role:'Bounty Hunter',shop:'hunter',lines:['I do not ask what they did. I ask what they are worth.','Everyone has a price on them. Most are just not worth the bolt.','I get to every town a day before you do. Do not ask how.','Dead is fine. Dead was always fine.']};
const LAMPLESS=['Pay first. Look after. That is the whole of the trade.','Something in this sack knows your name.','No refunds. The dead are strict about it.','You again. Or me again. One of us is following the other.'];
const NPCS={
 town:{
 smith:{name:'Garrick Voss',role:'Blacksmith',shop:'smith',x:17.2,y:26.2,lines:['Steel does not pray. That is why I trust it.','If it is dented, I will buy it. If it is haunted, I will buy it for less.','You smell of the moor. Good. Means you came back.']},
 apoth:{name:'Ysolde Fenn',role:'Apothecary',shop:'apoth',x:30.6,y:18,lines:['Red for the wounds. Blue for the whispers. Do not mix them.','I brewed this batch over a widow\u2019s candle. It should hold.','The rings? Their owners stopped needing fingers.']},
 curio:{name:'The Lampless Man',role:'Curiosities',shop:'curio',x:21.8,y:33,lines:LAMPLESS},
 priest:{name:'Father Corvin',role:'Confessor',shop:'priest',x:27.4,y:17,lines:['Kneel, and I will take back what you have learned.','Malachar was crowned in my cathedral. I held the oil.','Every bell that rings up there is a man I buried.']},
 hunter:{...HUNTER,x:25.2,y:39.4}},
 ashkar:{
 smith:{s:'smith2',name:'Tarek of the Nine Anvils',role:'Blacksmith',shop:'smith',x:18.2,y:25.2,lines:['Bronze bends, iron breaks, sand wins. Buy accordingly.','I shoe camels too. The camels complain less.','That blade is thirsty. Everything here is.']},
 apoth:{s:'apoth2',name:'Nadira Saffar',role:'Apothecary',shop:'apoth',x:28,y:18.4,lines:['Water costs more than blood here. I sell both in red.','The jars from the valley are not for sale. They keep asking me to open them.','Drink it before noon. After noon it drinks you.']},
 curio:{s:'curio',name:'The Lampless Man',role:'Curiosities',shop:'curio',x:20.9,y:31,lines:LAMPLESS},
 priest:{s:'priest2',name:'Sister Anath',role:'Oracle',shop:'priest',x:30.6,y:20.9,lines:['Unlearn it all, if you like. The desert has forgotten better.','Khet-Amun had the sun buried with him. We have been living on what leaked out.','Do not read the walls aloud. They are waiting for a voice.']},
 hunter:{...HUNTER,x:27.6,y:32.6}},
 kaldra:{
 smith:{s:'smith3',name:'Hroald Ironlung',role:'Blacksmith',shop:'smith',x:16.4,y:25.6,lines:['The forge stays lit or we all die. So talk while I work.','Steel goes brittle up there. So do people.','Bring it back bloody or do not bring it back.']},
 apoth:{s:'apoth3',name:'Old Yrsa',role:'Apothecary',shop:'apoth',x:31,y:18.4,lines:['Keep the red ones under your arm. They freeze.','My husband went up in spring. He waves, some nights.','Fingers go first. That is why the rings are cheap.']},
 curio:{s:'curio',name:'The Lampless Man',role:'Curiosities',shop:'curio',x:21.3,y:30.4,lines:LAMPLESS},
 priest:{s:'priest3',name:'Brother Eskil',role:'Hermit',shop:'priest',x:27,y:19.6,lines:['Set it down. All of it. The climb is easier empty.','Ymrath was here before the mountain. The mountain is what grew over him.','When the wind stops, run.']},
 hunter:{...HUNTER,x:26.9,y:31.8}}};
// ---------------------------------------------------------------- drops
// How many items each source leaves behind, on average: 0.09 is about one in eleven, 1.3 is one and sometimes two.
// A boss's first item is one of its own relics when it is due, and its second is always a relic
const DROPS={normal:.09,elite:.65,champ:2,boss:4,chest:1.3};
// The chance that a dropped item is at least this rare, before the difficulty, gear and a tougher enemy raise it (LUCK: how many times over again).
// bossRelic, sovereign: how often an act boss leaves a relic, and one of his own Sovereign items once the first has been had. shop: how often a vendor has a rare
const ODDS={relic:.004,rare:.03,magic:.36,bossRelic:.35,sovereign:.2,shop:.03,shopRing:.06},LUCK={normal:0,elite:1.4,champ:3,boss:5,chest:.5};
// what the Lampless Man asks. His items sell for about 3.4 times a plain one on average, a relic for 12, so this must stay well above 3.4
const GAMBLE=8;
// ---------------------------------------------------------------- the stash
// One tab for each difficulty, in the same order: the first is free, the rest go on sale once that difficulty is open
const STASH_COST=[0,6000,30000,80000,175000];
const STASH_AT={town:[30.1,29.4],ashkar:[28.7,27.1],kaldra:[28.4,26.9]};
