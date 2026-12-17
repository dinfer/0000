#version 300 es
precision highp float;
uniform sampler2D grain;
uniform float layer,haze,mountainY,relief,spacing,sunY,sunAngle,sunSize;
uniform vec3 treeBase;
uniform bool market;
uniform float yaw,centerX,centerZ,light,mode;
uniform sampler2D stains;
vec4 street(vec2 p);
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
    if(market){color=mode>2.5?street(p):vec4(0.);return;}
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
  if(market)ridge+=1.32*cos(p.x*.43+layer)+wash(uv*6.)*.55;
  float d=ridge-world.y;
  float fade=(1.-smoothstep(.0,3.3,d))*smoothstep(-.073,.071,d);
  float a=fade*(.21+.09*layer+stain*.28)*haze;
  vec3 pigment=vec3(.29,.41,.43);
  if(layer==0. && sunSize>0. && (!market || cos(sunAngle-yaw)>0.)){
    vec3 delta=world-vec3(-16.*sin(sunAngle),sunY,-16.*cos(sunAngle));
    if(market){
      float x=dot(world.xz-vec2(centerX,centerZ),vec2(cos(yaw),-sin(yaw)));
      delta=vec3(x+23.*sin(sunAngle-yaw),world.y-sunY,0.);
    }
    float sun=1.-smoothstep(sunSize-.03,sunSize+.02,length(delta)+.04*stain);
    pigment=mix(pigment,vec3(.83,.29,.17)+stain*.2,sun);
    a=mix(a,.68,sun);
    if(market){
      float glow=exp(-dot(delta,delta)*.19)*(1.-sun);
      pigment=mix(pigment,vec3(1.,.59,.37),glow);
      a+=.21*glow;
    }
  }
  color=vec4(pigment,a);
}

vec4 street(vec2 p){
  float f=wash(p*1.43);
  float pool=wash(p*vec2(2.2,12.))+.26*wash(p*.7);
  vec2 q=p+vec2(f,wash(p*.6))*.07;
  float row=floor(q.y*2.);
  float crossroad=abs(p.x+.19*p.y-sin(.32*p.y)*1.1);
  vec2 tile=fract(vec2(q.x*.58+sin(row*4.65),q.y*2.));
  float joint=max(1.-smoothstep(.0,.037,tile.y),1.-smoothstep(.0,.012,tile.x));
  float side=smoothstep(1.2,4.,crossroad+f*1.4);
  vec3 tone=vec3(.905,.89,.834)+.14*f-.115*joint+ .07*n(vec2(floor(q.x*.58+sin(row*4.65)),row));
  tone=mix(tone,vec3(.49,.54,.49)+f*.32,side*.65);
  vec3 stain=texture(stains,.5+(p+f*.52+pool*.24)/80.).rgb;
  tone=mix(tone,vec3(.15,.23,.22),min(1.,stain.r*(.91+f*.4)));
  tone+=light*stain.g*vec3(.63,.235,.03);
  float reflection=texture(stains,.5+(p-vec2(sin(yaw),cos(yaw))*1.2+f*.6)/80.).b;
  tone-=reflection*(.25+pool*.51);
  tone+=.15*pool+.12*smoothstep(.15,.25,pool)*side;
  tone-=.15*smoothstep(.2,.38,-pool);
  float distanceToLane=length(p*vec2(1.3,1.));
  float end=1.-smoothstep(9.,21.,-p.y+2.*f);
  return vec4(tone,end*(1.-smoothstep(16.,33.,distanceToLane)));
}
