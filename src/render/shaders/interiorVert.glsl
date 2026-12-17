layout(location=0) in vec3 xyz;
 layout(location=1) in vec4 ink;
 layout(location=2) in vec2 st;
 uniform vec4 offset;
 uniform float spanX; uniform mat3 basis;
 out vec3 local,worldPos;
 flat out vec4 material;
 out vec2 uv;
 void main(){
   local=xyz;material=ink;uv=st;
   worldPos=basis*vec3(xyz.x*offset.w*spanX,xyz.y*offset.w,xyz.z)+offset.xyz;
   vec3 d=worldPos-E;d.xy*=metricScale;float z=dot(d,F);
   gl_Position=vec4(vec2(dot(d,R),dot(d,U))/zoom,z*(1.+nearZ/1400.)-2.*nearZ,z);
 }
