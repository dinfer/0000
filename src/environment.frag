#version 300 es
precision highp float;
uniform sampler2D grain;
uniform float layer,haze,mountainY,relief,spacing,sunY,sunAngle,sunSize;
uniform vec3 treeBase;
in vec3 world;
layout(location=0) out vec4 color;
layout(location=1) out vec4 brush;

float n(vec2 p){return texture(grain,p/256.).r-.5;}
float wash(vec2 p){
  return n(p)*.56+n(p*2.17)*.29+n(p*5.4)*.18+n(p*13.)*.1;
}
float boxDistance(vec2 p,vec2 size){
  return length(max(abs(p)-size,0.));
}
void main(){
  brush=vec4(0.);
  vec2 p=world.xz;
  if(layer==3.){
    // Contact wash follows the plinth, steps and tree foot on the XZ plane.
    float d=min(boxDistance(p,vec2(3.44,2.47)),boxDistance(p-vec2(0.,3.),vec2(1.22,.69)));
    d=min(d,length(p-treeBase.xz));
    float stain=wash(p*1.7);
    float a=1.-smoothstep(0.,2.25,d+stain*.94+wash(p*10.)*.36);
    color=vec4(.17,.22,.21,a*(.49+.39*stain));
    return;
  }
  vec2 uv=p+world.y*vec2(.33,-.79);
  float stain=wash(uv*2.4);
  float ridge=1.96+mountainY-layer*spacing+relief*(1.15*cos(.63*p.x+.38*p.y+layer)+3.6*wash(p*.46)+.76*stain);
  float d=ridge-world.y;
  float fade=(1.-smoothstep(.0,3.3,d))*smoothstep(-.073,.071,d);
  float a=fade*(.21+.09*layer+stain*.28);
  vec3 pigment=vec3(.29,.41,.43);
  if(layer==0. && sunSize>0.){
    float sun=1.-smoothstep(sunSize-.03,sunSize+.02,length(world-vec3(-16.*sin(sunAngle),sunY,-16.*cos(sunAngle)))+.04*stain);
    pigment=mix(pigment,vec3(.83,.29,.17)+stain*.2,sun);
    a=mix(a,.85,sun);
  }
  color=vec4(pigment,a*haze);
}
