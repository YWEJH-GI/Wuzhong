uniform highp sampler2D groundColor,groundDepth;
 out vec4 outC;
 void main(){
   ivec2 p=ivec2(gl_FragCoord.xy);
   // Short, direction-sensitive edge filter. Keep the board lettering and wood grain sharp.
   ivec2 mx=textureSize(groundColor,0)-1;
   vec3 center=texelFetch(groundColor,p,0).rgb;
   vec3 a=texelFetch(groundColor,min(mx,p+ivec2(0,1)),0).rgb;
   vec3 b=texelFetch(groundColor,max(ivec2(0),p-ivec2(0,1)),0).rgb;
   vec3 c=texelFetch(groundColor,min(mx,p+ivec2(1,0)),0).rgb;
   vec3 d=texelFetch(groundColor,max(ivec2(0),p-ivec2(1,0)),0).rgb;
   vec3 lum=vec3(.26,.62,.12);
   float v=abs(dot(a-b,lum)),h=abs(dot(c-d,lum));
   float f=smoothstep(.085,.35,min(h,v));
   outC=vec4(mix(center,(a+b+c+d)*.25,f*.54),1.);
   gl_FragDepth=texelFetch(groundDepth,p,0).r;
 }
