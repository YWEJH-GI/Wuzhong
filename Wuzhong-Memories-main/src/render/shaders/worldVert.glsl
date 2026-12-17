layout(location=0) in vec4 vertex;layout(location=1) in vec4 loc;layout(location=2) in vec2 rot;uniform vec4 palette[160];uniform bool tree;
 layout(location=3) in vec3 normal;out vec3 smoothN;out vec3 W;flat out vec4 surface;
 void main(){
 W=vertex.xyz;smoothN=normal;
 if(tree){float c=cos(rot.y),s=sin(rot.y);smoothN.xy=mat2(c,s,-s,c)*normal.xy;W.xy=loc.xy+mat2(c,s,-s,c)*W.xy*loc.w;W.z=loc.z+W.z*rot.x;}
 surface=palette[int(vertex.w)];
 if(shadowPass==1){gl_Position=vec4(lightcoord(W),1.);return;}
 vec3 d=W-E;d.xy*=metricScale;if(mirror>0.)d.z=2.*plane-W.z-E.z;
 float z=dot(d,F);gl_Position=vec4(vec2(dot(d,R),dot(d,U))/zoom,z*(1.+nearZ/1400.)-2.*nearZ,z);
 }
