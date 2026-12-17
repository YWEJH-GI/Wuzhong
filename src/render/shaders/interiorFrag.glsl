in vec3 local,worldPos;
 flat in vec4 material;
 in vec2 uv;
 uniform sampler2D atlas;
 uniform float spanX;
 uniform vec4 offset;
 uniform int zone;
 out vec4 color;
 float hash(vec2 p){
   vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
   vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
   return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }
 float lines(vec2 a,float width){
   vec2 f=abs(fract(a+.5)-.5),s=fwidth(a)+.0001;
   vec2 q=(1.-smoothstep(vec2(width),s*.65+width,f))*(1.-smoothstep(.2,.46,s));
   return max(q.x,q.y);
 }
 float mark(float dist,float halfWidth){
   return 1.-smoothstep(halfWidth,halfWidth+fwidth(dist)+.0001,abs(dist));
 }
 void main(){
   vec3 p=local,n=normalize(cross(dFdx(p),dFdy(p))),v=normalize(E-worldPos);
   v.xy*=offset.w;
   vec3 r=reflect(-v,n);
   float d=distance(E,worldPos),kind=material.w;
   vec3 c=material.rgb;
   vec2 a=abs(n.z)>.6?p.xy:vec2(abs(n.x)>.65?p.y:p.x,p.z);
   float closeUp=1.-smoothstep(15.,53.,d);
   float grain=hash(floor(a*193.))-.5;
   if(kind==3.||kind==5.)c*=texture(atlas,uv).rgb;
   if(kind==1.||kind==9.||kind==10.){
      vec2 b=kind==9.?p.yx:a;
      b.y+=sin(b.x*4.+b.y*11.)*.005;
      float streak=noise(b*vec2(1.7,74.))*.4+noise(b*vec2(1.,25.))*.6;
      c*=1.+((streak-.5)*.24+grain*.044)*closeUp;
   }
   if(kind==2.){
      float gap=lines(a/.88,.0025);
      c*=1.-.23*gap+.103*grain*closeUp;
      c+=.026*(hash(floor(a/.88))-.5);
   }
   if(kind==7.)c*=1.-.13*lines(a/vec2(.67,.39),.004)+.045*grain*closeUp;
   if(kind==0.)c*=1.+grain*.047*closeUp;
if(zone==2){
      if(kind==11.)c*=.78+.24*max(0.,n.z+.6*abs(n.x)+.36*abs(n.y))+.08*grain;
      if(kind==12.){
        float h=clamp((p.z-4.)*.092,0.,1.);
        float tree=noise(a*.4)*.55+noise(a*1.53)*.25+noise(a*4.)*.2;
        c=mix(vec3(.67,.76,.59),vec3(.99,1.,.999),smoothstep(.03,.46,h+.64*tree-.39));
        c+=.03*grain;
      }
      if(kind==13.){
         float peel=noise(p.xy*vec2(1.9,5.))*.47+noise(p.xy*vec2(6.,10.))*.28+noise(p.xy*48.)*.25+.12*grain;
         c=mix(vec3(.065,.415,.61),vec3(.82,.835,.81),smoothstep(.46,.54,peel));
         c*=.86+.18*noise(a*8.)+.16*grain-.12*lines(a/vec2(1.9,.39),.008);
      }
      if(kind==14.)c*=.95-.32*lines(a/vec2(.4,2.916),.05);
      if(kind==15.){
        if(hash(floor(gl_FragCoord.xy))>.16)discard;
      }
      if(kind==16.){
        float net=lines(vec2(p.y,p.z)*14.,.058);
        if(net<.4&&hash(floor(gl_FragCoord.xy))>.14)discard;
      }
      if(kind==9.){
        vec2 s=abs(p.xy-vec2(0.,15.));
        float R=length(s),wear=.65*noise(a*1.37)+.26*noise(a*5.)+.09*grain;
        if(s.x<21.&&s.y<11.25){
          c=vec3(.035,.34,.222);
          if(R<2.68)c=vec3(.56,.229,.155);
          if(s.x>12.3&&s.y<3.68)c=mix(vec3(.133,.34,.255),vec3(.52,.352,.225),smoothstep(.22,.68,wear));
        }
        float paint=max(max(mark(s.x-21.,.05)*step(s.y,11.28),mark(s.y-11.25,.05)*step(s.x,21.)),mark(s.x,.044)*step(s.y,11.25));
        paint=max(paint,mark(R-2.7,.049));
        paint=max(paint,mark(length(s-vec2(12.3,0.))-2.7,.042));
        paint=max(paint,mark(s.x-12.3,.048)*step(s.y,3.68));
        paint=max(paint,mark(s.y-3.68,.046)*step(12.3,s.x)*step(s.x,21.));
        if(s.x<21.)paint=max(paint,s.x<16.49?mark(length(s-vec2(18.635,0.))-10.125,.052):mark(s.y-9.9,.05));
        if(s.x<13.5&&s.y<6.75){
           float m=max(mark(s.x-4.5,.038),mark(s.y-6.72,.038));
           c=mix(c,vec3(1.,.79,.24),m*.88);
        }
        vec2 b=abs(vec2(abs(p.x)-11.28,p.y+8.5));
        if(b.x<10.54&&b.y<5.12){
          c=vec3(.015,.49,.384);
          float horizontal=max(mark(b.y-4.575,.034),mark(b.y-3.885,.035));
          float vertical=max(mark(b.x-10.05,.037),max(mark(b.x-8.91,.034),mark(b.x-2.97,.034)));
          paint=max(paint,max(vertical*step(b.y,4.59),max(horizontal,mark(b.y,.034)*step(2.97,b.x))*step(b.x,10.07)));
        }
        c=mix(c,vec3(.974,.964,.885),paint);
        c*=.98+.07*grain+.08*(wear-.4)-.064*lines(a/vec2(2.6,.37),.009);
      }
   }

   float ao=1.,sun=0.,pool=0.,spec=0.;
   vec3 sunDir=normalize(mix(vec3(-.58,-.86,1.04),vec3(-1.,-.41,.42),twilight));
   sunDir.xy*=offset.w;
   float hemi=.87+.10*n.z-.037*n.y+.028*n.x;
if(kind==21.){color=vec4(texture(atlas,uv).rgb*mix(vec3(1.),vec3(1.04,.956,.872),twilight),1.);return;}
   if(kind==20.){vec4 leaf=texture(atlas,uv);if(leaf.a<.42)discard;c*=leaf.rgb;pool=.17+.2*sin(p.z*2.);}
   if(kind==22.&&length(uv-.5)+.48*hash(gl_FragCoord.xy)>.514)discard;
   if(kind==24.)c*=.93+.24*noise(vec2(a.x*26.+.8*sin(a.y*15.),a.y*4.))-.21*smoothstep(.51,.83,noise(a*vec2(16.,3.)))+.064*grain;
   if((kind==19.||kind==23.)&&offset.z<1.)discard;
   
   if(kind==17.){
     float fleck=hash(floor(a*72.));
     float chips=smoothstep(.79,1.,fleck)-smoothstep(.79,1.,1.-fleck);
     c*=1.06+(.19*chips+.1*grain)*closeUp-.19*lines(a/1.72,.002);
     pool+=.13;
   }
   if(kind==18.||kind==19.)c*=1.-.35*lines(a/(kind==18.?.154:.293),.013)+grain*.044;
   if(kind==23.)c=mix(vec3(.29,.32,.35),vec3(.95,.98,1.),smoothstep(-.17,.44,r.z))+.12*cos(12.*r.z);
   if(zone==4){sun=.38*max(dot(n,sunDir),0.);ao=.84+.16*smoothstep(.0,1.6,abs(p.z));}

   if(zone==0){
      float dw=min(8.34-abs(p.x),6.81-abs(p.y));
      float corner=1.-smoothstep(0.,.95,max(.0,dw));
      ao*=1.-.17*corner*(.28+.72*abs(n.z));
      ao*=.76+.24*smoothstep(.0,.82,p.z);
      if(p.z<1.08&&abs(p.x-.69)<5.8&&abs(p.y)<5.36&&p.z>.012){
        ao*=.70+.22*smoothstep(.1,.85,p.z);
      }
      if(kind==10.&&n.z>.65){
        float u=mod(p.x+4.48+.715,1.43)-.715;
        float b=abs(p.y);
        float j=min(min(abs(b-4.7),abs(b-3.69)),min(abs(b-2.18),abs(b-1.17)));
        float edge=max(abs(u)-.284,j-.431);
        c*=1.-.115*smoothstep(-.01,.037,edge);
        spec=.043*pow(max(0.,r.z),2.);
      }
      ao*=1.-.14*(1.-smoothstep(.0,.6,4.87-p.z))*(1.-abs(n.z));
      float side=sunDir.y<0.?-6.91:6.91;
      vec3 hit=p+sunDir*((side-p.y)/sunDir.y);
      float winX=abs(mod((hit.x*offset.w+offset.x-3.8)+3.8,7.6)-3.8);
      float wz=hit.z;
      float aperture=(1.-smoothstep(2.91,3.,winX))*smoothstep(.96,1.05,wz)*(1.-smoothstep(4.02,4.12,wz));
      float bars=smoothstep(.02,.09,abs(mod(winX+.755,1.51)-.755))*smoothstep(.028,.11,min(abs(wz-2.01),abs(wz-3.12)));
      sun=aperture*bars*max(0.,dot(n,sunDir))*(sunDir.y<0.?1.:.18);
      if(p.y>6.8)sun=0.;
      pool=.09*(1.-smoothstep(0.,4.8,p.y+6.8))+.036*(1.-smoothstep(0.,4.,6.9-p.y));
      if(kind==2.&&n.z>.7&&offset.z<1.){
        vec2 pos=abs(abs(p.xy)-vec2(3.54,2.071));
        float work=length(max(vec2(0.),pos-vec2(1.21,2.02)));
        float chair=length(pos-vec2(1.79,1.04));
        ao*=1.-.42*exp(-work*2.4)-.33*exp(-chair*2.2);
        sun*=smoothstep(.08,.97,work);
        spec=.046*(1.-max(0.,n.z*v.z));
      }else if(kind==2.&&n.z>.7){
        bool smallRoom = spanX<.7;
        float stepX=smallRoom?2.6:1.43;
        float dx=max(0.,abs(p.x-(smallRoom?1.22:.69))-(smallRoom?4.18:5.12));
        float u=mod(p.x+(smallRoom?2.96:4.48)+stepX*.5,stepX)-stepX*.5;
        float row=abs(u);
        float dy=min(abs(abs(p.y)-4.195),abs(abs(p.y)-1.675));
        float under=(1.-smoothstep(.61,1.62,dy))*(1.-smoothstep(.0,1.,dx));
        ao*=1.-under*(.27+.14*(1.-smoothstep(.13,.74,row)));
        float b=abs(p.y);
        float cy=min(min(abs(b-4.7),abs(b-3.69)),min(abs(b-2.18),abs(b-1.17)));
        if(smallRoom)cy=min(abs(b-3.82),min(abs(b-2.75),abs(b-1.68)));
        float foot=length(vec2(max(0.,abs(u)-.298),cy-.375));
        float chair=length(vec2(abs(mod(u-.684+.715,1.43)-.715)-.19,cy-.241));
        ao*=1.-.5*(1.-smoothstep(.015,.215,min(foot,chair)))*(1.-smoothstep(.2,.69,dx));
        sun*=1.-.86*under;
        ao*=1.-.27*(1.-smoothstep(.0,.32,max(p.x+5.25,abs(p.y)-4.72)));
        float refl=1.-smoothstep(.1,.75,abs(abs(r.y)-.8));
        spec=(.044*refl+.06*(1.-max(0.,n.z*v.z)))*(1.-.84*under);
      }
      if(p.z>4.5){
        vec2 t=vec2(abs(mod(p.x+2.,4.)-2.),abs(mod(p.y+2.1,4.2)-2.1));
        pool+=.16*exp(-dot(t,t)*.86);
      }
   }else if(zone==1){
      ao*=.83+.17*smoothstep(0.,.56,abs(mod(p.z+2.64,5.28)-2.64));
      pool=.074;
   }else if(zone==2){
float edge=30.6-abs(p.x),ceiling=26.17-.16*p.y-p.z;
      float window=abs(mod(p.y+6.,6.)-3.);
      float shade=1.-smoothstep(0.,2.8,min(edge,abs(p.y-35.)));
      ao*=1.-.27*shade*(.4+.6*abs(n.z));
      ao*=.72+.28*smoothstep(0.,1.86,p.z);
      ao*=.58+.42*smoothstep(.02,3.72,ceiling);
      float t=clamp((p.z-3.)/10.,0.,1.);
      float rim=1.-smoothstep(0.,17.,edge);
      pool=.132*rim+.069*t-.082*cos(p.y*1.047)*rim;
      if(p.z>4.&&kind==0.){
        ao*=1.-.19*(1.-smoothstep(0.,.76,2.77-window))*rim;
        ao*=1.-.26*(1.-smoothstep(0.,4.,ceiling));
        ao*=1.-.16*(1.-smoothstep(.0,1.61,abs(abs(p.x)-15.84)))*step(34.,p.y);
        c*=.986+.034*noise(a*1.3)+.021*grain;
      }
      if(kind==6.&&ceiling<4.)ao*=.71+.27*abs(n.x)+.11*sin(p.y*.89);
      if(p.y>35.){
         ao*=.96-.48*smoothstep(35.,42.,p.y);
         pool+=.12*exp(-abs(p.x)*.12);
      }
      if(p.y< -23.7&&p.z<3.72)ao*=.58;
      if(p.y< -27.&&p.z>4.16&&p.z<12.42){
        float tier=mod(-27.-p.y,1.17);
        ao*=1.-.26*smoothstep(.71,1.17,tier);
        ao*=.84+.16*max(0.,n.z);
      }
      if(kind==9.){
        ao*=.59+.41*smoothstep(0.,6.,min(p.y+23.8,34.3-p.y));
        ao*=1.-.62*exp(-length(max(vec2(0.),abs(vec2(abs(p.x)-25.76,p.y-15.))-vec2(1.6,1.025)))*2.);
        ao*=1.-.55*exp(-length(vec2(abs(p.x)-11.28,abs(p.y+8.5)-4.79))*3.);
        // Approximate broad reflections by intersecting the reflected ray with the wall.
        float tr=(30.5-sign(r.x)*p.x)/max(.001,abs(r.x));
        vec3 hit=p+tr*r;
        float col=abs(mod(hit.y,6.)-3.);
        float win=(1.-smoothstep(1.52,3.32,col))*smoothstep(2.,7.,hit.z)*(1.-smoothstep(20.,25.,hit.z+.16*hit.y))*(1.-smoothstep(28.,38.,abs(hit.y)));
        float sky=exp(-pow(abs(abs(p.x+r.x*24./max(.05,r.z))-12.)*.18,2.));
        float ripple=noise(p.xy*vec2(2.,10.));
        spec=(.038+.24*win+.079*sky)*(.66+.38*ripple)*(1.-.49*v.z);
        float dx=p.x+30.6;
        float beam=abs(mod(p.y+dx*.36,6.)-3.);
        float h=dx*mix(.79,.38,twilight);
        sun=(1.-smoothstep(1.41,2.59,beam))*smoothstep(4.,6.,h)*(1.-smoothstep(15.,20.,h+.16*p.y))*.57;
      }
      if(kind==12.){ao=1.;pool=.26;}
      if(kind==6.&&ceiling<4.)pool+=.188;
      if(kind==11.)ao*=.94+.06*sin(5.21*(p.x+p.y));
      if(kind==0.&&p.z>3.&&p.y<34.98&&p.y>33.9){
        ao*=.79+.21*smoothstep(.0,3.,abs(abs(p.x)-15.5));
      }

   }
   vec3 baseLight=mix(vec3(1.016,1.021,1.033),vec3(1.02,.907,.765),twilight);
   c=c*(baseLight*(hemi+pool)*ao+sun*mix(vec3(.59,.51,.365),vec3(1.,.57,.21),twilight))+spec;
   if(kind==4.)c+=vec3(1.,.99,.94)*.2;
   if(kind==5.)c=mix(c,texture(atlas,uv).rgb,.6);
   if(kind==6.&&zone!=2)c+=vec3(.76,.85,.97)*(.10+.28*pow(1.-max(0.,dot(n,v)),3.));
   if(kind==8.)c=mix(material.rgb,vec3(.96,.71,.39),twilight*.58);
   if(zone==2){
     if(kind==6.)c+=vec3(.12,.122,.117)*(.19+pow(1.-max(0.,dot(n,v)),3.));
     if(kind==4.)c=mix(vec3(1.,.99,.94),vec3(1.,.88,.65),twilight);
     else if(kind==12.)c=mix(material.rgb,vec3(1.,.74,.43),twilight*.6)*(.72+.29*smoothstep(3.,12.,p.z)+.089*noise(a*1.35)+.044*noise(a*5.7));
     else{
       c*=vec3(.97,.967,.941);
       c=min(c,.72)+.28*(1.-exp(-max(c-.72,0.)*3.1));
     }
   }
   if(zone==3)c*=mix(.76,.64,twilight);
   vec3 haze=mix(vec3(.81,.866,.92),vec3(.94,.688,.522),twilight);
   if(zone==1&&kind==11.){
     float rim=pow(1.-abs(dot(v,n)),2.);
     float glint=.5+.5*sin(p.y*.63+p.z*.25);
     vec3 pane=mix(vec3(.29,.48,.51),vec3(.67,.798,.84),glint);
     color=vec4(mix(pane,vec3(.93,.68,.47),twilight*.53),.134+rim*.31+.04*glint);return;
   }
   color=vec4(mix(c,haze,1.-exp(-max(0.,d-32.)*.00092)),1.);
 }
