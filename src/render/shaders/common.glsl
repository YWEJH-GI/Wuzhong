uniform vec3 E,F,R,U,L;uniform vec2 zoom;uniform float twilight,mirror,nearZ,plane,metricScale;uniform highp int shadowPass;
 vec3 lightcoord(vec3 w){
 vec3 r=normalize(vec3(-L.y,L.x,0)),u=cross(L,r);
 return vec3(dot(w,r)/554.,dot(w,u)/540.,-dot(w,L)/1020.);}
