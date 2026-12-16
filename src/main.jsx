import { render } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { Camera, Mesh, Program, Renderer, Torus } from 'ogl'

function App() {
  const canvas = useRef(null)

  useEffect(() => {
    const renderer = new Renderer({
      canvas: canvas.current, alpha: true, antialias: true,
      dpr: Math.min(devicePixelRatio, 2),
    })
    const gl = renderer.gl
    const camera = new Camera(gl)
    camera.position.z = 3
    const geometry = new Torus(gl, {
      radius: 0.65, tube: 0.32, radialSegments: 64, tubularSegments: 128,
    })
    const program = new Program(gl, {
      vertex: `
        attribute vec3 position, normal;
        uniform mat4 modelViewMatrix, projectionMatrix;
        uniform mat3 normalMatrix;
        varying vec3 n;
        void main() {
          n = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragment: `
        precision highp float;
        varying vec3 n;
        void main() {
          vec3 v = normalize(n);
          float light = dot(v, normalize(vec3(-0.5, 0.8, 0.4)));
          vec3 color = mix(vec3(0.14, 0.08, 0.82), vec3(0.62, 0.84, 1.), smoothstep(-0.4, 1., light));
          color += vec3(0.8, 0.38, 0.16) * pow(1. - clamp(v.z, 0., 1.), 2.);
          gl_FragColor = vec4(color + 0.4 * pow(max(light, 0.), 16.), 1.);
        }`,
    })
    const ring = new Mesh(gl, { geometry, program })
    ring.rotation.set(0.7, -0.55, 0)
    const draw = () => renderer.render({ scene: ring, camera })
    const resize = () => {
      const size = Math.min(innerWidth, innerHeight, 600)
      renderer.setSize(size, size)
      draw()
    }
    resize()
    window.addEventListener('resize', resize)

    let x, y
    gl.canvas.onpointerdown = e => {
      gl.canvas.setPointerCapture(e.pointerId)
      x = e.clientX
      y = e.clientY
    }
    gl.canvas.onpointermove = e => {
      if (!gl.canvas.hasPointerCapture(e.pointerId)) return
      ring.rotation.y += (e.clientX - x) * 0.01
      ring.rotation.x += (e.clientY - y) * 0.01
      x = e.clientX
      y = e.clientY
      draw()
    }
    return () => {
      window.removeEventListener('resize', resize)
      geometry.remove()
      program.remove()
    }
  }, [])

  return (
    <main style="height:100dvh;display:grid;place-items:center;color:#202035">
      <strong style="position:absolute;top:calc(24px + env(safe-area-inset-top));font: bold 24px monospace">0000</strong>
      <canvas ref={canvas} style="touch-action:none;cursor:grab" aria-label="可拖动旋转的圆环" />
      <small style="position:absolute;bottom:calc(32px + env(safe-area-inset-bottom));letter-spacing:3px">左右滑动旋转</small>
    </main>
  )
}

render(<App />, document.getElementById('app'))
