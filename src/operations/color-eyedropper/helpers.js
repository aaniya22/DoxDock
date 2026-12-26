const clamp = (n, max) => Math.min(Math.max(n, 0), max)

function rgbToHsl(r, g, b) {
  const [rn, gn, bn] = [r, g, b].map((v) => v / 255)
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (delta) {
    s = delta / (1 - Math.abs(2 * l - 1))
    if (max === rn) h = ((gn - bn) / delta + 6) % 6
    else if (max === gn) h = (bn - rn) / delta + 2
    else h = (rn - gn) / delta + 4
  }

  return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)]
}

export function describeColor(r, g, b) {
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`
  const [h, s, l] = rgbToHsl(r, g, b)
  return { hex, rgb: `rgb(${r}, ${g}, ${b})`, hsl: `hsl(${h}, ${s}%, ${l}%)` }
}

/** Maps a pointer position over the displayed canvas to an image pixel. */
export function toPixel(clientX, clientY, rect, width, height) {
  return {
    x: clamp(Math.floor(((clientX - rect.left) / rect.width) * width), width - 1),
    y: clamp(Math.floor(((clientY - rect.top) / rect.height) * height), height - 1),
  }
}

/** Arrow keys move 1px, or 10px with Shift. Returns null for other keys. */
export function moveByKey({ x, y }, key, shift, width, height) {
  const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  if (!moves[key]) return null
  const step = shift ? 10 : 1
  const [dx, dy] = moves[key]
  return { x: clamp(x + dx * step, width - 1), y: clamp(y + dy * step, height - 1) }
}

/** Newest first, no duplicates, capped. */
export function addSwatch(list, color, max = 12) {
  return [color, ...list.filter((c) => c.hex !== color.hex)].slice(0, max)
}
