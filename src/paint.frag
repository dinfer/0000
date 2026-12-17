#version 300 es
precision highp float;
uniform sampler2D scene, grain, strokes;
uniform vec2 size;
uniform vec3 paints[MATERIAL_COUNT];
uniform float ink, paper, wet, mode, scale;
in vec2 uv;
out vec4 frag;

float value(vec3 c){return dot(c,vec3(.28,.59,.13));}
void main(){
  vec2 px=1./size;
  bool painted=mode>2.5;
  // Attachment 1 is generated on the visible mesh, never from screen UVs.
  // Fetch the exact material id without interpolating across silhouettes.
  vec4 brush=texelFetch(strokes,ivec2(gl_FragCoord.xy),0);
  int id=int(round(brush.a*255.));
  // The upper bit of the material byte marks visible selected fragments.
  bool selected=id>=128;
  id=id & 127;
  vec3 paint=paints[id];
  float amount=wet*paint.x;
  float mask=float(id!=0);
  vec2 delta=(brush.xy-.5)*mask;
  float dust=(brush.z-.5)*mask*paint.z;
  // At high zoom a detached outline can appear across the narrowest twigs.
  float edgeRadius=max(1.,scale*.0015);
  if(id==0||id==BARK_ID)edgeRadius=min(1.25,edgeRadius);
  if(id==BARK_ID)amount=min(amount,250./max(scale,1.));
  vec2 q=uv+(painted ? delta*amount*scale*.004*px : vec2(0.));
  vec4 a=texture(scene,q);
  float edge=0.;
  vec3 bleed=vec3(0.);
  for(int i=0;i<4;i++){
    vec2 dir=vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.);
    vec4 b=texture(scene,q+dir*px*edgeRadius);
    edge=max(edge,abs(a.a-b.a)*3.+abs(value(a.rgb-b.rgb))*.87*max(a.a,b.a));
    if(painted) bleed+=texture(scene,q+dir*(.002+amount*.006)*scale*px).rgb*.25;
  }
  vec3 col=a.rgb;
  if(mode==1.) col=mix(col,vec3(.963,.947,.901),a.a);
  if(painted){
    col=mix(col,bleed,amount*(.18+dust*.22));
    col+=.072*dust;
    col=mix(vec3(value(col)),col,.87);
    // Optional stationary paper fibres are confined to exposed paper.
    float fiber=texture(grain,gl_FragCoord.xy/256.).r-.5;
    col+=paper*float(a.a==0.)*fiber*.024;
  }
  if(mode==1. || painted){
    float line=clamp(edge*(mode==1.?2.:1.)*ink*paint.y*(1.+dust*1.8),0.,1.);
    col=mix(col,vec3(.064,.092,.097),line*.88);
  }
  if(selected){
    vec2 stepUV=px*max(2.,scale*.004);
    float border=min(min(texture(strokes,uv+vec2(stepUV.x,0.)).a,texture(strokes,uv-vec2(stepUV.x,0.)).a),
                     min(texture(strokes,uv+vec2(0.,stepUV.y)).a,texture(strokes,uv-vec2(0.,stepUV.y)).a));
    col=mix(col,vec3(1.,.59,.09),border < .5 ? .94 : .1);
  }
  frag=vec4(col,1.);
}
