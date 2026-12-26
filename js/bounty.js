'use strict';
// The bounty hunter's marks. Each act has a side zone (side in ZONES and in ACTS), and the champion there is a mini-boss: tougher than other
// champions, with one attack of its own that shows on the ground first, and help that it calls once, at half life.
// hp = how many times the life of another champion of its kind (all three come to about half of an act boss), every = seconds between attacks, adds = who comes, say = what is said then
const MARKS={
 fen:{hp:1.7,every:6.5,adds:['ghoul','ghoul','ghoul','ghoul'],say:['\u201cPlenty of rope.\u201d','The hanged come down to help him.'],c:'150,220,170'},
 cistern:{hp:4.6,every:6.5,adds:['scarab','scarab','scarab','scarab','scarab'],say:['\u201cYou are mostly water.\u201d','Something else in here is thirsty.'],c:'255,175,60'},
 field:{hp:3.2,every:7,adds:['revenant','revenant','revenant'],say:['\u201cThe line holds.\u201d','His men get up again.'],c:'130,205,255'}};
Object.assign(Game,{
 bounty(e){const M=MARKS[this.w.id];e.big=this.w.id;e.max=e.hp*=M.hp;e.cM=3;},
 bigBrain(e,dt,D){const M=MARKS[e.big],p=this.p;if(!e.called2&&e.hp<e.max/2){e.called2=1;Snd.play('roar');this.shake=Math.max(this.shake,9);UI.toast(...M.say);this.fx.push({t:'ring',x:e.x,y:e.y,l:.8,R:4,c:M.c});
   M.adds.forEach((k,i)=>{const a=i/M.adds.length*TAU+.4,q=this.spawn(k,e.x+Math.cos(a)*2.4,e.y+Math.sin(a)*2.4,this.w.lvl);if(q){q.state='chase';q.add=1;q.cd=.8;this.fx.push({t:'dust',x:q.x,y:q.y,l:.8});}});}
  if((e.cM-=dt)>0||D>11||p.dead||!this.w.los(e.x,e.y,p.x,p.y))return;e.cM=M.every*(e.called2?.75:1);this['mark_'+e.big](e,e.called2);},
 // the ground opens under wherever you are standing, again and again
 mark_fen(e,hot){Snd.play('dark');for(let i=0;i<(hot?6:4);i++)this.later(i*.42,()=>{const p=this.p;if(!e.dead&&!p.dead)this.hazard({x:p.x,y:p.y,r:1.35,delay:.85,dmg:e.dmg*.6,en:e,col:MARKS.fen.c,sandy:1});});},
 // a ring of fire with two gaps in it, and a second one turned a little when he is hurt
 mark_cistern(e,hot){Snd.play('fire');const o=rnd(TAU);for(let k=0;k<(hot?2:1);k++)this.later(.35+k*.6,()=>{if(e.dead)return;for(let i=0;i<22;i++)if(i%11>2)this.eshot(e,o+k*.8+i/22*TAU,'sun',4.6,.5);Snd.play('shoot');});this.fx.push({t:'ring',x:e.x,y:e.y,l:.35,R:1.8,c:MARKS.cistern.c});},
 // ice breaks up out of the ground in a line toward you, or in three
 mark_field(e,hot){const p=this.p,a0=Math.atan2(p.y-e.y,p.x-e.x);Snd.play('growl');for(const d of hot?[-.5,0,.5]:[0])for(let i=0;i<8;i++){const r=1.5+i*1.2,x=e.x+Math.cos(a0+d)*r,y=e.y+Math.sin(a0+d)*r;if(this.w.solid(x,y))break;this.hazard({x,y,r:.95,delay:.7+i*.08,dmg:e.dmg*.65,en:e,col:MARKS.field.c,boom:1,ice:1});}}
});
