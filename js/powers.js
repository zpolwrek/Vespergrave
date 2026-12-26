'use strict';
// What some relics, Sovereign and Infernal items do. Their texts are in POWERS (data.js, pit.js). game.js calls these at the right moments:
// powerMore and chorus while adding up damage, opener before a hit, hitPowers after it, avoided on a dodge or block, barrierBroke when it does.
// Hits that a power causes carry arcs, so that they cannot set off another one.
Object.assign(Game,{
 // more damage for the player and every ally, for each ally there is
 chorus(){return this.st.pw.chorus?Math.min(32,4*this.allies.filter(a=>!a.dead).length):0;},
 powerMore(E){const w=this.st.pw,A=this.art;return this.chorus()+(A.bas>0?8*A.bas:0)+(A.ghT>0?30:0)+(w.mantle&&this.p.barr>0?20:0)+(E==='nature'&&A.wil>0?2*A.wil:0)+(E==='light'&&w.dawn?100:0);},
 // Footprints Leading In: the first hit after a dodge
 opener(o){if(!this.art.open||o.min||o.noproc)return o;this.art.open=0;return{...o,sure:1,more:(o.more||0)+100};},
 hitPowers(e,mult,el,o,H){const w=this.st.pw,A=this.art,E=elemOf(el,this.st),live=!e.dead,melee=this.styleOf(el,o)==='melee';
  if(E==='light'){if(w.glare&&live&&Math.random()<.15)this.stun(e,1);
   if(w.pillar&&!o.arcs&&(this.pcd.pil=(this.pcd.pil||0)+1)%3===0){this.fx.push({t:'pillar',x:e.x,y:e.y,l:.6});this.fx.push({t:'ring',x:e.x,y:e.y,l:.45,R:2*this.aoe(),c:'255,235,170'});this.areaHit(e.x,e.y,2,mult*9,'light',{noproc:1,arcs:1,kb:.3});Snd.play('boom');}}
  if(E==='storm'){if(w.charge&&!o.arcs&&(e.chg=(e.chg||0)+1)>=5){e.chg=0;this.fx.push({t:'ring',x:e.x,y:e.y,l:.4,R:2.5*this.aoe(),c:'150,185,255'});this.boltFx(e.x,e.y);this.areaHit(e.x,e.y,2.5,mult*1.5,'storm',{noproc:1,arcs:1,kb:.4});Snd.play('zap');}
   if(w.skysplit&&H.c&&live&&(o.again||!o.arcs)&&(o.again||0)<2){const m0=o.m0||mult;this.later(.1,()=>{if(e.dead)return;this.boltFx(e.x,e.y);this.strike(e,m0*.4,'storm',{noproc:1,arcs:1,again:(o.again||0)+1,m0,kb:.2});});}}
  if(E==='cold'&&w.zero&&live&&Math.random()<.25){this.stun(e,1);e.frozen=1;}
  if(E==='nature'){if(w.wildheart){A.wil=Math.min(25,(A.wil||0)+1);A.wilT=5;}
   if(w.bramble&&!o.arcs&&Math.random()<.2){const L=this.near(e.x,e.y,5).filter(f=>f!==e&&!f.ward).sort((a,b)=>dist(a,e)-dist(b,e)).slice(0,3);for(const f of L){this.fx.push({t:'ring',x:f.x,y:f.y,l:.3,R:.8,c:'170,225,95'});this.sparks(f.x,f.y,.6,'170,225,95',6,2.4);this.strike(f,mult*.6,'nature',{noproc:1,arcs:1,kb:.2});}}}
  if(E==='grave'&&w.umbra&&live){e.curseA=Math.max(e.curse>0?e.curseA:0,.3);e.curse=Math.max(e.curse,4);}
  if(melee&&live){if(w.rupture&&H.c&&e.bleed>0&&e.bleedD){this.damage(e,e.bleedD*(1+((e.bleedMo||0)+this.onFoe(e))/100),false,'bleed');this.blood(e,8);}
   if(w.openall&&!e.dead)this.bleed(e,H.d0*.25,4,H.q,H.mo);}},
 avoided(k){const w=this.st.pw,A=this.art,p=this.p;
  if(k==='dodge'){if(w.opening)A.open=1;if(w.ghost){A.ghT=3;if(this.t>=(this.pcd.gh||0)){this.pcd.gh=this.t+4;p.inv=1;}}return;}
  if(w.bastion){A.bas=Math.min(5,(A.bas||0)+1);A.basT=5;}
  if(w.backdraft&&this.t>=(this.pcd.bd||0)){this.pcd.bd=this.t+.5;this.fx.push({t:'ring',x:p.x,y:p.y,l:.45,R:4*this.aoe(),c:'255,110,40'});this.areaHit(p.x,p.y,4,4,'fire',{noproc:1,style:'melee',burn:.15,kb:.8});Snd.play('fire');}},
 barrierBroke(){const s=this.st,p=this.p;if(!s.pw.thaw||this.t<(this.pcd.thaw||0))return;this.pcd.thaw=this.t+15;p.barr=s.barrier/2;const R=4*this.aoe();this.fx.push({t:'nova',x:p.x,y:p.y,l:.7,R});for(const e of this.near(p.x,p.y,R)){this.stun(e,2);e.frozen=1;}}
});
