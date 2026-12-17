in vec3 N,baseColor,viewVec,param,localPos;
 out vec4 col;
 void main(){
  float d=length(viewVec);
  if(param.x>1.5){
    float falloff=1.-smoothstep(.03,1.,dot(localPos.xy,localPos.xy));
    col=vec4(.062,.077,.094,falloff*param.z);return;
  }
  vec3 n=normalize(N),v=normalize(viewVec),l=normalize(vec3(-.61,-.39,.88));
  float outdoors=max(0.,param.y);
  float key=max(dot(n,l)*.67+.33,0.);
  float hemi=.82+.145*n.z;
  vec3 light=vec3(.89,.934,1.02)*hemi+key*vec3(.367,.321,.267);
  light+=vec3(.123,.104,.079)*max(0.,dot(n,v));
  if(param.y<0.)light=vec3(.73,.755,.78)+.104*n.z+vec3(.249,.214,.196)*key+vec3(.145,.124,.103)*max(0.,dot(n,v));
  light=mix(light,light*vec3(.98,.84,.746)+vec3(.165,.078,.028)*key,twilight);
  light*=mix(1.,1.01+(.14-.35*twilight)*key-.33*twilight,outdoors);
  vec3 c=baseColor*light;
  float edge=pow(1.-max(0.,dot(n,v)),3.);
  c+=vec3(.081,.085,.094)*edge*max(.17,n.z+.52);
  if(param.x>.5) c+=vec3(.079,.05,.036)*pow(max(0.,dot(n,normalize(v+l))),13.);
  c*=param.z;
  col=vec4(mix(c,vec3(.81,.866,.92),1.-exp(-max(d-28.,0.)*.002)),1.);
 }
