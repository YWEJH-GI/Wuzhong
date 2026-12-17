in vec3 smoothN;in vec3 W;flat in vec4 surface;out vec4 outC;
 uniform highp sampler3D occlusion;uniform highp sampler2DShadow depthTex;uniform sampler2D reflection;uniform vec2 size;uniform float t;
 float rnd(vec3 x){x=fract(x*.1031);x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
 float stoneNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(rnd(vec3(i,0)),rnd(vec3(i+vec2(1,0),0)),f.x),mix(rnd(vec3(i+vec2(0,1),0)),rnd(vec3(i+1.,0)),f.x),f.y);
 }
 vec3 environment(vec3 rv,float dusk){
  float h=smoothstep(-.08,.54,rv.z);
  vec3 sky=mix(vec3(.89,.91,.94),vec3(.32,.58,.83),h);
  float clouds=stoneNoise(rv.xy*7.+rv.z*4.)*.64+.36*stoneNoise(rv.xz*21.);
  sky=mix(sky,vec3(.95,.94,.91),smoothstep(.43,.82,clouds)*.63);
  sky=mix(sky,mix(vec3(1.,.64,.34),vec3(.24,.31,.48),h),dusk);
  return mix(vec3(.19,.225,.205),sky,smoothstep(-.12,.12,rv.z));
 }
 void main(){

 // Remove the former roof terrace and full-storey void over the fifth floor.
 float xWing=abs(W.x),yWing=min(abs(W.y-80.),abs(W.y-195.));
 if(xWing>66.2&&xWing<142.&&yWing>14.1&&yWing<38.&&W.z>26.58)discard;
 
 // Cut away the sealed campus mesh only where the detailed wing and return gallery replace it.
 bool sharedPlan = W.x < 0. || W.y < 137.5;
 float wingY = W.y > 137.5 ? W.y-115. : W.y;
 if(sharedPlan){
   if(xWing>128.84&&xWing<141.21&&wingY>95.4&&wingY<115.97&&W.z>21.09)discard;
   if(xWing>127.09&&xWing<141.21&&wingY>59.83&&wingY<100.67&&W.z>20.97)discard;
   if(xWing>127.09&&xWing<133.1&&wingY>59.93&&wingY<100.21&&W.z>.18)discard;
   if(xWing>123.08&&xWing<=127.1&&W.z>20.97&&((wingY>96.1&&wingY<100.15)||(wingY>59.9&&wingY<63.86)))discard;
   if(W.z>.21 && xWing>55. && xWing<73.17){
     if(yWing>16.12 && yWing<19.76 && W.z<26.33)discard;
     if(yWing>=19.76 && yWing<34.05 && xWing>59.83 && W.z<21.57)discard;
     if(yWing>=34.05 && yWing<35.51 && xWing>60.96 && xWing<71.84 && W.z<21.57)discard;
   }
 }
  if(shadowPass==1){outC=vec4(1);return;}
 // Replace the sealed interior of each avenue pavilion with an open stair hall.
 // Leave the street facade, the tiled roof, the classrooms and the perimeter beams intact.
 if(mirror<0. && W.z>.21 && W.z<26.65){
   float X=abs(W.x),D=min(abs(W.y-80.),abs(W.y-195.));
   if(X>60.23 && X<73.17 && D<19.68 && (X<71.88 || D>15.95 || D<10.26))discard;
   if(X>59.69 && X<=60.23 && D<8.28 && W.z>5.72)discard;
   if(X>126.15 && X<128.81 && D>15.14 && D<16.87 && mod(W.z-.47+5.28,5.28)>.01 && mod(W.z-.47+5.28,5.28)<4.45)discard;
 }
 vec3 N=normalize(cross(dFdx(W),dFdy(W)))*-sign(mirror);
 vec3 V=normalize(E-W);float d=length(E-W),kind=surface.w;
 if(mirror>0.&&(kind==3.||kind==11.||W.z<plane))discard;
 if(W.x> -56.2 && W.x< -51.8 && W.y>70.5 && W.y<73.8 &&W.z>.201 && W.z<1.6 &&surface.g>surface.r*1.15)discard;
 if((kind==2.||kind==8.||kind==9.)&&dot(smoothN,smoothN)>.00001)N=mix(N,normalize(smoothN)*sign(dot(smoothN,N)),.87);
 vec3 col=surface.rgb;
 vec3 coord=(W+1.38*N+vec3(350,400,.62))*vec3(.6/384.,.6/480.,.6/32.);
 float ao=texture(occlusion,coord).r;
 if(any(lessThan(coord,vec3(0)))||any(greaterThan(coord,vec3(1))))ao=0.;
 vec3 rv=reflect(-V,N);
 float edge=pow(clamp(1.-dot(N,V),0.,1.),4.);
 float shine=max(0.,dot(rv,L));
 vec2 uv=abs(N.z)>.64?W.xy:vec2(abs(N.x)>.67?W.y:W.x,W.z);
 vec2 pixel=fwidth(uv);
 
 float ratio=twilight;vec3 haze=mix(vec3(.81,.866,.92),vec3(.94,.688,.522),ratio);
 if(kind==3.||kind==11.){
 vec2 q=W.xy;float wobble=sin(q.y*13.+t)*.003+sin(q.x*3.1+q.y*23.-t*1.3)*.002+sin(q.x*9.+q.y*38.+t*.81)*.0015;
 if(kind==11.)wobble*=.139;vec3 refl=texture(reflection,gl_FragCoord.xy/size+vec2(wobble*.41,wobble)).rgb;
 if(abs(W.z-plane)>.01)refl=haze*.43;
 if(kind==11.)col=mix(vec3(.104,.166,.148),refl*.83,.84-.35*abs(V.z));
 else col=mix(vec3(.237,.329,.209),refl,.22+.51*pow(1.-abs(V.z),2.));
 }else{
 vec3 sh=lightcoord(W+N*.18)*.5+.5;float factor=1.;
 if(max(abs(sh.x-.5),abs(sh.y-.5))<.497){factor=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)factor+=texture(depthTex,vec3(sh.xy+vec2(i,j)/vec2(textureSize(depthTex,0)),sh.z-.000073))/9.;}
 float lam=max(.0,dot(N,L));if(kind==2.)lam=.19+.53*abs(dot(N,L));
 vec3 ambient=mix(vec3(.637,.674,.73),vec3(.406,.391,.472),ratio)*(.94+.13*N.z)*(1.-.46*ao);
 vec3 sunlight=mix(vec3(.648,.59,.5),vec3(.97,.518,.231),ratio)*factor*lam*(1.-.12*ao);
 vec3 diff=ambient+sunlight+vec3(.04,.032,.019)*max(0.,-N.z);
 
 col*=diff;
 if(kind==2.||kind==8.||kind==10.){
 vec3 p=W*vec3(1.2,1.2,2.);
 float grain=.51*rnd(floor(p*14.))+.26*rnd(floor(p*37.))+.23*rnd(floor(p*3.));
 col*=mix(1., .847+grain*.295,1.-smoothstep(37.,158.,d));
 if(kind==8.)col*=.66+.34*smoothstep(.02,.9,W.z);
 if(kind==2.)col*=.86+.18*N.z+.19*sin(dot(W,vec3(1.63,1.7,.82)));
 if(kind==10.)col*=.98+.017*sin(W.x*.056+W.y*.085)+.013*sin(W.y*.078);
 }
 if(kind==1.||kind==5.){
  vec3 env=environment(rv,ratio);
  float glint=pow(shine,166.)*factor;
  float reflectionAmount=.12+.24*smoothstep(-.04,.52,rv.z)+.38*edge;
  col=mix(col*.87,env*(1.-.33*ao),reflectionAmount)+vec3(1,.86,.62)*glint;
  if(kind==5.)col=mix(col,vec3(1,.775,.467),ratio*.72);
 }
 if(kind==4.)col=mix(col,vec3(1.,.82,.46),.4+.6*ratio);
 if(kind==6.||kind==12.||kind==15.){
  float closeUp=1.-smoothstep(52.,165.,d);
  if(closeUp>0.){
   float vein=stoneNoise(uv*1.3+stoneNoise(.5*uv)*.62);
   float fleck=stoneNoise(uv*9.3);
   float grain=.59*fleck+.41*rnd(floor(W*38.));
   col*=1.+closeUp*((vein-.5)*.128+(grain-.5)*.24+(stoneNoise(uv*.23)-.5)*.12);
   if(kind==6.||kind==15.){
    vec2 scale=kind==6.?vec2(6.67):vec2(.83);
    vec2 t=abs(fract(uv*scale+.5)-.5),w=max(pixel*scale,vec2(.0001));
    vec2 line=1.-smoothstep(vec2(.006),w+.028,t);
    col*=1.-max(line.x,line.y)*.16*(1.-smoothstep(.18,.6,max(w.x,w.y)))*closeUp;
   }
   if(kind==12.){
    col+=environment(rv,ratio)*(.042+.125*edge)*closeUp;
    col+=vec3(1.,.87,.71)*pow(shine,34.)*.22*factor;
   }
  }
 }
 if(kind==13.||kind==14.||kind==16.){
  vec3 env=environment(rv,ratio);
  float brushed=stoneNoise(uv*vec2(2.,53.))-.5;
  float metal=kind==16.?.14:.36;
  vec3 tint=kind==14.?vec3(1.,.71,.28):mix(vec3(1.),surface.rgb,.5);
  col=mix(col,tint*env*(1.-.35*ao),metal+.32*edge);
  col+=tint*(.58*pow(shine,74.)+.19*pow(shine,13.))*factor;
  col*=1.+.15*brushed*(1.-smoothstep(18.,85.,d));
  if(kind==14.)col+=vec3(.26,.151,.036)*(.7+ratio);
 }
 if(ratio>.1&&abs(W.y-350.)<16.&&abs(W.x)<39.&&W.z<22.){
  float dx=min(abs(abs(W.x)-17.5),abs(abs(W.x)-5.));
  vec3 delta=vec3(dx,W.y-350.,W.z-11.);
  col+=surface.rgb*vec3(1.,.88,.73)*ratio*28./(dot(delta,delta)+17.);
 }
 if(kind==7.)col+=vec3(.14*sin(W.z*17.+t*5.+sin(26.*W.x)));
 if(d<65.)col+=(rnd(floor(W*84.))-.5)*.018;
if(distance(W.xy,vec2(235,341))<23.&&W.z<11.&&W.z>1.&&kind!=7.&&surface.g<surface.r*1.18){
   float l=stoneNoise(vec2(W.x+W.y,W.z*17.+stoneNoise(W.xy)*2.));
   col*=vec3(1.07,1.,.94)*(.74+.46*l+.18*stoneNoise(W.xy*14.));
 }
 if(abs(W.y-137.)<6.&&abs(W.x)>14.&&abs(W.x)<45.&&W.z<.71){
    float s=stoneNoise(W.xy*1.23)*.64+stoneNoise(W.xy*7.)*.36;
    col*=.62+.49*smoothstep(.41,.66,s);
 }

 }
 float fog=1.-exp(-max(0.,d-68.)*.00114);if(E.z>80.)fog*=mix(.14,1.,smoothstep(350.,890.,length(W.xy)));else fog=max(fog,.34*smoothstep(87.,390.,d));
 if(E.z>120.)fog=mix(fog,1.,smoothstep(550.,1360.,length(W.xy)));
 outC=vec4(mix(col,haze,fog),1.);
 }
