'use strict';
// Developer console, opened with F1. The game is paused while it is open.
// To add a command, add an entry to Dev.cmds: [how it is written, what it does, function(words) returning the line to print].
const Dev={open:false,edits:['level','reset','unlock','offerings','embers','event','travel','spawn','refund','dance'],past:[],at:0,
 cmds:{
  level:['level 30',`Set your character level, up to ${MAX_LEVEL}`,a=>Dev.level(a[0])],
  reset:['reset skills','Unlearn every skill and get the points back, free',a=>{if(a[0]&&a[0]!=='skills')throw`Only skills can be reset. Type: reset skills`;return Dev.reset();}],
  unlock:['unlock','Open every difficulty, act and fast travel point, and finish every quest for its rewards',()=>Dev.unlock()],
  offerings:['offerings 1','Get this many of each ritual circle offering',a=>Dev.offerings(a[0])],
  embers:['embers 1',`Get this many of the ${OFFER.ember.n}`,a=>Dev.embers(a[0])],
  event:['event all','Start random events near you: stone, blades, corrupted, perdition or all',a=>Dev.event(a[0]||'all')],
  travel:['travel','Let the Waystone take you to any zone, or stop it again',()=>Dev.travel()],
  spawn:['spawn','Add buttons to the item list that make any item, or remove them again',()=>Dev.spawn()],
  refund:['refund','Take back confirmed talent points by right-clicking skills, or stop it again',()=>Dev.refund()],
  dance:['dance','Drop the Bone Dancer, which teaches the dance, beside you. "dance forget" unlearns it',a=>Dev.dance(a[0])],
  help:['help','List the commands',()=>Object.values(Dev.cmds).map(c=>`${c[0].padEnd(14)}${c[1]}`).join('\n')],
  clear:['clear','Empty this window',()=>{$('#devlog').textContent='';return'';}]},
 // levels carry one talent point each, up to PT_LEVEL. Going down takes them back, and unlearns every skill if too many are already spent
 level(v){const p=Game.p,n=Number(v);if(!v||!Number.isInteger(n)||n<1||n>MAX_LEVEL)throw`Give a whole number from 1 to ${MAX_LEVEL}, for example: level 30`;const was=p.lvl;if(n===was)return`Already level ${n}.`;
  p.lvl=n;p.xp=0;p.pts+=Math.min(n,PT_LEVEL)-Math.min(was,PT_LEVEL);let note='';if(p.pts<0){this.unlearn();p.pts=Math.max(0,p.pts);note=' Your skills were unlearned, because more points were spent than this level has.';}
  Game.recalc();if(!p.dead){p.hp=Game.st.maxHp;p.mp=Game.st.maxMp;}return`Level ${was} to ${n}. ${p.pts} talent point${p.pts===1?'':'s'} to spend.${note}`;},
 unlearn(){const p=Game.p,n=Object.values(p.sk).reduce((a,c)=>a+c,0);p.pts+=n;p.sk={};p.bar=p.bar.map(()=>null);p.whirl=null;p.buff=0;Game.art={};Game.allies=[];return n;},
 reset(){const n=this.unlearn(),p=Game.p;Game.recalc();p.hp=Math.min(p.hp,Game.st.maxHp);p.mp=Math.min(p.mp,Game.st.maxMp);return n?`Unlearned every skill and returned ${n} point${n===1?'':'s'}. ${p.pts} talent point${p.pts===1?'':'s'} to spend.`:'There are no skills to reset.';},
 // bosses are not marked as beaten, so their first-kill rewards are still there to earn
 unlock(){const p=Game.p,Z=Object.keys(ZONES).filter(z=>!ZONES[z].town&&!ZONES[z].train);p.maxDiff=DIFFS.length-1;DIFFS.forEach((d,i)=>{p.acts[i]=ACTS.length-1;p.zones[i]=[...new Set([...p.zones[i],...Z])];});const q=Quests.finish();return`Every difficulty up to ${DIFFS[p.maxDiff].name}, every act and every fast travel point is open. Travel from the Waystone in any town.\n${q.n?`Finished ${q.n} quests, which gave ${[`${q.xp.toLocaleString()} experience`,`${q.gold.toLocaleString()} gold`,q.pt&&`${q.pt} talent point${q.pt>1?'s':''}`,q.items&&`${q.items} item${q.items>1?'s':''}`,q.ember&&`${q.ember} ${OFFER.ember.n}`].filter(Boolean).join(', ')}.${q.items?` The items are in your bag${q.down?`, your stash and, for the last ${q.down}, on the ground`:', or in your stash if there was no room'}.`:''}`:'Every quest was already finished.'}`;},
 offerings(v){const n=v===undefined?1:Number(v);if(!Number.isInteger(n)||n<1||n>99)throw'Give a whole number from 1 to 99, for example: offerings 3';const L=Game.offers();OFFER.forEach((_,i)=>L[i]+=n);
  return`Added ${n} of each. You now have:\n${OFFER.map((o,i)=>`  ${o.n}: ${L[i]}`).join('\n')}\n`+(!Game.diff.open?'The circle only answers in Hell. Type unlock if you have not reached it, then change difficulty at the Waystone.':Game.p.gate?'The way into Perdition is already open, in the shack outside the north wall of Hollowmere.':'Take them to the ritual circle in the shack outside the north wall of Hollowmere.');},
 embers(v){const n=v===undefined?1:Number(v),p=Game.p;if(!Number.isInteger(n)||n<1||n>99)throw'Give a whole number from 1 to 99, for example: embers 3';p.embers=(p.embers||0)+n;return`You now have ${p.embers}. Use them at the altar in the shack outside the north wall of Hollowmere, in Hell.`;},
 // the options that stay on once chosen: travel, refund and spawn. All of them go off when the player leaves for the main menu
 off(){const L=[[Game.anywhere,'travel'],[UI.free,'refund'],[Codex.spawn,'spawn']].filter(q=>q[0]).map(q=>q[1]);Game.anywhere=UI.free=Codex.spawn=false;Codex.lv=0;if(L.length)this.print(`Back to the main menu, so these are off again: ${L.join(', ')}`);},
 travel(){Game.anywhere=!Game.anywhere;return Game.anywhere?'On. The Waystone can now take you to any zone in any act, and to Perdition.':'Off. The Waystone only goes to the first and third zone of each act.';},
 // the points come off in UI.unplan
 refund(){UI.free=!UI.free;return UI.free?`On. Open Skills (${Keys.label('skills')}) and right-click any skill to take back one point.`:'Off. Confirmed points stay where they are again.';},
 dance(v){if(v==='forget'){if(!DANCE.known)return'You do not know the dance.';DANCE.known=false;try{localStorage.removeItem(DANCE.key);}catch(e){}Game.p.dance=0;return'Forgotten. Enemies can drop the Bone Dancer again.';}if(v)throw'Type dance, or dance forget';
  Game.dropDance(Game.p.x,Game.p.y);return`The Bone Dancer is on the ground beside you. Click it to ${DANCE.known?'learn the dance again':'learn the dance'}.`;},
 spawn(){Codex.spawn=!Codex.spawn;if(UI.open.codex)Codex.draw();return Codex.spawn?`On. Open the item list (${Keys.label('codex')}) and use the buttons on any item.`:'Off. The item list is back to normal.';},
 event(v){const K=Object.keys(EVENTS).filter(k=>v==='all'||EVENTS[k].cmd===v);if(!K.length)throw`There is no event called "${v}". Use one of: ${Object.values(EVENTS).map(e=>e.cmd).join(', ')}, all`;const z=Game.w.z;if(z.town||z.train||z.pit)throw'Events only happen out in the zones. Leave town first.';
  return K.map(k=>k==='stone'&&Game.w.caller&&Game.w.caller.s<3?'There is already a calling stone here.':Game['ev_'+k](Game.p,1)||`No room near here for: ${EVENTS[k].cmd}.`).join('\n');},
 print(s,c){if(!s)return;const L=$('#devlog'),d=document.createElement('div');d.textContent=s;if(c)d.className=c;L.append(d);L.scrollTop=L.scrollHeight;},
 // a line the game writes by itself: what happened, when and where
 log(s){this.print(`[${new Date().toLocaleTimeString()}] ${Game.w.z.name}: ${s}`,'ev');const L=$('#devlog');while(L.childNodes.length>300)L.firstChild.remove();},
 run(s){s=s.trim();if(!s)return;if(this.past[this.past.length-1]!==s)this.past.push(s);this.at=this.past.length;this.print('> '+s,'in');const[w,...a]=s.toLowerCase().split(/\s+/),c=Object.hasOwn(this.cmds,w)&&this.cmds[w];
  try{if(!c)throw`No command called "${w}". Type help for the list.`;if(this.edits.includes(w)&&!Game.running)throw'Load a character first, then open the console again.';const r=c[2](a);if(Game.running&&this.edits.includes(w)){Game.save();UI.dirty=true;$('#devlv').value=Game.p.lvl;}this.print(r);}catch(e){this.print(typeof e==='string'?e:'Error: '+e.message,'bad');}},
 show(on){this.open=on;$('#dev').hidden=!on;if(on){UI.held={};Game.keys={};Game.mouse.l=Game.mouse.r=false;Game.paused=true;$('#devlv').value=Game.p?Game.p.lvl:1;if(!this.hi){this.hi=1;this.print('Type help for the list of commands. F1 or Esc closes this window.');}$('#devlog').scrollTop=1e9;$('#devin').focus();}
  else{document.activeElement?.blur?.();Game.paused=!$('#modal').hidden;}},
 init(){const el=document.createElement('section');el.id='dev';el.hidden=true;el.setAttribute('aria-label','Developer console');
  el.innerHTML=`<div id="devlog" role="log"></div><form><span>&gt;</span><input id="devin" aria-label="Command" autocomplete="off" autocapitalize="off" spellcheck="false"></form><div class="row"><label>Level <input id="devlv" type="number" min="1" max="${MAX_LEVEL}"></label><button class="btn" data-d="level">Set level</button><button class="btn" data-d="reset skills">Reset skills</button><button class="btn" data-d="refund">Remove points</button><button class="btn" data-d="offerings">Get offerings</button><button class="btn" data-d="embers">Get an Ember of the First Fire</button><button class="btn" data-d="dance">Drop the Bone Dancer</button><button class="btn" data-d="event all">Start events</button><button class="btn" data-d="travel">Travel anywhere</button><button class="btn" data-d="spawn">Spawn items</button><button class="btn" data-d="unlock">Unlock everything</button></div>`;document.body.append(el);
  const i=$('#devin');$('form',el).onsubmit=e=>{e.preventDefault();this.run(i.value);i.value='';};el.onclick=e=>{const d=e.target.closest('[data-d]')?.dataset.d;if(d)this.run(d==='level'?'level '+$('#devlv').value:d);};
  // the capture phase, so that nothing typed here reaches the game
  addEventListener('keydown',e=>{if(e.code==='F1'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!UI.cap)this.show(!this.open);return;}if(!this.open)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();return this.show(false);}
   if(!el.contains(e.target))i.focus();else if(e.target.id==='devlv'&&e.key==='Enter')this.run('level '+e.target.value);else if(e.target===i&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&this.past.length){e.preventDefault();this.at=clamp(this.at+(e.key==='ArrowUp'?-1:1),0,this.past.length);i.value=this.past[this.at]||'';}},true);}
};
Dev.init();
