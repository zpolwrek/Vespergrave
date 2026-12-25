'use strict';
// The training building in each town: one straw man, and three small ones close together for testing what hits an area. None of them can
// be broken. While the player is inside, a meter adds up the damage and a log lists every hit; each is cleared by its own button.
// Game.cause is the skill behind the damage being done at the moment, and is carried along by whatever a skill throws or leaves behind.
Object.assign(ZONES,{
 hall1:{act:0,name:'Training Building',sub:'Straw does not hold a grudge',amb:[132,118,108],mood:'town',fog:.04,kind:'hall',train:1,out:'town'},
 hall2:{act:1,name:'Training Building',sub:'Out of the sun, and out of the way',amb:[142,120,102],mood:'desert',fog:.04,kind:'hall',train:1,out:'ashkar'},
 hall3:{act:2,name:'Training Building',sub:'Warmer than the mountain, and it does not hit back',amb:[120,118,126],mood:'cold',fog:.04,kind:'hall',train:1,out:'kaldra'}});
const STRAW={hp:1,dmg:0,sp:0,range:0,atk:1,cd:1,xp:0,snd:'hit',dummy:1,prop:['props4','dummy']};
Object.assign(ENEMY,{dummy:{...STRAW,name:'Training Dummy',r:.4,h:128},dummy2:{...STRAW,name:'Small Training Dummy',r:.32,h:90,small:1}});
const DUMMIES=[['dummy',8,8.2,'Large'],['dummy2',16.4,7.5,'Small, left'],['dummy2',17.6,8.1,'Small, back'],['dummy2',16.7,8.9,'Small, front']];
World.prototype.genHall=function(){const W=this.W=25,H=this.H=19;this.GW=W*2;this.GH=H*2;this.grid=new Uint8Array(this.GW*this.GH);this.tile=new Uint8Array(W*H);this.seen=new Uint8Array(W*H).fill(1);
 this.ground='plank';this.pat={};this.carve(3,4,20,14);this.walls('plank');this.carve(11,15,12,15);this.props=this.props.filter(p=>!(p.y===15.5&&(p.x===11.5||p.x===12.5)));this.spawn={x:12,y:13.2};
 this.patch('dirt',8,8.2,1.9);this.patch('dirt',16.9,8.2,2.3);
 for(const[x,y]of[[4,5],[20,5],[4,13.8],[20,13.8]])this.fire('brazier',x,y);for(const[x,y]of[[8,6],[17,6],[12,10.5]])this.light(x,y,6.5,'255,190,120',60,.35);
 for(const[v,x,y]of[[1,12,4.8],[0,12.9,4.7],[1,3.9,9.6],[0,20.3,10.4]])this.prop('barrel',v,x,y,{b:v?.35:.2});
 this.exits.push({x:12,y:15.45,r:.7,to:this.z.out,label:ZONES[this.z.out].name});this.light(12,15.4,3.6,'150,170,220',30,.2);};
const Train={
 log:[],m:null,due:0,
 fresh(){return{first:null,last:0,time:0,total:0,hits:0,direct:0,crits:0,top:null,peak:0,sec:[],sum:0,many:0,at:null,by:{}};},
 enter(){for(const[k,x,y,tag]of DUMMIES){const e=Game.spawn(k,x,y,Game.p.lvl);if(e)Object.assign(e,{x,y,tag,hp:1e12,max:1e12,dmg:0,sway:0,sv:0,home:{x,y}});}this.m=this.m||this.fresh();this.dirty=1;},
 label(el){return el==='burn'?'Burning':el==='bleed'?'Bleeding':el==='thorn'?'Thorns':Game.cause==='brood'?'Spiders':SKILLS[Game.cause]?SKILLS[Game.cause].name:'Item effects';},
 // the clock only runs while damage is being done: a pause of more than 3 seconds counts as 3
 hit(e,d,c,el){const m=this.m,t=Game.t,n=this.label(el);if(m.first===null)m.first=t;else m.time+=Math.min(3,t-m.last);m.last=t;m.total+=d;m.hits++;if(el!=='burn'&&el!=='bleed')m.direct++;if(c)m.crits++;if(!m.top||d>m.top.d)m.top={d,n,c};
  const b=m.by[n]||(m.by[n]={d:0,n:0,top:0});b.d+=d;b.n++;b.top=Math.max(b.top,d);
  m.sec.push([t,d]);m.sum+=d;while(m.sec[0][0]<t-1)m.sum-=m.sec.shift()[1];m.peak=Math.max(m.peak,m.sum);
  if(!m.at||m.at.t!==t||m.at.n!==n)m.at={t,n,s:new Set()};m.at.s.add(e);m.many=Math.max(m.many,m.at.s.size);
  this.log.push({t:t-m.first,d,c,n,w:e.tag,el});if(this.log.length>400)this.log.splice(0,this.log.length-400);this.dirty=1;if(el!=='burn'&&el!=='bleed')e.sv+=(Math.random()<.5?-1:1)*5;},
 // a spring: knocked over by the blow, and back up again
 sway(e,dt){e.hp=e.max;if(e.stun>0&&(e.stun-=dt)<=0){e.stun=0;e.frozen=0;}const h=Math.min(dt,.04);e.sv+=((e.kx-e.ky)*22-e.sway*260-e.sv*7)*h;e.sway=clamp(e.sway+e.sv*h,-3.4,3.4);},
 frame(e){return(e.d.small?7:0)+3+clamp(Math.round(e.sway),-3,3);},
 // wounds already on the dummies would go on counting, so a reset clears those too
 reset(){this.m=this.fresh();for(const e of Game.ents)if(e.d.dummy){for(const k of['burn','burnD','burnMo','bleed','bleedD','bleedMo','curse','mark','slow','stun','frozen','judged'])e[k]=0;e.state='idle';}this.dirty=1;},
 clear(){this.log=[];this.shown=null;this.dirty=1;},
 clock(s){return`${Math.floor(s/60)}:${(s%60).toFixed(1).padStart(4,'0')}`;},
 paint(){const el=$('#train'),on=!!(Game.w&&Game.w.z.train);if(el.hidden===on)el.hidden=!on;if(!on||!this.dirty)return;const now=performance.now();if(now<this.due)return;this.due=now+110;this.dirty=0;
  if(!el.firstChild){el.innerHTML=`<section id="meter" aria-label="Damage meter"><header><h3>Damage meter</h3><button class="btn" data-t="reset">Reset</button></header><div></div></section><section id="dlog" aria-label="Damage log"><header><h3>Damage log</h3><button class="btn" data-t="clear">Clear</button></header><ol></ol></section>`;
   el.onclick=e=>{const b=e.target.closest('[data-t]');if(b){Snd.play('click');this[b.dataset.t]();b.blur();}};}
  const m=this.m,N=v=>Math.round(v).toLocaleString(),T=Math.max(1,m.time),row=(a,b,s='')=>`<dt>${a}</dt><dd>${b}${s?`<small>${s}</small>`:''}</dd>`;
  $('#meter>div').innerHTML=`<p class="dps"><b>${N(m.total/T)}</b> damage per second</p><dl>`+row('Largest hit',m.top?N(m.top.d):0,m.top?esc(m.top.n)+(m.top.c?', critical':''):'')+row('Total damage',N(m.total))+row('Most in one second',N(m.peak))+row('Average hit',N(m.hits?m.total/m.hits:0))+row('Hits',N(m.hits))+row('Critical hits',m.direct?Math.round(m.crits/m.direct*100)+'%':'0%')+row('Most targets at once',m.many)+row('Time in combat',this.clock(m.time))+'</dl>'+
   (m.total?'<ul>'+Object.entries(m.by).sort((a,b)=>b[1].d-a[1].d).map(([n,b])=>`<li style="--p:${(b.d/m.total*100).toFixed(1)}%"><span>${esc(n)}</span><b>${N(b.d)}</b><em>${Math.round(b.d/m.total*100)}%</em><small>${N(b.n)} hit${b.n===1?'':'s'}, largest ${N(b.top)}</small></li>`).join('')+'</ul>':'<p class="none">Hit a dummy to start. Potions, mana and cooldowns work as they do out in the zones.</p>');
  // the newest line is at the top. Only what is new gets added
  const ol=$('#dlog ol');if(!this.log.length){ol.innerHTML='<li class="none">Every hit is listed here.</li>';return;}
  let i=this.shown?this.log.lastIndexOf(this.shown)+1:0;if(!i)ol.innerHTML='';let h='';for(let j=this.log.length-1;j>=i;j--){const q=this.log[j];h+=`<li class="${q.c?'crit':''}${q.el==='burn'||q.el==='bleed'?' tick':''}"><time>${this.clock(q.t)}</time><b>${N(q.d)}</b><span>${esc(q.n)}${q.c?', critical':''}<small>${q.w}</small></span></li>`;}
  if(h){const top=ol.scrollTop,was=ol.scrollHeight;ol.insertAdjacentHTML('afterbegin',h);if(top>4)ol.scrollTop=top+ol.scrollHeight-was;while(ol.children.length>200)ol.lastChild.remove();}this.shown=this.log[this.log.length-1];}
};
// whatever a skill throws, plants or sets off later remembers which skill it was
{const wrap=(n,f)=>{const o=Game[n];Game[n]=function(...a){return f.call(this,o,a);};};
 wrap('doSkill',function(o,a){const c=this.cause;this.cause=a[0];o.apply(this,a);this.cause=c;});
 wrap('shot',function(o,[q]){return o.call(this,{by:this.cause,...q});});
 wrap('hazard',function(o,[h]){h.by=this.cause;return o.call(this,h);});
 wrap('later',function(o,[t,f]){const c=this.cause;return o.call(this,t,()=>{const b=this.cause;this.cause=c;f();this.cause=b;});});
 wrap('start',function(o,a){Train.m=null;Train.clear();return o.apply(this,a);});}
