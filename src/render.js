import { createGizmo } from './gizmo'
import { fit } from './inspect'
import { environmentDefaults } from './settings'
import { Camera, Mesh, Renderer, RenderTarget, Program, Texture, Triangle } from 'ogl'
import { createMeshes } from './sceneMeshes'
import { materials, materialCount, paintTable } from './materials'
import fragment from './paint.frag?raw'

import { createEnvironment } from './environment'
import { frameStats } from './stats'

export function createScene(canvas, report) {
  const stats = frameStats(report)
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!context) throw Error('当前设备未启用 WebGL2')
  const renderer = new Renderer({ canvas })
  const gl = renderer.gl
  gl.clearColor(0.963, 0.947, 0.901, 0)
  const camera = new Camera(gl)
  const target = new RenderTarget(gl, { color: 2 })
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
  const uniforms = {
    market: { value: false },
    selectedMesh: { value: 0 },
    paints: { value: paintTable() },
    treeBase: { value: [0, 0, 0] },
    strokes: { value: target.textures[1] },
    scene: { value: target.texture },
    grain: { value: grain },
    size: { value: [0, 0] },
  }
  for (const key of ['ink', 'wet', 'paper', 'mode', 'scale', ...Object.keys(environmentDefaults), 'light'])
    uniforms[key] = { value: 0 }
  const environment = createEnvironment(gl, uniforms)
  environment.layers.forEach(stats.track)
  const paint = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, {
      uniforms,
      fragment: fragment.replace('MATERIAL_COUNT', materialCount).replaceAll('BARK_ID', materials.bark.id),
      depthTest: false,
      depthWrite: false,
      vertex: `#version 300 es
    in vec3 position;
    out vec2 uv;
    void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`,
    }),
  })
  stats.track(paint)
  const modelProgram = (instanced) =>
    new Program(gl, {
      uniforms,
      cullFace: null,
      vertex: `#version 300 es
    ${instanced ? 'in mat4 instanceMatrix;' : 'const mat4 instanceMatrix = mat4(1.);'}
    uniform mat4 modelViewMatrix,projectionMatrix,viewMatrix;
    uniform mat3 normalMatrix;
    in vec3 position,normal;
    in vec4 pigment,paintCoord;
    flat out int material;
    out float depth;
    out vec3 p,N,color;
    out vec2 uv;
    void main(){
      p=paintCoord.xyz;
      uv=paintCoord.w==1. ? p.xz : paintCoord.w==0. ? p.zy : p.xy;
      N=normalize(transpose(mat3(viewMatrix))*normalMatrix*transpose(inverse(mat3(instanceMatrix)))*normal); color=pigment.rgb; material=int(round(pigment.a*255.));
      vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
      depth=-eye.z;
      gl_Position=projectionMatrix*eye;
    }`,
      fragment: `#version 300 es
    precision highp float;
    uniform sampler2D grain;
    uniform float mode,light,selectedMesh;
    uniform bool market;
    in float depth;
    in vec3 p,N,color;
    in vec2 uv;
    flat in int material;
    uniform vec3 paints[${materialCount}];
    uniform mat4 viewMatrix;
    layout(location=0) out vec4 frag;
    layout(location=1) out vec4 brush;
    float noise(vec2 uv){return texture(grain,uv/256.).r-.5;}
    void main(){
      float f=noise(uv*2.)*.11+noise(uv*5.)*.092+noise(uv*19.)*.081;
      float shade=.77+.19*N.z+.16*abs(N.y)-.08*N.x;
      vec3 c=color*shade;
      if(mode==0.) c=vec3(.94,.91,.84)*shade;
      if(mode>2.5){
        float dirt=smoothstep(.33,.95,1.-p.y*.34+f*1.8);
        float eaves=smoothstep(4.38,5.56,p.y+f*1.7);
        c=mix(c,vec3(.14,.22,.22),max(dirt,eaves)*.46);
        c+=f*(.31+color)*paints[material].z;
        vec3 d=vec3(abs(p.x),p.yz)-vec3(1.54,2.18,2.5);
        float warmth=exp(-dot(d,d)*2.)+.6*exp(-dot(p-vec3(0.,1.8,1.8),p-vec3(0.,1.8,1.8)));
        c+=vec3(1.,.45,.094)*light*warmth*.54;
      }
      vec3 v=vec3(noise(uv*14.),noise(uv*17.+24.),noise(uv*12.-52.));
      vec2 shift=(mat3(viewMatrix)*v).xy;
      brush=vec4(.5+shift*.7,.5+.61*v.x+f,(float(material)+selectedMesh*128.)/255.);
      float mist=0.;
      if(market && mode>2.5){
        if(material==${materials.plaster.id} || material==${materials.tile.id}){
          float cloud=noise(uv*1.2)+.65*noise(uv*3.1)+.4*noise(uv*11.);
          c-=vec3(.128,.105,.078)*smoothstep(.19,.51,cloud);
          c+=vec3(.09,.091,.098)*smoothstep(.12,.54,-cloud);
        }
        mist=smoothstep(37.,70.,depth+f*3.);
        c=mix(c,vec3(.936,.932,.897),mist*.96);
        brush.z=mix(brush.z,.5,mist);
      }
      frag=vec4(c,1.-mist);
    }`,
    })
  const program = modelProgram(false)
  let instancedProgram
  const models = createMeshes(gl, program, stats, () => (instancedProgram ??= modelProgram(true)))
  let gizmo
  let frame, settings, appliedMaterials, pixelsPerMetre
  function draw(now) {
    frame = 0
    const { yaw, tilt, zoom, instances } = settings
    uniforms.treeBase.value = instances.find((o) => o.asset === 'bareTree')?.position ?? [100, 0, 100]
    if (settings.materials !== appliedMaterials) {
      appliedMaterials = settings.materials
      uniforms.paints.value = paintTable(appliedMaterials)
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.dpr = Math.min(devicePixelRatio, 2, 1750 / Math.max(w, h))
    if (canvas.width !== Math.floor(w * renderer.dpr) || canvas.height !== Math.floor(h * renderer.dpr)) {
      renderer.setSize(w, h)
      target.setSize(canvas.width, canvas.height)
    }
    let targetPoint = [settings.centerX, settings.centerY, settings.centerZ]
    let span = Math.min(w / 1.28, h / 1.42) * zoom
    if (settings.inspect) {
      const bounds = models.inspectBounds(settings)
      targetPoint = bounds.center
      span = 10 * fit(bounds, w, h, settings) * zoom
    }
    pixelsPerMetre = span / 10
    const x = (w * 5) / span,
      y = (h * 5) / span
    camera.orthographic({ left: -x, right: x, bottom: -y, top: y })
    const distance = settings.stress || settings.market ? 45 : 23
    const r = distance * Math.cos(tilt)
    camera.position.set(
      targetPoint[0] + r * Math.sin(yaw),
      targetPoint[1] + distance * Math.sin(tilt),
      targetPoint[2] + r * Math.cos(yaw),
    )
    camera.lookAt(targetPoint)
    for (const k in settings) if (uniforms[k]) uniforms[k].value = settings[k]
    uniforms.size.value = [canvas.width, canvas.height]
    uniforms.scale.value = (settings.inspect ? Math.min(span, w, h) : span) * renderer.dpr
    environment.update(settings)
    stats.begin()
    renderer.render({ scene: environment.root, camera, target })
    // The environment pass has updated the camera matrices and frustum.
    const detail = models.update(settings, pixelsPerMetre, camera, w, h)
    renderer.render({ scene: models.root, camera, target, clear: false })
    renderer.render({ scene: paint })
    const selected = settings.editing && instances.find((o) => o.id === settings.selected)
    if (selected) gizmo ??= createGizmo(gl, stats)
    gizmo?.draw(renderer, camera, selected, settings.axis, pixelsPerMetre)
    stats.end(now, settings.continuous, detail)
    if (settings.continuous) frame = requestAnimationFrame(draw)
  }
  return {
    handle(x, y) {
      const rect = canvas.getBoundingClientRect()
      return gizmo?.hit([x - rect.left, y - rect.top])
    },
    pick(x, y) {
      const rect = canvas.getBoundingClientRect()
      return models.pick(camera, [
        (2 * (x - rect.left)) / rect.width - 1,
        1 - (2 * (y - rect.top)) / rect.height,
      ])
    },
    get pixelsPerMetre() {
      return pixelsPerMetre
    },
    resize() {
      if (settings && !frame) frame = requestAnimationFrame(draw)
    },
    update(next) {
      settings = next
      if (!frame) frame = requestAnimationFrame(draw)
    },
    dispose() {
      cancelAnimationFrame(frame)
      gizmo?.dispose()
      models.dispose()
      environment.dispose()
      paint.geometry.remove()
      program.remove()
      instancedProgram?.remove()
      paint.program.remove()
      gl.deleteTexture(grain.texture)
      for (const t of target.textures) gl.deleteTexture(t.texture)
      gl.deleteRenderbuffer(target.depthBuffer)
      gl.deleteFramebuffer(target.buffer)
    },
  }
}
