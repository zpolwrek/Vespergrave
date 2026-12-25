// Offline SDF ray-marcher used to pre-render every sprite in the game.
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <string>
#include <functional>
#include <algorithm>
using namespace std;
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator-(V a){return{-a.x,-a.y,-a.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline V operator*(float s,V a){return a*s;}
static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline V norm(V a){float l=len(a);return l>1e-9f?a*(1/l):V{0,0,1};}
static inline float clampf(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mixf(float a,float b,float t){return a+(b-a)*t;}
static inline V mix(V a,V b,float t){return a+(b-a)*t;}
static inline float sst(float a,float b,float x){x=clampf((x-a)/(b-a),0,1);return x*x*(3-2*x);}
struct M3{V x,y,z;}; // columns
static inline V mul(const M3&m,V p){return m.x*p.x+m.y*p.y+m.z*p.z;}
static inline V tmul(const M3&m,V p){return{dot(m.x,p),dot(m.y,p),dot(m.z,p)};}
static inline M3 mmul(const M3&a,const M3&b){return{mul(a,b.x),mul(a,b.y),mul(a,b.z)};}
static const M3 I3={{1,0,0},{0,1,0},{0,0,1}};
static inline M3 rotX(float a){float c=cosf(a),s=sinf(a);return{{1,0,0},{0,c,s},{0,-s,c}};}
static inline M3 rotY(float a){float c=cosf(a),s=sinf(a);return{{c,0,-s},{0,1,0},{s,0,c}};} // +a pitches z toward +x
static inline M3 rotZ(float a){float c=cosf(a),s=sinf(a);return{{c,s,0},{-s,c,0},{0,0,1}};}
static inline M3 frameZ(V z,V xref={1,0,0}){z=norm(z);V y=cross(z,xref);if(len(y)<.05f)y=cross(z,V{0,1,.01f});y=norm(y);V x=cross(y,z);return{x,y,z};}
static inline float hashi(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777216.f;}
static float noise(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float fx=p.x-x,fy=p.y-y,fz=p.z-z;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
 float a=mixf(mixf(hashi(x,y,z),hashi(x+1,y,z),fx),mixf(hashi(x,y+1,z),hashi(x+1,y+1,z),fx),fy);
 float b=mixf(mixf(hashi(x,y,z+1),hashi(x+1,y,z+1),fx),mixf(hashi(x,y+1,z+1),hashi(x+1,y+1,z+1),fx),fy);return mixf(a,b,fz);}
static float fbm(V p,int o=4){float s=0,a=.5;for(int i=0;i<o;i++){s+=a*noise(p);p=p*2.03f+V{17.1f,3.7f,9.2f};a*=.5f;}return s/(1-a*2+1e-6f)*1.0f;}

enum Mat{SKIN,GHOUL,BONE,STEEL,DSTEEL,GOLD,LEATHER,DLEATHER,CRED,CBLK,CGREY,CPURP,CGREEN,CWHITE,WOOD,DWOOD,STONE,DSTONE,MARBLE,BRICK,ROOF,THATCH,DIRT,FUR,CHITIN,BLACK,HAIR,PLASTER,RUST,BLOOD,
 E_RED,E_BLUE,E_FIRE,E_WIN,E_PURP,E_GREEN,E_ICE,POTRED,POTBLUE,RUBY,SAPPH,PARCH,MOSS,WAX,CBRICK,CBLUE,CHAIN,FLESH,BARK,E_HOLY,SBRICK,SSTONE,SANDM,WRAP,LAPIS,ADOBE,PALM,IBRICK,ISTONE,SNOWM,PINE,WFUR,ICE,E_SUN,LINEN,DEMON,BASALT,HHORN,SOIL,FUNGUS,GILL,TURF,OGOLD,NMAT};
struct MD{V c;float spec,gloss,metal,emis,bump,bf;};
static MD MATS[NMAT];
static void initMats(){auto s=[&](int m,V c,float sp,float gl,float me,float em,float b,float bf){MATS[m]={c,sp,gl,me,em,b,bf};};
 s(SKIN,{.50,.33,.24},.15,12,0,0,.1,30); s(GHOUL,{.33,.36,.27},.25,14,0,0,.5,16); s(BONE,{.62,.55,.41},.18,14,0,0,.35,22);
 s(STEEL,{.48,.51,.56},.9,42,.8,0,.12,26); s(DSTEEL,{.24,.25,.29},.8,30,.75,0,.2,22); s(GOLD,{.80,.55,.20},.9,34,.8,0,.12,24);
 s(LEATHER,{.27,.155,.085},.22,14,0,0,.35,28); s(DLEATHER,{.115,.08,.06},.25,16,0,0,.35,28); s(CRED,{.21,.022,.024},.06,8,0,0,.25,34);
 s(CBLK,{.062,.058,.072},.1,10,0,0,.25,30); s(CGREY,{.25,.24,.235},.05,8,0,0,.3,34); s(CPURP,{.115,.05,.155},.08,9,0,0,.25,32);
 s(CGREEN,{.10,.17,.10},.06,8,0,0,.25,32); s(CWHITE,{.60,.57,.50},.05,8,0,0,.25,32); s(CBLUE,{.07,.11,.22},.06,8,0,0,.25,32);
 s(WOOD,{.26,.165,.095},.08,10,0,0,.6,10); s(DWOOD,{.135,.092,.063},.08,10,0,0,.7,10); s(BARK,{.115,.095,.08},.05,8,0,0,1.0,9);
 s(STONE,{.34,.335,.33},.08,10,0,0,.7,9); s(DSTONE,{.19,.19,.205},.1,12,0,0,.7,9); s(MARBLE,{.52,.51,.50},.3,24,0,0,.2,7);
 s(BRICK,{.29,.285,.29},.08,10,0,0,.6,9); s(CBRICK,{.20,.185,.20},.12,12,0,0,.6,9); s(ROOF,{.125,.13,.16},.18,14,0,0,.5,10); s(THATCH,{.30,.23,.13},.04,8,0,0,1.0,16);
 s(DIRT,{.17,.125,.085},.03,8,0,0,.9,10); s(FUR,{.10,.085,.08},.12,10,0,0,1.2,24); s(CHITIN,{.085,.07,.085},.7,26,.1,0,.3,14);
 s(BLACK,{.008,.008,.012},0,8,0,0,0,1); s(HAIR,{.12,.09,.07},.2,12,0,0,1,30); s(PLASTER,{.40,.36,.29},.03,8,0,0,.4,8);
 s(RUST,{.30,.18,.12},.4,18,.45,0,.6,16); s(BLOOD,{.26,.012,.012},.8,30,0,0,.3,10); s(CHAIN,{.36,.37,.40},.8,24,.6,0,.9,42); s(FLESH,{.42,.15,.12},.4,18,0,0,.5,14);
 s(E_RED,{1.,.06,.03},0,8,0,2.6,0,1); s(E_BLUE,{.10,.42,1.},0,8,0,2.4,0,1); s(E_FIRE,{1.,.30,.045},0,8,0,2.6,0,1); s(E_WIN,{1.,.44,.10},0,8,0,1.9,0,1);
 s(E_PURP,{.55,.13,1.},0,8,0,2.2,0,1); s(E_GREEN,{.35,1.,.35},0,8,0,2.0,0,1); s(E_ICE,{.22,.52,.80},.9,40,0,.45,.1,6); s(E_HOLY,{1.,.85,.5},0,8,0,2.,0,1);
 s(POTRED,{.62,.02,.03},1.,50,0,.35,0,1); s(POTBLUE,{.03,.10,.68},1.,50,0,.35,0,1); s(RUBY,{.75,.02,.05},1,60,.2,.4,0,1); s(SAPPH,{.06,.2,.85},1,60,.2,.4,0,1);
 s(SBRICK,{.42,.305,.17},.08,10,0,0,.6,9); s(SSTONE,{.45,.335,.20},.08,10,0,0,.6,9); s(SANDM,{.42,.30,.165},.04,8,0,0,.5,9); s(WRAP,{.46,.38,.255},.05,8,0,0,.8,20); s(LAPIS,{.035,.12,.26},.95,38,.45,0,.12,20); s(ADOBE,{.44,.31,.19},.03,8,0,0,.4,8); s(PALM,{.13,.18,.06},.15,14,0,0,.9,18);
 s(IBRICK,{.20,.27,.35},.55,30,.1,.02,.5,8); s(ISTONE,{.25,.32,.40},.55,30,.1,.02,.5,8); s(SNOWM,{.62,.68,.78},.12,16,0,0,.35,9); s(PINE,{.045,.085,.06},.05,8,0,0,1.2,22); s(WFUR,{.50,.53,.57},.10,10,0,0,1.3,20); s(ICE,{.22,.42,.58},1.,48,.25,.10,.25,7); s(E_SUN,{1.,.55,.10},0,8,0,2.2,0,1); s(LINEN,{.55,.47,.34},.05,8,0,0,.25,30);
 s(DEMON,{.30,.055,.035},.45,22,.05,0,.9,13); s(BASALT,{.095,.085,.09},.35,20,.05,0,.9,8); s(HHORN,{.17,.13,.11},.6,26,.05,0,.5,20);
 s(OGOLD,{.74,.38,.075},.85,26,.6,.10,.15,20); s(TURF,{.052,.066,.032},.03,8,0,0,1.,14); s(SOIL,{.082,.064,.048},.04,8,0,0,.9,10); s(FUNGUS,{.105,.052,.078},.45,20,0,0,.6,12); s(GILL,{.30,.235,.17},.05,8,0,0,.6,26);
 s(PARCH,{.56,.46,.30},.05,8,0,0,.3,14); s(MOSS,{.13,.17,.075},.03,8,0,0,1.,14); s(WAX,{.62,.56,.42},.3,14,0,.12,.1,10);
}
#ifndef PI
#define PI 3.14159265f
#endif
enum T{CAP,ELL,BOX,CONE,TOR,CLOTH};
struct Prim{int t;V a,b;float r1,r2;V h;M3 R;int m;float k;bool sub;float na,nf;float fold;int fn;float taper;V c;float br;};
struct Scene{vector<Prim> p;float curK=0;
 void fin(Prim&q){switch(q.t){case CAP:q.c=(q.a+q.b)*.5f;q.br=len(q.a-q.b)*.5f+max(q.r1,q.r2);break;case CONE:q.c=(q.a+q.b)*.5f;q.br=sqrtf(powf(len(q.a-q.b)*.5f,2)+powf(max(q.r1,q.r2)*(1+q.fold),2));break;
  case ELL:q.c=q.a;q.br=max(q.h.x,max(q.h.y,q.h.z));break;case BOX:q.c=q.a;q.br=len(q.h*(1+fabsf(q.taper)))+q.r1;break;case TOR:q.c=q.a;q.br=q.r1+q.r2;break;case CLOTH:q.c=(q.a+q.b)*.5f;q.br=sqrtf(powf(len(q.a-q.b)*.5f,2)+powf(max(q.r1,q.r2),2))+q.h.x*2+fabsf(q.h.y)+fabsf(q.taper)*1.6f+.03f;break;}q.br+=q.na;}
 Prim& add(Prim q){fin(q);p.push_back(q);return p.back();}
 Prim base(int t,int m,float k){Prim q;memset(&q,0,sizeof q);q.t=t;q.m=m;q.k=k;q.R=I3;return q;}
 Prim& cap(V a,V b,float r1,float r2,int m,float k=0){Prim q=base(CAP,m,k);q.a=a;q.b=b;q.r1=r1;q.r2=r2;return add(q);}
 Prim& sph(V a,float r,int m,float k=0){return cap(a,a+V{0,0,.0001f},r,r,m,k);}
 Prim& ell(V a,V h,int m,float k=0,M3 R=I3){Prim q=base(ELL,m,k);q.a=a;q.h=h;q.R=R;return add(q);}
 Prim& box(V a,V h,int m,float rd=.01f,M3 R=I3,float taper=0,float k=0){Prim q=base(BOX,m,k);q.a=a;q.h=h;q.r1=rd;q.R=R;q.taper=taper;return add(q);}
 Prim& cone(V a,V b,float r1,float r2,int m,float k=0,float fold=0,int fn=0){Prim q=base(CONE,m,k);q.a=a;q.b=b;q.r1=r1;q.r2=r2;q.fold=fold;q.fn=fn;return add(q);}
 Prim& tor(V a,float R0,float r,int m,M3 R=I3,float k=0){Prim q=base(TOR,m,k);q.a=a;q.r1=R0;q.r2=r;q.R=R;return add(q);}
 // a hanging sheet of cloth from a (middle of the top edge) to b (middle of the hem). back = the way it faces, w0 and w1 = half its width at the
 // top and the hem, amp = depth of the folds at the hem, wrap = how far the sides come forward round the body, belly = how far it sweeps out toward the hem
 Prim& cloth(V a,V b,V back,float w0,float w1,float amp,int folds,float phase,float wrap,float belly,int m,float k=0){Prim q=base(CLOTH,m,k);V z=norm(b-a),x=norm(back-z*dot(back,z)),y=cross(z,x);q.a=a;q.b=b;q.R={x,y,z};q.r1=w0;q.r2=w1;q.h={amp,wrap,.011f};q.fn=folds;q.fold=phase;q.taper=belly;return add(q);}
 void ns(float na,float nf){Prim&q=p.back();q.na=na;q.nf=nf;fin(q);}
 void subl(){p.back().sub=true;}
 void xf(M3 R,V t,size_t from=0){for(size_t i=from;i<p.size();i++){Prim&q=p[i];q.a=mul(R,q.a)+t;q.b=mul(R,q.b)+t;q.R=mmul(R,q.R);fin(q);}}
 void remap(vector<pair<int,int>> m){for(auto&q:p)for(auto&k:m)if(q.m==k.first){q.m=k.second;break;}}
 void scale(float s,size_t from=0){for(size_t i=from;i<p.size();i++){Prim&q=p[i];q.a=q.a*s;q.b=q.b*s;q.h=q.h*s;q.r1*=s;q.r2*=s;q.k*=s;q.na*=s;q.nf/=s;fin(q);}}
};
static inline float sd(const Prim&q,V p){float d;switch(q.t){
 case CAP:{V pa=p-q.a,ba=q.b-q.a;float h=clampf(dot(pa,ba)/dot(ba,ba),0,1);d=len(pa-ba*h)-mixf(q.r1,q.r2,h);break;}
 case ELL:{V l=tmul(q.R,p-q.a);V a={l.x/q.h.x,l.y/q.h.y,l.z/q.h.z};V b={a.x/q.h.x,a.y/q.h.y,a.z/q.h.z};float k0=len(a),k1=len(b);d=k1<1e-6f?-min(q.h.x,min(q.h.y,q.h.z)):k0*(k0-1)/k1;break;}
 case BOX:{V l=tmul(q.R,p-q.a);float s=1;if(q.taper!=0){s=1-q.taper*clampf(l.z/q.h.z,-1,1);s=max(s,.02f);}
   V e={fabsf(l.x)-(q.h.x*s-q.r1),fabsf(l.y)-(q.h.y*s-q.r1),fabsf(l.z)-(q.h.z-q.r1)};V m={max(e.x,0.f),max(e.y,0.f),max(e.z,0.f)};d=len(m)+min(max(e.x,max(e.y,e.z)),0.f)-q.r1;if(q.taper!=0)d*=.8f;break;}
 case CONE:{V ba=q.b-q.a;float L=len(ba);V u=ba*(1/L);V pa=p-q.a;float t=dot(pa,u);V rv=pa-u*t;float r=len(rv);float r1=q.r1,r2=q.r2;
   if(q.fold>0&&r>.001f){M3 F=frameZ(u);float an=atan2f(dot(rv,F.y),dot(rv,F.x));float f=1+q.fold*(sinf(an*q.fn)*.6f+sinf(an*(q.fn*2-1)+1.3f)*.4f)*clampf(t/L,0,1);r1*=f;r2*=f;}
   float x=t/L;float rr=mixf(r1,r2,clampf(x,0,1));float sl=(r2-r1)/L;float cs=1/sqrtf(1+sl*sl);float dr=(r-rr)*cs;float dz=max(-t,t-L);
   if(dr<0&&dz<0)d=max(dr,dz);else d=sqrtf(max(dr,0.f)*max(dr,0.f)+max(dz,0.f)*max(dz,0.f));if(q.fold>0)d*=.75f;break;}
 case CLOTH:{V l=tmul(q.R,p-q.a);float L=len(q.b-q.a),v=clampf(l.z/L,0,1),w=mixf(q.r1,q.r2,powf(v,.8f)),u=clampf(l.y/w,-1,1),am=q.h.x*(.12f+.88f*v),wv=q.fn*PI*u+q.fold;
   float X=q.taper*(.45f*sinf(v*PI)+1.5f*v*v*v)-q.h.y*u*u*(1-.45f*v)+am*(cosf(wv)+.35f*cosf(wv*1.7f+1.3f+v*2));float sl=am*q.fn*PI/w*1.1f,hem=L*(1-.035f*cosf(wv*1.f+.6f)*1.f-.02f*u*u);
   V e={fabsf(l.x-X)/sqrtf(1+sl*sl)-q.h.z,fabsf(l.y)-w,max(-l.z,l.z-hem)};V g={max(e.x,0.f),max(e.y,0.f),max(e.z,0.f)};d=(len(g)+min(max(e.x,max(e.y,e.z)),0.f)-.006f)*.8f;break;}
 default:{V l=tmul(q.R,p-q.a);float x=sqrtf(l.x*l.x+l.y*l.y)-q.r1;d=sqrtf(x*x+l.z*l.z)-q.r2;}}
 if(q.na>0&&d<q.na*4)d+=(noise(p*q.nf)*.65f+noise(p*(q.nf*2.3f))*.35f-.5f)*2*q.na*.9f;
 return d;}
struct Lst{const Prim*q[600];int n;};
static inline float mapL(const Lst&L,V p,int&m){float d=1e9;m=-1;for(int i=0;i<L.n;i++){const Prim&q=*L.q[i];V c=p-q.c;float lb=len(c)-q.br;if(!q.sub&&lb>d+q.k)continue;float e=sd(q,p);
  if(q.sub){if(-e>d)d=-e;continue;}
  if(q.k>0&&d<1e8){float h=max(q.k-fabsf(d-e),0.f)/q.k;if(e<d)m=q.m;d=min(d,e)-h*h*q.k*.25f;}else if(e<d){d=e;m=q.m;}}return d;}
static void cullRay(const Scene&s,V o,V dir,Lst&L,float mg,bool fwd){L.n=0;for(auto&q:s.p){V c=q.c-o;float t=dot(c,dir);float R=q.br+q.k+mg;if(fwd&&t<-R)continue;if(dot(c,c)-t*t<R*R)L.q[L.n++]=&q;}}
static void cullPt(const Scene&s,V p,Lst&L,float r){L.n=0;for(auto&q:s.p){float R=q.br+q.k+r;V c=q.c-p;if(dot(c,c)<R*R)L.q[L.n++]=&q;}}
struct Surf{V c;float spec,gloss,metal,emis;float h;};
static float brickH(float u,float v,float bw,float bh,float&id){float r=floorf(v/bh);float uu=u/bw+(((int)r)&1?.5f:0.f)+hashi((int)r,3,9)*.15f;float cu=floorf(uu);id=hashi((int)cu,(int)r,77);float fu=(uu-cu)*bw,fv=v-r*bh;float e=min(min(fu,bw-fu),min(fv,bh-fv));return sst(0,.035f,e);}
static float matH(int m,V p,V n){const MD&M=MATS[m];if(M.bump==0)return 0;float h;
 if(m==WOOD||m==DWOOD||m==BARK){h=noise(V{p.x*M.bf*2.2f,p.y*M.bf*2.2f,p.z*M.bf*.35f})*.7f+noise(V{p.x*M.bf*5,p.y*M.bf*5,p.z*M.bf*.6f})*.3f;}
 else if(m==THATCH)h=noise(V{p.x*M.bf*2,p.y*M.bf*2,p.z*M.bf*.4f});
 else if(m==WRAP)h=.5f+.5f*sinf(p.z*62+noise(p*9)*5+p.y*14);
 else if(m==PINE)h=noise(V{p.x*M.bf*2,p.y*M.bf*2,p.z*M.bf*.8f});
 else if(m==FUR||m==HAIR||m==WFUR)h=noise(V{p.x*M.bf*.6f,p.y*M.bf*1.6f,p.z*M.bf*.9f});
 else h=fbm(p*M.bf,3);
 float id;V a={fabsf(n.x),fabsf(n.y),fabsf(n.z)};
 if(m==BRICK||m==CBRICK||m==SBRICK||m==IBRICK){float u=a.x>a.y?p.y:p.x;float v=p.z;if(a.z>.8f){u=p.x;v=p.y;}h=h*.35f+brickH(u,v,m==BRICK?.42f:m==SBRICK?.62f:.5f,m==BRICK?.21f:m==SBRICK?.31f:.26f,id)*1.1f;}
 if(m==ROOF){float u=a.x>a.y?p.y:p.x;float v=p.z;float r=floorf(v/.11f);float f=v/.11f-r;float uu=u/.13f+(((int)r)&1?.5f:0.f);float e=min(uu-floorf(uu),1-uu+floorf(uu));h=h*.4f+(1-f)*.9f*sst(0,.12f,e);}
 if(m==CHAIN){h=sinf(p.z*110+sinf(p.y*90)*1.f)*.5f+sinf((p.x+p.y)*100)*.4f;}
 return h*M.bump;}
static Surf shadeMat(int m,V p,V n){const MD&M=MATS[m];Surf s={M.c,M.spec,M.gloss,M.metal,M.emis,0};float n1=fbm(p*5.f,4),n2=noise(p*31.f);float g=.72f+.56f*n1;if(M.emis<1)s.c=s.c*(g*(.9f+.2f*n2));
 float id;V a={fabsf(n.x),fabsf(n.y),fabsf(n.z)};
 if(m==WOOD||m==DWOOD||m==BARK){float w=noise(V{p.x*26,p.y*26,p.z*3.2f});s.c=s.c*(.6f+.8f*w);}
 if(m==BRICK||m==CBRICK||m==SBRICK||m==IBRICK){float u=a.x>a.y?p.y:p.x;float v=p.z;if(a.z>.8f){u=p.x;v=p.y;}float h=brickH(u,v,m==BRICK?.42f:m==SBRICK?.62f:.5f,m==BRICK?.21f:m==SBRICK?.31f:.26f,id);s.c=s.c*((.7f+.55f*id)*(.35f+.65f*h));
   float ms=sst(.52f,.7f,fbm(p*2.3f+V{5,5,5},4))*(m==BRICK?1.f:m==CBRICK?.35f:0.f)*sst(1.3f,.1f,p.z);s.c=mix(s.c,V{.10,.12,.055}*(.6f+.8f*n2),ms*.75f);}
 if(m==ROOF){float r=floorf(p.z/.11f);float u=a.x>a.y?p.y:p.x;float uu=u/.13f+(((int)r)&1?.5f:0.f);s.c=s.c*(.65f+.7f*hashi((int)floorf(uu),(int)r,5));s.c=mix(s.c,V{.10,.12,.06},sst(.55f,.75f,fbm(p*2.1f,3))*.6f);}
 if(m==STONE||m==DSTONE){float ms=sst(.52f,.68f,fbm(p*3.f+V{2,7,1},4));s.c=mix(s.c,V{.10,.13,.055}*(.6f+.8f*n2),ms*.65f*sst(-.3f,.6f,n.z+.3f));}
 if(m==MARBLE){float v=fabsf(fbm(p*3.f,5)-.5f);s.c=s.c*(.55f+.45f*sst(0,.05f,v));}
 if(m==STEEL||m==DSTEEL||m==CHAIN){float ru=sst(.6f,.78f,fbm(p*7.f+V{3,1,4},4));s.c=mix(s.c,V{.20,.10,.055},ru*.5f);s.metal*=1-ru*.6f;}
 if(m==GHOUL){float b=sst(.55f,.75f,fbm(p*6.f+V{8,2,1},4));s.c=mix(s.c,V{.28,.05,.04},b*.6f);}
 if(m==WRAP){float st=.5f+.5f*sinf(p.z*62+noise(p*9)*5+p.y*14);s.c=s.c*(.45f+.65f*st);float b=sst(.5f,.75f,fbm(p*5.f+V{4,2,1},4));s.c=mix(s.c,V{.16,.10,.06},b*.7f);}
 if(m==ICE||m==ISTONE||m==IBRICK){float v=fabsf(fbm(p*4.f,4)-.5f);s.c=mix(s.c,V{.62,.78,.88},sst(.03f,0,v)*.6f);}
 if(m==PINE)s.c=s.c*(.5f+.9f*n2);
 if(m==BONE){float b=sst(.45f,.75f,fbm(p*6.f+V{8,2,1},4));s.c=mix(s.c,V{.20,.14,.08},b*.65f);}
 if(m==BLOOD||m==E_FIRE)s.c=s.c*(.6f+.8f*n1);
 if(m==E_WIN){s.c=s.c*(.55f+.8f*noise(p*4.f));}
 return s;}
static V envc(V r,V up,V L){float t=dot(r,up)*.5f+.5f;V c=mix(V{.03,.028,.035},V{.46,.50,.60},sst(.42f,.95f,t));c=c+V{1.3,1.15,.95}*powf(max(dot(r,L),0.f),10)*1.2f;c=c+V{.35,.2,.1}*sst(.35f,.1f,t)*.5f;return c;}
static float SNOW=0,SAND=0;
static void weather(Surf&u,V p,V n){if(u.emis>.3f)return;float r=fbm(p*4.5f+V{3,9,1},3)-.5f;if(SNOW>0){float w=sst(.42f,.72f,n.z+r*.75f)*SNOW;u.c=mix(u.c,V{.60,.67,.79}*(.9f+.25f*r),w);u.metal*=1-w;u.spec=mixf(u.spec,.12f,w);}
 if(SAND>0){float w=clampf(sst(.65f,.98f,n.z+r*.5f)*.55f+sst(.40f,.0f,p.z+r*.4f)*.55f,0,1)*SAND;u.c=mix(u.c,V{.40,.285,.155},w);u.metal*=1-w;u.spec*=1-w;}}
struct View{int w,h,ax,ay;float S;int ss;float yaw;bool ground;float expo;};
static float shadowRay(const Scene&s,V p,V L,float maxt,float k){Lst l;cullRay(s,p,L,l,.12f,true);if(!l.n)return 1;float t=.02f,res=1;int m;for(int i=0;i<80&&t<maxt;i++){float d=mapL(l,p+L*t,m);if(d<.002f)return 0;res=min(res,k*d/t);t+=clampf(d*.9f,.015f,.4f);}return clampf(res,0,1);}
static float aoAt(const Scene&s,V p,V n,float R){Lst l;cullPt(s,p,l,R*2);if(!l.n)return 1;float o=0,w=1;int m;for(int i=1;i<=4;i++){float h=R*i/4;float d=mapL(l,p+n*h,m);o+=max(h-d,0.f)*w/R;w*=.72f;}return clampf(1-o*.62f,0,1);}
// when set, only hits within this distance of the origin are kept: cuts a tileable slice out of a longer piece
static float CLIPX=0,CLIPY=0;
static void render(const Scene&s,const View&v,unsigned char*out){
 M3 Rm=rotZ(-v.yaw);float q=.70710678f;V r=mul(Rm,V{q,-q,0}),up=mul(Rm,V{-.35355f,-.35355f,.866025f}),c=mul(Rm,V{.612372f,.612372f,.5f});
 V L=norm(c*.55f-r*.85f+V{0,0,1.7f}),L2=norm(c*-.75f+r*.75f+V{0,0,.35f}),L3=norm(c*.7f+r*.8f+V{0,0,.1f});V zup={0,0,1};
 float zmax=0,rad=0;for(auto&p:s.p){zmax=max(zmax,p.c.z+p.br);rad=max(rad,len(p.c)+p.br);}
 int ss=v.ss;
 #pragma omp parallel for schedule(dynamic,4)
 for(int py=0;py<v.h;py++)for(int px=0;px<v.w;px++){V acc={0,0,0};float al=0;
  for(int sy=0;sy<ss;sy++)for(int sx=0;sx<ss;sx++){float X=(px+(sx+.5f)/ss-v.ax)/v.S,Y=-(py+(sy+.5f)/ss-v.ay)/v.S;
   V o=r*X+up*Y+c*(rad+1.f);V dir=-c;Lst l;cullRay(s,o,dir,l,.0f,false);bool hit=false;float t=0;int m=-1;float tmax=2*rad+2.5f;
   // ground plane distance
   float tg=v.ground?o.z/c.z:1e9;
   if(l.n){float t0=1e9;for(int i=0;i<l.n;i++){if(l.q[i]->sub)continue;t0=min(t0,dot(l.q[i]->c-o,dir)-l.q[i]->br-l.q[i]->k);}t=max(0.f,t0);
    for(int i=0;i<110&&t<tmax&&t<tg+.02f;i++){float d=mapL(l,o+dir*t,m);if(d<.0022f){hit=true;break;}t+=d*.82f;}
    if(v.ground&&hit&&t>tg)hit=false;
    if(hit){V p=o+dir*t;if((CLIPX>0&&fabsf(p.x)>CLIPX)||(CLIPY>0&&fabsf(p.y)>CLIPY))hit=false;}}
   if(hit){V p=o+dir*t;Lst ln;cullPt(s,p,ln,.05f);int mm;float e=.0035f;
    auto f=[&](V x){int k;return mapL(ln,x,k);};
    V n={f(p+V{e,0,0})-f(p-V{e,0,0}),f(p+V{0,e,0})-f(p-V{0,e,0}),f(p+V{0,0,e})-f(p-V{0,0,e})};n=norm(n);
    if(MATS[m].bump>0){float b=.006f;float h0=matH(m,p,n);V g={matH(m,p+V{b,0,0},n)-h0,matH(m,p+V{0,b,0},n)-h0,matH(m,p+V{0,0,b},n)-h0};g=g*(.011f/b);g=g-n*dot(g,n);n=norm(n-g);}
    if(dot(n,c)<0.02f)n=norm(n+c*(.03f-dot(n,c)));
    Surf u=shadeMat(m,p,n);if(SNOW>0||SAND>0)weather(u,p,n);V col;
    if(u.emis>=1){float fr=max(dot(n,c),0.f);col=u.c*u.emis*(.45f+.75f*fr);col=col+V{1,1,1}*powf(fr,6)*u.emis*.07f;}
    else{float sh=dot(n,L)>0?shadowRay(s,p+n*.012f,L,4.f,9):0;float ao=aoAt(s,p+n*.004f,n,.22f)*(.55f+.45f*aoAt(s,p+n*.004f,n,.06f));if(v.ground)ao*=mixf(.6f,1,sst(0,.35f,p.z+max(n.z,0.f)*.3f));
     float df=max(dot(n,L),0.f)*sh;V amb=mix(V{.10,.085,.09},V{.30,.33,.42},n.z*.5f+.5f)*ao;float f3=max(dot(n,L3),0.f)*.22f*ao;
     V lit=V{1.55,1.36,1.12}*df+amb*.72f+V{.8,.55,.38}*f3;
     float rim=powf(1-max(dot(n,c),0.f),2.5f)*max(dot(n,L2)*.7f+.45f,0.f)*ao;
     V H=norm(L+c);float sp=powf(max(dot(n,H),0.f),u.gloss)*u.spec*sh;V R=n*(2*dot(n,c))-c;
     col=u.c*lit*(1-u.metal*.55f)+u.c*envc(R,zup,L)*(u.metal*1.5f*(.35f+.65f*ao))+mix(V{1,1,1},u.c*1.6f,u.metal)*sp*1.1f+V{.42,.52,.80}*rim*(.32f+.3f*u.metal);
     if(u.emis>0)col=col+u.c*u.emis*(.4f+.6f*max(dot(n,c),0.f));}
    col=col*(v.expo*(u.emis>=1?.40f:.56f));if(u.emis<.3f){float g=dot(col,V{.3,.59,.11});col=mix(V{g,g,g},col,.80f);}auto tm=[](float x){x=max(0.f,x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f));return powf(min(x,1.f),1/2.2f);};
    acc=acc+V{tm(col.x),tm(col.y),tm(col.z)};al+=1;}
   else if(v.ground){V p=o+dir*tg;float d=sqrtf(p.x*p.x+p.y*p.y);if(d<rad+zmax*1.3f){float sh=shadowRay(s,p+V{0,0,.004f},L,10.f,5);float ao=aoAt(s,p,zup,.3f);float a=1-(.52f+.48f*sh)*(.35f+.65f*ao);if(a>.015f)al+=a*.9f;}}
  }
  float N=ss*ss;unsigned char*O=out+(py*v.w+px)*4;float A=al/N;
  // acc holds colour of solid samples only; shadow samples contribute black
  if(A>0){O[0]=clampf(acc.x/al*255,0,255);O[1]=clampf(acc.y/al*255,0,255);O[2]=clampf(acc.z/al*255,0,255);O[3]=clampf(A*255+.5f,0,255);}else O[0]=O[1]=O[2]=O[3]=0;}
}
struct Out{FILE*f;int n=0,w,h,ax,ay;string name;vector<unsigned char>buf;
 Out(string nm,int w,int h,int ax,int ay):w(w),h(h),ax(ax),ay(ay),name(nm){f=fopen(("out/"+nm+".bin").c_str(),"wb");int hd[5]={0,w,h,ax,ay};fwrite(hd,4,5,f);buf.resize(w*h*4);}
 void put(const Scene&s,float yaw,bool ground,int ss=2,float S=90.5097f,float expo=1.f){View v={w,h,ax,ay,S,ss,yaw,ground,expo};render(s,v,buf.data());fwrite(buf.data(),1,buf.size(),f);n++;}
 ~Out(){fseek(f,0,SEEK_SET);fwrite(&n,4,1,f);fclose(f);fprintf(stderr,"%s %d frames\n",name.c_str(),n);}};
