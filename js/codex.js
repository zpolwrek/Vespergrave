'use strict';
// The item list: everything that can drop and where. It is read straight from BASES, RELICS, SOVEREIGN, INFERNAL and HELLBORN,
// so an item added to those tables shows up here without any more work.
const Codex={
 act:'all',kind:'all',q:'',
 // a name for every stat in AFF: one without a name here leaves a gap in the list
 word:{melee:'melee damage',range:'ranged damage',magic:'spell damage',bleed:'bleeding damage',dphys:'physical damage',dfire:'fire damage',dstorm:'lightning damage',dcold:'cold damage',dnature:'nature damage',dgrave:'shadow damage',dlight:'light damage',ally:'damage and life for your allies',size:'size of strikes and projectiles',area:'area of effect',hp:'life',mp:'mana',armorP:'armor',dmg:'damage',crit:'critical chance',critD:'critical damage',as:'attack speed',ms:'movement speed',leech:'life from hits',hpRegen:'life per second',mpRegen:'mana per second',cdr:'cooldown recovery',thorns:'thorns',gf:'gold found',mf:'better chance of rare gear'},
 // words only, so that a search matches the start of a word and does not care about apostrophes
 plain(s){return' '+s.toLowerCase().replace(/[\u2018\u2019']/g,'').replace(/[^a-z0-9]+/g,' ').trim();},
 zones(i){return ACTS[i].zones.map(z=>ZONES[z].name).join(', ');},
 lair(i){return ZONES[ACTS[i].zones.find(z=>ZONES[z].champ[0]===ACTS[i].boss)].name;},
 foe(i){return ENEMY[ACTS[i].boss].name.split(',')[0];},
 // the lowest item level at which each name of a base type appears
 names(b){const L=[];b.names.forEach((n,t)=>{if(!L.some(x=>x.n===n))L.push({n,l:Math.max(b.min||1,t*6+1)});});return L.map((x,i)=>`${x.n}${i?` (${x.l}+)`:''}`).join(', ');},
 all(){if(this.L)return this.L;const L=[],own=b=>[...Object.keys(b.imp||{}),...Object.keys(b.own||{})].map(k=>this.word[k]).join(', '),add=(o,af)=>{o.find=this.plain([o.n,o.type,o.names||'',o.pt||'',af,o.where].join(' '));o.af=af;L.push(o);};
  const kind=b=>`${b.noun||SLOT_NAME[b.slot]}${b.need!==undefined?`, works with ${NEEDS[b.need]}`:''}${b.slot==='weapon'?`, ${b.k==='khopesh'||b.k==='sword'?'sword':b.k==='cleaver'||b.k==='axe'?'axe':b.k==='mace'||b.k==='flail'?'mace':b.k==='staff'||b.k==='sunrod'?'staff':b.ranged===2?b.k==='crossbow'?'crossbow':'bow':'wand'}`:''}${b.ranged?', ranged':''}`;
  ACTS.forEach((A,i)=>{for(const s of SOVEREIGN[A.boss])add({n:s.n,r:4,u:s,act:i,ic:s.ic,type:kind(BASE[s.b]),pt:POWERS[s.pw],where:`${this.foe(i)}, in ${this.lair(i)}`},Object.keys(s.af).map(k=>this.word[k]).join(', '));
   for(const r of RELICS.filter(r=>r.act===i)){const b=BASE[r.b];add({n:r.n,r:3,u:r,act:i,ic:b.ic[1],type:kind(b),pt:POWERS[r.pw],where:`Any zone in ${A.n}, and Perdition`},Object.keys(r.af).map(k=>this.word[k]).join(', '));}
   for(const b of BASES.filter(b=>b.act===i))add({n:b.names[0],r:0,b,act:i,ic:b.ic[0],type:kind(b),names:this.names(b),where:`Any zone in ${A.n}, and Perdition`},own(b));});
  for(const b of BASES.filter(b=>b.act===undefined))add({n:b.names[0],r:0,b,act:9,ic:b.ic[0],type:kind(b),names:this.names(b),where:'Any zone in any act'},own(b));for(const s of INFERNAL)add({n:s.n,r:5,u:s,act:8,ic:s.ic,type:kind(BASE[s.b]),pt:POWERS[s.pw],where:'Ozrakh, in Perdition'},Object.keys(s.af).map(k=>this.word[k]).join(', '));
  for(const s of HELLBORN)add({n:s.n,r:3,u:s,act:7,ic:s.ic,type:kind(BASE[s.b]),pt:POWERS[s.pw],where:'Any zone, in Hell only'},Object.keys(s.af).map(k=>this.word[k]).join(', '));return this.L=L;},
 pick(){const q=this.plain(this.q).split(' ').filter(Boolean);return this.all().filter(o=>(this.act==='all'||String(o.act)===this.act)&&(this.kind==='all'||(this.kind==='5'?o.r===5:this.kind==='4'?o.r===4:this.kind==='3'?o.r===3:o.r===0))&&q.every(w=>o.find.includes(' '+w)));},
 card(o){return`<li class="cx r${o.r}"><span class="cell r${o.r}">${icS(o.ic)}</span><div><b style="color:${o.r?RAR[o.r].c:'#efe5cf'}">${esc(o.n)}</b><small>${o.type}</small>${o.names?`<p>${esc(o.names)}</p>`:''}${o.af?`<p class="af">${o.names?'Always has: ':''}${o.af}</p>`:''}${o.pt?`<p class="pw">${o.pt}</p>`:''}<p class="wh">${o.where}</p>${this.spawn?this.makers(o):''}</div></li>`;},
 // ---- a developer option: buttons on every card that make the item. lv is the item level they use, 0 until the player types one
 spawn:false,lv:0,LV:70,
 level(){return this.lv||clamp(Game.p.lvl+2,1,PT_LEVEL+3);},
 makers(o){const i=this.all().indexOf(o),B=(r,t)=>`<button class="btn" data-mk="${i}" data-r="${r}" aria-label="Spawn ${esc(o.n)}, ${RAR[r].n}" style="color:${RAR[r].c}">${t}</button>`;return`<div class="mk">${o.u?B(o.r,'Spawn'):[0,1,2].filter(r=>r||!['ring','amulet'].includes(o.b.slot)).map(r=>B(r,RAR[r].n)).join('')}</div>`;},
 make(o,r){const p=Game.p,b=o.b||BASE[o.u.b],l=Math.max(this.level(),b.min||1),act=o.act<ACTS.length?o.act:0,it=o.u?makeItem(l,r,null,null,act,o.u):makeItem(l,r,null,b.k,act),i=p.bag.indexOf(null);if(i>=0){it.isNew=1;p.bag[i]=it;Snd.play('equip');}else Game.drop({item:it,tossed:1},p.x,p.y);
  $('#cxmade').innerHTML=`<b style="color:${RAR[it.r].c}">${esc(it.name)}</b>, item level ${l}, is ${i<0?'on the ground, because your bag is full':'in your bag'}.`;UI.dirty=true;Game.save();},
 // one block for each act and rarity, each saying how its items come to drop
 list(){const L=this.pick();if(!L.length)return'<p class="say">Nothing matches. Try fewer words, or another act.</p>';let h='';const part=(l,t,n)=>{if(l.length)h+=`<h4>${t}<span>${l.length}</span></h4><p class="how">${n}</p><ul>${l.map(o=>this.card(o)).join('')}</ul>`;};
  ACTS.forEach((A,i)=>{const M=L.filter(o=>o.act===i);if(!M.length)return;h+=`<h3>${A.n}: ${A.name}</h3><p class="how">${this.zones(i)}</p>`;const b=this.foe(i),hunt=Quests.all.find(q=>q.act===i&&q.type==='hunt'),bq=Quests.all.find(q=>q.act===i&&q.type==='boss');
   part(M.filter(o=>o.r===4),'Sovereign',`Only from ${b}, in ${this.lair(i)}. One is certain on the first kill on each difficulty and during the quest \u201c${bq.name}\u201d, and drops about one time in five after that. From Nightmare on, a corrupted enemy in this act can also carry one, though rarely.`);
   part(M.filter(o=>o.r===3),'Relics',`From any enemy or chest in this act, though rarely. ${b} drops one about a third of the time, and ${Quests.foe(hunt)} always does during the quest \u201c${hunt.name}\u201d.`);
   part(M.filter(o=>o.r===0),'Made here','From any enemy or chest in this act, as common, magic or rare items.');});
  const I=L.filter(o=>o.act===8);if(I.length){h+='<h3>Perdition</h3><p class="how">Opened from the shack outside the north wall of Hollowmere, with one offering from each act boss. The offerings only drop in Hell.</p>';part(I,'Infernal','Ozrakh always drops one, and sometimes two. Very rarely, something else in Perdition is carrying one, and so is the leader of a pack that comes out of a portal in other zones in Hell. Gear from all three acts drops here too.');}
  const H=L.filter(o=>o.act===7);if(H.length){h+='<h3>Hell</h3><p class="how">Every zone in Hell, and Perdition.</p>';part(H,'Hell relics','From any enemy or chest in Hell, and nowhere else. Each of these is rarer than any other relic. Vendors never have them.');}
  const E=L.filter(o=>o.act===9);if(E.length){h+='<h3>Every act</h3>';part(E,'Found everywhere','From any enemy or chest, as common, magic or rare items.');}return h;},
 draw(){const el=$('#codex'),B=(g,v,t)=>`<button class="btn ${this[g]===v?'on':''}" data-${g}="${v}" aria-pressed="${this[g]===v}">${t}</button>`;
  el.innerHTML=`<button class="x" data-x aria-label="Close">\u00d7</button><h2>Items</h2><p class="say">Everything that can drop, and where. Elites, champions and bosses drop better gear, and so do the higher difficulties. The numbers in brackets are the monster level at which each name starts to appear.</p>
   <div class="cxf"><div class="tabs" role="group" aria-label="Act">${B('act','all','All')}${ACTS.map((a,i)=>B('act',String(i),a.n)).join('')}${B('act','7','Hell')}${B('act','8','Perdition')}${B('act','9','Every act')}</div><div class="tabs" role="group" aria-label="Rarity">${B('kind','all','All')}${B('kind','5','Infernal')}${B('kind','4','Sovereign')}${B('kind','3','Relics')}${B('kind','0','Basic')}</div><input id="cxq" type="search" placeholder="Search name, slot or stat" aria-label="Search items" autocomplete="off" spellcheck="false" value="${esc(this.q)}">${this.spawn?`<label class="mkl">Item level <input id="cxlv" type="number" min="1" max="${this.LV}" value="${this.level()}"></label><span id="cxmade" role="status"></span>`:''}</div><div id="cxl"></div>`;this.fill();
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('x'in b.dataset)return UI.act('codex');if(b.dataset.mk)return this.make(this.all()[+b.dataset.mk],+b.dataset.r);for(const g of['act','kind'])if(b.dataset[g]!==undefined){this[g]=b.dataset[g];Snd.play('click');for(const o of $$(`[data-${g}]`,el)){const on=o.dataset[g]===this[g];o.classList.toggle('on',on);o.setAttribute('aria-pressed',on);}this.fill();}};
  if(this.spawn)$('#cxlv').onchange=e=>{const n=Math.round(+e.target.value);this.lv=n>0?clamp(n,1,this.LV):0;e.target.value=this.level();};
  $('#cxq').oninput=e=>{this.q=e.target.value;this.fill();};},
 fill(){$('#cxl').innerHTML=this.list();$('#cxl').scrollTop=0;}
};
