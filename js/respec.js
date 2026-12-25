'use strict';
// Respec, at the priest in each town. The skill window opens on a copy of the trees in which points can be put in and taken out in any order.
// UI.re holds that copy: sk = the ranks in it, o = the priest, was = the ranks and free points it started from, cost = the price. Nothing reaches Game.p, and
// nothing is paid, until it is confirmed. Closing the window or walking away from the priest drops it.
Object.assign(UI,{re:null,
 respecCost(){const p=Game.p;return Object.values(p.sk).reduce((a,b)=>a+b,0)*(8+p.lvl*4);},
 reMark(){return JSON.stringify([Game.p.sk,Game.p.pts,Game.p.lvl]);},
 // points that were chosen but not confirmed come along
 startRespec(){const sk={...this.ranks()};this.plan={};this.re={sk,o:this.npc,cost:this.respecCost(),was:this.reMark()};this.open={inv:0,skills:1,codex:0,left:null};Snd.play('bell');this.dirty=true;},
 reLeft(){let n=Game.p.pts;for(const k in Game.p.sk)n+=Game.p.sk[k];for(const k in this.re.sk)n-=this.re.sk[k];return n;},
 // taking points out can leave skills above without what they need. They may stay like that for a while, but not be confirmed
 reLoose(){const R=this.re.sk,got=Saves.reachable(R);return Object.keys(R).filter(k=>!got.has(k));},
 // [points taken out, points put in] next to the trees as they are
 reDiff(){const a=Game.p.sk,b=this.re.sk;let out=0,add=0;for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=(b[k]||0)-(a[k]||0);if(d<0)out-=d;else add+=d;}return[out,add];},
 // only putting in points that were free anyway is not a respec, so it costs nothing
 rePrice(){return this.reDiff()[0]?this.re.cost:0;},
 reAdd(id){const w=this.why(id);if(w){if(w!=='Fully mastered')this.warn(w);return Snd.play('deny');}const R=this.re.sk;R[id]=(R[id]||0)+1;Snd.play('equip');this.replan(id);},
 reTake(id){const R=this.re.sk;if(!R[id])return Snd.play('deny');if(!--R[id])delete R[id];Snd.play('click');this.replan(id);},
 reClick(k){const R=this.re;if(k==='ok')return this.confirmRespec();if(k==='all')R.sk={};if(k==='undo')R.sk={...Game.p.sk};if(k==='no'){this.open.skills=0;}Snd.play('click');this.render();},
 endRespec(){if(!this.re)return;const[o,a]=this.reDiff();this.re=null;this.toast('Respec cancelled',o+a?'Your skills are as they were, and nothing was paid.':'Nothing was paid.');},
 confirmRespec(){const p=Game.p,R=this.re,[out,add]=this.reDiff(),c=this.rePrice();if(!out&&!add||this.reLoose().length||p.gold<c||this.reLeft()<0)return Snd.play('deny');
  const had=p.sk,left=this.reLeft();p.gold-=c;p.sk={...R.sk};p.pts=left;this.re=null;
  p.bar=p.bar.map(k=>k&&p.sk[k]?k:null);for(const k in p.sk)if(!had[k]&&SKILLS[k].type==='A'&&!p.bar.includes(k)){const i=p.bar.indexOf(null);if(i>=0)p.bar[i]=k;}
  if(!p.sk.warcry)p.buff=0;if(!p.sk.whirl)p.whirl=null;this.open.skills=0;Snd.play('learn');this.render();Game.save();this.toast('Skills changed',c?`${c.toLocaleString()} gold paid.`:'No points were taken back, so it was free.');},
 // the top of the skill window while this is on
 reHead(){const[out,add]=this.reDiff(),ch=out+add,c=this.rePrice(),L=this.reLoose(),left=this.reLeft(),poor=Game.p.gold<c,ok=ch&&!L.length&&!poor;
  const st=L.length?`<b class="bad">${L.map(k=>SKILLS[k].name).join(', ')}</b> need${L.length>1?'':'s'} something you took out. Put it back, or take ${L.length>1?'these':'this'} out too.`:poor?`<b class="bad">You have ${Game.p.gold.toLocaleString()} gold, and this costs ${c.toLocaleString()}.</b>`:'Click a skill to add a point. Right-click it, or use its minus button, to take one out.';
  return`<div class="plan re"><button class="btn" data-re="all" ${Object.keys(this.re.sk).length?'':'disabled'}>Take out all</button><button class="btn" data-re="undo" ${ch?'':'disabled'}>Undo changes</button><button class="btn" data-re="no">Cancel</button><button class="btn go" data-re="ok" ${ok?'':'disabled'}>${c?`Confirm for ${c.toLocaleString()} gold`:'Confirm'}</button></div><h2>Respec</h2><p class="say" style="margin-bottom:0"><b class="gold">${left}</b> talent point${left===1?'':'s'} left. ${st}<br>${c?'You pay only when you confirm.':`Taking points out costs ${this.re.cost.toLocaleString()} gold in all, paid when you confirm.`} Closing this window or walking away loses the changes.</p>`;}
});
