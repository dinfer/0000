import { Texture } from 'ogl'

// A low-resolution ground wash, stamped only when the layout changes.
export function createStains(gl) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const texture = new Texture(gl, {
    image: canvas,
    flipY: false,
    generateMipmaps: false,
    minFilter: gl.LINEAR,
  })
  let last
  function update(items) {
    if (last === items) return
    last = items
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, size, size)
    ctx.globalCompositeOperation = 'lighter'
    for (const { asset, matrix: m } of items) {
      if (!asset || asset === 'swallows') continue
      const k = size / 80
      ctx.setTransform(k * m[0], k * m[2], k * m[8], k * m[10], size / 2 + k * m[12], size / 2 + k * m[14])
      function dab(x, z, w, h, light = false) {
        ctx.save()
        ctx.translate(x, z)
        ctx.scale(w, h)
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        const tint = light === 'reflection' ? '0,0,225' : light ? '0,170,0' : '225,0,0'
        grad.addColorStop(0, 'rgb(' + tint + ')')
        grad.addColorStop(0.56, 'rgba(' + tint + ',.68)')
        grad.addColorStop(1, 'rgba(' + tint + ',0)')
        ctx.fillStyle = grad
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
      }
      if (asset === 'stall') dab(0, 0, 2.03, 1.35)
      else if (asset === 'residence' || asset === 'teahouse') {
        dab(0, 0, 6, 4.8)
        for (const x of [-1.5, 1.5]) dab(x, 2.38, 0.99, 1.72, true)
      } else if (asset === 'gardenWall') dab(0, 0, 4.6, 1.43)
      else if (asset === 'walker') {
        dab(0.04, 0, 0.42, 0.66)
        dab(0, 0, 0.49, 1.45, 'reflection')
      } else if (asset === 'pine' || asset === 'bareTree') dab(0, 0, 2, 1.6)
      else dab(0, 0, 0.65, 0.5)
    }
    ctx.globalCompositeOperation = 'source-over'
    texture.needsUpdate = true
  }
  return { texture, update }
}
