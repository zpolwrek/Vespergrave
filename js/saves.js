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
 // could these skills have been learned, one point at a time, by the rules of the trees as they are now?
 validTree(sk){const own=k=>Object.hasOwn(SKILLS,k)&&!SKILLS[k].base,L=Object.keys(sk);return!L.some(k=>!own(k)||!Number.isInteger(sk[k])||sk[k]<1||sk[k]>maxOf(k))&&L.filter(k=>SKILLS[k].mast).length<2&&this.reachable(sk).size===L.length;},
 // how many of these points the rules would let someone spend, by skill
 reach(sk){const L=Object.keys(sk),c={},n=TREES.map(()=>0);
  for(let more=true;more;){more=false;for(const k of L){const s=SKILLS[k];while((c[k]||0)<sk[k]&&(!s.req||c[s.req])&&n[s.t]>=reqOf(k,(c[k]||0)+1)){c[k]=(c[k]||0)+1;n[s.t]++;more=true;}}}return c;},
 // the skills among these that could have every point they have
 reachable(sk){const c=this.reach(sk);return new Set(Object.keys(sk).filter(k=>c[k]===sk[k]));},
 // an update can change the trees or how many points a level gives. Skills that no longer fit are all unlearned, and the points always come out
 // at one for each level up to PT_LEVEL and one for each bounty that has been paid. Returns what was put right: 'tree', 'points' or nothing
 mend(p){const all=Math.min(p.lvl,PT_LEVEL)+Quests.points(p),sum=()=>Object.values(p.sk).reduce((a,c)=>a+c,0);let r='';if(!p.sk||typeof p.sk!=='object')p.sk={};
  for(const k in p.sk)if(p.sk[k]===0)delete p.sk[k];
  if(!this.validTree(p.sk)||sum()>all){p.sk={};p.buff=0;r='tree';}
  p.builds=(Array.isArray(p.builds)?p.builds:[]).filter(q=>q&&typeof q.n==='string'&&q.sk&&typeof q.sk==='object'&&Array.isArray(q.bar));
  const left=all-sum();if(p.pts!==left){p.pts=left;r=r||'points';}
  p.bar=Array.from({length:SKILL_SLOTS},(_,i)=>{const k=p.bar&&p.bar[i];return k&&p.sk[k]&&SKILLS[k].type==='A'?k:null;});return r;},
 about(p){return`Level ${p.lvl}, ${ACTS[p.chap].n}, ${DAMNED[p.diff][p.damn||1].name}`;}
};
