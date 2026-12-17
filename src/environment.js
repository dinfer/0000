import { createStains } from './stains'
import { Cylinder, Mesh, Plane, Program, Transform } from 'ogl'
import fragment from './environment.frag?raw'

// Concentric washes have different world radii, so they shift at different rates.
export function createEnvironment(gl, uniforms) {
  const root = new Transform()
  const stains = createStains(gl)
  uniforms.stains = { value: stains.texture }
  for (const key of ['yaw', 'centerX', 'centerZ']) uniforms[key] = { value: 0 }
  const layers = []
  function layer(geometry, index) {
    const program = new Program(gl, {
      uniforms: { ...uniforms, layer: { value: index } },
      depthWrite: false,
      cullFace: index === 3 ? null : gl.FRONT,
      vertex: `#version 300 es
        uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix;
        in vec3 position;
        out vec3 world;
        void main(){
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragment,
    })
    // Preserve zero alpha as the background mask for the ink pass.
    program.setBlendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
    const mesh = new Mesh(gl, { geometry, program, renderOrder: index + 1 })
    mesh.setParent(root)
    layers.push(mesh)
    return mesh
  }
  for (const r of [16, 13, 10]) {
    layer(
      new Cylinder(gl, { radiusTop: r, radiusBottom: r, height: 28, radialSegments: 72, openEnded: true }),
      layers.length,
    )
  }
  const ground = layer(new Plane(gl, { width: 16, height: 16 }), 3)
  const ridge = [0, 1, 2].map((i) => layer(new Plane(gl, { width: 96, height: 72 }), i))
  for (const mesh of ridge) mesh.program.cullFace = null
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.025
  return {
    root,
    layers,
    update({ mode, haze, sunSize, inspect, stress, market, yaw, centerX, centerZ, instances }) {
      if (market) stains.update(instances)
      ground.scale.set(market ? 6 : 1, market ? 6 : 1, 1)
      ridge.forEach((mesh, i) => {
        const distance = 23 - 4 * i
        mesh.rotation.y = yaw
        mesh.position.set(centerX - distance * Math.sin(yaw), 0, centerZ - distance * Math.cos(yaw))
      })
      for (const mesh of layers)
        mesh.visible =
          (mesh === ground || ridge.includes(mesh) === market) &&
          !inspect &&
          !stress &&
          (mesh === ground ||
            (mode === 3 && (haze > 0 || (mesh === (market ? ridge[0] : layers[0]) && sunSize > 0))))
    },
    dispose() {
      gl.deleteTexture(stains.texture.texture)
      for (const mesh of layers) {
        mesh.geometry.remove()
        mesh.program.remove()
      }
    },
  }
}
