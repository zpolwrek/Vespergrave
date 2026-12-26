'use strict';
// What a skill hits for, for its tooltip. Numbers come out of Game.hitMul, which real hits go through too.
// Each row: n = label, m = share of weapon damage, el and o = what the skill passes to Game.strike, x = note after the crit line
const HITS={
 slash:(r,m,s)=>{const a=s.rg===2?{m:1,el:'arrow',o:{basic:1}}:{m:s.rg?.9:1,el:'basic'};return[{n:'Hit',...a,side:s.rg},s.off&&{n:s.pw.trine?'Each off-hand bolt':'Off hand',...a,...(s.pw.match?{el:'fire',o:{}}:{}),m:a.m*s.offK}];},
 fire:(r,m)=>[{n:'Hit',m,el:'fire',side:1}],
 flamewave:(r,m)=>[{n:'Hit',m,el:'fire',o:{burn:.12}}],
 wall:(r,m)=>[{n:'Each burn',m,el:'fire',o:{burn:.06}}],
 meteor:(r,m,s)=>[{n:'Impact',m,el:'fire',o:{burn:.1}},s.pw.stars&&{n:'Lesser stars',m:m*.45,el:'fire',o:{burn:.1}},{n:'Burning ground, twice a second',m:m*.09,el:'fire',quiet:1}],
 chain:(r,m)=>[{n:'First enemy',m,el:'storm',x:'Each leap after that is 10% weaker.'}],
 spear:(r,m)=>[{n:'Each hit',m,el:'grave',side:1}],
 ice:(r,m)=>[{n:'Each shard',m,el:'cold',side:1}],
 arrow:(r,m,s)=>[{n:'Hit',m,el:'arrow',side:1},s.pw.split&&{n:'Split arrows',m:m*.55,el:'arrow'}],
 volley:(r,m)=>[{n:'Each arrow',m,el:'arrow',side:1}],
 rain:(r,m)=>[{n:'Each hit',m,el:'arrow'}],
 bulwark:(r,m)=>[{n:'In return',m,el:'phys'}],
 rend:(r,m,s)=>[{n:'Hit',m,el:'phys',bleed:[Game.wound('melee')*(1.79+.41*r)/5,5,'melee']}],
 trap:(r,m)=>[{n:'Snap',m,el:'phys',o:{style:'range',more:Game.st.pw.pitjaws?50:0},bleed:[Game.wound('range')*m*.12,4,'range']}],
 curse:(r,m)=>[{dot:Game.wound('magic','grave')*m*(1+(Game.moreOf('grave',{},'magic')+Game.burnMore())/100),n:'Withering',t:6}],
 spores:(r,m)=>[{n:'Burst',m,el:'nature'},{n:'Cloud, twice a second',m:m*SPORE,el:'nature'}],
 burst:(r,m)=>[{n:'Each body',m,el:'grave'}],
 zombie:(r,m)=>[{n:'Each hit',m:m,el:'grave',o:{min:1,inc:Game.kin('zombie').inc}}],
 archers:(r,m)=>[{n:'Each arrow',m:m,el:'grave',o:{min:1,inc:Game.kin('archer').inc}}],
 golem:(r,m)=>[{n:'Each hit',m:m,el:'grave',o:{min:1,inc:Game.kin('golem').inc}}],
 swarm:(r,m)=>[{n:'Each sting',m,el:'nature',o:{min:1,inc:Game.kin('swarm').inc}}],
 hunt:(r,m)=>[{n:'Run',m,el:'nature'},{n:'Each bite',m:m*HUNT.bite,el:'nature',o:{min:1,inc:Game.kin('pup').inc}}],
 wolf:(r,m)=>[{n:'Each bite',m:m,el:'nature',o:{min:1,inc:Game.kin('wolf').inc}}],
 dash:(r,m)=>[{n:'Hit',m,el:'storm'}],
 burrow:(r,m)=>[{n:'Hit',m,el:'grave'}],
 shut:()=>[{n:'Each block',m:3,el:'phys'}],
 glass:(r,m,s,g=Game.glassBurn())=>[{dot:g.d*(1+(g.mo+Game.burnMore())/100),n:'Burning',t:4}],
 cinder:(r,m)=>[{n:'Burst',m,el:'fire'}]
};
Object.assign(Game,{
 // weapon damage before a skill's own share, as bleeding and withering use it
 wound(sty,el='phys'){const s=this.st;return(s.dmin+s.dmax)/2*(1+this.woundQ(sty,el)/100);},
 woundQ(sty,el='phys'){const s=this.st;return s.dmg+(sty?s[sty]:0)+s['d'+el];},
 // rows for a skill if the player had the ranks in sk. Everything worn, called or shouted right now counts
 hits(id,sk){const k=SKILLS[id],o=this.st;if(!HITS[id]&&!(k.type==='A'&&(k.m||k.sm)))return[];
  try{const s=this.st=calcStats({...this.p,sk}),r=s.rank(id),L=(HITS[id]||((r,m)=>[{n:k.d(r).match(/twice|times|each/i)?'Each hit':'Hit',m,el:k.el||'phys'}]))(r,this.mOf(id,r,s),s),out=[];
   for(const h of L){if(!h)continue;if(h.dot){out.push({n:h.n,dot:h.dot,t:h.t});continue;}
    const{k:f,base,mo,crit,critD}=this.hitMul(h.m,h.el,h.o),row={n:h.n,lo:s.dmin*f,hi:s.dmax*f,crit:Math.min(100,crit),cm:1+critD/100,x:h.x,quiet:h.quiet};out.push(row);
    const min=h.o&&h.o.min,sty=this.styleOf(h.el,h.o||{}),b=Math.max(h.o&&h.o.burn||0,h.el==='fire'?.08*s.rank('flame'):0,s.pw.sear?.14:0,s.pw.firstfire&&sty==='magic'?.12:0);
    if(b&&!h.quiet)row.burn=(s.dmin+s.dmax)/2*base*b*(1+(mo+this.burnMore())/100);
    if(h.bleed)row.bleed=[h.bleed[0]*this.bleedK(this.woundQ(h.bleed[2]),s)*(1+mo/100),h.bleed[1]];
    if(h.side&&s.pw.triad)out.push({...row,n:'Side shots',lo:row.lo*.45,hi:row.hi*.45,burn:0,x:'',quiet:1});row.min=min;}
   // what may still be added, depending on the enemy
   const R=s.rank,own=out.some(q=>q.lo),w=[R('heft')&&'stunned',R('tinder')&&'burning',(R('brittle')||s.pw.frostbite)&&'slowed',own&&s.pw.hemo&&'bleeding',own&&R('far')&&'distant',R('exec')&&'badly hurt'].filter(Boolean);
   if(out.some(q=>q.lo))out.more=w;return out;}finally{this.st=o;}},
 hitText(L){const N=v=>Math.round(v).toLocaleString(),B=(a,b)=>N(a)===N(b)?`<b>${N(a)}</b>`:`<b>${N(a)}</b> to <b>${N(b)}</b>`;if(!L.length)return'';let h='<div class="hits">';
  for(const q of L){if(q.dot){h+=`<div><span>${q.n}</span><i><b>${N(q.dot)}</b> a second</i></div>`;continue;}
   h+=`<div class="hh"><span>${q.n}</span><i>${B(q.lo,q.hi)}</i></div>`;if(!q.quiet)h+=`<div><span>Critical, ${Math.round(q.crit)}% chance</span><i>${B(q.lo*q.cm,q.hi*q.cm)}</i></div>`;
   if(q.burn)h+=`<div><span>Burning</span><i>about <b>${N(q.burn)}</b> a second</i></div>`;if(q.bleed)h+=`<div><span>Bleeding</span><i><b>${N(q.bleed[0])}</b> a second</i></div>`;if(q.x)h+=`<small>${q.x}</small>`;}
  const w=L.more||[];if(w.length)h+=`<small>Increased against ${w.length>1?w.slice(0,-1).join(', ')+' or '+w[w.length-1]:w[0]} enemies.</small>`;return h+'</div>';}
});
