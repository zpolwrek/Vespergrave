'use strict';
// Characters. Each one is a save of its own in this browser's storage, under vespergrave.char.<id>.
const Saves={
 pre:'vespergrave.char.',old:'vespergrave.save.v1',max:12,nameLen:20,
 newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);},
 cleanName(s){return String(s).replace(/\s+/g,' ').trim().slice(0,this.nameLen).trim();},
 // before 0.0.27 there was one save: turn it into the first character. The old copy goes only once the new one can be read back
 adopt(){try{const s=localStorage.getItem(this.old);if(!s)return;const p=JSON.parse(s);p.id=p.id||this.newId();p.last=p.last||Date.now();const k=this.pre+p.id,t=JSON.stringify(p);localStorage.setItem(k,t);if(localStorage.getItem(k)===t)localStorage.removeItem(this.old);}catch(e){}},
 // everyone who can be played, most recent first. A save that cannot be read is left alone, not shown
 list(){this.adopt();const L=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(this.pre))continue;try{const p=Game.migrate(JSON.parse(localStorage.getItem(k)));p.id=k.slice(this.pre.length);L.push(p);}catch(e){}}}catch(e){}return L.sort((a,b)=>(b.last||0)-(a.last||0));},
 // returns false when the browser would not store it
 write(p){try{localStorage.setItem(this.pre+p.id,JSON.stringify(p));return true;}catch(e){return false;}},
 remove(id){try{localStorage.removeItem(this.pre+id);}catch(e){}},
 rename(id,name){const p=this.list().find(p=>p.id===id);if(!p)return false;p.name=name;return this.write(p);},
 about(p){return`Level ${p.lvl}, ${ACTS[p.chap].n}, ${DAMNED[p.diff][p.damn||1].name}`;}
};
