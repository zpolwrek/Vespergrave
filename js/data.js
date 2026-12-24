'use strict';
// ---------------------------------------------------------------- balance curves
const G={weapon:l=>8*Math.pow(1.125,l-1),armor:l=>6*Math.pow(1.115,l-1),eHp:l=>28*Math.pow(1.185,l-1),eDmg:l=>6.6*Math.pow(1.15,l-1),xpNeed:l=>Math.round(70*Math.pow(l,1.62)),xp:l=>8+3.4*l,gold:l=>4+2.6*l};
const MAX_LEVEL=30,BAG=40;
// ---------------------------------------------------------------- skills
// type A = active (cast at the cursor), P = passive. f = tooltip, r = rank
const pct=x=>Math.round(x*100)+'%';
const TREES=[
 {id:'steel',name:'Steel',sub:'The butcher\u2019s liturgy',col:'200,60,45'},
 {id:'ash',name:'Ash & Storm',sub:'What the pyres taught',col:'240,130,40'},
 {id:'grave',name:'The Grave',sub:'Cold patience, colder hands',col:'90,170,200'}];
const SKILLS={
 slash:{name:'Strike',icon:'sk_slash',type:'A',base:true,mp:0,cd:0,d:()=>`Attack with your weapon. Staves and wands fire a bolt. Each hit restores 3 mana.`},
 cleave:{t:0,row:0,col:0,name:'Red Harvest',icon:'sk_cleave',type:'A',mp:8,cd:0,m:r=>1.45+.28*r,d:r=>`Sweep a wide arc toward the cursor for <b>${pct(1.45+.28*r)}</b> weapon damage.`},
 might:{t:0,row:0,col:2,name:'Brutality',icon:'ps_might',type:'P',d:r=>`<b>+${6*r}%</b> damage with everything you do.`},
 leap:{t:0,row:1,col:0,req:'cleave',name:'Gravefall',icon:'sk_leap',type:'A',mp:14,cd:5,m:r=>1.7+.35*r,d:r=>`Leap to the cursor and slam down for <b>${pct(1.7+.35*r)}</b> damage, stunning everything near.`},
 armor:{t:0,row:1,col:1,name:'Iron Vigil',icon:'ps_armor',type:'P',d:r=>`<b>+${12*r}%</b> armor.`},
 warcry:{t:0,row:1,col:2,req:'might',name:'Dread Bellow',icon:'sk_warcry',type:'A',mp:12,cd:16,d:r=>`Shout enemies back. For 10 seconds gain <b>+${14+6*r}%</b> damage and <b>+${20+8*r}%</b> armor.`},
 blood:{t:0,row:2,col:1,req:'armor',name:'Red Communion',icon:'ps_blood',type:'P',d:r=>`<b>${(1.2*r).toFixed(1)}%</b> of the damage you deal returns as life.`},
 crit:{t:0,row:2,col:2,name:'Executioner',icon:'ps_crit',type:'P',d:r=>`<b>+${3*r}%</b> critical chance and <b>+${12*r}%</b> critical damage.`},
 whirl:{t:0,row:3,col:0,req:'leap',name:'Widowmaker',icon:'sk_whirl',type:'A',mp:22,cd:3,m:r=>.62+.13*r,d:r=>`Spin toward the cursor for 1.6 seconds, striking all around you for <b>${pct(.62+.13*r)}</b> damage, eight times.`},
 fire:{t:1,row:0,col:0,name:'Pyre Bolt',icon:'sk_fire',type:'A',mp:10,cd:0,el:'fire',m:r=>1.3+.32*r,d:r=>`Hurl fire at the cursor. It bursts for <b>${pct(1.3+.32*r)}</b> fire damage.`},
 mind:{t:1,row:0,col:2,name:'Unblinking Eye',icon:'ps_mind',type:'P',d:r=>`<b>+${9*r}%</b> maximum mana and <b>+${(.7*r).toFixed(1)}</b> mana per second.`},
 flamewave:{t:1,row:1,col:0,req:'fire',name:'Funeral Tide',icon:'sk_flamewave',type:'A',mp:16,cd:1.6,el:'fire',m:r=>1.2+.3*r,d:r=>`A wave of flame rolls toward the cursor for <b>${pct(1.2+.3*r)}</b> fire damage and sets enemies alight.`},
 bolt:{t:1,row:1,col:2,name:'Skybrand',icon:'sk_bolt',type:'A',mp:14,cd:.7,el:'storm',m:r=>1.7+.4*r,d:r=>`Call lightning onto the cursor for <b>${pct(1.7+.4*r)}</b> storm damage.`},
 flame:{t:1,row:2,col:0,req:'flamewave',name:'Kindled Marrow',icon:'ps_flame',type:'P',d:r=>`<b>+${9*r}%</b> fire damage. Fire skills burn enemies for <b>${8*r}%</b> extra damage each second.`},
 chain:{t:1,row:2,col:2,req:'bolt',name:'Forked Tongue',icon:'sk_chain',type:'A',mp:13,cd:0,el:'storm',m:r=>1.05+.22*r,d:r=>`Lightning strikes toward the cursor for <b>${pct(1.05+.22*r)}</b> storm damage and leaps to <b>${2+r}</b> more enemies.`},
 meteor:{t:1,row:3,col:0,req:'flame',name:'Fallen Star',icon:'sk_meteor',type:'A',mp:32,cd:7,el:'fire',m:r=>3.6+.85*r,d:r=>`Drag a burning star onto the cursor for <b>${pct(3.6+.85*r)}</b> fire damage. The ground burns for 3 seconds.`},
 storm:{t:1,row:3,col:2,req:'chain',name:'Thunderhead',icon:'ps_storm',type:'P',d:r=>`<b>+${10*r}%</b> storm damage, and storm hits stun <b>${5*r}%</b> of the time.`},
 spear:{t:2,row:0,col:0,name:'Ossuary Lance',icon:'sk_spear',type:'A',mp:11,cd:0,el:'grave',m:r=>1.35+.3*r,d:r=>`A lance of bone flies toward the cursor, piercing every enemy for <b>${pct(1.35+.3*r)}</b> damage.`},
 ice:{t:2,row:0,col:2,name:'Rime Shards',icon:'sk_ice',type:'A',mp:11,cd:0,el:'cold',m:r=>.62+.12*r,d:r=>`Loose <b>${3+Math.floor(r/2)}</b> shards in a fan, each for <b>${pct(.62+.12*r)}</b> cold damage. Slows.`},
 life:{t:2,row:1,col:0,name:'Stubborn Flesh',icon:'ps_life',type:'P',d:r=>`<b>+${7*r}%</b> maximum life and <b>+${(.8*r).toFixed(1)}</b> life per second.`},
 dash:{t:2,row:1,col:1,name:'Shade Step',icon:'sk_dash',type:'A',mp:9,cd:4.5,d:r=>`Vanish and reappear at the cursor. Recovers in <b>${(4.5-.4*r).toFixed(1)}</b> seconds.`},
 nova:{t:2,row:1,col:2,req:'ice',name:'Winter\u2019s Breath',icon:'sk_nova',type:'A',mp:20,cd:6,el:'cold',m:r=>1+.24*r,d:r=>`Freeze everything around you for <b>${(1.2+.2*r).toFixed(1)}</b> seconds and deal <b>${pct(1+.24*r)}</b> cold damage.`},
 drain:{t:2,row:2,col:0,req:'spear',name:'Leech Rite',icon:'sk_drain',type:'A',mp:12,cd:1.2,el:'grave',m:r=>1.2+.26*r,d:r=>`Tear blood from enemies at the cursor for <b>${pct(1.2+.26*r)}</b> damage and heal for a third of it.`},
 speed:{t:2,row:2,col:1,req:'dash',name:'Pallbearer\u2019s Pace',icon:'ps_speed',type:'P',d:r=>`<b>+${3*r}%</b> movement speed and <b>+${4*r}%</b> attack speed.`},
 curse:{t:2,row:2,col:2,name:'Black Benediction',icon:'sk_curse',type:'A',mp:16,cd:4,el:'grave',m:r=>.25+.07*r,d:r=>`Curse the ground at the cursor. Enemies are slowed, take <b>+${20+7*r}%</b> damage and wither for 6 seconds.`},
 death:{t:2,row:3,col:1,req:'curse',name:'Reaper\u2019s Due',icon:'ps_death',type:'P',d:r=>`Each kill restores <b>${(1.2*r).toFixed(1)}%</b> of your life and mana.`}
};
for(const k in SKILLS)SKILLS[k].id=k;
const ROW_REQ=[0,3,6,10],MAX_RANK=5;
// ---------------------------------------------------------------- items
const SLOTS=['helm','amulet','weapon','chest','shield','gloves','belt','boots','ring1','ring2'];
const SLOT_NAME={weapon:'Weapon',shield:'Shield',helm:'Helm',chest:'Armor',gloves:'Gloves',boots:'Boots',belt:'Belt',ring:'Ring',ring1:'Ring',ring2:'Ring',amulet:'Amulet'};
// base types: [names by tier], icon(s) by tier half
const BASES=[
 {k:'sword',slot:'weapon',names:['Notched Sword','Pilgrim Blade','Longsword','Knight\u2019s Sword','Headsman\u2019s Sword','Reliquary Blade'],ic:['sword','sword2'],dm:1,sp:1.25,w:3},
 {k:'axe',slot:'weapon',names:['Woodcutter\u2019s Axe','Bearded Axe','War Axe','Gallows Axe','Doom Axe','Widow Axe'],ic:['axe','axe'],dm:1.25,sp:1,w:2},
 {k:'mace',slot:'weapon',names:['Cudgel','Spiked Mace','Morning Star','Flanged Mace','Bishop\u2019s Hammer','Martyr\u2019s Star'],ic:['mace','mace'],dm:1.15,sp:1.08,w:2,imp:{armorP:4}},
 {k:'staff',slot:'weapon',names:['Gnarled Staff','Ash Staff','Hexwood Staff','Violet Staff','Elder Staff','Staff of the Choir'],ic:['staff','staff'],dm:1.05,sp:1.05,w:2,ranged:1,imp:{spell:12}},
 {k:'wand',slot:'weapon',names:['Bone Wand','Finger-Bone Wand','Skull Wand','Grim Wand','Ossein Wand','Saint\u2019s Femur'],ic:['wand','wand'],dm:.82,sp:1.4,w:2,ranged:1,imp:{mpRegen:1}},
 {k:'shield',slot:'shield',names:['Plank Shield','Round Shield','Iron Targe','Heater Shield','Tower Shield','Aegis of Bells'],ic:['shield','shield2'],ar:1.2,w:3},
 {k:'helm',slot:'helm',names:['Iron Cap','Kettle Helm','Bascinet','Visored Helm','Great Helm','Crown of Horns'],ic:['helm','helm2'],ar:.7,w:3},
 {k:'cloth',slot:'chest',names:['Traveler\u2019s Tunic','Quilted Coat','Acolyte Robe','Shroud Robe','Vesper Robe','Hierophant Robe'],ic:['armor','armor'],ar:.9,look:0,w:1.2,imp:{mp:10}},
 {k:'leather',slot:'chest',names:['Worn Leathers','Studded Leather','Ring Mail','Brigandine','Hunter\u2019s Mail','Nightstalker Mail'],ic:['armor2','armor2'],ar:1.25,look:1,w:1.2},
 {k:'plate',slot:'chest',names:['Battered Plate','Field Plate','Knight\u2019s Plate','Gothic Plate','Templar Plate','Cathedral Plate'],ic:['armor3','armor3'],ar:1.7,look:2,w:1.2,min:4},
 {k:'gloves',slot:'gloves',names:['Leather Gloves','Heavy Gloves','Chain Gloves','Gauntlets','War Gauntlets','Penitent\u2019s Hands'],ic:['gloves','gloves2'],ar:.45,w:3},
 {k:'boots',slot:'boots',names:['Worn Boots','Riding Boots','Chain Boots','Greaves','War Greaves','Gravewalkers'],ic:['boots','boots2'],ar:.45,w:3},
 {k:'belt',slot:'belt',names:['Rope Belt','Leather Belt','Heavy Belt','Plated Belt','War Belt','Hangman\u2019s Cinch'],ic:['belt','belt'],ar:.35,w:2.5},
 {k:'ring',slot:'ring',names:['Ring','Ring','Signet','Signet','Seal','Seal'],ic:['ring','ring2'],w:3},
 {k:'amulet',slot:'amulet',names:['Amulet','Amulet','Pendant','Pendant','Rosary','Rosary'],ic:['amulet','amulet2'],w:2}];
const RAR=[{n:'Common',c:'#b9b2a6',m:1,g:'185,178,166'},{n:'Magic',c:'#7d9cff',m:1.12,g:'90,120,255'},{n:'Rare',c:'#f0d264',m:1.25,g:'240,205,80'},{n:'Relic',c:'#e8803a',m:1.42,g:'255,120,40'}];
// affixes: value = (a + b*ilvl) * roll
const AFF={
 hp:{pre:'Hale',suf:'of the Ox',a:8,b:3.4,t:v=>`+${v} life`,s:['helm','chest','belt','shield','ring','amulet','boots','gloves']},
 mp:{pre:'Seeing',suf:'of the Well',a:6,b:1.7,t:v=>`+${v} mana`,s:['helm','chest','belt','ring','amulet','weapon']},
 armorP:{pre:'Warded',suf:'of the Wall',a:6,b:.7,t:v=>`+${v}% armor`,s:['helm','chest','shield','gloves','boots','belt']},
 dmg:{pre:'Cruel',suf:'of Slaughter',a:5,b:.8,t:v=>`+${v}% damage`,s:['weapon','weapon','ring','amulet','gloves']},
 spell:{pre:'Hexed',suf:'of Sorcery',a:6,b:.9,t:v=>`+${v}% skill damage`,s:['weapon','amulet','ring','helm']},
 crit:{pre:'Keen',suf:'of Piercing',a:2,b:.13,t:v=>`+${v}% critical chance`,s:['weapon','ring','amulet','gloves']},
 critD:{pre:'Vicious',suf:'of Ruin',a:10,b:1.1,t:v=>`+${v}% critical damage`,s:['weapon','ring','amulet']},
 as:{pre:'Swift',suf:'of Haste',a:4,b:.3,t:v=>`+${v}% attack speed`,s:['weapon','gloves','ring']},
 ms:{pre:'Fleet',suf:'of the Hare',a:4,b:.3,t:v=>`+${v}% movement speed`,s:['boots','boots','belt']},
 leech:{pre:'Thirsting',suf:'of the Leech',a:1.5,b:.07,t:v=>`${v}% of damage returned as life`,s:['weapon','ring','amulet','gloves'],f:1},
 hpRegen:{pre:'Mending',suf:'of Rest',a:.6,b:.16,t:v=>`+${v} life per second`,s:['belt','chest','amulet','ring','helm'],f:1},
 mpRegen:{pre:'Quiet',suf:'of Stillness',a:.4,b:.07,t:v=>`+${v} mana per second`,s:['helm','amulet','ring','weapon'],f:1},
 cdr:{pre:'Tireless',suf:'of the Hourglass',a:3,b:.25,t:v=>`${v}% faster cooldowns`,s:['helm','amulet','belt','shield']},
 thorns:{pre:'Barbed',suf:'of Thorns',a:3,b:1.6,t:v=>`Attackers take ${v} damage`,s:['chest','shield','helm']},
 gf:{pre:'Miser\u2019s',suf:'of Greed',a:10,b:1.2,t:v=>`+${v}% gold found`,s:['ring','amulet','belt','boots','gloves']},
 mf:{pre:'Lucky',suf:'of Omens',a:6,b:.7,t:v=>`+${v}% better chance of rare gear`,s:['ring','amulet','boots','helm']}};
const RARE_A=['Dread','Raven','Grim','Blood','Bone','Gloom','Ash','Hollow','Plague','Viper','Sorrow','Storm','Carrion','Doom','Night','Wraith'];
const RARE_B={weapon:['Bite','Song','Reaver','Fang','Edge','Wrath'],shield:['Ward','Bulwark','Aegis'],helm:['Crown','Visage','Cowl','Brow'],chest:['Shell','Shroud','Carapace','Mantle'],gloves:['Grasp','Clutch','Fist'],boots:['Tread','Stride','Track'],belt:['Coil','Girdle','Lash'],ring:['Loop','Knot','Band','Eye'],amulet:['Charm','Locket','Noose','Heart']};
const RELICS=[
 {n:'Mourning Star',b:'mace',af:{dmg:1.6,critD:1.4,hp:1},pw:'explode',pt:'Slain enemies burst in black fire.',l:'It fell the night the last bell cracked.'},
 {n:'The Quiet Heir',b:'sword',af:{as:1.7,leech:1.5,crit:1.3},l:'He killed his father between two breaths.'},
 {n:'Gallowmaid',b:'axe',af:{dmg:2,crit:1.4,ms:1},l:'She counted every neck.'},
 {n:'Vigil\u2019s End',b:'staff',af:{spell:2,mp:1.5,mpRegen:1.5},pw:'skill',pt:'+1 to every skill you have learned.',l:'Its last bearer is still standing, somewhere under the ash.'},
 {n:'Saint Orrin\u2019s Finger',b:'wand',af:{spell:1.6,as:1.4,cdr:1.3},pw:'zap',pt:'Critical hits call down lightning.',l:'It still points at the guilty.'},
 {n:'The Hollow Crown',b:'helm',af:{hp:1.4,spell:1.5,cdr:1.5},pw:'skill',pt:'+1 to every skill you have learned.',l:'Heavier for what it does not hold.'},
 {n:'Bellringer\u2019s Shroud',b:'cloth',af:{mp:2,spell:1.5,mpRegen:1.6},l:'The rope is sewn into the hem.'},
 {n:'Hide of the Moor Beast',b:'leather',af:{hp:1.7,hpRegen:2,leech:1.2},l:'It healed for a week after it was skinned.'},
 {n:'Penance',b:'plate',af:{hp:1.7,thorns:3,armorP:1.6},l:'The spikes are on the inside, too.'},
 {n:'Winterwake',b:'shield',af:{armorP:1.7,hp:1.6,thorns:2},pw:'chill',pt:'Anything that strikes you is slowed.',l:'Breath freezes on its face even in June.'},
 {n:'Hands of the Midwife',b:'gloves',af:{as:1.6,crit:1.5,hp:1},l:'She delivered the king. She regretted it.'},
 {n:'Fen Striders',b:'boots',af:{ms:2.1,hp:1.3,mf:1.5},l:'Leaves no print, leaves no echo.'},
 {n:'Hangman\u2019s Tithe',b:'belt',af:{gf:2.5,hp:1.5,cdr:1.3},l:'One coin for every drop.'},
 {n:'Oath of Vesper',b:'ring',af:{dmg:1.6,spell:1.6,crit:1.2},l:'Worn on the hand that broke it.'},
 {n:'The Drowned Rosary',b:'amulet',af:{mp:1.6,hp:1.5,mpRegen:1.6},pw:'skill',pt:'+1 to every skill you have learned.',l:'Forty beads. Forty names. Yours is wet.'}];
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
 boss:{name:'Malachar, the Hollow King',hp:85,dmg:2.3,sp:2.1,r:.8,range:2.7,atk:1.25,cd:.8,xp:30,snd:'roar',h:225,heavy:1,boss:1}};
const ELITE={
 swift:{n:'Swift',c:'255,230,120'},vampiric:{n:'Vampiric',c:'230,30,50'},molten:{n:'Molten',c:'255,110,30'},stone:{n:'Stoneclad',c:'170,170,180'},storm:{n:'Stormbound',c:'90,150,255'},rime:{n:'Rimebound',c:'130,220,255'}};
const ELITE_NAMES=['Gorrach','Vessa Thorn','Old Marrow','Skarn','The Weeper','Ulric Half-Hung','Mother Tallow','Brann the Unburied','Sister Ichor','Knuckle','Pale Osric','Threnody'];
// ---------------------------------------------------------------- difficulties
// hp/dmg/xp multiply enemies on top of their level; boss scales Malachar's damage again, so his blows stay survivable; mf is bonus % chance of rare gear.
// Each zone's lv lists its [lowest, highest] monster level for each difficulty, in this order.
const DIFFS=[
 {name:'Normal',hp:1,dmg:1,xp:1,boss:1,mf:0,d:'The dead are slow to wake.'},
 {name:'Hard',hp:1.15,dmg:1.05,xp:1.3,boss:.94,mf:25,d:'They have learned your name.'},
 {name:'Merciless',hp:1.35,dmg:1.12,xp:1.8,boss:.87,mf:60,d:'They no longer sleep between visits.'},
 {name:'Nightmare',hp:1.6,dmg:1.25,xp:2.4,boss:.78,mf:100,d:'Hollowmere has already buried your coffin, empty.'}];
// ---------------------------------------------------------------- zones
const ZONES={
 town:{name:'Hollowmere',sub:'The last lit town',amb:[104,98,112],mood:'town',fog:.10,town:true},
 moor:{name:'The Weeping Moor',lv:[[1,4],[13,15],[20,22],[26,27]],amb:[88,95,124],mood:'moor',fog:.22,kind:'open',mobs:['ghoul','ghoul','hound','skeleton'],packs:17,champ:['ghoul','Grubmaw, the Moor\u2019s Hunger'],next:'wood',prev:'town',rain:1},
 wood:{name:'Blackthorn Wood',lv:[[4,8],[15,17],[21,23],[27,28]],amb:[74,86,98],mood:'wood',fog:.30,kind:'open',mobs:['hound','spider','ghoul','archer','cultist'],packs:19,champ:['spider','Mother Silk'],next:'crypt',prev:'moor'},
 crypt:{name:'The Drowned Catacombs',lv:[[8,12],[16,18],[22,24],[28,29]],amb:[64,64,82],mood:'crypt',fog:.10,kind:'dungeon',mobs:['skeleton','skeleton','archer','spider','wraith'],packs:20,champ:['knight','Sir Aldous, Who Kneels No More'],next:'cathedral',prev:'wood'},
 cathedral:{name:'The Ashen Cathedral',lv:[[12,16],[18,20],[24,26],[29,30]],amb:[82,66,72],mood:'cathedral',fog:.12,kind:'cathedral',mobs:['cultist','knight','wraith','skeleton','archer'],packs:19,champ:['boss',ENEMY.boss.name],prev:'crypt',ash:1}};
const ZONE_ORDER=['moor','wood','crypt','cathedral'];
const NPCS={
 smith:{name:'Garrick Voss',role:'Blacksmith',shop:'smith',x:13.4,y:13.9,lines:['Steel does not pray. That is why I trust it.','If it is dented, I will buy it. If it is haunted, I will buy it for less.','You smell of the moor. Good. Means you came back.']},
 apoth:{name:'Ysolde Fenn',role:'Apothecary',shop:'apoth',x:21.7,y:13.6,lines:['Red for the wounds. Blue for the whispers. Do not mix them.','I brewed this batch over a widow\u2019s candle. It should hold.','The rings? Their owners stopped needing fingers.']},
 curio:{name:'The Lampless Man',role:'Curiosities',shop:'curio',x:13.2,y:20.6,lines:['Pay first. Look after. That is the whole of the trade.','Something in this sack knows your name.','No refunds. The dead are strict about it.']},
 priest:{name:'Father Corvin',role:'Confessor',shop:'priest',x:20.6,y:9.2,lines:['Kneel, and I will take back what you have learned.','Malachar was crowned in my cathedral. I held the oil.','Every bell that rings up there is a man I buried.']}};
