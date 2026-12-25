'use strict';
// The dance. A trinket that almost nobody will ever see drop (DANCE.odds, on every kill) teaches it to every character in this browser.
const DANCE={odds:1/100000,key:'vespergrave.dance',n:'The Bone Dancer',ic:'e_floss',c:'#9dffc4',known:false,
 load(){try{this.known=localStorage.getItem(this.key)==='1';}catch(e){}},
 learn(){this.known=true;try{localStorage.setItem(this.key,'1');}catch(e){}Snd.play('sovereign');UI.toast('You learned the Floss',`Press ${Keys.label('dance')} to dance. Every character you play here knows it.`);UI.dirty=true;}};
DANCE.load();
Object.assign(Game,{
 // called for everything that dies by the player's doing
 danceDrop(e){if(DANCE.known||this.drops.some(d=>d.dance&&!d.gone)||Math.random()>=DANCE.odds)return;this.dropDance(e.x,e.y);},
 dropDance(x,y){this.drop({dance:1},x,y);setTimeout(()=>Snd.play('sovereign'),700);UI.toast('Something is dancing on the ground','That almost never happens.');},
 // starts and stops with the key. Walking, fighting, being hit or leaving also stops it
 dance(){const p=this.p;if(p.dance){p.dance=0;return;}if(!DANCE.known||p.dead||p.act||p.whirl||p.dashing||p.hit>0||this.town)return;p.path=null;p.goal=null;p.dance=.0001;}
});
