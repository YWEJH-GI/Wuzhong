layout(location=0) in vec3 vtx;
 layout(location=1) in vec3 norm;
 layout(location=2) in vec3 org;
 layout(location=3) in vec3 A;
 layout(location=4) in vec3 B;
 layout(location=5) in vec3 C;
 layout(location=6) in vec3 albedo;
 layout(location=7) in vec3 props;
 out vec3 N;out vec3 baseColor;out vec3 viewVec;
 out vec3 param;out vec3 localPos;
 void main(){
  vec3 d=org-E;
  d.xy*=metricScale;d+=A*vtx.x+B*vtx.y+C*vtx.z;
  N=normalize(norm.x*A/dot(A,A)+norm.y*B/dot(B,B)+norm.z*C/dot(C,C));
  baseColor=albedo;viewVec=-d;param=props;localPos=vtx;
  float z=dot(d,F);
  gl_Position=vec4(vec2(dot(d,R),dot(d,U))/zoom,z*(1.+nearZ/1400.)-2.*nearZ,z);
 }
