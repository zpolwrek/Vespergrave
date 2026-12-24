#include "core.h"
#include <sys/wait.h>
#define PI 3.14159265f
enum Head{H_FACE,H_HOOD,H_SKULL,H_HELM,H_GREAT,H_GHOUL,H_CROWN,H_BALD,H_HAIR,H_SKHELM,H_MUMMY,H_JACKAL,H_PHARAOH,H_YETI,H_ICEHELM,H_WITCH,H_TITAN,H_TURBAN};
enum Wep{W_NONE,W_SWORD,W_AXE,W_STAFF,W_BOW,W_CLAW,W_SCYTHE,W_GREAT,W_HAMMER,W_MACE,W_LANTERN,W_KHOPESH,W_SPEAR,W_SUNSTAFF,W_ICESTAFF,W_ICEHAMMER,W_ICESWORD};
enum Off{O_NONE,O_SHIELD,O_ORB,O_BOOK,O_KITE};
struct HP{float s=1,bulk=1;int torso=CGREY,arm=CGREY,leg=CGREY,boot=DLEATHER,glove=DLEATHER,skin=SKIN;int head=H_FACE,hoodm=CBLK,eye=-1;int robe=-1;int cape=-1;int wep=W_NONE,off=O_NONE;int paul=-1;bool spikes=false;bool ribs=false;bool plate=false;bool chain=false;int tab=-1;float hunch=0;bool floaty=false;int belt=DLEATHER;bool pouch=false;};
struct Pose{float hz=0,hx=0,pitch=0,yaw=0,roll=0,hp=0,hy=0;V fL={0,0,0},fR={0,0,0};V hR={.12,.10,-.30},hL={.12,-.10,-.30};V wd={.8,0,.6};float sway=0;float fall=0,sink=0;float cast=0;};
static V ik(V a,V&c,float l1,float l2,V hint){V d=c-a;float L=len(d);float mx=(l1+l2)*.995f;if(L>mx){d=d*(mx/L);c=a+d;L=mx;}V u=norm(d);float x=(l1*l1-l2*l2+L*L)/(2*L);float h=sqrtf(max(l1*l1-x*x,0.f));V n=hint-u*dot(hint,u);n=norm(n);return a+u*x+n*h;}
static void horn(Scene&S,V a,V d,V up,float l,float r,int m){V p=a;for(int i=0;i<5;i++){V q=p+norm(d)*(l/5);S.cap(p,q,r*(1-i*.19f),r*(1-(i+1)*.19f),m,.01f);p=q;d=d+up*.42f;}}
static void weapon(Scene&S,int w,V h,V d,V flat,float s){d=norm(d);M3 F=frameZ(d,flat);auto P=[&](float x,float y,float z){return h+F.x*x*s+F.y*y*s+F.z*z*s;};
 switch(w){case W_SWORD:case W_GREAT:{float L=w==W_GREAT?.86f:.56f,W=w==W_GREAT?.062f:.036f;S.cap(P(0,0,-.10),P(0,0,.05),.017*s,.017*s,DLEATHER);S.sph(P(0,0,-.115),.027*s,GOLD);S.box(P(0,0,.06),V{(W+.075f)*s,.016f*s,.018f*s},GOLD,.006*s,F);
   S.box(P(0,0,.07+L/2),V{W*s,.011f*s,L/2*s},STEEL,.004*s,F,.28f);S.box(P(0,0,.07+L*.42f),V{W*.28f*s,.0145f*s,L*.36f*s},DSTEEL,.004*s,F,.2f);
   S.cone(P(0,0,.07+L-.01),P(0,0,.07+L+.07),W*.62f*s,.002,STEEL);if(w==W_GREAT){S.sph(P(0,0,.06),.03*s,E_RED);}break;}
 case W_AXE:{S.cap(P(0,0,-.2),P(0,0,.44),.017*s,.016*s,DWOOD);for(int k=-1;k<=1;k+=2){S.ell(P(k*.10,0,.36),V{.085f*s,.014f*s,.125f*s},STEEL,0,F);}S.box(P(0,0,.36),V{.045f*s,.024f*s,.05f*s},DSTEEL,.006*s,F);S.cone(P(0,0,.42),P(0,0,.54),.018*s,.002,STEEL);break;}
 case W_HAMMER:{S.cap(P(0,0,-.16),P(0,0,.30),.017*s,.016*s,DWOOD);S.box(P(0,0,.31),V{.105f*s,.05f*s,.05f*s},DSTEEL,.012*s,F);break;}
 case W_KHOPESH:{S.cap(P(0,0,-.12),P(0,0,.18),.018*s,.016*s,DWOOD);S.sph(P(0,0,-.13),.026*s,GOLD);V p=P(0,0,.18);for(int i=0;i<8;i++){float a=-.75f+i*.34f;V q=p+(F.z*cosf(a)+F.x*sinf(a))*(.075f*s);S.box((p+q)*.5f,V{.034f*s,.010f*s,.045f*s},GOLD,.003*s,frameZ(q-p,F.x));p=q;}break;}
 case W_SPEAR:{S.cap(P(0,0,-.62),P(0,0,.66),.015*s,.015*s,DWOOD);S.cone(P(0,0,.64),P(0,0,.94),.05*s,.002,STEEL);S.cone(P(0,0,.64),P(0,0,.56),.05*s,.015*s,GOLD);break;}
 case W_SUNSTAFF:{S.cap(P(0,0,-.5),P(0,0,.52),.018*s,.018*s,GOLD);S.tor(P(0,0,.66),.105*s,.020*s,GOLD,mmul(F,rotX(PI/2)));S.ell(P(0,0,.66),V{.085f*s,.030f*s,.085f*s},E_SUN,0,F);for(int i=0;i<8;i++){float a=i*PI/4;S.cone(P(cosf(a)*.115,0,.66+sinf(a)*.115),P(cosf(a)*.19,0,.66+sinf(a)*.19),.016*s,.002,GOLD);}break;}
 case W_ICESTAFF:{S.cap(P(0,0,-.46),P(0,0,.46),.017*s,.020*s,DWOOD);for(int i=0;i<5;i++){float a=i*1.257f;S.cone(P(0,0,.44),P(cosf(a)*.11,sinf(a)*.11,.66+.05*(i&1)),.035*s,.002,E_ICE);}S.cone(P(0,0,.44),P(0,0,.80),.045*s,.002,E_ICE);break;}
 case W_ICEHAMMER:{S.cap(P(0,0,-.30),P(0,0,.60),.026*s,.024*s,DWOOD);S.box(P(0,0,.62),V{.20f*s,.11f*s,.11f*s},ICE,.02*s,F);S.ns(.012*s,8);for(int k=-1;k<=1;k+=2)for(int i=0;i<3;i++)S.cone(P(k*.16,(i-1)*.06,.62),P(k*.33,(i-1)*.10,.62+(i-1)*.03),.045*s,.002,ICE);S.cone(P(0,0,.70),P(0,0,.90),.05*s,.002,E_ICE);break;}
 case W_ICESWORD:{S.cap(P(0,0,-.10),P(0,0,.05),.017*s,.017*s,DLEATHER);S.box(P(0,0,.06),V{.10f*s,.018f*s,.018f*s},DSTEEL,.006*s,F);S.box(P(0,0,.36),V{.045f*s,.014f*s,.30f*s},ICE,.004*s,F,.35f);S.ns(.006,12);S.cone(P(0,0,.62),P(0,0,.76),.03*s,.002,E_ICE);break;}
 case W_MACE:{S.cap(P(0,0,-.10),P(0,0,.38),.016*s,.015*s,DWOOD);S.sph(P(0,0,.42),.06*s,DSTEEL);for(int i=0;i<6;i++){float a=i*PI/3;S.box(P(cosf(a)*.065,sinf(a)*.065,.42),V{.03f*s,.007f*s,.05f*s},STEEL,.003*s,mmul(F,rotZ(a)));}break;}
 case W_STAFF:{S.cap(P(0,0,-.46),P(0,0,.46),.017*s,.021*s,DWOOD);S.ns(.006,20);for(int i=0;i<3;i++){float a=i*2.094f;S.cap(P(0,0,.42),P(cosf(a)*.075,sinf(a)*.075,.53),.014*s,.012*s,DWOOD,.01);S.cap(P(cosf(a)*.075,sinf(a)*.075,.53),P(cosf(a)*.03,sinf(a)*.03,.63),.012*s,.004*s,DWOOD,.01);}S.sph(P(0,0,.535),.044*s,E_PURP);break;}
 case W_SCYTHE:{S.cap(P(0,0,-.5),P(0,0,.55),.016*s,.018*s,DWOOD);V p=P(0,0,.52);for(int i=0;i<6;i++){float a=i*.24f;V q=p+(F.x*cosf(a)-F.z*sinf(a))*(.095f*s);S.cap(p,q,(.034-.005*i)*s,(.029-.005*i)*s,STEEL);p=q;}break;}
 case W_BOW:{V pr=P(0,0,0);for(int k=-1;k<=1;k+=2){V a=pr;for(int i=0;i<4;i++){float t=(i+1)/4.f;V b=P(-.16f*t*t+(.0f),0,k*.40f*t);S.cap(a,b,(.017-.002*i)*s,(.015-.002*i)*s,DWOOD);a=b;}}S.cap(P(-.16,0,-.4),P(-.16,0,.4),.004*s,.004*s,PARCH);break;}
 case W_LANTERN:{S.cap(h,h+V{0,0,-.10f},.006,.006,DSTEEL);S.cone(h+V{0,0,-.24f},h+V{0,0,-.12f},.05,.04,E_FIRE);S.cone(h+V{0,0,-.12f},h+V{0,0,-.08f},.062,.012,DSTEEL);S.cone(h+V{0,0,-.26f},h+V{0,0,-.235f},.06,.06,DSTEEL);for(int i=0;i<4;i++){float a=i*PI/2;S.cap(h+V{cosf(a)*.053f,sinf(a)*.053f,-.24f},h+V{cosf(a)*.045f,sinf(a)*.045f,-.12f},.006,.006,DSTEEL);}break;}}
}
static Scene human(const HP&H,const Pose&P){Scene S;float B=H.bulk;
 float hipz=.62f+P.hz;V hip={P.hx,0,hipz};M3 T=mmul(rotZ(P.yaw),mmul(rotY(P.pitch+H.hunch),rotX(P.roll)));auto C=[&](float x,float y,float z){return hip+mul(T,V{x,y,z});};
 M3 Hd=mmul(T,mmul(rotZ(P.hy),rotY(P.hp-H.hunch*.8f)));V hc=C(.02f,0,.565f)+mul(Hd,V{.02f,0,.07f});auto Q=[&](float x,float y,float z){return hc+mul(Hd,V{x,y,z});};
 bool sk=H.ribs;
 // head first (uses subtractive prims)
 switch(H.head){
  case H_SKULL:case H_SKHELM:S.ell(Q(-.005,0,.02),V{.098,.083,.088},BONE,0,Hd);S.box(Q(.045,0,-.055),V{.042,.047,.032},BONE,.015,Hd,-.15,.03);S.sph(Q(.092,.034,.008),.026,BLACK);S.subl();S.sph(Q(.092,-.034,.008),.026,BLACK);S.subl();S.sph(Q(.102,0,-.03),.012,BLACK);S.subl();
   S.sph(Q(.066,.034,.008),.022,BLACK);S.sph(Q(.066,-.034,.008),.022,BLACK);S.sph(Q(.083,.034,.008),.0105,H.eye<0?E_RED:H.eye);S.sph(Q(.083,-.034,.008),.0105,H.eye<0?E_RED:H.eye);for(int i=-2;i<=2;i++)S.box(Q(.086,i*.014,-.052),V{.004,.0045,.012},BONE,.002,Hd);
   if(H.head==H_SKHELM){S.ell(Q(-.015,0,.06),V{.108,.097,.078},DSTEEL,0,Hd);S.tor(Q(-.012,0,.035),.098,.013,RUST,Hd);S.cone(Q(-.02,0,.12),Q(-.02,0,.19),.02,.003,RUST);}break;
  case H_HOOD:S.ell(Q(-.012,0,.012),V{.122,.108,.130},H.hoodm,0,Hd);S.cone(Q(-.05,0,.10),Q(-.13,0,.13),.055,.01,H.hoodm,.05);S.ell(Q(.085,0,-.005),V{.085,.068,.092},BLACK,0,Hd);S.subl();S.ell(Q(.015,0,-.005),V{.075,.07,.088},BLACK,0,Hd);
   if(H.eye>=0){S.sph(Q(.082,.028,.012),.0105,H.eye);S.sph(Q(.082,-.028,.012),.0105,H.eye);}else{S.ell(Q(.03,0,-.02),V{.062,.055,.07},H.skin,0,Hd);S.sph(Q(.088,0,-.02),.014,H.skin,.02);}S.cone(C(0,0,.42),C(0,0,.56),.15*B,.085,H.hoodm,.05,.06,5);break;
  case H_HELM:S.ell(Q(-.005,0,.015),V{.102,.092,.108},STEEL,0,Hd);S.box(Q(.03,0,-.055),V{.072,.082,.055},STEEL,.02,Hd,-.05,.03);S.box(Q(.10,0,.018),V{.03,.066,.010},BLACK,.003,Hd);S.box(Q(.10,0,-.045),V{.022,.006,.045},BLACK,.002,Hd);S.box(Q(-.01,0,.10),V{.095,.009,.032},GOLD,.004,Hd);
   for(int k=-1;k<=1;k+=2)S.cone(Q(-.02,k*.092,.03),Q(-.05,k*.13,.15),.024,.003,GOLD);break;
  case H_GREAT:S.cone(Q(0,0,-.10),Q(0,0,.10),.098,.104,DSTEEL);S.ell(Q(0,0,.10),V{.104,.104,.045},DSTEEL,0,Hd);S.box(Q(.09,0,.03),V{.022,.075,.011},BLACK,.002,Hd);S.sph(Q(.098,.032,.03),.011,H.eye);S.sph(Q(.098,-.032,.03),.011,H.eye);S.box(Q(.095,0,-.02),V{.014,.011,.09},GOLD,.003,Hd);
   horn(S,Q(0,.09,.08),mul(Hd,V{0,1,.15}),mul(Hd,V{.15,0,1}),.27,.034,BONE);horn(S,Q(0,-.09,.08),mul(Hd,V{0,-1,.15}),mul(Hd,V{.15,0,1}),.27,.034,BONE);break;
  case H_CROWN:S.ell(Q(-.005,0,.02),V{.098,.083,.092},BONE,0,Hd);S.box(Q(.045,0,-.06),V{.042,.047,.036},BONE,.015,Hd,-.15,.03);S.sph(Q(.092,.034,.008),.027,BLACK);S.subl();S.sph(Q(.092,-.034,.008),.027,BLACK);S.subl();S.sph(Q(.078,.034,.008),.017,E_FIRE);S.sph(Q(.078,-.034,.008),.017,E_FIRE);
   S.tor(Q(-.01,0,.07),.09,.017,GOLD,Hd);for(int i=0;i<8;i++){float a=i*PI/4;float l=(i%2)?.09:.16;S.cone(Q(-.01+cosf(a)*.09,sinf(a)*.09,.07),Q(-.01+cosf(a)*.115,sinf(a)*.115,.07+l),.017,.003,GOLD);}S.sph(Q(.086,0,.075),.015,RUBY);
   horn(S,Q(-.02,.08,.06),mul(Hd,V{-.3,1,.0}),mul(Hd,V{.2,0,1}),.36,.036,CHITIN);horn(S,Q(-.02,-.08,.06),mul(Hd,V{-.3,-1,.0}),mul(Hd,V{.2,0,1}),.36,.036,CHITIN);break;
  case H_GHOUL:S.ell(Q(0,0,.01),V{.10,.078,.088},GHOUL,0,Hd);S.ns(.006,22);S.ell(Q(.055,0,-.055),V{.055,.05,.04},GHOUL,.03,Hd);S.ell(Q(.095,0,-.045),V{.034,.034,.028},BLACK,0,Hd);S.subl();S.sph(Q(.06,0,-.045),.034,FLESH);S.sph(Q(.092,.032,.02),.0125,E_GREEN);S.sph(Q(.092,-.032,.02),.0125,E_GREEN);for(int i=-2;i<=2;i++)S.cone(Q(.096,i*.012,-.022),Q(.10,i*.012,-.05),.005,.001,BONE);
   for(int k=-1;k<=1;k+=2)S.cone(Q(-.01,k*.07,.02),Q(-.06,k*.12,.07),.022,.002,GHOUL,.02);break;
  case H_MUMMY:S.ell(Q(0,0,.01),V{.094,.080,.102},WRAP,0,Hd);S.ns(.005,18);S.ell(Q(.035,0,-.05),V{.055,.052,.045},WRAP,.03,Hd);S.box(Q(.085,0,.018),V{.02,.052,.016},BLACK,.006,Hd);S.sph(Q(.092,.028,.018),.0105,H.eye<0?E_GREEN:H.eye);S.sph(Q(.092,-.028,.018),.0105,H.eye<0?E_GREEN:H.eye);S.cap(Q(-.08,.02,.0),Q(-.14,.05,-.16),.016,.010,WRAP,.02);break;
  case H_JACKAL:S.ell(Q(0,0,.015),V{.092,.078,.09},CHITIN,0,Hd);S.cone(Q(.05,0,-.005),Q(.20,0,-.035),.052,.024,CHITIN,.03);S.sph(Q(.205,0,-.030),.018,BLACK);S.sph(Q(.075,.040,.030),.0125,H.eye<0?E_SUN:H.eye);S.sph(Q(.075,-.040,.030),.0125,H.eye<0?E_SUN:H.eye);for(int k=-1;k<=1;k+=2){S.cone(Q(-.02,k*.045,.07),Q(-.03,k*.075,.27),.038,.004,CHITIN,.02);S.cone(Q(-.005,k*.047,.09),Q(-.015,k*.074,.23),.018,.003,GOLD);S.ell(Q(-.04,k*.085,-.08),V{.05,.030,.13},LAPIS,0,Hd);S.box(Q(-.025,k*.098,-.17),V{.045,.022,.018},GOLD,.004,Hd);}S.tor(Q(-.01,0,.045),.092,.013,GOLD,Hd);break;
  case H_PHARAOH:S.ell(Q(0,0,.01),V{.092,.078,.10},WRAP,0,Hd);S.ell(Q(.035,0,-.05),V{.052,.05,.044},WRAP,.03,Hd);S.sph(Q(.080,.032,.016),.024,BLACK);S.sph(Q(.080,-.032,.016),.024,BLACK);S.sph(Q(.090,.032,.016),.014,E_SUN);S.sph(Q(.090,-.032,.016),.014,E_SUN);S.box(Q(.075,0,-.055),V{.02,.028,.006},BLACK,.002,Hd);
   S.ell(Q(-.03,0,.045),V{.108,.105,.095},LAPIS,0,Hd);S.tor(Q(.0,0,.055),.100,.016,GOLD,Hd);for(int k=-1;k<=1;k+=2){S.ell(Q(-.03,k*.115,-.05),V{.055,.040,.14},LAPIS,.02,Hd);for(int i=0;i<4;i++)S.tor(Q(-.03,k*.118,.02-i*.05),.046,.008,GOLD,Hd);S.box(Q(.03,k*.105,-.21),V{.030,.035,.10},LAPIS,.01,Hd);S.box(Q(.03,k*.105,-.30),V{.034,.04,.014},GOLD,.004,Hd);}
   S.cone(Q(-.02,0,.10),Q(-.035,0,.33),.075,.035,CWHITE);S.sph(Q(-.035,0,.35),.042,CWHITE,.02);S.cone(Q(-.02,0,.09),Q(-.02,0,.17),.095,.10,GOLD);S.cap(Q(.10,0,.07),Q(.115,0,.14),.013,.016,GOLD,.01);S.sph(Q(.118,0,.155),.018,RUBY);S.cone(Q(.085,0,-.09),Q(.10,0,-.20),.016,.022,GOLD);break;
  case H_YETI:S.ell(Q(-.01,0,.02),V{.115,.105,.115},WFUR,0,Hd);S.ns(.014,16);S.ell(Q(.055,0,-.01),V{.062,.066,.070},H.skin,.02,Hd);S.ell(Q(.085,0,-.055),V{.045,.05,.035},H.skin,.02,Hd);S.ell(Q(.115,0,-.060),V{.022,.034,.016},BLACK,0,Hd);for(int i=-1;i<=1;i+=2){S.cone(Q(.112,i*.022,-.075),Q(.125,i*.024,-.030),.010,.001,BONE);S.sph(Q(.108,i*.034,.018),.013,H.eye<0?E_BLUE:H.eye);}S.box(Q(.095,0,.045),V{.03,.06,.012},WFUR,.008,Hd);
   horn(S,Q(-.01,.085,.05),mul(Hd,V{.0,1,-.1}),mul(Hd,V{.45,0,.5}),.26,.034,BONE);horn(S,Q(-.01,-.085,.05),mul(Hd,V{.0,-1,-.1}),mul(Hd,V{.45,0,.5}),.26,.034,BONE);break;
  case H_ICEHELM:S.ell(Q(-.005,0,.02),V{.098,.083,.088},BONE,0,Hd);S.box(Q(.045,0,-.055),V{.042,.047,.032},BONE,.015,Hd,-.15,.03);S.sph(Q(.080,.034,.008),.023,BLACK);S.sph(Q(.080,-.034,.008),.023,BLACK);S.sph(Q(.092,.034,.008),.0125,E_BLUE);S.sph(Q(.092,-.034,.008),.0125,E_BLUE);S.ell(Q(-.015,0,.055),V{.112,.100,.085},ICE,0,Hd);for(int i=0;i<5;i++){float a=(i-2)*.6f;S.cone(Q(-.02,sinf(a)*.08,.10),Q(-.05,sinf(a)*.17,.24+.05*cosf(a*2)),.026,.002,E_ICE);}for(int i=-2;i<=2;i++)S.cone(Q(.07,i*.022,-.075),Q(.075,i*.026,-.16-.02*(i&1)),.010,.001,ICE);break;
  case H_WITCH:S.ell(Q(-.012,0,.012),V{.120,.106,.128},H.hoodm,0,Hd);S.ell(Q(.085,0,-.005),V{.085,.066,.090},BLACK,0,Hd);S.subl();S.ell(Q(.028,0,-.012),V{.062,.056,.074},ISTONE,0,Hd);S.sph(Q(.084,.026,.010),.011,E_BLUE);S.sph(Q(.084,-.026,.010),.011,E_BLUE);S.cone(C(0,0,.42),C(0,0,.56),.15*B,.085,WFUR,.05,.10,7);S.ns(.012,18);for(int i=0;i<7;i++){float a=(i-3)*.42f;S.cone(Q(.02+.05*cosf(a),sinf(a)*.10,.09),Q(.01+.05*cosf(a),sinf(a)*.17,.27-.03*abs(i-3)),.018,.001,E_ICE);}break;
  case H_TITAN:S.ell(Q(0,0,.01),V{.096,.084,.100},ISTONE,0,Hd);S.box(Q(.082,0,.040),V{.022,.062,.014},ISTONE,.008,Hd,0,.02);S.sph(Q(.086,.034,.014),.016,E_BLUE);S.sph(Q(.086,-.034,.014),.016,E_BLUE);S.cone(Q(.092,0,.02),Q(.115,0,-.02),.010,.016,ISTONE,.01);for(int i=-4;i<=4;i++)S.cone(Q(.062-.006*abs(i),i*.019,-.045),Q(.095-.012*abs(i),i*.026,-.26+.022*abs(i)),.022,.002,i&1?ICE:SNOWM,.008);
   S.tor(Q(-.005,0,.065),.095,.018,ICE,Hd);for(int i=0;i<10;i++){float a=i*PI/5;float l=(i&1)?.12:.23;S.cone(Q(cosf(a)*.09,sinf(a)*.09,.07),Q(cosf(a)*.125,sinf(a)*.125,.07+l),.024,.002,E_ICE);}horn(S,Q(-.02,.085,.05),mul(Hd,V{-.2,1,.1}),mul(Hd,V{.15,0,1}),.34,.040,ICE);horn(S,Q(-.02,-.085,.05),mul(Hd,V{-.2,-1,.1}),mul(Hd,V{.15,0,1}),.34,.040,ICE);break;
  case H_TURBAN:S.ell(Q(0,0,.01),V{.09,.076,.098},H.skin,0,Hd);S.ell(Q(.035,0,-.05),V{.052,.05,.042},H.skin,.03,Hd);S.cone(Q(.085,0,.022),Q(.107,0,-.018),.008,.014,H.skin,.012);S.sph(Q(.082,.031,.016),.0095,BLACK);S.sph(Q(.082,-.031,.016),.0095,BLACK);S.ell(Q(-.012,0,.075),V{.108,.100,.062},H.hoodm,0,Hd);for(int i=0;i<3;i++)S.tor(Q(-.012,0,.05+i*.022),.090-.012*i,.022,H.hoodm,mmul(Hd,rotY(.22f*(i-1))));S.sph(Q(.09,0,.085),.017,RUBY);S.cone(C(0,0,.42),C(0,0,.55),.14*B,.08,H.hoodm,.05,.08,6);break;
  default:S.ell(Q(0,0,.01),V{.09,.076,.098},H.skin,0,Hd);S.ell(Q(.035,0,-.05),V{.052,.05,.042},H.skin,.03,Hd);S.cone(Q(.085,0,.022),Q(.107,0,-.018),.008,.014,H.skin,.012);S.sph(Q(.082,.031,.016),.0095,BLACK);S.sph(Q(.082,-.031,.016),.0095,BLACK);S.box(Q(.086,0,.034),V{.008,.046,.005},HAIR,.002,Hd);
   if(H.head==H_HAIR||H.head==H_FACE){S.ell(Q(-.022,0,.035),V{.093,.086,.092},HAIR,0,Hd);S.ns(.008,24);S.ell(Q(-.055,0,-.04),V{.055,.078,.10},HAIR,.03,Hd);S.ns(.008,24);}
   if(H.head==H_BALD){S.ell(Q(.05,0,-.085),V{.05,.055,.075},HAIR,.02,Hd);S.ns(.01,24);}break;}
 S.cap(C(0,0,.47),C(.02,0,.58),.045*(sk?.6:1),.043*(sk?.6:1),sk?BONE:H.head==H_GHOUL?GHOUL:H.head==H_JACKAL?CHITIN:H.head==H_PHARAOH||H.head==H_MUMMY?WRAP:H.skin,.02);
 // torso
 if(sk){S.cap(C(-.03,0,0),C(-.03,0,.5),.028,.026,BONE);S.ns(.008,30);S.ell(C(0,0,.02),V{.07,.115,.05},BONE,.02,T);S.ell(C(.05,0,.0),V{.05,.05,.05},BLACK);S.subl();
  for(int i=0;i<5;i++){float z=.20+i*.062;float w=.115+.014*sinf(i*.9);M3 R=mmul(T,rotY(.22));Prim&q=S.tor(C(.015,0,z),w,.0135,BONE,R);q.h={0,0,0};}
  S.cap(C(.115,0,.22),C(.105,0,.47),.014,.02,BONE);S.cap(C(.03,-.17,.485),C(.03,.17,.485),.018,.018,BONE);
  S.cone(C(0,0,-.015),C(0,0,.05),.125,.10,H.belt);S.box(C(.09,0,-.10),V{.012,.06,.12},H.tab<0?CRED:H.tab,.006,T,-.1);S.ns(.008,16);S.box(C(-.09,0,-.10),V{.012,.07,.13},H.tab<0?CRED:H.tab,.006,T,-.1);S.ns(.008,16);}
 else{S.ell(C(0,0,.05),V{.105*B,.13*B,.12},H.torso,.05,T);S.ell(C(0,0,.22),V{.10*B,.128*B,.16},H.torso,.06,T);S.ell(C(.005,0,.37),V{.122*B,.178*B,.135},H.torso,.07,T);
  if(H.plate){S.ell(C(.03,0,.36),V{.125*B,.165*B,.135},H.torso,.01,T);S.box(C(.145*B,0,.35),V{.012,.008,.10},H.torso,.004,T);for(int i=0;i<3;i++)S.cone(C(0,0,.12-i*.055),C(0,0,.17-i*.055),(.135+.012*i)*B,(.122+.012*i)*B,H.torso);}
  if(H.chain){S.cone(C(0,0,-.13),C(0,0,.08),.165*B,.125*B,CHAIN,0,.05,7);}
  S.cone(C(0,0,.035),C(0,0,.085),.137*B,.132*B,H.belt);if(H.belt!=WFUR&&H.belt!=WRAP)S.box(C(.135*B,0,.06),V{.012,.026,.024},GOLD,.005,T);
  if(H.pouch){S.ell(C(.05,.14*B,.02),V{.04,.035,.045},LEATHER,0,T);S.ell(C(.06,-.14*B,.02),V{.035,.03,.04},LEATHER,0,T);}
  if(H.tab>=0){S.box(C(.13*B,0,-.13),V{.010,.075,.19},H.tab,.006,mmul(T,rotY(-.12f+P.sway*.3f)),-.12);S.ns(.007,14);S.box(C(-.13*B,0,-.13),V{.010,.085,.19},H.tab,.006,mmul(T,rotY(.12f+P.sway*.3f)),-.12);S.ns(.007,14);}}
 // legs
 float ly=.085*B;for(int k=-1;k<=1;k+=2){V f=k>0?P.fR:P.fL;V a=C(0,k*ly,-.01);V an={P.hx*.0f+f.x-.01f,k*(ly+.02f),.075f+f.z};
  if(H.robe>=0){if(!H.floaty)S.ell(an+V{.06,0,-.032},V{.09,.045,.040},H.boot);continue;}V kn=ik(a,an,.285,.285,V{1,k*.12f,.1f});
  if(sk){S.cap(a,kn,.026,.021,BONE);S.sph(kn,.032,BONE,.01);S.cap(kn,an,.022,.017,BONE);S.ell(an+V{.045,0,-.045},V{.085,.036,.024},BONE);}
  else{S.cap(a,kn,.078*B,.056*B,H.leg,.02);S.cap(kn,an,.055*B,.042*B,H.leg,.01);V m2=mix(kn,an,.32);S.cap(m2,an,.058*B,.048*B,H.boot);S.tor(m2,.052*B,.013,H.boot);S.ell(an+V{.055,0,-.032},V{.098*min(B,1.2f),.045*B,.040},H.boot,.03);
   if(H.plate){S.ell(kn+V{.03,0,0},V{.045,.05,.055},H.torso);S.cap(mix(a,kn,.3)+V{.02,0,0},mix(a,kn,.85)+V{.018,0,0},.075*B,.058*B,H.torso);}}}
 if(H.robe>=0){float hem=H.floaty?.10f:.035f;V b={P.hx-.02f+P.sway*.12f,0,hem};float sp=max(fabsf(P.fL.x-P.fR.x)*.22f,0.f);S.cone(C(0,0,.10),b,.125*B,(.235f+sp)*B,H.robe,.05,.11,7);if(H.floaty)S.ns(.03,9);S.cone(mix(b,C(0,0,.1),.08),b,(.232f+sp)*B,(.242f+sp)*B,H.belt==DLEATHER?H.robe:H.belt,0,.11,7);}
 // arms
 V hands[2];for(int k=-1;k<=1;k+=2){V sh=C(.005,k*.185f*B,.44f);V ho=k>0?P.hR:P.hL;V hn=sh+mul(T,V{ho.x,ho.y,ho.z});V el=ik(sh,hn,.205,.215,norm(mul(T,V{-.7f,k*.7f,-.5f})));hands[(k+1)/2]=hn;
  if(sk){S.sph(sh,.034,BONE);S.cap(sh,el,.021,.018,BONE);S.sph(el,.025,BONE,.01);S.cap(el,hn,.018,.015,BONE);S.sph(hn,.032,BONE,.01);}
  else{float r=H.head==H_GHOUL?.75f:1.f;S.cap(sh,el,.062*B*r,.047*B*r,H.arm,.03);S.cap(el,hn,.048*B*r,.036*B*r,H.robe>=0?H.arm:H.arm,.01);if(H.robe>=0)S.cone(mix(el,hn,.25),mix(el,hn,.92),.045,.078,H.robe,.02,.08,4);else{V m=mix(el,hn,.35);S.cap(m,mix(el,hn,.9),.052*B*r,.043*B*r,H.glove);}
   S.sph(hn,.043*min(B,1.2f),H.head==H_GHOUL?GHOUL:H.glove,.01);if(H.plate)S.ell(el,V{.052*B,.052*B,.052*B},H.torso);}
  if(H.wep==W_CLAW){V fw=norm(hn-el);V sd_=norm(cross(fw,V{0,0,1}));for(int j=-1;j<=1;j++)S.cone(hn+sd_*(j*.022f),hn+fw*.13f+sd_*(j*.045f)+V{0,0,-.03f},.013,.001,H.head==H_GHOUL?BONE:CHITIN,.01);}
  if(H.paul>=0){V o=C(-.005,k*.215f*B,.475f);S.ell(o,V{.098*B,.098*B,.072*B},H.paul,0,mmul(T,rotX(-k*.35f)));S.ell(o+mul(T,V{0,k*.022f,-.05f}),V{.090*B,.085*B,.055*B},H.paul,0,mmul(T,rotX(-k*.5f)));S.tor(o+mul(T,V{0,0,.0f}),.088*B,.010,GOLD,mmul(T,rotX(-k*.35f)));
   if(H.spikes)for(int j=0;j<3;j++)S.cone(o+mul(T,V{(j-1)*.05f,k*.03f,.045f}),o+mul(T,V{(j-1)*.09f,k*.10f,.16f}),.022,.002,BONE);}}
 V hR=hands[1],hL=hands[0];V wd=mul(rotZ(P.yaw*.5f),P.wd);
 if(H.wep==W_BOW)weapon(S,W_BOW,hL,V{.0,.15,1},V{1,0,0},1);else if(H.wep!=W_NONE&&H.wep!=W_CLAW)weapon(S,H.wep,hR,wd,H.wep==W_SWORD||H.wep==W_GREAT||H.wep==W_AXE||H.wep==W_KHOPESH||H.wep==W_ICESWORD||H.wep==W_ICEHAMMER?cross(norm(wd),V{0,1,0.001}):V{1,0,0},1);
 if(H.off==O_SHIELD||H.off==O_KITE){V c=hL+mul(T,V{.03,-.055,.02});M3 R=mmul(T,mmul(rotZ(-.9f),rotY(PI/2)));if(H.off==O_SHIELD){S.ell(c,V{.17,.17,.028},DWOOD,0,R);S.tor(c,.165,.014,DSTEEL,R);S.ell(c+mul(R,V{0,0,.02}),V{.05,.05,.04},DSTEEL,0,R);}
  else{S.ell(c+V{0,0,-.03f},V{.25,.155,.035},DSTEEL,0,R);S.box(c+mul(R,V{.02,0,.03}),V{.16,.014,.012},GOLD,.004,R);S.box(c+mul(R,V{-.06,0,.03}),V{.014,.09,.012},GOLD,.004,R);}}
 if(H.off==O_ORB)S.sph(hL+V{0,0,.08},.045,E_PURP);
 if(H.off==O_BOOK){S.box(hL+V{.02,0,.04},V{.07,.09,.022},CRED,.006,rotY(-.4));S.box(hL+V{.022,0,.045},V{.062,.083,.018},PARCH,.004,rotY(-.4));}
 if(H.cape>=0){for(int i=-3;i<=3;i++){float y=i*.052f*B;V p=C(-.10f*B,y*.85f,.47f);V e={P.hx-.21f*B-fabsf(P.sway)*.10f-.03f*cosf(i*2.1f),y*1.75f+P.sway*.05f*sinf(i*1.3f),max(hipz-.50f+.018f*((i*i*7)%5),.05f)};V md=mix(p,e,.5)+V{-.045f*B-.02f*(i&1),0,0};S.cap(p,md,.034,.042,H.cape,.055);S.cap(md,e,.042,.036,H.cape,.055);S.ns(.007,13);}
  S.cap(C(.03,-.13*B,.49),C(.03,.13*B,.49),.045,.045,H.cape,.05);}
 return S;}
static void toppled(Scene&S,float t,bool back){ // death: topple over then settle
 float a=(back?-1.f:1.f)*PI*.5f*t*t;S.xf(rotY(a),V{(back?.30f:-.30f)*t,0,.10f*t});}
typedef function<Scene(string,float)> Builder;
static float lerpk(const vector<float>&k,float t){float x=t*(k.size()-1);int i=min((int)x,(int)k.size()-2);float f=x-i;return mixf(k[i],k[i+1],f);}
static V lerpk(const vector<V>&k,float t){float x=t*(k.size()-1);int i=min((int)x,(int)k.size()-2);return mix(k[i],k[i+1],x-i);}
struct Style{float stride=.21,lift=.10,crouch=.02;V hR={.10,.09,-.27},hL={.10,-.09,-.30};V wd={.75,.15,.65};int atk=0;float lean=.08;};
static Pose poseFor(const HP&H,const Style&K,string an,float t){Pose P;P.hR=K.hR;P.hL=K.hL;P.wd=K.wd;P.hz=-K.crouch;P.fL={.05,0,0};P.fR={-.05,0,0};P.yaw=.12;P.hy=-.12;
 if(an=="idle"){float s=sinf(t*2*PI);P.hz+=-.006f*(1-s);P.pitch=.02f+.012f*s;P.hR.z+=.010f*s;P.hL.z+=.010f*s;P.sway=.10f*s;if(H.floaty){P.hz+=.05f+.03f*s;}}
 if(an=="walk"){float f=t*2*PI;P.yaw=sinf(f)*-.16f;P.hy=-P.yaw;P.pitch=K.lean;P.fL={sinf(f)*K.stride,0,max(cosf(f),0.f)*K.lift};P.fR={-sinf(f)*K.stride,0,max(-cosf(f),0.f)*K.lift};P.hz=-K.crouch-.018f+.02f*fabsf(cosf(f));P.hR.x+=sinf(f)*.10f;P.hL.x-=sinf(f)*.12f;P.sway=.55f+.3f*sinf(2*f);P.roll=.03f*sinf(f);if(H.floaty){P.hz+=.05f+.03f*sinf(f);P.pitch=.22f;}}
 if(an=="attack"){if(K.atk==0){ // overhead/diagonal slash
   P.hR=lerpk(vector<V>{{.08,.14,-.05},{-.10,.14,.22},{-.12,.12,.30},{.24,.10,.20},{.36,-.06,-.12},{.28,-.22,-.24},{.18,.0,-.26}},t);P.wd=lerpk(vector<V>{{.4,.3,.9},{-.5,.45,.8},{-.8,.4,.45},{.55,.3,.75},{.95,-.25,-.15},{.45,-.85,-.35},{.75,-.1,.5}},t);
   P.yaw=lerpk(vector<float>{.2,.5,.6,.05,-.45,-.5,-.1},t);P.hy=-P.yaw*.8f;P.pitch=lerpk(vector<float>{.0,-.08,-.10,.12,.28,.24,.08},t);P.fL={.13,0,0};P.fR={-.13,0,0};P.hx=lerpk(vector<float>{0,-.03,-.03,.03,.07,.06,.02},t);P.hz-=.04;P.hL=lerpk(vector<V>{{.15,-.08,-.2},{.24,-.05,-.08},{.24,-.05,-.05},{.1,-.12,-.2},{-.05,-.15,-.25},{-.05,-.15,-.25},{.08,-.1,-.3}},t);}
  if(K.atk==1){ // cast staff thrust
   P.hR=lerpk(vector<V>{{.12,.12,-.2},{.05,.16,.05},{.05,.16,.14},{.30,.08,.10},{.34,.06,.05},{.28,.06,-.04},{.15,.10,-.2}},t);P.wd=lerpk(vector<V>{{.1,.1,1},{-.2,.1,1},{-.3,.1,1},{.35,0,1},{.45,0,1},{.3,0,1},{.1,0,1}},t);P.hL=lerpk(vector<V>{{.1,-.1,-.25},{-.02,-.12,-.05},{-.05,-.12,.05},{.30,-.05,.05},{.36,-.02,.06},{.32,-.02,.0},{.15,-.1,-.2}},t);P.pitch=lerpk(vector<float>{0,-.1,-.14,.1,.16,.12,.04},t);}
  if(K.atk==2){ // bow
   P.yaw=lerpk(vector<float>{.2,.7,.95,1.,1.,.8,.3},t);P.hy=-P.yaw;P.hL=lerpk(vector<V>{{.15,-.1,-.2},{.15,-.33,-.05},{.1,-.38,.0},{.05,-.39,.0},{.05,-.39,.0},{.1,-.36,-.05},{.12,-.1,-.25}},t);P.hR=lerpk(vector<V>{{.15,.0,-.2},{.2,-.3,-.03},{.16,-.22,-.0},{.12,-.02,.0},{.05,.12,.02},{.05,.12,-.1},{.1,.09,-.27}},t);}
  if(K.atk==3){ // claws
   P.hR=lerpk(vector<V>{{.1,.1,-.1},{-.05,.2,.15},{-.08,.2,.25},{.3,.08,.15},{.36,-.1,-.1},{.25,-.15,-.2},{.15,.05,-.2}},t);P.hL=lerpk(vector<V>{{.2,-.1,-.1},{.1,-.15,.0},{0,-.2,.15},{.1,-.2,.24},{.36,.0,.05},{.32,.12,-.15},{.15,-.05,-.2}},t);P.pitch=lerpk(vector<float>{.0,-.15,-.18,.2,.38,.32,.1},t);P.fL={.14,0,0};P.fR={-.14,0,0};P.hx=lerpk(vector<float>{0,-.04,-.05,.04,.10,.08,.02},t);}
  if(H.floaty)P.hz+=.05;}
 if(an=="cast"){P.hL=lerpk(vector<V>{{.1,-.1,-.2},{.0,-.18,.05},{.02,-.16,.16},{.36,-.04,.08},{.38,-.02,.06},{.2,-.08,-.12}},t);P.hR=lerpk(vector<V>{{.08,.14,-.2},{-.04,.2,-.02},{-.08,.2,.05},{.05,.2,-.10},{.05,.2,-.15},{.08,.12,-.25}},t);P.wd=lerpk(vector<V>{{.7,.2,.7},{.1,.5,.9},{-.1,.5,.9},{-.1,.6,.6},{.1,.6,.5},{.6,.3,.6}},t);P.yaw=lerpk(vector<float>{0,-.35,-.45,.35,.4,.1},t);P.hy=-P.yaw;P.pitch=lerpk(vector<float>{0,-.08,-.12,.14,.14,.04},t);P.fL={.12,0,0};P.fR={-.1,0,0};}
 if(an=="death"){P.hR={.05f-.1f*t,.12f+.15f*t,-.25f+.2f*t};P.hL={.05,-.12f-.18f*t,-.25f+.1f*t};P.pitch=-.15f*sinf(t*PI);P.hp=.3f*t;P.hz=-.12f*sinf(min(t*1.4f,1.f)*PI);P.fL={.06f+.1f*t,0,0};P.fR={-.06,0,.03f*t};P.wd={.6,.8f*t+.1f,.6f-.5f*t};P.sway=.2f*(1-t);}
 return P;}
struct Anim{const char*n;int c;bool loop;};
static bool PV=false;
static void sheet(string nm,int w,int h,int ax,int ay,const vector<Anim>&A,Builder b,int ds=8,int d0=0){Out O(nm,w,h,ax,ay);for(auto&a:A)for(int d=0;d<ds;d++)for(int i=0;i<a.c;i++){if(PV&&!((d==(ds>1?1:0)||(d==4&&a.n[0]==(char)105)||(d==7&&a.n[0]==(char)119))&&i==(a.n[0]==(char)100?a.c-1:a.n[0]==(char)97?3:a.c/4)))continue;float t=a.loop?(float)i/a.c:(a.c==1?0:(float)i/(a.c-1));Scene s=b(a.n,t);O.put(s,(d+d0)*PI/4,true);}}
static Builder humB(HP H,Style K){return [=](string an,float t){Pose P=poseFor(H,K,an,t);Scene S=human(H,P);if(an=="death"){if(H.floaty){S.scale(1);S.xf(I3,V{0,0,-.55f*t});}else toppled(S,t,true);}if(H.s!=1)S.scale(H.s);return S;};}
static Scene hound(string an,float t){Scene S;float f=t*2*PI;float bob=0,ext=0,hp=0,jaw=.1,lean=0,hx=0;float ph[4]={0,PI,PI*.85f,PI*1.85f};float am=0;
 if(an=="walk"){am=1;bob=.03f*sinf(2*f);lean=.10f*sinf(f);}if(an=="idle"){bob=.006f*sinf(f);jaw=.12f+.05f*sinf(f);}
 if(an=="attack"){hx=lerpk(vector<float>{0,-.10,-.12,.12,.22,.14,0},t);lean=lerpk(vector<float>{0,.12,.12,-.25,-.12,0,0},t);jaw=lerpk(vector<float>{.1,.3,.5,.7,.1,.1,.1},t);bob=lerpk(vector<float>{0,-.05,-.06,.08,.03,0,0},t);}
 float z=.40+bob;M3 T=rotY(lean);auto C=[&](float x,float y,float zz){return V{hx,0,z}+mul(T,V{x,y,zz});};
 V hc=C(.40,0,.13);M3 Hd=rotY(.15f+lean*.5f);auto Q=[&](float x,float y,float zz){return hc+mul(Hd,V{x,y,zz});};
 S.ell(Q(0,0,0),V{.095,.078,.075},FUR,0,Hd);S.ell(Q(.11,0,-.015),V{.095,.042,.034},FUR,.03,Hd);S.ell(Q(.09,0,-.05-jaw*.05),V{.085,.034,.018},FLESH,0,mmul(Hd,rotY(jaw)));for(int i=0;i<4;i++)for(int k=-1;k<=1;k+=2)S.cone(Q(.08+i*.028,k*.027,-.03),Q(.082+i*.028,k*.027,-.065),.007,.001,BONE);
 for(int k=-1;k<=1;k+=2){S.sph(Q(.062,k*.045,.03),.0135,E_RED);S.cone(Q(-.03,k*.05,.05),Q(-.09,k*.075,.15),.028,.003,FUR,.02);}
 S.cap(C(.22,0,.05),hc,.10,.075,FUR,.06);S.ell(C(.14,0,.02),V{.20,.115,.135},FUR,.06,T);S.ns(.010,20);S.ell(C(-.12,0,.0),V{.20,.088,.10},FUR,.07,T);S.ns(.010,20);S.ell(C(-.27,0,.0),V{.11,.09,.11},FUR,.05,T);
 for(int i=0;i<8;i++){float x=.30-i*.085;S.cone(C(x,0,.10+(i<4?.03:-.01)),C(x-.06,0,.23+(i<4?.03:-.04)),.024,.002,i%2?BONE:FUR,.01);}
 for(int i=0;i<5;i++)for(int k=-1;k<=1;k+=2){float x=.02-i*.04;S.cap(C(x,k*.08,.05),C(x-.01,k*.082,-.06),.008,.006,BONE,.01);}
 {V p=C(-.35,0,.04);V d={-1,.15f*sinf(f),.15};for(int i=0;i<4;i++){V q=p+norm(d)*.085f;S.cap(p,q,.028-.005*i,.023-.005*i,FUR,.02);p=q;d.z-=.12;d.y+=.1f*sinf(f+i);}}
 for(int i=0;i<4;i++){bool fr=i<2;int k=(i&1)?1:-1;float x0=fr?.22:-.28;V a=C(x0,k*.085,-.02);float p=f+ph[i];V ft={x0+hx*(fr?1.f:.3f)+am*.17f*sinf(p)+(fr?0.02f:-.02f),k*.10f,.028f+am*max(cosf(p),0.f)*.11f};if(an=="attack"&&fr){ft.x+=hx>0?.12f:0;ft.z+=max(-lean,0.f)*.7f;}V kn=ik(a,ft,.21,.22,V{fr?-1.f:1.f,0,.1f});if(!fr){V hk=mix(kn,ft,.55)+V{-.05,0,.02};S.cap(a,kn,.068,.042,FUR,.04);S.cap(kn,hk,.036,.022,FUR,.02);S.cap(hk,ft,.022,.02,FUR,.01);}else{S.cap(a,kn,.058,.036,FUR,.04);S.cap(kn,ft,.032,.02,FUR,.01);}S.ell(ft+V{.03,0,-.008},V{.05,.032,.022},FUR,.01);for(int j=-1;j<=1;j++)S.cone(ft+V{.065f,j*.016f,-.008f},ft+V{.095f,j*.02f,-.022f},.008,.001,BONE);}
 if(an=="death"){S.xf(rotX(PI*.5f*min(t*1.3f,1.f)*min(t*1.3f,1.f)),V{0,-.12f*t,.09f*t});S.xf(I3,V{0,0,-.06f*t});}S.scale(1.08);return S;}
static Scene scarab(string an,float t){Scene S;float f=t*2*PI;float am=an=="walk"?1:0,z=.20,hx=0,rear=0,open=.0f;if(an=="idle")z+=.010*sinf(f);if(an=="attack"){hx=lerpk(vector<float>{0,-.08,-.12,.14,.22,.1,0},t);rear=lerpk(vector<float>{0,-.25,-.35,.10,.15,.05,0},t);open=lerpk(vector<float>{0,.3,.5,.4,.2,.1,0},t);}
 float curl=an=="death"?t:0;z-=curl*.06;M3 T=rotY(rear);auto C=[&](float x,float y,float zz){return V{hx,0,z}+mul(T,V{x,y,zz});};
 S.ell(C(-.15,0,.04),V{.27,.20,.10},CHITIN,.02,T);for(int k=-1;k<=1;k+=2){M3 E=mmul(T,mmul(rotZ(k*open*.6f),rotX(-k*open*.7f)));S.ell(C(-.16,k*(.085f+open*.06f),.085+open*.05),V{.275,.125,.135},LAPIS,.0,E);for(int j=0;j<3;j++)S.cap(C(-.36+j*.0,k*(.05f+j*.045f),.13),C(.02,k*(.04f+j*.045f),.165-.02*j),.006,.006,GOLD);}
 S.ell(C(.12,0,.055),V{.12,.165,.10},LAPIS,.02,T);S.tor(C(.06,0,.05),.14,.014,GOLD,mmul(T,rotY(PI/2)));S.ell(C(.25,0,.03),V{.085,.10,.065},CHITIN,.02,T);
 {V p=C(.28,0,.07);V d=mul(T,V{1,0,.35});for(int i=0;i<4;i++){V q=p+norm(d)*.075f;S.cap(p,q,.032-.006*i,.026-.006*i,CHITIN,.01);p=q;d.z+=.35;}}
 for(int k=-1;k<=1;k+=2){S.sph(C(.30,k*.065,.055),.020,E_SUN);S.cone(C(.31,k*.045,.0),C(.41,k*.015,-.035),.022,.003,CHITIN);
  for(int j=0;j<3;j++){float a0=.95f-j*.85f,p=f+(j%2)*PI+(k>0?PI:0),sw=am*.26f*sinf(p);V ft={hx*.4f-.02f+sinf(a0+sw)*.36f,k*(.33f+.05f*(j==1)),am*max(cosf(p),0.f)*.09f};ft=mix(ft,V{hx+(j-1)*-.10f,k*.10f,.26f},curl*.85f);V a=C(.10-j*.12,k*.13,.0);V kn=mix(a,ft,.5)+V{0,k*.05f,.13f*(1-curl*.4f)};S.cap(a,kn,.028,.022,CHITIN,.01);S.cap(kn,ft,.020,.007,CHITIN);for(int q=1;q<3;q++)S.cone(mix(kn,ft,q*.3f),mix(kn,ft,q*.3f)+V{-.03f,k*.03f,.02f},.008,.001,CHITIN);}}
 if(an=="death")S.xf(rotX(PI*min(t*1.4f,1.f)*min(t*1.4f,1.f)),V{0,0,.24f*min(t*1.4f,1.f)});S.scale(1.12);return S;}
static Scene spider(string an,float t){Scene S;float f=t*2*PI;float am=an=="walk"?1:0,z=.24,hx=0,rear=0;if(an=="idle")z+=.012*sinf(f);if(an=="attack"){hx=lerpk(vector<float>{0,-.08,-.1,.1,.18,.1,0},t);rear=lerpk(vector<float>{0,-.3,-.45,-.1,.1,.05,0},t);}
 float curl=an=="death"?t:0;z-=curl*.10;M3 T=rotY(rear);auto C=[&](float x,float y,float zz){return V{hx,0,z}+mul(T,V{x,y,zz});};
 S.ell(C(-.24,0,.07),V{.235,.19,.175},CHITIN,.04,mmul(T,rotY(.25)));S.ns(.010,16);S.ell(C(.03,0,0),V{.13,.115,.075},CHITIN,.04,T);S.ell(C(.15,0,.0),V{.075,.07,.06},CHITIN,.03,T);
 for(int i=0;i<4;i++)S.ell(C(-.13-i*.075,0,.235-.018*i*i*.5),V{.03,.065-.012*i,.022},E_RED,0,T);
 for(int k=-1;k<=1;k+=2){for(int j=0;j<3;j++)S.sph(C(.205-j*.022,k*(.018+j*.02),.028+j*.012),.012,E_RED);S.cap(C(.20,k*.035,-.02),C(.25,k*.045,-.05),.024,.018,CHITIN,.01);S.cone(C(.25,k*.045,-.05),C(.265,k*.022,-.13),.016,.001,BONE);
  for(int j=0;j<4;j++){float an0=(-.95f+j*.62f);an0=(1.05f-j*.68f);float p=f+(j%2)*PI+(k>0?PI:0);float sw=am*.24f*sinf(p);float R=.50+.05*(j==0||j==3);V ft={hx*.4f+.02f+cosf(an0*1.15f+sw)*R,k*(fabsf(sinf(an0*.9f+.0f))*.0f+.33f+.1f*(j==1||j==2)),am*max(cosf(p),0.f)*.10f};ft.x=hx*.4f+.02f+sinf(an0+sw)*R;if(an=="attack"&&j==0){ft.z+=max(-rear,0.f)*.9f;ft.x+=.1f;}
   ft=mix(ft,V{hx+(j-1.5f)*-.06f,k*.08f,.33f},curl*.85f);V a=C(.09-j*.045,k*.08,.0);V kn=mix(a,ft,.42)+V{0,k*.02f,.25f*(1-curl*.3f)};S.cap(a,kn,.026,.02,CHITIN,.01);S.sph(kn,.024,CHITIN,.01);S.cap(kn,mix(kn,ft,.55)+V{0,k*.03f,.02f},.019,.014,CHITIN);S.cone(mix(kn,ft,.55)+V{0,k*.03f,.02f},ft,.014,.003,CHITIN);}}
 S.scale(1.0);return S;}
int main(int c,char**v){initMats();if(getenv("PV"))PV=true;vector<pair<string,function<void()>>> J;auto add=[&](string n,function<void()>f){J.push_back({n,f});};
 vector<Anim> PA={{"idle",6,1},{"walk",10,1},{"attack",7,0},{"cast",6,0},{"death",8,0}},EA={{"idle",4,1},{"walk",8,1},{"attack",7,0},{"death",7,0}};
 Style sw;
 {HP h;h.torso=CGREY;h.arm=CGREY;h.leg=DLEATHER;h.boot=LEATHER;h.glove=LEATHER;h.head=H_HAIR;h.cape=CBLK;h.wep=W_SWORD;h.pouch=true;h.belt=LEATHER;h.tab=CBLK;add("hero0",[=]{sheet("hero0",220,220,110,150,PA,humB(h,sw));});}
 {HP h;h.torso=LEATHER;h.arm=CHAIN;h.leg=DLEATHER;h.boot=DLEATHER;h.glove=LEATHER;h.head=H_HOOD;h.hoodm=CRED;h.cape=CRED;h.wep=W_SWORD;h.chain=true;h.pouch=true;h.paul=LEATHER;h.bulk=1.05;add("hero1",[=]{sheet("hero1",220,220,110,150,PA,humB(h,sw));});}
 {HP h;h.torso=STEEL;h.arm=CHAIN;h.leg=CHAIN;h.boot=DSTEEL;h.glove=DSTEEL;h.head=H_HELM;h.cape=CRED;h.wep=W_SWORD;h.plate=true;h.tab=CRED;h.paul=STEEL;h.bulk=1.14;add("hero2",[=]{sheet("hero2",220,220,110,150,PA,humB(h,sw));});}
 {HP h;h.ribs=true;h.head=H_SKHELM;h.wep=W_SWORD;h.off=O_SHIELD;h.tab=CRED;h.s=.97;add("skeleton",[=]{sheet("skeleton",220,220,110,150,EA,humB(h,sw));});}
 {HP h;h.ribs=true;h.head=H_SKULL;h.eye=E_GREEN;h.wep=W_BOW;h.tab=CGREEN;h.s=.97;Style k;k.atk=2;k.hL={.16,-.12,-.2};add("archer",[=]{sheet("archer",220,220,110,150,EA,humB(h,k));});}
 {HP h;h.torso=GHOUL;h.arm=GHOUL;h.leg=GHOUL;h.boot=GHOUL;h.glove=GHOUL;h.skin=GHOUL;h.head=H_GHOUL;h.wep=W_CLAW;h.hunch=.55;h.tab=CBLK;h.belt=DLEATHER;h.bulk=.95;Style k;k.atk=3;k.crouch=.08;k.hR={.20,.06,-.22};k.hL={.22,-.06,-.20};k.stride=.23;add("ghoul",[=]{sheet("ghoul",220,220,110,150,EA,humB(h,k));});}
 {HP h;h.torso=CPURP;h.arm=CPURP;h.robe=CPURP;h.head=H_HOOD;h.hoodm=CPURP;h.eye=E_PURP;h.wep=W_STAFF;h.belt=DLEATHER;h.glove=GHOUL;Style k;k.atk=1;k.hR={.16,.10,-.14};k.wd={.05,0,1};k.stride=.14;add("cultist",[=]{sheet("cultist",220,230,110,160,EA,humB(h,k));});}
 {HP h;h.torso=CBLK;h.arm=CBLK;h.robe=CBLK;h.head=H_HOOD;h.hoodm=CBLK;h.eye=E_BLUE;h.wep=W_SCYTHE;h.floaty=true;h.glove=BONE;h.belt=CGREY;h.cape=CBLK;h.s=1.05;Style k;k.hR={.16,.10,-.10};k.hL={.22,-.02,-.16};k.wd={.15,.1,1};add("wraith",[=]{sheet("wraith",250,250,125,175,EA,humB(h,k));});}
 {HP h;h.torso=DSTEEL;h.arm=DSTEEL;h.leg=DSTEEL;h.boot=DSTEEL;h.glove=DSTEEL;h.head=H_GREAT;h.eye=E_FIRE;h.plate=true;h.paul=DSTEEL;h.spikes=true;h.wep=W_AXE;h.off=O_KITE;h.bulk=1.28;h.tab=CBLK;h.cape=CBLK;h.s=1.18;add("knight",[=]{sheet("knight",290,290,145,190,EA,humB(h,sw));});}
 {HP h;h.torso=DSTEEL;h.arm=DSTEEL;h.leg=DSTEEL;h.boot=DSTEEL;h.glove=DSTEEL;h.head=H_CROWN;h.plate=true;h.paul=DSTEEL;h.spikes=true;h.wep=W_GREAT;h.bulk=1.3;h.tab=CRED;h.cape=CRED;h.robe=CRED;h.s=1.85;Style k;k.stride=.17;add("boss",[=]{sheet("boss",470,480,235,310,EA,humB(h,k));});}
 add("hound",[=]{sheet("hound",230,200,115,120,EA,hound);});add("spider",[=]{sheet("spider",230,190,115,110,EA,spider);});
 // ---- Act II: the desert
 {HP h;h.torso=WRAP;h.arm=WRAP;h.leg=WRAP;h.boot=WRAP;h.glove=WRAP;h.skin=WRAP;h.head=H_MUMMY;h.belt=WRAP;h.wep=W_CLAW;h.tab=LINEN;h.hunch=.22;h.bulk=1.08;h.s=1.04;Style k;k.atk=3;k.hR={.30,.05,-.06};k.hL={.26,-.05,-.10};k.stride=.15;k.lift=.05;add("mummy",[=]{sheet("mummy",230,230,115,155,EA,humB(h,k));});}
 {HP h;h.torso=GOLD;h.arm=CHITIN;h.leg=LINEN;h.boot=GOLD;h.glove=GOLD;h.skin=CHITIN;h.head=H_JACKAL;h.belt=GOLD;h.wep=W_KHOPESH;h.off=O_SHIELD;h.paul=GOLD;h.tab=LAPIS;h.bulk=1.12;h.s=1.10;add("jackal",[=]{sheet("jackal",260,260,130,175,EA,humB(h,sw));});}
 {HP h;h.torso=LINEN;h.arm=LINEN;h.robe=LINEN;h.head=H_HOOD;h.hoodm=CRED;h.eye=E_SUN;h.wep=W_SUNSTAFF;h.belt=GOLD;h.glove=GOLD;h.paul=GOLD;Style k;k.atk=1;k.hR={.16,.10,-.14};k.wd={.05,0,1};k.stride=.14;add("sunpriest",[=]{sheet("sunpriest",230,240,115,170,EA,humB(h,k));});}
 add("scarab",[=]{sheet("scarab",230,190,115,110,EA,scarab);});
 {HP h;h.torso=GOLD;h.arm=WRAP;h.leg=WRAP;h.boot=GOLD;h.glove=GOLD;h.head=H_PHARAOH;h.plate=true;h.paul=GOLD;h.wep=W_SUNSTAFF;h.bulk=1.22;h.tab=LAPIS;h.cape=LAPIS;h.robe=LINEN;h.belt=GOLD;h.s=1.85;Style k;k.stride=.16;k.hR={.18,.12,-.10};k.wd={.12,.05,1};add("pharaoh",[=]{sheet("pharaoh",470,520,235,345,EA,humB(h,k));});}
 // ---- Act III: the mountain
 add("frostwolf",[=]{sheet("frostwolf",230,200,115,120,EA,[](string a,float t){Scene S=hound(a,t);S.remap({{FUR,WFUR},{E_RED,E_BLUE}});for(size_t i=0,n=S.p.size();i<n;i++)if(S.p[i].t==CONE&&S.p[i].m==BONE&&S.p[i].r1>.02f*1.08f)S.p[i].m=E_ICE;return S;});});
 {HP h;h.torso=WFUR;h.arm=WFUR;h.leg=WFUR;h.boot=WFUR;h.glove=WFUR;h.skin=ISTONE;h.head=H_YETI;h.belt=WFUR;h.wep=W_CLAW;h.hunch=.34;h.bulk=1.55;h.s=1.32;Style k;k.atk=3;k.crouch=.06;k.hR={.22,.12,-.26};k.hL={.24,-.12,-.24};k.stride=.20;add("yeti",[=]{sheet("yeti",330,320,165,215,EA,[=](string a,float t){Scene S=humB(h,k)(a,t);for(auto&q:S.p)if(q.m==WFUR&&q.t!=CONE&&q.na==0){q.na=.016;q.nf=11;S.fin(q);}return S;});});}
 {HP h;h.ribs=true;h.head=H_ICEHELM;h.wep=W_ICESWORD;h.off=O_SHIELD;h.tab=CBLUE;h.paul=ICE;h.s=1.02;add("revenant",[=]{sheet("revenant",230,230,115,160,EA,[=](string a,float t){Scene S=humB(h,sw)(a,t);S.remap({{DWOOD,ICE},{GOLD,ICE}});return S;});});}
 {HP h;h.torso=CBLUE;h.arm=CBLUE;h.robe=CBLUE;h.head=H_WITCH;h.hoodm=CBLUE;h.eye=E_BLUE;h.wep=W_ICESTAFF;h.belt=WFUR;h.cape=WFUR;h.glove=ISTONE;Style k;k.atk=1;k.hR={.16,.10,-.14};k.wd={.05,0,1};k.stride=.14;add("witch",[=]{sheet("witch",240,250,120,175,EA,humB(h,k));});}
 {HP h;h.torso=ISTONE;h.arm=ISTONE;h.leg=ISTONE;h.boot=ICE;h.glove=ICE;h.skin=ISTONE;h.head=H_TITAN;h.plate=true;h.paul=ICE;h.spikes=true;h.wep=W_ICEHAMMER;h.bulk=1.48;h.tab=WFUR;h.cape=WFUR;h.belt=WFUR;h.s=2.05;Style k;k.stride=.19;add("titan",[=]{sheet("titan",560,600,280,390,EA,[=](string a,float t){Scene S=humB(h,k)(a,t);for(auto&q:S.p)if(q.m==BONE)q.m=E_ICE;return S;});});}
 vector<Anim> I={{"idle",8,1}};
 {HP h;h.torso=LEATHER;h.arm=SKIN;h.leg=LINEN;h.boot=LEATHER;h.head=H_TURBAN;h.hoodm=CRED;h.wep=W_HAMMER;h.tab=LEATHER;h.bulk=1.2;h.glove=LEATHER;add("npc_smith2",[=]{sheet("npc_smith2",220,220,110,150,I,humB(h,sw),1,1);});}
 {HP h;h.torso=LAPIS;h.arm=LINEN;h.robe=LINEN;h.head=H_TURBAN;h.hoodm=CBLUE;h.wep=W_LANTERN;h.off=O_BOOK;h.pouch=true;h.bulk=.92;h.belt=GOLD;Style k;k.hL={.2,.03,-.16};k.hR={.18,.12,-.02};add("npc_apoth2",[=]{sheet("npc_apoth2",220,220,110,150,I,humB(h,k),1,1);});}
 {HP h;h.torso=CWHITE;h.arm=CWHITE;h.robe=CWHITE;h.head=H_HOOD;h.hoodm=LINEN;h.cape=GOLD;h.wep=W_SUNSTAFF;h.belt=GOLD;h.glove=SKIN;Style k;k.hR={.16,.10,-.14};k.wd={.05,0,1};add("npc_priest2",[=]{sheet("npc_priest2",230,240,115,170,I,humB(h,k),1,1);});}
 {HP h;h.torso=LEATHER;h.arm=WFUR;h.leg=DLEATHER;h.boot=WFUR;h.head=H_BALD;h.wep=W_HAMMER;h.tab=LEATHER;h.cape=FUR;h.paul=FUR;h.bulk=1.3;h.glove=DLEATHER;h.belt=DLEATHER;add("npc_smith3",[=]{sheet("npc_smith3",220,220,110,150,I,humB(h,sw),1,1);});}
 {HP h;h.torso=CBLUE;h.arm=CBLUE;h.robe=CBLUE;h.head=H_HAIR;h.cape=WFUR;h.wep=W_LANTERN;h.off=O_BOOK;h.pouch=true;h.bulk=.95;Style k;k.hL={.2,.03,-.16};k.hR={.18,.12,-.02};add("npc_apoth3",[=]{sheet("npc_apoth3",220,220,110,150,I,humB(h,k),1,1);});}
 {HP h;h.torso=CGREY;h.arm=CGREY;h.robe=CGREY;h.head=H_HOOD;h.hoodm=CGREY;h.cape=WFUR;h.wep=W_STAFF;h.belt=DLEATHER;h.glove=SKIN;Style k;k.hR={.16,.10,-.14};k.wd={.05,0,1};add("npc_priest3",[=]{sheet("npc_priest3",220,230,110,160,I,humB(h,k),1,1);});}
 {HP h;h.torso=LEATHER;h.arm=SKIN;h.leg=DLEATHER;h.boot=DLEATHER;h.head=H_BALD;h.wep=W_HAMMER;h.tab=LEATHER;h.bulk=1.25;h.glove=DLEATHER;add("npc_smith",[=]{sheet("npc_smith",220,220,110,150,I,humB(h,sw),1,1);});}
 {HP h;h.torso=CGREEN;h.arm=CGREEN;h.robe=CGREEN;h.head=H_HAIR;h.wep=W_LANTERN;h.off=O_BOOK;h.pouch=true;h.bulk=.92;Style k;k.hL={.2,.03,-.16};k.hR={.18,.12,-.02};add("npc_apoth",[=]{sheet("npc_apoth",220,220,110,150,I,humB(h,k),1,1);});}
 {HP h;h.torso=CBLK;h.arm=CBLK;h.robe=CBLK;h.head=H_HOOD;h.hoodm=CBLK;h.eye=E_HOLY;h.off=O_ORB;h.belt=DLEATHER;h.glove=SKIN;Style k;k.hL={.22,.0,-.14};k.hR={.2,.0,-.2};add("npc_curio",[=]{sheet("npc_curio",220,220,110,150,I,humB(h,k),1,1);});}
 {HP h;h.torso=CWHITE;h.arm=CWHITE;h.robe=CWHITE;h.head=H_HOOD;h.hoodm=CWHITE;h.cape=CRED;h.wep=W_STAFF;h.belt=DLEATHER;h.glove=SKIN;Style k;k.hR={.16,.10,-.14};k.wd={.05,0,1};add("npc_priest",[=]{sheet("npc_priest",220,230,110,160,I,humB(h,k),1,1);});}
 {// contact-sheet test
  add("test",[=]{}); }
 if(c>1&&string(v[1])=="test"){Out O("test",220,230,110,160);vector<HP> hs;/*unused*/return 0;}
 bool pv=c>1&&string(v[1])=="preview";
 for(auto&j:J){bool go=c<2||pv;for(int i=1;i<c;i++)if(j.first==v[i])go=true;if(go&&j.first!="test")j.second();}
}
