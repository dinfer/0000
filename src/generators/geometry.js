import { Vec3 } from 'ogl'
import { materialIds } from '../config/materialIds.js'
const { cos, sin, abs, PI } = Math

export function generate(generator, params, lod = 0) {
  const positions = [],
    normals = [],
    colors = []
  function use(name) {
    const { id } = materialIds[name]
    function face(color, a, b, c, d) {
      const n = new Vec3().cross(new Vec3().sub(b, a), new Vec3().sub(c, a)).normalize()
      for (const v of d ? [a, b, c, a, c, d] : [a, b, c]) {
        positions.push(...v)
        normals.push(...n)
        colors.push(color >> 16, (color >> 8) & 255, color & 255, id)
      }
    }

    function box(color, x, y, z, w, h, d) {
      const v = Array.from({ length: 8 }, (_, i) => [
        x + (i & 1 ? w : -w) / 2,
        y + (i & 2 ? h : -h) / 2,
        z + (i & 4 ? d : -d) / 2,
      ])
      for (const ids of [
        [4, 5, 7, 6],
        [1, 0, 2, 3],
        [5, 1, 3, 7],
        [0, 4, 6, 2],
        [6, 7, 3, 2],
        [0, 1, 5, 4],
      ])
        face(color, ...ids.map((i) => v[i]))
    }

    // Tapered strokes for branches, turned wood, ridge caps and tile rolls.
    function stroke(color, a, b, r, s = r, sides = 5) {
      const dir = new Vec3().sub(b, a).normalize()
      const u = new Vec3().cross(dir, abs(dir.y) > 0.9 ? [1, 0, 0] : [0, 1, 0]).normalize()
      const v = new Vec3().cross(dir, u)
      function point(p, size, i) {
        const t = (2 * PI * i) / sides
        return p.map((x, j) => x + size * (cos(t) * u[j] + sin(t) * v[j]))
      }
      let p = point(a, r, 0),
        q = point(b, s, 0)
      for (let i = 1; i <= sides; i++) {
        const next = point(a, r, i),
          end = point(b, s, i)
        // A cone starts with coincident vertices. Use its non-degenerate triangle
        // for the normal instead of normalizing a zero vector at the lantern cap.
        if (!r) face(color, next, end, q, p)
        else face(color, p, next, end, q)
        p = next
        q = end
      }
    }

    return { box, face, stroke }
  }
  generator(use, params, lod)
  return {
    position: new Float32Array(positions),
    normal: new Float32Array(normals),
    pigment: new Uint8Array(colors),
  }
}
