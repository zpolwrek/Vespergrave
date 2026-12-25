'use strict';
// Dragging items with the mouse: around the bag, on and off the body, in and out of the stash, onto a vendor, or onto the ground.
// A place is {t:'bag'|'eq'|'st', i}: a bag cell, a worn slot, or a cell of the open stash tab.
const Drag={
 from:null,it:null,on:false,x0:0,y0:0,
 at(el){const c=el?.closest?.('.cell');if(!c)return null;const d=c.dataset;return d.bag!==undefined?{t:'bag',i:+d.bag}:d.eq?{t:'eq',i:d.eq}:d.st!==undefined?{t:'st',i:+d.st}:null;},
 box(l){const p=Game.p;return l.t==='bag'?p.bag:l.t==='eq'?p.eq:p.stash[UI.stTab];},
 get(l){return this.box(l)?.[l.i]||null;},
 put(l,it){this.box(l)[l.i]=it;if(it)delete it.isNew;},
 // why an item cannot go somewhere, or '' when it can
 bar(it,l){if(l.t==='st')return Game.p.stash[UI.stTab]?'':'Buy this tab first';if(l.t!=='eq'||!it)return'';if(it.slot!==String(l.i).replace(/\d$/,''))return`That does not go there`;return it.req>Game.p.lvl?`Requires level ${it.req}`:l.i==='shield'?offWhy(it,Game.p.eq):l.i==='weapon'?UI.noRoom(it):'';},
 no(s){UI.warn(s);Snd.play('deny');UI.dirty=true;},
 // put it down on a cell, trading places with whatever is there
 move(a,b){if(a.t===b.t&&a.i===b.i)return;const it=this.get(a),o=this.get(b),w=this.bar(it,b);if(w)return this.no(w);
  if(o&&this.bar(o,a)){ // what lies there cannot be worn in exchange: leave it and use a free cell beside it
   const B=this.box(b),j=B.indexOf(null);if(j<0)return this.no(b.t==='st'?'This tab is full':'Your bag is full');this.put({t:b.t,i:j},it);this.put(a,null);}
  else{this.put(b,it);this.put(a,o);UI.freeHand();}
  Snd.play('equip');UI.dirty=true;},
 toTab(a,n){const T=Game.p.stash[n];if(!T)return this.no('Buy this tab first');const j=T.indexOf(null);if(j<0)return this.no('That tab is full');if(a.t==='st'&&n===UI.stTab)return;const it=this.get(a);delete it.isNew;T[j]=it;this.put(a,null);Snd.play('equip');UI.dirty=true;},
 // the ground: it lands where the cursor is, or as far that way as the arm can throw
 toGround(a,x,y){const p=Game.p,w=Game.w,q=R.toWorld(x,y),b=Math.atan2(q.y-p.y,q.x-p.x);let r=Math.min(2.4,Math.hypot(q.x-p.x,q.y-p.y));while(r>.3){const X=p.x+Math.cos(b)*r,Y=p.y+Math.sin(b)*r;if(w.free(X,Y,.2)&&w.walkLos(p.x,p.y,X,Y))break;r-=.15;}
  const it=this.get(a);this.put(a,null);Game.drop({item:it,tossed:1,at:r>.3?{x:p.x+Math.cos(b)*r,y:p.y+Math.sin(b)*r}:null},p.x,p.y);UI.dirty=true;},
 drop(x,y){const a=this.from,el=document.elementFromPoint(x,y);if(!el||this.get(a)!==this.it||Game.p.dead||Game.paused)return;
  const l=this.at(el);if(l)return this.move(a,l);const tab=el.closest('[data-sttab]');if(tab)return this.toTab(a,+tab.dataset.sttab);
  if(el.closest('#left')&&UI.vendor()){this.put(a,null);return UI.sell(this.it);}
  if(el===R.cv)this.toGround(a,x,y);},
 // ------------------------------------------------------------ the mouse
 show(x,y){const g=$('#drag');g.style.transform=`translate(${x-27}px,${y-27}px)`;for(const c of $$('.cell.src,.cell.over,.btn.over'))c.classList.remove('src','over');
  const s=$(`[data-${this.from.t}="${this.from.i}"]`);s?.classList.add('src');const el=document.elementFromPoint(x,y),l=this.at(el);if(l&&!this.bar(this.it,l))el.closest('.cell').classList.add('over');el?.closest?.('[data-sttab]')?.classList.add('over');},
 begin(x,y){this.on=true;UI.tipOff();$('#drag').innerHTML=icS(this.it.ic);$('#drag').className='cell r'+this.it.r;$('#drag').hidden=false;document.body.dataset.drag=this.it.req>Game.p.lvl?'none':this.it.slot;Snd.play('click');this.show(x,y);},
 cancel(){if(!this.from)return;this.from=this.it=null;if(this.on){this.on=false;$('#drag').hidden=true;delete document.body.dataset.drag;for(const c of $$('.cell.src,.cell.over,.btn.over'))c.classList.remove('src','over');}},
 init(){const g=document.createElement('div');g.id='drag';g.hidden=true;document.body.append(g);
  document.addEventListener('pointerdown',e=>{this.cancel();if(e.button!==0||e.pointerType==='touch'||!Game.running||Game.paused)return;const l=this.at(e.target),it=l&&this.get(l);if(it){this.from=l;this.it=it;this.x0=e.clientX;this.y0=e.clientY;}},true);
  document.addEventListener('dragstart',e=>e.preventDefault());
  addEventListener('pointermove',e=>{if(!this.from)return;if(!(e.buttons&1))return this.cancel();if(!this.on&&Math.hypot(e.clientX-this.x0,e.clientY-this.y0)>6)this.begin(e.clientX,e.clientY);if(this.on)this.show(e.clientX,e.clientY);});
  addEventListener('pointerup',e=>{if(e.button!==0||!this.from)return;if(this.on){this.dropped=true;setTimeout(()=>{this.dropped=false;},0);this.drop(e.clientX,e.clientY);}this.cancel();});
  // letting go must not also count as a click on the cell under the cursor
  addEventListener('click',e=>{if(this.dropped){this.dropped=false;e.stopPropagation();e.preventDefault();}},true);
  addEventListener('blur',()=>this.cancel());addEventListener('pointercancel',()=>this.cancel());}
};
