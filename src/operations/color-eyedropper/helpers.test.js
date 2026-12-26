import { describe, it, expect } from 'vitest'
import { addSwatch, describeColor, moveByKey, toPixel } from './helpers.js'

describe('describeColor', () => {
  it('formats HEX, RGB and HSL', () => {
    expect(describeColor(255, 0, 0)).toEqual({ hex: '#FF0000', rgb: 'rgb(255, 0, 0)', hsl: 'hsl(0, 100%, 50%)' })
    expect(describeColor(0, 128, 128).hsl).toBe('hsl(180, 100%, 25%)')
    expect(describeColor(128, 128, 128).hsl).toBe('hsl(0, 0%, 50%)')
  })
})

describe('toPixel', () => {
  const rect = { left: 10, top: 20, width: 100, height: 50 }

  it('scales from the displayed size to image pixels', () => {
    expect(toPixel(60, 45, rect, 200, 100)).toEqual({ x: 100, y: 50 })
  })

  it('stays inside the image', () => {
    expect(toPixel(0, 0, rect, 200, 100)).toEqual({ x: 0, y: 0 })
    expect(toPixel(500, 500, rect, 200, 100)).toEqual({ x: 199, y: 99 })
  })
})

describe('moveByKey', () => {
  it('moves by 1px, or 10px with Shift', () => {
    expect(moveByKey({ x: 20, y: 20 }, 'ArrowRight', false, 100, 100)).toEqual({ x: 21, y: 20 })
    expect(moveByKey({ x: 20, y: 20 }, 'ArrowUp', true, 100, 100)).toEqual({ x: 20, y: 10 })
  })

  it('stops at the edges and ignores other keys', () => {
    expect(moveByKey({ x: 0, y: 0 }, 'ArrowLeft', false, 100, 100)).toEqual({ x: 0, y: 0 })
    expect(moveByKey({ x: 0, y: 0 }, 'Tab', false, 100, 100)).toBeNull()
  })
})

describe('addSwatch', () => {
  it('puts the newest first, without duplicates, up to the limit', () => {
    const [a, b, c] = [{ hex: 'a' }, { hex: 'b' }, { hex: 'c' }]
    expect(addSwatch([a, b], b)).toEqual([b, a])
    expect(addSwatch([a, b], c, 2)).toEqual([c, a])
  })
})
