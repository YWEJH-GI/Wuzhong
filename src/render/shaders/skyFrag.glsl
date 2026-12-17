in vec2 pt;out vec4 col;
 float hash(vec2 p){vec3 x=fract(p.xyx*.1031);x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
 float noise(vec2 p){vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){vec3 D=normalize(F+R*pt.x*zoom.x+U*pt.y*zoom.y);D.z*=-mirror;if(D.z<-.14){col=vec4(mix(vec3(.81,.866,.92),vec3(.94,.688,.522),twilight),1.);return;}
 float h=clamp(D.z,0.,1.),s=max(0.,dot(L,D));vec2 p=D.xy/(h+.13)*2.74;
 float cloud=.0,w=.5;for(int i=0;i<6;i++){cloud+=w*noise(p);p=p*2.08+1.2;w*=.51;}
 vec3 day=mix(vec3(.913,.937,.96),vec3(.17,.45,.79),sqrt(h));
 vec3 eve=mix(vec3(.991,.63,.365),vec3(.19,.261,.446),smoothstep(.06,.66,h));
 vec3 c=mix(day,eve,twilight);
 c=mix(c,mix(vec3(1),vec3(.423,.42,.501),twilight),smoothstep(.4,.81,cloud)*.84);
 c+=vec3(1.,.652,.29)*(pow(s,21.)*.35+pow(s,331.)*.6+smoothstep(.99982,.99992,s)*3.5);
 col=vec4(c,1.);}
