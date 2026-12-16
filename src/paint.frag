#version 300 es
precision highp float;
uniform sampler2D scene, grain;
uniform vec2 size;
uniform float ink, paper, wet, mode, scale, haze;
in vec2 uv;
out vec4 frag;

float n(vec2 p){ return texture(grain,p/256.).r-.5; }
float wash(vec2 p) {
  return n(p)*.56+n(p*2.17)*.29+n(p*5.4)*.18+n(p*13.)*.1;
}
float value(vec3 c){ return dot(c,vec3(.28,.59,.13)); }

vec3 landscape(vec2 p,vec3 base,float stain){
  vec3 bg=base;
  vec2 sun=p-vec2(-.34,.49);
  float disk=1.-smoothstep(.067,.071,length(sun)+.004*stain);
  bg=mix(bg,vec3(.83,.29,.17)+stain*.2,disk*.85);
  for(int i=0;i<3;i++){
    float k=float(i);
    float x=p.x+k*3.7;
    float ridge=.295-k*.154+.11*cos(x*7.+k)+.34*wash(vec2(x*4.,k))+.075*stain;
    float d=ridge-p.y;
    float fade=(1.-smoothstep(.0,.28,d))*smoothstep(-.009,.008,d);
    bg=mix(bg,vec3(.29,.41,.43),fade*(.18+.09*k+stain*.29));
  }
  return mix(base,bg,haze);
}
void main(){
  vec2 px=1./size;
  vec2 p=(uv-.5)*size/scale;
  float fiber=n(gl_FragCoord.xy);
  float stain=wash(p*23.);
  float dust=wash(p*174.);
  vec3 base=vec3(.963,.947,.901);
  bool painted=mode>2.5;
  vec3 bg=painted ? landscape(p,base,stain) : base;
  // Feathered pool of ink grounding the stone courses.
  vec2 g=(p-vec2(.015,-.319))*vec2(1.38,5.8);
  float shadow=1.-smoothstep(.23,1.,length(g)+.51*stain+.24*dust);
  bg-=shadow*(.37+.36*stain+.11*dust);
  vec2 delta=vec2(dust,wash(p*160.+24.))+.29*stain;
  vec2 q=uv+(painted ? delta*wet*2.4/scale : vec2(0.));
  vec4 a=texture(scene,q);
  float edge=0.;
  vec4 bleed=vec4(0.);
  for(int i=0;i<4;i++){
    vec2 dir=vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.);
    vec4 b=texture(scene,q+dir*px*max(1.,scale*.0015));
    edge=max(edge,abs(a.a-b.a)*3.+abs(value(a.rgb-b.rgb))*.87);
    bleed+=texture(scene,q+dir*(.002+wet*.006)*scale*px)*.25;
  }
  vec3 col=a.rgb+bg*(1.-a.a);
  if(mode==1.) col=base;
  if(painted){
    col=mix(col,bleed.rgb+bg*(1.-bleed.a),wet*(.18+dust*.22));
    col+=a.a*(.081*stain+.068*dust);
    col=mix(vec3(value(col)),col,.87);
    col+=paper*(fiber*.051+dust*.054+stain*.036+wash(p*4.)*.045);
  }
  if(mode==1. || painted){
    float line=clamp(edge*(mode==1.?2.:1.)*ink*(1.+dust*1.6+fiber*.73),0.,1.);
    col=mix(col,vec3(.064,.092,.097),line*.88);
  }
  frag=vec4(col,1.);
}
