import { Camera, Mesh, Renderer, RenderTarget, Program, Texture, Triangle } from 'ogl'
import { house } from './house'
import fragment from './paint.frag?raw'

export function createScene(canvas) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!context) throw Error('当前设备未启用 WebGL2')
  const renderer = new Renderer({ canvas })
  const gl = renderer.gl
  gl.clearColor(0, 0, 0, 0)
  const camera = new Camera(gl)
  const target = new RenderTarget(gl)
  // Fixed noise tile for paper fibres and surface granulation.
  const bytes = new Uint8Array(256 * 256)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(128 + 127 * Math.sin(i * i * 31.37 + i * 0.73))
  const grain = new Texture(gl, {
    image: bytes,
    width: 256,
    height: 256,
    format: gl.RED,
    internalFormat: gl.R8,
    wrapS: gl.REPEAT,
    wrapT: gl.REPEAT,
    generateMipmaps: false,
    minFilter: gl.LINEAR,
  })
  const uniforms = { scene: { value: target.texture }, grain: { value: grain }, size: { value: [0, 0] } }
  for (const key of ['ink', 'wet', 'paper', 'mode', 'scale', 'haze', 'light']) uniforms[key] = { value: 0 }
  const paint = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, {
      uniforms,
      fragment,
      depthTest: false,
      depthWrite: false,
      vertex: `#version 300 es
    in vec3 position;
    out vec2 uv;
    void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`,
    }),
  })
  const program = new Program(gl, {
    uniforms,
    cullFace: null,
    vertex: `#version 300 es
    uniform mat4 modelViewMatrix,projectionMatrix;
    in vec3 position,normal,pigment;
    out vec3 p,N,color;
    void main(){
      p=position; N=normal; color=pigment;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragment: `#version 300 es
    precision highp float;
    uniform sampler2D grain;
    uniform float mode,light;
    in vec3 p,N,color;
    out vec4 frag;
    float noise(vec2 uv){return texture(grain,uv/256.).r-.5;}
    void main(){
      vec2 uv=p.xy+p.z*vec2(.97,.24);
      float f=noise(uv*2.)*.11+noise(uv*5.)*.092+noise(uv*19.)*.081;
      float shade=.77+.19*N.z+.16*abs(N.y)-.08*N.x;
      vec3 c=color*shade;
      if(mode==0.) c=vec3(.94,.91,.84)*shade;
      if(mode>2.5){
        float dirt=smoothstep(.33,.95,1.-p.y*.34+f*1.8);
        float eaves=smoothstep(4.38,5.56,p.y+f*1.7);
        c=mix(c,vec3(.14,.22,.22),max(dirt,eaves)*.46);
        c+=f*(.31+color);
        vec3 d=vec3(abs(p.x),p.yz)-vec3(1.54,2.18,2.5);
        float warmth=exp(-dot(d,d)*2.)+.6*exp(-dot(p-vec3(0.,1.8,1.8),p-vec3(0.,1.8,1.8)));
        c+=vec3(1.,.45,.094)*light*warmth*.54;
      }
      frag=vec4(c,1.);
    }`,
  })
  let model, previous, frame, settings
  function draw() {
    frame = 0
    const { yaw, tilt, zoom, lift, pitch, tiles } = settings
    const key = [lift, pitch, tiles].join()
    if (key !== previous) {
      model?.geometry.remove()
      model = new Mesh(gl, { geometry: house(gl, settings), program })
      previous = key
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.dpr = Math.min(devicePixelRatio, 2, 1750 / Math.max(w, h))
    if (canvas.width !== Math.floor(w * renderer.dpr) || canvas.height !== Math.floor(h * renderer.dpr)) {
      renderer.setSize(w, h)
      target.setSize(canvas.width, canvas.height)
    }
    const span = Math.min(w / 1.28, h / 1.42) * zoom
    const x = (w * 5) / span,
      y = (h * 5) / span
    camera.orthographic({ left: -x, right: x, bottom: -y, top: y })
    const r = 23 * Math.cos(tilt)
    camera.position.set(r * Math.sin(yaw) - 0.93, 3.1 + 23 * Math.sin(tilt), r * Math.cos(yaw))
    camera.lookAt([-0.93, 3.1, 0])
    for (const k in settings) if (uniforms[k]) uniforms[k].value = settings[k]
    uniforms.size.value = [canvas.width, canvas.height]
    uniforms.scale.value = span * renderer.dpr
    renderer.render({ scene: model, camera, target })
    renderer.render({ scene: paint })
  }
  return {
    update(next) {
      settings = next
      if (!frame) frame = requestAnimationFrame(draw)
    },
    dispose() {
      cancelAnimationFrame(frame)
      model?.geometry.remove()
      paint.geometry.remove()
      program.remove()
      paint.program.remove()
      gl.deleteTexture(grain.texture)
      gl.deleteTexture(target.texture.texture)
      gl.deleteRenderbuffer(target.depthBuffer)
      gl.deleteFramebuffer(target.buffer)
    },
  }
}
