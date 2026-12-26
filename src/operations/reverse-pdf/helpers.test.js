import { describe, it, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { reversedOrder, reversePdf } from './helpers.js'

describe('reversedOrder', () => {
  it('reverses every page by default', () => {
    expect(reversedOrder(4)).toEqual([3, 2, 1, 0])
  })

  it('reverses only the chosen range', () => {
    expect(reversedOrder(5, { from: '2', to: '4' })).toEqual([0, 3, 2, 1, 4])
  })

  it('treats a blank end as the first or last page', () => {
    expect(reversedOrder(4, { from: '3' })).toEqual([0, 1, 3, 2])
    expect(reversedOrder(4, { to: '2' })).toEqual([1, 0, 2, 3])
  })

  it('rejects invalid ranges', () => {
    for (const range of [{ from: '0' }, { to: '6' }, { from: '4', to: '2' }, { from: '1.5' }]) {
      expect(() => reversedOrder(5, range)).toThrow('between 1 and 5')
    }
  })
})

describe('reversePdf', () => {
  it('writes the pages in reverse order with their sizes', async () => {
    const doc = await PDFDocument.create()
    for (const width of [100, 200, 300]) doc.addPage([width, 400])
    const bytes = await doc.save()

    const blob = await reversePdf({ arrayBuffer: async () => bytes })
    const out = await PDFDocument.load(await blob.arrayBuffer())

    expect(out.getPages().map((page) => page.getWidth())).toEqual([300, 200, 100])
  })
})
