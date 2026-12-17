out vec2 pt;void main(){pt=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(pt,.99999,1.);}
