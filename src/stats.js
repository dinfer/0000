// OGL submits one draw per visible Mesh. Count only submitted geometry, including post.
export function frameStats(report) {
  let draws,
    triangles,
    running = false,
    start,
    last,
    frames = 0,
    lastKey = ''
  return {
    track(mesh) {
      mesh.onAfterRender(({ mesh }) => {
        const { geometry: g, mode, gl } = mesh
        draws++
        if (mode === gl.TRIANGLES)
          triangles += Math.floor(g.drawRange.count / 3) * (g.isInstanced ? g.instancedCount : 1)
      })
      return mesh
    },
    begin() {
      draws = triangles = 0
    },
    end(now, continuous, detail) {
      const key = [
        draws,
        triangles,
        continuous,
        ...detail.counts,
        detail.faces,
        detail.bytes,
        detail.submitted,
      ].join('/')
      if (!continuous || !running || now - last > 1500) {
        start = now
        frames = 0
        if (lastKey !== key || continuous) report({ detail, draws, triangles })
      } else {
        frames++
        if (now - start >= 500) {
          const ms = (now - start) / frames
          report({ detail, draws, triangles, ms, fps: 1000 / ms })
          frames = 0
          start = now
        }
      }
      running = continuous
      lastKey = key
      last = now
    },
  }
}
