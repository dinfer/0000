import { Box, Cylinder, Mesh, Program, Sphere, Torus, Transform, Vec3 } from 'ogl'
import { basis, hitHandle } from './gizmoMath.js'

export function createGizmo(gl, stats) {
  const root = new Transform()
  const shaft = new Cylinder(gl, { height: 68, radiusTop: 2, radiusBottom: 2 })
  const cone = new Cylinder(gl, { height: 18, radiusTop: 0, radiusBottom: 7, radialSegments: 16 })
  const box = new Box(gl, { width: 13, height: 13, depth: 13 })
  const ring = new Torus(gl, { radius: 62, tube: 2, tubularSegments: 96 })
  const ball = new Sphere(gl, { radius: 8, widthSegments: 16, heightSegments: 10 })
  const color = { value: null }
  const program = new Program(gl, {
    uniforms: { color },
    cullFace: gl.BACK,
    depthTest: true,
    depthWrite: true,
    vertex: `#version 300 es
 in vec3 position,normal;
 uniform mat4 projectionMatrix,modelViewMatrix;
 uniform mat3 normalMatrix;
 out vec3 n;
 void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragment: `#version 300 es
 precision highp float;
 in vec3 n;
 uniform vec3 color;
 out vec4 frag;
 void main(){float k=max(dot(normalize(n),normalize(vec3(-.35,.55,.8))),0.);frag=vec4(color*(.72+.36*k)+.12*pow(k,8.),1.);}`,
  })
  function part(geometry, tint) {
    const mesh = stats.track(new Mesh(gl, { geometry, program, frustumCulled: false }))
    mesh.onBeforeRender(() => {
      color.value = tint
    })
    mesh.setParent(root)
    return mesh
  }
  const handles = [
    [0.92, 0.18, 0.13],
    [0.06, 0.72, 0.36],
    [0.1, 0.45, 1],
  ].map((tint) => ({
    shaft: part(shaft, tint),
    arrow: part(cone, tint),
    cube: part(box, tint),
    ring: part(ring, tint),
  }))
  const hub = part(ball, [1, 0.77, 0.23])
  let projection
  function draw(renderer, camera, item, mode, ppm) {
    projection = null
    if (!item || mode === 'params') return
    const placement = mode === 'place'
    const rotation = mode === 'rotation'
    root.position.set(...item.position)

    hub.visible = !rotation
    const w = gl.canvas.clientWidth,
      h = gl.canvas.clientHeight
    const factor = rotation ? Math.min(1, h / 320) : 1
    root.scale.set(factor / ppm)
    function screen(p) {
      camera.project(p)
      return [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2]
    }
    const center = screen(new Vec3(...item.position))
    function project(dir, size) {
      const pt = screen(new Vec3(...item.position).add(dir.clone().scale((size * factor) / ppm)))
      return [pt[0] - center[0], pt[1] - center[1]]
    }
    const vectors = basis(mode, item.rotation).map((frame, i) => {
      const { shaft, arrow, cube, ring } = handles[i]
      if (item.parentMatrix && mode !== 'position' && !placement)
        for (const dir of frame) dir.transformDirection(item.parentMatrix)
      const axis = frame[i]
      const tangent = frame[(i + 1) % 3],
        bitangent = frame[(i + 2) % 3]
      shaft.visible = !rotation && (!placement || i === 1)
      arrow.visible = mode === 'position' || (placement && i === 1)
      cube.visible = mode === 'scale' || (placement && i === 0)
      ring.visible = rotation || (placement && i === 1)
      // Align local +Y shafts and +Z torus normals with the selected axis.
      for (const mesh of [shaft, arrow, cube, ring]) {
        const from = mesh === ring ? new Vec3(0, 0, 1) : new Vec3(0, 1, 0)
        const normal = new Vec3().cross(from, axis)
        const angle = Math.atan2(normal.len(), from.dot(axis))
        if (normal.len() < 1e-7) normal.set(1, 0, 0)
        mesh.quaternion.fromAxisAngle(normal.normalize(), angle)
      }
      shaft.position.copy(axis).scale(34)
      arrow.position.copy(axis).scale(73)
      cube.position.copy(axis).scale(74)
      return rotation ? [project(tangent, 62), project(bitangent, 62)] : [project(axis, 80)]
    })
    if (placement) {
      // Keep the placement ring readable even at a grazing camera angle.
      const ring = handles[1].ring,
        cube = handles[0].cube
      ring.quaternion.copy(camera.quaternion)
      ring.scale.set(0.82)
      cube.position.set(78, 0, 0).applyQuaternion(camera.quaternion)
      cube.scale.set(1.3)
    } else {
      handles[1].ring.scale.set(1)
      handles[0].cube.scale.set(1)
    }
    projection = { center, vectors, mode, ppm }
    // Keep the watercolor result, discard scene depth, then depth-test the handles together.
    renderer.setDepthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    renderer.render({ scene: root, camera, clear: false, sort: false })
  }
  return {
    draw,
    hit: (point) => projection && hitHandle(projection, point),
    dispose() {
      for (const geometry of [shaft, cone, box, ring, ball]) geometry.remove()
      program.remove()
    },
  }
}
