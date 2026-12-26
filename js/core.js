'use strict';
// shown in the top left corner: raise it with every commit so it matches the git tag
const VERSION='0.1.0-pre.40';document.getElementById('ver').textContent='v'+VERSION;
// how many skills fit on the bar. Each needs a key in BIND_LIST
const SKILL_SLOTS=8;
// ---------------------------------------------------------------- helpers
const TAU=Math.PI*2,TW=64,TH=32; // half-tile size on screen
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const irnd=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return Math.abs(d);};
const isoX=(x,y)=>(x-y)*TW, isoY=(x,y)=>(x+y)*TH;
const unIso=(sx,sy)=>({x:(sx/TW+sy/TH)/2,y:(sy/TH-sx/TW)/2});
const dirOf=a=>((Math.round(a/(Math.PI/4))%8)+8)%8;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
// ---------------------------------------------------------------- images
const IMG={};
const IMG_LIST=['hero0','hero1','hero2','skeleton','archer','ghoul','cultist','wraith','knight','boss','hound','spider','mummy','jackal','sunpriest','scarab','pharaoh','frostwolf','yeti','revenant','witch','titan','ozrakh','fiend','imp','hellhound','assassin','merc','npcs','props','props2','props3','props4','props5','flora','border','floss','icons','fx','fog','g_grass','g_dirt','g_cobble','g_flag','g_marble','g_forest','g_sand','g_slab','g_snow','g_ice','g_pack','g_water','g_basalt','g_lava','g_plank'];
function loadImages(onProg){let n=0;return Promise.all(IMG_LIST.map(k=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{IMG[k]=i;onProg(++n/IMG_LIST.length);ok();};i.onerror=()=>no(new Error('Could not load assets/'+k+'.webp'));i.src='assets/'+k+'.webp';})));}
// Sprites are stored at ART pixels per world unit. Callers work in world units; spr snaps to whole art pixels.
const ART=ATLAS.scale;
function spr(g,sheet,idx,x,y,s=1){const f=ATLAS[sheet].f,i=idx*6,w=f[i+2],h=f[i+3];g.imageSmoothingEnabled=false;g.drawImage(IMG[sheet],f[i],f[i+1],w,h,(Math.round(x*ART)+Math.round(f[i+4]*s))/ART,(Math.round(y*ART)+Math.round(f[i+5]*s))/ART,Math.max(1,Math.round(w*s))/ART,Math.max(1,Math.round(h*s))/ART);g.imageSmoothingEnabled=true;}
function sprBox(sheet,idx){const f=ATLAS[sheet].f,i=idx*6;return[f[i+4]/ART,f[i+5]/ART,f[i+2]/ART,f[i+3]/ART];}
function frameOf(sheet,anim,dir,t){const m=ATLAS[sheet],a=m.a[anim]||m.a.idle;return a[0]+dir*a[1]+clamp(Math.floor(t*a[1]),0,a[1]-1);}
const propIdx=(n,v=0,sh='props')=>{const a=ATLAS[sh].a[n];return a[0]+v%a[1];};
// soft radial glow sprites, one per colour
const GLOW={};
function glow(col){let c=GLOW[col];if(c)return c;c=mkCanvas(128,128);const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,`rgba(${col},1)`);r.addColorStop(.18,`rgba(${col},.72)`);r.addColorStop(.45,`rgba(${col},.27)`);r.addColorStop(.75,`rgba(${col},.06)`);r.addColorStop(1,`rgba(${col},0)`);g.fillStyle=r;g.fillRect(0,0,128,128);return GLOW[col]=c;}
function drawGlow(g,col,x,y,rx,ry,a=1){if(a<=0)return;g.globalAlpha=Math.min(1,a);g.drawImage(glow(col),x-rx,y-(ry||rx),rx*2,(ry||rx)*2);g.globalAlpha=1;}
// ---------------------------------------------------------------- audio (all synthesised)
// Everything is played into one of two channels, sfx or mus, each with its own echo, and both go through the master volume.
// v holds the sliders, 0 to 100. The ear hears loudness by ratio, so gain is the square of the slider: 70 is how loud the game was made to be
const Snd={ctx:null,on:true,last:{},v:{master:70,music:70,sfx:70},KEY:'vespergrave.vol',
 gain(k){const x=this.v[k]/70;return x*x*(k==='master'?.5:1);},
 load(){try{const o=JSON.parse(localStorage.getItem(this.KEY));for(const k in this.v)if(Number.isFinite(o?.[k]))this.v[k]=clamp(Math.round(o[k]),0,100);}catch(e){}},
 volume(k,n){this.v[k]=clamp(Math.round(n),0,100);try{localStorage.setItem(this.KEY,JSON.stringify(this.v));}catch(e){}if(!this.ctx)return;const o=k==='master'?this.out:k==='music'?this.mus.in:this.sfx.in;if(k!=='master'||this.on)o.gain.setTargetAtTime(this.gain(k),this.ctx.currentTime,.03);},
 init(){if(this.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;const c=this.ctx=new C();this.out=c.createGain();this.out.gain.value=this.on?this.gain('master'):0;const cmp=c.createDynamicsCompressor();this.out.connect(cmp);cmp.connect(c.destination);
  const n=c.sampleRate*2,b=this.nb=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=c.createBuffer(2,c.sampleRate*2.2,c.sampleRate);for(let k=0;k<2;k++){const q=ir.getChannelData(k);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3);}
  const chan=k=>{const g=c.createGain(),rev=c.createConvolver(),rg=c.createGain();g.gain.value=this.gain(k);rev.buffer=ir;rg.gain.value=.35;rev.connect(rg);rg.connect(g);g.connect(this.out);return{in:g,rev};};this.sfx=chan('sfx');this.mus=chan('music');this.to=this.sfx;}catch(e){this.ctx=null;}},
 set(on){this.on=on;if(this.out)this.out.gain.setTargetAtTime(on?this.gain('master'):0,this.ctx.currentTime,.05);},
 noise(t,dur,f0,f1,q,g,type='bandpass',wet=0){const c=this.ctx,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const v=c.createGain();v.gain.setValueAtTime(0.0001,t);v.gain.linearRampToValueAtTime(g,t+Math.min(.02,dur*.2));v.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(v);v.connect(this.to.in);if(wet)v.connect(this.to.rev);s.start(t,Math.random());s.stop(t+dur+.05);},
 tone(t,dur,f0,f1,g,type='sine',wet=0){const c=this.ctx,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const v=c.createGain();v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v);v.connect(this.to.in);if(wet)v.connect(this.to.rev);o.start(t);o.stop(t+dur+.05);},
 // a slow swell of detuned strings: for chords that should bloom, not strike
 pad(t,dur,f,g,cut=1400,rise=.5){const c=this.ctx,v=c.createGain(),l=c.createBiquadFilter();l.type='lowpass';l.Q.value=.6;l.frequency.setValueAtTime(cut*.3,t);l.frequency.linearRampToValueAtTime(cut,t+rise);l.frequency.linearRampToValueAtTime(cut*.35,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+rise);v.gain.linearRampToValueAtTime(g*.7,t+dur*.6);v.gain.linearRampToValueAtTime(.0001,t+dur);l.connect(v);v.connect(this.to.in);v.connect(this.to.rev);for(const k of[.994,1,1.007]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f*k;o.connect(l);o.start(t);o.stop(t+dur+.05);}},
 play(n){if(!this.ctx||!this.on)return;const t=this.ctx.currentTime;if(t-(this.last[n]||-1)<.045)return;this.last[n]=t;const r=rnd(.9,1.12);
  switch(n){
  case'swing':this.noise(t,.18,900*r,2600*r,1.2,.16);break;
  case'hit':this.noise(t,.12,1500*r,240,.8,.38);this.tone(t,.13,150*r,55,.4);break;
  case'crit':this.noise(t,.2,2600*r,240,.8,.5);this.tone(t,.22,190*r,45,.55);break;
  case'hurt':this.tone(t,.2,170*r,75,.35,'sawtooth');this.noise(t,.14,700,200,1,.3);break;
  case'bone':for(let i=0;i<4;i++)this.noise(t+i*.04*r,.06,1900*r+i*300,900,6,.4);break;
  case'hatch':for(let i=0;i<6;i++)this.noise(t+i*.028*r+rnd(.008),.03,3400*r+i*160,2100,7,.17);this.noise(t,.16,620*r,240,1.4,.16);break;
  case'fire':this.noise(t,.42,420*r,1500,.7,.32,'bandpass',1);break;
  case'boom':this.noise(t,.6,1100*r,70,.5,.75,'lowpass',1);this.tone(t,.5,115*r,32,.65);break;
  case'ice':for(let i=0;i<5;i++)this.tone(t+i*.022,.24,rnd(1700,3600),rnd(1200,1700),.055,'triangle',1);this.noise(t,.25,5200,2600,1,.12);break;
  case'zap':this.noise(t,.2,4200*r,900,.8,.34,'highpass');this.tone(t,.18,1300*r,110,.13,'sawtooth',1);break;
  case'thunder':this.noise(t,.9,2400,60,.4,.7,'lowpass',1);this.noise(t,.12,5200,1600,.7,.4,'highpass');break;
  case'dark':this.tone(t,.5,240*r,70,.22,'sawtooth',1);this.noise(t,.4,520,170,2,.2,'bandpass',1);break;
  case'shoot':this.noise(t,.11,2200*r,700,2,.22);this.tone(t,.09,420*r,180,.12,'triangle');break;
  case'gold':for(let i=0;i<3;i++)this.tone(t+i*.05,.16,2100*r+i*430,2050*r+i*430,.07,'triangle');break;
  case'drop':this.tone(t,.28,860*r,820,.10,'triangle',1);this.noise(t,.06,3200,1500,3,.14);break;
  case'rare':[523,659,784,1047].forEach((f,i)=>this.tone(t+i*.09,.7,f,f,.09,'triangle',1));break;
  // a relic: one deep struck gong, then two high glass notes that hang in the air
  case'relic':[1,1.48,2.09,2.83,3.9].forEach((k,i)=>this.tone(t,2.6/(i*.6+1),110*k,109*k,.2/(i*.7+1),'sine',1));this.noise(t,.5,2600,500,.8,.12,'bandpass',1);
   [[.22,880],[.44,1318.5]].forEach(([d,f])=>{this.tone(t+d,1.9,f,f,.10,'sine',1);this.tone(t+d,1.2,f*2.01,f*2.01,.035,'sine',1);this.tone(t+d+.015,1.7,f*1.004,f*1.004,.05,'triangle',1);});break;
  // a sovereign item: the floor drops out, a choir of strings opens from minor into major, and bells come down over it
  // the dance: a run of glass notes up two octaves, each a colour further, into a bright chord with sparks falling off it
  case'rainbow':[0,2,4,7,9,12,14,16,19,21,24,26,28,31].forEach((n,i)=>{const f=392*Math.pow(2,n/12);this.tone(t+i*.062,.75,f,f,.075,'triangle',1);this.tone(t+i*.062,.5,f*2.003,f*2.003,.03,'sine',1);});
   [392,493.9,587.3,740,987.8].forEach((f,i)=>{this.pad(t+.82,2.6,f,.042,3600,.16);this.tone(t+.86+i*.03,2,f*2,f*2,.03,'sine',1);});for(let i=0;i<12;i++){const f=pick([1568,1760,1975.5,2349.3,2637,3136]);this.tone(t+1+i*.12+rnd(.05),.5,f,f,.028,'sine',1);}break;
  // an infernal item: the sovereign's fall, then a low brass growl that never resolves
  case'infernal':this.tone(t,2.4,61.7,30.9,.6,'sine',1);this.noise(t,1.6,900,50,.5,.55,'lowpass',1);[[.35,65.4],[.35,92.5],[.8,130.8],[1.15,185],[1.5,261.6],[1.5,277.2]].forEach(([d,f])=>{this.tone(t+d,2.6-d*.5,f,f*.995,.085,'sawtooth',1);this.tone(t+d,2.6-d*.5,f*1.006,f,.07,'sawtooth',1);});this.noise(t+1.5,1.8,3000,400,.7,.12,'bandpass',1);break;
  // a smoke bomb: a crack, and a long hiss
  case'smoke':this.noise(t,.09,3600*r,700,.7,.5);this.tone(t,.16,170,60,.4);this.noise(t+.03,1.5,1500,260,.5,.42,'lowpass',1);this.noise(t+.05,.9,5200,2400,.8,.07,'highpass');break;
  // the altar: something breathes in and voices rise under it, bent out of tune, then it shuts like a jaw and laughs, very low
  case'corrupt':this.noise(t,1.45,120,2600,1.1,.34,'bandpass',1);this.tone(t,1.5,41,82,.34,'sawtooth',1);[98,103.8,138.6,146.8,207.7].forEach((f,i)=>{this.tone(t+i*.1,1.45-i*.1,f,f*1.88,.05,'sawtooth',1);this.tone(t+i*.1,1.45-i*.1,f*1.013,f*1.96,.04,'square',1);});for(let i=0;i<9;i++)this.noise(t+.12+i*.14,.13,rnd(1400,3200),rnd(500,900),5,.10,'bandpass',1);
   this.noise(t+1.5,1.6,2400,40,.5,1,'lowpass',1);this.tone(t+1.5,2.6,73,24,.8,'sine',1);this.tone(t+1.5,.5,220,40,.4,'sawtooth',1);[55,58.3,77.8,82.4].forEach(f=>this.tone(t+1.52,3.1,f*1.02,f*.94,.13,'sawtooth',1));for(let i=0;i<6;i++){this.tone(t+2.35+i*.21,.19,(74-i*4)*r,(46-i*2)*r,.30-.03*i,'sawtooth',1);this.noise(t+2.35+i*.21,.16,300-i*18,130,2.5,.24,'bandpass',1);}break;
  case'offering':[1,1.06,1.5,2.12].forEach((k,i)=>this.tone(t+i*.12,1.9-i*.25,98*k,97*k,.15,'sine',1));this.noise(t,.9,500,90,1,.2,'lowpass',1);break;
  case'sovereign':this.tone(t,1.6,73.4,36.7,.5,'sine',1);this.noise(t,1.1,700,60,.5,.4,'lowpass',1);
   [146.8,220,293.7,349.2].forEach(f=>this.pad(t+.05,1.75,f,.05,1300,.45));[146.8,220,293.7,370,440,587.3].forEach(f=>this.pad(t+1.35,3,f,.05,2600,.35));this.tone(t+1.35,2.4,73.4,73.4,.3,'sine',1);
   [1174.7,1480,1760,2349.3,1760,1480].forEach((f,i)=>{this.tone(t+1.45+i*.15,1.8,f,f,.07,'sine',1);this.tone(t+1.45+i*.15,.9,f*2.76,f*2.76,.016,'sine',1);});break;
  // a quest moving on: a plain hopeful fourth, twice
  case'quest':[[0,392],[.13,523],[.34,523],[.47,698]].forEach(([d,f])=>{this.tone(t+d,1.1,f,f,.11,'triangle',1);this.tone(t+d,.7,f*2,f*2,.03,'sine',1);});break;
  case'equip':this.noise(t,.09,2600*r,1100,4,.3);this.tone(t+.04,.12,640*r,420,.1,'square');break;
  case'click':this.tone(t,.05,900,600,.06,'square');break;
  case'deny':this.tone(t,.16,150,115,.16,'square');break;
  case'drink':for(let i=0;i<3;i++)this.tone(t+i*.09,.08,340+i*70,560+i*70,.14);break;
  case'level':[196,294,392,587,784].forEach((f,i)=>this.tone(t+i*.10,1.6,f,f,.11,'triangle',1));break;
  case'learn':this.tone(t,.8,392,392,.1,'triangle',1);this.tone(t+.08,.9,587,587,.09,'triangle',1);break;
  case'portal':this.noise(t,1.1,240,1900,1.4,.24,'bandpass',1);this.tone(t,1,98,392,.12,'sine',1);break;
  case'roar':this.tone(t,1.3,92,40,.55,'sawtooth',1);this.noise(t,1.2,420,110,1,.55,'bandpass',1);break;
  case'howl':this.tone(t,.35,260*r,430*r,.12,'sine',1);this.tone(t+.33,1.0,430*r,300*r,.13,'sine',1);this.tone(t+.33,1.0,433*r,303*r,.05,'triangle',1);break;
  case'root':this.noise(t,.45,260*r,120,3,.4);this.tone(t,.3,95*r,55,.2,'triangle');for(let i=0;i<4;i++)this.noise(t+.05+i*.06,.04,rnd(900,1600),500,4,.12);break;
  case'buzz':this.tone(t,.28,185*r,205*r,.045,'sawtooth');this.tone(t,.28,192*r,178*r,.04,'sawtooth');break;
  case'pop':this.noise(t,.3,700*r,180,1.5,.4);this.tone(t,.16,210*r,80,.25,'sine');break;
  case'heal':[523,659,784].forEach((f,i)=>this.tone(t+i*.09,.7,f,f,.05,'sine',1));break;
  case'growl':this.tone(t,.35,120*r,65,.13,'sawtooth');this.noise(t,.3,360*r,190,2,.14);break;
  case'die':this.tone(t,1.8,220,48,.32,'sawtooth',1);this.tone(t,2.2,110,30,.35,'sine',1);break;
  case'bell':[1,2.01,2.76,4.07].forEach((k,i)=>this.tone(t,3.4/(i+1),131*k,131*k,.18/(i+1),'sine',1));break;}},
 // slow generative drone: low fifths and an occasional minor-key bell
 music(mood){this.mood=mood;if(this.mt||!this.ctx)return;const step=()=>{if(this.ctx&&this.on&&this.ctx.state==='running'){this.to=this.mus;const c=this.ctx,t=c.currentTime,root=({town:55,moor:49,wood:46.25,crypt:41.2,cathedral:43.65,desert:51.9,pyramid:38.9,cold:46.25,glacier:36.7,pit:32.7})[this.mood]||49;const min=/desert|pyramid|pit/.test(this.mood)?[1,1.0595,1.26,1.335,1.498,1.587,2]:[1,1.189,1.335,1.498,1.587,1.782,2];
   [1,1.498,pick([2,2.378,1.189*2])].forEach((k,i)=>{const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type=i?'triangle':'sawtooth';o.frequency.value=root*k*rnd(.997,1.003);f.type='lowpass';f.frequency.value=i?620:210;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(i?.032:.06,t+3.5);g.gain.linearRampToValueAtTime(.0001,t+9.5);o.connect(f);f.connect(g);g.connect(this.to.rev);g.connect(this.to.in);o.start(t);o.stop(t+10);});
   if(Math.random()<.75){let q=t+rnd(.5,2);for(let i=0;i<irnd(2,4);i++){const f=root*4*pick(min);this.tone(q,2.4,f,f,.028,this.mood==='town'?'triangle':'sine',1);q+=pick([.6,.9,1.2]);}}
   if(Math.random()<(this.mood==='cold'?.95:.4))this.noise(t+rnd(3),5.5,rnd(240,520),rnd(420,900),1.5,this.mood==='cold'?.09:.045,'bandpass',1);this.to=this.sfx;}};step();this.mt=setInterval(step,6500);}
};
