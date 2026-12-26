'use strict';
// Respec, at the priest in each town. The skill window opens on a copy of the trees in which points can be put in and taken out in any order.
// UI.re holds that copy: sk = the ranks in it, o = the priest, was = the ranks and free points it started from, cost = the price. Nothing reaches Game.p, and
// nothing is paid, until it is confirmed. Closing the window or walking away from the priest drops it.
// Loadouts are trees saved by name in Game.p.builds, each {n: name, sk: ranks, bar: the skill bar that went with it}. Saving, renaming and
// deleting one is free and takes effect at once. Loading one only fills the copy, and confirming it costs the whole price whatever it changes.
// UI.re.sel = which one was last loaded or saved, UI.re.lo = the loaded one, whose bar and price apply
const BUILDS=3,BUILD_NAME=20;
Object.assign(UI,{re:null,
 respecCost(){const p=Game.p;return Object.values(p.sk).reduce((a,b)=>a+b,0)*(8+p.lvl*4);},
 reMark(){return JSON.stringify([Game.p.sk,Game.p.pts,Game.p.lvl]);},
 // points that were chosen but not confirmed come along
 startRespec(){const sk={...this.ranks()};this.plan={};this.re={sk,o:this.npc,cost:this.respecCost(),was:this.reMark(),sel:-1,lo:null};this.open={inv:0,skills:1,codex:0,left:null};Snd.play('bell');this.dirty=true;},
 reLeft(){let n=Game.p.pts;for(const k in Game.p.sk)n+=Game.p.sk[k];for(const k in this.re.sk)n-=this.re.sk[k];return n;},
 // taking points out can leave skills above without what they need. They may stay like that for a while, but not be confirmed
 reLoose(){const R=this.re.sk,got=Saves.reachable(R);return Object.keys(R).filter(k=>!got.has(k));},
 // [points taken out, points put in] next to the trees as they are
 reDiff(){const a=Game.p.sk,b=this.re.sk;let out=0,add=0;for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=(b[k]||0)-(a[k]||0);if(d<0)out-=d;else add+=d;}return[out,add];},
 // only putting in points that were free anyway is not a respec, so it costs nothing. A loadout always costs the whole price
 rePrice(){const[o,a]=this.reDiff();return o||a&&this.re.lo?this.re.cost:0;},
 reAdd(id){const w=this.why(id);if(w){if(w!=='Fully mastered')this.warn(w);return Snd.play('deny');}const R=this.re.sk;R[id]=(R[id]||0)+1;Snd.play('equip');this.replan(id);},
 reTake(id){const R=this.re.sk;if(!R[id])return Snd.play('deny');if(!--R[id])delete R[id];Snd.play('click');this.replan(id);},
 reClick(k){const R=this.re;if(k==='ok')return this.confirmRespec();if(k==='all')R.sk={};if(k==='undo'){R.sk={...Game.p.sk};R.lo=null;R.sel=-1;}if(k==='new'||k==='name')return this.nameBuild(k==='new'?-1:R.sel);if(k==='over')return this.saveBuild(R.sel);if(k==='del')return this.dropBuild(R.sel);if(k[0]==='b')return this.loadBuild(+k.slice(1));if(k==='no'){this.open.skills=0;}Snd.play('click');this.render();},
 endRespec(){if(!this.re)return;const[o,a]=this.reDiff();this.re=null;this.toast('Respec cancelled',o+a?'Your skills are as they were, and nothing was paid.':'Nothing was paid.');},
 confirmRespec(){const p=Game.p,R=this.re,[out,add]=this.reDiff(),c=this.rePrice();if(!out&&!add||this.reLoose().length||p.gold<c||this.reLeft()<0)return Snd.play('deny');
  const had=R.lo?R.lo.sk:p.sk,left=this.reLeft();p.gold-=c;p.sk={...R.sk};p.pts=left;this.re=null;
  p.bar=this.barFor(p.sk,had,R.lo?R.lo.bar:p.bar);
  if(!p.sk.warcry)p.buff=0;if(!p.sk.whirl)p.whirl=null;this.open.skills=0;Snd.play('learn');this.render();Game.save();this.toast('Skills changed',c?`${c.toLocaleString()} gold paid.`:'No points were taken back, so it was free.');},
 // a skill bar with only skills in sk on it. Those not in had are new, and go into free slots
 barFor(sk,had,bar){const b=Array.from({length:SKILL_SLOTS},(_,i)=>bar[i]&&sk[bar[i]]?bar[i]:null);for(const k in sk)if(!had[k]&&SKILLS[k].type==='A'&&!b.includes(k)){const i=b.indexOf(null);if(i>=0)b[i]=k;}return b;},
 // ---------------------------------------------------------- loadouts
 // why a loadout cannot be loaded, or nothing when it can
 buildBad(q){const all=this.reLeft()+Object.values(this.re.sk).reduce((a,b)=>a+b,0),n=Object.values(q.sk).reduce((a,b)=>a+b,0);return!Saves.validTree(q.sk)?'This no longer fits the trees':n>all?`This needs ${n} talent points, and you have ${all}`:'';},
 loadBuild(i){const q=Game.p.builds[i],w=q&&this.buildBad(q);if(!q)return;if(w){this.re.sel=i;this.render();this.warn(w);return Snd.play('deny');} // still picked out, so that it can be renamed, saved over or deleted
  Object.assign(this.re,{sk:{...q.sk},lo:q,sel:i});Snd.play('equip');this.render();},
 // saves the copy as it stands, over loadout i or as a new one
 saveBuild(i,n){const p=Game.p,R=this.re;if(!R||this.reLoose().length||!Object.keys(R.sk).length)return Snd.play('deny');const q={n:n||p.builds[i].n,sk:{...R.sk},bar:this.barFor(R.sk,R.lo?R.lo.sk:p.sk,R.lo?R.lo.bar:p.bar)};
  if(i<0){if(p.builds.length>=BUILDS)return;p.builds.push(q);R.sel=p.builds.length-1;}else{p.builds[i]=q;if(R.lo)R.lo=q;}Snd.play('learn');Game.save();this.toast('Loadout saved',q.n);this.render();},
 nameBuild(i){const p=Game.p,q=p.builds[i];this.modal(`<h2>${q?'Rename loadout':'Save as a loadout'}</h2><form><label for="bname">Name</label><input id="bname" maxlength="${BUILD_NAME}" autocomplete="off" spellcheck="false" value="${esc(q?q.n:`Loadout ${p.builds.length+1}`)}"><div class="btns two"><button class="btn" type="submit">${q?'Rename':'Save'}</button><button class="btn" type="button" data-a="n">Cancel</button></div></form>`,()=>this.unmodal(),()=>this.unmodal());
  const f=$('#bname');f.focus();f.select();$('#modal form').onsubmit=e=>{e.preventDefault();const n=f.value.trim().slice(0,BUILD_NAME);if(!n)return f.focus();this.unmodal();if(!q)return this.saveBuild(-1,n);q.n=n;Snd.play('click');Game.save();this.render();};},
 dropBuild(i){const p=Game.p,q=p.builds[i];if(!q)return;this.modal(`<h2>Delete ${esc(q.n)}?</h2><p>The loadout is gone for good. Your skills stay as they are.</p><div class="btns two"><button class="btn" data-a="y">Delete</button><button class="btn" data-a="n">Keep it</button></div>`,a=>{this.unmodal();if(a==='y'){p.builds.splice(i,1);if(this.re){this.re.sel=-1;}Game.save();}this.render();},()=>this.unmodal());$('#modal [data-a=n]').focus();},
 buildRow(){const p=Game.p,R=this.re,L=p.builds,ok=Object.keys(R.sk).length&&!this.reLoose().length,q=L[R.sel],same=(a,b)=>{const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(i=>a[i]===b[i]);};
  return`<div class="los"><b>Loadouts</b>${L.map((q,i)=>{const w=this.buildBad(q),t=TREES.map((T,j)=>[T.name,Object.keys(q.sk).reduce((a,k)=>a+(SKILLS[k]?.t===j?q.sk[k]:0),0)]).filter(a=>a[1]).map(a=>a.join(' ')).join(', ');return`<button class="btn lo${i===R.sel?' on':''}${w?' no':''}" data-re="b${i}" aria-pressed="${i===R.sel}">${esc(q.n)}${same(q.sk,p.sk)?' (in use)':''}<small>${w||t}</small></button>`;}).join('')||'<span>None saved yet</span>'}<span class="lob">${q?`<button class="btn" data-re="over" ${ok&&!same(q.sk,R.sk)?'':'disabled'}>Save changes to it</button><button class="btn" data-re="name">Rename</button><button class="btn" data-re="del">Delete</button>`:''}<button class="btn" data-re="new" ${ok&&L.length<BUILDS?'':'disabled'}>${L.length<BUILDS?'Save as new':`${BUILDS} at most`}</button></span></div>`;},
 // the top of the skill window while this is on
 reHead(){const[out,add]=this.reDiff(),ch=out+add,c=this.rePrice(),L=this.reLoose(),left=this.reLeft(),poor=Game.p.gold<c,ok=ch&&!L.length&&!poor;
  const st=L.length?`<b class="bad">${L.map(k=>SKILLS[k].name).join(', ')}</b> need${L.length>1?'':'s'} points you took out. Put them back, or take points out of ${L.length>1?'these':'this'} too.`:poor?`<b class="bad">You have ${Game.p.gold.toLocaleString()} gold, and this costs ${c.toLocaleString()}.</b>`:'Click a skill to add a point. Right-click it, or use its minus button, to take one out.';
  return`<div class="plan re"><button class="btn" data-re="all" ${Object.keys(this.re.sk).length?'':'disabled'}>Take out all</button><button class="btn" data-re="undo" ${ch?'':'disabled'}>Undo changes</button><button class="btn" data-re="no">Cancel</button><button class="btn go" data-re="ok" ${ok?'':'disabled'}>${c?`Confirm for ${c.toLocaleString()} gold`:'Confirm'}</button></div><h2>Respec</h2><p class="say" style="margin-bottom:0"><b class="gold">${left}</b> talent point${left===1?'':'s'} left. ${st}<br>${c?'You pay only when you confirm.':`Taking points out or changing to a loadout costs ${this.re.cost.toLocaleString()} gold in all, paid when you confirm.`} Closing this window or walking away loses the changes, but not saved loadouts.</p>${this.buildRow()}`;}
});
