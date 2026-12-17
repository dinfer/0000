// Called once per prototype, after assembling its parts and before scene TRS.
// Flat face normals select the projection with the largest usable area.
// The fourth component is the dropped axis, constant over each triangle.
export function paintCoordinates({ position, normal }) {
  const coords = new Float32Array((position.length / 3) * 4)
  for (let i = 0, j = 0; i < position.length; i += 3, j += 4) {
    const x = Math.abs(normal[i]),
      y = Math.abs(normal[i + 1]),
      z = Math.abs(normal[i + 2])
    coords[j] = position[i]
    coords[j + 1] = position[i + 1]
    coords[j + 2] = position[i + 2]
    coords[j + 3] = y >= x && y >= z ? 1 : x > z ? 0 : 2
  }
  return coords
}
